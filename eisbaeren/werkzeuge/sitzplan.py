#!/usr/bin/env python3
"""Schreibt src/sitz-daten.js: jede Reihe jedes Blocks mit Platznummern und Lage in Metern.

Aufruf:  python3 werkzeuge/sitzplan.py <sitze.json>

Eingabe ist eine Liste je Block mit Sitzmittelpunkten und Platznummern ({Block: [[{x, y, n}, ...], ...]}, x/y in PDF-Punkten),
ausgelesen aus einem öffentlichen Vektor-Saalplan (Quelle im README). Der Plan selbst liegt aus Urheberrechtsgründen nicht im Repo.
Der Saalplan zeigt ein Konzert mit Bühne auf der Kurvenseite. Für Eishockey werden
- die Zusatzreihen A bis K vor 201, 202 und 220 weggelassen (dort ist das Eis),
- die Blöcke 210 bis 214 als Spiegelbild der Westseite ergänzt (Reihen 17 bis 24),
- die Reihen 1 und 2 vor Spielerbänken, Strafbänken und Kampfgericht entfernt,
- die Stehplätze der Kurve auf die amtlichen Blockflächen verteilt, zusammen 1.800.
"""
import json, math, sys
from collections import defaultdict

M = 10.68 / 63                      # Meter je PDF-Punkt, an Bande, Reihen und Gängen geeicht
MX, MY = 518.85, 302.3              # Eismitte im Plan
T = {'unten': .87, 'oben': .836}    # Reihentiefe
STEH_T = .433                       # Tiefe einer Stehstufe
STEHPLAETZE = 1800

# Richtungen der Reihenstücke je Block in Grad: Platznummern steigen in diese Richtung, die Normale zeigt vom Eis weg
SEITEN = {'201': [90], '202': [90, 75, 60], '203': [60, 45, 30], '204': [30, 15, 0], '205': [0], '206': [0], '207': [0], '208': [0],
          '209': [0, -15, -30], '215': [-150, -165, 180], '216': [180], '101': [180], '102': [180], '103': [180], '104': [180], '217': [180],
          '218': [180, 165, 150], '219': [150, 135, 120], '220': [120, 105, 90],
          '401': [180], '402': [180], '403': [180], '404': [180], '405': [180], '406': [180, 165], '407': [150, 135], '408': [135, 120],
          '409': [120, 105], '410': [105, 90], '411': [90], '412': [90, 75], '413': [75, 60], '414': [60, 45], '415': [45, 30],
          '416': [15, 0], '417': [0], '418': [0], '419': [0], '420': [0], '421': [0]}
RINGE = {'unten': ['201', '202', '203', '204', '205', '206', '207', '208', '209', '210', '211', '212', '213', '214', '215', '216', '101', '102', '103', '104', '217', '218', '219', '220', '201'],
         'oben': [str(n) for n in range(401, 422)]}
SPIEGEL = {'210': '203', '211': '202', '212': '201', '213': '220', '214': '219'}
# Stehblöcke: innen A, innen B, außen B, außen A in Planpixeln des amtlichen Blockplans (736 px = 60 m), Nordhälfte; die Südhälfte ist gespiegelt
STEH = {'A215': ('G209', [(1547, 527), (1563, 540), (1642, 459), (1563, 404)]), 'C214': ('F210', [(1566, 544), (1602, 604), (1711, 577), (1645, 464)]), 'D212': ('E211', [(1605, 622), (1605, 721), (1721, 721), (1712, 583)])}

