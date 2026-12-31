/* PharmaKix web — Premium : offre, paiement Stripe, confirmation */
"use strict";

const OFFRES = {
  semestre: { nom: "Semestre", prix: "24,99 €", centimes: 2499 },
  annee: { nom: "Année", prix: "39,99 €", centimes: 3999 }
};
const dateLongue = (d) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
// La fin stockée est exclue (1er janvier 00:00) : on affiche le dernier jour inclus
const dernierJour = (fin) => dateLongue(new Date(new Date(fin).getTime() - 1000));

// Message d'erreur lisible renvoyé par une fonction serveur
async function erreurFonction(error) {
  try { const j = await error.context.json(); return j.erreur || "Le paiement est indisponible pour le moment."; }
  catch { return "Le paiement est indisponible pour le moment. Vérifie ta connexion."; }
}

async function payer(bouton, formule = "semestre") {
  const accord = $("#pm-accord");
  if (!accord?.checked) {
    $(".pm-consentement")?.classList.add("a-cocher");
    accord?.focus();
    return toast("Coche la case au-dessus des offres pour continuer.");
  }
  mesurer("paiement_debute", { formule });
  if (bouton) { bouton.disabled = true; bouton.dataset.texte = bouton.innerHTML; bouton.innerHTML = "Ouverture du paiement sécurisé…"; }
  const { data, error } = await sb.functions.invoke("stripe-paiement", { body: { action: "payer", formule, renonciation_retractation: true } });
  if (error || !data?.url) {
    toast(error ? await erreurFonction(error) : "Le paiement est indisponible pour le moment.");
    if (bouton) { bouton.disabled = false; bouton.innerHTML = bouton.dataset.texte; }
    return;
  }
  location.href = data.url;
}

const AVANTAGES = [
  ["toque", "Tous les QCM de fac", "Chaque cours, de la 2e à la 6e année, en QCM et QRM corrigés."],
  ["document", "Les fiches de cours", "La synthèse de chaque cours en PDF, prête à imprimer."],
  ["boucle", "La révision espacée", "Tes erreurs et les questions à revoir reviennent au bon moment."],
  ["document", "Les annales corrigées", "Les sujets d'examen de ta fac, corrigés question par question."],
  ["gelule", "L'officine", "Interactions, doses, antidotes, phyto, vaccins, cas de comptoir."],
  ["epees", "Duels et classements", "Contre tes amis, ton groupe de TD et ta promo."]
];

