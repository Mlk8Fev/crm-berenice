@if (session('credentials'))
    <div class="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
        <div class="flex items-start gap-3">
            <div class="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700"><x-icon name="key" class="h-5 w-5"/></div>
            <div class="min-w-0 flex-1">
                <h2 class="font-semibold text-amber-900">Accès à transmettre au titulaire</h2>
                <p class="mt-1 text-sm text-amber-800">Ce mot de passe provisoire ne sera plus jamais affiché. Le titulaire devra le changer à sa première connexion.</p>
                <div x-data="copyable" class="mt-4 flex flex-wrap items-center gap-3">
                    <div x-ref="source" class="rounded-xl border border-amber-200 bg-white px-4 py-3 font-mono text-sm text-slate-800">Adresse : {{ url('/') }}<br>E-mail : {{ session('credentials.email') }}<br>Mot de passe provisoire : {{ session('credentials.password') }}</div>
                    <button type="button" x-on:click="copy" class="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100">
                        <x-icon name="copy" class="h-4 w-4"/> <span x-text="label">Copier</span>
                    </button>
                </div>
            </div>
        </div>
    </div>
@endif
