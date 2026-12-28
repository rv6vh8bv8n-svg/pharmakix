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
  { cle: "exercices", nom: "Exercices", emoji: "🧮",
    texte: "Les calculs et les raisonnements à refaire jusqu'à ce qu'ils soient acquis." },
  { cle: "annales", nom: "Annales du concours", emoji: "📄",
    texte: "Les sujets des années passées, corrigés question par question." },
  { cle: "concours-blanc", nom: "Concours blanc", emoji: "⏱️",
    texte: "Une épreuve complète, chronométrée, avec le score et le classement." },
  { cle: "fiches", nom: "Fiches de synthèse", emoji: "📝",
    texte: "L'essentiel de chaque item, à relire la veille." },
  { cle: "ancrage", nom: "Ancrage", emoji: "🔁",
    texte: "Les questions reviennent au bon moment pour ne plus les oublier." },
  { cle: "programme", nom: "Programme", emoji: "📅",
    texte: "Les cinq sections du programme, leurs matières et leurs items." }
];

/* « planning » est l'ancien nom de la rubrique Programme : les liens déjà donnés
   sous cette adresse continuent de l'ouvrir. */
const ALIAS_INTERNAT = { planning: "programme" };
const rubriqueInternat = (cle) =>
  RUBRIQUES_INTERNAT.find((r) => r.cle === (ALIAS_INTERNAT[cle] || cle));

/* Deux rubriques se travaillent en deux temps : les sujets eux-mêmes, et la méthode
   pour les aborder. L'onglet Méthodologie existe avant son contenu, pour que la place
   soit prise et que l'étudiant sache qu'elle est prévue. */
const VOLETS_METHODE = {
  dossiers: { sujets: "Dossiers", methode: "Comment aborder un dossier : lire l'énoncé, repérer ce qui est demandé, construire la réponse." },
  exercices: { sujets: "Exercices", methode: "Comment poser un calcul : les unités, les ordres de grandeur, la vérification du résultat." }
};
const aMethodologie = (cle) => Object.prototype.hasOwnProperty.call(VOLETS_METHODE, cle);

function segmentsMethode(r, volet) {
  const V = VOLETS_METHODE[r.cle];
  const onglets = [["", V.sujets], ["methodologie", "Méthodologie"]];
  return `<div class="segments">${onglets.map(([cle, nom]) =>
    `<a class="${cle === volet ? "actif" : ""}" href="#/internat/${r.cle}${cle ? "/" + cle : ""}">${esc(nom)}</a>`).join("")}</div>`;
}

/* ---------------------------------------------------------------- Accès */
const accesInternat = () => etat.admin || (etat.finInternat && etat.finInternat > new Date());

/* ---------------------------------------------------------------- Vues */
async function vueInternat(zone, route = []) {
  if (!accesInternat()) return;          // rendre() a déjà renvoyé à l'accueil
  entrerInternat();
  const r = rubriqueInternat(route[0]) || RUBRIQUES_INTERNAT[0];
  if (r.cle === "annales") await contenuAnnales(zone, route.slice(1));
  else if (r.cle === "programme") vueProgramme(zone, route.slice(1));
  else if (r.cle === "ancrage") await vueAncrage(zone, route.slice(1));
  else if ((r.cle === "dossiers" || r.cle === "exercices") && route[1] !== "methodologie") {
    await contenuEntrainement(zone, r, route.slice(1)); return;
  }
  else {
    zone.innerHTML = `${entete("Internat", "Préparer le concours")}
      ${bandeInternat(r.cle)}
      ${contenuRubrique(r, route[1] === "methodologie" ? "methodologie" : "")}`;
  }
  // La bande défile : on ramène la rubrique ouverte sous les yeux, utile sur téléphone.
  const active = zone.querySelector(".bande-internat .puce.actif");
  if (active && active.scrollIntoView) active.scrollIntoView({ block: "nearest", inline: "center" });
}

/* La vitrine : ce que voit un étudiant qui n'a pas encore l'accès. Les huit rubriques
   restent navigables, pour qu'il voie ce que contient l'offre, mais chacune annonce
   seulement qu'elle arrive. Aucune requête n'est faite : rien ne peut fuiter. */