async function vuePremium(zone, route, params) {
  if (route[0] === "merci") return vueMerci(zone, params);
  mesurer("premium_vu", { essai: !!joursEssai(), premium: !!etat.finAcces });
  const fin = etat.finAcces;
  zone.innerHTML = `
    ${params.get("annule") ? `<div class="bandeau-info">Paiement annulé. Aucun montant n'a été débité.</div>` : ""}
    <div class="entete-page"><div class="sur">Premium</div><h1>Tout PharmaKix, jusqu'aux partiels.</h1>
      <p>Un paiement unique, pour le semestre ou pour l'année. Rien ne se renouvelle tout seul.</p></div>
    ${fin ? `<div class="bandeau-info ok">Ton accès Premium est actif jusqu'au <b>${dernierJour(fin)}</b>. Tu peux déjà prendre la période suivante : elle commencera à la suite.</div>`
      : joursEssai() ? `<div class="bandeau-info">Essai gratuit : encore ${joursEssai()} jour${joursEssai() > 1 ? "s" : ""}. Si tu prends Premium maintenant, il démarre à la fin de l'essai.</div>`
      : essaiTermine() ? `<div class="bandeau-info">Ton essai gratuit est terminé. Ta progression est conservée.</div>` : ""}
    <label class="pm-consentement"><input type="checkbox" id="pm-accord">
      <span>J'accepte les <a href="../conditions.html" target="_blank" rel="noopener">conditions générales de vente</a>. Je demande à accéder à Premium dès le paiement et je reconnais perdre mon droit de rétractation de 14 jours une fois l'accès commencé (article L221-28, 13° du Code de la consommation).</span></label>
    <div class="offres" id="offres"><div class="carte offre squelette-offre"></div><div class="carte offre squelette-offre"></div></div>
    <p class="petit-gris paiement-note">${ic("cadenas")} Paiement sécurisé par Stripe : carte bancaire, Apple Pay ou Google Pay. Reçu envoyé par e-mail.</p>
    <div class="carte pm-code"><b>J'ai un code cadeau</b>
      <p class="petit-gris">Un code PharmaKix (de la forme PK-XXXX-XXXX-XXXX) donne accès à Premium sans paiement. Il ne sert qu'une seule fois.</p>
      <form class="pm-code-form" id="pm-code-form"><input id="pm-code" placeholder="PK-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Code cadeau"><button class="bouton secondaire" type="submit">Activer</button></form>
      <p class="pm-code-msg petit-gris" id="pm-code-msg" role="status"></p></div>
    ${titreSection("Ce qui est inclus", "")}
    <div class="inclus">${AVANTAGES.map(([i, t, d]) => `<div class="inclus-ligne">${ic(i)}<div><b>${t}</b><small>${d}</small></div></div>`).join("")}</div>
    ${titreSection("Questions fréquentes", "")}
    <div class="carte sans-pad faq">
      ${[
        ["Comment marchent les dates ?", "Les semestres suivent l'année universitaire : du 15 juillet au 31 décembre, puis du 1er janvier au 14 juillet. L'offre Année couvre les deux. Ta date de fin est affichée avant le paiement."],
        ["Est-ce un abonnement ?", "Non. Tu paies une fois. À la fin de la période, rien n'est prélevé : tu choisis si tu continues."],
        ["Je peux l'utiliser sur mon téléphone ?", "Oui. PharmaKix fonctionne dans le navigateur, et tu peux l'ajouter à ton écran d'accueil pour l'ouvrir en plein écran, comme une application."],
        ["Et si je suis encore en essai gratuit ?", "Premium prend le relais à la fin de l'essai, pour la période en cours à ce moment-là."],
        ["J'ai un code promo ou un code cadeau", "Un code promo se saisit sur la page de paiement, sous le montant. Un code cadeau PharmaKix (PK-…) s'active dans le champ « J'ai un code cadeau », plus haut sur cette page."],
        ["Un problème avec un paiement ?", "Écris-nous depuis Profil, Nous contacter. On répond vite."]
      ].map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join("")}
    </div>
    <div id="pm-parrainage"></div>
    <div id="pm-achats"></div>`;
  $("#pm-code-form").addEventListener("submit", activerCode);
  $("#pm-accord").addEventListener("change", () => $(".pm-consentement").classList.remove("a-cocher"));
  afficherOffres();
  afficherAchats();
}

async function activerCode(e) {
  e.preventDefault();
  const champ = $("#pm-code"), msg = $("#pm-code-msg"), bouton = e.target.querySelector("button");
  const code = champ.value.trim();
  if (!code) { msg.textContent = "Saisis ton code."; return; }
  bouton.disabled = true; msg.textContent = "Vérification…";
  const { data, error } = await sb.rpc("utiliser_code_cadeau", { p_code: code });
  bouton.disabled = false;
  if (error || !data) { msg.textContent = /invalide|utilis/i.test(error?.message || "") ? "Ce code est invalide ou a déjà été utilisé." : "Impossible d'activer le code pour le moment. Réessaie dans un instant."; return; }
  const fin = new Date(data);
  etat.finAcces = fin; etat.premium = true;
  document.querySelectorAll(".essai-pastille, .encart-premium").forEach((x) => x.remove());
  document.querySelectorAll(".barre-laterale small, aside small").forEach((x) => { if (/Essai|gratuite/.test(x.textContent)) x.textContent = "Premium ✦"; });
  mesurer("code_cadeau_active", {});
  setTimeout(confettis, 250);
  rendre();
}

async function afficherOffres() {
  const [{ data }, parr] = await Promise.all([sb.rpc("mes_offres"), sb.rpc("mon_parrainage").then((r) => r.data, () => null)]);
  const reduction = Number(parr?.reduction || 0);
  const zone = $("#offres");
  if (!zone) return;
  const parFormule = Object.fromEntries((data || []).map((o) => [o.formule, o]));
  const sem = parFormule.semestre, an = parFormule.annee;
  if (!sem) { zone.innerHTML = '<div class="carte vide">Les offres sont indisponibles pour le moment. Réessaie dans un instant.</div>'; return; }
  // Au 2e semestre, l'offre Année s'arrête à la même date : on ne la montre pas
  const anneeUtile = an && new Date(an.fin) > new Date(sem.fin);
  const jours = Math.ceil((new Date(sem.fin) - new Date(sem.debut)) / 864e5);
  const carte = (cle, o, mis) => `
    <div class="carte offre ${mis ? "mise-en-avant" : ""}">
      ${mis ? '<span class="offre-etiquette">Le plus avantageux</span>' : ""}
      <div class="offre-nom">${OFFRES[cle].nom}</div>
      ${reduction ? `<div class="offre-prix"><s>${OFFRES[cle].prix}</s> ${((OFFRES[cle].centimes - reduction) / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}</div><div class="offre-parrain">−5 € grâce au parrainage${parr.parrain ? " de " + esc(parr.parrain) : ""}</div>` : `<div class="offre-prix">${OFFRES[cle].prix}</div>`}
      <div class="offre-dates">Accès jusqu'au <b>${dernierJour(o.fin)}</b></div>
      ${cle === "annee" ? '<div class="offre-detail">Les deux semestres pour 39,99 € au lieu de 49,98 €.</div>' : `<div class="offre-detail">Le semestre en cours, jusqu'aux partiels.</div>`}
      <button class="bouton ${mis ? "" : "secondaire"}" data-formule="${cle}">Choisir ${OFFRES[cle].nom.toLowerCase()}</button>
    </div>`;
  zone.classList.toggle("une", !anneeUtile);
  zone.innerHTML = carte("semestre", sem, false) + (anneeUtile ? carte("annee", an, true) : "");
  zone.querySelectorAll("[data-formule]").forEach((b) => b.addEventListener("click", () => payer(b, b.dataset.formule)));
  if (!reduction && $("#pm-parrainage")) $("#pm-parrainage").innerHTML = encartParrainage();
}

async function afficherAchats() {
  const { data } = await sb.from("achats_web").select("formule,montant,devise,debut,fin,rembourse,cree_le").order("cree_le", { ascending: false });
  if (!data?.length || !$("#pm-achats")) return;
  $("#pm-achats").innerHTML = `${titreSection("Mes achats", "")}<div class="carte sans-pad liste-cours">${data.map((a) => `
    <div class="achat"><span class="num" style="background:${a.rembourse ? "#8E8E93" : "#0D2B22"}">${ic("document")}</span>
      <span><div class="t">Premium · ${a.formule === "annee" ? "Année" : "Semestre"} — ${a.montant === 0 ? "offert" : (a.montant / 100).toLocaleString("fr-FR", { style: "currency", currency: a.devise.toUpperCase() })}</div>
      <div class="s">${a.montant === 0 ? "Activé" : "Payé"} le ${dateLongue(new Date(a.cree_le))} · ${a.rembourse ? "remboursé" : `accès du ${dateLongue(new Date(a.debut))} au ${dernierJour(a.fin)}`}</div></span></div>`).join("")}</div>
    <p class="petit-gris">Ton reçu t'a été envoyé par e-mail au moment du paiement.</p>`;
}

