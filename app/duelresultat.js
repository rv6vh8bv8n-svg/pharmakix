/* PharmaKix web — fin de duel : fenêtre « face-à-face » avec le résultat de chacun.
   Elle s'ouvre dès que les deux joueurs ont fini : tout de suite pour celui qui finit en second,
   en direct (temps réel) pour celui qui avait déjà fini, ou à sa prochaine visite. */
"use strict";

const cleVuDuel = (id) => `pk_duel_vu_${id}`;
const dejaVuDuel = (id, n) => { try { return Number(localStorage.getItem(cleVuDuel(id)) || 0) >= n; } catch { return false; } };
const marquerVuDuel = (id, n) => { try { localStorage.setItem(cleVuDuel(id), String(n)); } catch { /* rien */ } };

function hachage(texte) { let h = 0; for (const c of String(texte)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); }
const auHasard = (liste, graine) => liste[hachage(graine) % liste.length];

function phraseDuel(moi, lui, nom, total, graine) {
  const diff = Math.round((moi - lui) * 100) / 100;
  const ecart = Math.abs(diff) / Math.max(1, total);
  const n = esc(nom);
  if (diff === 0) return auHasard(["Égalité parfaite : effet placebo des deux côtés.", "Match nul. Seule une revanche peut vous départager.", `${n} et toi : même dosage, même résultat.`], graine);
  if (diff > 0) {
    if (ecart >= 0.3) return auHasard([`Tu as battu ${n} à plate couture.`, `Tu n'as fait qu'une bouchée de ${n}.`, `Tu as administré à ${n} une dose massive de défaite.`,
      `Tu as mis ${n} en rupture de stock de bonnes réponses.`, `Demi-vie de ${n} face à toi : quelques secondes.`,
      `Tu as fait une overdose de bonnes réponses. ${n}, une carence.`, `Biodisponibilité de ${n} face à toi : proche de zéro.`], graine);
    if (ecart >= 0.1) return auHasard([`Victoire nette contre ${n}.`, `${n} n'a rien pu faire.`, `Tu as mis ${n} sous perfusion de défaite.`,
      `Ta victoire est un princeps, ${n} n'en est que le générique.`, `Tu as délivré une défaite à ${n}, non substituable.`, `Tu as fait réagir ${n} comme une interaction contre-indiquée.`], graine);
    return auHasard([`Victoire au finish contre ${n} !`, `Tu as coiffé ${n} au poteau.`, "Ça s'est joué à un comprimé près, mais c'est pour toi.", "Pas besoin de second avis : la victoire est pour toi."], graine);
  }
  if (ecart >= 0.3) return auHasard([`${n} t'a battu à plate couture.`, `${n} n'a fait qu'une bouchée de toi.`, `${n} t'a administré une dose massive de défaite.`,
    `${n} t'a prescrit une défaite, à prendre sans eau.`, `${n} t'a fait passer sous le seuil thérapeutique.`, `Contre-indication formelle : affronter ${n} sans réviser.`,
    `${n} t'a administré la défaite en intraveineuse directe.`, "Défaite à libération prolongée : tu vas la sentir toute la semaine."], graine);
  if (ecart >= 0.1) return auHasard([`${n} a pris le dessus.`, `${n} t'a mis sous perfusion de défaite.`, `Défaite nette face à ${n}.`,
    `Posologie de ${n} : une victoire par duel, sans dépasser la dose.`, `Effet indésirable très fréquent quand on affronte ${n} : la défaite.`, `${n} a trouvé ton antidote.`], graine);
  return auHasard([`${n} t'a coiffé au poteau.`, `À ${fmtPoints(Math.abs(diff))} point près… la revanche s'impose.`, `Ça s'est joué à un comprimé près. ${n} l'emporte.`, "Ta revanche est disponible sans ordonnance."], graine);
}

const couleurPoint = (p) => (p >= 1 ? "#3FD18A" : p > 0 ? "#F2C14E" : "#E5484D");
const barrePoints = (detail, total) => `<div class="dr-points">${Array.from({ length: total }, (_, i) =>
  `<i style="background:${detail && detail[i] != null ? couleurPoint(Number(detail[i])) : "rgba(255,255,255,.15)"}"></i>`).join("")}</div>`;
const initialeDuel = (nom) => esc((String(nom || "?").trim()[0] || "?").toUpperCase());