function vitrineInternat(r) {
  return `${entete("Internat", "Préparer le concours")}
    ${bandeInternat(r.cle)}
    ${titreSection(esc(r.nom), r.emoji)}
    <div class="vide vide-internat">
      <p><b>En cours de production, ça arrive bientôt !</b></p>
      <p>${esc(r.texte)}</p>
    </div>`;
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

/* Les cas d'entraînement de la rubrique Dossiers : mêmes sujets à composer que les
   annales, mais écrits pour l'entraînement et corrigés par une grille de mots-clés. */
const CTX_ENTRAINEMENT = {
  base: "#/internat/dossiers",
  retourNom: "Dossiers",
  sur: "Cas cliniques d'entraînement",
  parDiscipline: true,
  attente: "Chargement des cas…",
  absent: "Ce cas n'est pas disponible.",
  liste: ["Les cas à travailler", "📋"],
  mot: "Cas",
  corrige: "Mots-clés attendus",
  bouton: "Voir la correction",
  bilan: "Correction",
  conseil: "la grille note des mots-clés, pas une rédaction parfaite."
};

/* Les exercices d'application : mêmes trois niveaux que les cas, mais une
   correction qui détaille le barème étape par étape. */
const CTX_EXERCICES = {
  base: "#/internat/exercices",
  retourNom: "Exercices",
  sur: "Exercices d'application",
  parDiscipline: true,
  famille: "exercice",
  attente: "Chargement des exercices…",
  absent: "Cet exercice n'est pas disponible.",
  liste: ["Les exercices à travailler", "🧮"],
  mot: "Exercice",
  corrige: "Correction et barème",
  annonce: "corrigés étape par étape avec leur barème",
  bouton: "Voir la correction",
  bilan: "Correction",
  conseil: "le barème note les étapes du raisonnement, pas seulement le résultat."
};

/* Les mêmes exercices, mais vus depuis les annales : rangés par année comme les
   autres épreuves du concours, et non par discipline. */
const CTX_ANNALES_EXERCICES = {
  base: "#/internat/annales/exercice",
  retourNom: "Annales · Exercices",
  sur: "Annales du concours · Exercices",
  attente: "Chargement de l'épreuve…",
  absent: "Cet exercice n'est pas disponible.",
  liste: ["Les exercices de l'épreuve", "🧮"],
  mot: "Exercice",
  corrige: "Correction et barème",
  bouton: "Voir la correction",
  bilan: "Correction",
  conseil: "le barème note les étapes du raisonnement, pas seulement le résultat."
};

/* Trois niveaux : les disciplines, les cas d'une discipline, puis le cas lui-même.
   Les deux derniers passent par la vue des dossiers, la même que pour les annales. */
async function contenuEntrainement(zone, r, sous) {
  const ctx = r.cle === "exercices" ? CTX_EXERCICES : CTX_ENTRAINEMENT;
  const tete = `${entete("Internat", "Préparer le concours")}${bandeInternat(r.cle)}`;
  if (sous[0]) {
    zone.innerHTML = tete;
    const z = document.createElement("div");
    zone.appendChild(z);
    await vueEpreuveDossiers(z, null, Number(sous[0]), sous[1], ctx);
    return;
  }
  const entete2 = `${tete}${titreSection(esc(r.nom), r.emoji)}${segmentsMethode(r, "")}`;
  zone.innerHTML = `${entete2}<div class="vide">Chargement des disciplines…</div>`;
  const { data, error } = await sb.from("internat_dossiers_par_discipline")
    .select("id,titre,cas,famille").eq("famille", ctx.famille || "dossier").order("ordre");
  const disciplines = (data || []).filter((d) => d.cas > 0);
  if (error || !disciplines.length) {
    zone.innerHTML = `${entete2}
      <div class="vide vide-internat">
        <p><b>Les cas d'entraînement arrivent.</b></p>
        <p>${esc(r.texte)}</p>
      </div>`;
    return;
  }
  const total = disciplines.reduce((n, d) => n + d.cas, 0);
  const mot = (ctx.mot || "Cas").toLowerCase();
  const pluriel = (n) => `${n} ${mot}${mot.endsWith("s") || n < 2 ? "" : "s"}`;
  zone.innerHTML = `${entete2}
    <p class="petit-gris">${pluriel(total)} à composer, ${esc(ctx.annonce
      || "corrigés par une grille de mots-clés")}. Choisis la discipline que tu veux travailler.</p>
    <div class="grille-matieres">${disciplines.map((d) => `
      <a class="carte carte-matiere" href="${ctx.base}/${d.id}">
        <h3>${esc(d.titre)}</h3>
        <span class="compte-matiere">${pluriel(d.cas)}</span>
      </a>`).join("")}</div>`;
}

function contenuRubrique(r, volet = "") {
  if (!aMethodologie(r.cle)) {
    return `${titreSection(esc(r.nom), r.emoji)}
      <div class="vide vide-internat">
        <p><b>Cette rubrique est en préparation.</b></p>
        <p>${esc(r.texte)}</p>
      </div>`;
  }
  const V = VOLETS_METHODE[r.cle];
  const annonce = volet === "methodologie" ? V.methode : r.texte;
  return `${titreSection(esc(r.nom), r.emoji)}${segmentsMethode(r, volet)}
    <div class="vide vide-internat">
      <p><b>${volet === "methodologie" ? "La méthodologie est en préparation." : "Cette rubrique est en préparation."}</b></p>
      <p>${esc(annonce)}</p>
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
  if (sous[1]) { await vueSujetInternat(zone, f, Number(sous[1]), sous[2]); return; }

  const tete = `${entete("Internat", "Préparer le concours")}${bandeInternat("annales")}
    ${titreSection("Annales · " + esc(f.nom), f.emoji)}${segmentsAnnales(f)}`;
  zone.innerHTML = `${tete}<div class="vide">Chargement des sujets…</div>`;
  const { data, error } = await sb.from("internat_sessions")
    .select("id,annee,annee_epreuve,titre,duree_min").eq("famille", f.cle).eq("type", "annale")
    .eq("publie", true).order("ordre", { ascending: false });
  if (error) { zone.innerHTML = `${tete}<div class="vide">Impossible de charger les sujets. Réessaie dans un instant.</div>`; return; }
  const sessions = data || [];
  zone.innerHTML = `${tete}${titreSection("Par année", "📅")}
    ${sessions.length ? `<div class="liste-annales-internat">${sessions.map((s) => `
      <a class="carte annale-internat" href="#/internat/annales/${f.cle}/${s.id}">
        <span class="annee-internat">${anneeUniv(s)}</span>
      </a>`).join("")}</div>`
      : `<div class="vide vide-internat">
          <p><b>Aucune annale de cette famille pour l'instant.</b></p>
          <p>${esc(f.texte)}</p>
        </div>`}`;
}

/* ------------------------------------------------- Le sujet et sa correction */
/* ------------------------------------------------- Ancrage */
/* Deux façons de revenir sur ce qu'on a travaillé, et l'étudiant choisit la sienne :
   - les QCM d'annales ratés, que l'application connaît déjà par les copies remises ;
   - ses propres ancrages, qu'il rédige lui-même, recto-verso.
   Les deux se révisent de la même manière, et la seconde liste n'appartient qu'à lui. */
const VOLETS_ANCRAGE = [["", "QCM ratés"], ["mes-ancrages", "Mes ancrages"]];

function segmentsAncrage(volet) {
  return `<div class="segments">${VOLETS_ANCRAGE.map(([cle, nom]) =>
    `<a class="${cle === volet ? "actif" : ""}" href="#/internat/ancrage${cle ? "/" + cle : ""}">${esc(nom)}</a>`).join("")}</div>`;
}

/* Les paliers de révision, en jours. Un ancrage su monte d'un palier et revient plus tard ;
   un ancrage manqué redescend au premier et revient le jour même. */
const PALIERS_ANCRAGE = [0, 1, 3, 7, 16, 35];
const echeanceAncrage = (niveau) => {
  const d = new Date();
  d.setDate(d.getDate() + PALIERS_ANCRAGE[Math.min(niveau, PALIERS_ANCRAGE.length - 1)]);
  return d.toISOString().slice(0, 10);
};

async function vueAncrage(zone, sous = []) {
  const r = rubriqueInternat("ancrage");
  const volet = sous[0] === "mes-ancrages" ? "mes-ancrages" : "";
  const tete = `${entete("Internat", "Préparer le concours")}${bandeInternat("ancrage")}
    ${titreSection(esc(r.nom), r.emoji)}${segmentsAncrage(volet)}`;
  if (volet === "mes-ancrages") return mesAncrages(zone, tete);
  return qcmRates(zone, tete);
}

/* ---------------------------------------- 1. les QCM ratés */
/* Une question est « ratée » dès qu'elle n'a pas rapporté les 2 points du barème :
   une erreur comme une copie blanche méritent d'être revues. */
async function qcmRates(zone, tete) {
  zone.innerHTML = `${tete}<div class="vide">Recherche de tes questions ratées…</div>`;
  const { data: copies } = await sb.from("internat_copies").select("id").not("remis_le", "is", null);
  const ids = (copies || []).map((c) => c.id);
  if (!ids.length) {
    zone.innerHTML = `${tete}<div class="vide vide-internat">
      <p><b>Rien à revoir pour l'instant.</b></p>
      <p>Compose une épreuve de QCM dans les annales : les questions qui ne rapportent pas les 2 points viendront se ranger ici.</p>
      <a class="bouton" href="#/internat/annales/qcm">Aller aux annales</a></div>`;
    return;
  }
  const { data: reps } = await sb.from("internat_reponses")
    .select("question_id,points,copie_id").in("copie_id", ids).lt("points", 2);
  // Une même question peut avoir été ratée plusieurs fois : on ne la propose qu'une fois.
  const ratees = [...new Set((reps || []).map((x) => x.question_id))];
  if (!ratees.length) {
    zone.innerHTML = `${tete}<div class="vide vide-internat">
      <p><b>Aucune question ratée.</b></p>
      <p>Tout ce que tu as composé jusqu'ici a rapporté les 2 points. Rien à réancrer.</p></div>`;
    return;
  }
  const { data: qs } = await sb.from("internat_questions")
    .select("id,numero,type,enonce,figure,propositions,bonnes,justifications,explication,notee,session_id")
    .in("id", ratees).eq("publie", true).order("id");
  const questions = (qs || []).filter((q) => q.notee !== false);
  if (!questions.length) { zone.innerHTML = `${tete}<div class="vide">Ces questions ne sont plus disponibles.</div>`; return; }
  zone.innerHTML = `${tete}
    <div class="sujet-tete carte">
      <div class="sur">Ancrage · QCM ratés</div>
      <h1>${questions.length} question${questions.length > 1 ? "s" : ""} à reprendre</h1>
      <p class="gris">Les questions de tes copies qui n'ont pas rapporté les 2 points. Elles sont corrigées ici sans être réenregistrées : c'est un entraînement, pas une nouvelle copie.</p>
    </div>
    <form id="copie-ancrage" class="copie-internat">
      ${questions.map(blocQuestion).join("")}
      <div class="carte actions-copie">
        <button type="submit" class="bouton" id="corriger-ancrage">Corriger</button>
        <p class="petit-gris" id="etat-ancrage"></p>
      </div>
    </form>`;
  brancherSerieLocale(zone, questions, "#copie-ancrage", "#corriger-ancrage", "#etat-ancrage");
}

