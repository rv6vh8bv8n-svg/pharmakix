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
    texte: "Le programme des semaines qui restent avant le concours." }
];

const rubriqueInternat = (cle) => RUBRIQUES_INTERNAT.find((r) => r.cle === cle);

/* ---------------------------------------------------------------- Accès */
const accesInternat = () => etat.admin || (etat.finInternat && etat.finInternat > new Date());

function offreInternat() {
  return `${entete("Internat", "L'internat, à part")}
    <div class="internat-offre">
      <p>L'espace internat est vendu séparément du Premium : il a ses propres QCM, ses dossiers,
        ses annales et ses concours blancs.</p>
      <p>Il n'est pas encore ouvert. Laisse-moi ton accord et tu seras prévenu dès l'ouverture.</p>
      <a class="bouton" href="#/profil">Revenir à mon profil</a>
    </div>`;
}

/* ---------------------------------------------------------------- Vues */
function vueInternat(zone, route = []) {
  entrerInternat();
  if (!accesInternat()) { zone.innerHTML = offreInternat(); return; }
  const r = rubriqueInternat(route[0]) || RUBRIQUES_INTERNAT[0];
  zone.innerHTML = `${entete("Internat", "Préparer le concours")}
    ${bandeInternat(r.cle)}
    ${contenuRubrique(r, route.slice(1))}`;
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

function contenuRubrique(r, sous = []) {
  if (r.cle === "annales") return contenuAnnales(sous);
  return `${titreSection(esc(r.nom), r.emoji)}
    <div class="vide vide-internat">
      <p><b>Cette rubrique est en préparation.</b></p>
      <p>${esc(r.texte)}</p>
    </div>`;
}

function contenuAnnales(sous) {
  const f = familleAnnales(sous[0]);
  // Même sélecteur segmenté que l'onglet Cours, pour que l'étudiant retrouve ses repères.
  const onglets = `<div class="segments">${FAMILLES_ANNALES.map((x) =>
    `<a class="${f && x.cle === f.cle ? "actif" : ""}" href="#/internat/annales/${x.cle}">${esc(x.nom)}</a>`).join("")}</div>`;
  if (!f) {
    return `${titreSection("Annales du concours", "📄")}${onglets}
      <div class="vide vide-internat"><p>Choisis le type d'épreuve que tu veux travailler.</p></div>`;
  }
  return `${titreSection("Annales · " + esc(f.nom), f.emoji)}${onglets}
    ${titreSection("Par année", "📅")}
    <div class="vide vide-internat">
      <p><b>Aucune annale de cette famille pour l'instant.</b></p>
      <p>${esc(f.texte)}</p>
    </div>`;
}
