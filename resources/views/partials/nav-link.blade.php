@php($active = request()->routeIs($match))
<a href="{{ $href }}" @class([
    'flex items-center gap-3 rounded-xl px-3 py-2',
    'bg-emerald-50 text-emerald-700' => $active,
    'text-slate-700 hover:bg-slate-50' => ! $active,
])><x-icon :name="$icon" class="h-4 w-4"/> {{ $label }}</a>
