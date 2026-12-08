/* PharmaKix web — emploi du temps : synchronisation iCal avec l'ENT de la fac, ou semaine type */
"use strict";

const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const TYPES_COURS = { CM: "Cours magistral", ED: "ED / TD", TP: "Travaux pratiques", Stage: "Stage", Autre: "Autre" };
const agenda = { charge: false, url: null, creneaux: [], semaines: {} };

/* ---------- Dates (heure locale, sans fuseau) ---------- */
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function lundiDe(d) { const x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
// Semaine « en cours » pour l'étudiant : le samedi et le dimanche, c'est déjà la semaine qui vient
const lundiCourant = () => { const d = new Date(); return [0, 6].includes(d.getDay()) ? plusJours(lundiDe(d), 7) : lundiDe(d); };
const plusJours = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const heure = (t) => t.slice(11, 16).replace(":", " h ").replace(/ h 00$/, " h");
const heureCourte = (hhmm) => hhmm.slice(0, 5).replace(":", " h ").replace(/ h 00$/, " h");

/* ---------- Semaine type selon l'année ---------- */
// 2e année : TP le matin, CM l'après-midi. 5e année : stage hospitalier le matin, CM/ED/TP l'après-midi.
// Les autres années : CM le matin, TP l'après-midi.
function modeleAnnee() {
  const n = numeroAnnee(etat.profil.annee_etudes);
  const matin = { debut: "08:30", fin: "12:30" }, aprem = { debut: "13:30", fin: "17:30" };
  let m, a, explication;
  if (n === 2) { m = { type: "TP", intitule: "Travaux pratiques" }; a = { type: "CM", intitule: "Cours magistral" }; explication = "En 2e année : TP le matin, cours magistraux l'après-midi."; }
  else if (n === 5) { m = { type: "Stage", intitule: "Stage hospitalier" }; a = { type: "CM", intitule: "CM, ED ou TP" }; explication = "En 5e année : stage à l'hôpital le matin, CM, ED et TP l'après-midi."; }
  else { m = { type: "CM", intitule: "Cours magistral" }; a = { type: "TP", intitule: "Travaux pratiques" }; explication = `${n ? `En ${n}e année` : "Par défaut"} : cours magistraux le matin, TP l'après-midi.`; }
  const creneaux = [1, 2, 3, 4, 5].flatMap((jour) => [{ jour, ...matin, ...m }, { jour, ...aprem, ...a }]);
  return { creneaux, explication };
}

/* ---------- Données ---------- */
async function chargerAgenda(force) {
  if (agenda.charge && !force) return;
  const [a, c] = await Promise.all([
    sb.from("agendas").select("ics_url").maybeSingle(),
    sb.from("creneaux").select("id,jour,debut,fin,type,intitule,ue_id,lieu").order("jour").order("debut")
  ]);
  agenda.url = a.data?.ics_url || null;
  agenda.creneaux = c.data || [];
  agenda.semaines = {};
  agenda.charge = true;
}
const agendaVide = () => !agenda.url && !agenda.creneaux.length;

// Type de cours deviné à partir du titre de l'agenda de la fac
function typeDe(titre, description = "") {
  const t = ` ${titre} ${description} `.toUpperCase();
  if (/\bSTAGE\b|HOSPITALI/.test(t)) return "Stage";
  if (/\bTP\b|TRAVAUX PRATIQUES/.test(t)) return "TP";
  if (/\bTD\b|\bED\b|ENSEIGNEMENT DIRIG|TRAVAUX DIRIG/.test(t)) return "ED";
  if (/\bCM\b|COURS MAGISTRAL|\bAMPHI/.test(t)) return "CM";
  return "Autre";
}

// Matière PharmaKix la plus proche du titre (mots en commun, en priorité dans l'année de l'étudiant)
const normaliser = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ");
const MOTS_VIDES = new Set(["des", "les", "une", "pour", "dans", "avec", "sante", "cours", "produits", "groupe", "promo", "annee"]);
function matiereDe(titre, description = "") {
  const mots = new Set(normaliser(`${titre} ${description}`).split(/\s+/).filter((m) => m.length > 3 && !MOTS_VIDES.has(m)));
  if (!mots.size) return null;
  let meilleure = null, score = 0;
  for (const u of uesDeLAnnee(0, 0)) {
    const motsUe = normaliser(u.nom).split(/\s+/).filter((m) => m.length > 3 && !MOTS_VIDES.has(m));
    let s = motsUe.filter((m) => [...mots].some((x) => x.startsWith(m.slice(0, 6)) || m.startsWith(x.slice(0, 6)))).length;
    if (!s) continue;
    if (u.annee === etat.annee) s += 0.5;
    if (s > score) { score = s; meilleure = u; }
  }
  return score >= 1 ? meilleure : null;
}

// Cours d'une semaine : depuis l'agenda de la fac, sinon depuis la semaine type
async function coursDeLaSemaine(lundi) {
  const cle = iso(lundi);
  if (agenda.semaines[cle]) return agenda.semaines[cle];
  let cours = [];
  if (agenda.url) {
    const { data, error } = await sb.functions.invoke("agenda-ics", { body: { du: cle, au: iso(plusJours(lundi, 6)) } });
    if (error || data?.erreur) {
      let message = data?.erreur;
      try { message = message || (await error.context.json()).erreur; } catch { /* rien */ }
      return { erreur: message || "Impossible de synchroniser ton emploi du temps pour le moment." };
    }
    cours = (data.evenements || []).map((e) => {
      const ue = matiereDe(e.titre, e.description);
      return { date: e.debut.slice(0, 10), debut: e.debut, fin: e.fin, journee: e.journee, titre: e.titre, lieu: e.lieu, type: typeDe(e.titre, e.description), ue };
    });
  } else {
    cours = agenda.creneaux.map((c) => {
      const date = iso(plusJours(lundi, c.jour - 1));
      return { date, debut: `${date}T${c.debut.slice(0, 5)}:00`, fin: `${date}T${c.fin.slice(0, 5)}:00`, titre: c.intitule || TYPES_COURS[c.type], lieu: c.lieu, type: c.type, ue: c.ue_id ? ueParId(c.ue_id) : null };
    });
  }
  return (agenda.semaines[cle] = { cours });
}

/* ---------- Affichage d'un cours ---------- */
function blocCours(c, compact = false) {
  const ue = c.ue;
  const titre = ["Autre", "Stage"].includes(c.type) ? c.titre : c.titre.replace(new RegExp(`^\\s*(${c.type === "ED" ? "ED|TD" : c.type})\\b\\s*[-:–]?\\s*`, "i"), "") || c.titre;
  return `<div class="cours-agenda type-${c.type.toLowerCase()}" style="${ue ? `--c:${teinte(ue)}` : ""}">
    <div class="ca-corps">
      <div class="ca-heure"><span class="ca-type">${c.type === "Autre" ? "" : c.type}</span>${c.journee ? "Toute la journée" : `${heure(c.debut)} – ${heure(c.fin)}`}</div>
      <div class="ca-titre">${esc(titre)}</div>
      ${(() => {
        // Nom de la matière seulement s'il n'est pas déjà dans le titre
        const nomUe = ue && !normaliser(titre).includes(normaliser(ue.nom).trim()) ? ue.nom : "";
        const detail = [c.lieu, nomUe].filter(Boolean).map(esc).join(" · ");
        return detail && !compact ? `<div class="ca-detail">${detail}</div>` : "";
      })()}
      ${ue && c.type !== "Stage" ? `<a class="ca-reviser" href="#/cours/${ue.id}">Réviser ${compact ? esc(ue.nom) : "cette matière"} <span aria-hidden="true">→</span></a>` : ""}
    </div></div>`;
}

/* ---------- Page « Emploi du temps » ---------- */
async function vueAgenda(zone, route, params) {
  if (route[0] === "modifier") return vueSemaineType(zone);
  if (route[0] === "synchroniser") return vueSynchroniser(zone);
  zone.innerHTML = `${entete("Cours", "Emploi du temps")}${ongletsCours("agenda")}<div id="ag"><div class="vide">Chargement…</div></div>`;
  await chargerAgenda();
  if (agendaVide()) return accueilAgenda($("#ag"));

  const decalageSemaines = Number(params.get("s") || 0);
  const lundi = plusJours(lundiCourant(), 7 * decalageSemaines);
  const aujourdhui = iso(new Date());
  $("#ag").innerHTML = `
    <div class="ag-barre">
      <div class="ag-nav">
        <a class="bouton petit secondaire" href="#/cours/agenda?s=${decalageSemaines - 1}" aria-label="Semaine précédente">‹</a>
        <b>Semaine du ${lundi.getDate()} ${lundi.toLocaleDateString("fr-FR", { month: "long" })}</b>
        <a class="bouton petit secondaire" href="#/cours/agenda?s=${decalageSemaines + 1}" aria-label="Semaine suivante">›</a>
        ${decalageSemaines ? '<a class="lien-discret" href="#/cours/agenda">Revenir à cette semaine</a>' : ""}
      </div>
      <div class="ag-source">${agenda.url ? `${ic("boucle")} Synchronisé avec ta fac` : `${ic("calendrier")} Semaine type`}
        <a class="lien-discret" href="#/cours/agenda/${agenda.url ? "synchroniser" : "modifier"}">Modifier</a>
        <button class="ag-vider" id="ag-vider" aria-label="Supprimer mon emploi du temps" title="Supprimer mon emploi du temps">✕</button></div>
    </div>
    <div id="ag-semaine"><div class="vide">Synchronisation…</div></div>`;
  $("#ag-vider").addEventListener("click", async () => {
    if (!confirm("Supprimer tout ton emploi du temps ? Tu pourras repartir d'un modèle vierge.")) return;
    const uid = etat.session.user.id;
    const r = await Promise.all([sb.from("creneaux").delete().eq("user_id", uid), sb.from("agendas").delete().eq("user_id", uid)]);
    if (r.some((x) => x.error)) return toast("Suppression impossible, réessaie.");
    await chargerAgenda(true);
    toast("Emploi du temps supprimé");
    rendre();
  });
  const semaine = await coursDeLaSemaine(lundi);
  if (!$("#ag-semaine")) return;
  if (semaine.erreur) {
    $("#ag-semaine").innerHTML = `<div class="carte vide">${esc(semaine.erreur)}<br><a class="bouton petit secondaire" style="margin-top:12px" href="#/cours/agenda/synchroniser">Vérifier le lien</a></div>`;
    return;
  }
  const jours = [0, 1, 2, 3, 4, 5, 6].map((i) => plusJours(lundi, i)).filter((d, i) => i < 5 || semaine.cours.some((c) => c.date === iso(d)));
  $("#ag-semaine").innerHTML = `<div class="ag-grille" style="--n:${jours.length}">${jours.map((d) => {
    const cle = iso(d);
    const duJour = semaine.cours.filter((c) => c.date === cle);
    const matin = duJour.filter((c) => c.journee || Number(c.debut.slice(11, 13)) < 12);
    const aprem = duJour.filter((c) => !c.journee && Number(c.debut.slice(11, 13)) >= 12);
    return `<section class="ag-jour ${cle === aujourdhui ? "aujourdhui" : ""}">
      <h3><span>${JOURS[(d.getDay() + 6) % 7]}</span><b>${d.getDate()}</b></h3>
      ${duJour.length ? `${matin.length ? `<div class="ag-moment">Matin</div>${matin.map((c) => blocCours(c)).join("")}` : ""}
        ${aprem.length ? `<div class="ag-moment">Après-midi</div>${aprem.map((c) => blocCours(c)).join("")}` : ""}`
        : '<p class="ag-libre">Pas de cours</p>'}
    </section>`;
  }).join("")}</div>
  ${agenda.url ? '<p class="petit-gris">Les cours sont reliés aux matières PharmaKix d\'après leur intitulé. Ton agenda se met à jour tout seul : un changement de salle ou d\'horaire apparaît ici.</p>' : ""}`;
}

function ongletsCours(actif) {
  return `<div class="segments"><a class="${actif === "fac" ? "actif" : ""}" href="#/cours">Cours de fac</a><a class="${actif === "annales" ? "actif" : ""}" href="#/annales">Annales</a><a class="${actif === "lecons" ? "actif" : ""}" href="#/cours/lecons">Leçons PharmaKix</a><a class="${actif === "agenda" ? "actif" : ""}" href="#/cours/agenda">Emploi du temps</a></div>`;
}

// Première visite : deux façons de commencer
function accueilAgenda(conteneur) {
  const { explication } = modeleAnnee();
  conteneur.innerHTML = `
    <p class="ag-intro">Retrouve tes cours de la semaine et, après chaque cours, la matière PharmaKix à réviser.</p>
    <div class="ag-choix">
      <a class="carte ag-option" href="#/cours/agenda/synchroniser">
        <span class="ag-option-ic">${ic("boucle")}</span>
        <b>Synchroniser avec ma fac</b>
        <small>Colle le lien iCal de ton emploi du temps (ADE, Hyperplanning, Celcat…). Les changements de salle et d'horaire arrivent tout seuls.</small>
        <span class="ag-option-lien">Recommandé <span aria-hidden="true">→</span></span></a>
      <button class="carte ag-option" id="ag-type">
        <span class="ag-option-ic">${ic("calendrier")}</span>
        <b>Créer ma semaine type</b>
        <small>${explication} Tu pourras ensuite préciser chaque créneau.</small>
        <span class="ag-option-lien">Commencer <span aria-hidden="true">→</span></span></button>
    </div>`;
  $("#ag-type").addEventListener("click", async (e) => {
    e.currentTarget.disabled = true;
    const lignes = modeleAnnee().creneaux.map((c) => ({ ...c, user_id: etat.session.user.id }));
    const { error } = await sb.from("creneaux").insert(lignes);
    if (error) { e.currentTarget.disabled = false; return toast("Impossible de créer ta semaine type pour le moment."); }
    await chargerAgenda(true);
    location.hash = "#/cours/agenda/modifier";
  });
}

/* ---------- Synchronisation avec l'ENT ---------- */
function vueSynchroniser(zone) {
  zone.innerHTML = `<a class="retour" href="#/cours/agenda">‹ Emploi du temps</a>${entete("Emploi du temps", "Synchroniser avec ma fac")}
    <div class="carte formulaire ag-sync">
      <div class="champ"><label for="ag-url">Lien iCal de ton emploi du temps</label>
        <input id="ag-url" type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://… ou webcal://…" value="${esc(agenda.url || "")}"></div>
      <div class="ag-actions"><button class="bouton" id="ag-tester">Vérifier et enregistrer</button>
        ${agenda.url ? '<button class="bouton secondaire" id="ag-retirer">Ne plus synchroniser</button>' : ""}</div>
      <div id="ag-resultat"></div>
    </div>
    ${titreSection("Où trouver ce lien ?", "")}
    <div class="carte sans-pad faq">
      <details open><summary>ADE (la plupart des facs)</summary><p>Ouvre ton emploi du temps, clique sur l'icône d'export (souvent un calendrier avec une flèche, en bas à gauche), choisis la période de l'année, puis « Générer URL ». Copie le lien obtenu.</p></details>
      <details><summary>Hyperplanning</summary><p>Dans ton emploi du temps, clique sur l'icône iCal (en haut à droite), puis « Copier le lien » de l'abonnement.</p></details>
      <details><summary>Celcat</summary><p>Ouvre ton calendrier, puis « Abonnement » ou « Exporter en iCal » et copie l'adresse proposée.</p></details>
      <details><summary>Google Agenda ou Outlook</summary><p>Google : Paramètres de l'agenda, « Adresse secrète au format iCal ». Outlook : Paramètres, Calendrier, Calendriers partagés, « Publier un calendrier », lien ICS.</p></details>
      <details><summary>Je ne trouve pas</summary><p>Demande à ta scolarité ou à ton délégué de promo le « lien iCal » ou « lien d'abonnement » de l'emploi du temps. Sinon, crée ta semaine type : elle suit le rythme habituel de ton année.</p></details>
    </div>
    ${agenda.url ? "" : '<p class="petit-gris">Pas de lien ? <a href="#/cours/agenda/modifier">Crée plutôt ta semaine type</a>.</p>'}`;
  $("#ag-tester").addEventListener("click", async (e) => {
    const url = $("#ag-url").value.trim();
    if (!/^(https?|webcal):\/\/\S+$/i.test(url)) return toast("Colle un lien qui commence par https:// ou webcal://");
    const b = e.currentTarget; b.disabled = true; b.textContent = "Vérification…";
    const lundi = lundiDe(new Date());
    const { data, error } = await sb.functions.invoke("agenda-ics", { body: { url, du: iso(lundi), au: iso(plusJours(lundi, 27)) } });
    let erreur = data?.erreur;
    if (error && !erreur) { try { erreur = (await error.context.json()).erreur; } catch { erreur = "La vérification a échoué. Réessaie."; } }
    b.disabled = false; b.textContent = "Vérifier et enregistrer";
    if (erreur) { $("#ag-resultat").innerHTML = `<div class="bandeau-info erreur">${esc(erreur)}</div>`; return; }
    const n = (data.evenements || []).length;
    const { error: e2 } = await sb.from("agendas").upsert({ user_id: etat.session.user.id, ics_url: url, maj: new Date().toISOString() });
    if (e2) return toast("Enregistrement impossible.");
    await chargerAgenda(true);
    mesurer("agenda_configure", { mode: "ical", cours: n });
    $("#ag-resultat").innerHTML = `<div class="bandeau-info ok">${n ? `C'est bon : ${n} cours trouvés sur les 4 prochaines semaines.` : "Le lien fonctionne, mais aucun cours n'est prévu sur les 4 prochaines semaines. Vérifie la période choisie à l'export."}</div>
      <a class="bouton" style="margin-top:12px" href="#/cours/agenda">Voir mon emploi du temps</a>`;
  });
  $("#ag-retirer")?.addEventListener("click", async () => {
    await sb.from("agendas").delete().eq("user_id", etat.session.user.id);
    await chargerAgenda(true);
    toast("Synchronisation arrêtée");
    location.hash = "#/cours/agenda";
  });
}

/* ---------- Semaine type : modification ---------- */
async function vueSemaineType(zone) {
  await chargerAgenda();
  // Matières de l'année ; si l'année n'en a pas encore, toutes les matières
  const ues = uesDeLAnnee(etat.annee, 0).length ? uesDeLAnnee(etat.annee, 0) : uesDeLAnnee(0, 0);
  let lignes = agenda.creneaux.map((c) => ({ ...c, debut: c.debut.slice(0, 5), fin: c.fin.slice(0, 5) }));
  const { explication } = modeleAnnee();
  const ligneHtml = (c, i) => `<div class="st-ligne" data-i="${i}">
      <input type="time" value="${c.debut}" data-k="debut" aria-label="Début"><span class="st-tiret">–</span><input type="time" value="${c.fin}" data-k="fin" aria-label="Fin">
      <select data-k="type" aria-label="Type">${Object.keys(TYPES_COURS).map((t) => `<option value="${t}" ${c.type === t ? "selected" : ""}>${t}</option>`).join("")}</select>
      <input type="text" value="${esc(c.intitule || "")}" data-k="intitule" placeholder="Intitulé" maxlength="120" aria-label="Intitulé">
      <select data-k="ue_id" aria-label="Matière"><option value="">Matière…</option>${ues.map((u) => `<option value="${u.id}" ${Number(c.ue_id) === u.id ? "selected" : ""}>${esc(u.nom)}</option>`).join("")}</select>
      <button class="st-suppr" data-suppr="${i}" aria-label="Supprimer ce créneau" title="Supprimer">${picto("trash")}</button></div>`;
  const dessiner = () => {
    $("#st-jours").innerHTML = [1, 2, 3, 4, 5, 6].map((j) => {
      const duJour = lignes.map((c, i) => [c, i]).filter(([c]) => c.jour === j).sort((a, b) => a[0].debut.localeCompare(b[0].debut));
      if (j === 6 && !duJour.length) return `<button class="lien-discret" data-ajout="6">+ Ajouter un créneau le samedi</button>`;
      return `<div class="st-jour"><h3>${JOURS[j - 1]}</h3>${duJour.map(([c, i]) => ligneHtml(c, i)).join("") || '<p class="ag-libre">Pas de cours</p>'}
        <button class="lien-discret" data-ajout="${j}">+ Ajouter un créneau</button></div>`;
    }).join("");
  };
  zone.innerHTML = `<a class="retour" href="#/cours/agenda">‹ Emploi du temps</a>${entete("Emploi du temps", "Ma semaine type", explication + " Indique la matière de chaque créneau pour savoir quoi réviser ensuite.")}
    <div class="carte st" id="st-jours"></div>
    <div class="ag-actions" style="margin-top:16px"><button class="bouton" id="st-ok">Enregistrer</button>
      <button class="bouton secondaire" id="st-modele">Repartir du modèle de mon année</button></div>
    <p class="petit-gris">Ton emploi du temps change chaque semaine ? <a href="#/cours/agenda/synchroniser">Synchronise-le avec ta fac</a>.</p>`;
  dessiner();
  const conteneur = $("#st-jours");
  conteneur.addEventListener("input", (e) => {
    const l = e.target.closest(".st-ligne"); if (!l) return;
    lignes[Number(l.dataset.i)][e.target.dataset.k] = e.target.value;
  });
  conteneur.addEventListener("click", (e) => {
    const suppr = e.target.closest("[data-suppr]");
    if (suppr) { lignes.splice(Number(suppr.dataset.suppr), 1); return dessiner(); }
    const ajout = e.target.closest("[data-ajout]");
    if (ajout) { lignes.push({ jour: Number(ajout.dataset.ajout), debut: "14:00", fin: "16:00", type: "CM", intitule: "", ue_id: "" }); dessiner(); }
  });
  $("#st-modele").addEventListener("click", () => { lignes = modeleAnnee().creneaux.map((c) => ({ ...c, ue_id: "" })); dessiner(); });
  $("#st-ok").addEventListener("click", async (e) => {
    const valides = lignes.filter((c) => c.debut && c.fin && c.fin > c.debut);
    if (valides.length < lignes.length) return toast("Vérifie les horaires : la fin doit être après le début.");
    e.currentTarget.disabled = true;
    const uid = etat.session.user.id;
    const { error: e1 } = await sb.from("creneaux").delete().eq("user_id", uid);
    const { error: e2 } = valides.length ? await sb.from("creneaux").insert(valides.map((c) => ({
      user_id: uid, jour: c.jour, debut: c.debut, fin: c.fin, type: c.type, intitule: (c.intitule || "").trim() || null,
      ue_id: c.ue_id ? Number(c.ue_id) : null, lieu: c.lieu || null
    }))) : { error: null };
    e.currentTarget.disabled = false;
    if (e1 || e2) return toast("Enregistrement impossible.");
    await chargerAgenda(true);
    mesurer("agenda_configure", { mode: "semaine_type", creneaux: valides.length });
    toast("Semaine type enregistrée ✓");
    location.hash = "#/cours/agenda";
  });
}

/* ---------- Encart « Aujourd'hui » sur l'accueil ---------- */
async function remplirAujourdhui() {
  const boite = $("#ag-aujourdhui");
  if (!boite) return;
  await chargerAgenda().catch(() => {});
  if (agendaVide()) {
    boite.innerHTML = `<a class="ag-vide-accueil" href="#/cours/agenda">${ic("calendrier")}<span><b>Ajoute ton emploi du temps</b><small>Tes cours du jour ici, avec la matière à réviser après chacun.</small></span><span class="fin">›</span></a>`;
    return;
  }
  const maintenant = new Date();
  const lundi = lundiDe(maintenant);
  const [cetteSemaine, suivante] = await Promise.all([coursDeLaSemaine(lundi), coursDeLaSemaine(plusJours(lundi, 7))]);
  if (!$("#ag-aujourdhui")) return;
  const semaine = cetteSemaine.erreur ? cetteSemaine : { cours: [...cetteSemaine.cours, ...(suivante.cours || [])] };
  if (semaine.erreur) { boite.innerHTML = `<div class="ag-tete"><b>Emploi du temps</b><a class="lien-discret" href="#/cours/agenda/synchroniser">Vérifier</a></div><p class="petit-gris">${esc(semaine.erreur)}</p>`; return; }
  // Aujourd'hui s'il reste des cours, sinon le prochain jour de cours de la semaine
  const cle = iso(maintenant), heureMaintenant = maintenant.toTimeString().slice(0, 5);
  let jour = cle, titre = "Aujourd'hui";
  let cours = semaine.cours.filter((c) => c.date === cle);
  if (!cours.length || cours.every((c) => c.fin.slice(11, 16) < heureMaintenant)) {
    const suivants = semaine.cours.filter((c) => c.date > cle).sort((a, b) => a.debut.localeCompare(b.debut));
    if (suivants.length) {
      jour = suivants[0].date;
      cours = suivants.filter((c) => c.date === jour);
      const d = new Date(jour + "T12:00:00");
      titre = iso(plusJours(maintenant, 1)) === jour ? "Demain" : `${JOURS[(d.getDay() + 6) % 7]} ${d.getDate()}`;
    }
  }
  boite.innerHTML = `<div class="ag-tete"><b>${titre}</b><a class="lien-discret" href="#/cours/agenda">Toute la semaine</a></div>
    ${cours.length ? `<div class="ag-liste">${cours.map((c) => blocCours(c, true)).join("")}</div>` : '<p class="ag-libre">Pas de cours cette semaine. Profites-en pour avancer tes révisions.</p>'}`;
}
