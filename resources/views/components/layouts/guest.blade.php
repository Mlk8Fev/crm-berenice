@props(['title' => null])
<!DOCTYPE html>
<html lang="fr">
<head>
    <x-head :title="$title"/>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="min-h-screen bg-slate-50 font-sans text-slate-800 antialiased">
    <main class="flex min-h-screen items-center justify-center px-4 py-12">
        <div class="w-full max-w-md">
            <div class="mb-8 flex items-center justify-center gap-3">
                <div class="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                    <x-icon name="grid" class="h-5 w-5"/>
                </div>
                <span class="font-display text-xl font-bold text-slate-800">{{ config('app.name') }}</span>
            </div>
            <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                {{ $slot }}
            </div>
        </div>
    </main>
</body>
</html>
