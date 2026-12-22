/* PharmaKix — barème du concours de l'internat.
   Règle officielle, distincte de la notation du reste du site :
   - QRU : 2 points si la seule bonne proposition est cochée, 0 sinon.
   - QCM : on compte une erreur par bonne réponse oubliée et une par mauvaise réponse cochée,
     puis 0, 1, 2 ou au moins 3 erreurs valent respectivement 2, 1, 0,4 et 0 point.
   - Une copie blanche vaut toujours 0, même si la clé ne contient qu'une seule lettre.
   Le calcul doit rester identique côté serveur : ce fichier sert à l'affichage,
   la note qui fait foi est celle que renvoie la base. */
"use strict";

const BAREME_POINTS = [2, 1, 0.4];        // 0, 1 puis 2 erreurs ; au-delà, 0

/* Nombre d'erreurs : oublis + cochées à tort. */
function erreursInternat(bonnes, choix) {
  const b = new Set(bonnes), c = new Set(choix);
  let n = 0;
  for (const i of b) if (!c.has(i)) n++;
  for (const i of c) if (!b.has(i)) n++;
  return n;
}

/* Note d'une question, sur 2 points. */
function noteInternat(type, bonnes, choix) {
  const c = Array.isArray(choix) ? choix : [];
  if (!c.length) return 0;                                   // blanc : toujours zéro
  const e = erreursInternat(bonnes, c);
  if (type === "qru") return e ? 0 : 2;
  return e < BAREME_POINTS.length ? BAREME_POINTS[e] : 0;
}

/* Total d'une copie, et le détail question par question. */
function noterCopie(questions, reponses) {
  const detail = questions.map((q) => ({
    id: q.id,
    points: noteInternat(q.type, q.bonnes, reponses[q.id]),
    blanc: !(reponses[q.id] || []).length
  }));
  return { points: detail.reduce((s, d) => s + d.points, 0), sur: questions.length * 2, detail };
}

/* Lettres d'une clé, pour l'affichage : [0,2,4] donne « A, C et E ». */
function lettresInternat(indices) {
  const l = [...indices].sort((a, b) => a - b).map((i) => "ABCDE"[i]);
  if (!l.length) return "aucune";
  return l.length === 1 ? l[0] : l.slice(0, -1).join(", ") + " et " + l[l.length - 1];
}
