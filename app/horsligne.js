/* PharmaKix web — mode hors ligne.
   - garde une copie locale (IndexedDB) des données du compte et des questions de ton année ;
   - si le réseau tombe, l'appli démarre quand même avec cette copie ;
   - les réponses données hors ligne sont gardées et envoyées au retour du réseau. */
"use strict";

const HL = (() => {
  let base = null;
  function ouvrir() {
    if (base) return base;
    base = new Promise((ok, ko) => {
      try {
        const r = indexedDB.open("pharmakix", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("kv");
        r.onsuccess = () => ok(r.result);
        r.onerror = () => ko(r.error);
      } catch (e) { ko(e); }
    });
    return base;
  }
  async function lire(cle) {
    try {
      const db = await ouvrir();
      return await new Promise((ok) => { const r = db.transaction("kv").objectStore("kv").get(cle); r.onsuccess = () => ok(r.result ?? null); r.onerror = () => ok(null); });
    } catch { return null; }
  }
  async function ecrire(cle, valeur) {
    try {
      const db = await ouvrir();
      await new Promise((ok) => { const t = db.transaction("kv", "readwrite"); t.objectStore("kv").put(valeur, cle); t.oncomplete = ok; t.onerror = ok; });
    } catch { /* stockage plein ou navigation privée : tant pis */ }
  }
  return { lire, ecrire };
})();

const horsLigne = { actif: false, demarreHorsLigne: false };
const estReseauKo = (e) => !navigator.onLine || /failed to fetch|networkerror|load failed|network request failed/i.test(String(e?.message || e || ""));

/* ---------------------------------------------------------------- Copie des données du compte */
const CHAMPS_COPIE = ["profil", "premium", "ues", "resumes", "flashDispo", "suivis", "annee", "admin", "progression", "notes", "semaine"];
async function sauverCopieCompte() {
  if (!etat.session || horsLigne.demarreHorsLigne) return;
  const u = etat.session.user;
  const copie = { le: Date.now(), user: { id: u.id, email: u.email, created_at: u.created_at },
    finAcces: etat.finAcces?.toISOString?.() || null, finEssai: etat.finEssai?.toISOString?.() || null };
  for (const k of CHAMPS_COPIE) copie[k] = etat[k];
  await HL.ecrire("compte", copie);
}
async function restaurerCopieCompte(uidAttendu) {
  const c = await HL.lire("compte");
  if (!c || (uidAttendu && c.user.id !== uidAttendu)) return null;
  for (const k of CHAMPS_COPIE) if (c[k] !== undefined) etat[k] = c[k];
  etat.finAcces = c.finAcces ? new Date(c.finAcces) : null;
  etat.finEssai = c.finEssai ? new Date(c.finEssai) : null;
  return c;
}

/* ---------------------------------------------------------------- Questions disponibles hors ligne */
async function questionsHorsLigne(k) {
  const tout = await HL.lire("questions-" + k);
  return Array.isArray(tout) ? tout : null;
}
async function garderQuestions(k, qs) { if (qs?.length) await HL.ecrire("questions-" + k, qs); }

// Télécharge en arrière-plan toutes les questions de l'année de l'étudiant (une fois par semaine au plus)
async function prechargerAnnee() {
  if (!navigator.onLine || navigator.connection?.saveData || !etat.annee) return;
  const marque = `prechargement-${etat.annee}`;
  const deja = await HL.lire(marque);
  if (deja && Date.now() - deja < 7 * 864e5) return;
  const ues = etat.ues.filter((u) => Number(u.annee) === Number(etat.annee)).map((u) => u.id);
  if (!ues.length) return;
  try {
    const qs = await chargerTout(() => sb.from("questions_cours").select(COLONNES_Q).in("ue_id", ues).order("id"));
    const parCours = {};
    for (const q of qs) (parCours[`${q.ue_id}-${q.partie_ordre}-${q.cours_ordre}`] ||= []).push(q);
    for (const [k, liste] of Object.entries(parCours)) await garderQuestions(k, liste);
    await HL.ecrire(marque, Date.now());
  } catch { /* on réessaiera au prochain lancement */ }
}

// Télécharge aussi les annales de l'année : le service worker en garde une copie, lisible hors connexion
async function prechargerAnnales() {
  if (!navigator.onLine || navigator.connection?.saveData || !etat.annee || !etat.premium) return;
  if (typeof ANNALES === "undefined") return;
  const marque = `prechargement-annales-${etat.annee}`;
  const deja = await HL.lire(marque);
  if (deja && Date.now() - deja < 7 * 864e5) return;
  const dossiers = [...new Set(etat.ues.filter((u) => Number(u.annee) === Number(etat.annee) && ANNALES[u.id]).map((u) => ANNALES[u.id]))];
  if (!dossiers.length) return;
  try {
    for (const d of dossiers) {
      const r = await fetch(`annales/${d}/index.json`);
      if (!r.ok) continue;
      const I = await r.json();
      for (const s of I.sessions || []) await fetch(`annales/${d}/${s.id}.json`).catch(() => {});
      await fetch(`annales/${d}/document.json`).catch(() => {});   // absent pour certaines matières : sans conséquence
      // les figures sont chiffrées : il faut les descendre aussi, sinon les annales
      // téléchargées s'ouvrent sans leurs schémas
      for (const f of I.figures || []) await fetch(`annales/${d}/img/${f}`).catch(() => {});
    }
    await HL.ecrire(marque, Date.now());
  } catch { /* on réessaiera au prochain lancement */ }
}

/* ---------------------------------------------------------------- Réponses en attente (gardées si l'onglet se ferme hors ligne) */
const cleAttente = () => "pk_attente_" + (etat.session?.user?.id || "");
function persisterAttente() {
  if (!etat.session) return;
  try {
    const lignes = {};
    for (const c of enAttente) if (etat.suivis[c]) lignes[c] = etat.suivis[c];
    localStorage.setItem(cleAttente(), JSON.stringify({ suivis: lignes, semaine: enAttenteSemaine }));
  } catch { /* rien */ }
}
function reprendreAttente() {
  try {
    const a = JSON.parse(localStorage.getItem(cleAttente()) || "null");
    if (!a) return;
    for (const [c, s] of Object.entries(a.suivis || {})) {
      const actuel = etat.suivis[c];
      if (!actuel || String(s.maj || "") > String(actuel.maj || "")) { etat.suivis[c] = s; enAttente.add(c); }
    }
    if (a.semaine?.total) {
      enAttenteSemaine.total += a.semaine.total; enAttenteSemaine.bonnes += a.semaine.bonnes || 0;
      if (!horsLigne.demarreHorsLigne) setTimeout(() => envoyerSemaine(), 2500);
    }
    localStorage.removeItem(cleAttente());
  } catch { /* rien */ }
}
function videAttenteSiEnvoye() {
  if (!enAttente.size && !enAttenteSemaine.total) { try { localStorage.removeItem(cleAttente()); } catch { /* rien */ } }
  else persisterAttente();
}

/* ---------------------------------------------------------------- Bandeau et retour du réseau */
function majBandeauReseau() {
  const ko = !navigator.onLine || horsLigne.demarreHorsLigne;
  horsLigne.actif = ko;
  document.documentElement.classList.toggle("hors-ligne", ko);
  let b = document.getElementById("bandeau-reseau");
  if (!ko) { b?.remove(); return; }
  if (!b) {
    b = document.createElement("div");
    b.id = "bandeau-reseau";
    b.setAttribute("role", "status");
    document.body.appendChild(b);
  }
  b.textContent = "Hors ligne · tes réponses seront envoyées au retour du réseau";
}
window.addEventListener("offline", majBandeauReseau);
window.addEventListener("online", () => {
  if (horsLigne.demarreHorsLigne) { location.reload(); return; }   // on se reconnecte proprement
  majBandeauReseau();
  envoyerSuivi?.();
  envoyerSemaine?.();
});
document.addEventListener("DOMContentLoaded", majBandeauReseau);

/* Démarrage sans réseau : on reprend la dernière copie du compte */
async function demarrerHorsLigne() {
  const c = await restaurerCopieCompte();
  if (!c) return false;
  horsLigne.demarreHorsLigne = true;
  etat.session = { user: c.user, horsLigne: true };
  etat.progression = etat.progression || { lecons_terminees: [], medicaments_difficiles: [], fiches_apprises: [], medicaments_rates: [], streak_jours: 1 };
  etat.notes = etat.notes || {};
  etat.profil = etat.profil || { prenom: "", nom: "", annee_etudes: "", faculte: "" };
  reprendreAttente();
  etat.pret = true;
  if (!location.hash) location.hash = "#/accueil";
  majBandeauReseau();
  rendre();
  return true;
}
