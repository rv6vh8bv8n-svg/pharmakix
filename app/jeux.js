/* PharmaKix web — modes de jeu : vrai/faux chrono, cas pratiques, quiz médicaments, princeps ↔ DCI */
"use strict";

/* Une partie gratuite par jour et par mode pour les non-abonnés (comme dans l'appli) */
const cleGratuit = (mode) => `gratuit-${mode}-${new Date().toDateString()}`;
const gratuitDispo = (mode) => estPremium() || !localStorage.getItem(cleGratuit(mode));
const consommerGratuit = (mode) => { if (!estPremium()) localStorage.setItem(cleGratuit(mode), "1"); };

function carteMode({ titre, detail, icone, couleur, mode, bouton = "Commencer", record }) {
  const ok = gratuitDispo(mode);
  return `<div class="carte carte-mode" style="--c:${couleur}"><span class="mode-ic">${icone}</span><h2>${titre}</h2><p class="gris">${detail}</p>
    ${record ? `<p class="record">🏆 Record : <b>${record}</b></p>` : ""}
    <button class="bouton" id="jouer" style="background:${couleur}">${ok ? bouton : "🔒 " + bouton + " (Premium)"}</button>
    ${!estPremium() ? `<p class="petit-gris">${ok ? "1 partie gratuite aujourd'hui" : "Partie gratuite du jour faite. Reviens demain ou passe Premium."}</p>` : ""}</div>`;
}

/* ---------------------------------------------------------------- Vrai / Faux chrono */
/* Thèmes des questions vrai/faux → matières de fac concernées (ue.id) */
const THEMES_VF = { cardio: [7], infectio: [6, 14], neuro: [17], metabolique: [19], immuno: [18, 8], ages: [5], toxico: [9, 16],
  officine: [10, 34, 33, 37, 38, 39, 40], pk: [16], pathologies: [12, 11, 15, 13] };
