/* PharmaKix — TP partiel d'infectiologie : identifier un endoparasite sur lame (séance 2 du TP de parasitologie).
   Section temporaire, rangée sous l'onglet Annales : route #/tp-infectio/endo.
   Pour la retirer : supprimer ce fichier, sa balise dans index.html, le lien du menu, la route et la tuile dans vues.js. */

/* La rubrique n'est visible que pour les étudiants ayant indiqué la 3e année dans leur profil */
const tpPourMoi = () => numeroAnnee(etat.profil?.annee_etudes) === 3;

const TPE_GRATUITS = ["brucei", "leishmania"];
const TPE_GENRES = ["Trypanosoma brucei", "Leishmania", "Plasmodium falciparum", "Plasmodium vivax", "Plasmodium ovale", "Plasmodium malariae", "Loa loa", "Wuchereria bancrofti"];
const TPE_MALADIES = ["Trypanosomose humaine africaine", "Leishmanioses", "Paludisme", "Paludisme – accès simple", "Neuropaludisme", "Loase", "Filariose lymphatique"];
const TPE_VECTEURS = ["Glossina", "Phlébotome", "Anophèle", "Chrysops", "Culex pipiens"];

const TPE_FICHES = [
  { id: "brucei", n: 1, imgs: [{ src: "brucei.jpg", alt: "Frottis sanguin : un trypanosome fin et allongé entre des hématies" }],
    chars: ["Frottis sanguin", "Parasite extracellulaire", "Membrane ondulante", "Noyau + kinétoplaste"],
    pins: [{ x: 12, y: 22, t: "Hématie" }, { x: 34, y: 52, t: "Membrane ondulante" }, { x: 46, y: 33, t: "Noyau" }, { x: 48, y: 62, t: "Kinétoplaste" }],
    genre: "Trypanosoma brucei", pv: "Pathogène", maladie: "Trypanosomose humaine africaine", vecteur: "Glossina",
    retenir: "Deux sous-espèces : T. b. gambiense (forme chronique, Afrique de l'Ouest et Centrale) et T. b. rhodesiense (forme aiguë, Afrique de l'Est). Deux phases : 1 lymphatico-sanguine, 2 méningo-encéphalitique." },
  { id: "leishmania", n: 2, imgs: [{ src: "leishmania.jpg", alt: "Macrophage et amas de petits parasites ronds sur fond clair" }],
    chars: ["Parasite associé aux macrophages", "Forme ronde/ovale (amastigote)", "Noyau + kinétoplaste"], exclure: ["Frottis sanguin"],
    pins: [{ x: 27, y: 32, t: "1 parasite (forme amastigote)" }, { x: 46, y: 17, t: "Noyau + kinétoplaste" }, { x: 72, y: 12, t: "Noyau de macrophage" }],
    genre: "Leishmania", pv: "Pathogène", maladie: "Leishmanioses", vecteur: "Phlébotome",
    retenir: "Ici le parasite est dans les macrophages, sous sa forme amastigote : ronde ou ovale, avec un noyau et un kinétoplaste." },
  { id: "falciparum-simple", n: 3, imgs: [{ src: "falciparum-simple.jpg", alt: "Frottis sanguin : hématies, quelques-unes parasitées par de petits anneaux" }],
    chars: ["Parasite intra-érythrocytaire", "Hématies parasitées sans granulation", "Hématies parasitées de même taille que les saines", "Uniquement des trophozoïtes jeunes (frottis monotone)"],
    pins: [{ x: 59, y: 31, t: "Trophozoïtes jeunes (annulaires)" }, { x: 21, y: 48, t: "Hématie parasitée" }, { x: 40, y: 40, t: "Hématie saine" }],
    genre: "Plasmodium falciparum", pv: "Pathogène", maladie: "Paludisme – accès simple", vecteur: "Anophèle",
    retenir: "Uniquement des trophozoïtes jeunes : frottis monotone, la personne fait un accès simple." },
  { id: "falciparum-neuro", n: 4, imgs: [{ src: "falciparum-neuro.jpg", alt: "Frottis sanguin : hématies avec trophozoïtes jeunes, trophozoïte âgé et schizonte" }],
    chars: ["Parasite intra-érythrocytaire", "Hématies parasitées sans granulation", "Hématies parasitées de même taille que les saines", "Trophozoïtes jeunes + âgés + schizontes (frottis panaché)"],
    pins: [{ x: 31, y: 13, t: "Trophozoïtes jeunes (annulaires)" }, { x: 87, y: 28, t: "Trophozoïte âgé" }, { x: 9, y: 63, t: "Schizonte (avec hémozoïne)" }],
    genre: "Plasmodium falciparum", pv: "Pathogène", maladie: "Neuropaludisme", vecteur: "Anophèle",
    retenir: "Même espèce que l'accès simple, mais ici le frottis est panaché (jeunes + âgés + schizontes) : la personne fait un neuropaludisme." },
  { id: "vivax", n: 5, imgs: [{ src: "vivax.jpg", alt: "Hématie parasitée, plus grande et déformée, entourée d'hématies saines" }],
    chars: ["Parasite intra-érythrocytaire", "Granulations dans les hématies parasitées", "Hématies parasitées plus grandes que les saines", "Hématie parasitée déformée"],
    pins: [{ x: 53, y: 48, t: "Hématie parasitée (plus grande, déformée)" }, { x: 52, y: 62, t: "Trophozoïte jeune de P. vivax" }, { x: 15, y: 28, t: "Hématie saine" }],
    genre: "Plasmodium vivax", pv: "Pathogène", maladie: "Paludisme", vecteur: "Anophèle",
    retenir: "Contrairement à P. falciparum : granulations, hématies parasitées plus grandes que les saines et déformées." },
  { id: "loa", n: 6, imgs: [{ src: "loa-loa.jpg", alt: "Microfilaire entre des hématies, noyaux gros qui se chevauchent" }],
    chars: ["Frottis sanguin", "Parasite extracellulaire et pluricellulaire (microfilaire)", "Noyaux gros qui se chevauchent", "Gaine non visible après MGG"], exclure: ["Parasite extracellulaire"],
    pins: [{ x: 45, y: 50, t: "Hématie" }, { x: 60, y: 26, t: "Noyaux gros qui se chevauchent" }, { x: 8, y: 66, t: "Espace libre, sans hématie" }],
    genre: "Loa loa", pv: "Pathogène", maladie: "Loase", vecteur: "Chrysops",
    retenir: "Microfilaires : mise au point au x10 en queue de frottis, recherche à l'objectif x10, puis confirmation au x100 avec huile à immersion." },
  { id: "wuchereria", n: 7, imgs: [{ src: "wuchereria.jpg", alt: "Microfilaire entourée d'une gaine, noyaux petits et distincts" }],
    chars: ["Frottis sanguin", "Parasite extracellulaire et pluricellulaire (microfilaire)", "Noyaux petits, bien visibles, distincts les uns des autres", "Gaine bien visible après MGG"], exclure: ["Parasite extracellulaire"],
    pins: [{ x: 72, y: 47, t: "Gaine" }, { x: 55, y: 35, t: "Noyaux" }],
    genre: "Wuchereria bancrofti", pv: "Pathogène", maladie: "Filariose lymphatique", vecteur: "Culex pipiens",
    retenir: "Pour distinguer les deux microfilaires : Wuchereria a une gaine bien visible et des noyaux petits et distincts ; Loa loa n'a pas de gaine visible et des noyaux gros qui se chevauchent." }
];

