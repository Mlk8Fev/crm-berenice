<?php

namespace App\Models\Crm;

/**
 * Les collections exposées au front, dans l'ordre de l'ancien CRM.
 */
final class Collections
{
    public const MAP = [
        'prospects' => Prospect::class,
        'taches' => Tache::class,
        'comptes' => Compte::class,
        'tickets' => Ticket::class,
    ];

    /** @return class-string<CrmRecord> */
    public static function model(string $collection): string
    {
        return self::MAP[$collection] ?? abort(404);
    }

    public static function names(): array
    {
        return array_keys(self::MAP);
    }
}
