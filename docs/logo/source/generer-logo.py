"""Génère les SVG du logo Parasport Manager (piste B « L'élan », choisie par Alex le 6 décembre 2026).

Pourquoi un script plutôt que des fichiers dessinés à la main : le symbole est
défini par quelques nombres (centre, rayon, angles de l'ouverture). Les garder
ici permet de refaire toutes les variantes d'un coup si une valeur change.
Le nom est converti en tracés depuis la police Lexend du site, pour que les
SVG s'affichent pareil partout, même sans la police installée.

Usage (depuis la racine du dépôt) :
    pip install fonttools brotli
    python3 docs/logo/source/generer-logo.py
Les PNG de public/ se rendent ensuite depuis ces SVG (voir docs/LOGO.md).
"""
import math, os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
DOCS = os.path.join(ROOT, "docs", "logo")
PUBLIC = os.path.join(ROOT, "public")

INK, INK_DARK = "#16181B", "#ECEDEF"          # encre de la refonte (docs/DESIGN.md)
GRAY, GRAY_DARK = "#575E67", "#A2A8B0"        # « Manager » en gris
ACCENT = "#12A08C"                             # couleur de la plateforme, le point seulement
WHITE, BLACK = "#FFFFFF", "#000000"

# Grille de 64 : anneau ouvert en haut à droite, point qui s'en échappe.
CX, CY, R, STROKE = 30, 34, 18, 10            # le dessin est centré sur (32, 32)
GAP_FROM, GAP_TO = 12, 78                     # angles (degrés) des deux bouts de l'anneau
DOT_DIST, DOT_R, DOT_ANGLE = 27, 7.5, 45


def _pt(r, a):
    a = math.radians(a)
    return CX + r * math.cos(a), CY - r * math.sin(a)


def ring_path():
    s, e = _pt(R, GAP_TO), _pt(R, GAP_FROM)
    return f"M{s[0]:.2f} {s[1]:.2f}A{R} {R} 0 1 0 {e[0]:.2f} {e[1]:.2f}"


DOT = _pt(DOT_DIST, DOT_ANGLE)


def symbol(ring, dot, tx=0, ty=0, scale=1):
    g = f'<g transform="translate({tx:g} {ty:g}) scale({scale:g})">' if (tx or ty or scale != 1) else "<g>"
    return (g + f'<path d="{ring_path()}" fill="none" stroke="{ring}" stroke-width="{STROKE}" stroke-linecap="round"/>'
            f'<circle cx="{DOT[0]:.2f}" cy="{DOT[1]:.2f}" r="{DOT_R}" fill="{dot}"/></g>')


def text_path(font_file, text, x, baseline, size):
    font = TTFont(font_file)
    gs, cmap, hmtx = font.getGlyphSet(), font.getBestCmap(), font["hmtx"]
    upm = font["head"].unitsPerEm
    k = size / upm
    out = []
    for ch in text:
        name = cmap[ord(ch)]
        pen = SVGPathPen(gs)
        gs[name].draw(TransformPen(pen, (k, 0, 0, -k, x, baseline)))
        out.append(pen.getCommands())
        x += hmtx[name][0] * k
    return " ".join(c for c in out if c), x


FONTS = os.path.join(ROOT, "src", "app", "fonts")
SEMI = os.path.join(FONTS, "lexend-latin-600-normal.woff2")
REG = os.path.join(FONTS, "lexend-latin-400-normal.woff2")


def lockup(ring, dot, word1, word2):
    size, baseline, x0 = 30, 46, 74
    p1, x = text_path(SEMI, "Parasport", x0, baseline, size)
    x += size * 0.28
    p2, x = text_path(REG, "Manager", x, baseline, size)
    width = math.ceil(x + 2)
    body = symbol(ring, dot) + f'<path d="{p1}" fill="{word1}"/><path d="{p2}" fill="{word2}"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} 64" role="img" aria-label="Parasport Manager">{body}</svg>\n'


def sym_svg(ring, dot):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Parasport Manager">{symbol(ring, dot)}</svg>\n'


def write(path, content):
    with open(path, "w", encoding="utf-8") as f:
        f.write(content)


os.makedirs(DOCS, exist_ok=True)
write(os.path.join(DOCS, "symbole-clair.svg"), sym_svg(INK, ACCENT))
write(os.path.join(DOCS, "symbole-sombre.svg"), sym_svg(INK_DARK, ACCENT))
write(os.path.join(DOCS, "symbole-noir.svg"), sym_svg(BLACK, BLACK))
write(os.path.join(DOCS, "symbole-blanc.svg"), sym_svg(WHITE, WHITE))
write(os.path.join(DOCS, "parasport-manager-clair.svg"), lockup(INK, ACCENT, INK, GRAY))
write(os.path.join(DOCS, "parasport-manager-sombre.svg"), lockup(INK_DARK, ACCENT, INK_DARK, GRAY_DARK))
write(os.path.join(DOCS, "parasport-manager-noir.svg"), lockup(BLACK, BLACK, BLACK, BLACK))
write(os.path.join(DOCS, "parasport-manager-blanc.svg"), lockup(WHITE, WHITE, WHITE, WHITE))

# Favicon : fond transparent, l'anneau suit le thème du système (clair ou sombre).
write(os.path.join(PUBLIC, "icon.svg"),
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
      f'<style>.r{{stroke:{INK}}}@media (prefers-color-scheme:dark){{.r{{stroke:{INK_DARK}}}}}</style>'
      f'<path class="r" d="{ring_path()}" fill="none" stroke-width="{STROKE}" stroke-linecap="round"/>'
      f'<circle cx="{DOT[0]:.2f}" cy="{DOT[1]:.2f}" r="{DOT_R}" fill="{ACCENT}"/></svg>\n')

# Icône d'application : tuile blanche arrondie, symbole sur environ 62 % de la largeur.
write(os.path.join(DOCS, "source", "icone-application.svg"),
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#FFFFFF"/>'
      + symbol(INK, ACCENT, 51.2, 51.2, 6.4) + "</svg>\n")
# Apple : carré plein (iOS arrondit lui-même).
write(os.path.join(DOCS, "source", "icone-apple.svg"),
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#FFFFFF"/>'
      + symbol(INK, ACCENT, 44.8, 44.8, 6.6) + "</svg>\n")
# Masquable : tout le dessin tient dans la zone sûre (cercle de 80 % du côté).
maskable = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#FFFFFF"/>'
            + symbol(INK, ACCENT, 76.8, 76.8, 5.6) + "</svg>\n")
write(os.path.join(PUBLIC, "icon-maskable.svg"), maskable)
print("ring", ring_path(), "dot", DOT)
