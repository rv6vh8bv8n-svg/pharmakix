/* PharmaKix — espace étudiant
   Comptes et données dans Supabase, partagés avec le reste du site.
   Navigation par adresse (#/accueil, #/cours, #/revision, #/profil…), sans rechargement de page. */
"use strict";

const SUPABASE_URL = "https://urbicovkidlvdwiicvyn.supabase.co";
const SUPABASE_CLE = "sb_publishable_F6ALJ8_43At61IpB41LyeQ_wpen5KFq";
const LONGUEUR_CODE = 8;                 // code reçu par e-mail (réglage Supabase « Email OTP Length »)
const DELAIS = [1, 3, 7, 14, 30];        // révision espacée, en jours (comme l'appli)
const OBJECTIF_ERREURS = 2;              // bonnes réponses d'affilée pour sortir de « Mes erreurs »
const ANNEES = ["2e année", "3e année", "4e année", "5e année", "6e année", "Internat", "Diplômé(e)", "Autre"];
const FACULTES = ["Aix-Marseille", "Amiens", "Angers", "Besançon", "Bordeaux", "Caen", "Clermont-Ferrand", "Dijon",
  "Grenoble", "Lille", "Limoges", "Lyon", "Montpellier", "Nancy", "Nantes", "Paris Cité", "Paris-Saclay", "Poitiers",
  "Reims", "Rennes", "Rouen", "Strasbourg", "Toulouse", "Tours", "Autre"];
/* Fiches PDF disponibles sur le site (cours gratuits) */
const FICHES_WEB = new Set(["37-1-1", "38-1-1", "39-1-1", "40-1-1"]);

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_CLE, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
});
// Mesure d'audience (mesure.js) : les appels passent par le client connecté pour rattacher les étapes au compte
window.pkRpc = (fonction, corps) => sb.rpc(fonction, corps).then(() => {}, () => {});
const mesurer = (type, details) => { try { window.pkMesure?.evenement(type, details); } catch { /* rien */ } };

/* ---------------------------------------------------------------- État */
const etat = {
  session: null,
  profil: null,            // { prenom, nom, annee_etudes, faculte }
  finInternat: null,       // fin de l'accès à l'espace internat (offre vendue à part)
  premium: false,
  ues: [],                 // matières (table ue)
  resumes: [],             // cours (liste_cours_questions)
  flashDispo: {},          // "ue-partie-cours" → nombre de flashcards
  suivis: {},              // cle → suivi de la question
  questionsConnues: {},    // cle → question
  annee: Number(localStorage.getItem("coursAnnee") || 0),
  pret: false,
  auth: { vue: "connexion", email: "", prenom: "", annee: "", erreur: "", info: "", enCours: false }
};

function codeParrainEnAttente() {
  try {
    const p = JSON.parse(localStorage.getItem("pk_parrain") || "null");
    return p && Date.now() - p.le < 30 * 864e5 ? p.code : null;   // valable 30 jours
  } catch { return null; }
}

// Arrivée depuis le site : ?inscription=1&email=… ouvre l'inscription ; ?p=CODE garde le code de parrainage
(() => {
  const q = new URLSearchParams(location.search);
  if (q.get("inscription")) etat.auth.vue = "inscription";
  const email = q.get("email");
  if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) etat.auth.email = email.slice(0, 200);
  const code = (q.get("p") || "").toUpperCase();
  if (/^[A-Z0-9]{4,12}$/.test(code)) { try { localStorage.setItem("pk_parrain", JSON.stringify({ code, le: Date.now() })); } catch { /* rien */ } etat.auth.vue = "inscription"; }
  if (q.toString()) history.replaceState(null, "", location.pathname + location.hash);
})();
const enAttente = new Set();
let minuterieEnvoi = null;

