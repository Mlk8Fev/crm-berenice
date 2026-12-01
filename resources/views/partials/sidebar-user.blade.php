@include('partials.nav-link', ['href' => route('crm'), 'match' => 'crm', 'icon' => 'home', 'label' => 'Mon CRM'])
@include('partials.nav-link', ['href' => route('account.show'), 'match' => 'account.*', 'icon' => 'user', 'label' => 'Mon compte'])
