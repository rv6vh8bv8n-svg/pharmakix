/* PharmaKix web — annales corrigées d'une matière, et parcours de la matière.
   Les sessions sont des fichiers statiques (app/annales/<dossier>/). Les sessions Premium sont chiffrées :
   la clé n'est rendue qu'aux abonnés par la fonction SQL cle_annales(). */
"use strict";

// Les tableaux des annales sont souvent plus larges que l'écran : plutôt que de laisser
// l'étudiant faire défiler et ne voir que le milieu, on réduit la police jusqu'à ce que le
// tableau tienne en entier. Le défilement ne sert plus que de dernier recours.
const TAB_FS = 13.5, TAB_FS_MIN = 8, TAB_COURT = 16;
function ajusterTableaux(racine) {
  if (!racine) return;
  racine.querySelectorAll(".ann-tab").forEach((boite) => {
    const t = boite.querySelector("table");
    if (!t) return;
    t.style.removeProperty("--tab-fs");
    t.classList.remove("souple");
    boite.classList.remove("defile");
    const dispo = boite.clientWidth;
    if (!dispo) return;                       // boîte masquée : on réajustera à l'ouverture
    if (t.scrollWidth <= dispo + 1) return;   // il tient déjà tel quel
    // 1) on laisse les cellules de texte revenir à la ligne, en gardant d'un seul tenant
    //    les cellules courtes : nombres, unités, intitulés brefs
    if (!t.dataset.nw) {
      t.querySelectorAll("th, td").forEach((c) => {
        if ((c.textContent || "").trim().length <= TAB_COURT) c.classList.add("nw");
      });
      t.dataset.nw = "1";
    }
    t.classList.add("souple");
    if (t.scrollWidth <= dispo + 1) return;
    // 2) si cela ne suffit pas, on réduit la police jusqu'à ce que le tableau tienne.
    //    Les bordures et les arrondis font que le premier calcul tombe à deux ou trois
    //    pixels près : on repasse deux fois pour finir d'ajuster.
    let fs = TAB_FS;
    for (let n = 0; n < 3 && t.scrollWidth > dispo + 1 && fs > TAB_FS_MIN; n++) {
      fs = Math.max(TAB_FS_MIN, fs * (dispo / t.scrollWidth) * 0.99);
      t.style.setProperty("--tab-fs", fs.toFixed(2) + "px");
    }
    // Les grandes tables statistiques ne peuvent pas tenir sur un téléphone sans devenir
    // illisibles : on garde le défilement, mais on le signale.
    boite.classList.toggle("defile", t.scrollWidth > dispo + 1);
  });
}
let ajustEnAttente = 0;
function ajusterPlusTard(racine) {
  cancelAnimationFrame(ajustEnAttente);
  ajustEnAttente = requestAnimationFrame(() => ajusterTableaux(racine));
}

// Matières qui ont des annales corrigées : ue_id → dossier
const ANNALES = { 900: "csp", 901: "csp-cas", 6: "infectio", 7: "cardio", 8: "biothera", 9: "toxico", 14: "infectio-l3", 12: "pathologies-l3", 13: "genetique-l3", 10: "pharmacie-clinique-l3", 19: "maladies-metaboliques-l3", 24: "ed-maths-l2", 20: "cycle-vie-l2", 22: "pharmacochimie-l2", 23: "physique-formulation-l2", 28: "hemato-immuno-micro-l2" };
// Le CSP et les cas cliniques ne sont pas rattachés à une promo : ouverts à partir de la 4e année
const ANNALES_SANS_PROMO = new Set([UE_CSP, UE_CSP_COURS]);
// Matières qui ont à la fois des ED (travaux dirigés) et des annales : deux sections séparées, mêmes fichiers
const ED_UES = new Set([24]);
// Rubriques d'ED ; les autres rubriques sont des annales
const RUBRIQUES_ED = new Set(["ED MATHS", "ED types"]);
const rubriqueDe = (s) => s.rubrique || "ED MATHS";
const estED = (ueId, s) => ED_UES.has(ueId) && RUBRIQUES_ED.has(rubriqueDe(s));
const sectionDe = (ueId, s) => (estED(ueId, s) ? "ed" : "annales");
const libSection = (ueId, s) => (s && estED(ueId, s) ? (rubriqueDe(s) === "ED types" ? "ED pour s'entraîner" : "ED corrigés") : "Annales");
// Les deux familles d'ED : les corrigés des ED faits en séance, et des sujets nouveaux pour s'entraîner
const FAMILLES_ED = {
  corriges: { rub: "ED MATHS", onglet: "📘 ED corrigés de la fac", titre: "ED corrigés de la fac", etiquette: "Corrigé de la fac",
    quoi: "Les sujets des ED que tu as faits en séance, avec leur correction détaillée.",
    quand: "Après la séance, ou pour revoir la méthode d'un type d'exercice avant l'examen." },
  entrainement: { rub: "ED types", onglet: "✍️ ED pour s'entraîner", titre: "ED pour s'entraîner", etiquette: "Entraînement",
    quoi: "Des sujets nouveaux, sur le modèle des ED de la fac, avec d'autres données : tu ne les as jamais vus.",
    quand: "Quand tu connais la méthode : fais l'exercice seul sur papier, avec tes tables, puis compare avec la correction." }
};

// Chapitres d'une matière : regroupent les cours par thème, dans un ordre de révision logique
const CHAPITRES = {
  6: [
    { titre: "Infections respiratoires et ORL", cours: [1, 7, 4, 10] },
    { titre: "Tuberculose et mycobactéries", cours: [2, 12] },
    { titre: "Infections fongiques : les aspergilloses", cours: [5, 6] },
    { titre: "Macrolides et apparentés", cours: [3, 11] },
    { titre: "Infections du système nerveux central et oculaires", cours: [8, 9] },
    { titre: "Diarrhées infectieuses bactériennes", cours: [14, 16, 18] },
    { titre: "Parasitoses digestives", cours: [17, 19, 20, 24, 28] },
    { titre: "Gastro-entérites virales", cours: [21] },
    { titre: "Hépatites virales et atteintes hépatiques", cours: [22, 23, 29] },
    { titre: "Antiparasitaires et nitroimidazolés", cours: [25, 26] },
    { titre: "Infections sexuellement transmissibles", cours: [30, 27, 34, 31, 33] },
    { titre: "Antiviraux et antirétroviraux", cours: [13, 38, 42, 43, 40] },
    { titre: "Infections de l'immunodéprimé", cours: [32, 35] },
    { titre: "Infections et grossesse", cours: [36, 37] },
    { titre: "Les Herpesviridae", cours: [41] },
    { titre: "Infectiologie à l'officine", cours: [44] },
    { titre: "Révisions des contrôles continus", cours: [15, 39] }
  ],
  7: [
    { titre: "Les bases : physiologie du cœur et des vaisseaux", cours: [1, 2, 3] },
    { titre: "HTA et antihypertenseurs", cours: [4, 21, 10, 13, 27] },
    { titre: "Bêtabloquants", cours: [5, 6, 11, 12] },
    { titre: "Diurétiques et système rénine-angiotensine", cours: [7, 14, 8, 17, 18] },
    { titre: "Inhibiteurs calciques", cours: [15, 16, 26] },
    { titre: "Insuffisance cardiaque", cours: [9, 19, 20, 28] },
    { titre: "Athérosclérose et maladie coronaire", cours: [24, 22, 25, 29, 33] },
    { titre: "Troubles du rythme", cours: [34, 35] },
    { titre: "Thromboses et antithrombotiques", cours: [23, 30, 31] },
    { titre: "AVC", cours: [36, 37] },
    { titre: "Lipides", cours: [32, 39] },
    { titre: "HTAP", cours: [40] }
  ],
  8: [
    { titre: "Biomédicaments : production et biosimilaires", cours: [1, 3, 9] },
    { titre: "Enjeux pharmacocinétiques des biothérapies", cours: [14] },
    { titre: "Anticorps monoclonaux thérapeutiques", cours: [11, 23] },
    { titre: "Cytokines et facteurs de croissance", cours: [24] },
    { titre: "Immuno-intervention : les immunosuppresseurs", cours: [7, 10, 12] },
    { titre: "Immunoglobulines humaines polyvalentes", cours: [8] },
    { titre: "Thérapie génique : principes et vecteurs", cours: [4, 16, 18] },
    { titre: "Thérapie génique : les applications", cours: [17, 19, 20, 21] },
    { titre: "Thérapie génique : éthique et réglementation", cours: [6, 15, 22] },
    { titre: "Thérapie cellulaire", cours: [25, 26, 27, 28] },
    { titre: "Vaccination", cours: [2, 5, 13, 29] }
  ]
};
// Cours de QCM d'annales (rangés avec les annales plutôt qu'avec les cours)
const COURS_ANNALES = { 7: [38] };

/* ------------------------------------------------ Annales de son année seulement
   L'année vient du profil ; elle est aussi vérifiée côté serveur (annales_autorisees)
   et la clé des sessions Premium n'est plus remise si l'année n'est pas renseignée.
   Exception : les comptes administrateurs reçoivent toutes_annees = true et voient
   toutes les années d'un coup, sans avoir à changer l'année de leur profil. */
