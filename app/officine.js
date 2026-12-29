/* PharmaKix web — modes officine (interactions, doses, antidotes, phyto, vaccins), structures chimiques, voies d'administration.
   Données reprises telles quelles de l'appli iPhone (dossier donnees/ et molecules/). */
"use strict";

const donnees = (nom) => contenu(`donnees-${nom}`, () => fetch(`donnees/${nom}.json`).then((r) => { if (!r.ok) throw new Error(nom); return r.json(); }));
const hasard = (t) => t[Math.floor(Math.random() * t.length)];
const entre = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

/* Mélange la bonne réponse et jusqu'à 3 distracteurs différents */
function options4(bonne, autres) {
  const liste = [bonne];
  for (const a of autres) { if (!liste.includes(a)) liste.push(a); if (liste.length === 4) break; }
  const m = melanger(liste);
  return [m, m.indexOf(bonne)];
}
/* D'abord les questions ratées (5 au plus), puis du nouveau, sans doublon d'énoncé */
function assembler(rates, nombre, fabrique) {
  const res = [], vus = new Set();
  for (const cle of melanger([...new Set(rates)]).slice(0, 5)) { const q = fabrique(cle); if (q && !vus.has(q.enonce)) { res.push(q); vus.add(q.enonce); } }
  let essais = 0;
  while (res.length < nombre && essais++ < nombre * 30) { const q = fabrique(null); if (q && !vus.has(q.enonce)) { res.push(q); vus.add(q.enonce); } }
  return melanger(res);
}
const Q = (etiquette, enonce, consigne, opts, bonne, explication, cleRate) => ({ etiquette, enonce, consigne, options: opts, bonne, explication, cleRate });

/* ---------------------------------------------------------------- Générateurs */
function genInteractions(d, rates, n) {
  const base = d.interactions;
  const question = (i, type) => {
    const enonce = `${i.a}\n+\n${i.b}`;
    if (type === "risque") {
      const exclus = d.aussiPlausibles[i.id] || [];
      const autres = melanger(Object.keys(d.risques).filter((r) => r !== i.risque && !exclus.includes(r))).map((r) => d.risques[r]);
      const [o, b] = options4(d.risques[i.risque], autres);
      return Q("Quel risque ?", enonce, "Quel est le principal risque de cette association ?", o, b, i.explication, `${i.id}|risque`);
    }
    if (type === "mecanisme") {
      const exclus = d.exclusMecanismes[i.id] || [];
      const autres = melanger(Object.keys(d.mecanismes).filter((m) => m !== i.mecanisme && !exclus.includes(m))).map((m) => d.mecanismes[m]);
      const [o, b] = options4(d.mecanismes[i.mecanisme], autres);
      return Q("Quel mécanisme ?", enonce, "Par quel mécanisme principal ces deux médicaments interagissent-ils ?", o, b, i.explication, `${i.id}|mecanisme`);
    }
    if (!i.niveau) return null;
    const o = ["Contre-indication", "Association déconseillée", "Précaution d'emploi", "À prendre en compte"];
    return Q("Quel niveau ?", enonce, "Quel est le niveau de cette interaction dans le Thésaurus de l'ANSM ?", o, o.indexOf(i.niveau), `${i.niveau}. ${i.explication}`, `${i.id}|niveau`);
  };
  return assembler(rates, n, (cle) => {
    if (cle) { const [id, t] = cle.split("|"); const i = base.find((x) => x.id === id); return i ? question(i, t) : null; }
    const i = hasard(base);
    return question(i, hasard(i.niveau ? ["risque", "risque", "mecanisme", "niveau", "niveau"] : ["risque", "risque", "mecanisme"]));
  });
}

