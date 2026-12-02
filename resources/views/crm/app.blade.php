@php
    $user = auth()->user();
    // Les modules de l'ancien CRM : `data-v` = la vue qu'il sait afficher.
    $groups = [
        'Mon quotidien' => [
            ['agenda', 'Ma journée', 'calendar'],
            ['taches', 'Tâches', 'check-square'],
            ['historique', 'Historique des tâches', 'history'],
            ['comptes', 'Grands comptes', 'building'],
        ],
        'Prospection' => [
            ['relances', 'Relances', 'bell'],
            ['pipeline', 'Pipeline', 'kanban'],
            ['base', 'Shops & enseignes', 'store'],
        ],
        'Outils' => [
            ['script', 'Script & objections', 'script'],
            ['messages', 'Messages', 'chat'],
        ],
        'Pilotage' => [
            ['stats', 'Tableau de bord', 'chart'],
        ],
    ];
@endphp
<!DOCTYPE html>
<html lang="fr" data-theme="light">
<head>
    <x-head title="Mon CRM"/>
    @vite(['resources/css/crm.css', 'resources/js/app.js', 'resources/js/crm/app.js'])
</head>
<body x-data="shell" class="min-h-screen text-slate-800">
<div id="crm-root" hidden
     data-workspace="{{ $workspace->name }}"
     data-api="{{ url('crm/api') }}"
     data-login="{{ route('login') }}"></div>

{{-- Overlay mobile --}}
<div x-show="sidebarOpen" x-cloak x-transition.opacity x-on:click="closeSidebar" class="fixed inset-0 z-30 bg-slate-900/40 md:hidden"></div>

{{-- Sidebar : les modules du CRM --}}
<aside x-bind:class="sidebarClass" class="fixed inset-y-0 left-0 z-40 flex w-64 -translate-x-full flex-col border-r border-slate-200 bg-white transition-transform md:translate-x-0">
    <div class="flex h-16 flex-shrink-0 items-center gap-3 border-b border-slate-200 px-5">
        <div class="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm"><x-icon name="grid" class="h-5 w-5"/></div>
        <div class="min-w-0">
            <div class="truncate font-display text-base font-bold text-slate-800">{{ config('app.name') }}</div>
            <div class="truncate text-xs text-slate-500">{{ $workspace->name }}</div>
        </div>
    </div>

    {{-- id="tabs" + boutons data-v : l'ancien CRM gère la navigation et l'état actif (aria-selected) --}}
    <nav id="tabs" x-on:click="closeSidebar" class="flex-1 space-y-0.5 overflow-y-auto p-3 text-sm font-medium" aria-label="Modules">
        @foreach ($groups as $label => $items)
            <p class="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400 first:pt-1">{{ $label }}</p>
            @foreach ($items as [$view, $name, $icon])
                <button type="button" data-v="{{ $view }}" aria-selected="{{ $view === 'agenda' ? 'true' : 'false' }}"
                        class="flex w-full cursor-pointer items-center gap-3 rounded-xl border-0 bg-transparent px-3 py-2 text-left text-slate-700 hover:bg-slate-50 aria-selected:bg-emerald-50 aria-selected:text-emerald-700">
                    <x-icon :name="$icon" class="h-4 w-4 flex-shrink-0"/> {{ $name }}
                </button>
            @endforeach
        @endforeach
    </nav>

    <div class="flex-shrink-0 space-y-0.5 border-t border-slate-200 p-3 text-sm font-medium">
        <button type="button" id="importOpen" class="flex w-full cursor-pointer items-center gap-3 rounded-xl border-0 bg-transparent px-3 py-2 text-left text-slate-700 hover:bg-slate-50">
            <x-icon name="upload" class="h-4 w-4"/> Importer des données
        </button>
        <a href="{{ route('account.show') }}" class="flex items-center gap-3 rounded-xl px-3 py-2 text-slate-700 no-underline hover:bg-slate-50">
            <x-icon name="user" class="h-4 w-4"/> Mon compte
        </a>
        <div class="px-3 pb-1 pt-3 text-xs text-slate-500">{{ $user->name }}<br>{{ $user->email }}</div>
        <form method="POST" action="{{ route('logout') }}" class="m-0">
            @csrf
            <button class="flex w-full cursor-pointer items-center gap-3 rounded-xl border-0 bg-transparent px-3 py-2 text-left text-slate-700 hover:bg-slate-50">
                <x-icon name="logout" class="h-4 w-4"/> Déconnexion
            </button>
        </form>
    </div>
</aside>

<div class="md:pl-64">
    {{-- Barre du haut : titre du module + ses actions (rendues par l'ancien CRM dans #actions) --}}
    <header class="z-20 border-b border-slate-200 bg-white/90 backdrop-blur md:sticky md:top-0">
        <div class="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
            <button type="button" x-on:click="toggleSidebar" class="cursor-pointer rounded-xl border border-slate-200 bg-white p-2 text-slate-700 md:hidden" aria-label="Menu">
                <x-icon name="menu" class="h-5 w-5"/>
            </button>
            <div class="min-w-0 flex-1">
                <p id="viewTitle" class="m-0 truncate font-display text-lg font-bold leading-tight text-slate-800">Ma journée</p>
                <p id="today" class="m-0 truncate text-xs text-slate-500"></p>
            </div>
            <div id="actions" class="row-actions w-full justify-start sm:w-auto sm:justify-end"></div>
        </div>
    </header>

    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        @if (session('status'))
            <div class="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{{ session('status') }}</div>
        @endif
        <div id="banner"></div>
        <div class="strip" id="strip"></div>
        <main id="view"><div class="list"><div class="empty">Chargement de ton espace…</div></div></main>
    </div>
</div>

@include('crm.partials.legacy-overlays')

<dialog id="importDlg">
    <h2>Importer des données</h2>
    <p>Choisis le fichier JSON exporté depuis l’ancien CRM (bouton « Exporter mes données ») ou depuis « Mon compte ». Les éléments déjà présents avec le même identifiant sont remplacés, les autres sont ajoutés.</p>
    <div class="field"><label for="importFile">Fichier JSON</label><input type="file" id="importFile" accept="application/json,.json"></div>
    <div id="importPrev"></div>
    <div class="row-actions"><button class="btn primary" id="importGo" disabled>Importer</button><button class="btn" id="importCancel">Annuler</button></div>
</dialog>
</body>
</html>