const anneeEtudiant = () => numeroAnnee(etat.profil?.annee_etudes);
let autorisationsAnnales = null;      // { annee, ues:[ue_id] } renvoyé par le serveur
async function chargerAutorisations() {
  if (autorisationsAnnales) return autorisationsAnnales;
  try {
    const { data } = await sb.rpc("annales_autorisees");
    if (data && typeof data.annee === "number") autorisationsAnnales = data;
  } catch { /* hors ligne ou fonction absente : on retombe sur le profil */ }
  return autorisationsAnnales || { annee: anneeEtudiant(), ues: null };
}
// Une matière est-elle accessible à cet étudiant ? (ues = null : on se fie à l'année de l'UE)
function annaleAutorisee(ueId, autor) {
  if (autor?.toutes_annees) return true;   // compte administrateur : toutes les années d'un coup
  const annee = autor?.annee || anneeEtudiant();
  if (!annee) return false;
  if (ANNALES_SANS_PROMO.has(ueId)) return annee >= 4;
  if (Array.isArray(autor?.ues) && autor.ues.length) return autor.ues.includes(ueId);
  const u = ueParId(ueId);
  return !!u && u.annee === annee;
}
function ecranChoisirAnnee(zone, retour) {
  zone.innerHTML = `${retour || ""}
    <div class="entete-page"><h1>Annales corrigées</h1></div>
    <div class="carte vide" style="text-align:center;padding:28px 20px">
      <span style="font-size:34px;display:block;margin-bottom:10px">📝</span>
      <h3 style="margin:0 0 8px">Pour accéder aux annales, veuillez d'abord sélectionner votre année d'étude dans votre profil.</h3>
      <p class="gris" style="margin:0 0 18px">Les annales affichées sont celles de ton année.</p>
      <a class="bouton" href="#/profil">Choisir mon année d'étude</a>
    </div>`;
}
function ecranAutreAnnee(zone, retour) {
  zone.innerHTML = `${retour || ""}
    <div class="carte vide" style="text-align:center;padding:26px 20px">
      <span style="font-size:30px;display:block;margin-bottom:8px">🔒</span>
      <h3 style="margin:0 0 8px">Ces annales ne sont pas celles de ton année</h3>
      <p class="gris" style="margin:0 0 16px">Tu ne vois que les annales correspondant à ton année d'étude. Tu peux la modifier dans ton profil.</p>
      <a class="bouton" href="#/annales">Voir mes annales</a>
    </div>`;
}

/* ------------------------------------------------ Suivi des consultations d'annales */
// Le suivi passe par la mesure d'audience : elle porte déjà le refus du suivi (GPC), les robots et les exclusions
const suivreAnnales = (type, details) => { try { window.pkMesure?.annales?.(type, details || {}); } catch { /* rien */ } };
// Type de session d'après son intitulé : décembre, avril-mai ou juin
// Section d'une année universitaire : « 2022-2023 » réunit décembre 2022 (session 1) et juin 2023 (session 2)
const MOIS_SESSION = /^(Janvier|Février|Mars|Avril|Mai|Juin|Juillet|Septembre|Octobre|Novembre|Décembre) \d{4}/;
function libAnneeAnnales(I, a) {
  return I.sessions.some((s) => s.annee === a && MOIS_SESSION.test(s.titre)) ? `${a}-${a + 1}` : String(a);
}
function typeSession(titre) {
  const t = String(titre || "").toLowerCase();
  if (t.includes("décembre") || t.includes("decembre")) return "decembre";
  if (t.includes("avril") || t.includes("mai")) return "avril-mai";
  if (t.includes("juin")) return "juin";
  return "autre";
}

const lienRetour = (id) => (id === UE_CSP ? "#/annales" : id === UE_CSP_COURS ? `#/cours/${id}` : `#/cours/${id}`);
const libRetour = (u) => (u.id === UE_CSP ? "Annales" : esc(u.nom));
const cacheAnnales = {};
async function indexAnnales(dossier) {
  if (!cacheAnnales[dossier]) {
    const r = await fetch(`annales/${dossier}/index.json`);
    if (!r.ok) throw new Error("annales");
    cacheAnnales[dossier] = await r.json();
  }
  return cacheAnnales[dossier];
}

let cleAnnalesPromesse = null;
const importerCleAnnales = (b64) =>
  crypto.subtle.importKey("raw", Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), "AES-GCM", false, ["decrypt"]);
async function cleAnnales() {
  if (!cleAnnalesPromesse) cleAnnalesPromesse = (async () => {
    const uid = etat.session?.user?.id || null;
    const { data, error } = await sb.rpc("cle_annales");
    // abonné : on garde la clé en local pour que les annales déjà téléchargées restent lisibles sans réseau
    if (!error && data) {
      if (uid) HL.ecrire("cle-annales", { uid, cle: data }).catch(() => {});
      return importerCleAnnales(data);
    }
    // le serveur a répondu « non » (abonnement terminé, année non renseignée) : on efface la copie locale
    if (!error) { HL.ecrire("cle-annales", null).catch(() => {}); cleAnnalesPromesse = null; return null; }
    // pas de réponse du serveur : on est hors connexion, la copie locale reprend la main
    const gardee = await HL.lire("cle-annales");
    if (gardee && uid && gardee.uid === uid && gardee.cle) return importerCleAnnales(gardee.cle);
    cleAnnalesPromesse = null; return null;
  })();
  return cleAnnalesPromesse;
}
async function dechiffrer({ iv, data }) {
  const cle = await cleAnnales();
  if (!cle) throw new Error("premium");
  const b = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  return crypto.subtle.decrypt({ name: "AES-GCM", iv: b(iv) }, cle, b(data));
}

// Questions dont la correction a été ouverte : suivi local de la progression
const vuesAnnales = () => { try { return JSON.parse(localStorage.getItem("pk_annales_vues") || "{}"); } catch { return {}; } };
function marquerVue(k) {
  const v = vuesAnnales(); if (v[k]) return;
  v[k] = 1; try { localStorage.setItem("pk_annales_vues", JSON.stringify(v)); } catch {}
}
const nbVues = (sid) => Object.keys(vuesAnnales()).filter((k) => k.startsWith(sid + "-")).length;

/* ---------------------------------------------------------------- Toutes les annales (onglet ordinateur / tablette) */
async function vueToutesAnnales(zone) {
  const autor = await chargerAutorisations();
  if (!autor.annee && !autor.toutes_annees) return ecranChoisirAnnee(zone);
  suivreAnnales("annales_page", { cle: "page", annee: autor.annee });
  const ues = Object.keys(ANNALES).map(Number).filter((id) => id !== UE_CSP_COURS && annaleAutorisee(id, autor)).map(ueParId).filter(Boolean);
  if (!ues.length) {
    zone.innerHTML = `${entete("Annales", "Annales corrigées")}
      <div class="carte vide" style="text-align:center;padding:26px 20px"><span style="font-size:30px;display:block;margin-bottom:8px">📝</span>
      <h3 style="margin:0 0 8px">Pas encore d'annales pour ton année</h3>
      <p class="gris" style="margin:0">Elles arrivent. En attendant, les QCM de tes cours sont dans l'onglet Cours.</p></div>`;
    return;
  }
  const infos = await Promise.all(ues.map((u) => indexAnnales(ANNALES[u.id]).then((I) => {
    if (!ED_UES.has(u.id)) return I;
    const ss = I.sessions.filter((s) => !estED(u.id, s));
    return { ...I, sessions: ss, total: ss.reduce((n, s) => n + s.questions, 0) };
  }).catch(() => null)));
  const annees = [...new Set(ues.map((u) => u.annee))].sort((a, b) => (a === etat.annee ? -1 : b === etat.annee ? 1 : a - b));
  // Le CSP court sur toute l'année : il apparaît au semestre 1 et au semestre 2
  const dansSemestre = (u, sem) => (u.id === UE_CSP ? true : u.semestre === sem);
  const carte = (u) => {
    const I = infos[ues.indexOf(u)];
    return `<a class="carte ann-matiere" href="#/cours/${u.id}/annales" style="--c:${teinte(u)}"><b>${esc(u.nom)}</b>
        <small>${I ? `${I.sessions.length} sessions · ${I.total} questions` : "Annales corrigées"}</small></a>`;
  };
  zone.innerHTML = `${entete("Annales", "Annales corrigées", "Entraîne-toi sur les sujets des années passées, avec la correction détaillée de chaque question.")}
    ${annees.map((a) => `${titreSection(`${a}${a === 1 ? "re" : "e"} année${a === etat.annee ? " · ton année" : ""}`, "📝", "#0E9F5B")}${[1, 2].map((sem) => {
      const l = ues.filter((u) => u.annee === a && dansSemestre(u, sem));
      return l.length ? `<h3 class="ann-sem">Semestre ${sem}</h3><div class="ann-liste">${l.map(carte).join("")}</div>` : "";
    }).join("")}`).join("")}`;
}