async function vueChrono(zone) {
  const record = Number(localStorage.getItem("chronoRecord") || 0);
  const tous = await contenu("vraifaux", tout("questions_vrai_faux", "enonce,bonne_reponse,explication,theme"));
  const themesUe = (u) => Object.keys(THEMES_VF).filter((th) => THEMES_VF[th].includes(u.id));
  // Les matières de ton année qui ont des questions ; sinon, toutes celles qui en ont
  const dispo = (annee) => uesDeLAnnee(annee, 0).filter((u) => themesUe(u).some((th) => tous.some((q) => q.theme === th)));
  let ues = dispo(etat.annee);
  if (!ues.length) ues = dispo(0);
  const sauve = (() => { try { return JSON.parse(localStorage.getItem("chronoMatieres") || "[]"); } catch { return []; } })();
  const choisies = new Set(sauve.filter((id) => ues.some((u) => u.id === id)));
  const questionsDe = () => {
    if (!choisies.size) return tous;
    const th = new Set(ues.filter((u) => choisies.has(u.id)).flatMap(themesUe));
    return tous.filter((q) => th.has(q.theme));
  };
  zone.innerHTML = `<a class="retour" href="#/quiz">‹ Quiz</a>${carteMode({ titre: "Vrai / Faux chrono", detail: "60 secondes pour enchaîner un maximum de bonnes réponses. Une erreur coûte 3 secondes et 2 points : réfléchis avant de répondre.", icone: "⏱️", couleur: "#FF2D55", mode: "chrono", bouton: "Lancer le chrono", record })}
    ${ues.length ? `<div class="carte" style="margin-top:14px"><h3 style="margin-top:0">Quelles matières ?</h3>
      <p class="gris" style="margin-top:0">Choisis une ou plusieurs matières. Sans choix, toutes les matières sont mélangées.</p>
      <div class="puces" id="vf-ues">${ues.map((u) => `<button class="puce" data-u="${u.id}">${esc(u.nom)}</button>`).join("")}</div>
      <p class="petit-gris" id="vf-info"></p></div>` : ""}`;
  const maj = () => {
    zone.querySelectorAll("[data-u]").forEach((b) => b.classList.toggle("actif", choisies.has(Number(b.dataset.u))));
    const info = $("#vf-info");
    if (info) info.textContent = choisies.size ? `${questionsDe().length} affirmations dans ${choisies.size} matière${choisies.size > 1 ? "s" : ""}.` : `Toutes les matières · ${tous.length} affirmations.`;
  };
  zone.querySelectorAll("[data-u]").forEach((b) => b.addEventListener("click", () => {
    const id = Number(b.dataset.u); choisies.has(id) ? choisies.delete(id) : choisies.add(id);
    try { localStorage.setItem("chronoMatieres", JSON.stringify([...choisies])); } catch {}
    maj();
  }));
  maj();
  $("#jouer").addEventListener("click", () => {
    if (!gratuitDispo("chrono")) return paywall("Une nouvelle partie");
    const qs = questionsDe();
    if (!qs.length) return toast("Questions indisponibles.");
    consommerGratuit("chrono");
    partieChrono(melanger(qs));
  });
}
function partieChrono(questions) {
  const couche = $("#couche");
  document.body.style.overflow = "hidden";
  let i = 0, points = 0, serie = 0, fin = Date.now() + 60000, minuterie, ratees = [], affichee = Date.now();
  const fermer = () => { clearInterval(minuterie); couche.innerHTML = ""; document.body.style.overflow = ""; rendre(); };
  const terminer = () => {
    clearInterval(minuterie);
    const record = Number(localStorage.getItem("chronoRecord") || 0);
    if (points > record) localStorage.setItem("chronoRecord", points);
    couche.innerHTML = `<div class="plein" style="--teinte:#FF2D55"><div class="plein-entete"><button class="bouton discret" id="x">✕ Fermer</button><b>Vrai / Faux chrono</b></div>
      <div class="plein-corps resultat"><div class="score">${points}</div><h2>${points > record ? "Nouveau record ! 🏆" : "points"}</h2>
      ${ratees.length ? `<div class="carte" style="text-align:left;margin-top:20px"><h3>À retenir</h3>${ratees.slice(0, 6).map((q) => `<p><b>${q.bonne_reponse ? "VRAI" : "FAUX"}</b> · ${esc(q.enonce)}${q.explication ? `<br><span class="gris">${esc(q.explication)}</span>` : ""}</p>`).join("")}</div>` : ""}
      <div class="actions-serie" style="justify-content:center"><button class="bouton petit secondaire" id="x2">Terminer</button></div></div></div>`;
    $("#x").onclick = fermer; $("#x2").onclick = fermer;
  };
  const affiche = (flash) => {
    affichee = Date.now();
    const q = questions[i % questions.length];
    const reste = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
    couche.innerHTML = `<div class="plein chrono ${flash || ""}" style="--teinte:#FF2D55">
      <div class="plein-entete"><button class="bouton discret" id="x">✕</button><div class="prog"><span id="temps" style="width:${(reste / 60) * 100}%"></span></div><b id="sec">${reste}s</b></div>
      <div class="plein-corps"><div class="chrono-score"><span>⭐ ${points}</span>${serie >= 3 ? `<span class="combo">🔥 x${serie}</span>` : ""}</div>
        <div class="enonce grand">${esc(q.enonce)}</div>
        <div class="vf"><button class="bouton vf-faux" data-r="0">✗ Faux</button><button class="bouton vf-vrai" data-r="1">✓ Vrai</button></div>
        <p class="petit-gris" style="text-align:center">Raccourcis clavier : ← faux · → vrai</p></div></div>`;
    $("#x").onclick = () => { if (confirm("Arrêter la partie ?")) fermer(); };
    couche.querySelectorAll("[data-r]").forEach((b) => b.addEventListener("click", () => repondre(b.dataset.r === "1")));
  };
  const repondre = (vrai) => {
    // Anti-spam : il faut le temps de lire la question, sinon le clic est ignoré
    if (Date.now() - affichee < 700) return;
    const q = questions[i % questions.length];
    const ok = vrai === q.bonne_reponse;
    // Une erreur coûte 3 secondes ET 2 points : répondre au hasard ne rapporte rien
    if (ok) { serie++; points += serie >= 5 ? 2 : 1; } else { serie = 0; fin -= 3000; points = Math.max(0, points - 2); ratees.push(q); }
    i++;
    if (Date.now() >= fin) return terminer();
    affiche(ok ? "flash-ok" : "flash-ko");
  };
  const clavier = (e) => {
    if (!$(".chrono")) return document.removeEventListener("keydown", clavier);
    if (e.key === "ArrowRight") repondre(true);
    if (e.key === "ArrowLeft") repondre(false);
  };
  document.addEventListener("keydown", clavier);
  minuterie = setInterval(() => {
    if (!document.querySelector(".chrono")) { clearInterval(minuterie); return; }
    const reste = Math.max(0, (fin - Date.now()) / 1000);
    if ($("#temps")) { $("#temps").style.width = (reste / 60) * 100 + "%"; $("#sec").textContent = Math.ceil(reste) + "s"; }
    if (reste <= 0) terminer();
  }, 200);
  affiche();
}

