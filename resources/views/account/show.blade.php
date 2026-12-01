<x-layouts.app title="Mon compte">
    <div class="grid gap-6 lg:grid-cols-2">
        <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 class="font-display text-lg font-bold text-slate-800">Mot de passe</h2>
            <p class="mt-1 text-sm text-slate-500">Au moins 10 caractères, avec des lettres et des chiffres.</p>
            <form method="POST" action="{{ route('account.password') }}" class="mt-5 space-y-4">
                @csrf
                @method('PUT')
                <x-field name="current_password" label="Mot de passe actuel" :reveal="true" bag="password" autocomplete="current-password" required/>
                <x-field name="password" label="Nouveau mot de passe" :reveal="true" bag="password" autocomplete="new-password" required/>
                <x-field name="password_confirmation" label="Confirmer" :reveal="true" bag="password" autocomplete="new-password" required/>
                <x-button>Modifier le mot de passe</x-button>
            </form>
        </section>

        <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 class="font-display text-lg font-bold text-slate-800">Sessions actives</h2>
            <p class="mt-1 text-sm text-slate-500">Les appareils actuellement connectés à ton compte.</p>
            <ul class="mt-5 divide-y divide-slate-100">
                @foreach ($sessions as $session)
                    <li class="flex items-center gap-3 py-3">
                        <div class="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600"><x-icon name="device" class="h-5 w-5"/></div>
                        <div class="min-w-0 flex-1">
                            <div class="text-sm font-medium text-slate-800">{{ $session->agent }}</div>
                            <div class="text-xs text-slate-500">{{ $session->ip }} · {{ $session->last_active->diffForHumans() }}</div>
                        </div>
                        @if ($session->current)
                            <span class="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">Cet appareil</span>
                        @endif
                    </li>
                @endforeach
            </ul>
            @if ($sessions->count() > 1)
                <form method="POST" action="{{ route('account.sessions.destroy') }}" class="mt-4">
                    @csrf
                    @method('DELETE')
                    <x-button variant="secondary">Déconnecter les autres appareils</x-button>
                </form>
            @endif
        </section>

        @unless ($user->isAdmin())
            <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
                <h2 class="font-display text-lg font-bold text-slate-800">Mes données</h2>
                <p class="mt-1 text-sm text-slate-500">Télécharge une copie complète de ton CRM (prospects, tâches, comptes, tickets et réglages), au format JSON. Le même fichier peut être réimporté.</p>
                <div class="mt-5 flex flex-wrap gap-3">
                    <x-button variant="secondary" :href="route('crm.api.export')"><x-icon name="download" class="h-4 w-4"/> Exporter mes données</x-button>
                </div>
            </section>
        @endunless
    </div>
</x-layouts.app>
