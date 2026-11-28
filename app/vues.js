/* PharmaKix web — coquille, accueil, onglets Cours / Révision / Quiz / Profil, recherche, progression et badges */
"use strict";

/* ---------------------------------------------------------------- Couleurs et icônes (équivalents des symboles de l'appli) */
const COULEURS_IOS = { cyan: "#32ADE6", purple: "#AF52DE", red: "#FF3B30", green: "#34C759", orange: "#FF9500", indigo: "#5856D6",
  teal: "#30B0C7", brown: "#A2845E", mint: "#00C7BE", pink: "#FF2D55", yellow: "#E0A800", blue: "#007AFF", gray: "#8E8E93" };
const couleurNommee = (c) => COULEURS_IOS[c] || (c?.startsWith("#") ? c : "#0D7340");
const EMOJIS = { "lungs.fill": "🫁", "brain.head.profile": "🧠", "brain": "🧠", "heart.fill": "❤️", "allergens.fill": "🦠", "drop.fill": "💧",
  "pills.fill": "💊", "cross.case.fill": "🧰", "bandage.fill": "🩹", "fork.knife": "🍽️", "heart.text.square.fill": "🤰", "hand.raised.fill": "✋",
  "drop.circle.fill": "💧", "building.columns.fill": "🏛️", "books.vertical.fill": "📚", "star.fill": "⭐", "book.fill": "📖",
  "exclamationmark.triangle.fill": "⚠️", "stethoscope": "🩺", "magnifyingglass": "🔍", "leaf.fill": "🌿", "person.2.fill": "👥",
  "checkmark.seal.fill": "✅", "calendar": "📅", "syringe.fill": "💉", "shield.fill": "🛡️", "questionmark.bubble.fill": "💬",
  "lightbulb.fill": "💡", "camera.macro": "🌱", "exclamationmark.shield.fill": "⚠️", "checkmark.shield.fill": "🛡️", "doc.text.fill": "📄" };
const emoji = (icone, defaut = "📘") => EMOJIS[icone] || defaut;

/* ---------------------------------------------------------------- Contenus chargés à la demande */
const cacheContenu = {};
function contenu(cle, fabrique) {
  if (!cacheContenu[cle]) cacheContenu[cle] = fabrique().catch((e) => { delete cacheContenu[cle]; throw e; });
  return cacheContenu[cle];
}
const tout = (table, colonnes = "*", ordre) => () => chargerTout(() => { let r = sb.from(table).select(colonnes); if (ordre) r = r.order(ordre); return r; });

/* ---------------------------------------------------------------- Progression partagée avec l'appli */
async function chargerExtras() {
  const uid = etat.session.user.id;
  const [prog, notes] = await Promise.all([
    sb.from("progression").select("*").eq("user_id", uid).maybeSingle(),
    sb.from("notes_lecon").select("lecon, texte, maj")
  ]);
  etat.progression = prog.data || { lecons_terminees: [], medicaments_difficiles: [], fiches_apprises: [], streak_jours: 0, derniere_ouverture: null };
  for (const k of ["lecons_terminees", "medicaments_difficiles", "fiches_apprises", "medicaments_rates"]) etat.progression[k] = etat.progression[k] || [];
  etat.notes = {};
  (notes.data || []).forEach((n) => (etat.notes[n.lecon] = n.texte));
  // Série de jours : un jour d'ouverture de plus si la dernière visite date d'hier
  const jour = (d) => d.toISOString().slice(0, 10);
  const aujourdhui = jour(new Date());
  const hier = jour(new Date(Date.now() - 864e5));
  const p = etat.progression;
  if (p.derniere_ouverture !== aujourdhui) {
    p.streak_jours = p.derniere_ouverture === hier ? (p.streak_jours || 0) + 1 : 1;
    p.derniere_ouverture = aujourdhui;
    majProgression({ streak_jours: p.streak_jours, derniere_ouverture: aujourdhui });
  }
}
async function majProgression(champs) {
  Object.assign(etat.progression, champs);
  if (!etat.session) return;
  await sb.from("progression").update({ ...champs, updated_at: new Date().toISOString() }).eq("user_id", etat.session.user.id);
}
function basculerDansListe(champ, valeur) {
  const liste = new Set(etat.progression[champ] || []);
  liste.has(valeur) ? liste.delete(valeur) : liste.add(valeur);
  majProgression({ [champ]: [...liste] });
  return liste.has(valeur);
}
function finDeSerie(justes, total) {
  const n = Number(localStorage.getItem("seriesFinies") || 0) + 1;
  localStorage.setItem("seriesFinies", n);
  if (total >= 10 && justes === total) localStorage.setItem("sansFaute", "1");
}

