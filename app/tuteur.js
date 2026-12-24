/* PharmaKix web — mode tuteur.
   L'écriture des questions de l'internat depuis le site, réservée aux comptes
   administrateurs. Le circuit est celui convenu : le tuteur rédige un brouillon, l'envoie
   à la relecture, et seul le créateur du site publie. Cette règle tient dans la base
   (déclencheur `internat_garde_publication`) : l'interface ne fait que la refléter, et
   masquer un bouton ne protège rien par soi-même. */
"use strict";

const STATUTS_TUTEUR = [
  { cle: "a_relire", nom: "À relire", court: "à relire" },
  { cle: "brouillon", nom: "Brouillons", court: "brouillon" },
  { cle: "publie", nom: "Publiées", court: "publiée" }
];
const NIVEAUX_TUTEUR = [
  { n: 1, nom: "Niveau 1", aide: "La question de cours, à savoir sans hésiter." },
  { n: 2, nom: "Niveau 2", aide: "Le raisonnement habituel du concours." },
  { n: 3, nom: "Niveau 3", aide: "Le détail qui départage." }
];
const LETTRES_TUTEUR = ["A", "B", "C", "D", "E"];

/* La matière est choisie dans le programme officiel, puis traduite en discipline de la
   base par sa clé. Une seule requête pour toute la visite. */
let promesseDisciplines = null;
function disciplinesTuteur() {
  if (!promesseDisciplines) {
    promesseDisciplines = sb.from("internat_disciplines").select("id,cle,nom,section")
      .then(({ data }) => data || []).catch(() => []);
  }
  return promesseDisciplines;
}

const matiereDuProgramme = (cle) => {
  for (const s of SECTIONS_INTERNAT) {
    const m = s.matieres.find((x) => x.cle === cle);
    if (m) return { section: s, matiere: m };
  }
  return null;
};

/* ------------------------------------------------------------------ Entrée */
async function vueTuteur(zone, route = []) {
  if (!etat.admin) { location.replace("#/accueil"); return; }
  if (route[0] === "nouvelle") return formulaireTuteur(zone, null);
  if (route[0] === "q" && route[1]) return formulaireTuteur(zone, Number(route[1]));
  return listeTuteur(zone, route[0]);
}

const teteTuteur = () => `${entete("Mode tuteur", "Écrire les questions de l'internat")}`;

/* ------------------------------------------------------------------ La liste */
async function listeTuteur(zone, statut) {
  // Chacun arrive sur ce qui le concerne : le relecteur sur sa pile, le tuteur sur ses brouillons.
  const vu = STATUTS_TUTEUR.some((s) => s.cle === statut) ? statut : (etat.peutPublier ? "a_relire" : "brouillon");
  const segments = `<div class="segments">${STATUTS_TUTEUR.map((s) =>
    `<a class="${s.cle === vu ? "actif" : ""}" href="#/tuteur/${s.cle}">${s.nom}<span class="compte-statut" data-statut="${s.cle}"></span></a>`).join("")}</div>`;
  const tete = `${teteTuteur()}
    ${titreSection("Les questions", "✍️")}
    <p class="petit-gris intro-tuteur">Les questions écrites ici rejoignent les QCM par discipline de
      l'internat. ${etat.peutPublier
        ? "Vous relisez et publiez : une question ne devient visible pour les étudiants que par votre main."
        : "Une fois envoyée à la relecture, la question attend la validation du créateur du site avant d'être visible."}</p>
    <p><a class="bouton" href="#/tuteur/nouvelle">Écrire une question</a></p>
    ${segments}`;
  zone.innerHTML = `${tete}<div class="vide">Chargement…</div>`;

  const [disciplines, { data, error }] = await Promise.all([
    disciplinesTuteur(),
    sb.from("internat_questions")
      .select("id,statut,niveau,type,enonce,discipline_id,session_id,numero,auteur,modifie_le,note_relecture,cree_le")
      .eq("statut", vu).is("session_id", null).order("cree_le", { ascending: false }).limit(200)
  ]);
  if (error) {
    zone.innerHTML = `${tete}<div class="vide">Impossible de charger les questions. Réessaie dans un instant.</div>`;
    return;
  }
  const nomMatiere = new Map(disciplines.map((d) => [d.id, d.nom]));
  const liste = data || [];
  zone.innerHTML = `${tete}
    ${liste.length ? `<div class="liste-tuteur">${liste.map((q) => `
      <a class="carte ligne-tuteur" href="#/tuteur/q/${q.id}">
        <span class="haut-ligne">
          <span class="etiquette-matiere">${esc(nomMatiere.get(q.discipline_id) || "Matière à choisir")}</span>
          <span class="petit-gris">${q.niveau ? `Niveau ${q.niveau}` : "Niveau à choisir"} ·
            ${q.type === "qru" ? "QRU" : "QCM"}</span>
        </span>
        <span class="enonce-ligne">${esc(apercuEnonce(q.enonce))}</span>
        ${q.note_relecture ? `<span class="note-relecture">Renvoyée avec une note : ${esc(q.note_relecture)}</span>` : ""}
      </a>`).join("")}</div>`
      : `<div class="vide vide-internat"><p><b>Aucune question ${esc(STATUTS_TUTEUR.find((s) => s.cle === vu).court)}
          pour l'instant.</b></p><p>${vu === "a_relire"
            ? "Rien n'attend de relecture : la pile est vide."
            : "Commence par écrire une question."}</p></div>`}`;
  comptesStatuts(zone);
}

