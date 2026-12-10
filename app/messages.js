/* PharmaKix web — messages privés entre amis.
   Rien n'est décidé ici : toutes les règles (amitié, blocage, Premium, limite de 200 par jour)
   sont portées par les fonctions Supabase. L'interface ne fait que les refléter, et une
   carte de question se referme d'elle-même si l'ami n'a plus accès au contenu. */
"use strict";

const COULEUR_MSG = "#5856D6";
const MOTIFS_SIGNALEMENT = ["Contenu insultant", "Contenu déplacé ou choquant", "Publicité ou arnaque", "Harcèlement", "Autre"];

/* ------------------------------------------------------------------ Non-lus */
async function chargerNonLus() {
  if (horsLigne.actif) return;
  const { data } = await sb.rpc("messages_non_lus");
  etat.nonLus = Number(data || 0);
}
function majPastilleMessages() {
  document.querySelectorAll('a[href="#/messages"]').forEach((a) => {
    a.querySelector(".pastille")?.remove();
    if (etat.nonLus > 0) a.insertAdjacentHTML("beforeend", `<span class="pastille">${etat.nonLus > 9 ? "9+" : etat.nonLus}</span>`);
  });
}

/* ------------------------------------------------------------------ Outils d'affichage */
const initialeMsg = (nom) => (String(nom || "?").trim()[0] || "?").toUpperCase();