/* ---------------------------------------------------------------- Premium */
const estPremium = () => etat.premium;
function paywall(nom = "Cette fonction") {
  const fond = document.createElement("div");
  fond.className = "fenetre-fond";
  fond.innerHTML = `<div class="fenetre premium-fenetre"><div class="premium-badge">✦ PREMIUM</div>
    <h3>${esc(nom)} fait partie de Premium</h3>
    <p>Avec Premium : tous les cours et QCM de fac, toutes les leçons, les fiches, les cas pratiques et tous les modes de jeu.</p>
    <p class="petit-gris">Premium s'active depuis l'appli PharmaKix sur iPhone et se retrouve automatiquement ici, avec le même compte.</p>
    <button class="bouton" id="pw-ok">J'ai compris</button></div>`;
  document.body.appendChild(fond);
  fond.addEventListener("click", (e) => { if (e.target === fond || e.target.id === "pw-ok") fond.remove(); });
}
const cadenas = (libre) => (libre ? "" : '<span class="cadenas" title="Premium">🔒</span>');

/* ---------------------------------------------------------------- Rendu et navigation */
const ONGLETS = [["accueil", "Accueil"], ["revision", "Révision"], ["cours", "Cours"], ["quiz", "Quiz"], ["profil", "Profil"]];

function rendre() {
  const racine = $("#racine");
  appliquerTheme();
  if (!etat.session) { racine.innerHTML = vueAuth(); brancherAuth(); return; }
  if (!etat.pret) { racine.innerHTML = '<div class="chargement-page"><img src="../logo.svg" alt="" width="64" height="64"><p>Chargement de ton espace…</p></div>'; return; }
  if (!numeroAnnee(etat.profil.annee_etudes) && !ANNEES.slice(5).includes(etat.profil.annee_etudes)) { racine.innerHTML = vueChoixEtudes(); brancherChoixEtudes(); return; }
  const [chemin, requete] = location.hash.replace(/^#\/?/, "").split("?");
  const route = (chemin || "accueil").split("/").map(decodeURIComponent);
  const onglet = route[0];
  racine.innerHTML = coquille(onglet);
  brancherCoquille();
  const zone = $(".principal-contenu");
  const vues = { accueil: vueAccueil, cours: vueCours, revision: vueRevision, quiz: vueQuiz, profil: vueProfil, recherche: vueRecherche };
  const vue = vues[onglet] || vueAccueil;
  Promise.resolve(vue(zone, route.slice(1), new URLSearchParams(requete || ""))).catch((e) => {
    console.error(e);
    zone.innerHTML = '<div class="vide">Impossible de charger cette page. Vérifie ta connexion puis réessaie.</div>';
  });
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", () => {
  // Changer de page ferme une série ou un jeu resté ouvert
  if ($("#couche").innerHTML) { $("#couche").innerHTML = ""; document.body.style.overflow = ""; }
  if (etat.session && etat.pret) rendre();
});

function coquille(onglet) {
  const dues = nombreDues();
  const lien = ([id, nom], cls) => `<a class="${cls} ${onglet === id ? "actif" : ""}" href="#/${id}">${ICONES[id]}<span>${nom}</span>${id === "revision" && dues ? `<span class="pastille">${dues}</span>` : ""}</a>`;
  const p = etat.progression || {};
  const initiale = (etat.profil.prenom || etat.session.user.email || "?")[0].toUpperCase();
  return `<div class="appli">
    <aside class="barre-laterale"><a class="logo" href="#/accueil"><img src="../logo.svg" alt="">PharmaKix</a>
      ${ONGLETS.map((l) => lien(l, "nav-lien")).join("")}
      <div class="bas"><a class="mini-profil" href="#/profil"><span class="avatar">${esc(initiale)}</span>
        <span><b>${esc(etat.profil.prenom || "Mon profil")}</b><small>${etat.premium ? "Premium ✦" : "Version gratuite"}</small></span></a></div></aside>
    <main class="principal">
      <div class="barre-haut"><a class="logo-mobile-haut" href="#/accueil"><img src="../logo.svg" alt="">PharmaKix</a>
        <form class="recherche-globale" id="form-recherche" role="search"><span>🔍</span>
          <input id="champ-recherche" type="search" placeholder="Rechercher un médicament, une leçon, un cours…" autocomplete="off"></form>
        <span class="flamme" title="Jours de suite">🔥 ${p.streak_jours || 1}</span></div>
      <div class="principal-contenu"></div></main>
    <nav class="barre-bas">${ONGLETS.map((l) => lien(l, "")).join("")}</nav></div>`;
}
function brancherCoquille() {
  $("#form-recherche").addEventListener("submit", (e) => {
    e.preventDefault();
    const q = $("#champ-recherche").value.trim();
    if (q) location.hash = "#/recherche?q=" + encodeURIComponent(q);
  });
}

