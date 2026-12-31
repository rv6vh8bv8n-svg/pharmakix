/* PharmaKix web — tableau de bord de l'éditeur (réservé aux comptes administrateurs) */
"use strict";

const ADMIN_COULEURS = () => {
  const sombre = document.documentElement.dataset.theme === "sombre" ||
    (document.documentElement.dataset.theme !== "clair" && matchMedia("(prefers-color-scheme: dark)").matches);
  // Paire validée (daltonisme, contraste) pour chaque mode
  return sombre ? { a: "#3AA676", b: "#7C8CF0" } : { a: "#0D7340", b: "#5B6AD9" };
};
const adN = (n) => Number(n || 0).toLocaleString("fr-FR");
const adEuros = (c) => (Number(c || 0) / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
const adPct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const adJourCourt = (j) => new Date(j + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
const adJourLong = (j) => new Date(j + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

/* ---------- Graphiques (SVG, survol au pointeur) ---------- */
// Barres d'une série dans le temps
function graphBarres(points, { valeur, format = adN, couleur, nom }) {
  const L = 430, H = 160, g = 44, b = 22, h = 8;
  const max = Math.max(1, ...points.map(valeur));
  const pas = (L - g) / points.length, larg = Math.max(2, Math.min(28, pas - 2));
  const graduations = [0, 0.5, 1].map((f) => Math.round(max * f));
  const tous = Math.ceil(points.length / 5);
  return `<div class="ad-graph" data-nom="${esc(nom)}">
    <svg viewBox="0 0 ${L} ${H}" role="img" aria-label="${esc(nom)}">
      ${graduations.map((v) => { const y = H - b - ((H - b - h) * v) / max; return `<line x1="${g}" x2="${L}" y1="${y}" y2="${y}" class="ad-grille"/><text x="${g - 6}" y="${y + 4}" class="ad-axe" text-anchor="end">${format(v)}</text>`; }).join("")}
      ${points.map((p, i) => {
        const v = valeur(p), hb = ((H - b - h) * v) / max, x = g + i * pas + (pas - larg) / 2, y = H - b - hb;
        return `<g class="ad-cible" data-t="${esc(adJourLong(p.jour))}" data-v="${esc(format(v))}">
          <rect x="${g + i * pas}" y="0" width="${pas}" height="${H - b}" fill="transparent"/>
          ${v ? `<path d="M${x},${H - b} V${y + Math.min(4, hb)} q0,-4 4,-4 h${larg - 8} q4,0 4,4 V${H - b} Z" fill="${couleur}"/>` : ""}
        </g>${i % tous === 0 ? `<text x="${x + larg / 2}" y="${H - 6}" class="ad-axe" text-anchor="middle">${adJourCourt(p.jour)}</text>` : ""}`;
      }).join("")}
      <line x1="${g}" x2="${L}" y1="${H - b}" y2="${H - b}" class="ad-base"/>
    </svg></div>`;
}

// Deux courbes (site / espace étudiant) avec réticule
function graphCourbes(points, series) {
  const L = 640, H = 200, g = 34, b = 22, h = 10;
  const max = Math.max(1, ...points.flatMap((p) => series.map((s) => p[s.cle])));
  const x = (i) => g + (points.length < 2 ? (L - g) / 2 : (i * (L - g)) / (points.length - 1));
  const y = (v) => H - b - ((H - b - h) * v) / max;
  const tous = Math.ceil(points.length / 7);
  return `<div class="ad-graph ad-courbes">
    <svg viewBox="0 0 ${L} ${H}" role="img" aria-label="Visiteurs par jour">
      ${[0, 0.5, 1].map((f) => { const v = Math.round(max * f); return `<line x1="${g}" x2="${L}" y1="${y(v)}" y2="${y(v)}" class="ad-grille"/><text x="${g - 6}" y="${y(v) + 4}" class="ad-axe" text-anchor="end">${adN(v)}</text>`; }).join("")}
      ${series.map((s) => `<polyline fill="none" stroke="${s.couleur}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${points.map((p, i) => `${x(i)},${y(p[s.cle])}`).join(" ")}"/>`).join("")}
      <line class="ad-reticule" x1="0" x2="0" y1="${h}" y2="${H - b}" style="display:none"/>
      ${points.map((p, i) => `${i % tous === 0 ? `<text x="${x(i)}" y="${H - 6}" class="ad-axe" text-anchor="middle">${adJourCourt(p.jour)}</text>` : ""}
        <rect class="ad-cible" x="${x(i) - (L - g) / Math.max(1, points.length - 1) / 2}" y="0" width="${(L - g) / Math.max(1, points.length - 1)}" height="${H - b}" fill="transparent"
          data-x="${x(i)}" data-t="${esc(adJourLong(p.jour))}" data-v="${esc(series.map((s) => `${s.nom} : ${adN(p[s.cle])}`).join(" · "))}"/>`).join("")}
      <line x1="${g}" x2="${L}" y1="${H - b}" y2="${H - b}" class="ad-base"/>
    </svg></div>`;
}

// Barres horizontales (classements, répartitions)
function listeBarres(lignes, { libelle, valeur, total, couleur, detail }) {
  if (!lignes.length) return '<p class="ad-vide">Pas encore de données.</p>';
  const max = Math.max(1, ...lignes.map(valeur));
  return `<div class="ad-liste">${lignes.map((l) => `<div class="ad-ligne">
    <span class="ad-lib" title="${esc(libelle(l))}">${esc(libelle(l))}</span>
    <span class="ad-piste"><span style="width:${(100 * valeur(l)) / max}%;background:${couleur}"></span></span>
    <span class="ad-val">${adN(valeur(l))}${total ? `<small>${adPct(valeur(l), total)} %</small>` : ""}${detail ? `<small>${detail(l)}</small>` : ""}</span></div>`).join("")}</div>`;
}

function tuileAdmin(titre, valeur, sous = "") {
  return `<div class="ad-tuile"><span>${titre}</span><b>${valeur}</b>${sous ? `<small>${sous}</small>` : ""}</div>`;
}

function brancherSurvol(conteneur) {
  const bulle = document.createElement("div");
  bulle.className = "ad-bulle";
  conteneur.appendChild(bulle);
  conteneur.querySelectorAll(".ad-graph").forEach((gr) => {
    const svg = gr.querySelector("svg"), ret = gr.querySelector(".ad-reticule");
    gr.addEventListener("pointermove", (e) => {
      const c = e.target.closest(".ad-cible");
      if (!c) { bulle.style.display = "none"; if (ret) ret.style.display = "none"; return; }
      bulle.innerHTML = `<b>${c.dataset.t}</b><br>${c.dataset.v}`;
      bulle.style.display = "block";
      const r = conteneur.getBoundingClientRect();
      bulle.style.left = Math.min(e.clientX - r.left + 14, r.width - 220) + "px";
      bulle.style.top = e.clientY - r.top + 14 + "px";
      if (ret && c.dataset.x) { ret.setAttribute("x1", c.dataset.x); ret.setAttribute("x2", c.dataset.x); ret.style.display = ""; }
    });
    gr.addEventListener("pointerleave", () => { bulle.style.display = "none"; if (ret) ret.style.display = "none"; });
    void svg;
  });
}

/* ---------- Page ---------- */
async function vueAdmin(zone, route, params) {
  if (!etat.admin) { location.hash = "#/accueil"; return; }
  const jours = [7, 30, 90].includes(Number(params.get("j"))) ? Number(params.get("j")) : 30;
  zone.innerHTML = `${entete("Éditeur", "Statistiques")}
    <div class="ad-barre">
      <div class="segments">${[7, 30, 90].map((j) => `<a class="${j === jours ? "actif" : ""}" href="#/admin?j=${j}">${j} jours</a>`).join("")}</div>
      <span id="ad-direct" class="ad-direct"></span>
      <button type="button" class="bouton secondaire" id="ad-annales">📝 Annales consultées</button>
      <button type="button" class="bouton secondaire ad-codes" id="ad-codes">🎁 Codes cadeau</button>
      <button type="button" class="bouton secondaire" id="ad-corbeille">🗑️ Corbeille</button>
      <button type="button" class="bouton secondaire" id="ad-suspects">👥 Comptes à surveiller</button>
    </div>
    <div id="ad"><div class="vide">Calcul des statistiques…</div></div>`;
  const { data: s, error } = await sb.rpc("stats_admin", { p_jours: jours });
  if (!$("#ad")) return;
  if (error || !s) { $("#ad").innerHTML = '<div class="carte vide">Impossible de charger les statistiques.</div>'; return; }
  const C = ADMIN_COULEURS();
  const e = s.entonnoir;
  const etapes = [
    ["Visiteurs du site", e.visiteurs_site],
    ["Visiteurs de l'espace étudiant", e.visiteurs_app],
    ["Comptes créés", e.inscriptions],
    ["Première question répondue", e.premiere_question],
    ["Page Premium vue", e.premium_vu],
    ["Paiement commencé", e.paiement_debute],
    ["Paiement réussi", e.payes]
  ];
  const appareils = Object.entries(s.appareils || {}).map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n);
  const navigateurs = Object.entries(s.navigateurs || {}).map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n);
  const totalApp = appareils.reduce((t, a) => t + a.n, 0);

  $("#ad-codes").onclick = fenetreCodes;

  $("#ad-corbeille").onclick = () => fenetreCorbeille();

  $("#ad-suspects").onclick = () => fenetreSuspects();
  $("#ad-annales").onclick = () => fenetreAnnales(jours);
  $("#ad-direct").innerHTML = `<span class="ad-point"></span>${adN(s.en_ligne)} en ce moment <small class="ad-voir">voir qui ›</small>`;
  $("#ad-direct").setAttribute("role", "button"); $("#ad-direct").tabIndex = 0;
  $("#ad-direct").onclick = fenetreEnLigne; $("#ad-direct").onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fenetreEnLigne(); } };
  $("#ad").innerHTML = `
    <div class="ad-tuiles">
      ${tuileAdmin("Visiteurs", adN(s.visiteurs), `${adN(s.pages_vues)} pages vues · ${s.pages_par_visite || 0} par visite`)}
      ${tuileAdmin("Comptes créés", adN(s.inscriptions_periode), `${adN(s.comptes_total)} au total · ${adN(s.comptes_confirmes)} confirmés`)}
      ${tuileAdmin("Étudiants actifs", adN(s.actifs_7j), `sur 7 jours · ${adN(s.actifs_jour)} aujourd'hui · ${adN(s.actifs_30j)} sur 30 jours`)}
      ${tuileAdmin("Chiffre d'affaires", adEuros(s.ca_periode), `${adN(s.achats_periode)} achat${s.achats_periode > 1 ? "s" : ""} · ${adEuros(s.ca_total)} au total`)}
      ${tuileAdmin("Premium actifs", adN(s.premium_actifs), `${adN(s.acheteurs_web)} sur le site${s.abonnes_appli ? ` · ${adN(s.abonnes_appli)} via l'ancienne appli` : ""}`)}
      ${tuileAdmin("Essais gratuits", adN(s.essais_en_cours), `en cours · ${adN(s.essais_termines)} terminés`)}
    </div>

    <details class="carte ad-bloc" id="ad-inscrits">
      <summary class="ad-tete"><h3>Derniers comptes créés<span class="ad-pastille" id="ad-inscrits-neufs" hidden></span></h3><span class="ad-note" id="ad-inscrits-note">Chargement…</span></summary>
      <div id="ad-inscrits-liste"></div>
    </details>

    <details class="carte ad-bloc" id="ad-premium">
      <summary class="ad-tete"><h3>Comptes Premium</h3><span class="ad-note" id="ad-premium-note">${adN(s.premium_actifs)} actif${s.premium_actifs > 1 ? "s" : ""}</span></summary>
      <div id="ad-premium-liste"></div>
    </details>

    <section class="carte ad-bloc">
      <div class="ad-tete"><h3>Visiteurs par jour</h3>
        <span class="ad-legende"><i style="background:${C.a}"></i>Site vitrine <i style="background:${C.b}"></i>Espace étudiant</span></div>
      ${graphCourbes(s.audience_jours, [{ cle: "site", nom: "Site", couleur: C.a }, { cle: "app", nom: "Espace étudiant", couleur: C.b }])}
    </section>

    <div class="ad-deux">
      <section class="carte ad-bloc"><div class="ad-tete"><h3>Comptes créés par jour</h3></div>
        ${graphBarres(s.inscriptions_jours, { valeur: (p) => p.n, couleur: C.a, nom: "Comptes créés" })}</section>
      <section class="carte ad-bloc"><div class="ad-tete"><h3>Étudiants actifs par jour</h3></div>
        ${graphBarres(s.actifs_jours, { valeur: (p) => p.n, couleur: C.a, nom: "Étudiants actifs" })}</section>
      <section class="carte ad-bloc"><div class="ad-tete"><h3>Questions répondues par jour</h3><span class="ad-note">${adN(s.questions_total)} réponses enregistrées depuis le début</span></div>
        ${graphBarres(s.questions_jours, { valeur: (p) => p.n, couleur: C.a, nom: "Questions répondues" })}</section>
      <section class="carte ad-bloc"><div class="ad-tete"><h3>Ventes par jour</h3></div>
        ${graphBarres(s.ventes_jours, { valeur: (p) => p.montant, format: adEuros, couleur: C.a, nom: "Ventes" })}</section>
    </div>

    <section class="carte ad-bloc">
      <div class="ad-tete"><h3>Parcours sur ${jours} jours</h3><span class="ad-note">Où les étudiants s'arrêtent, de la visite au paiement</span></div>
      <div class="ad-entonnoir">${etapes.map(([nom, n], i) => {
        const avant = i ? etapes[i - 1][1] : null;
        return `<div class="ad-etape"><span class="ad-lib">${nom}</span>
          <span class="ad-piste"><span style="width:${adPct(n, Math.max(1, etapes[0][1], ...etapes.map((x) => x[1])))}%;background:${C.a}"></span></span>
          <span class="ad-val">${adN(n)}${avant != null ? `<small>${avant ? adPct(n, avant) + " % de l'étape d'avant" : "–"}</small>` : ""}</span></div>`;
      }).join("")}</div>
      ${s.paywall.length ? `<h4 class="ad-sous">Ce que les comptes gratuits ont voulu ouvrir</h4>${listeBarres(s.paywall, { libelle: (l) => l.fonction || "Autre", valeur: (l) => l.n, couleur: C.a })}` : ""}
    </section>

    <div class="ad-deux">
      <section class="carte ad-bloc"><div class="ad-tete"><h3>D'où viennent les visiteurs</h3></div>
        ${listeBarres(s.sources, { libelle: (l) => l.source, valeur: (l) => l.visiteurs, total: s.visiteurs, couleur: C.a })}
        ${s.campagnes.length ? `<h4 class="ad-sous">Campagnes (liens suivis)</h4>${listeBarres(s.campagnes, { libelle: (l) => `${l.campagne}${l.source ? " · " + l.source : ""}`, valeur: (l) => l.visiteurs, couleur: C.a })}` : ""}
        <p class="ad-astuce">Pour savoir ce que rapporte une publication, ajoute <code>?utm_source=instagram&amp;utm_campaign=rentree</code> à la fin du lien pharmakix.fr que tu partages.</p></section>
      <section class="carte ad-bloc"><div class="ad-tete"><h3>Pages les plus vues</h3></div>
        ${listeBarres(s.top_pages, { libelle: (l) => (l.espace === "app" ? "" : "") + l.chemin, valeur: (l) => l.vues, couleur: C.a, detail: (l) => `${adN(l.visiteurs)} visiteurs` })}</section>
      <section class="carte ad-bloc"><div class="ad-tete"><h3>Appareils et navigateurs</h3></div>
        ${listeBarres(appareils, { libelle: (l) => ({ mobile: "Téléphone", tablette: "Tablette", ordinateur: "Ordinateur" })[l.k] || "Inconnu", valeur: (l) => l.n, total: totalApp, couleur: C.a })}
        <h4 class="ad-sous">Navigateurs</h4>
        ${listeBarres(navigateurs, { libelle: (l) => l.k, valeur: (l) => l.n, total: totalApp, couleur: C.a })}</section>
      <section class="carte ad-bloc"><div class="ad-tete"><h3>Qui sont les inscrits</h3><span class="ad-note">tous les comptes</span></div>
        ${listeBarres(s.par_annee, { libelle: (l) => l.annee, valeur: (l) => l.n, total: s.comptes_total, couleur: C.a })}
        <h4 class="ad-sous">Facultés</h4>
        ${listeBarres(s.par_faculte, { libelle: (l) => l.faculte, valeur: (l) => l.n, total: s.comptes_total, couleur: C.a })}
        <div class="ad-mini">
          <span><b>${adPct(s.avec_pseudo, s.comptes_total)} %</b> ont un pseudo</span>
          <span><b>${adPct(s.avec_agenda, s.comptes_total)} %</b> ont ajouté leur emploi du temps</span>
          <span><b>${adPct(s.avec_amis, s.comptes_total)} %</b> ont des amis</span>
        </div></section>
    </div>

    <section class="carte ad-bloc">
      <div class="ad-tete"><h3>Est-ce qu'ils reviennent ?</h3><span class="ad-note">Comptes regroupés par semaine d'inscription</span></div>
      ${s.retention.length ? `<div class="ad-table-scroll"><table class="ad-table"><thead><tr><th>Semaine du</th><th>Inscrits</th><th>Revenus la 1re semaine</th><th>Revenus le 1er mois</th></tr></thead><tbody>
        ${s.retention.map((r) => `<tr><td>${adJourCourt(r.semaine)}</td><td>${adN(r.inscrits)}</td>
          <td><span class="ad-cellule" style="--p:${adPct(r.revenus_s1, r.inscrits)}%">${adPct(r.revenus_s1, r.inscrits)} %</span> <small>(${r.revenus_s1})</small></td>
          <td><span class="ad-cellule" style="--p:${adPct(r.revenus_m1, r.inscrits)}%">${adPct(r.revenus_m1, r.inscrits)} %</span> <small>(${r.revenus_m1})</small></td></tr>`).join("")}
      </tbody></table></div>` : '<p class="ad-vide">Pas encore de données.</p>'}
    </section>

    <div class="ad-deux">
      <section class="carte ad-bloc"><div class="ad-tete"><h3>Matières les plus travaillées</h3></div>
        ${s.matieres.length ? `<div class="ad-table-scroll"><table class="ad-table"><thead><tr><th>Matière</th><th>Étudiants</th><th>Réponses</th><th>Réussite</th></tr></thead><tbody>
          ${s.matieres.map((m) => `<tr><td>${esc(m.nom)} <small>${m.annee}e</small></td><td>${adN(m.etudiants)}</td><td>${adN(m.reponses)}</td><td>${m.reussite ?? "–"} %</td></tr>`).join("")}
        </tbody></table></div>` : '<p class="ad-vide">Pas encore de données.</p>'}</section>
      <section class="carte ad-bloc"><div class="ad-tete"><h3>Ventes</h3></div>
        <div class="ad-mini colonne">
          ${Object.entries(s.ca_par_formule || {}).map(([f, v]) => `<span><b>${adN(v.n)} × ${f === "annee" ? "Année" : "Semestre"}</b> ${adEuros(v.montant)}</span>`).join("") || "<span>Aucune vente pour l'instant.</span>"}
          <span><b>${adN(s.rembourses)}</b> remboursement${s.rembourses > 1 ? "s" : ""}</span>
          <span><b>${adPct(s.acheteurs_web, s.essais_termines + s.acheteurs_web)} %</b> des essais terminés convertis en achat</span>
          <span><b>${adN(s.signalements_ouverts)}</b> signalement${s.signalements_ouverts > 1 ? "s" : ""} d'erreur à traiter</span>
        </div></section>
    </div>
    <section class="carte ad-bloc">
      <div class="ad-tete"><h3>Discussions</h3><span class="ad-note">${adN(s.discussions_messages || 0)} message${(s.discussions_messages || 0) > 1 ? "s" : ""} sur la période · ${adN(s.discussions_signales || 0)} signalé${(s.discussions_signales || 0) > 1 ? "s" : ""}</span></div>
      <div id="ad-moderation" class="ad-erreurs"><p class="ad-vide">Chargement…</p></div>
      <div class="ad-tete" style="margin-top:14px"><h3>Messages privés signalés</h3><span class="ad-note">Seuls les messages signalés, avec les messages autour pour le contexte</span></div>
      <div id="ad-moderation-privee" class="ad-erreurs"><p class="ad-vide">Chargement…</p></div>
      <div class="ad-tete" style="margin-top:14px"><h3>Questions et messages des étudiants</h3><span id="ad-disc-note" class="ad-note"></span></div>
      <div class="puces" id="ad-disc-tri"><button type="button" class="puce actif" data-t="recent">Plus récents</button><button type="button" class="puce" data-t="likes">👍 Les plus likés</button></div>
      <div id="ad-disc" class="ad-erreurs"><p class="ad-vide">Chargement…</p></div>
    </section>
    <section class="carte ad-bloc" id="ad-erreurs">
      <div class="ad-tete"><h3>Bugs rencontrés par les étudiants</h3><span class="ad-note">${adN(s.erreurs_total || 0)} occurrence${(s.erreurs_total || 0) > 1 ? "s" : ""} sur la période</span></div>
      ${(s.erreurs || []).length ? `<div class="ad-erreurs">${s.erreurs.map((e) => `<details class="ad-erreur" data-e="${esc(e.empreinte)}">
        <summary><b>${esc(e.message)}</b><span>${adN(e.nombre)} fois · ${adN(e.comptes)} compte${e.comptes > 1 ? "s" : ""} · ${esc(e.chemin || "")} · dernière ${new Date(e.derniere).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span></summary>
        <p class="petit-gris">${esc(e.source || "")}${e.ligne ? " ligne " + e.ligne : ""} · ${esc(e.navigateur || "")} · ${esc(e.espace || "")}</p>
        ${e.pile ? `<pre>${esc(e.pile)}</pre>` : ""}
        <button class="bouton petit secondaire" data-resoudre="${esc(e.empreinte)}">C'est réglé</button></details>`).join("")}</div>
        <p class="ad-astuce">Copie-colle un bug ici dans la conversation avec Claude pour qu'il le corrige.</p>` : '<p class="ad-vide">Aucun bug signalé sur la période. 🎉</p>'}
    </section>
    <p class="petit-gris">Mis à jour le ${new Date(s.genere_le).toLocaleString("fr-FR")}. Mesure anonyme, sans cookie : les visiteurs qui refusent le suivi dans leur navigateur et les robots ne sont pas comptés. Ton propre compte est exclu des statistiques d'inscription.</p>`;
  brancherSurvol($("#ad"));
  remplirInscrits().catch(() => {});
  $("#ad-premium")?.addEventListener("toggle", (ev) => { if (ev.target.open) remplirPremium().catch(() => {}); });
  // La liste se rafraîchit toute seule tant que la page est ouverte
  clearInterval(window.__adInscrits);
  window.__adInscrits = setInterval(() => { if (!$("#ad-inscrits")) return clearInterval(window.__adInscrits); remplirInscrits().catch(() => {}); }, 60000);
  remplirModeration().catch(() => {});
  remplirModerationPrivee().catch(() => {});
  remplirDiscussions("recent").catch(() => {});
  $("#ad-disc-tri")?.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-t]"); if (!b) return;
    document.querySelectorAll("#ad-disc-tri .puce").forEach((x) => x.classList.toggle("actif", x === b));
    remplirDiscussions(b.dataset.t).catch(() => {});
  });
  $("#ad-erreurs")?.addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-resoudre]");
    if (!b) return;
    b.disabled = true;
    const { error } = await sb.rpc("marquer_erreur_resolue", { p_empreinte: b.dataset.resoudre });
    if (error) { b.disabled = false; return toast("Impossible pour l'instant."); }
    b.closest(".ad-erreur").remove();
    toast("Bug marqué comme réglé ✓");
  });
}


