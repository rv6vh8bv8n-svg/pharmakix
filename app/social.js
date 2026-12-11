/* PharmaKix web — duels, amis, groupes de TD et score de la semaine (mêmes tables et règles que l'appli) */
"use strict";

const ALPHABET_CODE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";   // sans 0/O ni 1/I, comme l'appli
const nettoyerCode = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const monPrenom = () => (etat.profil?.prenom || "").trim().slice(0, 40) || "Anonyme";
const lienDuel = (code) => `${location.origin}${location.pathname}#/quiz/duels/${code}`;

/* ---------------------------------------------------------------- Score de la semaine (classements des groupes et des amis) */
function lundiParis(date = new Date()) {
  const jour = date.toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });          // AAAA-MM-JJ
  const d = new Date(jour + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
async function chargerSemaine() {
  const lundi = lundiParis();
  const { data } = await sb.from("scores_semaine").select("bonnes,total").eq("user_id", etat.session.user.id).eq("semaine", lundi).maybeSingle();
  etat.semaine = { lundi, bonnes: data?.bonnes || 0, total: data?.total || 0 };
}
let minuterieSemaine = null;
const enAttenteSemaine = { bonnes: 0, total: 0 };
function noterSemaine(juste) {
  compterJour();
  // Première question répondue par ce compte (comptée une fois, côté serveur aussi)
  const clePq = "pk_pq_" + etat.session?.user?.id;
  if (etat.session && !localStorage.getItem(clePq)) { localStorage.setItem(clePq, "1"); mesurer("premiere_question"); }
  if (!etat.semaine) return;
  if (etat.semaine.lundi !== lundiParis()) etat.semaine = { lundi: lundiParis(), bonnes: 0, total: 0 };
  etat.semaine.total += 1;
  if (juste) etat.semaine.bonnes += 1;
  enAttenteSemaine.total += 1;
  if (juste) enAttenteSemaine.bonnes += 1;
  persisterAttente();
  clearTimeout(minuterieSemaine);
  minuterieSemaine = setTimeout(envoyerSemaine, 3000);
}
/* On envoie seulement les nouvelles réponses : le serveur les ajoute (l'appli fait de même) */
async function envoyerSemaine() {
  if (!enAttenteSemaine.total || !etat.session) return;
  if (horsLigne.demarreHorsLigne || !navigator.onLine) { persisterAttente(); return; }
  const lot = { ...enAttenteSemaine };
  enAttenteSemaine.bonnes = 0; enAttenteSemaine.total = 0;
  const { error } = await sb.rpc("ajouter_score_semaine", { p_bonnes: lot.bonnes, p_total: lot.total });
  if (error) { enAttenteSemaine.bonnes += lot.bonnes; enAttenteSemaine.total += lot.total; }
  videAttenteSiEnvoye();
}
window.addEventListener("pagehide", envoyerSemaine);

/* ---------------------------------------------------------------- Duels : données */
async function questionsMatiere(ueId) {
  return contenu(`qm-${ueId}`, () => chargerTout(() => sb.from("questions_cours").select(COLONNES_Q).eq("ue_id", ueId).order("id")));
}
async function creerDuel(ues, nombre, cours = null, secondes = null) {
  if (!ues.length) throw new Error("Choisis au moins une matière.");
  // cours = liste de cours choisis dans la matière (null : toute la matière)
  const choisis = cours?.length ? new Set(cours.map((c) => `${c.ue_id}-${c.partie_ordre}-${c.cours_ordre}`)) : null;
  let pool = [];
  for (const u of ues) {
    let qs = await questionsMatiere(u.id);
    if (choisis) qs = qs.filter((q) => choisis.has(`${q.ue_id}-${q.partie_ordre}-${q.cours_ordre}`));
    qs.forEach((q) => (etat.questionsConnues[q.cle] = q));
    pool = pool.concat(qs.map((q) => ({ p: String(u.id), q: q.cle })));
  }
  if (pool.length < nombre) throw new Error(choisis ? `Il n'y a que ${pool.length} question${pool.length > 1 ? "s" : ""} dans ${cours.length > 1 ? "ces cours" : "ce cours"}. Ajoute un cours ou baisse le nombre de questions.`
    : "Pas assez de questions dans cette sélection. Choisis une matière de plus ou moins de questions.");
  const questions = melanger(pool).slice(0, nombre);
  const titre = (choisis ? `${ues[0].nom} · ${cours.length === 1 ? cours[0].cours : `${cours.length} cours`}`
    : ues.length === 1 ? ues[0].nom : `${ues.length} matières · ${ues[0].annee}e année`).slice(0, 80);
  let derniere;
  for (let i = 0; i < 3; i++) {
    const code = Array.from({ length: 6 }, () => ALPHABET_CODE[Math.floor(Math.random() * ALPHABET_CODE.length)]).join("");
    const { data, error } = await sb.from("duels").insert({ code, titre, questions, secondes: secondes || null }).select("id,code,titre,questions,createur,cree_le,secondes").single();
    if (!error) return data;
    derniere = error;
  }
  throw derniere;
}
async function trouverDuel(code) {
  const { data, error } = await sb.rpc("trouver_duel", { p_code: nettoyerCode(code) });
  if (error) throw error;
  if (!data?.length) throw new Error("Aucun duel ne correspond à ce code. Vérifie les 6 caractères.");
  return data[0];
}
async function questionsDuel(duel) {
  const qs = await questionsParCles(duel.questions.map((x) => x.q));
  if (!qs.length) throw new Error("Les questions de ce duel ne sont plus disponibles. Crée un nouveau duel.");
  if (qs.length !== duel.questions.length) throw new Error("Ce duel contient des questions réservées aux abonnés Premium.");
  return qs;
}
const ordreDuel = (qs, duel) => duel.questions.map((x) => qs.find((q) => q.cle === x.q)).filter(Boolean);

function partager(texte, lien) {
  const complet = `${texte}\n${lien}`;
  if (navigator.share) return navigator.share({ title: "PharmaKix", text: texte, url: lien }).catch(() => {});
  navigator.clipboard?.writeText(complet).then(() => toast("Lien copié : colle-le à ton ami ✓"), () => prompt("Copie ce message :", complet));
}
// score d'un joueur : points au barème de fac (anciens duels et appli iPhone : nombre de bonnes réponses)
const ptsDuel = (s) => Number(s.points ?? s.score ?? 0);
const libelleChrono = (d) => (d.secondes ? ` · ${d.secondes} s par question` : "");
const messageDuel = (d) => `Je te défie sur PharmaKix ! ${d.questions.length} questions${d.secondes ? `, ${d.secondes} s chacune` : ""} (${d.titre}). Code du duel : ${d.code}`;

/* Choix des matières et du nombre de questions (réutilisé pour les duels, les amis et les groupes) */
function formulaireDuel({ titre, bouton, avecPlusieurs = true }) {
  const annees = [...new Set(etat.ues.filter((u) => etat.resumes.some((r) => r.ue_id === u.id)).map((u) => u.annee))].sort();
  const annee = annees.includes(etat.annee) ? etat.annee : annees[0];
  return `<div class="fenetre fenetre-large"><h3>${titre}</h3>
    <div class="reglage"><span class="reglage-titre">Année</span><div class="choix-pilules" id="fd-annee" style="--c:var(--vert)">${annees.map((a) => `<button data-v="${a}" class="${a === annee ? "actif" : ""}">${a}<sup>e</sup> année</button>`).join("")}</div></div>
    <div class="reglage" style="margin-top:14px"><span class="reglage-titre">Matière${avecPlusieurs ? "s" : ""}</span><div class="liste-choix" id="fd-ues"></div></div>
    <div class="reglage" id="fd-portee" style="margin-top:14px;display:none"><span class="reglage-titre">Questions tirées de</span>
      <div class="choix-pilules" id="fd-mode" style="--c:var(--vert)"><button data-v="tout" class="actif">Toute la matière</button><button data-v="cours">Des cours au choix</button></div>
      <div class="liste-choix" id="fd-cours" style="margin-top:10px;display:none"></div></div>
    <div class="reglage" style="margin-top:14px"><span class="reglage-titre">Nombre de questions</span><div class="choix-pilules" id="fd-nb" style="--c:var(--vert)">${[5, 10, 15, 20].map((n) => `<button data-v="${n}" class="${n === 10 ? "actif" : ""}">${n}</button>`).join("")}</div></div>
    <div class="reglage" style="margin-top:14px"><span class="reglage-titre">Temps par question</span><div class="choix-pilules" id="fd-temps" style="--c:var(--vert)">${[[0, "Sans limite"], [15, "15 s"], [30, "30 s"], [45, "45 s"], [60, "1 min"]].map(([v, n]) => `<button data-v="${v}" class="${v === 0 ? "actif" : ""}">${n}</button>`).join("")}</div></div>
    <p class="petit-gris" id="fd-msg"></p>
    <div class="actions-serie"><button class="bouton secondaire" id="fd-non">Annuler</button><button class="bouton" id="fd-ok">${bouton}</button></div></div>`;
}
function ouvrirFormulaireDuel(options, surValider) {
  const fond = document.createElement("div");
  fond.className = "fenetre-fond";
  fond.innerHTML = formulaireDuel(options);
  document.body.appendChild(fond);
  const etatForm = { annee: Number(fond.querySelector("#fd-annee .actif")?.dataset.v || 0), ues: new Set(), nb: 10, secondes: 0, mode: "tout", cours: new Set() };
  const coursDe = (ueId) => etat.resumes.filter((r) => r.ue_id === ueId && (etat.premium || !r.premium))
    .sort((a, b) => a.partie_ordre - b.partie_ordre || a.cours_ordre - b.cours_ordre);
  // Une fois la matière choisie : toute la matière, ou un ou plusieurs cours au choix
  const majPortee = () => {
    const seule = etatForm.ues.size === 1 ? ueParId([...etatForm.ues][0]) : null;
    const boite = fond.querySelector("#fd-portee");
    if (!seule) { etatForm.mode = "tout"; etatForm.cours.clear(); boite.style.display = "none"; return; }
    boite.style.display = "";
    fond.querySelectorAll("#fd-mode button").forEach((x) => x.classList.toggle("actif", x.dataset.v === etatForm.mode));
    const liste = fond.querySelector("#fd-cours");
    liste.style.display = etatForm.mode === "cours" ? "" : "none";
    if (etatForm.mode !== "cours") return;
    liste.innerHTML = coursDe(seule.id).map((r) => `<button data-c="${cleCours(r)}" class="${etatForm.cours.has(cleCours(r)) ? "actif" : ""}" style="--c:${teinte(seule)}">
      <span class="pastille-couleur"></span>${esc(r.cours)}<small>${r.nb_qcm + r.nb_qrm} q.</small></button>`).join("") || '<p class="gris">Aucun cours disponible.</p>';
    liste.querySelectorAll("[data-c]").forEach((b) => b.addEventListener("click", () => {
      etatForm.cours.has(b.dataset.c) ? etatForm.cours.delete(b.dataset.c) : etatForm.cours.add(b.dataset.c);
      b.classList.toggle("actif", etatForm.cours.has(b.dataset.c));
    }));
  };
  fond.querySelectorAll("#fd-mode button").forEach((b) => b.addEventListener("click", () => { etatForm.mode = b.dataset.v; majPortee(); }));
  const dessinerUes = () => {
    const ues = uesDeLAnnee(etatForm.annee, 0);
    fond.querySelector("#fd-ues").innerHTML = ues.map((u) => `<button data-u="${u.id}" class="${etatForm.ues.has(u.id) ? "actif" : ""}" style="--c:${teinte(u)}">
      <span class="pastille-couleur"></span>${esc(u.nom)}<small>S${u.semestre}</small></button>`).join("") || '<p class="gris">Aucune matière pour cette année.</p>';
    fond.querySelectorAll("[data-u]").forEach((b) => b.addEventListener("click", () => {
      const id = Number(b.dataset.u);
      if (!options.avecPlusieurs) etatForm.ues.clear();
      etatForm.ues.has(id) ? etatForm.ues.delete(id) : etatForm.ues.add(id);
      etatForm.cours.clear();
      dessinerUes();
      majPortee();
    }));
  };
  fond.querySelectorAll("#fd-annee button").forEach((b) => b.addEventListener("click", () => {
    etatForm.annee = Number(b.dataset.v); etatForm.ues.clear(); etatForm.cours.clear();
    fond.querySelectorAll("#fd-annee button").forEach((x) => x.classList.toggle("actif", x === b));
    dessinerUes();
    majPortee();
  }));
  fond.querySelectorAll("#fd-nb button").forEach((b) => b.addEventListener("click", () => {
    etatForm.nb = Number(b.dataset.v);
    fond.querySelectorAll("#fd-nb button").forEach((x) => x.classList.toggle("actif", x === b));
  }));
  fond.querySelectorAll("#fd-temps button").forEach((b) => b.addEventListener("click", () => {
    etatForm.secondes = Number(b.dataset.v);
    fond.querySelectorAll("#fd-temps button").forEach((x) => x.classList.toggle("actif", x === b));
  }));
  dessinerUes();
  fond.querySelector("#fd-non").onclick = () => fond.remove();
  fond.querySelector("#fd-ok").onclick = async () => {
    const ues = [...etatForm.ues].map(ueParId).filter(Boolean);
    if (!ues.length) { fond.querySelector("#fd-msg").textContent = "Choisis au moins une matière."; return; }
    const choisis = etatForm.mode === "cours" ? coursDe(ues[0].id).filter((r) => etatForm.cours.has(cleCours(r))) : null;
    if (etatForm.mode === "cours" && !choisis.length) { fond.querySelector("#fd-msg").textContent = "Choisis au moins un cours, ou reviens à « Toute la matière »."; return; }
    fond.querySelector("#fd-ok").disabled = true;
    fond.querySelector("#fd-msg").textContent = "Création du duel…";
    try { await surValider(ues, etatForm.nb, choisis, etatForm.secondes); fond.remove(); }
    catch (e) { fond.querySelector("#fd-msg").textContent = e.message || "Création impossible, réessaie."; fond.querySelector("#fd-ok").disabled = false; }
  };
}

/* ---------------------------------------------------------------- Défis entre amis */
async function defierAmi(ami) {
  ouvrirFormulaireDuel({ titre: `Défier ${esc(ami.prenom)}`, bouton: "Envoyer le défi" }, async (ues, nb, cours, secondes) => {
    const d = await creerDuel(ues, nb, cours, secondes);
    const { error } = await sb.from("defis_amis").insert({ duel_id: d.id, a: ami.user_id, code: d.code, titre: d.titre });
    if (error) throw new Error("Défi créé mais non envoyé. Partage le code " + d.code);
    toast(`Défi envoyé à ${ami.prenom} ✓`);
    location.hash = `#/quiz/duels/${d.code}`;
  });
}
async function choisirAmiPourDefi() {
  const { data } = await sb.rpc("mes_amis");
  const amis = (data || []).filter((a) => a.sens === "ami");
  if (!amis.length) { toast("Ajoute d'abord un ami pour le défier."); location.hash = "#/quiz/amis"; return; }
  const fond = document.createElement("div");
  fond.className = "fenetre-fond";
  fond.innerHTML = `<div class="fenetre"><h3>Qui veux-tu défier ?</h3><div class="liste-choix" style="--c:#FF9500">${amis.map((a) => `<button data-a="${a.user_id}"><span class="avatar-ami">${esc(a.prenom[0] || "?")}</span>${esc(a.prenom)}</button>`).join("")}</div>
    <div class="actions-serie"><button class="bouton secondaire" id="ca-non">Annuler</button></div></div>`;
  document.body.appendChild(fond);
  fond.querySelector("#ca-non").onclick = () => fond.remove();
  fond.querySelectorAll("[data-a]").forEach((b) => b.addEventListener("click", () => { fond.remove(); defierAmi(amis.find((a) => a.user_id === b.dataset.a)); }));
}
function htmlDefisRecus(defis, prenomDe) {
  if (!defis?.length) return "";
  return `${titreSection(`Défis reçus · ${defis.length}`, "⚔️", "#FF9500")}<div class="carte sans-pad liste-cours defis-recus">${defis.map((d) => `<div class="defi-ligne">
    <span class="num" style="background:#FF9500">⚔️</span>
    <span style="flex:1;min-width:0"><div class="t">${esc(prenomDe(d.de))} te défie</div><div class="s">${esc(d.titre)}</div></span>
    <a class="bouton petit" href="#/quiz/duels/${d.code}" style="background:#FF9500">Relever</a>
    <button class="defi-croix" data-refuser="${d.duel_id}" aria-label="Refuser ce défi" title="Refuser ce défi">✕</button></div>`).join("")}</div>`;
}
function brancherDefisRecus(zone) {
  zone.querySelectorAll("[data-refuser]").forEach((b) => b.addEventListener("click", async () => {
    b.disabled = true;
    const { error } = await sb.rpc("repondre_defi", { p_duel: b.dataset.refuser, p_accepter: false });
    if (error) { b.disabled = false; toast("Impossible de refuser, réessaie."); return; }
    b.closest(".defi-ligne").remove();
    toast("Défi refusé");
    if (!zone.querySelector(".defi-ligne")) rendre();
  }));
}

/* ---------------------------------------------------------------- Duels : écrans */
async function vueDuels(zone, route) {
  if (route[0]) return vueDuel(zone, route[0]);
  zone.innerHTML = `<a class="retour" href="#/quiz">‹ Quiz</a>${entete("Défis", "⚔️ Défis & duels", "Mêmes questions pour tout le monde. Le meilleur score gagne.", "#FF9500")}
    <div id="d-recus"></div>
    <div class="carte carte-heros orange defi-hero"><div class="etiq">Le + de PharmaKix</div><h3>Défie un ami en 3 étapes</h3>
      <ol class="defi-etapes"><li>Choisis un ami</li><li>Choisis la matière, un ou plusieurs cours, ou toute la matière</li><li>Il reçoit ton défi tout de suite, et le meilleur score gagne</li></ol>
      <div class="actions-serie" style="margin-top:12px"><button class="bouton" id="d-defier">⚔️ Défier un ami</button><button class="bouton secondaire" id="d-creer">Créer un duel avec un code</button></div></div>
    <div class="grille-deux" style="margin-top:14px">
      <div class="carte"><div class="etiq vert">Rejoindre</div><h3>Entre le code que ton ami t'a envoyé</h3>
        <form id="d-form" class="ligne" style="margin-top:12px"><input id="d-code" class="code-saisie" maxlength="6" placeholder="ABC123" autocomplete="off">
        <button class="bouton petit">Rejoindre</button></form><p class="petit-gris" id="d-msg"></p></div>
    </div>
    <div class="tuiles" style="margin-top:14px">
      ${tuile({ href: "#/quiz/amis", titre: "Mes amis", detail: "Classement de la semaine, défis", icone: "🫶", couleur: "#FF2D55" })}
      ${tuile({ href: "#/quiz/groupes", titre: "Mes groupes de TD", detail: "Révise avec ta promo", icone: "👥", couleur: "#007AFF" })}
    </div>
    ${titreSection("Mes duels", "🏆", "#FF9500")}<div id="d-liste"><div class="vide">Chargement…</div></div>`;
  $("#d-defier").addEventListener("click", choisirAmiPourDefi);
  $("#d-creer").addEventListener("click", () => ouvrirFormulaireDuel({ titre: "Nouveau duel", bouton: "Créer le duel" }, async (ues, nb, cours, secondes) => {
    const d = await creerDuel(ues, nb, cours, secondes);
    location.hash = `#/quiz/duels/${d.code}`;
  }));
  $("#d-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = nettoyerCode($("#d-code").value);
    if (code.length !== 6) { $("#d-msg").textContent = "Le code fait 6 caractères."; return; }
    location.hash = `#/quiz/duels/${code}`;
  });
  const moi = etat.session.user.id;
  const [duels, scores, defis, amis] = await Promise.all([
    sb.from("duels").select("id,code,titre,questions,createur,cree_le,secondes").order("cree_le", { ascending: false }).limit(30),
    sb.from("duel_scores").select("duel_id,user_id,prenom,score,total,points").order("joue_le", { ascending: false }).limit(500),
    sb.from("defis_amis").select("duel_id,de,code,titre").eq("a", moi).is("reponse", null).order("cree_le", { ascending: false }).limit(30),
    sb.rpc("mes_amis")
  ]);
  const prenomDe = (id) => (amis.data || []).find((a) => a.user_id === id)?.prenom || "Un ami";
  $("#d-recus").innerHTML = htmlDefisRecus(defis.data, prenomDe);
  brancherDefisRecus($("#d-recus"));
  const liste = duels.data || [];
  $("#d-liste").innerHTML = liste.length ? `<div class="carte sans-pad liste-cours">${liste.map((d) => {
    const sc = (scores.data || []).filter((s) => s.duel_id === d.id);
    const mien = sc.find((s) => s.user_id === moi);
    const autres = sc.filter((s) => s.user_id !== moi);
    const meilleur = autres.reduce((m, s) => (!m || ptsDuel(s) > ptsDuel(m) ? s : m), null);
    const issue = mien && meilleur ? (ptsDuel(mien) > ptsDuel(meilleur) ? "gagne" : ptsDuel(mien) < ptsDuel(meilleur) ? "perdu" : "egalite") : "";
    const noms = autres.map((s) => s.prenom).slice(0, 2).join(", ") + (autres.length > 2 ? ` +${autres.length - 2}` : "");
    return `<a href="#/quiz/duels/${d.code}" class="duel-${issue}"><span class="num" style="background:${issue === "gagne" ? "#34C759" : issue === "perdu" ? "#FF3B30" : "#FF9500"}">${issue === "gagne" ? "🏆" : issue === "perdu" ? "✕" : "⚔️"}</span>
      <span style="flex:1;min-width:0"><div class="t">${esc(d.titre)}${noms ? ` <span class="duel-contre">contre ${esc(noms)}</span>` : ""}</div><div class="s">${d.questions.length} questions${libelleChrono(d)} · ${sc.length} joueur${sc.length > 1 ? "s" : ""}${issue === "gagne" ? " · Gagné" : issue === "perdu" ? " · Perdu" : issue === "egalite" ? " · Égalité" : ""}</div></span>
      <span class="s" style="text-align:right">${mien ? `<b>${fmtPoints(ptsDuel(mien))}/${mien.total}</b>${meilleur ? `<br>${esc(meilleur.prenom)} : ${fmtPoints(ptsDuel(meilleur))}` : ""}` : '<span class="etiquette premium">À jouer</span>'}</span></a>`;
  }).join("")}</div>` : '<div class="carte vide">Aucun duel pour l\'instant. Défie un ami pour commencer.</div>';
}

