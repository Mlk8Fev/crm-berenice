# CRM Bérénice

Plateforme CRM multi-espaces : un admin crée des espaces personnels, chaque titulaire gère son CRM seul, dans son propre périmètre.

**Phase expérimentale** : un seul espace (Bérénice), hébergement mutualisé Hostinger.

## Stack

Référentiel « Boussole » (voir le PDF stack-frontend-listing-v2) :

| Couche | Choix |
| --- | --- |
| Backend | Laravel 12, PHP 8.2+, MySQL 8 |
| Pages plateforme | Blade SSR + Tailwind CSS v4 (Vite uniquement) + Alpine.js (build CSP, via npm) |
| Page CRM | Logique de l'ancien `CRM Yango Food.html`, reprise telle quelle (`resources/js/crm/legacy.js`) |
| Icônes | SVG inline (`resources/views/components/icon.blade.php`) |

## Architecture

```
Navigateur ──► Laravel ──► MySQL
  /connexion, /mot-de-passe-oublie, /premiere-connexion   (auth)
  /admin/*                                                (panneau admin, Blade)
  /compte                                                 (mot de passe, sessions, export)
  /crm  +  /crm/api/*                                     (le CRM de l'espace)
```

### Le CRM : reprise de l'ancien fichier

L'ancien fichier enregistrait via `c.use("db")` (API type Firestore). `resources/js/crm/bridge.js` reproduit
exactement cette interface au-dessus de `fetch()` vers `/crm/api/*`. Le code métier (~1 400 lignes) n'a pas changé :
il a été extrait automatiquement (CSS → `resources/css/crm.css`, markup → `resources/views/crm/partials/legacy-markup.blade.php`,
JS → `resources/js/crm/legacy.js`). Les modules pourront ensuite être réécrits un par un en Blade.

### Cloisonnement des espaces

- Chaque table CRM (`prospects`, `taches`, `comptes`, `tickets`, `workspace_settings`) porte un `workspace_id`.
- Le trait `App\Models\Concerns\BelongsToWorkspace` ajoute un filtre global et remplit `workspace_id` à la création.
- Sans espace actif, toute requête sur ces modèles **échoue** (`CurrentWorkspace::idOrFail()`) au lieu de tout renvoyer.
- Les tests `tests/Feature/WorkspaceIsolationTest.php` vérifient l'étanchéité.
- Le passage futur à « une base par espace » (sur VPS) ne touche que ce trait et `CurrentWorkspace`.

### Sécurité

- Connexion bloquée 15 min après 5 essais ratés ; « mot de passe oublié » par e-mail (réponse identique que le compte existe ou non).
- Mot de passe provisoire obligatoirement changé à la première connexion ; 10 caractères min., lettres + chiffres ; en production, refus des mots de passe ayant fuité.
- Sessions en base, chiffrées ; liste des appareils et « déconnecter les autres appareils ».
- Données CRM chiffrées au repos (`encrypted:array`) : **APP_KEY doit être sauvegardée**, sans elle les données sont illisibles.
- CSP stricte (aucun script inline, Alpine en build CSP), `X-Frame-Options: DENY`, HSTS en HTTPS.
- Journal d'audit (`audit_logs`), purgé après 180 jours. L'admin voit des volumes, jamais le contenu des espaces.

## Développement local

```bash
composer install
npm install
cp .env.example .env && php artisan key:generate
mysql -uroot -e "CREATE DATABASE crm_berenice CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
php artisan migrate --seed
composer run dev          # serveur Laravel + Vite
```

Comptes de développement (seeder, jamais en production) :

- Admin : `admin@crm.test` / `admin12345`
- Espace Bérénice : `berenice@crm.test` / `berenice123`

Les e-mails partent dans `storage/logs/laravel.log` (`MAIL_MAILER=log`).

Tests : `php artisan test`

## Migrer les données de l'ancien CRM