/* ---------- Toutes les questions / messages des étudiants, récents ou les plus likés ---------- */
async function remplirDiscussions(tri) {
  const boite = $("#ad-disc");
  if (!boite) return;
  boite.innerHTML = '<p class="ad-vide">Chargement…</p>';
  const { data, error } = await sb.rpc("discussions_admin", { p_tri: tri, p_limite: 200 });
  if (!$("#ad-disc")) return;
  if (error || !data) { boite.innerHTML = '<p class="ad-vide">Liste indisponible pour l\'instant.</p>'; return; }
  $("#ad-disc-note").textContent = `${adN(data.total)} message${data.total > 1 ? "s" : ""} au total · ${adN(data.total_votes)} like${data.total_votes > 1 ? "s" : ""}`;
  const quand = (d) => new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const liste = tri === "likes" ? data.liste.filter((m) => m.votes > 0) : data.liste;
  boite.innerHTML = liste.length ? liste.map((m) => `<div class="ad-erreur">
      <b>${m.votes > 0 ? `👍 ${m.votes} · ` : ""}${esc(m.texte)}</b>
      <p class="petit-gris">${m.parent_id ? "Réponse" : "Message"} de ${esc(m.auteur || "–")}${m.email ? " (" + esc(m.email) + ")" : ""} · ${quand(m.cree_le)}${m.reponses ? ` · ${m.reponses} réponse${m.reponses > 1 ? "s" : ""}` : ""}${m.signalements ? ` · ⚠️ ${m.signalements} signalement${m.signalements > 1 ? "s" : ""}` : ""}${m.masque ? " · masqué" : ""}</p>
      <p class="petit-gris">${esc(m.ue || "")}${m.cours ? " › " + esc(m.cours) : ""} — ${esc(String(m.enonce).slice(0, 140))}</p>
      <div class="nt-actions"><a class="bouton petit secondaire" href="#/discussion/${m.question_id}">Voir la discussion</a></div></div>`).join("")
    : `<p class="ad-vide">${tri === "likes" ? "Aucun message liké pour l'instant." : "Aucun message pour l'instant."}</p>`;
}