async function vueMerci(zone, params) {
  const sessionId = params.get("session_id") || "";
  zone.innerHTML = `<div class="merci"><div class="merci-anneau"><span class="tourne"></span></div><h1>Vérification du paiement…</h1><p class="gris">Ne ferme pas cette page, ça prend quelques secondes.</p></div>`;
  let fin = null;
  for (let essai = 0; essai < 5 && !fin; essai++) {
    const { data, error } = await sb.functions.invoke("stripe-paiement", { body: { action: "verifier", session_id: sessionId } });
    if (error) { const m = await erreurFonction(error); if (essai === 4) return echecMerci(zone, m); }
    if (data?.paye) fin = new Date(data.fin);
    else await new Promise((r) => setTimeout(r, 2000));
  }
  if (!fin) return echecMerci(zone, "Ton paiement n'est pas encore confirmé par la banque. Ton accès s'activera tout seul dans quelques minutes.");
  etat.finAcces = fin; etat.premium = true;
  // Met à jour la barre du haut et le menu sans recharger la page
  document.querySelectorAll(".essai-pastille, .encart-premium").forEach((e) => e.remove());
  document.querySelectorAll(".barre-laterale small, aside small").forEach((e) => { if (/Essai|gratuite/.test(e.textContent)) e.textContent = "Premium ✦"; });
  history.replaceState(null, "", "#/premium/merci");
  setTimeout(confettis, 250);
  zone.innerHTML = `<div class="merci">
    <div class="merci-anneau ok">${ic("valide")}</div>
    <h1>Bienvenue dans Premium${etat.profil.prenom ? ", " + esc(etat.profil.prenom) : ""} !</h1>
    <p>Ton accès complet est actif jusqu'au <b>${dernierJour(fin)}</b>. Un reçu t'a été envoyé par e-mail.</p>
    <div class="merci-actions"><a class="bouton" href="#/cours">Voir tous mes cours</a><a class="bouton secondaire" href="#/quiz">S'entraîner</a></div></div>`;

}
function echecMerci(zone, message) {
  zone.innerHTML = `<div class="merci"><div class="merci-anneau attente">⏳</div><h1>Presque fini</h1><p>${esc(message)}</p>
    <div class="merci-actions"><button class="bouton" id="mc-reessayer">Vérifier à nouveau</button><a class="bouton secondaire" href="#/accueil">Revenir à l'accueil</a></div></div>`;
  $("#mc-reessayer").onclick = () => rendre();
}

