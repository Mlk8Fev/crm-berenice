<x-layouts.guest title="Connexion">
    <h1 class="font-display text-2xl font-bold text-slate-800">Connexion</h1>
    <p class="mt-1 text-sm text-slate-500">Accède à ton espace CRM.</p>

    <div class="mt-6">
        <x-flash :hide-errors="true"/>
    </div>

    <form method="POST" action="{{ route('login') }}" class="space-y-4">
        @csrf
        <x-field name="email" label="E-mail" type="email" autocomplete="username" required autofocus/>
        <x-field name="password" label="Mot de passe" :reveal="true" autocomplete="current-password" required/>
        <div class="flex items-center justify-between gap-3">
            <label class="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" name="remember" class="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-200">
                Rester connecté
            </label>
            <a href="{{ route('password.request') }}" class="text-sm font-medium text-emerald-700 hover:text-emerald-600">Mot de passe oublié ?</a>
        </div>
        <x-button class="w-full">Se connecter</x-button>
    </form>
    <p class="mt-6 text-center text-xs text-slate-500">Pas encore d’espace ? Ton administrateur te le crée et te transmet tes accès.</p>
</x-layouts.guest>