/* La correction d'une série libre : même affichage que pour une annale, mais le score
   reste à l'écran et n'est pas envoyé — aucune copie n'est créée. */
function brancherSerieLocale(zone, questions, selForm, selBouton, selEtat) {
  const form = zone.querySelector(selForm);
  if (!form) return;
  zone.querySelectorAll('input[type="radio"]').forEach((r) => {
    r.addEventListener("click", () => {
      if (r.dataset.cochee === "1") { r.checked = false; r.dataset.cochee = ""; }
      else { zone.querySelectorAll(`input[name="${r.name}"]`).forEach((a) => (a.dataset.cochee = "")); r.dataset.cochee = "1"; }
    });
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (form.dataset.corrige === "1") return;
    const reponses = {};
    questions.forEach((q) => {
      reponses[q.id] = [...zone.querySelectorAll(`input[name="q-${q.id}"]:checked`)].map((i) => Number(i.value));
    });
    const repondues = questions.filter((q) => reponses[q.id].length).length;
    if (!repondues) { zone.querySelector(selEtat).textContent = "Réponds à au moins une question avant de corriger."; return; }
    form.dataset.corrige = "1";
    zone.querySelector(selBouton).disabled = true;
    const points = questions.reduce((t, q) => t + noteInternat(q.type, q.bonnes || [], reponses[q.id]), 0);
    afficherCorrection(zone, questions, reponses, { points, sur: questions.length * 2 });
  });
}