async function vueDuel(zone, code) {
  zone.innerHTML = `<a class="retour" href="#/quiz/duels">‹ Duels</a><div class="vide">Recherche du duel…</div>`;
  let duel;
  try { duel = await trouverDuel(code); } catch (e) { zone.innerHTML = `<a class="retour" href="#/quiz/duels">‹ Duels</a><div class="carte vide">${esc(e.message)}</div>`; return; }
  const { data: brut } = await sb.from("duel_scores").select("duel_id,user_id,prenom,score,total,points,detail,joue_le").eq("duel_id", duel.id);
  const scores = (brut || []).sort((a, b) => ptsDuel(b) - ptsDuel(a) || new Date(a.joue_le) - new Date(b.joue_le));
  const moi = etat.session.user.id;
  const mien = (scores || []).find((s) => s.user_id === moi);
  zone.innerHTML = `<a class="retour" href="#/quiz/duels">‹ Duels</a>
    <div class="carte carte-heros orange duel-tete"><div><div class="etiq">Duel · ${duel.questions.length} questions${libelleChrono(duel)}</div><h3>${esc(duel.titre)}</h3>
      <p>Une seule tentative : ton premier score compte.</p></div>
      <div class="code-duel"><small>CODE DU DUEL</small><b>${duel.code}</b></div></div>
    <div class="actions-serie">${mien ? `<div class="carte" style="margin:0"><b>Ta manche : ${fmtPoints(ptsDuel(mien))}/${mien.total}</b> <span class="gris">— attends que tes amis jouent la leur !</span></div>`
      : `<button class="bouton gros" id="du-jouer" style="background:#FF9500;--c:#FF9500">▶ Jouer ma manche</button>`}
      <button class="bouton secondaire" id="du-partager" style="max-width:260px">📤 Envoyer à un ami</button></div>
    ${titreSection("Classement", "🏆", "#FF9500")}
    <div class="carte sans-pad">${scores?.length ? `<table class="classement">${scores.map((s, i) => `<tr class="${s.user_id === moi ? "moi" : ""}"><td class="rang">${i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</td>
      <td>${esc(s.prenom)}${s.user_id === moi ? " (toi)" : ""}</td><td style="text-align:right;font-weight:800">${fmtPoints(ptsDuel(s))}/${s.total}</td></tr>`).join("")}</table>`
      : '<div class="vide">Personne n\'a encore joué.</div>'}</div>`;
  $("#du-partager").addEventListener("click", () => partager(messageDuel(duel), lienDuel(duel.code)));
  if (mien && scores.length >= 2) verifierFinDuel(duel.id).catch(() => {});
  $("#du-jouer")?.addEventListener("click", async () => {
    let qs;
    try { qs = ordreDuel(await questionsDuel(duel), duel); } catch (e) { return e.message.includes("Premium") ? paywall("Ce duel") : toast(e.message); }
    lancerSerie({ titre: duel.titre, questions: qs, couleur: "#FF9500", melanger: false, secondes: duel.secondes || 0,
      fin: async (bonnes, total, points, detail) => {
        const { error } = await sb.from("duel_scores").insert({ duel_id: duel.id, prenom: monPrenom(), score: Math.min(Math.max(bonnes, 0), total), total,
          points: Math.min(Math.max(points ?? bonnes, 0), total), detail: detail?.slice(0, 20) ?? null });
        if (error) toast(String(error.code) === "23505" ? "Tu as déjà joué ce duel." : "Score non enregistré, réessaie.");
        else { sb.rpc("repondre_defi", { p_duel: duel.id, p_accepter: true }).then(() => {}, () => {}); toast("Score enregistré ✓"); setTimeout(() => verifierFinDuel(duel.id).catch(() => {}), 400); }
      } });
  });
}

