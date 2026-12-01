<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Tant que le mot de passe provisoire n'est pas changé, seule la page de changement est accessible. */
class EnsurePasswordChanged
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user()?->must_change_password && ! $request->routeIs('password.first.*', 'logout')) {
            return $request->expectsJson()
                ? response()->json(['message' => 'Change ton mot de passe provisoire.'], 403)
                : redirect()->route('password.first.edit');
        }

        return $next($request);
    }
}