/* ---------------------------------------- 2. les ancrages de l'étudiant */
async function mesAncrages(zone, tete) {
  zone.innerHTML = `${tete}<div class="vide">Chargement de tes ancrages…</div>`;
  const { data, error } = await sb.from("internat_ancrages")
    .select("id,recto,verso,niveau,echeance,tentatives,reussites").order("echeance").order("id");
  if (error) { zone.innerHTML = `${tete}<div class="vide">Impossible de charger tes ancrages. Réessaie dans un instant.</div>`; return; }
  const liste = data || [];
  const aujourdhui = new Date().toISOString().slice(0, 10);
  const dues = liste.filter((a) => a.echeance <= aujourdhui);
  zone.innerHTML = `${tete}
    <div class="sujet-tete carte">
      <div class="sur">Ancrage · Mes ancrages</div>
      <h1>${liste.length} ancrage${liste.length > 1 ? "s" : ""}</h1>
      <p class="gris">${liste.length
        ? `${dues.length} à revoir aujourd'hui. Un ancrage su revient plus tard, un ancrage manqué revient le jour même.`
        : "Écris ce que tu veux retenir : une question au recto, sa réponse au verso."}</p>
      ${dues.length ? '<button type="button" class="bouton" id="reviser-ancrages">Réviser les ' + dues.length + " à revoir</button>" : ""}
    </div>
    <form class="carte ancrage-forme" id="ancrage-forme">
      <h3>Nouvel ancrage</h3>
      <label class="champ"><span>Recto — ce que tu te demandes</span>
        <textarea id="ancrage-recto" rows="2" maxlength="2000" required placeholder="Mécanisme d'action du tacrolimus ?"></textarea></label>
      <label class="champ"><span>Verso — ce qu'il faut savoir</span>
        <textarea id="ancrage-verso" rows="4" maxlength="4000" required placeholder="Anticalcineurine : fixation sur FKBP-12…"></textarea></label>
      <button type="submit" class="bouton">Ajouter</button>
      <p class="petit-gris" id="ancrage-etat"></p>
    </form>
    <div id="ancrage-liste">${liste.map(carteAncrage).join("") || '<div class="vide vide-internat"><p>Aucun ancrage pour l\'instant.</p></div>'}</div>`;
  brancherMesAncrages(zone, liste, dues);
}

const carteAncrage = (a) => `<article class="carte ancrage-item" data-ancrage="${a.id}">
  <div class="ancrage-texte">
    <p class="ancrage-recto">${esc(a.recto)}</p>
    <p class="ancrage-verso">${esc(a.verso)}</p>
    <p class="petit-gris">Palier ${a.niveau} · à revoir le ${esc(a.echeance)}${a.tentatives ? ` · ${a.reussites}/${a.tentatives} réussis` : ""}</p>
  </div>
  <button type="button" class="lien-discret ancrage-supprimer" data-id="${a.id}">Supprimer</button>
