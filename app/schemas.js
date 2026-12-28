/* PharmaKix web — schémas interactifs de biodiversité animale (UE3).
   Le catalogue (app/schemas/index.json) est en clair : titres, familles, cours.
   Le contenu payant — le dessin et la définition de chaque structure — est chiffré
   dans app/schemas/<id>.json ; la clé n'est rendue qu'aux abonnés par la fonction
   SQL cle_schemas(). Le dépôt étant public, rien de payant n'y figure en clair. */
"use strict";

const NS_SCH = "http://www.w3.org/2000/svg";

/* Quelques structures sont des tracés fins et longs (moelle, aorte, intestin…) : la zone
   cliquable par défaut (30 d'épaisseur) déborderait sur les organes voisins. */
const SCH_ETROIT = {
  moelle: 16, aorte: 16, rein: 20, vessie: 20, intestin: 24,
  "nerfs-dorsaux": 16, "nerfs-ventraux": 16, "nerfs-lateraux": 16, "nerfs-transversaux": 16,
  oesophage: 14, "canal-excreteur": 18, caecum: 10, uterus: 16, ovaire: 14,
  "glandes-vitellogenes": 12, testicules: 12,
  "anneau-nerveux": 16, spicules: 12, fentes: 10, "tube-neural": 10, corde: 12,
  "nageoire-dorsale": 12, "amp-gonades": 14,
};

/* ------------------------------------------------------------------ catalogue et déchiffrement */

let indexSchemasCache = null;
async function indexSchemas() {
  if (!indexSchemasCache) {
    const r = await fetch("schemas/index.json");
    if (!r.ok) throw new Error("catalogue");
    indexSchemasCache = (await r.json()).schemas;
  }
  return indexSchemasCache;
}

let cleSchemasPromesse = null;
const importerCleSchemas = (b64) =>
  crypto.subtle.importKey("raw", Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), "AES-GCM", false, ["decrypt"]);
async function cleSchemas() {
  if (!cleSchemasPromesse) cleSchemasPromesse = (async () => {
    const uid = etat.session?.user?.id || null;
    const { data, error } = await sb.rpc("cle_schemas");
    // abonné : on garde la clé en local pour que les schémas déjà consultés restent lisibles hors connexion
    if (!error && data) {
      if (uid) HL.ecrire("cle-schemas", { uid, cle: data }).catch(() => {});
      return importerCleSchemas(data);
    }
    // le serveur a répondu « non » (abonnement terminé) : on efface la copie locale
    if (!error) { HL.ecrire("cle-schemas", null).catch(() => {}); cleSchemasPromesse = null; return null; }
    // pas de réponse du serveur : on est hors connexion, la copie locale reprend la main
    const gardee = await HL.lire("cle-schemas");
    if (gardee && uid && gardee.uid === uid && gardee.cle) return importerCleSchemas(gardee.cle);
    cleSchemasPromesse = null; return null;
  })();
  return cleSchemasPromesse;
}

const cacheSchema = {};
async function chargerSchema(id) {
  if (cacheSchema[id]) return cacheSchema[id];
  const r = await fetch(`schemas/${encodeURIComponent(id)}.json`);
  if (!r.ok) throw new Error("introuvable");
  const f = await r.json();
  if (f.clair) return (cacheSchema[id] = f.clair);
  const cle = await cleSchemas();
  if (!cle) throw new Error("premium");
  const b = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const octets = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b(f.chiffre.iv) }, cle, b(f.chiffre.data));
  return (cacheSchema[id] = JSON.parse(new TextDecoder().decode(octets)));
}

/* ------------------------------------------------------------------ catalogue */

const familiesDe = (idx) => [...new Set(idx.map((s) => s.famille))];

