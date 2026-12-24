#!/usr/bin/env python3
"""Erzeugt src/platz-daten.js und texturen/{platz,umgebung}.webp aus amtlichen Daten des Landes Berlin.

Quellen (Geoportal Berlin, Datenlizenz Deutschland - Zero - Version 2.0, https://www.govdata.de/dl-de/zero-2-0):
  LoD2-Gebaeudemodell  https://gdi.berlin.de/data/a_lod2/atom/LoD2_394_5818.zip
  TrueDOP 2024         https://gdi.berlin.de/services/wms/truedop_2024  (0,2 m)
  Oberflaechenmodell   https://gdi.berlin.de/data/bdom/atom/394_5818.zip  (2026, 1 m; Hoehen daraus stehen fest im Code)
Aufruf: python3 werkzeuge/geodaten.py <ordner-fuer-rohdaten>   (fehlende Rohdaten werden geladen; braucht numpy und Pillow)

Arena-System: Ursprung Eismitte, x zur Hartmut-Nickel-Kurve, z zur Warschauer Strasse, y ueber Strasse (36,8 m NHN).
Die Gebaeudeachse (59,0 Grad) stammt aus den LoD2-Kanten; die Lage der Eismitte aus dem Dachrechteck (+/- 2 m).
"""
import io, json, math, os, sys, urllib.request, zipfile
from xml.etree import ElementTree as ET
import numpy as np
from PIL import Image

ROH = sys.argv[1] if len(sys.argv) > 1 else 'roh'; HIER = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
W = math.radians(59.0); C0 = (394376.4, 5818496.0); U = (math.cos(W), math.sin(W)); V = (math.sin(W), -math.cos(W)); NHN = 36.8
def lok(e, n): a, b = e - C0[0], n - C0[1]; return a * U[0] + b * U[1] - 2.0, a * V[0] + b * V[1] + 1.05
def welt(x, z): x, z = x + 2.0, z - 1.05; return C0[0] + x * U[0] + z * V[0], C0[1] + x * U[1] + z * V[1]

def laden(name, url):
    p = os.path.join(ROH, name)
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p), exist_ok=True); print('lade', url)
        with urllib.request.urlopen(url, timeout=120) as r, open(p, 'wb') as f: f.write(r.read())
    return p

# ---------- Gebaeude ----------
NS = {'b': 'http://www.opengis.net/citygml/building/1.0', 'g': 'http://www.opengis.net/gml'}
GID = '{http://www.opengis.net/gml}id'
# Arbeitsname je Gebaeude (letzte Stellen der LoD2-Kennung): steuert nur das Fassadenmuster
TYP = {'2dR0012t': 'hotel', '2dR00138': 'kino', '2dR0014c': 'buero', '2dR0014d': 'buero', '2dR0013i': 'musik', '1Zd0000g': 'turm', '45z0001p': 'mall', '3mK0004d': 'park', '3mK0004f': 'park', '53f0000D': 'park'}
ARENA = ('2000060P', 'Nw000045')
# Arena-Bauteile aus dem Gebaeudemodell, die fertig uebernommen werden (letzte Stellen der Kennung: Wandart, oben = hebt sich mit dem Dach)
ARENATEILE = {'QLoaGU4D': 'treppe', '2le0n5Cg': 'treppe', 'hvj0Ogg7': 'kubus', 'D7vc5Qqw': 'kubus', '7eww9Wzd': 'stein', 'co3T3mpC': 'stein', 'jkI7yQex': 'ring', '9DKjSO09': 'hof', 'pS3jpLFr': 'oben'}
# Nach dem Gebaeudemodell fertig geworden, im Hoehenmodell DOM1 (2026) vorhanden: Grundriss und Hoehe dort abgelesen
NEU = [('glas', [(102.5, 284), (103, 277.5), (124, 272.5), (140.5, 272.5), (153.5, 316), (153.5, 326), (118, 331.5), (114.5, 330)], 138.0),
       ('haus', [(-284, -230), (-279, -257), (-258, -260), (-266, -224), (-270, -224)], 32.8), ('haus', [(198, 352), (210, 344), (225, 345), (228, 355), (206, 370), (202, 372)], 14.3)]

def ring(e):
    v = [float(x) for x in e.find('.//g:posList', NS).text.split()]; return [(v[i], v[i + 1], v[i + 2]) for i in range(0, len(v), 3)][:-1]
