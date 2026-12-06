/* PharmaKix web — icônes au trait.
   Les vues écrivent encore des émojis (hérités de l'appli) : ils sont remplacés à l'affichage
   par ces icônes dessinées, plus sobres et cohérentes avec le site. */
"use strict";

const TRACES = {
  livre: '<path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5z"/><path d="M4 20.5A2.5 2.5 0 016.5 23H20v-5"/>',
  livreOuvert: '<path d="M2 5h6a4 4 0 014 4v12a3 3 0 00-3-3H2zM22 5h-6a4 4 0 00-4 4v12a3 3 0 013-3h7z"/>',
  gelule: '<path d="M10.5 20.5l10-10a4.95 4.95 0 00-7-7l-10 10a4.95 4.95 0 007 7zM8.5 8.5l7 7"/>',
  flamme: '<path d="M12 3c.5 3 4 5 4 9a4 4 0 11-8 0c0-1.6.7-2.8 1.6-3.6.1 1.5.9 2.4 1.9 2.7C11 8.5 11 5.5 12 3z"/>',
  cible: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  eclair: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  epees: '<path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 6.5L18 3h3v3l-3.5 8.5M5 14l4 4M7 17l-3 3M3 19l2 2"/>',
  groupe: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-5.5 6.5-5.5s6.5 1.9 6.5 5.5M16 4.6a3.5 3.5 0 010 6.8M18.5 14.8c1.8.7 3 2.3 3 5.2"/>',
  personne: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
  trophee: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3"/>',
  medaille: '<circle cx="12" cy="15" r="6"/><path d="M8.5 3l3.5 6 3.5-6"/>',
  document: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  presse: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
  bulle: '<path d="M4 5h16v11H9l-5 4z"/>',
  alerte: '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4M12 17.2v.1"/>',
  seringue: '<path d="M18 2l4 4M20 4l-4 4M14 6l4 4M15 7l-9 9-2 4 4-2 9-9M9 11l2 2M7 13l2 2"/>',
  feuille: '<path d="M5 20c0-9 6-15 15-15 0 9-5.5 15-14.5 15z"/><path d="M5 20l8-8"/>',
  calculette: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11.5h.01M12 11.5h.01M16 11.5h.01M8 15.5h.01M12 15.5h.01M16 15.5h.01"/>',
  alambic: '<path d="M10 3h4M10.5 3v5.2a6.5 6.5 0 103 0V3"/><path d="M6.2 14.5h11.6"/>',
  diamant: '<path d="M6 4h12l3.5 5L12 21 2.5 9z"/><path d="M2.5 9h19M9 4l-1.5 5L12 21l4.5-12L15 4"/>',
  fiole: '<path d="M9 3h6M10 3v6l-5.5 9.5A1.7 1.7 0 006 21h12a1.7 1.7 0 001.5-2.5L14 9V3M7.5 15h9"/>',
  loupe: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  boucle: '<path d="M17 2l4 4-4 4M3 11V9a3 3 0 013-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 01-3 3H3"/>',
  chrono: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>',
  sablier: '<path d="M6 2h12M6 22h12M7 2c0 5 10 5 10 10S7 17 7 22M17 2c0 5-10 5-10 10s10 5 10 10"/>',
  cadeau: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8C10.5 4 7 4 7 6s3 2 5 2c2 0 5 0 5-2s-3.5-2-5 2"/>',
  etincelle: '<path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  valide: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 10"/>',
  calendrier: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  toque: '<path d="M2 9.5L12 5l10 4.5L12 14z"/><path d="M6 11.5v4.5c3.5 2.5 8.5 2.5 12 0v-4.5M22 9.5v5"/>',
  faculte: '<path d="M3 21h18M5 21V11M9.5 21V11M14.5 21V11M19 21V11M2 11l10-6.5L22 11z"/>',
  graphique: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  baisse: '<path d="M3 7l6 6 4-4 8 8"/><path d="M21 11v6h-6"/>',
  cerveau: '<path d="M12 5.5A3 3 0 006.6 4 3 3 0 004 7.5a3 3 0 00-1 4.6A3 3 0 005 17a3 3 0 004.5 2.5A2.5 2.5 0 0012 18zM12 5.5A3 3 0 0117.4 4 3 3 0 0120 7.5a3 3 0 011 4.6 3 3 0 01-2 4.9 3 3 0 01-4.5 2.5A2.5 2.5 0 0112 18zM12 5.5V18"/>',
  coeur: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 9c0 6-8 11-8 11z"/>',
  poumons: '<path d="M12 3v8M12 11c-1.5 0-2.5-1.5-3.5-1S4 14.5 4 18c0 1.5 1 2.5 2.5 2.5 3 0 4-2 4-5V11M12 11c1.5 0 2.5-1.5 3.5-1S20 14.5 20 18c0 1.5-1 2.5-2.5 2.5-3 0-4-2-4-5V11"/>',
  microbe: '<circle cx="12" cy="12" r="5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  goutte: '<path d="M12 3c4 5 6.5 8.2 6.5 11.5a6.5 6.5 0 01-13 0C5.5 11.2 8 8 12 3z"/>',
  trousse: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M12 10.5v6M9 13.5h6"/>',
  pansement: '<rect x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="M10 12h.01M12 10h.01M14 12h.01M12 14h.01"/>',
  couverts: '<path d="M7 2v8a2 2 0 002 2v10M11 2v6a2 2 0 01-2 2M7 2v6M17 2c-2 2-2 6 0 8v12"/>',
  main: '<path d="M8 13V5.5a1.5 1.5 0 013 0V12M11 11V4a1.5 1.5 0 013 0v7M14 11V5.5a1.5 1.5 0 013 0V14c0 4-2.5 7-6.5 7-3 0-4.5-1.5-6-4l-1.8-3a1.5 1.5 0 012.5-1.6L8 15"/>',
  etoile: '<path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/>',
  marque: '<path d="M6 3h12v18l-6-4.2L6 21z"/>',
  stethoscope: '<path d="M5 3v6a5 5 0 0010 0V3M10 14v2a5 5 0 0010 0v-3"/><circle cx="20" cy="11" r="2"/>',
  bouclier: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  ampoule: '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z"/>',
  pousse: '<path d="M12 21v-9M12 12c0-4-3-6.5-7.5-6.5 0 4 3 6.5 7.5 6.5zM12 14c0-3.5 2.5-5.5 7-5.5 0 3.5-2.5 5.5-7 5.5z"/>',
  cadenas: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
  cadenasOuvert: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 017.8-1.2"/>',
  partage: '<path d="M12 15V3M7 8l5-5 5 5M5 14v6h14v-6"/>',
  reglages: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  epingle: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0112 2.5a7 7 0 017 7C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  soleil: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  cle: '<path d="M14.7 6.3a4 4 0 105.6 5.6L22 10l-3-3-2 2-2.3-2.7zM14.7 6.3L3 18v3h3l1-1v-2h2v-2h2l3.7-3.7"/>',
  hopital: '<path d="M4 21V5a2 2 0 012-2h12a2 2 0 012 2v16M2 21h20M10 21v-4h4v4M12 7v4M10 9h4"/>',
  lien: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
  melange: '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  interdit: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
  bravo: '<path d="M5.5 21L3 18.5 12 9l3 3zM14 4l1 2M19 3l-1 2.5M20 9l-2 .5M17 11l1.5 1.5M11 3.5L12 6"/>',
  enveloppe: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  oeil: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  oreille: '<path d="M7 9a5 5 0 0110 0c0 3.5-3.5 4.5-3.5 8a3 3 0 01-6 .5M10 9.5a2 2 0 014 0c0 1.5-2 2-2 3.5"/>',
  nez: '<path d="M12 3v10l-3.2 3.2A2.2 2.2 0 0012 19a2.2 2.2 0 003.2-2.8L12 13"/>',
  bouche: '<path d="M3 12c3-3 6-3.5 9-1.5 3-2 6-1.5 9 1.5-3 4-6 5.5-9 5.5S6 16 3 12zM3 12h18"/>',
  hausse: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  balance: '<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 006 0zM19 7l-3 7a3 3 0 006 0z"/>',
  etiquette: '<path d="M3 3h8l10 10-8 8L3 11z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  cartes: '<rect x="3" y="6" width="12" height="15" rx="2"/><path d="M8 3h11a2 2 0 012 2v12"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  lunettes: '<circle cx="6.5" cy="15" r="3.5"/><circle cx="17.5" cy="15" r="3.5"/><path d="M10 15h4M3 15l2-8h2M21 15l-2-8h-2"/>'
};

