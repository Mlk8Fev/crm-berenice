@props(['name', 'label', 'type' => 'text', 'value' => null, 'autocomplete' => null, 'reveal' => false, 'bag' => 'default', 'hint' => null])
@php($error = $errors->getBag($bag)->first($name))
<div {{ $attributes->only('class') }}>
    <label for="{{ $name }}" class="block text-sm font-medium text-slate-700">{{ $label }}</label>
    @if ($reveal)
        <div x-data="reveal" class="relative mt-1">
            <input id="{{ $name }}" name="{{ $name }}" x-bind:type="type" type="password" @if($autocomplete) autocomplete="{{ $autocomplete }}" @endif
                {{ $attributes->except('class') }}
                class="w-full rounded-xl border bg-white px-3 py-2 pr-20 text-sm shadow-sm focus:outline-none focus:ring-2 {{ $error ? 'border-red-300 focus:border-red-400 focus:ring-red-200' : 'border-slate-200 focus:border-emerald-400 focus:ring-emerald-200' }}">
            <button type="button" x-on:click="toggle" x-text="label" class="absolute inset-y-0 right-0 px-3 text-xs font-semibold text-slate-500 hover:text-slate-700">Afficher</button>
        </div>
    @else
        <input id="{{ $name }}" name="{{ $name }}" type="{{ $type }}" value="{{ $value ?? old($name) }}" @if($autocomplete) autocomplete="{{ $autocomplete }}" @endif
            {{ $attributes->except('class') }}
            class="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 {{ $error ? 'border-red-300 focus:border-red-400 focus:ring-red-200' : 'border-slate-200 focus:border-emerald-400 focus:ring-emerald-200' }}">
    @endif
    @if ($hint)<p class="mt-1 text-xs text-slate-500">{{ $hint }}</p>@endif
    @if ($error)<p class="mt-1 text-xs font-medium text-red-700">{{ $error }}</p>@endif
</div>
