/* PharmaKix web — espace internat.
   Structure seule pour l'instant : les huit rubriques existent et sont navigables,
   leur contenu reste à écrire. L'accès se vend à part (formule « internat » des
   achats, lue par fin_acces_internat côté Supabase) : ni Premium ni l'essai gratuit
   n'y donnent droit. */
"use strict";

/* Les rubriques, dans l'ordre d'affichage. `cle` sert d'adresse (#/internat/<cle>). */
const RUBRIQUES_INTERNAT = [
  { cle: "qcm", nom: "QCM par discipline", emoji: "💊",
    texte: "Les QCM du concours, classés par discipline, avec les trois niveaux habituels." },
  { cle: "dossiers", nom: "Dossiers", emoji: "📋",
    texte: "Des dossiers progressifs : un cas, puis les questions qui s'enchaînent." },
  { cle: "annales", nom: "Annales du concours", emoji: "📄",
    texte: "Les sujets des années passées, corrigés question par question." },
  { cle: "concours-blanc", nom: "Concours blanc", emoji: "⏱️",
    texte: "Une épreuve complète, chronométrée, avec le score et le classement." },
  { cle: "fiches", nom: "Fiches de synthèse", emoji: "📝",
    texte: "L'essentiel de chaque item, à relire la veille." },
  { cle: "ancrage", nom: "Ancrage", emoji: "🔁",
    texte: "Les questions reviennent au bon moment pour ne plus les oublier." },
  { cle: "exercices", nom: "Exercices", emoji: "🧮",
    texte: "Les calculs et les raisonnements à refaire jusqu'à ce qu'ils soient acquis." },
  { cle: "planning", nom: "Planning", emoji: "📅",
    texte: "Les cinq sections du programme, leurs matières et leurs items." }
];

const rubriqueInternat = (cle) => RUBRIQUES_INTERNAT.find((r) => r.cle === cle);

/* ---------------------------------------------------------------- Accès */
const accesInternat = () => etat.admin || (etat.finInternat && etat.finInternat > new Date());

/* ---------------------------------------------------------------- Vues */
async function vueInternat(zone, route = []) {
  if (!accesInternat()) return;          // rendre() a déjà renvoyé à l'accueil
  entrerInternat();
  const r = rubriqueInternat(route[0]) || RUBRIQUES_INTERNAT[0];
  if (r.cle === "annales") await contenuAnnales(zone, route.slice(1));
  else if (r.cle === "planning") vuePlanning(zone, route.slice(1));
  else {
    zone.innerHTML = `${entete("Internat", "Préparer le concours")}
      ${bandeInternat(r.cle)}
      ${contenuRubrique(r)}`;
  }
  // La bande défile : on ramène la rubrique ouverte sous les yeux, utile sur téléphone.
  const active = zone.querySelector(".bande-internat .puce.actif");
  if (active && active.scrollIntoView) active.scrollIntoView({ block: "nearest", inline: "center" });
}

/* Sur ordinateur, les rubriques vivent dans la barre latérale, à la place des onglets
   habituels. Sur téléphone, où cette barre n'existe pas, elles reprennent la forme d'une
   bande de puces en haut de la page : ce bloc n'est affiché que là. */
function bandeInternat(actif) {
  return `<div class="puces defile bande-internat">${RUBRIQUES_INTERNAT.map((r) =>
    `<a class="puce ${r.cle === actif ? "actif" : ""}" href="#/internat/${r.cle}">${r.emoji} ${esc(r.nom)}</a>`).join("")}</div>`;
}

/* Les annales du concours se rangent d'abord par famille d'épreuve, puis par année :
   l'étudiant choisit ce qu'il veut travailler avant de choisir la session. */
const FAMILLES_ANNALES = [
  { cle: "qcm", nom: "QCM", emoji: "💊", texte: "Les épreuves de QCM et de QRU, notées sur le barème du concours." },
  { cle: "dossier", nom: "Dossiers", emoji: "📋", texte: "Les dossiers thérapeutiques et biologiques, sur 60 points." },
  { cle: "exercice", nom: "Exercices", emoji: "🧮", texte: "Les exercices de calcul, sur 40 points." }
];
const familleAnnales = (cle) => FAMILLES_ANNALES.find((f) => f.cle === cle);

function contenuRubrique(r) {
  return `${titreSection(esc(r.nom), r.emoji)}
    <div class="vide vide-internat">
      <p><b>Cette rubrique est en préparation.</b></p>
      <p>${esc(r.texte)}</p>
    </div>`;
}

function segmentsAnnales(f) {
  // Même sélecteur segmenté que l'onglet Cours, pour que l'étudiant retrouve ses repères.
  return `<div class="segments">${FAMILLES_ANNALES.map((x) =>
    `<a class="${f && x.cle === f.cle ? "actif" : ""}" href="#/internat/annales/${x.cle}">${esc(x.nom)}</a>`).join("")}</div>`;
}

