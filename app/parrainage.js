/* PharmaKix web — parrainage : le filleul a 5 € de réduction sur son premier achat,
   le parrain gagne 7 jours de Premium quand son filleul prend un abonnement Premium. */
"use strict";

const lienParrainage = (code) => `https://pharmakix.fr/?p=${code}`;
const MESSAGE_PARRAINAGE = "Je révise la pharma sur PharmaKix : QCM de fac corrigés, fiches, annales corrigées. Avec mon lien, tu as 3 jours offerts puis 5 € de réduction sur Premium :";

// À la première connexion d'un compte créé avec un lien de parrainage
async function appliquerParrainage() {
  const code = codeParrainEnAttente();
  if (!code) return;
  try { localStorage.removeItem("pk_parrain"); } catch { /* rien */ }
  const { data } = await sb.rpc("enregistrer_parrainage", { p_code: code });
  if (data?.ok) toast(`${data.parrain ? data.parrain + " t'a invité" : "Invitation acceptée"} : 5 € de réduction sur ton premier achat Premium.`);
}

async function monParrainage() {
  // crée le code personnel s'il n'existe pas encore
  await sb.rpc("mon_code_ami", { p_prenom: etat.profil.prenom || "" }).catch(() => {});
  const { data } = await sb.rpc("mon_parrainage");
  return data;
}

async function vueParrainage(zone) {
  zone.innerHTML = `<a class="retour" href="#/profil">‹ Profil</a>${entete("Mon compte", "Parrainer un ami")}<div id="pa"><div class="vide">Chargement…</div></div>`;
  const p = await monParrainage();
  if (!$("#pa")) return;
  if (!p?.code) { $("#pa").innerHTML = '<div class="carte vide">Impossible de créer ton lien pour le moment.</div>'; return; }
  const lien = lienParrainage(p.code);
  $("#pa").innerHTML = `
    <div class="carte pa-heros">
      <div class="pa-offres">
        <div><span class="pa-sur">Ton ami</span><b>5 € de réduction</b><small>sur son premier achat Premium, en plus de ses 3 jours d'essai offerts</small></div>
        <div><span class="pa-sur">Toi</span><b>7 jours de Premium</b><small>offerts dès que ton ami prend un abonnement Premium</small></div>
      </div>
      <label class="pa-lien"><span>Ton lien</span><input id="pa-lien" readonly value="${esc(lien)}"></label>
      <div class="pa-actions">
        <button class="bouton" id="pa-partager">Partager mon lien</button>
        <button class="bouton secondaire" id="pa-copier">Copier</button>
        <a class="bouton secondaire" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(MESSAGE_PARRAINAGE + " " + lien)}">WhatsApp</a>
      </div>
      <p class="petit-gris">Ou donne ton code : <b class="pa-code">${esc(p.code)}</b> (le même que ton code ami).</p>
    </div>
    <div class="ad-tuiles pa-chiffres">
      ${tuileAdmin("Amis invités", String(p.filleuls), "inscrits avec ton lien")}
      ${tuileAdmin("Parrainages validés", String(p.valides), "ont pris un abonnement")}
      ${tuileAdmin("Jours gagnés", String(p.jours_gagnes), p.bonus_fin ? `Premium offert jusqu'au ${new Date(new Date(p.bonus_fin).getTime() - 1000).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}` : "7 jours par ami")}
    </div>
    ${titreSection("Comment ça marche", "")}
    <ol class="pa-etapes">
      <li><b>Partage ton lien</b> à tes amis de promo, sur ton groupe de classe ou en story.</li>
      <li><b>Ton ami crée son compte</b> avec ce lien : il a 3 jours d'essai, puis 5 € de réduction sur son premier achat Premium. Vous devenez amis dans PharmaKix.</li>
      <li><b>Il prend un abonnement Premium</b> : tu gagnes 7 jours de Premium, qui s'ajoutent à la suite de ton essai ou de ton accès en cours.</li>
    </ol>
    <p class="petit-gris">Jusqu'à 20 parrainages récompensés par compte. Le lien fonctionne pour un nouveau compte, créé dans les 48 heures après l'arrivée sur le site. Détails dans les <a href="../conditions.html" target="_blank" rel="noopener">conditions générales</a>.</p>`;
  $("#pa-partager").onclick = () => { mesurer("partage", { parrainage: true }); partager(MESSAGE_PARRAINAGE, lien); };
  $("#pa-copier").onclick = () => navigator.clipboard?.writeText(lien).then(() => toast("Lien copié ✓"), () => $("#pa-lien").select());
}

// Petit encart réutilisable (page Premium, amis…)
function encartParrainage() {
  return `<a class="carte pa-encart" href="#/profil/parrainage">${ic("cadeau")}<span class="txt"><b>Invite un ami, gagne 7 jours de Premium</b><small>Dès qu'il prend un abonnement. Il a 5 € de réduction sur son premier achat.</small></span><span class="fin">›</span></a>`;
}