/* ---------- Liste des comptes créés : mail, nom, année ---------- */
// Volet repliable : la pastille compte les comptes créés depuis la dernière fois
// que le volet a été ouvert ou refermé. Le repère est gardé dans ce navigateur.
const CLE_INSCRITS_VU = "pk_admin_inscrits_vu";
function repereInscrits() { try { return Number(localStorage.getItem(CLE_INSCRITS_VU)) || 0; } catch { return 0; } }
function noterInscritsVus() { try { localStorage.setItem(CLE_INSCRITS_VU, String(Date.now())); } catch {} }

async function remplirInscrits() {
  const boite = $("#ad-inscrits-liste");
  if (!boite) return;
  const { data, error } = await sb.rpc("inscrits_recents", { p_limite: 100 });
  if (!$("#ad-inscrits-liste")) return;
  if (error || !Array.isArray(data)) { boite.innerHTML = '<p class="ad-vide">Liste indisponible pour l\'instant.</p>'; $("#ad-inscrits-note").textContent = ""; return; }
  $("#ad-inscrits-note").textContent = `${adN(data.length)} derniers · mise à jour automatique`;
  majPastilleInscrits(data);
  const quand = (d) => new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  boite.innerHTML = data.length ? `<div class="ad-table-scroll"><table class="ad-table"><thead><tr><th>Créé le</th><th>E-mail</th><th>Nom</th><th>Année</th></tr></thead><tbody>
    ${data.map((c) => `<tr class="ad-clic" data-mail="${esc(c.email || "")}" tabindex="0"><td>${quand(c.cree_le)}</td><td>${esc(c.email || "–")}</td><td>${esc([c.prenom, c.nom].filter(Boolean).join(" ") || "–")}</td><td>${esc(c.annee_etudes || "–")}</td></tr>`).join("")}
  </tbody></table></div>` : '<p class="ad-vide">Aucun compte pour l\'instant.</p>';
  boite.querySelectorAll("tr[data-mail]").forEach((tr) => {
    const ouvrir = () => tr.dataset.mail && ficheCompte(tr.dataset.mail);
    tr.addEventListener("click", ouvrir);
    tr.addEventListener("keydown", (e) => { if (e.key === "Enter") ouvrir(); });
  });
}