rad = math.radians
def achsen(a): return (math.cos(rad(a)), math.sin(rad(a))), (-math.sin(rad(a)), math.cos(rad(a)))
def rang(b): return 'oben' if b[0] == '4' else 'unten'
def falte(a): a = abs(a) % 180; return min(a, 180 - a)          # 0 Längsseite bis 90 Stirnseite
def median(v): v = sorted(v); return v[len(v) // 2]


def lies(pfad):
    roh = json.load(open(pfad)); sitze = defaultdict(set)
    for b, reihen in roh.items():
        for r in reihen:
            for p in r: sitze[b].add((round((p['x'] - MX) * M, 3), round((p['y'] - MY) * M, 3), int(p['n'])))
    return {b: sorted(v) for b, v in sitze.items()}


def linien(sitze):
    """Abstand der Sitzlinie von Reihe 1 zur Eismitte je Richtung, für alle vier Ecken gemeinsam"""
    start = {'unten': {0: 15.92, 15: 21.25, 30: 25.76, 45: 29.17, 60: 31.23, 75: 31.83, 90: 30.83}, 'oben': {0: 37.83, 15: 43.13, 30: 47.65, 45: 51.06, 60: 53.11, 75: 53.71, 90: 52.78}}
    for _ in range(3):
        rest = {'unten': defaultdict(list), 'oben': defaultdict(list)}
        for b, l in sitze.items():
            g = rang(b)
            for x, z, n in l:
                a, r, d = zuordnen(b, x, z, start)
                if 1 <= r <= 23 or g == 'oben': rest[g][falte(a)].append(d)
        for g in start:
            for a in start[g]: start[g][a] += sum(rest[g][a]) / max(1, len(rest[g][a]))
    return start


def zuordnen(b, x, z, linie):
    """Richtung, Reihe und Restabstand eines Sitzes. Der Ring ist ein konvexes Vieleck: Es gilt die Seite, über die der Sitz am weitesten hinausliegt."""
    g = rang(b); best = None
    for a in SEITEN[b]:
        n = achsen(a)[1]; v = n[0] * x + n[1] * z - linie[g][falte(a)]
        if best is None or v > best[1]: best = (a, v)
    a, v = best; r = round(v / T[g]) + 1; return a, r, v - (r - 1) * T[g]


def stuecke(sitze, linie):
    """Je Block Liste [Reihe, Richtung, erste Nummer, Anzahl, Lage, Teilung]; Lage und Teilung in m entlang der Richtung"""
    aus = {}
    for b, l in sitze.items():
        reihen = defaultdict(list)
        for x, z, n in l:
            a, r, d = zuordnen(b, x, z, linie)
            if r >= 1: reihen[r].append((n, a, achsen(a)[0][0] * x + achsen(a)[0][1] * z))
        teile = []
        for r in sorted(reihen):
            v = sorted(reihen[r]); lauf = [v[0]]
            for p, q in zip(v, v[1:]):
                if q[1] != p[1] or q[0] != p[0] + 1 or q[2] - p[2] > .80: teile.append((r, lauf)); lauf = []
                lauf.append(q)
            teile.append((r, lauf))
        aus[b] = []
        for r, lauf in teile:
            k = len(lauf); us = [q[2] for q in lauf]; t = (us[-1] - us[0]) / (k - 1) if k > 1 else .52
            aus[b].append([r, lauf[0][1], lauf[0][0], k, us[0], t, max(abs(u - us[0] - i * t) for i, u in enumerate(us))])
    return aus


def spiegeln(teile):
    """Westblock auf die Kurvenseite spiegeln (x -> -x). Platz 1 liegt vom Eis aus gesehen wieder rechts, also Nummern umkehren."""
    aus = []; je = defaultdict(int)
    for r, a, n, k, u, t, f in teile: je[r] = max(je[r], n + k - 1)
    for r, a, n, k, u, t, f in teile:
        if r < 17: continue
        # Richtung a wird zu -a, die Lage auf der Linie kehrt sich um
        aus.append([r, -a if a != 180 else 180, je[r] + 2 - n - k, k, -(u + (k - 1) * t), t, f])
    return sorted(aus, key=lambda q: (q[0], q[2]))


def ohne_baenke(b, teile):
    aus = []
    for q in teile:
        r, a, n, k, u, t, f = q
        if r <= 2 and b in ('101', '102', '103', '104'): continue
        if r <= 2 and b in ('206', '207'):
            # Strafbänke und Kampfgericht reichen von x = -7,3 bis +7,3 m
            i = [j for j in range(k) if abs(u + j * t) > 7.3]
            if not i: continue
            q = [r, a, n + i[0], len(i), u + i[0] * t, t, f]
        aus.append(q)
    return aus


def stehplaetze():
    """Stehreihen parallel zur Außenkante, Gang von 1,2 m zwischen den Blöcken; Teilung so, dass es zusammen 1.800 Plätze sind"""
    P = lambda p: ((p[0] - 1199) * 60 / 736, (p[1] - 724) * 60 / 736)
    form = {}
    for b, (g, q) in STEH.items():
        ia, ib, ab, aa = map(P, q); w = {'A215': -144, 'C214': -120, 'D212': -90}[b]; R, N = achsen(w)
        form[b] = (g, w, [ia, ib, ab, aa], min(N[0] * p[0] + N[1] * p[1] for p in (ia, ib)), max(N[0] * p[0] + N[1] * p[1] for p in (aa, ab)))
    def reihe(b, r):
        g, w, poly, v0, v1 = form[b]; R, N = achsen(w); v = v0 + (r + .5) * STEH_T
        if v > v1 - .1: return None
        s = []
        for p, q in zip(poly, poly[1:] + poly[:1]):
            dp, dq = N[0] * p[0] + N[1] * p[1] - v, N[0] * q[0] + N[1] * q[1] - v
            if dp * dq < 0: k = dp / (dp - dq); s.append(R[0] * (p[0] + k * (q[0] - p[0])) + R[1] * (p[1] + k * (q[1] - p[1])))
        return (min(s) + .6, max(s) - .6, v) if len(s) == 2 else None
    def zaehle(t, tun=None):
        n = 0
        for b in form:
            r = 0; leer = 0
            while leer < 3 and r < 60:
                q = reihe(b, r); r += 1
                if not q: leer += 1; continue
                k = int((q[1] - q[0]) / t) + 1 if q[1] > q[0] else 0
                if k > 0:
                    n += k
                    if tun: tun(b, r, q, k)
        return n
    lo, hi = .3, .9
    for _ in range(60):
        t = (lo + hi) / 2
        if zaehle(t) * 2 >= STEHPLAETZE: lo = t
        else: hi = t
    t = lo; aus = defaultdict(list); ueber = zaehle(t) - STEHPLAETZE // 2
    zaehle(t, lambda b, r, q, k: aus[b].append([r, q, k]))
    for b in ('D212', 'C214', 'A215'):                              # Rest aus den obersten Reihen nehmen
        for z in reversed(aus[b]):
            if ueber > 0 and z[2] > 3: z[2] -= 1; ueber -= 1
    teile = {}
    for b, l in aus.items():
        g, w, poly, v0, v1 = form[b]; teile[b] = []; teile[g] = []
        for r, (u0, u1, v), k in l:
            m = (u0 + u1) / 2 - (k - 1) * t / 2; teile[b].append([r, w, 1, k, m, t, 0]); teile[g].append([r, -180 - w, 1, k, -(m + (k - 1) * t), t, 0])
    for b in list(form): form[form[b][0]] = (b, -180 - form[b][1], [(x, -z) for x, z in (form[b][2][1], form[b][2][0], form[b][2][3], form[b][2][2])], *form[b][3:])
    return teile, {b: round(f[3], 3) for b, f in form.items()}, t, {b: [[round(v, 2) for v in p] for p in f[2]] for b, f in form.items()}


def buendeln(teile):
    """Gleiche aufeinanderfolgende Reihen zusammenfassen: [von, bis, Richtung, Nummer, Anzahl, Lage, Teilung]"""
    aus = []
    for q in teile:
        for z in reversed(aus):
            if z['bis'] == q[0] - 1 and z['art'] == (q[1], q[2], q[3]) and abs(z['u'][-1] - q[4]) < .035 and abs(z['t'][-1] - q[5]) < .008: z['bis'] = q[0]; z['u'].append(q[4]); z['t'].append(q[5]); break
        else: aus.append({'von': q[0], 'bis': q[0], 'art': (q[1], q[2], q[3]), 'u': [q[4]], 't': [q[5]]})
    return [[z['von'], z['bis'], *z['art'], round(sum(z['u']) / len(z['u']), 2), round(sum(z['t']) / len(z['t']), 3)] for z in aus]


def gaenge(teile):
    """Mittellinie jedes Gangs zwischen Nachbarblöcken: [Rang, A, B, Richtung, Lage, lichte Breite]"""
    aus = []
    for g, ring in RINGE.items():
        for a, b in zip(ring, ring[1:]):
            m = defaultdict(list)
            for r in {q[0] for q in teile[a]} & {q[0] for q in teile[b]}:
                if r == 24 or (g == 'oben' and r > 2): continue     # im Oberrang liegen ab Reihe 3 die Eingänge
                x = max((q for q in teile[a] if q[0] == r), key=lambda q: q[2]); y = min((q for q in teile[b] if q[0] == r), key=lambda q: q[2])
                if x[1] == y[1]: e = x[4] + (x[3] - .5) * x[5]; m[x[1]].append(((e + y[4] - .5 * y[5]) / 2, y[4] - .5 * y[5] - e))
            if m:
                w = max(m, key=lambda k: len(m[k])); aus.append([g, a, b, w, round(median([q[0] for q in m[w]]), 2), round(median([q[1] for q in m[w]]), 2)])
    for b, l in teile.items():                                       # kurze Treppe mit Blockschild in der Mitte der Eckblöcke, Reihen 21 bis 23
        q = [z for z in l if z[0] == 21]
        for x, y in zip(q, q[1:]):
            e = x[4] + (x[3] - .5) * x[5]; w = y[4] - .5 * y[5]
            if x[1] == y[1] and w - e > .8 and rang(b) == 'unten': aus.append(['mitte', b, b, x[1], round((e + w) / 2, 2), round(w - e, 2)])
    return aus


def main():
    sitze = lies(sys.argv[1]); linie = linien(sitze); teile = stuecke(sitze, linie)
    fehler = [abs(zuordnen(b, x, z, linie)[2]) for b, l in sitze.items() for x, z, n in l if 1 <= zuordnen(b, x, z, linie)[1] <= 23]
    print(f'{sum(len(l) for l in sitze.values())} Sitze gelesen, Abweichung von der Reihenlinie im Mittel {sum(fehler) / len(fehler):.3f} m, höchstens {max(fehler):.3f} m')
    print(f'Abweichung von gleichmäßiger Teilung höchstens {max(q[6] for l in teile.values() for q in l if q[0] < 24):.3f} m')
    for b, w in SPIEGEL.items(): teile[b] = spiegeln(teile[w])
    teile = {b: ohne_baenke(b, l) for b, l in teile.items()}
    steh, front, t, flaeche = stehplaetze(); teile.update(steh)
    zahl = {b: sum(q[3] for q in l) for b, l in teile.items()}
    unten = sum(n for b, n in zahl.items() if b[0] in '12'); oben = sum(n for b, n in zahl.items() if b[0] == '4'); st = sum(n for b, n in zahl.items() if b[0] in 'ACDEFG')
    print('Unterrang', unten, 'Oberrang', oben, 'Stehplätze', st, f'(Teilung {t:.3f} m)'); print(zahl)
    gg = gaenge(teile)
    f = lambda v: ('%g' % v).replace('0.', '.', 1) if abs(v) < 1 else '%g' % v
    zeile = lambda q: '[' + ','.join(f(v) for v in q) + ']'
    s = ['// Erzeugt von werkzeuge/sitzplan.py, nicht von Hand ändern. Maße in Metern, Ursprung Eismitte.',
         '// Sitzlinie einer Reihe: Abstand LINIE + (Reihe - 1) * TIEFE vom Ursprung, senkrecht zur Richtung.',
         f'export const TIEFE = {{ unten: {T["unten"]}, oben: {T["oben"]}, steh: {STEH_T} }};',
         '// nach Winkel der Reihe gegen die Längsseite: 0 Längsseite, 90 Stirnseite',
         'export const LINIE = { ' + ', '.join(f'{g}: {{ ' + ', '.join(f'{a}: {v:.2f}' for a, v in l.items()) + ' }' for g, l in linie.items()) + ', steh: { ' + ', '.join(f'{b}: {v:.2f}' for b, v in front.items()) + ' } };',
         '// Stehblöcke der Kurve: Ecken der Blockfläche nach dem Blockplan der Arena',
         'export const STEHFLAECHE = { ' + ', '.join(f'{b}: {json.dumps(q)}' for b, q in flaeche.items()) + ' };',
         '// Gang zwischen zwei Blöcken: [Rang, Block, Block, Richtung, Lage auf der Linie, lichte Breite]',
         'export const GAENGE = [' + ', '.join(f"['{g}', '{a}', '{b}', {w}, {u:g}, {br:g}]" for g, a, b, w, u, br in gg) + '];',
         '// Block: [Reihe von, Reihe bis, Richtung in Grad, erste Platznummer, Anzahl, Lage des ersten Platzes auf der Linie, Platzbreite]',
         'export const SITZE = {']
    ordnung = [b for b in dict.fromkeys(RINGE['unten'] + ['A215', 'C214', 'D212', 'E211', 'F210', 'G209'] + RINGE['oben'])]
    for b in ordnung: s.append(f"  {b if b[0] in 'ACDEFG' else repr(b)}: [" + ', '.join(zeile(q) for q in buendeln(teile[b])) + '],')
    s.append('};'); text = '\n'.join(s) + '\n'; ziel = __file__.rsplit('/', 2)[0] + '/src/sitz-daten.js' if '/' in __file__ else '../src/sitz-daten.js'
    open(ziel, 'w').write(text); print(ziel, len(text), 'Zeichen')


if __name__ == '__main__': main()