/* ---------------------------------------------------------------- Amis */
async function vueAmis(zone) {
  zone.innerHTML = `<a class="retour" href="#/quiz/duels">‹ Duels</a>${entete("Défis", "🫶 Mes amis", "Tes amis voient ton prénom et ton nombre de bonnes réponses de la semaine.", "#FF2D55")}<div id="am"><div class="vide">Chargement…</div></div>`;
  await envoyerSemaine();
  const moi = etat.session.user.id;
  const [code, amis, defis, scores] = await Promise.all([
    sb.rpc("mon_code_ami", { p_prenom: monPrenom() }),
    sb.rpc("mes_amis"),
    sb.from("defis_amis").select("duel_id,de,code,titre").eq("a", moi).is("reponse", null).order("cree_le", { ascending: false }).limit(30),
    sb.from("scores_semaine").select("user_id,bonnes,total").eq("semaine", lundiParis())
  ]);
  const liste = amis.data || [];
  const recues = liste.filter((a) => a.sens === "recue"), envoyees = liste.filter((a) => a.sens === "envoyee"), acceptes = liste.filter((a) => a.sens === "ami");
  const prenomDe = (id) => liste.find((a) => a.user_id === id)?.prenom || "Un ami";
  const sc = (id) => (scores.data || []).find((s) => s.user_id === id) || { bonnes: 0, total: 0 };
  const classement = [...acceptes.map((a) => ({ id: a.user_id, prenom: a.prenom, ...sc(a.user_id) })), { id: moi, prenom: monPrenom() + " (toi)", ...sc(moi), moi: true }]
    .sort((a, b) => b.bonnes - a.bonnes);
  $("#am").innerHTML = `
    <div class="grille-deux">
      <div class="carte carte-heros rose"><div class="etiq">Mon code ami</div><div class="code-ami">${esc(code.data || "······")}</div>
        <p>Donne-le à tes amis pour qu'ils t'ajoutent.</p><button class="bouton" id="am-partager">📤 Partager mon code</button></div>
      <div class="carte"><div class="etiq vert">Ajouter un ami</div><h3>Entre le code ami</h3>
        <form id="am-form" class="ligne" style="margin-top:12px"><input id="am-code" class="code-saisie" maxlength="8" placeholder="Code ami" autocomplete="off"><button class="bouton petit">Envoyer la demande</button></form>
        <p class="petit-gris" id="am-msg"></p></div>
    </div>
    ${recues.length ? `${titreSection(`Demandes reçues · ${recues.length}`, "📨", "#FF2D55")}<div class="carte sans-pad liste-cours">${recues.map((a) => `<div class="ligne-ami">
      <span class="avatar-ami">${esc(a.prenom[0] || "?")}</span><b>${esc(a.prenom)}</b><span class="fin"><button class="bouton petit" data-oui="${a.user_id}">Accepter</button> <button class="bouton petit secondaire" data-non="${a.user_id}">Refuser</button></span></div>`).join("")}</div>` : ""}
    ${htmlDefisRecus(defis.data, prenomDe)}
    ${titreSection("Mes amis : bonnes réponses cette semaine", "🏆", "#FF2D55")}
    ${acceptes.length ? `<div class="carte sans-pad"><table class="classement">${classement.map((l, i) => `<tr class="${l.moi ? "moi" : ""}"><td class="rang">${i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</td>
      <td>${esc(l.prenom)}</td><td style="text-align:right"><b>${l.bonnes}</b> <span class="petit-gris">bonne${l.bonnes > 1 ? "s" : ""}</span></td>
      <td style="width:1%;white-space:nowrap">${l.moi ? "" : `<button class="bouton petit" data-defier="${l.id}" style="background:#FF9500">Défier</button> <button class="lien-bouton petit-gris" data-retirer="${l.id}">Retirer</button>`}</td></tr>`).join("")}</table></div>`
      : '<div class="carte vide">Pas encore d\'ami. Partage ton code ou ajoute celui d\'un ami.</div>'}
    ${envoyees.length ? `<p class="petit-gris">En attente de réponse : ${envoyees.map((a) => esc(a.prenom)).join(", ")}</p>` : ""}`;
  $("#am-partager").addEventListener("click", () => partager(`Ajoute-moi sur PharmaKix ! Mon code ami : ${code.data}`, `${location.origin}${location.pathname}#/quiz/amis`));
  $("#am-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const { data, error } = await sb.rpc("demander_ami", { p_code: nettoyerCode($("#am-code").value) });
    if (error) {
      const m = String(error.message);
      $("#am-msg").textContent = m.includes("introuvable") ? "Aucun compte ne correspond à ce code." : m.includes("propre code") ? "C'est ton propre code !" : m.includes("trop de") ? "Trop de demandes en attente." : "Envoi impossible, réessaie.";
      return;
    }
    toast(data === "acceptee" ? "Vous êtes maintenant amis ! 🎉" : data === "deja" ? "Demande déjà envoyée." : "Demande envoyée ✓");
    rendre();
  });
  zone.querySelectorAll("[data-oui],[data-non]").forEach((b) => b.addEventListener("click", async () => {
    await sb.rpc("repondre_ami", { p_demandeur: b.dataset.oui || b.dataset.non, p_accepter: !!b.dataset.oui });
    rendre();
  }));
  zone.querySelectorAll("[data-retirer]").forEach((b) => b.addEventListener("click", async () => {
    if (!confirm("Retirer cet ami ?")) return;
    const id = b.dataset.retirer;
    await sb.from("amities").delete().eq("demandeur", moi).eq("destinataire", id);
    await sb.from("amities").delete().eq("demandeur", id).eq("destinataire", moi);
    rendre();
  }));
  brancherDefisRecus(zone);
  zone.querySelectorAll("[data-defier]").forEach((b) => b.addEventListener("click", () => defierAmi(acceptes.find((a) => a.user_id === b.dataset.defier))));
}

