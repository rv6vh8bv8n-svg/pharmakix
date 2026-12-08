"""Genere une figure de structure chimique pour les annales.
   mol.py "SMILES" "legende" [largeur] [hauteur]  -> HTML sur la sortie standard
   Ou en import : fig(smiles, legende, w, h) / grille([(smiles, label), ...], legende)
"""
import re, sys
from rdkit import Chem
from rdkit.Chem.Draw import rdMolDraw2D

def _svg(smiles, w=320, h=240, legende_atome=None):
    m = Chem.MolFromSmiles(smiles)
    if m is None:
        raise ValueError("SMILES invalide : " + smiles)
    d = rdMolDraw2D.MolDraw2DSVG(w, h)
    o = d.drawOptions()
    o.clearBackground = False
    o.bondLineWidth = 1.6
    o.minFontSize = 13
    o.maxFontSize = 17
    o.padding = 0.08
    if legende_atome:
        for i, t in legende_atome.items():
            o.atomLabels[i] = t
    rdMolDraw2D.PrepareAndDrawMolecule(d, m)
    d.FinishDrawing()
    s = d.GetDrawingText()
    s = re.sub(r"<\?xml[^>]*\?>\s*", "", s)
    s = re.sub(r"<rect[^>]*style='[^']*opacity:1\.0[^']*fill:#FFFFFF[^']*'[^>]*>\s*</rect>", "", s)
    s = s.replace("<svg ", "<svg role='img' style='width:100%%;max-width:%dpx;height:auto' " % w, 1)
    return s.strip()

def fig(smiles, legende="", w=320, h=240):
    return ('<figure class="schema">\n' + _svg(smiles, w, h) +
            (('\n<figcaption>' + legende + '</figcaption>') if legende else '') + '\n</figure>')

def grille(items, legende="", w=300, h=230):
    """items : liste de (smiles, etiquette). Rend un tableau de structures cote a cote."""
    cells = "".join(
        '<td style="text-align:center;vertical-align:top">' + _svg(s, w, h) +
        ('<div><strong>' + lab + '</strong></div>' if lab else '') + '</td>'
        for s, lab in items)
    return ('<figure class="schema">\n<table><tbody><tr>' + cells + '</tr></tbody></table>' +
            (('\n<figcaption>' + legende + '</figcaption>') if legende else '') + '\n</figure>')

if __name__ == "__main__":
    a = sys.argv[1:]
    print(fig(a[0], a[1] if len(a) > 1 else "",
              int(a[2]) if len(a) > 2 else 320, int(a[3]) if len(a) > 3 else 240))
