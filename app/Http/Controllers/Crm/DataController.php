<?php

namespace App\Http\Controllers\Crm;

use App\Http\Controllers\Controller;
use App\Http\Requests\CrmDocumentRequest;
use App\Models\AuditLog;
use App\Models\Crm\Collections;
use App\Models\WorkspaceSetting;
use App\Support\CurrentWorkspace;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

/**
 * API JSON du CRM. Toutes les requêtes passent par les modèles cloisonnés :
 * un espace ne peut lire ni écrire que ses propres documents.
 */
class DataController extends Controller
{
    private const UID = '/^[A-Za-z0-9_-]{1,64}$/';

    /** Tout l'espace en une fois : le CRM travaille en mémoire comme avant. */
    public function index(): JsonResponse
    {
        return response()->json($this->snapshot());
    }

    public function upsert(CrmDocumentRequest $request, string $collection, string $uid): JsonResponse
    {
        abort_unless(preg_match(self::UID, $uid), 422, 'Identifiant invalide.');
        $model = Collections::model($collection);

        $data = $request->input('data');
        unset($data['id']);

        $record = $model::firstOrNew(['uid' => $uid]);
        $created = ! $record->exists;
        $record->data = $data;
        $record->save();

        if ($created) {
            AuditLog::record('crm.record.create', "{$collection}/{$uid}");
        }

        return response()->json(['ok' => true]);
    }

    public function destroy(string $collection, string $uid): Response
    {
        abort_unless(preg_match(self::UID, $uid), 422, 'Identifiant invalide.');
        $model = Collections::model($collection);

        if ($model::where('uid', $uid)->delete()) {
            AuditLog::record('crm.record.delete', "{$collection}/{$uid}");
        }

        return response()->noContent();
    }

    public function saveConfig(CrmDocumentRequest $request): JsonResponse
    {
        $setting = WorkspaceSetting::firstOrNew();
        $setting->data = $request->input('data');
        $setting->save();

        return response()->json(['ok' => true]);
    }

    /**
     * Import d'un export de l'ancien CRM : {cfg, prospects[], taches[], comptes[], tickets[]}.
     * Fusion : un document existant (même id) est remplacé, les autres sont ajoutés.
     */
    public function import(Request $request): JsonResponse
    {
        $payload = $request->validate([
            'cfg' => ['nullable', 'array'],
            'prospects' => ['nullable', 'array'],
            'taches' => ['nullable', 'array'],
            'comptes' => ['nullable', 'array'],
            'tickets' => ['nullable', 'array'],
        ]);

        $counts = DB::transaction(function () use ($payload) {
            $counts = [];
            foreach (Collections::MAP as $collection => $model) {
                $counts[$collection] = 0;
                foreach ($payload[$collection] ?? [] as $doc) {
                    $uid = is_array($doc) ? (string) ($doc['id'] ?? '') : '';
                    if (! preg_match(self::UID, $uid)) {
                        continue;
                    }
                    unset($doc['id']);
                    $record = $model::firstOrNew(['uid' => $uid]);
                    $record->data = $doc;
                    $record->save();
                    $counts[$collection]++;
                }
            }

            if (! empty($payload['cfg'])) {
                $setting = WorkspaceSetting::firstOrNew();
                $setting->data = array_merge($setting->data ?? [], $payload['cfg']);
                $setting->save();
            }

            return $counts;
        });

        AuditLog::record('crm.import', json_encode($counts));

        return response()->json(['ok' => true, 'imported' => $counts]);
    }

    /** Sauvegarde personnelle : tout l'espace au format d'import. */
    public function export(CurrentWorkspace $current): Response
    {
        AuditLog::record('crm.export');
        $name = 'crm-'.$current->get()->slug.'-'.now()->format('Y-m-d').'.json';

        return response(json_encode($this->snapshot(), JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), 200, [
            'Content-Type' => 'application/json; charset=utf-8',
            'Content-Disposition' => 'attachment; filename="'.$name.'"',
        ]);
    }

    private function snapshot(): array
    {
        $out = ['cfg' => WorkspaceSetting::first()?->data ?? new \stdClass];
        foreach (Collections::MAP as $collection => $model) {
            $out[$collection] = $model::orderBy('id')->get()->map->toDocument()->values();
        }

        return $out;
    }
}