/* Les compteurs des onglets : une requête de comptage par statut, sans charger les lignes. */
async function comptesStatuts(zone) {
  await Promise.all(STATUTS_TUTEUR.map(async (s) => {
    const { count } = await sb.from("internat_questions")
      .select("id", { count: "exact", head: true }).eq("statut", s.cle).is("session_id", null);
    const el = zone.querySelector(`.compte-statut[data-statut="${s.cle}"]`);
    if (el && count) el.textContent = count;
  }));
}

const apercuEnonce = (t, max = 120) => {
  const s = String(t || "").replace(/\s+/g, " ").trim();
  if (!s) return "Énoncé à écrire";
  return s.length <= max ? s : s.slice(0, max).replace(/\s+\S*$/, "") + "…";
};

/* ------------------------------------------------------------------ Le formulaire */
async function formulaireTuteur(zone, id) {
  zone.innerHTML = `${teteTuteur()}<div class="vide">Chargement…</div>`;
  const disciplines = await disciplinesTuteur();
  let q = {
    id: null, statut: "brouillon", niveau: null, type: "qru", enonce: "", discipline_id: null,
    propositions: ["", "", "", "", ""], bonnes: [], justifications: ["", "", "", "", ""],
    explication: "", source: "", note_relecture: null, session_id: null
  };
  if (id) {
    const { data, error } = await sb.from("internat_questions").select("*").eq("id", id).maybeSingle();
    if (error || !data) {
      zone.innerHTML = `${teteTuteur()}<div class="vide">Cette question est introuvable.</div>`;
      return;
    }
    q = {
      ...data,
      propositions: completer(data.propositions),
      justifications: completer(data.justifications),
      bonnes: [...(data.bonnes || [])]
    };
  }
  const cleMatiere = (disciplines.find((d) => d.id === q.discipline_id) || {}).cle || "";
  zone.innerHTML = `${teteTuteur()}
    <a class="retour" href="#/tuteur/${q.statut}">‹ Les questions</a>
    ${q.note_relecture ? `<div class="carte encart-note">
      <b>Renvoyée pour reprise</b>
      <p>${esc(q.note_relecture)}</p></div>` : ""}
    <div class="deux-colonnes-tuteur">
      <form id="form-tuteur" class="form-tuteur" novalidate>
        <div class="carte bloc-tuteur">
          <h3>Où se range la question</h3>
          <div class="champs-cote">
            <label>Matière du programme
              <select id="t-matiere" required>
                <option value="">Choisir une matière…</option>
                ${SECTIONS_INTERNAT.map((s) => `<optgroup label="${esc(s.court)}">${s.matieres.map((m) =>
                  `<option value="${m.cle}" ${m.cle === cleMatiere ? "selected" : ""}>${esc(m.nom)}</option>`).join("")}</optgroup>`).join("")}
              </select>
            </label>
            <label>Niveau
              <select id="t-niveau" required>
                <option value="">Choisir…</option>
                ${NIVEAUX_TUTEUR.map((n) => `<option value="${n.n}" ${Number(q.niveau) === n.n ? "selected" : ""}>${n.nom}</option>`).join("")}
              </select>
            </label>
          </div>
          <p class="petit-gris" id="aide-niveau"></p>
          <fieldset class="choix-type">
            <legend>Type de question</legend>
            <label><input type="radio" name="t-type" value="qru" ${q.type === "qru" ? "checked" : ""}>
              <span><b>QRU</b> — une seule bonne réponse, 2 points ou 0</span></label>
            <label><input type="radio" name="t-type" value="qcm" ${q.type !== "qru" ? "checked" : ""}>
              <span><b>QCM</b> — plusieurs bonnes réponses, barème 2 / 1 / 0,4 / 0</span></label>
          </fieldset>
        </div>

        <div class="carte bloc-tuteur">
          <h3>L'énoncé</h3>
          <textarea id="t-enonce" rows="3" placeholder="Parmi les propositions suivantes concernant…">${esc(q.enonce)}</textarea>
        </div>

        <div class="carte bloc-tuteur">
          <h3>Les cinq propositions</h3>
          <p class="petit-gris">Coche les bonnes réponses. Chaque proposition reçoit sa justification,
            vraie comme fausse : une phrase simple et claire, plus longue seulement si l'item l'exige.</p>
          ${LETTRES_TUTEUR.map((lettre, i) => `
            <div class="prop-tuteur">
              <div class="haut-prop">
                <span class="lettre-tuteur">${lettre}</span>
                <label class="coche-bonne">
                  <input type="checkbox" class="t-bonne" data-i="${i}" ${q.bonnes.includes(i) ? "checked" : ""}>
                  <span>Bonne réponse</span>
                </label>
              </div>
              <textarea class="t-prop" data-i="${i}" rows="2" placeholder="Proposition ${lettre}">${esc(q.propositions[i] || "")}</textarea>
              <textarea class="t-just" data-i="${i}" rows="2" placeholder="Justification de ${lettre}">${esc(q.justifications[i] || "")}</textarea>
            </div>`).join("")}
        </div>

        <div class="carte bloc-tuteur">
          <h3>La synthèse</h3>
          <p class="petit-gris">Ce qu'il faut retenir, sans tout réexpliquer.</p>
          <textarea id="t-explication" rows="3">${esc(q.explication || "")}</textarea>
          <label class="champ-source">Source officielle
            <input id="t-source" type="text" value="${esc(q.source || "")}"
              placeholder="Recommandation HAS, RCP, texte réglementaire…">
          </label>
        </div>

        <div class="carte actions-tuteur">
          <div class="boutons-tuteur">
            <button type="button" class="bouton secondaire" id="t-brouillon">Enregistrer le brouillon</button>
            ${q.statut !== "publie" ? `<button type="button" class="bouton" id="t-relire">Envoyer à la relecture</button>` : ""}
            ${etat.peutPublier ? `<button type="button" class="bouton" id="t-publier">${q.statut === "publie" ? "Enregistrer et garder en ligne" : "Publier"}</button>` : ""}
            ${etat.peutPublier && q.statut === "a_relire" ? `<button type="button" class="bouton secondaire" id="t-renvoyer">Renvoyer à l'auteur</button>` : ""}
          </div>
          <p class="petit-gris" id="t-etat">${q.id ? `Question ${esc(STATUTS_TUTEUR.find((s) => s.cle === q.statut).court)}.` : "Nouvelle question."}</p>
          <ul class="manques-tuteur" id="t-manques" hidden></ul>
        </div>
      </form>

      <aside class="apercu-tuteur">
        <h3>Tel que l'étudiant le verra</h3>
        <div id="t-apercu"></div>
      </aside>
    </div>`;
  brancherFormulaireTuteur(zone, q, disciplines);
}

const completer = (t) => {
  const a = Array.isArray(t) ? t.slice(0, 5) : [];
  while (a.length < 5) a.push("");
  return a.map((x) => (x == null ? "" : String(x)));
};

/* ------------------------------------------------------- Lecture du formulaire */
function lireFormulaire(zone) {
  const lire = (s) => (zone.querySelector(s) || {}).value || "";
  const parIndex = (s) => {
    const t = ["", "", "", "", ""];
    zone.querySelectorAll(s).forEach((el) => { t[Number(el.dataset.i)] = el.value.trim(); });
    return t;
  };
  const bonnes = [];
  zone.querySelectorAll(".t-bonne:checked").forEach((el) => bonnes.push(Number(el.dataset.i)));
  const type = (zone.querySelector('input[name="t-type"]:checked') || {}).value || "qru";
  return {
    type,
    niveau: Number(lire("#t-niveau")) || null,
    cleMatiere: lire("#t-matiere"),
    enonce: lire("#t-enonce").trim(),
    propositions: parIndex(".t-prop"),
    justifications: parIndex(".t-just"),
    bonnes: bonnes.sort((a, b) => a - b),
    explication: lire("#t-explication").trim(),
    source: lire("#t-source").trim()
  };
}

/* Ce qui manque pour qu'une question puisse quitter l'état de brouillon. Un brouillon,
   lui, s'enregistre toujours : on doit pouvoir s'arrêter en cours de route. */
function manquesTuteur(v) {
  const m = [];
  if (!v.cleMatiere) m.push("la matière du programme");
  if (!v.niveau) m.push("le niveau");
  if (!v.enonce) m.push("l'énoncé");
  const vides = v.propositions.map((p, i) => (p ? null : LETTRES_TUTEUR[i])).filter(Boolean);
  if (vides.length) m.push(`le texte de ${vides.length > 1 ? "des propositions" : "la proposition"} ${vides.join(", ")}`);
  const sansJust = v.justifications.map((j, i) => (j ? null : LETTRES_TUTEUR[i])).filter(Boolean);
  if (sansJust.length) m.push(`la justification de ${sansJust.join(", ")}`);
  if (!v.bonnes.length) m.push("au moins une bonne réponse");
  if (v.type === "qru" && v.bonnes.length > 1) m.push("une seule bonne réponse pour un QRU");
  if (v.bonnes.length === 5) m.push("au moins une proposition fausse");
  if (!v.explication) m.push("la synthèse");
  return m;
}

function brancherFormulaireTuteur(zone, q, disciplines) {
  const idParCle = new Map(disciplines.map((d) => [d.cle, d.id]));
  const etatLigne = zone.querySelector("#t-etat");
  const manquesListe = zone.querySelector("#t-manques");

  const rafraichir = () => {
    const v = lireFormulaire(zone);
    // Un QRU n'a qu'une bonne réponse : cocher la nouvelle décoche l'ancienne.
    const apercu = zone.querySelector("#t-apercu");
    if (apercu) apercu.innerHTML = apercuQuestion(v);
    const aide = zone.querySelector("#aide-niveau");
    const n = NIVEAUX_TUTEUR.find((x) => x.n === v.niveau);
    if (aide) aide.textContent = n ? n.aide : "";
  };

  zone.querySelectorAll("#form-tuteur input, #form-tuteur select, #form-tuteur textarea")
    .forEach((el) => {
      el.addEventListener("input", rafraichir);
      el.addEventListener("change", rafraichir);
    });
  // Le passage en QRU ne garde que la première bonne réponse cochée.
  zone.querySelectorAll('input[name="t-type"], .t-bonne').forEach((el) => {
    el.addEventListener("change", () => {
      const type = (zone.querySelector('input[name="t-type"]:checked') || {}).value;
      if (type !== "qru") return;
      const cochees = [...zone.querySelectorAll(".t-bonne:checked")];
      const garder = el.classList.contains("t-bonne") ? el : cochees[0];
      cochees.forEach((c) => { if (c !== garder) c.checked = false; });
      rafraichir();
    });
  });
  rafraichir();

  const enregistrer = async (statut, bouton) => {
    const v = lireFormulaire(zone);
    if (statut !== "brouillon") {
      const m = manquesTuteur(v);
      if (m.length) {
        manquesListe.hidden = false;
        manquesListe.innerHTML = `<li class="titre-manques">Il manque encore :</li>${m.map((x) => `<li>${esc(x)}</li>`).join("")}`;
        if (manquesListe.scrollIntoView) manquesListe.scrollIntoView({ block: "center" });
        return;
      }
    }
    manquesListe.hidden = true;
    const ligne = {
      statut, type: v.type, niveau: v.niveau, enonce: v.enonce,
      discipline_id: idParCle.get(v.cleMatiere) || null,
      propositions: v.propositions, justifications: v.justifications,
      bonnes: v.bonnes, explication: v.explication || null,
      source: v.source || null, notee: true, session_id: null,
      // Renvoyer une question reprise efface la note : elle a été traitée.
      note_relecture: statut === "a_relire" ? null : q.note_relecture
    };
    const boutons = [...zone.querySelectorAll(".boutons-tuteur button")];
    boutons.forEach((b) => (b.disabled = true));
    etatLigne.textContent = "Enregistrement…";
    const { data, error } = q.id
      ? await sb.from("internat_questions").update(ligne).eq("id", q.id).select("id,statut").maybeSingle()
      : await sb.from("internat_questions").insert(ligne).select("id,statut").maybeSingle();
    boutons.forEach((b) => (b.disabled = false));
    if (error) {
      etatLigne.textContent = /créateur du site/.test(error.message || "")
        ? "Seul le créateur du site peut publier une question. Envoie-la à la relecture."
        : "Impossible d'enregistrer. Vérifie ta connexion puis réessaie.";
      return;
    }
    toast(statut === "publie" ? "Question publiée." : statut === "a_relire" ? "Envoyée à la relecture." : "Brouillon enregistré.");
    location.hash = `#/tuteur/${(data && data.statut) || statut}`;
  };

  const brancher = (sel, statut) => {
    const b = zone.querySelector(sel);
    if (b) b.addEventListener("click", () => enregistrer(statut, b));
  };
  brancher("#t-brouillon", "brouillon");
  brancher("#t-relire", "a_relire");
  brancher("#t-publier", "publie");

  const renvoyer = zone.querySelector("#t-renvoyer");
  if (renvoyer) {
    renvoyer.addEventListener("click", async () => {
      const note = prompt("Qu'est-ce qui doit être repris ?");
      if (note === null) return;
      const texte = note.trim();
      if (!texte) { etatLigne.textContent = "Une note est nécessaire pour renvoyer la question."; return; }
      renvoyer.disabled = true;
      const { error } = await sb.from("internat_questions")
        .update({ statut: "brouillon", note_relecture: texte }).eq("id", q.id);
      renvoyer.disabled = false;
      if (error) { etatLigne.textContent = "Impossible de renvoyer la question pour l'instant."; return; }
      toast("Renvoyée à l'auteur.");
      location.hash = "#/tuteur/a_relire";
    });
  }
}