/* ---------------------------------------------------------------- Groupes de TD */
async function vueGroupes(zone, route) {
  if (route[0]) return vueGroupe(zone, route[0]);
  zone.innerHTML = `<a class="retour" href="#/quiz/duels">‹ Duels</a>${entete("Défis", "👥 Mes groupes de TD", "Un classement de la semaine entre amis, et des défis lancés à tout le groupe.", "#007AFF")}
    <div class="grille-deux">
      <div class="carte carte-heros bleu"><div class="etiq">Créer</div><h3>Révise avec ta promo</h3><p>Crée le groupe de ton TD et partage le code.</p>
        <form id="g-creer" class="ligne" style="margin-top:12px"><input id="g-nom" maxlength="40" placeholder="Nom du groupe (ex. TD 3)" class="champ-sombre"><button class="bouton" style="width:auto">Créer</button></form></div>
      <div class="carte"><div class="etiq vert">Rejoindre</div><h3>Entre le code du groupe</h3>
        <form id="g-rej" class="ligne" style="margin-top:12px"><input id="g-code" class="code-saisie" maxlength="8" placeholder="Code" autocomplete="off"><button class="bouton petit">Rejoindre</button></form>
        <p class="petit-gris" id="g-msg"></p></div>
    </div>
    <p class="petit-gris">Ton prénom et tes bonnes réponses de la semaine seront visibles par les membres du groupe.</p>
    ${titreSection("Mes groupes", "👥", "#007AFF")}<div id="g-liste"><div class="vide">Chargement…</div></div>`;
  const erreurGroupe = (e) => { const m = String(e.message); return m.includes("introuvable") ? "Aucun groupe ne correspond à ce code." : m.includes("complet") ? "Ce groupe est complet (50 membres)." : m.includes("trop de groupes") ? "Tu as déjà créé 10 groupes." : "Action impossible, réessaie."; };
  $("#g-creer").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nom = $("#g-nom").value.trim();
    if (!nom) return toast("Donne un nom au groupe.");
    const { data, error } = await sb.rpc("creer_groupe", { p_nom: nom, p_prenom: monPrenom() });
    if (error || !data?.length) return toast(error ? erreurGroupe(error) : "Création impossible.");
    await envoyerSemaine();
    location.hash = `#/quiz/groupes/${data[0].id}`;
  });
  $("#g-rej").addEventListener("submit", async (e) => {
    e.preventDefault();
    const { data, error } = await sb.rpc("rejoindre_groupe", { p_code: nettoyerCode($("#g-code").value), p_prenom: monPrenom() });
    if (error || !data?.length) { $("#g-msg").textContent = error ? erreurGroupe(error) : "Aucun groupe ne correspond à ce code."; return; }
    await envoyerSemaine();
    location.hash = `#/quiz/groupes/${data[0].id}`;
  });
  const { data: groupes } = await sb.from("groupes").select("id,nom,code,createur").order("cree_le", { ascending: false });
  $("#g-liste").innerHTML = groupes?.length ? `<div class="tuiles">${groupes.map((g) => tuile({ href: `#/quiz/groupes/${g.id}`, titre: esc(g.nom), detail: `Code ${g.code}`, icone: "👥", couleur: "#007AFF" })).join("")}</div>`
    : '<div class="carte vide">Tu n\'es dans aucun groupe. Crée celui de ton groupe de TD et partage le code.</div>';
}

