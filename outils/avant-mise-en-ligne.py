#!/usr/bin/env python3
"""Contrôles à passer avant chaque mise en ligne de l'espace étudiant.

    python3 outils/avant-mise-en-ligne.py            # vérifie seulement
    python3 outils/avant-mise-en-ligne.py --version  # vérifie puis passe à la version suivante

Ce que ça vérifie, dans l'ordre :
 1. chaque fichier .js se lit sans erreur de syntaxe ;
 2. les scripts de index.html, mis bout à bout dans l'ordre de chargement, ne se redéclarent pas
    entre eux — c'est le défaut qui a cassé l'appli le 10/12 (« initiale » déclaré deux fois) ;
 3. aucune fonction globale n'est appelée sans être définie quelque part (« ecouterDuels
    is not defined ») ;
 4. tous les scripts de index.html figurent dans la coquille du service worker ;
 5. PK_VERSION (maj.js), version.json et le cache du service worker portent le même numéro.

Sort 0 si tout va bien, 1 sinon. Demande node, déjà présent."""

import io, json, os, re, subprocess, sys

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(RACINE, "app")
lire = lambda *p: io.open(os.path.join(*p), encoding="utf-8").read()

def trouver_eslint():
    """ESLint, installé globalement ou dans un node_modules voisin. Facultatif."""
    for essai in (["eslint"], [os.path.join(RACINE, "node_modules", ".bin", "eslint")],
                  [os.path.join("/tmp", "node_modules", ".bin", "eslint")]):
        try:
            if subprocess.run(essai + ["--version"], capture_output=True).returncode == 0:
                return essai
        except OSError:
            continue
    return None


def ou_dans_les_scripts(n, texte, ordre, morceaux):
    """Traduit la ligne 4312 de l'ensemble en « social.js ligne 88 »."""
    debut = 1
    for nom, src in zip(ordre, morceaux):
        lignes = src.count("\n") + 1
        if n < debut + lignes:
            return f"{nom} ligne {n - debut + 1} : {texte}"
        debut += lignes
    return f"ligne {n} : {texte}"


DECLARATION = re.compile(r"^(?:const|let|var|function|async function|class)\s+([A-Za-z_$][\w$]*)", re.M)


def scripts_de_index():
    """Les .js de index.html, dans l'ordre de chargement (les 'defer' s'exécutent dans cet ordre)."""
    html = lire(APP, "index.html")
    noms = re.findall(r'<script[^>]*src="([^"]+\.js)"', html)
    return [n for n in noms if not n.startswith("http")]


def erreur(liste, texte):
    liste.append(texte)
    print("  ✗ " + texte)


