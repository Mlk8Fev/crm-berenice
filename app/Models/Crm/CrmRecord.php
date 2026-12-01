<?php

namespace App\Models\Crm;

use App\Models\Concerns\BelongsToWorkspace;
use Illuminate\Database\Eloquent\Model;

/**
 * Un document de l'ancien CRM (prospect, tâche, compte ou ticket).
 *
 * `data` contient l'objet JS d'origine, chiffré au repos (téléphones,
 * e-mails, notes…). Le chiffrement dépend d'APP_KEY : la sauvegarder.
 */
abstract class CrmRecord extends Model
{
    use BelongsToWorkspace;

    protected $fillable = ['uid', 'data'];

    protected $hidden = ['workspace_id'];

    protected function casts(): array
    {
        return ['data' => 'encrypted:array'];
    }

    /** Forme attendue par le front : l'objet d'origine avec son id. */
    public function toDocument(): array
    {
        return ['id' => $this->uid] + ($this->data ?? []);
    }
}