/* ------------------------------------------------------------------ L'aperçu */
/* Les mêmes classes que le sujet d'annale, pour que l'aperçu ne mente pas sur le rendu. */
function apercuQuestion(v) {
  const m = matiereDuProgramme(v.cleMatiere);
  const vide = !v.enonce && v.propositions.every((p) => !p);
  if (vide) return '<div class="vide">L\'aperçu se remplit à mesure que tu écris.</div>';
  return `<section class="carte question-internat">
    <div class="sur">${v.type === "qru" ? "QRU, une seule réponse" : "QCM, plusieurs réponses possibles"}${
      m ? ` · ${esc(m.matiere.nom)}` : ""}${v.niveau ? ` · niveau ${v.niveau}` : ""}</div>
    <p class="enonce-internat">${esc(v.enonce) || '<span class="gris">Énoncé à écrire</span>'}</p>
    <div class="propositions-internat">
      ${v.propositions.map((p, i) => `
        <div class="proposition-internat${v.bonnes.includes(i) ? " prop-bonne" : ""}">
          <span class="lettre-internat">${LETTRES_TUTEUR[i]}</span>
          <span class="texte-internat">${esc(p) || '<span class="gris">—</span>'}</span>
        </div>`).join("")}
    </div>
    <div class="correction-apercu">
      <p class="sur">Correction</p>
      <ul class="just-apercu">
        ${v.justifications.map((j, i) => `
          <li><b>${LETTRES_TUTEUR[i]} ${v.bonnes.includes(i) ? "vrai" : "faux"}.</b>
            ${esc(j) || '<span class="gris">Justification à écrire</span>'}</li>`).join("")}
      </ul>
      ${v.explication ? `<p class="synthese-apercu">${esc(v.explication)}</p>` : ""}
      ${v.source ? `<p class="petit-gris">Source : ${esc(v.source)}</p>` : ""}
    </div>
  </section>`;
}