function majPastilleInscrits(data) {
  const volet = $("#ad-inscrits"), pastille = $("#ad-inscrits-neufs");
  if (!volet || !pastille) return;
  if (!volet.dataset.branche) {                     // ouvrir ou refermer remet le repère à maintenant
    volet.dataset.branche = "1";
    volet.addEventListener("toggle", () => { noterInscritsVus(); remplirInscrits().catch(() => {}); });
  }
  if (!repereInscrits()) noterInscritsVus();        // première visite : rien n'est « nouveau »
  if (volet.open) noterInscritsVus();               // volet ouvert : il voit tout, le repère suit
  const depuis = repereInscrits();
  const neufs = (data || []).filter((c) => new Date(c.cree_le).getTime() > depuis).length;
  pastille.hidden = volet.open || !neufs;
  pastille.textContent = neufs > 99 ? "99+" : String(neufs);
  pastille.title = `${neufs} nouveau${neufs > 1 ? "x" : ""} compte${neufs > 1 ? "s" : ""} depuis ta dernière ouverture`;
}

/* ---------- Comptes Premium (volet dépliable) ---------- */
const PREMIUM_CLASSE = { "Année": "pk-annee", "Semestre": "pk-semestre" };

async function remplirPremium() {
  const boite = $("#ad-premium-liste");
  if (!boite) return;
  if (!boite.innerHTML.trim()) boite.innerHTML = '<p class="ad-vide">Chargement…</p>';
  const { data, error } = await sb.rpc("premium_comptes");
  if (!$("#ad-premium-liste")) return;
  const note = $("#ad-premium-note");
  if (error || !Array.isArray(data)) { boite.innerHTML = '<p class="ad-vide">Liste indisponible pour l\'instant.</p>'; return; }
  if (note) {
    const parFormule = data.reduce((o, c) => { o[c.formule] = (o[c.formule] || 0) + 1; return o; }, {});
    const detail = Object.entries(parFormule).sort((a, b) => b[1] - a[1]).map(([f, n]) => `${adN(n)} ${f.toLowerCase()}`).join(" · ");
    note.textContent = data.length ? `${adN(data.length)} actif${data.length > 1 ? "s" : ""} · ${detail}` : "aucun pour l'instant";
  }
  const jour = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
  const restant = (d) => {
    const j = Math.ceil((new Date(d) - Date.now()) / 86400000);
    return j <= 0 ? "se termine aujourd'hui" : j === 1 ? "encore 1 jour" : `encore ${adN(j)} jours`;
  };
  boite.innerHTML = data.length ? `<div class="ad-table-scroll"><table class="ad-table"><thead><tr><th>E-mail</th><th>Formule</th><th>Jusqu'au</th><th>Nom</th><th>Année</th></tr></thead><tbody>
    ${data.map((c) => `<tr class="ad-clic" data-mail="${esc(c.email || "")}" tabindex="0"><td>${esc(c.email || "–")}</td>
      <td><span class="etiquette ${PREMIUM_CLASSE[c.formule] || "pk-essai"}">${esc(c.formule || "–")}</span>${c.origine ? `<br><small>${esc(c.origine)}</small>` : ""}</td>
      <td>${c.fin ? `${jour(c.fin)}<br><small>${restant(c.fin)}</small>` : "sans limite"}</td>
      <td>${esc([c.prenom, c.nom].filter(Boolean).join(" ") || "–")}</td><td>${esc(c.annee_etudes || "–")}</td></tr>`).join("")}
  </tbody></table></div>` : '<p class="ad-vide">Aucun compte Premium pour l\'instant.</p>';
  boite.querySelectorAll("tr[data-mail]").forEach((tr) => {
    const ouvrir = () => tr.dataset.mail && ficheCompte(tr.dataset.mail);
    tr.addEventListener("click", ouvrir);
    tr.addEventListener("keydown", (e) => { if (e.key === "Enter") ouvrir(); });
  });
}