/* ---------------------------------------------------------------- Outils */
const $ = (s, r = document) => r.querySelector(s);
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const cleCours = (r) => `${r.ue_id}-${r.partie_ordre}-${r.cours_ordre}`;
// Matière présente seulement côté application web (pas dans la base) : le CSP de 4ᵉ année
const UE_CSP = 900;
const UE_CSP_COURS = 901; // la matière « CSP » de l'onglet Cours (cas d'entraînement)
const UE_SCHEMAS = 29;    // Biodiversité et bioévolution : la matière qui porte les schémas interactifs
const UE_PHARMACOGNOSIE = 25;  // la matière qui porte le TP de reconnaissance des drogues végétales
const UE_VIRTUELLES = [
  { id: UE_CSP, annee: 4, semestre: 1, nom: "CSP · Certificat de synthèse pharmaceutique", icone: "annales", couleur: "#7A5AF8", ordre: 99 },
  { id: UE_CSP_COURS, annee: 4, semestre: 1, nom: "CSP", icone: "annales", couleur: "#7A5AF8", ordre: 99 }
];
const ueParId = (id) => etat.ues.find((u) => u.id === Number(id)) || UE_VIRTUELLES.find((u) => u.id === Number(id));
const teinte = (ue) => (ue?.couleur ? (ue.couleur.startsWith("#") ? ue.couleur : "#" + ue.couleur) : "#0E9F5B");
const initiales = (nom) => nom.split(/[\s,']+/).filter((m) => m.length > 2).slice(0, 2).map((m) => m[0].toUpperCase()).join("") || nom[0];
const numeroAnnee = (t) => { const m = String(t || "").match(/[1-6]/); return m ? Number(m[0]) : 0; };
const semestreEnCours = () => (new Date().getMonth() + 1 >= 9 ? 1 : 2);
const dansJours = (n) => { const d = new Date(); d.setHours(4, 0, 0, 0); d.setDate(d.getDate() + n); return d.toISOString(); };
// ignoree : l'étudiant a demandé à ne plus revoir cette question (elle sort des révisions et de « Mes erreurs »)
const estDue = (s) => s && !s.ignoree && s.niveau >= 0 && s.echeance && new Date(s.echeance) <= new Date();
const enErreur = (s) => !!s?.en_erreur && !s.ignoree;

function toast(texte) {
  const t = $("#toast");
  t.textContent = texte;
  t.classList.add("visible");
  clearTimeout(toast.m);
  toast.m = setTimeout(() => t.classList.remove("visible"), 2600);
}

function traduire(e) {
  const m = String(e?.message || e || "").toLowerCase();
  if (m.includes("banned") || e?.code === "user_banned") return "Ce compte a été désactivé. Écris à contact@pharmakix.fr pour en savoir plus.";
  if (m.includes("invalid login")) return "E-mail ou mot de passe incorrect.";
  if (m.includes("already registered") || m.includes("already been registered")) return "Un compte existe déjà avec cette adresse. Connecte-toi.";
  if (m.includes("password should be") || m.includes("at least")) return "Le mot de passe doit contenir au moins 6 caractères.";
  if (m.includes("expired") || m.includes("invalid") && m.includes("otp") || m.includes("token")) return "Code incorrect ou expiré. Demande un nouveau code.";
  if (m.includes("rate limit") || m.includes("too many") || m.includes("security purposes")) return "Trop de tentatives. Patiente une minute puis réessaie.";
  if (m.includes("email") && m.includes("invalid")) return "Adresse e-mail invalide.";
  if (m.includes("fetch") || m.includes("network")) return "Connexion impossible. Vérifie ta connexion internet.";
  return "Une erreur est survenue. Réessaie dans un instant.";
}

/* Générateur pseudo-aléatoire stable (même défi toute la journée) */
function generateur(texte) {
  let h = 2166136261;
  for (const c of texte) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
}
function melanger(tab, alea = Math.random) {
  const t = [...tab];
  for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(alea() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; }
  return t;
}

const ICONES = {
  accueil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z"/></svg>',
  cours: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9.5L12 5l10 4.5L12 14z"/><path d="M6 11.5v4.5c3.5 2.5 8.5 2.5 12 0v-4.5M22 9.5v5"/></svg>',
  revision: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5h6a4 4 0 014 4v12a3 3 0 00-3-3H2zM22 5h-6a4 4 0 00-4 4v12a3 3 0 013-3h7z"/></svg>',
  quiz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 115 0c0 1.7-2.5 2-2.5 4M12 17h.01"/></svg>',
  annales: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/></svg>',
  messages: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 01-8.5 8.5 9 9 0 01-3.8-.8L3 21l1.9-5.1A8.3 8.3 0 014 11.5 8.4 8.4 0 0112.5 3 8.4 8.4 0 0121 11.5z"/></svg>',
  profil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/></svg>',
  internat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3v5a5 5 0 0010 0V3"/><path d="M4 3h3M13 3h3M11 13v2a5 5 0 005 5 4 4 0 004-4v-2"/><circle cx="20" cy="11" r="2"/></svg>'
};

/* ---------------------------------------------------------------- Données */
// Identifiant d'appareil : un nombre tiré au hasard, gardé dans ce navigateur, qui ne dit rien
// de la personne. Il sert uniquement à ne pas réoffrir l'essai gratuit au même appareil.
function idAppareil() {
  try {
    let v = localStorage.getItem("pk_appareil");
    if (!v) {
      v = crypto?.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2);
      localStorage.setItem("pk_appareil", v);
    }
    return v;
  } catch { return null; }
}

async function chargerDonnees() {
  const uid = etat.session.user.id;
  // Compte gelé pendant que la personne était connectée : on la déconnecte sans attendre
  // l'expiration de son jeton, et l'écran de connexion lui explique pourquoi.
  const { data: desactive } = await sb.rpc("mon_compte_desactive");
  if (desactive) {
    try { sessionStorage.setItem("pk_desactive", "1"); } catch {}
    await sb.auth.signOut();
    return;
  }
  // Essai gratuit : démarré à la première connexion, une seule fois par personne (3 jours, réglé côté Supabase).
  // Refusé si la même adresse (points et +alias mis à part) ou le même appareil en a déjà eu un.
  const essai = await sb.rpc("demarrer_essai", { p_appareil: idAppareil() });
  etat.finEssai = essai.data ? new Date(essai.data) : null;
  // Nouveau compte (créé il y a moins d'une heure) : étape « inscription » du parcours, comptée une fois par compte
  const creeLe = new Date(etat.session.user.created_at || 0);
  if (Date.now() - creeLe < 3600e3) mesurer("inscription", { espace: "site", parrainage: !!codeParrainEnAttente() });
  if (codeParrainEnAttente()) appliquerParrainage().catch(() => {});
  const [profil, premium, ues, resumes, flash, suivis, acces, admin, internat, publication] = await Promise.all([
    sb.from("profils").select("prenom, nom, pseudo, annee_etudes, faculte, emails_ok, notif_rappel, notif_heure, notif_social, ancrage").eq("id", uid).maybeSingle(),
    sb.rpc("est_premium"),
    sb.from("ue").select("*").order("ordre"),
    sb.rpc("liste_cours_questions"),
    sb.rpc("liste_flashcards"),
    chargerTout(() => sb.from("suivi_cours").select("*").eq("user_id", uid)),
    sb.rpc("fin_acces_web"),
    sb.rpc("est_admin"),
    sb.rpc("fin_acces_internat"),
    sb.rpc("peut_publier")
  ]);
  etat.finAcces = acces.data ? new Date(acces.data) : null;
  etat.admin = admin.data === true;
  // Des deux comptes administrateurs, seul le créateur du site publie : le tuteur soumet à relecture.
  etat.peutPublier = publication.data === true;
  // L'internat se vend à part : son accès ne vient pas de Premium et n'y donne pas droit non plus.
  etat.finInternat = internat?.data ? new Date(internat.data) : null;
  // ce navigateur appartient à un compte exclu des statistiques : on ne le compte plus, même déconnecté
  sb.rpc("est_hors_stats").then((r) => { try { if (r.data === true) localStorage.setItem("pk_sans_mesure", "1"); } catch { /* rien */ } });
  etat.profil = profil.data || { prenom: "", nom: "", annee_etudes: "", faculte: "" };
  etat.premium = premium.data === true;
  etat.ues = ues.data || [];
  etat.resumes = resumes.data || [];
  etat.flashDispo = {};
  for (const f of flash.data || []) etat.flashDispo[cleCours(f)] = f.nombre;
  etat.suivis = {};
  for (const s of suivis) etat.suivis[s.cle] = s;
  if (!etat.annee) etat.annee = numeroAnnee(etat.profil.annee_etudes);
  // le compteur de l'onglet Messages, sans bloquer le reste du chargement
  etat.nonLus = 0;
  chargerNonLus().then(majPastilleMessages).catch(() => {});
  // réponses données hors ligne lors d'une visite précédente
  reprendreAttente();
  if (enAttente.size) setTimeout(envoyerSuivi, 1500);
}

/* Lit toutes les lignes d'une requête, par paquets de 1000 */
async function chargerTout(fabrique) {
  const paquet = 1000;
  let debut = 0, tout = [];
  for (;;) {
    const { data, error } = await fabrique().range(debut, debut + paquet - 1);
    if (error) throw error;
    tout = tout.concat(data || []);
    if (!data || data.length < paquet) return tout;
    debut += paquet;
  }
}

// Les trois niveaux de difficulté, partagés par la page d'un cours et par la série sur mesure
const NIVEAUX = [["1", "Niveau 1", "Les bases : définitions et notions à connaître par cœur"], ["2", "Niveau 2", "Comprendre : mécanismes, liens entre les notions, applications"], ["3", "Niveau 3", "Niveau examen : détails fins, pièges, cas et QRM exigeants"], ["tous", "Tout mélangé", "Les trois niveaux mélangés, comme à l'examen"]];
const COLONNES_Q = "id,ue_id,cours,cours_ordre,partie_ordre,type,enonce,reponses,bonnes,explication,explications,difficulte,premium,cle";
const cacheQuestions = {};
async function questionsDuCours(ue, partie, cours) {
  const k = `${ue}-${partie}-${cours}`;
  if (!cacheQuestions[k]) {
    let qs = null;
    if (!horsLigne.demarreHorsLigne && navigator.onLine) {
      try {
        qs = await chargerTout(() => sb.from("questions_cours").select(COLONNES_Q)
          .eq("ue_id", ue).eq("partie_ordre", partie).eq("cours_ordre", cours).order("id"));
        garderQuestions(k, qs);
      } catch (e) { if (!estReseauKo(e)) throw e; }
    }
    if (!qs) qs = await questionsHorsLigne(k);
    if (!qs) { toast("Ce cours n'est pas encore disponible hors ligne."); throw new Error("hors ligne"); }
    qs.forEach((q) => (etat.questionsConnues[q.cle] = q));
    cacheQuestions[k] = qs;
  }
  return cacheQuestions[k];
}
async function questionsParCles(cles) {
  const manque = cles.filter((c) => !etat.questionsConnues[c]);
  for (let i = 0; i < manque.length && navigator.onLine && !horsLigne.demarreHorsLigne; i += 100) {
    const { data } = await sb.from("questions_cours").select(COLONNES_Q).in("cle", manque.slice(i, i + 100));
    (data || []).forEach((q) => (etat.questionsConnues[q.cle] = q));
  }
  // hors ligne : on cherche dans les cours gardés sur l'appareil
  const encore = cles.filter((c) => !etat.questionsConnues[c]);
  const coursManquants = new Set(encore.map((c) => etat.suivis[c] && cleCours(etat.suivis[c])).filter(Boolean));
  for (const k of coursManquants) (await questionsHorsLigne(k) || []).forEach((q) => (etat.questionsConnues[q.cle] ||= q));
  return cles.map((c) => etat.questionsConnues[c]).filter(Boolean);
}

/* ---------------------------------------------------------------- Ancrages : réglages de l'étudiant */
const PRESETS_DELAIS = {
  serre: { nom: "Rapproché", jours: [1, 2, 4, 8, 15] },
  standard: { nom: "Standard", jours: DELAIS },
  espace: { nom: "Espacé", jours: [2, 5, 12, 25, 45] }
};
const REGLAGES_DEFAUT = { max: 10, delais: DELAIS, pause: null };   // max : nouveaux ancrages par jour (0 = sans limite)
function lireReglagesAncrage() {
  let r = etat.profil?.ancrage;
  if (!r) { try { r = JSON.parse(localStorage.getItem("pk_ancrage") || "null"); } catch { r = null; } }
  r = r && typeof r === "object" ? r : {};
  const jours = Array.isArray(r.delais) ? r.delais.map(Number).filter((n) => n >= 1 && n <= 365).slice(0, 8) : [];
  return {
    max: Number.isInteger(r.max) && r.max >= 0 && r.max <= 200 ? r.max : REGLAGES_DEFAUT.max,
    delais: jours.length ? jours : DELAIS,
    pause: r.pause && r.pause.debut ? { debut: r.pause.debut, fin: r.pause.fin || null } : null
  };
}
const delaisAncrage = () => lireReglagesAncrage().delais;
async function enregistrerReglagesAncrage(r) {
  etat.profil = etat.profil || {};
  etat.profil.ancrage = r;
  try { localStorage.setItem("pk_ancrage", JSON.stringify(r)); } catch { /* rien */ }
  if (etat.session) {
    const { error } = await sb.from("profils").update({ ancrage: r }).eq("id", etat.session.user.id);
    if (error) return false;
  }
  return true;
}
const enPause = () => { const p = lireReglagesAncrage().pause; return !!p && (!p.fin || new Date(p.fin) > new Date()); };

/* Fin de pause : on décale les échéances de la durée de la pause pour ne pas retrouver une avalanche */
async function reprendreAncrages() {
  const r = lireReglagesAncrage();
  if (!r.pause) return;
  const fin = r.pause.fin && new Date(r.pause.fin) < new Date() ? new Date(r.pause.fin) : new Date();
  const decalage = Math.max(0, fin - new Date(r.pause.debut));
  if (decalage > 0) {
    for (const s of Object.values(etat.suivis)) {
      if (s.niveau >= 0 && s.echeance) { s.echeance = new Date(new Date(s.echeance).getTime() + decalage).toISOString(); enAttente.add(s.cle); }
    }
    persisterAttente();
    envoyerSuivi();
  }
  await enregistrerReglagesAncrage({ ...r, pause: null });
}

/* Ancrages du jour : toutes les révisions déjà en cours + les nouveaux, les plus ratés d'abord (0, puis 0,2, puis 0,5), dans la limite du jour */
function ancragesDuJour() {
  const r = lireReglagesAncrage();
  if (r.pause && (!r.pause.fin || new Date(r.pause.fin) > new Date())) return [];
  const dues = Object.values(etat.suivis).filter(estDue);
  const revisions = dues.filter((s) => s.niveau > 0);
  const nouveaux = dues.filter((s) => s.niveau === 0);
  const aujourdhui = new Date().toLocaleDateString("sv-SE");
  let jour;
  try { jour = JSON.parse(localStorage.getItem("pk_anc_jour") || "null"); } catch { jour = null; }
  if (!jour || jour.date !== aujourdhui) jour = { date: aujourdhui, cles: [] };
  const admis = new Set(jour.cles);
  const restant = r.max === 0 ? Infinity : Math.max(0, r.max - admis.size);
  const file = nouveaux.filter((s) => !admis.has(s.cle))
    .sort((a, b) => (a.points ?? 0) - (b.points ?? 0) || new Date(a.echeance) - new Date(b.echeance));
  const ajoutes = file.slice(0, restant);
  if (ajoutes.length) {
    ajoutes.forEach((s) => admis.add(s.cle));
    try { localStorage.setItem("pk_anc_jour", JSON.stringify({ date: aujourdhui, cles: [...admis] })); } catch { /* rien */ }
  }
  const retenus = nouveaux.filter((s) => admis.has(s.cle));
  return [...revisions, ...retenus];
}
const ancragesEnAttente = () => Object.values(etat.suivis).filter((s) => estDue(s) && s.niveau === 0).length - ancragesDuJour().filter((s) => s.niveau === 0).length;

/* ---------------------------------------------------------------- Suivi (révision espacée) */
function noter(q, juste, points) {
  const maintenant = new Date().toISOString();
  const s = etat.suivis[q.cle] || {
    cle: q.cle, question_id: q.id, ue_id: q.ue_id, partie_ordre: q.partie_ordre, cours_ordre: q.cours_ordre,
    tentatives: 0, reussites: 0, derniere_correcte: false, niveau: -1, echeance: null, de_suite: 0, en_erreur: false
  };
  s.question_id = q.id;
  s.tentatives += 1;
  if (juste) s.reussites += 1;
  s.derniere_correcte = juste;
  s.maj = maintenant;
  if (juste) {
    if (s.en_erreur) { s.de_suite += 1; if (s.de_suite >= OBJECTIF_ERREURS) { s.en_erreur = false; s.de_suite = 0; } }
    if (estDue(s)) {
      s.niveau += 1;
      if (s.niveau >= delaisAncrage().length) { s.niveau = -1; s.echeance = null; } else s.echeance = dansJours(delaisAncrage()[s.niveau]);
    }
  } else {
    s.en_erreur = true; s.de_suite = 0; s.niveau = 0; s.echeance = dansJours(delaisAncrage()[0]); s.points = Number.isFinite(points) ? points : 0;
  }
  etat.suivis[q.cle] = s;
  etat.questionsConnues[q.cle] = q;
  enAttente.add(q.cle);
  persisterAttente();
  clearTimeout(minuterieEnvoi);
  minuterieEnvoi = setTimeout(envoyerSuivi, 2500);
}

async function envoyerSuivi() {
  if (!enAttente.size || !etat.session) return;
  if (horsLigne.demarreHorsLigne || !navigator.onLine) { persisterAttente(); return; }
  const cles = [...enAttente];
  enAttente.clear();
  const lignes = cles.map((c) => { const { user_id, ...s } = etat.suivis[c]; return { ...s, user_id: etat.session.user.id }; });
  const { error } = await sb.from("suivi_cours").upsert(lignes, { onConflict: "user_id,cle" });
  if (error) cles.forEach((c) => enAttente.add(c));
  videAttenteSiEnvoye();
}
window.addEventListener("pagehide", envoyerSuivi);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && etat.pret) sauverCopieCompte(); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") envoyerSuivi(); });