</article>`;

function brancherMesAncrages(zone, liste, dues) {
  const forme = zone.querySelector("#ancrage-forme");
  const etat = zone.querySelector("#ancrage-etat");
  forme.addEventListener("submit", async (e) => {
    e.preventDefault();
    const recto = zone.querySelector("#ancrage-recto").value.trim();
    const verso = zone.querySelector("#ancrage-verso").value.trim();
    if (!recto || !verso) { etat.textContent = "Le recto et le verso sont nécessaires."; return; }
    etat.textContent = "Enregistrement…";
    const { error } = await sb.from("internat_ancrages").insert({ recto, verso });
    if (error) { etat.textContent = "L'ancrage n'a pas pu être enregistré. Réessaie dans un instant."; return; }
    rendre();
  });
  zone.querySelectorAll(".ancrage-supprimer").forEach((b) => {
    b.addEventListener("click", async () => {
      if (!confirm("Supprimer cet ancrage ?")) return;
      const { error } = await sb.from("internat_ancrages").delete().eq("id", Number(b.dataset.id));
      if (error) { etat.textContent = "La suppression a échoué."; return; }
      rendre();
    });
  });
  const bouton = zone.querySelector("#reviser-ancrages");
  if (bouton) bouton.addEventListener("click", () => reviserAncrages(zone, dues));
}

/* La révision : un ancrage à la fois, le verso caché jusqu'à ce que l'étudiant l'ait cherché. */
function reviserAncrages(zone, dues) {
  let i = 0, sus = 0;
  const couche = document.createElement("div");
  couche.className = "fenetre-fond";
  document.body.appendChild(couche);
  const fermer = () => { couche.remove(); rendre(); };
  const montrer = () => {
    if (i >= dues.length) {
      couche.innerHTML = `<div class="fenetre carte">
        <h3>Révision terminée</h3>
        <p class="gris">${sus} ancrage${sus > 1 ? "s" : ""} su${sus > 1 ? "s" : ""} sur ${dues.length}.</p>
        <button type="button" class="bouton" id="ancrage-fin">Fermer</button></div>`;
      couche.querySelector("#ancrage-fin").onclick = fermer;
      return;
    }
    const a = dues[i];
    couche.innerHTML = `<div class="fenetre carte ancrage-revision">
      <div class="sur">Ancrage ${i + 1} sur ${dues.length}</div>
      <p class="ancrage-recto">${esc(a.recto)}</p>
      <div id="ancrage-reponse" hidden><p class="ancrage-verso">${esc(a.verso)}</p></div>
      <div class="ancrage-actions">
        <button type="button" class="bouton" id="ancrage-voir">Voir la réponse</button>
        <button type="button" class="bouton secondaire" id="ancrage-rate" hidden>À revoir</button>
        <button type="button" class="bouton" id="ancrage-su" hidden>Je savais</button>
      </div>
      <button type="button" class="lien-discret" id="ancrage-quitter">Arrêter</button></div>`;
    const voir = couche.querySelector("#ancrage-voir");
    voir.onclick = () => {
      couche.querySelector("#ancrage-reponse").hidden = false;
      voir.hidden = true;
      couche.querySelector("#ancrage-rate").hidden = false;
      couche.querySelector("#ancrage-su").hidden = false;
    };
    couche.querySelector("#ancrage-quitter").onclick = fermer;
    const noter = async (reussi) => {
      const niveau = reussi ? Math.min(a.niveau + 1, PALIERS_ANCRAGE.length - 1) : 0;
      if (reussi) sus++;
      await sb.from("internat_ancrages").update({
        niveau, echeance: echeanceAncrage(niveau), tentatives: a.tentatives + 1,
        reussites: a.reussites + (reussi ? 1 : 0), maj: new Date().toISOString()
      }).eq("id", a.id);
      i++; montrer();
    };
    couche.querySelector("#ancrage-su").onclick = () => noter(true);
    couche.querySelector("#ancrage-rate").onclick = () => noter(false);
  };
  montrer();
}

/* ------------------------------------------------- Le programme du concours */
/* Trois niveaux : les cinq sections, les matières d'une section, les items
   d'une matière. Le contenu viendra s'accrocher aux matières au fur et à mesure. */
function vueProgramme(zone, sous = []) {
  const tete = `${entete("Internat", "Préparer le concours")}${bandeInternat("programme")}`;
  const s = sectionInternat(sous[0]);
  if (!s) { zone.innerHTML = tete + listeSections(); poserComptes(zone); return; }
  const m = matiereInternat(s, sous[1]);
  if (!m) { zone.innerHTML = vueSection(s); poserComptes(zone); return; }
  zone.innerHTML = vueMatiereInternat(s, m);
  chargerContenuMatiere(zone, m);
}

/* Combien de questions d'annales portent sur chaque matière. Une seule requête pour
   toute la visite : les cartes du programme s'en servent, et le compte ne bouge pas
   d'une page à l'autre. */
let promesseComptes = null;
function comptesMatieres() {
  if (!promesseComptes) {
    promesseComptes = (async () => {
      const [d, q] = await Promise.all([
        sb.from("internat_disciplines").select("id,cle"),
        sb.from("internat_questions").select("discipline_id").eq("publie", true).not("session_id", "is", null)
      ]);
      const cles = new Map((d.data || []).map((x) => [x.id, x.cle]));
      const n = {};
      for (const x of q.data || []) {
        const cle = cles.get(x.discipline_id);
        if (cle) n[cle] = (n[cle] || 0) + 1;
      }
      return n;
    })().catch(() => ({}));
  }
  return promesseComptes;
}

const motQuestions = (n) => `${n} question${n > 1 ? "s" : ""}`;

/* Les comptes arrivent après l'affichage : la page est lisible tout de suite, les
   pastilles se remplissent ensuite. */
async function poserComptes(zone) {
  const n = await comptesMatieres();
  zone.querySelectorAll("[data-compte-matiere]").forEach((el) => {
    const c = n[el.dataset.compteMatiere] || 0;
    if (c) el.textContent = motQuestions(c);
  });
  zone.querySelectorAll("[data-compte-section]").forEach((el) => {
    const s = SECTIONS_INTERNAT.find((x) => x.cle === el.dataset.compteSection);
    const c = s ? s.matieres.reduce((t, m) => t + (n[m.cle] || 0), 0) : 0;
    if (c) el.textContent = motQuestions(c);
  });
}

function listeSections() {
  return `<div class="grille-sections">
      ${SECTIONS_INTERNAT.map((s) => `
        <a class="carte carte-section teinte-${s.teinte}" href="#/internat/programme/${s.cle}">
          <span class="romain">${s.romain}</span>
          <span class="emoji-section" aria-hidden="true">${s.emoji}</span>
          <h3>${esc(s.court)}</h3>
          ${s.nom === s.court ? "" : `<p class="nom-long">${esc(s.nom)}</p>`}
          <p class="resume-section">${esc(s.resume)}</p>
          <span class="compte-section">${s.matieres.length} matières · ${compterItems(s)} items</span>
          <span class="compte-questions" data-compte-section="${s.cle}"></span>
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
  return `<a class="retour" href="#/internat/programme">‹ Programme</a>
    <header class="tete-section teinte-${s.teinte}">
      <span class="romain">${s.romain}</span>
      <h1>${esc(s.nom)}</h1>
      <p>${esc(s.resume)}</p>
      <span class="compte-section">${s.matieres.length} matières · ${compterItems(s)} items</span>
    </header>
    <div class="grille-matieres">
      ${s.matieres.map((m) => `
        <a class="carte carte-matiere" href="#/internat/programme/${s.cle}/${m.cle}">
          <h3>${esc(m.nom)}</h3>
          ${m.items.length === 1 && m.items[0][1] === m.nom ? ""
            : `<p class="apercu-items">${esc(apercuMatiere(m))}</p>`}
          <span class="compte-matiere">${m.items.length} item${m.items.length > 1 ? "s" : ""}<span
            class="compte-questions" data-compte-matiere="${m.cle}"></span></span>
        </a>`).join("")}
    </div>`;
}

function vueMatiereInternat(s, m) {
  // La teinte porte sur tout le bloc : l'en-tête et les numéros d'items la reprennent.
  return `<a class="retour" href="#/internat/programme/${s.cle}">‹ ${esc(s.court)}</a>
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
    <div id="contenu-matiere"><div class="vide">Chargement du contenu…</div></div>
    </div>`;
}

/* Le contenu rattaché à une matière. Pour l'instant les questions d'annales : elles
   sont rangées par année, et chaque lien ouvre le sujet sur la question visée. Les
   fiches et les QCM par discipline viendront s'ajouter ici. */
async function chargerContenuMatiere(zone, m) {
  const bloc = zone.querySelector("#contenu-matiere");
  if (!bloc) return;
  const { data: d } = await sb.from("internat_disciplines").select("id").eq("cle", m.cle).maybeSingle();
  const { data, error } = d
    ? await sb.from("internat_questions")
        .select("id,numero,type,enonce,notee,session_id,internat_sessions(annee,titre,famille)")
        .eq("discipline_id", d.id).eq("publie", true)
        // Seules les questions tirées d'une annale se rangent ici : celles écrites au mode
        // tuteur n'appartiennent à aucune session et iront aux QCM par discipline.
        .not("session_id", "is", null).order("numero")
    : { data: [], error: null };
  if (error) {
    bloc.innerHTML = `<div class="carte a-venir"><h3>Le contenu de cette matière</h3>
      <p>Impossible de charger les questions pour l'instant. Réessaie dans un instant.</p></div>`;
    return;
  }
  const questions = data || [];
  if (!questions.length) {
    bloc.innerHTML = `<div class="carte a-venir">
      <h3>Le contenu de cette matière</h3>
      <p>Aucune question d'annales ne porte encore sur ${esc(m.nom.toLowerCase())}.
        Les fiches et les QCM par discipline viendront aussi se ranger ici.</p>
    </div>`;
    return;
  }
  // Par année décroissante : la session la plus récente d'abord.
  const annees = new Map();
  for (const q of questions) {
    const s = q.internat_sessions || {};
    const cle = s.annee || 0;
    if (!annees.has(cle)) annees.set(cle, { annee: s.annee, famille: s.famille || "qcm", liste: [] });
    annees.get(cle).liste.push(q);
  }
  const groupes = [...annees.values()].sort((a, b) => (b.annee || 0) - (a.annee || 0));
  const bornes = groupes.length > 1
    ? ` de ${groupes[groupes.length - 1].annee} à ${groupes[0].annee}`
    : ` de ${groupes[0].annee}`;
  bloc.innerHTML = `<section class="contenu-matiere">
    <h3>${motQuestions(questions.length)} d'annales${bornes}</h3>
    <p class="petit-gris">Chaque lien ouvre le sujet de l'année sur la question.
      Les fiches et les QCM par discipline viendront se ranger ici.</p>
    ${groupes.map((g) => `
      <div class="annee-matiere">
        <h4>${g.annee} <span class="petit-gris">· ${motQuestions(g.liste.length)}</span></h4>
        <ul class="questions-matiere">
          ${g.liste.map((q) => `
            <li><a href="#/internat/annales/${g.famille}/${q.session_id}/${q.id}">
              <span class="num-question">${q.type === "qru" ? "QRU" : "QCM"} ${q.numero}</span>
              <span class="enonce-court">${esc(extrait(q.enonce))}</span>
              ${q.notee === false ? '<span class="hors-bareme">hors barème</span>' : ""}
            </a></li>`).join("")}
        </ul>
      </div>`).join("")}
  </section>`;
}

