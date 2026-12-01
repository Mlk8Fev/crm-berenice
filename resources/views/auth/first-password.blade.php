<x-layouts.guest title="Première connexion">
    <h1 class="font-display text-2xl font-bold text-slate-800">Bienvenue, {{ auth()->user()->name }}</h1>
    <p class="mt-1 text-sm text-slate-500">Avant d’accéder à ton espace, remplace le mot de passe provisoire par le tien.</p>

    <form method="POST" action="{{ route('password.first.update') }}" class="mt-6 space-y-4">
        @csrf
        @method('PUT')
        <x-field name="current_password" label="Mot de passe provisoire" :reveal="true" autocomplete="current-password" required autofocus/>
        <x-field name="password" label="Nouveau mot de passe" :reveal="true" autocomplete="new-password" required hint="Au moins 10 caractères, avec des lettres et des chiffres."/>
        <x-field name="password_confirmation" label="Confirmer le nouveau mot de passe" :reveal="true" autocomplete="new-password" required/>
        <x-button class="w-full">Enregistrer et continuer</x-button>
    </form>
    <form method="POST" action="{{ route('logout') }}" class="mt-4 text-center">
        @csrf
        <button class="text-sm font-medium text-slate-500 hover:text-slate-700">Se déconnecter</button>
    </form>
</x-layouts.guest>
