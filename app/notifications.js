/* PharmaKix web — notifications sur le téléphone (rappel du jour, défis, amis, duels, ligue).
   Sur iPhone, elles ne fonctionnent qu'une fois PharmaKix ajouté à l'écran d'accueil (iOS 16.4 et plus). */
"use strict";

const pushPossible = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const pushBloqueIOS = () => estIOS() && !estInstalle();   // Safari sur iPhone : il faut d'abord installer l'appli

function cleVersOctets(b64) {
  const t = b64.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(t + "===".slice((t.length + 3) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
async function abonnementActuel() {
  if (!pushPossible()) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? reg.pushManager.getSubscription() : null;
}

async function activerNotifications() {
  if (!pushPossible()) { toast("Ton navigateur ne gère pas les notifications."); return false; }
  if (pushBloqueIOS()) { aideInstallation(); return false; }
  const permission = await Notification.requestPermission();
  if (permission !== "granted") { toast(permission === "denied" ? "Notifications refusées : réactive-les dans les réglages du téléphone." : "Notifications non activées."); return false; }
  try {
    const { data: cle, error } = await sb.rpc("cle_publique_push");
    if (error || !cle) throw new Error("clé");
    const reg = await navigator.serviceWorker.ready;
    let ab = await reg.pushManager.getSubscription();
    if (!ab) ab = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cleVersOctets(cle) });
    const j = ab.toJSON();
    const { error: e2 } = await sb.rpc("enregistrer_push", { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_appareil: estIOS() ? "iPhone" : estMobile() ? "Android" : "Ordinateur" });
    if (e2) throw e2;
    await sb.rpc("demander_push_test");
    mesurer("partage", { notifications: true });
    return true;
  } catch (e) {
    console.error(e);
    toast("Activation impossible pour l'instant. Réessaie plus tard.");
    return false;
  }
}
async function desactiverNotifications() {
  const ab = await abonnementActuel();
  if (ab) { await sb.rpc("retirer_push", { p_endpoint: ab.endpoint }); await ab.unsubscribe().catch(() => {}); }
}

/* ---------------------------------------------------------------- Réglages (Profil → Notifications) */
async function vueNotifications(zone) {
  const p = etat.profil;
  zone.innerHTML = `<a class="retour" href="#/profil">‹ Profil</a>${entete("Mon compte", "Notifications", "Un rappel par jour au plus, et les défis de tes amis.")}<div id="nt"><div class="vide">Chargement…</div></div>`;
  const ab = await abonnementActuel().catch(() => null);
  const actives = !!ab && Notification.permission === "granted";
  const boite = $("#nt");
  if (!boite) return;
  const heures = Array.from({ length: 16 }, (_, i) => i + 7);
  boite.innerHTML = `
    <div class="carte nt-etat ${actives ? "ok" : ""}">
      <b>${actives ? "✓ Notifications activées sur cet appareil" : "Notifications désactivées sur cet appareil"}</b>
      <p class="petit-gris">${!pushPossible() ? "Ton navigateur ne gère pas les notifications. Sur iPhone, utilise Safari et ajoute PharmaKix à l'écran d'accueil."
        : pushBloqueIOS() ? "Sur iPhone, ajoute d'abord PharmaKix à ton écran d'accueil (Partager → Sur l'écran d'accueil), puis ouvre-le depuis l'icône pour activer les notifications."
        : actives ? "Tu peux choisir ci-dessous ce que tu reçois." : "Active-les pour recevoir ton rappel de révision et les défis de tes amis."}</p>
      ${pushPossible() ? `<div class="nt-actions">${actives
        ? `<button class="bouton petit secondaire" id="nt-test">Envoyer un test</button><button class="bouton petit danger" id="nt-off">Désactiver</button>`
        : `<button class="bouton" id="nt-on">${pushBloqueIOS() ? "Voir comment installer" : "Activer les notifications"}</button>`}</div>` : ""}
    </div>
    <div class="carte formulaire" style="margin-top:14px">
      <label class="pm-consentement"><input type="checkbox" id="nt-rappel"${p.notif_rappel === false ? "" : " checked"}>
        <span><b>Rappel de révision</b><br>Seulement les jours où tu n'as pas encore révisé : questions à revoir, série en cours, place dans ta ligue.</span></label>
      <div class="champ"><label for="nt-heure">Heure du rappel</label>
        <select id="nt-heure">${heures.map((h) => `<option value="${h}" ${(p.notif_heure ?? 19) === h ? "selected" : ""}>${h} h</option>`).join("")}</select></div>
      <label class="pm-consentement"><input type="checkbox" id="nt-social"${p.notif_social === false ? "" : " checked"}>
        <span><b>Défis et amis</b><br>Un ami te lance un duel, joue ton duel, ou t'ajoute en ami.</span></label>
      <button class="bouton" id="nt-ok" style="max-width:260px">Enregistrer</button>
    </div>`;
  $("#nt-on")?.addEventListener("click", async (e) => { e.target.disabled = true; if (await activerNotifications()) { toast("Notifications activées ✓"); vueNotifications(zone); } else e.target.disabled = false; });
  $("#nt-off")?.addEventListener("click", async () => { await desactiverNotifications(); toast("Notifications désactivées"); vueNotifications(zone); });
  $("#nt-test")?.addEventListener("click", async () => { await sb.rpc("demander_push_test"); toast("Notification de test envoyée"); });
  $("#nt-ok").addEventListener("click", async () => {
    const maj = { notif_rappel: $("#nt-rappel").checked, notif_heure: Number($("#nt-heure").value), notif_social: $("#nt-social").checked };
    const { error } = await sb.from("profils").update(maj).eq("id", etat.session.user.id);
    if (error) return toast("Enregistrement impossible.");
    Object.assign(etat.profil, maj);
    toast("Réglages enregistrés ✓");
  });
}

/* ---------------------------------------------------------------- Invitation sur l'accueil (une fois les premières questions faites) */
async function remplirInvitationNotif() {
  const boite = $("#invit-notif");
  if (!boite) return;
  let refus = 0;
  try { refus = Number(localStorage.getItem("pk_notif_refus") || 0); } catch { /* rien */ }
  const deja = await abonnementActuel().catch(() => null);
  if (!pushPossible() || pushBloqueIOS() || deja || Notification.permission === "denied" || Object.keys(etat.suivis).length < 5 || Date.now() - refus < 10 * 864e5) { boite.innerHTML = ""; return; }
  boite.innerHTML = `<div class="carte installer">
    <span class="tuile-ic" style="--c:#FF9500">🔔</span>
    <span class="txt"><b>Un petit rappel le soir ?</b><small>Seulement si tu n'as pas révisé, et quand un ami te défie.</small></span>
    <button class="bouton petit" id="notif-ok">Activer</button>
    <button class="installer-fermer" id="notif-non" aria-label="Plus tard">×</button></div>`;
  $("#notif-non").onclick = () => { try { localStorage.setItem("pk_notif_refus", String(Date.now())); } catch { /* rien */ } boite.innerHTML = ""; };
  $("#notif-ok").onclick = async () => { if (await activerNotifications()) { boite.innerHTML = ""; toast("C'est noté : rappel à 19 h, modifiable dans ton profil."); } };
}