const nf = (x, dec = 2) => Number(x).toLocaleString("fr-FR", { maximumFractionDigits: dec });
function optionsNum(bonne, erreurs, unite, dec = 2) {
  const tb = `${nf(bonne, dec)} ${unite}`;
  const autres = [];
  for (const e of erreurs) { const t = `${nf(e, dec)} ${unite}`; if (e > 0 && t !== tb && !autres.includes(t)) autres.push(t); }
  let f = 1.5;
  while (autres.length < 3) { const t = `${nf(bonne * f, dec)} ${unite}`; if (t !== tb && !autres.includes(t)) autres.push(t); f += 0.75; }
  return options4(tb, autres.slice(0, 3));
}
const CALCULS = ["mlParPrise", "paracetamolPrise", "paracetamolMax", "cockcroft", "debitMlH", "gouttesMin", "pourcentage", "ampoule", "dilution", "boites", "surfaceDose", "insuline", "microgrammes"];
function calcul(type) {
  switch (type) {
    case "mlParPrise": {
      const poids = entre(8, 30), doseJour = hasard([50, 80, 100]), prises = hasard([2, 3]), [c0, c1] = hasard([[250, 5], [500, 5], [125, 5]]);
      const mgMl = c0 / c1, mgPrise = (doseJour * poids) / prises, ml = mgPrise / mgMl;
      if (ml < 1 || ml > 15) return calcul(type);
      const [o, b] = optionsNum(ml, [ml * prises, mgPrise / c0, ml / 2], "mL", 1);
      return Q("Pédiatrie · mg/kg", `Enfant de ${poids} kg\nAntibiotique prescrit à ${doseJour} mg/kg/jour en ${prises} prises\nSuspension à ${c0} mg / ${c1} mL`, "Quel volume donner à chaque prise ?", o, b,
        `Dose par jour : ${doseJour} × ${poids} = ${nf(doseJour * poids)} mg. Par prise : ÷ ${prises} = ${nf(mgPrise, 1)} mg. Concentration : ${nf(mgMl)} mg/mL. Volume : ${nf(mgPrise, 1)} ÷ ${nf(mgMl)} = ${nf(ml, 1)} mL.`, type);
    }
    case "paracetamolPrise": {
      const poids = entre(6, 40), dose = 15 * poids;
      const [o, b] = optionsNum(dose, [60 * poids, 10 * poids, 25 * poids], "mg", 0);
      return Q("Paracétamol", `Enfant de ${poids} kg`, "Quelle est la dose de paracétamol par prise (15 mg/kg) ?", o, b,
        `15 mg/kg par prise : 15 × ${poids} = ${nf(dose, 0)} mg, toutes les 6 heures, sans dépasser 60 mg/kg/jour (4 prises).`, type);
    }
    case "paracetamolMax": {
      const poids = entre(35, 49), maxi = 60 * poids;
      const [o, b] = optionsNum(maxi, [4000, 3000, 80 * poids], "mg", 0);
      return Q("Paracétamol · adulte de petit poids", `Adulte de ${poids} kg`, "Quelle est la dose maximale de paracétamol par jour ?", o, b,
        `En dessous de 50 kg, la dose maximale est de 60 mg/kg/jour : 60 × ${poids} = ${nf(maxi, 0)} mg par jour, et non 3 ou 4 g.`, type);
    }
    case "cockcroft": {
      const homme = Math.random() < 0.5, age = entre(55, 92), poids = entre(45, 95), creat = entre(7, 22) * 10, k = homme ? 1.23 : 1.04;
      const cl = ((140 - age) * poids * k) / creat;
      const [o, b] = optionsNum(Math.round(cl), [Math.round(((140 - age) * poids * (homme ? 1.04 : 1.23)) / creat), Math.round(((140 - age) * poids) / creat), Math.round((140 * poids * k) / creat)], "mL/min", 0);
      return Q("Fonction rénale · Cockcroft-Gault", `${homme ? "Homme" : "Femme"} de ${age} ans, ${poids} kg\nCréatinine : ${creat} µmol/L`, "Quelle est sa clairance de la créatinine (Cockcroft-Gault) ?", o, b,
        `Clairance = (140 − âge) × poids × k ÷ créatinine (µmol/L), avec k = 1,23 chez l'homme et 1,04 chez la femme. Ici : (140 − ${age}) × ${poids} × ${nf(k)} ÷ ${creat} ≈ ${nf(cl, 0)} mL/min.`, type);
    }
    case "debitMlH": {
      const v = hasard([250, 500, 1000]), h = hasard([2, 4, 5, 8, 10, 12, 24]), d = v / h;
      const [o, b] = optionsNum(d, [v / (h * 60), d * 2, (v * 20) / (h * 60)], "mL/h", 1);
      return Q("Perfusion", `${v} mL à passer en ${h} heures`, "Quel débit régler sur la pompe ?", o, b, `Débit = volume ÷ durée = ${v} ÷ ${h} = ${nf(d, 1)} mL/h.`, type);
    }
    case "gouttesMin": {
      const v = hasard([500, 1000]), h = hasard([4, 5, 8, 10, 12, 24]), g = (v * 20) / (h * 60);
      const [o, b] = optionsNum(Math.round(g), [Math.round(v / h), Math.round((v * 20) / h), Math.round(v / (h * 60)) + 1], "gouttes/min", 0);
      return Q("Perfusion par gravité", `${v} mL en ${h} heures\nPerfuseur standard : 20 gouttes = 1 mL`, "Combien de gouttes par minute ?", o, b,
        `Gouttes/min = volume (mL) × 20 ÷ durée (min) = ${v} × 20 ÷ ${h * 60} ≈ ${nf(g, 0)} gouttes/min.`, type);
    }
    case "pourcentage": {
      const p = hasard([0.5, 1, 2, 5, 10, 20]), mgMl = p * 10;
      const [o, b] = optionsNum(mgMl, [p, p * 100, p / 10], "mg/mL", 2);
      return Q("Concentration", `Solution à ${nf(p)} %`, "Quelle est sa concentration en mg/mL ?", o, b,
        `${nf(p)} % = ${nf(p)} g pour 100 mL = ${nf(p * 1000)} mg pour 100 mL = ${nf(mgMl)} mg/mL. Astuce : x % = x × 10 mg/mL.`, type);
    }
    case "ampoule": {
      const p = hasard([7.46, 10, 20]), v = hasard([10, 20]), g = (p * v) / 100;
      const [o, b] = optionsNum(g, [g * 10, g / 10, p], "g", 2);
      return Q("Ampoule", `Ampoule de ${v} mL de chlorure de potassium à ${nf(p)} %`, "Quelle quantité de chlorure de potassium contient-elle ?", o, b,
        `${nf(p)} % = ${nf(p)} g pour 100 mL. Pour ${v} mL : ${nf(p)} × ${v} ÷ 100 = ${nf(g)} g. Le chlorure de potassium injectable se dilue toujours et ne s'injecte jamais en intraveineuse directe.`, type);
    }
    case "dilution": {
      const c1 = hasard([10, 20, 50]), c2 = hasard([1, 2, 5]), v2 = hasard([50, 100, 250]), v1 = (c2 * v2) / c1;
      const [o, b] = optionsNum(v1, [(c1 * v2) / c2, v2 - v1, v1 * 10], "mL", 1);
      return Q("Dilution · C1 × V1 = C2 × V2", `Solution mère à ${c1} mg/mL\nOn veut ${v2} mL à ${c2} mg/mL`, "Quel volume de solution mère prélever ?", o, b,
        `C1 × V1 = C2 × V2, donc V1 = C2 × V2 ÷ C1 = ${c2} × ${v2} ÷ ${c1} = ${nf(v1, 1)} mL, à compléter avec le diluant jusqu'à ${v2} mL.`, type);
    }
    case "boites": {
      const pp = hasard([1, 2]), pj = hasard([1, 2, 3]), j = hasard([7, 10, 14, 21, 30]), pb = hasard([14, 16, 20, 28, 30]);
      const total = pp * pj * j, boites = Math.ceil(total / pb);
      const [o, b] = optionsNum(boites, [Math.floor(total / pb), boites + 1, Math.ceil((pj * j) / pb)], boites > 1 ? "boîtes" : "boîte", 0);
      return Q("Délivrance", `${pp} comprimé${pp > 1 ? "s" : ""} ${pj} fois par jour pendant ${j} jours\nBoîtes de ${pb} comprimés`, "Combien de boîtes délivrer ?", o, b,
        `Total : ${pp} × ${pj} × ${j} = ${total} comprimés. ${total} ÷ ${pb} = ${nf(total / pb)} → on arrondit au-dessus : ${boites} boîte${boites > 1 ? "s" : ""}.`, type);
    }
    case "surfaceDose": {
      const t = entre(155, 190), p = entre(50, 95), sc = Math.round(Math.sqrt((t * p) / 3600) * 100) / 100, dm2 = hasard([75, 100, 175, 1000]), dose = Math.round(dm2 * sc);
      const [o, b] = optionsNum(dose, [(dm2 * p) / 100, Math.round((dm2 * sc) / 2), Math.round((dm2 * t) / 100)], "mg", 0);
      return Q("Cancérologie · surface corporelle", `Patient de ${t} cm et ${p} kg\nSurface corporelle (Mosteller) : ${nf(sc)} m²\nDose prescrite : ${dm2} mg/m²`, "Quelle dose administrer ?", o, b,
        `Formule de Mosteller : SC = √(taille (cm) × poids (kg) ÷ 3600) = ${nf(sc)} m². Dose = ${dm2} × ${nf(sc)} ≈ ${nf(dose, 0)} mg.`, type);
    }
    case "insuline": {
      const u = hasard([4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 30]), c = hasard([100, 200]), ml = u / c;
      const [o, b] = optionsNum(ml, [u / 10, u / (c === 100 ? 200 : 100), ml * 10], "mL", 3);
      return Q("Insuline", `Insuline à ${c} unités/mL\nDose : ${u} unités`, "Quel volume cela représente-t-il ?", o, b,
        `Volume = dose ÷ concentration = ${u} ÷ ${c} = ${nf(ml, 3)} mL. Avec un stylo, on compose directement les unités (attention aux insulines concentrées à 200 U/mL ou plus : ne jamais les prélever à la seringue).`, type);
    }
    default: {
      const mg = hasard([0.025, 0.05, 0.075, 0.1, 0.125, 0.15, 0.25, 0.5]), ug = mg * 1000;
      const [o, b] = optionsNum(ug, [mg * 100, mg * 10000, mg * 10], "µg", 1);
      return Q("Conversion d'unités", `${nf(mg, 3)} mg`, "Combien cela fait-il de microgrammes ?", o, b,
        `1 mg = 1 000 µg. ${nf(mg, 3)} × 1 000 = ${nf(ug, 1)} µg. Confondre mg et µg multiplie la dose par 1 000 : c'est une erreur médicamenteuse grave et classique.`, "microgrammes");
    }
  }
}
const genDoses = (rates, n) => assembler(rates, n, (cle) => calcul(cle && CALCULS.includes(cle) ? cle : hasard(CALCULS)));