const nombreDues = () => ancragesDuJour().length;
const nombreErreurs = () => Object.values(etat.suivis).filter(enErreur).length;
function bilanCours(r) {
  const lignes = Object.values(etat.suivis).filter((s) => s.ue_id === r.ue_id && s.partie_ordre === r.partie_ordre && s.cours_ordre === r.cours_ordre);
  const total = r.nb_qcm + r.nb_qrm;
  const faites = lignes.length;
  const justes = lignes.filter((s) => s.derniere_correcte).length;
  return { total, faites, justes, pct: total ? Math.round((faites / total) * 100) : 0 };
}

/* ---------------------------------------------------------------- Rendu principal */


/* ---------------------------------------------------------------- Connexion */
function vueAuth() {
  const a = etat.auth;
  const msg = (a.erreur ? `<div class="message erreur">${esc(a.erreur)}</div>` : "") + (a.info ? `<div class="message info">${esc(a.info)}</div>` : "");
  let corps = "";
  if (a.vue === "connexion" || a.vue === "inscription") {
    const inscr = a.vue === "inscription";
    corps = `
      <h2>${inscr ? "Crée ton compte" : "Bon retour !"}</h2>
      <p class="sous">${inscr ? "3 jours de Premium offerts, sans carte bancaire." : "Connecte-toi pour retrouver tes révisions."}</p>
      <p class="sous sous-annales">📝 Avant le partiel, entraîne-toi sur les annales corrigées de toutes les années.</p>
      ${inscr && codeParrainEnAttente() ? `<div class="message info">Tu as été invité par un ami : 5 € de réduction sur ton premier achat Premium.</div>` : ""}
      <div class="onglets-auth"><button type="button" data-vue="connexion" class="${!inscr ? "actif" : ""}">Connexion</button>
        <button type="button" data-vue="inscription" class="${inscr ? "actif" : ""}">Inscription</button></div>
      ${msg}
      <form id="form-auth" novalidate>
        ${inscr ? `<div class="champ"><label for="prenom">Prénom</label><input id="prenom" autocomplete="given-name" required value="${esc(a.prenom)}"></div>
        <div class="champ"><label>Année d'études</label>
          <div class="grille-annees" id="insc-annee">${ANNEES.map((an) => `<button type="button" data-v="${esc(an)}" class="${an === a.annee ? "actif" : ""}">
            ${numeroAnnee(an) ? `<b>${numeroAnnee(an)}<sup>e</sup></b><small>année</small>` : `<b class="mot">${esc(an)}</b>`}</button>`).join("")}</div></div>` : ""}
        <div class="champ"><label for="email">Adresse e-mail</label><input id="email" type="email" autocomplete="email" required value="${esc(a.email)}"></div>
        <div class="champ"><label for="mdp">Mot de passe</label><input id="mdp" type="password" autocomplete="${inscr ? "new-password" : "current-password"}" required minlength="6"></div>
        <button class="bouton" ${a.enCours ? "disabled" : ""}>${a.enCours ? "Un instant…" : inscr ? "Créer mon compte" : "Se connecter"}</button>
      </form>
      ${!inscr ? `<div class="ligne-liens"><button class="lien-bouton" data-vue="oubli" type="button">Mot de passe oublié ?</button></div>` : ""}`;
  } else if (a.vue === "code") {
    corps = `<h2>Vérifie tes e-mails</h2>
      <p class="sous">Entre le code à ${LONGUEUR_CODE} chiffres envoyé à <b>${esc(a.email)}</b>.</p>${msg}
      <form id="form-code"><div class="champ"><input id="code" class="code-input" inputmode="numeric" autocomplete="one-time-code" maxlength="${LONGUEUR_CODE}" required></div>
        <button class="bouton" ${a.enCours ? "disabled" : ""}>${a.enCours ? "Vérification…" : "Valider"}</button></form>
      <div class="ligne-liens"><button class="lien-bouton" id="renvoyer" type="button">Renvoyer le code</button>
        <button class="lien-bouton" data-vue="connexion" type="button">Changer d'adresse</button></div>`;
  } else if (a.vue === "oubli") {
    corps = `<h2>Mot de passe oublié</h2><p class="sous">On t'envoie un code pour choisir un nouveau mot de passe.</p>${msg}
      <form id="form-oubli"><div class="champ"><label for="email">Adresse e-mail</label><input id="email" type="email" required value="${esc(a.email)}"></div>
        <button class="bouton" ${a.enCours ? "disabled" : ""}>Recevoir un code</button></form>
      <div class="ligne-liens"><button class="lien-bouton" data-vue="connexion" type="button">Retour à la connexion</button></div>`;
  } else if (a.vue === "nouveau") {
    corps = `<h2>Nouveau mot de passe</h2><p class="sous">Code envoyé à <b>${esc(a.email)}</b>.</p>${msg}
      <form id="form-nouveau"><div class="champ"><label for="code">Code reçu</label><input id="code" class="code-input" inputmode="numeric" maxlength="${LONGUEUR_CODE}" required></div>
        <div class="champ"><label for="mdp">Nouveau mot de passe</label><input id="mdp" type="password" autocomplete="new-password" minlength="6" required></div>
        <button class="bouton" ${a.enCours ? "disabled" : ""}>Enregistrer et me connecter</button></form>
      <div class="ligne-liens"><button class="lien-bouton" data-vue="connexion" type="button">Retour à la connexion</button></div>`;
  }
  return `<div class="auth">
    <section class="auth-vitrine"><div class="logo"><img src="../logo.svg" alt="">PharmaKix</div>
      <div><h1>Révise ta pharma avec de vrais cours de fac.</h1>
        <ul><li>Des QCM et QRM corrigés et expliqués, cours par cours</li><li>« Mes erreurs » et révision espacée automatique</li>
          <li>Défi du jour, flashcards et fiches de cours</li><li>Ta progression gardée d'un appareil à l'autre</li></ul></div>
      <small>© PharmaKix · <a href="../" style="color:inherit">Retour au site</a></small></section>
    <section class="auth-panneau"><div class="auth-carte"><div class="logo-mobile"><img src="../logo.svg" alt="">PharmaKix</div>${corps}</div></section></div>`;
}

