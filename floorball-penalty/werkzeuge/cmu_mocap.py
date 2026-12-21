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


# ---------------------------------------------------------------- BVH (CMU-Umwandlung im MotionBuilder-Format)
# Dieselben Aufnahmen gibt es als BVH (z. B. Spiegel auf archive.org, „cmu-mocap-master“). Gelenknamen wie im Modell
# (Hips, LeftUpLeg …), Längeneinheit wie im ASF, Ruhepose = ASF-Ruhepose, erster Frame eine T-Pose.
# BvhSkelett und lies_bvh liefern dieselben Strukturen wie Skelett und lies_amc (ASF-Knochennamen), damit pose() gleich bleibt.
BVH_ASF = {'Hips': 'root', 'LHipJoint': 'lhipjoint', 'LeftUpLeg': 'lfemur', 'LeftLeg': 'ltibia', 'LeftFoot': 'lfoot', 'LeftToeBase': 'ltoes',
           'RHipJoint': 'rhipjoint', 'RightUpLeg': 'rfemur', 'RightLeg': 'rtibia', 'RightFoot': 'rfoot', 'RightToeBase': 'rtoes',
           'LowerBack': 'lowerback', 'Spine': 'upperback', 'Spine1': 'thorax', 'Neck': 'lowerneck', 'Neck1': 'upperneck', 'Head': 'head',
           'LeftShoulder': 'lclavicle', 'LeftArm': 'lhumerus', 'LeftForeArm': 'lradius', 'LeftHand': 'lwrist', 'LeftFingerBase': 'lhand',
           'LeftHandIndex1': 'lfingers', 'LThumb': 'lthumb', 'RightShoulder': 'rclavicle', 'RightArm': 'rhumerus', 'RightForeArm': 'rradius',
           'RightHand': 'rwrist', 'RightFingerBase': 'rhand', 'RightHandIndex1': 'rfingers', 'RThumb': 'rthumb'}
HAUPTKIND = {'Spine1': 'Neck', 'LeftHand': 'LeftFingerBase', 'RightHand': 'RightFingerBase', 'Hips': 'LowerBack'}


class BvhSkelett:
    def __init__(self, pfad):
        self.knochen = {}; self.kinder = {'root': []}; self.reihenfolge = []; self.kanaele = []
        gel = {}; stapel = []; akt = None
        for z in open(pfad, errors='ignore'):
            t = z.split()
            if not t: continue
            if t[0] in ('ROOT', 'JOINT'): akt = {'name': t[1], 'eltern': stapel[-1] if stapel else None, 'kinder': [], 'offset': None}; gel[t[1]] = akt
            elif t[0] == 'End': akt = {'name': (stapel[-1] + '_ende'), 'eltern': stapel[-1], 'kinder': [], 'offset': None, 'ende': True}
            elif t[0] == '{': stapel.append(akt['name']); gel.setdefault(akt['name'], akt)
            elif t[0] == '}': stapel.pop()
            elif t[0] == 'OFFSET': akt['offset'] = np.array(list(map(float, t[1:4])))
            elif t[0] == 'CHANNELS': akt['kanaele'] = t[2:]; self.kanaele.append((akt['name'], t[2:]))
            elif t[0] == 'MOTION': break
            if t[0] in ('ROOT', 'JOINT', 'End') and akt['eltern']: gel[akt['eltern']]['kinder'].append(akt['name'])
        self.gel = gel
        def segment(n):
            """Ruherichtung und Länge des Segments, das am Gelenk n beginnt (Hauptkind; Nulllängen über das nächste Kind)."""
            k = gel[n]['kinder']
            if not k: return np.array([0.0, 1.0, 0.0]), 0.0
            c = HAUPTKIND.get(n, k[0]); off = gel[c]['offset']; L = float(np.linalg.norm(off))
            if L > 1e-6: return off / L, L
            r, _ = segment(c) if not gel[c].get('ende') else (np.array([0.0, 1.0, 0.0]), 0)
            return r, 0.0
        for n, g in gel.items():
            if g.get('ende') or n not in BVH_ASF or n == 'Hips': continue
            a = BVH_ASF[n]; r, L = segment(n)
            dof = [{'Xrotation': 'rx', 'Yrotation': 'ry', 'Zrotation': 'rz'}[c] for c in g.get('kanaele', []) if c.endswith('rotation')]
            self.knochen[a] = {'name': a, 'richtung': r, 'laenge': L / 1.0, 'C': np.eye(3), 'dof': dof, 'eltern': BVH_ASF[g['eltern']]}
            self.kinder[a] = []
        def lauf(n):
            for k in gel[n]['kinder']:
                if k in BVH_ASF: self.reihenfolge.append(BVH_ASF[k]); self.kinder[BVH_ASF[n]].append(BVH_ASF[k]); lauf(k)
        lauf('Hips')


def lies_bvh(pfad, sk=None, ohne_tpose=True):
    """Frames im AMC-Format: {'root': [tx, ty, tz, rx, ry, rz], asf_name: [Werte in der Reihenfolge von dof]}."""
    sk = sk or BvhSkelett(pfad)
    zeilen = open(pfad, errors='ignore').read().split('MOTION', 1)[1].strip().splitlines()[2:]
    frames = []
    for z in zeilen:
        v = list(map(float, z.split())); i = 0; f = {}
        for n, ka in sk.kanaele:
            w = dict(zip(ka, v[i:i + len(ka)])); i += len(ka)
            if n == 'Hips': f['root'] = [w['Xposition'], w['Yposition'], w['Zposition'], w['Xrotation'], w['Yrotation'], w['Zrotation']]
            elif n in BVH_ASF: f[BVH_ASF[n]] = [w[c] for c in ka if c.endswith('rotation')]
        frames.append(f)
    return frames[1:] if ohne_tpose else frames