/* La liste des sessions d'une famille, puis, si une année est choisie, le sujet lui-même. */
async function contenuAnnales(zone, sous) {
  const f = familleAnnales(sous[0]);
  if (!f) {
    zone.innerHTML = `${entete("Internat", "Préparer le concours")}${bandeInternat("annales")}
      ${titreSection("Annales du concours", "📄")}${segmentsAnnales(null)}
      <div class="vide vide-internat"><p>Choisis le type d'épreuve que tu veux travailler.</p></div>`;
    return;
  }
  if (sous[1]) { await vueSujetInternat(zone, f, Number(sous[1])); return; }

  const tete = `${entete("Internat", "Préparer le concours")}${bandeInternat("annales")}
    ${titreSection("Annales · " + esc(f.nom), f.emoji)}${segmentsAnnales(f)}`;
  zone.innerHTML = `${tete}<div class="vide">Chargement des sujets…</div>`;
  const { data, error } = await sb.from("internat_sessions")
    .select("id,annee,titre,duree_min").eq("famille", f.cle).eq("publie", true).order("ordre", { ascending: false });
  if (error) { zone.innerHTML = `${tete}<div class="vide">Impossible de charger les sujets. Réessaie dans un instant.</div>`; return; }
  const sessions = data || [];
  zone.innerHTML = `${tete}${titreSection("Par année", "📅")}
    ${sessions.length ? `<div class="liste-annales-internat">${sessions.map((s) => `
      <a class="carte annale-internat" href="#/internat/annales/${f.cle}/${s.id}">
        <span class="annee-internat">${s.annee}</span>
        <span class="titre-internat">${esc(s.titre)}</span>
        ${s.duree_min ? `<span class="petit-gris">${s.duree_min} min</span>` : ""}
      </a>`).join("")}</div>`
      : `<div class="vide vide-internat">
          <p><b>Aucune annale de cette famille pour l'instant.</b></p>
          <p>${esc(f.texte)}</p>
        </div>`}`;
}

/* ------------------------------------------------- Le sujet et sa correction */
/* ------------------------------------------------- Planning : le programme */
/* Trois niveaux : les cinq sections, les matières d'une section, les items
   d'une matière. Le contenu viendra s'accrocher aux matières au fur et à mesure. */
function vuePlanning(zone, sous = []) {
  const tete = `${entete("Internat", "Préparer le concours")}${bandeInternat("planning")}`;
  const s = sectionInternat(sous[0]);
  if (!s) { zone.innerHTML = tete + listeSections(); return; }
  const m = matiereInternat(s, sous[1]);
  zone.innerHTML = m ? vueMatiereInternat(s, m) : vueSection(s);
}

function listeSections() {
  const total = SECTIONS_INTERNAT.reduce((n, s) => n + compterItems(s), 0);
  return `${titreSection("Le programme du concours", "📅")}
    <p class="intro-planning">Les cinq sections de l'arrêté, leurs ${total} items répartis en
      ${SECTIONS_INTERNAT.reduce((n, s) => n + s.matieres.length, 0)} matières.
      Ouvre une section pour retrouver une discipline par son nom.</p>
    <div class="grille-sections">
      ${SECTIONS_INTERNAT.map((s) => `
        <a class="carte carte-section teinte-${s.teinte}" href="#/internat/planning/${s.cle}">
          <span class="romain">${s.romain}</span>
          <span class="emoji-section" aria-hidden="true">${s.emoji}</span>
          <h3>${esc(s.court)}</h3>
          ${s.nom === s.court ? "" : `<p class="nom-long">${esc(s.nom)}</p>`}
          <p class="resume-section">${esc(s.resume)}</p>
          <span class="compte-section">${s.matieres.length} matières · ${compterItems(s)} items</span>
        </a>`).join("")}
    </div>`;
}

/* Un aperçu de même longueur d'une carte à l'autre, coupé sur un mot entier. */
function apercuMatiere(m, max = 108) {
  const tout = m.items.map((i) => i[1]).join(" · ");
  if (tout.length <= max) return tout;
  const coupe = tout.slice(0, max);
  return coupe.slice(0, Math.max(coupe.lastIndexOf(" "), max - 18)).replace(/[ ·,:]+$/, "") + "…";
}