1. Ouvrir `legacy/CRM Yango Food (export).html` dans le **même navigateur** que d'habitude
   (même copie de l'ancien fichier, avec un bouton « Exporter mes données (JSON) » en bas à gauche).
2. Cliquer sur le bouton : un fichier `crm-export-AAAA-MM-JJ.json` est téléchargé.
3. Dans la nouvelle app : barre du haut › **Importer des données** › choisir le fichier.

Si l'ancien CRM est utilisé comme artifact publié sur claude.ai (et non en fichier local), ses données sont dans
l'artifact : il faut y ajouter le même bouton (le code est en fin de `legacy/CRM Yango Food (export).html`).

## Déploiement sur Hostinger (mutualisé)

À vérifier d'abord dans hPanel : **PHP 8.2+** (Avancé › Configuration PHP), **accès SSH**, **Git**.

1. **Base de données** : hPanel › Bases de données › créer une base MySQL + utilisateur. Noter nom, utilisateur, mot de passe.
2. **Code** (via SSH). Le dépôt GitHub est privé : le serveur a besoin d'une clé de déploiement (lecture seule).
   ```bash
   ssh-keygen -t ed25519 -C "hostinger-crm" -f ~/.ssh/id_ed25519 -N ""
   cat ~/.ssh/id_ed25519.pub
   ```
   Copier la clé affichée dans GitHub › dépôt `crm-berenice` › Settings › Deploy keys › Add deploy key
   (ne pas cocher « Allow write access »). Puis :
   ```bash
   cd ~/domains/TON-DOMAINE
   git clone git@github.com:Mlk8Fev/crm-berenice.git crm
   cd crm
   composer install --no-dev --optimize-autoloader
   ```
   Les assets compilés (`public/build`) sont versionnés : pas besoin de Node sur le serveur.
   Après chaque modification du front en local : `npm run build`, puis commit.
3. **Dossier public** : faire pointer le domaine vers `crm/public` :
   ```bash
   cd ~/domains/TON-DOMAINE
   mv public_html public_html.old
   ln -s ~/domains/TON-DOMAINE/crm/public public_html
   ```
4. **Configuration** : `cp .env.example .env` puis renseigner :
   ```
   APP_ENV=production
   APP_DEBUG=false
   APP_URL=https://TON-DOMAINE
   DB_DATABASE=...  DB_USERNAME=...  DB_PASSWORD=...
   SESSION_SECURE_COOKIE=true
   MAIL_MAILER=smtp
   MAIL_HOST=smtp.hostinger.com
   MAIL_PORT=465
   MAIL_SCHEME=smtps
   MAIL_USERNAME=contact@TON-DOMAINE
   MAIL_PASSWORD=...
   MAIL_FROM_ADDRESS=contact@TON-DOMAINE
   ```
5. **Initialisation** :
   ```bash
   php artisan key:generate        # UNE SEULE FOIS. Sauvegarder APP_KEY hors du serveur.
   php artisan migrate --force
   php artisan crm:create-admin ton@email.com
   php artisan config:cache && php artisan route:cache && php artisan view:cache
   ```
6. **Cron** : hPanel › Avancé › Tâches Cron, chaque minute :
   ```
   cd ~/domains/TON-DOMAINE/crm && php artisan schedule:run >> /dev/null 2>&1
   ```
7. **HTTPS** : activer le SSL gratuit dans hPanel.

Mise à jour ensuite : `git pull && composer install --no-dev -o && php artisan migrate --force && php artisan optimize`.

## Feuille de route

- Phase 0 — Fondations : ✅ Laravel, connexion, panneau admin, CRM migré sur MySQL
- Phase 1 — Mise en ligne Hostinger, import des données de Bérénice, retours d'usage
- Phase 2 — Réécriture progressive des modules en Blade (pipeline, relances…)
- En suspens — Innovations (⌘K, kanban, alertes, PWA, IA), une base par espace sur VPS