function genAntidotes(base, rates, n) {
  const question = (a, inverse) => {
    if (inverse) {
      const [o, b] = options4(a.toxique, melanger(base.filter((x) => x.antidote !== a.antidote)).map((x) => x.toxique));
      return Q("Antidote → toxique", a.antidote, "Dans quelle intoxication cet antidote est-il utilisé ?", o, b, `${a.antidote} : antidote de l'intoxication par ${a.toxique.toLowerCase()}. ${a.note}`, `${a.id}|inverse`);
    }
    const [o, b] = options4(a.antidote, melanger(base.filter((x) => x.antidote !== a.antidote)).map((x) => x.antidote));
    return Q("Toxique → antidote", a.toxique, "Quel est l'antidote ?", o, b, `${a.toxique} → ${a.antidote}. ${a.note}`, `${a.id}|direct`);
  };
  return assembler(rates, n, (cle) => {
    if (cle) { const [id, t] = cle.split("|"); const a = base.find((x) => x.id === id); return a ? question(a, t === "inverse") : null; }
    return question(hasard(base), Math.random() < 0.5);
  });
}

function genPhyto(fiches, rates, n) {
  const plantes = fiches.filter((f) => f.type === "plante" && f.contenu?.quiz);
  if (plantes.length < 8) return [];
  const question = (p, type) => {
    const quiz = p.contenu.quiz;
    const autres = melanger(plantes.filter((x) => x.id !== p.id && x.categorie !== p.categorie));
    const expl = `${p.titre}${p.sous_titre ? ` (${p.sous_titre})` : ""} : ${quiz.usage.toLowerCase()}. Attention : ${quiz.attention.toLowerCase()}.`;
    if (type === "usage") { const [o, b] = options4(quiz.usage, autres.map((x) => x.contenu.quiz.usage)); return Q("Usage", p.titre, "Dans quelle situation cette plante est-elle utilisée ?", o, b, expl, `${p.id}|usage`); }
    if (type === "plante") { const [o, b] = options4(p.titre, autres.map((x) => x.titre)); return Q("Quelle plante ?", quiz.usage, "Quelle plante est utilisée dans cette situation ?", o, b, expl, `${p.id}|plante`); }
    const [o, b] = options4(quiz.attention, autres.map((x) => x.contenu.quiz.attention));
    return Q("Le piège", p.titre, "À quoi faut-il faire attention avec cette plante ?", o, b, expl, `${p.id}|attention`);
  };
  return assembler(rates, n, (cle) => {
    if (cle) { const [id, t] = cle.split("|"); const p = plantes.find((x) => x.id === id); return p ? question(p, t) : null; }
    return question(hasard(plantes), hasard(["usage", "plante", "attention"]));
  });
}

