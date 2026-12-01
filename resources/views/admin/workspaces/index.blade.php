<x-layouts.app title="Espaces">
    <x-slot:actions>
        <x-button :href="route('admin.workspaces.create')"><x-icon name="plus" class="h-4 w-4"/> <span class="hidden sm:inline">Créer un espace</span></x-button>
    </x-slot:actions>

    <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
        @foreach ([['Espaces', $stats['total'], 'grid', 'emerald'], ['Actifs', $stats['active'], 'shield', 'emerald'], ['Suspendus', $stats['suspended'], 'lock', 'red'], ['Vus cette semaine', $stats['seen7d'], 'chart', 'sky']] as [$label, $value, $icon, $color])
            <div class="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div @class(['flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl',
                    'bg-emerald-100 text-emerald-600' => $color === 'emerald',
                    'bg-red-100 text-red-600' => $color === 'red',
                    'bg-sky-100 text-sky-600' => $color === 'sky'])><x-icon :name="$icon" class="h-5 w-5"/></div>
                <div>
                    <div class="text-xs text-slate-500">{{ $label }}</div>
                    <div class="mt-1 text-2xl font-semibold text-slate-800">{{ $value }}</div>
                </div>
            </div>
        @endforeach
    </div>

    <section class="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
        @if ($workspaces->isEmpty())
            <div class="p-10 text-center">
                <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600"><x-icon name="grid" class="h-6 w-6"/></div>
                <h2 class="mt-4 font-display text-lg font-bold text-slate-800">Aucun espace pour l’instant</h2>
                <p class="mt-1 text-sm text-slate-500">Crée le premier espace CRM et transmets ses accès à son titulaire.</p>
                <x-button class="mt-5" :href="route('admin.workspaces.create')">Créer un espace</x-button>
            </div>
        @else
            <div class="overflow-x-auto">
                <table class="w-full min-w-[720px] text-left text-sm">
                    <thead class="border-b border-slate-200 text-xs text-slate-500">
                        <tr>
                            <th class="px-4 py-3 font-semibold">Espace</th>
                            <th class="px-4 py-3 font-semibold">Titulaire</th>
                            <th class="px-4 py-3 font-semibold">Statut</th>
                            <th class="px-4 py-3 font-semibold">Dernière connexion</th>
                            <th class="px-4 py-3 text-right font-semibold">Shops</th>
                            <th class="px-4 py-3 text-right font-semibold">Tâches</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        @foreach ($workspaces as $workspace)
                            <tr class="hover:bg-slate-50">
                                <td class="px-4 py-3"><a href="{{ route('admin.workspaces.show', $workspace) }}" class="font-semibold text-slate-800 hover:text-emerald-700">{{ $workspace->name }}</a></td>
                                <td class="px-4 py-3 text-slate-600">{{ $workspace->owner?->name }}<div class="text-xs text-slate-500">{{ $workspace->owner?->email }}</div></td>
                                <td class="px-4 py-3">@include('admin.partials.status-badge')</td>
                                <td class="px-4 py-3 text-slate-600">{{ $workspace->owner?->last_login_at?->diffForHumans() ?? 'Jamais' }}</td>
                                <td class="px-4 py-3 text-right tabular-nums text-slate-700">{{ $usage[$workspace->id]['prospects'] ?? 0 }}</td>
                                <td class="px-4 py-3 text-right tabular-nums text-slate-700">{{ $usage[$workspace->id]['taches'] ?? 0 }}</td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            </div>
        @endif
    </section>
</x-layouts.app>
