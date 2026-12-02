/* PharmaKix web — examen blanc, objectif du jour, raccourcis clavier */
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

/* ---------------------------------------------------------------- Examen blanc */
async function vueExamen(zone) {
  const histo = JSON.parse(localStorage.getItem("examens") || "[]");
  const annees = [...new Set(etat.ues.filter((u) => etat.resumes.some((r) => r.ue_id === u.id)).map((u) => u.annee))].sort();
  const reglage = { annee: annees.includes(etat.annee) ? etat.annee : annees[0], ues: new Set(), nb: 40, chrono: true };
  zone.innerHTML = `<a class="retour" href="#/quiz">‹ Quiz</a>${entete("Quiz", "📝 Examen blanc", "Comme le jour J : chronométré, sans correction pendant l'épreuve, une note sur 20 à la fin.", "#5856D6")}
    <div class="carte lanceur-examen" style="--c:#5856D6">
      <div class="reglage"><span class="reglage-titre">Année</span><div class="choix-pilules" id="ex-annee">${annees.map((a) => `<button data-v="${a}" class="${a === reglage.annee ? "actif" : ""}">${a}<sup>e</sup> année</button>`).join("")}</div></div>
      <div class="reglage"><span class="reglage-titre">Matières au programme</span><div class="liste-choix" id="ex-ues"></div></div>
      <div class="deux-col">
        <div class="reglage"><span class="reglage-titre">Nombre de questions</span><div class="choix-pilules" id="ex-nb">${[20, 40, 60].map((n) => `<button data-v="${n}" class="${n === 40 ? "actif" : ""}">${n}</button>`).join("")}</div></div>
        <div class="reglage"><span class="reglage-titre">Chronomètre</span><div class="choix-pilules" id="ex-chrono"><button data-v="1" class="actif">1 min 30 par question</button><button data-v="0">Sans limite</button></div></div>
      </div>
      <button class="bouton gros" id="ex-go" style="background:#5856D6">Commencer l'examen</button>
      <p class="petit-gris" style="margin:0">Les QRM sont notées en tout ou rien. Tes réponses alimentent ensuite « Mes erreurs » et la révision espacée.</p>
    </div>
    ${histo.length ? `${titreSection("Mes derniers examens", "📈", "#5856D6")}<div class="carte sans-pad"><table class="classement">${histo.slice(0, 8).map((h) => `<tr><td>${new Date(h.date).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</td>
      <td>${esc(h.titre)}</td><td class="petit-gris">${h.nb} q · ${Math.round(h.duree / 60)} min</td><td style="text-align:right"><b>${nf(h.note, 1)}/20</b></td></tr>`).join("")}</table></div>` : ""}`;
  const dessiner = () => {
    const ues = uesDeLAnnee(reglage.annee, 0);
    $("#ex-ues").innerHTML = ues.map((u) => `<button data-u="${u.id}" class="${reglage.ues.has(u.id) ? "actif" : ""}" style="--c:${teinte(u)}"><span class="pastille-couleur"></span>${esc(u.nom)}<small>S${u.semestre}</small></button>`).join("");
    zone.querySelectorAll("[data-u]").forEach((b) => b.addEventListener("click", () => { const id = Number(b.dataset.u); reglage.ues.has(id) ? reglage.ues.delete(id) : reglage.ues.add(id); dessiner(); }));
  };
  const pilules = (id, f) => zone.querySelectorAll(`#${id} button`).forEach((b) => b.addEventListener("click", () => {
    zone.querySelectorAll(`#${id} button`).forEach((x) => x.classList.toggle("actif", x === b)); f(b.dataset.v);
  }));
  pilules("ex-annee", (v) => { reglage.annee = Number(v); reglage.ues.clear(); dessiner(); });
  pilules("ex-nb", (v) => (reglage.nb = Number(v)));
  pilules("ex-chrono", (v) => (reglage.chrono = v === "1"));
  dessiner();
  $("#ex-go").addEventListener("click", async () => {
    let ues = [...reglage.ues].map(ueParId).filter(Boolean);
    if (!ues.length) ues = uesDeLAnnee(reglage.annee, semestreEnCours());
    if (!ues.length) return toast("Choisis au moins une matière.");
    toast("Préparation de l'examen…");
    let pool = [];
    for (const u of ues) {
      const cours = etat.resumes.filter((r) => r.ue_id === u.id && (etat.premium || !r.premium));
      for (const r of cours) pool = pool.concat(await questionsDuCours(r.ue_id, r.partie_ordre, r.cours_ordre));
    }
    if (pool.length < 5) return toast("Pas assez de questions accessibles dans cette sélection.");
    // On répartit les questions entre les matières choisies
    const parUe = ues.map((u) => melanger(pool.filter((q) => q.ue_id === u.id)));
    const questions = [];
    for (let k = 0; questions.length < Math.min(reglage.nb, pool.length); k++) parUe.forEach((l) => { if (l[k] && questions.length < reglage.nb) questions.push(l[k]); });
    passerExamen(melanger(questions), { titre: ues.length === 1 ? ues[0].nom : `${ues.length} matières · ${reglage.annee}e année`, chrono: reglage.chrono });
  });
}