function fermerResultatDuel() { document.getElementById("dr-fond")?.remove(); }

async function afficherResultatDuel(duel, scores) {
  const moi = etat.session?.user?.id;
  const mien = scores.find((s) => s.user_id === moi);
  if (!mien || scores.length < 2) return;
  fermerResultatDuel();
  marquerVuDuel(duel.id, scores.length);
  const classes = [...scores].sort((a, b) => ptsDuel(b) - ptsDuel(a) || new Date(a.joue_le) - new Date(b.joue_le));
  const total = mien.total;
  const autres = classes.filter((s) => s.user_id !== moi);
  const premier = classes[0];
  const egalite = ptsDuel(classes[0]) === ptsDuel(classes[1]);
  const jaiGagne = !egalite && premier.user_id === moi;
  let corps;

  if (scores.length === 2) {
    const lui = autres[0];
    const diff = Math.abs(ptsDuel(mien) - ptsDuel(lui));
    const joueur = (s, estMoi) => {
      const gagne = !egalite && s.user_id === premier.user_id;
      return `<div class="dr-j ${gagne ? "gagne" : "perd"}"><div class="dr-av">${gagne ? '<span class="dr-couronne">👑</span>' : ""}${initialeDuel(estMoi ? etat.profil?.prenom || "Moi" : s.prenom)}</div>
        <div class="dr-nom">${estMoi ? "Toi" : esc(s.prenom)}</div><div class="dr-sc">${fmtPoints(ptsDuel(s))}<small>/${s.total}</small></div></div>`;
    };
    corps = `<div class="dr-duo">${joueur(premier, premier.user_id === moi)}<div class="dr-vs">VS</div>${joueur(classes[1], classes[1].user_id === moi)}</div>
      <div class="dr-phrase">${phraseDuel(ptsDuel(mien), ptsDuel(lui), lui.prenom, total, duel.id)}</div>
      <div class="dr-sous">${diff ? `${fmtPoints(diff)} point${diff > 1 ? "s" : ""} d'écart sur ${total} questions.` : `Même score sur ${total} questions.`}</div>
      ${mien.detail || lui.detail ? `<div class="dr-q">
        <div class="dr-l"><span>${esc(lui.prenom).slice(0, 10)}</span>${barrePoints(lui.detail, total)}</div>
        <div class="dr-l"><span>Toi</span>${barrePoints(mien.detail, total)}</div>
        <div class="dr-legende"><span><i style="background:#3FD18A"></i>sans faute</span><span><i style="background:#F2C14E"></i>1 ou 2 erreurs</span><span><i style="background:#E5484D"></i>0 point</span></div></div>` : ""}`;
  } else {
    const rang = classes.findIndex((s) => s.user_id === moi) + 1;
    corps = `<div class="dr-phrase">${rang === 1 && !egalite ? "Tu domines le duel." : `${esc(premier.prenom)} remporte le duel. Tu finis ${rang}<sup>e</sup> sur ${classes.length}.`}</div>
      <div class="dr-podium">${classes.slice(0, 6).map((s, i) => `<div class="dr-ligne ${s.user_id === moi ? "moi" : ""}"><span class="dr-rang">${i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</span>
        <span class="dr-av petit">${initialeDuel(s.prenom)}</span><span class="dr-nom">${s.user_id === moi ? "Toi" : esc(s.prenom)}</span><b>${fmtPoints(ptsDuel(s))}<small>/${s.total}</small></b></div>`).join("")}</div>`;
  }

  const fond = document.createElement("div");
  fond.id = "dr-fond";
  fond.className = "dr-fond";
  fond.innerHTML = `<div class="dr-carte" role="dialog" aria-modal="true" aria-label="Résultat du duel">
      <button class="dr-fermer" id="dr-x" aria-label="Fermer">✕</button>
      <div class="dr-titre">DUEL TERMINÉ · ${esc(duel.titre).toUpperCase()} · ${total} QUESTIONS</div>
      ${corps}
      <div class="dr-btns"><button class="dr-b1" id="dr-revanche">⚔️ Prendre ma revanche</button>
        <button class="dr-b2" id="dr-erreurs">Revoir mes erreurs</button></div>
    </div>`;
  document.body.appendChild(fond);
  if (jaiGagne && typeof confettis === "function") setTimeout(confettis, 250);
  const echap = (e) => { if (e.key === "Escape") { fermerResultatDuel(); document.removeEventListener("keydown", echap); } };
  document.addEventListener("keydown", echap);
  fond.addEventListener("click", (e) => { if (e.target === fond) fermerResultatDuel(); });
  $("#dr-x").onclick = fermerResultatDuel;
  $("#dr-erreurs").onclick = () => { fermerResultatDuel(); $("#couche").innerHTML = ""; document.body.style.overflow = ""; location.hash = "#/revision/erreurs"; };
  $("#dr-revanche").onclick = async (e) => {
    e.target.disabled = true; e.target.textContent = "Préparation de la revanche…";
    try {
      const ues = [...new Set(duel.questions.map((x) => Number(x.p)))].map(ueParId).filter(Boolean);
      const nouveau = await creerDuel(ues, duel.questions.length, null, duel.secondes || null);
      // les adversaires qui sont aussi des amis reçoivent le défi (et une notification)
      let envoyes = 0;
      for (const s of autres) {
        const { error } = await sb.from("defis_amis").insert({ duel_id: nouveau.id, a: s.user_id, code: nouveau.code, titre: `Revanche · ${nouveau.titre}`.slice(0, 80) });
        if (!error) envoyes++;
      }
      fermerResultatDuel(); $("#couche").innerHTML = ""; document.body.style.overflow = "";
      location.hash = `#/quiz/duels/${nouveau.code}`;
      toast(envoyes ? "Revanche envoyée ✓ À toi de jouer !" : "Revanche créée : envoie le code à ton adversaire.");
    } catch (err) { e.target.disabled = false; e.target.textContent = "⚔️ Prendre ma revanche"; toast(err.message || "Revanche impossible pour l'instant."); }
  };
}

