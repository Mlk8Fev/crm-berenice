@props(['title' => null, 'heading' => null])
@php($user = auth()->user())
<!DOCTYPE html>
<html lang="fr">
<head>
    <x-head :title="$title"/>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body x-data="shell" class="min-h-screen bg-slate-50 font-sans text-slate-800 antialiased">
    {{-- Overlay mobile --}}
    <div x-show="sidebarOpen" x-cloak x-transition.opacity x-on:click="closeSidebar" class="fixed inset-0 z-30 bg-slate-900/40 md:hidden"></div>

    {{-- Sidebar : contenu selon le type de compte --}}
    <aside x-bind:class="sidebarClass" class="fixed inset-y-0 left-0 z-40 flex w-64 -translate-x-full flex-col border-r border-slate-200 bg-white transition-transform md:translate-x-0">
        <div class="flex h-16 items-center gap-3 border-b border-slate-200 px-5">
            <div class="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm"><x-icon name="grid" class="h-5 w-5"/></div>
            <div class="min-w-0">
                <div class="truncate font-display text-base font-bold text-slate-800">{{ config('app.name') }}</div>
                <div class="truncate text-xs text-slate-500">{{ $user->isAdmin() ? 'Administration' : $user->workspace?->name }}</div>
            </div>
        </div>
        <nav class="flex-1 space-y-1 p-3 text-sm font-medium">
            @if ($user->isAdmin())
                @include('partials.sidebar-admin')
            @else
                @include('partials.sidebar-user')
            @endif
        </nav>
        <div class="border-t border-slate-200 p-3">
            <div class="px-3 pb-2 text-xs text-slate-500">{{ $user->name }}<br>{{ $user->email }}</div>
            <form method="POST" action="{{ route('logout') }}">
                @csrf
                <button class="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                    <x-icon name="logout" class="h-4 w-4"/> Déconnexion
                </button>
            </form>
        </div>
    </aside>

    <div class="md:pl-64">
        <header class="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
            <button type="button" x-on:click="toggleSidebar" class="rounded-xl border border-slate-200 p-2 text-slate-700 md:hidden" aria-label="Menu"><x-icon name="menu" class="h-5 w-5"/></button>
            <h1 class="truncate font-display text-lg font-bold text-slate-800">{{ $heading ?? $title }}</h1>
            <div class="ml-auto flex items-center gap-2">{{ $actions ?? '' }}</div>
        </header>
        <main class="mx-auto max-w-7xl px-4 py-6 sm:px-6">
            <x-flash/>
            {{ $slot }}
        </main>
    </div>
</body>
</html>
