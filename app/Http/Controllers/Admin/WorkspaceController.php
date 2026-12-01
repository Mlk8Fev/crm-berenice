<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreWorkspaceRequest;
use App\Models\AuditLog;
use App\Models\Crm\Collections;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\View\View;

/**
 * Panneau admin : l'admin ouvre et gère les espaces, sans jamais lire leur contenu.
 * Seuls des volumes (nombre d'enregistrements) sont affichés.
 */
class WorkspaceController extends Controller
{
    public function index(): View
    {
        $workspaces = Workspace::with('owner')->latest()->get();
        $usage = $this->usage($workspaces->pluck('id')->all());

        return view('admin.workspaces.index', [
            'workspaces' => $workspaces,
            'usage' => $usage,
            'stats' => [
                'total' => $workspaces->count(),
                'active' => $workspaces->where('status', Workspace::ACTIVE)->count(),
                'suspended' => $workspaces->where('status', Workspace::SUSPENDED)->count(),
                'seen7d' => $workspaces->filter(fn ($w) => $w->owner?->last_login_at?->gt(now()->subDays(7)))->count(),
            ],
        ]);
    }

    public function create(): View
    {
        return view('admin.workspaces.create');
    }

    public function store(StoreWorkspaceRequest $request): RedirectResponse
    {
        $password = self::temporaryPassword();

        $workspace = DB::transaction(function () use ($request, $password) {
            $workspace = Workspace::create(['name' => $request->workspace_name]);

            $owner = new User([
                'name' => $request->owner_name,
                'email' => Str::lower($request->owner_email),
                'password' => $password,
            ]);
            $owner->workspace_id = $workspace->id;
            $owner->must_change_password = true;
            $owner->save();

            return $workspace;
        });

        AuditLog::record('workspace.create', $workspace->slug, $workspace->id);

        return redirect()->route('admin.workspaces.show', $workspace)
            ->with('credentials', ['email' => Str::lower($request->owner_email), 'password' => $password]);
    }

    public function show(Workspace $workspace): View
    {
        $workspace->load('owner');

        $logs = AuditLog::where('workspace_id', $workspace->id)
            ->whereIn('action', ['login', 'logout', 'login.locked', 'password.reset', 'password.first_change', 'password.change',
                'workspace.create', 'workspace.suspend', 'workspace.reactivate', 'workspace.reset_password', 'crm.import'])
            ->latest('created_at')->limit(15)->get();

        return view('admin.workspaces.show', [
            'workspace' => $workspace,
            'usage' => $this->usage([$workspace->id])[$workspace->id] ?? [],
            'logs' => $logs,
        ]);
    }

    public function suspend(Workspace $workspace): RedirectResponse
    {
        $workspace->suspend();
        DB::table('sessions')->whereIn('user_id', $workspace->users()->pluck('id'))->delete();
        AuditLog::record('workspace.suspend', $workspace->slug, $workspace->id);

        return back()->with('status', "L’espace « {$workspace->name} » est suspendu. Son titulaire a été déconnecté.");
    }

    public function reactivate(Workspace $workspace): RedirectResponse
    {
        $workspace->reactivate();
        AuditLog::record('workspace.reactivate', $workspace->slug, $workspace->id);

        return back()->with('status', "L’espace « {$workspace->name} » est réactivé.");
    }

    public function resetPassword(Workspace $workspace): RedirectResponse
    {
        $owner = $workspace->owner;
        abort_if($owner === null, 404);

        $password = self::temporaryPassword();
        $owner->forceFill([
            'password' => $password,
            'must_change_password' => true,
            'remember_token' => Str::random(60),
        ])->save();
        DB::table('sessions')->where('user_id', $owner->id)->delete();
        AuditLog::record('workspace.reset_password', $workspace->slug, $workspace->id);

        return back()->with('credentials', ['email' => $owner->email, 'password' => $password]);
    }

    public function destroy(Request $request, Workspace $workspace): RedirectResponse
    {
        $request->validate(['confirm_name' => ['required', 'in:'.$workspace->name]], [
            'confirm_name.in' => 'Le nom saisi ne correspond pas : rien n’a été supprimé.',
            'confirm_name.required' => 'Tape le nom de l’espace pour confirmer.',
        ]);

        $name = $workspace->name;
        AuditLog::record('workspace.delete', $workspace->slug, null);
        DB::table('sessions')->whereIn('user_id', $workspace->users()->pluck('id'))->delete();
        $workspace->delete(); // cascade : utilisateurs et données CRM

        return redirect()->route('admin.workspaces.index')->with('status', "L’espace « {$name} » et toutes ses données ont été supprimés.");
    }

    /** Volumes par espace et par collection, sans lire le contenu. */
    private function usage(array $ids): array
    {
        $usage = [];
        foreach (Collections::names() as $table) {
            DB::table($table)->selectRaw('workspace_id, count(*) as n')
                ->whereIn('workspace_id', $ids)->groupBy('workspace_id')->get()
                ->each(function ($row) use (&$usage, $table) {
                    $usage[$row->workspace_id][$table] = (int) $row->n;
                });
        }

        return $usage;
    }

    /** Mot de passe provisoire lisible : pas de caractères ambigus (0/O, 1/l). */
    private static function temporaryPassword(): string
    {
        $alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
        $chunks = [];
        for ($c = 0; $c < 3; $c++) {
            $chunk = '';
            for ($i = 0; $i < 4; $i++) {
                $chunk .= $alphabet[random_int(0, strlen($alphabet) - 1)];
            }
            $chunks[] = $chunk;
        }

        return implode('-', $chunks);
    }
}
