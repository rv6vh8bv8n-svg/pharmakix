/* Pop-up « X te défie » : en direct quand un ami envoie un défi, et au lancement pour ceux reçus pendant ton absence */
const defisDejaMontres = new Set();
async function montrerDefi(d) {
  if (!d || d.reponse || defisDejaMontres.has(d.duel_id) || document.querySelector(".dp-fond")) return;
  defisDejaMontres.add(d.duel_id);
  let prenom = "Un ami";
  try { const { data } = await sb.rpc("mes_amis"); prenom = (data || []).find((a) => a.user_id === d.de)?.prenom || prenom; } catch (e) {}
  const fond = document.createElement("div");
  fond.className = "dp-fond";
  fond.innerHTML = `<div class="dp-carte" role="dialog" aria-label="Défi reçu">
    <div class="dp-icone">⚔️</div><div class="dp-etiq">Nouveau défi</div>
    <h3>${esc(prenom)} te défie !</h3><p>${esc(d.titre)}</p>
    <div class="dp-actions"><button class="bouton" id="dp-oui">Relever le défi</button><button class="lien-bouton" id="dp-non">Refuser</button></div>
    <button class="dp-plus-tard" id="dp-tard">Plus tard</button></div>`;
  document.body.appendChild(fond);
  fond.querySelector("#dp-oui").onclick = () => { fond.remove(); location.hash = `#/quiz/duels/${d.code}`; };
  fond.querySelector("#dp-tard").onclick = () => fond.remove();
  fond.querySelector("#dp-non").onclick = async () => {
    try { await sb.rpc("repondre_defi", { p_duel: d.duel_id, p_accepter: false }); } catch (e) {}
    fond.remove(); toast("Défi refusé");
    if (location.hash.startsWith("#/quiz/duels") || location.hash.startsWith("#/quiz/amis")) rendre();
  };
}
async function defisEnAttente() {
  const moi = etat.session?.user?.id;
  if (!moi || horsLigne.actif) return;
  const { data } = await sb.from("defis_amis").select("duel_id,de,code,titre,reponse,cree_le").eq("a", moi).is("reponse", null)
    .gte("cree_le", new Date(Date.now() - 7 * 864e5).toISOString()).order("cree_le", { ascending: false }).limit(1);
  if (data?.[0]) montrerDefi(data[0]);
}
let canalDefis = null;
function ecouterDefis() {
  if (canalDefis || typeof sb.channel !== "function" || !etat.session?.user) return;
  const moi = etat.session.user.id;
  canalDefis = sb.channel("defis-" + moi)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "defis_amis", filter: `a=eq.${moi}` }, (p) => {
      setTimeout(() => montrerDefi(p.new), 600);
      if (location.hash.startsWith("#/quiz/duels") || location.hash.startsWith("#/quiz/amis")) setTimeout(rendre, 900);
    })
    .subscribe();
}
