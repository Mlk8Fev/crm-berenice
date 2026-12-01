<?php

namespace App\Providers;

use App\Support\CurrentWorkspace;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->scoped(CurrentWorkspace::class);
    }

    public function boot(): void
    {
        // Robustesse : 10 caractères, lettres et chiffres ; en production, refus des mots de passe ayant fuité.
        Password::defaults(function () {
            $rule = Password::min(10)->letters()->numbers();

            return $this->app->isProduction() ? $rule->uncompromised() : $rule;
        });

        // Le CRM enregistre à chaque action (un import collé peut envoyer des centaines d'écritures) :
        // limite large, mais qui coupe un script qui s'emballe.
        RateLimiter::for('crm', fn (Request $request) => Limit::perMinute(3000)->by($request->user()?->id ?: $request->ip()));
    }
}
