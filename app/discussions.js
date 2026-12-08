/* PharmaKix web — discussions sous les QCM : les étudiants posent leurs questions et se répondent.
   Un seul niveau de réponses, votes « utile », signalement (masqué automatiquement à 3 signalements), pseudo obligatoire pour écrire. */
"use strict";

const compteDiscussions = {};   // question_id → nombre de messages

async function chargerComptesDiscussions(ids) {
  const manquants = [...new Set(ids)].filter((id) => id && compteDiscussions[id] === undefined);
  if (!manquants.length || horsLigne.actif) return;
  const { data } = await sb.rpc("nb_messages_questions", { p_ids: manquants.slice(0, 200) });
  manquants.forEach((id) => (compteDiscussions[id] = 0));
  (data || []).forEach((l) => (compteDiscussions[l.question_id] = l.n));
}

const libelleDiscussion = (id) => {
  const n = compteDiscussions[id];
  return n ? `💬 ${n} message${n > 1 ? "s" : ""} sur cette question` : "💬 Une question ? Demande aux autres étudiants";
};
function boutonDiscussion(q) {
  if (!q?.cle || !q.id) return "";
  return `<button class="disc-ouvrir" id="disc-ouvrir" type="button">${libelleDiscussion(q.id)}</button>`;
}
async function brancherBoutonDiscussion(q) {
  const b = $("#disc-ouvrir");
  if (!b) return;
  b.onclick = () => ouvrirDiscussion(q);
  if (compteDiscussions[q.id] === undefined) {
    await chargerComptesDiscussions([q.id]).catch(() => {});
    if (b.isConnected) b.textContent = libelleDiscussion(q.id);
  }
}

const ilYa = (d) => {
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 60) return "à l'instant";
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  if (s < 7 * 86400) return `il y a ${Math.floor(s / 86400)} j`;
  return new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
};
const texteMessage = (t) => esc(t).replace(/\n/g, "<br>");

