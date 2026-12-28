/* PharmaKix web — réécriture des corrections par les administrateurs.

   Deux cas, deux chemins :
   - Annales : la correction vit dans un fichier chiffré, qu'on ne peut pas modifier depuis le
     site. La réécriture est rangée en base (corrections_annales) et remplace l'originale à
     l'affichage. « Rétablir l'originale » revient à retirer cette réécriture.
   - QCM : l'explication est déjà en base, on la change sur place.

   Dans les deux cas, la modification part en ligne tout de suite et laisse une trace dans
   corrections_historique : on sait qui a changé quoi, et on peut revenir en arrière. */
"use strict";

/* ---------------------------------------------------------------- annales */

const CORR_CACHE = {};
async function correctionsAnnales(dossier) {
  if (CORR_CACHE[dossier]) return CORR_CACHE[dossier];
  try {
    const { data, error } = await sb.from("corrections_annales").select("cle, html").eq("dossier", dossier);
    if (error) throw error;
    const m = {};
    (data || []).forEach((r) => (m[r.cle] = r.html));
    return (CORR_CACHE[dossier] = m);
  } catch {
    return (CORR_CACHE[dossier] = {});   // hors connexion : on garde la correction d'origine
  }
}

/* Remplace les corrections réécrites, puis pose le stylo si on est administrateur. */
async function brancherCorrections(zone, dossier) {
  const reecrites = await correctionsAnnales(dossier);
  zone.querySelectorAll("article.ann-q[data-k]").forEach((art) => {
    const rep = art.querySelector(".ann-rep");
    if (!rep) return;
    const neuf = reecrites[art.dataset.k];
    if (neuf != null) {
      const pied = rep.querySelector(".ann-pied");
      rep.innerHTML = neuf;
      if (pied) rep.appendChild(pied);
      art.classList.add("corr-reecrite");
    }
    if (etat.admin) poserStylo(art, rep, dossier, art.dataset.k, neuf != null);
  });
  if (etat.admin) brancherMediasProteges(zone);   // une correction réécrite peut citer une figure
}

/* L'application ajoute sous chaque correction un pied de page (signalement, envoi à un ami).
   Il ne fait pas partie de la correction : il ne doit ni s'afficher dans l'éditeur, ni être
   enregistré, sans quoi il se retrouverait figé dans le texte et dupliqué à chaque affichage. */
function contenuCorrection(rep) {
  const c = rep.cloneNode(true);
  c.querySelectorAll(".ann-pied, .corr-stylo, [data-branche]").forEach((e) => e.remove());
  return c.innerHTML.trim();
}

function poserStylo(art, rep, dossier, cle, reecrite) {
  if (art.querySelector(".corr-stylo")) return;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "corr-stylo";
  b.title = reecrite ? "Correction réécrite — modifier" : "Réécrire cette correction";
  b.setAttribute("aria-label", b.title);
  b.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`;
  b.addEventListener("click", (e) => {
    e.preventDefault(); e.stopPropagation();
    ouvrirEditeur({
      titre: art.querySelector(".ann-num")?.textContent || "Correction",
      enonce: art.querySelector(".ann-enonce")?.textContent || "",
      valeur: contenuCorrection(rep),
      reecrite,
      enregistrer: (html) => sb.rpc("reecrire_correction_annale", { p_dossier: dossier, p_cle: cle, p_html: html }),
      restaurer: reecrite ? () => sb.rpc("restaurer_correction_annale", { p_dossier: dossier, p_cle: cle }) : null,
      applique: (html) => {
        delete CORR_CACHE[dossier];
        if (html == null) { location.reload(); return; }   // originale rétablie : elle est dans le fichier
        const pied = rep.querySelector(".ann-pied");
        rep.innerHTML = html;
        if (pied) rep.appendChild(pied);                   // le pied de page reste au bas de la correction
        art.classList.add("corr-reecrite");
        brancherMediasProteges(rep);
      },
    });
  });
  (art.querySelector(".ann-q-tete") || art).appendChild(b);
}

/* ---------------------------------------------------------------- QCM */

/* `boite` : l'élément qui affiche l'explication. Appelé après chaque rendu de correction. */
function brancherStyloQcm(boite, question) {
  if (!etat.admin || !boite || !question?.id || boite.querySelector(".corr-stylo")) return;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "corr-stylo";
  b.title = "Réécrire cette explication";
  b.setAttribute("aria-label", b.title);
  b.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`;
  b.addEventListener("click", (e) => {
    e.preventDefault(); e.stopPropagation();
    ouvrirEditeur({
      titre: "Explication",
      enonce: question.enonce || "",
      valeur: question.explication || "",
      texteSeul: true,
      enregistrer: (txt) => sb.rpc("reecrire_explication_qcm", { p_id: question.id, p_texte: txt }),
      applique: (txt) => {
        question.explication = txt;
        const cible = boite.querySelector(".corr-texte") || boite;
        cible.textContent = txt;
        cible.appendChild(b);
      },
    });
  });
  boite.appendChild(b);
}