/* ---------------------------------------------------------------- Liste des sessions */
async function vueAnnales(zone, ueId, route, section = "annales") {
  if (ueId === UE_CSP_COURS && !route[0]) { location.hash = `#/cours/${ueId}`; return; }
  const u = ueParId(ueId), dossier = ANNALES[ueId];
  if (!u || !dossier) { zone.innerHTML = '<div class="vide">Pas encore d\'annales pour cette matière.</div>'; return; }
  // Annales de son année seulement : l'accès direct par l'adresse est refusé comme le reste
  const autor = await chargerAutorisations();
  const retourFiltre = `<a class="retour" href="#/annales">‹ Annales</a>`;
  if (!autor.annee && !autor.toutes_annees) return ecranChoisirAnnee(zone, retourFiltre);
  if (!annaleAutorisee(ueId, autor)) return ecranAutreAnnee(zone, retourFiltre);
  if (!route[0]) suivreAnnales("annales_matiere", { cle: `ue-${ueId}`, ue: ueId, matiere: u.nom, section });
  if (route[0] === "document") return vueDocumentAnnale(zone, u, dossier);
  if (route[0] && !(section === "ed" && route[0] === "entrainement")) return vueSessionAnnale(zone, u, dossier, route[0]);
  if (section === "ed" && !ED_UES.has(ueId)) { location.hash = `#/cours/${ueId}/annales`; return; }
  const t = teinte(u);
  zone.innerHTML = `<a class="retour" href="${lienRetour(ueId)}">‹ ${libRetour(u)}</a><div class="vide">Chargement des annales…</div>`;
  let I;
  try { I = await indexAnnales(dossier); } catch { zone.innerHTML = `<a class="retour" href="${lienRetour(ueId)}">‹ ${libRetour(u)}</a><div class="carte vide">Annales indisponibles${horsLigne.actif ? " hors ligne" : ""}.</div>`; return; }
  if (ED_UES.has(ueId)) {
    const INTRO = {
      "ED MATHS": "Les ED de statistiques de la fac, corrigés : pose les hypothèses, fais les calculs, puis compare chaque étape.",
      "ED types": "Des ED d'entraînement rédigés par PharmaKix sur le modèle des ED de la fac, avec de nouvelles données et une correction pas à pas.",
      "Biophysique": "Annales de biophysique corrigées, de la plus récente à la plus ancienne. Les questions sont reformulées à partir des corrigés.",
      "Chimie analytique": "Annales de chimie analytique corrigées, avec un formulaire à connaître. Les questions sont reformulées à partir des corrigés."
    };
    const ed = section === "ed";
    if (ed) {
      // Page des ED : deux onglets bien distincts
      const fam = route[0] === "entrainement" ? "entrainement" : "corriges";
      const F = FAMILLES_ED[fam];
      const carteED = (s) => {
        const vu = nbVues(s.id), pct = Math.round((vu / s.questions) * 100);
        const verrou = !s.gratuit && !etat.premium;
        return `<a class="carte ann-session" href="#/cours/${ueId}/ed/${s.id}" style="--c:${t}">
          <span class="ann-session-t"><b>${esc(s.titre)}</b><span class="etiquette ed-${fam}">${F.etiquette}</span>${s.gratuit && !etat.premium ? '<span class="etiquette">Gratuit</span>' : verrou ? '<span class="etiquette premium">Premium</span>' : ""}</span>
          <small>${s.questions} points corrigés · ${s.disciplines.map(esc).join(", ")}</small>
          <span class="barre-prog"><span style="width:${pct}%;background:${t}"></span></span>
          <small class="gris">${vu ? `${vu} / ${s.questions} corrections lues` : "Pas encore commencé"}</small></a>`;
      };
      const liste = I.sessions.filter((s) => rubriqueDe(s) === F.rub);
      zone.innerHTML = `<a class="retour" href="${lienRetour(ueId)}">‹ ${libRetour(u)}</a>
      ${entete(esc(u.nom), "ED de statistiques", "Deux façons de travailler : revoir les ED de la fac, puis t'entraîner sur des sujets nouveaux", t)}
      <div class="segments">${Object.entries(FAMILLES_ED).map(([k, v]) => `<a href="#/cours/${ueId}/ed${k === "entrainement" ? "/entrainement" : ""}" class="${k === fam ? "actif" : ""}">${v.onglet}</a>`).join("")}</div>
      <div class="carte ann-mode ed-explique ed-${fam}"><b>${F.titre}</b>
        <p><strong>C'est quoi ?</strong> ${F.quoi}</p><p><strong>Quand les utiliser ?</strong> ${F.quand}</p>
        ${fam === "corriges" ? `<p class="gris">Prêt à t'entraîner ? <a href="#/cours/${ueId}/ed/entrainement">Passe aux ED pour s'entraîner ›</a></p>` : `<p class="gris">Besoin de revoir la méthode ? <a href="#/cours/${ueId}/ed">Reviens aux ED corrigés de la fac ›</a></p>`}</div>
      <div class="ann-sessions">${liste.map(carteED).join("")}</div>
      <p class="gris" style="margin-top:14px">Les corrections sont rédigées par PharmaKix : vérifie-les avec tes cours.</p>`;
      return;
    }
    const rubs = (I.rubriques || [...new Set(I.sessions.map(rubriqueDe))]).filter((r) => !RUBRIQUES_ED.has(r));
    const carte = (s) => {
      const vu = nbVues(s.id), pct = Math.round((vu / s.questions) * 100);
      const verrou = !s.gratuit && !etat.premium;
      return `<a class="carte ann-session" href="#/cours/${ueId}/annales/${s.id}" style="--c:${t}">
        <span class="ann-session-t"><b>${esc(s.titre)}</b>${s.gratuit && !etat.premium ? '<span class="etiquette">Gratuit</span>' : verrou ? '<span class="etiquette premium">Premium</span>' : ""}</span>
        <small>${s.questions} questions · ${s.disciplines.map(esc).join(", ")}</small>
        <span class="barre-prog"><span style="width:${pct}%;background:${t}"></span></span>
        <small class="gris">${vu ? `${vu} / ${s.questions} corrections lues` : "Pas encore commencé"}</small></a>`;
    };
    zone.innerHTML = `<a class="retour" href="${lienRetour(ueId)}">‹ ${libRetour(u)}</a>
    ${entete(esc(u.nom), "Annales corrigées", "Les sujets de biophysique et de chimie analytique, corrigés", t)}
    <div class="carte ann-mode"><b>Comment s'en servir</b><p>Cherche la réponse avant de regarder, puis ouvre la correction pour comparer. Les corrections sont rédigées par PharmaKix : vérifie-les avec tes cours.</p></div>
    ${rubs.map((r) => `<h2 class="m-titre" style="margin-top:18px">${esc(r)}</h2><p class="gris" style="margin:2px 0 10px">${esc(INTRO[r] || "")}</p>
      <div class="ann-sessions">${I.sessions.filter((s) => rubriqueDe(s) === r).map(carte).join("")}</div>`).join("")}`;
    return;
  }
  const annees = [...new Set(I.sessions.map((s) => s.annee))];
  const qcm = (COURS_ANNALES[ueId] || []).map((o) => etat.resumes.find((r) => r.ue_id === ueId && r.cours_ordre === o)).filter(Boolean);
  zone.innerHTML = `<a class="retour" href="${lienRetour(ueId)}">‹ ${libRetour(u)}</a>
    ${entete(esc(u.nom), "Annales corrigées", `${I.sessions.length} sessions · ${I.total} questions${I.sessions.some((s) => s.qcm) ? "" : " rédactionnelles"} · ${annees.at(-1)} à ${annees[0]}`, t)}
    <div class="carte ann-mode"><b>Comment s'en servir</b><p>Lis la question, rédige ta réponse de tête ou sur papier, puis ouvre la correction. C'est ce qui ancre le mieux le cours.</p></div>
    ${ueId === UE_CSP ? '<div class="carte ann-mode"><b>Corrigés proposés par PharmaKix</b><p>Les sujets sont recopiés tels qu\'ils ont été posés. Les corrigés sont rédigés par PharmaKix, pas par la faculté : vérifie-les toujours avec tes cours. Pour t\'entraîner sur des cas inédits, va dans Cours > CSP.</p></div>' : I.document === false ? "" : `<a class="carte ann-doc" href="#/cours/${ueId}/annales/document" style="--c:${t}">
      <span class="ann-doc-ic">📕</span>
      <span class="ann-doc-t"><b>Ouvrir le document complet</b><small>Les ${I.sessions.length} sessions à la suite, mise en page d'origine. Consultation en ligne : pas de téléchargement.</small></span>
      ${etat.premium ? '<span class="fin">›</span>' : '<span class="etiquette premium">Premium</span>'}
    </a>`}
    ${annees.map((a) => `${titreSection(libAnneeAnnales(I, a), "🗓️", t)}<div class="ann-sessions">${I.sessions.filter((s) => s.annee === a).map((s) => {
      const vu = nbVues(s.id), pct = Math.round((vu / s.questions) * 100);
      const verrou = !s.gratuit && !etat.premium;
      return `<a class="carte ann-session" href="#/cours/${ueId}/annales/${s.id}" style="--c:${t}">
        <span class="ann-session-t"><b>${esc(s.titre)}</b>${s.qcm ? '<span class="etiquette ann-qcm">QCM</span>' : ""}${s.gratuit && !etat.premium ? '<span class="etiquette">Gratuit</span>' : verrou ? '<span class="etiquette premium">Premium</span>' : ""}</span>
        <small>${s.questions} ${s.qcm ? "QCM" : "questions"} · ${s.disciplines.map(esc).join(", ")}</small>
        <span class="barre-prog"><span style="width:${pct}%;background:${t}"></span></span>
        <small class="gris">${vu ? `${vu} / ${s.questions} ${s.qcm ? "questions faites" : "corrections lues"}` : "Pas encore commencée"}</small></a>`;
    }).join("")}</div>`).join("")}
    ${qcm.length ? `${titreSection("QCM d'annales", "🎯", t)}<div class="carte sans-pad liste-cours">${qcm.map((r) => `<a href="#/cours/${ueId}/${r.partie_ordre}/${r.cours_ordre}"><span class="num" style="background:${t}">${r.cours_ordre}</span><span style="flex:1"><div class="t">${esc(r.cours)}</div><div class="s">${r.nb_qcm + r.nb_qrm} questions</div></span><span class="fin">›</span></a>`).join("")}</div>` : ""}`;
}