/* ---------------------------------------------------------------- Cas pratiques (ordonnances et comptoir) */
// Niveaux de difficulté des cas de comptoir : [numéro, nom, description, icône, couleur]
const NIVEAUX_COMPTOIR = [
  [1, "Débutant", "Conseil simple, pathologies bénignes", "🌱", "#34C759"],
  [2, "Intermédiaire", "Terrain à vérifier, signes d'alerte", "📘", "#30B0C7"],
  [3, "Avancé", "Contre-indications, interactions, iatrogénie", "🧪", "#FF9500"],
  [4, "Expert", "Urgences, pièges, situations sensibles", "🔥", "#D9404D"]
];
const niveauCas = (c) => c.niveau || 1;

async function vueCasPratiques(zone, route) {
  const type = route[0] === "comptoir" ? "comptoir" : "ordonnance";
  let cas = (await contenu("cas", tout("cas_pratiques", "id,type,theme,titre,ordre,gratuit,niveau", "ordre"))).filter((c) => c.type === type);
  const faits = JSON.parse(localStorage.getItem("casFaits") || "{}");
  const faitsDans = (liste) => liste.filter((c) => faits[c.id] != null).length;
  let niv = null;
  if (type === "comptoir") {
    const m = /^n([1-4])$/.exec(route[1] || "");
    if (m) { niv = NIVEAUX_COMPTOIR[Number(m[1]) - 1]; route = [route[0]]; cas = cas.filter((c) => niveauCas(c) === niv[0]); }
    else if (!route[1]) {
      // Page d'accueil des cas de comptoir : choix du niveau
      zone.innerHTML = `<a class="retour" href="#/quiz">‹ Quiz</a>${entete("Comptoir", "💬 Cas de comptoir", `${cas.length} cas · ${faitsDans(cas)} faits · 4 niveaux de difficulté`, "#30B0C7")}
        <div class="tuiles">${NIVEAUX_COMPTOIR.map(([n, nom, desc, ic, coul]) => {
          const l = cas.filter((c) => niveauCas(c) === n);
          return tuile({ href: `#/quiz/cas/comptoir/n${n}`, titre: `Niveau ${n} · ${nom}`, detail: `${desc} · ${l.length} cas · ${faitsDans(l)} faits`, icone: ic, couleur: coul, classe: l.length && faitsDans(l) === l.length ? "complet" : "" });
        }).join("")}</div>`;
      return;
    }
  }
  if (route[1]) {
    const c = cas.find((x) => x.id === route[1]);
    if (!c) { zone.innerHTML = '<div class="vide">Cas introuvable.</div>'; return; }
    if (!c.gratuit && !estPremium()) { location.hash = type === "comptoir" ? `#/quiz/cas/comptoir/n${niveauCas(c)}` : `#/quiz/cas/${type}`; return paywall("Ce cas pratique"); }
    return await jouerCas(c);
  }
  const themes = [...new Set(cas.map((c) => c.theme))];
  const [nom, ic, coul] = type === "ordonnance" ? ["Analyse d'ordonnances", "📋", "#5856D6"] : niv ? [`Niveau ${niv[0]} · ${niv[1]}`, niv[3], niv[4]] : ["Cas de comptoir", "💬", "#30B0C7"];
  const retour = niv ? `<a class="retour" href="#/quiz/cas/comptoir">‹ Niveaux</a>` : `<a class="retour" href="#/quiz">‹ Quiz</a>`;
  zone.innerHTML = `${retour}${entete("Comptoir", `${ic} ${nom}`, `${niv ? `${esc(niv[2])} · ` : ""}${cas.length} cas · ${faitsDans(cas)} faits`, coul)}
    ${themes.map((t) => `${titreSection(esc(t), "•", coul)}<div class="tuiles">${cas.filter((c) => c.theme === t).map((c) =>
      tuile({ href: `#/quiz/cas/${type}/${encodeURIComponent(c.id)}`, titre: esc(c.titre), detail: faits[c.id] === 100 ? "Réussi · 100 %" : faits[c.id] != null ? `Fait · ${faits[c.id]} %` : (c.gratuit ? "Gratuit" : "À faire"), icone: faits[c.id] != null ? "✅" : ic, couleur: coul, libre: c.gratuit || estPremium(), classe: faits[c.id] === 100 ? "complet" : "" })).join("")}</div>`).join("")}`;
  zone.querySelectorAll(".tuile").forEach((a) => { if (a.querySelector(".cadenas")) a.addEventListener("click", (e) => { e.preventDefault(); paywall("Ce cas pratique"); }); });
}

