<?php

namespace App\Support;

use App\Models\Workspace;
use RuntimeException;

/**
 * L'espace actif pour la requête en cours.
 *
 * Défini par le middleware `workspace` à partir de l'utilisateur connecté.
 * Toute requête sur un modèle cloisonné sans espace actif échoue : on préfère
 * une erreur franche à une fuite de données entre espaces.
 */
class CurrentWorkspace
{
    private ?Workspace $workspace = null;

    public function set(?Workspace $workspace): void
    {
        $this->workspace = $workspace;
    }

    public function get(): ?Workspace
    {
        return $this->workspace;
    }

    public function id(): ?int
    {
        return $this->workspace?->id;
    }

    public function idOrFail(): int
    {
        return $this->workspace?->id
            ?? throw new RuntimeException('Aucun espace actif : accès aux données CRM refusé.');
    }

    /**
     * Exécute un traitement dans le contexte d'un espace donné (commandes, imports, tests).
     */
    public function runAs(Workspace $workspace, callable $callback): mixed
    {
        $previous = $this->workspace;
        $this->workspace = $workspace;

        try {
            return $callback();
        } finally {
            $this->workspace = $previous;
        }
    }
}