/* ---------------------------------------------------------------- Panneau de discussion */
async function ouvrirDiscussion(q, { pleinePage = null } = {}) {
  let tiroir = pleinePage;
  if (!tiroir) {
    document.getElementById("disc-fond")?.remove();
    const fond = document.createElement("div");
    fond.id = "disc-fond";
    fond.className = "disc-fond";
    fond.innerHTML = `<aside class="disc-tiroir" role="dialog" aria-label="Discussion sur la question"></aside>`;
    document.body.appendChild(fond);
    fond.addEventListener("click", (e) => { if (e.target === fond) fond.remove(); });
    document.addEventListener("keydown", function echap(e) { if (e.key === "Escape") { fond.remove(); document.removeEventListener("keydown", echap); } });
    tiroir = fond.querySelector(".disc-tiroir");
  }
  let reponseA = null;     // id du message auquel on répond
  let edition = null;      // id du message en cours de modification
  let messages = [];
  const lettres = "ABCDEFGH";

  async function charger() {
    const { data, error } = await sb.rpc("discussion_question", { p_question: q.id });
    if (error) throw error;
    messages = data || [];
    compteDiscussions[q.id] = messages.length;
    const b = $("#disc-ouvrir"); if (b) b.textContent = libelleDiscussion(q.id);
  }

  const carteMessage = (m) => `<div class="disc-msg ${m.parent ? "reponse" : ""} ${m.moi ? "moi" : ""}" data-id="${m.id}">
      <div class="disc-tete"><b>${esc(m.nom)}</b>${m.equipe ? `<span class="badge-moderateur" title="Modérateur" aria-label="Modérateur">\u2694\ufe0f</span><span class="disc-equipe">Modérateur</span>` : ""}${m.annee ? `<span>${esc(m.annee)}</span>` : ""}<span>${ilYa(m.cree_le)}${m.modifie ? " · modifié" : ""}</span></div>
      ${edition === m.id
        ? `<textarea class="disc-zone" id="disc-edit" maxlength="1000">${esc(m.texte)}</textarea>
           <div class="disc-actions"><button class="bouton petit" data-a="enregistrer">Enregistrer</button><button class="lien-bouton" data-a="annuler">Annuler</button></div>`
        : `<div class="disc-texte">${texteMessage(m.texte)}</div>
           <div class="disc-actions">
             ${m.moi ? `<span class="disc-votes">${m.votes ? `👍 ${m.votes}` : ""}</span>` : `<button class="disc-utile ${m.j_aime ? "actif" : ""}" data-a="voter" aria-pressed="${m.j_aime}">👍 Utile${m.votes ? ` · ${m.votes}` : ""}</button>`}
             ${!m.parent ? `<button class="lien-bouton" data-a="repondre">Répondre</button>` : ""}
             ${m.moi ? `<button class="lien-bouton" data-a="modifier">Modifier</button><button class="lien-bouton" data-a="supprimer">Supprimer</button>`
               : `<button class="lien-bouton discret" data-a="signaler">Signaler</button>`}
             ${etat.admin && !m.moi ? `<button class="lien-bouton discret" data-a="masquer">Supprimer</button>` : ""}
           </div>`}
    </div>`;

  function zoneSaisie() {
    if (!etat.profil?.pseudo) {
      return `<div class="disc-pseudo carte"><b>Choisis un pseudo pour participer</b>
        <p class="petit-gris">Il s'affiche à côté de tes messages, à la place de ton nom.</p>
        <div class="disc-ligne"><input id="disc-pseudo" maxlength="20" placeholder="ex. lea_pharma" autocomplete="off" spellcheck="false">
        <button class="bouton petit" id="disc-pseudo-ok">Valider</button></div><small class="aide-pseudo" id="disc-pseudo-aide"></small></div>`;
    }
    const cible = reponseA && messages.find((m) => m.id === reponseA);
    return `<div class="disc-saisie">
      ${cible ? `<div class="disc-cible">Réponse à <b>${esc(cible.nom)}</b> <button class="lien-bouton" id="disc-sans-cible">Annuler</button></div>` : ""}
      <textarea class="disc-zone" id="disc-texte" maxlength="1000" placeholder="${cible ? "Ta réponse…" : "Pose ta question ou partage une astuce…"}"></textarea>
      <div class="disc-ligne"><small class="petit-gris">Sois bienveillant. Pas de liens ni de sujets d'examen recopiés.</small>
        <button class="bouton petit" id="disc-envoyer">${cible ? "Répondre" : "Publier"}</button></div></div>`;
  }

  function afficher() {
    const principaux = messages.filter((m) => !m.parent);
    const reponses = (id) => messages.filter((m) => m.parent === id);
    const bonnes = (q.bonnes || []).map((b) => lettres[b]).join(", ");
    tiroir.innerHTML = `
      <div class="disc-entete">${pleinePage ? `<a class="retour" href="#/accueil">‹ Accueil</a>` : `<button class="bouton discret" id="disc-fermer" aria-label="Fermer">✕</button>`}
        <div><small class="gris">Discussion</small><b>${messages.length} message${messages.length > 1 ? "s" : ""}</b></div></div>
      <div class="disc-corps">
        <details class="disc-rappel" ${pleinePage ? "open" : ""}><summary>${esc(q.enonce)}</summary>
          <ol type="A">${(q.reponses || []).map((r, k) => `<li class="${(q.bonnes || []).includes(k) ? "juste" : ""}">${esc(r)}</li>`).join("")}</ol>
          ${bonnes ? `<p><b>Réponse${(q.bonnes || []).length > 1 ? "s" : ""} : ${bonnes}</b></p>` : ""}${q.explication ? `<p class="petit-gris">${esc(q.explication)}</p>` : ""}</details>
        ${principaux.length ? principaux.map((m) => carteMessage(m) + reponses(m.id).map(carteMessage).join("")).join("")
          : `<div class="disc-vide">Personne n'a encore écrit sur cette question. Une réponse t'a surpris ? Demande, quelqu'un saura t'expliquer.</div>`}
      </div>
      ${zoneSaisie()}`;
    $("#disc-fermer", tiroir)?.addEventListener("click", () => document.getElementById("disc-fond")?.remove());
    $("#disc-sans-cible", tiroir)?.addEventListener("click", () => { reponseA = null; afficher(); });
    $("#disc-envoyer", tiroir)?.addEventListener("click", envoyer);
    $("#disc-texte", tiroir)?.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) envoyer(); });
    $("#disc-pseudo-ok", tiroir)?.addEventListener("click", choisirPseudo);
    tiroir.querySelectorAll("[data-a]").forEach((b) => b.addEventListener("click", () => action(b.dataset.a, Number(b.closest(".disc-msg").dataset.id))));
  }

  async function envoyer() {
    const champ = $("#disc-texte", tiroir), bouton = $("#disc-envoyer", tiroir);
    const texte = champ.value.trim();
    if (texte.length < 2) return champ.focus();
    bouton.disabled = true;
    const { error } = await sb.rpc("poster_message", { p_question: q.id, p_texte: texte, p_parent: reponseA });
    if (error) { bouton.disabled = false; return toast(error.message === "pseudo_requis" ? "Choisis d'abord un pseudo." : error.message || "Envoi impossible."); }
    reponseA = null;
    await charger(); afficher();
    tiroir.querySelector(".disc-corps").scrollTop = 1e6;
  }

  async function choisirPseudo() {
    const v = $("#disc-pseudo", tiroir).value.trim();
    const aide = $("#disc-pseudo-aide", tiroir);
    if (!/^[A-Za-z0-9_.\-À-ÿ]{3,20}$/.test(v)) { aide.textContent = "3 à 20 caractères : lettres, chiffres, _ . -"; aide.className = "aide-pseudo ko"; return; }
    const { data: libre } = await sb.rpc("pseudo_disponible", { p_pseudo: v });
    if (libre === false) { aide.textContent = "Ce pseudo est déjà pris."; aide.className = "aide-pseudo ko"; return; }
    const { error } = await sb.from("profils").update({ pseudo: v }).eq("id", etat.session.user.id);
    if (error) { aide.textContent = error.code === "23505" ? "Ce pseudo est déjà pris." : "Enregistrement impossible."; aide.className = "aide-pseudo ko"; return; }
    etat.profil.pseudo = v;
    toast("Pseudo enregistré ✓");
    afficher();
  }

  async function action(a, id) {
    const m = messages.find((x) => x.id === id);
    if (a === "repondre") { reponseA = id; afficher(); $("#disc-texte", tiroir)?.focus(); return; }
    if (a === "modifier") { edition = id; afficher(); return; }
    if (a === "annuler") { edition = null; afficher(); return; }
    if (a === "enregistrer") {
      const { error } = await sb.rpc("modifier_message", { p_id: id, p_texte: $("#disc-edit", tiroir).value });
      if (error) return toast(error.message || "Modification impossible.");
      edition = null; await charger(); afficher(); return;
    }
    if (a === "supprimer") {
      if (!confirm(m?.parent ? "Supprimer ta réponse ?" : "Supprimer ton message et les réponses qu'il a reçues ?")) return;
      await sb.rpc("supprimer_message", { p_id: id }); await charger(); afficher(); return;
    }
    if (a === "voter") {
      const { data } = await sb.rpc("voter_message", { p_id: id });
      if (m) { m.j_aime = !m.j_aime; m.votes = data ?? m.votes; }
      afficher(); return;
    }
    if (a === "signaler") {
      const raison = prompt("Pourquoi signales-tu ce message ? (insulte, erreur grave, hors sujet…)");
      if (raison === null) return;
      await sb.rpc("signaler_message", { p_id: id, p_raison: raison.slice(0, 200) });
      toast("Merci, le message a été signalé.");
      return;
    }
    if (a === "masquer") {
      if (!confirm("Supprimer ce message ? Il disparaît pour tout le monde. Tu peux le rétablir depuis la file de modération.")) return;
      await sb.rpc("moderer_message", { p_id: id, p_masquer: true });
      toast("Message supprimé.");
      await charger(); afficher();
    }
  }

  tiroir.innerHTML = `<div class="vide">Chargement de la discussion…</div>`;
  try { await charger(); afficher(); }
  catch { tiroir.innerHTML = `<div class="disc-entete"><button class="bouton discret" id="disc-fermer">✕</button><b>Discussion</b></div><div class="carte vide">Discussion indisponible${horsLigne.actif ? " hors ligne" : " pour l'instant"}.</div>`; $("#disc-fermer", tiroir)?.addEventListener("click", () => document.getElementById("disc-fond")?.remove()); }
}

