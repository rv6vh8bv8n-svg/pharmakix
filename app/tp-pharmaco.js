/* PharmaKix web — TP de pharmacognosie : reconnaître une drogue végétale, comme à l'examen.
   Programme établi d'après les passages « à reconnaitre / à connaitre pour le TP » des cours
   d'UE5, et la règle du cours sur les polysaccharides : « Si * alors la plante sera à
   reconnaitre lors des TP, il faudra connaitre le nom latin et la famille botanique ».

   Les photos vivent dans app/tp-pharmaco/. Une drogue sans photo reste visible dans la liste,
   marquée « photo à venir », et n'entre pas dans l'entraînement : il suffit de déposer le
   fichier et de renseigner img pour qu'elle s'active.

   atteste:true  → nom latin et famille donnés tels quels par le cours.
   atteste:false → complétés d'après la pharmacognosie classique, à confirmer sur l'étiquette
                   de la vitrine. Le site le signale, pour que personne ne révise un faux. */
"use strict";

const TPP_DOSSIER = "tp-pharmaco/";
// Tout le TP est Premium : les photos sont chiffrées dans app/tp-pharmaco/*.bin.

const TPP_ORGANES = [
  ["racine", "Racine"], ["rhizome", "Rhizome"], ["ecorce", "Écorce"], ["feuille", "Feuille"],
  ["foliole", "Foliole"], ["sommite", "Sommité fleurie"], ["fleur", "Fleur (capitule)"],
  ["cone", "Cône femelle"], ["fruit", "Fruit"], ["graine", "Graine"], ["thalle", "Thalle"],
  ["exsudat", "Exsudat desséché"],
];
const TPP_NOM_ORGANE = (c) => TPP_ORGANES.find((o) => o[0] === c)?.[1] || c;