/* Composants communs */
const tuile = ({ href, id, titre, detail, icone, couleur, libre = true }) =>
  `<${href ? `a href="${href}"` : `button type="button" ${id ? `id="${id}"` : ""}`} class="tuile" style="--c:${couleur}">
    <span class="tuile-ic">${icone}</span><span class="tuile-txt"><b>${titre}</b><small>${detail}</small></span>${cadenas(libre)}</${href ? "a" : "button"}>`;
const titreSection = (texte, icone, couleur = "var(--accent-txt)") => `<h2 class="section-titre" style="--c:${couleur}"><span>${icone}</span>${texte}</h2>`;
const entete = (sur, titre, texte = "", couleur) => `<div class="entete-page"><div class="sur" ${couleur ? `style="color:${couleur}"` : ""}>${sur}</div><h1>${titre}</h1>${texte ? `<p>${texte}</p>` : ""}</div>`;

/* ---------------------------------------------------------------- Accueil */
async function vueAccueil(zone) {
  const prenom = etat.profil.prenom;
  const h = new Date().getHours();
  const salut = h < 5 || h >= 18 ? "Bonsoir" : "Bonjour";
  const dues = nombreDues(), erreurs = nombreErreurs();
  const defiFait = localStorage.getItem("defiFait") === new Date().toDateString();
  const derniere = JSON.parse(localStorage.getItem("derniereLecon") || "null");
  const serie = etat.progression?.streak_jours || 1;
  zone.innerHTML = `
    <div class="accueil-haut"><div><div class="sur">${new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</div>
      <h1>${salut}${prenom ? ", " + esc(prenom) : ""} 👋</h1>
      <p class="gris">🔥 ${serie} jour${serie > 1 ? "s" : ""} de suite · ${esc(etat.profil.annee_etudes)} · semestre ${semestreEnCours()}</p></div></div>
    <div class="grille-accueil">
      <div class="carte carte-heros defi"><div class="etiq">⚡ Défi du jour</div>
        <h3>${defiFait ? "Défi réussi aujourd'hui ✓" : "5 questions de ton année"}</h3>
        <p>${defiFait ? "Reviens demain pour un nouveau défi." : "Les mêmes questions pour toute ta promo, aujourd'hui seulement."}</p>
        <button class="bouton" id="lancer-defi">${defiFait ? "Le refaire" : "Relever le défi"}</button></div>
      <div class="carte med-jour" id="med-jour"><div class="etiq vert">💊 Médicament du jour</div><div class="squelette"></div></div>
    </div>
    <div class="grille-stats">
      <a class="stat" href="#/revision"><span class="stat-ic" style="--c:#0D7340">🗓️</span><b>${dues}</b><small>à revoir aujourd'hui</small></a>
      <a class="stat" href="#/revision/erreurs"><span class="stat-ic" style="--c:#FF3B30">↩︎</span><b>${erreurs}</b><small>erreurs à reprendre</small></a>
      <a class="stat" href="#/cours/lecons"><span class="stat-ic" style="--c:#5856D6">📖</span><b>${etat.progression?.lecons_terminees.length || 0}</b><small>leçons terminées</small></a>
      <a class="stat" href="#/profil"><span class="stat-ic" style="--c:#FF9500">✓</span><b>${Object.keys(etat.suivis).length}</b><small>questions travaillées</small></a>
    </div>
    ${derniere ? `<a class="carte continuer" href="#/cours/lecons/${encodeURIComponent(derniere.matiere)}/${encodeURIComponent(derniere.id)}">
      <span class="tuile-ic" style="--c:#0D7340">▶</span><span><small class="gris">Reprendre ta leçon</small><b>${esc(derniere.nom)}</b></span><span class="fin">›</span></a>` : ""}
    ${titreSection("Mes matières de fac", "🎓")}
    <div class="grille" id="mes-matieres"></div>
    ${titreSection("Le saviez-vous ?", "💡", "#FF9500")}
    <div class="carte anecdote" id="anecdote"><div class="squelette"></div></div>`;
  $("#lancer-defi").addEventListener("click", lancerDefi);
  const ues = uesDeLAnnee(etat.annee, semestreEnCours());
  $("#mes-matieres").innerHTML = ues.length ? ues.map(carteMatiere).join("") : `<div class="carte vide" style="grid-column:1/-1">Pas encore de QCM pour ton semestre. <a href="#/cours">Voir toutes les matières</a></div>`;

  const indexDuJour = (n) => { const d = new Date(); return (d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()) % n; };
  contenu("medicaments", tout("medicaments", "*", "nom")).then((meds) => {
    if (!meds.length || !$("#med-jour")) return;
    const m = meds[indexDuJour(meds.length)];
    $("#med-jour").innerHTML = `<div class="etiq vert">💊 Médicament du jour</div><h3>${esc(m.nom)}</h3>
      <p class="gris">${esc(m.classe)}${m.noms_commerciaux?.length ? " · " + esc(m.noms_commerciaux.slice(0, 2).join(", ")) : ""}</p>
      <p>${esc(m.indication)}</p><a class="lien-fleche" href="#/revision/medicaments/${encodeURIComponent(m.id)}">Voir la fiche ›</a>`;
  }).catch(() => {});
  contenu("anecdotes", tout("anecdotes", "titre,texte,icone,couleur", "titre")).then((a) => {
    if (!a.length || !$("#anecdote")) return;
    const x = a[indexDuJour(a.length)];
    $("#anecdote").innerHTML = `<h3>${esc(x.titre)}</h3><p>${esc(x.texte)}</p>`;
  }).catch(() => {});
}

