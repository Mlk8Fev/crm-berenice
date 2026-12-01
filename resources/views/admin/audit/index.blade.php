<x-layouts.app title="Journal">
    <section class="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div class="overflow-x-auto">
            <table class="w-full min-w-[720px] text-left text-sm">
                <thead class="border-b border-slate-200 text-xs text-slate-500">
                    <tr>
                        <th class="px-4 py-3 font-semibold">Date</th>
                        <th class="px-4 py-3 font-semibold">Action</th>
                        <th class="px-4 py-3 font-semibold">Espace</th>
                        <th class="px-4 py-3 font-semibold">Compte</th>
                        <th class="px-4 py-3 font-semibold">Adresse IP</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse ($logs as $log)
                        <tr>
                            <td class="whitespace-nowrap px-4 py-3 text-slate-600">{{ $log->created_at->translatedFormat('j M Y, H:i') }}</td>
                            <td class="px-4 py-3 font-medium text-slate-800">@include('admin.partials.action-label', ['action' => $log->action])</td>
                            <td class="px-4 py-3 text-slate-600">{{ $log->workspace?->name ?? ($log->subject && str_starts_with($log->action, 'workspace.') ? $log->subject : '—') }}</td>
                            <td class="px-4 py-3 text-slate-600">{{ $log->user?->email ?? ($log->action === 'login.locked' ? $log->subject : '—') }}</td>
                            <td class="px-4 py-3 tabular-nums text-slate-500">{{ $log->ip_address }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="5" class="px-4 py-10 text-center text-slate-500">Le journal est vide.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </section>
    <div class="mt-4">{{ $logs->links() }}</div>
</x-layouts.app>