function heureMessage(iso) {
  const d = new Date(iso), maintenant = new Date();
  const jour = (x) => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
  const hm = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  if (jour(d) === jour(maintenant)) return hm;
  const hier = new Date(maintenant); hier.setDate(hier.getDate() - 1);
  if (jour(d) === jour(hier)) return `hier ${hm}`;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) + ` ${hm}`;
}
function depuisQuand(iso) {
  const min = Math.round((Date.now() - new Date(iso)) / 60000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  if (min < 24 * 60) return `il y a ${Math.round(min / 60)} h`;
  const j = Math.round(min / (60 * 24));
  return j < 7 ? `il y a ${j} j` : new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

/* ------------------------------------------------------------------ Liste des conversations */
async function vueMessages(zone, route) {
  if (route[0] === "bloques") return vueBloques(zone);
  if (route[0]) return vueFilMessages(zone, route[0]);
  zone.innerHTML = `${entete("Messages", "Mes discussions", "Tu écris aux amis que tu as ajoutés, et à eux seuls.", COULEUR_MSG)}<div id="ms"><div class="vide">Chargement…</div></div>`;
  if (horsLigne.actif) { $("#ms").innerHTML = '<div class="carte vide">Les messages demandent une connexion.</div>'; return; }
  const [conv, amis] = await Promise.all([sb.rpc("mes_conversations"), sb.rpc("amis_pour_partage")]);
  const liste = conv.data || [], tousAmis = amis.data || [];
  etat.nonLus = liste.reduce((n, c) => n + Number(c.non_lus || 0), 0);
  majPastilleMessages();
  // Les amis avec qui aucune conversation n'est encore ouverte
  const dejaVus = new Set(liste.map((c) => c.ami));
  const nouveaux = tousAmis.filter((a) => !dejaVus.has(a.user_id));

  $("#ms").innerHTML = `
    ${liste.length ? `<div class="carte sans-pad msg-liste">${liste.map((c) => `<a class="msg-ligne ${c.non_lus ? "non-lue" : ""}" href="#/messages/${c.ami}">
      <span class="avatar-ami" style="background:${COULEUR_MSG}">${esc(initialeMsg(c.nom))}</span>
      <span class="msg-ligne-texte">
        <span class="msg-ligne-haut"><b>${esc(c.nom)}</b>${c.moderateur ? ' <span class="badge-moderateur" title="Modérateur" aria-label="Modérateur">⚔️</span>' : ""}<span class="msg-heure">${esc(depuisQuand(c.dernier_le))}</span></span>
        <span class="msg-apercu">${c.de_moi ? '<span class="msg-de-moi">Toi :</span> ' : ""}${c.partage ? "📎 " : ""}${esc(c.apercu || "")}</span>
      </span>
      ${c.non_lus ? `<span class="pastille">${c.non_lus > 9 ? "9+" : c.non_lus}</span>` : ""}</a>`).join("")}</div>`
      : `<div class="carte vide">Pas encore de message. ${tousAmis.length ? "Choisis un ami ci-dessous pour commencer." : "Ajoute d'abord un ami depuis Quiz › Mes amis."}</div>`}
    ${nouveaux.length ? `${titreSection("Écrire à un ami", "✍️", COULEUR_MSG)}<div class="carte sans-pad msg-liste">${nouveaux.map((a) => `<a class="msg-ligne" href="#/messages/${a.user_id}">
      <span class="avatar-ami">${esc(initialeMsg(a.nom))}</span>
      <span class="msg-ligne-texte"><span class="msg-ligne-haut"><b>${esc(a.nom)}</b></span>
      <span class="msg-apercu">${a.annee ? esc(a.annee) : "Commencer la discussion"}</span></span></a>`).join("")}</div>` : ""}
    ${!tousAmis.length ? '<div class="carte" style="margin-top:14px"><h3>Comment ça marche</h3><p class="gris">Les messages ne circulent qu\'entre amis. Échange ton code ami, puis reviens ici.</p><a class="bouton" href="#/quiz/amis" style="background:' + COULEUR_MSG + '">Ajouter un ami</a></div>' : ""}
    <p class="petit-gris" style="margin-top:14px">Un message signalé peut être lu par un modérateur de PharmaKix. <a href="#/messages/bloques">Personnes bloquées</a></p>`;
}

/* ------------------------------------------------------------------ Le fil */
async function vueFilMessages(zone, amiId) {
  zone.innerHTML = `<a class="retour" href="#/messages">‹ Messages</a><div class="vide">Chargement…</div>`;
  if (horsLigne.actif) { zone.innerHTML = `<a class="retour" href="#/messages">‹ Messages</a><div class="carte vide">Les messages demandent une connexion.</div>`; return; }
  const { data, error } = await sb.rpc("conversation_avec", { p_ami: amiId, p_limite: 200 });
  if (error || !data) {
    zone.innerHTML = `<a class="retour" href="#/messages">‹ Messages</a><div class="carte vide">Cette conversation n'est pas accessible. Vous n'êtes peut-être plus amis.</div>`;
    return;
  }
  const d = data;
  zone.innerHTML = `<a class="retour" href="#/messages">‹ Messages</a>
    <div class="msg-tete">
      <span class="avatar-ami" style="background:${COULEUR_MSG}">${esc(initialeMsg(d.nom))}</span>
      <div class="msg-tete-nom"><b>${esc(d.nom)}</b>${d.moderateur ? ' <span class="badge-moderateur" title="Modérateur" aria-label="Modérateur">⚔️</span>' : ""}
        <small>${[d.annee, d.faculte].filter(Boolean).map(esc).join(" · ") || "Ami"}${d.premium ? "" : " · sans accès Premium"}</small></div>
      <button class="msg-menu-bouton" id="msg-menu" type="button" aria-haspopup="true" aria-expanded="false" title="Plus d'options" aria-label="Plus d'options">⋯</button>
    </div>
    <div class="msg-fil" id="msg-fil">${d.messages.length ? d.messages.map((m) => htmlMessage(m, d.nom)).join("") : '<p class="vide">Écris le premier message.</p>'}</div>
    <form class="msg-saisie" id="msg-form" autocomplete="off">
      <textarea id="msg-texte" rows="1" maxlength="2000" placeholder="Écrire à ${esc(d.nom)}…"></textarea>
      <button class="bouton petit" type="submit" style="background:${COULEUR_MSG}" aria-label="Envoyer">Envoyer</button>
    </form>
    <p class="petit-gris">Un message signalé peut être lu par un modérateur. Bloquer ${esc(d.nom)} met fin à votre amitié.</p>`;

  const fil = $("#msg-fil");
  fil.scrollTop = fil.scrollHeight;
  sb.rpc("marquer_conversation_lue", { p_ami: amiId }).then(() => { chargerNonLus().then(majPastilleMessages); });
  brancherMessages(zone, amiId, d.nom);

  const champ = $("#msg-texte");
  // scrollHeight ignore les bordures : sans elles, la dernière ligne est rognée.
  const hauteurChamp = () => {
    champ.style.height = "auto";
    const bordures = champ.offsetHeight - champ.clientHeight;
    champ.style.height = Math.min(champ.scrollHeight + bordures, 140) + "px";
  };
  champ.addEventListener("input", hauteurChamp);
  champ.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#msg-form").requestSubmit(); } });
  $("#msg-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const texte = champ.value.trim();
    if (!texte) return;
    const bouton = $("#msg-form button");
    bouton.disabled = true;
    const { error: err } = await sb.rpc("envoyer_message", { p_ami: amiId, p_texte: texte, p_partage: null });
    bouton.disabled = false;
    if (err) { toast(messageErreurEnvoi(err.message)); return; }
    champ.value = ""; hauteurChamp();
    await vueFilMessages(zone, amiId);
  });
  // Bloquer casse l'amitié : le geste est rangé derrière un menu pour ne pas être fait par mégarde.
  $("#msg-menu").addEventListener("click", (e) => {
    e.stopPropagation();
    document.querySelector(".msg-menu")?.remove();
    const menu = document.createElement("div");
    menu.className = "msg-menu";
    menu.innerHTML = `<button type="button" id="msg-bloquer">Bloquer ${esc(d.nom)}</button>`;
    $("#msg-menu").after(menu);
    $("#msg-menu").setAttribute("aria-expanded", "true");
    menu.querySelector("#msg-bloquer").onclick = () => { menu.remove(); confirmerBlocage(amiId, d.nom); };
    setTimeout(() => document.addEventListener("click", function fermer() {
      menu.remove(); $("#msg-menu")?.setAttribute("aria-expanded", "false");
      document.removeEventListener("click", fermer);
    }, { once: true }), 0);
  });
}

function messageErreurEnvoi(m) {
  const t = String(m || "");
  if (t.includes("Premium")) return "Ton ami n'a pas accès à ce contenu Premium.";
  if (t.includes("Limite")) return "Tu as atteint la limite de 200 messages par jour.";
  if (t.includes("amis")) return "Vous n'êtes plus amis.";
  if (t.includes("impossible")) return "Cette conversation n'est plus possible.";
  if (t.includes("trop long")) return "Message trop long.";
  return "Envoi impossible, réessaie.";
}

function htmlMessage(m, nomAmi) {
  if (m.supprime) return `<div class="msg-bulle ${m.moi ? "moi" : ""} msg-supprime"><i>Message supprimé par un modérateur</i></div>`;
  const corps = [
    m.partage ? htmlCartePartage(m.partage) : "",
    m.texte ? `<span class="msg-texte">${esc(m.texte)}</span>` : ""
  ].join("");
  return `<div class="msg-bulle ${m.moi ? "moi" : ""}" data-msg="${m.id}">
    ${corps}
    <span class="msg-pied"><span class="msg-heure">${esc(heureMessage(m.cree_le))}</span>
    ${m.moi ? "" : m.signale ? '<span class="msg-signale">signalé</span>' : `<button class="msg-signaler" type="button" data-signaler="${m.id}" title="Signaler ce message" aria-label="Signaler ce message">⚑</button>`}</span></div>`;
}

/* Carte d'une question partagée. Le serveur a déjà remplacé le contenu par un verrou
   si le lecteur n'y a plus droit : ici on ne fait que le dessiner. */
function htmlCartePartage(p) {
  if (p.verrou) return `<a class="msg-carte msg-carte-verrou" href="#/premium"><span class="msg-carte-icone">🔒</span>
    <span><b>Contenu Premium</b><small>Tu n'as pas accès à cette question. Découvrir Premium ›</small></span></a>`;
  if (p.type === "qcm") return `<button class="msg-carte" type="button" data-qcm="${Number(p.question_id)}"><span class="msg-carte-icone">🎯</span>
    <span><b>${esc(p.titre || "Une question de QCM")}</b><small>${esc(p.cours || "Ouvrir la question")} ›</small></span></button>`;
  if (p.type === "annale") {
    const lien = p.ue ? `#/cours/${encodeURIComponent(p.ue)}/annales/${encodeURIComponent(p.session)}` : "#/annales";
    return `<a class="msg-carte" href="${lien}"><span class="msg-carte-icone">📄</span>
      <span><b>${esc([p.num, p.titre].filter(Boolean).join(" · ") || "Une annale")}</b><small>${esc(p.matiere || "Ouvrir l'annale")} ›</small></span></a>`;
  }
  return "";
}

function brancherMessages(zone, amiId, nomAmi) {
  zone.querySelectorAll("[data-signaler]").forEach((b) => b.addEventListener("click", () => signalerMessagePrive(b.dataset.signaler)));
  zone.querySelectorAll("[data-qcm]").forEach((b) => b.addEventListener("click", async () => {
    b.disabled = true;
    const { data } = await sb.from("questions_cours").select(COLONNES_Q).eq("id", Number(b.dataset.qcm)).maybeSingle();
    b.disabled = false;
    if (!data) { toast("Cette question n'est plus disponible."); return; }
    lancerSerie({ titre: "Question partagée", questions: [data], couleur: COULEUR_MSG, melanger: false, fin: () => {} });
  }));
}

/* ------------------------------------------------------------------ Signaler, bloquer */
function signalerMessagePrive(id) {
  const fond = document.createElement("div");
  fond.className = "fenetre-fond";
  fond.innerHTML = `<div class="fenetre"><h3>Signaler ce message</h3>
    <p class="gris" style="margin-top:0">Un modérateur de PharmaKix lira ce message et les quelques messages autour, pour comprendre le contexte.</p>
    <div class="liste-choix" style="--c:${COULEUR_MSG}">${MOTIFS_SIGNALEMENT.map((m) => `<button type="button" data-motif="${esc(m)}">${esc(m)}</button>`).join("")}</div>
    <div class="actions-serie"><button class="bouton secondaire" type="button" id="sg-non">Annuler</button></div></div>`;
  document.body.appendChild(fond);
  fond.querySelector("#sg-non").onclick = () => fond.remove();
  fond.addEventListener("click", (e) => { if (e.target === fond) fond.remove(); });
  fond.querySelectorAll("[data-motif]").forEach((b) => b.addEventListener("click", async () => {
    fond.remove();
    const { error } = await sb.rpc("signaler_message_prive", { p_id: Number(id), p_motif: b.dataset.motif });
    toast(error ? "Signalement impossible, réessaie." : "Message signalé. Merci.");
    if (!error) rendre();
  }));
}

function confirmerBlocage(amiId, nom) {
  const fond = document.createElement("div");
  fond.className = "fenetre-fond";
  fond.innerHTML = `<div class="fenetre"><h3>Bloquer ${esc(nom)} ?</h3>
    <p class="gris">Vous ne serez plus amis et vous ne pourrez plus vous écrire. ${esc(nom)} ne sera pas prévenu.
    La discussion disparaît des deux côtés ; tu pourras débloquer plus tard, mais il faudra vous rajouter pour reprendre.</p>
    <div class="actions-serie"><button class="bouton secondaire" type="button" id="bl-non">Annuler</button>
      <button class="bouton" type="button" id="bl-oui" style="background:#FF3B30">Bloquer</button></div></div>`;
  document.body.appendChild(fond);
  fond.querySelector("#bl-non").onclick = () => fond.remove();
  fond.addEventListener("click", (e) => { if (e.target === fond) fond.remove(); });
  fond.querySelector("#bl-oui").onclick = async () => {
    const { error } = await sb.rpc("bloquer", { p_personne: amiId });
    fond.remove();
    if (error) { toast("Blocage impossible, réessaie."); return; }
    toast(`${nom} est bloqué.`);
    location.hash = "#/messages";
  };
}

async function vueBloques(zone) {
  zone.innerHTML = `<a class="retour" href="#/messages">‹ Messages</a>${entete("Messages", "Personnes bloquées", "Tant qu'une personne est bloquée, aucun message ne passe dans les deux sens.", COULEUR_MSG)}<div id="bq"><div class="vide">Chargement…</div></div>`;
  const { data } = await sb.rpc("mes_blocages");
  const liste = data || [];
  $("#bq").innerHTML = liste.length
    ? `<div class="carte sans-pad msg-liste">${liste.map((b) => `<div class="msg-ligne">
        <span class="avatar-ami">${esc(initialeMsg(b.nom))}</span>
        <span class="msg-ligne-texte"><span class="msg-ligne-haut"><b>${esc(b.nom)}</b></span>
        <span class="msg-apercu">Bloqué ${esc(depuisQuand(b.cree_le))}</span></span>
        <button class="bouton petit secondaire" type="button" data-debloquer="${b.user_id}">Débloquer</button></div>`).join("")}</div>
      <p class="petit-gris">Débloquer ne vous rend pas amis : il faudra vous rajouter avec vos codes amis.</p>`
    : '<div class="carte vide">Tu n\'as bloqué personne.</div>';
  zone.querySelectorAll("[data-debloquer]").forEach((b) => b.addEventListener("click", async () => {
    b.disabled = true;
    const { error } = await sb.rpc("debloquer", { p_personne: b.dataset.debloquer });
    if (error) { b.disabled = false; toast("Impossible, réessaie."); return; }
    toast("Personne débloquée.");
    rendre();
  }));
}

/* ------------------------------------------------------------------ Partager une question */
// La flèche posée sous une correction : QCM comme annale.
function flechePartage(partage, libelle = "Envoyer à un ami") {
  if (!partage) return "";
  return `<button class="msg-fleche" type="button" data-partage="${esc(JSON.stringify(partage))}" title="${esc(libelle)}" aria-label="${esc(libelle)}">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l16-8-6 16-3-6z"/></svg><span>Envoyer</span></button>`;
}
function brancherFleches(racine) {
  (racine || document).querySelectorAll("[data-partage]").forEach((b) => {
    if (b.dataset.branche) return;
    b.dataset.branche = "1";
    b.addEventListener("click", () => { try { choisirAmiPourPartage(JSON.parse(b.dataset.partage)); } catch { toast("Partage impossible."); } });
  });
}

async function choisirAmiPourPartage(partage) {
  if (horsLigne.actif) { toast("Le partage demande une connexion."); return; }
  const { data, error } = await sb.rpc("amis_pour_partage", { p_partage: partage });
  if (error) { toast("Partage impossible, réessaie."); return; }
  const amis = data || [];
  if (!amis.length) { toast("Ajoute d'abord un ami pour lui envoyer une question."); location.hash = "#/quiz/amis"; return; }
  const bloques = amis.filter((a) => !a.peut_recevoir).length;
  const fond = document.createElement("div");
  fond.className = "fenetre-fond";
  fond.innerHTML = `<div class="fenetre"><h3>Envoyer à…</h3>
    <div class="liste-choix msg-choix" style="--c:${COULEUR_MSG}">${amis.map((a) => `<button type="button" data-a="${a.user_id}" ${a.peut_recevoir ? "" : "disabled"}>
      <span class="avatar-ami">${esc(initialeMsg(a.nom))}</span><span class="msg-choix-nom">${esc(a.nom)}${a.peut_recevoir ? "" : '<small>sans accès Premium</small>'}</span>
      ${a.peut_recevoir ? "" : '<span class="msg-choix-cadenas" aria-hidden="true">🔒</span>'}</button>`).join("")}</div>
    ${bloques ? `<p class="petit-gris">Ce contenu est réservé à Premium : ${bloques === 1 ? "un ami ne peut pas" : `${bloques} amis ne peuvent pas`} le recevoir.</p>` : ""}
    <label class="msg-mot"><span>Ajouter un mot (facultatif)</span><textarea id="pa-mot" rows="2" maxlength="500" placeholder="Regarde celle-là…"></textarea></label>
    <div class="actions-serie"><button class="bouton secondaire" type="button" id="pa-non">Annuler</button></div></div>`;
  document.body.appendChild(fond);
  fond.querySelector("#pa-non").onclick = () => fond.remove();
  fond.addEventListener("click", (e) => { if (e.target === fond) fond.remove(); });
  fond.querySelectorAll("[data-a]").forEach((b) => b.addEventListener("click", async () => {
    const ami = amis.find((a) => a.user_id === b.dataset.a);
    const mot = fond.querySelector("#pa-mot").value.trim() || null;
    fond.querySelectorAll("[data-a]").forEach((x) => (x.disabled = true));
    const { error: err } = await sb.rpc("envoyer_message", { p_ami: b.dataset.a, p_texte: mot, p_partage: partage });
    fond.remove();
    if (err) { toast(messageErreurEnvoi(err.message)); return; }
    toast(`Envoyé à ${ami?.nom || "ton ami"} ✓`);
  }));
}

/* ------------------------------------------------------------------ Modération (tableau de bord) */
// Un modérateur ne voit que les messages signalés, avec les messages autour pour comprendre.
async function remplirModerationPrivee() {
  const boite = $("#ad-moderation-privee");
  if (!boite) return;
  const { data } = await sb.rpc("messages_prives_a_moderer");
  if (!Array.isArray(data)) { boite.innerHTML = '<p class="ad-vide">Accès réservé.</p>'; return; }
  boite.innerHTML = data.length ? data.map((s) => `<div class="ad-erreur" data-mp="${s.message_id}">
      <b>${esc(s.motif)}</b>
      <p class="petit-gris">écrit par ${esc(s.auteur)} · signalé par ${esc(s.signaleur)} ${esc(depuisQuand(s.cree_le))} · ${s.masque ? "déjà masqué" : "visible"}</p>
      <div class="mp-contexte">${(s.contexte || []).map((m) => `<div class="mp-ligne ${m.cible ? "cible" : ""}">
        <b>${esc(m.auteur)}</b> <span class="petit-gris">${esc(heureMessage(m.cree_le))}</span>
        <div>${m.texte ? esc(m.texte) : "<i>question partagée</i>"}</div></div>`).join("")}</div>
      <div class="nt-actions"><button class="bouton petit danger" data-modp="1">Supprimer le message</button>
        <button class="bouton petit secondaire" data-modp="0">Garder, classer le signalement</button></div></div>`).join("")
    : '<p class="ad-vide">Aucun message privé signalé. 🎉</p>';
  boite.querySelectorAll("[data-modp]").forEach((b) => b.addEventListener("click", async () => {
    const carte = b.closest("[data-mp]");
    const { error } = await sb.rpc("moderer_message_prive", { p_id: Number(carte.dataset.mp), p_masquer: b.dataset.modp === "1" });
    if (error) { toast("Impossible, réessaie."); return; }
    carte.remove();
    toast("Décision enregistrée ✓");
    if (!boite.querySelector("[data-mp]")) boite.innerHTML = '<p class="ad-vide">Aucun message privé signalé. 🎉</p>';
  }));
}