async function vueSchemasBiodiv(zone, route) {
  let idx;
  zone.innerHTML = '<div class="vide">Chargement…</div>';
  try {
    idx = await indexSchemas();
  } catch {
    zone.innerHTML = '<div class="carte vide">Les schémas sont indisponibles pour l\'instant.</div>';
    return;
  }
  if (route[0]) return vueUnSchemaBiodiv(zone, idx, route[0]);

  const total = idx.reduce((n, s) => n + s.n, 0);
  const fams = familiesDe(idx);
  zone.innerHTML = `
    <div class="entete-page"><span class="sur">UE3 · Biodiversité animale</span>
      <h1>Schémas interactifs</h1>
      <p>${idx.length} schémas légendés, ${total} structures à replacer. Clique sur une structure pour sa définition,
      puis passe en mode révision : les numéros disparaissent et c'est à toi de les retrouver.</p>
      ${etat.premium ? "" : '<p><span class="etiquette premium">Premium</span> Les schémas sont inclus dans l\'abonnement. <a class="comprime" href="#/premium">Voir l\'abonnement</a></p>'}
    </div>
    ${fams.map((f) => {
      const L = idx.filter((s) => s.famille === f);
      return `<h2 class="section-titre"><span></span>${esc(f)} <span class="gris">${L.length}</span></h2>
        <div class="liste-lignes">${L.map((s) => `
          <a class="carte ligne" href="#/biodiversite/${encodeURIComponent(s.id)}">
            <span class="ann-session-t"><b>${esc(s.titre)}</b>${etat.premium ? "" : '<span class="etiquette premium">Premium</span>'}</span>
            <span class="gris">${esc(s.cours)} · ${s.n} structures</span>
          </a>`).join("")}</div>`;
    }).join("")}`;
}

/* ------------------------------------------------------------------ un schéma */

async function vueUnSchemaBiodiv(zone, idx, id) {
  const fiche = idx.find((s) => s.id === id);
  const retour = '<a class="retour" href="#/biodiversite">‹ Schémas</a>';
  if (!fiche) { zone.innerHTML = `${retour}<div class="carte vide">Ce schéma n'existe pas.</div>`; return; }

  if (!etat.premium) {
    zone.innerHTML = `${retour}
      <div class="entete-page"><span class="sur">${esc(fiche.famille)}</span><h1>${esc(fiche.titre)}</h1>
        <p class="gris">${esc(fiche.cours)} · ${fiche.n} structures</p></div>
      <div class="carte lanceur-reglages verrouille" style="text-align:center">
        <span class="gros-cadenas">🔒</span><h3>Schéma Premium</h3>
        <p class="gris">Les ${idx.length} schémas interactifs de biodiversité animale sont inclus dans Premium.</p>
        <button class="bouton" id="pw-sch">Découvrir Premium</button></div>`;
    zone.querySelector("#pw-sch").addEventListener("click", () => paywall("Les schémas interactifs"));
    return;
  }

  zone.innerHTML = `${retour}<div class="vide">Chargement du schéma…</div>`;
  let S;
  try {
    S = await chargerSchema(id);
  } catch (e) {
    zone.innerHTML = `${retour}<div class="carte vide">${e.message === "premium"
      ? "Ce schéma est réservé à Premium." : "Schéma indisponible pour l'instant."}</div>`;
    return;
  }

  const fams = familiesDe(idx);
  const voisins = idx.filter((s) => s.famille === fiche.famille);
  zone.innerHTML = `${retour}
    <div class="sch">
      <div class="entete-page"><span class="sur">${esc(fiche.famille)}</span><h1>${esc(fiche.titre)}</h1>
        <p class="gris">${esc(fiche.cours)} · ${fiche.n} structures</p></div>
      <div class="barre">
        <select id="sch-fam" aria-label="Famille">${fams.map((f) =>
          `<option value="${esc(f)}"${f === fiche.famille ? " selected" : ""}>${esc(f)} (${idx.filter((s) => s.famille === f).length})</option>`).join("")}</select>
        <div class="familles" id="sch-familles">${fams.map((f) =>
          `<button class="${f === fiche.famille ? "on" : "fant"}" data-f="${esc(f)}">${esc(f)} (${idx.filter((s) => s.famille === f).length})</button>`).join("")}</div>
      </div>
      <div class="onglets" id="sch-onglets">${voisins.map((s) =>
        `<button class="${s.id === id ? "on" : "fant"}" data-id="${esc(s.id)}">${esc(s.onglet)}</button>`).join("")}</div>
      <div class="barre">
        <button id="sch-expl" class="on">Explorer</button>
        <button id="sch-rev" class="fant">Réviser</button>
        <button id="sch-cache" class="fant">Masquer les numéros</button>
      </div>
      <div class="grille">
        <div class="scene"><svg id="sch-fig" xmlns="${NS_SCH}"></svg></div>
        <div class="cote">
          <div class="carte" id="sch-expl-p"><h2>Légende</h2><ol class="leg" id="sch-liste"></ol></div>
          <div class="carte def" id="sch-def"></div>
          <div class="carte" id="sch-rev-p" hidden>
            <h2>Révision</h2><p class="consigne" id="sch-consigne"></p>
            <p class="verdict" id="sch-verdict"></p>
            <div class="jauge"><i id="sch-jauge"></i></div>
          </div>
        </div>
      </div>
    </div>`;

  brancherSchemaBiodiv(zone, S, fiche, idx);
}

