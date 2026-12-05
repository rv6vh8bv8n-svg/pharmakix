/* PharmaKix — Bibliothèque d'infectiologie
   Fiches rédigées à partir du cours PharmaKix (données dans app/infectio/), entraînement relié aux questions
   des UE Infectiologie, mode « Qui suis-je ? », comparatifs. Favoris, récents et statistiques : gardés sur l'appareil. */

const INF = { index: null, comp: null, fiches: {}, filtre: { cat: "", annee: 0, fav: false, q: "" } };
const infLire = (cle, def) => { try { const v = JSON.parse(localStorage.getItem(cle)); return v ?? def; } catch (e) { return def; } };
const infEcrire = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch (e) { /* stockage plein ou bloqué : tant pis */ } };
const infNorm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

async function infCharger() {
  if (!INF.index) {
    const [i, c] = await Promise.all([fetch("infectio/index.json").then((r) => r.json()), fetch("infectio/comparatifs.json").then((r) => r.json())]);
    INF.index = i; INF.comp = c;
  }
  return INF.index;
}
async function infFiche(id) {
  if (!INF.fiches[id]) INF.fiches[id] = await fetch(`infectio/fiches/${encodeURIComponent(id)}.json`).then((r) => { if (!r.ok) throw new Error("fiche"); return r.json(); });
  return INF.fiches[id];
}
const infCat = (id) => INF.index.categories.find((c) => c.id === id) || { nom: id, icone: "🔬", couleur: "#0D7340" };
const infNom = (a) => (a.cat === "virus" ? esc(a.nom) : `<i>${esc(a.nom)}</i>`);
const infLibre = (a) => estPremium() || a.gratuit;
const infFavoris = () => infLire("infFavoris", []);
const infRecents = () => infLire("infRecents", []);
const infStats = () => infLire("infStats", {});
function infBasculerFavori(id) {
  const f = new Set(infFavoris());
  f.has(id) ? f.delete(id) : f.add(id);
  infEcrire("infFavoris", [...f]);
  return f.has(id);
}
function infMemoriserRecent(id) {
  infEcrire("infRecents", [id, ...infRecents().filter((x) => x !== id)].slice(0, 8));
}
// Enregistre une réponse : vraies questions → suivi habituel (erreurs, révisions espacées) ; questions « Qui suis-je ? » → statistiques seulement
function infReponse(fid) {
  return (q, juste, pts) => {
    const reelle = q.cle && !String(q.cle).startsWith("inf|");
    if (reelle) noter(q, juste, pts);
    const tout = infStats();
    const s = (tout[fid] ||= { ok: 0, ko: 0, vus: [] });
    juste ? s.ok++ : s.ko++;
    if (reelle && !s.vus.includes(q.cle)) s.vus.push(q.cle);
    s.t = Date.now();
    infEcrire("infStats", tout);
  };
}
const infPct = (s) => (s && s.ok + s.ko ? Math.round((s.ok / (s.ok + s.ko)) * 100) : null);

/* ---------------------------------------------------------------- Aiguillage */
async function vueInfectio(zone, route) {
  await infCharger();
  const [a, b] = route;
  if (!a) return infListe(zone);
  if (a === "comparer") return infComparatifs(zone, b);
  if (a === "quisuisje") return infQuiSuisJe(zone);
  if (a === "erreurs") return infErreurs(zone);
  const ag = INF.index.agents.find((x) => x.id === a);
  if (!ag) { zone.innerHTML = '<a class="retour" href="#/revision/infectio">‹ Infectiologie</a><div class="vide">Fiche introuvable.</div>'; return; }
  if (!infLibre(ag)) { location.hash = "#/revision/infectio"; paywall("Cette fiche d'infectiologie"); return; }
  return infFicheVue(zone, ag.id);
}

