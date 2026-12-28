/* PharmaKix web — médias Premium chiffrés.
   Le dépôt GitHub est public : les photos payantes n'y figurent pas en clair.
   Chaque fichier .bin vaut [IV sur 12 octets][image chiffrée en AES-GCM], et la clé
   n'est rendue qu'aux abonnés par la fonction SQL cle_tp(), non appelable sans compte.

   Usage : écrire <img data-prot="tp/sarcoptes.bin" alt="…"> puis appeler
   brancherMediasProteges(zone) une fois le HTML posé. L'attribut data-cle indique
   de quelle clé relève le média : "tp" par défaut, "annales" pour leurs figures. */
"use strict";

const binDe = (nom) => String(nom).replace(/\.(jpe?g|png|webp)$/i, ".bin");

let cleTPPromesse = null;
const importerCleTP = (b64) =>
  crypto.subtle.importKey("raw", Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), "AES-GCM", false, ["decrypt"]);
async function cleTP() {
  if (!cleTPPromesse) cleTPPromesse = (async () => {
    const uid = etat.session?.user?.id || null;
    const { data, error } = await sb.rpc("cle_tp");
    // abonné : on garde la clé en local pour que les photos déjà vues restent lisibles hors connexion
    if (!error && data) {
      if (uid) HL.ecrire("cle-tp", { uid, cle: data }).catch(() => {});
      return importerCleTP(data);
    }
    // le serveur a répondu « non » (abonnement terminé) : on efface la copie locale
    if (!error) { HL.ecrire("cle-tp", null).catch(() => {}); cleTPPromesse = null; return null; }
    // pas de réponse : on est hors connexion, la copie locale reprend la main
    const gardee = await HL.lire("cle-tp");
    if (gardee && uid && gardee.uid === uid && gardee.cle) return importerCleTP(gardee.cle);
    cleTPPromesse = null; return null;
  })();
  return cleTPPromesse;
}

/* Chaque média dépend de la clé de son contenu : celle des TP, ou celle des annales
   pour les figures qui les accompagnent. On ne mélange pas : la porte des annales
   exige en plus l'année d'études, et la leur ouvrir avec une clé plus permissive
   reviendrait à l'affaiblir. */
const CLES_MEDIA = {
  tp: () => cleTP(),
  annales: () => (typeof cleAnnales === "function" ? cleAnnales() : null),
};

/* Une image déchiffrée vit dans un objet URL, gardé le temps de la session :
   l'étudiant qui revient sur une planche ne la retélécharge pas. */
const MEDIAS = new Map();
async function urlProtegee(chemin, quelleCle = "tp") {
  if (MEDIAS.has(chemin)) return MEDIAS.get(chemin);
  const cle = await (CLES_MEDIA[quelleCle] || CLES_MEDIA.tp)();
  if (!cle) throw new Error("premium");
  const r = await fetch(chemin);
  if (!r.ok) throw new Error("introuvable");
  const brut = new Uint8Array(await r.arrayBuffer());
  if (brut.length < 29) throw new Error("fichier trop court");
  const clair = await crypto.subtle.decrypt({ name: "AES-GCM", iv: brut.slice(0, 12) }, cle, brut.slice(12));
  const type = /\.png\.bin$|^image\/png/.test(chemin) ? "image/png" : "image/jpeg";
  const url = URL.createObjectURL(new Blob([clair], { type }));
  MEDIAS.set(chemin, url);
  return url;
}

/* Remplit toutes les <img data-prot> d'une zone. En cas d'échec, l'image laisse place
   à un message : mieux vaut une vignette vide annoncée qu'une icône cassée. */
function brancherMediasProteges(zone) {
  (zone || document).querySelectorAll("img[data-prot]").forEach((img) => {
    const chemin = img.dataset.prot;
    img.classList.add("media-attente");
    urlProtegee(chemin, img.dataset.cle || "tp").then((url) => {
      img.src = url;
      img.classList.remove("media-attente");
    }).catch((e) => {
      img.classList.remove("media-attente");
      img.classList.add("media-absent");
      img.replaceWith(Object.assign(document.createElement("span"), {
        className: "media-absent",
        textContent: e.message === "premium" ? "Photo réservée aux abonnés" : "Photo indisponible",
      }));
    });
  });
}
