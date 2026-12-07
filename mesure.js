/* PharmaKix — mesure d'audience maison.
   Anonyme, sans cookie, sans service extérieur : les statistiques sont enregistrées dans la base PharmaKix.
   Un identifiant aléatoire est gardé le temps de l'onglet (sessionStorage) pour compter les visiteurs.
   Rien n'est enregistré si le navigateur demande à ne pas être suivi (Global Privacy Control / Do Not Track). */
(function () {
  "use strict";
  var URL_API = "https://urbicovkidlvdwiicvyn.supabase.co/rest/v1/rpc/";
  var CLE = "sb_publishable_F6ALJ8_43At61IpB41LyeQ_wpen5KFq";
  var ua = navigator.userAgent || "";
  var refus = navigator.globalPrivacyControl === true || navigator.doNotTrack === "1" || window.doNotTrack === "1";
  var robot = navigator.webdriver || /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit/i.test(ua);
  var local = /^(localhost|127\.)/.test(location.hostname) && !window.PK_MESURE_TEST;
  var exclu = false;
  try { exclu = localStorage.getItem("pk_sans_mesure") === "1"; } catch (e) { exclu = false; }
  var actif = !refus && !robot && !local && !exclu;

  function stocker(cle, valeur) { try { if (valeur === undefined) return sessionStorage.getItem(cle); sessionStorage.setItem(cle, valeur); } catch (e) { return null; } }
  var session = stocker("pk_s");
  if (!session || !/^[a-z0-9]{8,32}$/.test(session)) {
    session = Array.from(crypto.getRandomValues(new Uint8Array(12)), function (b) { return (b % 36).toString(36); }).join("");
    stocker("pk_s", session);
  }

  // Origine de la visite : gardée pour tout l'onglet
  var params = new URLSearchParams(location.search);
  var origine = {};
  try { origine = JSON.parse(stocker("pk_o") || "{}"); } catch (e) { origine = {}; }
  if (!origine.fixee) {
    var ref = "";
    try { ref = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : ""; } catch (e) { ref = ""; }
    if (/pharmakix\.fr$/.test(ref)) ref = "";
    origine = { fixee: 1, source: ref, us: params.get("utm_source") || params.get("ref") || (params.get("p") ? "parrainage" : ""), um: params.get("utm_medium") || "", uc: params.get("utm_campaign") || "" };
    stocker("pk_o", JSON.stringify(origine));
  }

  var appareil = /iPad|Tablet/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? "tablette"
    : /Mobi|Android|iPhone/i.test(ua) ? "mobile" : "ordinateur";
  var navigateur = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung" : /Firefox\//.test(ua) ? "Firefox"
    : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Autre";

  function appeler(fonction, corps) {
    if (!actif) return;
    // Dans l'espace étudiant, on passe par le client connecté (pour rattacher les étapes au compte)
    if (typeof window.pkRpc === "function") { window.pkRpc(fonction, corps); return; }
    try {
      fetch(URL_API + fonction, {
        method: "POST", keepalive: true,
        headers: { "Content-Type": "application/json", apikey: CLE, Authorization: "Bearer " + CLE },
        body: JSON.stringify(corps)
      }).catch(function () {});
    } catch (e) { /* rien */ }
  }

  var espace = /^\/app(\/|$)/.test(location.pathname) ? "app" : "site";
  var dernier = "";
  // Chemin sans identifiants (ex. #/cours/37/1/2 → /cours/:id/:id/:id)
  function cheminCourant() {
    if (espace === "site") return location.pathname.replace(/\/index\.html$/, "/") || "/";
    var h = (location.hash || "#/accueil").slice(1).split("?")[0];
    return "/app" + h.replace(/\/\d+/g, "/:id").replace(/\/cs_[A-Za-z0-9_]+/g, "");
  }
  function page() {
    var chemin = cheminCourant();
    if (chemin === dernier) return;
    dernier = chemin;
    appeler("noter_visite", {
      p_session: session, p_espace: espace, p_chemin: chemin, p_source: origine.source || null,
      p_utm_source: origine.us || null, p_utm_medium: origine.um || null, p_utm_campaign: origine.uc || null,
      p_appareil: appareil, p_navigateur: navigateur
    });
  }
  function evenement(type, details) {
    appeler("noter_evenement", { p_session: session, p_type: type, p_details: details || {} });
  }

  // Consultation des annales : même garde-fou (refus du suivi, robots, local) que le reste
  function annales(type, details) {
    appeler("noter_annales", { p_session: session, p_type: type, p_details: details || {} });
  }

  // Remontée des bugs : message technique seulement (aucune donnée personnelle), 10 au plus par page
  var nbErreurs = 0;
  function signalerErreur(message, source, ligne, pile) {
    if (robot || local || nbErreurs >= 10 || !navigator.onLine) return;
    if (/failed to fetch|networkerror|load failed|network request failed/i.test(String(message))) return;   // coupure réseau, pas un bug
    // Scripts injectés par le navigateur ou ses extensions (portefeuilles crypto, lecteur, bridges), pas du code PharmaKix
    if (/window\.ethereum|__firefox__|SCDynimacBridge|skipping view transition|ResizeObserver loop/i.test(String(message))) return;
    if (pile && !/pharmakix\.fr/.test(String(source || "")) && /^(chrome|moz|safari)-extension:/.test(String(source || ""))) return;
    nbErreurs++;
    var corps = { p_message: String(message || "").slice(0, 300), p_source: source || null, p_ligne: ligne || null,
      p_pile: pile ? String(pile).slice(0, 2000) : null, p_chemin: cheminCourant(), p_espace: espace, p_navigateur: navigateur, p_appareil: appareil };
    if (typeof window.pkRpc === "function") { window.pkRpc("noter_erreur", corps); return; }
    try {
      fetch(URL_API + "noter_erreur", { method: "POST", keepalive: true,
        headers: { "Content-Type": "application/json", apikey: CLE, Authorization: "Bearer " + CLE }, body: JSON.stringify(corps) }).catch(function () {});
    } catch (e) { /* rien */ }
  }
  window.addEventListener("error", function (e) {
    if (!e || !e.message) return;   // ressource introuvable (image…) : ignorée
    signalerErreur(e.message, e.filename, e.lineno, e.error && e.error.stack);
  });
  window.addEventListener("unhandledrejection", function (e) {
    var r = e && e.reason;
    var msg = r && (r.message || (typeof r === "string" ? r : ""));
    if (!msg || /fetch|network|load failed|abort/i.test(msg)) return;   // coupures réseau : pas des bugs
    signalerErreur("Promesse rejetée : " + msg, null, null, r && r.stack);
  });

  window.pkMesure = { page: page, evenement: evenement, annales: annales, session: session, erreur: signalerErreur, actif: actif };
  if (espace === "app") window.addEventListener("hashchange", page);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", page); else page();
})();
