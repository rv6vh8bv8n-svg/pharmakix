/* Lien de parrainage (pharmakix.fr/?p=CODE) : le code est gardé 30 jours pour l'inscription */
(function () {
  try {
    var code = (new URLSearchParams(location.search).get("p") || "").toUpperCase();
    if (/^[A-Z0-9]{4,12}$/.test(code)) {
      localStorage.setItem("pk_parrain", JSON.stringify({ code: code, le: Date.now() }));
      document.documentElement.classList.add("parraine");
      var bandeau = function () {
        var b = document.createElement("a");
        b.className = "bandeau-parrain";
        b.href = "app/?inscription=1";
        b.innerHTML = "<b>Un ami t'invite sur PharmaKix</b> — 3 jours offerts, puis 5 € de réduction sur Premium. <span>Créer mon compte →</span>";
        document.body.insertBefore(b, document.body.firstChild);
      };
      if (document.body) bandeau(); else document.addEventListener("DOMContentLoaded", bandeau);
    }
  } catch (e) { /* rien */ }
})();

/* =============================================================================
   PharmaKix — la boîte et la plaquette
   Partagé par l'accueil et par les pages de matière.
   La page qui charge ce fichier doit définir, avant lui, un tableau QUESTIONS :
     { m: "Matière — cours 3", e: "énoncé", r: ["a","b","c","d"], b: 1, x: "pourquoi" }
   ========================================================================== */

