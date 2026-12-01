<?php

namespace App\Models\Concerns;

use App\Models\Workspace;
use App\Support\CurrentWorkspace;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Cloisonne un modèle par espace : filtre automatique sur chaque requête
 * et rattachement automatique à la création.
 */
trait BelongsToWorkspace
{
    public static function bootBelongsToWorkspace(): void
    {
        static::addGlobalScope('workspace', function (Builder $query) {
            $query->where(
                $query->getModel()->qualifyColumn('workspace_id'),
                app(CurrentWorkspace::class)->idOrFail()
            );
        });

        static::creating(function ($model) {
            $model->workspace_id = app(CurrentWorkspace::class)->idOrFail();
        });
    }

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }
}