const tpeFiche = (id) => TPE_FICHES.find((f) => f.id === id);
const tpeAcces = (f) => etat.premium || TPE_GRATUITS.includes(f.id);
const tpeCle = (f) => "e-" + f.id;

function tpePropositions(f) {
  const interdit = [...f.chars, ...(f.exclure || [])];
  const autres = [...new Set(TPE_FICHES.filter((g) => g.id !== f.id).flatMap((g) => g.chars))].filter((c) => !interdit.includes(c));
  return tpMelanger([...f.chars, ...tpMelanger(autres, f.id + "d").slice(0, 5)], f.id + "p");
}

function tpeNoter(f, r) {
  const lignes = [];
  const ajouter = (groupe, texte, ok, choisi) => lignes.push({ groupe, texte, ok, choisi });
  for (const c of f.chars) ajouter("Caractéristiques", c, !!r.chars?.includes(c), null);
  const aTort = (r.chars || []).filter((c) => !f.chars.includes(c));
  ajouter("Genre et espèce", f.genre, r.genre === f.genre, r.genre || null);
  ajouter("Pathogène ou vecteur", f.pv, r.pv === f.pv, r.pv || null);
  ajouter("Maladie causée", f.maladie, r.maladie === f.maladie, r.maladie || null);
  ajouter("Vecteur", f.vecteur, r.vecteur === f.vecteur, r.vecteur || null);
  const bons = lignes.filter((l) => l.ok).length;
  return { lignes, aTort, max: lignes.length, bons, score: Math.max(0, bons - aTort.length) };
}

