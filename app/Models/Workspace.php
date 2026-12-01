<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Str;

class Workspace extends Model
{
    use HasFactory;

    public const ACTIVE = 'active';

    public const SUSPENDED = 'suspended';

    protected $fillable = ['name'];

    protected function casts(): array
    {
        return ['suspended_at' => 'datetime'];
    }

    protected static function booted(): void
    {
        static::creating(function (Workspace $workspace) {
            $workspace->slug ??= static::uniqueSlug($workspace->name);
            $workspace->status ??= self::ACTIVE;
        });
    }

    public static function uniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'espace';
        $slug = $base;
        $i = 2;
        while (static::where('slug', $slug)->exists()) {
            $slug = $base.'-'.$i++;
        }

        return $slug;
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    /** Phase expérimentale : un espace = un titulaire. */
    public function owner(): HasOne
    {
        return $this->hasOne(User::class)->oldestOfMany();
    }

    public function isSuspended(): bool
    {
        return $this->status === self::SUSPENDED;
    }

    public function suspend(): void
    {
        $this->forceFill(['status' => self::SUSPENDED, 'suspended_at' => now()])->save();
    }

    public function reactivate(): void
    {
        $this->forceFill(['status' => self::ACTIVE, 'suspended_at' => null])->save();
    }
}