/* ------------------------------------------- annales de QCM de l'internat */

/* La correction d'une question d'internat a deux parties : une justification par
   proposition, et une synthèse. Les deux se réécrivent dans la même fenêtre. */
function brancherStyloInternat(corr, q) {
  if (!etat.admin || !corr || !q?.id || corr.querySelector(".corr-stylo")) return;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "corr-stylo";
  b.title = "Réécrire cette correction";
  b.setAttribute("aria-label", b.title);
  b.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`;
  b.addEventListener("click", (e) => {
    e.preventDefault(); e.stopPropagation();
    const lettres = ["A", "B", "C", "D", "E"];
    const just = Array.isArray(q.justifications) ? q.justifications : [];
    const champs = (q.propositions || []).map((p, i) => ({
      cle: String(i), court: true,
      label: `${lettres[i] || i + 1}. ${String(p).slice(0, 90)}`,
      valeur: just[i] || "",
    }));
    champs.push({ cle: "explication", label: "Synthèse", valeur: q.explication || "" });
    ouvrirEditeur({
      titre: `Question ${q.numero || ""}`.trim(),
      enonce: q.enonce || "",
      champs,
      texteSeul: true,
      enregistrer: (v) => sb.rpc("reecrire_correction_internat", {
        p_id: q.id,
        p_explication: v.explication,
        p_justifications: (q.propositions || []).map((p, i) => v[String(i)] || ""),
      }),
      applique: (v) => {
        q.explication = v.explication;
        q.justifications = (q.propositions || []).map((p, i) => v[String(i)] || "");
        corr.querySelectorAll(".justifications-internat li").forEach((li, i) => {
          const g = li.querySelector("b");
          li.textContent = " " + (q.justifications[i] || "");
          if (g) li.prepend(g);
        });
        const s = corr.querySelector(".synthese-internat");
        if (s) s.textContent = q.explication;
        else if (q.explication) {
          const p = document.createElement("p");
          p.className = "synthese-internat";
          p.textContent = q.explication;
          corr.appendChild(p);
        }
        corr.appendChild(b);
      },
    });
  });
  corr.appendChild(b);
}

/* ---------------------------------------------------------------- l'éditeur */

function ouvrirEditeur(o) {
  const fond = document.createElement("div");
  fond.className = "fenetre-fond corr-fond";
  fond.innerHTML = `<div class="corr-fenetre" role="dialog" aria-modal="true" aria-labelledby="corr-t">
    <div class="corr-tete">
      <div><div class="sur-titre">${esc(o.titre)}</div>
        <h2 id="corr-t">${o.texteSeul ? "Réécrire l'explication" : "Réécrire la correction"}</h2></div>
      <button type="button" class="corr-fermer" aria-label="Fermer">×</button>
    </div>
    ${o.enonce ? `<p class="corr-enonce">${esc(o.enonce)}</p>` : ""}
    ${(o.champs || [{ cle: "_", label: null }]).map((c, i) => `
      ${c.label ? `<label class="corr-label" for="corr-z${i}">${esc(c.label)}</label>` : ""}
      <textarea class="corr-zone" id="corr-z${i}" data-cle="${esc(c.cle)}" spellcheck="true"
        ${c.court ? 'rows="2"' : ""} aria-label="${esc(c.label || "Contenu de la correction")}"></textarea>`).join("")}
    <p class="corr-aide">${o.texteSeul
      ? "Texte simple. La modification part en ligne dès l'enregistrement."
      : "Mise en forme en HTML : &lt;p&gt; pour un paragraphe, &lt;strong&gt; pour du gras, &lt;ol&gt;&lt;li&gt; pour une liste. La modification part en ligne dès l'enregistrement."}</p>
    <p class="corr-erreur" hidden></p>
    <div class="corr-actions">
      ${o.restaurer ? '<button type="button" class="bouton secondaire corr-restaurer">Rétablir l\'originale</button>' : "<span></span>"}
      <span class="corr-actions-d">
        <button type="button" class="bouton secondaire corr-annuler">Annuler</button>
        <button type="button" class="bouton corr-ok">Enregistrer</button>
      </span>
    </div>
  </div>`;
  document.body.appendChild(fond);
  const zones = [...fond.querySelectorAll(".corr-zone")];
  const err = fond.querySelector(".corr-erreur");
  const ok = fond.querySelector(".corr-ok");
  if (o.champs) o.champs.forEach((c, i) => (zones[i].value = c.valeur || ""));
  else zones[0].value = o.valeur || "";
  zones[0].focus();

  const fermer = () => { fond.remove(); document.removeEventListener("keydown", surTouche); };
  const surTouche = (e) => { if (e.key === "Escape") fermer(); };
  document.addEventListener("keydown", surTouche);
  fond.addEventListener("click", (e) => { if (e.target === fond) fermer(); });
  fond.querySelector(".corr-fermer").onclick = fermer;
  fond.querySelector(".corr-annuler").onclick = fermer;

  const montrerErreur = (e) => {
    err.hidden = false;
    err.textContent = /42501|administrateur/i.test(e?.message || "")
      ? "Seuls les administrateurs peuvent modifier une correction."
      : "L'enregistrement n'a pas abouti. Vérifie ta connexion puis réessaie.";
    console.error(e);
  };

  ok.onclick = async () => {
    // plusieurs champs : on rend un objet clé → texte ; un seul : le texte
    const v = o.champs
      ? Object.fromEntries(zones.map((z) => [z.dataset.cle, z.value.trim()]))
      : zones[0].value.trim();
    const vide = o.champs ? !Object.values(v).some((x) => x) : !v;
    if (vide) { err.hidden = false; err.textContent = "Une correction ne peut pas être vide."; return; }
    ok.disabled = true; ok.textContent = "Enregistrement…"; err.hidden = true;
    try {
      const { error } = await o.enregistrer(v);
      if (error) throw error;
      o.applique(v);
      fermer();
      toast("Correction mise à jour.");
    } catch (e) {
      montrerErreur(e); ok.disabled = false; ok.textContent = "Enregistrer";
    }
  };

  const rest = fond.querySelector(".corr-restaurer");
  if (rest) rest.onclick = async () => {
    rest.disabled = true; rest.textContent = "Rétablissement…"; err.hidden = true;
    try {
      const { error } = await o.restaurer();
      if (error) throw error;
      o.applique(null);
      fermer();
      toast("Correction d'origine rétablie.");
    } catch (e) {
      montrerErreur(e); rest.disabled = false; rest.textContent = "Rétablir l'originale";
    }
  };
}