const TPE = { rep: {}, valide: {} };

function vueTPEndo(zone, route) {
  const f = route[0] ? tpeFiche(route[0]) : null;
  if (!f) return tpeListeVue(zone);
  if (!tpeAcces(f)) { paywall("Les photos de TP"); location.hash = "#/tp-infectio/endo"; return; }
  mesurer("tp_endo_vue", { id: f.id });
  return tpePhotoVue(zone, f);
}

function tpeListeVue(zone) {
  const scores = tpScores();
  zone.innerHTML = `${entete("TP partiel infectiologie", "Parasitologie · endoparasites", "Séance 2 du TP : observe la lame, repère toutes les caractéristiques, puis identifie le parasite comme au partiel.")}
    <div class="tp-liste">${TPE_FICHES.map((f) => {
      const s = scores[tpeCle(f)]; const ferme = !tpeAcces(f);
      return `<a class="carte tp-carte" href="#/tp-infectio/endo/${f.id}" ${ferme ? 'data-ferme="1"' : ""}>
        <img src="${TP_DOSSIER}${f.imgs[0].src}" alt="" loading="lazy">
        <span class="tp-carte-t"><b>${esc(f.genre)}${f.maladie === "Neuropaludisme" ? " · neuropaludisme" : f.maladie === "Paludisme – accès simple" ? " · accès simple" : ""}</b>
          <small>${s ? `Meilleur score : ${s.s} / ${s.m}` : "Pas encore essayé"}</small></span>
        ${ferme ? '<span class="etiquette premium">Premium</span>' : s && s.s === s.m ? '<span class="etiquette">Réussi</span>' : ""}</a>`;
    }).join("")}</div>
    <div class="carte tp-piege-carte"><b>Microfilaires (Loa loa, Wuchereria)</b><p>Mise au point au x10 en queue de frottis, recherche des microfilaires à l'objectif x10, puis confirmation au x100 avec huile à immersion.</p></div>
    <p class="petit-gris">Chaque case cochée à tort retire un point. Sources : fiches du TP de parasitologie, séance 2.</p>`;
  zone.querySelectorAll("[data-ferme]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); paywall("Les photos de TP"); }));
}

function tpePhotoVue(zone, f) {
  const r = (TPE.rep[f.id] ||= { chars: [] });
  const valide = !!TPE.valide[f.id];
  const props = tpePropositions(f);
  const suivante = (() => { const i = TPE_FICHES.findIndex((g) => g.id === f.id); return TPE_FICHES.slice(i + 1).concat(TPE_FICHES.slice(0, i)).find(tpeAcces); })();
  const liste = "#/tp-infectio/endo";
  const barre = `<div class="tp-barre"><span class="petit-gris">Endoparasites</span><div class="tp-progres"><i style="width:${(f.n / TPE_FICHES.length) * 100}%"></i></div><span class="petit-gris"><b>Photo ${f.n}</b> sur ${TPE_FICHES.length}</span></div>`;

  const photos = `<div class="tp-photos n1">${f.imgs.map((im, k) => `
    <figure class="tp-photo"><button type="button" class="tp-zoom" data-zoom="${k}" aria-label="Agrandir la photo">
      <span class="tp-cadre"><img src="${TP_DOSSIER}${im.src}" alt="${esc(im.alt)}">
      ${valide ? (f.pins || []).map((p, i) => `<span class="tp-pin" style="left:${p.x}%;top:${p.y}%">${i + 1}</span>`).join("") : ""}
      </span></button></figure>`).join("")}</div>`;

  let droite;
  if (!valide) {
    const select = (cle, label, liste) => `<div class="tp-champ"><label for="tpe-${cle}">${label}</label><select id="tpe-${cle}" data-sel="${cle}"><option value="">Choisir…</option>${liste.map((o) => `<option ${r[cle] === o ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></div>`;
    droite = `<div class="carte tp-carte-q">
      <div><div class="sur-titre">Identification sur lame</div><h2>Qu'observes-tu sur cette lame ?</h2></div>
      <div class="tp-bloc"><div class="tp-q">1. Ce qui permet de l'identifier <small>(plusieurs réponses possibles)</small></div>
        <div class="tp-pastilles">${props.map((c) => `<button type="button" class="tp-pastille ${r.chars.includes(c) ? "actif" : ""}" data-car="${esc(c)}">${esc(c)}</button>`).join("")}</div></div>
      <div class="tp-bloc"><div class="tp-q">2. Le parasite</div>
        <div class="tp-selects">${select("genre", "Genre et espèce", TPE_GENRES)}${select("pv", "Pathogène ou vecteur", TP_PV)}${select("maladie", "Maladie causée", TPE_MALADIES)}${select("vecteur", "Vecteur", TPE_VECTEURS)}</div></div>
      <div class="tp-actions"><a class="bouton secondaire" href="${liste}">Revenir à la liste</a><button type="button" class="bouton" id="tp-valider">Valider mes réponses</button></div>
    </div>`;
  } else {
    const n = tpeNoter(f, r);
    const picto = (ok) => `<span class="tp-picto ${ok ? "ok" : "ko"}"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ok ? '<path d="M5 12l5 5L20 7"/>' : '<path d="M6 6l12 12M18 6L6 18"/>'}</svg></span>`;
    const car = n.lignes.filter((l) => l.groupe === "Caractéristiques");
    droite = `<div class="carte tp-carte-q">
      <div class="tp-note"><div><div class="sur-titre">Ton score</div><h2>${n.score} / ${n.max}</h2></div>
        <div class="petit-gris">${n.aTort.length ? `${n.aTort.length} case${n.aTort.length > 1 ? "s" : ""} cochée${n.aTort.length > 1 ? "s" : ""} à tort (−${n.aTort.length})` : "Aucune case cochée à tort"}</div></div>
      <h3 class="tp-nom"><i>${esc(f.genre)}</i></h3>
      <div class="tp-bloc"><div class="tp-q">Ce que tu devais repérer</div>
        ${car.map((x) => `<div class="tp-ligne">${picto(x.ok)}<span>${esc(x.texte)}${!x.ok ? ' <small class="faux">· oublié</small>' : ""}</span></div>`).join("")}</div>
      ${n.aTort.length ? `<div class="tp-bloc"><div class="tp-q">Cochées à tort</div>${n.aTort.map((c) => `<div class="tp-ligne">${picto(false)}<span>${esc(c)}</span></div>`).join("")}</div>` : ""}
      <div class="tp-bloc"><div class="tp-q">Le parasite</div><table class="tp-table"><tbody>${n.lignes.filter((l) => l.groupe !== "Caractéristiques").map((l) => `<tr><th>${l.groupe}</th><td class="${l.ok ? "juste" : "faux"}">${esc(l.texte)}${l.ok ? "" : `<small>${l.choisi ? "Ta réponse : " + esc(l.choisi) : "Pas de réponse"}</small>`}</td></tr>`).join("")}</tbody></table></div>
      ${(f.pins || []).length ? `<div class="tp-bloc"><div class="tp-q">Repères sur la photo</div>${f.pins.map((p, i) => `<div class="tp-ligne"><span class="tp-num">${i + 1}</span><span>${esc(p.t)}</span></div>`).join("")}</div>` : ""}
      <div class="tp-piege"><div class="sur-titre">À retenir</div><div>${esc(f.retenir)}</div></div>
      <div class="tp-actions"><button type="button" class="bouton secondaire" id="tp-refaire">Refaire</button>
        ${suivante ? `<a class="bouton" href="${liste}/${suivante.id}">Photo suivante</a>` : `<a class="bouton" href="${liste}">Retour à la liste</a>`}</div>
    </div>`;
  }

  zone.innerHTML = `<a class="retour" href="${liste}">‹ TP partiel infectiologie</a>${barre}<div class="tp-grille"><div class="tp-colonne-photo">${photos}<p class="petit-gris">Touche la photo pour l'agrandir.</p></div>${droite}</div>`;

  const redessiner = () => tpePhotoVue(zone, f);
  zone.querySelectorAll("[data-zoom]").forEach((b) => b.addEventListener("click", () => tpAgrandir(f.imgs[Number(b.dataset.zoom)])));
  if (valide) {
    $("#tp-refaire").onclick = () => { delete TPE.rep[f.id]; delete TPE.valide[f.id]; redessiner(); window.scrollTo(0, 0); };
    return;
  }
  zone.querySelectorAll("[data-car]").forEach((b) => b.addEventListener("click", () => { const c = b.dataset.car; r.chars = r.chars.includes(c) ? r.chars.filter((x) => x !== c) : [...r.chars, c]; redessiner(); }));
  zone.querySelectorAll("[data-sel]").forEach((s) => s.addEventListener("change", () => { r[s.dataset.sel] = s.value; }));
  $("#tp-valider").onclick = () => {
    const n = tpeNoter(f, r);
    TPE.valide[f.id] = true;
    tpEnregistrer(tpeCle(f), n.score, n.max);
    mesurer("tp_endo_valide", { id: f.id, score: n.score, max: n.max });
    redessiner(); window.scrollTo(0, 0);
  };
}

/* ---------------------------------------------------------------- Rubrique « TP partiel infectio » : ecto + endo */
function vueTPInfectio(zone, route) {
  if (!tpPourMoi()) { location.hash = "#/accueil"; return; }
  if (route[0] === "ecto") return vueTP(zone, route.slice(1));
  if (route[0] === "endo") return vueTPEndo(zone, route.slice(1));
  const sc = tpScores();
  const fait = (ids, cle) => ids.filter((id) => sc[cle(id)]).length;
  const nEcto = fait(TP_FICHES.map((f) => f.id), (id) => id), nEndo = fait(TPE_FICHES.map((f) => f.id), (id) => "e-" + id);
  zone.innerHTML = `<a class="retour" href="#/cours/14">‹ Infectiologie</a>${entete("TP partiel infectiologie", "Parasitologie", "Entraîne-toi à identifier les parasites sur lame, comme au partiel : repère les caractéristiques, puis donne le genre, la maladie et le vecteur.")}
    <div class="tp-liste tp-hub">
      <a class="carte tp-carte tp-hub-carte" href="#/tp-infectio/ecto"><img src="${TP_DOSSIER}${TP_FICHES[0].imgs[0].src}" alt="" loading="lazy">
        <span class="tp-carte-t"><b>Ectoparasites</b><small>Séance 1 · ${TP_FICHES.length} photos · ${nEcto} essayée${nEcto > 1 ? "s" : ""}</small></span></a>
      <a class="carte tp-carte tp-hub-carte" href="#/tp-infectio/endo"><img src="${TP_DOSSIER}${TPE_FICHES[0].imgs[0].src}" alt="" loading="lazy">
        <span class="tp-carte-t"><b>Endoparasites</b><small>Séance 2 · ${TPE_FICHES.length} photos · ${nEndo} essayée${nEndo > 1 ? "s" : ""}</small></span></a>
    </div>
    <p class="petit-gris">Chaque case cochée à tort retire un point. Sources : fiches du TP de parasitologie (UE31-01 Infectiologie 1).</p>`;
}