/* ---------------------------------------------------------------- Document complet */
let lecteurDoc = null;
function fermerLecteur() {
  if (!lecteurDoc) return;
  lecteurDoc.remove(); lecteurDoc = null;
  document.body.classList.remove("doc-ouvert");
}
function ouvrirLecteur(html, titre, retourHash) {
  fermerLecteur();
  const zoomDepart = Number(localStorage.getItem("pk_doc_zoom")) || 1;
  const o = document.createElement("div");
  o.className = "doc-plein";
  o.innerHTML = `<div class="doc-tete">
      <button type="button" class="doc-fermer" aria-label="Fermer le document">‹ Annales</button>
      <b>${esc(titre)}</b>
      <span class="doc-outils">
        <button type="button" class="doc-z" data-p="-1" aria-label="Réduire">A−</button>
        <button type="button" class="doc-z" data-p="1" aria-label="Agrandir">A+</button>
      </span>
    </div>
    <iframe class="doc-vue" sandbox="allow-same-origin" referrerpolicy="no-referrer" title="Annales corrigées"></iframe>`;
  document.body.appendChild(o);
  document.body.classList.add("doc-ouvert");
  lecteurDoc = o;
  const f = o.querySelector(".doc-vue");
  let z = zoomDepart;
  const applique = () => {
    try { f.contentDocument.body.style.zoom = z; } catch {}
    try { localStorage.setItem("pk_doc_zoom", String(z)); } catch {}
  };
  f.addEventListener("load", () => {
    try {
      const d = f.contentDocument;
      d.addEventListener("contextmenu", (e) => e.preventDefault());
      d.addEventListener("copy", (e) => e.preventDefault());
      d.addEventListener("dragstart", (e) => e.preventDefault());
      d.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && ["p", "s", "c"].includes(e.key.toLowerCase())) e.preventDefault(); });
      // les figures du document sont chiffrées comme son texte : l'iframe reste sur notre origine,
      // elle peut donc afficher les objets URL créés ici
      brancherMediasProteges(d);
    } catch {}
    applique();
  });
  f.srcdoc = html;
  o.querySelector(".doc-fermer").onclick = () => { fermerLecteur(); location.hash = retourHash; };
  o.querySelectorAll(".doc-z").forEach((b) => b.onclick = () => {
    z = Math.min(2, Math.max(0.6, z + 0.1 * Number(b.dataset.p)));
    applique();
  });
  const sortie = () => {
    if (!location.hash.includes("/annales/document")) { fermerLecteur(); window.removeEventListener("hashchange", sortie); }
  };
  window.addEventListener("hashchange", sortie);
  document.addEventListener("keydown", function ech(e) {
    if (e.key === "Escape" && lecteurDoc === o) { fermerLecteur(); location.hash = retourHash; document.removeEventListener("keydown", ech); }
  });
}

async function vueDocumentAnnale(zone, u, dossier) {
  const retourHash = `#/cours/${u.id}/annales`;
  const retour = `<a class="retour" href="${retourHash}">‹ Annales</a>`;
  zone.innerHTML = `${retour}<div class="vide">Ouverture du document…</div>`;
  if (!etat.premium) {
    zone.innerHTML = `${retour}<div class="carte vide">Le document complet est réservé aux abonnés Premium.
      <p><a class="comprime" href="#/premium">Voir l'abonnement</a></p></div>`;
    return;
  }
  let html;
  try {
    const r = await fetch(`annales/${dossier}/document.json`);
    if (!r.ok) throw new Error("doc");
    const d = await r.json();
    html = JSON.parse(new TextDecoder().decode(await dechiffrer(d.chiffre))).html;
  } catch {
    zone.innerHTML = `${retour}<div class="carte vide">Document indisponible${horsLigne.actif ? " hors ligne" : ""}.</div>`;
    return;
  }
  suivreAnnales("annales_document", { cle: `${u.id}-document`, ue: u.id, matiere: u.nom, document: "document complet" });
  zone.innerHTML = `${retour}${entete(esc(u.nom), "Document complet", "Lecture en plein écran", teinte(u))}
    <div class="carte vide">Le document est ouvert par-dessus l'écran.
      <p><button class="comprime" type="button" id="doc-rouvrir">Rouvrir le document</button></p></div>`;
  const lancer = () => ouvrirLecteur(html, `Annales · ${u.nom}`, retourHash);
  zone.querySelector("#doc-rouvrir").onclick = lancer;
  lancer();
}

/* ---------------------------------------------------------------- Une session */
async function vueSessionAnnale(zone, u, dossier, sid) {
  const t = teinte(u);
  let retour = u.id === UE_CSP_COURS ? `<a class="retour" href="#/cours/${u.id}">‹ ${esc(u.nom)}</a>` : `<a class="retour" href="#/cours/${u.id}/annales">‹ Annales</a>`;
  zone.innerHTML = `${retour}<div class="vide">Chargement…</div>`;
  let I, S, html;
  try {
    I = await indexAnnales(dossier);
    S = I.sessions.find((s) => s.id === sid);
    if (!S) throw new Error("introuvable");
    if (u.id !== UE_CSP_COURS) retour = `<a class="retour" href="#/cours/${u.id}/${sectionDe(u.id, S)}${rubriqueDe(S) === "ED types" ? "/entrainement" : ""}">‹ ${libSection(u.id, S)}</a>`;
    if (!S.gratuit && !etat.premium) {
      zone.innerHTML = `${retour}${entete(`${u.id === UE_CSP_COURS ? "Cours" : libSection(u.id, S)} · ${esc(u.nom)}`, esc(S.titre), `${S.questions} points corrigés`, t)}
        <div class="carte lanceur-reglages verrouille" style="text-align:center"><span class="gros-cadenas">🔒</span><h3>${estED(u.id, S) ? "ED Premium" : "Session Premium"}</h3>
        <p class="gris">${esc(I.sessions.find((s) => s.gratuit && (!S.rubrique || s.rubrique === S.rubrique))?.titre || "La première session")} est offerte. ${estED(u.id, S) ? "Toutes les autres corrections d'ED" : "Toutes les autres annales corrigées"} sont incluses dans Premium.</p>
        <button class="bouton" id="pw" style="background:${t}">Découvrir Premium</button></div>`;
      $("#pw").addEventListener("click", () => paywall(estED(u.id, S) ? "Les corrections d'ED" : "Les annales corrigées"));
      return;
    }
    const f = await (await fetch(`annales/${dossier}/${sid}.json`)).json();
    const contenu = f.clair || JSON.parse(new TextDecoder().decode(await dechiffrer(f.chiffre)));
    if (contenu.qcm) { html = null; S.qcmContenu = contenu.qcm; } else html = contenu.html;
  } catch (e) {
    zone.innerHTML = `${retour}<div class="carte vide">${e.message === "premium" ? "Cette session est réservée à Premium." : "Session indisponible pour l'instant."}</div>`;
    return;
  }
  if (html === null) return vueAnnaleQCM(zone, u, dossier, I, S, retour);
  const idx = I.sessions.findIndex((s) => s.id === sid);
  const ed = ED_UES.has(u.id);   // ED : ordre naturel (ED 1, ED 2) ; annales : de la plus récente à la plus ancienne
  const rub = S.rubrique || "";
  const groupe = rub ? I.sessions.filter((s) => s.rubrique === rub) : I.sessions;
  const gi = groupe.findIndex((s) => s.id === sid);
  const prec = rub ? groupe[gi - 1] : (ed ? I.sessions[idx - 1] : I.sessions[idx + 1]);
  const suiv = rub ? groupe[gi + 1] : (ed ? I.sessions[idx + 1] : I.sessions[idx - 1]);
  const unite = estED(u.id, S) ? "points corrigés" : "questions";
  zone.innerHTML = `${retour}${entete(`${u.id === UE_CSP_COURS ? "Cours" : libSection(u.id, S)} · ${esc(u.nom)}`, esc(S.titre), `${S.questions} ${unite} · ${S.disciplines.map(esc).join(", ")}`, t)}
    ${estED(u.id, S) ? `<div class="carte ann-mode ed-explique ${rubriqueDe(S) === "ED types" ? "ed-entrainement" : "ed-corriges"}"><b>${rubriqueDe(S) === "ED types" ? "✍️ ED pour s'entraîner" : "📘 ED corrigé de la fac"}</b><p>${rubriqueDe(S) === "ED types" ? "Sujet nouveau : fais chaque exercice seul sur papier avant d'ouvrir la correction." : "Le sujet de ton ED de la fac, corrigé pas à pas : compare avec ce que tu as fait en séance."}</p></div>` : ""}
    <div class="ann-barre"><span id="ann-compte"></span><button class="bouton secondaire petit" id="ann-tout">Tout afficher</button></div>
    <div class="ann" style="--c:${t}">${html}</div>
    <div class="ann-nav">${prec ? `<a class="bouton secondaire" href="#/cours/${u.id}/${sectionDe(u.id, prec)}/${prec.id}">‹ ${esc(prec.titre)}</a>` : "<span></span>"}
      ${suiv ? `<a class="bouton secondaire" href="#/cours/${u.id}/${sectionDe(u.id, suiv)}/${suiv.id}">${esc(suiv.titre)} ›</a>` : ""}</div>`;
  const majCompte = () => { $("#ann-compte").textContent = `${nbVues(sid)} / ${S.questions} corrections lues`; };
  const ouvrir = (art, ouvert = true) => {
    const rep = art.querySelector(".ann-rep"), btn = art.querySelector(".ann-voir");
    rep.hidden = !ouvert; btn.textContent = ouvert ? "Masquer la correction" : "Voir la correction";
    art.classList.toggle("ouverte", ouvert);
    if (ouvert) { marquerVue(art.dataset.k); ajusterPlusTard(rep); }
  };
  zone.querySelectorAll(".ann-q").forEach((art) => art.querySelector(".ann-voir").addEventListener("click", () => { ouvrir(art, art.querySelector(".ann-rep").hidden); majCompte(); }));
  zone.querySelectorAll(".ann-q").forEach((art) => {
    const rep = art.querySelector(".ann-rep");
    const num = art.querySelector(".ann-num")?.textContent || "";
    const bloc = document.createElement("div");
    bloc.className = "ann-pied";
    // Seule la référence de la question circule : le texte de la correction reste dans le fichier.
    bloc.innerHTML = `<button type="button" class="lien-bouton">Signaler une erreur</button>${flechePartage(
      { type: "annale", dossier, session: sid, question: art.dataset.k || "", ue: u.id, num, titre: S.titre, matiere: u.nom },
      "Envoyer cette question à un ami")}`;
    rep.appendChild(bloc);
    bloc.querySelector(".lien-bouton").addEventListener("click", () => {
      const enonce = (art.querySelector(".ann-enonce")?.textContent || "").trim();
      signaler({ enonce: `[${S.titre} · ${num}] ${enonce}`, ue_id: u.id }, `${u.nom} · ${S.titre}`);
    });
    brancherFleches(bloc);
  });
  let tout = false;
  $("#ann-tout").addEventListener("click", () => {
    tout = !tout;
    zone.querySelectorAll(".ann-q").forEach((art) => ouvrir(art, tout));
    $("#ann-tout").textContent = tout ? "Tout masquer" : "Tout afficher";
    majCompte();
  });
  const ann = zone.querySelector(".ann");
  ["copy", "cut", "contextmenu", "dragstart"].forEach((ev) => ann.addEventListener(ev, (e) => e.preventDefault()));
  brancherMediasProteges(ann);   // figures chiffrées : <img data-prot data-cle="annales">
  // réécritures des administrateurs, puis le stylo si on en est un
  if (typeof brancherCorrections === "function") brancherCorrections(ann, dossier).catch(() => {});
  ajusterPlusTard(ann);
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => ajusterPlusTard(ann));
    ro.observe(ann);
    addEventListener("hashchange", () => ro.disconnect(), { once: true });
  } else {
    addEventListener("resize", () => ajusterPlusTard(ann));
  }
  majCompte();
  suivreAnnales("annales_session", {
    cle: `${u.id}-${sid}`, ue: u.id, matiere: u.nom, session: sid, titre: S.titre,
    annee_univ: S.annee ?? null, type_session: typeSession(S.titre), semestre: u.semestre ?? null,
    section: sectionDe(u.id, S)
  });
  // Année universitaire et semestre consultés : deux dimensions à part, chacune dédoublonnée 30 min
  if (S.annee) suivreAnnales("annales_annee", { cle: `${u.id}-${S.annee}`, ue: u.id, matiere: u.nom, annee_univ: S.annee });
  if (u.semestre) suivreAnnales("annales_semestre", { cle: `${u.id}-s${u.semestre}`, ue: u.id, matiere: u.nom, semestre: u.semestre });
  suivreTempsAnnale(`${u.id}-${sid}`, u, S);
}

