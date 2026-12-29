/* PharmaKix web — coquille, accueil, onglets Cours / Révision / Quiz / Profil, recherche, progression et badges */
"use strict";

/* ---------------------------------------------------------------- Couleurs et icônes (équivalents des symboles de l'appli) */
const COULEURS_IOS = { cyan: "#32ADE6", purple: "#AF52DE", red: "#FF3B30", green: "#34C759", orange: "#FF9500", indigo: "#5856D6",
  teal: "#30B0C7", brown: "#A2845E", mint: "#00C7BE", pink: "#FF2D55", yellow: "#E0A800", blue: "#007AFF", gray: "#8E8E93" };
const couleurNommee = (c) => COULEURS_IOS[c] || (c?.startsWith("#") ? c : "#0D7340");
const EMOJIS = { "lungs.fill": "🫁", "brain.head.profile": "🧠", "brain": "🧠", "heart.fill": "❤️", "allergens.fill": "🦠", "drop.fill": "💧",
  "pills.fill": "💊", "cross.case.fill": "🧰", "bandage.fill": "🩹", "fork.knife": "🍽️", "heart.text.square.fill": "🤰", "hand.raised.fill": "✋",
  "drop.circle.fill": "💧", "building.columns.fill": "🏛️", "books.vertical.fill": "📚", "star.fill": "⭐", "book.fill": "📖",
  "exclamationmark.triangle.fill": "⚠️", "stethoscope": "🩺", "magnifyingglass": "🔍", "leaf.fill": "🌿", "person.2.fill": "👥",
  "checkmark.seal.fill": "✅", "calendar": "📅", "syringe.fill": "💉", "shield.fill": "🛡️", "questionmark.bubble.fill": "💬",
  "lightbulb.fill": "💡", "camera.macro": "🌱", "exclamationmark.shield.fill": "⚠️", "checkmark.shield.fill": "🛡️", "doc.text.fill": "📄" };
const emoji = (icone, defaut = "📘") => EMOJIS[icone] || defaut;

/* ---------------------------------------------------------------- Contenus chargés à la demande */
const cacheContenu = {};
function contenu(cle, fabrique) {
  if (!cacheContenu[cle]) cacheContenu[cle] = fabrique().catch((e) => { delete cacheContenu[cle]; throw e; });
  return cacheContenu[cle];
}
// Le contenu payant des fiches et des cas n'est plus lisible directement :
// il passe par une fonction SQL qui verifie le droit d'acces de l'appelant.
const contenuProtege = async (fn, id) => {
  const { data, error } = await sb.rpc(fn, { p_id: id });
  if (error) throw error;
  return data || null;
};
const tout = (table, colonnes = "*", ordre) => () => chargerTout(() => { let r = sb.from(table).select(colonnes); if (ordre) r = r.order(ordre); return r; });

/* ---------------------------------------------------------------- Progression partagée avec l'appli */
async function chargerExtras() {
  const uid = etat.session.user.id;
  const [prog, notes] = await Promise.all([
    sb.from("progression").select("*").eq("user_id", uid).maybeSingle(),
    sb.from("notes_lecon").select("lecon, texte, maj")
  ]);
  etat.progression = prog.data || { lecons_terminees: [], medicaments_difficiles: [], fiches_apprises: [], streak_jours: 0, derniere_ouverture: null };
  for (const k of ["lecons_terminees", "medicaments_difficiles", "fiches_apprises", "medicaments_rates"]) etat.progression[k] = etat.progression[k] || [];
  await chargerSemaine().catch(() => {});
  etat.notes = {};
  (notes.data || []).forEach((n) => (etat.notes[n.lecon] = n.texte));
  // Série de jours : un jour d'ouverture de plus si la dernière visite date d'hier
  const jour = (d) => d.toISOString().slice(0, 10);
  const aujourdhui = jour(new Date());
  const hier = jour(new Date(Date.now() - 864e5));
  const p = etat.progression;
  if (p.derniere_ouverture !== aujourdhui) {
    p.streak_jours = p.derniere_ouverture === hier ? (p.streak_jours || 0) + 1 : 1;
    p.derniere_ouverture = aujourdhui;
    majProgression({ streak_jours: p.streak_jours, derniere_ouverture: aujourdhui });
  }
}
async function majProgression(champs) {
  Object.assign(etat.progression, champs);
  if (!etat.session) return;
  await sb.from("progression").update({ ...champs, updated_at: new Date().toISOString() }).eq("user_id", etat.session.user.id);
}
function basculerDansListe(champ, valeur) {
  const liste = new Set(etat.progression[champ] || []);
  liste.has(valeur) ? liste.delete(valeur) : liste.add(valeur);
  majProgression({ [champ]: [...liste] });
  return liste.has(valeur);
}
function finDeSerie(justes, total) {
  const n = Number(localStorage.getItem("seriesFinies") || 0) + 1;
  localStorage.setItem("seriesFinies", n);
  if (total >= 10 && justes === total) localStorage.setItem("sansFaute", "1");
}

/* ---------------------------------------------------------------- Premium */
const estPremium = () => etat.premium;
/* Jours restants d'essai gratuit (0 si pas d'essai en cours) */
// Durée de l'essai offert, en jours : doit suivre duree_essai() côté Supabase
const DUREE_ESSAI_J = 3;
const joursEssai = () => (!etat.finAcces && etat.finEssai && etat.finEssai > new Date() ? Math.ceil((etat.finEssai - new Date()) / 864e5) : 0);
const essaiTermine = () => !etat.premium && etat.finEssai && etat.finEssai <= new Date();
function paywall(nom = "Cette fonction") {
  mesurer("paywall", { nom: String(nom).slice(0, 60) });
  const fond = document.createElement("div");
  fond.className = "fenetre-fond";
  fond.innerHTML = `<div class="fenetre premium-fenetre"><div class="premium-badge">Premium</div>
    <h3>${esc(nom)} : réservé à Premium</h3>${essaiTermine() ? '<p><b>Ton essai gratuit est terminé.</b> Ta progression est conservée.</p>' : ""}
    <p>Tous les cours et QCM de fac, les fiches, les leçons, les cas pratiques, les annales corrigées et tous les modes de jeu.</p>
    <p class="pw-prix">Dès <b>24,99 €</b> le semestre, en paiement unique.</p>
    <button class="bouton" id="pw-offre">Voir les offres</button>
    <button class="lien-discret" id="pw-ok">Plus tard</button></div>`;
  document.body.appendChild(fond);
  fond.addEventListener("click", (e) => { if (e.target === fond || e.target.id === "pw-ok") fond.remove(); });
  fond.querySelector("#pw-offre").onclick = () => { fond.remove(); location.hash = "#/premium"; };
}
/* ---------------------------------------------------------------- Rappel de fin d'essai (J-2 et J-1) */
const titreFinEssai = (j) => (j <= 1 ? "Dernier jour de ton essai gratuit" : "Plus que 2 jours d'essai gratuit");
// Bandeau en haut de toutes les pages, bien visible sur téléphone
function bandeauFinEssai(onglet) {
  const j = joursEssai();
  if (!j || j > 2 || onglet === "premium") return "";
  return `<a class="rappel-essai ${j <= 1 ? "urgent" : ""}" href="#/premium"><span class="rappel-essai-ic">⏳</span>
    <span class="rappel-essai-t"><b>${titreFinEssai(j)}</b><small>Garde l'accès à tous tes cours, fiches et annales : dès 24,99 € le semestre.</small></span>
    <span class="rappel-essai-bouton">Continuer</span></a>`;
}
// Fenêtre montrée une fois par jour, à J-2 puis à J-1
function fenetreFinEssai() {
  const j = joursEssai();
  if (!j || j > 2 || location.hash.startsWith("#/premium") || document.querySelector(".fenetre-fond")) return;
  const cle = `pk_rappel_essai_${j}`;
  try { if (localStorage.getItem(cle)) return; localStorage.setItem(cle, "1"); } catch { return; }
  const faites = Object.keys(etat.suivis || {}).length;
  mesurer("rappel_essai", { jours: j });
  const fond = document.createElement("div");
  fond.className = "fenetre-fond";
  fond.innerHTML = `<div class="fenetre premium-fenetre"><div class="premium-badge">${j <= 1 ? "Dernier jour" : "J-2"}</div>
    <h3>${titreFinEssai(j)}</h3>
    ${faites ? `<p>Tu as déjà travaillé <b>${faites} question${faites > 1 ? "s" : ""}</b> pendant ton essai. Ta progression est gardée, quoi que tu choisisses.</p>` : "<p>Ta progression est gardée, quoi que tu choisisses.</p>"}
    <p>À la fin de l'essai, seul le premier cours de chaque matière reste ouvert. Avec Premium, tu gardes tous les cours, les fiches et les annales corrigées.</p>
    <p class="pw-prix"><b>24,99 €</b> le semestre ou <b>39,99 €</b> l'année, en paiement unique, sans abonnement.</p>
    <button class="bouton" id="fe-offre">Voir les offres</button>
    <button class="lien-discret" id="fe-ok">Plus tard</button></div>`;
  document.body.appendChild(fond);
  fond.addEventListener("click", (e) => { if (e.target === fond || e.target.id === "fe-ok") fond.remove(); });
  fond.querySelector("#fe-offre").onclick = () => { mesurer("rappel_essai_clic", { jours: j }); fond.remove(); location.hash = "#/premium"; };
}

