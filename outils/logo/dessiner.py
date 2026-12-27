#!/usr/bin/env python3
"""Dessine l'icône et la bannière télé (d'après le logo Échappatoire) avec Chrome. Lancer : python3 outils/logo/dessiner.py"""
import math, os, subprocess, tempfile, pathlib
R = pathlib.Path(__file__).resolve().parents[2]
RES = R / 'android-perso/app/src/main/res'
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
C = 54

def pt(r, a):
    a = math.radians(a); return f'{C + r * math.cos(a):.2f},{C + r * math.sin(a):.2f}'
def arc(r, a, b):  # degrés, sens horaire, 0 = droite
    return f'M{pt(r, a)} A{r},{r} 0 {int((b - a) % 360 > 180)} 1 {pt(r, b)}'
def rayon(a, r1, r2): return f'M{pt(r1, a)} L{pt(r2, a)}'
MURS = ' '.join([arc(31, 22, 112), arc(31, 134, 262), arc(31, 284, 322),
                 arc(23.5, 30, 78), arc(23.5, 100, 205), arc(23.5, 228, 312),
                 rayon(112, 23.5, 31), rayon(205, 23.5, 31), rayon(284, 23.5, 31), rayon(78, 16.5, 23.5)])
SERRURE = 'M54,45.2 a5,5 0 0 1 2.7,9.2 l2,8.4 h-9.4 l2,-8.4 a5,5 0 0 1 2.7,-9.2 z'
# La clé entre par la droite, comme sur le logo : tige puis anneau en trèfle.
CLE = ('<path d="M56,50 H72" stroke-width="3.6" stroke-linecap="round"/><path d="M71,45.6 V54.4" stroke-width="3" stroke-linecap="round"/>'
       '<g stroke-width="2.7" fill="none"><circle cx="77" cy="44.8" r="3.7"/><circle cx="77" cy="55.2" r="3.7"/><circle cx="82.2" cy="50" r="3.7"/></g>')

def dessin(mono=False):
    or_ = '#fff' if mono else 'url(#or)'
    mur = '#fff' if mono else 'url(#mur)'
    return f'''<defs>
<linearGradient id="or" gradientUnits="userSpaceOnUse" x1="40" y1="38" x2="80" y2="68"><stop offset="0" stop-color="#fff0b8"/><stop offset=".45" stop-color="#f0c060"/><stop offset="1" stop-color="#c07f2a"/></linearGradient>
<linearGradient id="mur" gradientUnits="userSpaceOnUse" x1="30" y1="24" x2="78" y2="86"><stop offset="0" stop-color="#ffe39a"/><stop offset=".5" stop-color="#e0a94c"/><stop offset="1" stop-color="#a8662a"/></linearGradient>
<mask id="trou" maskUnits="userSpaceOnUse" x="0" y="0" width="108" height="108"><path fill="#fff" d="M0 0h108v108H0z"/><g stroke="#000" fill="none">{CLE.replace('stroke-width="3.6"','stroke-width="8"').replace('stroke-width="3"','stroke-width="7"').replace('stroke-width="2.7"','stroke-width="7"').replace('<circle','<circle fill="#000"')}</g></mask>
<mask id="serrure" maskUnits="userSpaceOnUse" x="0" y="0" width="108" height="108"><path fill="#fff" d="M0 0h108v108H0z"/><path fill="#000" d="{SERRURE}"/></mask></defs>
<g mask="url(#trou)"><path d="{MURS}" fill="none" stroke="{mur}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></g>
<circle cx="54" cy="54" r="15" fill="{or_}" mask="url(#serrure)"/>{'' if mono else f'<path d="{SERRURE}" fill="#12061f"/>'}
<g stroke="{'#fff' if mono else '#12061f'}" fill="none" {'opacity="0"' if mono else ''}><path d="M56,50 H69" stroke-width="6.4" stroke-linecap="round"/></g>
<g stroke="{or_}" fill="none">{CLE}</g>'''

def svg(contenu, w, h, vb): return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{vb}">{contenu}</svg>'
FOND = f'background:linear-gradient(rgba(13,9,20,.4),rgba(13,9,20,.5)),url({(R / "fond.webp").as_uri()}) center/cover'

def rendre(corps, w, h, sortie, jpeg=False):
    sortie.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as d:
        p = pathlib.Path(d) / 'a.html'
        p.write_text(f'<!doctype html><meta charset="utf-8"><style>*{{margin:0}}body{{width:{w}px;height:{h}px;overflow:hidden;position:relative}}svg{{display:block}}</style>{corps}')
        subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', f'--user-data-dir={d}/c', '--default-background-color=00000000', f'--window-size={w},{h}', f'--screenshot={sortie}', p.as_uri()], check=True, stderr=subprocess.DEVNULL, stdout=subprocess.DEVNULL, timeout=40)
    if jpeg:  # images sans transparence : bien plus légères
        subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '88', sortie, '--out', sortie.with_suffix('.jpg')], check=True, stdout=subprocess.DEVNULL)
        sortie.unlink()

def icone(n, arrondi):  # icône complète, pour le site : la partie visible de l'icône Android
    return f'<div style="width:{n}px;height:{n}px;border-radius:{arrondi};overflow:hidden;{FOND}">{svg(dessin(), n, n, "18 18 72 72")}</div>'

if __name__ == '__main__':
    rendre(svg(dessin(), 432, 432, '0 0 108 108'), 432, 432, RES / 'drawable-xxxhdpi/icone.png')
    rendre(svg(dessin(True), 432, 432, '0 0 108 108'), 432, 432, RES / 'drawable-xxxhdpi/icone_mono.png')
    rendre(f'<div style="width:432px;height:432px;{FOND}"></div>', 432, 432, RES / 'drawable-xxxhdpi/icone_fond.png', True)
    rendre(icone(192, '0'), 192, 192, R / 'icone.png')
    rendre(f'''<div style="width:640px;height:360px;{FOND}"><div style="position:absolute;left:24px;top:66px">{svg(dessin(), 228, 228, "20 20 68 68")}</div>
<div style="position:absolute;left:262px;top:112px;font:700 50px/1 Georgia,serif;background:linear-gradient(#fff0b8,#f0c060 55%,#c98d3a);-webkit-background-clip:text;color:transparent;padding:6px 0">Échappatoire</div>
<div style="position:absolute;left:265px;top:192px;font:italic 33px/1 Georgia,serif;color:#efe4ff">la soirée</div></div>''', 640, 360, RES / 'drawable-xhdpi/banniere.png', True)
