/* PharmaKix web — leçons PharmaKix, fiches médicaments, mémos, schémas, glossaire, fiches conseil, calculatrice, notes */
"use strict";

/* ---------------------------------------------------------------- Petit moteur Markdown (contenu des leçons) */
function enLigne(t) {
  return esc(t)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])\*(?!\s)(.+?)\*(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>")
    .replace(/`(.+?)`/g, "<code>$1</code>");
}
function md(texte) {
  const lignes = String(texte || "").replace(/\r/g, "").split("\n");
  let html = "", liste = null, i = 0;
  const fermer = () => { if (liste) { html += `</${liste}>`; liste = null; } };
  while (i < lignes.length) {
    const l = lignes[i];
    const t = l.trim();
    if (!t) { fermer(); i++; continue; }
    if (t.startsWith("|")) {                                      // tableau
      fermer();
      const rangs = [];
      while (i < lignes.length && lignes[i].trim().startsWith("|")) { rangs.push(lignes[i].trim()); i++; }
      const cellules = (r) => r.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const corps = rangs.map(cellules).filter((r) => !r.every((c) => /^:?-{2,}:?$/.test(c)));
      const [tete, ...reste] = corps;
      html += `<div class="tableau-defile"><table class="md-table"><thead><tr>${tete.map((c) => `<th>${enLigne(c)}</th>`).join("")}</tr></thead><tbody>${reste.map((r) => `<tr>${r.map((c) => `<td>${enLigne(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
      continue;
    }
    const titre = t.match(/^(#{1,4})\s+(.*)$/);
    if (titre) { fermer(); const n = Math.min(titre[1].length + 2, 5); html += `<h${n} class="md-h">${enLigne(titre[2])}</h${n}>`; i++; continue; }
    const puce = t.match(/^[-*•]\s+(.*)$/);
    const num = t.match(/^\d+[.)]\s+(.*)$/);
    if (puce || num) {
      const type = puce ? "ul" : "ol";
      if (liste !== type) { fermer(); html += `<${type}>`; liste = type; }
      html += `<li>${enLigne((puce || num)[1])}</li>`; i++; continue;
    }
    if (t.startsWith(">")) { fermer(); html += `<blockquote>${enLigne(t.replace(/^>\s?/, ""))}</blockquote>`; i++; continue; }
    fermer();
    html += `<p>${enLigne(t)}</p>`;
    i++;
  }
  fermer();
  return html;
}

/* ---------------------------------------------------------------- Leçons PharmaKix */
const chargerMatieresLecons = () => contenu("matieres", tout("matieres", "id,nom,icone,couleur,ordre", "ordre"));
const chargerPathologies = () => contenu("pathologies", tout("pathologies", "id,matiere_id,nom,icone,description,duree_minutes,ordre", "ordre"));

async function vueLecons(zone, route) {
  const [matieres, paths] = await Promise.all([chargerMatieresLecons(), chargerPathologies()]);
  const finies = new Set(etat.progression.lecons_terminees);
  if (route[0] && route[1]) return vueLecon(zone, matieres.find((m) => m.id === route[0]), paths.filter((p) => p.matiere_id === route[0]), route[1]);
  if (route[0]) {
    const m = matieres.find((x) => x.id === route[0]);
    if (!m) { zone.innerHTML = '<div class="vide">Matière introuvable.</div>'; return; }
    const liste = paths.filter((p) => p.matiere_id === m.id).sort((a, b) => a.ordre - b.ordre);
    const c = couleurNommee(m.couleur);
    const nbFinies = liste.filter((p) => finies.has(p.id)).length;
    zone.innerHTML = `<a class="retour" href="#/cours/lecons">‹ Leçons</a>
      ${entete("Leçons PharmaKix", `${emoji(m.icone)} ${esc(m.nom)}`, `${liste.length} leçons · ${nbFinies} terminée${nbFinies > 1 ? "s" : ""}`, c)}
      <div class="barre-prog grande"><span style="width:${liste.length ? (nbFinies / liste.length) * 100 : 0}%;background:${c}"></span></div>
      ${!estPremium() && liste.length > 1 ? `<button class="bandeau-premium" id="bp">🔓 <span><b>1re leçon offerte</b><small>Débloque les ${liste.length - 1} autres avec Premium</small></span></button>` : ""}
      <div class="carte sans-pad liste-cours" style="margin-top:14px">${liste.map((p, i) => {
        const libre = estPremium() || i === 0;
        return `<a href="${libre ? `#/cours/lecons/${encodeURIComponent(m.id)}/${encodeURIComponent(p.id)}` : "#"}" data-verrou="${libre ? "" : "1"}">
          <span class="num" style="background:${finies.has(p.id) ? "#34C759" : c}">${finies.has(p.id) ? "✓" : emoji(p.icone)}</span>
          <span style="flex:1;min-width:0"><div class="t">${esc(p.nom)}</div><div class="s">${esc(p.description || "")}</div></span>
          <span class="s">${p.duree_minutes} min</span>${cadenas(libre)}</a>`;
      }).join("")}</div>`;
    zone.querySelectorAll('[data-verrou="1"]').forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); paywall("Cette leçon"); }));
    $("#bp")?.addEventListener("click", () => paywall("Les leçons PharmaKix"));
    return;
  }
  zone.innerHTML = `${entete("Cours", "Mes cours")}
    <div class="segments"><a href="#/cours">🎓 Cours de fac</a><a class="actif" href="#/cours/lecons">📖 Leçons PharmaKix</a></div>
    <p class="gris" style="margin-top:0">Des leçons courtes par pathologie, avec un quiz à la fin. ${paths.length} leçons dans ${matieres.length} matières.</p>
    <div class="grille">${matieres.map((m) => {
      const liste = paths.filter((p) => p.matiere_id === m.id);
      const n = liste.filter((p) => finies.has(p.id)).length;
      const c = couleurNommee(m.couleur);
      return `<a class="carte" href="#/cours/lecons/${encodeURIComponent(m.id)}"><div class="ligne">
        <div class="icone-matiere emoji" style="background:color-mix(in srgb, ${c} 16%, transparent)">${emoji(m.icone)}</div>
        <div><h3>${esc(m.nom)}</h3><p>${liste.length} leçons · ${n} terminée${n > 1 ? "s" : ""}</p></div></div>
        <div class="barre-prog"><span style="width:${liste.length ? (n / liste.length) * 100 : 0}%;background:${c}"></span></div></a>`;
    }).join("")}</div>`;
}

async function vueLecon(zone, matiere, liste, id) {
  const p = liste.find((x) => x.id === id);
  if (!matiere || !p) { zone.innerHTML = '<div class="vide">Leçon introuvable.</div>'; return; }
  liste.sort((a, b) => a.ordre - b.ordre);
  if (!estPremium() && liste.indexOf(p) > 0) { location.hash = `#/cours/lecons/${encodeURIComponent(matiere.id)}`; paywall("Cette leçon"); return; }
  const c = couleurNommee(matiere.couleur);
  zone.innerHTML = `<a class="retour" href="#/cours/lecons/${encodeURIComponent(matiere.id)}">‹ ${esc(matiere.nom)}</a><div class="vide">Chargement de la leçon…</div>`;
  const [sec, qs] = await Promise.all([
    sb.from("sections_lecon").select("titre,icone,contenu,ordre").eq("pathologie_id", id).order("ordre"),
    sb.from("questions_lecon").select("id,question,reponses,bonne_reponse,bonnes_reponses,explication,ordre,section").eq("pathologie_id", id).order("ordre")
  ]);
  const sections = sec.data || [];
  const questions = (qs.data || []).map((q) => {
    const bonnes = q.bonnes_reponses?.length ? q.bonnes_reponses : [q.bonne_reponse];
    return { id: q.id, enonce: q.question, reponses: q.reponses, bonnes, type: bonnes.length > 1 ? "qrm" : "qcm", explication: q.explication || "",
      cours: p.nom, cle: `${p.id}|${q.question}`, pathologie_id: p.id };
  });
  localStorage.setItem("derniereLecon", JSON.stringify({ id: p.id, matiere: matiere.id, nom: p.nom }));
  const finie = etat.progression.lecons_terminees.includes(p.id);
  const idx = liste.indexOf(p);
  const suivante = liste[idx + 1];
  zone.innerHTML = `<a class="retour" href="#/cours/lecons/${encodeURIComponent(matiere.id)}">‹ ${esc(matiere.nom)}</a>
    <div class="lecon-tete" style="--c:${c}"><span class="lecon-emoji">${emoji(p.icone)}</span><div>
      <div class="sur" style="color:${c}">${esc(matiere.nom)} · leçon ${idx + 1}/${liste.length} · ${p.duree_minutes} min</div>
      <h1>${esc(p.nom)}</h1>${p.description ? `<p class="gris">${esc(p.description)}</p>` : ""}</div></div>
    <nav class="sommaire">${sections.map((s, i) => `<a href="#" data-sec="${i}">${emoji(s.icone, "•")} ${esc(s.titre)}</a>`).join("")}</nav>
    <div class="lecon-corps">${sections.map((s, i) => {
      const nbq = questions.filter((q, k) => (qs.data[k].section ?? -1) === i).length;
      return `<section class="carte section-lecon" id="sec-${i}" style="--c:${c}"><h2><span>${emoji(s.icone, "📘")}</span>${esc(s.titre)}</h2><div class="md">${md(s.contenu)}</div>
        ${nbq ? `<button class="lien-bouton verif" data-verif="${i}">✓ Vérifier mes acquis (${nbq} question${nbq > 1 ? "s" : ""})</button>` : ""}</section>`;
    }).join("")}</div>
    <div class="carte fin-lecon" style="--c:${c}">
      <h3>Tu as fini de lire ?</h3><p class="gris">${questions.length} questions pour vérifier que tout est acquis.</p>
      <div class="actions-serie">${questions.length ? `<button class="bouton" id="quiz-lecon" style="background:${c}">Faire le quiz de la leçon</button>` : ""}
        <button class="bouton secondaire" id="finie">${finie ? "✓ Leçon terminée" : "Marquer comme terminée"}</button></div>
      ${suivante ? `<a class="lien-fleche" href="#/cours/lecons/${encodeURIComponent(matiere.id)}/${encodeURIComponent(suivante.id)}">Leçon suivante : ${esc(suivante.nom)} ›</a>` : ""}
    </div>
    <div class="carte notes-lecon"><h3>📝 Mes notes</h3>
      <textarea id="note" placeholder="Tes notes personnelles sur cette leçon (enregistrées automatiquement, aussi sur l'appli)">${esc(etat.notes[p.id] || "")}</textarea>
      <small class="petit-gris" id="note-etat"></small></div>`;
  zone.querySelectorAll("[data-sec]").forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    $(`#sec-${a.dataset.sec}`).scrollIntoView({ behavior: "smooth", block: "start" });
  }));
  const enregistrerStat = (q, juste) => noterLecon(q, juste);
  zone.querySelectorAll("[data-verif]").forEach((b) => b.addEventListener("click", () => {
    const n = Number(b.dataset.verif);
    const liste = questions.filter((q, k) => (qs.data[k].section ?? -1) === n);
    lancerSerie({ titre: sections[n].titre, questions: liste, couleur: c, onReponse: enregistrerStat, nomCours: p.nom });
  }));
  $("#quiz-lecon")?.addEventListener("click", () => lancerSerie({
    titre: p.nom, questions, couleur: c, onReponse: enregistrerStat, nomCours: p.nom,
    fin: (j, t) => { if (j / t >= 0.6 && !etat.progression.lecons_terminees.includes(p.id)) { basculerDansListe("lecons_terminees", p.id); toast("Leçon terminée ✓"); } }
  }));
  $("#finie").addEventListener("click", () => {
    const ok = basculerDansListe("lecons_terminees", p.id);
    $("#finie").textContent = ok ? "✓ Leçon terminée" : "Marquer comme terminée";
    toast(ok ? "Leçon terminée ✓" : "Leçon remise à faire");
  });
  let minuterie;
  $("#note").addEventListener("input", (e) => {
    clearTimeout(minuterie);
    $("#note-etat").textContent = "…";
    minuterie = setTimeout(async () => {
      const texte = e.target.value.slice(0, 5000);
      etat.notes[p.id] = texte;
      const r = texte.trim()
        ? await sb.from("notes_lecon").upsert({ user_id: etat.session.user.id, lecon: p.id, texte, maj: new Date().toISOString() }, { onConflict: "user_id,lecon" })
        : await sb.from("notes_lecon").delete().eq("lecon", p.id);
      $("#note-etat").textContent = r.error ? "Enregistrement impossible" : "Enregistré ✓";
    }, 900);
  });
}