def glatt(p, eps):  # Punkte weglassen, die weniger als eps von der Verbindung der Nachbarn abweichen
    p = list(p); i = 0
    while len(p) > 4 and i < len(p):
        a, b, c = p[i - 1], p[i], p[(i + 1) % len(p)]; l = math.hypot(c[0] - a[0], c[2] - a[2]) or 1e-6
        if abs((c[0] - a[0]) * (a[2] - b[2]) - (a[0] - b[0]) * (c[2] - a[2])) / l < eps and abs(b[1] - (a[1] + c[1]) / 2) < .4: p.pop(i)
        else: i += 1
    return p
def haeuser():
    z = zipfile.ZipFile(laden('lod/LoD2_394_5818.zip', 'https://gdi.berlin.de/data/a_lod2/atom/LoD2_394_5818.zip'))
    t = ET.parse(io.BytesIO(z.read([n for n in z.namelist() if n.lower().endswith(('.xml', '.gml'))][0]))); out, arena = [], []
    for b in t.getroot().iter('{http://www.opengis.net/citygml/building/1.0}Building'):
        gruppe = [(b, b.get(GID))] + [(p[0], b.get(GID)) for p in b.findall('b:consistsOfBuildingPart', NS)]
        for teil, haupt in gruppe:
            dach, grund = [], []
            for f in teil.findall('b:boundedBy', NS):
                art = f[0].tag.split('}')[1]
                for p in f[0].iter('{http://www.opengis.net/gml}Polygon'):
                    a = p.find('g:exterior', NS)
                    if a is not None and art in ('RoofSurface', 'GroundSurface'): (dach if art[0] == 'R' else grund).append(ring(a))
            L = lambda r: [(lok(e, n)[0], h - NHN, lok(e, n)[1]) for e, n, h in r]
            art = ARENATEILE.get(teil.get(GID)[-8:])
            if art and dach:
                for g in grund: arena.append({'t': art, 'r': [round(v, 1) for q in glatt([(e, 0, n) for e, _, n in L(g)], .12) for v in (q[0], q[2])], 'h': round(max(q[1] for r in dach for q in L(r)), 1)})
            if not dach or haupt.endswith(ARENA) or teil.get(GID).endswith(ARENA): continue
            dach = [L(r) for r in dach]; grund = [L(r) for r in grund] or [L(dach[0])] if grund else dach
            alle = [q for r in dach for q in r]; mx = sum(q[0] for q in alle) / len(alle); mz = sum(q[2] for q in alle) / len(alle)
            if not (-460 < mx < 330 and -330 < mz < 430) or max(q[1] for q in alle) < 2.5: continue
            typ = TYP.get(haupt[-8:]) or TYP.get(teil.get(GID)[-8:]) or 'haus'
            for g in grund:
                def oben(q):  # Traufhoehe ueber dem Grundrisspunkt
                    d, h = min((math.hypot(q[0] - s[0], q[2] - s[2]), s[1]) for s in alle); return h if d < .3 else max(s[1] for s in alle)
                r = glatt([(q[0], oben(q), q[2]) for q in g], .3); fl = abs(sum(a[0] * c[2] - c[0] * a[2] for a, c in zip(r, r[1:] + r[:1]))) / 2
                if fl < 10: continue
                hs = [round(q[1], 1) for q in r]; eben = max(q[1] for q in alle) - min(q[1] for q in alle) < .5
                o = {'t': typ, 'r': [round(v, 1) for q in r for v in (q[0], q[2])], 'h': hs[0] if len(set(hs)) == 1 or eben else hs}
                if not eben: o['d'] = [[round(v, 1) for q in glatt(p, .3) for v in q] for p in dach]
                out.append(o)
    out += [{'t': t, 'r': [v for q in r for v in q], 'h': h} for t, r, h in NEU]
    return out, arena

# ---------- Luftbild ----------
def mosaik():
    p = os.path.join(ROH, 'mosaik.png')
    if not os.path.exists(p):
        im = Image.new('RGB', (4000, 4000))
        for i in range(2):
            for j in range(2):
                e, n = 394000 + 400 * i, 5818500 - 400 * j
                t = laden(f'wms/t{i}{j}.jpg', f'https://gdi.berlin.de/services/wms/truedop_2024?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=truedop_2024&STYLES=&CRS=EPSG:25833&BBOX={e},{n},{e + 400},{n + 400}&WIDTH=2000&HEIGHT=2000&FORMAT=image/jpeg')
                im.paste(Image.open(t).convert('RGB'), (2000 * i, 2000 * j))
        im.save(p)
    return np.asarray(Image.open(p).convert('RGB')).astype(np.float32)