function genVaccins(base, rates, n) {
  const question = (v) => { const [o, b] = options4(v.bonne, melanger(v.autres)); return Q("Calendrier 2026", v.enonce, v.consigne, o, b, v.explication, v.id); };
  return assembler(rates, n, (cle) => { const v = cle ? base.find((x) => x.id === cle) : hasard(base); return v ? question(v) : null; });
}

/* ---------------------------------------------------------------- Modes officine */
const MODES = {
  interactions: { titre: "Interactions médicamenteuses", accroche: "Risque, mécanisme, niveau : le réflexe du pharmacien", icone: "⚠️", couleur: "#D9404D" },
  doses: { titre: "Calcul de doses", accroche: "mg/kg, débits, dilutions, Cockcroft…", icone: "🧮", couleur: "#0D8CA6" },
  antidotes: { titre: "Antidotes", accroche: "Paracétamol → ? · les antidotes par cœur", icone: "🧪", couleur: "#BF1A33" },
  phyto: { titre: "Phytothérapie", accroche: "Usages et pièges des plantes", icone: "🌿", couleur: "#338C40" },
  vaccins: { titre: "Vaccination 2026", accroche: "Le calendrier vaccinal en questions", icone: "💉", couleur: "#007AFF" }
};
const lireRates = (m) => JSON.parse(localStorage.getItem(`mode_${m}_rates`) || "[]");