/* ---------- Annales consultées par un compte (bloc de la fiche) ---------- */
const NOMS_ANNALES = {
  annales_page: "Page Annales", annales_matiere: "Matière ouverte", annales_annee: "Année universitaire",
  annales_semestre: "Semestre", annales_session: "Annale ouverte", annales_document: "Document complet",
  annales_temps: "Temps passé"
};
function ligneAnnale(x) {
  const t = x.details || {};
  const quoi = [t.matiere, t.titre || t.session, t.annee_univ && !t.titre ? t.annee_univ : "", t.type_session ? `session ${t.type_session}` : "", t.secondes ? `${Math.round(t.secondes / 60) || 1} min` : ""]
    .filter(Boolean).join(" · ");
  return { libelle: NOMS_ANNALES[x.type] || x.type, quoi, le: x.le };
}
function blocAnnales(ann, h) {
  if (!ann) return `<h4 style="margin:12px 0 4px">Annales consultées</h4><p class="ad-vide">Suivi des annales pas encore disponible pour ce compte.</p>`;
  const hist = ann.historique || [];
  const enCours = ann.en_cours ? ligneAnnale(ann.en_cours) : null;
  return `<h4 style="margin:12px 0 4px">Annales consultées</h4>
    ${enCours ? `<p style="margin:0 0 8px"><b>En ce moment :</b> ${esc(enCours.libelle)}${enCours.quoi ? " — " + esc(enCours.quoi) : ""} <span class="petit-gris">(${h.il(ann.en_cours.le)})</span></p>` : '<p class="petit-gris" style="margin:0 0 8px">Aucune page d\'annales ouverte dans les 15 dernières minutes.</p>'}
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px">${h.stat(ann.total ?? 0, "consultations d'annales")}${h.stat(h.duree(ann.secondes || 0), "temps sur les annales")}</div>
    ${hist.length ? `<div class="ad-table-scroll"><table class="ad-table"><thead><tr><th>Action</th><th>Détail</th><th>Quand</th></tr></thead><tbody>${hist.map((x) => { const l = ligneAnnale(x); return `<tr><td>${esc(l.libelle)}</td><td>${esc(l.quoi || "–")}</td><td style="text-align:right;white-space:nowrap">${h.date(l.le)}</td></tr>`; }).join("")}</tbody></table></div>`
      : '<p class="ad-vide">Aucune annale consultée.</p>'}`;
}

