<?php

namespace App\Models;

use App\Models\Concerns\BelongsToWorkspace;
use Illuminate\Database\Eloquent\Model;

/** Réglages de l'ancien CRM (objectifs, statuts, scripts, messages…), un par espace. */
class WorkspaceSetting extends Model
{
    use BelongsToWorkspace;

    protected $fillable = ['data'];

    protected function casts(): array
    {
        return ['data' => 'encrypted:array'];
    }
}
