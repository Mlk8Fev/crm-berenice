@include('partials.nav-link', ['href' => route('admin.workspaces.index'), 'match' => 'admin.workspaces.index', 'icon' => 'grid', 'label' => 'Espaces'])
@include('partials.nav-link', ['href' => route('admin.workspaces.create'), 'match' => 'admin.workspaces.create', 'icon' => 'plus', 'label' => 'Créer un espace'])
@include('partials.nav-link', ['href' => route('admin.audit.index'), 'match' => 'admin.audit.*', 'icon' => 'list', 'label' => 'Journal'])
@include('partials.nav-link', ['href' => route('account.show'), 'match' => 'account.*', 'icon' => 'user', 'label' => 'Mon compte'])
