/* PharmaKix — Photos de TP : identifier un ectoparasite sur lame, comme à l'examen.
   Source des fiches : TP de parasitologie, séance 1 (UE31-01 Infectiologie 1). */

const TP_DOSSIER = "tp/";
// Tout le TP est Premium : les photos sont chiffrées dans app/tp/*.bin.

const TP_CORPS = [["non", "Corps non segmenté"], ["trois", "Corps segmenté en 3 parties"], ["buccales", "Pièces buccales seules"]];
const TP_STADES = [["larve", "Larve"], ["adulte", "Nymphe ou adulte"]];
const TP_GENRES = ["Sarcoptes scabiei", "Ixodes ricinus", "Rhipicephalus sanguineus", "Pediculus (capitis ou humanus)", "Pthirus pubis", "Cimex lectularius", "Pulex irritans", "Ceratophyllus fasciatus", "Culex pipiens", "Glossina"];
const TP_PV = ["Pathogène", "Vecteur", "Pathogène et vecteur"];
const PED_MAL = "Pédiculose du corps, typhus exanthématique, fièvre récurrente, fièvre des tranchées";
const PED_AGENT = "Rickettsia prowazekii, Borrelia recurrentis, Bartonella quintana";
const TP_MALADIES = ["Gale", "Maladie de Lyme", "Fièvre boutonneuse méditerranéenne", "Pédiculose du cuir chevelu", PED_MAL, "Pthirose", "Prurit", "Peste", "Typhus murin", "Filariose lymphatique", "Trypanosomose humaine africaine"];
const TP_AGENTS = ["Aucun", "Borrelia burgdorferi", "Rickettsia conorii", PED_AGENT, "Yersinia pestis", "Rickettsia typhi", "Wuchereria bancrofti", "Trypanosoma brucei"];

