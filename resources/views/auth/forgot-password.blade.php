<x-layouts.guest title="Mot de passe oublié">
    <h1 class="font-display text-2xl font-bold text-slate-800">Mot de passe oublié</h1>
    <p class="mt-1 text-sm text-slate-500">Indique ton e-mail : tu recevras un lien pour choisir un nouveau mot de passe.</p>

    <div class="mt-6"><x-flash :hide-errors="true"/></div>

    <form method="POST" action="{{ route('password.email') }}" class="space-y-4">
        @csrf
        <x-field name="email" label="E-mail" type="email" autocomplete="username" required autofocus/>
        <x-button class="w-full">Envoyer le lien</x-button>
    </form>
    <a href="{{ route('login') }}" class="mt-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-800"><x-icon name="arrow-left" class="h-4 w-4"/> Retour à la connexion</a>
</x-layouts.guest>
