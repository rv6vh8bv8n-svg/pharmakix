/* PharmaKix — détection d'une nouvelle version mise en ligne.
   Un onglet resté ouvert garde en mémoire l'ancien code : si une correction part en ligne,
   elle ne s'applique qu'au prochain chargement. Ce fichier prévient l'étudiant et lui propose
   de recharger, en une touche, sans jamais recharger dans son dos (il pourrait être en plein QCM).

   Deux détections, indépendantes l'une de l'autre :
   - le service worker signale une nouvelle version de la coquille ;
   - version.json (jamais mis en cache) ne correspond plus à la version chargée.
   PK_VERSION et version.json sont mis à jour ensemble par outils/avant-mise-en-ligne.py. */
"use strict";

const PK_VERSION = "67";

let majSignalee = false;

/* « Plus tard » doit vouloir dire plus tard. Sans mémoire, l'étudiant écartait le bandeau
   et le contrôle suivant — au retour sur l'onglet, donc tout de suite sur téléphone — le
   remettait aussitôt. On retient la version écartée : le bandeau ne reviendra que pour une
   version plus récente, ou au bout de six heures. */
const CLE_ECART = "pk-maj-ecartee";
const ECART_H = 6;

function ecartee(version) {
  try {
    const brut = localStorage.getItem(CLE_ECART);
    if (!brut) return false;
    const { v, le } = JSON.parse(brut);
    if (v !== version) return false;
    return Date.now() - le < ECART_H * 3600 * 1000;
  } catch { return false; }
}

function noterEcart(version) {
  try { localStorage.setItem(CLE_ECART, JSON.stringify({ v: version, le: Date.now() })); } catch { /* mode privé */ }
}

function proposerRechargement(version = "") {
  if (majSignalee || ecartee(version)) return;
  majSignalee = true;
  const b = document.createElement("div");
  b.id = "maj-bandeau";
  b.setAttribute("role", "status");
  b.innerHTML = `<span><b>Nouvelle version disponible</b><small>Recharge pour l'utiliser.</small></span>
    <button type="button" class="bouton petit" id="maj-recharger">Recharger</button>
    <button type="button" class="maj-fermer" id="maj-plus-tard" aria-label="Plus tard">×</button>`;
  document.body.appendChild(b);
  requestAnimationFrame(() => b.classList.add("visible"));
  b.querySelector("#maj-recharger").onclick = () => { try { localStorage.removeItem(CLE_ECART); } catch { /* rien */ } location.reload(); };
  b.querySelector("#maj-plus-tard").onclick = () => { b.remove(); majSignalee = false; noterEcart(version); };
}

/* ------------------------------------------------- 1. le service worker a trouvé mieux */
function surveillerServiceWorker(reg) {
  const guetter = (sw) => sw && sw.addEventListener("statechange", () => {
    if (sw.state === "installed" && navigator.serviceWorker.controller) proposerRechargement("sw");
  });
  if (reg.waiting && navigator.serviceWorker.controller) proposerRechargement("sw");
  guetter(reg.installing);
  reg.addEventListener("updatefound", () => guetter(reg.installing));

  // Un retour sur l'onglet ne doit pas relancer un contrôle à chaque fois : sur téléphone,
  // passer d'une application à l'autre en déclenche des dizaines par heure.
  let dernier = 0;
  const controler = () => {
    if (document.hidden || Date.now() - dernier < 10 * 60 * 1000) return;
    dernier = Date.now();
    reg.update().catch(() => {});
  };
  setInterval(controler, 15 * 60 * 1000);
  document.addEventListener("visibilitychange", controler);
}

/* ------------------------------------------------- 2. version.json, à l'abri du cache */
let dernierControle = 0;

async function comparerVersion() {
  if (document.hidden || majSignalee) return;
  if (Date.now() - dernierControle < 10 * 60 * 1000) return;   // même garde que pour le service worker
  dernierControle = Date.now();
  try {
    const r = await fetch("version.json?" + Date.now(), { cache: "no-store" });
    if (!r.ok) return;
    const { version } = await r.json();
    if (version && String(version) !== PK_VERSION) proposerRechargement(String(version));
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
