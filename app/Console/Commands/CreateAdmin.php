<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

/** Crée (ou promeut) l'administrateur de la plateforme. À lancer une fois après le déploiement. */
class CreateAdmin extends Command
{
    protected $signature = 'crm:create-admin {email} {--name=Administrateur}';

    protected $description = 'Crée le compte administrateur de la plateforme';

    public function handle(): int
    {
        $email = Str::lower($this->argument('email'));
        $password = $this->secret('Mot de passe (10 caractères min., lettres et chiffres)');

        $validator = Validator::make(
            ['email' => $email, 'password' => $password],
            ['email' => ['required', 'email'], 'password' => ['required', Password::defaults()]]
        );
        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->error($error);
            }

            return self::FAILURE;
        }

        $user = User::firstOrNew(['email' => $email]);
        if ($user->exists && $user->workspace_id) {
            $this->error('Ce compte est titulaire d’un espace : utilise une autre adresse pour l’admin.');

            return self::FAILURE;
        }

        $user->name = $user->name ?: $this->option('name');
        $user->password = $password;
        $user->is_admin = true;
        $user->must_change_password = false;
        $user->save();

        $this->info("Administrateur prêt : {$email}");

        return self::SUCCESS;
    }
}