async function jouerCas(c) {
  const k = (await contenuProtege("cas_contenu", c.id)) || {};
  const etapes = k.etapes || [];
  const coul = c.type === "ordonnance" ? "#5856D6" : "#30B0C7";
  const couche = $("#couche");
  document.body.style.overflow = "hidden";
  let e = 0, choix = new Set(), valide = false, justes = 0, ordre = null;
  const fermer = () => { couche.innerHTML = ""; document.body.style.overflow = ""; location.hash = c.type === "comptoir" ? `#/quiz/cas/comptoir/n${niveauCas(c)}` : `#/quiz/cas/${c.type}`; };
  const contexte = `<div class="carte cas-contexte">
      ${k.patient ? `<p>👤 <b>${esc(k.patient)}</b></p>` : ""}${k.contexte ? `<p>${esc(k.contexte)}</p>` : ""}${k.demande ? `<p class="demande">💬 « ${esc(k.demande)} »</p>` : ""}</div>
    ${k.ordonnance ? `<div class="ordonnance"><div class="ord-tete">${esc(k.ordonnance.prescripteur || "Ordonnance")}</div>
      <ol>${(k.ordonnance.lignes || []).map((l, i) => `<li data-l="${i}">${esc(l)}</li>`).join("")}</ol>${k.ordonnance.mentions ? `<small>${esc(k.ordonnance.mentions)}</small>` : ""}</div>` : ""}`;
  const affiche = () => {
    if (e >= etapes.length) {
      const pct = !etapes.length || justes >= etapes.length - 1e-9 ? 100 : Math.min(99, Math.round((justes / etapes.length) * 100));
      const faits = JSON.parse(localStorage.getItem("casFaits") || "{}");
      faits[c.id] = Math.max(faits[c.id] ?? 0, pct); localStorage.setItem("casFaits", JSON.stringify(faits));
      couche.innerHTML = `<div class="plein" style="--teinte:${coul}"><div class="plein-entete"><button class="bouton discret" id="x">✕ Fermer</button><b>${esc(c.titre)}</b></div>
        <div class="plein-corps"><div class="resultat"><div class="score">${Math.round(justes * 10) / 10}/${etapes.length}</div><h2>${pct === 100 ? "Sans faute, la tuile passe au vert !" : pct >= 80 ? "Bravo, réflexes de pro !" : "Bien travaillé"}</h2></div>
        ${k.a_retenir?.length ? `<div class="carte a-retenir"><h3>📌 À retenir</h3><ul>${k.a_retenir.map((x) => `<li>${enLigne(x)}</li>`).join("")}</ul></div>` : ""}
        ${k.sources?.length ? `<div class="carte"><h3>📚 Sources</h3><ul class="petit-gris">${k.sources.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
        <div class="actions-serie" style="justify-content:center"><button class="bouton petit" id="x2" style="background:${coul}">Terminer</button></div></div></div>`;
      $("#x").onclick = fermer; $("#x2").onclick = fermer;
      return;
    }
    const et = etapes[e];
    const lignes = et.type === "lignes";
    const options = lignes ? (k.ordonnance?.lignes || []) : (et.options || []);
    const bonnes = new Set(et.bonnes || []);
    // les propositions sont mélangées (dans la base, les bonnes réponses sont rangées en premier) ; les lignes d'ordonnance gardent leur ordre
    if (!ordre) ordre = lignes ? options.map((_, i) => i) : melanger(options.map((_, i) => i));
    couche.innerHTML = `<div class="plein" style="--teinte:${coul}">
      <div class="plein-entete"><button class="bouton discret" id="x">✕</button><div class="prog"><span style="width:${(e / etapes.length) * 100}%"></span></div><b>${e + 1}/${etapes.length}</b></div>
      <div class="plein-corps"><span class="etiquette" style="background:color-mix(in srgb, ${coul} 15%, transparent);color:${coul}">${esc(c.theme)}</span>
        <h2 style="margin:8px 0 14px">${esc(c.titre)}</h2>${contexte}
        ${et.info ? `<div class="carte info-etape">ℹ️ ${esc(et.info)}</div>` : ""}
        <div class="enonce">${esc(et.question)}</div><p class="petit-gris">${bonnes.size > 1 || lignes ? "Plusieurs réponses possibles" : "Une seule réponse"}</p>
        <div class="choix">${ordre.map((i, place) => {
          const o = options[i];
          let cls = choix.has(i) ? "choisi" : "";
          if (valide) cls = bonnes.has(i) ? "juste" : choix.has(i) ? "faux" : "";
          return `<button data-k="${i}" class="${cls}" ${valide ? "disabled" : ""}><span class="lettre">${lignes ? i + 1 : "ABCDEFGH"[place]}</span><span>${esc(o)}</span></button>`;
        }).join("")}</div>
        ${valide ? `<div class="correction ${s_ok() ? "ok" : "ko"}"><b>${s_ok() ? "Bonne réponse ✓" : pts() > 0 ? `Presque : ${Math.round(pts() * 100)} % des points` : "Pas tout à fait"}</b>${et.explication ? `<div>${esc(et.explication)}</div>` : ""}</div>` : ""}
        <div class="actions-serie">${valide ? `<button class="bouton" id="suivant" style="background:${coul}">${e + 1 < etapes.length ? "Étape suivante" : "Voir le bilan"}</button>`
          : `<button class="bouton" id="valider" style="background:${coul}" ${choix.size || (lignes && !bonnes.size) ? "" : "disabled"}>Valider</button>`}</div></div></div>`;
    $("#x").onclick = () => { if (confirm("Quitter ce cas ?")) fermer(); };
    couche.querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => {
      const n = Number(b.dataset.k);
      if (bonnes.size > 1 || lignes) choix.has(n) ? choix.delete(n) : choix.add(n); else choix = new Set([n]);
      affiche();
    }));
    $("#valider")?.addEventListener("click", () => { valide = true; justes += pts(); affiche(); });
    $("#suivant")?.addEventListener("click", () => { e++; choix = new Set(); valide = false; ordre = null; affiche(); couche.querySelector(".plein").scrollTop = 0; });
    function s_ok() { return choix.size === bonnes.size && [...choix].every((x) => bonnes.has(x)); }
    // Points partiels : chaque bonne réponse cochée rapporte, chaque mauvaise en retire
    function pts() { if (!bonnes.size) return choix.size ? 0 : 1; const b = [...choix].filter((x) => bonnes.has(x)).length, m = choix.size - b; return Math.max(0, (b - m) / bonnes.size); }
  };
  affiche();
}

/* ---------------------------------------------------------------- Quiz médicaments (« Trouver… ») */
async function vueQuizMedicaments(zone) {
  zone.innerHTML = `<a class="retour" href="#/quiz">‹ Quiz</a>${carteMode({ titre: "Trouver…", detail: "10 questions sur les fiches médicaments : la classe, l'indication ou le médicament à partir de son mécanisme.", icone: "🔎", couleur: "#0D7340", mode: "medicaments" })}`;
  $("#jouer").addEventListener("click", async () => {
    if (!gratuitDispo("medicaments")) return paywall("Une nouvelle série");
    const meds = (await chargerMedicaments()).filter((m) => m.classe && m.indication);
    consommerGratuit("medicaments");
    const qs = melanger(meds).slice(0, 10).map((m, i) => {
      const autres = melanger(meds.filter((x) => x.id !== m.id));
      const type = i % 3;
      if (type === 0) {
        const opts = melanger([m.classe, ...[...new Set(autres.map((x) => x.classe))].filter((c) => c !== m.classe).slice(0, 3)]);
        return qMed(m, `À quelle classe appartient ${nomMed(m)} ?`, opts, opts.indexOf(m.classe), m.mecanisme);
      }
      if (type === 1) {
        const opts = melanger([m, ...autres.slice(0, 3)]);
        return qMed(m, `Quel médicament est indiqué dans : « ${m.indication.slice(0, 160)} » ?`, opts.map(nomMed), opts.indexOf(m), `${m.nom} : ${m.classe}.`);
      }
      const opts = melanger([m, ...autres.filter((x) => x.mecanisme).slice(0, 3)]);
      return qMed(m, `Quel médicament agit ainsi : « ${(m.mecanisme || m.classe).slice(0, 180)} » ?`, opts.map(nomMed), opts.indexOf(m), m.indication);
    });
    lancerSerie({ titre: "Trouver…", questions: qs, couleur: "#0D7340", onReponse: noterMedicament });
  });
}
const nomMed = (m) => (localStorage.getItem("afficherPrinceps") === "1" && m.noms_commerciaux?.length ? `${m.nom} (${m.noms_commerciaux[0]})` : m.nom);
const qMed = (m, enonce, reponses, bonne, explication) =>
  ({ id: m.id, enonce, reponses, bonnes: [bonne], type: "qcm", explication: explication || "", cours: m.famille || "Médicaments", cle: "med|" + m.id, med: m.nom });
function noterMedicament(q, juste) {
  if (!juste && q.med && !etat.progression.medicaments_rates.includes(q.med)) majProgression({ medicaments_rates: [...etat.progression.medicaments_rates, q.med].slice(-200) });
}

/* ---------------------------------------------------------------- Princeps ↔ DCI */
async function vuePrinceps(zone) {
  zone.innerHTML = `<a class="retour" href="#/quiz">‹ Quiz</a>${carteMode({ titre: "Princeps ↔ DCI", detail: "Le réflexe du comptoir : retrouver la DCI d'un nom commercial, et inversement. 10 questions.", icone: "🔁", couleur: "#AF52DE", mode: "princeps" })}`;
  $("#jouer").addEventListener("click", async () => {
    if (!gratuitDispo("princeps")) return paywall("Une nouvelle série");
    const meds = (await chargerMedicaments()).filter((m) => m.noms_commerciaux?.length);
    consommerGratuit("princeps");
    const qs = melanger(meds).slice(0, 10).map((m, i) => {
      const princeps = m.noms_commerciaux[0];
      const autres = melanger(meds.filter((x) => x.id !== m.id)).slice(0, 3);
      if (i % 2 === 0) {
        const opts = melanger([m, ...autres]);
        return qMed(m, `Quelle est la DCI de ${princeps} ?`, opts.map((x) => x.nom), opts.indexOf(m), `${princeps} = ${m.nom} (${m.classe}).`);
      }
      const opts = melanger([m, ...autres]);
      return qMed(m, `Quel nom commercial correspond à ${m.nom} ?`, opts.map((x) => x.noms_commerciaux[0]), opts.indexOf(m), `${m.nom} : ${m.noms_commerciaux.join(", ")}.`);
    });
    lancerSerie({ titre: "Princeps ↔ DCI", questions: qs, couleur: "#AF52DE", onReponse: noterMedicament });
  });
}

/* ---------------------------------------------------------------- Dictée de DCI */
const normDci = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
function distanceTexte(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
// DCI acceptées : le nom sans sa précision (« crème », « collyre »…) et un éventuel synonyme entre parenthèses
function reponsesDci(m) {
  const base = m.nom.replace(/\s*\([^)]*\)/g, "").trim();
  const syn = [...m.nom.matchAll(/\(([^)]*)\)/g)].map((x) => x[1]).filter((x) => !/crème|pommade|collyre|patch|implant|voie|gel|spray|inhal|injectable|sirop|oral|cutan|local/i.test(x));
  return [base, ...syn];
}
// 1 = exact, 0,5 = une petite faute d'orthographe, 0 = faux
function noterSaisie(saisie, acceptees) {
  const n = normDci(saisie);
  if (!n) return 0;
  let meilleur = 0;
  for (const a of acceptees.map(normDci)) {
    if (n === a) return 1;
    const tol = a.length >= 10 ? 2 : a.length >= 6 ? 1 : 0;
    if (tol && distanceTexte(n, a) <= tol) meilleur = 0.5;
  }
  return meilleur;
}
async function vueDictee(zone) {
  const rec = JSON.parse(localStorage.getItem("dicteeStats") || '{"points":0,"total":0}');
  zone.innerHTML = `<a class="retour" href="#/quiz">‹ Quiz</a>${carteMode({ titre: "Dictée de DCI", detail: "Écris la DCI à partir du nom commercial, et inversement : aucun choix proposé, comme sur une vraie ordonnance. Une petite faute d'orthographe vaut la moitié des points. 10 questions.", icone: "✍️", couleur: "#AF52DE", mode: "dictee", record: rec.total ? `${Math.round((rec.points / rec.total) * 100)} % de réussite au total` : "" })}`;
  $("#jouer").addEventListener("click", async () => {
    if (!gratuitDispo("dictee")) return paywall("Une nouvelle série");
    const meds = (await chargerMedicaments()).filter((m) => m.noms_commerciaux?.length && !/[+\/]/.test(m.nom) && m.nom.length <= 30);
    if (meds.length < 10) return toast("Pas assez de médicaments disponibles.");
    consommerGratuit("dictee");
    const qs = melanger(meds).slice(0, 10).map((m, i) => i % 2 === 0
      ? { m, sens: "dci", enonce: m.noms_commerciaux[0], consigne: "Quelle est la DCI ?", acceptees: reponsesDci(m), affiche: reponsesDci(m)[0] }
      : { m, sens: "princeps", enonce: reponsesDci(m)[0], consigne: "Donne un nom commercial", acceptees: m.noms_commerciaux, affiche: m.noms_commerciaux.join(", ") });
    jouerDictee(qs);
  });
}
function jouerDictee(qs) {
  const couche = $("#couche"), coul = "#AF52DE";
  document.body.style.overflow = "hidden";
  let i = 0, points = 0, valide = false, indice = false, note = 0, saisie = "";
  const rates = [];
  const fermer = () => { couche.innerHTML = ""; document.body.style.overflow = ""; location.hash = "#/quiz/dictee"; };
  const affiche = () => {
    if (i >= qs.length) {
      const st = JSON.parse(localStorage.getItem("dicteeStats") || '{"points":0,"total":0}');
      st.points += points; st.total += qs.length; localStorage.setItem("dicteeStats", JSON.stringify(st));
      const pct = Math.round((points / qs.length) * 100);
      couche.innerHTML = `<div class="plein" style="--teinte:${coul}"><div class="plein-entete"><button class="bouton discret" id="x">✕ Fermer</button><b>Dictée de DCI</b></div>
        <div class="plein-corps"><div class="resultat"><div class="score">${Math.round(points * 10) / 10}/${qs.length}</div><h2>${pct === 100 ? "Sans faute !" : pct >= 70 ? "Beau réflexe" : "À retravailler"}</h2></div>
        ${rates.length ? `<div class="carte a-retenir"><h3>À revoir</h3><ul>${rates.map((r) => `<li><b>${esc(r.enonce)}</b> → ${esc(r.affiche)}</li>`).join("")}</ul></div>` : ""}
        <div class="actions-serie" style="justify-content:center"><button class="bouton petit" id="x2" style="background:${coul}">Terminer</button></div></div></div>`;
      $("#x").onclick = fermer; $("#x2").onclick = fermer;
      return;
    }
    const q = qs[i];
    const aide = indice ? `${esc(q.affiche.slice(0, 1))}… (${q.affiche.split(",")[0].length} lettres)` : "";
    couche.innerHTML = `<div class="plein" style="--teinte:${coul}">
      <div class="plein-entete"><button class="bouton discret" id="x">✕</button><div class="prog"><span style="width:${(i / qs.length) * 100}%"></span></div><b>${i + 1}/${qs.length}</b></div>
      <div class="plein-corps"><span class="etiquette" style="background:color-mix(in srgb, ${coul} 15%, transparent);color:${coul}">${q.sens === "dci" ? "Nom commercial → DCI" : "DCI → nom commercial"}</span>
        <h2 style="margin:10px 0 4px">${esc(q.enonce)}</h2><p class="petit-gris" style="margin:0 0 14px">${q.consigne}</p>
        <input id="dic" class="dictee-saisie" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Écris ta réponse" value="${esc(saisie)}" ${valide ? "disabled" : ""}>
        ${indice && !valide ? `<p class="petit-gris" style="text-align:center;margin-top:8px">Indice : ${aide}</p>` : ""}
        ${valide ? `<div class="correction ${note === 1 ? "ok" : "ko"}" style="margin-top:12px"><b>${note === 1 ? "Exact ✓" : note > 0 ? "Presque, attention à l'orthographe" : "Pas tout à fait"}</b><div>Réponse : ${esc(q.affiche)}</div></div>` : ""}
        <div class="actions-serie">${valide ? `<button class="bouton" id="suivant" style="background:${coul}">${i + 1 < qs.length ? "Suivant" : "Voir le bilan"}</button>`
          : `<button class="bouton secondaire" id="indice" ${indice ? "disabled" : ""}>Indice (moitié des points)</button><button class="bouton" id="valider" style="background:${coul}">Valider</button>`}</div></div></div>`;
    $("#x").onclick = () => { if (confirm("Quitter cette série ?")) fermer(); };
    const champ = $("#dic");
    if (!valide) champ.focus();
    champ.addEventListener("input", () => { saisie = champ.value; });
    champ.addEventListener("keydown", (e) => { if (e.key === "Enter") (valide ? $("#suivant") : $("#valider"))?.click(); });
    $("#indice")?.addEventListener("click", () => { saisie = champ.value; indice = true; affiche(); });
    $("#valider")?.addEventListener("click", () => {
      saisie = champ.value;
      if (!normDci(saisie)) { champ.focus(); return; }
      note = noterSaisie(saisie, q.acceptees);
      points += note * (indice ? 0.5 : 1);
      if (note < 1) { rates.push(q); if (note === 0) noterMedicament({ med: q.m.nom }, false); }
      valide = true; affiche();
    });
    $("#suivant")?.addEventListener("click", () => { i++; valide = false; indice = false; note = 0; saisie = ""; affiche(); couche.querySelector(".plein").scrollTop = 0; });
  };
  affiche();
}

/* ---------------------------------------------------------------- Profil de compétences */
async function vueCompetences(zone) {
  zone.innerHTML = '<a class="retour" href="#/quiz">‹ Quiz</a><div class="vide">Chargement…</div>';
  const cas = await contenu("cas", tout("cas_pratiques", "id,type,theme,titre,ordre,gratuit,niveau", "ordre"));
  const faits = JSON.parse(localStorage.getItem("casFaits") || "{}");
  const dic = JSON.parse(localStorage.getItem("dicteeStats") || '{"points":0,"total":0}');
  const groupes = {};
  cas.forEach((c) => { const k = `${c.type}|${c.theme}`; (groupes[k] ||= { type: c.type, theme: c.theme, cas: [] }).cas.push(c); });
  const lignes = Object.values(groupes).map((g) => {
    const f = g.cas.filter((c) => faits[c.id] != null);
    return { ...g, faits: f.length, moy: f.length ? Math.round(f.reduce((t, c) => t + faits[c.id], 0) / f.length) : null };
  });
  const commence = lignes.filter((l) => l.moy != null).sort((a, b) => a.moy - b.moy);
  const adecouvrir = lignes.filter((l) => l.moy == null);
  const couleur = (v) => (v >= 80 ? "#0D7340" : v >= 50 ? "#FF9500" : "#E5484D");
  const ligne = (nom, v, sous) => `<div class="comp-ligne"><div class="comp-t"><b>${esc(nom)}</b><span>${v != null ? v + " %" : "–"}</span></div>
    <div class="comp-barre"><span style="width:${v ?? 0}%;background:${couleur(v ?? 0)}"></span></div><small class="gris">${sous}</small></div>`;
  const nomType = (t) => (t === "ordonnance" ? "Ordonnance" : "Comptoir");
  zone.innerHTML = `<a class="retour" href="#/quiz">‹ Quiz</a>${entete("Comptoir", "🧭 Mon profil de compétences", "Ta moyenne par thème sur les ordonnances et les cas de comptoir.", "#0D7340")}
    ${commence.length || dic.total ? "" : '<div class="carte vide">Fais quelques cas pratiques pour voir ton profil apparaître.</div>'}
    ${commence.length ? `<div class="carte"><h3 style="margin-top:0">Du plus faible au plus solide</h3>${commence.map((l) => ligne(`${l.theme} · ${nomType(l.type)}`, l.moy, `${l.faits} / ${l.cas.length} cas faits`)).join("")}</div>` : ""}
    ${dic.total ? `<div class="carte">${ligne("Dictée de DCI", Math.round((dic.points / dic.total) * 100), `${dic.total} noms écrits`)}</div>` : ""}
    ${adecouvrir.length ? `<div class="carte"><h3 style="margin-top:0">À découvrir</h3><p class="gris" style="margin:0">${adecouvrir.map((l) => `${esc(l.theme)} (${nomType(l.type)})`).join(" · ")}</p></div>` : ""}
    ${commence.some((l) => l.moy < 100) ? '<div class="actions-serie" style="justify-content:center"><button class="bouton" id="refaire" style="background:#0D7340">Refaire mes points faibles</button></div>' : ""}`;
  $("#refaire")?.addEventListener("click", () => {
    for (const l of commence.filter((x) => x.moy < 100)) {
      const dispo = l.cas.filter((c) => (c.gratuit || estPremium()) && faits[c.id] !== 100);
      if (dispo.length) { const c = dispo.sort((a, b) => (faits[a.id] ?? -1) - (faits[b.id] ?? -1))[0]; location.hash = `#/quiz/cas/${c.type}/${encodeURIComponent(c.id)}`; return; }
    }
    toast("Aucun cas à refaire dans ton accès actuel.");
  });
}

/* ---------------------------------------------------------------- Démarrage (tous les scripts sont chargés) */
demarrer();