const TP_FICHES = [
  { id: "sarcoptes", n: 1, imgs: [{ src: "sarcoptes.jpg", alt: "Parasite observé au microscope, corps ovale foncé avec des pattes à chaque extrémité" }],
    corps: "non", stade: "adulte",
    chars: ["2 paires de pattes très antérieures", "2 paires de pattes très postérieures", "Soies au bout des pattes"],
    pins: [{ x: 57, y: 8, t: "2 paires de pattes très antérieures" }, { x: 7, y: 74, t: "2 paires de pattes très postérieures" }, { x: 88, y: 78, t: "Soies au bout des pattes" }, { x: 50, y: 48, t: "Corps non segmenté" }],
    genre: "Sarcoptes scabiei", pv: ["Pathogène"], maladie: ["Gale"], agent: ["Aucun"],
    retenir: "4 paires de pattes : nymphe ou adulte. Avec 3 paires, ce serait une larve." },
  { id: "ixodes", n: 2, imgs: [{ src: "ixodes.jpg", alt: "Tique à corps rond, orange, avec trois paires de pattes" }],
    corps: "non", stade: "larve",
    chars: ["Éléments du rostre dissociés", "Écusson dorsal", "Corps rond"],
    pins: [{ x: 27, y: 28, t: "Rostre dont les éléments sont dissociés" }, { x: 47, y: 44, t: "Écusson dorsal" }, { x: 72, y: 66, t: "Corps de forme ronde" }],
    genre: "Ixodes ricinus", pv: ["Vecteur"], maladie: ["Maladie de Lyme"], agent: ["Borrelia burgdorferi"],
    retenir: "3 paires de pattes : c'est une larve. Les éléments du rostre sont dissociés (rostre non conique)." },
  { id: "rhipicephalus", n: 3, imgs: [{ src: "rhipicephalus.jpg", alt: "Tique brun-orangé en forme de poire, au tégument strié" }],
    corps: "non", stade: "adulte",
    chars: ["Rostre conique", "Tégument strié", "Corps en forme de poire"],
    genre: "Rhipicephalus sanguineus", pv: ["Vecteur"], maladie: ["Fièvre boutonneuse méditerranéenne"], agent: ["Rickettsia conorii"],
    retenir: "Comme pour Ixodes, on commence par compter les paires de pattes : 4 paires, donc nymphe ou adulte." },
  { id: "pediculus", n: 4, imgs: [{ src: "pediculus.jpg", alt: "Deux poux sur une lame : une femelle à gauche, un mâle à droite", marques: [{ x: 2, y: 3, t: "Femelle", c: "f" }, { x: 78, y: 3, t: "Mâle", c: "m" }] }],
    corps: "trois",
    chars: ["Griffes au bout des pattes", "Corps allongé", "Mâle : abdomen arrondi à l'extrémité (± armature génitale)", "Femelle : abdomen en W à l'extrémité"],
    genre: "Pediculus (capitis ou humanus)", pv: ["Pathogène", "Pathogène et vecteur"], maladie: ["Pédiculose du cuir chevelu", PED_MAL], agent: ["Aucun", PED_AGENT],
    tableau: [["", "P. capitis", "P. humanus (= P. corporis)"], ["Pathogène ou vecteur", "Pathogène", "Pathogène et vecteur"], ["Maladie", "Pédiculose du cuir chevelu", PED_MAL], ["Agent transmis", "Aucun", PED_AGENT]],
    retenir: "Corps allongé : Pediculus. Corps trapu : Pthirus. Dans les deux cas, griffes au bout des pattes." },
  { id: "pthirus", n: 5, imgs: [{ src: "pthirus.jpg", alt: "Pou au corps trapu, aux griffes recourbées" }],
    corps: "trois",
    chars: ["Griffes au bout des pattes", "Première paire de pattes grêle", "Corps trapu"],
    genre: "Pthirus pubis", pv: ["Pathogène"], maladie: ["Pthirose"], agent: ["Aucun"],
    retenir: "Corps trapu : Pthirus. Corps allongé : Pediculus." },
  { id: "cimex", n: 6, imgs: [{ src: "cimex-male.jpg", alt: "Punaise de lit mâle, vue ventrale", tag: "Mâle" }, { src: "cimex-femelle.jpg", alt: "Punaise de lit femelle, vue ventrale", tag: "Femelle" },
      { src: "cimex-spicule.jpg", alt: "Extrémité de l'abdomen du mâle, avec un spicule", tag: "Mâle · détail" }, { src: "cimex-gonopodes.jpg", alt: "Extrémité de l'abdomen de la femelle, avec des gonopodes", tag: "Femelle · détail" }],
    corps: "trois",
    chars: ["Extension du prothorax", "Mâle : spicule", "Femelle : gonopodes"],
    genre: "Cimex lectularius", pv: ["Pathogène"], maladie: ["Prurit"], agent: ["Aucun"],
    retenir: "Les détails en bas de l'écran montrent l'extrémité de l'abdomen : spicule chez le mâle, gonopodes chez la femelle." },
  { id: "pulex", n: 7, imgs: [{ src: "pulex.jpg", alt: "Puce vue de côté, au corps aplati latéralement" }],
    corps: "trois",
    chars: ["Corps aplati latéralement", "3e paire de pattes adaptée au saut", "Uniquement des soies (puce à soies)", "Mâle : tendons chitineux du pénis"],
    pins: [{ x: 18, y: 12, t: "Corps aplati latéralement" }, { x: 45, y: 62, t: "3e paire de pattes adaptée au saut" }, { x: 84, y: 40, t: "Tendons chitineux du pénis (mâle)" }],
    genre: "Pulex irritans", pv: ["Vecteur"], maladie: ["Peste"], agent: ["Yersinia pestis"],
    retenir: "Corps aplati latéralement + 3e paire de pattes adaptée au saut : c'est une puce. Uniquement des soies : puce à soies." },
  { id: "ceratophyllus", n: 8, imgs: [{ src: "ceratophyllus.jpg", alt: "Puce vue de côté, avec un peigne près de la tête" }],
    corps: "trois",
    chars: ["Corps aplati latéralement", "3e paire de pattes adaptée au saut", "1 peigne (puce à 1 peigne)", "Femelle : spermathèque"],
    pins: [{ x: 11, y: 36, t: "Peigne thoracique" }, { x: 45, y: 58, t: "3e paire de pattes adaptée au saut" }, { x: 79, y: 26, t: "Spermathèque (femelle)" }],
    genre: "Ceratophyllus fasciatus", pv: ["Vecteur"], maladie: ["Typhus murin"], agent: ["Rickettsia typhi"],
    retenir: "Une puce à 1 peigne (Ceratophyllus), contrairement à la puce à soies (Pulex)." },
  { id: "culex", n: 9, imgs: [{ src: "culex-femelle.jpg", alt: "Pièces buccales et antennes d'un moustique femelle", tag: "Femelle" }, { src: "culex-male.jpg", alt: "Pièces buccales et antennes d'un moustique mâle", tag: "Mâle" }],
    corps: "buccales",
    chars: ["Antennes longues (plus de 6 segments)", "Femelle : palpes maxillaires courts + antennes glabres", "Mâle : palpes maxillaires longs + antennes à nombreuses soies"],
    genre: "Culex pipiens", pv: ["Vecteur"], maladie: ["Filariose lymphatique"], agent: ["Wuchereria bancrofti"],
    retenir: "Attention : les soies des antennes du mâle sont souvent enlevées lors de la préparation de la lame." },
  { id: "glossina", n: 10, imgs: [{ src: "glossina.jpg", alt: "Pièces buccales d'une mouche : trompe entre deux palpes" }],
    corps: "buccales",
    chars: ["Palpes et trompe", "Antennes non visibles (très courtes)"],
    genre: "Glossina", pv: ["Vecteur"], maladie: ["Trypanosomose humaine africaine"], agent: ["Trypanosoma brucei"],
    retenir: "On ne voit que les pièces buccales : les antennes (segmentées) sont très courtes et non visibles." }
];

