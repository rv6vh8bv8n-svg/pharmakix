/* PharmaKix — service worker de l'espace étudiant.
   Réseau d'abord (les mises à jour arrivent tout de suite), copie locale seulement en secours hors connexion.
   Les appels à Supabase et à Stripe ne sont jamais mis en cache. */
const CACHE = "pharmakix-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((cles) => Promise.all(cles.filter((c) => c !== CACHE).map((c) => caches.delete(c)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;   // Supabase, Stripe, CDN : on ne touche pas
  e.respondWith(
    fetch(req)
      .then((rep) => {
        if (rep.ok && rep.type === "basic") { const copie = rep.clone(); caches.open(CACHE).then((c) => c.put(req, copie)); }
        return rep;
      })
      .catch(async () => {
        const enCache = await caches.match(req, { ignoreSearch: req.mode === "navigate" });
        if (enCache) return enCache;
        if (req.mode === "navigate") {
          return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PharmaKix</title>
            <body style="font-family:-apple-system,system-ui,sans-serif;background:#0D2B22;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center;padding:24px">
            <div><h1 style="font-size:22px">Pas de connexion</h1><p style="color:#A9C2B7">PharmaKix a besoin d'internet pour charger tes questions.<br>Reconnecte-toi puis réessaie.</p>
            <button onclick="location.reload()" style="margin-top:12px;background:#F2C14E;border:0;border-radius:10px;padding:12px 18px;font-weight:700">Réessayer</button></div></body>`,
            { headers: { "Content-Type": "text/html; charset=utf-8" } });
        }
        return Response.error();
      })
  );
});
