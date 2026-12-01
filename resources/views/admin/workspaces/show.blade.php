<x-layouts.app :title="$workspace->name">
    <x-slot:actions>@include('admin.partials.status-badge')</x-slot:actions>

    @include('admin.partials.credentials')

    <div class="grid gap-6 lg:grid-cols-3">
        <div class="space-y-6 lg:col-span-2">
            <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 class="font-display text-lg font-bold text-slate-800">Titulaire</h2>
                <dl class="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                    <div><dt class="text-xs text-slate-500">Nom</dt><dd class="mt-1 font-medium text-slate-800">{{ $workspace->owner?->name }}</dd></div>
                    <div><dt class="text-xs text-slate-500">E-mail</dt><dd class="mt-1 font-medium text-slate-800">{{ $workspace->owner?->email }}</dd></div>
                    <div><dt class="text-xs text-slate-500">Créé le</dt><dd class="mt-1 font-medium text-slate-800">{{ $workspace->created_at->translatedFormat('j F Y') }}</dd></div>
                    <div><dt class="text-xs text-slate-500">Dernière connexion</dt><dd class="mt-1 font-medium text-slate-800">{{ $workspace->owner?->last_login_at?->translatedFormat('j F Y à H:i') ?? 'Jamais' }}</dd></div>
                    <div><dt class="text-xs text-slate-500">Mot de passe</dt><dd class="mt-1 font-medium text-slate-800">{{ $workspace->owner?->must_change_password ? 'Provisoire, pas encore changé' : 'Choisi par le titulaire' }}</dd></div>
                </dl>
            </section>

            <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 class="font-display text-lg font-bold text-slate-800">Usage</h2>
                <p class="mt-1 text-sm text-slate-500">Volumes uniquement : le contenu de l’espace reste privé.</p>
                <div class="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                    @foreach (['prospects' => 'Shops', 'taches' => 'Tâches', 'comptes' => 'Grands comptes', 'tickets' => 'Tickets'] as $key => $label)
                        <div class="rounded-xl border border-slate-200 p-4">
                            <div class="text-xs text-slate-500">{{ $label }}</div>
                            <div class="mt-1 text-2xl font-semibold tabular-nums text-slate-800">{{ $usage[$key] ?? 0 }}</div>
                        </div>
                    @endforeach
                </div>
            </section>

            <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 class="font-display text-lg font-bold text-slate-800">Activité récente</h2>
                <ul class="mt-4 divide-y divide-slate-100 text-sm">
                    @forelse ($logs as $log)
                        <li class="flex justify-between gap-3 py-2"><span class="text-slate-700">@include('admin.partials.action-label', ['action' => $log->action])</span><span class="text-slate-500">{{ $log->created_at->translatedFormat('j M, H:i') }}</span></li>
                    @empty
                        <li class="py-2 text-slate-500">Aucune activité pour l’instant.</li>
                    @endforelse
                </ul>
            </section>
        </div>

        <aside class="space-y-4">
            <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 class="font-display text-lg font-bold text-slate-800">Actions</h2>
                <div class="mt-4 space-y-3">
                    <form method="POST" action="{{ route('admin.workspaces.reset-password', $workspace) }}">
                        @csrf
                        <x-button variant="secondary" class="w-full"><x-icon name="key" class="h-4 w-4"/> Nouveau mot de passe provisoire</x-button>
                    </form>
                    @if ($workspace->isSuspended())
                        <form method="POST" action="{{ route('admin.workspaces.reactivate', $workspace) }}">
                            @csrf
                            <x-button class="w-full"><x-icon name="unlock" class="h-4 w-4"/> Réactiver l’espace</x-button>
                        </form>
                    @else
                        <form method="POST" action="{{ route('admin.workspaces.suspend', $workspace) }}">
                            @csrf
                            <x-button variant="danger-outline" class="w-full"><x-icon name="lock" class="h-4 w-4"/> Suspendre l’espace</x-button>
                        </form>
                    @endif
                </div>
            </section>

            <section x-data="confirmZone" class="rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
                <h2 class="font-display text-lg font-bold text-red-700">Supprimer l’espace</h2>
                <p class="mt-1 text-sm text-slate-500">Supprime le compte du titulaire et toutes ses données CRM. Irréversible.</p>
                <x-button type="button" variant="danger-outline" class="mt-4 w-full" x-show="closed" x-on:click="show">Supprimer…</x-button>
                <form x-show="open" x-cloak method="POST" action="{{ route('admin.workspaces.destroy', $workspace) }}" class="mt-4 space-y-3">
                    @csrf
                    @method('DELETE')
                    <x-field name="confirm_name" label="Tape « {{ $workspace->name }} » pour confirmer" autocomplete="off" required/>
                    <div class="flex gap-2">
                        <x-button variant="danger">Supprimer définitivement</x-button>
                        <x-button type="button" variant="secondary" x-on:click="hide">Annuler</x-button>
                    </div>
                </form>
            </section>
        </aside>
    </div>
</x-layouts.app>