async function vueGroupe(zone, id) {
  zone.innerHTML = `<a class="retour" href="#/quiz/groupes">‹ Mes groupes</a><div class="vide">Chargement…</div>`;
  await envoyerSemaine();
  const moi = etat.session.user.id;
  const [g, membres, scores, duels] = await Promise.all([
    sb.from("groupes").select("id,nom,code,createur").eq("id", id).maybeSingle(),
    sb.from("groupe_membres").select("groupe_id,user_id,prenom").eq("groupe_id", id),
    sb.from("scores_semaine").select("user_id,bonnes,total").eq("semaine", lundiParis()),
    sb.from("groupe_duels").select("duel_id,code,titre").eq("groupe_id", id).order("cree_le", { ascending: false }).limit(20)
  ]);
  const groupe = g.data;
  if (!groupe) { zone.innerHTML = `<a class="retour" href="#/quiz/groupes">‹ Mes groupes</a><div class="carte vide">Groupe introuvable.</div>`; return; }
  const sc = (uid) => (scores.data || []).find((s) => s.user_id === uid) || { bonnes: 0, total: 0 };
  const lignes = (membres.data || []).map((m) => ({ ...m, ...sc(m.user_id) })).sort((a, b) => b.bonnes - a.bonnes);
  const s = etat.semaine || { bonnes: 0, total: 0 };
  zone.innerHTML = `<a class="retour" href="#/quiz/groupes">‹ Mes groupes</a>
    <div class="carte carte-heros bleu duel-tete"><div><div class="etiq">Groupe de TD · ${lignes.length} membre${lignes.length > 1 ? "s" : ""}</div><h3>${esc(groupe.nom)}</h3>
      <p>Ma semaine : ${s.bonnes} bonne${s.bonnes > 1 ? "s" : ""} réponse${s.bonnes > 1 ? "s" : ""} sur ${s.total}</p></div>
      <div class="code-duel"><small>CODE DU GROUPE</small><b>${groupe.code}</b></div></div>
    <div class="actions-serie"><button class="bouton" id="gr-defi" style="background:#007AFF">⚔️ Lancer un défi au groupe</button>
      <button class="bouton secondaire" id="gr-inviter">📤 Inviter</button></div>
    ${titreSection("Classement de la semaine", "🏆", "#007AFF")}
    <div class="carte sans-pad">${lignes.some((l) => l.total) ? `<table class="classement">${lignes.map((l, i) => `<tr class="${l.user_id === moi ? "moi" : ""}"><td class="rang">${i < 3 && l.bonnes ? ["🥇", "🥈", "🥉"][i] : i + 1}</td>
      <td>${esc(l.prenom)}${l.user_id === moi ? " (toi)" : ""}${l.total ? `<br><small class="petit-gris">${Math.round((l.bonnes / l.total) * 100)} % de réussite</small>` : ""}</td>
      <td style="text-align:right"><b>${l.bonnes}</b></td></tr>`).join("")}</table>` : '<div class="vide">Personne n\'a encore répondu cette semaine.</div>'}
      <p class="petit-gris" style="padding:0 14px 12px">Points = bonnes réponses depuis lundi, dans tous les quiz. Remise à zéro chaque lundi.</p></div>
    ${titreSection("Défis du groupe", "⚔️", "#FF9500")}
    ${duels.data?.length ? `<div class="carte sans-pad liste-cours">${duels.data.map((d) => `<a href="#/quiz/duels/${d.code}"><span class="num" style="background:#FF9500">⚔️</span>
      <span style="flex:1"><div class="t">${esc(d.titre)}</div><div class="s">Code ${d.code}</div></span><span class="lr-chevron">›</span></a>`).join("")}</div>`
      : '<div class="carte vide">Aucun défi pour l\'instant. Lance le premier !</div>'}
    <button class="lien-bouton" id="gr-quitter" style="color:var(--rouge);margin-top:18px">Quitter le groupe</button>`;
  $("#gr-inviter").addEventListener("click", () => partager(`Rejoins notre groupe « ${groupe.nom} » sur PharmaKix ! Code du groupe : ${groupe.code}`, `${location.origin}${location.pathname}#/quiz/groupes`));
  $("#gr-defi").addEventListener("click", () => ouvrirFormulaireDuel({ titre: `Défi pour ${esc(groupe.nom)}`, bouton: "Lancer le défi" }, async (ues, nb, cours, secondes) => {
    const d = await creerDuel(ues, nb, cours, secondes);
    const { error } = await sb.from("groupe_duels").insert({ groupe_id: groupe.id, duel_id: d.id, code: d.code, titre: d.titre });
    if (error) throw new Error("Défi créé mais non publié. Partage le code " + d.code);
    toast("Défi lancé au groupe ✓");
    location.hash = `#/quiz/duels/${d.code}`;
  }));
  $("#gr-quitter").addEventListener("click", async () => {
    if (!confirm("Quitter ce groupe ?")) return;
    await sb.from("groupe_membres").delete().eq("groupe_id", groupe.id).eq("user_id", moi);
    location.hash = "#/quiz/groupes";
  });
}