function passerExamen(questions, { titre, chrono }) {
  const couche = $("#couche");
  document.body.style.overflow = "hidden";
  const reponses = questions.map(() => new Set());
  const debut = Date.now(), limite = chrono ? questions.length * 90 * 1000 : 0;
  let i = 0, minuterie, rendu = false;
  const fermer = () => { clearInterval(minuterie); couche.innerHTML = ""; document.body.style.overflow = ""; rendre(); };
  const reste = () => Math.max(0, limite - (Date.now() - debut));
  const fmt = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  const estJuste = (k) => { const b = new Set(questions[k].bonnes); return reponses[k].size === b.size && [...reponses[k]].every((x) => b.has(x)); };

  const rendreCopie = () => {
    if (rendu) return;
    rendu = true;
    clearInterval(minuterie);
    const justes = questions.filter((_, k) => estJuste(k)).length;
    const pts = questions.map((q, k) => pointsQuestion(q, reponses[k]));
    const total = pts.reduce((a, b) => a + b, 0);
    const note = (total / questions.length) * 20;
    const duree = Math.round((Date.now() - debut) / 1000);
    questions.forEach((q, k) => { noter(q, estJuste(k), pts[k]); noterSemaine(estJuste(k)); });
    envoyerSuivi();
    const histo = JSON.parse(localStorage.getItem("examens") || "[]");
    histo.unshift({ date: new Date().toISOString(), titre, nb: questions.length, note, duree });
    localStorage.setItem("examens", JSON.stringify(histo.slice(0, 20)));
    mesurer("examen_termine", { questions: questions.length, note: Math.round(note * 10) / 10 });
    const parUe = {};
    questions.forEach((q, k) => { const x = (parUe[q.ue_id] ||= { n: 0, j: 0 }); x.n++; x.j += pts[k]; });
    couche.innerHTML = `<div class="plein examen" style="--teinte:#5856D6"><div class="plein-entete"><button class="bouton discret" id="x">✕ Fermer</button><b>${esc(titre)}</b></div>
      <div class="plein-corps"><div class="resultat"><div class="score">${nf(note, 1)}<small style="font-size:28px">/20</small></div>
        <h2>${note >= 14 ? "Excellent, tu es prêt(e) !" : note >= 10 ? "C'est validé, continue comme ça" : "Encore un peu de travail : ça va venir"}</h2>
        <p class="gris">${fmtPoints(total)} point${total > 1 ? "s" : ""} sur ${questions.length} · ${justes} question${justes > 1 ? "s" : ""} sans faute · ${fmt(duree * 1000)}</p>
        <p class="gris" style="font-size:13px">Barème de fac : 1 erreur = 0,5 point, 2 erreurs = 0,2, au-delà 0 (QCM à une réponse : tout ou rien).</p></div>
        <div class="carte">${Object.entries(parUe).map(([id, x]) => { const u = ueParId(id); const p = Math.round((x.j / x.n) * 100);
          return `<div class="barre-matiere"><span>${esc(u?.nom || "")}</span><div class="barre-prog"><span style="width:${p}%;background:${teinte(u)}"></span></div><b>${fmtPoints(x.j)}/${x.n}</b></div>`; }).join("")}</div>
        <h3 style="margin:22px 0 10px">Correction</h3>
        <div class="correction-liste">${questions.map((q, k) => `<details class="carte corr ${estJuste(k) ? "ok" : pts[k] > 0 ? "partiel" : "ko"}"><summary><span>${estJuste(k) ? "✓" : pts[k] > 0 ? fmtPoints(pts[k]) : "✗"}</span><b>${k + 1}.</b> ${esc(q.enonce)}</summary>
          <ul>${q.reponses.map((r, n) => `<li class="${q.bonnes.includes(n) ? "bonne" : reponses[k].has(n) ? "mauvaise" : ""}">${"ABCDEFGH"[n]}. ${esc(r)}${reponses[k].has(n) ? " ← ta réponse" : ""}</li>`).join("")}</ul>
          ${q.explication ? `<p class="gris">${esc(q.explication)}</p>` : ""}</details>`).join("")}</div>
        <div class="actions-serie" style="justify-content:center"><button class="bouton petit" id="x2" style="background:#5856D6">Terminer</button></div></div></div>`;
    $("#x").onclick = fermer; $("#x2").onclick = fermer;
  };

  const affiche = () => {
    const q = questions[i];
    const qrm = q.type === "qrm";
    const faites = reponses.filter((r) => r.size).length;
    couche.innerHTML = `<div class="plein examen" style="--teinte:#5856D6">
      <div class="plein-entete"><button class="bouton discret" id="x">✕</button><b>${esc(titre)}</b>
        <span class="fin-entete">${chrono ? `<span class="minuteur" id="minuteur">⏱ ${fmt(reste())}</span>` : ""}<button class="bouton petit" id="rendre" style="background:#5856D6">Rendre la copie</button></span></div>
      <div class="plein-corps examen-corps">
        <div class="navigateur">${questions.map((_, k) => `<button data-q="${k}" class="${k === i ? "courant" : ""} ${reponses[k].size ? "repondu" : ""}">${k + 1}</button>`).join("")}</div>
        <p class="petit-gris">${faites}/${questions.length} répondues · ${esc(ueParId(q.ue_id)?.nom || "")}</p>
        <span class="etiquette" style="background:#EEEBFF;color:#5856D6">${qrm ? "QRM · plusieurs réponses" : "QCM · une réponse"}</span>
        <div class="enonce">${i + 1}. ${esc(q.enonce)}</div>
        <div class="choix">${q.reponses.map((r, k) => `<button data-k="${k}" class="${reponses[i].has(k) ? "choisi" : ""}"><span class="lettre">${"ABCDEFGH"[k]}</span><span>${esc(r)}</span></button>`).join("")}</div>
        <div class="actions-serie"><button class="bouton secondaire" id="prec" ${i === 0 ? "disabled" : ""}>‹ Précédente</button>
          <button class="bouton" id="suiv" style="background:#5856D6">${i + 1 < questions.length ? "Suivante ›" : "Rendre la copie"}</button></div>
        <p class="petit-gris" style="text-align:center">Clavier : A, B, C… pour répondre · ← → pour naviguer</p></div></div>`;
    $("#x").onclick = () => { if (confirm("Abandonner l'examen ? Tes réponses ne seront pas enregistrées.")) fermer(); };
    $("#rendre").onclick = () => { const manquent = questions.length - reponses.filter((r) => r.size).length; if (!manquent || confirm(`Il te reste ${manquent} question${manquent > 1 ? "s" : ""} sans réponse. Rendre quand même ?`)) rendreCopie(); };
    couche.querySelectorAll("[data-q]").forEach((b) => b.addEventListener("click", () => { i = Number(b.dataset.q); affiche(); }));
    couche.querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => {
      const k = Number(b.dataset.k);
      if (qrm) reponses[i].has(k) ? reponses[i].delete(k) : reponses[i].add(k); else reponses[i] = new Set([k]);
      affiche();
    }));
    $("#prec").onclick = () => { if (i > 0) { i--; affiche(); } };
    $("#suiv").onclick = () => { if (i + 1 < questions.length) { i++; affiche(); } else $("#rendre").click(); };
  };
  if (chrono) minuterie = setInterval(() => {
    if (!document.querySelector(".examen")) return clearInterval(minuterie);
    if ($("#minuteur")) { $("#minuteur").textContent = `⏱ ${fmt(reste())}`; $("#minuteur").classList.toggle("urgent", reste() < 60000); }
    if (reste() <= 0) { toast("Temps écoulé : copie rendue."); rendreCopie(); }
  }, 500);
  affiche();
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