async function vueModeOfficine(zone, mode) {
  const m = MODES[mode];
  if (!m) { location.hash = "#/quiz"; return; }
  const record = Number(localStorage.getItem(`mode_${mode}_record`) || 0);
  const rates = lireRates(mode);
  zone.innerHTML = `<a class="retour" href="#/quiz">‹ Quiz</a>${carteMode({ titre: m.titre, detail: `${m.accroche}. Séries de 15 questions ; les questions ratées reviennent dans les séries suivantes.`, icone: m.icone, couleur: m.couleur, mode, bouton: "Lancer une série", record: record ? `${record}/15` : "" })}
    ${rates.length ? `<p class="petit-gris" style="text-align:center">${rates.length} question${rates.length > 1 ? "s" : ""} ratée${rates.length > 1 ? "s" : ""} reviendront dans ta prochaine série.</p>` : ""}`;
  $("#jouer").addEventListener("click", async () => {
    if (!gratuitDispo(mode)) return paywall("Une nouvelle série");
    let qs = [];
    try {
      if (mode === "interactions") qs = genInteractions(await donnees("interactions"), rates, 15);
      else if (mode === "doses") qs = genDoses(rates, 15);
      else if (mode === "antidotes") qs = genAntidotes(await donnees("antidotes"), rates, 15);
      else if (mode === "phyto") qs = genPhyto(await contenu("phyto", async () => (await sb.rpc("fiches_phyto")).data || []), rates, 15);
      else qs = genVaccins(await donnees("vaccins"), rates, 15);
    } catch { return toast("Contenu indisponible, réessaie."); }
    if (!qs.length) return toast("Pas assez de contenu pour une série.");
    consommerGratuit(mode);
    const questions = qs.map((q, i) => ({ id: `${mode}-${i}`, enonce: `${q.enonce}\n\n${q.consigne}`, reponses: q.options, bonnes: [q.bonne], type: "qcm",
      explication: q.explication, cours: q.etiquette, cle: q.cleRate }));
    lancerSerie({ titre: m.titre, questions, couleur: m.couleur, melanger: false, nomCours: m.titre,
      onReponse: (q, juste) => {
        const liste = new Set(lireRates(mode));
        juste ? liste.delete(q.cle) : liste.add(q.cle);
        localStorage.setItem(`mode_${mode}_rates`, JSON.stringify([...liste].slice(-60)));
      },
      fin: (j) => { if (j > Number(localStorage.getItem(`mode_${mode}_record`) || 0)) { localStorage.setItem(`mode_${mode}_record`, j); toast("Nouveau record ! 🏆"); } } });
  });
}

