<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Password;
use Illuminate\View\View;

/** Première connexion : remplacement obligatoire du mot de passe provisoire. */
class FirstPasswordController extends Controller
{
    public function edit(Request $request): View|RedirectResponse
    {
        if (! $request->user()->must_change_password) {
            return redirect($request->user()->homeRoute());
        }

        return view('auth.first-password');
    }

    public function update(Request $request): RedirectResponse
    {
        $request->validate([
            'password' => ['required', 'confirmed', Password::defaults(), 'different:current_password'],
            'current_password' => ['required', 'current_password'],
        ], [
            'password.different' => 'Choisis un mot de passe différent du mot de passe provisoire.',
        ], ['password' => 'nouveau mot de passe', 'current_password' => 'mot de passe provisoire']);

        $user = $request->user();
        $user->forceFill(['password' => $request->password, 'must_change_password' => false])->save();
        $request->session()->regenerate();
        AuditLog::record('password.first_change', null, $user->workspace_id, $user->id);

        return redirect($user->homeRoute())->with('status', 'Mot de passe enregistré. Bienvenue !');
    }
}
