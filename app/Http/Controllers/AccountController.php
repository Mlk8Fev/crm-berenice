<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rules\Password;
use Illuminate\View\View;

/** Mon compte : mot de passe et sessions actives. */
class AccountController extends Controller
{
    public function show(Request $request): View
    {
        $currentId = $request->session()->getId();

        $sessions = DB::table('sessions')
            ->where('user_id', $request->user()->id)
            ->orderByDesc('last_activity')
            ->get()
            ->map(fn ($s) => (object) [
                'current' => $s->id === $currentId,
                'ip' => $s->ip_address,
                'agent' => self::describeAgent($s->user_agent),
                'last_active' => Carbon::createFromTimestamp($s->last_activity),
            ]);

        return view('account.show', ['user' => $request->user(), 'sessions' => $sessions]);
    }

    public function updatePassword(Request $request): RedirectResponse
    {
        $request->validateWithBag('password', [
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'confirmed', Password::defaults(), 'different:current_password'],
        ], [], ['current_password' => 'mot de passe actuel', 'password' => 'nouveau mot de passe']);

        $request->user()->forceFill(['password' => $request->password])->save();
        AuditLog::record('password.change');

        return back()->with('status', 'Mot de passe modifié.');
    }

    public function destroyOtherSessions(Request $request): RedirectResponse
    {
        $count = DB::table('sessions')
            ->where('user_id', $request->user()->id)
            ->where('id', '!=', $request->session()->getId())
            ->delete();

        AuditLog::record('sessions.logout_others');

        return back()->with('status', $count
            ? "{$count} autre(s) appareil(s) déconnecté(s)."
            : 'Aucun autre appareil connecté.');
    }

    private static function describeAgent(?string $agent): string
    {
        $agent ??= '';
        $browser = match (true) {
            str_contains($agent, 'Edg/') => 'Edge',
            str_contains($agent, 'Chrome/') => 'Chrome',
            str_contains($agent, 'Firefox/') => 'Firefox',
            str_contains($agent, 'Safari/') => 'Safari',
            default => 'Navigateur',
        };
        $os = match (true) {
            str_contains($agent, 'iPhone') || str_contains($agent, 'iPad') => 'iOS',
            str_contains($agent, 'Android') => 'Android',
            str_contains($agent, 'Mac OS') => 'macOS',
            str_contains($agent, 'Windows') => 'Windows',
            str_contains($agent, 'Linux') => 'Linux',
            default => 'appareil inconnu',
        };

        return "{$browser} sur {$os}";
    }
}
