/* PharmaKix — les TP et ED d'une matière réunis en un seul document
   Même objet que les recueils d'annales : une couverture, un sommaire, puis les séances
   rédigées à la suite. Le document est construit ici à partir du contenu Supabase, puis
   ouvert en plein écran par ouvrirLecteur(), qui bloque copie, impression et clic droit. */
"use strict";

function styleDocumentTP() {
  return `
@font-face { font-family: "Archivo"; font-weight: 400; src: url("/polices/Archivo-Regular.woff2"); }
@font-face { font-family: "Archivo"; font-weight: 500; src: url("/polices/Archivo-Medium.woff2"); }
@font-face { font-family: "Archivo"; font-weight: 600; src: url("/polices/Archivo-SemiBold.woff2"); }
@font-face { font-family: "Archivo"; font-weight: 700; src: url("/polices/Archivo-Bold.woff2"); }
@font-face { font-family: "Archivo"; font-weight: 800; src: url("/polices/Archivo-ExtraBold.woff2"); }
@font-face { font-family: "Archivo"; font-weight: 900; src: url("/polices/Archivo-Black.woff2"); }
@font-face { font-family: "ArchivoC"; font-weight: 900; src: url("/polices/ArchivoCondensed-Black.woff2"); }
:root { --encre:#04221a; --doux:#40584e; --vert:#0d7340; --pale:#dce9e1; --creme:#f6f4ee; --trait:#d9e2dc; }
@page { size: A4; margin: 16mm 15mm 18mm; }
@page :first { margin: 0; }
* { box-sizing: border-box; }
body { margin: 0; font-family: "Archivo", sans-serif; color: var(--encre); font-size: 10.2pt; line-height: 1.5; background: #fff; }
b, strong { font-weight: 700; }

/* Couverture */
.couv { min-height: 297mm; width: 210mm; max-width: 100%; background: #062b20; color: #f2f7f4; position: relative; overflow: hidden; padding: 30mm 22mm; }
.couv::before { content: ""; position: absolute; right: -60mm; top: -50mm; width: 190mm; height: 190mm; border-radius: 50%; background: radial-gradient(circle, #0e9f5b55, transparent 65%); }
.couv-logo { display: flex; align-items: center; gap: 12px; font-weight: 800; font-size: 17pt; letter-spacing: -.01em; }
.couv-logo img { width: 42px; height: 42px; }
.couv-sur { margin-top: 26mm; font-family: "ArchivoC"; font-weight: 900; letter-spacing: .2em; text-transform: uppercase; font-size: 10pt; color: #7fd6a6; }
.couv h1 { font-family: "ArchivoC"; font-weight: 900; font-size: 64pt; line-height: .9; margin: 6mm 0 0; letter-spacing: -.01em; text-transform: uppercase; }
.couv h1 span { color: #2fd082; display: block; }
.couv-trace { position: absolute; left: 0; right: 0; top: 118mm; height: 40mm; opacity: .9; }
.couv-ue { margin-top: 70mm; font-size: 13pt; color: #cfe3d8; max-width: 120mm; }
.couv-stats { position: absolute; left: 22mm; right: 22mm; bottom: 26mm; display: grid; grid-template-columns: repeat(3, 1fr); gap: 6mm; }
.couv-stats div { border-top: 2px solid #2fd082; padding-top: 3mm; }
.couv-stats b { display: block; font-family: "ArchivoC"; font-weight: 900; font-size: 30pt; line-height: 1; color: #fff; }
.couv-stats span { font-size: 9.5pt; color: #a9c9b8; }
.couv-pied { position: absolute; left: 22mm; bottom: 12mm; font-size: 8.5pt; color: #7e9e8e; }

/* Sommaire */
.feuille { width: 210mm; max-width: 100%; margin: 0 auto; padding: 16mm 15mm 18mm; }
.titre-page { font-family: "ArchivoC"; font-weight: 900; font-size: 30pt; text-transform: uppercase; line-height: 1; margin: 0 0 2mm; }
.sous-page { color: var(--doux); margin: 0 0 8mm; font-size: 11pt; }
.som-bloc { display: grid; grid-template-columns: 34mm 1fr; gap: 4mm; padding: 4mm 0; border-top: 1px solid var(--trait); break-inside: avoid; }
.som-genre { font-family: "ArchivoC"; font-weight: 900; font-size: 22pt; color: var(--vert); line-height: 1; }
.som-bloc ul { list-style: none; margin: 0; padding: 0; }
.som-bloc li { margin-bottom: 3mm; }
.som-bloc a { display: flex; align-items: baseline; gap: 3mm; color: inherit; text-decoration: none; font-weight: 700; font-size: 12pt; }
.som-bloc a i { flex: 1; border-bottom: 1.5px dotted #9fb3a8; }
.som-bloc a b { font-weight: 600; font-size: 9.5pt; color: var(--doux); }
.som-parties { font-size: 8.5pt; color: var(--doux); margin-top: .5mm; }

/* Séances */
.seance { break-before: page; padding-top: 6mm; }
.seance-sur { font-family: "ArchivoC"; font-weight: 900; letter-spacing: .2em; text-transform: uppercase; font-size: 9pt; color: var(--vert); }
.seance h2 { font-family: "ArchivoC"; font-weight: 900; font-size: 26pt; text-transform: uppercase; line-height: 1.02; margin: 2mm 0 6mm; }
.partie { break-inside: auto; margin-bottom: 7mm; }
.partie-t { display: flex; align-items: baseline; gap: 3mm; margin: 0 0 3mm; padding-bottom: 1.6mm; border-bottom: 2px solid var(--vert); font-size: 12pt; font-weight: 800; }
.partie-t em { margin-left: auto; font-style: normal; font-weight: 600; font-size: 8.5pt; color: var(--doux); }
.md h3, .md h4, .md h5 { font-size: 11pt; font-weight: 800; margin: 5mm 0 2mm; }
.md p { margin: 0 0 2.5mm; }
.md ul, .md ol { margin: 0 0 3mm; padding-left: 6mm; }
.md li { margin-bottom: 1mm; }
.md blockquote { margin: 3mm 0; padding: 2.5mm 4mm; background: var(--creme); border-left: 3px solid var(--vert); font-size: 9.6pt; }
.md blockquote p:last-child { margin-bottom: 0; }
.md code { font-family: ui-monospace, Menlo, monospace; font-size: .9em; background: var(--pale); padding: 0 1mm; border-radius: 3px; }
.tableau-defile { overflow-x: auto; }
.md table { width: 100%; border-collapse: collapse; margin: 3mm 0; font-size: 9pt; break-inside: avoid; }
.md th, .md td { border: 1px solid var(--trait); padding: 1.6mm 2.2mm; text-align: left; vertical-align: top; }
.md thead th { background: var(--pale); font-weight: 700; }
.md figure.schema-lecon { margin: 3mm 0; text-align: center; }
.md figure.schema-lecon svg { max-width: 130mm; width: 100%; height: auto; }
.md figcaption { font-size: 8pt; color: var(--doux); margin-top: 1mm; }
.fin { margin-top: 10mm; padding: 4mm 5mm; background: var(--creme); border-radius: 10px; font-size: 9.6pt; color: var(--doux); }
@media (max-width: 760px) {
  .couv { padding: 18mm 10mm; min-height: 0; }
  .couv h1 { font-size: 38pt; }
  .couv-ue { margin-top: 30mm; }
  .couv-trace { position: static; height: 26mm; margin: 8mm 0 0; }
  .couv-stats { position: static; margin-top: 10mm; grid-template-columns: repeat(3, 1fr); gap: 4mm; }
  .couv-stats b { font-size: 20pt; }
  .couv-pied { position: static; margin-top: 8mm; }
  .feuille { padding: 10mm 6mm; }
  .som-bloc { grid-template-columns: 1fr; }
}`;
}