/* ---------------------------------------------------------------- Outils */
const tpFiche = (id) => TP_FICHES.find((f) => f.id === id);
const tpAcces = () => etat.premium;
const tpListe = (v) => (Array.isArray(v) ? v : [v]);
function tpScores() { try { return JSON.parse(localStorage.getItem("tpScores") || "{}"); } catch { return {}; } }
function tpEnregistrer(id, s, m) {
  try { const t = tpScores(); if (!t[id] || t[id].s < s) t[id] = { s, m }; localStorage.setItem("tpScores", JSON.stringify(t)); } catch { /* rien */ }
}
/* Mélange stable : les propositions gardent le même ordre pour une même photo */
function tpMelanger(liste, graine) {
  let h = 0; for (const c of graine) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) { h = (h * 1664525 + 1013904223) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function tpPropositions(f) {
  const autres = [...new Set(TP_FICHES.filter((g) => g.id !== f.id).flatMap((g) => g.chars))].filter((c) => !f.chars.includes(c));
  return tpMelanger([...f.chars, ...tpMelanger(autres, f.id + "d").slice(0, 5)], f.id + "p");
}

/* Note une réponse : un point par élément juste, un point en moins par case cochée à tort */
function tpNoter(f, r) {
  const lignes = [];
  const ajouter = (groupe, texte, ok, choisi) => lignes.push({ groupe, texte, ok, choisi });
  ajouter("Corps", TP_CORPS.find((c) => c[0] === f.corps)[1], r.corps === f.corps, r.corps ? TP_CORPS.find((c) => c[0] === r.corps)?.[1] : null);
  if (f.stade) ajouter("Stade", TP_STADES.find((c) => c[0] === f.stade)[1], r.stade === f.stade, r.stade ? TP_STADES.find((c) => c[0] === r.stade)?.[1] : null);
  for (const c of f.chars) ajouter("Caractéristiques", c, !!r.chars?.includes(c), null);
  const aTort = (r.chars || []).filter((c) => !f.chars.includes(c));
  const attendu = (cle) => tpListe(f[cle]);
  const test = (cle) => attendu(cle).includes(r[cle]);
  ajouter("Genre et espèce", f.genre, test("genre"), r.genre || null);
  ajouter("Pathogène ou vecteur", attendu("pv").join(" ou "), test("pv"), r.pv || null);
  ajouter("Maladie", attendu("maladie").join(" ou "), test("maladie"), r.maladie || null);
  ajouter("Agent transmis", attendu("agent").join(" ou "), test("agent"), r.agent || null);
  const max = lignes.length;
  const bons = lignes.filter((l) => l.ok).length;
  return { lignes, aTort, max, bons, score: Math.max(0, bons - aTort.length) };
}

/* ---------------------------------------------------------------- Page : liste des photos */
const TP = { rep: {}, valide: {} };

function vueTP(zone, route) {
  const f = route[0] ? tpFiche(route[0]) : null;
  if (!f) return tpListeVue(zone);
  if (!tpAcces(f)) { paywall("Les photos de TP"); location.hash = "#/tp-infectio/ecto"; return; }
  mesurer("tp_vue", { id: f.id });
  return tpPhotoVue(zone, f);
}

function tpListeVue(zone) {
  const scores = tpScores();
  zone.innerHTML = `<a class="retour" href="#/tp-infectio">‹ TP partiel infectio</a>
    ${entete("Photos de TP", "Identifier un parasite sur lame", "Ectoparasites : observe la photo, repère toutes les caractéristiques, puis identifie le parasite comme à l'examen.")}
    <div class="tp-liste">${TP_FICHES.map((f) => {
      const s = scores[f.id]; const ferme = !tpAcces(f);
      return `<a class="carte tp-carte" href="#/tp-infectio/ecto/${f.id}" ${ferme ? 'data-ferme="1"' : ""}>
        <img data-prot="${TP_DOSSIER}${binDe(f.imgs[0].src)}" alt="" loading="lazy">
        <span class="tp-carte-t"><b>Photo ${f.n}</b>
          <small>${s ? `Meilleur score : ${s.s} / ${s.m}` : "Pas encore essayé"}</small></span>
        ${ferme ? '<span class="etiquette premium">Premium</span>' : s && s.s === s.m ? '<span class="etiquette">Réussi</span>' : ""}</a>`;
    }).join("")}</div>
    <p class="petit-gris">Chaque case cochée à tort retire un point. Sources : fiches du TP de parasitologie, séance 1.</p>`;
  zone.querySelectorAll("[data-ferme]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); paywall("Les photos de TP"); }));
  brancherMediasProteges(zone);
}

/* ---------------------------------------------------------------- Page : une photo */
function tpPhotoVue(zone, f) {
  const r = (TP.rep[f.id] ||= { chars: [] });
  const valide = !!TP.valide[f.id];
  const props = tpPropositions(f);
  const suivante = (() => { const i = TP_FICHES.findIndex((g) => g.id === f.id); return TP_FICHES.slice(i + 1).concat(TP_FICHES.slice(0, i)).find(tpAcces); })();
  const barre = `<div class="tp-barre"><span class="petit-gris">Ectoparasites</span><div class="tp-progres"><i style="width:${(f.n / TP_FICHES.length) * 100}%"></i></div><span class="petit-gris"><b>Photo ${f.n}</b> sur ${TP_FICHES.length}</span></div>`;

  const photos = `<div class="tp-photos n${f.imgs.length}">${f.imgs.map((im, k) => `
    <figure class="tp-photo"><button type="button" class="tp-zoom" data-zoom="${k}" aria-label="Agrandir la photo">
      <span class="tp-cadre"><img data-prot="${TP_DOSSIER}${binDe(im.src)}" alt="${esc(im.alt)}">
      ${im.tag ? `<span class="tp-tag">${esc(im.tag)}</span>` : ""}
      ${(im.marques || []).map((m) => `<span class="tp-marque ${m.c}" style="left:${m.x}%;top:${m.y}%">${esc(m.t)}</span>`).join("")}
      ${valide && k === 0 ? (f.pins || []).map((p, i) => `<span class="tp-pin" style="left:${p.x}%;top:${p.y}%">${i + 1}</span>`).join("") : ""}
      </span></button></figure>`).join("")}</div>`;

  let droite;
  if (!valide) {
    const choix = (cle, liste, courant) => liste.map(([v, t]) => `<button type="button" class="tp-choix ${courant === v ? "actif" : ""}" data-k="${cle}" data-v="${esc(v)}">${esc(t)}</button>`).join("");
    const select = (cle, label, liste) => `<div class="tp-champ"><label for="tp-${cle}">${label}</label><select id="tp-${cle}" data-sel="${cle}"><option value="">Choisir…</option>${liste.map((o) => `<option ${r[cle] === o ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></div>`;
    droite = `<div class="carte tp-carte-q">
      <div><div class="sur-titre">Identification sur lame</div><h2>Qu'observes-tu sur cette lame ?</h2></div>
      <div class="tp-bloc"><div class="tp-q">1. Le corps</div><div class="tp-choix-ligne">${choix("corps", TP_CORPS, r.corps)}</div></div>
      ${r.corps === "non" ? `<div class="tp-bloc"><div class="tp-q">2. Le stade <small>(compte les paires de pattes)</small></div><div class="tp-choix-ligne">${choix("stade", TP_STADES, r.stade)}</div></div>` : ""}
      <div class="tp-bloc"><div class="tp-q">${r.corps === "non" ? "3" : "2"}. Ce qui permet de l'identifier <small>(plusieurs réponses possibles)</small></div>
        <div class="tp-pastilles">${props.map((c) => `<button type="button" class="tp-pastille ${r.chars.includes(c) ? "actif" : ""}" data-car="${esc(c)}">${esc(c)}</button>`).join("")}</div></div>
      <div class="tp-bloc"><div class="tp-q">${r.corps === "non" ? "4" : "3"}. Le parasite</div>
        <div class="tp-selects">${select("genre", "Genre et espèce", TP_GENRES)}${select("pv", "Pathogène ou vecteur", TP_PV)}${select("maladie", "Maladie", TP_MALADIES)}${select("agent", "Agent transmis (si vecteur)", TP_AGENTS)}</div></div>
      <div class="tp-actions"><a class="bouton secondaire" href="#/tp-infectio/ecto">Revenir à la liste</a><button type="button" class="bouton" id="tp-valider">Valider mes réponses</button></div>
    </div>`;
  } else {
    const n = tpNoter(f, r);
    const picto = (ok) => `<span class="tp-picto ${ok ? "ok" : "ko"}"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ok ? '<path d="M5 12l5 5L20 7"/>' : '<path d="M6 6l12 12M18 6L6 18"/>'}</svg></span>`;
    const groupes = ["Corps", "Stade", "Caractéristiques"].map((g) => ({ g, l: n.lignes.filter((l) => l.groupe === g) })).filter((x) => x.l.length);
    const tableau = f.tableau
      ? `<div class="ad-table-scroll"><table class="tp-table"><thead><tr>${f.tableau[0].map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${f.tableau.slice(1).map((l) => `<tr>${l.map((c, i) => (i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`)).join("")}</tr>`).join("")}</tbody></table></div>`
      : `<table class="tp-table"><tbody>${n.lignes.filter((l) => ["Genre et espèce", "Pathogène ou vecteur", "Maladie", "Agent transmis"].includes(l.groupe)).map((l) => `<tr><th>${l.groupe}</th><td class="${l.ok ? "juste" : "faux"}">${esc(l.texte)}${l.ok ? "" : `<small>${l.choisi ? "Ta réponse : " + esc(l.choisi) : "Pas de réponse"}</small>`}</td></tr>`).join("")}</tbody></table>`;
    droite = `<div class="carte tp-carte-q">
      <div class="tp-note"><div><div class="sur-titre">Ton score</div><h2>${n.score} / ${n.max}</h2></div>
        <div class="petit-gris">${n.aTort.length ? `${n.aTort.length} case${n.aTort.length > 1 ? "s" : ""} cochée${n.aTort.length > 1 ? "s" : ""} à tort (−${n.aTort.length})` : "Aucune case cochée à tort"}</div></div>
      <h3 class="tp-nom"><i>${esc(f.genre)}</i></h3>
      ${groupes.map(({ g, l }) => `<div class="tp-bloc"><div class="tp-q">${g === "Corps" ? "Le corps" : g === "Stade" ? "Le stade" : "Ce que tu devais repérer"}</div>
        ${l.map((x) => `<div class="tp-ligne">${picto(x.ok)}<span>${esc(x.texte)}${!x.ok && x.choisi ? ` <small class="faux">· ta réponse : ${esc(x.choisi)}</small>` : !x.ok ? ' <small class="faux">· oublié</small>' : ""}</span></div>`).join("")}</div>`).join("")}
      ${n.aTort.length ? `<div class="tp-bloc"><div class="tp-q">Cochées à tort</div>${n.aTort.map((c) => `<div class="tp-ligne">${picto(false)}<span>${esc(c)}</span></div>`).join("")}</div>` : ""}
      <div class="tp-bloc"><div class="tp-q">Le parasite</div>${tableau}</div>
      ${(f.pins || []).length ? `<div class="tp-bloc"><div class="tp-q">Repères sur la photo</div>${f.pins.map((p, i) => `<div class="tp-ligne"><span class="tp-num">${i + 1}</span><span>${esc(p.t)}</span></div>`).join("")}</div>` : ""}
      <div class="tp-piege"><div class="sur-titre">À retenir</div><div>${esc(f.retenir)}</div></div>
      <div class="tp-actions"><button type="button" class="bouton secondaire" id="tp-refaire">Refaire</button>
        ${suivante ? `<a class="bouton" href="#/tp-infectio/ecto/${suivante.id}">Photo suivante</a>` : `<a class="bouton" href="#/tp-infectio/ecto">Retour à la liste</a>`}</div>
    </div>`;
  }

  zone.innerHTML = `<a class="retour" href="#/tp-infectio/ecto">‹ Ectoparasites</a>${barre}<div class="tp-grille"><div class="tp-colonne-photo">${photos}<p class="petit-gris">Touche une photo pour l'agrandir.</p></div>${droite}</div>`;

  brancherMediasProteges(zone);
  const redessiner = () => tpPhotoVue(zone, f);
  zone.querySelectorAll("[data-zoom]").forEach((b) => b.addEventListener("click", () => tpAgrandir(f.imgs[Number(b.dataset.zoom)])));
  if (valide) {
    $("#tp-refaire").onclick = () => { delete TP.rep[f.id]; delete TP.valide[f.id]; redessiner(); window.scrollTo(0, 0); };
    return;
  }
  zone.querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => { r[b.dataset.k] = b.dataset.v; if (b.dataset.k === "corps" && b.dataset.v !== "non") delete r.stade; redessiner(); }));
  zone.querySelectorAll("[data-car]").forEach((b) => b.addEventListener("click", () => { const c = b.dataset.car; r.chars = r.chars.includes(c) ? r.chars.filter((x) => x !== c) : [...r.chars, c]; redessiner(); }));
  zone.querySelectorAll("[data-sel]").forEach((s) => s.addEventListener("change", () => { r[s.dataset.sel] = s.value; }));
  $("#tp-valider").onclick = () => {
    const n = tpNoter(f, r);
    TP.valide[f.id] = true;
    tpEnregistrer(f.id, n.score, n.max);
    mesurer("tp_valide", { id: f.id, score: n.score, max: n.max });
    redessiner(); window.scrollTo(0, 0);
  };
}

function tpAgrandir(im) {
  const fond = document.createElement("div");
  fond.className = "fenetre-fond tp-agrandi";
  fond.innerHTML = `<div class="tp-agrandi-cadre"><img data-prot="${TP_DOSSIER}${binDe(im.src)}" alt="${esc(im.alt)}"><button type="button" class="bouton secondaire" id="tp-fermer">Fermer</button></div>`;
  fond.addEventListener("click", (e) => { if (e.target === fond) fond.remove(); });
  document.body.appendChild(fond);
  brancherMediasProteges(fond);
  fond.querySelector("#tp-fermer").onclick = () => fond.remove();
}