function majAuth(changements) { Object.assign(etat.auth, changements); rendre(); }

function brancherAuth() {
  document.querySelectorAll("[data-vue]").forEach((b) => b.addEventListener("click", () => majAuth({ vue: b.dataset.vue, erreur: "", info: "" })));
  const a = etat.auth;
  const email = () => $("#email").value.trim().toLowerCase();
  // Année d'études : obligatoire à l'inscription, gardée si l'adresse doit être confirmée par code
  $("#insc-annee")?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-v]");
    if (!b) return;
    a.annee = b.dataset.v;
    $("#insc-annee").querySelectorAll("[data-v]").forEach((x) => x.classList.toggle("actif", x === b));
    if (a.erreur) majAuth({ erreur: "" });
  });

  $("#form-auth")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const mdp = $("#mdp").value;
    const adresse = email();
    const prenom = $("#prenom")?.value.trim() || "";
    if (!adresse || !mdp) return majAuth({ erreur: "Remplis tous les champs.", email: adresse, prenom });
    if (a.vue === "inscription" && !prenom) return majAuth({ erreur: "Indique ton prénom.", email: adresse });
    if (a.vue === "inscription" && !a.annee) return majAuth({ erreur: "Choisis ton année d'études.", email: adresse, prenom });
    majAuth({ enCours: true, erreur: "", info: "", email: adresse, prenom });
    if (a.vue === "inscription") {
      garderAnneeInscription(a.annee);
      const { data, error } = await sb.auth.signUp({ email: adresse, password: mdp });
      if (error) return majAuth({ enCours: false, erreur: traduire(error) });
      if (!data.session) return majAuth({ enCours: false, vue: "code" });
      await enregistrerPrenom(prenom);
      majAuth({ enCours: false });
    } else {
      const { error } = await sb.auth.signInWithPassword({ email: adresse, password: mdp });
      if (error) {
        if (String(error.message).toLowerCase().includes("not confirmed")) {
          await sb.auth.resend({ type: "signup", email: adresse });
          return majAuth({ enCours: false, vue: "code", info: "Ton adresse n'est pas encore confirmée. On vient de t'envoyer un nouveau code." });
        }
        return majAuth({ enCours: false, erreur: traduire(error) });
      }
      etat.auth.enCours = false;
    }
  });

  $("#form-code")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = $("#code").value.trim();
    majAuth({ enCours: true, erreur: "", info: "" });
    const { error } = await sb.auth.verifyOtp({ email: a.email, token: code, type: "signup" });
    if (error) return majAuth({ enCours: false, erreur: traduire(error) });
    if (a.prenom || anneeInscriptionGardee()) await enregistrerPrenom(a.prenom || etat.profil?.prenom || "");
    etat.auth.enCours = false;
  });
  $("#renvoyer")?.addEventListener("click", async () => {
    const { error } = await sb.auth.resend({ type: "signup", email: a.email });
    majAuth(error ? { erreur: traduire(error) } : { info: "Nouveau code envoyé.", erreur: "" });
  });

  $("#form-oubli")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const adresse = email();
    majAuth({ enCours: true, email: adresse, erreur: "" });
    const { error } = await sb.auth.resetPasswordForEmail(adresse);
    if (error) return majAuth({ enCours: false, erreur: traduire(error) });
    majAuth({ enCours: false, vue: "nouveau", info: "" });
  });
  $("#form-nouveau")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = $("#code").value.trim(), mdp = $("#mdp").value;
    if (mdp.length < 6) return majAuth({ erreur: "Le mot de passe doit contenir au moins 6 caractères." });
    majAuth({ enCours: true, erreur: "" });
    const { error } = await sb.auth.verifyOtp({ email: a.email, token: code, type: "recovery" });
    if (error) return majAuth({ enCours: false, erreur: traduire(error) });
    const r = await sb.auth.updateUser({ password: mdp });
    if (r.error) return majAuth({ enCours: false, erreur: traduire(r.error) });
    etat.auth.enCours = false;
    toast("Mot de passe modifié.");
  });
}

/* Année choisie à l'inscription : gardée le temps de la confirmation par code e-mail */
const CLE_ANNEE_INSCRIPTION = "pk_annee_inscription";
function garderAnneeInscription(annee) { try { if (annee) localStorage.setItem(CLE_ANNEE_INSCRIPTION, annee); } catch { /* rien */ } }
function anneeInscriptionGardee() { try { return localStorage.getItem(CLE_ANNEE_INSCRIPTION) || ""; } catch { return ""; } }
function oublierAnneeInscription() { try { localStorage.removeItem(CLE_ANNEE_INSCRIPTION); } catch { /* rien */ } }

async function enregistrerPrenom(prenom) {
  const { data } = await sb.auth.getUser();
  if (!data?.user) return;
  const champs = { prenom };
  const annee = etat.auth.annee || anneeInscriptionGardee();
  if (annee && ANNEES.includes(annee)) champs.annee_etudes = annee;
  await sb.from("profils").update(champs).eq("id", data.user.id);
  if (champs.annee_etudes) {
    etat.profil = { ...(etat.profil || {}), annee_etudes: champs.annee_etudes };
    etat.annee = numeroAnnee(champs.annee_etudes);
    try { localStorage.setItem("coursAnnee", etat.annee); } catch { /* rien */ }
    oublierAnneeInscription();
  }
}

/* ---------------------------------------------------------------- Choix des études */
function vueChoixEtudes() {
  const p = etat.profil;
  return `<div class="auth"><section class="auth-vitrine"><div class="logo"><img src="../logo.svg" alt="">PharmaKix</div>
    <div><h1>Plus qu'une étape.</h1><ul><li>On t'affiche les matières de ton année</li><li>Le défi du jour suit ton semestre</li><li>Tu es classé(e) avec ta promo</li></ul></div><small></small></section>
    <section class="auth-panneau"><div class="auth-carte large"><div class="logo-mobile"><img src="../logo.svg" alt="">PharmaKix</div>
      <h2>${p.prenom ? "Bienvenue " + esc(p.prenom) + " !" : "Bienvenue !"}</h2><p class="sous">Dis-nous où tu en es pour personnaliser ton espace.</p>
      <div id="ce-etudes">${selecteurEtudes(p.annee_etudes, p.faculte)}</div>
      <div id="msg-etudes"></div><button class="bouton" id="valider-etudes" style="margin-top:16px">Continuer</button></div></section></div>`;
}
function brancherChoixEtudes() {
  const valeurs = { annee: etat.profil.annee_etudes || "", faculte: etat.profil.faculte || "" };
  brancherSelecteurEtudes($("#ce-etudes"), valeurs);
  $("#valider-etudes").addEventListener("click", async () => {
    if (!valeurs.annee || !valeurs.faculte) { $("#msg-etudes").innerHTML = '<div class="message erreur" style="margin-top:12px">Choisis ton année et ta faculté.</div>'; return; }
    await sb.from("profils").update({ annee_etudes: valeurs.annee, faculte: valeurs.faculte }).eq("id", etat.session.user.id);
    etat.profil.annee_etudes = valeurs.annee; etat.profil.faculte = valeurs.faculte;
    etat.annee = numeroAnnee(valeurs.annee); localStorage.setItem("coursAnnee", etat.annee);
    rendre();
  });
}

function uesDeLAnnee(annee, semestre) {
  const avecCours = new Set(etat.resumes.map((r) => r.ue_id));
  return etat.ues.filter((u) => avecCours.has(u.id) && (!annee || u.annee === annee) && (!semestre || u.semestre === semestre));
}
function carteMatiere(u) {
  if (u.id === UE_CSP_COURS) return `<a class="carte" href="#/cours/${u.id}" style="--teinte:${teinte(u)}"><div class="ligne">
    <div class="icone-matiere" style="background:${teinte(u)}">CSP</div>
    <div><h3>${esc(u.nom)}</h3><p>7 chapitres · 50 cas cliniques</p></div></div><div class="barre-prog"><span style="width:0%;background:${teinte(u)}"></span></div></a>`;
  const cours = etat.resumes.filter((r) => r.ue_id === u.id);
  const total = cours.reduce((s, r) => s + r.nb_qcm + r.nb_qrm, 0);
  const faites = Object.values(etat.suivis).filter((s) => s.ue_id === u.id).length;
  const pct = total ? Math.min(100, Math.round((faites / total) * 100)) : 0;
  return `<a class="carte" href="#/cours/${u.id}" style="--teinte:${teinte(u)}"><div class="ligne">
    <div class="icone-matiere" style="background:${teinte(u)}">${esc(initiales(u.nom))}</div>
    <div><h3>${esc(u.nom)}</h3><p>${cours.length} cours · ${total} questions</p></div></div>
    <div class="barre-prog"><span style="width:${pct}%;background:${teinte(u)}"></span></div></a>`;
}

