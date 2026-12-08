"""Chiffre une annale et l'inscrit dans l'index. 
Usage: publier.py <dossier> <id> <fichier.html> <titre> <annee> <rubrique> <disciplines separees par ;> [gratuit]"""
import sys, io, json, os
sys.path.insert(0, '/home/claude/outils')
from chiffre import chiffrer, dechiffrer
import re

dossier, sid, src, titre, annee, rubrique, disc = sys.argv[1:8]
gratuit = len(sys.argv) > 8 and sys.argv[8] == "gratuit"
base = f"/home/claude/pharmakix/app/annales/{dossier}"
html = io.open(src, encoding="utf-8").read().strip()
nb = len(re.findall(r'<article class="ann-q"', html))
io.open(f"{base}/{sid}.json", "w", encoding="utf-8").write(json.dumps(chiffrer({"html": html}), ensure_ascii=False))
assert dechiffrer(f"{base}/{sid}.json")["html"] == html, "aller-retour du chiffrement casse"

p = f"{base}/index.json"
I = json.load(io.open(p, encoding="utf-8"))
I["sessions"] = [s for s in I["sessions"] if s["id"] != sid] + [{
    "id": sid, "titre": titre, "annee": int(annee), "questions": nb,
    "disciplines": [d.strip() for d in disc.split(";") if d.strip()],
    "gratuit": gratuit, "rubrique": rubrique}]
if rubrique not in I.get("rubriques", []):
    I.setdefault("rubriques", []).append(rubrique)
I["sessions"].sort(key=lambda s: (s.get("rubrique",""), -s["annee"], s["id"]), reverse=False)
I["total"] = sum(s["questions"] for s in I["sessions"])
io.open(p, "w", encoding="utf-8").write(json.dumps(I, ensure_ascii=False, indent=1) + "\n")
print(f"{sid} : {nb} questions — index {dossier} : {len(I['sessions'])} sessions, {I['total']} questions")
