"""Lesen von CMU-Motion-Capture-Daten (ASF-Skelett, AMC-Bewegung) ohne Fremdbibliotheken außer numpy.

Quelle der Daten: CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), frei nutzbar,
auch in kommerziellen Produkten; die Rohdaten selbst dürfen nicht weiterverkauft werden.
Weltrotation eines Knochens = Eltern · C · Euler(Bewegung) · C⁻¹ (Acclaim-Format).
"""
import numpy as np

EINHEIT = (1 / 0.45) * 2.54 / 100          # ASF-Längeneinheit in Metern (length 0.45, Zoll)


def euler_xyz(rx, ry, rz):
    """Rotationsmatrix Rz·Ry·Rx (Winkel in Grad), wie im Acclaim-Format."""
    x, y, z = np.radians([rx, ry, rz])
    cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rz @ Ry @ Rx


class Skelett:
    def __init__(self, pfad):
        self.knochen = {}; self.kinder = {'root': []}; self.reihenfolge = []
        zeilen = [z.strip() for z in open(pfad, errors='ignore')]
        i = 0; abschnitt = None
        while i < len(zeilen):
            z = zeilen[i]
            if z.startswith(':'): abschnitt = z.split()[0]
            if abschnitt == ':bonedata' and z == 'begin':
                b = {'dof': []}
                i += 1
                while zeilen[i] != 'end':
                    t = zeilen[i].split()
                    if t[0] == 'name': b['name'] = t[1]
                    elif t[0] == 'direction': b['richtung'] = np.array(list(map(float, t[1:4])))
                    elif t[0] == 'length': b['laenge'] = float(t[1])
                    elif t[0] == 'axis': b['C'] = euler_xyz(*map(float, t[1:4]))
                    elif t[0] == 'dof': b['dof'] = t[1:]
                    i += 1
                self.knochen[b['name']] = b; self.kinder[b['name']] = []
            if abschnitt == ':hierarchy' and z not in ('begin', 'end') and not z.startswith(':'):
                t = z.split()
                for k in t[1:]: self.kinder[t[0]].append(k)
            i += 1
        def lauf(n):
            for k in self.kinder.get(n, []): self.knochen[k]['eltern'] = n; self.reihenfolge.append(k); lauf(k)
        lauf('root')


def lies_amc(pfad):
    frames, akt = [], None
    for z in open(pfad, errors='ignore'):
        t = z.split()
        if not t or z.startswith(('#', ':')): continue
        if len(t) == 1 and t[0].isdigit(): akt = {}; frames.append(akt); continue
        if akt is not None: akt[t[0]] = list(map(float, t[1:]))
    return frames


def pose(sk, frame):
    """Weltmatrizen (3×3) und Gelenkpositionen (Meter, y oben) für einen Frame. Rückgabe: {name: (R, start, ende)}."""
    r = frame['root']
    Rr = euler_xyz(r[3], r[4], r[5]); pr = np.array(r[0:3]) * EINHEIT
    erg = {'root': (Rr, pr, pr)}
    for n in sk.reihenfolge:
        b = sk.knochen[n]; Re, _, start = erg[b['eltern']]
        w = {'rx': 0.0, 'ry': 0.0, 'rz': 0.0}
        for d, v in zip(b['dof'], frame.get(n, [])): w[d] = v
        R = Re @ b['C'] @ euler_xyz(w['rx'], w['ry'], w['rz']) @ b['C'].T
        ende = start + R @ b['richtung'] * b['laenge'] * EINHEIT
        erg[n] = (R, start, ende)
    return erg