async function lancerDefi() {
  const annee = etat.annee, sem = semestreEnCours();
  const accessibles = (s) => {
    const ues = new Set(etat.ues.filter((u) => (!annee || u.annee === annee) && (!s || u.semestre === s)).map((u) => u.id));
    return etat.resumes.filter((r) => ues.has(r.ue_id) && (etat.premium || !r.premium));
  };
  let cours = accessibles(sem);
  if (!cours.length) cours = accessibles(null);
  if (!cours.length) cours = etat.resumes.filter((r) => etat.premium || !r.premium);
  if (!cours.length) return toast("Aucune question disponible pour l'instant.");
  const jour = new Date().toISOString().slice(0, 10);
  const alea = generateur(`defi-cours-${annee}-${sem}-${etat.premium}-${jour}`);
  const melanges = melanger([...cours].sort((a, b) => cleCours(a).localeCompare(cleCours(b))), alea);
  const choisis = [];
  for (const r of melanges) if (choisis.length < 5 && !choisis.some((c) => c.ue_id === r.ue_id)) choisis.push(r);
  for (const r of melanges) if (choisis.length < 5 && !choisis.includes(r)) choisis.push(r);
  toast("Préparation du défi…");
  const questions = [];
  for (const r of choisis) {
    const qs = (await questionsDuCours(r.ue_id, r.partie_ordre, r.cours_ordre)).slice().sort((a, b) => a.cle.localeCompare(b.cle));
    if (qs.length) questions.push(qs[Math.floor(alea() * qs.length)]);
  }
  lancerSerie({ titre: "Défi du jour", questions, couleur: "#0E9F5B", melanger: false,
    fin: (justes, total) => { if (justes === total) localStorage.setItem("defiFait", new Date().toDateString()); } });
}

/* ---------------------------------------------------------------- Cours */

/* vueMatiere : voir annales.js (page de la matière en parcours) */

async function vuePageCours(zone, ueId, partie, coursOrdre) {
  const u = ueParId(ueId);
  const r = etat.resumes.find((x) => x.ue_id === ueId && x.partie_ordre === partie && x.cours_ordre === coursOrdre);
  if (!u || !r) { zone.innerHTML = '<div class="vide">Cours introuvable.</div>'; return; }
  const t = teinte(u);
  const verrou = r.premium && !etat.premium;
  const b = bilanCours(r);
  const k = cleCours(r);
  const nbFlash = etat.flashDispo[k] || 0;
  const fiche = FICHES_WEB.has(k);
  const lignes = Object.values(etat.suivis).filter((s) => s.ue_id === ueId && s.partie_ordre === partie && s.cours_ordre === coursOrdre);
  const nbErreurs = lignes.filter(enErreur).length;
  const nbJamais = Math.max(0, b.total - b.faites);
  const reussite = b.faites ? Math.round((b.justes / b.faites) * 100) : 0;
  // Réglages retenus d'une visite à l'autre
  const reglage = { nb: 10, type: "tous", ordre: "priorite", niv: "tous", ...JSON.parse(localStorage.getItem("reglageSerie") || "{}") };
  // Questions du cours, chargées une fois pour compter les niveaux (le cache évite un second téléchargement)
  let qsCours = null;
  const okNiv = (q, niv = reglage.niv) => niv === "tous" || String(q.difficulte || 2) === niv;
  const okType = (q, type = reglage.type) => type === "tous" || q.type === type;
  const nbDispo = (type, niv = reglage.niv) => qsCours ? qsCours.filter((q) => okType(q, type) && okNiv(q, niv)).length
    : niv !== "tous" ? 0 : (type === "qcm" ? r.nb_qcm : type === "qrm" ? r.nb_qrm : b.total);

  const outil = (actif, attrs, ic, titre, detail) => actif
    ? `<${attrs.startsWith("href") ? "a" : "button"} class="outil-carte" ${attrs}><span class="outil-ic" style="--c:${t}">${ic}</span><span><b>${titre}</b><small>${detail}</small></span><span class="fleche">›</span></${attrs.startsWith("href") ? "a" : "button"}>`
    : `<div class="outil-carte bientot"><span class="outil-ic">${ic}</span><span><b>${titre}</b><small>${detail}</small></span><span class="tag-bientot">Bientôt</span></div>`;

  zone.innerHTML = `<a class="retour" href="#/cours/${ueId}">‹ ${esc(u.nom)}</a>
    <div class="cours-tete" style="--c:${t}"><span class="cours-num">${r.cours_ordre}</span><div>
      <div class="sur" style="color:${t}">${esc(r.partie || u.nom)} · cours ${r.cours_ordre}</div><h1>${esc(r.cours)}</h1>
      <div class="meta"><span>${b.total} questions</span><span>${r.nb_qcm} QCM</span><span>${r.nb_qrm} QRM</span>${r.premium ? "" : '<span class="gratuit">Gratuit</span>'}</div></div></div>
    <div class="carte lanceur" style="--c:${t}">
      <div class="lanceur-bilan">
        <div class="anneau" style="--p:${b.pct}"><div><b>${b.pct} %</b><small>du cours fait</small></div></div>
        <ul class="mini-stats">
          <li><span class="pt" style="background:#34C759"></span><b>${reussite} %</b> de réussite</li>
          <li><span class="pt" style="background:#FF3B30"></span><b>${nbErreurs}</b> erreur${nbErreurs > 1 ? "s" : ""} à reprendre</li>
          <li><span class="pt" style="background:var(--trait)"></span><b>${nbJamais}</b> jamais faite${nbJamais > 1 ? "s" : ""}</li>
        </ul>
      </div>
      ${verrou ? `<div class="lanceur-reglages verrouille"><span class="gros-cadenas">🔒</span><h3>Cours Premium</h3>
          <p class="gris">Le premier cours de chaque matière est gratuit. Premium débloque tous les autres.</p>
          <button class="bouton" id="pw" style="background:${t}">Découvrir Premium</button></div>`
      : `<div class="lanceur-reglages">
          <div class="reglage"><span class="reglage-titre">Niveau de difficulté</span>
            <div class="choix-pilules" id="r-niv">${NIVEAUX.map(([v, n]) => `<button data-v="${v}" class="${reglage.niv === v ? "actif" : ""}">${n}<span class="nb-niv" data-n="${v}"></span></button>`).join("")}</div>
            <small class="aide-reglage" id="aide-niv"></small></div>
          <div class="reglage"><span class="reglage-titre">Nombre de questions</span>
            <div class="choix-pilules" id="r-nb">${[[10, "10"], [20, "20"], [0, `Toutes · ${b.total}`]].map(([v, n]) => `<button data-v="${v}" class="${reglage.nb === v ? "actif" : ""}">${n}</button>`).join("")}</div></div>
          <div class="reglage"><span class="reglage-titre">Type de questions</span>
            <div class="choix-pilules" id="r-type">${[["tous", "Toutes"], ["qcm", `QCM · ${r.nb_qcm}`], ["qrm", `QRM · ${r.nb_qrm}`]].map(([v, n]) => `<button data-v="${v}" class="${reglage.type === v ? "actif" : ""}" ${nbDispo(v) ? "" : "disabled"}>${n}</button>`).join("")}</div>
            <small class="aide-reglage" id="aide-type"></small></div>
          <div class="reglage"><span class="reglage-titre">Ordre</span>
            <div class="choix-pilules" id="r-ordre">${[["priorite", "Nouvelles et ratées d'abord"], ["hasard", "Au hasard"]].map(([v, n]) => `<button data-v="${v}" class="${reglage.ordre === v ? "actif" : ""}">${n}</button>`).join("")}</div></div>
          <button class="bouton gros" id="go" style="background:${t}"></button>
        </div>`}
    </div>
    ${!verrou ? `<div class="raccourcis"><button class="raccourci" id="go-choix"><span>☑️</span>Mélanger avec d'autres cours ou toute la section</button></div>` : ""}
    ${!verrou && (nbErreurs || (nbJamais && b.faites)) ? `<div class="raccourcis">
      ${nbErreurs ? `<button class="raccourci" id="go-err"><span>↩︎</span>Refaire mes ${nbErreurs} erreur${nbErreurs > 1 ? "s" : ""}</button>` : ""}
      ${nbJamais && b.faites ? `<button class="raccourci" id="go-new"><span>✦</span>Les ${nbJamais} jamais faite${nbJamais > 1 ? "s" : ""}</button>` : ""}</div>` : ""}
    <h2 class="section-titre" style="--c:var(--accent-txt)"><span>🧰</span>Pour réviser ce cours</h2>
    <div class="outils-grille">
      ${verrou ? `<button class="outil-carte" id="fiche-pw" type="button"><span class="outil-ic">📄</span><span><b>Fiche du cours</b><small>L'essentiel du cours, en PDF</small></span><span class="tag-verrou">🔒 Premium</span></button>`
        : fiche ? outil(true, `href="fiches/fiche-${k}.pdf" target="_blank" rel="noopener"`, "📄", "Fiche du cours", "L'essentiel du cours, en PDF")
        : `<div id="fiche-stockage">${outil(false, "", "📄", "Fiche du cours", "L'essentiel du cours, en PDF")}</div>`}
      ${outil(nbFlash > 0, 'id="flash" type="button"', "🃏", "Flashcards", nbFlash ? `${nbFlash} notions clés à mémoriser` : "Les notions clés à mémoriser")}
    </div>`;

  const majBouton = () => {
    const nb = reglage.nb, dispo = nbDispo(reglage.type);
    const n = nb ? Math.min(nb, dispo) : dispo;
    $("#go").textContent = `Commencer · ${n} question${n > 1 ? "s" : ""}`;
    $("#aide-niv").textContent = NIVEAUX.find((x) => x[0] === reglage.niv)[2];
    $("#go").disabled = !n;
    $("#aide-type").textContent = reglage.type === "qrm" ? "QRM : plusieurs bonnes réponses possibles." : reglage.type === "qcm" ? "QCM : une seule bonne réponse." : "Un mélange de QCM et de QRM, comme à l'examen.";
  };
  const pilules = (id, cle, conv = (x) => x) => zone.querySelectorAll(`#${id} button`).forEach((btn) => btn.addEventListener("click", () => {
    reglage[cle] = conv(btn.dataset.v);
    localStorage.setItem("reglageSerie", JSON.stringify(reglage));
    zone.querySelectorAll(`#${id} button`).forEach((x) => x.classList.toggle("actif", x === btn));
    majBouton();
  }));
  const rang = (q) => { const s = etat.suivis[q.cle]; return !s ? 0 : !s.derniere_correcte && !s.ignoree ? 1 : 2; };
  const lancer = async (filtre, nb, titre) => {
    let qs = (await questionsDuCours(ueId, partie, coursOrdre)).filter(filtre);
    if (!qs.length) return toast("Aucune question à proposer.");
    qs = melanger(qs);
    if (reglage.ordre === "priorite") qs.sort((a, c) => rang(a) - rang(c));
    lancerSerie({ titre: titre || r.cours, questions: nb ? qs.slice(0, nb) : qs, couleur: t, nomCours: r.cours, melanger: false });
  };
  if (!verrou) {
    if (!nbDispo(reglage.type)) reglage.type = "tous";
    pilules("r-nb", "nb", Number); pilules("r-type", "type"); pilules("r-ordre", "ordre"); pilules("r-niv", "niv");
    majBouton();
    questionsDuCours(ueId, partie, coursOrdre).then((qs) => {
      qsCours = qs;
      for (const [v] of NIVEAUX) { const el = zone.querySelector(`[data-n="${v}"]`); if (el) el.textContent = ` · ${qs.filter((q) => okType(q, "tous") && okNiv(q, v)).length}`; }
      majBouton();
    }).catch(() => {});
    $("#go").addEventListener("click", () => lancer((q) => okType(q) && okNiv(q), reglage.nb, reglage.niv === "tous" ? "" : `${r.cours} · niveau ${reglage.niv}`));
    $("#go-choix")?.addEventListener("click", () => ouvrirSelecteurCours(ueId, [`${partie}-${coursOrdre}`]));
    $("#go-err")?.addEventListener("click", () => lancer((q) => enErreur(etat.suivis[q.cle]), 0, "Mes erreurs du cours"));
    $("#go-new")?.addEventListener("click", () => lancer((q) => !etat.suivis[q.cle], 0, "Questions jamais faites"));
  }
  $("#pw")?.addEventListener("click", () => paywall("Ce cours"));
  $("#fiche-pw")?.addEventListener("click", () => paywall("La fiche de ce cours"));
  // Fiches rangées dans le stockage Supabase (dossier privé « fiches ») : lien temporaire d'une heure
  // La première fiche de chaque matière est libre ; les autres suivent le verrou du cours.
  if (!fiche && !verrou) {
    sb.storage.from("fiches").createSignedUrl(`fiche-${k}.pdf`, 3600).then(({ data }) => {
      if (!data?.signedUrl || !$("#fiche-stockage")) return;
      $("#fiche-stockage").innerHTML = outil(true, `href="${data.signedUrl}" target="_blank" rel="noopener"`, "📄", "Fiche du cours", "L'essentiel du cours, en PDF");
    }).catch(() => {});
  }
  $("#flash")?.addEventListener("click", () => {
    if (r.premium && !etat.premium) return paywall("Les flashcards de ce cours");
    ouvrirFlashcards(r, t);
  });
}

