<x-layouts.app title="Créer un espace">
    <div class="max-w-2xl">
        <form method="POST" action="{{ route('admin.workspaces.store') }}" class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            @csrf
            <h2 class="font-display text-lg font-bold text-slate-800">Nouvel espace CRM</h2>
            <p class="mt-1 text-sm text-slate-500">L’espace est créé vide, avec un mot de passe provisoire pour son titulaire. Il aura accès à tout son CRM, et à rien d’autre.</p>
            <div class="mt-6 space-y-4">
                <x-field name="workspace_name" label="Nom de l’espace" placeholder="Ex. Bérénice — Yango Food" required autofocus/>
                <div class="grid gap-4 sm:grid-cols-2">
                    <x-field name="owner_name" label="Nom du titulaire" required/>
                    <x-field name="owner_email" label="E-mail du titulaire" type="email" required/>
                </div>
            </div>
            <div class="mt-6 flex flex-wrap gap-3">
                <x-button>Créer l’espace</x-button>
                <x-button variant="secondary" :href="route('admin.workspaces.index')">Annuler</x-button>
            </div>
        </form>
    </div>
</x-layouts.app>