def retusche(M):
    """Hinter der Arena liegen im Luftbild von 2024 Buchstaben des frueheren Namens. Sie werden mit dem Strassenbelag daneben ueberdeckt."""
    a, b = (71.2, -80.5), (80.4, -43.4); dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz); dx, dz = dx / L, dz / L
    mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; e, n = welt(mx, mz); j0, i0 = int((e - 394000) / .2), int((5818900 - n) / .2); R = 130
    I, J = np.mgrid[i0 - R:i0 + R, j0 - R:j0 + R]; X, Z = lok(394000 + (J + .5) * .2, 5818900 - (I + .5) * .2)
    s, q = (X - a[0]) * dx + (Z - a[1]) * dz, (X - a[0]) * dz - (Z - a[1]) * dx                       # laengs, quer (+ = zu den Gleisen)
    d = 4.6; E, N = welt(X - dz * d, Z + dx * d); Q = M[np.floor((5818900 - N) / .2).astype(int), np.floor((E - 394000) / .2).astype(int)].copy()
    k = np.clip(np.minimum.reduce([s / .8, (L - s) / .8, (q + 2.3) / .6, (2.3 - q) / .6]), 0, 1)[..., None]
    M[i0 - R:i0 + R, j0 - R:j0 + R] = M[i0 - R:i0 + R, j0 - R:j0 + R] * (1 - k) + Q * k; return M
def ausschnitt(M, x0, x1, z0, z1, mpp):
    w, h = round((x1 - x0) / mpp), round((z1 - z0) / mpp); k = max(1, round(mpp / .2)); A = np.zeros((h, w, 3), np.float32); innen = None
    X, Z = np.meshgrid(x0 + (np.arange(w) + .5) * mpp, z0 + (np.arange(h) + .5) * mpp); E, N = welt(X, Z)
    for a in range(k):
        for b in range(k):
            uu = (E - 394000) / .2 - .5 + a - (k - 1) / 2; vv = (5818900 - N) / .2 - .5 + b - (k - 1) / 2
            i = np.clip(np.floor(vv).astype(int), 0, 3998); j = np.clip(np.floor(uu).astype(int), 0, 3998); fu = (uu - j)[..., None].clip(0, 1); fv = (vv - i)[..., None].clip(0, 1)
            A += (M[i, j] * (1 - fu) + M[i, j + 1] * fu) * (1 - fv) + (M[i + 1, j] * (1 - fu) + M[i + 1, j + 1] * fu) * fv
    A /= k * k; innen = (E >= 394000) & (E <= 394800) & (N >= 5818100) & (N <= 5818900); A[~innen] = (92, 95, 96)
    return Image.fromarray(A.clip(0, 255).astype(np.uint8))

js = lambda o: json.dumps(o, separators=(',', ':')).replace('"t"', 't').replace('"r"', 'r').replace('"h"', 'h').replace('"d"', 'd')
if __name__ == '__main__':
    H, A = haeuser(); PL = (-245, 85, -84, 84); UM = (-330, 200, -255, 255)
    with open(os.path.join(HIER, 'src/platz-daten.js'), 'w') as f:
        f.write('// Erzeugt von werkzeuge/geodaten.py aus dem LoD2-Gebaeudemodell des Landes Berlin (dl-de-zero-2.0). Nicht von Hand aendern.\n'
                '// t Fassadentyp, r Grundriss [x,z,...], h Traufhoehe(n) in m ueber Strasse, d Dachflaechen [x,y,z,...] bei nicht ebenen Daechern\n')
        f.write('export const PLATZBILD=' + json.dumps(PL) + ',UMGEBUNG=' + json.dumps(UM) + ';\nexport const HAEUSER=' + js(H) + ';\n// Bauteile der Arena: t Wandart, r Grundriss, h Hoehe\nexport const ARENATEILE=' + js(A) + ';\n')
    M = retusche(mosaik()); os.makedirs(os.path.join(HIER, 'texturen'), exist_ok=True)
    ausschnitt(M, *PL, .2).save(os.path.join(HIER, 'texturen/platz.webp'), quality=72, method=6); ausschnitt(M, *UM, .52).save(os.path.join(HIER, 'texturen/umgebung.webp'), quality=60, method=6)
    for n in ('src/platz-daten.js', 'texturen/platz.webp', 'texturen/umgebung.webp'): print(n, os.path.getsize(os.path.join(HIER, n)) // 1024, 'KB')
    from collections import Counter; print(len(H), 'Gebaeudeteile', Counter(h['t'] for h in H))
