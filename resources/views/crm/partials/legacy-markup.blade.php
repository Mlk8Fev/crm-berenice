{{-- Markup de l'ancien CRM, repris tel quel. --}}
@verbatim
<div class="wrap">
  <header class="top">
    <div>
      <h1>Mon espace</h1>
      <div class="sub" id="today"></div>
    </div>
    <div class="row-actions" id="actions"></div>
  </header>
  <div id="banner"></div>
  <div class="strip" id="strip"></div>
  <nav class="tabs" role="tablist" id="tabs">
    <button role="tab" data-v="agenda" aria-selected="true">Ma journée</button>
    <button role="tab" data-v="taches" aria-selected="false">Tâches</button>
    <button role="tab" data-v="comptes" aria-selected="false">Grands comptes</button>
    <span class="sep" aria-hidden="true"></span>
    <button role="tab" data-v="relances" aria-selected="false">Relances</button>
    <button role="tab" data-v="pipeline" aria-selected="false">Pipeline</button>
    <button role="tab" data-v="base" aria-selected="false">Shops & enseignes</button>
    <button role="tab" data-v="script" aria-selected="false">Script & objections</button>
    <button role="tab" data-v="messages" aria-selected="false">Messages</button>
    <button role="tab" data-v="stats" aria-selected="false">Tableau de bord</button>
  </nav>
  <main id="view"><div class="list"><div class="empty">Chargement de ton espace…</div></div></main>
</div>
<div class="alert" id="alert" role="alert" hidden></div>
<div class="scrim" id="scrim"></div>
<aside class="drawer" id="drawer" aria-hidden="true"></aside>
<div class="toast" id="toast" role="status"></div>

<dialog id="pasteDlg" class="wide">
  <h2>Coller une liste de shops</h2>
  <p>Copie tes lignes depuis Excel ou Sheets, <b>avec la ligne de titres</b>, et colle-les ici. Le CRM reconnaît chaque colonne par son titre (Nom, Catégorie, Commune, Téléphone, Adresse, Email), quel que soit leur ordre. Sans titres, il reconnaît les numéros, les catégories et les communes tout seul. Tu vérifies l'aperçu avant d'ajouter.</p>
  <div class="field"><textarea id="pasteTxt" rows="7" placeholder="Nom	Catégorie	Commune	Téléphone&#10;Bello shop	Beauty and cosmetics	Cocody	+225 07 87 05 60 80 / +225 01 02 38 36 94"></textarea></div>
  <div id="pastePrev"></div>
  <div class="row-actions"><button class="btn primary" id="pasteGo">Vérifier avant d'ajouter</button><button class="btn" id="pasteCancel">Annuler</button></div>
</dialog>

<dialog id="stDlg" class="wide">
  <h2>Gérer les statuts</h2>
  <p>Renomme, ajoute, retire ou réordonne tes statuts. Ils changent partout : fiches, pipeline, filtres et tableau de bord. Un statut « final » arrête les relances (comme Signed ou Not interested). Si tu retires un statut qui contient des contacts, choisis où les déplacer.</p>
  <div id="stBody"></div>
  <div class="row-actions" style="margin-top:12px"><button class="btn primary" id="stSave">Enregistrer</button><button class="btn" id="stCancel">Annuler</button><button class="btn" id="stReset" style="margin-left:auto">Revenir aux statuts d'origine</button></div>
</dialog>

<dialog id="catDlg" class="wide">
  <h2>Gérer les catégories</h2>
  <p>Renomme, ajoute, retire ou réordonne tes catégories. Un renommage met à jour tous les contacts et comptes concernés. Si tu retires une catégorie utilisée, choisis où déplacer ses contacts.</p>
  <div id="catBody"></div>
  <div class="row-actions" style="margin-top:12px"><button class="btn primary" id="catSave">Enregistrer</button><button class="btn" id="catCancel">Annuler</button><button class="btn" id="catSort">Trier de A à Z</button><button class="btn" id="catReset" style="margin-left:auto">Revenir aux catégories d'origine</button></div>
</dialog>

<dialog id="lateDlg">
  <h2>Reprogrammer les relances en retard</h2>
  <p id="lateInfo"></p>
  <div class="f2">
    <div class="field"><label for="lzFrom">À partir du</label><input type="date" id="lzFrom"></div>
    <div class="field"><label for="lzN">Relances max par jour</label><input type="number" id="lzN" min="1" max="200" value="20"></div>
    <div class="field"><label for="lzDays">Jours de travail</label><select id="lzDays"><option value="5">Lundi au vendredi</option><option value="6">Lundi au samedi</option></select></div>
  </div>
  <label style="display:flex;gap:8px;align-items:center;font-size:14px;margin:4px 0 10px"><input type="checkbox" id="lzFill" checked> Tenir compte des relances déjà prévues ces jours-là</label>
  <div id="lzPrev"></div>
  <div class="row-actions"><button class="btn primary" id="lzGo">Reprogrammer</button><button class="btn" id="lzCancel">Annuler</button></div>
</dialog>

<dialog id="schedDlg" class="wide">
  <h2>Coller mon emploi du temps</h2>
  <p>Colle ton planning tel quel, une activité par ligne. Exemples reconnus : « 8h30-10h Appels prospection », « 14h RDV CDCI (1h) », « Mettre à jour le CRM 15 min », « Mardi 21/10 » pour changer de jour. Les RDV, visites et pauses gardent leur heure ; le reste se réorganise automatiquement.</p>
  <div class="f2">
    <div class="field"><label for="sDate">Jour</label><input type="date" id="sDate"></div>
    <div class="field"><label for="sMode">Mode</label><select id="sMode"><option value="add">Ajouter à mon planning</option><option value="replace">Remplacer les tâches non faites de ce jour</option></select></div>
  </div>
  <div class="field"><label for="sTxt">Emploi du temps</label><textarea id="sTxt" rows="8"></textarea></div>
  <div id="sPrev"></div>
  <div class="row-actions"><button class="btn primary" id="sGo">Analyser</button><button class="btn" id="sEx">Essayer avec un exemple</button><button class="btn" id="sCancel">Annuler</button></div>
</dialog>
@endverbatim