const EMOJI_ICONE = {
  "📘": "livre", "📗": "livre", "📚": "livre", "📖": "livreOuvert", "💊": "gelule", "🔥": "flamme", "🎯": "cible", "⚡": "eclair",
  "⚔️": "epees", "⚔": "epees", "👥": "groupe", "👤": "personne", "🧑": "personne", "🧑‍⚕️": "personne", "🏆": "trophee", "🏅": "medaille",
  "🥇": "medaille", "🥈": "medaille", "🥉": "medaille", "📄": "document", "📋": "presse", "💬": "bulle", "⚠️": "alerte", "⚠": "alerte",
  "💉": "seringue", "🌿": "feuille", "🧮": "calculette", "🧪": "fiole", "⚗️": "alambic", "⚗": "alambic", "💎": "diamant", "🔍": "loupe", "🔎": "loupe", "🔁": "boucle", "↩️": "boucle",
  "⏱️": "chrono", "⏱": "chrono", "⏳": "sablier", "🎁": "cadeau", "✨": "etincelle", "🎉": "bravo", "✅": "valide", "📅": "calendrier",
  "🗓️": "calendrier", "🗓": "calendrier", "🎓": "toque", "🏛️": "faculte", "🏛": "faculte", "📊": "graphique", "📉": "baisse",
  "🧠": "cerveau", "❤️": "coeur", "🫶": "coeur", "🫁": "poumons", "🦠": "microbe", "💧": "goutte", "🧰": "trousse", "🩹": "pansement",
  "🍽️": "couverts", "🤰": "coeur", "✋": "main", "⭐": "etoile", "🔖": "marque", "🩺": "stethoscope", "🛡️": "bouclier", "💡": "ampoule",
  "🌱": "pousse", "🔒": "cadenas", "🔓": "cadenasOuvert", "📤": "partage", "⚙️": "reglages", "📍": "epingle", "☀️": "soleil",
  "🛠️": "cle", "🏥": "hopital", "🔗": "lien", "🔀": "melange", "⛔": "interdit", "⚕️": "stethoscope", "📝": "document",
  "🕶️": "lunettes", "🪄": "etincelle", "📐": "graphique", "🚨": "alerte", "📨": "enveloppe", "📌": "epingle", "👃": "nez", "👄": "bouche",
  "👂": "oreille", "👁️": "oeil", "👁": "oeil", "📈": "hausse", "⚖️": "balance", "🧾": "presse", "🏷️": "etiquette", "🃏": "cartes",
  "🖼️": "image", "✳️": "etincelle", "🫘": "fiole", "💯": "cible", "🇫🇷": "epingle"
};
// Émojis purement décoratifs : simplement retirés
const EMOJI_RETIRES = ["👋", "😊", "🙂", "😉", "🚀", "💪", "👏"];