/* Le titre de la matière coupé en deux, comme sur les couvertures d'annales */
function couperTitre(nom) {
  const n = esc(nom);
  if (n.length < 9) return `<h1>${n}</h1>`;
  const c = Math.round(n.length * 0.55);
  let i = n.lastIndexOf(" ", c);
  if (i < 3) i = n.indexOf(" ", c);
  if (i < 3) i = c;
  return `<h1>${n.slice(0, i).trim()}<span>${n.slice(i).trim()}</span></h1>`;
}

const GENRES = { ED: "ED", TD: "TD", TP: "TP" };
const genreDe = (nom) => (nom.match(/^(ED|TD|TP)\b/) || [])[1] || "Séances";

function documentTPHtml(u, seances, tronque) {
  const nbQ = seances.reduce((n, s) => n + s.questions.length, 0);
  const nbP = seances.reduce((n, s) => n + s.sections.length, 0);
  const minutes = seances.reduce((n, s) => n + (s.duree_minutes || 0), 0);
  const ancre = (s) => `s-${s.id.replace(/[^a-z0-9-]/gi, "")}`;

  const groupes = [];
  for (const s of seances) {
    const g = genreDe(s.nom);
    const d = groupes.find((x) => x.g === g) || (groupes.push({ g, l: [] }), groupes[groupes.length - 1]);
    d.l.push(s);
  }
  const sommaire = groupes.map((d) => `<div class="som-bloc"><div class="som-genre">${esc(GENRES[d.g] || d.g)}</div><ul>${d.l.map((s) => `
    <li><a href="#${ancre(s)}"><span>${esc(s.nom.replace(/^(ED|TD|TP)\s*\d*\s*·\s*/, ""))}</span><i></i><b>${s.sections.length} partie${s.sections.length > 1 ? "s" : ""}</b></a>
      <div class="som-parties">${s.sections.map((x) => esc(x.titre)).join(" · ")}</div></li>`).join("")}</ul></div>`).join("");

  const corps = seances.map((s) => `<section class="seance feuille" id="${ancre(s)}">
    <div class="seance-sur">${esc(genreDe(s.nom))} · ${esc(u.nom)}</div>
    <h2>${esc(s.nom.replace(/^(ED|TD|TP)\s*\d*\s*·\s*/, ""))}</h2>
    ${s.sections.map((x, n) => `<div class="partie">
      <h3 class="partie-t">${esc(x.titre)}<em>${n + 1} / ${s.sections.length}</em></h3>
      <div class="md">${md(x.contenu)}</div></div>`).join("")}
  </section>`).join("");

  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>TP et ED · ${esc(u.nom)}</title><style>${styleDocumentTP()}</style></head><body>
<section class="couv">
  <div class="couv-logo"><img src="/logo.svg" alt="">PharmaKix</div>
  <div class="couv-sur">TP et ED corrigés</div>
  ${couperTitre(u.nom)}
  <svg class="couv-trace" viewBox="0 0 800 120" preserveAspectRatio="none"><polyline fill="none" stroke="#2fd082" stroke-width="3" stroke-linejoin="round"
    points="0,70 150,70 168,36 182,104 196,70 260,70 276,50 292,90 308,70 400,70 418,36 432,104 446,70 520,70 536,52 552,88 568,70 660,70 678,40 692,100 706,70 800,70"/></svg>
  <div class="couv-ue">${u.annee}<sup>e</sup> année · semestre ${u.semestre} · les séances de TP et d'ED faites en cours, rédigées et corrigées, dans l'ordre de l'année.</div>
  <div class="couv-stats">
    <div><b>${seances.length}</b><span>séance${seances.length > 1 ? "s" : ""} corrigée${seances.length > 1 ? "s" : ""}</span></div>
    <div><b>${nbP}</b><span>parties rédigées</span></div>
    <div><b>${nbQ || minutes}</b><span>${nbQ ? "questions corrigées" : "minutes de lecture"}</span></div>
  </div>
  <div class="couv-pied">pharmakix.fr · Document réservé aux abonnés PharmaKix</div>
</section>
<section class="feuille">
  <h2 class="titre-page">Sommaire</h2>
  <p class="sous-page">Les séances sont rangées dans l'ordre de l'année. Chaque partie reprend un temps de la séance.</p>
  ${sommaire}
</section>
${corps}
${tronque ? `<section class="feuille"><div class="fin"><b>La suite est réservée aux abonnés.</b> Ce document contient la première séance de la matière. Les ${tronque} autres séances de TP et d'ED sont incluses dans Premium.</div></section>` : ""}
</body></html>`;
}
