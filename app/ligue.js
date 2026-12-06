/* PharmaKix web — ligues de la semaine.
   Chaque lundi, tu rejoins un groupe de 20 étudiants de ta division dès ta première réponse.
   Le dimanche soir, les premiers montent de division, les derniers descendent. */
"use strict";

const DIVISIONS = [
  { nom: "Placebo", ic: "💊", c: "#E0457B" },
  { nom: "Générique", ic: "🧪", c: "#30B0C7" },
  { nom: "Princeps", ic: "⚗️", c: "#0D7340" },
  { nom: "Blockbuster", ic: "💎", c: "#5856D6" },
  { nom: "Prix Nobel", ic: "🏅", c: "#C9A227" }
];
const division = (n) => DIVISIONS[Math.max(1, Math.min(5, n || 1)) - 1];

function tempsRestant(fin) {
  const ms = new Date(fin) - Date.now();
  if (ms <= 0) return "résultats en cours";
  const j = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5);
  return j >= 1 ? `encore ${j} j ${h} h` : `encore ${h} h ${Math.floor((ms % 36e5) / 6e4)} min`;
}

async function chargerLigue() {
  const { data, error } = await sb.rpc("ma_ligue");
  if (error) throw error;
  return data;
}

const anneeLigue = (L) => (L?.annee ? ` · ${L.annee}<sup>e</sup> année` : "");

async function vueLigue(zone) {
  const retour = ligueDepuisAccueil ? `<a class="retour" href="#/accueil">‹ Accueil</a>` : `<a class="retour" href="#/quiz">‹ Quiz</a>`;
  ligueDepuisAccueil = false;
  zone.innerHTML = `${retour}<div class="vide">Chargement de ta ligue…</div>`;
  let L;
  try { L = await chargerLigue(); } catch { zone.innerHTML = `${retour}<div class="carte vide">Ligue indisponible pour l'instant${horsLigne.actif ? " (hors ligne)" : ""}.</div>`; return; }
  const d = division(L?.division);
  const prec = L?.precedent;
  const bandeauPrec = prec ? `<div class="carte lg-prec lg-${prec.resultat}">
      ${prec.resultat === "montee" ? `🎉 La semaine dernière : ${prec.rang}e sur ${prec.n}. <b>Tu es monté en ${division(prec.division + 1).nom} !</b>`
        : prec.resultat === "descente" ? `La semaine dernière : ${prec.rang}e sur ${prec.n}. Retour en ${division(prec.division - 1).nom}, cette semaine c'est la remontée.`
        : `La semaine dernière : ${prec.rang}e sur ${prec.n} en ${division(prec.division).nom}.`}</div>` : "";
  const echelle = `<div class="lg-echelle">${DIVISIONS.map((x, i) => `<span class="${i + 1 === (L?.division || 1) ? "actuelle" : i + 1 < (L?.division || 1) ? "passee" : ""}" style="--c:${x.c}" title="${x.nom}">${x.ic}</span>`).join("")}</div>`;
  const pied = `<p class="petit-gris">Le classement compte tes bonnes réponses de la semaine, du lundi au dimanche. Tu apparais sous ton pseudo, ou comme « Étudiant anonyme » si tu n'en as pas (<a href="#/profil/modifier">choisir un pseudo</a>).</p>`;

  if (!L?.inscrit) {
    zone.innerHTML = `${retour}${entete("Défis", `<span class="lg-ic-titre" style="color:${d.c}">${d.ic}</span> Ligue ${d.nom}${anneeLigue(L)}`, "Réponds à une question pour entrer dans ta ligue de la semaine.", d.c)}
      ${echelle}${bandeauPrec}
      <div class="carte lg-vide"><b>Tu n'as pas encore joué cette semaine.</b>
        <p>Dès ta première réponse, tu rejoins un groupe de 20 étudiants de ta division et de ta promo. Le dimanche soir, les premiers montent, les derniers descendent.</p>
        <button class="bouton" id="lg-go">Relever le défi du jour</button></div>${pied}`;
    $("#lg-go").onclick = lancerDefi;
    return;
  }
  const lignes = L.membres || [];
  const zoneMontee = L.montee, zoneDescente = L.n - L.descente;
  zone.innerHTML = `${retour}${entete("Défis", `<span class="lg-ic-titre" style="color:${d.c}">${d.ic}</span> Ligue ${d.nom}${anneeLigue(L)}`, `${L.n} étudiant${L.n > 1 ? "s" : ""} dans ton groupe · ${tempsRestant(L.fin)}`, d.c)}
    ${echelle}${bandeauPrec}
    <div class="carte lg-table">${lignes.map((m) => {
      const zoneCls = m.rang <= zoneMontee && L.division < 5 ? "monte" : L.descente && m.rang > zoneDescente && L.division > 1 ? "descend" : "";
      const trait = L.division < 5 && m.rang === zoneMontee && zoneMontee < L.n ? `<div class="lg-ligne-zone monte"><span>Zone de montée ↑</span></div>`
        : L.descente && L.division > 1 && m.rang === zoneDescente ? `<div class="lg-ligne-zone descend"><span>Zone de descente ↓</span></div>` : "";
      return `<div class="lg-ligne ${m.moi ? "moi" : ""} ${zoneCls}"><span class="lg-rang">${m.rang <= 3 ? ["🥇", "🥈", "🥉"][m.rang - 1] : m.rang}</span>
        <span class="lg-nom">${esc(m.nom)}</span><span class="lg-pts"><b>${m.bonnes}</b><small>bonne${m.bonnes > 1 ? "s" : ""}</small></span></div>${trait}`;
    }).join("")}</div>
    ${L.n < 3 ? `<p class="petit-gris">Il faut au moins 3 étudiants dans le groupe pour que les montées comptent. Invite ta promo !</p>` : ""}
    <div class="actions-serie"><button class="bouton" id="lg-go">Gagner des places</button><a class="bouton secondaire" href="#/profil/parrainage">Inviter des amis</a></div>
    ${pied}`;
  $("#lg-go").onclick = lancerDefi;
}

/* Badge de division à côté du « Bonjour » de l'accueil */
let ligueDepuisAccueil = false;
async function remplirCarteLigue() {
  const boite = $("#acc-ligue");
  if (!boite || horsLigne.actif) { boite?.remove(); return; }
  try {
    const L = await chargerLigue();
    const d = division(L?.division);
    const moi = L?.inscrit ? (L.membres || []).find((m) => m.moi) : null;
    const info = moi ? `Ligue ${d.nom} · ${moi.rang}e sur ${L.n}` : `Ligue ${d.nom}`;
    boite.outerHTML = `<a class="lg-badge" href="#/quiz/ligue" style="--c:${d.c}" title="${info}" aria-label="${info}">${d.ic}${moi ? `<small>${moi.rang}</small>` : ""}</a>`;
    document.querySelector(".lg-badge").addEventListener("click", () => { ligueDepuisAccueil = true; });
  } catch { boite.remove(); }
}
