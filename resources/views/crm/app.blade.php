<!DOCTYPE html>
<html lang="fr">
<head>
    <x-head title="Mon CRM"/>
    @vite(['resources/css/crm.css', 'resources/js/crm/app.js'])
</head>
<body>
<div id="crm-root" hidden
     data-workspace="{{ $workspace->name }}"
     data-api="{{ url('crm/api') }}"
     data-login="{{ route('login') }}"></div>

{{-- Barre de l'espace : compte, import, déconnexion --}}
<div class="spacebar">
    <div class="spacebar-in">
        <span class="spacebar-name">{{ $workspace->name }}</span>
        <nav class="spacebar-links">
            <button type="button" class="btn small" id="importOpen">Importer des données</button>
            <a class="btn small" href="{{ route('account.show') }}">Mon compte</a>
            <form method="POST" action="{{ route('logout') }}">
                @csrf
                <button class="btn small">Déconnexion</button>
            </form>
        </nav>
    </div>
</div>

@if (session('status'))
    <div class="wrap" style="padding-bottom:0"><div class="banner">{{ session('status') }}</div></div>
@endif

@include('crm.partials.legacy-markup')

<dialog id="importDlg">
    <h2>Importer des données</h2>
    <p>Choisis le fichier JSON exporté depuis l’ancien CRM (bouton « Exporter mes données ») ou depuis « Mon compte ». Les éléments déjà présents avec le même identifiant sont remplacés, les autres sont ajoutés.</p>
    <div class="field"><label for="importFile">Fichier JSON</label><input type="file" id="importFile" accept="application/json,.json"></div>
    <div id="importPrev"></div>
    <div class="row-actions"><button class="btn primary" id="importGo" disabled>Importer</button><button class="btn" id="importCancel">Annuler</button></div>
</dialog>
</body>
</html>