const TPP_DROGUES = [
  { id: "melisse", nom: "Mélisse", latin: "Melissa officinalis", famille: "Lamiaceae", organe: "feuille",
    atteste: false, cours: "Phytothérapie — anxiété et troubles du sommeil", img: null,
    indices: ["Feuille ovale à bord crénelé-denté", "Nervation pennée", "Odeur citronnée au froissement", "Tige à section carrée"],
    retenir: "Odeur citronnée et nervation pennée : mélisse. La verveine odorante sent aussi le citron, mais sa feuille est bien plus étroite et rugueuse au toucher." },
  { id: "houblon", nom: "Houblon", latin: "Humulus lupulus", famille: "Cannabaceae", organe: "cone",
    atteste: false, cours: "Phytothérapie — anxiété et troubles du sommeil", img: null,
    indices: ["Cône ovoïde formé d'écailles membraneuses imbriquées", "Grains de lupuline jaunes à la base des écailles", "Odeur forte et amère"],
    retenir: "La lupuline, poudre jaune à la base des écailles, porte les principes actifs : c'est elle qu'on cherche à la loupe." },
  { id: "verveine", nom: "Verveine odorante", latin: "Aloysia citrodora", famille: "Verbenaceae", organe: "feuille",
    atteste: false, organeAtteste: true, cours: "Phytothérapie — anxiété et troubles du sommeil", img: null,
    indices: ["Feuille étroite et allongée, à bord entier", "Face supérieure rugueuse", "Odeur citronnée marquée"],
    retenir: "Le cours la donne en infusion, à odeur citronnée, drogue végétale = la feuille. Synonyme ancien du nom latin : Lippia citriodora." },
  { id: "the-vert", nom: "Thé vert", latin: "Camellia sinensis", famille: "Theaceae", organe: "feuille",
    atteste: true, cours: "Phytothérapie — plantes stimulantes", img: null,
    indices: ["Feuille de 5 à 10 cm de long sur 2 à 4 cm de large", "Bord denté", "Chlorophylle peu altérée (feuille restée verte)"],
    retenir: "Les dimensions sont dans le cours : 5 à 10 cm sur 2 à 4 cm. Le thé vert garde sa chlorophylle, contrairement au thé noir qui est fermenté." },
  { id: "ginseng", nom: "Ginseng", latin: "Panax ginseng", famille: "Araliaceae", organe: "racine",
    atteste: false, cours: "Phytothérapie — plantes adaptogènes", img: null,
    indices: ["Racine charnue, fusiforme, souvent ramifiée", "Aspect dit « anthropomorphe »", "Stries transversales annelées"],
    retenir: "Plante adaptogène : pas de propriété pharmaceutique précise, un effet régulateur de l'organisme face au stress." },
  { id: "curcuma", nom: "Curcuma", latin: "Curcuma longa", famille: "Zingiberaceae", organe: "rhizome",
    atteste: false, latinAtteste: true, cours: "Phytothérapie", img: null,
    indices: ["Rhizome ovoïde ou digité", "Cassure nette, jaune-orangé vif", "Odeur aromatique"],
    retenir: "La couleur jaune-orangé vif de la cassure est le critère immédiat : c'est la curcumine." },
  { id: "sene-foliole", nom: "Séné (foliole)", latin: "Senna alexandrina", famille: "Fabaceae", organe: "foliole",
    atteste: false, cours: "Phytothérapie — plantes laxatives", img: null,
    indices: ["Foliole lancéolée, asymétrique à la base", "Bord entier", "Face inférieure finement pubescente"],
    retenir: "Le cours le dit : il y a deux drogues végétales pour le séné, la feuille et le fruit. Toutes deux contiennent les sennosides, dérivés anthracéniques laxatifs stimulants." },
  { id: "sene-fruit", nom: "Séné (fruit)", latin: "Senna alexandrina", famille: "Fabaceae", organe: "fruit",
    atteste: false, cours: "Phytothérapie — plantes laxatives", img: null,
    indices: ["Follicule aplati, réniforme", "Graines visibles en transparence", "Brun verdâtre à brun clair"],
    retenir: "Fruit aplati en forme de rein : c'est le follicule de séné. Même drogue que la foliole du point de vue des principes actifs." },
  { id: "bourdaine", nom: "Bourdaine", latin: "Frangula alnus", famille: "Rhamnaceae", organe: "ecorce",
    atteste: false, cours: "Phytothérapie — plantes laxatives", img: null,
    indices: ["Écorce en gouttières ou en tubes minces", "Face externe grise à lenticelles claires", "Face interne jaune-orangé"],
    retenir: "Comme la cascara, c'est une Rhamnaceae à écorce et un laxatif stimulant à dérivés anthracéniques. L'écorce fraîche est irritante : elle doit vieillir un an." },
  { id: "cascara", nom: "Cascara", latin: "Frangula purshiana", famille: "Rhamnaceae", organe: "ecorce",
    atteste: false, cours: "Phytothérapie — plantes laxatives", img: null,
    indices: ["Écorce en fragments plats ou enroulés, plus épais que la bourdaine", "Face externe brun-gris, souvent lichénisée", "Face interne jaune-brun"],
    retenir: "Deux Rhamnaceae voisines : bourdaine (Frangula alnus) et cascara (Frangula purshiana). L'écorce de cascara est plus épaisse." },
  { id: "aloes", nom: "Aloès des Barbades", latin: "Aloe vera", famille: "Asphodelaceae", organe: "exsudat",
    atteste: false, cours: "Phytothérapie — laxatifs et cicatrisation", img: null,
    indices: ["Masse ou granulés brun très foncé à noirs", "Cassure vitreuse, brillante", "Saveur très amère"],
    retenir: "Ne pas confondre le suc desséché (laxatif stimulant, dérivés anthracéniques) et le gel de la feuille (cicatrisation). Synonyme du nom latin : Aloe barbadensis." },
  { id: "psyllium", nom: "Psyllium", latin: "Plantago afra", famille: "Plantaginaceae", organe: "graine",
    atteste: false, familleAtteste: true, cours: "Les plantes à polysaccharides", img: null,
    indices: ["Très petite graine ovale, brun foncé à presque noire", "Surface lisse et brillante", "Devient mucilagineuse dans l'eau"],
    retenir: "Laxatif de lest, comme l'ispaghul et le lin : le mucilage gonfle. Précaution du cours : bien boire. Le psyllium est la graine la plus sombre, l'ispaghul la plus claire." },
  { id: "ispaghul", nom: "Ispaghul", latin: "Plantago ovata", famille: "Plantaginaceae", organe: "graine",
    atteste: false, familleAtteste: true, cours: "Les plantes à polysaccharides", img: null,
    indices: ["Petite graine ovale, beige rosé à brun clair", "Face creusée d'une dépression ovale", "Devient mucilagineuse dans l'eau"],
    retenir: "Même genre que le psyllium (Plantago, Plantaginaceae), même usage en laxatif de lest, mais graine plus claire." },
  { id: "lin", nom: "Lin", latin: "Linum usitatissimum", famille: "Linaceae", organe: "graine",
    atteste: false, latinAtteste: true, cours: "Les plantes à polysaccharides", img: null,
    indices: ["Graine aplatie, ovale, pointue à une extrémité", "Brun brillant", "Tégument mucilagineux dans l'eau"],
    retenir: "Marquée d'un astérisque dans le cours : nom latin et famille botanique exigés. Laxatif de lest." },
  { id: "fucus", nom: "Fucus", latin: "Fucus vesiculosus", famille: "Fucaceae", organe: "thalle",
    atteste: false, latinAtteste: true, organeAtteste: true, cours: "Les plantes à polysaccharides", img: null,
    indices: ["Thalle rubané, divisé en fourche", "Nervure médiane", "Vésicules remplies d'air, par paires"],
    retenir: "Ce n'est pas une plante supérieure : le thalle est un appareil végétatif simplifié, sans cormus. C'est lui la drogue végétale." },
  { id: "rhubarbe", nom: "Rhubarbe", latin: "Rheum palmatum", famille: "Polygonaceae", organe: "rhizome",
    atteste: false, cours: "Phytothérapie — plantes laxatives", img: null,
    indices: ["Fragments de rhizome durs, souvent percés d'un trou", "Cassure marbrée de rose et de brun", "Poudre jaune au grattage"],
    retenir: "Laxatif stimulant à dérivés anthracéniques, comme le séné, la bourdaine, le cascara et l'aloès. Rheum officinale est également admis." },
  { id: "arnica", nom: "Arnica", latin: "Arnica montana", famille: "Asteraceae", organe: "fleur",
    atteste: false, cours: "Phytothérapie — hématomes et cicatrisation", img: null,
    indices: ["Capitule jaune-orangé", "Ligules étalées en couronne, à 3 dents au sommet", "Involucre à bractées velues"],
    retenir: "Deux Asteraceae du même chapitre : l'arnica (hématomes) et le souci. On les distingue au capitule et aux ligules." },
  { id: "souci", nom: "Souci", latin: "Calendula officinalis", famille: "Asteraceae", organe: "fleur",
    atteste: false, organeAtteste: true, cours: "Phytothérapie — hématomes et cicatrisation", img: null,
    indices: ["Capitule jaune à orangé vif", "Ligules nombreuses et serrées", "Réceptacle légèrement bombé"],
    retenir: "Le cours est explicite : la drogue végétale est la fleur, et du point de vue botanique c'est le capitule, qui contient les saponosides." },
  { id: "hamamelis", nom: "Hamamélis", latin: "Hamamelis virginiana", famille: "Hamamelidaceae", organe: "feuille",
    atteste: false, latinAtteste: true, organeAtteste: true, cours: "Plantes de l'insuffisance veineuse", img: null,
    indices: ["Feuille à base nettement asymétrique", "Bord ondulé-crénelé", "Nervation pennée saillante"],
    retenir: "Appelé noisettier des sorcières. Plante à tanins condensés de l'insuffisance veineuse, avec la vigne rouge, le cyprès et le viburnum. Attention : le cours écrit « Hamamelibaceae », la forme correcte est Hamamelidaceae." },
  { id: "marronnier-ecorce", nom: "Marronnier d'Inde (écorce)", latin: "Aesculus hippocastanum", famille: "Sapindaceae", organe: "ecorce",
    atteste: true, cours: "Plantes de l'insuffisance veineuse", img: null,
    indices: ["Écorce en fragments incurvés", "Face externe grise à lenticelles", "Face interne brun clair, finement striée"],
    retenir: "Deux drogues pour le marronnier, et il faut savoir laquelle porte quoi : l'écorce porte les coumarines, la graine les saponosides." },
  { id: "marronnier-graine", nom: "Marronnier d'Inde (graine)", latin: "Aesculus hippocastanum", famille: "Sapindaceae", organe: "graine",
    atteste: true, cours: "Plantes de l'insuffisance veineuse", img: null,
    indices: ["Grosse graine brun luisant", "Large cicatrice claire (hile)", "Tégument lisse"],
    retenir: "Le marron porte les saponosides ; l'écorce, elle, porte les coumarines dont l'esculétine." },
  { id: "ginkgo", nom: "Ginkgo", latin: "Ginkgo biloba", famille: "Ginkgoaceae", organe: "feuille",
    atteste: false, familleAtteste: true, organeAtteste: true, cours: "Plantes de l'insuffisance veineuse", img: null,
    indices: ["Feuille en éventail, souvent échancrée en deux lobes", "Nervation dichotomique, sans nervure médiane", "Long pétiole"],
    retenir: "La nervation dichotomique en éventail, sans nervure centrale, ne ressemble à aucune autre feuille du programme." },
  { id: "gomme-arabique", nom: "Gomme arabique", latin: "Acacia senegal", famille: "Fabaceae", organe: "exsudat",
    atteste: true, cours: "Les plantes à polysaccharides", img: null,
    indices: ["Masse sphéroïdale blanche, jaune ou faiblement ambrée", "Cassure vitreuse", "Odeur d'acide glucuronique"],
    retenir: "Exsudation de gommose durcie à l'air, du tronc d'Acacia senegal ou d'Acacia seyal : un genre, plusieurs espèces. Gomme glucuronique, marquée d'un astérisque dans le cours." },
];
TPP_DROGUES.forEach((d, i) => (d.n = i + 1));

