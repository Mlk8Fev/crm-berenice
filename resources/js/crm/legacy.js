// Logique de l'ancien CRM (CRM Yango Food.html), reprise telle quelle.
// Seul changement : le stockage passe par `bridge` (API Laravel) au lieu de la plateforme d'origine.
import { bridge } from './bridge.js';
(function(){
"use strict";
/* ================= constantes ================= */
const ETAPES=[
 {k:"a_contacter",l:"À contacter"},{k:"en_cours",l:"En cours"},{k:"rdv",l:"RDV découverte"},
 {k:"proposition",l:"Proposition"},{k:"negociation",l:"Négociation"},{k:"signe",l:"Signé"},{k:"perdu",l:"Perdu"}];
const EL=Object.fromEntries(ETAPES.map(e=>[e.k,e.l]));
const CLOSED=new Set(["signe","perdu"]);
const SEGMENTS=["Grand réseau de distribution","Supermarché de proximité","Superette / boutique","Shop","Autre"];
const COMMUNES=["Abobo","Adjamé","Attécoubé","Cocody","Koumassi","Marcory","Plateau","Port-Bouët","Treichville","Yopougon","Bingerville","Songon","Anyama"];
const JOIGN=["Numéro OK","Numéro à trouver","Faux numéro","Injoignable"];
const OBJ=[
 {k:"commission",l:"Commissions trop élevées",q:"« Vos commissions sont trop élevées. »",c:"Sa marge réelle par catégorie et le coût total du canal.",r:"Construire une simulation de rentabilité avec ses données."},
 {k:"livraison",l:"A déjà sa livraison",q:"« Nous avons déjà notre propre livraison. »",c:"Les limites de sa couverture, de sa capacité ou de son acquisition client.",r:"Positionner Yango comme un canal complémentaire si les chiffres le justifient."},
 {k:"stocks",l:"Stocks qui changent vite",q:"« Nos stocks changent trop vite. »",c:"La fréquence des ruptures et le système de gestion des stocks.",r:"Présenter le processus réel de mise à jour et convenir de règles opérationnelles."},
 {k:"personnel",l:"Pas de personnel disponible",q:"« Nous ne voulons pas mobiliser du personnel supplémentaire. »",c:"Le temps de préparation d'une commande et les pics d'activité.",r:"Estimer la charge de travail et tester un dispositif compatible avec l'équipe existante."},
 {k:"ventes",l:"Doute sur les ventes",q:"« Nous ne savons pas si cela va vendre. »",c:"Le potentiel de la zone, les produits concernés et le risque perçu.",r:"Proposer un test commercial limité si Yango Food l'autorise."},
 {k:"appli",l:"A déjà son application",q:"« Notre enseigne a déjà une application. »",c:"Les performances et les limites du canal existant.",r:"Étudier la complémentarité, sans prétendre que Yango remplacera sa solution."},
 {k:"besoin",l:"Pas de besoin",q:"« Ça ne nous intéresse pas. »",c:"Ce qui marche bien aujourd'hui et ce qui limite ses ventes.",r:"Poser une question de diagnostic, puis demander l'accord pour rappeler dans un mois."},
 {k:"autre",l:"Autre",q:"Autre objection",c:"Noter les mots exacts du prospect.",r:"Reformuler, puis proposer le RDV de 15 à 20 minutes."}];
const objs=()=>(cfg.objections&&cfg.objections.length?cfg.objections:OBJ);
const OLk=k=>((objs().find(o=>o.k===k)||OBJ.find(o=>o.k===k)||{l:k}).l);
const OUT=[
 {k:"nr",l:"Pas de réponse",s:"need_fup",e:"en_cours",d:1,a:"Rappeler sur un autre créneau"},
 {k:"busy",l:"Ligne occupée",s:"need_fup",e:"en_cours",d:1,a:"Rappeler sur un autre créneau"},
 {k:"wrong",l:"Faux numéro",s:null,e:null,d:0,a:"Trouver le bon numéro"},
 {k:"later",l:"Rappeler plus tard",s:"need_fup",e:"en_cours",d:2,a:"Rappeler à l'heure convenue"},
 {k:"dm",l:"Décideur à identifier",s:"search_dm",e:"en_cours",d:2,a:"Obtenir le nom et le contact du décideur"},
 {k:"mail",l:"Infos demandées",s:"need_fup",e:"en_cours",d:2,a:"Envoyer la présentation puis rappeler"},
 {k:"rdv",l:"RDV fixé",s:"negociation",e:"rdv",d:null,a:"Préparer et tenir le RDV"},
 {k:"nego",l:"Négociation",s:"negociation",e:"negociation",d:3,a:"Lever les dernières objections"},
 {k:"agreed",l:"Accord obtenu",s:"agreed",e:"negociation",d:1,a:"Envoyer la liste des éléments à fournir"},
 {k:"docs",l:"Documents attendus",s:"waiting_docs",e:null,d:2,a:"Relancer pour les documents"},
 {k:"won",l:"Signé",s:"signed",e:"signe",d:null,a:""},
 {k:"lost",l:"Pas intéressé",s:"not_interested",e:"perdu",d:null,a:""}];
/* statuts principaux */
const DEF_STATUTS=[{k:"non_contacte",l:"Non contacté"},{k:"search_dm",l:"Search for DM"},{k:"need_fup",l:"Need FUP"},{k:"negociation",l:"Negotiation"},{k:"agreed",l:"Agreed"},{k:"waiting_docs",l:"Waiting for docs"},{k:"signed",l:"Signed",fin:true},{k:"not_interested",l:"Not interested",fin:true}];
const DEF_SCOL={non_contacte:"var(--e-a_contacter)",search_dm:"var(--e-en_cours)",need_fup:"var(--warn)",negociation:"var(--e-negociation)",agreed:"var(--e-rdv)",waiting_docs:"var(--e-proposition)",signed:"var(--e-signe)",not_interested:"var(--e-perdu)"};
const DEF_CREA=[{k:"content_creation",l:"Content creation"},{k:"pending_onboarding",l:"Pending onboarding"},{k:"onboarding_done",l:"Onboarding done"},{k:"launched",l:"Launched"}];
const DEF_CRC={content_creation:"var(--e-en_cours)",pending_onboarding:"var(--warn)",onboarding_done:"var(--e-proposition)",launched:"var(--good)"};
const XCOL=["#7c5cff","#00a3a3","#d9480f","#2f9e44","#c2255c","#1c7ed6","#e67700","#5c940d","#862e9c","#0b7285"];
const LOCK_S=new Set(["non_contacte","signed"]);
let STATUTS,SL,SCOL,CREA,CRL,CRC,CLOSED_S,stSig="";
function applyStatuts(){const sg=JSON.stringify([cfg.statuts||null,cfg.crea||null,cfg.categories||null]);if(sg===stSig)return;stSig=sg;
  CATEGORIES=(cfg.categories&&cfg.categories.length?cfg.categories:DEF_CATEGORIES).slice();
  STATUTS=(cfg.statuts&&cfg.statuts.length?cfg.statuts:DEF_STATUTS).map(x=>({...x}));
  CREA=(cfg.crea&&cfg.crea.length?cfg.crea:DEF_CREA).map(x=>({...x}));
  SL=Object.fromEntries(STATUTS.map(x=>[x.k,x.l]));CRL=Object.fromEntries(CREA.map(x=>[x.k,x.l]));
  SCOL={};STATUTS.forEach((x,i)=>SCOL[x.k]=DEF_SCOL[x.k]||XCOL[i%XCOL.length]);
  CRC={};CREA.forEach((x,i)=>CRC[x.k]=DEF_CRC[x.k]||XCOL[(i+3)%XCOL.length]);
  CLOSED_S=new Set(STATUTS.filter(x=>x.fin).map(x=>x.k))}
const ETAPE2S={a_contacter:"non_contacte",en_cours:"need_fup",rdv:"negociation",proposition:"negociation",negociation:"negociation",signe:"signed",perdu:"not_interested"};
const stOf=p=>p.statut||ETAPE2S[p.etape]||"non_contacte";
const DEF_CATEGORIES=["Alcoholic beverages","Automotive products","Beauty and cosmetics","Building materials, hardware stores, garden","E-grocery","Electronics","Entertainment & Culture","Flowers, gifts, chocolate","Furniture and household goods","Goods for kids, toys","Hair","Healthy lifestyle","Industrial equipment","Marketplaces","Printing","Resale","Sex shops","Sports & outdoor equipment","Stationery and books","Telecom"];
let CATEGORIES=DEF_CATEGORIES.slice();
const DEF_SCRIPT=[
 {t:"Accrocher",g:"Obtenir quelques secondes d'attention.",s:"Bonjour Monsieur/Madame {nom}, {agent} à l'appareil, de Yango. Est-ce que je peux vous prendre 30 secondes ?"},
 {t:"Expliquer",g:"Dire clairement pourquoi tu appelles.",s:"Je vous contacte parce que nous développons nos partenariats avec les commerces afin de proposer leurs produits aux clients via notre plateforme."},
 {t:"Questionner",g:"Découvrir la situation actuelle du commerce.",s:"Est-ce que vous vendez déjà vos produits en ligne ou via une plateforme de livraison ?"},
 {t:"Valoriser",g:"Relier Yango à un besoin commercial.",s:"L'idée serait d'étudier comment {shop} pourrait toucher de nouveaux clients et développer ses ventes grâce à Yango, dans des conditions adaptées à votre activité."},
 {t:"Conclure",g:"Obtenir un accord ou un rendez-vous précis.",s:"Je vous propose un court échange de 15 à 20 minutes pour vous présenter le fonctionnement. Êtes-vous disponible cette semaine ?"}];
const MCATS=["Prospection","Création de compte","Onboarding","Suivi","Groupe"];
const DEF_MSGS=[
 {id:"m_fup",cat:"Prospection",titre:"Relance après un appel sans réponse",texte:"Bonjour {nom},\n\nJ'ai essayé de vous joindre au sujet d'un partenariat avec Yango pour {shop}. Nous aidons les commerces à vendre en ligne et à toucher de nouveaux clients.\n\nÀ quel moment puis-je vous rappeler ?\n\n{agent} – Yango"},
 {id:"m_docs",cat:"Création de compte",titre:"Éléments à fournir pour créer le compte",texte:"Bonjour {nom},\n\nMerci pour votre accord pour rejoindre Yango ! Pour créer le compte de {shop}, merci de nous envoyer :\n\n1. Le nom exact de la boutique et son logo\n2. La liste des produits avec leurs prix\n3. Des photos claires des produits\n4. L'adresse de retrait des commandes\n5. Les jours et horaires d'ouverture\n6. Le nom et le numéro du responsable\n\nDès réception, nous lançons la création de votre boutique.\n\n{agent} – Yango"},
 {id:"m_docs2",cat:"Création de compte",titre:"Relance pour les documents",texte:"Bonjour {nom},\n\nPetit rappel : il nous manque encore quelques éléments pour finaliser la création du compte de {shop}. Pouvez-vous nous les envoyer aujourd'hui ?\n\nJe reste disponible si vous avez des questions.\n\n{agent} – Yango"},
 {id:"m_content",cat:"Onboarding",titre:"Boutique en cours de création",texte:"Bonjour {nom},\n\nNous avons bien reçu vos éléments, merci. La boutique {shop} est en cours de création sur Yango. Je reviens vers vous dès qu'elle est prête pour la prise en main.\n\n{agent} – Yango"},
 {id:"m_onb",cat:"Onboarding",titre:"Proposition de prise en main",texte:"Bonjour {nom},\n\nLa boutique {shop} est prête ! Nous vous proposons une courte session de prise en main : réception des commandes, préparation et mise à jour des produits.\n\nQuel créneau vous convient aujourd'hui ou demain ?\n\n{agent} – Yango"},
 {id:"m_launch",cat:"Onboarding",titre:"Boutique en ligne",texte:"Bonjour {nom},\n\nBonne nouvelle : {shop} est maintenant en ligne sur Yango ! Les clients peuvent dès à présent commander vos produits.\n\nN'hésitez pas à me contacter au moindre besoin.\n\n{agent} – Yango"},
 {id:"m_suivi",cat:"Suivi",titre:"Point de suivi",texte:"Bonjour {nom},\n\nJ'espère que vous allez bien. Je prends des nouvelles de {shop} : comment se passent vos ventes sur Yango cette semaine ? Avez-vous rencontré une difficulté ?\n\n{agent} – Yango"},
 {id:"m_group",cat:"Groupe",titre:"Prise en charge d'une demande",texte:"Bonjour à tous,\n\nNous avons bien pris connaissance de la situation et nous nous en chargeons. Un agent revient vers vous très rapidement avec une réponse.\n\nMerci pour votre patience.\nL'équipe Yango"}];
const DEF={appels:100,rdv:5,propositions:3,signes:4,appelant:"Bérénice",signature:"Bérénice Agnissan\nSales & Key Account Manager — Shop & Supermarket\nYango Food",jourDebut:480,jourFin:1080,preAlerte:5,son:true,stopAtZero:false};
/* agenda */
const CATS=["Appel","RDV","Visite","Suivi compte","Admin","Pause","Tâche"];
const CATC={"Appel":"var(--e-en_cours)","RDV":"var(--e-rdv)","Visite":"var(--e-proposition)","Suivi compte":"var(--e-signe)","Admin":"var(--e-a_contacter)","Pause":"var(--e-perdu)","Tâche":"var(--e-negociation)"};
const DEFDUR={"Appel":15,"RDV":60,"Visite":60,"Pause":60,"Suivi compte":30,"Admin":30,"Tâche":30};
const PRIOS=["Haute","Moyenne","Basse"]; const PR={Haute:0,Moyenne:1,Basse:2};
/* grands comptes */
const ONB=["Contrat / accord de partenariat signé","Compte Yango Retail créé","Catalogue produits reçu (liste et prix)","Catalogue intégré (photos, prix, catégories)","Personnel formé à la réception et à la préparation des commandes","Appareil ou application installé en magasin","Commande test réussie","Boutique mise en ligne","Première vraie commande reçue","Bilan des 30 jours fait avec le gérant"];
const PHASES=[{k:"integration",l:"Intégration"},{k:"actif",l:"Actif"},{k:"pause",l:"En pause"},{k:"resilie",l:"Résilié"}];
const PHL=Object.fromEntries(PHASES.map(p=>[p.k,p.l]));
const PHC={integration:"var(--e-proposition)",actif:"var(--e-signe)",pause:"var(--e-negociation)",resilie:"var(--e-perdu)"};
const TCATS=["Stock et ruptures","Catalogue et prix","Préparation des commandes","Livraison","Paiement et facturation","Application / technique","Commission et contrat","Autre"];
const GRAV=["Bloquant","Important","Mineur"]; const GRAVC={Bloquant:"var(--late)",Important:"var(--warn)",Mineur:"var(--muted)"}; const GRAVD={Bloquant:1,Important:3,Mineur:7};
const TSL={ouvert:"Ouvert",en_cours:"En cours",resolu:"Résolu"};
const PTYPES=["Appel","Visite","WhatsApp","Email","Réunion"];
const FREQ=[{d:7,l:"Chaque semaine"},{d:14,l:"Toutes les 2 semaines"},{d:30,l:"Chaque mois"}];

/* ================= utilitaires ================= */
const $=s=>document.querySelector(s);
const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0");
const iso=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const parse=s=>{if(!s)return null;const[y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)};
const today=()=>iso(new Date());
const addDays=(s,n)=>{const d=parse(s)||new Date();d.setDate(d.getDate()+n);return iso(d)};
function addBiz(n){const d=new Date();let k=0;while(k<n){d.setDate(d.getDate()+1);if(d.getDay()%6)k++}return iso(d)}
const monday=()=>{const d=new Date();d.setDate(d.getDate()-((d.getDay()+6)%7));return iso(d)};
const fmt=s=>{const d=parse(s);return d?d.toLocaleDateString("fr-FR",{weekday:"short",day:"numeric",month:"short"}):"—"};
const daysBetween=(a,b)=>Math.round((parse(b)-parse(a))/86400000);
const hm=m=>{if(m==null)return"";m=Math.round(m);return pad(Math.floor(m/60))+":"+pad(m%60)};
const toMin=s=>{const m=/^(\d{1,2}):(\d{2})/.exec(s||"");return m?+m[1]*60+ +m[2]:null};
const hmMs=ms=>{const d=new Date(ms);return pad(d.getHours())+":"+pad(d.getMinutes())};
const nowMin=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()+d.getSeconds()/60};
const ceilNow=()=>Math.ceil(nowMin());
const roundUp5=m=>Math.ceil(m/5)*5;
const dayMs=(date,min)=>parse(date).getTime()+min*60000;
const fmtDur=m=>{m=Math.round(m);return m<60?m+" min":Math.floor(m/60)+" h"+(m%60?" "+pad(m%60):"")};
function fmtCd(ms){const s=Math.max(0,Math.ceil(ms/1000));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?h+":"+pad(m)+":"+pad(x):pad(m)+":"+pad(x)}
const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
const newId=()=>"y"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const chip=k=>`<span class="chip" style="--c:var(--e-${esc(k)})">${esc(EL[k]||k)}</span>`;
const catChip=c=>`<span class="chip" style="--c:${CATC[c]||CATC["Tâche"]}">${esc(c||"Tâche")}</span>`;
const schip=k=>`<span class="chip" style="--c:${SCOL[k]||"var(--muted)"}">${esc(SL[k]||k)}</span>`;
const crchip=k=>k?`<span class="chip" style="--c:${CRC[k]||"var(--muted)"}">${esc(CRL[k]||k)}</span>`:"";
const phaseChip=p=>`<span class="chip" style="--c:${PHC[p]||PHC.actif}">${esc(PHL[p]||p)}</span>`;
const opts=(list,sel,lab)=>(lab!=null?`<option value="">${lab}</option>`:"")+list.map(o=>{const v=o.k!=null?o.k:o,l=o.l||o;return `<option value="${esc(v)}" ${String(v)===String(sel)?"selected":""}>${esc(l)}</option>`}).join("");
function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove("show"),2800)}

/* ================= stockage ================= */
const COLS=["prospects","taches","comptes","tickets"];
const store={prospects:new Map(),taches:new Map(),comptes:new Map(),tickets:new Map()};
let mode="loading", refs={}, cfgRef=null, downloads=null, cfg={...DEF};applyStatuts();
const loaded=new Set(); const chains={};
const P=()=>[...store.prospects.values()], T=()=>[...store.taches.values()], C=()=>[...store.comptes.values()], K=()=>[...store.tickets.values()];
function clean(o){const c={...o};delete c.id;return JSON.parse(JSON.stringify(c))}
function persistLocal(){try{const o={cfg};COLS.forEach(c=>o[c]=[...store[c].values()]);localStorage.setItem("yango-crm-v2",JSON.stringify(o))}catch(e){}}
function put(col,o){store[col].set(o.id,o);scheduleRender();
  if(mode==="db"){const key=col+"/"+o.id;chains[key]=(chains[key]||Promise.resolve()).then(()=>refs[col].doc(o.id).set(clean(o))).catch(e=>toast(e&&e.code==="quota_exceeded"?"Base pleine : supprime d'anciens éléments.":"Enregistrement impossible. Réessaie."))}
  else persistLocal()}
function del(col,id){store[col].delete(id);scheduleRender();
  if(mode==="db"){const key=col+"/"+id;chains[key]=(chains[key]||Promise.resolve()).then(()=>refs[col].doc(id).delete()).catch(()=>toast("Suppression impossible. Réessaie."))}
  else persistLocal()}
function saveCfg(g){cfg={...cfg,...g};applyStatuts();scheduleRender();
  if(mode==="db"&&cfgRef)cfgRef.set({...cfg}).catch(()=>toast("Réglages non enregistrés."));else persistLocal()}

/* ================= CRM : dérivés ================= */

const calls=()=>P().flatMap(p=>(p.historique||[]).filter(h=>h.k!=="msg").map(h=>({...h,p})));
function buckets(){const td=today(),t=addDays(td,1),w=addDays(td,7);const b={late:[],today:[],tomorrow:[],week:[],later:[],none:[]};
  for(const p of P()){if(CLOSED_S.has(stOf(p)))continue;const d=p.prochaineRelance;
    (!d?b.none:d<td?b.late:d===td?b.today:d===t?b.tomorrow:d<=w?b.week:b.later).push(p)}
  for(const k in b)b[k].sort((a,c)=>(a.prochaineRelance||"").localeCompare(c.prochaineRelance||"")||a.enseigne.localeCompare(c.enseigne));return b}
function weekStats(){const m=monday(),e=addDays(m,7),mo=today().slice(0,8)+"01";const c=calls();
  const wk=c.filter(h=>h.date>=m&&h.date<e);
  return{appels:wk.length,rdv:wk.filter(h=>h.k==="rdv").length,propositions:wk.filter(h=>h.k==="prop"||h.k==="agreed").length,signes:c.filter(h=>h.k==="won"&&h.date>=mo).length}}

/* ================= agenda : moteur ================= */
const tasksOn=d=>T().filter(t=>t.date===d);
const running=()=>T().find(t=>t.statut==="en_cours");
function effDur(t){if(t.statut==="en_cours"&&t.startedAt&&!cfg.stopAtZero){const el=Math.ceil((Date.now()-t.startedAt)/60000);return Math.max(t.duree,el)}return t.duree}
function tState(t){if(t.statut==="fait")return"fait";if(t.statut==="en_cours")return"en_cours";if(t.statut==="en_pause")return"en_pause";
  const td=today();if(t.date<td)return"retard";if(t.date===td&&t.debut!=null&&dayMs(t.date,t.debut)<Date.now()-60000)return"retard";return"a_venir"}
function freeFrom(busy,s,d){let moved=true,g=0;while(moved&&g++<500){moved=false;for(const[a,b]of busy){if(s<b&&s+d>a){s=b;moved=true}}}return s}
function firstFreeSlot(date,dur,from){const busy=tasksOn(date).filter(t=>t.debut!=null&&t.statut!=="fait").map(t=>[t.debut,t.debut+effDur(t)]);return freeFrom(busy,Math.max(0,from),dur)}
function startFrom(date){return date===today()?Math.max(cfg.jourDebut,roundUp5(nowMin())):cfg.jourDebut}
/* Réorganise les tâches flexibles d'un jour : les tâches à heure fixe et la tâche en cours ne bougent pas,
   les autres gardent leur ordre et sont décalées pour ne jamais se chevaucher. */
function reflow(date,o={}){
  const from=o.from||0, adv=o.advance||0, anchors=o.anchors||[];
  const busy=(o.extraBusy||[]).slice(), flex=[];
  for(const t of tasksOn(date)){if(t.debut==null||t.statut==="fait")continue;
    if(t.fixe||t.statut==="en_cours"||t.statut==="en_pause"||anchors.includes(t.id))busy.push([t.debut,t.debut+effDur(t)]);else flex.push(t)}
  flex.sort((a,b)=>a.debut-b.debut||PR[a.priorite]-PR[b.priorite]);
  let cursor=from,n=0;
  for(const t of flex){let s=Math.max(adv?t.debut-adv:t.debut,cursor);s=freeFrom(busy,s,t.duree);busy.push([s,s+t.duree]);cursor=s+t.duree;
    if(s!==t.debut){put("taches",{...t,debut:s});n++}}
  return n}
