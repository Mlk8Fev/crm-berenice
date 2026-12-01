<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Workspace;
use Illuminate\Database\Seeder;

/** Données de développement local uniquement. */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        if (app()->isProduction()) {
            $this->command->error('Seeder de développement : jamais en production. Utilise `php artisan crm:create-admin`.');

            return;
        }

        $admin = User::firstOrNew(['email' => 'admin@crm.test']);
        $admin->forceFill(['name' => 'Admin', 'password' => 'admin12345', 'is_admin' => true])->save();

        $workspace = Workspace::firstOrCreate(['slug' => 'berenice'], ['name' => 'Bérénice — Yango Food']);
        $owner = User::firstOrNew(['email' => 'berenice@crm.test']);
        $owner->forceFill([
            'name' => 'Bérénice Agnissan',
            'password' => 'berenice123',
            'workspace_id' => $workspace->id,
            'must_change_password' => false,
        ])->save();
    }
}