/* Statistiques des questions de leçon (table stats_questions, partagée avec l'appli) */
let statsLecon = null;
async function noterLecon(q, juste) {
  if (!statsLecon) {
    const { data } = await sb.from("stats_questions").select("cle,tentatives,reussites");
    statsLecon = {};
    (data || []).forEach((s) => (statsLecon[s.cle] = s));
  }
  const s = statsLecon[q.cle] || { cle: q.cle, tentatives: 0, reussites: 0 };
  s.tentatives += 1;
  if (juste) s.reussites += 1;
  statsLecon[q.cle] = s;
  sb.from("stats_questions").upsert({ user_id: etat.session.user.id, cle: q.cle, pathologie_id: q.pathologie_id, question: q.enonce,
    tentatives: s.tentatives, reussites: s.reussites, derniere_correcte: juste, maj: new Date().toISOString() }, { onConflict: "user_id,cle" }).then(() => {});
}

/* ---------------------------------------------------------------- Fiches médicaments */
const chargerMedicaments = () => contenu("medicaments", tout("medicaments", "*", "nom"));
/* Identifiant utilisé par l'appli dans la progression (famille|nom) */
const cleMed = (m) => `${m.famille}|${m.nom}`;

async function vueMedicaments(zone, route) {
  const meds = await chargerMedicaments();
  const libre = (m) => estPremium() || meds.indexOf(m) < 3;
  if (route[0]) {
    const m = meds.find((x) => x.id === route[0]);
    if (!m) { zone.innerHTML = '<div class="vide">Fiche introuvable.</div>'; return; }
    if (!libre(m) && !estMedicamentDuJour(meds, m)) { location.hash = "#/revision/medicaments"; paywall("Cette fiche"); return; }
    return ficheMedicament(zone, m);
  }
  const familles = [...new Set(meds.map((m) => m.famille).filter(Boolean))].sort();
  const p = new URLSearchParams(location.hash.split("?")[1] || "");
  const filtre = p.get("f") || "";
  const appris = new Set(etat.progression.fiches_apprises);
  zone.innerHTML = `<a class="retour" href="#/revision">‹ Révision</a>${entete("Apprendre", "Fiches médicaments", `${meds.length} médicaments : mécanismes, posologies, effets indésirables, interactions.`)}
    <div class="champ recherche-locale"><input id="rech-med" type="search" placeholder="Rechercher un médicament, un nom commercial, une classe…"></div>
    <div class="puces defile"><button class="puce ${!filtre ? "actif" : ""}" data-f="">Toutes</button>${familles.map((f) => `<button class="puce ${filtre === f ? "actif" : ""}" data-f="${esc(f)}">${esc(f)}</button>`).join("")}</div>
    ${!estPremium() ? `<button class="bandeau-premium" id="bp">🔓 <span><b>3 fiches offertes</b><small>Les ${meds.length - 3} autres avec Premium</small></span></button>` : ""}
    <div class="carte sans-pad liste-cours" id="liste-med"></div>`;
  const afficher = () => {
    const q = $("#rech-med").value.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    const n = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    const liste = meds.filter((m) => (!filtre || m.famille === filtre) && (!q || n(m.nom).includes(q) || n(m.classe).includes(q) || (m.noms_commerciaux || []).some((x) => n(x).includes(q))));
    $("#liste-med").innerHTML = liste.slice(0, 200).map((m) => `<a href="#/revision/medicaments/${encodeURIComponent(m.id)}" data-verrou="${libre(m) ? "" : "1"}">
      <span class="num" style="background:${appris.has(cleMed(m)) ? "#34C759" : "#0D7340"}">${appris.has(cleMed(m)) ? "✓" : esc(m.nom[0])}</span>
      <span style="flex:1;min-width:0"><div class="t">${esc(m.nom)}</div><div class="s">${esc(m.classe)}${m.noms_commerciaux?.length ? " · " + esc(m.noms_commerciaux.slice(0, 3).join(", ")) : ""}</div></span>${cadenas(libre(m))}</a>`).join("")
      || '<div class="vide">Aucun médicament trouvé.</div>';
    $("#liste-med").querySelectorAll('[data-verrou="1"]').forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); paywall("Cette fiche"); }));
  };
  $("#rech-med").addEventListener("input", afficher);
  zone.querySelectorAll("[data-f]").forEach((b) => b.addEventListener("click", () => { location.hash = "#/revision/medicaments" + (b.dataset.f ? "?f=" + encodeURIComponent(b.dataset.f) : ""); }));
  $("#bp")?.addEventListener("click", () => paywall("Les fiches médicaments"));
  afficher();
}
function estMedicamentDuJour(meds, m) {
  const d = new Date();
  return meds[(d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()) % meds.length] === m;
}
function ficheMedicament(zone, m) {
  const difficile = etat.progression.medicaments_difficiles.includes(cleMed(m));
  const appris = etat.progression.fiches_apprises.includes(cleMed(m));
  const bloc = (ic, titre, texte, cls = "") => (texte ? `<div class="carte bloc-fiche ${cls}"><h3>${ic} ${titre}</h3><div class="md">${md(texte)}</div></div>` : "");
  zone.innerHTML = `<a class="retour" href="#/revision/medicaments">‹ Fiches médicaments</a>
    <div class="fiche-tete"><span class="lecon-emoji">💊</span><div><div class="sur">${esc(m.famille || "")}</div><h1>${esc(m.nom)}</h1>
      <p class="gris">${esc(m.classe)}</p>${m.noms_commerciaux?.length ? `<div class="puces petites">${m.noms_commerciaux.map((n) => `<span class="puce">${esc(n)}</span>`).join("")}</div>` : ""}</div></div>
    <div class="actions-serie" style="margin:0 0 16px">
      <button class="bouton petit ${appris ? "" : "secondaire"}" id="b-appris">${appris ? "✓ Je la connais" : "Je la connais"}</button>
      <button class="bouton petit ${difficile ? "orange" : "secondaire"}" id="b-diff">${difficile ? "🔖 Dans ma liste à réviser" : "🔖 À réviser"}</button></div>
    <div class="grille-fiche">
      ${bloc("🎯", "Indication", m.indication)}
      ${bloc("⚙️", "Mécanisme d'action", m.mecanisme)}
      ${bloc("💊", "Posologie", m.posologie)}
      ${bloc("⚠️", "Effets indésirables", m.effet_indesirable, "alerte")}
      ${bloc("⛔", "Contre-indications", m.contre_indications, "alerte")}
      ${bloc("🔀", "Interactions", m.interactions)}
    </div>${m.source ? `<p class="petit-gris">Source : ${esc(m.source)}</p>` : ""}`;
  $("#b-appris").addEventListener("click", () => { basculerDansListe("fiches_apprises", cleMed(m)); ficheMedicament(zone, m); });
  $("#b-diff").addEventListener("click", () => {
    if (!estPremium()) return paywall("La liste à réviser");
    basculerDansListe("medicaments_difficiles", cleMed(m)); ficheMedicament(zone, m);
  });
}
async function vueDifficiles(zone) {
  if (!estPremium()) { location.hash = "#/revision"; return paywall("La liste à réviser"); }
  const meds = await chargerMedicaments();
  const liste = meds.filter((m) => etat.progression.medicaments_difficiles.includes(cleMed(m)));
  zone.innerHTML = `<a class="retour" href="#/revision">‹ Révision</a>${entete("Aujourd'hui", "Liste à réviser", "Les médicaments que tu as marqués comme difficiles.", "#FF9500")}
    ${liste.length ? `<div class="carte sans-pad liste-cours">${liste.map((m) => `<a href="#/revision/medicaments/${encodeURIComponent(m.id)}"><span class="num" style="background:#FF9500">🔖</span><span><div class="t">${esc(m.nom)}</div><div class="s">${esc(m.classe)}</div></span></a>`).join("")}</div>`
      : '<div class="carte vide">Ta liste est vide. Sur une fiche médicament, touche « À réviser » pour l\'ajouter ici.</div>'}`;
}