/* ---------- Fiche d'un compte (clic sur une ligne) ---------- */
async function ficheCompte(email) {
  document.querySelector(".fenetre-fond.ad-fiche")?.remove();
  const fond = document.createElement("div");
  fond.className = "fenetre-fond ad-fiche";
  fond.innerHTML = '<div class="fenetre fenetre-anc"><h3>Compte</h3><p class="petit-gris">Chargement…</p></div>';
  fond.addEventListener("click", (e) => { if (e.target === fond) fond.remove(); });
  document.body.appendChild(fond);
  const [{ data: d, error }, { data: tps }, { data: ann }, { data: suppr }] = await Promise.all([
    sb.rpc("inscrit_fiche", { p_email: email }),
    sb.rpc("inscrit_temps", { p_email: email }),
    Promise.resolve(sb.rpc("etudiant_annales", { p_email: email })).then((r) => r, () => ({ data: null })),
    Promise.resolve(sb.rpc("admin_compte_supprimable", { p_email: email })).then((r) => r, () => ({ data: false }))
  ]);
  if (!fond.isConnected) return;
  const f = fond.querySelector(".fenetre");
  const fermer = '<div class="actions-serie"><button class="bouton secondaire" id="fi-x">Fermer</button></div>';
  const pied = (payant) => `<div class="actions-serie"><button class="bouton secondaire" id="fi-x">Fermer</button>${payant ? "" : '<button class="bouton danger" id="fi-suppr">Supprimer le compte</button>'}</div>`;
  if (error || !d) { f.innerHTML = `<h3>Compte</h3><p class="ad-vide">Fiche indisponible pour l'instant.</p>${fermer}`; f.querySelector("#fi-x").onclick = () => fond.remove(); return; }
  const date = (x) => x ? new Date(x).toLocaleString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "–";
  const jour = (x) => x ? new Date(x).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "–";
  const il = (x) => { if (!x) return "jamais"; const m = Math.round((Date.now() - new Date(x)) / 60000); return m < 2 ? "à l'instant" : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} j`; };
  const p = d.profil || {}, g = d.progression || {};
  const auj = new Date().toISOString().slice(0, 10);
  const somme = (jours, cle) => (d.activite || []).filter((x) => (new Date(auj) - new Date(x.jour)) / 864e5 < jours).reduce((s, x) => s + (x[cle] || 0), 0);
  const q1 = somme(1, "questions"), q7 = somme(7, "questions"), q30 = somme(30, "questions");
  const b7 = somme(7, "bonnes"), jours7 = (d.activite || []).filter((x) => (new Date(auj) - new Date(x.jour)) / 864e5 < 7 && x.questions > 0).length;
  const jours30 = (d.activite || []).filter((x) => x.questions > 0).length;
  const secJour = new Map((tps?.jours || []).map((x) => [String(x.jour).slice(0, 10), x.secondes]));
  const duree = (s) => { s = Math.round(s || 0); if (s < 60) return s ? "< 1 min" : "0 min"; const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? `${h} h ${String(m).padStart(2, "0")}` : `${m} min`; };
  const tempsSur = (n) => [...secJour].filter(([j]) => (new Date(auj) - new Date(j)) / 864e5 < n).reduce((s, [, v]) => s + v, 0);
  const stat = (n, l) => `<div class="carte" style="padding:10px;text-align:center;flex:1 1 110px"><b style="font-size:1.25rem">${n}</b><br><small class="petit-gris">${l}</small></div>`;
  const abo = d.abonnement?.actif ? `Premium actif${d.abonnement.expiration ? " jusqu'au " + jour(d.abonnement.expiration) : ""}` : d.essai && new Date(d.essai.fin) > new Date() ? `Essai jusqu'au ${jour(d.essai.fin)}` : d.essai ? `Essai terminé le ${jour(d.essai.fin)}` : "Gratuit";
  const NOMS = { inscription: "Inscription", premium_vu: "A vu la page Premium", premiere_question: "Première question", partage: "Partage", agenda_configure: "Agenda configuré", paiement_debute: "Paiement commencé" };
  f.innerHTML = `<h3>${esc([p.prenom, p.nom].filter(Boolean).join(" ") || "Sans nom")}</h3>
    <p class="petit-gris" style="margin:0 0 8px">${esc(email)}${p.pseudo ? " · @" + esc(p.pseudo) : ""}<br>${esc([p.faculte, p.annee ? p.annee + " (année)" : "", p.specialite].filter(Boolean).join(" · ") || "Profil non renseigné")}</p>
    <p style="margin:0 0 8px"><b>${esc(abo)}</b>${(d.achats || []).length ? ` · ${d.achats.map((x) => `${esc(x.formule)} ${(x.montant / 100).toLocaleString("fr-FR")} €${x.rembourse ? " (remboursé)" : ""}`).join(", ")}` : ""}</p>
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">${stat(q1, "questions aujourd'hui")}${stat(q7, "questions sur 7 jours")}${stat(q30, "questions sur 30 jours")}${stat(g.total_questions ?? 0, "questions au total")}</div>
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">${stat(`${jours7}/7`, "jours actifs (7 j)")}${stat(jours30, "jours actifs (30 j)")}${stat(g.streak ?? 0, "jours d'affilée")}${stat(q7 ? Math.round((b7 / q7) * 100) + " %" : "–", "réussite (7 j)")}</div>
    <p class="petit-gris" style="margin:0 0 4px">Créé le ${date(p.cree_le)} · dernière connexion ${il(p.derniere_connexion)} · vu ${il(p.vu_le)} · dernière réponse ${il(d.derniere_reponse)}</p>
    <h4 style="margin:10px 0 4px">Temps passé sur le site</h4>
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:4px">${stat(duree(tempsSur(1)), "aujourd'hui")}${stat(duree(tempsSur(7)), "7 derniers jours")}${stat(duree(tempsSur(30)), "30 derniers jours")}</div>
    <p class="petit-gris" style="margin:0 0 10px">${tps?.depuis ? `Mesuré depuis le ${jour(tps.depuis)}, application ouverte et visible (précision d'environ 2 minutes).` : "Mesure en place depuis aujourd'hui : rien d'enregistré pour ce compte avant."}</p>
    <h4 style="margin:10px 0 4px">Matières travaillées</h4>
    ${(d.cours || []).length ? `<div class="ad-table-scroll"><table class="ad-table"><thead><tr><th>Matière</th><th>Questions</th><th>Réussite</th><th>Vu</th></tr></thead><tbody>${d.cours.map((c) => `<tr><td>${esc(c.ue)}</td><td>${c.questions}</td><td>${c.tentatives ? Math.round((c.reussites / c.tentatives) * 100) : 0} %</td><td>${il(c.maj)}</td></tr>`).join("")}</tbody></table></div>` : '<p class="ad-vide">Aucune question répondue.</p>'}
    <h4 style="margin:12px 0 4px">14 derniers jours</h4>
    ${(d.activite || []).length ? `<div class="ad-table-scroll"><table class="ad-table"><tbody>${d.activite.slice(0, 14).map((x) => `<tr><td>${jour(x.jour)}</td><td>${x.questions} questions</td><td>${x.questions ? Math.round((x.bonnes / x.questions) * 100) : 0} % réussite</td><td style="text-align:right">${secJour.has(String(x.jour).slice(0, 10)) ? duree(secJour.get(String(x.jour).slice(0, 10))) : "–"}</td></tr>`).join("")}</tbody></table></div>` : '<p class="ad-vide">Aucune activité sur 30 jours.</p>'}
    <h4 style="margin:12px 0 4px">Actions récentes</h4>
    ${(d.evenements || []).length ? `<div class="ad-table-scroll"><table class="ad-table"><tbody>${d.evenements.map((x) => `<tr><td>${esc(NOMS[x.type] || x.type)}</td><td style="text-align:right">${date(x.le)}</td></tr>`).join("")}</tbody></table></div>` : '<p class="ad-vide">Rien d\'enregistré.</p>'}
    ${blocAnnales(ann, { date, il, duree, stat })}
    ${pied(suppr !== true)}`;
  f.querySelector("#fi-x").onclick = () => fond.remove();
  const bs = f.querySelector("#fi-suppr");
  if (bs) bs.onclick = () => confirmerSuppression(email, [p.prenom, p.nom].filter(Boolean).join(" ") || email, fond);
}

/* ---------- Suppression d'un compte (corbeille de 30 jours) ---------- */
function confirmerSuppression(email, nom, fondFiche) {
  const fond = document.createElement("div");
  fond.className = "fenetre-fond ad-suppr";
  fond.innerHTML = `<div class="fenetre">
    <h3>Supprimer ce compte ?</h3>
    <p style="margin:0 0 6px"><b>${esc(nom)}</b><br><span class="petit-gris">${esc(email)}</span></p>
    <p class="petit-gris" style="margin:0 0 10px">Le compte part à la corbeille : la connexion est bloquée immédiatement et il disparaît des listes, mais rien n'est effacé pendant <b>30 jours</b>. Tu peux le restaurer à tout moment jusque-là. Passé ce délai, il est supprimé définitivement avec toutes ses données.</p>
    <div class="champ"><label for="sp-motif">Motif (facultatif, pour ta mémoire)</label><input id="sp-motif" type="text" maxlength="200" placeholder="ex. deuxième compte pour un nouvel essai"></div>
    <p id="sp-err" class="petit-gris" style="color:var(--rouge);margin:8px 0 0;display:none"></p>
    <div class="actions-serie"><button class="bouton secondaire" id="sp-non">Annuler</button><button class="bouton danger" id="sp-oui">Mettre à la corbeille</button></div>
  </div>`;
  fond.addEventListener("click", (e) => { if (e.target === fond) fond.remove(); });
  document.body.appendChild(fond);
  fond.querySelector("#sp-non").onclick = () => fond.remove();
  const b = fond.querySelector("#sp-oui");
  b.onclick = async () => {
    b.disabled = true; b.textContent = "Suppression…";
    const motif = fond.querySelector("#sp-motif").value.trim();
    const { data, error } = await sb.rpc("admin_supprimer_compte", { p_email: email, p_motif: motif || null });
    if (error) {
      const err = fond.querySelector("#sp-err");
      err.textContent = /payant/.test(error.message) ? "Ce compte a payé : la suppression est refusée." : error.message;
      err.style.display = "";
      b.disabled = false; b.textContent = "Mettre à la corbeille";
      return;
    }
    fond.remove();
    fondFiche?.remove();
    remplirInscrits();
    fenetreCorbeille(`Compte mis à la corbeille, purge le ${new Date(data).toLocaleDateString("fr-FR")}.`);
  };
}

/* ---------- Corbeille ---------- */
async function fenetreCorbeille(message) {
  document.querySelector(".fenetre-fond.ad-corb")?.remove();
  const fond = document.createElement("div");
  fond.className = "fenetre-fond ad-corb";
  fond.innerHTML = '<div class="fenetre fenetre-anc"><h3>Corbeille</h3><p class="petit-gris">Chargement…</p></div>';
  fond.addEventListener("click", (e) => { if (e.target === fond) fond.remove(); });
  document.body.appendChild(fond);
  const f = fond.querySelector(".fenetre");
  const dessiner = async () => {
    const { data, error } = await sb.rpc("admin_corbeille");
    if (!fond.isConnected) return;
    const liste = error || !Array.isArray(data)
      ? `<p class="ad-vide">${esc(error?.message || "Corbeille indisponible pour l'instant.")}</p>`
      : data.length
        ? (data.map((c) => `<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;border-top:1px solid var(--trait);padding:10px 0">
            <div style="flex:1 1 180px;min-width:0">
              <div style="word-break:break-all">${esc(c.email || "")}</div>
              <span class="petit-gris">${[[c.prenom, c.nom].filter(Boolean).join(" "),
                "mis le " + new Date(c.mis_le).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }),
                c.jours > 0 ? `purge dans ${c.jours} j` : "purge imminente",
                c.motif ? esc(c.motif) : null].filter(Boolean).join(" \u00b7 ")}</span>
            </div>
            <button class="bouton secondaire" data-rest="${esc(c.email || "")}" style="padding:6px 12px;width:auto;flex:0 0 auto">Restaurer</button>
          </div>`).join(""))
        : '<p class="ad-vide">Aucun compte à la corbeille.</p>';
    f.innerHTML = `<h3>Corbeille</h3>
      ${message ? `<p class="petit-gris" style="margin:0 0 8px">${esc(message)}</p>` : ""}
      <p class="petit-gris" style="margin:0 0 10px">Les comptes payés ne peuvent pas être supprimés. Un compte à la corbeille ne peut plus se connecter et sort des listes et des classements ; il est effacé définitivement 30 jours après sa mise à la corbeille.</p>
      ${liste}
      <div class="actions-serie"><button class="bouton secondaire" id="cb-x">Fermer</button></div>`;
    f.querySelector("#cb-x").onclick = () => fond.remove();
    f.querySelectorAll("button[data-rest]").forEach((b) => {
      b.onclick = async () => {
        b.disabled = true; b.textContent = "…";
        const { error: e2 } = await sb.rpc("admin_restaurer_compte", { p_email: b.dataset.rest });
        if (e2) { b.disabled = false; b.textContent = "Restaurer"; return; }
        message = "Compte restauré.";
        remplirInscrits();
        dessiner();
      };
    });
  };
  await dessiner();
}


/* ---------- Qui est en ligne (réservé au créateur) ---------- */
async function fenetreEnLigne() {
  document.querySelector(".fenetre-fond.ad-ligne")?.remove();
  const fond = document.createElement("div");
  fond.className = "fenetre-fond ad-ligne";
  fond.innerHTML = '<div class="fenetre fenetre-anc"><h3>En ligne</h3><p class="petit-gris">Chargement…</p></div>';
  fond.addEventListener("click", (e) => { if (e.target === fond) fond.remove(); });
  document.body.appendChild(fond);
  let minutes = 5;
  const heure = (d) => new Date(d).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const depuis = (d) => { const m = Math.round((Date.now() - new Date(d)) / 60000); return m < 1 ? "à l'instant" : m < 60 ? `il y a ${m} min` : `à ${heure(d)}`; };
  const charger = async () => {
    const { data, error } = await sb.rpc("en_ligne_detail", { p_minutes: minutes });
    if (!fond.isConnected) return;
    if (error || !data) { fond.querySelector(".fenetre").innerHTML = '<h3>En ligne</h3><p class="ad-vide">Liste indisponible pour l\'instant.</p><div class="actions-serie"><button class="bouton secondaire" id="ol-x">Fermer</button></div>'; fond.querySelector("#ol-x").onclick = () => fond.remove(); return; }
    const anonymes = data.visiteurs.filter((v) => !v.connecte);
    const nbConnectes = data.visiteurs.length - anonymes.length;
    fond.querySelector(".fenetre").innerHTML = `<h3>En ligne</h3>
      <div class="puces">${[[5, "5 min"], [30, "30 min"], [1440, "24 h"]].map(([m, l]) => `<button type="button" class="puce ${minutes === m ? "actif" : ""}" data-m="${m}">${l}</button>`).join("")}</div>
      <h4 style="margin:6px 0">Comptes (${data.comptes.length})</h4>
      ${data.comptes.length ? `<div class="ad-table-scroll"><table class="ad-table"><tbody>${data.comptes.map((c) => {
          // Les comptes vus à l'instant ressortent : point vert et nom plus gras. Les autres
          // restent en graisse normale, sinon tout est en gras et plus rien ne se repère.
          const frais = Date.now() - new Date(c.vu_le) < 2 * 60 * 1000;
          const nom = esc([c.prenom, c.nom].filter(Boolean).join(" ") || "Sans nom");
          return `<tr class="ad-clic" data-fiche="${esc(c.email || "")}" title="Ouvrir la fiche"><td>${frais ? `<span style="color:#0E9F5B;font-size:11px;vertical-align:1px">●</span> <b style="font-weight:800">${nom}</b>` : `<span style="font-weight:500">${nom}</span>`}<br><small class="petit-gris">${esc(c.email || "")}${c.annee ? " · " + esc(c.annee) : ""}</small></td><td style="text-align:right;white-space:nowrap">${frais ? `<b>${depuis(c.vu_le)}</b>` : depuis(c.vu_le)} <span class="petit-gris">›</span></td></tr>`;
        }).join("")}</tbody></table></div>`
        : '<p class="ad-vide">Aucun compte sur cette période.</p>'}
      <h4 style="margin:14px 0 6px">Visiteurs non connectés (${anonymes.length})</h4>
      ${anonymes.length ? `<div class="ad-table-scroll"><table class="ad-table"><tbody>${anonymes.slice(0, 60).map((v) => `<tr><td>${esc(v.chemin || "–")}<br><small class="petit-gris">${esc([v.appareil, v.source].filter(Boolean).join(" · "))}</small></td><td style="text-align:right;white-space:nowrap">${depuis(v.vu_le)}</td></tr>`).join("")}</tbody></table></div>` : '<p class="ad-vide">Aucun visiteur anonyme.</p>'}
      <p class="petit-gris" style="margin:10px 0 0">${nbConnectes ? `${nbConnectes} visite${nbConnectes > 1 ? "s" : ""} de comptes connectés dans le décompte du site. ` : ""}Un compte apparaît quand l'appli est ouverte (signal toutes les 2 minutes) ou après une réponse à une question.</p>
      <div class="actions-serie"><button class="bouton secondaire" id="ol-x">Fermer</button><button class="bouton" id="ol-r">Actualiser</button></div>`;
    fond.querySelectorAll("[data-m]").forEach((b) => b.onclick = () => { minutes = Number(b.dataset.m); charger(); });
    // Clic sur un compte en ligne : sa fiche détaillée
    fond.querySelectorAll("[data-fiche]").forEach((tr) => tr.onclick = () => { const e = tr.dataset.fiche; if (e) ficheCompte(e); });
    fond.querySelector("#ol-x").onclick = () => fond.remove();
    fond.querySelector("#ol-r").onclick = charger;
  };
  charger();
}


/* ---------- Annales : matières et sessions les plus consultées ---------- */
async function fenetreAnnales(jours) {
  document.querySelector(".fenetre-fond.ad-ann")?.remove();
  const fond = document.createElement("div");
  fond.className = "fenetre-fond ad-ann";
  fond.innerHTML = '<div class="fenetre fenetre-anc"><h3>Annales consultées</h3><p class="petit-gris">Chargement…</p></div>';
  fond.addEventListener("click", (e) => { if (e.target === fond) fond.remove(); });
  document.body.appendChild(fond);
  let j = jours || 30;
  const charger = async () => {
    const { data, error } = await sb.rpc("annales_stats", { p_jours: j });
    if (!fond.isConnected) return;
    const f = fond.querySelector(".fenetre");
    const fermer = '<div class="actions-serie"><button class="bouton secondaire" id="an-x">Fermer</button></div>';
    if (error || !data) {
      f.innerHTML = `<h3>Annales consultées</h3><p class="ad-vide">Statistiques indisponibles pour l'instant.</p>${fermer}`;
      f.querySelector("#an-x").onclick = () => fond.remove(); return;
    }
    const t = data.par_type || {};
    const total = Object.values(t).reduce((s, n) => s + n, 0);
    const tuile = (n, l) => `<div class="carte" style="padding:10px;text-align:center;flex:1 1 110px"><b style="font-size:1.25rem">${n}</b><br><small class="petit-gris">${l}</small></div>`;
    f.innerHTML = `<h3>Annales consultées</h3>
      <div class="puces">${[7, 30, 90, 365].map((n) => `<button type="button" class="puce ${j === n ? "actif" : ""}" data-j="${n}">${n} jours</button>`).join("")}</div>
      ${total ? `<div style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0">${tuile(t.annales_session || 0, "annales ouvertes")}${tuile(t.annales_matiere || 0, "matières ouvertes")}${tuile(t.annales_page || 0, "visites de la page")}${tuile(t.annales_document || 0, "documents complets")}</div>
      <h4 style="margin:10px 0 4px">Matières les plus consultées</h4>
      <div class="ad-table-scroll"><table class="ad-table"><tbody>${(data.matieres || []).map((m) => `<tr><td>${esc(m.matiere)}</td><td style="text-align:right">${m.consultations}</td></tr>`).join("") || '<tr><td class="ad-vide">—</td></tr>'}</tbody></table></div>
      <h4 style="margin:12px 0 4px">Annales les plus ouvertes</h4>
      <div class="ad-table-scroll"><table class="ad-table"><tbody>${(data.sessions || []).map((s) => `<tr><td>${esc(s.matiere)}<br><small class="petit-gris">${esc(s.session)}</small></td><td style="text-align:right">${s.consultations}</td></tr>`).join("") || '<tr><td class="ad-vide">—</td></tr>'}</tbody></table></div>
      <h4 style="margin:12px 0 4px">Par promo</h4>
      <div class="ad-table-scroll"><table class="ad-table"><tbody>${(data.promos || []).map((p) => `<tr><td>${esc(p.annee)}</td><td style="text-align:right">${p.consultations}</td></tr>`).join("") || '<tr><td class="ad-vide">—</td></tr>'}</tbody></table></div>`
      : '<p class="ad-vide">Rien d\'enregistré sur cette période. Le suivi commence à la mise en ligne des modifications.</p>'}
      ${fermer}`;
    f.querySelectorAll("[data-j]").forEach((b) => b.onclick = () => { j = Number(b.dataset.j); charger(); });
    f.querySelector("#an-x").onclick = () => fond.remove();
  };
  charger();
}