const plural=(n,w)=>n+" "+w+(n>1?"s":"");
function startTask(id){const t=store.taches.get(id);if(!t)return;if(t.statut==="en_pause")return resumeTask(id);const run=running();let msg="";
  if(run&&run.id!==id){put("taches",{...run,statut:"fait",doneAt:Date.now(),dureeReelle:Math.max(1,Math.round((Date.now()-run.startedAt)/60000))});msg=`« ${run.titre} » marquée comme faite. `}
  put("taches",{...t,statut:"en_cours",startedAt:Date.now(),date:today(),debut:Math.floor(nowMin())});
  const n=reflow(today(),{anchors:[id]});toast(msg+(n?`C'est parti. ${plural(n,"tâche")} décalée${n>1?"s":""}.`:"C'est parti."));render(true)}
function finishTask(id){const t=store.taches.get(id);if(!t)return;const now=Date.now();
  if(t.statut==="en_cours"&&t.startedAt){const diff=Math.round((now-(t.startedAt+t.duree*60000))/60000);const real=Math.max(1,Math.round((now-t.startedAt)/60000));
    put("taches",{...t,statut:"fait",doneAt:now,dureeReelle:real});
    if(diff>=2){const n=reflow(t.date,{extraBusy:[[t.debut,t.debut+real]]});toast(n?`Tâche terminée. ${plural(n,"tâche")} décalée${n>1?"s":""}.`:"Tâche terminée.")}
    else if(diff<=-5){const adv=-diff;showAlert({quiet:true,msg:`Terminé avec ${adv} min d'avance. Avancer la suite de ton planning ?`,actions:[["Avancer la suite",()=>{const n=reflow(t.date,{from:ceilNow(),advance:adv});toast(n?`${plural(n,"tâche")} avancée${n>1?"s":""}.`:"Rien à avancer.");render(true)}],["Garder les horaires",null]]})}
    else toast("Tâche terminée.")}
  else{put("taches",{...t,statut:"fait",doneAt:now,elapsedMs:0,dureeReelle:t.statut==="en_pause"&&t.elapsedMs?Math.max(1,Math.round(t.elapsedMs/60000)):(t.dureeReelle||null)});toast("Tâche cochée.")}
  render(true)}
function undoTask(id){const t=store.taches.get(id);if(!t)return;put("taches",{...t,statut:"a_faire",doneAt:null,startedAt:null});render(true)}
function pauseTask(id){const t=store.taches.get(id);if(!t||t.statut!=="en_cours")return;const el=Date.now()-t.startedAt;put("taches",{...t,statut:"en_pause",elapsedMs:el,startedAt:null});toast(`Décompte en pause. Il reste ${fmtCd(t.duree*60000-el)}.`);render(true)}
function resumeTask(id){const t=store.taches.get(id);if(!t)return;const run=running();if(run&&run.id!==id)pauseTask(run.id);const el=t.elapsedMs||0;
  put("taches",{...t,statut:"en_cours",startedAt:Date.now()-el,elapsedMs:0,date:today(),debut:Math.max(0,Math.floor(nowMin()-el/60000))});
  const n=reflow(today(),{anchors:[id]});toast("Le décompte reprend."+(n?` ${plural(n,"tâche")} décalée${n>1?"s":""}.`:""));render(true)}
function stopTimer(id){const t=store.taches.get(id);if(!t)return;put("taches",{...t,statut:"a_faire",startedAt:null,elapsedMs:0});toast("Décompte arrêté. L'activité reste à faire.");render(true)}
function extendTask(id,m){const t=store.taches.get(id);if(!t)return;put("taches",{...t,duree:t.duree+m});const n=reflow(t.date,{anchors:[id]});toast(`+${m} min.`+(n?` ${plural(n,"tâche")} décalée${n>1?"s":""}.`:""));render(true)}
function snoozeTask(id,m){const t=store.taches.get(id);if(!t)return;const base=Math.max(t.debut??0,t.date===today()?Math.floor(nowMin()):0);put("taches",{...t,debut:base+m});const n=reflow(t.date,{anchors:[id]});toast(`Décalée à ${hm(base+m)}.`+(n?` ${plural(n,"autre tâche")} décalée${n>1?"s":""}.`:""));render(true)}
function toTomorrow(id){const t=store.taches.get(id);if(!t)return;const d=addDays(today(),1);const s=firstFreeSlot(d,t.duree,cfg.jourDebut);put("taches",{...t,date:d,debut:s,statut:"a_faire",startedAt:null});toast(`Reportée à demain, ${hm(s)}.`);render(true)}
function createTaskAuto(o){const d=o.date||today();const t={id:newId(),titre:o.titre,date:d,debut:null,duree:o.duree||30,categorie:o.categorie||"Tâche",priorite:o.priorite||"Moyenne",fixe:false,statut:"a_faire",lien:o.lien||"",notes:o.notes||"",createdAt:today()};
  t.debut=firstFreeSlot(d,t.duree,o.from!=null?o.from:startFrom(d));put("taches",t);return t}
function guessCat(t){const n=norm(t);
  if(/pause|dejeuner|repas|\bbreak\b/.test(n))return"Pause";
  if(/\brdv\b|rendez|reunion|meeting|point avec|entretien|formation/.test(n))return"RDV";
  if(/visite|terrain|deplacement|passage en magasin/.test(n))return"Visite";
  if(/onboarding|integration|grand compte|compte client|incident|reclamation|probleme|ticket|suivi (du |des |de )?compte|\bkam\b/.test(n))return"Suivi compte";
  if(/appel|appeler|relance|relancer|\bcall\b|telephon|whatsapp/.test(n))return"Appel";
  if(/mail|email|crm|rapport|reporting|admin|tableau|fichier|devis|simulation|preparer|presentation/.test(n))return"Admin";
  return"Tâche"}

/* ================= import de planning ================= */
const WD=["dimanche","lundi","mardi","mercredi","jeudi","vendredi","samedi"];
const MO=["janvier","fevrier","mars","avril","mai","juin","juillet","aout","septembre","octobre","novembre","decembre"];
function detectDate(line){const n=norm(line);let m;
  if(/\baujourd.?hui\b/.test(n))return today();
  if(/\bapres-?demain\b/.test(n))return addDays(today(),2);
  if(/\bdemain\b/.test(n))return addDays(today(),1);
  m=/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/.exec(n);
  if(m&&+m[2]>=1&&+m[2]<=12&&+m[1]>=1&&+m[1]<=31){let y=m[3]?+m[3]:new Date().getFullYear();if(y<100)y+=2000;return iso(new Date(y,+m[2]-1,+m[1]))}
  m=new RegExp("\\b(\\d{1,2})(?:er)?\\s+("+MO.join("|")+")(?:\\s+(\\d{4}))?").exec(n);
  if(m)return iso(new Date(m[3]?+m[3]:new Date().getFullYear(),MO.indexOf(m[2]),+m[1]));
  const w=WD.findIndex(x=>new RegExp("\\b"+x+"\\b").test(n));
  if(w>=0){const t=new Date();t.setDate(t.getDate()+((w-t.getDay()+7)%7));return iso(t)}
  return null}
function isHeader(line){let n=norm(line);[...WD,...MO].forEach(w=>n=n.replace(new RegExp("\\b"+w+"\\b","g"),""));
  n=n.replace(/aujourd.?hui|apres-?demain|demain|planning|programme|emploi du temps|journee|semaine|\ble\b|\bdu\b|\bde\b|\bpour\b|[\d\/:,.\-–—()\s]/g,"");return n.length<=3}
