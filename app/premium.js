/* PharmaKix web — Premium : offre, paiement Stripe, confirmation */
"use strict";

const OFFRE = { formule: "semestre", prix: "24,99 €", duree: "6 mois", parMois: "≈ 4,16 € par mois" };
const dateLongue = (d) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

// Message d'erreur lisible renvoyé par une fonction serveur
async function erreurFonction(error) {
  try { const j = await error.context.json(); return j.erreur || "Le paiement est indisponible pour le moment."; }
  catch { return "Le paiement est indisponible pour le moment. Vérifie ta connexion."; }
}

async function payer(bouton) {
  if (bouton) { bouton.disabled = true; bouton.dataset.texte = bouton.innerHTML; bouton.innerHTML = "Ouverture du paiement sécurisé…"; }
  const { data, error } = await sb.functions.invoke("stripe-paiement", { body: { action: "payer", formule: OFFRE.formule } });
  if (error || !data?.url) {
    toast(error ? await erreurFonction(error) : "Le paiement est indisponible pour le moment.");
    if (bouton) { bouton.disabled = false; bouton.innerHTML = bouton.dataset.texte; }
    return;
  }
  location.href = data.url;
}

const AVANTAGES = [
  ["📚", "Tous les QCM de fac", "Toutes les matières de la 2e à la 6e année, en QCM et QRM, avec les corrections."],
  ["📄", "Toutes les fiches de cours", "Les synthèses en PDF de chaque cours, prêtes à imprimer."],
  ["🧠", "Révision intelligente", "Flashcards, mes erreurs, questions à revoir au bon moment."],
  ["📝", "Examens blancs illimités", "Chronométrés, notés sur 20, comme le jour J."],
  ["💊", "Officine et médicaments", "Interactions, calculs de doses, antidotes, phyto, vaccins, cas pratiques."],
  ["⚔️", "Duels et classements", "Défie tes amis et ta promo, sans limite."]
];