/* ---------- Codes cadeau : accès Premium offert, usage unique (réservé au créateur) ---------- */
async function fenetreCodes() {
  document.querySelector(".fenetre-fond.ad-codes-f")?.remove();
  const fond = document.createElement("div");
  fond.className = "fenetre-fond ad-codes-f";
  fond.innerHTML = '<div class="fenetre fenetre-anc"><h3>Codes cadeau</h3><p class="petit-gris">Chargement…</p></div>';
  fond.addEventListener("click", (e) => { if (e.target === fond) fond.remove(); });
  document.body.appendChild(fond);
  let nouveaux = [];
  const jour = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  const copier = async (texte, bouton) => {
    try { await navigator.clipboard.writeText(texte); bouton.textContent = "Copié ✓"; } catch { bouton.textContent = "Sélectionne et copie"; }
  };
  const charger = async () => {
    const { data, error } = await sb.rpc("codes_cadeau_admin");
    if (!fond.isConnected) return;
    const liste = data || [];
    fond.querySelector(".fenetre").innerHTML = `<h3>Codes cadeau</h3>
      <p class="petit-gris">Chaque code donne un accès Premium gratuit, une seule fois. Il n'est pas compté dans le chiffre d'affaires.</p>
      <div class="champ"><label for="cc-formule">Formule offerte</label><select id="cc-formule"><option value="annee">Année</option><option value="semestre">Semestre</option></select></div>
      <div class="champ"><label for="cc-nb">Nombre de codes</label><input id="cc-nb" type="number" min="1" max="100" value="1"></div>
      <div class="champ"><label for="cc-note">Pour qui ? (facultatif)</label><input id="cc-note" placeholder="ex. concours Instagram, Léa"></div>
      <p class="petit-gris" id="cc-msg" role="status"></p>
      ${nouveaux.length ? `<div class="cc-nouveaux"><b>Codes créés</b>${nouveaux.map((c) => `<code>${esc(c)}</code>`).join("")}<button type="button" class="bouton secondaire" id="cc-copier">Copier tout</button></div>` : ""}
      <h4 style="margin:14px 0 6px">Historique (${liste.length})</h4>
      ${error ? '<p class="ad-vide">Liste indisponible.</p>' : liste.length ? `<div class="ad-table-scroll"><table class="ad-table"><tbody>${liste.map((c) => `<tr><td><code>${esc(c.code)}</code><br><small>${c.formule === "annee" ? "Année" : "Semestre"}${c.note ? " · " + esc(c.note) : ""} · créé le ${jour(c.cree_le)}</small></td><td style="text-align:right;white-space:nowrap">${c.utilise_le ? `Utilisé le ${jour(c.utilise_le)}<br><small>${esc(c.utilise_par_email || "")}</small>` : "Disponible"}</td></tr>`).join("")}</tbody></table></div>` : '<p class="ad-vide">Aucun code pour l\'instant.</p>'}
      <div class="actions-serie"><button class="bouton secondaire" id="cc-x">Fermer</button><button class="bouton" id="cc-creer">Créer</button></div>`;
    fond.querySelector("#cc-x").onclick = () => fond.remove();
    fond.querySelector("#cc-copier")?.addEventListener("click", (e) => copier(nouveaux.join("\n"), e.target));
    fond.querySelector("#cc-creer").onclick = async (e) => {
      e.target.disabled = true;
      const { data: codes, error: err } = await sb.rpc("creer_codes_cadeau", { p_formule: fond.querySelector("#cc-formule").value, p_nombre: Number(fond.querySelector("#cc-nb").value) || 1, p_note: fond.querySelector("#cc-note").value });
      if (err || !codes) { e.target.disabled = false; fond.querySelector("#cc-msg").textContent = "Création impossible : " + (err?.message || "erreur"); return; }
      nouveaux = codes;
      charger();
    };
  };
  charger();
}