const R_RANGE=/(^|[^\d])([01]?\d|2[0-3])\s*[hH:.]\s*([0-5]\d)?\s*(?:-|–|—|->|>|à|a|au|jusqu'?à)\s*([01]?\d|2[0-3])\s*(?:[hH:.]\s*([0-5]\d)?)?(?!\d)/;
const R_ONE=/(^|[\s(@à,;])([01]?\d|2[0-3])\s*[hH:]\s*([0-5]\d)?(?!\d)/;
function parseLine(line){let s=" "+line+" ",dur=null,a=null,b=null,m;
  s=s.replace(/\(?\s*(?:pendant|dur[ée]e\s*:?|env(?:iron|\.)?)?\s*(\d{1,3})\s*(?:minutes?|mins?|mn)\b\.?\s*\)?/i,(x,v)=>{dur=+v;return" "});
  if(dur==null)s=s.replace(/\(\s*(\d{1,2})\s*h(?:eures?)?\s*(\d{2})?\s*\)|(?:pendant|dur[ée]e\s*:?)\s*(\d{1,2})\s*h(?:eures?)?\s*(\d{2})?/i,(x,h1,m1,h2,m2)=>{dur=(+(h1||h2))*60+(+(m1||m2||0));return" "});
  m=R_RANGE.exec(s);
  if(m){a=+m[2]*60+(+(m[3]||0));b=+m[4]*60+(+(m[5]||0));if(b<=a)b=null;s=s.slice(0,m.index)+m[1]+" "+s.slice(m.index+m[0].length)}
  else{m=R_ONE.exec(s);if(m){const v=+m[2]*60+(+(m[3]||0));
    if(+m[2]<6&&!m[3]&&dur==null){dur=v}else if(+m[2]<6&&dur==null){dur=v}else a=v;
    s=s.slice(0,m.index)+m[1]+" "+s.slice(m.index+m[0].length)}}
  const fixeMark=/\(\s*fixe\s*\)/i.test(s);s=s.replace(/\(\s*fixe\s*\)/ig," ");
  let titre=s.replace(/\(\s*\)/g," ").replace(/\s+/g," ").replace(/^[\s:;,–—\-|>•*]+|[\s:;,–—\-|>]+$/g,"").replace(/^(?:de|à|a|vers)\s+/i,"").trim();
  const cat=guessCat(titre);const n=norm(titre);
  const priorite=/urgent|prioritaire|important|!!/.test(n)?"Haute":/\(basse\)|si possible|optionnel/.test(n)?"Basse":"Moyenne";
  const fixe=fixeMark||(a!=null&&["RDV","Visite","Pause"].includes(cat));
  return{titre,a,b,dur,cat,priorite,fixe}}
function parseSchedule(text,baseDate){let date=baseDate;const items=[];
  for(const raw of text.split(/\r?\n/)){let line=raw.replace(/\t+/g," ").trim();if(!line)continue;
    line=line.replace(/^[-–—•*·▪►>✓✔☐□]+\s*/,"").replace(/^\d{1,2}[.)]\s+(?=\D)/,"");
    if(/^(matin|apres-?midi|soir|soiree|midi|journee)\s*:?$/.test(norm(line)))continue;
    const d=detectDate(line);if(d&&isHeader(line)){date=d;continue}
    const p=parseLine(line);if(!p.titre||p.titre.length<2)continue;items.push({...p,date})}
  const byDate={};items.forEach(i=>(byDate[i.date]=byDate[i.date]||[]).push(i));
  for(const[d,L]of Object.entries(byDate)){let cursor=null;
    L.forEach((it,i)=>{
      if(it.a!=null){it.debut=it.a;const nx=L[i+1];it.duree=it.b!=null?it.b-it.a:it.dur!=null?it.dur:(nx&&nx.a!=null&&nx.a>it.a&&nx.a-it.a<=180?nx.a-it.a:DEFDUR[it.cat])}
      else{it.debut=cursor!=null?cursor:startFrom(d);it.duree=it.dur!=null?it.dur:DEFDUR[it.cat]}
      cursor=it.debut+it.duree})}
  return items.map(it=>({date:it.date,debut:it.debut,duree:Math.max(5,it.duree),titre:it.titre,categorie:it.cat,priorite:it.priorite,fixe:it.fixe}))}
const EXEMPLE=`08h00 - 08h30 Brief et revue des relances CRM
08h30 - 10h00 Appels prospection supermarchés (Indian Mart, Rond Point, Foire de Chine)
10h30 RDV CDCI siège avec la direction commerciale (1h)
12h00 Appeler L'Abidjanaise pour trouver le décideur 20 min
12h30 - 13h30 Pause déjeuner
14h00 Visite terrain King Cash Angré
Préparer la simulation de rentabilité pour CDCI 45 min
Mettre à jour le CRM 15 min`;
let parsed=null;
function openSched(){$("#sDate").value=agendaDate||today();$("#sPrev").innerHTML="";parsed=null;$("#sGo").textContent="Analyser";$("#schedDlg").showModal();setTimeout(()=>$("#sTxt").focus(),50)}
function analyse(){const txt=$("#sTxt").value.trim();if(!txt){toast("Colle d'abord ton emploi du temps.");return}
  parsed=parseSchedule(txt,$("#sDate").value||today());
  if(!parsed.length){$("#sPrev").innerHTML=`<div class="hint">Aucune activité reconnue. Mets une activité par ligne, avec son heure si tu la connais.</div>`;parsed=null;return}
  const multi=new Set(parsed.map(p=>p.date)).size>1;
  $("#sPrev").innerHTML=`<p class="count">${parsed.length} activité${parsed.length>1?"s":""} reconnue${parsed.length>1?"s":""}. Vérifie, corrige si besoin, puis importe.</p>
  <div class="preview"><table><thead><tr><th></th>${multi?"<th>Jour</th>":""}<th>Début</th><th>Durée (min)</th><th>Activité</th><th>Type</th><th>Heure fixe</th></tr></thead><tbody>
  ${parsed.map((p,i)=>`<tr><td><input type="checkbox" id="pv-inc-${i}" checked aria-label="Importer"></td>${multi?`<td style="white-space:nowrap">${fmt(p.date)}</td>`:""}
  <td style="width:96px"><input type="time" id="pv-deb-${i}" value="${hm(p.debut)}"></td><td style="width:84px"><input type="number" min="5" step="5" id="pv-dur-${i}" value="${p.duree}"></td>
  <td><input type="text" id="pv-tit-${i}" value="${esc(p.titre)}"></td><td style="width:130px"><select id="pv-cat-${i}">${opts(CATS,p.categorie)}</select></td>
  <td style="text-align:center"><input type="checkbox" id="pv-fix-${i}" ${p.fixe?"checked":""} aria-label="Heure fixe"></td></tr>`).join("")}</tbody></table></div>`;
  $("#sGo").textContent=`Importer dans mon agenda`}
function importSched(){const rows=parsed.map((p,i)=>({...p,inc:$("#pv-inc-"+i).checked,debut:toMin($("#pv-deb-"+i).value),duree:Math.max(5,+$("#pv-dur-"+i).value||p.duree),titre:$("#pv-tit-"+i).value.trim(),categorie:$("#pv-cat-"+i).value,fixe:$("#pv-fix-"+i).checked})).filter(r=>r.inc&&r.titre);
  if(!rows.length){toast("Aucune ligne sélectionnée.");return}
  const dates=[...new Set(rows.map(r=>r.date))];
  if($("#sMode").value==="replace")dates.forEach(d=>tasksOn(d).filter(t=>t.statut!=="fait").forEach(t=>del("taches",t.id)));
  rows.forEach(r=>put("taches",{id:newId(),titre:r.titre,date:r.date,debut:r.debut,duree:r.duree,categorie:r.categorie,priorite:r.priorite,fixe:r.fixe,statut:"a_faire",lien:"",notes:"",createdAt:today()}));
  let moved=0;dates.forEach(d=>moved+=reflow(d));
  $("#schedDlg").close();$("#sTxt").value="";parsed=null;agendaDate=dates.sort()[0];setView("agenda");
  toast(`${plural(rows.length,"activité")} ajoutée${rows.length>1?"s":""}`+(moved?`, ${moved} réorganisée${moved>1?"s":""} pour éviter les chevauchements.`:"."))}

/* ================= alertes ================= */
let actx=null;const alerted=new Set();const alertQ=[];
document.addEventListener("pointerdown",()=>{try{if(!actx)actx=new(window.AudioContext||window.webkitAudioContext)();else if(actx.state==="suspended")actx.resume()}catch(e){}},{passive:true});
function beep(n){if(!cfg.son||!actx)return;try{for(let i=0;i<n;i++){const o=actx.createOscillator(),g=actx.createGain();o.type="sine";o.frequency.value=i%2?660:880;const t0=actx.currentTime+i*.32;
  g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(.35,t0+.02);g.gain.exponentialRampToValueAtTime(.0001,t0+.26);o.connect(g).connect(actx.destination);o.start(t0);o.stop(t0+.3)}}catch(e){}}
function showAlert(a){alertQ.push(a);if(alertQ.length===1)drawAlert();if(!a.quiet){beep(a.urgent?4:2);try{navigator.vibrate&&navigator.vibrate(a.urgent?[300,150,300,150,300]:[200])}catch(e){}}}
function drawAlert(){const el=$("#alert");const a=alertQ[0];if(!a){el.hidden=true;return}el.hidden=false;el.className="alert"+(a.urgent?" urgent":"");
  el.innerHTML=`<p>${esc(a.msg)}</p>`+a.actions.map((x,i)=>`<button class="btn small ${i===0?"solid":""}" data-al="${i}">${esc(x[0])}</button>`).join("")}
$("#alert").addEventListener("click",e=>{const b=e.target.closest("[data-al]");if(!b)return;const a=alertQ.shift();const fn=a.actions[+b.dataset.al][1];drawAlert();if(fn)fn()});
function checkAlerts(now){const run=running();
  if(run&&run.startedAt){const end=run.startedAt+run.duree*60000,k=run.id+":end:"+run.duree;
    if(now>=end&&!alerted.has(k)){alerted.add(k);const id=run.id;showAlert({urgent:true,msg:`Temps écoulé : ${run.titre}`,actions:[["Terminer",()=>finishTask(id)],["+5 min",()=>extendTask(id,5)],["+10 min",()=>extendTask(id,10)],["+15 min",()=>extendTask(id,15)]]})}}
  for(const t of tasksOn(today())){if(t.statut!=="a_faire"||t.debut==null)continue;const s=dayMs(t.date,t.debut);
    if(cfg.preAlerte>0&&t.fixe){const k=t.id+":pre:"+t.debut,lead=s-now;if(lead>0&&lead<=cfg.preAlerte*60000&&!alerted.has(k)){alerted.add(k);showAlert({msg:`Dans ${Math.ceil(lead/60000)} min : ${t.titre}`,actions:[["Compris",null]]})}}
    const k2=t.id+":start:"+t.debut;
    if(now>=s&&now-s<120000&&!alerted.has(k2)){alerted.add(k2);const id=t.id;
      showAlert({msg:run&&run.id!==id?`C'est l'heure de « ${t.titre} ». « ${run.titre} » est encore en cours.`:`C'est l'heure : ${t.titre}`,
        actions:[[run&&run.id!==id?"Terminer l'autre et démarrer":"Démarrer",()=>startTask(id)],["Décaler de 15 min",()=>snoozeTask(id,15)],["Plus tard",null]]})}}}

/* ================= rendu ================= */
let view="agenda";try{view=localStorage.getItem("yango-tab")||"agenda"}catch(e){}
let agendaDate=today(), tf={prio:"",cat:""}, hf={q:"",periode:"30",statut:"",prio:"",cat:""}, hLimit=200, filt={q:"",etape:"",segment:"",prio:"",cat:""}, sort={k:"prochaineRelance",dir:1};
let dirty=false, rq=0, wake=null; const openDetails=new Set();
function scheduleRender(){if(rq)return;rq=requestAnimationFrame(()=>{rq=0;render()})}
function viewBusy(){const a=document.activeElement;return!!(a&&$("#view").contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.id!=="fq"&&a.id!=="hq")}
const dOpen=id=>openDetails.has(id)?"open":"";
document.addEventListener("toggle",e=>{const d=e.target;if(d.tagName==="DETAILS"&&d.id){d.open?openDetails.add(d.id):openDetails.delete(d.id)}},true);

function stripHtml(){
  if(view==="agenda")return null;
  if(view==="taches"){const td=today();const L=T();const late=L.filter(t=>t.statut!=="fait"&&tState(t)==="retard").length;
    const todo=L.filter(t=>t.date===td&&t.statut!=="fait");const done=L.filter(t=>t.date===td&&t.statut==="fait").length;
    return `<div class="late"><b>${late}</b><span>En retard</span></div><div><b>${todo.length}</b><span>À faire aujourd'hui</span></div><div class="good"><b>${done}</b><span>Faites aujourd'hui</span></div><div><b>${fmtDur(todo.reduce((s,t)=>s+t.duree,0))}</b><span>De travail planifié restant</span></div>`}
  if(view==="historique"){const L=histList();const dn=L.filter(t=>t.statut==="fait");const nf=L.length-dn.length;const rate=L.length?Math.round(dn.length*100/L.length):0;
    return `<div class="good"><b>${dn.length}</b><span>Tâches faites</span></div><div class="${nf?"late":""}"><b>${nf}</b><span>Non faites</span></div><div><b>${rate} %</b><span>Taux de réalisation</span></div><div><b>${fmtDur(dn.reduce((s,t)=>s+spent(t),0))}</b><span>Temps passé sur les tâches faites</span></div>`}
  if(view==="comptes"){const L=C();const td=today();const o=K().filter(t=>t.statut!=="resolu");const bl=o.filter(t=>t.gravite==="Bloquant").length;
    const late=L.filter(c=>c.prochainPoint&&c.prochainPoint<td&&!["pause","resilie"].includes(c.phase)).length;
    return `<div class="good"><b>${L.filter(c=>c.phase==="actif").length}</b><span>Comptes actifs</span></div><div><b>${L.filter(c=>c.phase==="integration").length}</b><span>En intégration</span></div><div class="${bl?"late":""}"><b>${o.length}</b><span>Difficultés ouvertes${bl?`, dont ${bl} bloquante${bl>1?"s":""}`:""}</span></div><div class="${late?"late":""}"><b>${late}</b><span>Points de suivi en retard</span></div>`}
  const b=buckets(),w=weekStats();const hot=P().filter(p=>["negociation","agreed","waiting_docs"].includes(stOf(p))).length;
  return `<button class="late" data-go="late"><b>${b.late.length}</b><span>Relances en retard</span></button><button data-go="today"><b>${b.today.length}</b><span>À appeler aujourd'hui</span></button><button data-go="hot"><b>${hot}</b><span>En Negotiation, Agreed ou Waiting for docs</span></button><button class="good" data-go="stats"><b>${w.appels}<small style="font-size:1rem;color:var(--muted)"> / ${cfg.appels}</small></b><span>Appels cette semaine</span></button>`}
function actionsHtml(){
  if(view==="agenda"||view==="taches")return `<button class="btn primary" data-act="paste">Coller mon emploi du temps</button><button class="btn" data-act="addTask">Ajouter une tâche</button>`;
  if(view==="historique")return downloads?`<button class="btn" data-act="exportTasks">Exporter en CSV</button>`:"";
  if(view==="comptes")return `<button class="btn primary" data-act="addCompte">Ajouter un compte</button>`;
  if(view==="messages")return `<button class="btn primary" data-act="addMsg">Nouveau message</button>`;
  return `<button class="btn primary" data-act="addProspect">Ajouter une enseigne</button><button class="btn" data-act="pasteList">Coller une liste</button>${downloads?`<button class="btn" data-act="export">Exporter en CSV</button>`:""}`}
const VIEWS={};
function render(force){applyStatuts();
  $("#today").textContent=bridge.workspaceName+" · "+new Date().toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"});
  const s=stripHtml();$("#strip").hidden=!s;if(s)$("#strip").innerHTML=s;
  $("#actions").innerHTML=actionsHtml();
  document.querySelectorAll("#tabs button").forEach(b=>b.setAttribute("aria-selected",b.dataset.v===view));
  if(dKind&&DCOL[dKind]&&dId&&!String(dId).startsWith("new")&&!store[DCOL[dKind]].has(dId))closeDrawer();
  if(!force&&viewBusy()){dirty=true;return}
  dirty=false;const f=document.activeElement&&document.activeElement.id;const caret=(f==="fq"||f==="hq")?document.activeElement.selectionStart:null;
  const ready=mode==="local"||(mode==="db"&&loaded.size>=COLS.length);
  $("#view").innerHTML=ready?VIEWS[view]():`<div class="list"><div class="empty">Chargement de ton espace…</div></div>`;
  if(f==="fq"||f==="hq"){const el=$("#"+f);if(el){el.focus();if(caret!=null)el.setSelectionRange(caret,caret)}}
  tick(true)}
function setView(v){view=v;try{localStorage.setItem("yango-tab",v)}catch(e){}render(true);window.scrollTo({top:0})}
$("#view").addEventListener("focusout",()=>setTimeout(()=>{if(dirty&&!viewBusy())render()},0));

/* ---------- vue : Ma journée ---------- */
function linkName(t){if(!t.lien)return"";const[k,id]=t.lien.split(":");const o=k==="c"?store.comptes.get(id):store.prospects.get(id);return o?o.enseigne:""}
function dayLabel(d){const td=today();const lab=parse(d).toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"});return d===td?"Aujourd'hui, "+lab:d===addDays(td,1)?"Demain, "+lab:d===addDays(td,-1)?"Hier, "+lab:lab.charAt(0).toUpperCase()+lab.slice(1)}
function trow(t,showDate){const st=tState(t);const end=t.debut!=null?t.debut+effDur(t):null;const ln=linkName(t);const td=today();
  return `<div class="trow ${st}" data-task="${esc(t.id)}" tabindex="0">
  <button class="check ${t.statut==="fait"?"on":""}" data-done="${esc(t.id)}" aria-label="${t.statut==="fait"?"Remettre à faire":"Marquer comme faite"}">✓</button>
  <div class="tt">${showDate&&t.date!==td?`<span>${fmt(t.date)}</span>`:""}<b>${t.debut!=null?hm(t.debut):"—"}</b><span>${end!=null?hm(end):"Sans horaire"}</span></div>
  <div class="tmain"><div class="ttl">${esc(t.titre)}</div><div class="tmeta">${catChip(t.categorie)}<span>${fmtDur(t.duree)}</span>${t.fixe?"<span>Heure fixe</span>":""}${t.priorite==="Haute"?'<span class="prio A">Priorité haute</span>':""}${ln?`<span>${esc(ln)}</span>`:""}${st==="retard"?'<span style="color:var(--late);font-weight:700">En retard</span>':""}${st==="en_cours"?`<span style="color:var(--accent);font-weight:700" data-cdrow="${esc(t.id)}"></span>`:""}${st==="en_pause"?'<span style="font-weight:700">En pause</span>':""}</div></div>
  <div class="tact">${t.statut==="en_pause"?`<button class="btn small" data-resume="${esc(t.id)}">Reprendre</button>`:t.date===td&&t.statut==="a_faire"&&t.debut!=null?`<button class="btn small" data-start="${esc(t.id)}">Démarrer</button>`:t.statut==="a_faire"&&t.debut==null?`<button class="btn small" data-plan="${esc(t.id)}">Planifier</button>`:""}</div></div>`}
function heroHtml(list){const run=running();
  if(run){const id=esc(run.id);const ln=linkName(run);
    return `<div class="hero run"><div><div class="lbl">En cours · ${esc(run.categorie)}</div><h3>${esc(run.titre)}</h3><div class="kmeta"><span>Démarrée à ${hmMs(run.startedAt)}</span><span>Fin prévue ${hmMs(run.startedAt+run.duree*60000)}</span>${ln?`<span>${esc(ln)}</span>`:""}</div></div>
    <div class="cd" data-cd="${id}">--:--</div><div class="pbar"><i data-pb="${id}"></i></div>
    <div class="row-actions"><button class="btn primary" data-finish="${id}">Terminer</button><button class="btn" data-extend="${id}" data-min="5">+5 min</button><button class="btn" data-extend="${id}" data-min="10">+10 min</button><button class="btn" data-extend="${id}" data-min="15">+15 min</button><button class="btn" data-pause="${id}">Pause</button><button class="btn" data-stop="${id}">Arrêter le décompte</button><button class="btn" data-task="${id}">Détails</button></div></div>`}
  const pz=T().find(t=>t.statut==="en_pause"&&t.date===today());
  if(pz){const id=esc(pz.id);const rem=pz.duree*60000-(pz.elapsedMs||0);
    return `<div class="hero"><div><div class="lbl">En pause · ${esc(pz.categorie)}</div><h3>${esc(pz.titre)}</h3><div class="kmeta"><span>Décompte arrêté, il reprend où tu l'as laissé.</span></div></div>
    <div class="cd soft">${rem>=0?fmtCd(rem):"+"+fmtCd(-rem)}</div>
    <div class="row-actions"><button class="btn primary" data-resume="${id}">Reprendre</button><button class="btn" data-finish="${id}">Terminer</button><button class="btn" data-stop="${id}">Arrêter le décompte</button><button class="btn" data-task="${id}">Détails</button></div></div>`}
  const next=list.find(t=>t.statut==="a_faire");
  if(next){const late=tState(next)==="retard";const id=esc(next.id);
    return `<div class="hero"><div><div class="lbl">${late?"Pas encore démarrée":"Prochaine activité"} · prévue à ${hm(next.debut)}</div><h3>${esc(next.titre)}</h3><div class="kmeta"><span>${fmtDur(next.duree)}</span>${next.fixe?"<span>Heure fixe</span>":""}${linkName(next)?`<span>${esc(linkName(next))}</span>`:""}</div></div>
    <div class="cd soft" data-until="${dayMs(next.date,next.debut)}"></div>
    <div class="row-actions"><button class="btn primary" data-start="${id}">Démarrer maintenant</button><button class="btn" data-snooze="${id}">Décaler de 15 min</button><button class="btn" data-task="${id}">Détails</button></div></div>`}
  if(list.length)return `<div class="hero"><div><div class="lbl">Journée</div><h3>Toutes les activités prévues sont faites.</h3></div></div>`;
  return ""}
VIEWS.agenda=function(){const d=agendaDate,isT=d===today();
  const all=tasksOn(d);const list=all.filter(t=>t.debut!=null).sort((a,b)=>a.debut-b.debut||PR[a.priorite]-PR[b.priorite]);const noSlot=all.filter(t=>t.debut==null&&t.statut!=="fait");
  let h=`<div class="daynav"><div class="d"><button class="btn small" data-day="-1" aria-label="Jour précédent">‹</button><h2>${esc(dayLabel(d))}</h2><button class="btn small" data-day="1" aria-label="Jour suivant">›</button>${isT?"":`<button class="btn small" data-day="0">Revenir à aujourd'hui</button>`}</div>
  <div class="row-actions"><button class="btn small" data-act="relancesToAgenda">Ajouter mes relances CRM</button>${"wakeLock" in navigator?`<button class="btn small" data-act="wake">${wake?"Écran maintenu allumé":"Garder l'écran allumé"}</button>`:""}</div></div>`;
  if(isT)h+=heroHtml(list);
  if(isT){const late=list.filter(t=>t.statut==="a_faire"&&tState(t)==="retard");
    if(late.length)h+=`<div class="banner lateb"><span>${late.length===1?"1 activité n'a pas démarré à l'heure.":late.length+" activités n'ont pas démarré à l'heure."}</span><button class="btn small" data-act="reflowNow">Réorganiser à partir de maintenant</button></div>`}
  const over=list.filter(t=>t.statut==="a_faire"&&!t.fixe&&t.debut+t.duree>cfg.jourFin);
  if(over.length)h+=`<div class="banner"><span>${over.length===1?"1 activité dépasse":over.length+" activités dépassent"} ta fin de journée (${hm(cfg.jourFin)}).</span><button class="btn small" data-act="overflowTomorrow">Reporter à demain</button></div>`;
  if(!all.length)h+=`<div class="timeline"><div class="empty">Rien de prévu ${isT?"aujourd'hui":"ce jour-là"}. Colle ton emploi du temps : les horaires, les durées et les rendez-vous sont reconnus automatiquement.<div class="row-actions" style="justify-content:center;margin-top:12px"><button class="btn primary" data-act="paste">Coller mon emploi du temps</button><button class="btn" data-act="addTask">Ajouter une tâche</button></div></div></div>`;
  else if(list.length){let rows="",prevEnd=null,placed=!isT;const nm=nowMin();
    for(const t of list){
      if(prevEnd!=null&&t.debut-prevEnd>=15)rows+=`<div class="gap">Libre · ${fmtDur(t.debut-prevEnd)}</div>`;
      if(!placed&&t.debut>nm&&t.statut!=="en_cours"){rows+=`<div class="nowline">Maintenant · ${hm(Math.floor(nm))}</div>`;placed=true}
      rows+=trow(t,false);prevEnd=Math.max(prevEnd??0,t.debut+effDur(t))}
    if(!placed)rows+=`<div class="nowline">Maintenant · ${hm(Math.floor(nm))}</div>`;
    h+=`<div class="timeline">${rows}</div>`}
  if(noSlot.length)h+=`<section class="group" style="margin-top:18px"><h2>Sans horaire<small>${noSlot.length}</small></h2><div class="list">${noSlot.map(t=>trow(t,false)).join("")}</div></section>`;
  if(all.length){const done=all.filter(t=>t.statut==="fait").length;const rest=all.filter(t=>t.statut!=="fait").reduce((s,t)=>s+t.duree,0);
    h+=`<p class="count" style="margin-top:12px">${done} sur ${all.length} activité${all.length>1?"s":""} faite${done>1?"s":""} · ${fmtDur(rest)} restant à faire.</p>`}
  h+=`<details class="panel" id="agCfg" style="margin-top:16px" ${dOpen("agCfg")}><summary>Réglages de l'agenda</summary>
  <div class="f2" style="margin-top:10px"><div class="field"><label for="aDeb">Début de journée</label><input type="time" id="aDeb" value="${hm(cfg.jourDebut)}"></div><div class="field"><label for="aFin">Fin de journée</label><input type="time" id="aFin" value="${hm(cfg.jourFin)}"></div>
  <div class="field"><label for="aPre">Rappel avant une activité à heure fixe</label><select id="aPre">${[0,5,10,15].map(v=>`<option value="${v}" ${v===cfg.preAlerte?"selected":""}>${v?v+" min avant":"Pas de rappel"}</option>`).join("")}</select></div>
  <div class="field"><label for="aSon">Son des alertes</label><select id="aSon"><option value="1" ${cfg.son?"selected":""}>Activé</option><option value="0" ${cfg.son?"":"selected"}>Coupé</option></select></div>
  <div class="field"><label for="aStop">À la fin du temps prévu</label><select id="aStop"><option value="0" ${cfg.stopAtZero?"":"selected"}>Continuer à compter le dépassement</option><option value="1" ${cfg.stopAtZero?"selected":""}>Arrêter le décompte à 00:00</option></select></div></div>
  <p class="count">Les alertes s'affichent tant que cette page est ouverte. Le son marche après ton premier clic sur la page.</p>
  <div class="row-actions"><button class="btn primary" data-act="saveAgenda">Enregistrer</button><button class="btn" data-act="testAlert">Tester l'alerte</button></div></details>`;
  return h};

/* ---------- vue : Tâches ---------- */
VIEWS.taches=function(){const td=today(),tm=addDays(td,1),wk=addDays(td,7);
  const L=T().filter(t=>(!tf.prio||t.priorite===tf.prio)&&(!tf.cat||t.categorie===tf.cat));
  const ord=(a,b)=>a.date.localeCompare(b.date)||((a.debut??9999)-(b.debut??9999))||PR[a.priorite]-PR[b.priorite];
  const open=L.filter(t=>t.statut!=="fait");
  const G=[["late","En retard",open.filter(t=>tState(t)==="retard"),"late"],["today","Aujourd'hui",open.filter(t=>t.date===td&&tState(t)!=="retard")],
    ["tomorrow","Demain",open.filter(t=>t.date===tm)],["week","Dans les 7 jours",open.filter(t=>t.date>tm&&t.date<=wk)],["later","Plus tard",open.filter(t=>t.date>wk)]];
  const done=L.filter(t=>t.statut==="fait"&&t.date===td);
  let h=`<div class="quickadd"><div class="field wide"><label for="qT">Nouvelle tâche</label><input id="qT" placeholder="Ex. Relancer CDCI sur la proposition"></div>
  <div class="field"><label for="qD">Jour</label><input type="date" id="qD" value="${td}"></div><div class="field"><label for="qH">Heure (vide = 1er créneau libre)</label><input type="time" id="qH"></div>
  <div class="field"><label for="qM">Durée</label><select id="qM">${[10,15,30,45,60,90,120].map(v=>`<option value="${v}" ${v===30?"selected":""}>${fmtDur(v)}</option>`).join("")}</select></div>
  <div class="field"><label for="qP">Priorité</label><select id="qP">${opts(PRIOS,"Moyenne")}</select></div><button class="btn primary" data-act="quickAdd">Ajouter</button></div>
  <div class="filters"><select id="tfP">${opts(PRIOS,tf.prio,"Toutes priorités")}</select><select id="tfC">${opts(CATS,tf.cat,"Tous les types")}</select></div>`;
  if(!T().length)return h+`<div class="list"><div class="empty">Ta liste est vide. Ajoute une tâche ci-dessus ou colle ton emploi du temps.</div></div>`;
  for(const[k,t,list,cls]of G){if(!list.length&&k!=="today")continue;list.sort(ord);
    h+=`<section class="group ${cls||""}"><h2>${t}<small>${list.length}</small>${k==="late"?`<button class="btn small" data-act="lateToToday">Replacer aujourd'hui à partir de maintenant</button>`:""}</h2><div class="list">${list.length?list.map(x=>trow(x,true)).join(""):`<div class="empty">Rien à faire pour l'instant.</div>`}</div></section>`}
  if(done.length)h+=`<details id="doneToday" ${dOpen("doneToday")}><summary>Faites aujourd'hui (${done.length})</summary><div class="list" style="margin-top:8px">${done.sort(ord).map(x=>trow(x,false)).join("")}</div></details>`;
  return h};


/* ---------- vue : Historique des tâches ---------- */
const HPER=[{k:"7",l:"7 derniers jours"},{k:"30",l:"30 derniers jours"},{k:"90",l:"3 derniers mois"},{k:"365",l:"12 derniers mois"},{k:"all",l:"Depuis le début"}];
const HST=[{k:"fait",l:"Faites"},{k:"non_fait",l:"Non faites"}];
function histList(){const td=today();const from=hf.periode==="all"?"":addDays(td,-(+hf.periode)+1);const q=norm(hf.q);
  return T().filter(t=>t.date&&t.date<=td&&(!from||t.date>=from)
    &&(!hf.statut||(hf.statut==="fait")===(t.statut==="fait"))
    &&(!hf.prio||t.priorite===hf.prio)&&(!hf.cat||t.categorie===hf.cat)
    &&(!q||norm([t.titre,t.notes,linkName(t),t.categorie].join(" ")).includes(q)))
  .sort((a,b)=>b.date.localeCompare(a.date)||((a.debut??9999)-(b.debut??9999)))}
const spent=t=>t.dureeReelle||t.duree||0;
VIEWS.historique=function(){const L=histList();
  let h=`<div class="filters"><input id="hq" type="search" placeholder="Rechercher une tâche, une enseigne, une note…" value="${esc(hf.q)}" aria-label="Rechercher dans l'historique">
  <select id="hP" aria-label="Période">${opts(HPER,hf.periode)}</select><select id="hS" aria-label="Statut">${opts(HST,hf.statut,"Faites et non faites")}</select>
  <select id="hPr" aria-label="Priorité">${opts(PRIOS,hf.prio,"Toutes priorités")}</select><select id="hC" aria-label="Type">${opts(CATS,hf.cat,"Tous les types")}</select></div>`;
  if(!L.length)return h+`<div class="list"><div class="empty">${T().length?"Aucune tâche ne correspond à ces filtres sur cette période.":"Ton historique est vide pour l'instant. Les tâches apparaîtront ici jour après jour."}</div></div>`;
  const shown=L.slice(0,hLimit);const days=new Map();shown.forEach(t=>{if(!days.has(t.date))days.set(t.date,[]);days.get(t.date).push(t)});
  for(const[d,list]of days){const all=L.filter(t=>t.date===d);const dn=all.filter(t=>t.statut==="fait");
    h+=`<section class="group"><h2>${esc(dayLabel(d))}<small>${dn.length}/${all.length} faite${dn.length>1?"s":""}${dn.length?" · "+fmtDur(dn.reduce((s,t)=>s+spent(t),0)):""}</small></h2><div class="list">${list.map(x=>trow(x,false)).join("")}</div></section>`}
  if(L.length>shown.length)h+=`<div class="row-actions" style="justify-content:center;margin-top:12px"><button class="btn" data-act="histMore">Afficher plus (${L.length-shown.length} restante${L.length-shown.length>1?"s":""})</button></div>`;
  return h};

/* ---------- vue : Grands comptes ---------- */
const ticketsOf=id=>K().filter(t=>t.compteId===id);
const openTk=id=>ticketsOf(id).filter(t=>t.statut!=="resolu");
const onbDone=c=>(c.onboarding||[]).filter(s=>s.fait).length;
function health(c){if(c.phase==="resilie")return{label:"Résilié",c:"var(--muted)",score:null,reasons:[]};
  let s=80;const r=[],o=openTk(c.id),td=today();
  const bl=o.filter(t=>t.gravite==="Bloquant").length,im=o.filter(t=>t.gravite==="Important").length,mi=o.filter(t=>t.gravite==="Mineur").length;
  if(bl){s-=35*bl;r.push(`${bl} difficulté${bl>1?"s":""} bloquante${bl>1?"s":""}`)}
  if(im){s-=15*im;r.push(`${im} difficulté${im>1?"s":""} importante${im>1?"s":""}`)}
  s-=5*mi;
  const late=o.filter(t=>t.echeance&&t.echeance<td).length;if(late){s-=10*late;r.push(`${late} difficulté${late>1?"s":""} hors délai`)}
  if(c.satisfaction){s+=(c.satisfaction-3)*10;if(c.satisfaction<=2)r.push(`Satisfaction ${c.satisfaction}/5 au dernier point`)}
  if(c.prochainPoint&&c.prochainPoint<td&&c.phase!=="pause"){const d=daysBetween(c.prochainPoint,td);s-=Math.min(25,d*3);r.push(`Point de suivi en retard de ${d} j`)}
  if(c.phase==="integration"&&c.dateSignature){const d=daysBetween(c.dateSignature,td);if(d>21){s-=15;r.push(`Intégration commencée il y a ${d} jours`)}}
  s=Math.max(0,Math.min(100,s));
  return s>=65?{label:"Bonne santé",c:"var(--good)",score:s,reasons:r}:s>=40?{label:"À surveiller",c:"var(--warn)",score:s,reasons:r}:{label:"Critique",c:"var(--late)",score:s,reasons:r}}
function newCompte(base){return{id:newId(),enseigne:"",prospectId:"",segment:SEGMENTS[1],groupe:"",commune:"",adresse:"",magasins:1,contacts:[],dateSignature:today(),phase:"integration",creation:"content_creation",categorie:"",
  onboarding:ONB.map((l,i)=>({k:"o"+i,l,fait:i===0,date:i===0?today():""})),frequence:7,dernierPoint:"",prochainPoint:addBiz(2),satisfaction:null,historique:[],perf:[],notes:"",createdAt:today(),...base}}
function ensureCompte(p){const ex=C().find(c=>c.prospectId===p.id);if(ex)return ex;
  const c=newCompte({enseigne:p.enseigne,prospectId:p.id,segment:p.segment,categorie:p.categorie||"",creation:p.creation||"content_creation",groupe:p.groupe||"",commune:p.commune||"",adresse:p.adresse||"",magasins:p.magasins||1,
    contacts:(p.contact||p.tel1||p.email)?[{nom:p.contact||"Contact principal",role:p.poste||"",tel:p.tel1||"",email:p.email||""}]:[]});put("comptes",c);return c}
function makeExample(){const td=today();const c=newCompte({enseigne:"Exemple – Supermarché Démo",exemple:true,commune:"Cocody",magasins:2,dateSignature:addDays(td,-12),
  contacts:[{nom:"Gérant (exemple)",role:"Gérant",tel:"+225 00 00 00 00 00",email:""}],satisfaction:4,dernierPoint:addDays(td,-8),prochainPoint:addDays(td,-1),
  historique:[{date:addDays(td,-8),type:"Visite",resume:"Exemple : catalogue reçu, formation prévue la semaine prochaine.",satisfaction:4}],
  perf:[{semaine:addDays(monday(),-7),commandes:6,ca:185000,note:"Exemple"},{semaine:monday(),commandes:9,ca:262000,note:"Exemple"}],notes:"Compte d'exemple : supprime-le quand tu ajoutes ton premier vrai compte."});
  c.onboarding=c.onboarding.map((s,i)=>i<4?{...s,fait:true,date:addDays(td,-12+i*2)}:s);put("comptes",c);
  put("tickets",{id:newId(),compteId:c.id,titre:"Exemple : produits en rupture encore visibles en ligne",categorie:"Stock et ruptures",gravite:"Important",statut:"ouvert",ouvertLe:addDays(td,-2),echeance:addDays(td,1),description:"Exemple : 5 références affichées alors qu'elles sont épuisées.",actions:[],resolution:"",resoluLe:""});
  return c}
function kcard(c){const h=health(c),o=openTk(c.id),n=onbDone(c),tot=(c.onboarding||[]).length||1,late=c.prochainPoint&&c.prochainPoint<today();
  return `<div class="kcard" data-cid="${esc(c.id)}" tabindex="0"><div class="row-actions" style="justify-content:space-between"><h3>${esc(c.enseigne)}</h3>${phaseChip(c.phase)}</div>
  ${c.creation||c.categorie?`<div class="kmeta">${crchip(c.creation)}${c.categorie?`<span>${esc(c.categorie)}</span>`:""}</div>`:""}
  <span class="health" style="--c:${h.c}">${h.label}${h.score!=null?" · "+h.score+"/100":""}</span>
  ${c.phase==="integration"?`<div><div class="kmeta" style="margin-bottom:4px"><span>Intégration ${n}/${tot}</span></div><div class="mini"><i style="width:${n/tot*100}%"></i></div></div>`:""}
  <div class="kmeta"><span style="${o.length?"color:var(--warn);font-weight:600":""}">${o.length?plural(o.length,"difficulté")+" ouverte"+(o.length>1?"s":""):"Aucune difficulté"}</span><span style="${late?"color:var(--late);font-weight:700":""}">Point de suivi ${fmt(c.prochainPoint)}</span>${c.satisfaction?`<span>Satisfaction ${c.satisfaction}/5</span>`:""}${c.exemple?'<span class="tag">Exemple</span>':""}</div></div>`}
VIEWS.comptes=function(){const L=C().filter(c=>!kCat||c.categorie===kCat);const td=today();
  if(!C().length)return `<div class="list"><div class="empty">Aucun grand compte pour l'instant. Un compte est créé automatiquement quand une enseigne passe à « Signé » dans le CRM. Tu peux aussi en ajouter un toi-même.<div class="row-actions" style="justify-content:center;margin-top:12px"><button class="btn primary" data-act="addCompte">Ajouter un compte</button><button class="btn" data-act="example">Voir un compte d'exemple</button></div></div></div>`;
  const todo=[];
  for(const c of L){if(["pause","resilie"].includes(c.phase))continue;
    if(c.prochainPoint&&c.prochainPoint<=td)todo.push({c,r:0,date:c.prochainPoint,txt:c.prochainPoint<td?`Point de suivi en retard de ${daysBetween(c.prochainPoint,td)} j`:"Point de suivi prévu aujourd'hui",plan:`data-planc="${esc(c.id)}"`});
    if(c.phase==="integration"){const nx=(c.onboarding||[]).find(s=>!s.fait);if(nx)todo.push({c,r:2,date:"",txt:"Intégration : "+nx.l})}}
  for(const t of K()){if(t.statut==="resolu")continue;const c=store.comptes.get(t.compteId);if(!c)continue;
    if(t.gravite==="Bloquant"||(t.echeance&&t.echeance<=td))todo.push({c,r:t.gravite==="Bloquant"?-1:1,date:t.echeance,txt:`${t.gravite} : ${t.titre}`+(t.echeance&&t.echeance<td?" (hors délai)":""),plan:`data-plank="${esc(t.id)}"`})}
  todo.sort((a,b)=>a.r-b.r||(a.date||"9").localeCompare(b.date||"9"));
  let h=`<div class="filters"><select id="kCat">${opts(CATEGORIES,kCat,"Toutes les catégories")}</select></div><section class="group"><h2>À traiter<small>${todo.length}</small></h2><div class="list">${todo.length?todo.map(x=>`<div class="item" data-cid="${esc(x.c.id)}" tabindex="0" style="grid-template-columns:minmax(0,1fr) minmax(0,1.6fr) auto"><div class="name">${esc(x.c.enseigne)}</div><div class="act">${esc(x.txt)}</div><div>${x.plan?`<button class="btn small" ${x.plan}>Planifier</button>`:""}</div></div>`).join(""):`<div class="empty">Tout est à jour.</div>`}</div></section>`;
  const ord={integration:0,actif:1,pause:2,resilie:3};
  h+=`<section class="group"><h2>Comptes<small>${L.length}</small></h2><div class="kcards">${L.sort((a,b)=>ord[a.phase]-ord[b.phase]||(health(a).score??999)-(health(b).score??999)).map(kcard).join("")}</div></section>`;
  const o=K().filter(t=>t.statut!=="resolu").sort((a,b)=>GRAV.indexOf(a.gravite)-GRAV.indexOf(b.gravite)||(a.echeance||"").localeCompare(b.echeance||""));
  if(o.length)h+=`<section class="group"><h2>Difficultés ouvertes<small>${o.length}</small></h2><div class="tablewrap"><table><thead><tr><th>Compte</th><th>Difficulté</th><th>Type</th><th>Gravité</th><th>Statut</th><th>Ouverte le</th><th>Échéance</th></tr></thead><tbody>
  ${o.map(t=>{const c=store.comptes.get(t.compteId);const late=t.echeance&&t.echeance<td;return `<tr data-cid="${esc(t.compteId)}"><td><b>${esc(c?c.enseigne:"—")}</b></td><td>${esc(t.titre)}</td><td>${esc(t.categorie)}</td><td><span class="health" style="--c:${GRAVC[t.gravite]}">${esc(t.gravite)}</span></td><td>${esc(TSL[t.statut])}</td><td>${fmt(t.ouvertLe)}</td><td style="${late?"color:var(--late);font-weight:700":""}">${fmt(t.echeance)}</td></tr>`}).join("")}</tbody></table></div></section>`;
  return h};

/* ---------- vues CRM ---------- */
function itemRow(p){const late=p.prochaineRelance&&p.prochaineRelance<today();
  return `<div class="item" data-id="${esc(p.id)}" tabindex="0"><div class="name">${esc(p.enseigne)}<span>${esc([p.commune,p.joignabilite!=="Numéro OK"?p.joignabilite:p.tel1].filter(Boolean).join(" · "))}</span></div>
  ${schip(stOf(p))}<div class="act">${esc(p.prochaineAction||"—")}</div><div class="date ${late?"late":""}">${fmt(p.prochaineRelance)}</div></div>`}
function emptyAll(){return `<div class="list"><div class="empty">Aucune enseigne pour l'instant. Ajoute ton premier supermarché ou colle une liste depuis Excel.<div class="row-actions" style="justify-content:center;margin-top:12px"><button class="btn primary" data-act="addProspect">Ajouter une enseigne</button><button class="btn" data-act="pasteList">Coller une liste</button></div></div></div>`}
VIEWS.relances=function(){if(!store.prospects.size)return emptyAll();const b=buckets();
  const lb=b.late.length?`<div class="banner lateb"><span><b>${b.late.length}</b> relance${b.late.length>1?"s":""} en retard. Répartis-les sur les prochains jours sans surcharger tes journées.</span><button class="btn small primary" data-act="lateOpen">Reprogrammer les retards</button></div>`:"";
  const G=[["late","En retard","late"],["today","Aujourd'hui"],["tomorrow","Demain"],["week","Dans les 7 jours"],["later","Plus tard"],["none","Sans date de relance"]];
  return lb+G.filter(([k])=>b[k].length||k==="today").map(([k,t,c])=>`<section class="group ${c||""}" id="g-${k}"><h2>${t}<small>${b[k].length} enseigne${b[k].length>1?"s":""}</small></h2>
  <div class="list">${b[k].length?b[k].map(itemRow).join(""):`<div class="empty">Rien de prévu aujourd'hui.</div>`}</div></section>`).join("")};
let pipeMode="prospection",pipeCat="",kCat="",pipeSel=null,pipeConfirm=false;
function selBar(){const n=pipeSel.size,s=n>1?"s":"";
  return `<div class="banner lateb">${pipeConfirm?`<span>Supprimer définitivement ${n} shop${s} et leur historique ? Cette action est irréversible.</span><button class="btn small danger" data-act="pipeDelYes">Oui, supprimer</button><button class="btn small" data-act="pipeDelNo">Annuler</button>`
  :`<span>${n?`${n} shop${s} sélectionné${s}.`:"Touche les cartes à supprimer, ou « Tout cocher » sur une colonne."}</span><button class="btn small danger" data-act="pipeDel" ${n?"":"disabled"}>Supprimer la sélection</button>${n?`<button class="btn small" data-act="pipeClear">Tout décocher</button>`:""}`}</div>`}
VIEWS.pipeline=function(){if(!store.prospects.size)return emptyAll();
  const L=P().filter(p=>!pipeCat||p.categorie===pipeCat);
  let h=`<div class="filters"><div class="seg"><button data-pmode="prospection" aria-pressed="${pipeMode==="prospection"}">Statut de prospection</button><button data-pmode="creation" aria-pressed="${pipeMode==="creation"}">Statut de création</button></div><select id="pCat">${opts(CATEGORIES,pipeCat,"Toutes les catégories")}</select><button class="btn small" data-act="stEdit">Gérer les statuts</button><button class="btn small" data-act="catEdit">Gérer les catégories</button>${pipeSel?`<button class="btn small" data-act="pipeSelOff">Terminer la sélection</button>`:`<button class="btn small danger" data-act="pipeSelOn">Supprimer des shops</button>`}</div>${pipeSel?selBar():""}`;
  const selAll=X=>pipeSel&&X.length?`<button class="btn small" style="margin:0 4px 8px" data-pall="${X.map(p=>esc(p.id)).join(",")}">${X.every(p=>pipeSel.has(p.id))?"Tout décocher":"Tout cocher"}</button>`:"";
  const card=(p,c)=>`<div class="card${pipeSel&&pipeSel.has(p.id)?" sel":""}" style="--c:${c}" data-id="${esc(p.id)}" tabindex="0">${pipeSel?`<input type="checkbox" class="pchk" ${pipeSel.has(p.id)?"checked":""} tabindex="-1" aria-label="Sélectionner ${esc(p.enseigne)}">`:""}<b>${esc(p.enseigne)}</b><small>${esc([p.categorie,p.commune].filter(Boolean).join(" · ")||p.segment)}${p.prochaineRelance&&!CLOSED_S.has(stOf(p))?" · relance "+fmt(p.prochaineRelance):""}</small>${pipeMode==="prospection"&&p.creation?`<div style="margin-top:5px">${crchip(p.creation)}</div>`:""}</div>`;
  const sortR=(a,b)=>(a.prochaineRelance||"9").localeCompare(b.prochaineRelance||"9");
  if(pipeMode==="creation"){const S=L.filter(p=>["agreed","waiting_docs","signed"].includes(stOf(p))||p.creation);
    if(!S.length)h+=`<p class="count">Les shops arrivent ici dès qu'ils passent en Agreed, Waiting for docs ou Signed.</p>`;
    return h+`<div class="board">${[{k:"",l:"Pas encore commencé"},...CREA].map(c=>{const X=S.filter(p=>(p.creation||"")===c.k).sort(sortR);return `<div class="col"><h3><span>${c.l}</span><span>${X.length}</span></h3>${selAll(X)}${X.map(p=>card(p,CRC[c.k]||"var(--muted)")).join("")}</div>`}).join("")}</div>`}
  return h+`<div class="board">${STATUTS.map(s=>{const X=L.filter(p=>stOf(p)===s.k).sort(sortR);return `<div class="col"><h3><span>${s.l}</span><span>${X.length}</span></h3>${selAll(X)}${X.map(p=>card(p,SCOL[s.k])).join("")}</div>`}).join("")}</div>`};
VIEWS.base=function(){const q=filt.q.trim().toLowerCase();
  const L=P().filter(p=>(!filt.etape||stOf(p)===filt.etape)&&(!filt.cat||p.categorie===filt.cat)&&(!filt.segment||p.segment===filt.segment)&&
   (!q||[p.enseigne,p.categorie,p.groupe,p.adresse,p.commune,p.contact,p.tel1,p.tel2,p.email,p.notes].join(" ").toLowerCase().includes(q)))
   .sort((a,b)=>{const k=sort.k;const va=k==="statut"?String(STATUTS.findIndex(s=>s.k===stOf(a))):a[k],vb=k==="statut"?String(STATUTS.findIndex(s=>s.k===stOf(b))):b[k];return String(va??"").localeCompare(String(vb??""),"fr",{numeric:true})*sort.dir||a.enseigne.localeCompare(b.enseigne)});
  const Cc=[["enseigne","Shop / enseigne"],["categorie","Catégorie"],["commune","Commune"],["tel1","Téléphone"],["joignabilite","Joignabilité"],["statut","Statut"],["prochaineRelance","Relance"]];
  return `<div class="filters"><input id="fq" type="search" placeholder="Rechercher une enseigne, une adresse, un numéro…" value="${esc(filt.q)}">
  <select id="fe">${opts(STATUTS,filt.etape,"Tous les statuts")}</select><select id="fc">${opts(CATEGORIES,filt.cat,"Toutes les catégories")}</select><select id="fs">${opts(SEGMENTS,filt.segment,"Tous les segments")}</select><button class="btn small" data-act="catEdit">Gérer les catégories</button></div>
  <p class="count">${L.length} enseigne${L.length>1?"s":""}</p>
  <div class="tablewrap"><table><thead><tr>${Cc.map(([k,l])=>`<th data-sort="${k}">${l}${sort.k===k?(sort.dir>0?" ▲":" ▼"):""}</th>`).join("")}</tr></thead><tbody>
  ${L.map(p=>`<tr data-id="${esc(p.id)}" tabindex="0"><td><b>${esc(p.enseigne)}</b></td><td>${esc(p.categorie||"—")}</td><td>${esc(p.commune)}</td><td style="white-space:nowrap">${esc(p.tel1||"—")}${p.tel2?` <span class="count">+${String(p.tel2).split("/").filter(x=>x.trim()).length}</span>`:""}</td><td>${p.joignabilite==="Numéro OK"?"Numéro OK":`<span class="tag">${esc(p.joignabilite)}</span>`}</td><td>${schip(stOf(p))} ${crchip(p.creation)}</td><td style="white-space:nowrap">${fmt(p.prochaineRelance)}</td></tr>`).join("")||`<tr><td colspan="8" class="empty">Aucune enseigne ne correspond à ces filtres.</td></tr>`}</tbody></table></div>`};
function mailText(p){const nom=p&&p.contact?p.contact:"[Nom]";
  return `Objet : Partenariat Yango Food${p?" – "+p.enseigne:""}\n\nBonjour Monsieur/Madame ${nom},\n\nJe me permets de vous contacter au nom de Yango Food, dans le cadre du développement de nos partenariats avec les supermarchés.\n\nNous souhaitons étudier avec votre enseigne la possibilité de proposer vos produits sur notre plateforme afin de toucher de nouveaux clients et de développer vos ventes.\n\nSeriez-vous disponible pour un bref échange de 15 à 20 minutes cette semaine afin que nous puissions vous présenter le fonctionnement du partenariat ?\n\nJe reste à votre disposition pour convenir d'un créneau.\n\nBien cordialement,\n${cfg.signature}`}
function scriptSteps(p){return(cfg.script&&cfg.script.length?cfg.script:DEF_SCRIPT).map(s=>[s.t,s.g,fillVars(s.s,p)])}
const stepsHtml=p=>`<ol class="steps">${scriptSteps(p).map(([t,g,s])=>`<li><div><b>${t}</b><span class="goalline">${g}</span><p>${esc(s)}</p></div></li>`).join("")}</ol>`;
const objHtml=()=>objs().filter(o=>o.k!=="autre").map(o=>`<details class="obj"><summary>${esc(o.q)}</summary><dl><dt>Ce qu'il faut comprendre</dt><dd>${esc(o.c)}</dd><dt>Réponse à privilégier</dt><dd>${esc(o.r)}</dd></dl></details>`).join("");
VIEWS.script=function(){return `<div class="grid2">${scriptPanel()}${objPanel()}
  <div class="panel"><h3>Email de prise de contact</h3><pre class="mail" id="mailBase">${esc(mailText(null))}</pre><button class="btn small" data-copy="mailBase">Copier l'email</button></div>
  <div class="panel"><h3>Réglages</h3>
   <div class="f2"><div class="field"><label for="gA">Ton prénom dans le script</label><input id="gA" value="${esc(cfg.appelant)}"></div>
   <div class="field"><label for="gC">Appels par semaine</label><input id="gC" type="number" min="0" value="${cfg.appels}"></div>
   <div class="field"><label for="gR">RDV par semaine</label><input id="gR" type="number" min="0" value="${cfg.rdv}"></div>
   <div class="field"><label for="gP">Propositions par semaine</label><input id="gP" type="number" min="0" value="${cfg.propositions}"></div>
   <div class="field"><label for="gS">Signatures par mois</label><input id="gS" type="number" min="0" value="${cfg.signes}"></div></div>
   <div class="field"><label for="gSig">Signature des emails</label><textarea id="gSig" rows="3">${esc(cfg.signature)}</textarea></div>
   <button class="btn primary" data-act="saveGoals">Enregistrer les réglages</button></div></div>`};
const bars=(rows,max)=>{max=max||Math.max(1,...rows.map(r=>r.n));return rows.map(r=>`<div class="bar" style="${r.c?"--c:"+r.c:""}"><span>${esc(r.l)}</span><div class="track"><div class="fill" style="width:${(r.n/max*100).toFixed(1)}%"></div></div><span class="n">${r.n}${r.s||""}</span></div>`).join("")};
VIEWS.stats=function(){if(!store.prospects.size)return emptyAll();const w=weekStats(),A=P(),Cl=calls();
  const goal=(l,v,g)=>{const p=g?Math.min(100,v/g*100):0;return `<div class="goal"><span>${l}</span><b>${v} / ${g}</b><div class="track"><div class="fill ${v>=g&&g?"ok":""}" style="width:${p}%"></div></div></div>`};
  const fun=STATUTS.map(e=>({l:e.l,n:A.filter(p=>stOf(p)===e.k).length,c:SCOL[e.k]}));
  const catR=CATEGORIES.map(c=>({l:c,n:A.filter(p=>p.categorie===c).length})).filter(r=>r.n).sort((a,b)=>b.n-a.n);
  const creR=CREA.map(c=>({l:c.l,n:A.filter(p=>p.creation===c.k).length,c:CRC[c.k]}));
  const res={};Cl.forEach(h=>res[h.resultat]=(res[h.resultat]||0)+1);
  const ob={};A.forEach(p=>(p.objections||[]).forEach(o=>ob[o]=(ob[o]||0)+1));
  const seg=SEGMENTS.map(s=>{const L=A.filter(p=>p.segment===s);return{l:s,n:L.length,s:L.length?` · ${L.filter(p=>["negociation","agreed","waiting_docs","signed"].includes(stOf(p))).length} avancées`:""}}).filter(r=>r.n);
  const reached=Cl.filter(h=>!["nr","busy","wrong"].includes(h.k)).length;
  const joi=JOIGN.map(j=>({l:j,n:A.filter(p=>p.joignabilite===j&&!CLOSED_S.has(stOf(p))).length,c:j==="Numéro OK"?"var(--good)":"var(--warn)"})).filter(r=>r.n);
  const tdone=T().filter(t=>t.statut==="fait"&&t.date>=monday()).length,ttot=T().filter(t=>t.date>=monday()&&t.date<addDays(monday(),7)).length;
  return `<div class="grid2">
  <div class="panel"><h3>Objectifs</h3>${goal("Appels cette semaine",w.appels,cfg.appels)}${goal("RDV cette semaine",w.rdv,cfg.rdv)}${goal("Propositions cette semaine",w.propositions,cfg.propositions)}${goal("Signatures ce mois",w.signes,cfg.signes)}${ttot?goal("Activités de l'agenda faites cette semaine",tdone,ttot):""}
   <p class="count" style="margin-top:12px">${Cl.length} appel${Cl.length>1?"s":""} noté${Cl.length>1?"s":""} au total, dont ${Cl.length?Math.round(reached/Cl.length*100):0} % ont abouti à une conversation.</p></div>
  <div class="panel"><h3>Statut de prospection</h3>${bars(fun)}</div>
  <div class="panel"><h3>Statut de création</h3>${creR.some(r=>r.n)?bars(creR):'<p class="count">Aucun compte en création pour l\'instant.</p>'}</div>
  <div class="panel"><h3>Par catégorie</h3>${catR.length?bars(catR):'<p class="count">Renseigne la catégorie des shops pour voir la répartition.</p>'}</div>
  <div class="panel"><h3>Résultats des appels</h3>${Object.keys(res).length?bars(Object.entries(res).sort((a,b)=>b[1]-a[1]).map(([l,n])=>({l,n}))):'<p class="count">Note ton premier appel depuis la fiche d\'une enseigne pour voir les résultats ici.</p>'}</div>
  <div class="panel"><h3>Objections entendues</h3>${Object.keys(ob).length?bars(Object.entries(ob).sort((a,b)=>b[1]-a[1]).map(([k,n])=>({l:OLk(k),n,c:"var(--e-negociation)"}))):'<p class="count">Aucune objection notée pour l\'instant.</p>'}</div>
  <div class="panel"><h3>Par segment</h3>${bars(seg)}</div>
  <div class="panel"><h3>Coordonnées des enseignes actives</h3>${bars(joi)}</div></div>`};

/* ================= script, objections et messages ================= */
function fillVars(s,p){const nom=p?(p.contact||(p.contacts&&p.contacts[0]&&p.contacts[0].nom)||""):"[Nom]";const shop=p?p.enseigne:"[Shop]";
  return String(s||"").replace(/ \{nom\}/g,nom?" "+nom:"").replace(/\{nom\}/g,nom).replace(/\{shop\}/g,shop).replace(/\{agent\}/g,cfg.appelant||"").replace(/\{date\}/g,new Date().toLocaleDateString("fr-FR"))}
const msgs=()=>(cfg.messages&&cfg.messages.length?cfg.messages:DEF_MSGS);
const msgTel=c=>c.tel1||((c.contacts||[]).find(x=>x.tel)||{}).tel||"";
function suggestCat(p){if(p.creation==="onboarding_done"||p.creation==="launched")return"Suivi";if(p.creation)return"Onboarding";
  if(p.phase)return"Suivi";const s=stOf(p);if(["agreed","waiting_docs","signed"].includes(s))return"Création de compte";return"Prospection"}
function msgSection(p){const M=msgs();const sc=suggestCat(p);const first=M.find(m=>m.cat===sc)||M[0];const tel=msgTel(p);
  return `<div class="section" id="secMsg"><h3>Messages à envoyer</h3><div class="field"><label for="mSel">Message</label><select id="mSel">${MCATS.map(c=>{const X=M.filter(m=>m.cat===c);return X.length?`<optgroup label="${esc(c)}">${X.map(m=>`<option value="${esc(m.id)}" ${m===first?"selected":""}>${esc(m.titre)}</option>`).join("")}</optgroup>`:""}).join("")}</select></div>
  <pre class="mail" id="mPrev"></pre><div class="row-actions"><button class="btn small" data-copy="mPrev">Copier</button>${tel?`<a class="btn small" id="mWa" target="_blank" rel="noopener" href="#">Ouvrir dans WhatsApp</a>`:""}<button class="btn small" id="mLog">Noter comme envoyé</button></div></div>`}
function wireMsgs(p,tel,onLog){const sel=$("#mSel");if(!sel)return;
  const up=()=>{const m=msgs().find(x=>x.id===sel.value);const txt=fillVars(m?m.texte:"",p);$("#mPrev").textContent=txt;const wa=$("#mWa");
    if(wa){let d=String(tel||"").replace(/\D/g,"");if(d.length===10)d="225"+d;wa.href="https://wa.me/"+d+"?text="+encodeURIComponent(txt)}};
  sel.onchange=up;up();$("#mLog").onclick=()=>{const m=msgs().find(x=>x.id===sel.value);onLog(m?m.titre:"Message")}}
function syncCompte(p){const c=C().find(x=>x.prospectId===p.id);if(c&&(c.creation!==p.creation||(p.categorie&&c.categorie!==p.categorie)))put("comptes",{...c,creation:p.creation||c.creation,categorie:p.categorie||c.categorie||""})}
let scriptDraft=null,objDraft=null;
function readScript(){return scriptDraft.map((_,i)=>({t:$("#sc-t-"+i).value.trim(),g:$("#sc-g-"+i).value.trim(),s:$("#sc-s-"+i).value.trim()}))}
function readObj(){return objDraft.map((o,i)=>({...o,q:$("#ob-q-"+i).value.trim(),c:$("#ob-c-"+i).value.trim(),r:$("#ob-r-"+i).value.trim()}))}
function scriptAct(a){
  if(a==="scEdit")scriptDraft=(cfg.script&&cfg.script.length?cfg.script:DEF_SCRIPT).map(x=>({...x}));
  else if(a==="scAdd"){scriptDraft=readScript();scriptDraft.push({t:"Nouvelle étape",g:"",s:""})}
  else if(a==="scCancel")scriptDraft=null;
  else if(a==="scReset")scriptDraft=DEF_SCRIPT.map(x=>({...x}));
  else if(a==="scSave"){const S=readScript().filter(x=>x.t||x.s);if(!S.length){toast("Garde au moins une étape.");return}saveCfg({script:S});scriptDraft=null;toast("Script enregistré.")}
  else if(a==="obEdit")objDraft=objs().map(x=>({...x}));
  else if(a==="obAdd"){objDraft=readObj();objDraft.push({k:"o"+newId(),q:"",c:"",r:""})}
  else if(a==="obCancel")objDraft=null;
  else if(a==="obReset")objDraft=OBJ.map(x=>({...x}));
  else if(a==="obSave"){const prev=objs();const O=readObj().filter(x=>x.q).map(x=>{const old=prev.find(o=>o.k===x.k);return{...x,l:old&&old.q===x.q&&old.l?old.l:x.q.replace(/[«»"]/g,"").trim().slice(0,48)}});
    saveCfg({objections:O});objDraft=null;toast("Objections enregistrées.")}
  render(true)}
function scriptPanel(){
  if(scriptDraft)return `<div class="panel"><h3>Modifier le script</h3><p class="count">Variables remplies automatiquement : {nom} = contact, {shop} = nom du shop, {agent} = ton prénom.</p>
  ${scriptDraft.map((s,i)=>`<div class="tk" style="--c:var(--line)"><div class="f2"><div class="field"><label for="sc-t-${i}">Étape ${i+1}</label><input id="sc-t-${i}" value="${esc(s.t)}"></div><div class="field"><label for="sc-g-${i}">Objectif</label><input id="sc-g-${i}" value="${esc(s.g)}"></div></div><div class="field"><label for="sc-s-${i}">Ce que tu dis</label><textarea id="sc-s-${i}" rows="3">${esc(s.s)}</textarea></div><button class="btn small danger" data-scdel="${i}">Retirer cette étape</button></div>`).join("")}
  <div class="row-actions"><button class="btn small" data-act="scAdd">Ajouter une étape</button><button class="btn primary" data-act="scSave">Enregistrer le script</button><button class="btn" data-act="scCancel">Annuler</button><button class="btn small" data-act="scReset">Revenir au script d'origine</button></div></div>`;
  return `<div class="panel"><h3>Déroulé de l'appel</h3>${stepsHtml(null)}
   <div class="hint" style="margin-top:10px"><b>Si on te dit « Envoyez-moi plutôt un email »</b>Bien sûr. À quelle adresse puis-je vous envoyer la présentation ? Et puis-je vous rappeler après que vous en ayez pris connaissance ?</div>
   <button class="btn small" data-act="scEdit">Modifier le script</button></div>`}
function objPanel(){
  if(objDraft)return `<div class="panel"><h3>Modifier les objections</h3>${objDraft.map((o,i)=>`<div class="tk" style="--c:var(--line)"><div class="field"><label for="ob-q-${i}">Objection</label><input id="ob-q-${i}" value="${esc(o.q)}" placeholder="« Je n'ai pas le temps de gérer les commandes. »"></div><div class="field"><label for="ob-c-${i}">Ce qu'il faut comprendre</label><textarea id="ob-c-${i}" rows="2">${esc(o.c)}</textarea></div><div class="field"><label for="ob-r-${i}">Réponse à privilégier</label><textarea id="ob-r-${i}" rows="2">${esc(o.r)}</textarea></div><button class="btn small danger" data-obdel="${i}">Retirer</button></div>`).join("")}
  <div class="row-actions"><button class="btn small" data-act="obAdd">Ajouter une objection</button><button class="btn primary" data-act="obSave">Enregistrer les objections</button><button class="btn" data-act="obCancel">Annuler</button><button class="btn small" data-act="obReset">Revenir à la liste d'origine</button></div></div>`;
  return `<div class="panel"><h3>Objections à anticiper</h3>${objHtml()}<div style="margin-top:10px"><button class="btn small" data-act="obEdit">Modifier ou ajouter des objections</button></div></div>`}
VIEWS.messages=function(){const M=msgs();
  return `<p class="count">Tes messages types. Dans la fiche d'un shop ou d'un grand compte, {nom}, {shop} et {agent} sont remplis automatiquement et tu peux les ouvrir directement dans WhatsApp.</p>`+
  MCATS.map(c=>{const X=M.filter(m=>m.cat===c);if(!X.length)return"";return `<section class="group"><h2>${esc(c)}<small>${X.length}</small></h2><div class="grid2">${X.map(m=>`<div class="panel"><h3>${esc(m.titre)}</h3><pre class="mail" id="mv-${esc(m.id)}">${esc(String(m.texte).replace(/\{agent\}/g,cfg.appelant||""))}</pre><div class="row-actions"><button class="btn small" data-copy="mv-${esc(m.id)}">Copier</button><button class="btn small" data-msg="${esc(m.id)}">Modifier</button></div></div>`).join("")}</div></section>`}).join("")};
function openMsg(id){const isNew=!id;const m=isNew?{id:"m"+newId(),titre:"",cat:"Suivi",texte:""}:msgs().find(x=>x.id===id);if(!m)return;dKind="msg";dId=m.id;
  paint(head(isNew?"Nouveau message":"Modifier le message")+`<div class="dbody"><div class="field"><label for="mgT">Titre</label><input id="mgT" value="${esc(m.titre)}" placeholder="Ex. Relance après onboarding"></div>
  <div class="field"><label for="mgC">Usage</label><select id="mgC">${opts(MCATS,m.cat)}</select></div>
  <div class="field"><label for="mgX">Texte</label><textarea id="mgX" rows="12">${esc(m.texte)}</textarea></div>
  <p class="count">Tu peux écrire {nom} (contact), {shop} (nom du shop) et {agent} (ton prénom) : ils seront remplis automatiquement.</p>
  <div class="row-actions"><button class="btn primary" id="mgSave">${isNew?"Ajouter le message":"Enregistrer"}</button>${isNew?"":`<button class="btn danger" id="mgDel">Supprimer</button>`}</div><div id="mgDelBox"></div></div>`);
  $("#mgSave").onclick=()=>{const titre=$("#mgT").value.trim(),texte=$("#mgX").value.trim();if(!titre||!texte){toast("Donne un titre et un texte au message.");return}
    const L=msgs().map(x=>({...x}));const o={id:m.id,titre,cat:$("#mgC").value,texte};const i=L.findIndex(x=>x.id===m.id);if(i>=0)L[i]=o;else L.push(o);
    saveCfg({messages:L});closeDrawer();toast(isNew?"Message ajouté.":"Message enregistré.");render(true)};
  const d=$("#mgDel");if(d)d.onclick=()=>{$("#mgDelBox").innerHTML=`<div class="confirm">Supprimer ce message ?<button class="btn small danger" id="mgYes">Supprimer</button><button class="btn small" id="mgNo">Annuler</button></div>`;
    $("#mgYes").onclick=()=>{saveCfg({messages:msgs().filter(x=>x.id!==m.id)});closeDrawer();toast("Message supprimé.");render(true)};$("#mgNo").onclick=()=>$("#mgDelBox").innerHTML=""};
  setTimeout(()=>$("#mgT").focus(),60)}

/* ================= tiroir (fiches) ================= */
let dKind=null,dId=null,pending=null,pendingObj="",satPick=null;
const DCOL={prospect:"prospects",task:"taches",compte:"comptes"};
function paint(html,keep){const d=$("#drawer");const b=d.querySelector(".dbody");const st=keep&&b?b.scrollTop:0;d.innerHTML=html;d.classList.add("open");d.setAttribute("aria-hidden","false");$("#scrim").classList.add("open");const nb=d.querySelector(".dbody");if(nb)nb.scrollTop=st;$("#dClose").onclick=closeDrawer}
function closeDrawer(){dKind=dId=null;$("#drawer").classList.remove("open");$("#drawer").setAttribute("aria-hidden","true");$("#scrim").classList.remove("open")}
const head=(title,chips)=>`<div class="dhead"><div><h2>${title}</h2>${chips?`<div class="dchips">${chips}</div>`:""}</div><button class="btn small" id="dClose">Fermer</button></div>`;

/* --- tâche --- */
function linkOptions(sel){return `<option value="">Aucun</option>${C().length?`<optgroup label="Grands comptes">${C().map(c=>`<option value="c:${esc(c.id)}" ${sel==="c:"+c.id?"selected":""}>${esc(c.enseigne)}</option>`).join("")}</optgroup>`:""}<optgroup label="Enseignes prospectées">${P().map(p=>`<option value="p:${esc(p.id)}" ${sel==="p:"+p.id?"selected":""}>${esc(p.enseigne)}</option>`).join("")}</optgroup>`}
function openTask(id,keep){const isNew=!id;const t=isNew?{id:"new",titre:"",date:agendaDate||today(),debut:null,duree:30,categorie:"Tâche",priorite:"Moyenne",fixe:false,statut:"a_faire",lien:"",notes:""}:store.taches.get(id);if(!t)return;
  dKind="task";dId=t.id;const st=tState(t);
  paint(head(isNew?"Nouvelle tâche":esc(t.titre),isNew?"":`${catChip(t.categorie)}<span class="kmeta">${t.debut!=null?hm(t.debut)+" – "+hm(t.debut+t.duree):"Sans horaire"} · ${fmt(t.date)}</span>${st==="retard"?'<span class="tag" style="color:var(--late)">En retard</span>':""}`)+`<div class="dbody">
  ${isNew?"":`<div class="row-actions" style="margin-bottom:16px">${t.statut==="a_faire"?`<button class="btn primary" data-dact="start">Démarrer maintenant</button>`:""}${t.statut==="en_cours"?`<button class="btn primary" data-dact="finish">Terminer</button><button class="btn" data-dact="ext10">+10 min</button><button class="btn" data-dact="pause">Pause</button><button class="btn" data-dact="stop">Arrêter le décompte</button>`:""}${t.statut==="en_pause"?`<button class="btn primary" data-dact="resume">Reprendre</button><button class="btn" data-dact="stop">Arrêter le décompte</button>`:""}${t.statut==="fait"?`<button class="btn" data-dact="undo">Remettre à faire</button>`:`${t.statut==="a_faire"||t.statut==="en_pause"?`<button class="btn" data-dact="finish">Marquer comme faite</button>`:""}<button class="btn" data-dact="tomorrow">Reporter à demain</button>`}</div>`}
  <div class="section"><div class="field"><label for="tT">Activité</label><input id="tT" value="${esc(t.titre)}" placeholder="Ex. Appeler Indian Mart"></div>
  <div class="f2"><div class="field"><label for="tD">Jour</label><input type="date" id="tD" value="${esc(t.date)}"></div><div class="field"><label for="tH">Heure de début</label><input type="time" id="tH" value="${hm(t.debut)}"></div>
  <div class="field"><label for="tM">Durée (min)</label><input type="number" id="tM" min="5" step="5" value="${t.duree}"><div class="chips-pick">${[15,30,45,60,90].map(v=>`<button type="button" data-dur="${v}">${fmtDur(v)}</button>`).join("")}</div></div>
  <div class="field"><label for="tC">Type</label><select id="tC">${opts(CATS,t.categorie)}</select></div>
  <div class="field"><label for="tP">Priorité</label><select id="tP">${opts(PRIOS,t.priorite)}</select></div>
  <div class="field"><label for="tL">Lié à</label><select id="tL">${linkOptions(t.lien)}</select></div></div>
  <label class="inline"><input type="checkbox" id="tF" ${t.fixe?"checked":""}> Heure fixe (RDV, réunion) : ne jamais la déplacer automatiquement</label>
  <div class="field"><label for="tN">Notes</label><textarea id="tN">${esc(t.notes)}</textarea></div>
  <div class="row-actions"><button class="btn ${isNew?"primary":""}" id="tSave">${isNew?"Ajouter à mon agenda":"Enregistrer"}</button>${isNew?"":`<button class="btn danger" id="tDel">Supprimer</button>`}</div><div id="tDelBox"></div>
  ${isNew?`<p class="count" style="margin-top:8px">Sans heure, la tâche est placée sur le premier créneau libre du jour.</p>`:""}</div>
  ${!isNew&&t.dureeReelle?`<p class="count">Durée réelle : ${fmtDur(t.dureeReelle)} pour ${fmtDur(t.duree)} prévues.</p>`:""}</div>`,keep);
  $("#drawer").querySelectorAll("[data-dur]").forEach(b=>b.onclick=()=>{$("#tM").value=b.dataset.dur});
  $("#tSave").onclick=()=>{const titre=$("#tT").value.trim();if(!titre){$("#tT").focus();toast("Indique l'activité.");return}
    const date=$("#tD").value||today(),debut=toMin($("#tH").value),duree=Math.max(5,+$("#tM").value||30);
    const cur=isNew?t:(store.taches.get(t.id)||t);
    const o={...cur,id:isNew?newId():cur.id,titre,date,debut,duree,categorie:$("#tC").value,priorite:$("#tP").value,lien:$("#tL").value,fixe:$("#tF").checked,notes:$("#tN").value.trim(),createdAt:cur.createdAt||today()};
    if(o.debut==null)o.debut=firstFreeSlot(date,duree,startFrom(date));
    put("taches",o);const n=reflow(date,{anchors:[o.id]});
    toast((isNew?`Ajoutée le ${fmt(date)} à ${hm(o.debut)}.`:"Tâche enregistrée.")+(n?` ${plural(n,"tâche")} décalée${n>1?"s":""}.`:""));
    if(isNew){closeDrawer();agendaDate=date}else openTask(o.id,true);render(true)};
  if(isNew){setTimeout(()=>$("#tT").focus(),60);return}
  $("#tDel").onclick=()=>{$("#tDelBox").innerHTML=`<div class="confirm">Supprimer cette tâche ?<button class="btn small danger" id="tDelYes">Supprimer</button><button class="btn small" id="tDelNo">Annuler</button></div>`;
    $("#tDelYes").onclick=()=>{del("taches",t.id);closeDrawer();toast("Tâche supprimée.")};$("#tDelNo").onclick=()=>$("#tDelBox").innerHTML=""};
  $("#drawer").querySelectorAll("[data-dact]").forEach(b=>b.onclick=()=>{const a=b.dataset.dact;
    if(a==="pause")pauseTask(t.id);else if(a==="resume")resumeTask(t.id);else if(a==="stop")stopTimer(t.id);else if(a==="start")startTask(t.id);else if(a==="finish")finishTask(t.id);else if(a==="ext10")extendTask(t.id,10);else if(a==="undo")undoTask(t.id);else if(a==="tomorrow")toTomorrow(t.id);
    if(store.taches.has(t.id))openTask(t.id,true)})}

/* --- enseigne (CRM) --- */
function blankProspect(){return{id:"new",enseigne:"",segment:SEGMENTS[1],groupe:"",adresse:"",commune:"",contact:"",poste:"",tel1:"",tel2:"",email:"",joignabilite:"Numéro à trouver",canal:"Recherche Google Maps",etape:"a_contacter",prochaineRelance:today(),prochaineAction:"Premier appel",magasins:1,notes:"",objections:[],historique:[],createdAt:today()}}
function openProspect(id,keep){const isNew=!id;const p=isNew?blankProspect():store.prospects.get(id);if(!p)return;
  dKind="prospect";dId=p.id;if(!keep){pending=null;pendingObj=""}
  const compte=!isNew&&C().find(c=>c.prospectId===p.id);
  paint(head(isNew?"Nouvelle enseigne":esc(p.enseigne),isNew?"":`${schip(stOf(p))}${crchip(p.creation)}${p.categorie?`<span class="kmeta">${esc(p.categorie)}</span>`:""}${p.joignabilite!=="Numéro OK"?`<span class="tag">${esc(p.joignabilite)}</span>`:""}`)+`<div class="dbody">
  <div class="section panel" style="padding:12px 14px"><h3 style="margin:0 0 8px;font-size:13.5px;color:var(--muted);display:flex;justify-content:space-between;align-items:center;gap:8px"><span>Statuts${isNew?"":" · enregistrés dès que tu les changes"}</span><span style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn small" data-act="stEdit">Gérer les statuts</button><button type="button" class="btn small" data-act="catEdit">Gérer les catégories</button></span></h3><div class="f2">
   <div class="field"><label for="fSt">Statut de prospection</label><select id="fSt">${opts(STATUTS,stOf(p))}</select></div>
   <div class="field"><label for="fCr">Statut de création</label><select id="fCr">${opts(CREA,p.creation||"","—")}</select></div>
   <div class="field" style="margin-bottom:0"><label for="fCat">Catégorie</label><select id="fCat">${opts(CATEGORIES,p.categorie||"","—")}</select></div></div>
</div>
  ${!isNew&&stOf(p)==="signed"?`<div class="hint"><b>Shop signé</b>${compte?"Son suivi se fait dans Grands comptes.":"Crée son compte pour suivre l'intégration et la relation."}<div style="margin-top:8px"><button class="btn small primary" id="goCompte">${compte?"Ouvrir le compte client":"Créer le compte client"}</button></div></div>`:""}
  ${isNew?"":`<div class="section"><h3>Noter un appel</h3>
    ${p.tel1?`<div class="phone"><strong>${esc(p.tel1)}</strong><button class="btn small" data-copytext="${esc(p.tel1)}">Copier</button><a class="btn small" href="tel:${esc(p.tel1.replace(/[^\d+]/g,""))}">Appeler</a></div>`:`<div class="hint"><b>Pas de numéro</b>Renseigne-le dans la fiche ci-dessous.</div>`}
    ${p.tel2?`<p class="count" style="margin:0 0 6px">Autres numéros</p>`+String(p.tel2).split("/").map(x=>x.trim()).filter(Boolean).map(x=>`<div class="phone"><span style="user-select:all">${esc(x)}</span><button class="btn small" data-copytext="${esc(x)}">Copier</button><a class="btn small" href="tel:${esc(x.replace(/[^\d+]/g,""))}">Appeler</a></div>`).join(""):""}
    <div class="outcomes" id="outs">${OUT.map(o=>`<button type="button" data-o="${o.k}" aria-pressed="${pending&&pending.k===o.k}">${o.l}</button>`).join("")}</div>
    <div class="field"><label for="lObj">Objection entendue</label><select id="lObj">${opts(objs(),pendingObj,"Aucune")}</select></div><div id="objHint"></div>
    <div class="f2"><div class="field"><label for="lDate">Prochaine relance</label><input type="date" id="lDate" value="${esc(p.prochaineRelance||"")}"></div>
    <div class="field"><label for="lAct">Prochaine action</label><input id="lAct" value="${esc(p.prochaineAction||"")}"></div></div>
    <div class="field"><label for="lNote">Ce qui s'est dit</label><textarea id="lNote" placeholder="Nom du décideur, horaire de rappel, ce qui a été promis…"></textarea></div>
    <div class="row-actions"><button class="btn primary" id="lSave">Enregistrer l'appel</button><button class="btn" id="lPlan">Ajouter la relance à mon agenda</button></div></div>
  ${msgSection(p)}
  <div class="section"><details id="scr-${esc(p.id)}" ${dOpen("scr-"+p.id)}><summary>Script d'appel pour ${esc(p.enseigne)}</summary>${stepsHtml(p)}</details>
    <details style="margin-top:8px" id="ml-${esc(p.id)}" ${dOpen("ml-"+p.id)}><summary>Email de prise de contact</summary><pre class="mail" id="mailP" style="margin-top:8px">${esc(mailText(p))}</pre><button class="btn small" data-copy="mailP">Copier l'email</button>${p.email?` <span style="color:var(--muted);font-size:13px;user-select:all">${esc(p.email)}</span>`:""}</details></div>`}
  <div class="section"><h3>${isNew?"Informations":"Fiche"}</h3>
    <div class="field"><label for="fE">Nom de l'enseigne ou du shop</label><input id="fE" value="${esc(p.enseigne)}"></div>
    <div class="f2">
     <div class="field"><label for="fSeg">Segment</label><select id="fSeg">${opts(SEGMENTS,p.segment)}</select></div>
     <div class="field"><label for="fG">Groupe / réseau</label><input id="fG" value="${esc(p.groupe)}" placeholder="Indépendant, CDCI…"></div>
     <div class="field"><label for="fCom">Commune</label><input id="fCom" list="comList" value="${esc(p.commune)}"><datalist id="comList">${COMMUNES.map(c=>`<option value="${c}">`).join("")}</datalist></div>
     <div class="field"><label for="fMag">Nb de magasins (réseau)</label><input id="fMag" type="number" min="1" value="${esc(p.magasins||1)}"></div></div>
    <div class="field"><label for="fAd">Adresse</label><input id="fAd" value="${esc(p.adresse)}"></div>
    <div class="f2">
     <div class="field"><label for="fC">Contact</label><input id="fC" value="${esc(p.contact)}"></div>
     <div class="field"><label for="fPo">Poste</label><input id="fPo" value="${esc(p.poste)}"></div>
     <div class="field"><label for="fT1">Téléphone</label><input id="fT1" inputmode="tel" value="${esc(p.tel1)}"></div>
     <div class="field"><label for="fT2">Autres numéros (séparés par /)</label><input id="fT2" value="${esc(p.tel2)}"></div>
     <div class="field"><label for="fM">Email</label><input id="fM" type="email" value="${esc(p.email)}"></div>
     <div class="field"><label for="fJ">Joignabilité</label><select id="fJ">${opts(JOIGN,p.joignabilite)}</select></div>
     <div class="field"><label for="fEt">Étape détaillée (facultatif)</label><select id="fEt">${opts(ETAPES,p.etape||"","—")}</select></div>
     <div class="field"><label for="fR">Prochaine relance</label><input id="fR" type="date" value="${esc(p.prochaineRelance||"")}"></div></div>
    <div class="field"><label for="fA">Prochaine action</label><input id="fA" value="${esc(p.prochaineAction)}"></div>
    <div class="field"><label for="fN">Notes</label><textarea id="fN">${esc(p.notes)}</textarea></div>
    <div class="row-actions"><button class="btn ${isNew?"primary":""}" id="fSave">${isNew?"Créer l'enseigne":"Enregistrer la fiche"}</button>${isNew?"":`<button class="btn danger" id="fDel">Supprimer</button>`}</div><div id="delBox"></div></div>
  ${isNew?"":`<div class="section"><h3>Historique · ${(p.historique||[]).length} échange${(p.historique||[]).length>1?"s":""}</h3><ul class="hist">${(p.historique||[]).slice().reverse().map(h=>`<li><b>${esc(h.resultat)}</b> <span>${fmt(h.date)}</span>${h.objection?`<br><span>Objection : ${esc(OLk(h.objection))}</span>`:""}${h.note?`<br>${esc(h.note)}`:""}</li>`).join("")||"<li><span>Aucun appel noté.</span></li>"}</ul></div>`}
  </div>`,keep);
  $("#fSave").onclick=()=>{const e=$("#fE").value.trim();if(!e){$("#fE").focus();toast("Indique le nom de l'enseigne.");return}
    const cur=isNew?p:(store.prospects.get(p.id)||p);const nid=isNew?newId():cur.id;
    const o={...cur,id:nid,enseigne:e,segment:$("#fSeg").value,groupe:$("#fG").value.trim(),commune:$("#fCom").value.trim(),magasins:Number($("#fMag").value)||1,adresse:$("#fAd").value.trim(),
      contact:$("#fC").value.trim(),poste:$("#fPo").value.trim(),tel1:$("#fT1").value.trim(),tel2:$("#fT2").value.trim(),email:$("#fM").value.trim(),joignabilite:$("#fJ").value,
      etape:$("#fEt").value,statut:$("#fSt").value,creation:$("#fCr").value,categorie:$("#fCat").value,prochaineRelance:$("#fR").value,prochaineAction:$("#fA").value.trim(),notes:$("#fN").value.trim()};
    if(o.statut==="signed"&&!o.creation)o.creation="content_creation";
    put("prospects",o);let msg=isNew?"Shop créé.":"Fiche enregistrée.";
    if(o.statut==="signed"&&!C().some(c=>c.prospectId===o.id)){ensureCompte(o);msg+=" Compte créé dans Grands comptes."}
    syncCompte(o);
    toast(msg);isNew?closeDrawer():openProspect(nid,true)};
  if(isNew){setTimeout(()=>$("#fE").focus(),60);return}
  wireMsgs(p,p.tel1,titre=>{const cur=store.prospects.get(p.id)||p;put("prospects",{...cur,historique:[...(cur.historique||[]),{date:today(),k:"msg",resultat:"Message envoyé : "+titre,note:""}]});toast("Envoi noté dans l'historique.");openProspect(p.id,true)});
  const quick=()=>{const cur=store.prospects.get(p.id)||p;const o={...cur,statut:$("#fSt").value,creation:$("#fCr").value,categorie:$("#fCat").value};
    if(o.statut==="signed"&&!o.creation)o.creation="content_creation";
    if(CLOSED_S.has(o.statut)){o.prochaineRelance="";o.prochaineAction=""}
    put("prospects",o);let msg="Statut enregistré.";
    if(o.statut==="signed"&&!C().some(c=>c.prospectId===o.id)){ensureCompte(o);msg+=" Compte créé dans Grands comptes."}
    syncCompte(o);toast(msg);openProspect(p.id,true)};
  ["#fSt","#fCr","#fCat"].forEach(s=>$(s).onchange=quick);
  const gc=$("#goCompte");if(gc)gc.onclick=()=>{const c=ensureCompte(store.prospects.get(p.id)||p);openCompte(c.id)};
  $("#fDel").onclick=()=>{$("#delBox").innerHTML=`<div class="confirm">Supprimer ${esc(p.enseigne)} et son historique ?<button class="btn small danger" id="delYes">Supprimer</button><button class="btn small" id="delNo">Annuler</button></div>`;
    $("#delYes").onclick=()=>{del("prospects",p.id);closeDrawer();toast("Enseigne supprimée.")};$("#delNo").onclick=()=>$("#delBox").innerHTML=""};
  const showObj=()=>{const o=objs().find(x=>x.k===pendingObj);$("#objHint").innerHTML=o?`<div class="hint"><b>À comprendre</b>${esc(o.c)}<b style="margin-top:6px">Réponse à privilégier</b>${esc(o.r)}</div>`:""};showObj();
  $("#lObj").onchange=e=>{pendingObj=e.target.value;showObj()};
  $("#outs").onclick=e=>{const b=e.target.closest("button[data-o]");if(!b)return;pending=OUT.find(o=>o.k===b.dataset.o);
    document.querySelectorAll("#outs button").forEach(x=>x.setAttribute("aria-pressed",x===b));
    const cur=store.prospects.get(p.id)||p;const fails=(pending.k==="nr"||pending.k==="busy")?(cur.echecs||0)+1:0;
    let d=pending.d,a=pending.a;if(pending.k==="nr"&&fails>=3){d=5;a="Dernier essai par WhatsApp ou passage en magasin"}
    $("#lDate").value=d==null?(pending.k==="rdv"?addBiz(2):""):d===0?today():addBiz(d);$("#lAct").value=a};
  $("#lPlan").onclick=()=>{const cur=store.prospects.get(p.id)||p;const d=$("#lDate").value||cur.prochaineRelance||today();const act=$("#lAct").value.trim()||cur.prochaineAction||"Relance";
    const t=createTaskAuto({titre:`${cur.enseigne} : ${act}`,date:d<today()?today():d,duree:15,categorie:guessCat(act)==="Tâche"?"Appel":guessCat(act),priorite:"Moyenne",lien:"p:"+cur.id});
    toast(`Ajoutée à ton agenda le ${fmt(t.date)} à ${hm(t.debut)}.`)};
  $("#lSave").onclick=()=>{if(!pending){toast("Choisis d'abord le résultat de l'appel.");return}
    const cur=store.prospects.get(p.id)||p;const failed=pending.k==="nr"||pending.k==="busy";const fails=failed?(cur.echecs||0)+1:0;
    let joi=cur.joignabilite;if(pending.k==="wrong")joi="Faux numéro";else if(failed&&fails>=3)joi="Injoignable";else if(!failed)joi="Numéro OK";
    const etape=pending.e||cur.etape||"";let statut=pending.s||(stOf(cur)==="non_contacte"?"need_fup":stOf(cur));if(!SL[statut])statut=stOf(cur);
    const oList=pendingObj?[...(cur.objections||[]),pendingObj]:(cur.objections||[]);const closed=CLOSED_S.has(statut);
    const o={...cur,etape,statut,creation:statut==="signed"&&!cur.creation?"content_creation":(cur.creation||""),joignabilite:joi,echecs:fails,objections:oList,dernierContact:today(),
      prochaineRelance:closed?"":$("#lDate").value,prochaineAction:closed?"":$("#lAct").value.trim(),
      historique:[...(cur.historique||[]),{date:today(),k:pending.k,resultat:pending.l,objection:pendingObj,note:$("#lNote").value.trim()}]};
    put("prospects",o);
    if(pending.k==="won"){ensureCompte(o);toast("Bravo, enseigne signée. Son compte est créé dans Grands comptes.")}else toast("Appel enregistré.");
    pending=null;pendingObj="";openProspect(p.id,true)}}

/* --- grand compte --- */
function tkHtml(t){const late=t.statut!=="resolu"&&t.echeance&&t.echeance<today();const id=esc(t.id);
  return `<details class="tk" id="tk-${id}" style="--c:${GRAVC[t.gravite]}" ${dOpen("tk-"+t.id)}><summary><span>${esc(t.titre)}</span><span style="font-size:12.5px;color:var(--muted);font-weight:500">${esc(t.gravite)} · ${esc(TSL[t.statut])} · échéance <span style="${late?"color:var(--late);font-weight:700":""}">${fmt(t.echeance)}</span></span></summary>
  <div style="margin-top:8px;font-size:14px"><div class="count">${esc(t.categorie)} · ouverte le ${fmt(t.ouvertLe)}</div>${t.description?`<p style="margin:4px 0 8px">${esc(t.description)}</p>`:""}
  ${(t.actions||[]).length?`<ul class="hist" style="margin-bottom:8px">${t.actions.map(a=>`<li><span>${fmt(a.date)}</span> ${esc(a.texte)}</li>`).join("")}</ul>`:""}
  ${t.statut==="resolu"?`<div class="hint"><b>Résolue le ${fmt(t.resoluLe)}</b>${esc(t.resolution||"—")}</div><button class="btn small" data-tkreopen="${id}">Rouvrir</button>`:
  `<div class="field"><label for="ka-${id}">Action menée</label><input id="ka-${id}" placeholder="Ex. Support Yango contacté, catalogue corrigé"></div>
  <div class="row-actions"><button class="btn small" data-tkact="${id}">Ajouter l'action</button><button class="btn small" data-tkplan="${id}">Planifier dans mon agenda</button></div>
  <div class="field" style="margin-top:10px"><label for="kr-${id}">Comment le problème a été résolu</label><textarea id="kr-${id}" rows="2"></textarea></div>
  <button class="btn small primary" data-tkres="${id}">Marquer comme résolue</button>`}</div></details>`}
function planTicket(t){const c=store.comptes.get(t.compteId);const n=createTaskAuto({titre:`Résoudre : ${t.titre}${c?" ("+c.enseigne+")":""}`,date:today(),duree:30,categorie:"Suivi compte",priorite:t.gravite==="Bloquant"?"Haute":"Moyenne",lien:"c:"+t.compteId});toast(`Ajoutée à ton agenda aujourd'hui à ${hm(n.debut)}.`)}
function planCompte(c){const d=c.prochainPoint&&c.prochainPoint>today()?c.prochainPoint:today();const n=createTaskAuto({titre:`Point de suivi : ${c.enseigne}`,date:d,duree:30,categorie:"Suivi compte",lien:"c:"+c.id});toast(`Point de suivi ajouté le ${fmt(n.date)} à ${hm(n.debut)}.`)}
function openCompte(id,keep){const isNew=!id;const c=isNew?{...newCompte({}),id:"new"}:store.comptes.get(id);if(!c)return;
  dKind="compte";dId=c.id;if(!keep)satPick=null;
  const fiche=`<div class="section" id="secFiche"><h3>${isNew?"Informations":"Fiche du compte"}</h3>
   ${isNew&&P().length?`<div class="field"><label for="xP">Enseigne du CRM (optionnel)</label><select id="xP"><option value="">Aucune</option>${P().filter(p=>!C().some(cc=>cc.prospectId===p.id)).map(p=>`<option value="${esc(p.id)}">${esc(p.enseigne)}</option>`).join("")}</select></div>`:""}
   <div class="field"><label for="xE">Enseigne</label><input id="xE" value="${esc(c.enseigne)}"></div>
   <div class="f2"><div class="field"><label for="xSeg">Segment</label><select id="xSeg">${opts(SEGMENTS,c.segment)}</select></div><div class="field"><label for="xCom">Commune</label><input id="xCom" list="comList2" value="${esc(c.commune)}"><datalist id="comList2">${COMMUNES.map(x=>`<option value="${x}">`).join("")}</datalist></div>
   <div class="field"><label for="xMag">Nb de magasins</label><input id="xMag" type="number" min="1" value="${esc(c.magasins||1)}"></div><div class="field"><label for="xSig">Date de signature</label><input id="xSig" type="date" value="${esc(c.dateSignature)}"></div>
   <div class="field"><label for="xCr">Statut de création</label><select id="xCr">${opts(CREA,c.creation||"","—")}</select></div><div class="field"><label for="xCat">Catégorie</label><select id="xCat">${opts(CATEGORIES,c.categorie||"","—")}</select></div>
   <div class="field"><label for="xPh">Phase</label><select id="xPh">${opts(PHASES,c.phase)}</select></div><div class="field"><label for="xFq">Fréquence des points de suivi</label><select id="xFq">${FREQ.map(f=>`<option value="${f.d}" ${f.d===+c.frequence?"selected":""}>${f.l}</option>`).join("")}</select></div>
   <div class="field"><label for="xPp">Prochain point de suivi</label><input id="xPp" type="date" value="${esc(c.prochainPoint)}"></div></div>
   <div class="field"><label for="xN">Notes</label><textarea id="xN">${esc(c.notes)}</textarea></div>
   <div class="row-actions"><button class="btn ${isNew?"primary":""}" id="xSave">${isNew?"Créer le compte":"Enregistrer la fiche"}</button>${isNew?"":`<button class="btn danger" id="xDel">Supprimer le compte</button>`}</div><div id="xDelBox"></div></div>`;
  if(isNew){paint(head("Nouveau grand compte")+`<div class="dbody">${fiche}</div>`);wireFiche(c,true);setTimeout(()=>$("#xE").focus(),60);return}
  const h=health(c),tk=ticketsOf(c.id),open=tk.filter(t=>t.statut!=="resolu").sort((a,b)=>GRAV.indexOf(a.gravite)-GRAV.indexOf(b.gravite)||(a.echeance||"").localeCompare(b.echeance||"")),res=tk.filter(t=>t.statut==="resolu").sort((a,b)=>(b.resoluLe||"").localeCompare(a.resoluLe||""));
  const n=onbDone(c),tot=(c.onboarding||[]).length||1;const perf=(c.perf||[]).slice().sort((a,b)=>b.semaine.localeCompare(a.semaine)).slice(0,8);const pmax=Math.max(1,...perf.map(x=>+x.commandes||0));
  const late=c.prochainPoint&&c.prochainPoint<today();
  paint(head(esc(c.enseigne),`${phaseChip(c.phase)}${crchip(c.creation)}<span class="health" style="--c:${h.c}">${h.label}${h.score!=null?" · "+h.score+"/100":""}</span>${c.exemple?'<span class="tag">Exemple</span>':""}`)+`<div class="dbody">
  ${h.reasons.length?`<div class="hint"><b>Points d'attention</b>${h.reasons.map(esc).join(" · ")}</div>`:""}
  <div class="row-actions" style="margin-bottom:18px"><button class="btn small" data-jump="secPoint">Noter un point de suivi</button><button class="btn small" data-jump="secTk">Signaler une difficulté</button><button class="btn small" id="cPlan">Planifier un point dans mon agenda</button></div>
  <div class="section" id="secPoint"><h3>Point de suivi · prochain prévu <span style="${late?"color:var(--late);font-weight:700":""}">${fmt(c.prochainPoint)}</span></h3>
   <div class="f2"><div class="field"><label for="pT">Type d'échange</label><select id="pT">${opts(PTYPES,"Appel")}</select></div><div class="field"><label for="pN">Prochain point</label><input type="date" id="pN" value="${addDays(today(),+c.frequence||7)}"></div></div>
   <div class="field"><label>Satisfaction du client</label><div class="sat" id="sat">${[1,2,3,4,5].map(v=>`<button type="button" data-sat="${v}" aria-pressed="${satPick===v}">${v}</button>`).join("")}</div></div>
   <div class="field"><label for="pR">Ce qui s'est dit</label><textarea id="pR" placeholder="Ventes de la semaine, retours du gérant, besoins, engagements pris…"></textarea></div>
   <button class="btn primary" id="pSave">Enregistrer le point</button></div>
  ${msgSection(c)}
  <div class="section" id="secTk"><h3>Difficultés · ${open.length} ouverte${open.length>1?"s":""}</h3>
   ${open.map(tkHtml).join("")||`<p class="count">Aucune difficulté en cours.</p>`}
   <details class="panel" id="newTk-${esc(c.id)}" ${dOpen("newTk-"+c.id)||(open.length?"":"")} style="margin-top:8px"><summary>Signaler une difficulté</summary>
    <div class="field" style="margin-top:10px"><label for="kT">Problème</label><input id="kT" placeholder="Ex. Commandes non préparées le dimanche"></div>
    <div class="f2"><div class="field"><label for="kC">Type</label><select id="kC">${opts(TCATS,TCATS[0])}</select></div><div class="field"><label for="kG">Gravité</label><select id="kG">${opts(GRAV,"Important")}</select></div>
    <div class="field"><label for="kE">À résoudre avant le</label><input type="date" id="kE" value="${addBiz(GRAVD.Important)}"></div></div>
    <div class="field"><label for="kD">Détails</label><textarea id="kD"></textarea></div><button class="btn primary" id="kSave">Enregistrer la difficulté</button></details>
   ${res.length?`<details id="res-${esc(c.id)}" ${dOpen("res-"+c.id)} style="margin-top:10px"><summary>Résolues (${res.length})</summary><div style="margin-top:8px">${res.map(tkHtml).join("")}</div></details>`:""}</div>
  <div class="section"><h3>Intégration · ${n}/${tot} étapes</h3><div class="mini" style="margin-bottom:8px"><i style="width:${n/tot*100}%"></i></div>
   ${(c.onboarding||[]).map((s,i)=>`<label class="chk"><input type="checkbox" data-onb="${i}" ${s.fait?"checked":""}><span>${esc(s.l)}${s.fait&&s.date?`<small>Fait le ${fmt(s.date)}</small>`:""}</span></label>`).join("")}</div>
  <div class="section"><h3>Performance hebdomadaire</h3>
   <div class="f2"><div class="field"><label for="sW">Semaine du</label><input type="date" id="sW" value="${monday()}"></div><div class="field"><label for="sCmd">Commandes</label><input type="number" min="0" id="sCmd"></div>
   <div class="field"><label for="sCa">Ventes (FCFA)</label><input type="number" min="0" step="500" id="sCa"></div><div class="field"><label for="sNote">Remarque</label><input id="sNote" placeholder="Ruptures, promo, météo…"></div></div>
   <button class="btn small" id="sSave">Ajouter la semaine</button>
   ${perf.length?`<div class="perf" style="margin-top:10px;overflow-x:auto"><table><thead><tr><th>Semaine</th><th>Commandes</th><th></th><th>Ventes</th><th>Remarque</th></tr></thead><tbody>${perf.map(x=>`<tr><td style="white-space:nowrap">${fmt(x.semaine)}</td><td style="font-variant-numeric:tabular-nums">${esc(x.commandes)}</td><td style="width:30%"><div class="mini"><i style="width:${(+x.commandes||0)/pmax*100}%;background:var(--e-en_cours)"></i></div></td><td style="white-space:nowrap;font-variant-numeric:tabular-nums">${x.ca?Number(x.ca).toLocaleString("fr-FR")+" F":"—"}</td><td>${esc(x.note)}</td></tr>`).join("")}</tbody></table></div>`:""}</div>
  <div class="section"><h3>Contacts</h3>
   ${(c.contacts||[]).map((x,i)=>`<div class="chk" style="justify-content:space-between"><span><b>${esc(x.nom)}</b>${x.role?" · "+esc(x.role):""}<small><span style="user-select:all">${esc(x.tel)}</span>${x.email?" · "+esc(x.email):""}</small></span><button class="btn small" data-rmct="${i}">Retirer</button></div>`).join("")||`<p class="count">Aucun contact.</p>`}
   <details id="nct-${esc(c.id)}" ${dOpen("nct-"+c.id)} style="margin-top:6px"><summary>Ajouter un contact</summary><div class="f2" style="margin-top:8px"><div class="field"><label for="nN">Nom</label><input id="nN"></div><div class="field"><label for="nR">Rôle</label><input id="nR" placeholder="Gérant, caissier principal…"></div>
   <div class="field"><label for="nT">Téléphone</label><input id="nT" inputmode="tel"></div><div class="field"><label for="nM">Email</label><input id="nM" type="email"></div></div><button class="btn small" id="nSave">Ajouter le contact</button></details></div>
  <div class="section"><h3>Historique des points de suivi</h3><ul class="hist">${(c.historique||[]).slice().reverse().map(x=>`<li><b>${esc(x.type)}</b> <span>${fmt(x.date)}${x.satisfaction?" · satisfaction "+x.satisfaction+"/5":""}</span>${x.resume?`<br>${esc(x.resume)}`:""}</li>`).join("")||"<li><span>Aucun point noté.</span></li>"}</ul></div>
  ${fiche}</div>`,keep);
  const cur=()=>store.comptes.get(c.id)||c;
  $("#cPlan").onclick=()=>planCompte(cur());
  wireMsgs(c,msgTel(c),titre=>{const k=cur();put("comptes",{...k,historique:[...(k.historique||[]),{date:today(),type:"WhatsApp",resume:"Message envoyé : "+titre,satisfaction:null}]});toast("Envoi noté dans l'historique.");openCompte(c.id,true)});
  $("#sat").onclick=e=>{const b=e.target.closest("[data-sat]");if(!b)return;satPick=+b.dataset.sat;$("#sat").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b))};
  $("#pSave").onclick=()=>{const rsm=$("#pR").value.trim();if(!rsm&&!satPick){toast("Note au moins un résumé ou une satisfaction.");return}const k=cur();
    put("comptes",{...k,historique:[...(k.historique||[]),{date:today(),type:$("#pT").value,resume:rsm,satisfaction:satPick}],dernierPoint:today(),satisfaction:satPick||k.satisfaction,prochainPoint:$("#pN").value||addDays(today(),+k.frequence||7)});
    satPick=null;toast("Point de suivi enregistré.");openCompte(c.id,true)};
  $("#kG").onchange=e=>{$("#kE").value=addBiz(GRAVD[e.target.value]||3)};
  $("#kSave").onclick=()=>{const t=$("#kT").value.trim();if(!t){$("#kT").focus();toast("Décris le problème.");return}
    const g=$("#kG").value;put("tickets",{id:newId(),compteId:c.id,titre:t,categorie:$("#kC").value,gravite:g,statut:"ouvert",ouvertLe:today(),echeance:$("#kE").value,description:$("#kD").value.trim(),actions:[],resolution:"",resoluLe:""});
    openDetails.delete("newTk-"+c.id);toast(g==="Bloquant"?"Difficulté bloquante enregistrée. Pense à la planifier aujourd'hui.":"Difficulté enregistrée.");openCompte(c.id,true)};
  $("#sSave").onclick=()=>{const cmd=$("#sCmd").value,ca=$("#sCa").value;if(cmd===""&&ca===""){toast("Saisis au moins les commandes ou les ventes.");return}const k=cur();const w=$("#sW").value||monday();
    put("comptes",{...k,perf:[...(k.perf||[]).filter(x=>x.semaine!==w),{semaine:w,commandes:cmd===""?"":+cmd,ca:ca===""?"":+ca,note:$("#sNote").value.trim()}]});toast("Semaine enregistrée.");openCompte(c.id,true)};
  $("#nSave").onclick=()=>{const nm=$("#nN").value.trim();if(!nm){$("#nN").focus();return}const k=cur();put("comptes",{...k,contacts:[...(k.contacts||[]),{nom:nm,role:$("#nR").value.trim(),tel:$("#nT").value.trim(),email:$("#nM").value.trim()}]});openDetails.delete("nct-"+c.id);toast("Contact ajouté.");openCompte(c.id,true)};
  wireFiche(c,false)}
function wireFiche(c,isNew){
  const xP=$("#xP");if(xP)xP.onchange=()=>{const p=store.prospects.get(xP.value);if(p){$("#xE").value=p.enseigne;$("#xSeg").value=p.segment;$("#xCom").value=p.commune||"";$("#xMag").value=p.magasins||1;if(p.categorie)$("#xCat").value=p.categorie;if(p.creation)$("#xCr").value=p.creation}};
  $("#xSave").onclick=()=>{const e=$("#xE").value.trim();if(!e){$("#xE").focus();toast("Indique le nom de l'enseigne.");return}
    const base=isNew?newCompte({}):(store.comptes.get(c.id)||c);const p=xP&&xP.value?store.prospects.get(xP.value):null;
    const o={...base,enseigne:e,segment:$("#xSeg").value,commune:$("#xCom").value.trim(),magasins:+$("#xMag").value||1,dateSignature:$("#xSig").value||today(),phase:$("#xPh").value,creation:$("#xCr").value,categorie:$("#xCat").value,frequence:+$("#xFq").value||7,prochainPoint:$("#xPp").value,notes:$("#xN").value.trim()};
    if(p){o.prospectId=p.id;if(!o.contacts.length&&(p.contact||p.tel1))o.contacts=[{nom:p.contact||"Contact principal",role:p.poste||"",tel:p.tel1||"",email:p.email||""}];if(stOf(p)!=="signed")put("prospects",{...p,statut:"signed",etape:"signe",creation:o.creation||p.creation||"content_creation",prochaineRelance:"",prochaineAction:""})}
    put("comptes",o);if(o.prospectId){const pp=store.prospects.get(o.prospectId);if(pp&&(pp.creation!==o.creation||(o.categorie&&pp.categorie!==o.categorie)))put("prospects",{...pp,creation:o.creation,categorie:o.categorie||pp.categorie||""})}
    toast(isNew?"Compte créé.":"Fiche enregistrée.");openCompte(o.id,!isNew)};
  const xd=$("#xDel");if(xd)xd.onclick=()=>{$("#xDelBox").innerHTML=`<div class="confirm">Supprimer ce compte et ses difficultés ?<button class="btn small danger" id="xYes">Supprimer</button><button class="btn small" id="xNo">Annuler</button></div>`;
    $("#xYes").onclick=()=>{ticketsOf(c.id).forEach(t=>del("tickets",t.id));del("comptes",c.id);closeDrawer();toast("Compte supprimé.")};$("#xNo").onclick=()=>$("#xDelBox").innerHTML=""}}
/* délégation dans le tiroir (comptes) */
$("#drawer").addEventListener("click",e=>{
  const j=e.target.closest("[data-jump]");if(j){const s=document.getElementById(j.dataset.jump);if(s){if(j.dataset.jump==="secTk"&&dId)openDetails.add("newTk-"+dId),s.querySelector("details.panel")&&(s.querySelector("details.panel").open=true);s.scrollIntoView({behavior:"smooth",block:"start"})}return}
  const a=e.target.closest("[data-tkact]");if(a){const t=store.tickets.get(a.dataset.tkact);const v=$("#ka-"+CSS.escape(t.id)).value.trim();if(!v){toast("Décris l'action menée.");return}
    put("tickets",{...t,statut:"en_cours",actions:[...(t.actions||[]),{date:today(),texte:v}]});toast("Action ajoutée.");openCompte(t.compteId,true);return}
  const r=e.target.closest("[data-tkres]");if(r){const t=store.tickets.get(r.dataset.tkres);put("tickets",{...t,statut:"resolu",resoluLe:today(),resolution:$("#kr-"+CSS.escape(t.id)).value.trim()});openDetails.delete("tk-"+t.id);toast("Difficulté résolue.");openCompte(t.compteId,true);return}
  const ro=e.target.closest("[data-tkreopen]");if(ro){const t=store.tickets.get(ro.dataset.tkreopen);put("tickets",{...t,statut:"en_cours",resoluLe:"",echeance:addBiz(GRAVD[t.gravite]||3)});toast("Difficulté rouverte.");openCompte(t.compteId,true);return}
  const pl=e.target.closest("[data-tkplan]");if(pl){planTicket(store.tickets.get(pl.dataset.tkplan));return}
  const rm=e.target.closest("[data-rmct]");if(rm&&dKind==="compte"){const k=store.comptes.get(dId);const L=(k.contacts||[]).slice();L.splice(+rm.dataset.rmct,1);put("comptes",{...k,contacts:L});openCompte(k.id,true);return}});
$("#drawer").addEventListener("change",e=>{const cb=e.target.closest("[data-onb]");if(!cb||dKind!=="compte")return;const k=store.comptes.get(dId);if(!k)return;
  const L=(k.onboarding||[]).map((s,i)=>i===+cb.dataset.onb?{...s,fait:cb.checked,date:cb.checked?today():""}:s);let phase=k.phase;let msg="";
  if(L.every(s=>s.fait)&&phase==="integration"){phase="actif";msg="Intégration terminée : le compte passe en Actif."}
  put("comptes",{...k,onboarding:L,phase});if(msg)toast(msg);openCompte(k.id,true)});

/* ================= copier / import / export ================= */
function copy(text,el){try{navigator.clipboard.writeText(text).then(()=>toast("Copié."),()=>sel(el))}catch(e){sel(el)}}
function sel(el){if(!el)return;const r=document.createRange();r.selectNodeContents(el);const s=getSelection();s.removeAllRanges();s.addRange(r);toast("Texte sélectionné : copie-le avec ton clavier.")}
document.addEventListener("click",e=>{const c=e.target.closest("[data-copy]");if(c){const el=document.getElementById(c.dataset.copy);copy(el.textContent,el)}
  const t=e.target.closest("[data-copytext]");if(t)copy(t.dataset.copytext,t.previousElementSibling)});
/* --- collage intelligent : reconnaît les colonnes par titre ou par contenu --- */
let pasteRows=null;
function parseTable(t){const d=t.includes("\t")?"\t":";";const rows=[];let row=[],cell="",q=false;
  for(let i=0;i<t.length;i++){const ch=t[i];
    if(q){if(ch==='"'){if(t[i+1]==='"'){cell+='"';i++}else q=false}else cell+=ch}
    else if(ch==='"'&&cell==="")q=true;
    else if(ch===d){row.push(cell);cell=""}
    else if(ch==="\n"||ch==="\r"){if(ch==="\r"&&t[i+1]==="\n")i++;row.push(cell);rows.push(row);row=[];cell=""}
    else cell+=ch}
  row.push(cell);rows.push(row);return rows.map(r=>r.map(c=>c.trim())).filter(r=>r.some(Boolean))}
const catOf=s=>{const n=norm(String(s).replace(/&/g,"and")).replace(/[^a-z]/g,"");return CATEGORIES.find(c=>norm(c.replace(/&/g,"and")).replace(/[^a-z]/g,"")===n)||""};
const comOf=s=>{const n=norm(s).replace(/[^a-z]/g,"");return COMMUNES.find(c=>norm(c).replace(/[^a-z]/g,"")===n)||""};
const isPhone=s=>{if(/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=s.replace(/\D/g,"");const rest=s.replace(/whats?app|watsapp|\(wa\)/gi,"").replace(/[\d\s+().\/\-]/g,"");return d.length>=8&&rest.length<=2};
function phonesOf(s,o){for(let t of String(s).split(/[\n\/,;]|\s{2,}/)){t=t.trim();if(!t)continue;let d=t.replace(/\D/g,"");if(!d)continue;
  if(d.length===10)d="225"+d;
  if(d.length===13&&d.startsWith("225")){const f="+225 "+d.slice(3).replace(/(\d{2})(?=\d)/g,"$1 ");if(!o.tels.includes(f))o.tels.push(f)}else o.bad.push(t)}}
function headerMap(r){const m=r.map(h=>{const n=norm(h);
  if(/^nb|nombre|premier appel|date/.test(n))return"skip";if(/mail/.test(n))return"email";if(/remarque|note|commentaire/.test(n))return"notes";
  if(/cat/.test(n))return"cat";if(/commune|zone|quartier|ville/.test(n))return"com";if(/adresse/.test(n))return"adr";
  if(/tel|phone|num|contact/.test(n))return"tel";if(/nom|shop|enseigne|boutique|magasin|vendeur|seller/.test(n))return"nom";return null});
  return m.filter(x=>x&&x!=="skip").length>=2&&!r.some(isPhone)?m:null}
function readPaste(){const rows=parseTable($("#pasteTxt").value);if(!rows.length)return[];
  const map=headerMap(rows[0]);const body=map?rows.slice(1):rows;
  return body.map(r=>{const o={nom:"",cat:"",com:"",adr:"",tels:[],bad:[],email:"",notes:""};
    r.forEach((c,i)=>{if(!c)return;const k=map?map[i]:null;
      if(k==="skip")return;
      if(k==="tel"||(!k&&isPhone(c)))return phonesOf(c,o);
      if(k==="cat"||(!k&&catOf(c))){o.cat=catOf(c)||c;return}
      if(k==="com"||(!k&&comOf(c))){o.com=comOf(c)||c;return}
      if(k==="email"||(!k&&/@/.test(c))){o.email=c;return}
      if(k==="notes"){o.notes=c;return}
      if(k==="adr"){o.adr=c;return}
      if(k==="nom"){o.nom=c;return}
      if(/^\d{1,3}$/.test(c))return;
      if(!o.nom)o.nom=c;else if(!o.adr)o.adr=c});
    return o}).filter(o=>o.nom||o.tels.length)}
/* --- gestion des statuts --- */
let stDraft=null;
function stCount(kind,k){return P().filter(p=>kind==="s"?stOf(p)===k:(p.creation||"")===k).length}
function openStatuts(){stDraft={s:STATUTS.map(x=>({...x})),c:CREA.map(x=>({...x}))};paintSt();$("#stDlg").showModal()}
function readSt(){document.querySelectorAll("#stBody [data-sl]").forEach(i=>{const [kind,ix]=i.dataset.sl.split(":");stDraft[kind][+ix].l=i.value});
  document.querySelectorAll("#stBody [data-sf]").forEach(i=>{stDraft.s[+i.dataset.sf].fin=i.checked});
  document.querySelectorAll("#stBody [data-smv]").forEach(i=>{const [kind,ix]=i.dataset.smv.split(":");stDraft[kind][+ix].to=i.value})}
function paintSt(){const col=(kind,title)=>{const L=stDraft[kind];const live=L.filter(x=>!x.gone);
  return `<div><h3 style="margin:0 0 8px">${title}</h3>${L.map((x,i)=>{const n=x.k.startsWith("new_")?0:stCount(kind,x.k);const c=kind==="s"?(SCOL[x.k]||XCOL[i%XCOL.length]):(CRC[x.k]||XCOL[(i+3)%XCOL.length]);
    const lock=kind==="s"&&LOCK_S.has(x.k);const others=live.filter(y=>y.k!==x.k);
    return `<div class="strow${x.gone?" gone":""}"><span class="dot" style="background:${c}"></span><input type="text" data-sl="${kind}:${i}" value="${esc(x.l)}" aria-label="Nom du statut" ${x.gone?"disabled":""}>
    <span class="n">${n} contact${n>1?"s":""}</span>
    ${kind==="s"?`<label class="fin"><input type="checkbox" data-sf="${i}" ${x.fin?"checked":""} ${x.gone||x.k==="signed"?"disabled":""}>final</label>`:""}
    <button type="button" class="btn small" data-sup="${kind}:${i}" ${i?"":"disabled"} aria-label="Monter">↑</button><button type="button" class="btn small" data-sdown="${kind}:${i}" ${i<L.length-1?"":"disabled"} aria-label="Descendre">↓</button>
    ${lock?`<span class="n" title="Utilisé par le CRM pour les nouveaux contacts et les grands comptes">fixe</span>`:x.gone?`<button type="button" class="btn small" data-sback="${kind}:${i}">Garder</button>`:`<button type="button" class="btn small danger" data-sdel="${kind}:${i}">Retirer</button>`}
    ${x.gone&&n?`<div class="mv">Déplacer ses ${n} contact${n>1?"s":""} vers <select data-smv="${kind}:${i}">${kind==="c"?`<option value="" ${!x.to?"selected":""}>— (aucun)</option>`:""}${others.map(y=>`<option value="${esc(y.k)}" ${x.to===y.k?"selected":""}>${esc(y.l)}</option>`).join("")}</select></div>`:""}</div>`}).join("")}
    <div class="strow" style="margin-top:8px"><input type="text" id="stNew-${kind}" placeholder="Nouveau statut…"><button type="button" class="btn small" data-sadd="${kind}">Ajouter</button></div></div>`};
  $("#stBody").innerHTML=`<div class="stcols">${col("s","Statuts de prospection")}${col("c","Statuts de création")}</div>`}
$("#stBody").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;readSt();const d=b.dataset;
  const pick=v=>{const [k,i]=v.split(":");return[k,+i]};
  if(d.sadd){const inp=$("#stNew-"+d.sadd);const l=inp.value.trim();if(!l){inp.focus();return}
    stDraft[d.sadd].push({k:"new_"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),l,fin:false})}
  else if(d.sdel){const [k,i]=pick(d.sdel);const x=stDraft[k][i];x.gone=true;if(!x.to){const o=stDraft[k].find(y=>!y.gone&&y.k!==x.k);x.to=k==="c"?"":(o?o.k:"non_contacte")}}
  else if(d.sback){const [k,i]=pick(d.sback);stDraft[k][i].gone=false}
  else if(d.sup||d.sdown){const [k,i]=pick(d.sup||d.sdown);const j=d.sup?i-1:i+1;const L=stDraft[k];[L[i],L[j]]=[L[j],L[i]]}
  else return;paintSt();if(d.sadd){const n=$("#stNew-"+d.sadd);if(n)n.focus()}});
$("#stBody").addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.id&&e.target.id.startsWith("stNew-")){e.preventDefault();const b=e.target.nextElementSibling;if(b)b.click()}});
$("#stCancel").onclick=()=>{stDraft=null;$("#stDlg").close()};
$("#stReset").onclick=()=>{const keep=new Set([...DEF_STATUTS.map(x=>x.k)]);const keepC=new Set(DEF_CREA.map(x=>x.k));
  stDraft={s:[...DEF_STATUTS.map(x=>({...x})),...STATUTS.filter(x=>!keep.has(x.k)).map(x=>({...x,gone:true,to:"non_contacte"}))],c:[...DEF_CREA.map(x=>({...x})),...CREA.filter(x=>!keepC.has(x.k)).map(x=>({...x,gone:true,to:""}))]};paintSt()};
$("#stSave").onclick=()=>{readSt();
  for(const k of ["s","c"])if(stDraft[k].some(x=>!x.gone&&!x.l.trim())){toast("Donne un nom à chaque statut.");return}
  if(!stDraft.s.filter(x=>!x.gone&&!x.fin).length){toast("Garde au moins un statut qui n'est pas final.");return}
  const fix=x=>{const o={k:x.k.startsWith("new_")?"u_"+x.k.slice(4):x.k,l:x.l.trim()};if(x.fin)o.fin=true;return o};
  const mapK=k=>k&&k.startsWith("new_")?"u_"+k.slice(4):k;
  const S=stDraft.s.filter(x=>!x.gone).map(fix),Cr=stDraft.c.filter(x=>!x.gone).map(fix);
  const fin=new Set(S.filter(x=>x.fin).map(x=>x.k));let moved=0;
  const mvS=Object.fromEntries(stDraft.s.filter(x=>x.gone).map(x=>[x.k,mapK(x.to)||"non_contacte"]));
  const mvC=Object.fromEntries(stDraft.c.filter(x=>x.gone).map(x=>[x.k,mapK(x.to)||""]));
  for(const p of P()){const s0=stOf(p);let o=null;
    if(s0 in mvS){o={...p,statut:mvS[s0]};if(fin.has(o.statut)){o.prochaineRelance="";o.prochaineAction=""}}
    if(p.creation&&p.creation in mvC){o={...(o||p),creation:mvC[p.creation]}}
    if(o){put("prospects",o);moved++}}
  saveCfg({statuts:S,crea:Cr});stDraft=null;$("#stDlg").close();
  toast("Statuts enregistrés."+(moved?` ${moved} contact${moved>1?"s":""} déplacé${moved>1?"s":""}.`:""));
  if(dKind==="prospect"&&dId&&store.prospects.has(dId))openProspect(dId,true);render(true)};

/* --- gestion des catégories --- */
let catDraft=null;
const catUse=c=>P().filter(p=>p.categorie===c).length+C().filter(x=>x.categorie===c).length;
function openCats(){catDraft=CATEGORIES.map(c=>({o:c,l:c}));paintCats();$("#catDlg").showModal()}
function readCats(){document.querySelectorAll("#catBody [data-cl]").forEach(i=>catDraft[+i.dataset.cl].l=i.value);document.querySelectorAll("#catBody [data-cmv]").forEach(i=>catDraft[+i.dataset.cmv].to=i.value)}
function paintCats(){const live=catDraft.filter(x=>!x.gone);
  $("#catBody").innerHTML=`<div class="stcols">${[0,1].map(h=>{const half=Math.ceil(catDraft.length/2);return `<div>${catDraft.map((x,i)=>[x,i]).slice(h?half:0,h?undefined:half).map(([x,i])=>{const n=x.o?catUse(x.o):0;
    return `<div class="strow${x.gone?" gone":""}"><input type="text" data-cl="${i}" value="${esc(x.l)}" aria-label="Nom de la catégorie" ${x.gone?"disabled":""}><span class="n">${n} contact${n>1?"s":""}</span>
    <button type="button" class="btn small" data-cup="${i}" ${i?"":"disabled"} aria-label="Monter">↑</button><button type="button" class="btn small" data-cdown="${i}" ${i<catDraft.length-1?"":"disabled"} aria-label="Descendre">↓</button>
    ${x.gone?`<button type="button" class="btn small" data-cback="${i}">Garder</button>`:`<button type="button" class="btn small danger" data-cdel="${i}">Retirer</button>`}
    ${x.gone&&n?`<div class="mv">Déplacer ses ${n} contact${n>1?"s":""} vers <select data-cmv="${i}"><option value="">— (sans catégorie)</option>${live.map(y=>`<option value="${y.o||"new:"+y.l}" ${x.to===(y.o||"new:"+y.l)?"selected":""}>${esc(y.l)}</option>`).join("")}</select></div>`:""}</div>`}).join("")}</div>`}).join("")}</div>
  <div class="strow" style="margin-top:8px"><input type="text" id="catNew" placeholder="Nouvelle catégorie… (ex. Supermarché, Pharmacie, Restaurant)"><button type="button" class="btn small" data-cadd="1">Ajouter</button></div>`}
$("#catBody").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;readCats();const d=b.dataset;
  if(d.cadd){const l=$("#catNew").value.trim();if(!l){$("#catNew").focus();return}if(catDraft.some(x=>!x.gone&&norm(x.l)===norm(l))){toast("Cette catégorie existe déjà.");return}catDraft.push({o:"",l})}
  else if(d.cdel)catDraft[+d.cdel].gone=true;else if(d.cback)catDraft[+d.cback].gone=false;
  else if(d.cup||d.cdown){const i=+(d.cup||d.cdown),j=d.cup?i-1:i+1;[catDraft[i],catDraft[j]]=[catDraft[j],catDraft[i]]}
  else return;paintCats();if(d.cadd)$("#catNew").focus()});
$("#catBody").addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.id==="catNew"){e.preventDefault();e.target.nextElementSibling.click()}});
$("#catCancel").onclick=()=>{catDraft=null;$("#catDlg").close()};
$("#catSort").onclick=()=>{readCats();catDraft.sort((a,b)=>a.l.localeCompare(b.l,"fr"));paintCats()};
$("#catReset").onclick=()=>{const cur=new Set(CATEGORIES);catDraft=[...DEF_CATEGORIES.map(c=>({o:cur.has(c)?c:"",l:c})),...CATEGORIES.filter(c=>!DEF_CATEGORIES.includes(c)).map(c=>({o:c,l:c,gone:true}))];paintCats()};
$("#catSave").onclick=()=>{readCats();const live=catDraft.filter(x=>!x.gone);
  if(live.some(x=>!x.l.trim())){toast("Donne un nom à chaque catégorie.");return}
  const seen=new Set();for(const x of live){const k=norm(x.l.trim());if(seen.has(k)){toast("Deux catégories ont le même nom : "+x.l.trim());return}seen.add(k)}
  const newName=v=>{if(!v)return"";if(v.startsWith("new:"))return v.slice(4).trim();const t=catDraft.find(y=>y.o===v);return t&&!t.gone?t.l.trim():""};
  const map={};catDraft.forEach(x=>{if(!x.o)return;const nn=x.gone?newName(x.to||""):x.l.trim();if(nn!==x.o)map[x.o]=nn});
  let moved=0;for(const p of P())if(p.categorie&&p.categorie in map){put("prospects",{...p,categorie:map[p.categorie]});moved++}
  for(const c of C())if(c.categorie&&c.categorie in map){put("comptes",{...c,categorie:map[c.categorie]});moved++}
  saveCfg({categories:live.map(x=>x.l.trim())});catDraft=null;$("#catDlg").close();
  if(pipeCat&&pipeCat in map)pipeCat=map[pipeCat];if(filt.cat&&filt.cat in map)filt.cat=map[filt.cat];if(kCat&&kCat in map)kCat=map[kCat];
  toast("Catégories enregistrées."+(moved?` ${moved} fiche${moved>1?"s":""} mise${moved>1?"s":""} à jour.`:""));
  if(dKind==="prospect"&&dId&&store.prospects.has(dId))openProspect(dId,true);render(true)};

/* --- reprogrammer les relances en retard --- */
function lateList(){const td=today();const L=P().filter(p=>!CLOSED_S.has(stOf(p))&&p.prochaineRelance&&p.prochaineRelance<td);
  return L.sort((a,b)=>a.prochaineRelance.localeCompare(b.prochaineRelance)||a.enseigne.localeCompare(b.enseigne))}
function latePlan(){const L=lateList();const per=Math.max(1,Math.min(200,+$("#lzN").value||20));const wd=+$("#lzDays").value;const fill=$("#lzFill").checked;
  const lateIds=new Set(L.map(p=>p.id));const used={};
  if(fill)for(const p of P())if(!lateIds.has(p.id)&&!CLOSED_S.has(stOf(p))&&p.prochaineRelance)used[p.prochaineRelance]=(used[p.prochaineRelance]||0)+1;
  let d=parse($("#lzFrom").value||today())||new Date();if(iso(d)<today())d=parse(today());
  const ok=x=>{const g=x.getDay();return wd===6?g!==0:g!==0&&g!==6};
  const plan=[];let i=0,guard=0;
  while(i<L.length&&guard++<1000){if(ok(d)){const k=iso(d);let room=per-(used[k]||0);while(room>0&&i<L.length){plan.push([L[i],k]);i++;room--;used[k]=(used[k]||0)+1}}d.setDate(d.getDate()+1)}
  return plan}
function previewLate(){const plan=latePlan();const by={};plan.forEach(([,k])=>by[k]=(by[k]||0)+1);const ks=Object.keys(by).sort();
  $("#lzPrev").innerHTML=plan.length?`<table class="lzt">${ks.map(k=>`<tr><td>${fmt(k)}</td><td>${by[k]} relance${by[k]>1?"s":""}</td></tr>`).join("")}</table>`:"";
  $("#lzGo").disabled=!plan.length;$("#lzGo").textContent=plan.length?`Reprogrammer ${plan.length} relance${plan.length>1?"s":""}`:"Reprogrammer"}
function openLate(){const n=P().filter(p=>!CLOSED_S.has(stOf(p))&&p.prochaineRelance&&p.prochaineRelance<today()).length;
  $("#lateInfo").textContent=n?`${n} relance${n>1?"s":""} en retard. Choisis à partir de quand et combien par jour : l'aperçu montre la répartition avant de valider.`:"Aucune relance en retard. Bravo.";
  $("#lzFrom").value=today();previewLate();$("#lateDlg").showModal()}
["#lzFrom","#lzN","#lzDays","#lzFill"].forEach(s=>{$(s).addEventListener("input",previewLate);$(s).addEventListener("change",previewLate)});
$("#lzCancel").onclick=()=>$("#lateDlg").close();
$("#lzGo").onclick=()=>{const plan=latePlan();plan.forEach(([p,k])=>{const cur=store.prospects.get(p.id)||p;put("prospects",{...cur,prochaineRelance:k,prochaineAction:cur.prochaineAction||"Relance"})});
  $("#lateDlg").close();const last=plan.length?plan[plan.length-1][1]:"";toast(plan.length?`${plan.length} relance${plan.length>1?"s":""} reprogrammée${plan.length>1?"s":""}, jusqu'au ${fmt(last)}`:"Rien à reprogrammer.");render(true)};

function openPaste(){pasteRows=null;$("#pastePrev").innerHTML="";$("#pasteGo").textContent="Vérifier avant d'ajouter";$("#pasteDlg").showModal();setTimeout(()=>$("#pasteTxt").focus(),50)}
function previewPaste(){const R=readPaste();if(!R.length){$("#pastePrev").innerHTML=`<div class="hint">Aucune ligne reconnue. Copie les cellules depuis Excel ou Sheets, une ligne par shop.</div>`;return}
  const known=new Set(P().flatMap(p=>[p.tel1,...String(p.tel2||"").split("/")].map(x=>String(x||"").replace(/\D/g,"").slice(-10)).filter(x=>x.length===10)));
  R.forEach(o=>o.dup=o.tels.some(t=>known.has(t.replace(/\D/g,"").slice(-10))));
  pasteRows=R;const nd=R.filter(o=>o.dup).length,ok=R.length-nd;
  $("#pastePrev").innerHTML=`<p class="count">${R.length} ligne${R.length>1?"s":""} reconnue${R.length>1?"s":""}${nd?`, dont ${nd} déjà dans ton CRM (même numéro) : elles seront ignorées`:""}. Vérifie que chaque information est dans la bonne colonne.</p>
  <div class="preview"><table><thead><tr><th>Shop / enseigne</th><th>Catégorie</th><th>Commune</th><th>Téléphone</th></tr></thead><tbody>${R.slice(0,12).map(o=>`<tr style="${o.dup?"opacity:.5":""}"><td>${esc(o.nom||"Shop sans nom")}</td><td>${esc(o.cat||"—")}</td><td>${esc(o.com||"—")}</td><td>${esc(o.tels.join(" / ")||"—")}</td></tr>`).join("")}</tbody></table></div>
  ${R.length>12?`<p class="count">… et ${R.length-12} autres lignes.</p>`:""}<p class="count">Les premiers appels seront répartis à 20 par jour ouvré à partir d'aujourd'hui.</p>`;
  $("#pasteGo").textContent=ok?`Ajouter ${ok} shop${ok>1?"s":""}`:"Rien à ajouter"}
function importPasteRows(){const R=(pasteRows||[]).filter(o=>!o.dup);let n=0;
  R.forEach((o,i)=>{const rel=i<20?today():addBiz(Math.floor(i/20));
    const notes=[o.notes,...o.bad.map(b=>`Numéro à vérifier : ${b}.`)].filter(Boolean).join(" ");
    put("prospects",{...blankProspect(),id:newId()+i,enseigne:o.nom||"Shop sans nom",segment:"Shop",categorie:o.cat,commune:o.com,adresse:o.adr,email:o.email,
      tel1:o.tels[0]||"",tel2:o.tels.slice(1).join(" / "),joignabilite:o.tels.length?"Numéro OK":"Numéro à trouver",statut:"non_contacte",
      prochaineRelance:rel,prochaineAction:"Premier appel : présenter Yango et proposer un RDV",notes,canal:"Liste collée"});n++});
  $("#pasteDlg").close();$("#pasteTxt").value="";pasteRows=null;toast(n?`${n} shop${n>1?"s":""} ajouté${n>1?"s":""}.`:"Aucun nouveau shop à ajouter.")}
function importPasteOld(){const lines=$("#pasteTxt").value.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);let n=0;
  for(const l of lines){const c=l.split(l.includes("\t")?"\t":";").map(x=>x.trim().replace(/^"|"$/g,""));if(!c[0]||/^enseigne$/i.test(c[0]))continue;
    put("prospects",{...blankProspect(),id:newId()+n,enseigne:c[0],adresse:c[1]||"",commune:c[2]||"",tel1:c[3]||"",email:c[4]||"",joignabilite:c[3]?"Numéro OK":"Numéro à trouver"});n++}
  $("#pasteDlg").close();$("#pasteTxt").value="";toast(n?`${n} enseigne${n>1?"s":""} ajoutée${n>1?"s":""} pour aujourd'hui.`:"Aucune ligne reconnue.")}
async function exportTasksCsv(){if(!downloads)return;const q=v=>`"${String(v??"").replace(/"/g,'""')}"`;
  const H=["Date","Début","Fin","Tâche","Type","Priorité","Statut","Durée prévue (min)","Durée réelle (min)","Liée à","Notes"];
  const R=histList().map(t=>[t.date,hm(t.debut),t.debut!=null?hm(t.debut+t.duree):"",t.titre,t.categorie,t.priorite,t.statut==="fait"?"Faite":"Non faite",t.duree,t.dureeReelle||"",linkName(t),t.notes].map(q).join(";"));
  try{await downloads.save({filename:`historique-taches-${today()}.csv`,data:"﻿"+[H.map(q).join(";"),...R].join("\r\n")});toast("Export enregistré.")}catch(e){if(e&&e.code!=="declined")toast("Export impossible ici.")}}
async function exportCsv(){if(!downloads)return;const q=v=>`"${String(v??"").replace(/"/g,'""')}"`;
  const H=["Enseigne","Segment","Groupe","Adresse","Commune","Nb magasins","Contact","Poste","Téléphone","Autre téléphone","Email","Joignabilité","Statut","Création","Catégorie","Prochaine relance","Prochaine action","Objections","Notes","Historique"];
  const R=P().sort((a,b)=>a.enseigne.localeCompare(b.enseigne)).map(p=>[p.enseigne,p.segment,p.groupe,p.adresse,p.commune,p.magasins,p.contact,p.poste,p.tel1,p.tel2,p.email,p.joignabilite,SL[stOf(p)],CRL[p.creation]||"",p.categorie||"",p.prochaineRelance,p.prochaineAction,(p.objections||[]).map(o=>OLk(o)).join(", "),p.notes,(p.historique||[]).map(h=>`${h.date} ${h.resultat}${h.note?" ("+h.note+")":""}`).join(" | ")].map(q).join(";"));
  try{await downloads.save({filename:`yango-crm-${today()}.csv`,data:"﻿"+[H.map(q).join(";"),...R].join("\r\n")});toast("Export enregistré.")}catch(e){if(e&&e.code!=="declined")toast("Export impossible ici.")}}
function relancesToAgenda(){const td=today();const already=new Set(tasksOn(td).filter(t=>t.lien).map(t=>t.lien));
  const L=P().filter(p=>!CLOSED_S.has(stOf(p))&&p.prochaineRelance&&p.prochaineRelance<=td&&!already.has("p:"+p.id)).sort((a,b)=>a.prochaineRelance.localeCompare(b.prochaineRelance));
  if(!L.length){toast("Aucune relance CRM à ajouter aujourd'hui.");return}
  let cursor=startFrom(td);
  for(const p of L){const act=p.prochaineAction||"Relance";const cat=guessCat(act);const t=createTaskAuto({titre:`${p.enseigne} : ${act}`,date:td,duree:p.tel1?10:15,categorie:cat==="Tâche"&&p.tel1?"Appel":cat,priorite:"Moyenne",lien:"p:"+p.id,from:cursor});cursor=t.debut+t.duree}
  agendaDate=td;setView("agenda");toast(`${plural(L.length,"relance")} ajoutée${L.length>1?"s":""} à ton agenda à partir de ${hm(startFrom(td))}.`)}
async function toggleWake(){try{if(wake){await wake.release();wake=null}else{wake=await navigator.wakeLock.request("screen");wake.addEventListener("release",()=>{wake=null;render(true)})}}catch(e){toast("Ton appareil ne permet pas de garder l'écran allumé ici.")}render(true)}

/* ================= événements ================= */
$("#tabs").onclick=e=>{const b=e.target.closest("button[data-v]");if(b)setView(b.dataset.v)};
$("#strip").onclick=e=>{const b=e.target.closest("button[data-go]");if(!b)return;const g=b.dataset.go;
  if(g==="hot")setView("pipeline");else if(g==="stats")setView("stats");else{setView("relances");const el=document.getElementById("g-"+g);if(el)el.scrollIntoView({behavior:"smooth"})}};
function doAct(a){
  if(a==="addMsg")return openMsg(null);
  if(a==="pipeSelOn"){pipeSel=new Set();pipeConfirm=false;return render(true)}
  if(a==="pipeSelOff"){pipeSel=null;pipeConfirm=false;return render(true)}
  if(a==="pipeClear"){pipeSel=new Set();pipeConfirm=false;return render(true)}
  if(a==="pipeDel"){if(pipeSel&&pipeSel.size)pipeConfirm=true;return render(true)}
  if(a==="pipeDelNo"){pipeConfirm=false;return render(true)}
  if(a==="pipeDelYes"){const ids=[...pipeSel].filter(i=>store.prospects.has(i));ids.forEach(i=>del("prospects",i));
    toast(`${ids.length} shop${ids.length>1?"s":""} supprimé${ids.length>1?"s":""}.`);pipeSel=new Set();pipeConfirm=false;return render(true)}
  if(a==="stEdit")return openStatuts();
  if(a==="catEdit")return openCats();
  if(a==="lateOpen")return openLate();
  if(/^(sc|ob)[A-Z]/.test(a))return scriptAct(a);
  if(a==="paste")openSched();else if(a==="addTask")openTask(null);else if(a==="addCompte")openCompte(null);else if(a==="addProspect")openProspect(null);
  else if(a==="pasteList")openPaste();else if(a==="export")exportCsv();else if(a==="exportTasks")exportTasksCsv();else if(a==="histMore"){hLimit+=200;render(true)}
  else if(a==="example"){const c=makeExample();openCompte(c.id)}
  else if(a==="relancesToAgenda")relancesToAgenda();else if(a==="wake")toggleWake();
  else if(a==="reflowNow"){const n=reflow(today(),{from:ceilNow()});toast(n?`${plural(n,"activité")} replanifiée${n>1?"s":""} à partir de maintenant.`:"Rien à réorganiser.");render(true)}
  else if(a==="overflowTomorrow"){const d=addDays(today(),1);const L=tasksOn(agendaDate).filter(t=>t.statut==="a_faire"&&!t.fixe&&t.debut!=null&&t.debut+t.duree>cfg.jourFin).sort((x,y)=>x.debut-y.debut);let cur=cfg.jourDebut;
    L.forEach(t=>{const s=firstFreeSlot(d,t.duree,cur);put("taches",{...t,date:d,debut:s});cur=s+t.duree});toast(`${plural(L.length,"activité")} reportée${L.length>1?"s":""} à demain.`);render(true)}
  else if(a==="lateToToday"){const td=today();const old=T().filter(t=>t.statut!=="fait"&&t.date<td).sort((x,y)=>x.date.localeCompare(y.date)||(x.debut??0)-(y.debut??0));let cur=startFrom(td);
    old.forEach(t=>{const s=firstFreeSlot(td,t.duree,cur);put("taches",{...t,date:td,debut:s,statut:"a_faire",startedAt:null});cur=s+t.duree});const n=reflow(td,{from:ceilNow()});toast(`${plural(old.length+n,"tâche")} replacée${old.length+n>1?"s":""} aujourd'hui.`);render(true)}
  else if(a==="quickAdd"){const titre=$("#qT").value.trim();if(!titre){$("#qT").focus();toast("Écris la tâche.");return}const d=$("#qD").value||today();const h=toMin($("#qH").value);const duree=+$("#qM").value||30;
    const t={id:newId(),titre,date:d,debut:h,duree,categorie:guessCat(titre),priorite:$("#qP").value,fixe:false,statut:"a_faire",lien:"",notes:"",createdAt:today()};
    if(t.debut==null)t.debut=firstFreeSlot(d,duree,startFrom(d));put("taches",t);const n=reflow(d,{anchors:[t.id]});
    toast(`Ajoutée le ${fmt(d)} à ${hm(t.debut)}.`+(n?` ${plural(n,"tâche")} décalée${n>1?"s":""}.`:""));render(true);setTimeout(()=>{const q=$("#qT");if(q)q.focus()},30)}
  else if(a==="saveAgenda"){const deb=toMin($("#aDeb").value),fin=toMin($("#aFin").value);if(deb==null||fin==null||fin<=deb){toast("La fin de journée doit être après le début.");return}
    saveCfg({jourDebut:deb,jourFin:fin,preAlerte:+$("#aPre").value,son:$("#aSon").value==="1",stopAtZero:$("#aStop").value==="1"});document.activeElement.blur();toast("Réglages de l'agenda enregistrés.");render(true)}
  else if(a==="testAlert"){if(!actx){try{actx=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}showAlert({urgent:true,msg:"Test : voici à quoi ressemble une alerte de fin d'activité.",actions:[["Compris",null]]})}
  else if(a==="saveGoals"){saveCfg({appelant:$("#gA").value.trim()||DEF.appelant,appels:+$("#gC").value||0,rdv:+$("#gR").value||0,propositions:+$("#gP").value||0,signes:+$("#gS").value||0,signature:$("#gSig").value.trim()||DEF.signature});document.activeElement.blur();toast("Réglages enregistrés.");render(true)}}
$("#actions").addEventListener("click",e=>{const b=e.target.closest("[data-act]");if(b)doAct(b.dataset.act)});
const V=$("#view");
V.addEventListener("click",e=>{const g=s=>e.target.closest(s);let b;
  if(b=g("[data-act]"))return doAct(b.dataset.act);
  if(b=g("[data-pall]")){const ids=b.dataset.pall.split(",");const all=ids.every(i=>pipeSel.has(i));ids.forEach(i=>all?pipeSel.delete(i):pipeSel.add(i));pipeConfirm=false;return render(true)}
  if(pipeSel&&view==="pipeline"&&(b=g(".card[data-id]"))){const i=b.dataset.id;pipeSel.has(i)?pipeSel.delete(i):pipeSel.add(i);pipeConfirm=false;return render(true)}
  if(b=g("[data-day]")){const v=+b.dataset.day;agendaDate=v===0?today():addDays(agendaDate,v);return render(true)}
  if(b=g("[data-done]")){const t=store.taches.get(b.dataset.done);return t&&(t.statut==="fait"?undoTask(t.id):finishTask(t.id))}
  if(b=g("[data-pause]"))return pauseTask(b.dataset.pause);
  if(b=g("[data-resume]"))return resumeTask(b.dataset.resume);
  if(b=g("[data-stop]"))return stopTimer(b.dataset.stop);
  if(b=g("[data-pmode]")){pipeMode=b.dataset.pmode;return render(true)}
  if(b=g("[data-msg]"))return openMsg(b.dataset.msg);
  if(b=g("[data-scdel]")){scriptDraft=readScript();scriptDraft.splice(+b.dataset.scdel,1);return render(true)}
  if(b=g("[data-obdel]")){objDraft=readObj();objDraft.splice(+b.dataset.obdel,1);return render(true)}
  if(b=g("[data-start]"))return startTask(b.dataset.start);
  if(b=g("[data-finish]"))return finishTask(b.dataset.finish);
  if(b=g("[data-extend]"))return extendTask(b.dataset.extend,+b.dataset.min);
  if(b=g("[data-snooze]"))return snoozeTask(b.dataset.snooze,15);
  if(b=g("[data-plan]")){const t=store.taches.get(b.dataset.plan);if(t){const s=firstFreeSlot(t.date,t.duree,startFrom(t.date));put("taches",{...t,debut:s});toast(`Planifiée à ${hm(s)}.`);render(true)}return}
  if(b=g("[data-planc]"))return planCompte(store.comptes.get(b.dataset.planc));
  if(b=g("[data-plank]"))return planTicket(store.tickets.get(b.dataset.plank));
  if(b=g("th[data-sort]")){const k=b.dataset.sort;sort=sort.k===k?{k,dir:-sort.dir}:{k,dir:1};return render(true)}
  if(b=g("[data-task]"))return openTask(b.dataset.task);
  if(b=g("[data-cid]"))return openCompte(b.dataset.cid);
  if(b=g("[data-id]"))return openProspect(b.dataset.id)});
V.addEventListener("keydown",e=>{if(e.key!=="Enter")return;if(e.target.id==="qT"){e.preventDefault();return doAct("quickAdd")}
  const r=e.target.closest("[data-task],[data-cid],[data-id]");if(!r||e.target.tagName==="BUTTON")return;
  if(r.dataset.task)openTask(r.dataset.task);else if(r.dataset.cid)openCompte(r.dataset.cid);else openProspect(r.dataset.id)});
V.addEventListener("input",e=>{if(e.target.id==="fq"){filt.q=e.target.value;render()}if(e.target.id==="hq"){hf.q=e.target.value;hLimit=200;render()}});
V.addEventListener("change",e=>{const m={fe:"etape",fs:"segment",fc:"cat"}[e.target.id];if(m){filt[m]=e.target.value;return render(true)}
  if(e.target.id==="pCat"){pipeCat=e.target.value;return render(true)}if(e.target.id==="kCat"){kCat=e.target.value;return render(true)}
  if(e.target.id==="tfP"){tf.prio=e.target.value;return render(true)}if(e.target.id==="tfC"){tf.cat=e.target.value;return render(true)}
  const hm2={hP:"periode",hS:"statut",hPr:"prio",hC:"cat"}[e.target.id];if(hm2){hf[hm2]=e.target.value;hLimit=200;return render(true)}});
$("#scrim").onclick=closeDrawer;document.addEventListener("keydown",e=>{if(e.key==="Escape"&&dKind)closeDrawer()});
$("#pasteGo").onclick=()=>pasteRows?importPasteRows():previewPaste();$("#pasteCancel").onclick=()=>$("#pasteDlg").close();
$("#pasteTxt").addEventListener("input",()=>{if(pasteRows){pasteRows=null;$("#pastePrev").innerHTML="";$("#pasteGo").textContent="Vérifier avant d'ajouter"}});
$("#sGo").onclick=()=>parsed?importSched():analyse();
$("#sEx").onclick=()=>{$("#sTxt").value=EXEMPLE;parsed=null;$("#sGo").textContent="Analyser";analyse()};
$("#sCancel").onclick=()=>$("#schedDlg").close();
$("#sTxt").addEventListener("input",()=>{if(parsed){parsed=null;$("#sPrev").innerHTML="";$("#sGo").textContent="Analyser"}});
$("#sDate").addEventListener("change",()=>{if(parsed)analyse()});

/* ================= horloge ================= */
let lastMin=-1,lastDay=today(),overToast=new Set();
function tick(noAlerts){const now=Date.now();
  document.querySelectorAll("[data-cd]").forEach(el=>{const t=store.taches.get(el.dataset.cd);if(!t||!t.startedAt)return;const rem=t.startedAt+t.duree*60000-now;el.textContent=rem>=0?fmtCd(rem):cfg.stopAtZero?"00:00":"+"+fmtCd(-rem);el.classList.toggle("over",rem<0&&!cfg.stopAtZero)});
  document.querySelectorAll("[data-pb]").forEach(el=>{const t=store.taches.get(el.dataset.pb);if(!t||!t.startedAt)return;const p=(now-t.startedAt)/(t.duree*60000)*100;el.style.width=Math.min(100,p)+"%";el.classList.toggle("over",p>100)});
  document.querySelectorAll("[data-cdrow]").forEach(el=>{const t=store.taches.get(el.dataset.cdrow);if(!t||!t.startedAt)return;const rem=t.startedAt+t.duree*60000-now;el.textContent=rem>=0?"Reste "+fmtCd(rem):cfg.stopAtZero?"Temps écoulé":"Dépassé de "+fmtCd(-rem);el.style.color=rem<0?"var(--late)":""});
  document.querySelectorAll("[data-until]").forEach(el=>{const d=+el.dataset.until-now;el.textContent=d>=0?"dans "+fmtCd(d):"retard "+fmtCd(-d);el.classList.toggle("over",d<0)});
  if(noAlerts===true||!(mode==="local"||loaded.size>=COLS.length))return;
  checkAlerts(now);
  const td=today();if(td!==lastDay){if(agendaDate===lastDay)agendaDate=td;lastDay=td}
  const m=new Date().getMinutes();if(m!==lastMin){if(lastMin!==-1){const run=running();
    if(run&&run.startedAt&&run.date===td&&!cfg.stopAtZero&&now>run.startedAt+run.duree*60000){const n=reflow(td);if(n&&!overToast.has(run.id)){overToast.add(run.id);toast("Tu dépasses le temps prévu : la suite de ton planning se décale automatiquement.")}}
    render()}lastMin=m}}
setInterval(tick,1000);

/* ================= démarrage ================= */
function goLocal(msg){mode="local";try{const raw=JSON.parse(localStorage.getItem("yango-crm-v2")||"null");
  if(raw){COLS.forEach(c=>(raw[c]||[]).forEach(o=>store[c].set(o.id,o)));cfg={...DEF,...(raw.cfg||{})}}
  else{const v1=JSON.parse(localStorage.getItem("yango-crm-v1")||"null");if(v1){(v1.items||[]).forEach(p=>store.prospects.set(p.id,p));cfg={...DEF,...(v1.goals||{})}}}}catch(e){}
  $("#banner").innerHTML=`<div class="banner">${esc(msg)}</div>`;render(true)}
render(true);
(async()=>{const c=bridge;if(!c||typeof c.use!=="function"){goLocal("Mode hors ligne : les données restent dans ce navigateur.");return}
  let db=null;try{db=await c.use("db")}catch(e){}
  if(!db){goLocal("Synchronisation indisponible : les données restent dans ce navigateur.");return}
  mode="db";cfgRef=db.doc("config/reglages");
  for(const col of COLS){refs[col]=db.collection(col);
    refs[col].onSnapshot(s=>{const m=new Map();s.docs.forEach(d=>{const v=d.data();if(v)m.set(d.id,{...v,id:d.id})});store[col]=m;loaded.add(col);scheduleRender()},
      ()=>{$("#banner").innerHTML=`<div class="banner">La synchronisation s'est interrompue. Recharge la page pour la reprendre.</div>`})}
  cfgRef.onSnapshot(s=>{cfg={...DEF,...(s.exists?s.data():{})};scheduleRender()},()=>{});
  try{downloads=await c.use("downloads");scheduleRender()}catch(e){}
})();
})();