const cadenas = (libre) => (libre ? "" : '<span class="cadenas" title="Premium">🔒</span>');

/* ---------------------------------------------------------------- Rendu et navigation */
// Les annales ne sont plus un onglet : on y entre par Cours, qui les propose dans ses segments.
const ONGLETS = [["accueil", "Accueil"], ["revision", "Révision"], ["cours", "Cours"], ["quiz", "Quiz"], ["messages", "Messages"], ["profil", "Profil"], ["internat", "Internat"]];
// Barre latérale (ordinateur, tablette à l'horizontale) : les annales ont leur propre entrée, juste au-dessus de Messages.
// La barre du bas (téléphone) garde ses six onglets : les annales y restent sous Cours.
const ONGLETS_LATERAUX = ONGLETS.flatMap((o) => (o[0] === "messages" ? [["annales", "Annales"], o] : [o]));
/* Dans l'espace internat, la navigation se réduit à l'internat et au profil : tout le reste de
   l'espace étudiant disparaît tant qu'on n'a pas quitté le mode. */
const ONGLETS_INTERNAT = [["internat", "Internat"], ["profil", "Profil"]];
/* Le mode reste actif quand on passe sur le profil : on n'en sort que par « Quitter l'internat ». */
const modeInternat = () => { try { return localStorage.getItem("pk_internat") === "1"; } catch { return false; } };
const entrerInternat = () => { try { localStorage.setItem("pk_internat", "1"); } catch { /* rien */ } };
function quitterInternat() {
  try { localStorage.removeItem("pk_internat"); } catch { /* rien */ }
  location.hash = "#/accueil";
}
/* L'espace se parcourt avec ou sans accès : c'est vueInternat qui décide de montrer
   la matière ou l'annonce « bientôt ». */
const dansInternat = (onglet) => onglet === "internat" || (modeInternat() && onglet === "profil");
/* L'onglet est visible par tout le monde : sans accès, l'espace se parcourt mais chaque
   rubrique annonce qu'elle arrive. C'est la vitrine de l'offre, pas une fuite de contenu :
   vueInternat n'affiche aucune matière tant que l'accès n'est pas acquis. */
const sansInternatFerme = (onglets) => onglets;

function rendre() {
  const racine = $("#racine");
  appliquerTheme();
  if (!etat.session) { racine.innerHTML = vueAuth(); brancherAuth(); return; }
  if (!etat.pret) { racine.innerHTML = '<div class="chargement-page"><img src="../logo.svg" alt="" width="64" height="64"><p>Chargement de ton espace…</p></div>'; return; }
  // Année d'études et faculté : les deux sont demandées avant d'entrer dans l'espace
  const anneeConnue = numeroAnnee(etat.profil.annee_etudes) || ANNEES.slice(5).includes(etat.profil.annee_etudes);
  if (!anneeConnue || !String(etat.profil.faculte || "").trim()) { racine.innerHTML = vueChoixEtudes(); brancherChoixEtudes(); return; }
  const [chemin, requete] = location.hash.replace(/^#\/?/, "").split("?");
  const route = (chemin || "accueil").split("/").map(decodeURIComponent);
  // Le mode tuteur est réservé aux comptes administrateurs ; la base le vérifie aussi.
  if (route[0] === "tuteur" && !etat.admin) { location.replace("#/accueil"); return; }
  const onglet = route[0];
  racine.innerHTML = coquille(onglet);
  brancherCoquille();
  const zone = $(".principal-contenu");
  const vues = { accueil: vueAccueil, cours: vueCours, revision: vueRevision, quiz: vueQuiz, annales: vueToutesAnnales, agenda: vueAgenda, "tp-infectio": vueTPInfectio, messages: vueMessages, profil: vueProfil, recherche: vueRecherche, premium: vuePremium, admin: vueAdmin, discussion: vueDiscussion, internat: vueInternat, tuteur: vueTuteur, biodiversite: vueSchemasBiodiv, "tp-pharmaco": vueTPPharmaco };
  const vue = vues[onglet] || vueAccueil;
  Promise.resolve(vue(zone, route.slice(1), new URLSearchParams(requete || ""))).catch((e) => {
    console.error(e);
    zone.innerHTML = '<div class="vide">Impossible de charger cette page. Vérifie ta connexion puis réessaie.</div>';
  });
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", () => {
  // Changer de page ferme une série ou un jeu resté ouvert
  if ($("#couche").innerHTML) { $("#couche").innerHTML = ""; document.body.style.overflow = ""; }
  document.querySelectorAll(".fenetre-fond, .disc-fond").forEach((f) => f.remove());
  if (etat.session && etat.pret) rendre();
});

function coquille(onglet) {
  const dues = nombreDues();
  // Sur téléphone, les annales vivent sous Cours : c'est cet onglet qui s'allume quand on y est.
  const lien = ([id, nom], cls, lateral) => `<a class="${cls} ${(onglet === "agenda" ? "accueil" : lateral || onglet !== "annales" ? onglet : "cours") === id ? "actif" : ""}" href="#/${id}">${ICONES[id]}<span>${nom}</span>${id === "revision" && dues ? `<span class="pastille">${dues}</span>` : ""}${id === "messages" && etat.nonLus > 0 ? `<span class="pastille">${etat.nonLus > 9 ? "9+" : etat.nonLus}</span>` : ""}</a>`;
  const p = etat.progression || {};
  const initiale = (etat.profil.prenom || etat.session.user.email || "?")[0].toUpperCase();
  const internat = dansInternat(onglet);
  /* Dans l'internat, la barre latérale ne garde plus les onglets de l'espace étudiant :
     elle liste les rubriques du concours, puis le profil et la sortie. */
  const rubriqueOuverte = (location.hash.replace(/^#\/?/, "").split("?")[0].split("/")[1] || "") || RUBRIQUES_INTERNAT[0].cle;
  const lienRubrique = (r) => `<a class="nav-lien ${onglet === "internat" && r.cle === rubriqueOuverte ? "actif" : ""}" href="#/internat/${r.cle}"><span class="nav-emoji" aria-hidden="true">${r.emoji}</span><span>${esc(r.nom)}</span></a>`;
  const lateraux = internat ? [["profil", "Profil"]] : sansInternatFerme(ONGLETS_LATERAUX);
  const basses = internat ? ONGLETS_INTERNAT : sansInternatFerme(ONGLETS);
  return `<div class="appli${internat ? " mode-internat" : ""}">
    <aside class="barre-laterale"><a class="logo" href="${internat ? "#/internat" : "#/accueil"}"><img src="../logo.svg" alt="">PharmaKix${internat ? ' <span class="logo-internat">Internat</span>' : ""}</a>
      ${internat ? RUBRIQUES_INTERNAT.map(lienRubrique).join("") + '<div class="nav-separation"></div>' : ""}
      ${lateraux.map((l) => lien(l, "nav-lien", true)).join("")}
      ${internat ? '<button class="nav-lien nav-quitter" id="quitter-internat" type="button">' + ICONES.accueil + "<span>Quitter l'internat</span></button>" : ""}

      ${etat.admin && !internat ? `<a class="nav-lien ${onglet === "tuteur" ? "actif" : ""}" href="#/tuteur"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg><span>Mode tuteur</span></a>` : ""}
      ${etat.admin && !internat ? `<a class="nav-lien ${onglet === "admin" ? "actif" : ""}" href="#/admin"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg><span>Statistiques</span></a>` : ""}
      ${!etat.finAcces && !internat ? `<a class="encart-premium" href="#/premium">
        <span class="encart-sur">${joursEssai() ? `Essai gratuit · ${joursEssai()} j restant${joursEssai() > 1 ? "s" : ""}` : "Version gratuite"}</span>
        <b>Devenir Premium</b>
        <small>Tous les cours, les fiches et les annales corrigées. Dès 24,99 € le semestre.</small>
        <span class="encart-bouton">Voir les offres <span aria-hidden="true">→</span></span></a>` : ""}
      <div class="bas"><a class="mini-profil" href="#/profil"><span class="avatar">${esc(initiale)}</span>
        <span><b>${esc(etat.profil.prenom || "Mon profil")}</b><small>${joursEssai() ? `Essai gratuit · ${joursEssai()} j` : etat.premium ? "Premium ✦" : "Version gratuite"}</small></span></a></div></aside>
    <main class="principal">
      <div class="barre-haut"><a class="logo-mobile-haut" href="${internat ? "#/internat" : "#/accueil"}"><img src="../logo.svg" alt="">PharmaKix${internat ? ' <span class="logo-internat">Internat</span>' : ""}</a>
        ${internat ? "" : `<form class="recherche-globale" id="form-recherche" role="search"><span>🔍</span>
          <input id="champ-recherche" type="search" placeholder="Rechercher un médicament, une leçon, un cours…" autocomplete="off"></form>`}
        ${internat ? '<button class="essai-pastille quitter-pastille" id="quitter-internat-haut" type="button">Quitter l\'internat</button>'
          : joursEssai() ? `<a class="essai-pastille" href="#/premium" title="Essai gratuit : accès complet">🎁 Essai · ${joursEssai()} j</a>` : !etat.premium ? `<a class="essai-pastille premium-pastille" href="#/premium">Premium</a>` : ""}
        <span class="flamme" title="Jours de suite">🔥 ${p.streak_jours || 1}</span></div>
      ${internat ? "" : bandeauFinEssai(onglet)}
      <div class="principal-contenu"></div></main>
    <nav class="barre-bas">${basses.map((l) => lien(l, "")).join("")}</nav></div>`;
}
function brancherCoquille() {
  for (const b of document.querySelectorAll("#quitter-internat, #quitter-internat-haut")) b.onclick = quitterInternat;
  const recherche = $("#form-recherche");
  if (!recherche) return;          // espace internat : pas de barre de recherche ni de rappel d'essai
  fenetreFinEssai();
  recherche.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = $("#champ-recherche").value.trim();
    if (q) location.hash = "#/recherche?q=" + encodeURIComponent(q);
  });
}

