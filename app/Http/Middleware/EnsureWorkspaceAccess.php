<?php

namespace App\Http\Middleware;

use App\Support\CurrentWorkspace;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Ouvre l'espace de l'utilisateur connecté et rien d'autre.
 * Un espace suspendu déconnecte immédiatement son titulaire.
 */
class EnsureWorkspaceAccess
{
    public function __construct(private CurrentWorkspace $current) {}

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user->isAdmin()) {
            return redirect()->route('admin.workspaces.index');
        }

        $workspace = $user->workspace;
        abort_if($workspace === null, 403, 'Aucun espace n’est rattaché à ce compte.');

        if ($workspace->isSuspended()) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            $message = 'Cet espace est suspendu. Contacte l’administrateur.';

            return $request->expectsJson()
                ? response()->json(['message' => $message], 423)
                : redirect()->route('login')->withErrors(['email' => $message]);
        }

        $this->current->set($workspace);

        return $next($request);
    }
}