/* ---------------------------------------------------------------- Cours : cours de fac et leçons PharmaKix */
function vueCours(zone, route) {
  if (route[0] === "lecons") return vueLecons(zone, route.slice(1));
  if (route[0] && route[1] && route[2]) return vuePageCours(zone, Number(route[0]), Number(route[1]), Number(route[2]));
  if (route[0]) return vueMatiere(zone, Number(route[0]), route[1] === "classement");
  const annees = [...new Set(etat.ues.filter((u) => etat.resumes.some((r) => r.ue_id === u.id)).map((u) => u.annee))].sort();
  const choix = etat.annee;
  const sems = [1, 2].map((s) => ({ s, ues: uesDeLAnnee(choix, s) })).filter((x) => x.ues.length);
  zone.innerHTML = `${entete("Cours", "Mes cours")}
    <div class="segments"><a class="actif" href="#/cours">🎓 Cours de fac</a><a href="#/cours/lecons">📖 Leçons PharmaKix</a></div>
    <div class="puces">${annees.map((a) => `<button class="puce ${a === choix ? "actif" : ""}" data-a="${a}">${a}<sup>e</sup> année</button>`).join("")}
      <button class="puce ${!choix ? "actif" : ""}" data-a="0">Toutes</button></div>
    ${choix ? sems.map((x) => `${titreSection(`Semestre ${x.s}`, x.s === semestreEnCours() ? "📍" : "📅")}<div class="grille">${x.ues.map(carteMatiere).join("")}</div>`).join("") || '<div class="vide">Pas encore de matière pour cette année.</div>'
      : `<div class="grille">${uesDeLAnnee(0, 0).map(carteMatiere).join("")}</div>`}`;
  zone.querySelectorAll("[data-a]").forEach((b) => b.addEventListener("click", () => {
    etat.annee = Number(b.dataset.a); localStorage.setItem("coursAnnee", etat.annee); rendre();
  }));
}

