/* PharmaKix web — installation sur l'écran d'accueil (site installable) */
"use strict";

if ("serviceWorker" in navigator && location.protocol === "https:") {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js", { scope: "./" }).catch(() => {}));
}

let invitationInstall = null;   // Android / Chrome : invitation native gardée pour plus tard
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); invitationInstall = e; remplirInstallation(); });
window.addEventListener("appinstalled", () => { invitationInstall = null; mesurer("partage", { installation: true }); $("#installer")?.replaceChildren(); });

const estInstalle = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const estIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const estMobile = () => estIOS() || /Android|Mobi/i.test(navigator.userAgent);

// Encart sur l'accueil : seulement sur téléphone, pas déjà installé, pas refusé dans les 14 derniers jours
function remplirInstallation() {
  const boite = $("#installer");
  if (!boite) return;
  let refuse = 0;
  try { refuse = Number(localStorage.getItem("pk_install_refus") || 0); } catch { /* rien */ }
  if (estInstalle() || !estMobile() || Date.now() - refuse < 14 * 864e5) { boite.innerHTML = ""; return; }
  boite.innerHTML = `<div class="carte installer">
    <img src="../icones/icone-192.png" alt="" width="44" height="44">
    <span class="txt"><b>Installe PharmaKix</b><small>En plein écran, comme une appli. Sans App Store.</small></span>
    <button class="bouton petit" id="installer-ok">Installer</button>
    <button class="installer-fermer" id="installer-non" aria-label="Plus tard">×</button></div>`;
  $("#installer-non").onclick = () => { try { localStorage.setItem("pk_install_refus", String(Date.now())); } catch { /* rien */ } boite.innerHTML = ""; };
  $("#installer-ok").onclick = async () => {
    if (invitationInstall) {
      invitationInstall.prompt();
      const { outcome } = await invitationInstall.userChoice;
      invitationInstall = null;
      if (outcome === "accepted") boite.innerHTML = "";
      return;
    }
    aideInstallation();
  };
}

// Pas d'invitation automatique (iPhone, Firefox…) : les gestes à faire
function aideInstallation() {
  const ios = estIOS();
  const fond = document.createElement("div");
  fond.className = "fenetre-fond";
  fond.innerHTML = `<div class="fenetre installer-aide">
    <h3>Ajouter PharmaKix à l'écran d'accueil</h3>
    ${ios ? `<ol>
        <li>Touche le bouton <b>Partager</b> <svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5M5 12v8h14v-8"/></svg> en bas de Safari${/CriOS|FxiOS/.test(navigator.userAgent) ? " (ou en haut à droite)" : ""}.</li>
        <li>Fais défiler et choisis <b>Sur l'écran d'accueil</b>.</li>
        <li>Touche <b>Ajouter</b> : l'icône PharmaKix apparaît avec tes applis.</li></ol>
        ${/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent) ? '<p class="petit-gris">Si tu ne vois pas l\'option, ouvre pharmakix.fr/app dans Safari.</p>' : ""}`
      : `<ol>
        <li>Ouvre le menu du navigateur <b>⋮</b> (en haut à droite).</li>
        <li>Choisis <b>Installer l'application</b> ou <b>Ajouter à l'écran d'accueil</b>.</li>
        <li>Confirme : l'icône PharmaKix apparaît avec tes applis.</li></ol>`}
    <button class="bouton" id="aide-ok">J'ai compris</button></div>`;
  document.body.appendChild(fond);
  fond.addEventListener("click", (e) => { if (e.target === fond || e.target.id === "aide-ok") fond.remove(); });
}