/* ---------------------------------------------------------------- Structures chimiques */
const imgMol = (m, cls = "") => `<img class="molecule ${cls}" src="molecules/${m.image}.svg" alt="Structure chimique" loading="lazy">`;

async function vueStructures(zone, route) {
  const mols = await donnees("molecules");
  const familles = [...new Set(mols.map((m) => m.famille))];
  if (route[0] === "galerie") {
    const f = new URLSearchParams(location.hash.split("?")[1] || "").get("f") || "";
    zone.innerHTML = `<a class="retour" href="#/revision/structures">‹ Structures chimiques</a>${entete("Apprendre", "Galerie des molécules", `${mols.length} structures`, "#5856D6")}
      <div class="puces defile"><a class="puce ${!f ? "actif" : ""}" href="#/revision/structures/galerie">Toutes</a>${familles.map((x) => `<a class="puce ${f === x ? "actif" : ""}" href="#/revision/structures/galerie?f=${encodeURIComponent(x)}">${esc(x)}</a>`).join("")}</div>
      <div class="galerie">${mols.filter((m) => !f || m.famille === f).map((m) => `<div class="carte mol-carte">${imgMol(m)}<b>${esc(m.dci)}</b><small>${esc(m.classe)}</small></div>`).join("")}</div>`;
    return;
  }
  const record = Number(localStorage.getItem("structuresRecord") || 0);
  zone.innerHTML = `<a class="retour" href="#/revision">‹ Révision</a>${entete("Apprendre", "⬡ Structures chimiques", `Reconnaître une molécule d'un coup d'œil. ${mols.length} structures${record ? ` · record ${record}/10` : ""}.`, "#5856D6")}
    <div class="champ" style="max-width:420px"><label>Famille</label><select id="st-f"><option value="">Toutes les familles</option>${familles.map((x) => `<option>${esc(x)}</option>`).join("")}</select></div>
    <div class="tuiles">
      ${tuile({ href: "#/revision/structures/galerie", titre: "Galerie", detail: "Toutes les structures par famille", icone: "🖼️", couleur: "#30B0C7" })}
      ${tuile({ id: "st-nom", titre: "Structure → nom", detail: "Quelle est cette molécule ?", icone: "🔍", couleur: "#5856D6" })}
      ${tuile({ id: "st-structure", titre: "Nom → structure", detail: "Retrouve le bon dessin", icone: "⬡", couleur: "#AF52DE" })}
      ${tuile({ id: "st-classe", titre: "Structure → classe", detail: "À quelle classe appartient-elle ?", icone: "🏷️", couleur: "#007AFF" })}
    </div>`;
  ["nom", "structure", "classe"].forEach((mode) => $(`#st-${mode}`).addEventListener("click", () => {
    const f = $("#st-f").value;
    const liste = mols.filter((m) => !f || m.famille === f);
    if (liste.length < 4) return toast("Pas assez de molécules dans cette famille.");
    quizStructures(liste, mols, mode);
  }));
}