const svgIcone = (nom, cls = "") =>
  TRACES[nom] ? `<svg class="i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRACES[nom]}</svg>` : "";
// Icône depuis un nom ou un émoji
const ic = (x, cls) => svgIcone(TRACES[x] ? x : EMOJI_ICONE[x], cls);

const motifEmoji = new RegExp(
  [...Object.keys(EMOJI_ICONE), ...EMOJI_RETIRES].sort((a, b) => b.length - a.length).map((e) => e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + "|\\uFE0F",
  "gu"
);
const MEDAILLES = { "🥇": "or", "🥈": "argent", "🥉": "bronze" };

// Remplace les émojis des nœuds texte par les icônes (sans toucher aux champs de saisie)
function remplacerEmojis(racine) {
  const marcheur = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => {
      const p = n.parentElement;
      if (!p || /^(SCRIPT|STYLE|TEXTAREA|INPUT|TITLE)$/.test(p.tagName) || p.closest("svg")) return NodeFilter.FILTER_REJECT;
      motifEmoji.lastIndex = 0;
      return motifEmoji.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
    }
  });
  const noeuds = [];
  while (marcheur.nextNode()) noeuds.push(marcheur.currentNode);
  for (const n of noeuds) {
    const p = n.parentElement;
    // Dans une liste déroulante, on ne peut pas mettre d'image : on retire l'émoji
    if (p.tagName === "OPTION") { n.nodeValue = n.nodeValue.replace(motifEmoji, "").replace(/^\s+/, ""); continue; }
    const morceaux = n.nodeValue.split(motifEmoji);
    const trouves = n.nodeValue.match(motifEmoji) || [];
    const frag = document.createDocumentFragment();
    morceaux.forEach((txt, i) => {
      if (txt) frag.append(i > 0 && !TRACES[EMOJI_ICONE[trouves[i - 1]]] ? txt.replace(/^\s/, "") : txt);
      const e = trouves[i];
      if (!e) return;
      const nom = EMOJI_ICONE[e];
      if (!nom) return;
      const t = document.createElement("template");
      t.innerHTML = svgIcone(nom, MEDAILLES[e] ? "medaille-" + MEDAILLES[e] : "");
      frag.append(t.content);
    });
    n.replaceWith(frag);
  }
}

// Surveille l'interface : tout ce qui s'affiche passe par le remplacement
function surveillerEmojis() {
  let enAttente = false;
  const observateur = new MutationObserver(() => {
    if (enAttente) return;
    enAttente = true;
    queueMicrotask(() => { enAttente = false; observateur.disconnect(); remplacerEmojis(document.body); brancher(); });
  });
  const brancher = () => observateur.observe(document.body, { childList: true, subtree: true, characterData: true });
  remplacerEmojis(document.body);
  brancher();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", surveillerEmojis);
else surveillerEmojis();