/* Composants communs */
const tuile = ({ href, id, titre, detail, icone, couleur, libre = true, classe = "" }) =>
  `<${href ? `a href="${href}"` : `button type="button" ${id ? `id="${id}"` : ""}`} class="tuile ${classe}" style="--c:${couleur}">
    <span class="tuile-ic">${icone}</span><span class="tuile-txt"><b>${titre}</b><small>${detail}</small></span>${cadenas(libre)}</${href ? "a" : "button"}>`;
const titreSection = (texte, icone, couleur = "var(--accent-txt)") => `<h2 class="section-titre" style="--c:${couleur}"><span>${icone}</span>${texte}</h2>`;
const entete = (sur, titre, texte = "", couleur) => `<div class="entete-page"><div class="sur" ${couleur ? `style="color:${couleur}"` : ""}>${sur}</div><h1>${titre}</h1>${texte ? `<p>${texte}</p>` : ""}</div>`;

/* ---------------------------------------------------------------- Accueil */
async function vueAccueil(zone) {
  const prenom = etat.profil.prenom;
  const h = new Date().getHours();
  const salut = h < 5 || h >= 18 ? "Bonsoir" : "Bonjour";
  const dues = nombreDues(), erreurs = nombreErreurs();
  const defiFait = localStorage.getItem("defiFait") === new Date().toDateString();
  const derniere = JSON.parse(localStorage.getItem("derniereLecon") || "null");
  const serie = etat.progression?.streak_jours || 1;
  zone.innerHTML = `
    <div class="accueil-haut"><div><div class="sur">${new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</div>
      <div class="salut-ligne"><h1>${salut}${prenom ? ", " + esc(prenom) : ""} 👋</h1><span id="acc-ligue"></span></div>
      <p class="gris">🔥 ${serie} jour${serie > 1 ? "s" : ""} de suite · ${esc(etat.profil.annee_etudes)} · semestre ${semestreEnCours()}</p></div></div>
    <div id="installer"></div>
    <div id="invit-notif"></div>
    <div class="carte ag-accueil" id="ag-aujourdhui"><div class="squelette"></div></div>
    <div class="grille-accueil">
      <div class="carte carte-heros defi"><div class="etiq">⚡ Défi du jour</div>
        <h3>${defiFait ? "Défi réussi aujourd'hui ✓" : "5 questions de ton année"}</h3>
        <p>${defiFait ? "Reviens demain pour un nouveau défi." : "Les mêmes questions pour toute ta promo, aujourd'hui seulement."}</p>
        <button class="bouton" id="lancer-defi">${defiFait ? "Le refaire" : "Relever le défi"}</button></div>
      <div class="carte med-jour" id="med-jour"><div class="etiq vert">💊 Médicament du jour</div><div class="squelette"></div></div>
    </div>
    <a class="carte defi-promo" href="#/quiz/duels"><span class="defi-promo-ic">⚔️</span>
      <span class="defi-promo-t"><small>NOUVEAU · ENTRE ÉTUDIANTS</small><b>Défie un ami sur tes cours</b><span>Choisis une matière ou des cours précis : mêmes questions, le meilleur score gagne.</span></span><span class="fin">Défier ›</span></a>
    <div class="grille-stats">
      <a class="stat" href="#/revision"><span class="stat-ic" style="--c:#0D7340">🗓️</span><b>${dues}</b><small>à revoir aujourd'hui</small></a>
      <a class="stat" href="#/revision/erreurs"><span class="stat-ic" style="--c:#FF3B30">↩︎</span><b>${erreurs}</b><small>erreurs à reprendre</small></a>
      <a class="stat" href="#/cours/lecons"><span class="stat-ic" style="--c:#5856D6">📖</span><b>${etat.progression?.lecons_terminees.length || 0}</b><small>leçons terminées</small></a>
      <a class="stat" href="#/profil"><span class="stat-ic" style="--c:#FF9500">✓</span><b>${Object.keys(etat.suivis).length}</b><small>questions travaillées</small></a>
    </div>
    ${carteObjectif()}
    ${derniere && localStorage.getItem("derniereLeconMasquee") !== derniere.id ? `<div class="continuer-bloc"><a class="carte continuer" href="#/cours/lecons/${encodeURIComponent(derniere.matiere)}/${encodeURIComponent(derniere.id)}">
      <span class="tuile-ic" style="--c:#0D7340">▶</span><span><small class="gris">Reprendre ta leçon</small><b>${esc(derniere.nom)}</b></span><span class="fin">›</span></a>
      <button class="continuer-x" id="continuer-x" type="button" aria-label="Ne plus afficher ce rappel" title="Ne plus afficher">✕</button></div>` : ""}
    ${titreSection("Mes matières de fac", "🎓")}
    <div class="grille" id="mes-matieres"></div>
    <div class="carte anecdote" id="anecdote"><div class="squelette"></div></div>`;
  $("#continuer-x")?.addEventListener("click", () => {
    try { localStorage.setItem("derniereLeconMasquee", derniere.id); } catch {}
    $(".continuer-bloc")?.remove();
  });
  $("#lancer-defi").addEventListener("click", lancerDefi);
  brancherObjectif();
  remplirInstallation();
  remplirInvitationNotif().catch(() => {});
  remplirCarteLigue();
  setTimeout(() => { if (location.hash.replace(/^#\/?/, "").split("/")[0] in { "": 1, accueil: 1 }) lancerVisite(); }, 700);
  remplirAujourdhui().catch(() => { const b = $("#ag-aujourdhui"); if (b) b.remove(); });
  const ues = uesDeLAnnee(etat.annee, semestreEnCours());
  $("#mes-matieres").innerHTML = ues.length ? ues.map(carteMatiere).join("") : `<div class="carte vide" style="grid-column:1/-1">Pas encore de QCM pour ton semestre. <a href="#/cours">Voir toutes les matières</a></div>`;

  const indexDuJour = (n) => { const d = new Date(); return (d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()) % n; };
  contenu("medicaments", tout("medicaments", "*", "nom")).then((meds) => {
    if (!meds.length || !$("#med-jour")) return;
    const m = meds[indexDuJour(meds.length)];
    $("#med-jour").innerHTML = `<div class="etiq vert">💊 Médicament du jour</div><h3>${esc(m.nom)}</h3>
      <p class="gris">${esc(m.classe)}${m.noms_commerciaux?.length ? " · " + esc(m.noms_commerciaux.slice(0, 2).join(", ")) : ""}</p>
      <p>${esc(m.indication)}</p><a class="lien-fleche" href="#/revision/medicaments/${encodeURIComponent(m.id)}">Voir la fiche ›</a>`;
  }).catch(() => {});
  contenu("anecdotes", tout("anecdotes", "titre,texte,icone,couleur", "titre")).then((a) => {
    if (!a.length || !$("#anecdote")) return;
    const COUL = { orange: "#FF9500", blue: "#007AFF", purple: "#AF52DE", gray: "#8E8E93", green: "#34C759", red: "#FF3B30", pink: "#FF2D55", teal: "#30B0C7", yellow: "#FFCC00", indigo: "#5856D6", mint: "#00C7BE", brown: "#A2845E" };
    let i = indexDuJour(a.length);
    const afficher = () => {
      const x = a[i];
      const c = COUL[x.couleur] || "#FF9500";
      $("#anecdote").style.setProperty("--c", c);
      $("#anecdote").innerHTML = `<div class="sv-tete"><span class="sv-ic">💡</span><span class="sv-etiq">Le saviez-vous ?</span><button class="sv-autre" id="sv-autre" aria-label="Autre anecdote">Une autre ↻</button></div>
        <p class="sv-texte"><b>${esc(x.titre)}</b> ${esc(x.texte)}</p>`;
      $("#sv-autre").addEventListener("click", () => { i = (i + 1 + Math.floor(Math.random() * (a.length - 1))) % a.length; afficher(); });
    };
    afficher();
  }).catch(() => {});
}

/* ---------------------------------------------------------------- Cours : cours de fac et leçons PharmaKix */
function vueCours(zone, route, params) {
  if (route[0] === "lecons") return vueLecons(zone, route.slice(1));
  if (route[0] === "agenda") { location.replace("#/agenda" + (route[1] ? "/" + route[1] : "")); return; }  // ancien lien : l'emploi du temps vit sur l'accueil
  if (route[0] && (route[1] === "annales" || route[1] === "ed")) return vueAnnales(zone, Number(route[0]), route.slice(2), route[1]);
  if (route[0] && route[1] && route[2]) return vuePageCours(zone, Number(route[0]), Number(route[1]), Number(route[2]));
  if (route[0]) return vueMatiere(zone, Number(route[0]));
  const annees = [...new Set(etat.ues.filter((u) => etat.resumes.some((r) => r.ue_id === u.id)).map((u) => u.annee))].sort();
  /* Comptes administrateurs : l'onglet s'ouvre sur toutes les années d'un coup, comme les annales,
     tant qu'ils n'ont pas choisi une année eux-mêmes sur cet appareil. Rien ne change pour les étudiants. */
  const choix = etat.admin && !localStorage.getItem("coursAnnee") ? 0 : etat.annee;
  // La matière CSP n'existe qu'au semestre 1 de 4e année
  const matieres = (a, s) => [...uesDeLAnnee(a, s), ...(a === 4 && s === 1 ? [ueParId(UE_CSP_COURS)] : [])];
  const blocSemestres = (a, avecAnnee) => [1, 2].map((s) => ({ s, ues: matieres(a, s) })).filter((x) => x.ues.length)
    .map((x) => `${titreSection(avecAnnee ? `${a}${a === 1 ? "re" : "e"} année · semestre ${x.s}` : `Semestre ${x.s}`,
      !avecAnnee && x.s === semestreEnCours() ? "📍" : "📅")}<div class="grille">${x.ues.map(carteMatiere).join("")}</div>`).join("");
  zone.innerHTML = `${entete("Cours", "Mes cours")}
    ${ongletsCours("fac")}
    <div class="puces">${annees.map((a) => `<button class="puce ${a === choix ? "actif" : ""}" data-a="${a}">${a}<sup>e</sup> année</button>`).join("")}
      <button class="puce ${!choix ? "actif" : ""}" data-a="0">Toutes</button></div>
    ${choix ? blocSemestres(choix) || '<div class="vide">Pas encore de matière pour cette année.</div>'
      : annees.map((a) => blocSemestres(a, true)).join("") || '<div class="vide">Pas encore de matière.</div>'}`;
  zone.querySelectorAll("[data-a]").forEach((b) => b.addEventListener("click", () => {
    etat.annee = Number(b.dataset.a); localStorage.setItem("coursAnnee", etat.annee); rendre();
  }));
}

/* ---------------------------------------------------------------- Révision */
async function vueRevision(zone, route) {
  const sous = { erreurs: vueErreurs, infectio: vueInfectio, medicaments: vueMedicaments, memos: vueMemos, schemas: vueSchemas, glossaire: vueGlossaire,
    fiches: vueFichesPratiques, calculatrice: vueCalculatrice, notes: vueNotes,
    structures: vueStructures, voies: vueVoies };
  if (sous[route[0]]) return sous[route[0]](zone, route.slice(1));
  const dues = ancragesDuJour();
  const attente = ancragesEnAttente();
  const pause = enPause();
  const regl = lireReglagesAncrage();
  const nbErr = nombreErreurs();
  zone.innerHTML = `${entete("Révision", "Réviser")}
    <div class="carte carte-heros carte-ancrage"><button class="reglage-ancrage" id="reglage-anc" aria-label="Réglages des ancrages" title="Réglages des ancrages">⚙️</button>
      <div class="etiq">🗓️ À revoir aujourd'hui</div>
      <h3>${pause ? "Ancrages en pause ⏸️" : dues.length ? `${dues.length} question${dues.length > 1 ? "s" : ""} t'attend${dues.length > 1 ? "ent" : ""}` : "Rien à revoir aujourd'hui 🎉"}</h3>
      <p>${pause ? `Tes révisions reprennent ${regl.pause.fin ? "le " + new Date(regl.pause.fin).toLocaleDateString("fr-FR", { day: "numeric", month: "long" }) : "quand tu les relances"}, avec les dates décalées d'autant.`
        : dues.length ? `Révision espacée : chaque bonne réponse repousse la question (${regl.delais.join(", ")} jours).${attente > 0 ? ` ${attente} autre${attente > 1 ? "s" : ""} en attente : la limite de ${regl.max} nouveaux par jour est atteinte.` : ""}`
        : "Les questions ratées reviennent ici au bon moment."}</p>
      ${!pause && dues.length ? '<button class="bouton" id="revoir">Commencer</button>' : ""}${pause ? '<button class="bouton" id="reprendre-anc">Reprendre maintenant</button>' : ""}</div>
    ${titreSection("Aujourd'hui", "☀️", "#FF9500")}
    <div class="tuiles">
      ${tuile({ href: "#/revision/erreurs", titre: "Mes erreurs", detail: nbErr ? `${nbErr} à reprendre` : "Rien à reprendre", icone: "↩︎", couleur: "#FF3B30" })}
    </div>
    ${titreSection("Apprendre", "📖")}
    <div class="tuiles">
      ${tuile({ href: "#/revision/medicaments", titre: "Fiches médicaments", detail: "Mécanismes, posologies…", icone: "💊", couleur: "#0D7340" })}
      ${tuile({ href: "#/revision/infectio", titre: "Infectiologie", detail: "Bactéries, virus, parasites, champignons", icone: "🦠", couleur: "#D9404D" })}
      ${tuile({ href: "#/revision/memos", titre: "Mémos", detail: "Astuces pour retenir", icone: "🧠", couleur: "#AF52DE" })}
      ${tuile({ href: "#/revision/schemas", titre: "Schémas et tableaux", detail: "Pour visualiser", icone: "📊", couleur: "#30B0C7" })}
      ${tuile({ href: "#/revision/structures", titre: "Structures chimiques", detail: "Reconnaître une molécule", icone: "⬡", couleur: "#5856D6" })}
      ${tuile({ href: estPremium() ? "#/revision/voies" : null, id: "t-voies", titre: "Voies d'administration", detail: "12 voies expliquées", icone: "💉", couleur: "#007AFF", libre: estPremium() })}
      ${tuile({ href: "#/revision/fiches", titre: "Fiches conseil", detail: "Conseils, plantes, vaccins", icone: "🌿", couleur: "#34C759" })}
      ${tuile({ href: estPremium() ? "#/revision/glossaire" : null, id: "t-glo", titre: "Glossaire", detail: "Termes et abréviations", icone: "📚", couleur: "#007AFF", libre: estPremium() })}
    </div>
    ${titreSection("Outils", "🛠️", "#8E8E93")}
    <div class="tuiles">
      ${tuile({ href: estPremium() ? "#/revision/calculatrice" : null, id: "t-calc", titre: "Calculatrice de doses", detail: "Poids, clairance, perfusion", icone: "🧮", couleur: "#FF9500", libre: estPremium() })}
      ${tuile({ href: "#/revision/notes", titre: "Mes notes", detail: "Tes notes sur les leçons", icone: "📝", couleur: "#FF9500" })}
    </div>`;
  $("#t-glo")?.addEventListener("click", () => paywall("Le glossaire"));
  $("#t-voies")?.addEventListener("click", () => paywall("Les voies d'administration"));
  $("#t-calc")?.addEventListener("click", () => paywall("La calculatrice de doses"));
  $("#reglage-anc")?.addEventListener("click", () => fenetreReglagesAncrage(() => vueRevision(zone, route)));
  $("#reprendre-anc")?.addEventListener("click", async () => { await reprendreAncrages(); toast("Révisions relancées ✓"); vueRevision(zone, route); });
  $("#revoir")?.addEventListener("click", async () => {
    const qs = await questionsParCles(dues.map((s) => s.cle));
    lancerSerie({ titre: "À revoir", questions: melanger(qs).slice(0, 30), couleur: "#0D7340" });
  });
}

/* Réglages des ancrages : nombre de nouveaux par jour, fréquence de retour, pause (vacances) */
function fenetreReglagesAncrage(apres) {
  const r = lireReglagesAncrage();
  const MAXS = [5, 10, 20, 30, 50, 0];
  let max = r.max;
  let delais = [...r.delais];
  const idPreset = () => Object.entries(PRESETS_DELAIS).find(([, p]) => p.jours.join() === delais.join())?.[0] || "perso";
  const demain = new Date(Date.now() + 864e5).toLocaleDateString("sv-SE");
  const fond = document.createElement("div");
  fond.className = "fenetre-fond";
  const dessiner = () => {
    fond.innerHTML = `<div class="fenetre fenetre-anc"><h3>Réglages des ancrages</h3>
      <p class="petit-gris" style="margin-top:0">Une question ratée devient un ancrage : elle revient à intervalles réguliers jusqu'à ce qu'elle soit bien ancrée.</p>
      <div class="champ"><label>Nouveaux ancrages par jour (maximum)</label>
        <div class="puces">${MAXS.map((m) => `<button type="button" class="puce ${max === m ? "actif" : ""}" data-max="${m}">${m === 0 ? "Sans limite" : m}</button>`).join("")}</div>
        <small class="petit-gris">Quand il y en a trop, les questions les plus ratées passent en premier : 0 point, puis 0,2, puis 0,5. Les autres attendent le lendemain.</small></div>
      <div class="champ"><label>Fréquence de retour</label>
        <div class="puces">${Object.entries(PRESETS_DELAIS).map(([k, p]) => `<button type="button" class="puce ${idPreset() === k ? "actif" : ""}" data-preset="${k}">${p.nom}</button>`).join("")}<button type="button" class="puce ${idPreset() === "perso" ? "actif" : ""}" data-preset="perso">Personnalisé</button></div>
        <input id="anc-delais" value="${delais.join(", ")}" placeholder="1, 3, 7, 14, 30" inputmode="numeric" ${idPreset() === "perso" ? "" : "readonly"}>
        <small class="petit-gris">Jours entre chaque révision, séparés par des virgules. Avec ${delais.join(", ")}, la question revient après ${delais[0]} jour${delais[0] > 1 ? "s" : ""}, puis ${delais.slice(1).map((d) => d + " j").join(", ") || "plus jamais"}.</small></div>
      <div class="champ"><label>Pause (vacances)</label>
        ${r.pause ? `<p class="petit-gris" style="margin:0">En pause depuis le ${new Date(r.pause.debut).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}${r.pause.fin ? `, reprise le ${new Date(r.pause.fin).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}` : ""}.</p>
          <button type="button" class="bouton petit" id="anc-reprendre">Reprendre maintenant</button>`
        : `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input type="date" id="anc-fin" min="${demain}" style="max-width:190px"><button type="button" class="bouton petit secondaire" id="anc-pause">Mettre en pause</button></div>
          <small class="petit-gris">Choisis la date de reprise (ou laisse vide pour relancer toi-même). Rien ne s'accumule pendant la pause : les dates sont décalées d'autant.</small>`}</div>
      <div class="actions-serie"><button class="bouton secondaire" id="anc-annuler">Annuler</button><button class="bouton" id="anc-ok">Enregistrer</button></div></div>`;
    fond.querySelectorAll("[data-max]").forEach((b) => b.onclick = () => { max = Number(b.dataset.max); dessiner(); });
    fond.querySelectorAll("[data-preset]").forEach((b) => b.onclick = () => {
      const k = b.dataset.preset;
      if (k !== "perso") delais = [...PRESETS_DELAIS[k].jours];
      dessiner();
      if (k === "perso") { const i = fond.querySelector("#anc-delais"); i.removeAttribute("readonly"); i.focus(); }
    });
    fond.querySelector("#anc-delais").addEventListener("change", (e) => {
      const l = e.target.value.split(/[\s,;]+/).map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 365).slice(0, 8);
      if (l.length) delais = l;
      dessiner();
    });
    fond.querySelector("#anc-annuler").onclick = () => fond.remove();
    fond.querySelector("#anc-reprendre")?.addEventListener("click", async () => { await reprendreAncrages(); fond.remove(); toast("Révisions relancées ✓"); apres?.(); });
    fond.querySelector("#anc-pause")?.addEventListener("click", async () => {
      const fin = fond.querySelector("#anc-fin").value;
      const ok = await enregistrerReglagesAncrage({ ...lireReglagesAncrage(), max, delais, pause: { debut: new Date().toISOString(), fin: fin ? new Date(fin + "T04:00:00").toISOString() : null } });
      fond.remove(); toast(ok ? "Révisions en pause ⏸️" : "Enregistré sur cet appareil seulement."); apres?.();
    });
    fond.querySelector("#anc-ok").onclick = async () => {
      const ok = await enregistrerReglagesAncrage({ ...lireReglagesAncrage(), max, delais });
      fond.remove(); toast(ok ? "Réglages enregistrés ✓" : "Enregistré sur cet appareil seulement."); apres?.();
    };
  };
  dessiner();
  fond.addEventListener("click", (e) => { if (e.target === fond) fond.remove(); });
  document.body.appendChild(fond);
}

/* ---------------------------------------------------------------- Quiz */
function vueQuiz(zone, route) {
  const sous = { chrono: vueChrono, cas: vueCasPratiques, medicaments: vueQuizMedicaments, princeps: vuePrinceps, dictee: vueDictee, competences: vueCompetences, duels: vueDuels, amis: vueAmis, groupes: vueGroupes,
    officine: (z, r) => vueModeOfficine(z, r[0]), ligue: vueLigue, "ligues-admin": (z) => vueLiguesAdmin(z), tp: vueTP };
  if (sous[route[0]]) return sous[route[0]](zone, route.slice(1));
  zone.innerHTML = `${entete("Quiz", "S'entraîner", "Des séries rapides pour ancrer tes connaissances.")}
    ${titreSection("Cours de fac", "🎓")}
    <div class="tuiles">
      ${tuile({ id: "q-annee", titre: "Série de mon année", detail: `20 questions · ${etat.annee ? etat.annee + "e année" : "toutes les années"}`, icone: "🎯", couleur: "#0D7340" })}
      ${tuile({ id: "q-faibles", titre: "Mes points faibles", detail: "Les cours où tu rates le plus", icone: "📉", couleur: "#FF3B30" })}
    </div>
    ${titreSection("Comptoir", "🧑‍⚕️", "#30B0C7")}
    <div class="tuiles">
      ${tuile({ href: "#/quiz/cas/ordonnance", titre: "Analyse d'ordonnances", detail: "Repère ce qui pose problème", icone: "📋", couleur: "#5856D6" })}
      ${tuile({ href: "#/quiz/cas/comptoir", titre: "Cas de comptoir", detail: "4 niveaux, du conseil simple à l'urgence", icone: "💬", couleur: "#30B0C7" })}
      ${tuile({ href: "#/quiz/competences", titre: "Mon profil de compétences", detail: "Tes points forts et tes points faibles", icone: "🧭", couleur: "#0D7340" })}
    </div>
    ${titreSection("Officine", "🏥", "#D9404D")}
    <div class="tuiles">${Object.entries(MODES).map(([k, m]) => tuile({ href: `#/quiz/officine/${k}`, titre: m.titre, detail: m.accroche, icone: m.icone, couleur: m.couleur })).join("")}</div>
    ${titreSection("Médicaments", "💊")}
    <div class="tuiles">
      ${tuile({ href: "#/quiz/medicaments", titre: "Trouver…", detail: "Classe, indication, mécanisme", icone: "🔎", couleur: "#0D7340" })}
      ${tuile({ href: "#/quiz/princeps", titre: "Princeps ↔ DCI", detail: "Doliprane → paracétamol", icone: "🔁", couleur: "#AF52DE" })}
      ${tuile({ href: "#/quiz/dictee", titre: "Dictée de DCI", detail: "Écris la DCI, sans choix proposé", icone: "✍️", couleur: "#AF52DE" })}
    </div>
    ${titreSection("Défis", "🏆", "#FF9500")}
    <div class="tuiles">
      ${tuile({ href: "#/quiz/chrono", titre: "Vrai / Faux chrono", detail: "60 secondes, un maximum de bonnes réponses", icone: "⏱️", couleur: "#FF2D55" })}
      ${tuile({ href: "#/quiz/ligue", titre: "Ma ligue", detail: "20 étudiants, montée chaque lundi", icone: "🏆", couleur: "#C9A227" })}
      ${tuile({ href: "#/quiz/duels", titre: "Duels", detail: "Mêmes questions, le meilleur gagne", icone: "⚔️", couleur: "#FF9500" })}
      ${tuile({ href: "#/quiz/amis", titre: "Mes amis", detail: "Classement de la semaine", icone: "🫶", couleur: "#FF2D55" })}
      ${tuile({ href: "#/quiz/groupes", titre: "Groupes de TD", detail: "Révise avec ta promo", icone: "👥", couleur: "#007AFF" })}
    </div>`;

  $("#q-annee").addEventListener("click", async () => {
    const ues = new Set(uesDeLAnnee(etat.annee, 0).map((u) => u.id));
    const cours = melanger(etat.resumes.filter((r) => ues.has(r.ue_id) && (etat.premium || !r.premium))).slice(0, 8);
    if (!cours.length) return toast("Aucune question accessible.");
    toast("Préparation de la série…");
    let qs = [];
    for (const r of cours) qs = qs.concat(melanger(await questionsDuCours(r.ue_id, r.partie_ordre, r.cours_ordre)).slice(0, 4));
    lancerSerie({ titre: "Série de mon année", questions: melanger(qs).slice(0, 20), couleur: "#0D7340" });
  });
  $("#q-faibles").addEventListener("click", async () => {
    // Les questions ratées à la dernière tentative, en priorité celles des cours les moins réussis
    const ratees = Object.values(etat.suivis).filter((s) => !s.derniere_correcte && !s.ignoree);
    if (!ratees.length) return toast("Aucun point faible repéré pour l'instant. Fais quelques séries !");
    const qs = await questionsParCles(melanger(ratees).slice(0, 20).map((s) => s.cle));
    lancerSerie({ titre: "Mes points faibles", questions: qs, couleur: "#FF3B30" });
  });
}

/* ---------------------------------------------------------------- Profil, statistiques et badges */
function badges() {
  const n = Object.keys(etat.suivis).length;
  const lecons = etat.progression.lecons_terminees.length;
  const serie = etat.progression.streak_jours || 0;
  const cas = Object.keys(JSON.parse(localStorage.getItem("casFaits") || "{}")).length;
  const chrono = Number(localStorage.getItem("chronoRecord") || 0);
  const liste = [
    ["🌱", "Premiers pas", "10 questions travaillées", n >= 10],
    ["⚙️", "Machine à QCM", "100 questions travaillées", n >= 100],
    ["🏅", "Mille réponses", "1 000 questions travaillées", n >= 1000],
    ["📗", "Première leçon", "Terminer une leçon", lecons >= 1],
    ["🎓", "Bon élève", "Terminer 10 leçons", lecons >= 10],
    ["📚", "Rat de bibliothèque", "Terminer 50 leçons", lecons >= 50],
    ["🔥", "Bien lancé", "3 jours de suite", serie >= 3],
    ["📅", "Une semaine pile", "7 jours de suite", serie >= 7],
    ["🗓️", "Un mois sans faillir", "30 jours de suite", serie >= 30],
    ["🧑‍⚕️", "Au comptoir", "Terminer un cas pratique", cas >= 1],
    ["💯", "Sans faute", "Une série de 10+ sans erreur", localStorage.getItem("sansFaute") === "1"],
    ["⚡", "Réflexes", "20 points au vrai/faux chrono", chrono >= 20]
  ];
  return liste;
}

const PICTOS = {
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  upload: '<path d="M12 15V3M7 8l5-5 5 5M5 14v6h14v-6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14.5c2.5.5 4 2.3 4 5.5"/>',
  heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 9c0 6-8 11-8 11z"/>',
  text: '<path d="M3 19l5-14 5 14M5 14h6M15 19l3-8 3 8M16 16.5h4"/>',
  contrast: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 000-18z" fill="currentColor"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z"/>',
  pill: '<rect x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="M8.5 8.5l7 7"/>',
  star: '<path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z" fill="currentColor"/>',
  ticket: '<path d="M3 8a2 2 0 002-2h14a2 2 0 002 2v2a2 2 0 000 4v2a2 2 0 00-2 2H5a2 2 0 00-2-2v-2a2 2 0 000-4z"/><path d="M14 6v12" stroke-dasharray="2 2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  alert: '<path d="M12 7v6M12 17h.01"/><circle cx="12" cy="12" r="9"/>',
  refresh: '<path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/>',
  question: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 115 0c0 2-2.5 2-2.5 4M12 17h.01"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  logout: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>',
  bell: '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4"/>'
};
const picto = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${PICTOS[n]}</svg>`;
/* Ligne de réglage façon iPhone : icône colorée, titre, valeur ou interrupteur, chevron */
const ligneReglage = ({ id, href, ic, c, titre, valeur = "", chevron = true, rouge = false, cible = "" }) =>
  `<${href ? `a href="${href}" ${cible}` : `button type="button" id="${id}"`} class="ligne-reglage ${rouge ? "rouge" : ""}">
    <span class="lr-ic" style="background:${c}">${ic}</span><span class="lr-titre">${titre}</span>
    ${valeur ? `<span class="lr-valeur">${valeur}</span>` : ""}${chevron ? '<span class="lr-chevron">›</span>' : ""}</${href ? "a" : "button"}>`;
const interrupteur = (id, titre, ic, c, actif) =>
  `<label class="ligne-reglage"><span class="lr-ic" style="background:${c}">${ic}</span><span class="lr-titre">${titre}</span>
    <input type="checkbox" class="interrupteur" id="${id}" ${actif ? "checked" : ""}></label>`;
const groupe = (titre, contenu, note = "") => `<h2 class="groupe-titre">${titre}</h2><div class="groupe">${contenu}</div>${note ? `<p class="groupe-note">${note}</p>` : ""}`;
const TAILLES_TEXTE = [["petit", "Petit", "14px"], ["normal", "Normal", "15.5px"], ["grand", "Grand", "17.5px"], ["tres-grand", "Très grand", "19.5px"]];

function vueProfil(zone, route) {
  const sous = { modifier: vueProfilModifier, securite: vueProfilSecurite, stats: vueProfilStats, promo: vuePromo, parrainage: vueParrainage, notifications: vueNotifications };
  if (sous[route[0]]) return sous[route[0]](zone);
  const p = etat.profil;
  const nom = p.prenom ? p.prenom + (p.nom ? " " + p.nom : "") : "Mon profil";
  const suivis = Object.values(etat.suivis);
  const justes = suivis.filter((s) => s.derniere_correcte).length;
  const b = badges();
  const theme = localStorage.getItem("theme") || "auto";
  const taille = localStorage.getItem("texteLecons") || "normal";
  zone.innerHTML = `
    <div class="profil-heros ${etat.premium ? "premium" : ""}">
      <div class="profil-identite"><span class="profil-avatar">${esc((p.prenom || etat.session.user.email || "?")[0].toUpperCase())}</span>
        <div><h1>${esc(nom)}</h1>${p.pseudo ? `<p><b>@${esc(p.pseudo)}</b></p>` : ""}<p>${esc(etat.session.user.email)}</p>${p.faculte ? `<p>🏛️ ${esc(p.faculte)}</p>` : ""}
          <div class="profil-puces"><span class="blanc">${joursEssai() ? "🎁 Essai gratuit" : etat.premium ? "✦ Premium" : "👤 Gratuit"}</span>${p.annee_etudes ? `<span>${esc(p.annee_etudes)}</span>` : ""}</div></div></div>
      ${joursEssai() ? `<div class="profil-essai"><b>Accès complet offert</b> encore ${joursEssai()} jour${joursEssai() > 1 ? "s" : ""}, jusqu'au ${etat.finEssai.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}.
        <div class="barre-prog"><span style="width:${Math.max(4, (joursEssai() / DUREE_ESSAI_J) * 100)}%;background:white"></span></div></div>`
        : etat.premium ? "" : `<button class="profil-premium" id="pr-premium"><span>✨ Passer à Premium</span><span>›</span></button>`}
    </div>
    <a class="profil-stats" href="#/profil/stats">
      <div><b>🔥 ${etat.progression.streak_jours || 1}</b><small>jours de suite</small></div>
      <div><b>${suivis.length}</b><small>questions</small></div>
      <div><b>${suivis.length ? Math.round((justes / suivis.length) * 100) : 0} %</b><small>réussite</small></div>
      <div><b>🏅 ${b.filter((x) => x[3]).length}/${b.length}</b><small>badges</small></div>
    </a>
    <div class="profil-colonnes"><div>
    ${groupe("Mon compte", [
      ligneReglage({ href: "#/profil/modifier", ic: picto("user"), c: "#007AFF", titre: "Modifier mon profil" }),
      ligneReglage({ href: "#/profil/securite", ic: picto("key"), c: "#8E8E93", titre: "Mot de passe et e-mail" }),
      ligneReglage({ href: "#/profil/notifications", ic: picto("bell"), c: "#FF3B30", titre: "Notifications" }),
      ligneReglage({ href: "#/profil/stats", ic: picto("chart"), c: "#FF9500", titre: "Statistiques et badges" }),
      ligneReglage({ href: "#/profil/promo", ic: picto("users"), c: "#5856D6", titre: "Me comparer à ma promo" }),
      ligneReglage({ href: "#/profil/parrainage", ic: ic("cadeau"), c: "#0D7340", titre: "Parrainer un ami", valeur: "+7 jours" }),
      ...(etat.admin ? [ligneReglage({ href: "#/admin", ic: picto("chart"), c: "#0D7340", titre: "Statistiques du site (éditeur)" })] : []),
      ligneReglage({ id: "pr-export", ic: picto("upload"), c: "#30B0C7", titre: "Exporter mes données" }),
      ligneReglage({ href: "#/quiz/groupes", ic: picto("users"), c: "#007AFF", titre: "Mes groupes de TD" }),
      ligneReglage({ href: "#/quiz/amis", ic: picto("heart"), c: "#FF2D55", titre: "Mes amis" })
    ].join(""))}
    ${groupe("Réglages", `
      <label class="ligne-reglage"><span class="lr-ic" style="background:#30B0C7">${picto("text")}</span><span class="lr-titre">Texte des leçons</span>
        <select class="lr-select" id="pr-taille">${TAILLES_TEXTE.map(([v, n]) => `<option value="${v}" ${taille === v ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      <label class="ligne-reglage"><span class="lr-ic" style="background:#5856D6">${picto("contrast")}</span><span class="lr-titre">Apparence</span>
        <select class="lr-select" id="pr-theme">${[["auto", "Auto (sombre le soir)"], ["clair", "Toujours clair"], ["sombre", "Toujours sombre"]].map(([v, n]) => `<option value="${v}" ${theme === v ? "selected" : ""}>${n}</option>`).join("")}</select></label>`)}
    ${groupe("Quiz", interrupteur("pr-explication", "Explication au toucher", picto("bulb"), "#FFCC00", localStorage.getItem("explicationAuToucher") === "1")
      + interrupteur("pr-princeps", "Afficher le princeps", picto("pill"), "#34C759", localStorage.getItem("afficherPrinceps") === "1"),
      "Explication au toucher : la correction s'affiche seulement si tu touches « Voir l'explication ». Afficher le princeps : les médicaments apparaissent sous la forme « Amoxicilline (Clamoxyl) » dans les quiz médicaments.")}
    </div><div>
    ${groupe("Premium", [
      ligneReglage({ id: "pr-premium2", ic: picto("star"), c: "#FFCC00", titre: etat.finAcces ? "Premium actif" : joursEssai() ? "Essai gratuit en cours" : etat.premium ? "Premium actif" : "Passer à Premium", valeur: etat.finAcces ? `jusqu'au ${etat.finAcces.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}` : joursEssai() ? `${joursEssai()} j restants` : etat.premium ? "✓" : "", chevron: true }),
      ligneReglage({ id: "pr-promo", ic: picto("ticket"), c: "#AF52DE", titre: "J'ai un code promo" })
    ].join(""), etat.premium ? "" : "Premium s'achète ici, sur le site (paiement unique, sans abonnement), ou dans l'appli iPhone : il se retrouve partout avec le même compte.")}
    ${groupe("Aide et infos", [
      ligneReglage({ href: "mailto:contact@pharmakix.fr", ic: picto("mail"), c: "#007AFF", titre: "Nous contacter" }),
      ligneReglage({ id: "pr-signaler", ic: picto("alert"), c: "#FF9500", titre: "Signaler une erreur" }),
      ligneReglage({ id: "pr-recharger", ic: picto("refresh"), c: "#32ADE6", titre: "Recharger le contenu" }),
      ligneReglage({ href: "../aide.html", cible: 'target="_blank"', ic: picto("question"), c: "#30B0C7", titre: "Aide" }),
      ligneReglage({ href: "../conditions.html", cible: 'target="_blank"', ic: picto("doc"), c: "#8E8E93", titre: "Conditions d'utilisation" }),
      ligneReglage({ href: "../confidentialite.html", cible: 'target="_blank"', ic: picto("lock"), c: "#8E8E93", titre: "Politique de confidentialité" }),
      `<div class="ligne-reglage"><span class="lr-ic" style="background:#8E8E93">${picto("info")}</span><span class="lr-titre">Version</span><span class="lr-valeur">Web 2.0</span></div>`
    ].join(""))}
    ${groupe("Compte", ligneReglage({ id: "pr-deco", ic: picto("logout"), c: "#FF3B30", titre: "Se déconnecter", chevron: false, rouge: true })
      + ligneReglage({ id: "pr-suppr", ic: picto("trash"), c: "#FF3B30", titre: "Supprimer mon compte", chevron: false, rouge: true }),
      "La suppression efface définitivement ton compte et ta progression. Elle n'annule pas un abonnement en cours : pense à le résilier depuis « Gérer mon abonnement » dans l'appli.")}
    </div></div>`;

  const allerPremium = () => (location.hash = "#/premium");
  $("#pr-premium")?.addEventListener("click", allerPremium);
  $("#pr-premium2").addEventListener("click", allerPremium);
  $("#pr-promo").addEventListener("click", () => fenetreInfo("Code promo", "Clique sur « Débloquer Premium », puis saisis ton code sur la page de paiement, sous le montant (« Ajouter un code promo »). La réduction s'applique tout de suite."));
  $("#pr-taille").addEventListener("change", (e) => { localStorage.setItem("texteLecons", e.target.value); appliquerTheme(); toast("Taille du texte enregistrée"); });
  $("#pr-theme").addEventListener("change", (e) => { localStorage.setItem("theme", e.target.value); appliquerTheme(); });
  $("#pr-explication").addEventListener("change", (e) => localStorage.setItem("explicationAuToucher", e.target.checked ? "1" : "0"));
  $("#pr-princeps").addEventListener("change", (e) => localStorage.setItem("afficherPrinceps", e.target.checked ? "1" : "0"));
  $("#pr-export").addEventListener("click", exporterDonnees);
  $("#pr-signaler").addEventListener("click", () => signalerGeneral());
  $("#pr-recharger").addEventListener("click", () => {
    Object.keys(cacheContenu).forEach((k) => delete cacheContenu[k]);
    Object.keys(cacheQuestions).forEach((k) => delete cacheQuestions[k]);
    toast("Le contenu sera rechargé à la prochaine ouverture ✓");
  });
  $("#pr-deco").addEventListener("click", async () => { await envoyerSuivi(); await sb.auth.signOut(); });
  $("#pr-suppr").addEventListener("click", supprimerCompte);
}

function fenetreInfo(titre, texte) {
  const fond = document.createElement("div");
  fond.className = "fenetre-fond";
  fond.innerHTML = `<div class="fenetre"><h3>${esc(titre)}</h3><p class="gris">${esc(texte)}</p><button class="bouton" id="fi-ok">OK</button></div>`;
  document.body.appendChild(fond);
  fond.addEventListener("click", (e) => { if (e.target === fond || e.target.id === "fi-ok") fond.remove(); });
}
function signalerGeneral() {
  const fond = document.createElement("div");
  fond.className = "fenetre-fond";
  fond.innerHTML = `<div class="fenetre"><h3>Signaler une erreur</h3><p class="gris" style="margin-top:0">Une erreur dans un cours, une leçon ou une fiche ? Dis-nous où et ce qui ne va pas.</p>
    <div class="champ"><input id="sg-ou" placeholder="Où ? (ex. Cardiologie, cours 3, question sur les AVK)"></div>
    <textarea id="sg-msg" placeholder="Ce qui ne va pas"></textarea>
    <div class="actions-serie"><button class="bouton secondaire" id="sg-non">Annuler</button><button class="bouton" id="sg-ok">Envoyer</button></div></div>`;
  document.body.appendChild(fond);
  $("#sg-non").onclick = () => fond.remove();
  $("#sg-ok").onclick = async () => {
    const message = $("#sg-msg").value.trim();
    if (!message) return;
    const { error } = await sb.from("signalements").insert({ lecon: $("#sg-ou").value.trim() || "Général (site web)", element: "", message });
    fond.remove();
    toast(error ? "Envoi impossible, réessaie." : "Merci ! Ton signalement a été envoyé.");
  };
}
function exporterDonnees() {
  const donnees = { exporte_le: new Date().toISOString(), email: etat.session.user.email, profil: etat.profil, progression: etat.progression,
    suivi_cours: Object.values(etat.suivis), notes: etat.notes };
  const lien = document.createElement("a");
  lien.href = URL.createObjectURL(new Blob([JSON.stringify(donnees, null, 2)], { type: "application/json" }));
  lien.download = "pharmakix-mes-donnees.json";
  lien.click();
  toast("Fichier téléchargé ✓");
}
async function supprimerCompte() {
  if (prompt("Ton compte, ta progression et tes statistiques seront supprimés définitivement.\nPour confirmer, tape SUPPRIMER") !== "SUPPRIMER") return;
  const { error } = await sb.rpc("supprimer_mon_compte");
  if (error) return toast("Suppression impossible, réessaie.");
  await sb.auth.signOut();
}

function vueProfilModifier(zone) {
  const p = etat.profil;
  const valeurs = { annee: p.annee_etudes, faculte: p.faculte };
  zone.innerHTML = `<a class="retour" href="#/profil">‹ Profil</a>${entete("Mon compte", "Modifier mon profil")}
    <div class="carte formulaire">
      <div class="deux-col"><div class="champ"><label for="p-prenom">Prénom</label><input id="p-prenom" value="${esc(p.prenom)}"></div>
      <div class="champ"><label for="p-nom">Nom</label><input id="p-nom" value="${esc(p.nom)}"></div></div>
      <div class="champ"><label for="p-pseudo">Pseudo <span class="gris">(affiché dans les classements)</span></label>
        <input id="p-pseudo" value="${esc(p.pseudo || "")}" maxlength="20" autocomplete="off" spellcheck="false" placeholder="ex. lea_pharma">
        <small class="aide-pseudo" id="p-pseudo-aide">3 à 20 caractères : lettres, chiffres, _ . -  Laisse vide pour rester « Étudiant anonyme ».</small></div>
    </div>
    <div class="carte formulaire" style="margin-top:14px" id="p-etudes">${selecteurEtudes(p.annee_etudes, p.faculte)}
      <p class="petit-gris">Ton année sert à t'ouvrir les bons cours, à tirer le défi du jour et à te classer avec ta promo.</p></div>
    <label class="pm-consentement" style="margin-top:14px"><input type="checkbox" id="p-emails"${p.emails_ok === false ? "" : " checked"}>
      <span><b>Recevoir les emails de PharmaKix</b><br>Conseils pour bien démarrer, rappel avant la fin de ton essai, questions à revoir. Jamais plus d'un par jour.</span></label>
    <button class="bouton gros" id="p-ok" style="max-width:320px;margin-top:16px;--c:var(--vert)">Enregistrer</button>`;
  brancherSelecteurEtudes($("#p-etudes"), valeurs);
  const FORMAT_PSEUDO = /^[A-Za-z0-9_.\-À-ÿ]{3,20}$/;
  const aide = (txt, cls) => { const a = $("#p-pseudo-aide"); if (!a) return; a.textContent = txt; a.className = "aide-pseudo " + (cls || ""); };
  const verifierPseudo = async (v) => {
    if (!v) { aide("Pas de pseudo : tu apparaîtras comme « Étudiant anonyme »."); return true; }
    if (!FORMAT_PSEUDO.test(v)) { aide("3 à 20 caractères, uniquement lettres, chiffres, _ . -", "ko"); return false; }
    if (v.toLowerCase() === (p.pseudo || "").toLowerCase()) { aide("C'est ton pseudo actuel.", "ok"); return true; }
    const { data, error } = await sb.rpc("pseudo_disponible", { p_pseudo: v });
    if (error) { aide(""); return true; }
    aide(data ? "✓ Pseudo disponible" : "✗ Ce pseudo est déjà pris", data ? "ok" : "ko");
    return !!data;
  };
  let minuterie;
  window.addEventListener("hashchange", () => clearTimeout(minuterie), { once: true });
  $("#p-pseudo").addEventListener("input", (e) => { clearTimeout(minuterie); minuterie = setTimeout(() => verifierPseudo(e.target.value.trim()), 350); });
  $("#p-ok").addEventListener("click", async () => {
    const pseudo = $("#p-pseudo").value.trim() || null;
    if (!(await verifierPseudo(pseudo || ""))) { $("#p-pseudo").focus(); return toast("Choisis un autre pseudo."); }
    const maj = { prenom: $("#p-prenom").value.trim(), nom: $("#p-nom").value.trim(), pseudo, annee_etudes: valeurs.annee, faculte: valeurs.faculte, emails_ok: $("#p-emails").checked };
    const { error } = await sb.from("profils").update(maj).eq("id", etat.session.user.id);
    if (error?.code === "23505") { aide("✗ Ce pseudo vient d'être pris", "ko"); return toast("Ce pseudo est déjà pris."); }
    if (error?.code === "23514") { aide("3 à 20 caractères, uniquement lettres, chiffres, _ . -", "ko"); return toast("Format de pseudo invalide."); }
    if (error) return toast("Enregistrement impossible.");
    Object.assign(etat.profil, maj);
    etat.annee = numeroAnnee(maj.annee_etudes); localStorage.setItem("coursAnnee", etat.annee);
    toast("Profil enregistré ✓");
    location.hash = "#/profil";
  });
}

function vueProfilSecurite(zone) {
  zone.innerHTML = `<a class="retour" href="#/profil">‹ Profil</a>${entete("Mon compte", "Mot de passe et e-mail")}
    <div class="carte formulaire"><h3>Mot de passe</h3>
      <div class="champ"><label for="s-mdp">Nouveau mot de passe</label><input id="s-mdp" type="password" autocomplete="new-password" placeholder="6 caractères minimum"></div>
      <div class="champ"><label for="s-mdp2">Confirmer</label><input id="s-mdp2" type="password" autocomplete="new-password"></div>
      <button class="bouton" id="s-mdp-ok" style="max-width:260px">Changer le mot de passe</button></div>
    <div class="carte formulaire" style="margin-top:14px"><h3>Adresse e-mail</h3>
      <p class="gris">Adresse actuelle : <b>${esc(etat.session.user.email)}</b></p>
      <div class="champ"><label for="s-mail">Nouvelle adresse</label><input id="s-mail" type="email" autocomplete="email"></div>
      <button class="bouton secondaire" id="s-mail-ok" style="max-width:260px">Changer l'adresse</button>
      <p class="petit-gris">Un e-mail de confirmation est envoyé à la nouvelle adresse : le changement est effectif après validation.</p></div>`;
  $("#s-mdp-ok").addEventListener("click", async () => {
    const a = $("#s-mdp").value, c = $("#s-mdp2").value;
    if (a.length < 6) return toast("6 caractères minimum.");
    if (a !== c) return toast("Les deux mots de passe ne correspondent pas.");
    const { error } = await sb.auth.updateUser({ password: a });
    toast(error ? traduire(error) : "Mot de passe modifié ✓");
    if (!error) { $("#s-mdp").value = ""; $("#s-mdp2").value = ""; }
  });
  $("#s-mail-ok").addEventListener("click", async () => {
    const mail = $("#s-mail").value.trim().toLowerCase();
    if (!mail.includes("@")) return toast("Adresse e-mail invalide.");
    const { error } = await sb.auth.updateUser({ email: mail });
    toast(error ? traduire(error) : "Vérifie ta nouvelle boîte mail pour confirmer ✓");
  });
}

function vueProfilStats(zone) {
  const suivis = Object.values(etat.suivis);
  const justes = suivis.filter((s) => s.derniere_correcte).length;
  const tentatives = suivis.reduce((a, s) => a + s.tentatives, 0);
  const parUe = {};
  suivis.forEach((s) => { const x = (parUe[s.ue_id] ||= { n: 0, j: 0 }); x.n++; if (s.derniere_correcte) x.j++; });
  const b = badges();
  zone.innerHTML = `<a class="retour" href="#/profil">‹ Profil</a>${entete("Mon compte", "Statistiques et badges")}
    <div class="grille-stats">
      <div class="stat"><span class="stat-ic" style="--c:#FF9500">🔥</span><b>${etat.progression.streak_jours || 1}</b><small>jours de suite</small></div>
      <div class="stat"><span class="stat-ic" style="--c:#0D7340">✓</span><b>${suivis.length}</b><small>questions travaillées</small></div>
      <div class="stat"><span class="stat-ic" style="--c:#007AFF">🎯</span><b>${suivis.length ? Math.round((justes / suivis.length) * 100) : 0} %</b><small>de réussite</small></div>
      <div class="stat"><span class="stat-ic" style="--c:#5856D6">📖</span><b>${etat.progression.lecons_terminees.length}</b><small>leçons terminées</small></div>
    </div>
    ${titreSection("Par matière", "📊")}
    <div class="carte">${Object.keys(parUe).length ? Object.entries(parUe).sort((a, c) => c[1].n - a[1].n).map(([id, x]) => {
      const u = ueParId(id); const pct = Math.round((x.j / x.n) * 100);
      return `<div class="barre-matiere"><span>${esc(u?.nom || "Matière")}</span><div class="barre-prog"><span style="width:${pct}%;background:${teinte(u)}"></span></div><b>${pct} %</b></div>`;
    }).join("") : '<p class="gris">Tes résultats par matière apparaîtront ici après tes premières séries.</p>'}
    <p class="petit-gris">${tentatives} réponses données au total.</p></div>
    <a class="carte promo-lien" href="#/profil/promo"><span style="font-size:26px">👥</span><span><b>Me comparer à ma promo</b><small class="gris">Ta réussite face à ta fac et à toute la France, et les pièges les plus ratés.</small></span><span class="fin">›</span></a>
    ${titreSection(`Mes badges · ${b.filter((x) => x[3]).length}/${b.length}`, "🏅", "#FF9500")}
    <div class="badges">${b.map(([ic, t, d, ok]) => `<div class="badge ${ok ? "" : "eteint"}"><span>${ic}</span><b>${t}</b><small>${d}</small></div>`).join("")}</div>`;
}

function appliquerTheme() {
  const t = localStorage.getItem("theme") || "auto";
  const voulu = t === "auto" && typeof estLeSoir === "function" && estLeSoir() ? "sombre" : t;
  if (document.documentElement.dataset.theme && document.documentElement.dataset.theme !== voulu) {
    document.documentElement.classList.add("transition-theme");
    setTimeout(() => document.documentElement.classList.remove("transition-theme"), 700);
  }
  document.documentElement.dataset.theme = voulu;
  const taille = TAILLES_TEXTE.find(([v]) => v === (localStorage.getItem("texteLecons") || "normal"));
  document.documentElement.style.setProperty("--taille-lecon", taille ? taille[2] : "15.5px");
}

/* ---------------------------------------------------------------- Recherche globale */
async function vueRecherche(zone, route, params) {
  const q = (params.get("q") || "").trim();
  const norm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const nq = norm(q);
  zone.innerHTML = `${entete("Recherche", `« ${esc(q)} »`)}<div id="res"><div class="vide">Recherche…</div></div>`;
  if ($("#champ-recherche")) $("#champ-recherche").value = q;
  const [meds, lecons, glo] = await Promise.all([
    contenu("medicaments", tout("medicaments", "*", "nom")).catch(() => []),
    contenu("pathologies", tout("pathologies", "id,matiere_id,nom,icone,description,duree_minutes,ordre", "ordre")).catch(() => []),
    contenu("glossaire", tout("glossaire", "terme,definition,categorie", "terme")).catch(() => [])
  ]);
  const rMeds = meds.filter((m) => norm(m.nom).includes(nq) || (m.noms_commerciaux || []).some((n) => norm(n).includes(nq)) || norm(m.classe).includes(nq)).slice(0, 12);
  const rLecons = lecons.filter((l) => norm(l.nom).includes(nq) || norm(l.description).includes(nq)).slice(0, 12);
  const rCours = etat.resumes.filter((r) => norm(r.cours).includes(nq)).slice(0, 12);
  const rGlo = glo.filter((g) => norm(g.terme).includes(nq)).slice(0, 8);
  const bloc = (titre, items) => (items.length ? `${titreSection(titre, "›")}<div class="carte sans-pad liste-cours">${items.join("")}</div>` : "");
  const total = rMeds.length + rLecons.length + rCours.length + rGlo.length;
  $("#res").innerHTML = total ? [
    bloc("Médicaments", rMeds.map((m) => `<a href="#/revision/medicaments/${encodeURIComponent(m.id)}"><span class="num" style="background:#0D7340">💊</span><span><div class="t">${esc(m.nom)}</div><div class="s">${esc(m.classe)}${m.noms_commerciaux?.length ? " · " + esc(m.noms_commerciaux.join(", ")) : ""}</div></span></a>`)),
    bloc("Leçons PharmaKix", rLecons.map((l) => `<a href="#/cours/lecons/${encodeURIComponent(l.matiere_id)}/${encodeURIComponent(l.id)}"><span class="num" style="background:#5856D6">${emoji(l.icone)}</span><span><div class="t">${esc(l.nom)}</div><div class="s">${esc(l.description || "")}</div></span></a>`)),
    bloc("Cours de fac", rCours.map((r) => { const u = ueParId(r.ue_id); return `<a href="#/cours/${r.ue_id}/${r.partie_ordre}/${r.cours_ordre}"><span class="num" style="background:${teinte(u)}">${r.cours_ordre}</span><span><div class="t">${esc(r.cours)}</div><div class="s">${esc(u?.nom || "")}</div></span></a>`; })),
    bloc("Glossaire", rGlo.map((g) => `<a href="#/revision/glossaire?q=${encodeURIComponent(g.terme)}"><span class="num" style="background:#007AFF">Aa</span><span><div class="t">${esc(g.terme)}</div><div class="s">${esc(g.definition).slice(0, 120)}</div></span></a>`))
  ].join("") : '<div class="carte vide">Aucun résultat. Essaie un autre mot (DCI, nom commercial, pathologie…).</div>';
}