/* Page dédiée (#/discussion/123) : ouverte depuis une notification ou la modération */
async function vueDiscussion(zone, route) {
  const id = Number(route[0]);
  zone.innerHTML = `<div class="vide">Chargement…</div>`;
  const { data: q } = await sb.from("questions_cours").select(COLONNES_Q).eq("id", id).maybeSingle();
  if (!q) { zone.innerHTML = `<a class="retour" href="#/accueil">‹ Accueil</a><div class="carte vide">Question introuvable.</div>`; return; }
  zone.innerHTML = `<div class="disc-page"></div>`;
  ouvrirDiscussion(q, { pleinePage: $(".disc-page", zone) });
}

/* Modération (tableau de bord éditeur) */
async function remplirModeration() {
  const boite = $("#ad-moderation");
  if (!boite) return;
  const { data } = await sb.rpc("messages_a_moderer");
  const liste = data || [];
  boite.innerHTML = liste.length ? liste.map((m) => `<div class="ad-erreur" data-m="${m.id}">
      <b>${esc(m.texte)}</b>
      <p class="petit-gris">par ${esc(m.nom)} · ${m.signalements} signalement${m.signalements > 1 ? "s" : ""}${m.raisons?.length ? " : « " + m.raisons.map(esc).join(" », « ") + " »" : ""} · ${m.masque ? "masqué automatiquement" : "visible"}</p>
      <p class="petit-gris">Question : ${esc(String(m.enonce).slice(0, 120))}</p>
      <div class="nt-actions"><a class="bouton petit secondaire" href="#/discussion/${m.question_id}">Voir la discussion</a>
        <button class="bouton petit danger" data-mod="1">Masquer</button><button class="bouton petit secondaire" data-mod="0">Garder visible</button></div></div>`).join("")
    : '<p class="ad-vide">Aucun message signalé. 🎉</p>';
  boite.querySelectorAll("[data-mod]").forEach((b) => b.addEventListener("click", async () => {
    const carte = b.closest("[data-m]");
    await sb.rpc("moderer_message", { p_id: Number(carte.dataset.m), p_masquer: b.dataset.mod === "1" });
    carte.remove();
    toast("Décision enregistrée ✓");
  }));
}
