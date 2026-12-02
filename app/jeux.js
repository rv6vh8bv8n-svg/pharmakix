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
async function vueCasPratiques(zone, route) {
  const type = route[0] === "comptoir" ? "comptoir" : "ordonnance";
  const cas = (await contenu("cas", tout("cas_pratiques", "*", "ordre"))).filter((c) => c.type === type);
  const faits = JSON.parse(localStorage.getItem("casFaits") || "{}");
  if (route[1]) {
    const c = cas.find((x) => x.id === route[1]);
    if (!c) { zone.innerHTML = '<div class="vide">Cas introuvable.</div>'; return; }
    if (!c.gratuit && !estPremium()) { location.hash = `#/quiz/cas/${type}`; return paywall("Ce cas pratique"); }
    return jouerCas(c);
  }
  const themes = [...new Set(cas.map((c) => c.theme))];
  const [nom, ic, coul] = type === "ordonnance" ? ["Analyse d'ordonnances", "📋", "#5856D6"] : ["Cas de comptoir", "💬", "#30B0C7"];
  zone.innerHTML = `<a class="retour" href="#/quiz">‹ Quiz</a>${entete("Comptoir", `${ic} ${nom}`, `${cas.length} cas · ${Object.keys(faits).filter((k) => cas.some((c) => c.id === k)).length} faits`, coul)}
    ${themes.map((t) => `${titreSection(esc(t), "•", coul)}<div class="tuiles">${cas.filter((c) => c.theme === t).map((c) =>
      tuile({ href: `#/quiz/cas/${type}/${encodeURIComponent(c.id)}`, titre: esc(c.titre), detail: faits[c.id] != null ? `Fait · ${faits[c.id]} %` : (c.gratuit ? "Gratuit" : "À faire"), icone: faits[c.id] != null ? "✅" : ic, couleur: coul, libre: c.gratuit || estPremium() })).join("")}</div>`).join("")}`;
  zone.querySelectorAll(".tuile").forEach((a) => { if (a.querySelector(".cadenas")) a.addEventListener("click", (e) => { e.preventDefault(); paywall("Ce cas pratique"); }); });
}

function jouerCas(c) {
  const k = c.contenu || {};
  const etapes = k.etapes || [];
  const coul = c.type === "ordonnance" ? "#5856D6" : "#30B0C7";
  const couche = $("#couche");
  document.body.style.overflow = "hidden";
  let e = 0, choix = new Set(), valide = false, justes = 0, ordre = null;
  const fermer = () => { couche.innerHTML = ""; document.body.style.overflow = ""; location.hash = `#/quiz/cas/${c.type}`; };
  const contexte = `<div class="carte cas-contexte">
      ${k.patient ? `<p>👤 <b>${esc(k.patient)}</b></p>` : ""}${k.contexte ? `<p>${esc(k.contexte)}</p>` : ""}${k.demande ? `<p class="demande">💬 « ${esc(k.demande)} »</p>` : ""}</div>
    ${k.ordonnance ? `<div class="ordonnance"><div class="ord-tete">${esc(k.ordonnance.prescripteur || "Ordonnance")}</div>
      <ol>${(k.ordonnance.lignes || []).map((l, i) => `<li data-l="${i}">${esc(l)}</li>`).join("")}</ol>${k.ordonnance.mentions ? `<small>${esc(k.ordonnance.mentions)}</small>` : ""}</div>` : ""}`;
  const affiche = () => {
    if (e >= etapes.length) {
      const pct = etapes.length ? Math.round((justes / etapes.length) * 100) : 100;
      const faits = JSON.parse(localStorage.getItem("casFaits") || "{}");
      faits[c.id] = pct; localStorage.setItem("casFaits", JSON.stringify(faits));
      couche.innerHTML = `<div class="plein" style="--teinte:${coul}"><div class="plein-entete"><button class="bouton discret" id="x">✕ Fermer</button><b>${esc(c.titre)}</b></div>
        <div class="plein-corps"><div class="resultat"><div class="score">${justes}/${etapes.length}</div><h2>${pct >= 80 ? "Bravo, réflexes de pro !" : "Bien travaillé"}</h2></div>
        ${k.a_retenir?.length ? `<div class="carte a-retenir"><h3>📌 À retenir</h3><ul>${k.a_retenir.map((x) => `<li>${enLigne(x)}</li>`).join("")}</ul></div>` : ""}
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
        ${valide ? `<div class="correction ${s_ok() ? "ok" : "ko"}"><b>${s_ok() ? "Bonne réponse ✓" : "Pas tout à fait"}</b>${et.explication ? `<div>${esc(et.explication)}</div>` : ""}</div>` : ""}
        <div class="actions-serie">${valide ? `<button class="bouton" id="suivant" style="background:${coul}">${e + 1 < etapes.length ? "Étape suivante" : "Voir le bilan"}</button>`
          : `<button class="bouton" id="valider" style="background:${coul}" ${choix.size || (lignes && !bonnes.size) ? "" : "disabled"}>Valider</button>`}</div></div></div>`;
    $("#x").onclick = () => { if (confirm("Quitter ce cas ?")) fermer(); };
    couche.querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => {
      const n = Number(b.dataset.k);
      if (bonnes.size > 1 || lignes) choix.has(n) ? choix.delete(n) : choix.add(n); else choix = new Set([n]);
      affiche();
    }));
    $("#valider")?.addEventListener("click", () => { valide = true; if (s_ok()) justes++; affiche(); });
    $("#suivant")?.addEventListener("click", () => { e++; choix = new Set(); valide = false; ordre = null; affiche(); couche.querySelector(".plein").scrollTop = 0; });
    function s_ok() { return choix.size === bonnes.size && [...choix].every((x) => bonnes.has(x)); }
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

/* ---------------------------------------------------------------- Démarrage (tous les scripts sont chargés) */
demarrer();