/* ---------------------------------------------------------------- Révision */

async function vueErreurs(zone) {
  const erreurs = Object.values(etat.suivis).filter(enErreur);
  const parUe = {};
  erreurs.forEach((s) => (parUe[s.ue_id] = (parUe[s.ue_id] || 0) + 1));
  zone.innerHTML = `<a class="retour" href="#/revision">‹ Révision</a>
    <div class="entete-page"><div class="sur" style="color:var(--rouge)">Mes erreurs</div><h1>${erreurs.length} question${erreurs.length > 1 ? "s" : ""} à corriger</h1>
      <p>Réussis une question 2 fois d'affilée pour la sortir de la liste.</p></div>
    ${erreurs.length ? `<button class="bouton" id="tout" style="max-width:320px">Refaire toutes mes erreurs</button>
      <div class="titre-section">Par matière</div><div class="grille">${Object.entries(parUe).map(([id, n]) => {
        const u = ueParId(id);
        return `<button class="carte" data-ue="${id}"><div class="ligne"><div class="icone-matiere" style="background:${teinte(u)}">${esc(initiales(u?.nom || "?"))}</div>
          <div><h3>${esc(u?.nom || "Matière")}</h3><p>${n} erreur${n > 1 ? "s" : ""}</p></div></div></button>`;
      }).join("")}</div>` : '<div class="carte vide">Aucune erreur en cours. Bravo !</div>'}`;
  const lancer = async (liste, titre) => {
    const qs = await questionsParCles(liste.map((s) => s.cle));
    lancerSerie({ titre, questions: melanger(qs).slice(0, 30), couleur: "#D64545" });
  };
  $("#tout")?.addEventListener("click", () => lancer(erreurs, "Mes erreurs"));
  zone.querySelectorAll("[data-ue]").forEach((b) => b.addEventListener("click", () =>
    lancer(erreurs.filter((s) => s.ue_id === Number(b.dataset.ue)), ueParId(b.dataset.ue)?.nom || "Mes erreurs")));
}

/* ---------------------------------------------------------------- Quiz */

/* ---------------------------------------------------------------- Profil */

/* ---------------------------------------------------------------- Notation (barème de fac)
   QRM : une erreur = une proposition cochée à tort ou oubliée.
   0 erreur = 1 point · 1 erreur = 0,5 · 2 erreurs = 0,2 · plus de 2 erreurs = 0.
   QCM à une seule réponse : 1 point si juste, 0 sinon. */
function erreursQuestion(q, choix) {
  const b = new Set(q.bonnes);
  return q.reponses.reduce((n, _, k) => n + (b.has(k) !== choix.has(k) ? 1 : 0), 0);
}
function pointsQuestion(q, choix) {
  const e = erreursQuestion(q, choix);
  if (q.type !== "qrm") return e === 0 ? 1 : 0;
  return e === 0 ? 1 : e === 1 ? 0.5 : e === 2 ? 0.2 : 0;
}
const fmtPoints = (x) => (Math.round(x * 100) / 100).toLocaleString("fr-FR", { maximumFractionDigits: 2 });
const libellePoints = (x) => `${fmtPoints(x)} point${x > 1 ? "s" : ""}`;

