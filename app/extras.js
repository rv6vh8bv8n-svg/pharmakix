/* PharmaKix web — objectif du jour, raccourcis clavier */
"use strict";

/* ---------------------------------------------------------------- Objectif du jour */
const cleJour = () => `jour-${new Date().toLocaleDateString("en-CA")}`;
const faitAujourdhui = () => Number(localStorage.getItem(cleJour()) || 0);
const objectifJour = () => Number(localStorage.getItem("objectifJour") || 20);
function compterJour() {
  const avant = faitAujourdhui();
  localStorage.setItem(cleJour(), avant + 1);
  if (avant + 1 === objectifJour()) setTimeout(() => toast(`🎯 Objectif du jour atteint : ${objectifJour()} questions !`), 400);
}
function carteObjectif() {
  const fait = faitAujourdhui(), but = objectifJour(), pct = Math.min(100, Math.round((fait / but) * 100));
  return `<button class="carte objectif" id="objectif" title="Changer mon objectif">
    <div class="anneau petit" style="--p:${pct};--c:${pct >= 100 ? "#34C759" : "#0D7340"}"><div><b>${pct >= 100 ? "✓" : fait}</b></div></div>
    <span><small class="gris">🎯 Objectif du jour</small><b>${fait}/${but} questions</b><small class="gris">${pct >= 100 ? "Bravo, objectif atteint !" : `Encore ${but - fait} pour aujourd'hui`}</small></span>
    <span class="fin petit-gris">Modifier</span></button>`;
}
function brancherObjectif() {
  $("#objectif")?.addEventListener("click", () => {
    const fond = document.createElement("div");
    fond.className = "fenetre-fond";
    fond.innerHTML = `<div class="fenetre"><h3>🎯 Mon objectif du jour</h3><p class="gris">Combien de questions veux-tu faire chaque jour ?</p>
      <div class="choix-pilules" style="--c:var(--vert)">${[10, 20, 30, 50, 100].map((n) => `<button data-n="${n}" class="${objectifJour() === n ? "actif" : ""}">${n}</button>`).join("")}</div>
      <div class="actions-serie"><button class="bouton secondaire" id="ob-non">Fermer</button></div></div>`;
    document.body.appendChild(fond);
    fond.querySelectorAll("[data-n]").forEach((b) => b.addEventListener("click", () => { localStorage.setItem("objectifJour", b.dataset.n); fond.remove(); rendre(); }));
    fond.querySelector("#ob-non").onclick = () => fond.remove();
  });
}

/* ---------------------------------------------------------------- Raccourcis clavier (séries, examen, flashcards) */
document.addEventListener("keydown", (e) => {
  if (e.target.closest?.("input, textarea, select") || e.metaKey || e.ctrlKey || e.altKey) return;
  const plein = $("#couche .plein");
  if (!plein || plein.classList.contains("chrono") || document.querySelector(".fenetre-fond")) return;
  const touche = e.key.toLowerCase();
  const index = "abcdefgh".indexOf(touche) >= 0 ? "abcdefgh".indexOf(touche) : "12345678".indexOf(touche);
  if (plein.classList.contains("examen")) {
    if (index >= 0) plein.querySelector(`[data-k="${index}"]`)?.click();
    else if (e.key === "ArrowRight") $("#suiv")?.click();
    else if (e.key === "ArrowLeft") $("#prec")?.click();
    return;
  }
  if ($("#carte")) {                                    // flashcards
    if (e.key === " ") { e.preventDefault(); $("#carte").click(); }
    else if (e.key === "ArrowLeft") $("#non")?.click();
    else if (e.key === "ArrowRight") $("#oui")?.click();
    return;
  }
  if (index >= 0) { const b = plein.querySelector(`.choix [data-k="${index}"]:not(:disabled)`); if (b) { e.preventDefault(); b.click(); } }
  else if (e.key === "Enter") { e.preventDefault(); ($("#valider:not(:disabled)") || $("#suivant") || $("#x2"))?.click(); }
});

/* ---------------------------------------------------------------- Sélecteur d'année et de faculté (pastilles, recherche) */
function selecteurEtudes(annee, faculte) {
  return `<div class="reglage"><span class="reglage-titre">Année d'études</span>
      <div class="grille-annees" id="se-annee">${ANNEES.map((a) => `<button type="button" data-v="${esc(a)}" class="${a === annee ? "actif" : ""}">
        ${numeroAnnee(a) ? `<b>${numeroAnnee(a)}<sup>e</sup></b><small>année</small>` : `<b class="mot">${esc(a)}</b>`}</button>`).join("")}</div></div>
    <div class="reglage" style="margin-top:16px"><span class="reglage-titre">Faculté</span>
      <div class="fac-choisie" id="se-fac-choisie">${faculte ? `🏛️ <b>${esc(faculte)}</b>` : '<span class="gris">Aucune faculté choisie</span>'}</div>
      <input class="recherche-fac" id="se-recherche" type="search" placeholder="Rechercher ta faculté…" autocomplete="off">
      <div class="grille-facs" id="se-facs"></div></div>`;
}
function brancherSelecteurEtudes(racine, valeurs) {
  const facs = racine.querySelector("#se-facs");
  const dessinerFacs = () => {
    const q = racine.querySelector("#se-recherche").value.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    facs.innerHTML = FACULTES.filter((f) => f.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(q))
      .map((f) => `<button type="button" data-f="${esc(f)}" class="${f === valeurs.faculte ? "actif" : ""}">${esc(f)}</button>`).join("") || '<p class="gris">Aucune faculté trouvée.</p>';
    facs.querySelectorAll("[data-f]").forEach((b) => b.addEventListener("click", () => {
      valeurs.faculte = b.dataset.f;
      racine.querySelector("#se-fac-choisie").innerHTML = `🏛️ <b>${esc(valeurs.faculte)}</b>`;
      dessinerFacs();
    }));
  };
  racine.querySelectorAll("#se-annee button").forEach((b) => b.addEventListener("click", () => {
    valeurs.annee = b.dataset.v;
    racine.querySelectorAll("#se-annee button").forEach((x) => x.classList.toggle("actif", x === b));
  }));
  racine.querySelector("#se-recherche").addEventListener("input", dessinerFacs);
  dessinerFacs();
}

/* ---------------------------------------------------------------- Statistiques de promo */
async function vuePromo(zone) {
  const p = etat.profil;
  zone.innerHTML = `<a class="retour" href="#/profil">‹ Profil</a>${entete("Mon compte", "👥 Ma promo", "Ta réussite comparée à celle des autres étudiants. Tout est anonyme : une moyenne ne s'affiche qu'à partir de 3 autres étudiants.", "#5856D6")}<div id="promo"><div class="vide">Calcul en cours…</div></div>`;
  if (!p.annee_etudes || !p.faculte) {
    $("#promo").innerHTML = `<div class="carte vide">Indique ton année et ta faculté pour te comparer à ta promo.<br><a class="bouton" style="margin-top:12px" href="#/profil/modifier">Compléter mon profil</a></div>`;
    return;
  }
  const { data: s, error } = await sb.rpc("stats_promo");
  if (error || !s) { $("#promo").innerHTML = `<div class="carte vide">Impossible de charger les statistiques pour le moment.</div>`; return; }
  const ecart = (moi, ref) => {
    if (ref == null || moi == null) return "";
    const d = moi - ref;
    return `<span class="ecart ${d >= 0 ? "plus" : "moins"}">${d >= 0 ? "+" : ""}${d} pts</span>`;
  };
  const rang = (pct) => pct == null ? "" : pct >= 50 ? `Tu fais mieux que <b>${pct} %</b> des étudiants de ${esc(s.annee)}.` : `<b>${100 - pct} %</b> des étudiants de ${esc(s.annee)} font mieux : tu as de la marge !`;
  const ues = (s.ues || []).map((x) => ({ ...x, u: ueParId(x.ue_id) })).filter((x) => x.u).sort((a, b) => (b.moi - (b.annee ?? b.moi)) - (a.moi - (a.annee ?? a.moi)));
  let pieges = [];
  if (s.pieges?.length) {
    const { data } = await sb.from("questions_cours").select(COLONNES_Q).in("id", s.pieges.map((q) => q.question_id));
    const parId = Object.fromEntries((data || []).map((q) => [q.id, q]));
    pieges = s.pieges.map((x) => ({ ...x, q: parId[x.question_id] })).filter((x) => x.q);
  }
  $("#promo").innerHTML = `
    <div class="grille-stats">
      <div class="stat"><span class="stat-ic" style="--c:#5856D6">🏛️</span><b>${s.inscrits_promo}</b><small>inscrit${s.inscrits_promo > 1 ? "s" : ""} en ${esc(s.annee)} à ${esc(s.faculte)}</small></div>
      <div class="stat"><span class="stat-ic" style="--c:#007AFF">🇫🇷</span><b>${s.inscrits_annee}</b><small>en ${esc(s.annee)} partout en France</small></div>
      <div class="stat"><span class="stat-ic" style="--c:#0D7340">🎯</span><b>${s.moi_global ?? "–"}${s.moi_global != null ? " %" : ""}</b><small>ma réussite</small></div>
      <div class="stat"><span class="stat-ic" style="--c:#FF9500">📊</span><b>${s.annee_global ?? "–"}${s.annee_global != null ? " %" : ""}</b><small>moyenne de l'année</small></div>
    </div>
    ${s.devant_global_pct != null ? `<div class="carte promo-rang"><div class="anneau petit" style="--p:${s.devant_global_pct};--c:#5856D6"><div><b>${s.devant_global_pct}</b></div></div><p>${rang(s.devant_global_pct)}</p></div>`
      : `<div class="carte promo-rang"><span style="font-size:28px">🌱</span><p>${s.moi_global == null ? "Réponds à au moins 20 questions pour obtenir ta position." : "Pas encore assez d'étudiants de ton année pour te situer. Invite ta promo !"}</p><button class="bouton secondaire" id="promo-inviter">Inviter</button></div>`}
    ${titreSection("Par matière", "📚")}
    <div class="carte">${ues.length ? ues.map((x) => `
      <div class="promo-ue">
        <div class="promo-ue-t"><span class="pastille-ue" style="background:${teinte(x.u)}"></span><b>${esc(x.u.nom)}</b>${ecart(x.moi, x.annee ?? x.promo)}</div>
        <div class="promo-barres">
          <div><small>Moi</small><div class="barre-prog"><span style="width:${x.moi}%;background:${teinte(x.u)}"></span></div><b>${x.moi} %</b></div>
          <div><small>Ma fac</small><div class="barre-prog"><span style="width:${x.promo ?? 0}%;background:#8E8E93"></span></div><b>${x.promo != null ? x.promo + " %" : "–"}</b></div>
          <div><small>France</small><div class="barre-prog"><span style="width:${x.annee ?? 0}%;background:#C7C7CC"></span></div><b>${x.annee != null ? x.annee + " %" : "–"}</b></div>
        </div>
      </div>`).join("") : '<p class="gris">Réponds à au moins 10 questions dans une matière pour la voir apparaître ici.</p>'}</div>
    ${pieges.length ? `${titreSection("Les pièges de ta promo", "⚠️", "#FF3B30")}
      <p class="petit-gris">Les questions les plus ratées par les étudiants de ${esc(s.annee)}. Entraîne-toi dessus avant le partiel.</p>
      <div class="carte sans-pad liste-cours">${pieges.map((x) => `<a href="#/cours/${x.ue_id}/${x.partie_ordre}/${x.cours_ordre}"><span class="num pct" style="background:#FF3B30">${x.taux}%</span><span><div class="t">${esc(x.q.enonce).slice(0, 140)}</div><div class="s">${esc(x.q.cours || "")} · ${x.etudiants} étudiants</div></span></a>`).join("")}</div>
      <button class="bouton" id="promo-pieges" style="margin-top:12px">S'entraîner sur ces ${pieges.length} pièges</button>` : ""}
    <p class="petit-gris">Les moyennes donnent le même poids à chaque étudiant. Seuls les étudiants ayant répondu à au moins 10 questions d'une matière sont comptés.</p>`;
  $("#promo-inviter")?.addEventListener("click", () => partager("Je révise sur PharmaKix, rejoins-moi pour qu'on compare nos résultats !", "https://pharmakix.fr/app/"));
  $("#promo-pieges")?.addEventListener("click", () => lancerSerie({ titre: "Les pièges de ta promo", questions: pieges.map((x) => x.q), couleur: "#FF3B30" }));
}

/* ---------------------------------------------------------------- Mode sombre du soir */
// En mode « Automatique », le site suit le réglage de l'appareil et passe aussi en sombre de 21 h à 7 h.
const estLeSoir = () => { const h = new Date().getHours(); return h >= 21 || h < 7; };
setInterval(() => { if ((localStorage.getItem("theme") || "auto") === "auto") appliquerTheme(); }, 60000);
appliquerTheme();
