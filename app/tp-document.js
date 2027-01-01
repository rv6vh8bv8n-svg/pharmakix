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
/* Fond de lecture : les pages sont centrées dessus, comme dans une visionneuse */
body { margin: 0; padding: 0 0 10mm; font-family: "Archivo", sans-serif; color: var(--encre); font-size: 10.2pt; line-height: 1.5; background: #e6ebe8; }
.couv, .feuille { margin: 0 auto; box-shadow: 0 1px 6px rgba(4, 34, 26, .14); }
.feuille + .feuille, .couv + .feuille { margin-top: 8mm; }
@media print { body { background: #fff; padding: 0; } .couv, .feuille { box-shadow: none; margin-top: 0; } }
b, strong { font-weight: 700; }

/* Couverture */
/* Tout en flux : la couverture d'annales était calée en absolu pour un titre court
   (« Cardiologie »). Un sujet d'ED est bien plus long et venait chevaucher le reste. */
.couv { min-height: 297mm; width: 210mm; max-width: 100%; background: #062b20; color: #f2f7f4;
  position: relative; overflow: hidden; padding: 24mm 22mm 16mm; display: flex; flex-direction: column; }
.feuille { background: #fff; }
.couv > * { position: relative; }
.couv::before { content: ""; position: absolute; right: -60mm; top: -50mm; width: 190mm; height: 190mm; border-radius: 50%; background: radial-gradient(circle, #0e9f5b55, transparent 65%); }
.couv-logo { display: flex; align-items: center; gap: 10px; font-weight: 800; font-size: 16pt; letter-spacing: -.01em; }
.couv-logo img { width: 36px; height: 36px; }
.couv-sur { margin-top: 16mm; font-family: "ArchivoC"; font-weight: 900; letter-spacing: .2em; text-transform: uppercase; font-size: 10pt; color: #7fd6a6; }
.couv h1 { font-family: "ArchivoC"; font-weight: 900; font-size: 52pt; line-height: .92; margin: 5mm 0 0; letter-spacing: -.01em; text-transform: uppercase; overflow-wrap: break-word; }
.couv h1.long { font-size: 40pt; }
.couv h1.tres-long { font-size: 31pt; }
.couv h1 span { color: #2fd082; display: block; }
.couv-trace { height: 26mm; width: 100%; margin: 9mm 0 0; flex: none; opacity: .9; }
.couv-ue { margin-top: 9mm; font-size: 12pt; color: #cfe3d8; max-width: 130mm; }
.couv-stats { margin-top: auto; padding-top: 16mm; display: grid; grid-template-columns: repeat(3, 1fr); gap: 6mm; }
.couv-stats div { border-top: 2px solid #2fd082; padding-top: 3mm; }
.couv-stats b { display: block; font-family: "ArchivoC"; font-weight: 900; font-size: 30pt; line-height: 1; color: #fff; }
.couv-stats span { font-size: 9.5pt; color: #a9c9b8; }
.couv-pied { margin-top: 7mm; font-size: 8.5pt; color: #7e9e8e; }

/* Sommaire */
.feuille { width: 210mm; max-width: 100%; padding: 16mm 15mm 18mm; }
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
  .couv { padding: 14mm 9mm; min-height: 0; }
  .couv h1 { font-size: 34pt; }
  .couv h1.long { font-size: 27pt; }
  .couv h1.tres-long { font-size: 22pt; }
  .couv-trace { height: 18mm; margin: 7mm 0 0; }
  .couv-stats { padding-top: 10mm; gap: 4mm; }
  .couv-stats b { font-size: 20pt; }
  .feuille { padding: 10mm 6mm; }
  body { padding-bottom: 6mm; }
  .feuille + .feuille, .couv + .feuille { margin-top: 5mm; }
  .som-bloc { grid-template-columns: 1fr; }
}`;
}

/* Le titre de la matière coupé en deux, comme sur les couvertures d'annales */
function couperTitre(nom) {
  const n = esc(nom);
  const cl = nom.length > 46 ? " class=\"tres-long\"" : nom.length > 30 ? " class=\"long\"" : "";
  if (n.length < 9) return `<h1${cl}>${n}</h1>`;
  const c = Math.round(n.length * 0.55);
  let i = n.lastIndexOf(" ", c);
  if (i < 3) i = n.indexOf(" ", c);
  if (i < 3) i = c;
  return `<h1${cl}>${n.slice(0, i).trim()}<span>${n.slice(i).trim()}</span></h1>`;
}

const GENRES = { ED: "ED", TD: "TD", TP: "TP" };
const genreDe = (nom) => (nom.match(/^(ED|TD|TP)\b/) || [])[1] || "Séances";

/* Le document d'UNE séance : sa page de titre, son sommaire, puis son texte. */
function documentTPHtml(u, s) {
  const genre = genreDe(s.nom);
  const sujet = s.nom.replace(/^(ED|TD|TP)\s*(\d+)?\s*·\s*/, "");
  const num = (s.nom.match(/^(?:ED|TD|TP)\s*(\d+)/) || [])[1];
  const lib = (GENRES[genre] || genre) + (num ? ` ${num}` : "");

  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(lib)} · ${esc(sujet)}</title><style>${styleDocumentTP()}</style></head><body>
<section class="couv">
  <div class="couv-logo"><img src="/logo.svg" alt="">PharmaKix</div>
  <div class="couv-sur">${esc(lib)} corrigé</div>
  ${couperTitre(sujet)}
  <svg class="couv-trace" viewBox="0 0 800 120" preserveAspectRatio="none"><polyline fill="none" stroke="#2fd082" stroke-width="3" stroke-linejoin="round"
    points="0,70 150,70 168,36 182,104 196,70 260,70 276,50 292,90 308,70 400,70 418,36 432,104 446,70 520,70 536,52 552,88 568,70 660,70 678,40 692,100 706,70 800,70"/></svg>
  <div class="couv-ue">${esc(u.nom)} · ${u.annee}<sup>e</sup> année, semestre ${u.semestre}${s.description ? ` — ${esc(s.description)}` : ""}</div>
  <div class="couv-stats">
    <div><b>${s.sections.length}</b><span>partie${s.sections.length > 1 ? "s" : ""}</span></div>
    ${s.questions.length ? `<div><b>${s.questions.length}</b><span>questions corrigées</span></div>` : ""}
    <div><b>${s.duree_minutes || 0}</b><span>minutes de lecture</span></div>
  </div>
  <div class="couv-pied">pharmakix.fr · Document réservé aux abonnés PharmaKix</div>
</section>
<section class="feuille">
  <h2 class="titre-page">Sommaire</h2>
  <p class="sous-page">La séance est rédigée dans l'ordre de la correction. Chaque partie reprend un temps du ${esc(GENRES[genre] || genre)}.</p>
  <div class="som-bloc"><div class="som-genre">${esc(lib)}</div><ul>${s.sections.map((x, n) => `
    <li><a href="#p-${n}"><span>${esc(x.titre)}</span><i></i><b>${n + 1} / ${s.sections.length}</b></a></li>`).join("")}</ul></div>
</section>
<section class="seance feuille">
  <div class="seance-sur">${esc(lib)} · ${esc(u.nom)}</div>
  <h2>${esc(sujet)}</h2>
  ${s.sections.map((x, n) => `<div class="partie" id="p-${n}">
    <h3 class="partie-t">${esc(x.titre)}<em>${n + 1} / ${s.sections.length}</em></h3>
    <div class="md">${md(x.contenu)}</div></div>`).join("")}
</section>
</body></html>`;
}