function vuePremium(zone, route, params) {
  if (route[0] === "merci") return vueMerci(zone, params);
  const fin = etat.finAcces;
  const essai = joursEssai();
  const statut = fin
    ? `<div class="carte premium-statut ok"><span>✦</span><div><b>Premium actif jusqu'au ${dateLongue(fin)}</b><small class="gris">Tu peux racheter un semestre à l'avance : il s'ajoutera à la suite.</small></div></div>`
    : essai ? `<div class="carte premium-statut"><span>🎁</span><div><b>Ton essai gratuit se termine dans ${essai} jour${essai > 1 ? "s" : ""}</b><small class="gris">Si tu prends Premium maintenant, tes 6 mois commencent le ${dateLongue(etat.finEssai)}, à la fin de l'essai. Tu ne perds aucun jour.</small></div></div>`
    : essaiTermine() ? `<div class="carte premium-statut fini"><span>⏳</span><div><b>Ton essai gratuit est terminé</b><small class="gris">Reprends là où tu t'étais arrêté : ta progression est conservée.</small></div></div>` : "";
  zone.innerHTML = `
    ${params.get("annule") ? `<div class="carte premium-statut fini"><span>↩︎</span><div><b>Paiement annulé</b><small class="gris">Aucun montant n'a été débité.</small></div></div>` : ""}
    <div class="premium-heros">
      <div class="premium-badge">✦ PREMIUM</div>
      <h1>Tout PharmaKix,<br>pour tout le semestre.</h1>
      <p>Un seul paiement, ${OFFRE.duree} d'accès complet. Pas d'abonnement, rien ne se renouvelle tout seul.</p>
      <div class="premium-prix"><b>${OFFRE.prix}</b><span>le semestre<small>${OFFRE.parMois}</small></span></div>
      <button class="bouton gros premium-payer" id="pm-payer">${fin ? "Ajouter un semestre" : "Débloquer Premium"} · ${OFFRE.prix}</button>
      <p class="premium-rassurant">🔒 Paiement sécurisé par Stripe · Carte, Apple Pay, Google Pay · Facture envoyée par e-mail</p>
    </div>
    ${statut}
    ${titreSection("Ce que tu débloques", "✨")}
    <div class="premium-grille">${AVANTAGES.map(([ic, t, d]) => `<div class="carte premium-avantage"><span>${ic}</span><b>${t}</b><small class="gris">${d}</small></div>`).join("")}</div>
    ${titreSection("Questions fréquentes", "💬")}
    <div class="carte sans-pad faq">
      ${[
        ["Est-ce un abonnement ?", "Non. Tu paies une fois et tu as accès pendant 6 mois. À la fin, rien n'est prélevé : tu choisis si tu veux continuer."],
        ["Ça marche aussi sur l'appli iPhone ?", "Oui, avec le même compte. Ton accès Premium est reconnu partout."],
        ["Et si je suis encore en essai gratuit ?", "Tes 6 mois commencent à la fin de l'essai : tu ne perds aucun jour."],
        ["Mes données sont-elles conservées ?", "Oui. Ta progression, tes erreurs et tes statistiques restent sur ton compte, même sans Premium."],
        ["J'ai un code promo", "Tu peux le saisir sur la page de paiement, sous le montant (« Ajouter un code promo »)."],
        ["Un problème avec un paiement ?", "Écris-nous depuis Profil → Signaler un problème, on te répond rapidement."]
      ].map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join("")}
    </div>
    <div id="pm-achats"></div>`;
  $("#pm-payer").addEventListener("click", (e) => payer(e.currentTarget));
  afficherAchats();
}

async function afficherAchats() {
  const { data } = await sb.from("achats_web").select("formule,montant,devise,debut,fin,rembourse,cree_le").order("cree_le", { ascending: false });
  if (!data?.length || !$("#pm-achats")) return;
  $("#pm-achats").innerHTML = `${titreSection("Mes achats", "🧾")}<div class="carte sans-pad liste-cours">${data.map((a) => `
    <div class="achat"><span class="num" style="background:${a.rembourse ? "#8E8E93" : "#0D7340"}">✦</span>
      <span><div class="t">Premium · 1 semestre — ${(a.montant / 100).toLocaleString("fr-FR", { style: "currency", currency: a.devise.toUpperCase() })}</div>
      <div class="s">Payé le ${dateLongue(new Date(a.cree_le))} · ${a.rembourse ? "remboursé" : `accès du ${dateLongue(new Date(a.debut))} au ${dateLongue(new Date(a.fin))}`}</div></span></div>`).join("")}</div>
    <p class="petit-gris">Ta facture t'a été envoyée par e-mail par Stripe au moment du paiement.</p>`;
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
  document.querySelectorAll(".essai-pastille").forEach((e) => e.remove());
  document.querySelectorAll(".barre-laterale small, aside small").forEach((e) => { if (/Essai|gratuite/.test(e.textContent)) e.textContent = "Premium ✦"; });
  history.replaceState(null, "", "#/premium/merci");
  zone.innerHTML = `<div class="merci">
    <div class="merci-anneau ok">✦</div>
    <h1>Bienvenue dans Premium${etat.profil.prenom ? ", " + esc(etat.profil.prenom) : ""} !</h1>
    <p>Ton accès complet est actif jusqu'au <b>${dateLongue(fin)}</b>. Un reçu t'a été envoyé par e-mail.</p>
    <div class="merci-actions"><a class="bouton" href="#/cours">Voir tous mes cours</a><a class="bouton secondaire" href="#/quiz/examen">Faire un examen blanc</a></div></div>`;
  confettis();
}
function echecMerci(zone, message) {
  zone.innerHTML = `<div class="merci"><div class="merci-anneau attente">⏳</div><h1>Presque fini</h1><p>${esc(message)}</p>
    <div class="merci-actions"><button class="bouton" id="mc-reessayer">Vérifier à nouveau</button><a class="bouton secondaire" href="#/accueil">Revenir à l'accueil</a></div></div>`;
  $("#mc-reessayer").onclick = () => rendre();
}

function confettis() {
  const couleurs = ["#0D7340", "#3FD18A", "#FFCC00", "#FF9500", "#2F7CF6", "#FF2D55"];
  const boite = document.createElement("div");
  boite.className = "confettis";
  boite.innerHTML = Array.from({ length: 60 }, () => `<i style="left:${Math.random() * 100}%;background:${couleurs[Math.floor(Math.random() * couleurs.length)]};animation-delay:${Math.random() * 0.6}s;animation-duration:${1.8 + Math.random() * 1.4}s;transform:rotate(${Math.random() * 360}deg)"></i>`).join("");
  document.body.appendChild(boite);
  setTimeout(() => boite.remove(), 3800);
}