/* L'énoncé réduit à ce qui distingue la question. Les sujets du concours ouvrent presque
   tous sur la même tournure (« Parmi les propositions suivantes… ») et se ferment sur la
   même interrogation (« …laquelle est exacte ? ») : on retire l'une et l'autre. Mais
   certains énoncés portent tout leur sens dans cette fin de phrase — « lequel est utile au
   diagnostic d'une polyarthrite rhumatoïde ? » — et la couper reviendrait à ne plus rien
   dire. La fin n'est donc retirée que si elle ne contient aucun mot propre à la question :
   chacun de ses mots doit appartenir au vocabulaire de la consigne. */
const TETE = /^(?:parmi\s+(?:les|ces)\s+(?:propositions|affirmations|assertions)(?:\s+suivantes)?|une\s+des\s+(?:affirmations|propositions)\s+suivantes)[\s,]*/i;
const QUEUE = /[,.;]?\s*(?:(?:est|sont)\s+)?(?:laquelle|lequel|lesquelles|lesquels|quelle|quel|quelles|quels|indiquer|indiquez)\b[^?]*\??\s*$/i;
const MOTS_CONSIGNE = new Set(("laquelle lequel lesquelles lesquels quelle quel quelles quels indiquer indiquez " +
  "est sont ne pas celle celles celui ceux qui que la le les l un une seul seule d de des du " +
  "proposition propositions affirmation affirmations assertion assertions reponse reponses " +
  "exact exacte exacts exactes juste justes vrai vraie vrais vraies faux fausse fausses " +
  "inexact inexacte inexacts inexactes suivante suivantes s e es ent").split(" "));