function brancherSchemaBiodiv(zone, S, fiche, idx) {
  const q = (s) => zone.querySelector(s);
  const svg = q("#sch-fig"), liste = q("#sch-liste"), pDef = q("#sch-def"),
        pExpl = q("#sch-expl-p"), pRev = q("#sch-rev-p"),
        consigne = q("#sch-consigne"), verdict = q("#sch-verdict"), jauge = q("#sch-jauge"),
        bExpl = q("#sch-expl"), bRev = q("#sch-rev"), bCache = q("#sch-cache");
  const par = {};
  S.structures.forEach((s) => (par[s.id] = s));
  let mode = "explorer", file = [], rates = [], fait = 0, verrou = false;

  // navigation : les onglets viennent du catalogue en clair, pas besoin de déchiffrer pour changer de schéma
  q("#sch-fam").addEventListener("change", (e) => {
    const premier = idx.find((s) => s.famille === e.target.value);
    if (premier) location.hash = `#/biodiversite/${encodeURIComponent(premier.id)}`;
  });
  q("#sch-familles").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-f]"); if (!b) return;
    const premier = idx.find((s) => s.famille === b.dataset.f);
    if (premier) location.hash = `#/biodiversite/${encodeURIComponent(premier.id)}`;
  });
  q("#sch-onglets").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-id]"); if (!b) return;
    location.hash = `#/biodiversite/${encodeURIComponent(b.dataset.id)}`;
  });

  svg.setAttribute("viewBox", S.vb);
  svg.innerHTML = S.dessin + '<g id="sch-reperes"></g>';
  const rep = svg.querySelector("#sch-reperes");

  svg.querySelectorAll("g.st").forEach((g) => {
    const s = par[g.dataset.id];
    if (!s) { g.removeAttribute("data-id"); return; }
    [...g.children].forEach((ch) => {
      // un tracé sans fond ne doit être cliquable que sur son trait : sinon tout son intérieur capte les clics
      const plein = getComputedStyle(ch).fill !== "none";
      const h = ch.cloneNode(true);
      h.setAttribute("class", "hit"); h.removeAttribute("style");
      if (!plein) h.style.fill = "none";
      if (SCH_ETROIT[s.id]) h.style.strokeWidth = SCH_ETROIT[s.id];  // style : prioritaire sur la règle CSS .hit
      g.appendChild(h);
    });
    g.addEventListener("click", () => choisir(s.id));
  });

  S.structures.forEach((s) => {
    const l = document.createElementNS(NS_SCH, "path");
    l.setAttribute("class", "lead");
    l.setAttribute("d", `M${s.m[0]},${s.m[1]} L${s.a[0]},${s.a[1]}`);
    rep.appendChild(l);
    const g = document.createElementNS(NS_SCH, "g");
    g.setAttribute("class", "puce"); g.dataset.id = s.id;
    const c = document.createElementNS(NS_SCH, "circle");
    c.setAttribute("cx", s.m[0]); c.setAttribute("cy", s.m[1]); c.setAttribute("r", 16);
    const t = document.createElementNS(NS_SCH, "text");
    t.setAttribute("x", s.m[0]); t.setAttribute("y", s.m[1]); t.textContent = s.n;
    g.append(c, t);
    g.addEventListener("click", () => choisir(s.id));
    rep.appendChild(g);
    const li = document.createElement("li");
    li.dataset.id = s.id;
    li.innerHTML = `<b>${s.n}</b><span>${esc(s.nom)}</span>`;
    li.addEventListener("click", () => choisir(s.id));
    liste.appendChild(li);
  });

  const gr = (id) => svg.querySelector(`g.st[data-id="${CSS.escape(id)}"]`);
  function netoyer() {
    svg.querySelectorAll("g.st").forEach((g) => g.classList.remove("actif", "juste", "faux"));
    zone.querySelectorAll(".puce,.leg li").forEach((e) => e.classList.remove("actif"));
  }
  function souligner(id, cls = "actif") {
    gr(id)?.classList.add(cls);
    svg.querySelector(`.puce[data-id="${CSS.escape(id)}"]`)?.classList.add("actif");
    zone.querySelector(`.leg li[data-id="${CSS.escape(id)}"]`)?.classList.add("actif");
  }
  function choisir(id) {
    if (mode === "explorer") {
      netoyer(); souligner(id);
      pDef.innerHTML = `<h3>${esc(par[id].nom)}</h3><p>${esc(par[id].def)}</p>`;
      return;
    }
    if (verrou || !file.length) return;
    const cible = file[0];
    verrou = true;
    if (id === cible) {
      souligner(id, "juste");
      verdict.className = "verdict ok"; verdict.textContent = "Exact.";
    } else {
      gr(id)?.classList.add("faux"); souligner(cible, "juste");
      verdict.className = "verdict ko";
      verdict.textContent = `Non — c'était ici. Tu as cliqué sur : ${par[id].nom}.`;
      rates.push(cible);
    }
    file.shift(); fait++;
    jauge.style.width = (fait / S.structures.length) * 100 + "%";
    setTimeout(() => { netoyer(); verrou = false; suivant(); }, 1250);
  }
  function suivant() {
    if (!file.length) { bilan(); return; }
    verdict.textContent = "";
    consigne.innerHTML = `Clique sur : <b>${esc(par[file[0]].nom)}</b>`;
  }
  function bilan() {
    consigne.innerHTML = `Terminé — <b>${S.structures.length - rates.length}/${S.structures.length}</b>`;
    verdict.textContent = "";
    pRev.insertAdjacentHTML("beforeend", rates.length
      ? '<h2 style="margin-top:14px">À revoir</h2><ul class="bilan">'
        + rates.map((id) => `<li><b>${esc(par[id].nom)}</b> — ${esc(par[id].def)}</li>`).join("") + "</ul>"
      : '<p class="verdict ok" style="margin-top:10px">Sans faute. Rien à reprendre.</p>');
    marquerSchemaBiodivFait(fiche.id, S.structures.length - rates.length, S.structures.length);
  }
  function setMode(m) {
    mode = m; netoyer();
    const rev = m === "reviser";
    bExpl.classList.toggle("on", !rev); bExpl.classList.toggle("fant", rev);
    bRev.classList.toggle("on", rev); bRev.classList.toggle("fant", !rev);
    pExpl.hidden = rev; pDef.hidden = rev; pRev.hidden = !rev;
    bCache.style.display = rev ? "none" : "";
    svg.classList.toggle("caches", rev || bCache.classList.contains("on"));
    if (!rev) pDef.innerHTML = '<p class="vide">Clique sur une structure du schéma, ou sur un nom de la légende.</p>';
    if (rev) {
      pRev.querySelectorAll("h2:not(:first-of-type),ul,p.verdict.ok").forEach((e) => e.remove());
      file = S.structures.map((s) => s.id).sort(() => Math.random() - 0.5);
      rates = []; fait = 0; verrou = false; jauge.style.width = "0%";
      suivant();
    }
  }
  bExpl.addEventListener("click", () => setMode("explorer"));
  bRev.addEventListener("click", () => setMode("reviser"));
  bCache.addEventListener("click", () => {
    const on = bCache.classList.toggle("on");
    bCache.classList.toggle("fant", !on);
    bCache.textContent = on ? "Afficher les numéros" : "Masquer les numéros";
    svg.classList.toggle("caches", on);
  });
  setMode("explorer");
}

/* Suivi local : quels schémas l'étudiant a déjà révisés, et son meilleur score. */
function marquerSchemaBiodivFait(id, bons, total) {
  try {
    const v = JSON.parse(localStorage.getItem("pk_schemas") || "{}");
    if (!v[id] || v[id].bons < bons) v[id] = { bons, total };
    localStorage.setItem("pk_schemas", JSON.stringify(v));
  } catch {}
}