/* ---------------------------------------------------------------- Mémos */
async function vueMemos(zone) {
  const memos = await contenu("memos", tout("memos", "*", "ordre"));
  const parMatiere = {};
  memos.forEach((m) => (parMatiere[m.matiere] ||= []).push(m));
  zone.innerHTML = `<a class="retour" href="#/revision">‹ Révision</a>${entete("Apprendre", "Mémos", "Des moyens mnémotechniques pour retenir l'essentiel.", "#AF52DE")}
    ${Object.entries(parMatiere).map(([mat, l]) => `${titreSection(esc(mat), "🧠", "#AF52DE")}<div class="grille">${l.map((m) => `
      <div class="carte memo"><small class="gris">${esc(m.titre)}</small><div class="astuce">${esc(m.astuce)}</div><p>${esc(m.explication)}</p></div>`).join("")}</div>`).join("")}`;
}

/* ---------------------------------------------------------------- Schémas et tableaux */
async function vueSchemas(zone, route) {
  const schemas = await contenu("schemas", tout("schemas", "*", "ordre"));
  if (route[0]) {
    const s = schemas.find((x) => String(x.id) === route[0]);
    if (!s) { zone.innerHTML = '<div class="vide">Schéma introuvable.</div>'; return; }
    const c = s.contenu || {};
    zone.innerHTML = `<a class="retour" href="#/revision/schemas">‹ Schémas et tableaux</a>${entete(esc(s.matiere), esc(s.titre), esc(s.description || ""), "#30B0C7")}
      ${s.type === "etapes" ? `<ol class="frise">${(c.etapes || []).map((e, i) => `<li><span class="frise-num">${i + 1}</span><div class="carte"><h3>${esc(e.titre)}</h3><p>${esc(e.detail || "")}</p>
          ${e.cible ? `<div class="cible">💊 ${esc(e.cible)}</div>` : ""}</div></li>`).join("")}</ol>`
        : `<div class="carte sans-pad tableau-defile"><table class="md-table">${c.colonnes ? `<thead><tr>${c.colonnes.map((x) => `<th>${esc(x)}</th>`).join("")}</tr></thead>` : ""}
          <tbody>${(c.lignes || []).map((l) => `<tr>${l.map((x, k) => `<td>${k === 0 ? `<b>${esc(x)}</b>` : esc(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`}`;
    return;
  }
  zone.innerHTML = `<a class="retour" href="#/revision">‹ Révision</a>${entete("Apprendre", "Schémas et tableaux", "Les mécanismes et les comparatifs en un coup d'œil.", "#30B0C7")}
    <div class="tuiles">${schemas.map((s) => tuile({ href: `#/revision/schemas/${s.id}`, titre: esc(s.titre), detail: `${esc(s.matiere)} · ${s.type === "etapes" ? "Étapes" : "Tableau"}`, icone: s.type === "etapes" ? "🔗" : "📊", couleur: "#30B0C7" })).join("")}</div>`;
}

/* ---------------------------------------------------------------- Glossaire */
async function vueGlossaire(zone) {
  if (!estPremium()) { location.hash = "#/revision"; return paywall("Le glossaire"); }
  const glo = await contenu("glossaire", tout("glossaire", "terme,definition,categorie", "terme"));
  const q0 = new URLSearchParams(location.hash.split("?")[1] || "").get("q") || "";
  zone.innerHTML = `<a class="retour" href="#/revision">‹ Révision</a>${entete("Apprendre", "Glossaire", `${glo.length} termes et abréviations.`, "#007AFF")}
    <div class="champ recherche-locale"><input id="rech-glo" type="search" placeholder="Rechercher un terme…" value="${esc(q0)}"></div><div class="grille" id="liste-glo"></div>`;
  const afficher = () => {
    const q = $("#rech-glo").value.toLowerCase();
    $("#liste-glo").innerHTML = glo.filter((g) => !q || g.terme.toLowerCase().includes(q) || g.definition.toLowerCase().includes(q))
      .map((g) => `<div class="carte"><span class="etiquette">${esc(g.categorie || "")}</span><h3 style="margin-top:6px">${esc(g.terme)}</h3><p>${esc(g.definition)}</p></div>`).join("") || '<div class="vide">Aucun terme trouvé.</div>';
  };
  $("#rech-glo").addEventListener("input", afficher);
  afficher();
}

/* ---------------------------------------------------------------- Fiches conseil, plantes, vaccins */
const TYPES_FICHES = { conseil: ["Conseil au comptoir", "💬", "#30B0C7"], plante: ["Phytothérapie", "🌿", "#34C759"], vaccin: ["Vaccination", "💉", "#007AFF"] };
async function vueFichesPratiques(zone, route) {
  const fiches = await contenu("fiches", tout("fiches_pratiques", "*", "ordre"));
  if (route[0]) {
    const f = fiches.find((x) => x.id === route[0]);
    if (!f) { zone.innerHTML = '<div class="vide">Fiche introuvable.</div>'; return; }
    if (!f.gratuit && !estPremium()) { location.hash = "#/revision/fiches"; return paywall("Cette fiche"); }
    const [nomType, ic, c] = TYPES_FICHES[f.type] || ["Fiche", "📄", "#0D7340"];
    const k = f.contenu || {};
    zone.innerHTML = `<a class="retour" href="#/revision/fiches">‹ Fiches conseil</a>${entete(`${ic} ${nomType} · ${esc(f.categorie)}`, esc(f.titre), esc(f.sous_titre || ""), c)}
      <div class="grille-fiche">${(k.sections || []).map((s) => `<div class="carte bloc-fiche"><h3>${emoji(s.icone, "•")} ${esc(s.titre)}</h3><ul>${(s.points || []).map((p) => `<li>${enLigne(p)}</li>`).join("")}</ul></div>`).join("")}</div>
      ${k.alerte ? `<div class="carte alerte-rouge"><h3>🚨 ${esc(k.alerte.titre)}</h3><ul>${k.alerte.points.map((p) => `<li>${enLigne(p)}</li>`).join("")}</ul></div>` : ""}
      ${k.cas_lie ? `<a class="lien-fleche" href="#/quiz/cas/comptoir/${encodeURIComponent(k.cas_lie)}">S'entraîner sur un cas pratique lié ›</a>` : ""}
      ${k.source ? `<p class="petit-gris">Source : ${esc(k.source)}</p>` : ""}`;
    return;
  }
  zone.innerHTML = `<a class="retour" href="#/revision">‹ Révision</a>${entete("Apprendre", "Fiches conseil", "Ce qu'il faut demander, conseiller et quand orienter.", "#34C759")}
    ${Object.entries(TYPES_FICHES).map(([t, [nom, ic, c]]) => {
      const liste = fiches.filter((f) => f.type === t);
      if (!liste.length) return "";
      return `${titreSection(nom, ic, c)}<div class="tuiles">${liste.map((f) => tuile({ href: `#/revision/fiches/${encodeURIComponent(f.id)}`, titre: esc(f.titre), detail: esc(f.categorie), icone: ic, couleur: c, libre: f.gratuit || estPremium() })).join("")}</div>`;
    }).join("")}`;
  zone.querySelectorAll(".tuile").forEach((a) => {
    if (a.querySelector(".cadenas")) a.addEventListener("click", (e) => { e.preventDefault(); paywall("Cette fiche"); });
  });
}

/* ---------------------------------------------------------------- Calculatrice de doses */
function vueCalculatrice(zone) {
  if (!estPremium()) { location.hash = "#/revision"; return paywall("La calculatrice de doses"); }
  zone.innerHTML = `<a class="retour" href="#/revision">‹ Révision</a>${entete("Outils", "Calculatrice de doses", "Toujours vérifier le résultat avec le RCP du médicament.", "#FF9500")}
    <div class="grille calc">
      <div class="carte"><h3>⚖️ Dose selon le poids</h3>
        <div class="champ"><label>Poids (kg)</label><input type="number" id="c-poids" min="0" step="0.1"></div>
        <div class="champ"><label>Posologie (mg/kg/jour)</label><input type="number" id="c-mgkg" min="0" step="0.1"></div>
        <div class="champ"><label>Nombre de prises par jour</label><input type="number" id="c-prises" min="1" value="4"></div>
        <div class="resultat-calc" id="r-dose">—</div></div>
      <div class="carte"><h3>🫘 Clairance (Cockcroft-Gault)</h3>
        <div class="champ"><label>Âge (ans)</label><input type="number" id="c-age"></div>
        <div class="champ"><label>Poids (kg)</label><input type="number" id="c-poids2" step="0.1"></div>
        <div class="champ"><label>Créatinine (µmol/L)</label><input type="number" id="c-creat"></div>
        <div class="champ"><label>Sexe</label><select id="c-sexe"><option value="h">Homme</option><option value="f">Femme</option></select></div>
        <div class="resultat-calc" id="r-cl">—</div></div>
      <div class="carte"><h3>💧 Débit de perfusion</h3>
        <div class="champ"><label>Volume (mL)</label><input type="number" id="c-vol"></div>
        <div class="champ"><label>Durée (heures)</label><input type="number" id="c-duree" step="0.25"></div>
        <div class="champ"><label>Perfuseur</label><select id="c-gouttes"><option value="20">Standard (20 gouttes/mL)</option><option value="60">Pédiatrique (60 gouttes/mL)</option></select></div>
        <div class="resultat-calc" id="r-debit">—</div></div>
      <div class="carte"><h3>📐 Surface corporelle (Mosteller)</h3>
        <div class="champ"><label>Taille (cm)</label><input type="number" id="c-taille"></div>
        <div class="champ"><label>Poids (kg)</label><input type="number" id="c-poids3" step="0.1"></div>
        <div class="resultat-calc" id="r-sc">—</div></div>
    </div>`;
  const v = (id) => parseFloat($(id).value.replace(",", "."));
  const f = (x, d = 1) => x.toLocaleString("fr-FR", { maximumFractionDigits: d });
  const calc = () => {
    const [p, mk, n] = [v("#c-poids"), v("#c-mgkg"), v("#c-prises")];
    $("#r-dose").innerHTML = p > 0 && mk > 0 && n > 0 ? `<b>${f(p * mk)} mg/jour</b><span>soit ${f((p * mk) / n)} mg par prise (${n} prises)</span>` : "—";
    const [a, p2, cr] = [v("#c-age"), v("#c-poids2"), v("#c-creat")];
    if (a > 0 && p2 > 0 && cr > 0) {
      const cl = ((140 - a) * p2 * ($("#c-sexe").value === "h" ? 1.23 : 1.04)) / cr;
      const stade = cl >= 90 ? "fonction normale" : cl >= 60 ? "insuffisance légère" : cl >= 30 ? "insuffisance modérée" : cl >= 15 ? "insuffisance sévère" : "insuffisance terminale";
      $("#r-cl").innerHTML = `<b>${f(cl, 0)} mL/min</b><span>${stade}</span>`;
    } else $("#r-cl").textContent = "—";
    const [vol, d, g] = [v("#c-vol"), v("#c-duree"), v("#c-gouttes")];
    $("#r-debit").innerHTML = vol > 0 && d > 0 ? `<b>${f(vol / d)} mL/h</b><span>soit ${f((vol * g) / (d * 60), 0)} gouttes/min</span>` : "—";
    const [t, p3] = [v("#c-taille"), v("#c-poids3")];
    $("#r-sc").innerHTML = t > 0 && p3 > 0 ? `<b>${f(Math.sqrt((t * p3) / 3600), 2)} m²</b><span>formule de Mosteller</span>` : "—";
  };
  zone.querySelectorAll("input, select").forEach((x) => x.addEventListener("input", calc));
}

/* ---------------------------------------------------------------- Mes notes */
async function vueNotes(zone) {
  const paths = await chargerPathologies().catch(() => []);
  const notes = Object.entries(etat.notes).filter(([, t]) => t && t.trim());
  zone.innerHTML = `<a class="retour" href="#/revision">‹ Révision</a>${entete("Outils", "Mes notes", "Tes notes personnelles, synchronisées avec l'appli.", "#FF9500")}
    ${notes.length ? `<div class="grille">${notes.map(([id, t]) => {
      const p = paths.find((x) => x.id === id);
      return `<a class="carte" href="#/cours/lecons/${encodeURIComponent(p?.matiere_id || "")}/${encodeURIComponent(id)}"><h3>${esc(p?.nom || id)}</h3><p class="note-apercu">${esc(t)}</p></a>`;
    }).join("")}</div>` : '<div class="carte vide">Aucune note pour l\'instant. Ouvre une leçon et écris dans « Mes notes » en bas de page.</div>'}`;
}