function quizStructures(liste, toutes, mode) {
  const questions = melanger(liste).slice(0, 10).map((bonne) => {
    const memeFamille = melanger(toutes.filter((m) => m !== bonne && m.famille === bonne.famille));
    const autres = melanger(toutes.filter((m) => m !== bonne && m.famille !== bonne.famille));
    const choix = melanger([bonne, ...[...memeFamille, ...autres].filter((m) => m.dci !== bonne.dci).slice(0, 3)]);
    const classes = melanger([bonne.classe, ...[...new Set(toutes.map((m) => m.classe))].filter((c) => c !== bonne.classe).sort(() => Math.random() - 0.5).slice(0, 3)]);
    return { bonne, choix, classes };
  });
  const couche = $("#couche");
  document.body.style.overflow = "hidden";
  let i = 0, justes = 0, rep = null;
  const fermer = () => { couche.innerHTML = ""; document.body.style.overflow = ""; rendre(); };
  const affiche = () => {
    if (i >= questions.length) {
      const record = Number(localStorage.getItem("structuresRecord") || 0);
      if (justes > record) localStorage.setItem("structuresRecord", justes);
      couche.innerHTML = `<div class="plein" style="--teinte:#5856D6"><div class="plein-entete"><button class="bouton discret" id="x">✕ Fermer</button><b>Structures chimiques</b></div>
        <div class="plein-corps resultat"><div class="score">${justes}/${questions.length}</div><h2>${justes > record ? "Nouveau record ! 🏆" : "Bien joué"}</h2>
        <div class="actions-serie" style="justify-content:center"><button class="bouton petit" id="encore" style="background:#5856D6">Rejouer</button><button class="bouton petit secondaire" id="x2">Terminer</button></div></div></div>`;
      $("#x").onclick = fermer; $("#x2").onclick = fermer;
      $("#encore").onclick = () => quizStructures(liste, toutes, mode);
      return;
    }
    const q = questions[i];
    const valide = rep !== null;
    const etatBouton = (ok, choisi) => (!valide ? "" : ok ? "juste" : choisi ? "faux" : "");
    let corps = "";
    if (mode === "structure") {
      corps = `<div class="enonce">${esc(q.bonne.dci)}</div><p class="petit-gris">${esc(q.bonne.classe)}</p>
        <div class="choix-images">${q.choix.map((m, k) => `<button data-k="${k}" class="${etatBouton(m === q.bonne, rep === k)}" ${valide ? "disabled" : ""}>${imgMol(m)}${valide ? `<small>${esc(m.dci)}</small>` : ""}</button>`).join("")}</div>`;
    } else {
      const opts = mode === "nom" ? q.choix.map((m) => m.dci) : q.classes;
      const bonneIdx = mode === "nom" ? q.choix.indexOf(q.bonne) : q.classes.indexOf(q.bonne.classe);
      corps = `<div class="carte mol-question">${imgMol(q.bonne, "grande")}</div>
        <div class="enonce">${mode === "nom" ? "Quelle est cette molécule ?" : "À quelle classe appartient cette molécule ?"}</div>
        <div class="choix">${opts.map((o, k) => `<button data-k="${k}" class="${etatBouton(k === bonneIdx, rep === k)}" ${valide ? "disabled" : ""}><span class="lettre">${"ABCD"[k]}</span><span>${esc(o)}</span></button>`).join("")}</div>`;
    }
    couche.innerHTML = `<div class="plein" style="--teinte:#5856D6">
      <div class="plein-entete"><button class="bouton discret" id="x">✕</button><div class="prog"><span style="width:${(i / questions.length) * 100}%"></span></div><b>${i + 1}/${questions.length}</b></div>
      <div class="plein-corps">${corps}
        ${valide ? `<div class="correction ${q.ok ? "ok" : "ko"}"><b>${q.ok ? "Bonne réponse ✓" : "Pas tout à fait"}</b>${esc(q.bonne.dci)} · ${esc(q.bonne.classe)} (${esc(q.bonne.famille)})</div>
          <div class="actions-serie"><button class="bouton" id="suivant" style="background:#5856D6">${i + 1 < questions.length ? "Question suivante" : "Voir mon score"}</button></div>` : ""}</div></div>`;
    $("#x").onclick = () => { if (confirm("Quitter le quiz ?")) fermer(); };
    couche.querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => {
      rep = Number(b.dataset.k);
      q.ok = mode === "structure" ? q.choix[rep] === q.bonne : mode === "nom" ? q.choix[rep] === q.bonne : q.classes[rep] === q.bonne.classe;
      if (q.ok) justes++;
      noterSemaine(q.ok);
      affiche();
    }));
    $("#suivant")?.addEventListener("click", () => { i++; rep = null; affiche(); });
  };
  affiche();
}