const TPP_AVEC_PHOTO = () => TPP_DROGUES.filter((d) => d.img);
const tppDrogue = (id) => TPP_DROGUES.find((d) => d.id === id);
const tppAcces = () => etat.premium;
const TPP_NOMS = [...new Set(TPP_DROGUES.map((d) => d.nom))].sort((a, b) => a.localeCompare(b, "fr"));
const TPP_LATINS = [...new Set(TPP_DROGUES.map((d) => d.latin))].sort();
const TPP_FAMILLES = [...new Set(TPP_DROGUES.map((d) => d.famille))].sort();

function tppScores() { try { return JSON.parse(localStorage.getItem("tppScores") || "{}"); } catch { return {}; } }
function tppEnregistrer(id, s, m) {
  try {
    const t = tppScores();
    if (!t[id] || t[id].s < s) t[id] = { s, m };
    localStorage.setItem("tppScores", JSON.stringify(t));
  } catch {}
}

/* Mélange reproductible : la même drogue propose toujours les mêmes distracteurs */
function tppMelanger(liste, graine) {
  let h = 0; for (const c of graine) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) { h = (h * 1664525 + 1013904223) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function tppPropositions(d) {
  const autres = [...new Set(TPP_DROGUES.filter((e) => e.id !== d.id).flatMap((e) => e.indices))].filter((c) => !d.indices.includes(c));
  return tppMelanger([...d.indices, ...tppMelanger(autres, d.id + "d").slice(0, 5)], d.id + "p");
}

/* Un point par élément juste, un point en moins par critère coché à tort */
function tppNoter(d, r) {
  const lignes = [];
  const ajouter = (groupe, texte, ok, choisi) => lignes.push({ groupe, texte, ok, choisi });
  ajouter("Organe", TPP_NOM_ORGANE(d.organe), r.organe === d.organe, r.organe ? TPP_NOM_ORGANE(r.organe) : null);
  for (const c of d.indices) ajouter("Critères", c, !!r.indices?.includes(c), null);
  const aTort = (r.indices || []).filter((c) => !d.indices.includes(c));
  ajouter("Nom français", d.nom, r.nom === d.nom, r.nom || null);
  ajouter("Nom latin", d.latin, r.latin === d.latin, r.latin || null);
  ajouter("Famille", d.famille, r.famille === d.famille, r.famille || null);
  const max = lignes.length;
  const bons = lignes.filter((l) => l.ok).length;
  return { lignes, aTort, max, bons, score: Math.max(0, bons - aTort.length) };
}

const TPP = { rep: {}, valide: {} };

/* ---------------------------------------------------------------- Page : la liste */

function vueTPPharmaco(zone, route) {
  const d = route[0] ? tppDrogue(route[0]) : null;
  if (!d) return tppListeVue(zone);
  if (!d.img) { location.hash = "#/tp-pharmaco"; return; }
  if (!tppAcces(d)) { paywall("Le TP de pharmacognosie"); location.hash = "#/tp-pharmaco"; return; }
  if (typeof mesurer === "function") mesurer("tpp_vue", { id: d.id });
  return tppDrogueVue(zone, d);
}

function tppListeVue(zone) {
  const scores = tppScores();
  const avec = TPP_AVEC_PHOTO();
  const sans = TPP_DROGUES.filter((x) => !x.img);
  const carte = (d) => {
    const s = scores[d.id]; const ferme = !tppAcces(d);
    return `<a class="carte tp-carte" href="#/tp-pharmaco/${d.id}" ${ferme ? 'data-ferme="1"' : ""}>
      <img data-prot="${TPP_DOSSIER}${binDe(d.img)}" alt="" loading="lazy">
      <span class="tp-carte-t"><b>${esc(d.nom)}</b>
        <small>${s ? `Meilleur score : ${s.s} / ${s.m}` : "Pas encore essayé"}</small></span>
      ${ferme ? '<span class="etiquette premium">Premium</span>' : s && s.s === s.m ? '<span class="etiquette">Réussi</span>' : ""}</a>`;
  };
  zone.innerHTML = `<a class="retour" href="#/cours/${UE_PHARMACOGNOSIE}">‹ Pharmacognosie</a>
    ${entete("TP de pharmacognosie", "Reconnaître une drogue végétale",
      "Observe la planche, repère les critères, puis donne l'organe, le nom français, le nom latin et la famille — comme à l'examen.")}
    ${avec.length ? `<div class="tp-liste">${avec.map(carte).join("")}</div>`
      : `<div class="carte vide">Les planches arrivent bientôt. Le programme ci-dessous est déjà celui du TP : tu peux t'en servir comme liste de révision en attendant.</div>`}
    ${sans.length ? `<h2 class="section-titre"><span></span>Au programme, photo à venir <span class="gris">${sans.length}</span></h2>
      <div class="liste-lignes">${sans.map((d) => `<div class="carte ligne tpp-attente">
        <span class="ann-session-t"><b>${esc(d.nom)}</b><span class="etiquette">Photo à venir</span></span>
        <span class="gris">${TPP_NOM_ORGANE(d.organe)} · <i>${esc(d.latin)}</i> · ${esc(d.famille)}</span></div>`).join("")}</div>` : ""}
    <p class="petit-gris">Chaque critère coché à tort retire un point. Programme établi d'après les passages « à reconnaitre pour le TP » des cours d'UE5.
    Les noms latins et familles que le cours ne donne pas explicitement sont signalés sur la fiche : vérifie-les sur l'étiquette de la vitrine.</p>`;
  zone.querySelectorAll("[data-ferme]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); paywall("Le TP de pharmacognosie"); }));
  brancherMediasProteges(zone);
}

/* ---------------------------------------------------------------- Page : une drogue */

function tppDrogueVue(zone, d) {
  const r = (TPP.rep[d.id] ||= { indices: [] });
  const valide = !!TPP.valide[d.id];
  const props = tppPropositions(d);
  const avec = TPP_AVEC_PHOTO();
  const rang = avec.findIndex((x) => x.id === d.id) + 1;
  const suivante = avec.slice(rang).concat(avec.slice(0, rang - 1)).find(tppAcces);
  const barre = `<div class="tp-barre"><span class="petit-gris">Drogues végétales</span>
    <div class="tp-progres"><i style="width:${(rang / avec.length) * 100}%"></i></div>
    <span class="petit-gris"><b>Planche ${rang}</b> sur ${avec.length}</span></div>`;

  const photos = `<div class="tp-photos n1"><figure class="tp-photo">
    <button type="button" class="tp-zoom" data-zoom="1" aria-label="Agrandir la photo">
      <span class="tp-cadre"><img data-prot="${TPP_DOSSIER}${binDe(d.img)}" alt="Drogue végétale présentée en vitrine, à identifier"></span>
    </button></figure></div>`;

  let droite;
  if (!valide) {
    const choix = (cle, liste, courant) => liste.map(([v, t]) =>
      `<button type="button" class="tp-choix ${courant === v ? "actif" : ""}" data-k="${cle}" data-v="${esc(v)}">${esc(t)}</button>`).join("");
    const select = (cle, label, liste) => `<div class="tp-champ"><label for="tpp-${cle}">${label}</label>
      <select id="tpp-${cle}" data-sel="${cle}"><option value="">Choisir…</option>${liste.map((o) => `<option ${r[cle] === o ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></div>`;
    droite = `<div class="carte tp-carte-q">
      <div><div class="sur-titre">Reconnaissance en vitrine</div><h2>Quelle drogue as-tu devant toi ?</h2></div>
      <div class="tp-bloc"><div class="tp-q">1. L'organe</div><div class="tp-choix-ligne">${choix("organe", TPP_ORGANES, r.organe)}</div></div>
      <div class="tp-bloc"><div class="tp-q">2. Ce qui permet de la reconnaître <small>(plusieurs réponses possibles)</small></div>
        <div class="tp-pastilles">${props.map((c) => `<button type="button" class="tp-pastille ${r.indices.includes(c) ? "actif" : ""}" data-ind="${esc(c)}">${esc(c)}</button>`).join("")}</div></div>
      <div class="tp-bloc"><div class="tp-q">3. La drogue</div>
        <div class="tp-selects">${select("nom", "Nom français", TPP_NOMS)}${select("latin", "Nom latin", TPP_LATINS)}${select("famille", "Famille botanique", TPP_FAMILLES)}</div></div>
      <div class="tp-actions"><a class="bouton secondaire" href="#/tp-pharmaco">Revenir à la liste</a>
        <button type="button" class="bouton" id="tpp-valider">Valider mes réponses</button></div>
    </div>`;
  } else {
    const n = tppNoter(d, r);
    const picto = (ok) => `<span class="tp-picto ${ok ? "ok" : "ko"}"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ok ? '<path d="M5 12l5 5L20 7"/>' : '<path d="M6 6l12 12M18 6L6 18"/>'}</svg></span>`;
    const ident = n.lignes.filter((l) => ["Nom français", "Nom latin", "Famille"].includes(l.groupe));
    const aVerifier = [!d.latinAtteste && !d.atteste ? "le nom latin" : null, !d.familleAtteste && !d.atteste ? "la famille" : null].filter(Boolean);
    droite = `<div class="carte tp-carte-q">
      <div class="tp-note"><div><div class="sur-titre">Ton score</div><h2>${n.score} / ${n.max}</h2></div>
        <div class="petit-gris">${n.aTort.length ? `${n.aTort.length} critère${n.aTort.length > 1 ? "s" : ""} coché${n.aTort.length > 1 ? "s" : ""} à tort (−${n.aTort.length})` : "Aucun critère coché à tort"}</div></div>
      <h3 class="tp-nom"><i>${esc(d.latin)}</i></h3>
      <div class="tp-bloc"><div class="tp-q">L'organe</div>
        ${n.lignes.filter((l) => l.groupe === "Organe").map((x) => `<div class="tp-ligne">${picto(x.ok)}<span>${esc(x.texte)}${!x.ok && x.choisi ? ` <small class="faux">· ta réponse : ${esc(x.choisi)}</small>` : !x.ok ? ' <small class="faux">· pas de réponse</small>' : ""}</span></div>`).join("")}</div>
      <div class="tp-bloc"><div class="tp-q">Ce que tu devais repérer</div>
        ${n.lignes.filter((l) => l.groupe === "Critères").map((x) => `<div class="tp-ligne">${picto(x.ok)}<span>${esc(x.texte)}${x.ok ? "" : ' <small class="faux">· oublié</small>'}</span></div>`).join("")}</div>
      ${n.aTort.length ? `<div class="tp-bloc"><div class="tp-q">Cochés à tort</div>${n.aTort.map((c) => `<div class="tp-ligne">${picto(false)}<span>${esc(c)}</span></div>`).join("")}</div>` : ""}
      <div class="tp-bloc"><div class="tp-q">La drogue</div>
        <table class="tp-table"><tbody>${ident.map((l) => `<tr><th>${l.groupe}</th><td class="${l.ok ? "juste" : "faux"}">${l.groupe === "Nom latin" ? `<i>${esc(l.texte)}</i>` : esc(l.texte)}${l.ok ? "" : `<small>${l.choisi ? "Ta réponse : " + esc(l.choisi) : "Pas de réponse"}</small>`}</td></tr>`).join("")}</tbody></table>
        ${aVerifier.length ? `<p class="petit-gris">Le cours ne donne pas ${aVerifier.join(" ni ")} pour cette drogue : vérifie sur l'étiquette de la vitrine.</p>` : ""}</div>
      <div class="tp-piege"><div class="sur-titre">À retenir</div><div>${esc(d.retenir)}</div></div>
      <p class="petit-gris">Vue dans : ${esc(d.cours)}.</p>
      <div class="tp-actions"><button type="button" class="bouton secondaire" id="tpp-refaire">Refaire</button>
        ${suivante ? `<a class="bouton" href="#/tp-pharmaco/${suivante.id}">Planche suivante</a>` : '<a class="bouton" href="#/tp-pharmaco">Retour à la liste</a>'}</div>
    </div>`;
  }

  zone.innerHTML = `<a class="retour" href="#/tp-pharmaco">‹ TP de pharmacognosie</a>${barre}
    <div class="tp-grille"><div class="tp-colonne-photo">${photos}<p class="petit-gris">Touche la photo pour l'agrandir.</p></div>${droite}</div>`;

  brancherMediasProteges(zone);
  const redessiner = () => tppDrogueVue(zone, d);
  zone.querySelectorAll("[data-zoom]").forEach((b) => b.addEventListener("click", () => tppAgrandir(d)));
  if (valide) {
    $("#tpp-refaire").onclick = () => { delete TPP.rep[d.id]; delete TPP.valide[d.id]; redessiner(); window.scrollTo(0, 0); };
    return;
  }
  zone.querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => { r[b.dataset.k] = b.dataset.v; redessiner(); }));
  zone.querySelectorAll("[data-ind]").forEach((b) => b.addEventListener("click", () => {
    const c = b.dataset.ind;
    r.indices = r.indices.includes(c) ? r.indices.filter((x) => x !== c) : [...r.indices, c];
    redessiner();
  }));
  zone.querySelectorAll("[data-sel]").forEach((s) => s.addEventListener("change", () => { r[s.dataset.sel] = s.value; }));
  $("#tpp-valider").onclick = () => {
    const n = tppNoter(d, r);
    TPP.valide[d.id] = true;
    tppEnregistrer(d.id, n.score, n.max);
    if (typeof mesurer === "function") mesurer("tpp_valide", { id: d.id, score: n.score, max: n.max });
    redessiner(); window.scrollTo(0, 0);
  };
}

function tppAgrandir(d) {
  const fond = document.createElement("div");
  fond.className = "fenetre-fond tp-agrandi";
  fond.innerHTML = `<div class="tp-agrandi-cadre"><img data-prot="${TPP_DOSSIER}${binDe(d.img)}" alt="Drogue végétale présentée en vitrine">
    <button type="button" class="bouton secondaire" id="tpp-fermer">Fermer</button></div>`;
  fond.addEventListener("click", (e) => { if (e.target === fond) fond.remove(); });
  document.body.appendChild(fond);
  brancherMediasProteges(fond);
  fond.querySelector("#tpp-fermer").onclick = () => fond.remove();
}