/* ---------------------------------------------------------------- Une annale QCM
   L'étudiant choisit : faire l'annale (série de QCM comme dans les cours, correction après chaque
   question, puis correction déroulée de tous les items), ou lire directement la correction. */
function questionsAnnaleQCM(S) {
  return S.qcmContenu.questions.map((q, i) => ({
    type: "qrm", num: q.num || i + 1, k: `${S.id}-q${q.num || i + 1}`, cours: `${S.titre} · Q${q.num || i + 1}`,
    contexte: q.contexte || "", enonce: q.enonce, reponses: q.reponses, bonnes: q.bonnes,
    explications: q.explications || [], explication: q.explication || ""
  }));
}
function vueAnnaleQCM(zone, u, dossier, I, S, retour) {
  const t = teinte(u);
  const qs = questionsAnnaleQCM(S);
  const groupe = I.sessions.filter((s) => (s.rubrique || "") === (S.rubrique || ""));
  const gi = groupe.findIndex((s) => s.id === S.id);
  const prec = groupe[gi + 1], suiv = groupe[gi - 1];    // de la plus récente à la plus ancienne
  const nav = `<div class="ann-nav">${prec ? `<a class="bouton secondaire" href="#/cours/${u.id}/annales/${prec.id}">‹ ${esc(prec.titre)}</a>` : "<span></span>"}
      ${suiv ? `<a class="bouton secondaire" href="#/cours/${u.id}/annales/${suiv.id}">${esc(suiv.titre)} ›</a>` : ""}</div>`;
  const tete = `${retour}${entete(`Annales QCM · ${esc(u.nom)}`, esc(S.titre), `${qs.length} QCM · ${S.disciplines.map(esc).join(", ")}`, t)}`;
  const faire = () => {
    lancerSerie({ titre: S.titre, questions: qs, couleur: t, melanger: false, nomCours: `${u.nom} · ${S.titre}`, annale: true,
      onReponse: (q) => marquerVue(q.k) });
  };
  const choix = () => {
    zone.innerHTML = `${tete}
      ${S.qcmContenu.consigne ? `<div class="carte ann-mode"><b>Consigne de l'épreuve</b><p>${esc(S.qcmContenu.consigne)}</p></div>` : ""}
      <div class="ann-choix" style="--c:${t}">
        <button type="button" class="carte ann-choix-btn" id="qcm-faire"><span class="ann-choix-ic">✍️</span><b>Faire l'annale</b>
          <small>Les ${qs.length} questions dans l'ordre du sujet, comme les quiz des matières : la correction de chaque item s'affiche après chaque question, puis ton score au barème de la fac et la correction complète en déroulé.</small></button>
        <button type="button" class="carte ann-choix-btn" id="qcm-corr"><span class="ann-choix-ic">📖</span><b>Voir la correction</b>
          <small>Toutes les questions avec les bonnes réponses et la justification de chaque item, à lire d'un bout à l'autre.</small></button>
      </div>
      <p class="gris" style="margin-top:12px">Barème de la fac : 1 point par question sans faute, 0,5 avec une erreur, 0,2 avec deux erreurs, 0 au-delà. Les corrections sont rédigées par PharmaKix : vérifie-les avec tes cours.</p>
      ${nav}`;
    $("#qcm-faire").addEventListener("click", faire);
    $("#qcm-corr").addEventListener("click", correction);
  };
  const correction = () => {
    qs.forEach((q) => marquerVue(q.k));
    zone.innerHTML = `${tete}
      <div class="ann-barre"><button class="bouton secondaire petit" id="qcm-retour-choix">‹ Faire l'annale plutôt</button><span>${qs.length} QCM corrigés</span></div>
      <div class="ann deroule-corps" style="--c:${t};--teinte:${t}">${correctionDeroulee(qs)}</div>
      ${nav}`;
    $("#qcm-retour-choix").addEventListener("click", () => { choix(); scrollTo(0, 0); });
    const ann = zone.querySelector(".ann");
    ["copy", "cut", "contextmenu", "dragstart"].forEach((ev) => ann.addEventListener(ev, (e) => e.preventDefault()));
    zone.querySelectorAll(".der-q").forEach((art, i) => {
      const pied = document.createElement("div");
      pied.className = "ann-pied";
      pied.innerHTML = `<button type="button" class="lien-bouton">Signaler une erreur</button>`;
      pied.querySelector("button").addEventListener("click", () => signaler({ enonce: `[${S.titre} · Q${qs[i].num}] ${qs[i].enonce}`, ue_id: u.id }, `${u.nom} · ${S.titre}`));
      art.appendChild(pied);
    });
  };
  choix();
  suivreAnnales("annales_session", {
    cle: `${u.id}-${S.id}`, ue: u.id, matiere: u.nom, session: S.id, titre: S.titre,
    annee_univ: S.annee ?? null, type_session: typeSession(S.titre), semestre: u.semestre ?? null, section: "annales"
  });
  suivreTempsAnnale(`${u.id}-${S.id}`, u, S);
}

/* Temps passé sur une session : une seule mesure, à la sortie de la page */
let chronoAnnale = null;
function suivreTempsAnnale(cle, u, S) {
  if (chronoAnnale) chronoAnnale.arreter();
  const debut = Date.now();
  let envoye = false;
  const envoyer = () => {
    if (envoye) return;
    const secondes = Math.round((Date.now() - debut) / 1000);
    envoye = true;
    removeEventListener("hashchange", envoyer);
    document.removeEventListener("visibilitychange", cache);
    if (secondes < 3 || secondes > 7200) return;      // ouverture par erreur, ou onglet oublié
    suivreAnnales("annales_temps", { cle, ue: u.id, matiere: u.nom, session: S.id, secondes });
  };
  const cache = () => { if (document.visibilityState === "hidden") envoyer(); };
  addEventListener("hashchange", envoyer, { once: true });
  document.addEventListener("visibilitychange", cache);
  chronoAnnale = { arreter: envoyer };
}

/* ---------------------------------------------------------------- Page d'une matière : un parcours */
async function vueMatiereCSP(zone, u) {
  const t = teinte(u);
  zone.innerHTML = `<a class="retour" href="#/cours">‹ Matières</a><div class="vide">Chargement…</div>`;
  let I;
  try { I = await indexAnnales(ANNALES[u.id]); } catch { zone.innerHTML = `<a class="retour" href="#/cours">‹ Matières</a><div class="carte vide">CSP indisponible${horsLigne.actif ? " hors ligne" : ""}.</div>`; return; }
  const lu = (S) => nbVues(S.id);
  const tot = I.sessions.reduce((n, S) => n + S.questions, 0), faites = I.sessions.reduce((n, S) => n + lu(S), 0);
  zone.innerHTML = `<a class="retour" href="#/cours">‹ Matières</a>
    <div class="entete-page"><div class="sur" style="color:${t}">${u.annee}<sup>e</sup> année · Semestres 1 et 2</div><h1>CSP</h1>
      <p>${I.sessions.length} chapitres · 50 cas cliniques d'entraînement · ${tot} questions · ${tot ? Math.round((faites / tot) * 100) : 0} % fait</p></div>
    <div class="carte ann-mode"><b>Cas inédits écrits par PharmaKix</b><p>Ces cas suivent la structure du CSP (cas clinique, questions rédactionnelles, correction détaillée). Les corrigés sont rédigés par PharmaKix, pas par la faculté : vérifie-les avec tes cours. Les vrais sujets des années passées sont dans Annales.</p></div>
    ${titreSection("Chapitres", "🧪", t)}
    <div class="carte sans-pad liste-cours">${I.sessions.map((S, i) => {
      const pct = Math.round((lu(S) / S.questions) * 100), verrou = !S.gratuit && !etat.premium;
      return `<a href="#/cours/${u.id}/annales/${S.id}"><span class="num" style="background:${pct >= 100 ? "#34C759" : t}">${pct >= 100 ? "✓" : i + 1}</span>
        <span style="flex:1;min-width:0"><div class="t">${esc(S.titre.replace(/^Cas cliniques · /, ""))}</div><div class="s">${S.questions} questions · ${S.disciplines.map(esc).join(", ")}${pct ? ` · ${pct} % faites` : ""}</div></span>
        ${verrou ? '<span class="etiquette premium">Premium</span>' : S.gratuit ? '<span class="etiquette">Gratuit</span>' : ""}</a>`;
    }).join("")}</div>`;
}

/* ---------------- TP et ED de la fac
   Les séances de TP et d'ED sont écrites comme des leçons (table pathologies, genre = 'ed').
   La colonne ue_id les rattache à la matière de la fac : c'est ce qui permet de les ranger
   dans la page de la matière, à côté des annales, plutôt que dans les leçons PharmaKix. */
let indexED = null;
async function edParUE() {
  if (indexED) return indexED;
  const { data, error } = await sb.from("pathologies")
    .select("id,matiere_id,nom,icone,description,duree_minutes,ue_id,ordre")
    .eq("genre", "ed").not("ue_id", "is", null).order("ordre");
  if (error) return new Map();          // pas de cache sur erreur : on réessaie au prochain affichage
  const m = new Map();
  for (const p of data || []) { if (!m.has(p.ue_id)) m.set(p.ue_id, []); m.get(p.ue_id).push(p); }
  indexED = m;
  return m;
}

/* ---------------- Lecture d'une séance de TP ou d'ED
   Même présentation que les annales : un document suivi, qu'on lit sans pouvoir le copier
   ni l'enregistrer. Les questions de la séance restent accessibles en bas, comme un quiz. */
async function vueSeanceTP(zone, ueId, id) {
  const u = ueParId(ueId);
  if (!u) { zone.innerHTML = '<div class="vide">Matière introuvable.</div>'; return; }
  const t = teinte(u);
  const retour = `<a class="retour" href="#/cours/${ueId}">‹ ${esc(u.nom)}</a>`;
  zone.innerHTML = `${retour}<div class="vide">Chargement…</div>`;

  const liste = (await edParUE()).get(ueId) || [];
  const p = liste.find((x) => x.id === id);
  if (!p) { zone.innerHTML = `${retour}<div class="carte vide">Séance introuvable.</div>`; return; }
  const i = liste.indexOf(p);
  if (i > 0 && !estPremium()) {
    zone.innerHTML = `${retour}${entete(`TP et ED · ${esc(u.nom)}`, esc(p.nom), esc(p.description || ""), t)}
      <div class="carte lanceur-reglages verrouille" style="text-align:center"><span class="gros-cadenas">🔒</span><h3>Séance Premium</h3>
      <p class="gris">${esc(liste[0].nom)} est offerte. Toutes les autres séances de TP et d'ED sont incluses dans Premium.</p>
      <button class="bouton" id="pw" style="background:${t}">Découvrir Premium</button></div>`;
    $("#pw").addEventListener("click", () => paywall("Les TP et ED corrigés"));
    return;
  }

  const [sec, qs] = await Promise.all([
    sb.from("sections_lecon").select("titre,icone,contenu,ordre").eq("pathologie_id", id).order("ordre"),
    sb.from("questions_lecon").select("id,question,reponses,bonne_reponse,bonnes_reponses,explication,ordre").eq("pathologie_id", id).order("ordre")
  ]);
  const sections = sec.data || [];
  if (!sections.length) { zone.innerHTML = `${retour}<div class="carte vide">Séance indisponible pour l'instant.</div>`; return; }
  const questions = (qs.data || []).map((q) => {
    const bonnes = q.bonnes_reponses?.length ? q.bonnes_reponses : [q.bonne_reponse];
    return { id: q.id, enonce: q.question, reponses: q.reponses, bonnes, type: bonnes.length > 1 ? "qrm" : "qcm",
             explication: q.explication || "", cours: p.nom, cle: `${p.id}|${q.question}`, pathologie_id: p.id };
  });
  const prec = liste[i - 1], suiv = liste[i + 1];
  const lien = (x) => `#/cours/${ueId}/tp/${encodeURIComponent(x.id)}`;

  zone.innerHTML = `${retour}
    ${entete(`TP et ED · ${esc(u.nom)}`, esc(p.nom), `${sections.length} partie${sections.length > 1 ? "s" : ""} · ${p.duree_minutes} min de lecture`, t)}
    <div class="ann doc-seance" style="--c:${t}">
      <div class="doc-couv">
        <div class="doc-sur">${u.annee}<sup>e</sup> année · Semestre ${u.semestre} · ${esc(u.nom)}</div>
        <h2 class="doc-titre">${esc(p.nom.replace(/^(ED|TD|TP)\s*·\s*/, ""))}</h2>
        <svg class="doc-trace" viewBox="0 0 600 70" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 35 H150 l14 -26 l13 50 l12 -58 l14 48 l11 -14 H300 l16 -22 l12 44 l13 -52 l14 44 l10 -14 H600" /></svg>
        <p class="doc-resume">${esc(p.description || "La séance faite en cours, rédigée et corrigée.")}</p>
        <div class="doc-stats">
          <div><b>${sections.length}</b><small>partie${sections.length > 1 ? "s" : ""}</small></div>
          ${questions.length ? `<div><b>${questions.length}</b><small>questions corrigées</small></div>` : ""}
          <div><b>${p.duree_minutes}</b><small>min de lecture</small></div>
        </div>
        <p class="doc-pied">pharmakix.fr · Document réservé aux abonnés PharmaKix</p>
      </div>
      <div class="doc-page">
        <h3 class="doc-h">Sommaire</h3>
        <p class="doc-note">La séance est rédigée dans l'ordre de la correction. Chaque partie reprend un temps de l'ED.</p>
        <ol class="doc-som">${sections.map((x, n) => `<li><a href="#" data-part="${n}"><span>${n + 1}</span>${esc(x.titre)}</a></li>`).join("")}</ol>
      </div>
      <div class="doc-page">${sections.map((x, n) => `<div class="ann-prof" id="part-${n}"><span>${esc(x.titre)}</span><small>${n + 1} / ${sections.length}</small></div>
        <div class="md">${md(x.contenu)}</div>`).join("")}</div>
    </div>
    ${questions.length ? `<div class="carte fin-lecon" style="--c:${t}"><h3>Tu as fini de lire ?</h3>
      <p class="gris">${questions.length} questions pour vérifier que la séance est acquise.</p>
      <div class="actions-serie"><button class="bouton" id="quiz-tp" style="background:${t}">Faire les questions de la séance</button></div></div>` : ""}
    <div class="ann-nav">${prec ? `<a class="bouton secondaire" href="${lien(prec)}">‹ ${esc(prec.nom)}</a>` : "<span></span>"}
      ${suiv ? `<a class="bouton secondaire" href="${lien(suiv)}">${esc(suiv.nom)} ›</a>` : ""}</div>`;

  const doc = zone.querySelector(".doc-seance");
  doc.querySelectorAll("[data-part]").forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault(); document.getElementById(`part-${a.dataset.part}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }));
  ["copy", "cut", "contextmenu", "dragstart"].forEach((ev) => doc.addEventListener(ev, (e) => e.preventDefault()));
  $("#quiz-tp")?.addEventListener("click", () => lancerSerie({ titre: p.nom, questions, couleur: t, nomCours: p.nom }));
}

async function vueMatiere(zone, ueId) {
  const u = ueParId(ueId);
  if (!u) { zone.innerHTML = '<div class="vide">Matière introuvable.</div>'; return; }
  if (ueId === UE_CSP_COURS) return vueMatiereCSP(zone, u);
  const t = teinte(u);
  const tous = etat.resumes.filter((r) => r.ue_id === ueId).sort((a, b) => a.partie_ordre - b.partie_ordre || a.cours_ordre - b.cours_ordre);
  const horsCours = new Set(COURS_ANNALES[ueId] || []);
  const cours = tous.filter((r) => !horsCours.has(r.cours_ordre));
  const total = tous.reduce((s, r) => s + r.nb_qcm + r.nb_qrm, 0);
  const bilans = new Map(tous.map((r) => [r, bilanCours(r)]));
  const faites = [...bilans.values()].reduce((s, b) => s + b.faites, 0);
  const pctMatiere = total ? Math.round((faites / total) * 100) : 0;
  const aAnnales = !!ANNALES[ueId];
  const aED = ED_UES.has(ueId);   // matière avec une section ED et une section Annales séparées
  const edsUE = (await edParUE()).get(ueId) || [];   // TP et ED corrigés de cette matière
  const aEDTP = edsUE.length > 0;
  // Numérotation des étapes : 1 Apprendre, 2 S'entraîner, puis ce que la matière possède.
  let nEtape = 2;
  const nStats = aED ? ++nEtape : 0;
  const nAnn = aAnnales ? ++nEtape : 0;
  const nEDTP = aEDTP ? ++nEtape : 0;
  const nExtra = nEtape + 1;

  const ligneCours = (r) => {
    const b = bilans.get(r);
    const verrou = r.premium && !etat.premium;
    return `<a href="#/cours/${ueId}/${r.partie_ordre}/${r.cours_ordre}"><span class="num" style="background:${b.pct >= 100 ? "#34C759" : t}">${b.pct >= 100 ? "✓" : r.cours_ordre}</span>
      <span style="flex:1;min-width:0"><div class="t">${esc(r.cours)}</div><div class="s">${r.nb_qcm + r.nb_qrm} questions${b.faites ? ` · ${b.pct} % faites` : ""}</div></span>
      ${verrou ? '<span class="etiquette premium">Premium</span>' : r.premium ? "" : '<span class="etiquette">Gratuit</span>'}</a>`;
  };
  // Chapitres thématiques si la matière en a, sinon les parties de la fac
  let groupes;
  const ch = CHAPITRES[ueId];
  if (ch) {
    const parOrdre = new Map(cours.map((r) => [r.cours_ordre, r]));
    const pris = new Set();
    groupes = ch.map((c) => ({ titre: c.titre, cours: c.cours.map((o) => { pris.add(o); return parOrdre.get(o); }).filter(Boolean) }));
    const reste = cours.filter((r) => !pris.has(r.cours_ordre));
    if (reste.length) groupes.push({ titre: "Autres cours", cours: reste });
    groupes = groupes.filter((g) => g.cours.length);
  } else {
    const parties = [...new Map(cours.map((r) => [r.partie_ordre, r.partie])).entries()];
    groupes = parties.map(([o, nom]) => ({ titre: nom || "Cours", cours: cours.filter((r) => r.partie_ordre === o) }));
  }
  const blocGroupe = (g, i) => {
    const tot = g.cours.reduce((s, r) => s + bilans.get(r).total, 0), fa = g.cours.reduce((s, r) => s + bilans.get(r).faites, 0);
    const pct = tot ? Math.round((fa / tot) * 100) : 0;
    if (groupes.length === 1) return `<div class="carte sans-pad liste-cours">${g.cours.map(ligneCours).join("")}</div>`;
    // volets tous repliés à l'arrivée : l'étudiant ouvre le chapitre qu'il veut
    return `<details class="carte sans-pad chapitre" style="--c:${t}">
      <summary><span class="chap-num">${i + 1}</span><span class="chap-t"><b>${esc(g.titre)}</b><small>${g.cours.length} cours · ${pct} % fait</small></span>
        <span class="chap-prog"><span style="width:${pct}%"></span></span><span class="chap-chevron">›</span></summary>
      <div class="liste-cours">${g.cours.map(ligneCours).join("")}</div></details>`;
  };
  const etape = (n, ic, titre, detail, attrs) => `<a class="etape" ${attrs} style="--c:${t}"><span class="etape-n">${n}</span><span class="etape-ic">${ic}</span><b>${titre}</b><small>${detail}</small></a>`;

  zone.innerHTML = `<a class="retour" href="#/cours">‹ Matières</a>
    <div class="entete-page"><div class="sur" style="color:${t}">${u.annee}<sup>e</sup> année · Semestre ${u.semestre}</div><h1>${esc(u.nom)}</h1>
      <p>${cours.length} cours · ${total} questions${aAnnales ? (aED ? " · ED et annales corrigés" : " · annales corrigées") : ""}${aEDTP ? ` · ${edsUE.length} TP et ED` : ""} · ${pctMatiere} % fait</p></div>
    <div class="parcours">
      ${etape(1, "📖", "Apprendre", `${cours.length} cours, fiches et flashcards`, 'href="#" data-va="m-apprendre"')}
      ${etape(2, "🎯", "S'entraîner", "Séries de questions sur toute la matière", 'href="#" data-va="m-entrainer"')}
      ${aED ? etape(nStats, "📐", "ED", "Corrigés de la fac et sujets pour s'entraîner", 'href="#" data-va="m-ed"') : ""}
      ${aAnnales ? etape(nAnn, "📝", "Annales", aED ? "Biophysique et chimie analytique" : "Les sujets d'examen corrigés", `href="#/cours/${ueId}/annales"`) : ""}
      ${aEDTP ? etape(nEDTP, "📐", "TP et ED", `${edsUE.length} séance${edsUE.length > 1 ? "s" : ""} corrigée${edsUE.length > 1 ? "s" : ""}`, 'href="#" data-va="m-edtp"') : ""}
      ${ueId === 14 && tpPourMoi() ? etape(nExtra, "🔬", "TP partiel", "Parasites sur lame : ecto et endoparasites", 'href="#/tp-infectio"') : ""}
      ${ueId === UE_SCHEMAS ? etape(nExtra, "🧬", "Schémas", "Les schémas des cours, à légender soi-même", 'href="#/biodiversite"') : ""}
      ${ueId === UE_PHARMACOGNOSIE ? etape(nExtra, "🔬", "TP", "Reconnaître les drogues végétales en vitrine", 'href="#/tp-pharmaco"') : ""}
    </div>

    <h2 class="m-titre" id="m-apprendre"><span style="background:${t}">1</span>Apprendre le cours</h2>
    <p class="m-aide">Les cours sont rangés par chapitre. Dans chaque cours : les QCM, la fiche PDF et les flashcards.</p>
    ${groupes.map(blocGroupe).join("")}
    <div id="m-supports"></div>

    <h2 class="m-titre" id="m-entrainer"><span style="background:${t}">2</span>S'entraîner</h2>
    <div class="outils">
      <button class="carte outil" id="serie-matiere"><span class="ic">🎯</span><span><h3>Série mélangée</h3><p>20 questions de toute la matière, tous niveaux</p></span></button>
      <button class="carte outil" id="serie-mesure"><span class="ic">☑️</span><span><h3>Série sur mesure</h3><p>Le contenu, le niveau et le nombre de questions</p></span></button>
      <a class="carte outil" href="#/revision/erreurs"><span class="ic">↩︎</span><span><h3>Mes erreurs</h3><p>Reprendre les questions ratées</p></span></a>
    </div>

    ${ueId === UE_PHARMACOGNOSIE ? `<h2 class="m-titre" id="m-tp"><span style="background:${t}">${nExtra}</span>TP — reconnaissance des drogues</h2>
    <a class="carte ann-appel" href="#/tp-pharmaco" style="--c:${t}"><span class="ann-appel-ic">🔬</span>
      <span><b>Reconnaître une drogue végétale en vitrine</b><small>L'organe, le nom français, le nom latin et la famille — comme à l'examen</small></span><span class="fin">›</span></a>` : ""}

    ${aED ? `<h2 class="m-titre" id="m-ed"><span style="background:${t}">${nStats}</span>ED de statistiques</h2>
    <a class="carte ann-appel" href="#/cours/${ueId}/ed" style="--c:${t}"><span class="ann-appel-ic">📘</span>
      <span><b>ED corrigés de la fac</b><small>Les sujets faits en séance, corrigés pas à pas : pour revoir la méthode</small></span><span class="fin">›</span></a>
    <a class="carte ann-appel" href="#/cours/${ueId}/ed/entrainement" style="--c:${t}"><span class="ann-appel-ic">✍️</span>
      <span><b>ED pour s'entraîner</b><small>Des sujets nouveaux sur le même modèle : à faire seul, puis corriger</small></span><span class="fin">›</span></a>` : ""}
    ${aAnnales ? `<h2 class="m-titre" id="m-annales"><span style="background:${t}">${nAnn}</span>Annales corrigées</h2>
    <a class="carte ann-appel" href="#/cours/${ueId}/annales" style="--c:${t}" id="m-ann"><span class="ann-appel-ic">📝</span>
      <span><b>${aED ? "Annales de biophysique et de chimie analytique, corrigées" : "Les sujets d'examen, corrigés"}</b><small id="m-ann-info">Toutes les sessions, classées par année</small></span><span class="fin">›</span></a>` : ""}
    ${aEDTP ? `<h2 class="m-titre" id="m-edtp"><span style="background:${t}">${nEDTP}</span>TP et ED corrigés</h2>
    <p class="m-aide">Les séances de TP et d'ED faites en cours, remises au propre et corrigées, avec leurs questions à la fin.</p>
    <div class="carte sans-pad liste-cours">${edsUE.map((p, i) => {
      const libre = estPremium() || i === 0;
      return `<a href="${libre ? `#/cours/${ueId}/tp/${encodeURIComponent(p.id)}` : "#"}" data-tpv="${libre ? "" : "1"}">
      <span class="num" style="background:${t}">${emoji(p.icone)}</span>
      <span style="flex:1;min-width:0"><div class="t">${esc(p.nom)}</div><div class="s">${esc(p.description || "")}</div></span>
      ${libre ? `<span class="s">${p.duree_minutes} min</span>` : '<span class="etiquette premium">Premium</span>'}</a>`;
    }).join("")}</div>` : ""}
    ${ueId === UE_SCHEMAS ? `<h2 class="m-titre" id="m-schemas"><span style="background:${t}">${nExtra}</span>Schémas interactifs</h2>
    <a class="carte ann-appel" href="#/biodiversite" style="--c:${t}"><span class="ann-appel-ic">🧬</span>
      <span><b>Les schémas des cours, à légender soi-même</b><small>Clique sur une structure pour sa définition, puis passe en mode révision : les numéros disparaissent</small></span><span class="fin">›</span></a>` : ""}
`;

  zone.querySelectorAll("[data-va]").forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault(); document.getElementById(a.dataset.va)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }));
  zone.querySelectorAll('[data-tpv="1"]').forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); paywall("Les TP et ED corrigés"); }));
  $("#serie-mesure").addEventListener("click", () => ouvrirSelecteurCours(ueId));
  $("#serie-matiere").addEventListener("click", async () => {
    const accessibles = tous.filter((r) => etat.premium || !r.premium);
    toast("Préparation de la série…");
    let qs = [];
    for (const r of accessibles) qs = qs.concat(await questionsDuCours(r.ue_id, r.partie_ordre, r.cours_ordre));
    if (!qs.length) return toast("Aucune question accessible.");
    lancerSerie({ titre: u.nom, questions: melanger(qs).slice(0, 20), couleur: t, nomCours: u.nom });
  });
  if (aAnnales) indexAnnales(ANNALES[ueId]).then((I) => {
    const a = [...new Set(I.sessions.map((s) => s.annee))];
    const info = $("#m-ann-info");
    if (!info) return;
    if (!ED_UES.has(ueId)) { info.textContent = `${I.sessions.length} sessions · ${I.total} questions · ${a.at(-1)} à ${a[0]}`; return; }
    const ann = I.sessions.filter((s) => !estED(ueId, s));
    info.textContent = `${ann.length} sessions · ${ann.reduce((n, s) => n + s.questions, 0)} questions`;
  }).catch(() => {});
  // Supports PDF de la matière (cours_pdf)
  sb.from("cours_pdf").select("id,titre,description,chemin,pages,premium").eq("ue_id", ueId).order("ordre").then(({ data }) => {
    const boite = $("#m-supports");
    if (!boite || !data?.length) return;
    boite.innerHTML = `${titreSection("Supports PDF", "📄", t)}<div class="carte sans-pad liste-cours">${data.map((d) => `<a href="#" data-pdf="${esc(d.chemin)}" data-prem="${d.premium ? 1 : 0}">
      <span class="num" style="background:${t}">${ic("document")}</span><span style="flex:1;min-width:0"><div class="t">${esc(d.titre)}</div><div class="s">${esc(d.description || "")}${d.pages ? ` · ${d.pages} pages` : ""}</div></span>
      ${d.premium && !etat.premium ? '<span class="etiquette premium">Premium</span>' : ""}</a>`).join("")}</div>`;
    boite.querySelectorAll("[data-pdf]").forEach((a) => a.addEventListener("click", async (e) => {
      e.preventDefault();
      if (a.dataset.prem === "1" && !etat.premium) return paywall("Les supports PDF");
      const { data: s } = await sb.storage.from("cours").createSignedUrl(a.dataset.pdf, 3600);
      if (s?.signedUrl) window.open(s.signedUrl, "_blank", "noopener"); else toast("Support indisponible pour l'instant.");
    }));
  }).catch(() => {});
}

/* ---------------------------------------------------------------- Série sur mesure : un cours, plusieurs, une section ou toute la matière */
function groupesMatiere(ueId) {
  const horsCours = new Set(COURS_ANNALES[ueId] || []);
  const cours = etat.resumes.filter((r) => r.ue_id === ueId && !horsCours.has(r.cours_ordre))
    .sort((a, b) => a.partie_ordre - b.partie_ordre || a.cours_ordre - b.cours_ordre);
  const ch = CHAPITRES[ueId];
  if (ch) {
    const parOrdre = new Map(cours.map((r) => [r.cours_ordre, r]));
    const pris = new Set();
    const g = ch.map((c) => ({ titre: c.titre, cours: c.cours.map((o) => { pris.add(o); return parOrdre.get(o); }).filter(Boolean) }));
    const reste = cours.filter((r) => !pris.has(r.cours_ordre));
    if (reste.length) g.push({ titre: "Autres cours", cours: reste });
    return g.filter((x) => x.cours.length);
  }
  const parties = [...new Map(cours.map((r) => [r.partie_ordre, r.partie])).entries()];
  return parties.map(([o, nom]) => ({ titre: nom || "Cours", cours: cours.filter((r) => r.partie_ordre === o) }));
}

function ouvrirSelecteurCours(ueId, preselection = []) {
  const u = ueParId(ueId);
  if (!u) return;
  const t = teinte(u);
  const groupes = groupesMatiere(ueId);
  const accessible = (r) => etat.premium || !r.premium;
  const cle = (r) => `${r.partie_ordre}-${r.cours_ordre}`;
  const choisis = new Set(preselection.map(String));
  let nb = Number(localStorage.getItem("serieMesureNb") || 20);
  let niv = localStorage.getItem("serieMesureNiv") || "tous";
  const auNiveau = (q, n = niv) => n === "tous" || String(q.difficulte || 2) === n;
  const nomNiveau = (v) => (v === "tous" ? "Aléatoire" : NIVEAUX.find((x) => x[0] === v)[1]);
  const nbQ = (r) => r.nb_qcm + r.nb_qrm;
  const fond = document.createElement("div");
  fond.className = "fenetre-fond";
  fond.innerHTML = `<div class="fenetre fenetre-large sel-cours" style="--c:${t}">
    <div class="sel-tete"><h3>S'entraîner sur ${esc(u.nom)}</h3><button class="bouton discret" id="sc-x" aria-label="Fermer">✕</button></div>
    <p class="gris" style="margin-top:0">Coche un cours, plusieurs cours, une section entière ou toute la matière, puis choisis le niveau.</p>
    <div class="sel-rapide"><button class="puce" id="sc-tout">Toute la matière</button><button class="puce" id="sc-rien">Tout décocher</button></div>
    <div class="sel-liste">${groupes.map((g, i) => `<div class="sel-groupe">
      <label class="sel-ligne sel-section"><input type="checkbox" data-g="${i}"><span><b>${esc(g.titre)}</b><small>${g.cours.length} cours · ${g.cours.reduce((s, r) => s + nbQ(r), 0)} questions</small></span></label>
      ${g.cours.map((r) => `<label class="sel-ligne sel-cours-l ${accessible(r) ? "" : "verrou"}"><input type="checkbox" data-c="${cle(r)}" ${accessible(r) ? "" : "disabled"}><span><b>${esc(r.cours)}</b><small>${nbQ(r)} questions${accessible(r) ? "" : " · 🔒 Premium"}</small></span></label>`).join("")}</div>`).join("")}</div>
    <div class="reglage" style="margin-top:12px"><span class="reglage-titre">Niveau de difficulté</span>
      <div class="choix-pilules" id="sc-niv">${NIVEAUX.map(([v, n]) => `<button data-v="${v}" class="${niv === v ? "actif" : ""}">${v === "tous" ? "Aléatoire" : n}</button>`).join("")}</div>
      <small class="aide-reglage" id="sc-aide-niv"></small></div>
    <div class="reglage" style="margin-top:12px"><span class="reglage-titre">Nombre de questions</span>
      <div class="choix-pilules" id="sc-nb">${[[10, "10"], [20, "20"], [40, "40"], [0, "Toutes"]].map(([v, n]) => `<button data-v="${v}" class="${nb === v ? "actif" : ""}">${n}</button>`).join("")}</div></div>
    <button class="bouton gros" id="sc-go" style="background:${t};margin-top:14px" disabled>Choisis au moins un cours</button></div>`;
  document.body.appendChild(fond);
  const caseC = (k) => fond.querySelector(`[data-c="${k}"]`);
  const maj = () => {
    fond.querySelectorAll("[data-c]").forEach((c) => { c.checked = choisis.has(c.dataset.c); });
    fond.querySelectorAll("[data-g]").forEach((c) => {
      const g = groupes[Number(c.dataset.g)].cours.filter(accessible);
      const n = g.filter((r) => choisis.has(cle(r))).length;
      c.checked = g.length > 0 && n === g.length; c.indeterminate = n > 0 && n < g.length; c.disabled = !g.length;
    });
    const sel = groupes.flatMap((g) => g.cours).filter((r) => choisis.has(cle(r)) && accessible(r));
    const total = sel.reduce((s, r) => s + nbQ(r), 0);
    const bouton = fond.querySelector("#sc-go");
    bouton.disabled = !sel.length;
    const n = nb ? Math.min(nb, total) : total;
    bouton.textContent = !sel.length ? "Choisis au moins un cours"
      : niv === "tous" ? `Commencer · ${n} question${n > 1 ? "s" : ""} (${sel.length} cours)`
      : `Commencer · ${nomNiveau(niv)} (${sel.length} cours)`;
    const aide = fond.querySelector("#sc-aide-niv");
    if (aide) aide.textContent = niv === "tous" ? "Les trois niveaux mélangés, comme à l'examen." : NIVEAUX.find((x) => x[0] === niv)[2];
  };
  const fermer = () => fond.remove();
  fond.addEventListener("click", (e) => { if (e.target === fond) fermer(); });
  fond.querySelector("#sc-x").onclick = fermer;
  fond.querySelector("#sc-tout").onclick = () => { groupes.flatMap((g) => g.cours).filter(accessible).forEach((r) => choisis.add(cle(r))); maj(); };
  fond.querySelector("#sc-rien").onclick = () => { choisis.clear(); maj(); };
  fond.querySelectorAll("[data-c]").forEach((c) => c.addEventListener("change", () => { c.checked ? choisis.add(c.dataset.c) : choisis.delete(c.dataset.c); maj(); }));
  fond.querySelectorAll("[data-g]").forEach((c) => c.addEventListener("change", () => {
    groupes[Number(c.dataset.g)].cours.filter(accessible).forEach((r) => (c.checked ? choisis.add(cle(r)) : choisis.delete(cle(r))));
    maj();
  }));
  fond.querySelectorAll("#sc-niv button").forEach((b) => b.addEventListener("click", () => {
    niv = b.dataset.v; localStorage.setItem("serieMesureNiv", niv);
    fond.querySelectorAll("#sc-niv button").forEach((x) => x.classList.toggle("actif", x === b)); maj();
  }));
  fond.querySelectorAll("#sc-nb button").forEach((b) => b.addEventListener("click", () => {
    nb = Number(b.dataset.v); localStorage.setItem("serieMesureNb", nb);
    fond.querySelectorAll("#sc-nb button").forEach((x) => x.classList.toggle("actif", x === b)); maj();
  }));
  fond.querySelector("#sc-go").addEventListener("click", async () => {
    const sel = groupes.flatMap((g) => g.cours).filter((r) => choisis.has(cle(r)) && accessible(r));
    if (!sel.length) return;
    const bouton = fond.querySelector("#sc-go"); bouton.disabled = true; bouton.textContent = "Préparation…";
    let qs = [];
    try { for (const r of sel) qs = qs.concat(await questionsDuCours(r.ue_id, r.partie_ordre, r.cours_ordre)); }
    catch { bouton.disabled = false; return maj(); }
    if (!qs.length) { toast("Aucune question accessible."); return maj(); }
    if (niv !== "tous") {
      qs = qs.filter((q) => auNiveau(q));
      if (!qs.length) { toast(`Aucune question de ${nomNiveau(niv).toLowerCase()} dans les cours choisis.`); return maj(); }
    }
    qs = melanger(qs);
    fermer();
    const toute = groupes.every((g) => g.cours.filter(accessible).every((r) => choisis.has(cle(r))));
    let titre = sel.length === 1 ? sel[0].cours : toute ? u.nom : `${u.nom} · ${sel.length} cours`;
    if (niv !== "tous") titre += ` · ${nomNiveau(niv)}`;
    lancerSerie({ titre, questions: nb ? qs.slice(0, nb) : qs, couleur: t, nomCours: titre, melanger: false });
  });
  maj();
}