/* Sans accents ni ponctuation : « exacte(s) » et « exactes » doivent se valoir. */
const motsNus = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/[^a-z\s]+/g, " ").split(/\s+/).filter(Boolean);

function extrait(enonce, max = 130) {
  const entier = String(enonce || "").replace(/\s+/g, " ").trim();
  let t = entier.replace(TETE, "");
  const queue = t.match(QUEUE);
  if (queue && motsNus(queue[0]).every((m) => MOTS_CONSIGNE.has(m))) t = t.slice(0, queue.index);
  // La consigne se place parfois en tête, suivie de la proposition à juger.
  const tete = t.match(/^[^?]{0,70}\?\s*/);
  if (tete && motsNus(tete[0]).every((m) => MOTS_CONSIGNE.has(m))) t = t.slice(tete[0].length);
  // « …concernant le cortisol est fausse » : le verdict appartient aussi à la consigne.
  t = t.replace(/\s+(?:est|sont)\s+(?:exacte?s?|justes?|vraies?|fausses?|inexacte?s?)\s*$/i, "");
  t = t.replace(/^[,;:·\s]+/, "").replace(/[,;:·\s]+$/, "");
  if (t.length < 12) t = entier;
  t = t.charAt(0).toUpperCase() + t.slice(1);
  if (t.length <= max) return t;
  const coupe = t.slice(0, max);
  return coupe.slice(0, Math.max(coupe.lastIndexOf(" "), max - 20)).replace(/[ ,;:·]+$/, "") + "…";
}

/* Deux conventions coexistent pour nommer une session : le CNG publie ses recueils par
   mois de composition (« Annales PHA Décembre 2021 »), les étudiants et les préparations
   parlent de la session de l'année universitaire suivante (« concours 2022 »). On affiche
   les deux, pour que l'étudiant s'y retrouve quelle que soit la source qu'il consulte. */
/* Une session porte deux dates : le mois de composition (décembre 2024) et l'année
   universitaire que les étudiants lui donnent (2024-2025). C'est cette dernière qui
   sert partout, et elle suffit : « 2024-2025 » se lit d'un coup d'œil dans une liste. */
const anneeUniv = (s) => (s ? (s.annee_epreuve ? `${s.annee_epreuve}-${s.annee}` : String(s.annee)) : "");

const LETTRES_INTERNAT = ["A", "B", "C", "D", "E"];

/* ------------------------------------------------- Les dossiers thérapeutiques */
/* Une épreuve de dossiers porte cinq cas, chacun avec ses questions rédactionnelles.
   L'étudiant compose, puis découvre d'un coup les propositions de réponses du jury :
   même règle que pour les QCM, on ne corrige qu'une fois la copie rendue. */
/* Sert deux entrées : les épreuves de dossiers des annales, et les cas d'entraînement de
   la rubrique Dossiers. Seuls changent le fil d'Ariane, le titre et le lien des cartes. */
async function vueEpreuveDossiers(zone, f, id, choisi, ctx) {
  const c = ctx || {
    base: `#/internat/annales/${f.cle}`,
    retourNom: `Annales · ${f.nom}`,
    sur: `Annales du concours · ${f.nom}`,
    attente: "Chargement de l'épreuve…",
    absent: "Cette épreuve n'est pas disponible.",
    liste: ["Les dossiers de l'épreuve", "📋"]
  };
  let retour = `<a class="retour" href="${c.base}">‹ ${esc(c.retourNom)}</a>`;
  zone.innerHTML = `${retour}<div class="vide">${esc(c.attente)}</div>`;
  const [s, d] = await Promise.all([
    sb.from("internat_sessions").select("id,annee,annee_epreuve,titre,duree_min").eq("id", id).maybeSingle(),
    sb.from("internat_dossiers").select("id,numero,titre,enonce,figure,source").eq("session_id", id)
      .eq("publie", true).order("numero")
  ]);
  const session = s.data, dossiers = d.data || [];
  // Les cas d'entraînement se rangent par discipline : le titre et le retour
  // dépendent alors de la session ouverte, et non d'un libellé fixe.
  let titre = c.titre;
  if (session && c.parDiscipline) {
    titre = session.titre;
    retour = choisi
      ? `<a class="retour" href="${c.base}/${id}">‹ ${esc(session.titre)}</a>`
      : `<a class="retour" href="${c.base}">‹ ${esc(c.retourNom)}</a>`;
  }
  if (!session || !dossiers.length) {
    zone.innerHTML = `${retour}<div class="vide">${esc(c.absent)}</div>`;
    return;
  }
  const tete = `${retour}
    <div class="sujet-tete carte">
      <div class="sur">${esc(c.sur)}</div>
      <h1>${esc(titre || "Session " + anneeUniv(session))}</h1>
    </div>`;
  const dossier = choisi ? dossiers.find((x) => x.numero === Number(choisi)) : null;
  if (!dossier) {
    zone.innerHTML = `${tete}${titreSection(c.liste[0], c.liste[1])}
      <div class="liste-annales-internat">${dossiers.map((x) => `
        <a class="carte annale-internat" href="${c.base}/${id}/${x.numero}">
          <span class="annee-internat">N°${x.numero}</span>
          ${x.titre ? `<span class="titre-internat">${esc(x.titre)}</span>` : ""}
          <span class="petit-gris">${esc(premiereLigne(x.enonce))}</span>
        </a>`).join("")}</div>
      ${!titre && dossiers.length < 5 ? `<p class="petit-gris">Les autres dossiers de cette session seront ajoutés au fur et à mesure.</p>` : ""}`;
    return;
  }
  const { data: qs } = await sb.from("internat_dossier_questions")
    .select("id,numero,enonce,figure,reponse,figure_reponse,points")
    .eq("dossier_id", dossier.id).order("numero");
  const questions = qs || [];
  const corrige = c.corrige || "Proposition de réponse du jury";
  zone.innerHTML = `${tete}
    <div class="carte cas-dossier">
      <div class="sur">${esc(c.mot || "Dossier")} n°${dossier.numero}</div>
      ${dossier.titre ? `<h2>${esc(dossier.titre)}</h2>` : ""}
      <div class="enonce-dossier">${paragraphes(dossier.enonce)}</div>
      ${dossier.figure || ""}
    </div>
    <form id="copie-dossier" class="copie-internat">
      ${questions.map((q) => blocQuestionDossier(q, corrige)).join("")}
      <div class="carte actions-copie">
        <button type="submit" class="bouton" id="voir-corrige">${esc(c.bouton || "Voir les propositions de réponses")}</button>
        <p class="petit-gris">Compose d'abord tes réponses : la correction s'affiche d'un seul coup, comme à l'épreuve.</p>
      </div>
    </form>
    ${dossier.source ? `<p class="source-dossier">${esc(dossier.source)}</p>` : ""}`;
  brancherCopieDossier(zone, questions, c);
}