def main():
    soucis = []

    # ---- 1. syntaxe de chaque fichier
    print("1. Syntaxe de chaque fichier")
    fichiers = sorted(f for f in os.listdir(APP) if f.endswith(".js"))
    for f in fichiers:
        r = subprocess.run(["node", "--check", os.path.join(APP, f)], capture_output=True, text=True)
        if r.returncode:
            erreur(soucis, f"{f} : {r.stderr.strip().splitlines()[-1][:120]}")
    print(f"  {len(fichiers)} fichiers lus")

    # ---- 2. portée globale partagée
    print("2. Portée globale partagée (redéclarations entre fichiers)")
    ordre = scripts_de_index()
    vu, morceaux = {}, []
    for nom in ordre:
        chemin = os.path.normpath(os.path.join(APP, nom))
        if not os.path.exists(chemin):
            erreur(soucis, f"index.html charge {nom}, qui n'existe pas")
            continue
        src = lire(chemin)
        morceaux.append(src)
        for m in DECLARATION.finditer(src):
            n = m.group(1)
            if n in vu:
                erreur(soucis, f"« {n} » est déclaré dans {vu[n]} puis redéclaré dans {nom}")
            else:
                vu[n] = nom
    print(f"  {len(ordre)} scripts, {len(vu)} noms globaux")

    # ---- 3. fonctions appelées mais jamais définies (ESLint, s'il est là)
    print("3. Fonctions appelées sans être définies")
    eslint = trouver_eslint()
    if not eslint:
        print("  ignoré : ESLint absent (npm install -g eslint pour l'activer)")
    else:
        ensemble = os.path.join(RACINE, "notes", "portee-globale.js")
        io.open(ensemble, "w", encoding="utf-8").write("\n".join(morceaux))
        config = os.path.join(RACINE, "outils", "eslint.config.mjs")
        r = subprocess.run(eslint + ["--config", config, "--no-config-lookup", "--format", "json", ensemble],
                           capture_output=True, text=True)
        os.remove(ensemble)
        try:
            trouvailles = [m for f in json.loads(r.stdout) for m in f["messages"]]
        except (ValueError, KeyError):
            erreur(soucis, "ESLint n'a pas pu s'exécuter : " + (r.stderr.strip().splitlines() or ["sortie vide"])[0][:120])
            trouvailles = []
        for m in trouvailles:
            erreur(soucis, ou_dans_les_scripts(m["line"], m["message"], ordre, morceaux))
        if not trouvailles and r.returncode in (0, 1):
            print("  aucune")

    # ---- 4. coquille du service worker
    print("4. Coquille du service worker")
    sw = lire(APP, "sw.js")
    oublies = [n for n in ordre if not n.startswith("..") and f'"{n}"' not in sw]
    for n in oublies:
        erreur(soucis, f"{n} n'est pas dans la coquille de sw.js (indisponible hors ligne)")
    if not oublies:
        print("  complète")

    # ---- 5. numéros de version cohérents
    print("5. Numéros de version")
    v_sw = re.search(r'CACHE = "pharmakix-v(\d+)"', sw).group(1)
    v_maj = re.search(r'PK_VERSION = "(\d+)"', lire(APP, "maj.js")).group(1)
    v_json = str(json.loads(lire(APP, "version.json"))["version"])
    if not (v_sw == v_maj == v_json):
        erreur(soucis, f"versions différentes : sw.js v{v_sw}, maj.js v{v_maj}, version.json v{v_json}")
    else:
        print(f"  v{v_sw} partout")

    # ---- 6. la CSP couvre bien les domaines appelés par le code
    print("6. Content-Security-Policy")
    entetes = io.open(os.path.join(RACINE, "_headers"), encoding="utf-8").read()
    regles = re.findall(r"Content-Security-Policy: (.+)", entetes)
    if not regles:
        erreur(soucis, "aucune Content-Security-Policy dans _headers")
    else:
        autorises = set(re.findall(r"https://([a-zA-Z0-9._-]+)", " ".join(regles)))
        appeles = set()
        for racine, _, fichiers in os.walk(RACINE):
            if any(p in racine for p in (".git", "node_modules", "annales")):
                continue
            for f in fichiers:
                if not f.endswith((".js", ".html")):
                    continue
                texte = io.open(os.path.join(racine, f), encoding="utf-8", errors="replace").read()
                # Seules les ressources *chargées dans la page* dépendent de la CSP.
                # Un <a href="https://..."> est une navigation : il n'est pas concerné.
                appeles |= set(re.findall(r'\bsrc="https://([a-zA-Z0-9._-]+)', texte))
                appeles |= set(re.findall(r'<link\b[^>]*\bhref="https://([a-zA-Z0-9._-]+)', texte))
                appeles |= set(re.findall(r'fetch\(\s*["\x27`]https://([a-zA-Z0-9._-]+)', texte))
                appeles |= set(re.findall(r'(?:importScripts|new Worker)\(\s*["\x27`]https://([a-zA-Z0-9._-]+)', texte))
        # pharmakix.fr est le site lui-même ; schema.org n'est qu'un identifiant de vocabulaire
        manquants = sorted(appeles - autorises - {"pharmakix.fr", "www.pharmakix.fr", "schema.org"})
        if manquants:
            erreur(soucis, "domaines chargés mais absents de la CSP : " + ", ".join(manquants))
        else:
            print("  %d domaine(s) autorisé(s), aucun appel hors CSP" % len(autorises))

    # ---- bascule de version
    if "--version" in sys.argv and not soucis:
        n = int(v_sw) + 1
        io.open(os.path.join(APP, "sw.js"), "w", encoding="utf-8").write(
            sw.replace(f'CACHE = "pharmakix-v{v_sw}"', f'CACHE = "pharmakix-v{n}"'))
        maj = lire(APP, "maj.js").replace(f'PK_VERSION = "{v_maj}"', f'PK_VERSION = "{n}"')
        io.open(os.path.join(APP, "maj.js"), "w", encoding="utf-8").write(maj)
        io.open(os.path.join(APP, "version.json"), "w", encoding="utf-8").write(
            '{ "version": "%d" }\n' % n)
        print(f"\nVersion passée à v{n} : les onglets déjà ouverts verront le bandeau de rechargement.")

    print()
    if soucis:
        print(f"{len(soucis)} problème(s) — ne pas mettre en ligne.")
        return 1
    print("Tout est bon." + ("" if "--version" in sys.argv else " (ajoute --version avant de mettre en ligne)"))
    return 0


sys.exit(main())