function vueSection(s) {
  return `<a class="retour" href="#/internat/planning">‹ Le programme</a>
    <header class="tete-section teinte-${s.teinte}">
      <span class="romain">${s.romain}</span>
      <h1>${esc(s.nom)}</h1>
      <p>${esc(s.resume)}</p>
      <span class="compte-section">${s.matieres.length} matières · ${compterItems(s)} items</span>
    </header>
    <div class="grille-matieres">
      ${s.matieres.map((m) => `
        <a class="carte carte-matiere" href="#/internat/planning/${s.cle}/${m.cle}">
          <h3>${esc(m.nom)}</h3>
          ${m.items.length === 1 && m.items[0][1] === m.nom ? ""
            : `<p class="apercu-items">${esc(apercuMatiere(m))}</p>`}
          <span class="compte-matiere">${m.items.length} item${m.items.length > 1 ? "s" : ""}</span>
        </a>`).join("")}
    </div>`;
}

function vueMatiereInternat(s, m) {
  // La teinte porte sur tout le bloc : l'en-tête et les numéros d'items la reprennent.
  return `<a class="retour" href="#/internat/planning/${s.cle}">‹ ${esc(s.court)}</a>
    <div class="teinte-${s.teinte}">
    <header class="tete-matiere">
      <span class="sur">Section ${s.romain} · ${esc(s.court)}</span>
      <h1>${esc(m.nom)}</h1>
      ${m.plage ? `<p class="gris">${esc(m.plage)} du programme</p>` : ""}
    </header>
    <ol class="liste-items">
      ${m.items.map(([n, texte]) => `
        <li><span class="num-item">${n}</span><span>${esc(texte)}</span></li>`).join("")}
    </ol>
    <div class="carte a-venir">
      <h3>Le contenu de cette matière</h3>
      <p>Les annales, les fiches, les QCM et les exercices qui portent sur
        ${esc(m.nom.toLowerCase())} se rangeront ici. Rien n'y est encore rattaché.</p>
    </div>
    </div>`;
}

const LETTRES_INTERNAT = ["A", "B", "C", "D", "E"];