/* ---------------------------------------------------------------- Liste */
function infListe(zone) {
  const idx = INF.index;
  const stats = infStats();
  const nbErr = infErreursCles().length;
  zone.innerHTML = `<a class="retour" href="#/revision">‹ Révision</a>${entete("Apprendre", "Infectiologie", `${idx.agents.length} fiches : bactéries, virus, parasites, champignons. Chaque fiche renvoie vers des questions d'entraînement.`, "#D9404D")}
    <div class="champ recherche-locale"><input id="inf-rech" type="search" placeholder="Rechercher un agent, une maladie, un synonyme (SARM, BK, paludisme…)" value="${esc(INF.filtre.q)}"></div>
    <div class="puces defile" id="inf-cats"></div>
    <div class="puces defile" id="inf-filtres"></div>
    <div class="tuiles" style="margin:14px 0">
      ${tuile({ href: "#/revision/infectio/quisuisje", titre: "Qui suis-je ?", detail: "Retrouve l'agent d'après ses indices", icone: "🕵️", couleur: "#D9404D" })}
      ${tuile({ href: "#/revision/infectio/comparer", titre: "Comparatifs", detail: `${INF.comp.length} tableaux pour différencier`, icone: "⚖️", couleur: "#0D7340" })}
      ${tuile({ href: "#/revision/infectio/erreurs", titre: "Mes erreurs infectio", detail: nbErr ? `${nbErr} à reprendre` : "Rien à reprendre", icone: "↩︎", couleur: "#FF3B30" })}
    </div>
    <div id="inf-recents"></div>
    <div id="inf-liste"></div>
    <p class="petit-gris" style="margin-top:18px">Bibliothèque en construction : seules les informations présentes dans les cours PharmaKix sont reprises. Quand une donnée manque ou doit être vérifiée, la fiche le dit. Prions et agents émergents : à venir.</p>`;
  const f = INF.filtre;
  const puces = () => {
    const nb = (c) => idx.agents.filter((x) => x.cat === c).length;
    $("#inf-cats").innerHTML = `<button class="puce ${!f.cat ? "actif" : ""}" data-c="">Tous (${idx.agents.length})</button>` +
      idx.categories.map((c) => `<button class="puce ${f.cat === c.id ? "actif" : ""}" data-c="${c.id}">${c.icone} ${c.nom} (${nb(c.id)})</button>`).join("");
    $("#inf-filtres").innerHTML = [[0, "Toutes années"], [3, "3e année"], [4, "4e année"]].map(([a, t]) => `<button class="puce ${f.annee === a && !f.fav ? "actif" : ""}" data-a="${a}">${t}</button>`).join("") +
      `<button class="puce ${f.fav ? "actif" : ""}" data-fav="1">⭐ Favoris (${infFavoris().length})</button>`;
    zone.querySelectorAll("[data-c]").forEach((b) => b.addEventListener("click", () => { f.cat = b.dataset.c; puces(); afficher(); }));
    zone.querySelectorAll("[data-a]").forEach((b) => b.addEventListener("click", () => { f.annee = Number(b.dataset.a); f.fav = false; puces(); afficher(); }));
    zone.querySelector("[data-fav]").addEventListener("click", () => { f.fav = !f.fav; puces(); afficher(); });
  };
  const ligne = (a) => {
    const c = infCat(a.cat);
    const p = infPct(stats[a.id]);
    return `<a href="#/revision/infectio/${encodeURIComponent(a.id)}" data-lib="${infLibre(a) ? "" : "1"}">
      <span class="num" style="background:${c.couleur}">${c.icone}</span>
      <span style="flex:1;min-width:0"><div class="t">${infNom(a)}${a.partielle ? ' <span class="petit-gris">· fiche partielle</span>' : ""}</div><div class="s">${esc(a.sous)} · ${a.annees.map((x) => x + "e").join(" et ")} année${p !== null ? ` · ${p} % de réussite` : ""}</div></span>
      ${infFavoris().includes(a.id) ? '<span title="Favori">⭐</span>' : ""}${cadenas(infLibre(a))}</a>`;
  };
  const afficher = () => {
    const q = infNorm($("#inf-rech").value.trim());
    f.q = $("#inf-rech").value;
    const favs = new Set(infFavoris());
    const liste = idx.agents.filter((a) => (!f.cat || a.cat === f.cat) && (!f.annee || a.annees.includes(f.annee)) && (!f.fav || favs.has(a.id)) &&
      (!q || [a.nom, ...a.alias, a.famille, a.genre, a.sous, a.maladies, a.resume].some((t) => infNorm(t).includes(q))));
    const rec = infRecents().map((id) => idx.agents.find((a) => a.id === id)).filter(Boolean).slice(0, 5);
    $("#inf-recents").innerHTML = !q && !f.cat && !f.fav && !f.annee && rec.length
      ? `${titreSection("Consultées récemment", "🕘")}<div class="carte sans-pad liste-cours">${rec.map(ligne).join("")}</div>` : "";
    const groupes = [];
    liste.forEach((a) => {
      const cle = a.cat + "|" + a.sous;
      let g = groupes.find((x) => x.cle === cle);
      if (!g) groupes.push((g = { cle, cat: a.cat, sous: a.sous, items: [] }));
      g.items.push(a);
    });
    $("#inf-liste").innerHTML = groupes.map((g) => `${titreSection(`${esc(g.sous)}`, infCat(g.cat).icone, infCat(g.cat).couleur)}<div class="carte sans-pad liste-cours">${g.items.map(ligne).join("")}</div>`).join("")
      || `<div class="vide">${f.fav ? "Aucun favori pour l'instant : ouvre une fiche et touche ⭐." : "Aucun agent trouvé."}</div>`;
    zone.querySelectorAll('[data-lib="1"]').forEach((el) => el.addEventListener("click", (e) => { e.preventDefault(); paywall("Cette fiche d'infectiologie"); }));
  };
  $("#inf-rech").addEventListener("input", afficher);
  puces(); afficher();
}

/* ---------------------------------------------------------------- Fiche */
const infBloc = (ic, titre, corps, cls = "") => `<div class="carte bloc-fiche ${cls}"><h3>${ic} ${titre}</h3><div class="md">${corps}</div></div>`;
async function infFicheVue(zone, id) {
  const f = await infFiche(id);
  const c = infCat(f.cat);
  infMemoriserRecent(id);
  const fav = infFavoris().includes(id);
  const comp = INF.comp.filter((x) => x.agents.includes(id));
  const p = infPct(infStats()[id]);
  zone.innerHTML = `<a class="retour" href="#/revision/infectio">‹ Infectiologie</a>
    <div class="fiche-tete"><span class="lecon-emoji">${c.icone}</span><div><div class="sur">${esc(c.nom)} · ${esc(f.sous)}</div><h1>${infNom(f)}</h1>
      <p class="gris">${esc(f.resume)}</p>
      <div class="puces petites"><span class="puce">Famille : ${esc(f.famille)}</span><span class="puce">${f.annees.map((x) => x + "e").join(" et ")} année</span>${f.partielle ? '<span class="puce">Fiche partielle</span>' : ""}${p !== null ? `<span class="puce">${p} % de réussite</span>` : ""}</div>
      ${f.alias.length ? `<p class="petit-gris" style="margin:8px 0 0">Aussi appelé : ${f.alias.map(esc).join(", ")}</p>` : ""}</div></div>
    <div class="actions-serie" style="margin:0 0 16px">
      <button class="bouton petit ${fav ? "" : "secondaire"}" id="inf-fav">${fav ? "⭐ Dans mes favoris" : "☆ Ajouter aux favoris"}</button>
      <a class="bouton petit secondaire" href="#/revision/infectio/quisuisje">🕵️ Qui suis-je ?</a>
      ${comp.map((x) => `<a class="bouton petit secondaire" href="#/revision/infectio/comparer/${x.id}">⚖️ ${esc(x.titre.length > 28 ? x.titre.slice(0, 27) + "…" : x.titre)}</a>`).join("")}</div>
    <div class="inf-pdf" id="inf-pdf"><p class="petit-gris">Chargement de la fiche…</p></div>
    <div class="carte bloc-fiche" id="inf-entrainement"><h3>🏋️ S'entraîner sur cette fiche</h3><p class="petit-gris">Chargement des questions…</p></div>
    <div class="carte bloc-fiche"><h3>🔎 Sources et validation</h3><div class="md"><ul>${f.sources.map((s) => `<li>${esc(s)}</li>`).join("")}<li>Mise à jour : ${new Date(f.maj).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</li>
      <li>${f.validation === "a_valider" ? "Relecture scientifique par un enseignant ou un référentiel : <b>à faire</b>. Les recommandations thérapeutiques évoluent : vérifie toujours celles en vigueur." : "Relue et validée."}</li></ul></div>
      <button class="lien-bouton" id="inf-signaler">Signaler une erreur sur cette fiche</button></div>`;
  $("#inf-fav").addEventListener("click", () => { infBasculerFavori(id); infFicheVue(zone, id); });
  $("#inf-signaler").addEventListener("click", () => signaler({ enonce: `[Fiche infectiologie] ${f.nom}`, ue_id: f.cours[0]?.ue ?? null }, `Infectiologie · ${f.nom}`));
  infPdf(f);
  infEntrainement(f);
}

// Questions du cours reliées à la fiche (uniquement ce que l'étudiant a le droit de voir)
async function infQuestions(f) {
  const re = new RegExp(f.mots, "i");
  let toutes = [];
  for (const c of f.cours) {
    const r = etat.resumes.find((x) => x.ue_id === c.ue && x.cours_ordre === c.ordre);
    if (!r) continue;
    const qs = await questionsDuCours(r.ue_id, r.partie_ordre, r.cours_ordre);
    toutes = toutes.concat(c.entier ? qs : qs.filter((q) => re.test(`${q.enonce} ${(q.reponses || []).join(" ")} ${q.explication || ""}`)));
  }
  const vues = new Set();
  return toutes.filter((q) => (vues.has(q.cle) ? false : vues.add(q.cle)));
}
async function infEntrainement(f) {
  const bloc = $("#inf-entrainement");
  if (!estPremium()) {
    bloc.innerHTML = `<h3>🏋️ S'entraîner sur cette fiche</h3><p class="petit-gris">Les questions d'entraînement reliées à cette fiche (QCM corrigés, suivi de tes erreurs, révision espacée) sont réservées à Premium.</p>
      <button class="bouton petit" id="inf-pw">Voir Premium</button>`;
    $("#inf-pw").addEventListener("click", () => paywall("Les questions d'entraînement"));
    return;
  }
  let qs;
  try { qs = await infQuestions(f); } catch (e) { bloc.innerHTML = "<h3>🏋️ S'entraîner sur cette fiche</h3><p class=\"petit-gris\">Questions indisponibles pour le moment (connexion ?).</p>"; return; }
  if (!bloc.isConnected) return;
  if (!qs.length) { bloc.innerHTML = "<h3>🏋️ S'entraîner sur cette fiche</h3><p class=\"petit-gris\">Aucune question reliée à cette fiche pour l'instant.</p>"; return; }
  const sv = (q) => etat.suivis[q.cle];
  const jamais = qs.filter((q) => !sv(q)), erreurs = qs.filter((q) => sv(q)?.en_erreur), dues = qs.filter((q) => estDue(sv(q)));
  const maitrisees = qs.filter((q) => sv(q)?.derniere_correcte && !sv(q)?.en_erreur).length;
  const pct = Math.round((maitrisees / qs.length) * 100);
  const modes = [["tout", "Mélange", qs.length], ["jamais", "Jamais vues", jamais.length], ["erreurs", "Mes erreurs", erreurs.length], ["dues", "À revoir aujourd'hui", dues.length], ["1", "Facile", qs.filter((q) => q.difficulte === 1).length], ["2", "Moyen", qs.filter((q) => q.difficulte === 2).length], ["3", "Difficile", qs.filter((q) => q.difficulte === 3).length]];
  bloc.innerHTML = `<h3>🏋️ S'entraîner sur cette fiche</h3>
    <p class="petit-gris">${qs.length} questions reliées à cette fiche · maîtrisées : ${pct} %. Chaque réponse alimente « Mes erreurs » et tes révisions espacées.</p>
    <div class="puces defile" id="inf-modes">${modes.map(([m, t, n]) => `<button class="puce ${m === "tout" ? "actif" : ""}" data-m="${m}" ${n ? "" : "disabled"}>${t} (${n})</button>`).join("")}</div>
    <div class="actions-serie"><button class="bouton petit" id="inf-go">Commencer (10 questions)</button></div>`;
  let mode = "tout";
  bloc.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", () => { mode = b.dataset.m; bloc.querySelectorAll("[data-m]").forEach((x) => x.classList.toggle("actif", x === b)); }));
  $("#inf-go").addEventListener("click", () => {
    const pool = { tout: qs, jamais, erreurs, dues }[mode] || qs.filter((q) => String(q.difficulte) === mode);
    if (!pool.length) return toast("Aucune question dans cette catégorie.");
    lancerSerie({ titre: f.nom, questions: melanger(pool).slice(0, 10), couleur: infCat(f.cat).couleur, nomCours: `Infectiologie · ${f.nom}`, onReponse: infReponse(f.id) });
  });
}

/* ---------------------------------------------------------------- Mes erreurs infectio */
function infErreursCles() {
  const cles = new Set();
  Object.values(infStats()).forEach((s) => (s.vus || []).forEach((k) => { if (etat.suivis[k]?.en_erreur) cles.add(k); }));
  return [...cles];
}
async function infErreurs(zone) {
  const cles = infErreursCles();
  zone.innerHTML = `<a class="retour" href="#/revision/infectio">‹ Infectiologie</a>${entete("Infectiologie", "Mes erreurs", cles.length ? `${cles.length} question${cles.length > 1 ? "s" : ""} à reprendre.` : "Rien à reprendre : continue comme ça.", "#FF3B30")}
    ${cles.length ? '<button class="bouton" id="inf-refaire">Refaire mes erreurs</button>' : '<div class="vide">Les questions ratées depuis les fiches d\'infectiologie apparaîtront ici.</div>'}`;
  $("#inf-refaire")?.addEventListener("click", async () => {
    const qs = await questionsParCles(cles);
    if (!qs.length) return toast("Questions indisponibles pour le moment.");
    lancerSerie({ titre: "Mes erreurs · infectiologie", questions: qs.slice(0, 15), couleur: "#FF3B30", nomCours: "Infectiologie", onReponse: infReponse("erreurs") });
  });
}

/* ---------------------------------------------------------------- Qui suis-je ? */
async function infQuiSuisJe(zone) {
  zone.innerHTML = `<a class="retour" href="#/revision/infectio">‹ Infectiologie</a>${carteMode({ titre: "Qui suis-je ?", detail: "Des indices sur un agent infectieux (morphologie, contexte, clinique) : retrouve lequel. 10 questions tirées des fiches.", icone: "🕵️", couleur: "#D9404D", mode: "quisuisje" })}
    <p class="petit-gris">Chaque question utilise les indices rédigés dans les fiches, avec la bonne réponse expliquée.</p>`;
  $("#jouer").addEventListener("click", async () => {
    if (!gratuitDispo("quisuisje")) return paywall("Une nouvelle série");
    consommerGratuit("quisuisje");
    const ag = INF.index.agents;
    const fiches = await Promise.all(ag.map((a) => infFiche(a.id)));
    const qs = melanger(fiches).slice(0, 10).map((f) => {
      const memeCat = melanger(fiches.filter((x) => x.id !== f.id && x.cat === f.cat));
      const autres = melanger(fiches.filter((x) => x.id !== f.id && x.cat !== f.cat));
      const faux = [...memeCat, ...autres].slice(0, 3);
      const opts = melanger([f, ...faux]);
      const indices = melanger(f.indices).slice(0, 2);
      return { id: f.id, cle: "inf|" + f.id, type: "qcm", cours: "Infectiologie", enonce: `Qui suis-je ? ${indices.join(". ")}.`, reponses: opts.map((x) => x.nom), bonnes: [opts.indexOf(f)],
        explication: `${f.nom} : ${f.resume}` };
    });
    lancerSerie({ titre: "Qui suis-je ?", questions: qs, couleur: "#D9404D", nomCours: "Infectiologie · Qui suis-je ?", onReponse: infReponse("quisuisje") });
  });
}

/* ---------------------------------------------------------------- Comparatifs */
function infComparatifs(zone, id) {
  if (id) {
    const t = INF.comp.find((x) => x.id === id);
    if (!t) { location.hash = "#/revision/infectio/comparer"; return; }
    if (!estPremium() && INF.comp.indexOf(t) > 0) { location.hash = "#/revision/infectio/comparer"; paywall("Ce comparatif"); return; }
    const liens = t.agents.map((a) => INF.index.agents.find((x) => x.id === a)).filter(Boolean);
    const ligne = (r) => `<tr>${r.map((c, i) => (i === 0 ? `<th scope="row">${enLigne(c)}</th>` : `<td>${enLigne(c)}</td>`)).join("")}</tr>`;
    zone.innerHTML = `<a class="retour" href="#/revision/infectio/comparer">‹ Comparatifs</a>${entete("Comparatif", esc(t.titre), esc(t.intro), "#0D7340")}
      <div class="carte"><div class="tableau-defile"><table class="md-table"><thead><tr>${t.colonnes.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${t.lignes.map(ligne).join("")}</tbody></table></div></div>
      <div class="puces">${liens.map((a) => `<a class="puce" href="#/revision/infectio/${a.id}">${infCat(a.cat).icone} ${esc(a.nom)}</a>`).join("")}</div>
      <div class="carte bloc-fiche alerte" style="margin-top:14px"><h3>⚠️ Limites de ce tableau</h3><div class="md"><p>${esc(t.incertain)}</p></div></div>
      <p class="petit-gris">Source : cours d'infectiologie PharmaKix · relecture scientifique à faire.</p>`;
    return;
  }
  zone.innerHTML = `<a class="retour" href="#/revision/infectio">‹ Infectiologie</a>${entete("Infectiologie", "Comparatifs", "Des tableaux pour ne plus confondre des agents ou des formes proches.", "#0D7340")}
    <div class="carte sans-pad liste-cours">${INF.comp.map((t, i) => `<a href="#/revision/infectio/comparer/${t.id}" data-lib="${estPremium() || i === 0 ? "" : "1"}"><span class="num" style="background:#0D7340">⚖️</span>
      <span style="flex:1;min-width:0"><div class="t">${esc(t.titre)}</div><div class="s">${esc(t.intro)}</div></span>${cadenas(estPremium() || i === 0)}</a>`).join("")}</div>`;
  zone.querySelectorAll('[data-lib="1"]').forEach((el) => el.addEventListener("click", (e) => { e.preventDefault(); paywall("Ce comparatif"); }));
}

/* ---------------------------------------------------------------- Fiche PDF : lecture seule, sans téléchargement */
// Les pages sont des images dessinées dans l'appli, marquées au nom de l'étudiant (e-mail + date). Pas de lien de téléchargement,
// clic droit et impression bloqués ; les pages des fiches Premium sont chiffrées et déchiffrées sur l'appareil de l'abonné.
// Limite assumée : rien n'empêche une capture d'écran, d'où le filigrane qui identifie le compte.
async function infImagePage(f, i) {
  if (f.gratuit) return (await fetch(`infectio/pages/${f.id}/${i}.jpg`)).blob();
  const enc = await (await fetch(`infectio/pages/${f.id}/${i}.json`)).json();
  return new Blob([await dechiffrer(enc)], { type: "image/jpeg" });
}
async function infPdf(f) {
  const boite = $("#inf-pdf");
  if (!boite) return;
  const mail = etat.session?.user?.email || "PharmaKix";
  const jour = new Date().toLocaleDateString("fr-FR");
  boite.oncontextmenu = (e) => e.preventDefault();
  boite.ondragstart = (e) => e.preventDefault();
  boite.innerHTML = "";
  try {
    for (let i = 1; i <= (f.pages || 1); i++) {
      const img = await createImageBitmap(await infImagePage(f, i));
      if (!boite.isConnected) return;
      const cv = document.createElement("canvas");
      cv.width = img.width; cv.height = img.height; cv.className = "inf-page";
      const g = cv.getContext("2d");
      g.drawImage(img, 0, 0);
      g.save(); g.globalAlpha = 0.11; g.fillStyle = "#1B2430"; g.font = `bold ${Math.round(img.width / 38)}px sans-serif`; g.textAlign = "center";
      g.translate(img.width / 2, img.height / 2); g.rotate(-Math.PI / 6);
      for (let y = -img.height; y <= img.height; y += img.height / 5) g.fillText(`${mail} · ${jour}`, 0, y);
      g.restore();
      boite.appendChild(cv);
    }
    boite.insertAdjacentHTML("beforeend", '<p class="petit-gris">Fiche en lecture seule, réservée à ton compte. Merci de ne pas la diffuser.</p>');
  } catch (e) {
    boite.innerHTML = `<p class="petit-gris">${e.message === "premium" ? "Cette fiche est réservée aux abonnés Premium." : "Fiche indisponible pour le moment (connexion ?)."}</p>`;
  }
}