(function () {
  "use strict";

  var QUESTIONS = window.QUESTIONS || [];
  var boite   = document.getElementById("boite");
  var tiroir  = document.getElementById("tiroir");
  // Les pages de matière n'ont pas de boîte : seule la plaquette y est utile.
  if (!tiroir || !QUESTIONS.length) return;

  var aide    = document.getElementById("aide-boite");
  var ouvrir  = document.getElementById("ouvrir");
  var panneau = tiroir.querySelector(".tiroir-panneau");
  var vuePlaquette = document.getElementById("vue-plaquette");
  var vueQuestion  = document.getElementById("vue-question");
  var boutonFermer = tiroir.querySelector(".fermer");
  var titreTiroir  = document.getElementById("t-tiroir");
  var sousTitre    = titreTiroir.nextElementSibling;
  var alveoles = Array.prototype.slice.call(tiroir.querySelectorAll(".alveole"));
  var douce = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var reponses = [];   // ce que l'étudiant a répondu, par question

  /* ---------------------------------------------------------------------
     1. La boîte tourne librement, dans tous les sens, sans butée.
     --------------------------------------------------------------------- */
  var rx = -12, ry = -26;
  var attrape = false, dernierX = 0, dernierY = 0, bouge = 0;
  if (boite) {

  function appliquer() {
    boite.style.setProperty("--rx", rx + "deg");
    boite.style.setProperty("--ry", ry + "deg");
  }

  boite.addEventListener("pointerdown", function (e) {
    attrape = true; bouge = 0;
    dernierX = e.clientX; dernierY = e.clientY;
    boite.classList.remove("lisse");
    boite.setPointerCapture(e.pointerId);
    if (aide) aide.style.opacity = "0";
  });

  boite.addEventListener("pointermove", function (e) {
    if (!attrape) return;
    var dx = e.clientX - dernierX, dy = e.clientY - dernierY;
    dernierX = e.clientX; dernierY = e.clientY;
    bouge += Math.abs(dx) + Math.abs(dy);
    ry += dx * 0.45;
    rx -= dy * 0.45;
    appliquer();
  });

  function lacher(e) {
    if (!attrape) return;
    attrape = false;
    try { boite.releasePointerCapture(e.pointerId); } catch (err) {}
  }
  boite.addEventListener("pointerup", lacher);
  boite.addEventListener("pointercancel", lacher);

  boite.addEventListener("keydown", function (e) {
    var pas = e.shiftKey ? 25 : 10, pris = true;
    if (e.key === "ArrowLeft") ry -= pas;
    else if (e.key === "ArrowRight") ry += pas;
    else if (e.key === "ArrowUp") rx -= pas;
    else if (e.key === "ArrowDown") rx += pas;
    else if (e.key === "Enter" || e.key === " ") ouvrirBoite();
    else pris = false;
    if (pris) { e.preventDefault(); boite.classList.add("lisse"); appliquer(); }
  });

  boite.addEventListener("click", function () { if (bouge < 8) ouvrirBoite(); });
  boite.addEventListener("dragstart", function (e) { e.preventDefault(); });
  }

  /* ---------------------------------------------------------------------
     2. L'ouverture : le rabat, puis la plaquette qui sort, puis l'écran.
     --------------------------------------------------------------------- */
  var rendreLeFocus = null, minuteries = [];

  function ouvrirBoite() {
    if (!tiroir.hidden) return;
    rendreLeFocus = document.activeElement;
    montrer(vuePlaquette);
    if (!boite) { afficherTiroir(); return; }
    if (!douce) { boite.classList.add("ouverte", "sort"); afficherTiroir(); return; }
    boite.classList.add("ouverte");
    minuteries.push(setTimeout(function () { boite.classList.add("sort"); }, 330));
    minuteries.push(setTimeout(afficherTiroir, 980));
  }

  function afficherTiroir() {
    tiroir.hidden = false;
    document.body.style.overflow = "hidden";
    // Le panneau grandit depuis la boîte, ou depuis le bouton quand il n'y a pas de boîte
    var depuis = boite || ouvrir;
    if (depuis) {
      var pan = panneau.getBoundingClientRect(), bte = depuis.getBoundingClientRect();
      panneau.style.transformOrigin =
        (bte.left + bte.width / 2 - pan.left) + "px " +
        (bte.top + bte.height / 2 - pan.top) + "px";
    }
    boutonFermer.focus();
  }

  function fermerBoite() {
    minuteries.forEach(clearTimeout); minuteries = [];
    tiroir.hidden = true;
    document.body.style.overflow = "";
    if (boite) {
      boite.classList.remove("sort");
      setTimeout(function () { boite.classList.remove("ouverte"); }, douce ? 420 : 0);
    }
    if (rendreLeFocus && rendreLeFocus.focus) rendreLeFocus.focus();
  }

  if (ouvrir) ouvrir.addEventListener("click", ouvrirBoite);
  boutonFermer.addEventListener("click", fermerBoite);
  tiroir.addEventListener("click", function (e) { if (e.target === tiroir) fermerBoite(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !tiroir.hidden) fermerBoite();
  });

  /* ---------------------------------------------------------------------
     3. Les vues : la plaquette, la question, le score.
     --------------------------------------------------------------------- */
  function montrer(vue) {
    vuePlaquette.hidden = vue !== vuePlaquette;
    vueQuestion.hidden  = vue !== vueQuestion;
    if (vue === vuePlaquette) {
      var reste = QUESTIONS.length - reponses.filter(function (r) { return r !== undefined; }).length;
      titreTiroir.textContent = "Plaquette de " + QUESTIONS.length + " questions";
      sousTitre.textContent = reste === QUESTIONS.length
        ? "Prises telles quelles dans l'application. Appuie sur une alvéole."
        : (reste ? "Il t'en reste " + reste + "." : "Plaquette terminée.");
    }
  }

  function lettre(i) { return String.fromCharCode(65 + i); }

  function echappe(t) {
    return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function afficherQuestion(n) {
    var q = QUESTIONS[n];
    titreTiroir.textContent = "Question " + (n + 1) + " sur " + QUESTIONS.length;
    sousTitre.textContent = "Choisis ta réponse.";

    var html = '<p class="source">' + echappe(q.m) + "</p>";
    html += '<h3 class="enonce" tabindex="-1">' + echappe(q.e) + "</h3>";
    html += '<ol class="choix">';
    for (var i = 0; i < q.r.length; i++) {
      html += '<li><button type="button" class="choix-bouton" data-i="' + i + '">' +
              '<span class="lettre">' + lettre(i) + "</span>" +
              '<span class="texte">' + echappe(q.r[i]) + "</span></button></li>";
    }
    html += "</ol>";
    html += '<div class="verdict" hidden></div>';
    vueQuestion.innerHTML = html;
    montrer(vueQuestion);
    vueQuestion.querySelector(".enonce").focus();

    var boutons = Array.prototype.slice.call(vueQuestion.querySelectorAll(".choix-bouton"));
    boutons.forEach(function (bouton) {
      bouton.addEventListener("click", function () {
        var choisi = Number(bouton.dataset.i);
        if (reponses[n] !== undefined) return;
        reponses[n] = choisi;
        corriger(n, choisi, boutons);
      });
    });
  }

  function bonneReponse(q) {
    return Array.isArray(q.b) ? q.b[0] : q.b;
  }

  function corriger(n, choisi, boutons) {
    var q = QUESTIONS[n];
    var bonne = bonneReponse(q);
    boutons.forEach(function (bouton, i) {
      bouton.disabled = true;
      if (i === bonne) bouton.classList.add("juste");
      else if (i === choisi) bouton.classList.add("faux");
    });

    var reste = [];
    for (var k = 0; k < QUESTIONS.length; k++) if (reponses[k] === undefined) reste.push(k);

    var verdict = vueQuestion.querySelector(".verdict");
    var html = '<p class="jugement ' + (choisi === bonne ? "bon" : "rate") + '">' +
               (choisi === bonne ? "Bonne réponse." : "Raté.") + "</p>";
    html += '<p class="explication"><b>Pourquoi :</b> ' + echappe(q.x) + "</p>";
    html += '<p class="suite">';
    html += reste.length
      ? '<button type="button" class="comprime" data-suivante>Question suivante</button>'
      : '<button type="button" class="comprime" data-score>Voir mon score</button>';
    html += '<button type="button" class="retour" data-retour>Revenir à la plaquette</button></p>';
    verdict.innerHTML = html;
    verdict.hidden = false;

    var suiv = verdict.querySelector("[data-suivante]");
    if (suiv) suiv.addEventListener("click", function () {
      alveoles[reste[0]].setAttribute("aria-pressed", "true");
      afficherQuestion(reste[0]);
    });
    var sc = verdict.querySelector("[data-score]");
    if (sc) sc.addEventListener("click", afficherScore);
    verdict.querySelector("[data-retour]").addEventListener("click", function () {
      montrer(vuePlaquette); boutonFermer.focus();
    });
    verdict.querySelector(".jugement").focus();
  }

  function afficherScore() {
    var bons = 0;
    for (var i = 0; i < QUESTIONS.length; i++) if (reponses[i] === bonneReponse(QUESTIONS[i])) bons++;
    var sur = QUESTIONS.length;
    var mot;
    if (bons === sur) mot = "Sans faute. Tu n'as pas besoin de nous, mais reviens quand même.";
    else if (bons >= sur - 1) mot = "Solide. L'application, c'est ça, mais sur 6 144 questions.";
    else if (bons >= sur / 2) mot = "Pas mal. C'est exactement le niveau où réviser fait gagner des points.";
    else mot = "Aïe. Bonne nouvelle : c'est fait pour ça.";

    titreTiroir.textContent = "Ton score";
    sousTitre.textContent = "Sur six questions tirées de vrais cours.";
    vueQuestion.innerHTML =
      '<p class="score" tabindex="-1"><b>' + bons + "</b> / " + sur + "</p>" +
      '<p class="score-mot">' + mot + "</p>" +
      '<p class="suite">' +
      '<a class="comprime" href="' + (window.LIEN_SORTIE || "index.html#sortie") + '">Préviens-moi à la sortie</a>' +
      '<button type="button" class="retour" data-rejouer>Refaire la plaquette</button></p>';
    montrer(vueQuestion);
    vueQuestion.querySelector(".score").focus();
    vueQuestion.querySelector("[data-rejouer]").addEventListener("click", function () {
      reponses = [];
      alveoles.forEach(function (a) { a.setAttribute("aria-pressed", "false"); });
      montrer(vuePlaquette);
      boutonFermer.focus();
    });
  }

  alveoles.forEach(function (bouton, i) {
    bouton.addEventListener("click", function () {
      bouton.setAttribute("aria-pressed", "true");
      setTimeout(function () { afficherQuestion(i); }, douce ? 260 : 0);
    });
  });
})();

/* Anciens liens de la version précédente du site */
(function () {
  var cibles = { "#tarifs": "tarifs.html", "#contenu-boite": "tarifs.html", "#aide": "aide.html",
                 "#contenu": "fonctionnalites.html", "#notice": "fonctionnalites.html" };
  if (cibles[location.hash]) location.replace(cibles[location.hash]);
})();

/* =============================================================================
   L'ordonnance : le tampon tombe, puis on part créer son compte avec l'adresse saisie.
   ========================================================================== */
(function () {
  var form = document.getElementById("ordonnance");
  if (!form) return;
  var confirmation = document.getElementById("confirmation");
  form.addEventListener("submit", function (e) {
    if (!form.checkValidity()) return;          // le navigateur affiche son message
    e.preventDefault();
    form.classList.add("delivre");
    if (confirmation) confirmation.hidden = false;
    var email = form.querySelector("input[type=email]").value.trim();
    var suite = "app/?inscription=1&email=" + encodeURIComponent(email);
    var reduit = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(function () { location.href = suite; }, reduit ? 0 : 900);
  });
})();

/* =============================================================================
   La bibliothèque : on attrape un livre, il sort du rayon et s'ouvre à l'écran.
   La page doit définir LIVRES : { identifiant: {nom, annee, semestre, couleur,
   page, nbQ, cours:[{p: partie, o: ordre, t: titre, n: nb questions}]} }
   ========================================================================== */
(function () {
  "use strict";
  var LIVRES = window.LIVRES;
  var panneau = document.getElementById("livre-ouvert");
  var pages = document.getElementById("pages");
  if (!LIVRES || !panneau || !pages) return;

  var titre = document.getElementById("t-livre");
  var sousTitre = document.getElementById("st-livre");
  var refermer = document.getElementById("refermer");
  var douce = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var livres = Array.prototype.slice.call(document.querySelectorAll(".livre"));
  var sorti = null, retour = null, minuterie = null;

  function ech(t) {
    return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function ord(n) { return n === 1 ? "1<sup>re</sup>" : n + "<sup>e</sup>"; }
  function nf(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }

  function listeCours(l) {
    if (!l.cours.length) {
      return '<h4>Sommaire</h4><p class="rien"><b>Ça arrive 🚀</b> Les QCM de cette matière sont en cours d\'écriture. ' +
             "Les matières s'ajoutent au fil des semestres, à partir des cours réellement distribués en faculté. " +
             'Laisse ton adresse et tu sauras quand celle-ci arrive.</p>' +
             '<p class="actions"><a class="comprime" href="#sortie" data-ferme-livre>Préviens-moi à la sortie</a></p>';
    }
    var parties = [], courante = null;
    l.cours.forEach(function (c) {
      if (!courante || courante.nom !== c.p) { courante = { nom: c.p, liste: [] }; parties.push(courante); }
      courante.liste.push(c);
    });
    var html = "<h4>Sommaire — " + l.cours.length + " cours</h4><div class=\"defile\">";
    parties.forEach(function (pt) {
      html += '<div class="partie-livre">';
      if (pt.nom) html += "<h5>" + ech(pt.nom) + " — " + pt.liste.length + " cours</h5>";
      html += "<ol>";
      pt.liste.forEach(function (c) {
        html += '<li><span class="num">' + (c.o < 10 ? "0" + c.o : c.o) + "</span>" +
                '<span class="titre-cours">' + ech(c.t) + "</span>" +
                '<span class="nb">' + c.n + "</span></li>";
      });
      html += "</ol></div>";
    });
    html += "</div>";
    return html;
  }

  function ouvrirLivre(cle, bouton) {
    var l = LIVRES[cle];
    if (!l) return;
    retour = bouton;
    titre.textContent = l.nom;
    sousTitre.innerHTML = ord(l.annee) + " année, semestre " + l.semestre +
      (l.cours.length ? " — " + l.cours.length + " cours, " + nf(l.nbQ) + " questions" : " — ça arrive 🚀");

    var gauche = '<div class="page-gauche" style="--teinte-livre: ' + l.couleur + '">' +
      '<div class="bandeau"></div>' +
      '<p class="annee-livre">' + ord(l.annee) + " année — Semestre " + l.semestre + "</p>" +
      "<h3>" + ech(l.nom) + "</h3>" +
      '<div class="chiffres">' +
        "<div><span>Cours</span><b>" + (l.cours.length || "—") + "</b></div>" +
        "<div><span>Questions</span><b>" + (l.nbQ ? nf(l.nbQ) : "—") + "</b></div>" +
        "<div><span>Premier cours</span><b>" + (l.cours.length ? "Gratuit" : "—") + "</b></div>" +
      "</div>";
    if (l.page) {
      gauche += '<p class="actions"><a class="comprime" href="' + l.page + '">Voir la matière</a></p>';
    }
    gauche += "</div>";

    pages.innerHTML = gauche + '<div class="page-droite">' + listeCours(l) + "</div>";
    panneau.hidden = false;
    document.body.style.overflow = "hidden";

    var pan = panneau.querySelector(".tiroir-panneau");
    var r = bouton.getBoundingClientRect(), pr = pan.getBoundingClientRect();
    pan.style.transformOrigin = (r.left + r.width / 2 - pr.left) + "px " +
                                (r.top + r.height / 2 - pr.top) + "px";
    refermer.focus();

    Array.prototype.forEach.call(pages.querySelectorAll("[data-ferme-livre]"), function (a) {
      a.addEventListener("click", fermerLivre);
    });
  }

  function fermerLivre() {
    panneau.hidden = true;
    document.body.style.overflow = "";
    if (sorti) { sorti.classList.remove("sorti"); sorti = null; }
    if (retour && retour.focus) retour.focus();
  }

  livres.forEach(function (bouton) {
    bouton.addEventListener("click", function () {
      if (sorti) sorti.classList.remove("sorti");
      sorti = bouton;
      bouton.classList.add("sorti");
      clearTimeout(minuterie);
      minuterie = setTimeout(function () {
        ouvrirLivre(bouton.dataset.livre, bouton);
      }, douce ? 340 : 0);
    });
  });

  refermer.addEventListener("click", fermerLivre);
  panneau.addEventListener("click", function (e) { if (e.target === panneau) fermerLivre(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !panneau.hidden) fermerLivre();
  });
})();
