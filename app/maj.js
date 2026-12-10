/* PharmaKix — détection d'une nouvelle version mise en ligne.
   Un onglet resté ouvert garde en mémoire l'ancien code : si une correction part en ligne,
   elle ne s'applique qu'au prochain chargement. Ce fichier prévient l'étudiant et lui propose
   de recharger, en une touche, sans jamais recharger dans son dos (il pourrait être en plein QCM).

   Deux détections, indépendantes l'une de l'autre :
   - le service worker signale une nouvelle version de la coquille ;
   - version.json (jamais mis en cache) ne correspond plus à la version chargée.
   PK_VERSION et version.json sont mis à jour ensemble par outils/avant-mise-en-ligne.py. */
"use strict";

const PK_VERSION = "36";

let majSignalee = false;

function proposerRechargement() {
  if (majSignalee) return;
  majSignalee = true;
  const b = document.createElement("div");
  b.id = "maj-bandeau";
  b.setAttribute("role", "status");
  b.innerHTML = `<span><b>Nouvelle version disponible</b><small>Recharge pour l'utiliser.</small></span>
    <button type="button" class="bouton petit" id="maj-recharger">Recharger</button>
    <button type="button" class="maj-fermer" id="maj-plus-tard" aria-label="Plus tard">×</button>`;
  document.body.appendChild(b);
  requestAnimationFrame(() => b.classList.add("visible"));
  b.querySelector("#maj-recharger").onclick = () => location.reload();
  b.querySelector("#maj-plus-tard").onclick = () => { b.remove(); majSignalee = false; };   // réapparaîtra au prochain contrôle
}

/* ------------------------------------------------- 1. le service worker a trouvé mieux */
function surveillerServiceWorker(reg) {
  const guetter = (sw) => sw && sw.addEventListener("statechange", () => {
    if (sw.state === "installed" && navigator.serviceWorker.controller) proposerRechargement();
  });
  if (reg.waiting && navigator.serviceWorker.controller) proposerRechargement();
  guetter(reg.installing);
  reg.addEventListener("updatefound", () => guetter(reg.installing));

  const controler = () => { if (!document.hidden) reg.update().catch(() => {}); };
  setInterval(controler, 15 * 60 * 1000);
  document.addEventListener("visibilitychange", controler);
}

/* ------------------------------------------------- 2. version.json, à l'abri du cache */
async function comparerVersion() {
  if (document.hidden || majSignalee) return;
  try {
    const r = await fetch("version.json?" + Date.now(), { cache: "no-store" });
    if (!r.ok) return;
    const { version } = await r.json();
    if (version && String(version) !== PK_VERSION) proposerRechargement();
  } catch { /* hors ligne : rien à signaler */ }
}

if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.ready.then(surveillerServiceWorker).catch(() => {});   // attend l'enregistrement fait par installer.js
}
if (location.protocol === "https:") {
  setInterval(comparerVersion, 15 * 60 * 1000);
  document.addEventListener("visibilitychange", comparerVersion);
  setTimeout(comparerVersion, 60 * 1000);
}
