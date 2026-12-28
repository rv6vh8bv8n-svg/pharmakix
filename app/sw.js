/* PharmaKix — service worker de l'espace étudiant.
   - Réseau d'abord (les mises à jour arrivent tout de suite), copie locale en secours hors connexion.
   - Les fichiers de l'appli sont gardés dès l'installation : PharmaKix s'ouvre même sans réseau.
   - Les appels à Supabase et à Stripe ne sont jamais mis en cache (les données hors ligne sont gérées par l'appli).
   - Notifications : affichage et ouverture de la bonne page. */
const CACHE = "pharmakix-v68";
const COQUILLE = [
  "./", "index.html", "app.css", "theme.css", "schemas.css", "manifest.webmanifest",
  "icones.js", "app.js", "vues.js", "contenu.js", "social.js", "horsligne.js", "officine.js", "extras.js", "premium.js",
  "agenda.js", "parrainage.js", "visite.js", "admin.js", "installer.js", "ligue.js", "notifications.js", "discussions.js", "messages.js", "duelresultat.js", "defipopup.js", "media.js", "annales.js", "schemas.js", "tp.js", "tp-pharmaco.js", "tpendo.js", "jeux.js", "infectio.js", "bareme-internat.js", "programme-internat.js", "internat.js", "tuteur.js", "maj.js", "infectio/index.json", "infectio/comparatifs.json", "infectio/fiches/aspergillus-fumigatus.json", "infectio/fiches/candida-albicans.json", "infectio/fiches/clostridioides-difficile.json", "infectio/fiches/escherichia-coli.json", "infectio/fiches/helicobacter-pylori.json", "infectio/fiches/mycobacterium-tuberculosis.json", "infectio/fiches/plasmodium.json", "infectio/fiches/salmonella.json", "infectio/fiches/staphylococcus-aureus.json", "infectio/fiches/toxoplasma-gondii.json", "infectio/fiches/vih.json", "infectio/fiches/virus-hepatite-b.json", "infectio/fiches/virus-influenza.json",
  "../mesure.js", "../favicon.svg", "../polices/archivo.css", "../polices/Archivo-Regular.woff2", "../polices/Archivo-Medium.woff2",
  "../polices/Archivo-SemiBold.woff2", "../polices/Archivo-Bold.woff2", "../polices/Archivo-ExtraBold.woff2", "../polices/Archivo-Black.woff2",
  "../polices/ArchivoCondensed-Black.woff2", "../icones/icone-192.png"
];
const BIBLIOTHEQUE = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await Promise.all(COQUILLE.map((f) => c.add(new Request(f, { cache: "reload" })).catch(() => {})));
    await c.add(new Request(BIBLIOTHEQUE, { mode: "no-cors" })).catch(() => {});
  }).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((cles) => Promise.all(cles.filter((c) => c !== CACHE).map((c) => caches.delete(c)))).then(() => self.clients.claim()));
});

const pageHorsLigne = () => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PharmaKix</title>
  <body style="font-family:-apple-system,system-ui,sans-serif;background:#0D2B22;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center;padding:24px">
  <div><h1 style="font-size:22px">Pas de connexion</h1><p style="color:#A9C2B7">Ouvre PharmaKix une fois avec internet pour pouvoir l'utiliser hors ligne ensuite.</p>
  <a href="" style="display:inline-block;margin-top:12px;background:#F2C14E;color:#0D2B22;border-radius:10px;padding:12px 18px;font-weight:700;text-decoration:none">Réessayer</a></div></body>`,
  { headers: { "Content-Type": "text/html; charset=utf-8" } });

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // bibliothèque Supabase (CDN) : copie locale d'abord, mise à jour en arrière-plan
  if (req.url.startsWith(BIBLIOTHEQUE)) {
    e.respondWith(caches.open(CACHE).then(async (c) => {
      const enCache = await c.match(BIBLIOTHEQUE);
      const frais = fetch(req).then((r) => { if (r.ok || r.type === "opaque") c.put(BIBLIOTHEQUE, r.clone()); return r; }).catch(() => null);
      return enCache || (await frais) || Response.error();
    }));
    return;
  }
  if (url.origin !== self.location.origin) return;   // Supabase, Stripe : on ne touche pas
  e.respondWith(
    fetch(req)
      .then((rep) => {
        if (rep.ok && rep.type === "basic") { const copie = rep.clone(); caches.open(CACHE).then((c) => c.put(req, copie)); }
        return rep;
      })
      .catch(async () => {
        const enCache = await caches.match(req, { ignoreSearch: true });
        if (enCache) return enCache;
        if (req.mode === "navigate") return (await caches.match("index.html")) || (await caches.match("./")) || pageHorsLigne();
        return Response.error();
      })
  );
});

/* ---------------------------------------------------------------- Notifications */
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { corps: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.titre || "PharmaKix", {
    body: d.corps || "",
    tag: d.tag || "pharmakix",
    renotify: !!d.tag,
    icon: "../icones/icone-192.png",
    badge: "../icones/icone-192.png",
    data: { url: d.url || "./#/accueil" }
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const cible = new URL(e.notification.data?.url || "./#/accueil", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((fenetres) => {
    for (const f of fenetres) {
      if (f.url.startsWith(self.registration.scope)) { f.navigate(cible).catch(() => {}); return f.focus(); }
    }
    return self.clients.openWindow(cible);
  }));
});
