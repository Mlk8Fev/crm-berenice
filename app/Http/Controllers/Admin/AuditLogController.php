<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Illuminate\View\View;

/** Journal de la plateforme : connexions et actions d'administration (pas le contenu CRM). */
class AuditLogController extends Controller
{
    public function index(): View
    {
        $logs = AuditLog::with(['user', 'workspace'])
            ->where('action', 'not like', 'crm.record.%')
            ->latest('created_at')
            ->paginate(40);

        return view('admin.audit.index', ['logs' => $logs]);
    }
}