/* ---------------------------------------------------------------- Voies d'administration */
async function vueVoies(zone, route) {
  if (!estPremium()) { location.hash = "#/revision"; return paywall("Les voies d'administration"); }
  const voies = await donnees("voies");
  if (route[0] != null && voies[Number(route[0])]) {
    const v = voies[Number(route[0])];
    const c = couleurNommee(v.couleur);
    zone.innerHTML = `<a class="retour" href="#/revision/voies">‹ Voies d'administration</a>${entete("Voie d'administration", esc(v.nom), esc(v.description), c)}
      <div class="carte" style="margin-bottom:12px"><b>⏱️ Délai d'action :</b> ${esc(v.delai)}</div>
      <div class="grille-fiche">
        <div class="carte bloc-fiche"><h3>✅ Avantages</h3><ul>${v.avantages.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
        <div class="carte bloc-fiche alerte"><h3>⚠️ Inconvénients</h3><ul>${v.inconvenients.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
        <div class="carte bloc-fiche"><h3>💊 Exemples</h3><ul>${v.exemples.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
      </div>`;
    return;
  }
  const IC = { "pills.fill": "💊", "staroflife.fill": "✳️", "syringe.fill": "💉", "syringe": "💉", "cross.vial.fill": "🧪", "bandage.fill": "🩹", "lungs.fill": "🫁", "nose.fill": "👃", "eye.fill": "👁️", "ear.fill": "👂", "hand.raised.fill": "✋", "mouth.fill": "👄" };
  zone.innerHTML = `<a class="retour" href="#/revision">‹ Révision</a>${entete("Apprendre", "Voies d'administration", `${voies.length} voies : avantages, inconvénients, délai d'action, exemples.`, "#007AFF")}
    <div class="tuiles">${voies.map((v, i) => tuile({ href: `#/revision/voies/${i}`, titre: esc(v.nom), detail: `Délai : ${esc(v.delai)}`, icone: IC[v.icone] || "💊", couleur: couleurNommee(v.couleur) })).join("")}</div>`;
}
