/* PharmaKix web — visite guidée de la première connexion (4 étapes, une seule fois par compte) */
"use strict";

const ETAPES_VISITE = [
  { onglet: "cours", titre: "Les QCM de ta fac", texte: "Tous tes cours, matière par matière, avec des QCM et QRM corrigés et expliqués. Commence par la matière que tu révises en ce moment." },
  { onglet: "revision", titre: "Tes révisions du jour", texte: "Tes erreurs et les questions à revoir reviennent ici au bon moment. Dix minutes par jour suffisent pour ne plus rien oublier." },
  { onglet: "quiz", titre: "Pour varier", texte: "Examens blancs chronométrés, duels contre tes amis, cas de comptoir, interactions et calculs de doses." },
  { cible: "#objectif", titre: "Ton objectif du jour", texte: "Choisis combien de questions tu veux faire par jour. Ton essai Premium de 30 jours a commencé : tout est ouvert." }
];

// Élément visible pour une étape (menu de gauche sur ordinateur, barre du bas sur téléphone)
function cibleVisite(etape) {
  const candidats = etape.onglet
    ? [...document.querySelectorAll(`.nav-lien[href="#/${etape.onglet}"], .barre-bas a[href="#/${etape.onglet}"]`)]
    : [...document.querySelectorAll(etape.cible)];
  return candidats.find((el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden") || null;
}

function lancerVisite(forcer = false) {
  if (window.PK_SANS_VISITE && !forcer) return;   // tests automatiques
  const cle = "pk_visite_" + etat.session?.user?.id;
  try { if (!forcer && localStorage.getItem(cle)) return; localStorage.setItem(cle, "1"); } catch { return; }
  if (document.querySelector(".visite")) return;
  let i = 0;
  const couche = document.createElement("div");
  couche.className = "visite";
  couche.innerHTML = `<div class="visite-trou"></div><div class="visite-bulle" role="dialog" aria-live="polite"></div>`;
  document.body.appendChild(couche);
  const trou = couche.querySelector(".visite-trou"), bulle = couche.querySelector(".visite-bulle");

  const fermer = () => { couche.remove(); removeEventListener("resize", placer); removeEventListener("keydown", clavier); };
  const clavier = (e) => { if (e.key === "Escape") fermer(); if (e.key === "ArrowRight" || e.key === "Enter") suivant(); };
  const suivant = () => { i++; if (i >= ETAPES_VISITE.length) fermer(); else placer(); };

  function placer() {
    const etape = ETAPES_VISITE[i];
    const el = cibleVisite(etape);
    if (!el) return suivant();
    el.scrollIntoView({ block: "nearest" });
    const r = el.getBoundingClientRect(), marge = 6;
    Object.assign(trou.style, { left: r.left - marge + "px", top: r.top - marge + "px", width: r.width + 2 * marge + "px", height: r.height + 2 * marge + "px" });
    bulle.innerHTML = `<span class="visite-num">${i + 1} / ${ETAPES_VISITE.length}</span>
      <b>${etape.titre}</b><p>${etape.texte}</p>
      <div class="visite-actions"><button class="lien-discret" id="visite-passer">Passer</button>
        <button class="bouton petit" id="visite-suivant">${i === ETAPES_VISITE.length - 1 ? "C'est parti" : "Suivant"}</button></div>`;
    // Bulle à côté de l'élément : à droite (menu), au-dessus (barre du bas) ou en dessous
    const L = 300, H = bulle.offsetHeight || 170, vw = innerWidth, vh = innerHeight;
    let x, y;
    if (r.right + L + 24 < vw && r.width < 300) { x = r.right + 18; y = Math.min(Math.max(12, r.top - 10), vh - H - 12); }
    else if (r.top > vh / 2) { x = Math.min(Math.max(12, r.left + r.width / 2 - L / 2), vw - L - 12); y = r.top - H - 16; }
    else { x = Math.min(Math.max(12, r.left + r.width / 2 - L / 2), vw - L - 12); y = r.bottom + 16; }
    Object.assign(bulle.style, { left: x + "px", top: Math.max(12, y) + "px", width: Math.min(L, vw - 24) + "px" });
    bulle.querySelector("#visite-suivant").onclick = suivant;
    bulle.querySelector("#visite-passer").onclick = fermer;
    bulle.querySelector("#visite-suivant").focus();
  }
  addEventListener("resize", placer);
  addEventListener("keydown", clavier);
  couche.addEventListener("click", (e) => { if (e.target === couche) suivant(); });
  requestAnimationFrame(placer);
}