/* ---------------------------------------------------------------- Révision */
async function vueRevision(zone, route) {
  const sous = { erreurs: vueErreurs, medicaments: vueMedicaments, memos: vueMemos, schemas: vueSchemas, glossaire: vueGlossaire,
    fiches: vueFichesPratiques, calculatrice: vueCalculatrice, notes: vueNotes, difficiles: vueDifficiles };
  if (sous[route[0]]) return sous[route[0]](zone, route.slice(1));
  const dues = Object.values(etat.suivis).filter(estDue);
  const nbErr = nombreErreurs();
  const nbDiff = etat.progression.medicaments_difficiles.length;
  zone.innerHTML = `${entete("Révision", "Réviser")}
    <div class="carte carte-heros"><div class="etiq">🗓️ À revoir aujourd'hui</div>
      <h3>${dues.length ? `${dues.length} question${dues.length > 1 ? "s" : ""} t'attend${dues.length > 1 ? "ent" : ""}` : "Rien à revoir aujourd'hui 🎉"}</h3>
      <p>${dues.length ? "Révision espacée : chaque bonne réponse repousse la question (1, 3, 7, 14 puis 30 jours)." : "Les questions ratées reviennent ici au bon moment."}</p>
      ${dues.length ? '<button class="bouton" id="revoir">Commencer</button>' : ""}</div>
    ${titreSection("Aujourd'hui", "☀️", "#FF9500")}
    <div class="tuiles">
      ${tuile({ href: "#/revision/erreurs", titre: "Mes erreurs", detail: nbErr ? `${nbErr} à reprendre` : "Rien à reprendre", icone: "↩︎", couleur: "#FF3B30" })}
      ${tuile({ href: estPremium() ? "#/revision/difficiles" : null, id: "t-diff", titre: "Liste à réviser", detail: nbDiff ? `${nbDiff} médicament${nbDiff > 1 ? "s" : ""} difficile${nbDiff > 1 ? "s" : ""}` : "Médicaments difficiles", icone: "🔖", couleur: "#FF9500", libre: estPremium() })}
    </div>
    ${titreSection("Apprendre", "📖")}
    <div class="tuiles">
      ${tuile({ href: "#/revision/medicaments", titre: "Fiches médicaments", detail: "Mécanismes, posologies…", icone: "💊", couleur: "#0D7340" })}
      ${tuile({ href: "#/revision/memos", titre: "Mémos", detail: "Astuces pour retenir", icone: "🧠", couleur: "#AF52DE" })}
      ${tuile({ href: "#/revision/schemas", titre: "Schémas et tableaux", detail: "Pour visualiser", icone: "📊", couleur: "#30B0C7" })}
      ${tuile({ href: "#/revision/fiches", titre: "Fiches conseil", detail: "Conseils, plantes, vaccins", icone: "🌿", couleur: "#34C759" })}
      ${tuile({ href: estPremium() ? "#/revision/glossaire" : null, id: "t-glo", titre: "Glossaire", detail: "Termes et abréviations", icone: "📚", couleur: "#007AFF", libre: estPremium() })}
    </div>
    ${titreSection("Outils", "🛠️", "#8E8E93")}
    <div class="tuiles">
      ${tuile({ href: estPremium() ? "#/revision/calculatrice" : null, id: "t-calc", titre: "Calculatrice de doses", detail: "Poids, clairance, perfusion", icone: "🧮", couleur: "#FF9500", libre: estPremium() })}
      ${tuile({ href: "#/revision/notes", titre: "Mes notes", detail: "Tes notes sur les leçons", icone: "📝", couleur: "#FF9500" })}
    </div>`;
  $("#t-diff")?.addEventListener("click", () => paywall("La liste à réviser"));
  $("#t-glo")?.addEventListener("click", () => paywall("Le glossaire"));
  $("#t-calc")?.addEventListener("click", () => paywall("La calculatrice de doses"));
  $("#revoir")?.addEventListener("click", async () => {
    const qs = await questionsParCles(dues.map((s) => s.cle));
    lancerSerie({ titre: "À revoir", questions: melanger(qs).slice(0, 30), couleur: "#0D7340" });
  });
}

/* ---------------------------------------------------------------- Quiz */
function vueQuiz(zone, route) {
  const sous = { chrono: vueChrono, cas: vueCasPratiques, medicaments: vueQuizMedicaments, princeps: vuePrinceps };
  if (sous[route[0]]) return sous[route[0]](zone, route.slice(1));
  zone.innerHTML = `${entete("Quiz", "S'entraîner", "Des séries rapides pour ancrer tes connaissances.")}
    ${titreSection("Cours de fac", "🎓")}
    <div class="tuiles">
      ${tuile({ id: "q-annee", titre: "Série de mon année", detail: `20 questions · ${etat.annee ? etat.annee + "e année" : "toutes les années"}`, icone: "🎯", couleur: "#0D7340" })}
      ${tuile({ id: "q-defi", titre: "Défi du jour", detail: "5 questions, les mêmes pour tous", icone: "⚡", couleur: "#FF9500" })}
      ${tuile({ id: "q-faibles", titre: "Mes points faibles", detail: "Les cours où tu rates le plus", icone: "📉", couleur: "#FF3B30" })}
    </div>
    ${titreSection("Comptoir", "🧑‍⚕️", "#30B0C7")}
    <div class="tuiles">
      ${tuile({ href: "#/quiz/cas/ordonnance", titre: "Analyse d'ordonnances", detail: "Repère ce qui pose problème", icone: "📋", couleur: "#5856D6" })}
      ${tuile({ href: "#/quiz/cas/comptoir", titre: "Cas de comptoir", detail: "Conseiller, orienter", icone: "💬", couleur: "#30B0C7" })}
    </div>
    ${titreSection("Médicaments", "💊")}
    <div class="tuiles">
      ${tuile({ href: "#/quiz/medicaments", titre: "Trouver…", detail: "Classe, indication, mécanisme", icone: "🔎", couleur: "#0D7340" })}
      ${tuile({ href: "#/quiz/princeps", titre: "Princeps ↔ DCI", detail: "Doliprane → paracétamol", icone: "🔁", couleur: "#AF52DE" })}
    </div>
    ${titreSection("Défis", "🏆", "#FF9500")}
    <div class="tuiles">
      ${tuile({ href: "#/quiz/chrono", titre: "Vrai / Faux chrono", detail: "60 secondes, un maximum de bonnes réponses", icone: "⏱️", couleur: "#FF2D55" })}
      ${tuile({ id: "q-duel", titre: "Duels entre amis", detail: "Dans l'appli iPhone", icone: "⚔️", couleur: "#8E8E93" })}
    </div>`;
  $("#q-defi").addEventListener("click", lancerDefi);
  $("#q-duel").addEventListener("click", () => toast("Les duels arrivent bientôt sur le web : ils sont déjà dans l'appli iPhone."));
  $("#q-annee").addEventListener("click", async () => {
    const ues = new Set(uesDeLAnnee(etat.annee, 0).map((u) => u.id));
    const cours = melanger(etat.resumes.filter((r) => ues.has(r.ue_id) && (etat.premium || !r.premium))).slice(0, 8);
    if (!cours.length) return toast("Aucune question accessible.");
    toast("Préparation de la série…");
    let qs = [];
    for (const r of cours) qs = qs.concat(melanger(await questionsDuCours(r.ue_id, r.partie_ordre, r.cours_ordre)).slice(0, 4));
    lancerSerie({ titre: "Série de mon année", questions: melanger(qs).slice(0, 20), couleur: "#0D7340" });
  });
  $("#q-faibles").addEventListener("click", async () => {
    // Les questions ratées à la dernière tentative, en priorité celles des cours les moins réussis
    const ratees = Object.values(etat.suivis).filter((s) => !s.derniere_correcte);
    if (!ratees.length) return toast("Aucun point faible repéré pour l'instant. Fais quelques séries !");
    const qs = await questionsParCles(melanger(ratees).slice(0, 20).map((s) => s.cle));
    lancerSerie({ titre: "Mes points faibles", questions: qs, couleur: "#FF3B30" });
  });
}

/* ---------------------------------------------------------------- Profil, statistiques et badges */
function badges() {
  const n = Object.keys(etat.suivis).length;
  const lecons = etat.progression.lecons_terminees.length;
  const serie = etat.progression.streak_jours || 0;
  const cas = Object.keys(JSON.parse(localStorage.getItem("casFaits") || "{}")).length;
  const chrono = Number(localStorage.getItem("chronoRecord") || 0);
  const liste = [
    ["🌱", "Premiers pas", "10 questions travaillées", n >= 10],
    ["⚙️", "Machine à QCM", "100 questions travaillées", n >= 100],
    ["🏅", "Mille réponses", "1 000 questions travaillées", n >= 1000],
    ["📗", "Première leçon", "Terminer une leçon", lecons >= 1],
    ["🎓", "Bon élève", "Terminer 10 leçons", lecons >= 10],
    ["📚", "Rat de bibliothèque", "Terminer 50 leçons", lecons >= 50],
    ["🔥", "Bien lancé", "3 jours de suite", serie >= 3],
    ["📅", "Une semaine pile", "7 jours de suite", serie >= 7],
    ["🗓️", "Un mois sans faillir", "30 jours de suite", serie >= 30],
    ["🧑‍⚕️", "Au comptoir", "Terminer un cas pratique", cas >= 1],
    ["💯", "Sans faute", "Une série de 10+ sans erreur", localStorage.getItem("sansFaute") === "1"],
    ["⚡", "Réflexes", "20 points au vrai/faux chrono", chrono >= 20]
  ];
  return liste;
}

function vueProfil(zone) {
  const p = etat.profil;
  const suivis = Object.values(etat.suivis);
  const justes = suivis.filter((s) => s.derniere_correcte).length;
  const tentatives = suivis.reduce((a, s) => a + s.tentatives, 0);
  const parUe = {};
  suivis.forEach((s) => { const x = (parUe[s.ue_id] ||= { n: 0, j: 0 }); x.n++; if (s.derniere_correcte) x.j++; });
  const b = badges();
  const theme = localStorage.getItem("theme") || "auto";
  zone.innerHTML = `${entete("Profil", esc(p.prenom ? p.prenom + (p.nom ? " " + p.nom : "") : "Mon profil"), `${esc(etat.session.user.email)} · ${esc(p.annee_etudes)}${p.faculte ? " · " + esc(p.faculte) : ""}`)}
    <div class="grille-stats">
      <div class="stat"><span class="stat-ic" style="--c:#FF9500">🔥</span><b>${etat.progression.streak_jours || 1}</b><small>jours de suite</small></div>
      <div class="stat"><span class="stat-ic" style="--c:#0D7340">✓</span><b>${suivis.length}</b><small>questions travaillées</small></div>
      <div class="stat"><span class="stat-ic" style="--c:#007AFF">🎯</span><b>${suivis.length ? Math.round((justes / suivis.length) * 100) : 0} %</b><small>de réussite</small></div>
      <div class="stat"><span class="stat-ic" style="--c:#5856D6">📖</span><b>${etat.progression.lecons_terminees.length}</b><small>leçons terminées</small></div>
    </div>
    ${titreSection("Par matière", "📊")}
    <div class="carte">${Object.keys(parUe).length ? Object.entries(parUe).sort((a, c) => c[1].n - a[1].n).map(([id, x]) => {
      const u = ueParId(id); const pct = Math.round((x.j / x.n) * 100);
      return `<div class="barre-matiere"><span>${esc(u?.nom || "Matière")}</span><div class="barre-prog"><span style="width:${pct}%;background:${teinte(u)}"></span></div><b>${pct} %</b></div>`;
    }).join("") : '<p class="gris">Tes résultats par matière apparaîtront ici après tes premières séries.</p>'}
    <p class="petit-gris">${tentatives} réponses données au total.</p></div>
    ${titreSection(`Mes badges · ${b.filter((x) => x[3]).length}/${b.length}`, "🏅", "#FF9500")}
    <div class="badges">${b.map(([ic, t, d, ok]) => `<div class="badge ${ok ? "" : "eteint"}"><span>${ic}</span><b>${t}</b><small>${d}</small></div>`).join("")}</div>
    ${titreSection("Mes informations", "👤")}
    <div class="carte formulaire">
      <div class="deux-col"><div class="champ"><label for="p-prenom">Prénom</label><input id="p-prenom" value="${esc(p.prenom)}"></div>
      <div class="champ"><label for="p-nom">Nom</label><input id="p-nom" value="${esc(p.nom)}"></div></div>
      <div class="deux-col"><div class="champ"><label for="p-annee">Année d'études</label><select id="p-annee">${ANNEES.map((a) => `<option ${p.annee_etudes === a ? "selected" : ""}>${esc(a)}</option>`).join("")}</select></div>
      <div class="champ"><label for="p-fac">Faculté</label><select id="p-fac">${FACULTES.map((f) => `<option ${p.faculte === f ? "selected" : ""}>${esc(f)}</option>`).join("")}</select></div></div>
      <p class="petit-gris">Ton année sert à t'ouvrir les bons cours, à tirer le défi du jour et à te classer avec ta promo.</p>
      <button class="bouton petit" id="p-ok">Enregistrer</button></div>
    ${titreSection("Réglages", "⚙️", "#8E8E93")}
    <div class="carte formulaire">
      <div class="champ"><label>Apparence</label><div class="segments petit">${[["auto", "Automatique"], ["clair", "Clair"], ["sombre", "Sombre"]].map(([v, n]) => `<button data-theme="${v}" class="${theme === v ? "actif" : ""}">${n}</button>`).join("")}</div></div>
      <div class="champ"><label>Abonnement</label><p style="margin:0">${etat.premium ? "Premium actif ✦ — tout est débloqué." : "Version gratuite : le premier cours de chaque matière, la première leçon et les contenus gratuits. Premium s'active depuis l'appli iPhone et fonctionne aussi ici."}</p></div>
    </div>
    ${titreSection("Compte", "🔐", "#8E8E93")}
    <div class="carte formulaire">
      <div class="champ"><label for="p-mdp">Nouveau mot de passe</label><div class="ligne"><input id="p-mdp" type="password" autocomplete="new-password" placeholder="6 caractères minimum"><button class="bouton petit secondaire" id="p-mdp-ok">Modifier</button></div></div>
      <div class="actions-compte">
        <button class="bouton petit secondaire" id="p-export">Exporter mes données</button>
        <button class="bouton petit secondaire" id="p-deco">Se déconnecter</button>
        <button class="bouton petit danger" id="p-suppr">Supprimer mon compte</button></div>
      <p class="petit-gris">La suppression efface définitivement ton compte et ta progression. Elle n'annule pas un abonnement en cours : résilie-le depuis l'appli.</p></div>`;
  $("#p-ok").addEventListener("click", async () => {
    const maj = { prenom: $("#p-prenom").value.trim(), nom: $("#p-nom").value.trim(), annee_etudes: $("#p-annee").value, faculte: $("#p-fac").value };
    const { error } = await sb.from("profils").update(maj).eq("id", etat.session.user.id);
    if (error) return toast("Enregistrement impossible.");
    Object.assign(etat.profil, maj);
    etat.annee = numeroAnnee(maj.annee_etudes); localStorage.setItem("coursAnnee", etat.annee);
    toast("Profil enregistré ✓");
    rendre();
  });
  zone.querySelectorAll("[data-theme]").forEach((x) => x.addEventListener("click", () => { localStorage.setItem("theme", x.dataset.theme); rendre(); }));
  $("#p-mdp-ok").addEventListener("click", async () => {
    const mdp = $("#p-mdp").value;
    if (mdp.length < 6) return toast("6 caractères minimum.");
    const { error } = await sb.auth.updateUser({ password: mdp });
    toast(error ? traduire(error) : "Mot de passe modifié ✓");
    $("#p-mdp").value = "";
  });
  $("#p-export").addEventListener("click", () => {
    const donnees = { exporte_le: new Date().toISOString(), email: etat.session.user.email, profil: etat.profil, progression: etat.progression,
      suivi_cours: Object.values(etat.suivis), notes: etat.notes };
    const lien = document.createElement("a");
    lien.href = URL.createObjectURL(new Blob([JSON.stringify(donnees, null, 2)], { type: "application/json" }));
    lien.download = "pharmakix-mes-donnees.json";
    lien.click();
  });
  $("#p-deco").addEventListener("click", async () => { await envoyerSuivi(); await sb.auth.signOut(); });
  $("#p-suppr").addEventListener("click", async () => {
    if (prompt("Pour supprimer définitivement ton compte, tape SUPPRIMER") !== "SUPPRIMER") return;
    const { error } = await sb.rpc("supprimer_mon_compte");
    if (error) return toast("Suppression impossible, réessaie.");
    await sb.auth.signOut();
  });
}

function appliquerTheme() {
  const t = localStorage.getItem("theme") || "auto";
  document.documentElement.dataset.theme = t;
}

/* ---------------------------------------------------------------- Recherche globale */
async function vueRecherche(zone, route, params) {
  const q = (params.get("q") || "").trim();
  const norm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const nq = norm(q);
  zone.innerHTML = `${entete("Recherche", `« ${esc(q)} »`)}<div id="res"><div class="vide">Recherche…</div></div>`;
  if ($("#champ-recherche")) $("#champ-recherche").value = q;
  const [meds, lecons, glo] = await Promise.all([
    contenu("medicaments", tout("medicaments", "*", "nom")).catch(() => []),
    contenu("pathologies", tout("pathologies", "id,matiere_id,nom,icone,description,duree_minutes,ordre", "ordre")).catch(() => []),
    contenu("glossaire", tout("glossaire", "terme,definition,categorie", "terme")).catch(() => [])
  ]);
  const rMeds = meds.filter((m) => norm(m.nom).includes(nq) || (m.noms_commerciaux || []).some((n) => norm(n).includes(nq)) || norm(m.classe).includes(nq)).slice(0, 12);
  const rLecons = lecons.filter((l) => norm(l.nom).includes(nq) || norm(l.description).includes(nq)).slice(0, 12);
  const rCours = etat.resumes.filter((r) => norm(r.cours).includes(nq)).slice(0, 12);
  const rGlo = glo.filter((g) => norm(g.terme).includes(nq)).slice(0, 8);
  const bloc = (titre, items) => (items.length ? `${titreSection(titre, "›")}<div class="carte sans-pad liste-cours">${items.join("")}</div>` : "");
  const total = rMeds.length + rLecons.length + rCours.length + rGlo.length;
  $("#res").innerHTML = total ? [
    bloc("Médicaments", rMeds.map((m) => `<a href="#/revision/medicaments/${encodeURIComponent(m.id)}"><span class="num" style="background:#0D7340">💊</span><span><div class="t">${esc(m.nom)}</div><div class="s">${esc(m.classe)}${m.noms_commerciaux?.length ? " · " + esc(m.noms_commerciaux.join(", ")) : ""}</div></span></a>`)),
    bloc("Leçons PharmaKix", rLecons.map((l) => `<a href="#/cours/lecons/${encodeURIComponent(l.matiere_id)}/${encodeURIComponent(l.id)}"><span class="num" style="background:#5856D6">${emoji(l.icone)}</span><span><div class="t">${esc(l.nom)}</div><div class="s">${esc(l.description || "")}</div></span></a>`)),
    bloc("Cours de fac", rCours.map((r) => { const u = ueParId(r.ue_id); return `<a href="#/cours/${r.ue_id}/${r.partie_ordre}/${r.cours_ordre}"><span class="num" style="background:${teinte(u)}">${r.cours_ordre}</span><span><div class="t">${esc(r.cours)}</div><div class="s">${esc(u?.nom || "")}</div></span></a>`; })),
    bloc("Glossaire", rGlo.map((g) => `<a href="#/revision/glossaire?q=${encodeURIComponent(g.terme)}"><span class="num" style="background:#007AFF">Aa</span><span><div class="t">${esc(g.terme)}</div><div class="s">${esc(g.definition).slice(0, 120)}</div></span></a>`))
  ].join("") : '<div class="carte vide">Aucun résultat. Essaie un autre mot (DCI, nom commercial, pathologie…).</div>';
}
