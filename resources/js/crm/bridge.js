// Pont entre l'ancien CRM et l'API Laravel.
//
// L'ancien fichier parlait à une plateforme via `c.use("db")` et `c.use("downloads")`,
// avec une petite API de type Firestore : collection(name).doc(id).set()/delete(),
// onSnapshot(), doc("config/reglages"). On reproduit exactement cette interface,
// au-dessus de fetch() vers /crm/api/*. Le code métier n'a pas eu à changer.

const root = document.getElementById('crm-root');
const API = root?.dataset.api ?? '/crm/api';
const csrf = document.querySelector('meta[name="csrf-token"]')?.content ?? '';

class ApiError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
        this.code = status === 413 ? 'quota_exceeded' : 'http_' + status;
    }
}

/** Session expirée, mot de passe à changer ou espace suspendu : on renvoie vers la connexion. */
function handleAuthFailure(status) {
    if (status === 401 || status === 419 || status === 423) {
        window.location.href = root?.dataset.login ?? '/connexion';
        return true;
    }
    if (status === 403) {
        window.location.reload();
        return true;
    }
    return false;
}

async function request(method, path, body) {
    const payload = body === undefined ? undefined : JSON.stringify(body);
    const response = await fetch(API + path, {
        method,
        credentials: 'same-origin',
        headers: {
            Accept: 'application/json',
            'X-CSRF-TOKEN': csrf,
            'X-Requested-With': 'XMLHttpRequest',
            ...(payload ? { 'Content-Type': 'application/json' } : {}),
        },
        body: payload,
    });
    if (!response.ok) {
        handleAuthFailure(response.status);
        let message = 'Erreur ' + response.status;
        try { message = (await response.json()).message || message; } catch (e) { /* corps vide */ }
        throw new ApiError(response.status, message);
    }
    return response.status === 204 ? null : response.json();
}

/* ---------- chargement initial (un seul appel pour tout l'espace) ---------- */

let snapshotPromise = null;
const loadSnapshot = () => (snapshotPromise ??= request('GET', '/data'));

const docSnapshot = (doc) => {
    const { id, ...data } = doc;
    return { id, data: () => data };
};

/* ---------- écritures en attente : avertir avant de quitter ---------- */

let pending = 0;
const track = (promise) => {
    pending++;
    return promise.finally(() => { pending--; });
};
window.addEventListener('beforeunload', (e) => {
    if (pending > 0) {
        e.preventDefault();
        e.returnValue = '';
    }
});

/* ---------- interface « db » attendue par l'ancien CRM ---------- */

const db = {
    collection(name) {
        return {
            doc(id) {
                const path = '/' + encodeURIComponent(name) + '/' + encodeURIComponent(id);
                return {
                    set: (data) => track(request('PUT', path, { data })),
                    delete: () => track(request('DELETE', path)),
                };
            },
            onSnapshot(onNext, onError) {
                loadSnapshot()
                    .then((snap) => onNext({ docs: (snap[name] || []).map(docSnapshot) }))
                    .catch((e) => onError && onError(e));
                return () => {};
            },
        };
    },
    doc(path) {
        if (path !== 'config/reglages') throw new Error('Document inconnu : ' + path);
        return {
            set: (data) => track(request('PUT', '/config', { data })),
            onSnapshot(onNext, onError) {
                loadSnapshot()
                    .then((snap) => {
                        const cfg = snap.cfg && Object.keys(snap.cfg).length ? snap.cfg : null;
                        onNext({ exists: !!cfg, data: () => cfg || {} });
                    })
                    .catch((e) => onError && onError(e));
                return () => {};
            },
        };
    },
};

/* ---------- interface « downloads » : téléchargement navigateur ---------- */

const downloads = {
    async save({ filename, data }) {
        const blob = data instanceof Blob ? data : new Blob([data], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
};

export const bridge = {
    workspaceName: root?.dataset.workspace ?? 'Mon espace',
    async use(capability) {
        if (capability === 'db') return db;
        if (capability === 'downloads') return downloads;
        throw new Error('Capacité indisponible : ' + capability);
    },
};

/* ---------- import d'un export de l'ancien CRM ---------- */

/** Accepte l'export JSON de l'ancien fichier (v2 ou v1) ou un export de cette app. */
export function normalizeImport(raw) {
    if (raw && Array.isArray(raw.items)) {
        return { cfg: raw.goals || {}, prospects: raw.items, taches: [], comptes: [], tickets: [] };
    }
    const out = { cfg: raw?.cfg || {} };
    for (const col of ['prospects', 'taches', 'comptes', 'tickets']) {
        out[col] = Array.isArray(raw?.[col]) ? raw[col] : [];
    }
    return out;
}

export async function importData(payload) {
    return request('POST', '/import', payload);
}
