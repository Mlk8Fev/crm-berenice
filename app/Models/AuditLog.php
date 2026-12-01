<?php

namespace App\Models;

use App\Support\CurrentWorkspace;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Prunable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Journal d'audit : qui a fait quoi, quand. Conservé 180 jours. */
class AuditLog extends Model
{
    use Prunable;

    public const UPDATED_AT = null;

    protected $guarded = [];

    protected function casts(): array
    {
        return ['created_at' => 'datetime'];
    }

    public static function record(string $action, ?string $subject = null, ?int $workspaceId = null, ?int $userId = null): void
    {
        static::create([
            'action' => $action,
            'subject' => $subject,
            'workspace_id' => $workspaceId ?? app(CurrentWorkspace::class)->id(),
            'user_id' => $userId ?? auth()->id(),
            'ip_address' => request()?->ip(),
        ]);
    }

    public function prunable(): Builder
    {
        return static::where('created_at', '<', now()->subDays(180));
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }
}
