/* PharmaKix web — filet de sécurité au démarrage.

   Si la bibliothèque Supabase n'a pas pu être chargée, rien ne fonctionne et la page
   resterait indéfiniment sur « Chargement… » sans que l'étudiant comprenne pourquoi.
   On le dit, et on propose de repartir sur une base propre.

   Ce code vit dans un fichier et non dans la page : la politique de sécurité du site
   interdit les scripts écrits directement dans le HTML de l'application. */
(function () {
  "use strict";
  if (window.supabase && typeof window.supabase.createClient === "function") return;

  const afficher = () => {
    document.body.innerHTML =
      '<div style="max-width:420px;margin:18vh auto;padding:0 24px;text-align:center;' +
      'font:16px/1.5 system-ui,sans-serif;color:#1E2A24">' +
      '<h1 style="font-size:1.25rem;margin:0 0 10px">PharmaKix n\'a pas pu démarrer</h1>' +
      '<p style="color:#5B6F66;margin:0 0 18px">Un fichier n\'est pas arrivé. C\'est souvent passager.</p>' +
      '<button id="pk-reessayer" style="font:inherit;padding:11px 20px;border:0;border-radius:999px;' +
      'background:#0D7340;color:#fff;cursor:pointer">Réessayer</button></div>';
    document.getElementById("pk-reessayer").onclick = async () => {
      // on repart propre : copies locales et service worker effacés, puis rechargement
      try { const n = await caches.keys(); await Promise.all(n.map((c) => caches.delete(c))); } catch {}
      try {
        const r = await navigator.serviceWorker.getRegistrations();
        await Promise.all(r.map((x) => x.unregister()));
      } catch {}
      location.reload();
    };
  };

  if (document.body) afficher();
  else addEventListener("DOMContentLoaded", afficher);
})();