async function vueSujetInternat(zone, f, id) {
  const retour = `<a class="retour" href="#/internat/annales/${f.cle}">‹ Annales · ${esc(f.nom)}</a>`;
  zone.innerHTML = `${retour}<div class="vide">Chargement du sujet…</div>`;
  const [s, q] = await Promise.all([
    sb.from("internat_sessions").select("id,annee,titre,duree_min").eq("id", id).maybeSingle(),
    sb.from("internat_questions").select("id,numero,type,enonce,figure,propositions,bonnes,justifications,explication,notee")
      .eq("session_id", id).eq("publie", true).order("numero")
  ]);
  const session = s.data, questions = q.data || [];
  if (!session || !questions.length) {
    zone.innerHTML = `${retour}<div class="vide">Ce sujet n'est pas disponible.</div>`;
    return;
  }
  const notees = questions.filter((q) => q.notee !== false);
  zone.innerHTML = `${retour}
    <div class="sujet-tete carte">
      <div class="sur">Annales du concours · ${session.annee}</div>
      <h1>${esc(session.titre)}</h1>
      <p class="gris">${notees.length} questions notées, ${notees.length * 2} points.
        Barème du concours : 2 points sans erreur, 1 point pour une erreur, 0,4 point pour deux, 0 au-delà.
        Une question laissée blanche vaut 0.${session.duree_min ? ` Durée de l'épreuve : ${session.duree_min} minutes.` : ""}
        ${questions.length > notees.length
          ? `Le sujet compte ${questions.length} questions : ${questions.length - notees.length === 1
              ? "l'une d'elles a été neutralisée au concours et reste hors barème"
              : `${questions.length - notees.length} d'entre elles ont été neutralisées au concours et restent hors barème`}.`
          : ""}</p>
    </div>
    <form id="copie-internat" class="copie-internat">
      ${questions.map(blocQuestion).join("")}
      <div class="carte actions-copie">
        <button type="submit" class="bouton" id="corriger-copie">Corriger ma copie</button>
        <p class="petit-gris" id="etat-copie"></p>
      </div>
    </form>`;
  brancherCopieInternat(zone, session, questions);
}

function blocQuestion(q) {
  const champ = q.type === "qru" ? "radio" : "checkbox";
  const hors = q.notee === false;
  return `<section class="carte question-internat${hors ? " question-neutralisee" : ""}" id="q-${q.id}" data-question="${q.id}">
    <div class="sur">Question ${q.numero} · ${q.type === "qru" ? "QRU, une seule réponse" : "QCM, plusieurs réponses possibles"}</div>
    ${hors ? '<p class="mention-neutralisee">Question neutralisée au concours : elle reste au sujet, mais ne compte pas dans la note.</p>' : ""}
    <p class="enonce-internat">${esc(q.enonce)}</p>
    ${q.figure || ""}
    <div class="propositions-internat">
      ${(q.propositions || []).map((p, i) => `
        <label class="proposition-internat" for="p-${q.id}-${i}">
          <input type="${champ}" id="p-${q.id}-${i}" name="q-${q.id}" value="${i}">
          <span class="lettre-internat">${LETTRES_INTERNAT[i]}</span>
          <span class="texte-internat">${esc(p)}</span>
        </label>`).join("")}
    </div>
    <div class="correction-internat" hidden></div>
  </section>`;
}

function brancherCopieInternat(zone, session, questions) {
  const form = zone.querySelector("#copie-internat");
  if (!form) return;
  const etatCopie = zone.querySelector("#etat-copie");
  // Une case déjà cochée d'un QRU se décoche : on peut revenir à une réponse blanche.
  zone.querySelectorAll('input[type="radio"]').forEach((r) => {
    r.addEventListener("click", () => {
      if (r.dataset.cochee === "1") { r.checked = false; r.dataset.cochee = ""; }
      else {
        zone.querySelectorAll(`input[name="${r.name}"]`).forEach((a) => (a.dataset.cochee = ""));
        r.dataset.cochee = "1";
      }
    });
  });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (form.dataset.corrige === "1") return;
    const bouton = zone.querySelector("#corriger-copie");
    const reponses = {};
    questions.forEach((q) => {
      reponses[q.id] = [...zone.querySelectorAll(`input[name="q-${q.id}"]:checked`)].map((i) => Number(i.value));
    });
    const repondues = questions.filter((q) => reponses[q.id].length).length;
    if (!repondues) { etatCopie.textContent = "Réponds à au moins une question avant de corriger."; return; }
    if (repondues < questions.length &&
        !confirm(`${questions.length - repondues} question(s) sans réponse, comptée(s) 0. Corriger quand même ?`)) return;
    bouton.disabled = true;
    etatCopie.textContent = "Correction en cours…";
    const { data, error } = await sb.rpc("remettre_copie_internat", { p_session_id: session.id, p_reponses: reponses });
    const resultat = Array.isArray(data) ? data[0] : data;
    if (error || !resultat) {
      bouton.disabled = false;
      etatCopie.textContent = "La copie n'a pas pu être enregistrée. Réessaie dans un instant.";
      return;
    }
    form.dataset.corrige = "1";
    afficherCorrection(zone, questions, reponses, resultat);
  });
}

function afficherCorrection(zone, questions, reponses, resultat) {
  questions.forEach((q) => {
    const bloc = zone.querySelector(`#q-${q.id}`);
    if (!bloc) return;
    const choix = reponses[q.id] || [];
    const bonnes = q.bonnes || [];
    const hors = q.notee === false;
    const points = hors ? 0 : noteInternat(q.type, bonnes, choix);
    bloc.querySelectorAll("input").forEach((i) => (i.disabled = true));
    // Une question neutralisée n'a pas de clé : rien n'y est marqué juste ou faux.
    if (!hors) {
      bloc.querySelectorAll(".proposition-internat").forEach((l, i) => {
        const juste = bonnes.includes(i), coche = choix.includes(i);
        l.classList.add(juste ? "est-bonne" : coche ? "est-fausse" : "est-neutre");
      });
    }
    const just = Array.isArray(q.justifications) ? q.justifications : [];
    const corr = bloc.querySelector(".correction-internat");
    corr.hidden = false;
    corr.innerHTML = `
      <div class="score-question ${hors ? "hors" : points === 2 ? "plein" : points ? "partiel" : "nul"}">
        ${hors ? `hors barème · ${choix.length ? `réponse${choix.length > 1 ? "s" : ""} ${lettresInternat(choix)}` : "sans réponse"} · aucune proposition exacte`
          : `${points.toLocaleString("fr-FR")} / 2 ·
             ${choix.length ? `réponse${choix.length > 1 ? "s" : ""} ${lettresInternat(choix)}` : "copie blanche"} ·
             clé : ${lettresInternat(bonnes)}`}
      </div>
      <ul class="justifications-internat">
        ${(q.propositions || []).map((p, i) => `
          <li class="${hors ? "faux" : bonnes.includes(i) ? "juste" : "faux"}">
            <b>${LETTRES_INTERNAT[i]}.</b> ${esc(just[i] || "")}
          </li>`).join("")}
      </ul>
      ${q.explication ? `<p class="synthese-internat">${esc(q.explication)}</p>` : ""}`;
  });
  const points = Number(resultat.points), sur = Number(resultat.sur);
  const actions = zone.querySelector(".actions-copie");
  actions.innerHTML = `
    <h3>Copie corrigée</h3>
    <p class="total-internat">${points.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} / ${sur}</p>
    <p class="gris">Moyenne de ${(points / sur * 20).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} sur 20.
      Les justifications sont dépliées sous chaque question.</p>
    <button type="button" class="bouton secondaire" id="refaire-copie">Refaire ce sujet</button>`;
  zone.querySelector("#refaire-copie").addEventListener("click", () => rendre());
  zone.querySelector(".sujet-tete").scrollIntoView({ behavior: "smooth", block: "start" });
}
