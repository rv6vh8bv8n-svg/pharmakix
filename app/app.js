/* PharmaKix — espace étudiant (version web de l'application iPhone)
   Mêmes comptes et mêmes données que l'appli : base Supabase partagée.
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

/* ---------------------------------------------------------------- État */
const etat = {
  session: null,
  profil: null,            // { prenom, nom, annee_etudes, faculte }
  premium: false,
  ues: [],                 // matières (table ue)
  resumes: [],             // cours (liste_cours_questions)
  flashDispo: {},          // "ue-partie-cours" → nombre de flashcards
  suivis: {},              // cle → suivi de la question
  questionsConnues: {},    // cle → question
  annee: Number(localStorage.getItem("coursAnnee") || 0),
  pret: false,
  auth: { vue: "connexion", email: "", prenom: "", erreur: "", info: "", enCours: false }
};
const enAttente = new Set();
let minuterieEnvoi = null;

/* ---------------------------------------------------------------- Outils */
const $ = (s, r = document) => r.querySelector(s);
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const cleCours = (r) => `${r.ue_id}-${r.partie_ordre}-${r.cours_ordre}`;
const ueParId = (id) => etat.ues.find((u) => u.id === Number(id));
const teinte = (ue) => (ue?.couleur ? (ue.couleur.startsWith("#") ? ue.couleur : "#" + ue.couleur) : "#0E9F5B");
const initiales = (nom) => nom.split(/[\s,']+/).filter((m) => m.length > 2).slice(0, 2).map((m) => m[0].toUpperCase()).join("") || nom[0];
const numeroAnnee = (t) => { const m = String(t || "").match(/[1-6]/); return m ? Number(m[0]) : 0; };
const semestreEnCours = () => (new Date().getMonth() + 1 >= 9 ? 1 : 2);
const dansJours = (n) => { const d = new Date(); d.setHours(4, 0, 0, 0); d.setDate(d.getDate() + n); return d.toISOString(); };
const estDue = (s) => s && s.niveau >= 0 && s.echeance && new Date(s.echeance) <= new Date();

function toast(texte) {
  const t = $("#toast");
  t.textContent = texte;
  t.classList.add("visible");
  clearTimeout(toast.m);
  toast.m = setTimeout(() => t.classList.remove("visible"), 2600);
}

function traduire(e) {
  const m = String(e?.message || e || "").toLowerCase();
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
  accueil: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 2 11h3v9h6v-6h2v6h6v-9h3z"/></svg>',
  cours: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 1 9l11 6 9-4.9V17h2V9zM5 13.2v4L12 21l7-3.8v-4L12 17z"/></svg>',
  revision: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zM6 4h5v8l-2.5-1.5L6 12z"/></svg>',
  quiz: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 17h-2v-2h2zm2.1-7.7-.9.9A3.4 3.4 0 0 0 13 15h-2v-.5a4 4 0 0 1 1.2-2.8l1.2-1.3A2 2 0 1 0 10 9H8a4 4 0 1 1 7.1 2.3z"/></svg>',
  profil: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4.4 0-9 2.2-9 5v3h18v-3c0-2.8-4.6-5-9-5z"/></svg>'
};

/* ---------------------------------------------------------------- Données */
async function chargerDonnees() {
  const uid = etat.session.user.id;
  const [profil, premium, ues, resumes, flash, suivis] = await Promise.all([
    sb.from("profils").select("prenom, nom, annee_etudes, faculte").eq("id", uid).maybeSingle(),
    sb.rpc("est_premium"),
    sb.from("ue").select("*").order("ordre"),
    sb.rpc("liste_cours_questions"),
    sb.rpc("liste_flashcards"),
    chargerTout(() => sb.from("suivi_cours").select("*").eq("user_id", uid))
  ]);
  etat.profil = profil.data || { prenom: "", nom: "", annee_etudes: "", faculte: "" };
  etat.premium = premium.data === true;
  etat.ues = ues.data || [];
  etat.resumes = resumes.data || [];
  etat.flashDispo = {};
  for (const f of flash.data || []) etat.flashDispo[cleCours(f)] = f.nombre;
  etat.suivis = {};
  for (const s of suivis) etat.suivis[s.cle] = s;
  if (!etat.annee) etat.annee = numeroAnnee(etat.profil.annee_etudes);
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

const COLONNES_Q = "id,ue_id,cours,cours_ordre,partie_ordre,type,enonce,reponses,bonnes,explication,difficulte,premium,cle";
const cacheQuestions = {};
async function questionsDuCours(ue, partie, cours) {
  const k = `${ue}-${partie}-${cours}`;
  if (!cacheQuestions[k]) {
    const qs = await chargerTout(() => sb.from("questions_cours").select(COLONNES_Q)
      .eq("ue_id", ue).eq("partie_ordre", partie).eq("cours_ordre", cours).order("id"));
    qs.forEach((q) => (etat.questionsConnues[q.cle] = q));
    cacheQuestions[k] = qs;
  }
  return cacheQuestions[k];
}
async function questionsParCles(cles) {
  const manque = cles.filter((c) => !etat.questionsConnues[c]);
  for (let i = 0; i < manque.length; i += 100) {
    const { data } = await sb.from("questions_cours").select(COLONNES_Q).in("cle", manque.slice(i, i + 100));
    (data || []).forEach((q) => (etat.questionsConnues[q.cle] = q));
  }
  return cles.map((c) => etat.questionsConnues[c]).filter(Boolean);
}

/* ---------------------------------------------------------------- Suivi (révision espacée) */
function noter(q, juste) {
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
      if (s.niveau >= DELAIS.length) { s.niveau = -1; s.echeance = null; } else s.echeance = dansJours(DELAIS[s.niveau]);
    }
  } else {
    s.en_erreur = true; s.de_suite = 0; s.niveau = 0; s.echeance = dansJours(DELAIS[0]);
  }
  etat.suivis[q.cle] = s;
  etat.questionsConnues[q.cle] = q;
  enAttente.add(q.cle);
  clearTimeout(minuterieEnvoi);
  minuterieEnvoi = setTimeout(envoyerSuivi, 2500);
}

async function envoyerSuivi() {
  if (!enAttente.size || !etat.session) return;
  const cles = [...enAttente];
  enAttente.clear();
  const lignes = cles.map((c) => { const { user_id, ...s } = etat.suivis[c]; return { ...s, user_id: etat.session.user.id }; });
  const { error } = await sb.from("suivi_cours").upsert(lignes, { onConflict: "user_id,cle" });
  if (error) cles.forEach((c) => enAttente.add(c));
}
window.addEventListener("pagehide", envoyerSuivi);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") envoyerSuivi(); });

const nombreDues = () => Object.values(etat.suivis).filter(estDue).length;
const nombreErreurs = () => Object.values(etat.suivis).filter((s) => s.en_erreur).length;
function bilanCours(r) {
  const lignes = Object.values(etat.suivis).filter((s) => s.ue_id === r.ue_id && s.partie_ordre === r.partie_ordre && s.cours_ordre === r.cours_ordre);
  const total = r.nb_qcm + r.nb_qrm;
  const faites = lignes.length;
  const justes = lignes.filter((s) => s.derniere_correcte).length;
  return { total, faites, justes, pct: total ? Math.round((faites / total) * 100) : 0 };
}

/* ---------------------------------------------------------------- Rendu principal */
function rendre() {
  const racine = $("#racine");
  if (!etat.session) { racine.innerHTML = vueAuth(); brancherAuth(); return; }
  if (!etat.pret) { racine.innerHTML = '<div class="chargement-page"><img src="../logo.svg" alt="" width="64" height="64"><p>Chargement de ton espace…</p></div>'; return; }
  if (!numeroAnnee(etat.profil.annee_etudes) && !ANNEES.slice(5).includes(etat.profil.annee_etudes)) { racine.innerHTML = vueChoixEtudes(); brancherChoixEtudes(); return; }
  const route = (location.hash.replace(/^#\/?/, "") || "accueil").split("/");
  const onglet = route[0];
  racine.innerHTML = coquille(onglet);
  const zone = $(".principal");
  const vues = { accueil: vueAccueil, cours: vueCours, revision: vueRevision, quiz: vueQuiz, profil: vueProfil };
  (vues[onglet] || vueAccueil)(zone, route.slice(1));
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", () => { if (etat.session && etat.pret) rendre(); });

function coquille(onglet) {
  const dues = nombreDues();
  const liens = [["accueil", "Accueil"], ["revision", "Révision"], ["cours", "Cours"], ["quiz", "Quiz"], ["profil", "Profil"]];
  const lien = ([id, nom], cls) => `<a class="${cls} ${onglet === id ? "actif" : ""}" href="#/${id}">${ICONES[id]}<span>${nom}</span>${id === "revision" && dues ? `<span class="pastille">${dues}</span>` : ""}</a>`;
  return `<div class="appli">
    <aside class="barre-laterale"><div class="logo"><img src="../logo.svg" alt="">PharmaKix</div>
      ${liens.map((l) => lien(l, "nav-lien")).join("")}
      <div class="bas">Mêmes compte et progression que l'appli iPhone.</div></aside>
    <main class="principal"></main>
    <nav class="barre-bas">${liens.map((l) => lien(l, "")).join("")}</nav></div>`;
}

/* ---------------------------------------------------------------- Connexion */
function vueAuth() {
  const a = etat.auth;
  const msg = (a.erreur ? `<div class="message erreur">${esc(a.erreur)}</div>` : "") + (a.info ? `<div class="message info">${esc(a.info)}</div>` : "");
  let corps = "";
  if (a.vue === "connexion" || a.vue === "inscription") {
    const inscr = a.vue === "inscription";
    corps = `
      <h2>${inscr ? "Crée ton compte" : "Bon retour !"}</h2>
      <p class="sous">${inscr ? "Gratuit, et le même compte que sur l'appli iPhone." : "Connecte-toi pour retrouver tes révisions."}</p>
      <div class="onglets-auth"><button type="button" data-vue="connexion" class="${!inscr ? "actif" : ""}">Connexion</button>
        <button type="button" data-vue="inscription" class="${inscr ? "actif" : ""}">Inscription</button></div>
      ${msg}
      <form id="form-auth" novalidate>
        ${inscr ? `<div class="champ"><label for="prenom">Prénom</label><input id="prenom" autocomplete="given-name" required value="${esc(a.prenom)}"></div>` : ""}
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
          <li>Défi du jour, flashcards et fiches de cours</li><li>Ta progression synchronisée avec l'appli iPhone</li></ul></div>
      <small>© PharmaKix · <a href="../" style="color:inherit">Retour au site</a></small></section>
    <section class="auth-panneau"><div class="auth-carte"><div class="logo-mobile"><img src="../logo.svg" alt="">PharmaKix</div>${corps}</div></section></div>`;
}

function majAuth(changements) { Object.assign(etat.auth, changements); rendre(); }

function brancherAuth() {
  document.querySelectorAll("[data-vue]").forEach((b) => b.addEventListener("click", () => majAuth({ vue: b.dataset.vue, erreur: "", info: "" })));
  const a = etat.auth;
  const email = () => $("#email").value.trim().toLowerCase();

  $("#form-auth")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const mdp = $("#mdp").value;
    const adresse = email();
    const prenom = $("#prenom")?.value.trim() || "";
    if (!adresse || !mdp) return majAuth({ erreur: "Remplis tous les champs.", email: adresse, prenom });
    if (a.vue === "inscription" && !prenom) return majAuth({ erreur: "Indique ton prénom.", email: adresse });
    majAuth({ enCours: true, erreur: "", info: "", email: adresse, prenom });
    if (a.vue === "inscription") {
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
    if (a.prenom) await enregistrerPrenom(a.prenom);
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

async function enregistrerPrenom(prenom) {
  const { data } = await sb.auth.getUser();
  if (data?.user) await sb.from("profils").update({ prenom }).eq("id", data.user.id);
}

/* ---------------------------------------------------------------- Choix des études */
function vueChoixEtudes(pourProfil = false) {
  const p = etat.profil;
  return `<div class="auth"><section class="auth-vitrine"><div class="logo"><img src="../logo.svg" alt="">PharmaKix</div>
    <div><h1>Plus qu'une étape.</h1><ul><li>On t'affiche les matières de ton année</li><li>Le défi du jour suit ton semestre</li></ul></div><small></small></section>
    <section class="auth-panneau"><div class="auth-carte"><div class="logo-mobile"><img src="../logo.svg" alt="">PharmaKix</div>
      <h2>${p.prenom ? "Bienvenue " + esc(p.prenom) + " !" : "Bienvenue !"}</h2><p class="sous">En quelle année es-tu ?</p>
      <div class="choix-annees">${ANNEES.map((a) => `<button type="button" data-annee="${esc(a)}" class="${p.annee_etudes === a ? "actif" : ""}">${esc(a)}</button>`).join("")}</div>
      <div class="champ"><label for="fac">Faculté</label><select id="fac"><option value="">Choisis ta faculté</option>
        ${FACULTES.map((f) => `<option ${p.faculte === f ? "selected" : ""}>${esc(f)}</option>`).join("")}</select></div>
      <div id="msg-etudes"></div><button class="bouton" id="valider-etudes">Continuer</button></div></section></div>`;
}
function brancherChoixEtudes() {
  let choix = etat.profil.annee_etudes || "";
  document.querySelectorAll("[data-annee]").forEach((b) => b.addEventListener("click", () => {
    choix = b.dataset.annee;
    document.querySelectorAll("[data-annee]").forEach((x) => x.classList.toggle("actif", x === b));
  }));
  $("#valider-etudes").addEventListener("click", async () => {
    const fac = $("#fac").value;
    if (!choix || !fac) { $("#msg-etudes").innerHTML = '<div class="message erreur">Choisis ton année et ta faculté.</div>'; return; }
    await sb.from("profils").update({ annee_etudes: choix, faculte: fac }).eq("id", etat.session.user.id);
    etat.profil.annee_etudes = choix; etat.profil.faculte = fac;
    etat.annee = numeroAnnee(choix); localStorage.setItem("coursAnnee", etat.annee);
    rendre();
  });
}

/* ---------------------------------------------------------------- Accueil */
function vueAccueil(zone) {
  const prenom = etat.profil.prenom;
  const h = new Date().getHours();
  const salut = h < 5 || h >= 18 ? "Bonsoir" : "Bonjour";
  const dues = nombreDues(), erreurs = nombreErreurs();
  const repondues = Object.keys(etat.suivis).length;
  const justes = Object.values(etat.suivis).filter((s) => s.derniere_correcte).length;
  const defiFait = localStorage.getItem("defiFait") === new Date().toDateString();
  zone.innerHTML = `
    <div class="entete-page"><div class="sur">${new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</div>
      <h1>${salut}${prenom ? " " + esc(prenom) : ""} 👋</h1><p>${esc(etat.profil.annee_etudes)} · Semestre ${semestreEnCours()}</p></div>
    <div class="carte carte-heros"><div class="sur" style="font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#3FD18A">Défi du jour</div>
      <h3 style="font-size:22px;margin-top:4px">${defiFait ? "Défi réussi aujourd'hui ✓" : "5 questions, ton année, ton semestre"}</h3>
      <p>${defiFait ? "Reviens demain pour un nouveau défi." : "Les mêmes questions pour tous les étudiants de ton année, toute la journée."}</p>
      <button class="bouton" id="lancer-defi">${defiFait ? "Le refaire" : "Relever le défi"}</button></div>
    <div class="grille" style="margin-top:14px">
      <a class="carte" href="#/revision"><div class="chiffre">${dues}</div><h3>À revoir aujourd'hui</h3><p>Révision espacée</p></a>
      <a class="carte" href="#/revision/erreurs"><div class="chiffre" style="color:var(--rouge)">${erreurs}</div><h3>Mes erreurs</h3><p>À réussir 2 fois de suite</p></a>
      <div class="carte"><div class="chiffre">${repondues}</div><h3>Questions travaillées</h3><p>${repondues ? Math.round((justes / repondues) * 100) + " % de bonnes réponses" : "Lance ta première série"}</p></div>
    </div>
    <div class="titre-section">Mes matières</div><div class="grille" id="mes-matieres"></div>`;
  $("#lancer-defi").addEventListener("click", lancerDefi);
  const ues = uesDeLAnnee(etat.annee, semestreEnCours());
  $("#mes-matieres").innerHTML = ues.length ? ues.map(carteMatiere).join("") : `<div class="carte vide" style="grid-column:1/-1">Pas encore de QCM pour ton semestre. <a href="#/cours">Voir toutes les matières</a></div>`;
}

function uesDeLAnnee(annee, semestre) {
  const avecCours = new Set(etat.resumes.map((r) => r.ue_id));
  return etat.ues.filter((u) => avecCours.has(u.id) && (!annee || u.annee === annee) && (!semestre || u.semestre === semestre));
}
function carteMatiere(u) {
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
function vueCours(zone, route) {
  if (route[0] && route[1] && route[2]) return vuePageCours(zone, Number(route[0]), Number(route[1]), Number(route[2]));
  if (route[0]) return vueMatiere(zone, Number(route[0]), route[1] === "classement");
  const annees = [...new Set(etat.ues.filter((u) => etat.resumes.some((r) => r.ue_id === u.id)).map((u) => u.annee))].sort();
  const choix = etat.annee;
  const sems = [1, 2].map((s) => ({ s, ues: uesDeLAnnee(choix, s) })).filter((x) => x.ues.length);
  zone.innerHTML = `<div class="entete-page"><div class="sur">Cours de fac</div><h1>Matières</h1><p>Des QCM écrits à partir des cours, corrigés et expliqués.</p></div>
    <div class="puces">${annees.map((a) => `<button class="puce ${a === choix ? "actif" : ""}" data-a="${a}">${a}<sup>e</sup> année</button>`).join("")}
      <button class="puce ${!choix ? "actif" : ""}" data-a="0">Toutes</button></div>
    ${choix ? sems.map((x) => `<div class="titre-section">Semestre ${x.s}</div><div class="grille">${x.ues.map(carteMatiere).join("")}</div>`).join("") || '<div class="vide">Pas encore de matière pour cette année.</div>'
      : `<div class="grille">${uesDeLAnnee(0, 0).map(carteMatiere).join("")}</div>`}`;
  zone.querySelectorAll("[data-a]").forEach((b) => b.addEventListener("click", () => {
    etat.annee = Number(b.dataset.a); localStorage.setItem("coursAnnee", etat.annee); rendre();
  }));
}

function vueMatiere(zone, ueId, classement) {
  const u = ueParId(ueId);
  if (!u) { zone.innerHTML = '<div class="vide">Matière introuvable.</div>'; return; }
  if (classement) return vueClassement(zone, u);
  const cours = etat.resumes.filter((r) => r.ue_id === ueId).sort((a, b) => a.partie_ordre - b.partie_ordre || a.cours_ordre - b.cours_ordre);
  const parties = [...new Map(cours.map((r) => [r.partie_ordre, r.partie])).entries()];
  const t = teinte(u);
  const total = cours.reduce((s, r) => s + r.nb_qcm + r.nb_qrm, 0);
  const ligneCours = (r) => {
    const b = bilanCours(r);
    const verrou = r.premium && !etat.premium;
    return `<a href="#/cours/${ueId}/${r.partie_ordre}/${r.cours_ordre}"><span class="num" style="background:${t}">${r.cours_ordre}</span>
      <span style="flex:1;min-width:0"><div class="t">${esc(r.cours)}</div><div class="s">${r.nb_qcm + r.nb_qrm} questions${b.faites ? ` · ${b.pct} % faites` : ""}</div></span>
      ${verrou ? '<span class="etiquette premium">Premium</span>' : r.premium ? "" : '<span class="etiquette">Gratuit</span>'}</a>`;
  };
  zone.innerHTML = `<a class="retour" href="#/cours">‹ Matières</a>
    <div class="entete-page"><div class="sur" style="color:${t}">${u.annee}<sup>e</sup> année · Semestre ${u.semestre}</div><h1>${esc(u.nom)}</h1>
      <p>${cours.length} cours · ${total} questions</p></div>
    <div class="outils" style="margin-bottom:18px"><a class="carte outil" href="#/cours/${ueId}/classement"><span class="ic">🏆</span><span><h3>Classement</h3><p>Les meilleurs de la matière</p></span></a>
      <button class="carte outil" id="serie-matiere"><span class="ic">🎯</span><span><h3>Série mélangée</h3><p>20 questions de toute la matière</p></span></button></div>
    ${parties.map(([o, nom]) => `${nom ? `<div class="titre-section">${esc(nom)}</div>` : ""}<div class="carte sans-pad liste-cours">${cours.filter((r) => r.partie_ordre === o).map(ligneCours).join("")}</div>`).join("")}`;
  $("#serie-matiere").addEventListener("click", async () => {
    const accessibles = cours.filter((r) => etat.premium || !r.premium);
    toast("Préparation de la série…");
    let qs = [];
    for (const r of accessibles) qs = qs.concat(await questionsDuCours(r.ue_id, r.partie_ordre, r.cours_ordre));
    if (!qs.length) return toast("Aucune question accessible.");
    lancerSerie({ titre: u.nom, questions: melanger(qs).slice(0, 20), couleur: t, nomCours: u.nom });
  });
}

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
  zone.innerHTML = `<a class="retour" href="#/cours/${ueId}">‹ ${esc(u.nom)}</a>
    <div class="entete-page"><div class="sur" style="color:${t}">${esc(r.partie || u.nom)} · cours ${r.cours_ordre}</div><h1>${esc(r.cours)}</h1></div>
    <div class="carte" style="--teinte:${t}">
      <div class="ligne"><div><h3>QCM du cours</h3><p>${r.nb_qcm} QCM · ${r.nb_qrm} QRM${b.faites ? ` · ${b.justes}/${b.faites} justes à la dernière tentative` : ""}</p></div>
        ${verrou ? '<span class="etiquette premium fin">Premium</span>' : ""}</div>
      <div class="barre-prog"><span style="width:${b.pct}%;background:${t}"></span></div>
      ${verrou ? `<p style="margin-top:14px">Ce cours fait partie de Premium. Le premier cours de chaque matière est gratuit ; Premium s'active depuis l'appli iPhone.</p>`
        : `<div class="selecteur"><label>Questions :</label><select id="nb"><option>10</option><option>20</option><option value="0">Toutes</option></select>
          <select id="type"><option value="tous">QCM et QRM</option><option value="qcm">QCM seulement</option><option value="qrm">QRM seulement</option></select>
          <button class="bouton petit" id="go" style="background:${t}">Commencer</button></div>`}
    </div>
    <div class="outils">
      ${fiche ? `<a class="carte outil" href="fiches/fiche-${k}.pdf" target="_blank" rel="noopener"><span class="ic">📄</span><span><h3>Fiche du cours</h3><p>L'essentiel du cours, en PDF</p></span></a>`
        : `<div class="carte outil bientot"><span class="ic">📄</span><span><h3>Fiche du cours</h3><p>${r.ue_id >= 37 && r.ue_id <= 40 ? "Dans l'appli iPhone" : "Bientôt"}</p></span></div>`}
      ${nbFlash ? `<button class="carte outil" id="flash"><span class="ic">🃏</span><span><h3>Flashcards</h3><p>${nbFlash} notions clés</p></span></button>`
        : `<div class="carte outil bientot"><span class="ic">🃏</span><span><h3>Flashcards</h3><p>Bientôt</p></span></div>`}
    </div>`;
  $("#go")?.addEventListener("click", async () => {
    const nb = Number($("#nb").value), type = $("#type").value;
    let qs = await questionsDuCours(ueId, partie, coursOrdre);
    if (type !== "tous") qs = qs.filter((q) => q.type === type);
    if (!qs.length) return toast("Aucune question de ce type.");
    // D'abord les questions jamais faites ou ratées, puis les autres
    const rang = (q) => { const s = etat.suivis[q.cle]; return !s ? 0 : !s.derniere_correcte ? 1 : 2; };
    qs = melanger(qs).sort((a, b) => rang(a) - rang(b));
    lancerSerie({ titre: r.cours, questions: nb ? qs.slice(0, nb) : qs, couleur: t, nomCours: r.cours });
  });
  $("#flash")?.addEventListener("click", () => {
    if (r.premium && !etat.premium) return toast("Flashcards réservées à Premium.");
    ouvrirFlashcards(r, t);
  });
}

async function vueClassement(zone, u) {
  zone.innerHTML = `<a class="retour" href="#/cours/${u.id}">‹ ${esc(u.nom)}</a>
    <div class="entete-page"><div class="sur">Classement</div><h1>${esc(u.nom)}</h1><p>Nombre de questions dont la dernière réponse est juste.</p></div>
    <div class="carte sans-pad" id="tab"><div class="vide">Chargement…</div></div>`;
  await envoyerSuivi();
  const { data, error } = await sb.rpc("classement_matiere", { p_ue: u.id });
  if (error || !data?.length) { $("#tab").innerHTML = '<div class="vide">Personne n\'est encore classé. Lance une série pour ouvrir le bal !</div>'; return; }
  $("#tab").innerHTML = `<table class="classement">${data.map((l) => `<tr class="${l.moi ? "moi" : ""}"><td class="rang">${l.rang <= 3 ? ["🥇", "🥈", "🥉"][l.rang - 1] : l.rang}</td>
    <td>${esc(l.nom)}${l.moi ? " (toi)" : ""}</td><td style="text-align:right;font-weight:800">${l.score}</td></tr>`).join("")}</table>
    <p style="padding:10px 14px;color:var(--doux);font-size:13px;margin:0">${data[0].participants} participant${data[0].participants > 1 ? "s" : ""}</p>`;
}

/* ---------------------------------------------------------------- Révision */
async function vueRevision(zone, route) {
  if (route[0] === "erreurs") return vueErreurs(zone);
  const dues = Object.values(etat.suivis).filter(estDue);
  zone.innerHTML = `<div class="entete-page"><div class="sur">Révision</div><h1>Réviser</h1><p>Les questions reviennent après 1, 3, 7, 14 puis 30 jours.</p></div>
    <div class="carte carte-heros"><h3 style="font-size:22px">${dues.length ? `${dues.length} question${dues.length > 1 ? "s" : ""} à revoir aujourd'hui` : "Rien à revoir aujourd'hui 🎉"}</h3>
      <p>${dues.length ? "Une bonne réponse fait passer la question au délai suivant." : "Tes questions ratées reviendront ici au bon moment."}</p>
      ${dues.length ? '<button class="bouton" id="revoir">Commencer</button>' : ""}</div>
    <div class="grille" style="margin-top:14px">
      <a class="carte" href="#/revision/erreurs"><div class="chiffre" style="color:var(--rouge)">${nombreErreurs()}</div><h3>Mes erreurs</h3><p>Chaque question sort après 2 bonnes réponses d'affilée</p></a>
      <a class="carte" href="#/cours"><div class="chiffre">📚</div><h3>Cours de fac</h3><p>Choisir une matière et un cours</p></a></div>`;
  $("#revoir")?.addEventListener("click", async () => {
    const qs = await questionsParCles(dues.map((s) => s.cle));
    lancerSerie({ titre: "À revoir", questions: melanger(qs).slice(0, 30), couleur: "#0E9F5B" });
  });
}

async function vueErreurs(zone) {
  const erreurs = Object.values(etat.suivis).filter((s) => s.en_erreur);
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
function vueQuiz(zone) {
  zone.innerHTML = `<div class="entete-page"><div class="sur">Quiz</div><h1>S'entraîner</h1><p>Des séries rapides, tirées de tous les cours accessibles.</p></div>
    <div class="grille">
      <button class="carte" id="q-annee"><div class="chiffre">🎯</div><h3>Série de mon année</h3><p>20 questions de toutes les matières de ${etat.annee ? etat.annee + "e année" : "toutes les années"}</p></button>
      <button class="carte" id="q-defi"><div class="chiffre">⚡</div><h3>Défi du jour</h3><p>5 questions, les mêmes pour tous aujourd'hui</p></button>
      <a class="carte" href="#/revision/erreurs"><div class="chiffre">🔁</div><h3>Mes erreurs</h3><p>Refaire les questions ratées</p></a>
    </div>
    <div class="titre-section">Bientôt sur le web</div>
    <div class="grille">${["Duels entre amis", "Vrai ou faux chrono", "Vérificateur d'ordonnance", "Modes officine"].map((n) =>
      `<div class="carte outil bientot"><span class="ic">⏳</span><span><h3>${n}</h3><p>Disponible dans l'appli iPhone</p></span></div>`).join("")}</div>`;
  $("#q-defi").addEventListener("click", lancerDefi);
  $("#q-annee").addEventListener("click", async () => {
    const ues = new Set(uesDeLAnnee(etat.annee, 0).map((u) => u.id));
    const cours = melanger(etat.resumes.filter((r) => ues.has(r.ue_id) && (etat.premium || !r.premium))).slice(0, 8);
    if (!cours.length) return toast("Aucune question accessible.");
    toast("Préparation de la série…");
    let qs = [];
    for (const r of cours) qs = qs.concat(melanger(await questionsDuCours(r.ue_id, r.partie_ordre, r.cours_ordre)).slice(0, 4));
    lancerSerie({ titre: "Série de mon année", questions: melanger(qs).slice(0, 20), couleur: "#0E9F5B" });
  });
}

/* ---------------------------------------------------------------- Profil */
function vueProfil(zone) {
  const p = etat.profil;
  zone.innerHTML = `<div class="entete-page"><div class="sur">Profil</div><h1>${esc(p.prenom || "Mon profil")}</h1><p>${esc(etat.session.user.email)}</p></div>
    <div class="carte" style="max-width:560px">
      <div class="champ"><label for="p-prenom">Prénom</label><input id="p-prenom" value="${esc(p.prenom)}"></div>
      <div class="champ"><label for="p-nom">Nom</label><input id="p-nom" value="${esc(p.nom)}"></div>
      <div class="champ"><label for="p-annee">Année d'études</label><select id="p-annee">${ANNEES.map((a) => `<option ${p.annee_etudes === a ? "selected" : ""}>${esc(a)}</option>`).join("")}</select></div>
      <div class="champ"><label for="p-fac">Faculté</label><select id="p-fac">${FACULTES.map((f) => `<option ${p.faculte === f ? "selected" : ""}>${esc(f)}</option>`).join("")}</select></div>
      <button class="bouton" id="p-ok">Enregistrer</button>
    </div>
    <div class="carte" style="max-width:560px;margin-top:14px"><h3>Abonnement</h3>
      <p>${etat.premium ? "Premium actif ✓ — tous les cours sont débloqués." : "Version gratuite : le premier cours de chaque matière. Premium s'active depuis l'appli iPhone et fonctionne aussi ici."}</p></div>
    <div style="max-width:560px;margin-top:14px;display:grid;gap:10px">
      <button class="bouton secondaire" id="p-deco">Se déconnecter</button>
      <a class="bouton discret" href="../aide.html" style="justify-content:flex-start">Aide et contact</a></div>`;
  $("#p-ok").addEventListener("click", async () => {
    const maj = { prenom: $("#p-prenom").value.trim(), nom: $("#p-nom").value.trim(), annee_etudes: $("#p-annee").value, faculte: $("#p-fac").value };
    const { error } = await sb.from("profils").update(maj).eq("id", etat.session.user.id);
    if (error) return toast("Enregistrement impossible.");
    Object.assign(etat.profil, maj);
    etat.annee = numeroAnnee(maj.annee_etudes); localStorage.setItem("coursAnnee", etat.annee);
    toast("Profil enregistré.");
    rendre();
  });
  $("#p-deco").addEventListener("click", async () => { await envoyerSuivi(); await sb.auth.signOut(); });
}

/* ---------------------------------------------------------------- Série de QCM */
function lancerSerie({ titre, questions, couleur, fin, melanger: doitMelanger = true, nomCours }) {
  if (!questions.length) return toast("Aucune question disponible.");
  const s = { liste: questions, i: 0, choix: new Set(), valide: false, justes: 0, ratees: [], termine: false };
  const couche = $("#couche");
  const fermer = () => { couche.innerHTML = ""; document.body.style.overflow = ""; envoyerSuivi(); rendre(); };
  document.body.style.overflow = "hidden";

  const affiche = () => {
    const q = s.liste[s.i];
    if (s.termine) {
      const pct = Math.round((s.justes / s.liste.length) * 100);
      couche.innerHTML = `<div class="plein" style="--teinte:${couleur}"><div class="plein-entete"><button class="bouton discret" id="x">✕ Fermer</button><b>${esc(titre)}</b></div>
        <div class="plein-corps resultat"><div class="score">${s.justes}/${s.liste.length}</div><h2>${pct >= 80 ? "Excellent !" : pct >= 50 ? "Bien joué" : "Continue, ça rentre !"}</h2>
          <p style="color:var(--doux)">Les questions ratées sont ajoutées à « Mes erreurs » et reviendront demain.</p>
          <div class="actions-serie" style="justify-content:center">${s.ratees.length ? '<button class="bouton petit" id="refaire">Refaire mes erreurs</button>' : ""}
            <button class="bouton petit secondaire" id="x2">Terminer</button></div></div></div>`;
      $("#x").onclick = fermer; $("#x2").onclick = fermer;
      $("#refaire")?.addEventListener("click", () => { couche.innerHTML = ""; lancerSerie({ titre, questions: [...s.ratees], couleur, nomCours }); });
      return;
    }
    const qrm = q.type === "qrm";
    const lettres = "ABCDEFGH";
    couche.innerHTML = `<div class="plein" style="--teinte:${couleur}">
      <div class="plein-entete"><button class="bouton discret" id="x">✕</button><div class="prog"><span style="width:${(s.i / s.liste.length) * 100}%"></span></div><b>${s.i + 1}/${s.liste.length}</b></div>
      <div class="plein-corps"><span class="etiquette" style="background:color-mix(in srgb, ${couleur} 15%, transparent);color:${couleur}">${qrm ? "QRM · plusieurs réponses" : "QCM · une réponse"}</span>
        <div style="color:var(--doux);font-size:13px;margin-top:8px">${esc(q.cours)}</div>
        <div class="enonce">${esc(q.enonce)}</div>
        <div class="choix">${q.reponses.map((rep, k) => {
          let cls = s.choix.has(k) ? "choisi" : "";
          if (s.valide) cls = q.bonnes.includes(k) ? "juste" : s.choix.has(k) ? "faux" : "";
          return `<button data-k="${k}" class="${cls}" ${s.valide ? "disabled" : ""}><span class="lettre">${lettres[k]}</span><span>${esc(rep)}</span></button>`;
        }).join("")}</div>
        <div id="corr"></div>
        <div class="actions-serie">${s.valide ? `<button class="bouton" id="suivant" style="background:${couleur}">${s.i + 1 < s.liste.length ? "Question suivante" : "Voir mon score"}</button>`
          : `<button class="bouton" id="valider" style="background:${couleur}" ${s.choix.size ? "" : "disabled"}>Valider</button>`}</div></div></div>`;
    $("#x").onclick = () => { if (s.i === 0 && !s.valide || confirm("Quitter la série ? Tes réponses sont déjà enregistrées.")) fermer(); };
    couche.querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => {
      const k = Number(b.dataset.k);
      if (qrm) s.choix.has(k) ? s.choix.delete(k) : s.choix.add(k); else { s.choix.clear(); s.choix.add(k); }
      affiche();
    }));
    if (s.valide) {
      const juste = s.dernierJuste;
      $("#corr").innerHTML = `<div class="correction ${juste ? "ok" : "ko"}"><b>${juste ? "Bonne réponse ✓" : "Pas tout à fait"}</b>
        ${juste ? "" : `<div>Réponse${q.bonnes.length > 1 ? "s" : ""} : ${q.bonnes.map((b) => lettres[b]).join(", ")}</div>`}
        ${q.explication ? `<div style="margin-top:6px">${esc(q.explication)}</div>` : ""}
        <div style="margin-top:10px"><button class="lien-bouton" id="signaler">Signaler une erreur</button></div></div>`;
      $("#signaler").onclick = () => signaler(q, nomCours || q.cours);
      $("#suivant").onclick = () => { s.i += 1; s.choix = new Set(); s.valide = false; if (s.i >= s.liste.length) { s.termine = true; fin?.(s.justes, s.liste.length); } affiche(); };
    } else {
      $("#valider").onclick = () => {
        const bonnes = new Set(q.bonnes);
        const juste = s.choix.size === bonnes.size && [...s.choix].every((k) => bonnes.has(k));
        s.valide = true; s.dernierJuste = juste;
        if (juste) s.justes += 1; else s.ratees.push(q);
        noter(q, juste);
        affiche();
      };
    }
  };
  if (doitMelanger) s.liste = melanger(s.liste);
  affiche();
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
    const { error } = await sb.from("signalements").insert({ lecon, element: q.enonce, message, question_id: q.id, ue_id: q.ue_id });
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
sb.auth.onAuthStateChange((evenement, session) => {
  const avant = etat.session?.user?.id;
  etat.session = session;
  if (!session) {
    etat.pret = false;
    Object.assign(etat, { profil: null, suivis: {}, questionsConnues: {} });
    etat.auth = { vue: "connexion", email: etat.auth.email, prenom: "", erreur: "", info: "", enCours: false };
    rendre();
    return;
  }
  if (avant === session.user.id && etat.pret) return;     // simple rafraîchissement du jeton
  etat.pret = false;
  rendre();
  // Hors du rappel : Supabase recommande de ne pas attendre d'autres appels à l'intérieur
  setTimeout(async () => {
    try { await chargerDonnees(); } catch (e) { console.error(e); toast("Certaines données n'ont pas pu être chargées."); }
    etat.profil = etat.profil || { prenom: "", nom: "", annee_etudes: "", faculte: "" };
    etat.pret = true;
    if (!location.hash) location.hash = "#/accueil";
    rendre();
  }, 0);
});
