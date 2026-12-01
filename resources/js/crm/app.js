// Point d'entrée de la page CRM : la logique de l'ancien fichier + l'import de données.
import './legacy.js';
import { importData, normalizeImport } from './bridge.js';

const $ = (s) => document.querySelector(s);

/* Titre de la barre du haut = module actif (l'ancien CRM tient aria-selected à jour dans #tabs). */
const syncTitle = () => {
    const active = document.querySelector('#tabs button[aria-selected="true"]');
    if (!active) return;
    const label = active.textContent.trim();
    if ($('#viewTitle').textContent !== label) {
        $('#viewTitle').textContent = label;
        document.title = label + ' · ' + document.title.split(' · ').slice(-1)[0];
    }
};
new MutationObserver(syncTitle).observe($('#tabs'), { subtree: true, attributes: true, attributeFilter: ['aria-selected'] });
syncTitle();
const LABELS = { prospects: 'Shops & enseignes', taches: 'Tâches', comptes: 'Grands comptes', tickets: 'Tickets' };

const dlg = $('#importDlg');
let parsed = null;

const reset = () => {
    parsed = null;
    $('#importFile').value = '';
    $('#importPrev').innerHTML = '';
    $('#importGo').disabled = true;
};

$('#importOpen').addEventListener('click', () => { reset(); dlg.showModal(); });
$('#importCancel').addEventListener('click', () => dlg.close());

$('#importFile').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    parsed = null;
    $('#importGo').disabled = true;
    if (!file) return;
    try {
        parsed = normalizeImport(JSON.parse(await file.text()));
    } catch (err) {
        $('#importPrev').innerHTML = '<p class="banner lateb">Ce fichier n’est pas un export JSON valide.</p>';
        return;
    }
    const rows = Object.entries(LABELS)
        .map(([k, l]) => `<li><span>${l}</span><b>${parsed[k].length}</b></li>`).join('');
    const hasCfg = Object.keys(parsed.cfg).length > 0;
    const total = Object.keys(LABELS).reduce((n, k) => n + parsed[k].length, 0);
    $('#importPrev').innerHTML = `<ul class="import-sum">${rows}<li><span>Réglages (objectifs, statuts, messages…)</span><b>${hasCfg ? 'oui' : 'non'}</b></li></ul>`;
    $('#importGo').disabled = total === 0 && !hasCfg;
});

$('#importGo').addEventListener('click', async () => {
    if (!parsed) return;
    const btn = $('#importGo');
    btn.disabled = true;
    btn.textContent = 'Import en cours…';
    try {
        await importData(parsed);
        window.location.reload();
    } catch (err) {
        btn.disabled = false;
        btn.textContent = 'Importer';
        $('#importPrev').insertAdjacentHTML('beforeend', `<p class="banner lateb">Import impossible : ${String(err.message).replace(/[<>&]/g, '')}</p>`);
    }
});