/* Charge un duel et ses scores, puis ouvre la fenêtre si les deux ont joué et qu'on ne l'a pas encore vue */
async function verifierFinDuel(duelId, { forcer = false } = {}) {
  const moi = etat.session?.user?.id;
  if (!moi || horsLigne.actif) return false;
  const [{ data: duel }, { data: scores }] = await Promise.all([
    sb.from("duels").select("id,code,titre,questions,createur,secondes").eq("id", duelId).maybeSingle(),
    sb.from("duel_scores").select("duel_id,user_id,prenom,score,total,points,detail,joue_le").eq("duel_id", duelId)
  ]);
  if (!duel || !scores?.some((s) => s.user_id === moi) || scores.length < 2) return false;
  if (!forcer && dejaVuDuel(duelId, scores.length)) return false;
  await afficherResultatDuel(duel, scores);
  return true;
}

/* Au lancement : un duel terminé pendant ton absence ? */
async function duelsTerminesEnAttente() {
  const moi = etat.session?.user?.id;
  if (!moi || horsLigne.actif) return;
  const depuis = new Date(Date.now() - 14 * 864e5).toISOString();
  const { data: miens } = await sb.from("duel_scores").select("duel_id,joue_le").eq("user_id", moi).gte("joue_le", depuis).order("joue_le", { ascending: false }).limit(20);
  if (!miens?.length) return;
  const { data: tous } = await sb.from("duel_scores").select("duel_id,user_id,joue_le").in("duel_id", miens.map((m) => m.duel_id));
  for (const m of miens) {
    const autres = (tous || []).filter((s) => s.duel_id === m.duel_id);
    if (autres.length >= 2 && !dejaVuDuel(m.duel_id, autres.length) && autres.some((s) => s.user_id !== moi && s.joue_le > m.joue_le)) {
      if (await verifierFinDuel(m.duel_id)) return;
    }
  }
}

/* En direct : l'adversaire termine pendant que tu es dans l'appli */
let canalDuels = null;
function ecouterDuels() {
  if (canalDuels || typeof sb.channel !== "function" || !etat.session?.user) return;
  const moi = etat.session.user.id;
  canalDuels = sb.channel("duels-" + moi)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "duel_scores" }, (p) => {
      const s = p.new;
      if (!s || s.user_id === moi) return;
      // petite attente : si une série est en cours, la fenêtre s'ouvre par-dessus sans la casser
      setTimeout(() => verifierFinDuel(s.duel_id).catch(() => {}), 800);
    })
    .subscribe();
}
