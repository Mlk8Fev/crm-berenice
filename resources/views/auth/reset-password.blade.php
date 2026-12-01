<x-layouts.guest title="Nouveau mot de passe">
    <h1 class="font-display text-2xl font-bold text-slate-800">Nouveau mot de passe</h1>
    <p class="mt-1 text-sm text-slate-500">Au moins 10 caractères, avec des lettres et des chiffres.</p>

    <form method="POST" action="{{ route('password.store') }}" class="mt-6 space-y-4">
        @csrf
        <input type="hidden" name="token" value="{{ $token }}">
        <x-field name="email" label="E-mail" type="email" :value="old('email', $email)" autocomplete="username" required/>
        <x-field name="password" label="Nouveau mot de passe" :reveal="true" autocomplete="new-password" required autofocus/>
        <x-field name="password_confirmation" label="Confirmer le mot de passe" :reveal="true" autocomplete="new-password" required/>
        <x-button class="w-full">Enregistrer</x-button>
    </form>
</x-layouts.guest>