/* ---------------------------------------------------------------- Série de QCM */
// secondes : temps imparti par question (duels chronométrés) ; temps écoulé = question fausse, 0 point
// annale : série tirée d'une annale QCM (pas de « Mes erreurs », correction déroulée de tous les items à la fin)
function lancerSerie({ titre, questions, couleur, fin, melanger: doitMelanger = true, nomCours, onReponse, secondes = 0, annale = false }) {
  if (!questions.length) return toast("Aucune question disponible.");
  const s = { liste: questions, i: 0, choix: new Set(), valide: false, justes: 0, points: 0, detail: [], ratees: [], reponses: [], termine: false };
  const couche = $("#couche");
  const fermer = () => { clearInterval(s.tic); couche.innerHTML = ""; document.body.style.overflow = ""; envoyerSuivi(); rendre(); };
  document.body.style.overflow = "hidden";

  const affiche = () => {
    clearInterval(s.tic);
    const q = s.liste[s.i];
    if (s.termine) {
      const pct = Math.round((s.points / s.liste.length) * 100);
      couche.innerHTML = `<div class="plein" style="--teinte:${couleur}"><div class="plein-entete"><button class="bouton discret" id="x">✕ Fermer</button><b>${esc(titre)}</b></div>
        <div class="plein-corps resultat"><div class="score">${fmtPoints(s.points)}/${s.liste.length}</div><h2>${pct >= 80 ? "Excellent !" : pct >= 50 ? "Bien joué" : "Continue, ça rentre !"}</h2>
          <p style="color:var(--doux)">${s.justes} question${s.justes > 1 ? "s" : ""} sans faute · barème de fac : 1 erreur = 0,5 point, 2 erreurs = 0,2, au-delà 0.</p>
          ${annale ? "" : '<p style="color:var(--doux)">Les questions ratées sont ajoutées à « Mes erreurs » et reviendront demain.</p>'}
          <div class="actions-serie" style="justify-content:center">${annale ? '<button class="bouton petit" id="deroule">Voir la correction de tous les items</button>' : ""}
            ${s.ratees.length ? `<button class="bouton petit${annale ? " secondaire" : ""}" id="refaire">Refaire mes erreurs</button>` : ""}
            <button class="bouton petit secondaire" id="x2">Terminer</button></div></div></div>`;
      $("#x").onclick = fermer; $("#x2").onclick = fermer;
      $("#refaire")?.addEventListener("click", () => { couche.innerHTML = ""; lancerSerie({ titre, questions: [...s.ratees], couleur, nomCours, onReponse, annale, melanger: !annale }); });
      $("#deroule")?.addEventListener("click", () => {
        couche.innerHTML = `<div class="plein" style="--teinte:${couleur}"><div class="plein-entete"><button class="bouton discret" id="x">✕ Fermer</button><b>${esc(titre)} · correction</b><b>${fmtPoints(s.points)}/${s.liste.length}</b></div>
          <div class="plein-corps deroule-corps">${correctionDeroulee(s.liste, s.reponses)}
          <div class="actions-serie" style="justify-content:center"><button class="bouton petit secondaire" id="x2">Terminer</button></div></div></div>`;
        couche.querySelector(".plein-corps").scrollTop = 0;
        $("#x").onclick = fermer; $("#x2").onclick = fermer;
      });
      return;
    }
    const qrm = q.type === "qrm";
    const lettres = LETTRES;
    couche.innerHTML = `<div class="plein" style="--teinte:${couleur}">
      <div class="plein-entete"><button class="bouton discret" id="x">✕</button><div class="prog"><span style="width:${(s.i / s.liste.length) * 100}%"></span></div>${secondes && !s.valide ? `<b class="chrono" id="chrono">⏱ ${secondes} s</b>` : ""}<b>${s.i + 1}/${s.liste.length}</b></div>
      <div class="plein-corps"><span class="etiquette" style="background:color-mix(in srgb, ${couleur} 15%, transparent);color:${couleur}">${annale ? "Une ou plusieurs réponses exactes" : qrm ? "QRM · plusieurs réponses" : "QCM · une réponse"}</span>
        <div style="color:var(--doux);font-size:13px;margin-top:8px">${esc(q.cours)}</div>
        ${q.contexte ? `<div class="enonce-contexte">${esc(q.contexte)}</div>` : ""}
        <div class="enonce">${esc(q.enonce)}</div>
        <div class="choix">${q.reponses.map((rep, k) => {
          let cls = s.choix.has(k) ? "choisi" : "";
          if (s.valide) cls = q.bonnes.includes(k) ? "juste" : s.choix.has(k) ? "faux" : "";
          const bouton = `<button data-k="${k}" class="${cls}" ${s.valide ? "disabled" : ""}><span class="lettre">${lettres[k]}</span><span>${esc(rep)}</span></button>`;
          // Une fois validé, chaque item porte sa justification, qu'il soit vrai ou faux
          const phrase = s.valide ? (q.explications || [])[k] : "";
          if (!phrase) return bouton;
          return `<div class="choix-bloc">${bouton}<div class="item-expl ${q.bonnes.includes(k) ? "vrai" : "faux"}">${esc(phrase)}</div></div>`;
        }).join("")}</div>
        <div id="corr"></div>
        <div class="actions-serie">${s.valide ? `<button class="bouton" id="suivant" style="background:${couleur}">${s.i + 1 < s.liste.length ? "Question suivante" : "Voir mon score"}</button>`
          : `<button class="bouton" id="valider" style="background:${couleur}" ${s.choix.size || annale ? "" : "disabled"}>${annale && !s.choix.size ? "Valider sans rien cocher" : "Valider"}</button>`}</div></div></div>`;
    $("#x").onclick = () => { if (s.i === 0 && !s.valide || confirm("Quitter la série ? Tes réponses sont déjà enregistrées.")) fermer(); };
    couche.querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => {
      const k = Number(b.dataset.k);
      if (qrm) s.choix.has(k) ? s.choix.delete(k) : s.choix.add(k); else { s.choix.clear(); s.choix.add(k); }
      affiche();
    }));
    if (s.valide) {
      const juste = s.dernierJuste;
      const nbErr = s.dernieresErreurs, pts = s.derniersPoints;
      $("#corr").innerHTML = `<div class="correction ${juste ? "ok" : "ko"}"><b>${juste ? "Bonne réponse ✓ · 1 point" : s.tempsEcoule ? "⏱ Temps écoulé · 0 point" : qrm ? `${nbErr} erreur${nbErr > 1 ? "s" : ""} · ${libellePoints(pts)}` : "Pas tout à fait · 0 point"}</b>
        ${juste ? "" : `<div>Réponse${q.bonnes.length > 1 ? "s" : ""} : ${q.bonnes.map((b) => lettres[b]).join(", ")}</div>`}
        ${q.explication ? (localStorage.getItem("explicationAuToucher") === "1"
          ? `<div class="corr-expl" style="margin-top:6px"><button class="lien-bouton" id="voir-expl">Voir l'explication</button><div id="expl" class="cache"><span class="corr-texte">${esc(q.explication)}</span></div></div>`
          : `<div class="corr-expl" style="margin-top:6px"><span class="corr-texte">${esc(q.explication)}</span></div>`) : ""}
        <div class="corr-pied"><button class="lien-bouton" id="signaler">Signaler une erreur</button>
        ${q.cle && etat.suivis[q.cle] ? `<button class="lien-bouton" id="ignorer">${etat.suivis[q.cle].ignoree ? "✓ Retirée de mes révisions · Annuler" : "🙈 Ne plus me proposer cette question"}</button>` : ""}
        ${q.id ? flechePartage({ type: "qcm", question_id: q.id, titre: (q.enonce || "").slice(0, 90), cours: nomCours || q.cours || "" }, "Envoyer cette question à un ami") : ""}</div></div>
        ${boutonDiscussion(q)}`;
      $("#signaler").onclick = () => signaler(q, nomCours || q.cours);
      // Un administrateur peut réécrire l'explication sans quitter la question
      if (typeof brancherStyloQcm === "function") brancherStyloQcm($(".corr-expl"), q);
      // Question sans intérêt pour l'étudiant : elle sort de ses révisions et de « Mes erreurs », même ratée
      $("#ignorer")?.addEventListener("click", (e) => {
        const sv = etat.suivis[q.cle];
        sv.ignoree = !sv.ignoree;
        enAttente.add(q.cle); persisterAttente();
        clearTimeout(minuterieEnvoi); minuterieEnvoi = setTimeout(envoyerSuivi, 2500);
        e.target.textContent = sv.ignoree ? "✓ Retirée de mes révisions · Annuler" : "🙈 Ne plus me proposer cette question";
        toast(sv.ignoree ? "Cette question ne reviendra plus dans tes révisions." : "Cette question revient dans tes révisions.");
      });
      brancherBoutonDiscussion(q);
      brancherFleches($("#corr"));
      $("#voir-expl")?.addEventListener("click", () => { $("#expl").classList.remove("cache"); $("#voir-expl").remove(); });
      $("#suivant").onclick = () => { s.i += 1; s.choix = new Set(); s.valide = false; if (s.i >= s.liste.length) { s.termine = true; fin?.(s.justes, s.liste.length, Math.round(s.points * 100) / 100, s.detail); finDeSerie(s.justes, s.liste.length); } affiche(); };
    } else {
      const valider = (tempsEcoule) => {
        clearInterval(s.tic);
        const nbErr = erreursQuestion(q, s.choix);
        const juste = !tempsEcoule && nbErr === 0;
        s.valide = true; s.tempsEcoule = !!tempsEcoule; s.dernierJuste = juste; s.dernieresErreurs = nbErr; s.derniersPoints = tempsEcoule ? 0 : pointsQuestion(q, s.choix);
        s.points += s.derniersPoints;
        s.detail.push(s.derniersPoints);
        s.reponses.push(tempsEcoule ? [] : [...s.choix]);
        if (juste) s.justes += 1; else s.ratees.push(q);
        (onReponse || noter)(q, juste, s.derniersPoints);
        noterSemaine(juste);
        if (!juste) etat.serieSansFaute = false;
        affiche();
      };
      $("#valider").onclick = () => valider(false);
      if (secondes) {
        if (s.chronoPour !== s.i) { s.chronoPour = s.i; s.limite = Date.now() + secondes * 1000; }
        const tic = () => {
          const el = $("#chrono");
          if (!el) { clearInterval(s.tic); return; }     // série fermée (changement de page)
          const reste = Math.max(0, Math.ceil((s.limite - Date.now()) / 1000));
          el.textContent = `⏱ ${reste} s`;
          el.classList.toggle("urgent", reste <= 5);
          if (reste <= 0) valider(true);
        };
        tic();
        if (!s.valide) s.tic = setInterval(tic, 250);
      }
    }
  };
  if (doitMelanger) s.liste = melanger(s.liste);
  chargerComptesDiscussions(s.liste.filter((x) => x.cle).map((x) => x.id)).catch(() => {});
  affiche();
}

/* Correction déroulée : toutes les questions, tous les items, avec la justification de chacun.
   reponses (facultatif) : les lettres cochées par l'étudiant, question par question. */
const LETTRES = "ABCDEFGHIJKL";
function correctionDeroulee(questions, reponses) {
  return questions.map((q, i) => {
    const coche = reponses ? new Set(reponses[i] || []) : null;
    const pts = coche ? pointsQuestion(q, coche) : null;
    const items = q.reponses.map((rep, k) => {
      const vrai = q.bonnes.includes(k);
      const marque = coche ? (coche.has(k) ? (vrai ? "✓ cochée" : "✗ cochée à tort") : (vrai ? "oubliée" : "")) : "";
      const phrase = (q.explications || [])[k];
      return `<li class="der-item ${vrai ? "vrai" : "faux"}${coche?.has(k) ? " coche" : ""}">
        <div class="der-ligne"><span class="lettre">${LETTRES[k]}</span><span class="der-txt">${esc(rep)}</span><span class="der-verdict">${vrai ? "Vrai" : "Faux"}</span></div>
        ${marque ? `<div class="der-marque">${marque}</div>` : ""}${phrase ? `<div class="der-expl">${esc(phrase)}</div>` : ""}</li>`;
    }).join("");
    return `<article class="der-q">
      <div class="der-tete"><span class="der-num">Q${q.num || i + 1}</span>${pts === null ? "" : `<span class="der-pts ${pts === 1 ? "ok" : pts > 0 ? "moyen" : "ko"}">${libellePoints(pts)}</span>`}</div>
      ${q.contexte ? `<div class="enonce-contexte">${esc(q.contexte)}</div>` : ""}
      <div class="der-enonce">${esc(q.enonce)}</div>
      <ul class="der-items">${items}</ul>
      <div class="der-bonnes">Réponse${q.bonnes.length > 1 ? "s" : ""} exacte${q.bonnes.length > 1 ? "s" : ""} : <b>${q.bonnes.map((b) => LETTRES[b]).join(", ") || "aucune"}</b></div>
      ${q.explication ? `<div class="der-synthese">${esc(q.explication)}</div>` : ""}
    </article>`;
  }).join("");
}

function signaler(q, lecon) {
  const fond = document.createElement("div");
  fond.className = "fenetre-fond";
  fond.innerHTML = `<div class="fenetre"><h3>Signaler une erreur</h3><p style="color:var(--doux);font-size:14px;margin-top:0">${esc(q.enonce)}</p>
    <textarea id="sig-msg" placeholder="Explique ce qui ne va pas (réponse fausse, faute, ambiguïté…)"></textarea>
    <div class="actions-serie"><button class="bouton secondaire" id="sig-annuler">Annuler</button><button class="bouton" id="sig-ok">Envoyer</button></div></div>`;
  document.body.appendChild(fond);
  $("#sig-msg").focus();
  $("#sig-annuler").onclick = () => fond.remove();
  $("#sig-ok").onclick = async () => {
    const message = $("#sig-msg").value.trim();
    if (!message) return;
    const { error } = await sb.from("signalements").insert({ lecon, element: q.enonce, message, question_id: typeof q.id === "number" ? q.id : null, ue_id: q.ue_id ?? null });
    fond.remove();
    toast(error ? "Envoi impossible, réessaie." : "Merci ! Ton signalement a été envoyé.");
  };
}

/* ---------------------------------------------------------------- Flashcards */
async function ouvrirFlashcards(r, couleur) {
  const { data, error } = await sb.from("flashcards_cours").select("id,recto,verso")
    .eq("ue_id", r.ue_id).eq("partie_ordre", r.partie_ordre).eq("cours_ordre", r.cours_ordre).order("ordre");
  if (error || !data?.length) return toast("Flashcards indisponibles.");
  let cartes = data, i = 0, retournee = false;
  const aRevoir = [];
  const couche = $("#couche");
  document.body.style.overflow = "hidden";
  const fermer = () => { couche.innerHTML = ""; document.body.style.overflow = ""; };
  const affiche = () => {
    if (i >= cartes.length) {
      couche.innerHTML = `<div class="plein" style="--teinte:${couleur}"><div class="plein-entete"><button class="bouton discret" id="x">✕ Fermer</button><b>Flashcards</b></div>
        <div class="plein-corps resultat"><div class="score">${cartes.length - aRevoir.length}/${cartes.length}</div><h2>notions connues</h2>
        <div class="actions-serie" style="justify-content:center">${aRevoir.length ? `<button class="bouton petit" id="encore">Revoir les ${aRevoir.length} cartes</button>` : ""}
        <button class="bouton petit secondaire" id="x2">Terminer</button></div></div></div>`;
      $("#x").onclick = fermer; $("#x2").onclick = fermer;
      $("#encore")?.addEventListener("click", () => { cartes = [...aRevoir]; aRevoir.length = 0; i = 0; retournee = false; affiche(); });
      return;
    }
    const c = cartes[i];
    couche.innerHTML = `<div class="plein" style="--teinte:${couleur}">
      <div class="plein-entete"><button class="bouton discret" id="x">✕</button><div class="prog"><span style="width:${(i / cartes.length) * 100}%"></span></div><b>${i + 1}/${cartes.length}</b></div>
      <div class="plein-corps"><div class="flash"><div class="flash-carte ${retournee ? "retournee" : ""}" id="carte">
        <div class="flash-face"><small>Question</small>${esc(c.recto)}</div><div class="flash-face verso"><small>Réponse</small>${esc(c.verso)}</div></div></div>
        <p style="text-align:center;color:var(--doux)">${retournee ? "Tu savais ?" : "Clique sur la carte pour la retourner"}</p>
        ${retournee ? `<div class="actions-serie"><button class="bouton danger" id="non">À revoir</button><button class="bouton" id="oui" style="background:${couleur}">Je savais</button></div>` : ""}</div></div>`;
    $("#x").onclick = fermer;
    $("#carte").onclick = () => { retournee = !retournee; affiche(); };
    $("#oui")?.addEventListener("click", () => { i++; retournee = false; affiche(); });
    $("#non")?.addEventListener("click", () => { aRevoir.push(c); i++; retournee = false; affiche(); });
  };
  affiche();
}

/* ---------------------------------------------------------------- Démarrage */
function demarrer() {
sb.auth.onAuthStateChange(async (evenement, session) => {
  const avant = etat.session?.user?.id;
  if (!session && evenement === "INITIAL_SESSION") {
    // Pas de session au lancement : si c'est le réseau qui manque, on démarre avec la copie locale
    const reseauOk = navigator.onLine && await fetch(SUPABASE_URL + "/auth/v1/health", { headers: { apikey: SUPABASE_CLE } }).then((r) => r.ok, () => false);
    if (!reseauOk && await demarrerHorsLigne()) {
      const essai = setInterval(() => fetch(SUPABASE_URL + "/auth/v1/health", { headers: { apikey: SUPABASE_CLE } }).then((r) => { if (r.ok) { clearInterval(essai); location.reload(); } }, () => {}), 20000);
      return;
    }
  }
  etat.session = session;
  if (!session) {
    etat.pret = false;
    Object.assign(etat, { profil: null, suivis: {}, questionsConnues: {} });
    // au chargement, on garde l'écran demandé (ex. inscription depuis le site) ; après une déconnexion, retour à la connexion
    let gele = false;
    try { gele = sessionStorage.getItem("pk_desactive") === "1"; if (gele) sessionStorage.removeItem("pk_desactive"); } catch {}
    etat.auth = { vue: gele || evenement !== "INITIAL_SESSION" ? "connexion" : etat.auth.vue, email: etat.auth.email, prenom: "",
      erreur: gele ? "Ce compte a été désactivé. Écris à contact@pharmakix.fr pour en savoir plus." : "", info: "", enCours: false };
    rendre();
    return;
  }
  if (avant === session.user.id && etat.pret) return;     // simple rafraîchissement du jeton
  etat.pret = false;
  rendre();
  // Hors du rappel : Supabase recommande de ne pas attendre d'autres appels à l'intérieur
  setTimeout(async () => {
    let charge = false;
    try { await chargerDonnees(); await chargerExtras(); charge = true; } catch (e) {
      if (estReseauKo(e) && await restaurerCopieCompte(session.user.id)) { reprendreAttente(); majBandeauReseau(); }
      else { console.error(e); window.pkMesure?.erreur?.("Chargement : " + (e?.message || e), "app.js", null, e?.stack); toast("Certaines données n'ont pas pu être chargées."); }
    }
    etat.profil = etat.profil || { prenom: "", nom: "", annee_etudes: "", faculte: "" };
    etat.progression = etat.progression || { lecons_terminees: [], medicaments_difficiles: [], fiches_apprises: [], medicaments_rates: [], streak_jours: 1 };
    etat.notes = etat.notes || {};
    etat.pret = true;
    /* Présence : un petit signal toutes les 2 minutes tant que l'appli est ouverte (visible seulement par le créateur, dans l'admin) */
    if (!window.__battement) {
      window.__battement = true;
      const battre = () => { if (document.visibilityState === "visible" && navigator.onLine && etat.session && !horsLigne.demarreHorsLigne) sb.rpc("battement").then(() => {}, () => {}); };
      battre();
      setInterval(battre, 120000);
      document.addEventListener("visibilitychange", battre);
    }
    { const pa = lireReglagesAncrage().pause; if (pa && pa.fin && new Date(pa.fin) <= new Date()) reprendreAncrages().catch(() => {}); }
    if (!location.hash) location.hash = "#/accueil";
    rendre();
    if (charge) { sauverCopieCompte(); setTimeout(prechargerAnnee, 4000); setTimeout(prechargerAnnales, 20000); ecouterDuels(); ecouterDefis(); setTimeout(() => duelsTerminesEnAttente().catch(() => {}), 2500); setTimeout(() => defisEnAttente().catch(() => {}), 4500); }
  }, 0);
});
}