const premiereLigne = (t) => {
  const l = String(t || "").split("\n").find((x) => x.trim().length > 30) || String(t || "");
  return l.trim().slice(0, 110) + (l.trim().length > 110 ? "…" : "");
};
const paragraphes = (t) => String(t || "").split(/\n/).filter((l) => l.trim())
  .map((l) => `<p>${esc(l.trim())}</p>`).join("");

function blocQuestionDossier(q, corrige) {
  return `<section class="carte question-internat" id="qd-${q.id}">
    <div class="sur">Question ${q.numero}${q.points ? ` · ${q.points} points` : ""}</div>
    <div class="enonce-internat">${paragraphes(q.enonce)}</div>
    ${q.figure || ""}
    <textarea class="reponse-dossier" rows="6" placeholder="Compose ta réponse…"
      aria-label="Réponse à la question ${q.numero}"></textarea>
    <div class="correction-internat" hidden>
      <div class="score-question">${esc(corrige || "Proposition de réponse du jury")}</div>
      <div class="corrige-dossier">${paragraphes(q.reponse)}</div>
      ${q.figure_reponse || ""}
    </div>
  </section>`;
}

function brancherCopieDossier(zone, questions, c) {
  const form = zone.querySelector("#copie-dossier");
  if (!form) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (form.dataset.corrige === "1") return;
    form.dataset.corrige = "1";
    zone.querySelectorAll(".correction-internat").forEach((c) => (c.hidden = false));
    zone.querySelectorAll(".reponse-dossier").forEach((t) => (t.readOnly = true));
    const actions = zone.querySelector(".actions-copie");
    const ecrites = [...zone.querySelectorAll(".reponse-dossier")].filter((t) => t.value.trim()).length;
    actions.innerHTML = `<h3>${esc((c && c.bilan) || "Propositions de réponses")}</h3>
      <p class="gris">${ecrites} réponse${ecrites > 1 ? "s" : ""} composée${ecrites > 1 ? "s" : ""} sur ${questions.length}.
        Compare point par point : ${esc((c && c.conseil) || "le jury attend des mots-clés, pas une rédaction parfaite.")}</p>
      <button type="button" class="bouton secondaire" id="refaire-dossier">Refaire ce ${esc(((c && c.mot) || "dossier").toLowerCase())}</button>`;
    zone.querySelector("#refaire-dossier").addEventListener("click", () => rendre());
    zone.querySelector(".sujet-tete").scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

async function vueSujetInternat(zone, f, id, visee) {
  if (f.cle === "dossier") return vueEpreuveDossiers(zone, f, id, visee);
  if (f.cle === "exercice") return vueEpreuveDossiers(zone, f, id, visee, CTX_ANNALES_EXERCICES);
  const retour = `<a class="retour" href="#/internat/annales/${f.cle}">‹ Annales · ${esc(f.nom)}</a>`;
  zone.innerHTML = `${retour}<div class="vide">Chargement du sujet…</div>`;
  const [s, q] = await Promise.all([
    sb.from("internat_sessions").select("id,annee,annee_epreuve,titre,duree_min").eq("id", id).maybeSingle(),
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
      <div class="sur">Annales du concours · ${esc(f.nom)}</div>
      <h1>Session ${anneeUniv(session)}</h1>
      ${f.cle === "qcm" ? "" : `<p class="sous-titre-sujet">${esc(session.titre)}</p>`}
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
  // Arrivée depuis une matière du programme : on ouvre le sujet sur la question visée.
  if (visee) {
    const bloc = zone.querySelector(`#q-${Number(visee)}`);
    if (bloc) {
      bloc.classList.add("question-visee");
      if (bloc.scrollIntoView) bloc.scrollIntoView({ block: "center" });
    }
  }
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

/* Le barème du concours a quatre paliers, et chacun sa couleur : tout juste en vert,
   une erreur en jaune, deux en orange, au-delà en rouge. */
function classeScoreInternat(points) {
  if (points === 2) return "plein";
  if (points === 1) return "partiel";
  if (points > 0) return "faible";
  return "nul";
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
      <div class="score-question ${hors ? "hors" : classeScoreInternat(points)}">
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
    // un administrateur peut réécrire la correction sans quitter la copie
    if (typeof brancherStyloInternat === "function") brancherStyloInternat(corr, q);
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