/* ---------- Comptes à surveiller ---------- */
async function fenetreSuspects() {
  document.querySelector(".fenetre-fond.ad-susp")?.remove();
  const fond = document.createElement("div");
  fond.className = "fenetre-fond ad-susp";
  fond.innerHTML = '<div class="fenetre fenetre-anc"><h3>Comptes \u00e0 surveiller</h3><p class="petit-gris">Recherche\u2026</p></div>';
  fond.addEventListener("click", (e) => { if (e.target === fond) fond.remove(); });
  document.body.appendChild(fond);
  const f = fond.querySelector(".fenetre");
  const jour = (x) => x ? new Date(x).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "\u2013";
  const dessiner = async (message) => {
    const { data, error } = await sb.rpc("admin_comptes_suspects");
    if (!fond.isConnected) return;
    let corps;
    if (error || !Array.isArray(data)) corps = '<p class="ad-vide">Recherche indisponible pour l\'instant.</p>';
    else if (!data.length) corps = '<p class="ad-vide">Aucun groupe de comptes \u00e0 signaler.</p>';
    else corps = data.map((g) => {
      const triche = g.nb_essais >= 2;
      return `<div class="carte" style="padding:12px;margin-bottom:10px${triche ? ";border-color:var(--rouge)" : ""}">
        <p style="margin:0 0 6px"><b>${esc(g.motif)}</b> \u00b7 <span class="petit-gris">${esc(g.cle)}</span><br>
          <span class="petit-gris">${g.nb_essais >= 2
            ? `<b style="color:var(--rouge)">${g.nb_essais} essais gratuits utilis\u00e9s</b> \u2014 m\u00eame personne, plusieurs essais`
            : g.nb_essais === 1 ? "1 seul essai utilis\u00e9 \u2014 probablement une adresse corrig\u00e9e" : "aucun essai utilis\u00e9"}</span></p>
        ${(g.comptes || []).map((c) => `<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;border-top:1px solid var(--trait);padding:8px 0">
          <div style="flex:1 1 180px;min-width:0">
            <div style="word-break:break-all">${esc(c.email || "")}</div>
            <span class="petit-gris">${[c.prenom ? esc(c.prenom) : null, "créé le " + jour(c.cree_le),
              c.a_paye ? "<b>a payé</b>" : c.corbeille ? "à la corbeille" : c.essai_fin ? "essai jusqu'au " + jour(c.essai_fin) : "sans essai"
            ].filter(Boolean).join(" · ")}</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="bouton secondaire" data-fiche="${esc(c.email || "")}" style="padding:6px 12px;width:auto;flex:0 0 auto">Fiche</button>
            ${c.essai_fin || c.a_paye || c.corbeille ? "" : `<button class="bouton secondaire" data-essai="${esc(c.email || "")}" style="padding:6px 12px;width:auto;flex:0 0 auto">Offrir l'essai</button>`}
          </div>
        </div>`).join("")}
      </div>`;
    }).join("");
    f.innerHTML = `<h3>Comptes \u00e0 surveiller</h3>
      ${message ? `<p class="petit-gris" style="margin:0 0 8px">${esc(message)}</p>` : ""}
      <p class="petit-gris" style="margin:0 0 10px">Comptes qui semblent appartenir \u00e0 la m\u00eame personne : adresse identique une fois les points et les +alias retir\u00e9s, adresse \u00e0 un chiffre pr\u00e8s, ou m\u00eame appareil. La plupart sont des adresses corrig\u00e9es apr\u00e8s une faute de frappe, et un seul des comptes a utilis\u00e9 l'essai : regarde d'abord les groupes en rouge, o\u00f9 l'essai a servi plusieurs fois.</p>
      ${corps}
      <div class="actions-serie"><button class="bouton secondaire" id="sx-x">Fermer</button></div>`;
    f.querySelector("#sx-x").onclick = () => fond.remove();
    f.querySelectorAll("button[data-fiche]").forEach((b) => { b.onclick = () => ficheCompte(b.dataset.fiche); });
    f.querySelectorAll("button[data-essai]").forEach((b) => {
      b.onclick = async () => {
        b.disabled = true; b.textContent = "\u2026";
        const { data, error: e2 } = await sb.rpc("admin_accorder_essai", { p_email: b.dataset.essai });
        if (e2) { b.disabled = false; b.textContent = "Offrir l'essai"; return; }
        dessiner(`Essai accord\u00e9 \u00e0 ${b.dataset.essai} jusqu'au ${new Date(data).toLocaleDateString("fr-FR")}.`);
      };
    });
  };
  await dessiner();
}
