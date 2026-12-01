@props(['hideErrors' => false])
@if (session('status'))
    <div x-data="dismissible" x-show="shown" class="mb-6 flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
        <span>{{ session('status') }}</span>
        <button type="button" x-on:click="dismiss" class="text-emerald-700 hover:text-emerald-900" aria-label="Fermer"><x-icon name="close" class="h-4 w-4"/></button>
    </div>
@endif
@if ($errors->any() && ! $hideErrors)
    <div class="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
        @foreach ($errors->all() as $error)
            <div>{{ $error }}</div>
        @endforeach
    </div>
@endif