function confettis() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const toile = document.createElement("canvas");
  toile.className = "confettis";
  document.body.appendChild(toile);
  const ctx = toile.getContext("2d");
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const L = innerWidth, H = innerHeight;
  toile.width = L * dpr; toile.height = H * dpr; ctx.scale(dpr, dpr);
  const couleurs = ["#0D7340", "#0E9F5B", "#3FD18A", "#F2C14E", "#E9B949", "#FFFFFF", "#0D2B22"];
  const pieces = [];
  // Deux jets, depuis les coins bas, vers le centre de l'écran
  for (const cote of [-1, 1]) {
    for (let i = 0; i < 90; i++) {
      const angle = (cote < 0 ? -60 : -120) + (Math.random() - 0.5) * 40;
      const vitesse = 11 + Math.random() * 9;
      pieces.push({
        x: cote < 0 ? -10 : L + 10, y: H * 0.85,
        vx: Math.cos(angle * Math.PI / 180) * vitesse, vy: Math.sin(angle * Math.PI / 180) * vitesse,
        l: 6 + Math.random() * 6, h: 4 + Math.random() * 6, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
        bascule: Math.random() * Math.PI, c: couleurs[(Math.random() * couleurs.length) | 0], rond: Math.random() < 0.25
      });
    }
  }
  const debut = performance.now();
  const image = (t) => {
    const age = t - debut;
    ctx.clearRect(0, 0, L, H);
    ctx.globalAlpha = Math.max(0, Math.min(1, (4200 - age) / 900));
    for (const p of pieces) {
      p.vy += 0.32; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.bascule += 0.12;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.cos(p.bascule));
      ctx.fillStyle = p.c;
      if (p.c === "#FFFFFF") { ctx.strokeStyle = "rgba(13,43,34,.25)"; ctx.lineWidth = 0.6; }
      if (p.rond) { ctx.beginPath(); ctx.arc(0, 0, p.h / 2, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.fillRect(-p.l / 2, -p.h / 2, p.l, p.h); if (p.c === "#FFFFFF") ctx.strokeRect(-p.l / 2, -p.h / 2, p.l, p.h); }
      ctx.restore();
    }
    if (age < 4200) requestAnimationFrame(image); else toile.remove();
  };
  requestAnimationFrame(image);
}
