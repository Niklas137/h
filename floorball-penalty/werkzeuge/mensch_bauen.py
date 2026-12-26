"""Realistischen Floorballspieler als GLB bauen (in Blender ausführen, eigener Code, keine Erweiterung nötig).

Aufruf:
  blender -b --factory-startup --python werkzeuge/mensch_bauen.py -- <makehuman_daten> <system_assets> <cmu_ordner> <ziel.glb>

Quellen (alle frei nutzbar):
  - MakeHuman-Grundmodell, Körperformen (Targets), Skelett "cmu_mb" und Gewichte: CC0 (makehumancommunity/mpfb2, data/)
  - MakeHuman System-Assets (Haut, Haare, Augen, Brauen, Wimpern, Kleidung, Schuhe): CC0
  - Bewegungen: CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), Nutzung in Produkten erlaubt
Koordinaten: MakeHuman-OBJ ist y-oben in Dezimetern; Blender z-oben in Metern: (x, −z, y) · 0,1.

Beschaffung der Eingaben (Stand des Baus von modelle/spieler.glb):
  <makehuman_daten>  git clone https://github.com/makehumancommunity/mpfb2  → mpfb2/src/mpfb/data
  <system_assets>    https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip (entpackt)
  <cmu_ordner>       aus http://mocap.cs.cmu.edu (ASF/AMC): 16.asf, 16_32.amc, 16_35.amc, 16_46.amc, 111.asf, 111_28.amc,
                     127.asf, 127_08.amc, 143.asf, 143_01.amc
                     dazu 64_08.bvh (Golfschwung) aus der BVH-Fassung derselben Datenbank, z. B.
                     https://archive.org/download/cmu-mocap-master/cmu-mocap-master.zip/cmu-mocap-master%2Fdata%2F064%2F64_08.bvh
                     sowie 64_14.bvh (Putt, Ballannahme), 142_09.bvh und 79_69.bvh (Jubel); gleicher Pfad mit
                     Ordner 064 → 142 bzw. 079; 06_13.bvh (Dribbeln, Ordner 006); 79_71.bvh (Enttäuschung, Ordner 079)
  Blender 4.2 LTS (headless, -b --factory-startup).
Clips im GLB: stehen (111_28), gehen (16_32), traben (16_35), laufen (16_46), schnell (127_08), sprint (143_01);
Tempo je Clip in extras.tempi des Knotens "Spieler" (m/s), Clips laufen auf der Stelle.
Schuss-Clips schlag (64_08, Rechtshänder) und schlagSp (gespiegelt), Phasenzeiten (s) in extras.schuss.
Annahme-Clips annahme (64_14, Putt-Ansprechhaltung) und annahmeSp (gespiegelt), Zeiten in extras.schuss.annahme.
Jubel-Clips jubelSprung (142_09) und jubel (79_69, Schleife), Dauern in extras.schuss.jubel.
Enttäuschung enttaeuscht (79_71, nur Oberkörper im Spiel), Dauer in extras.schuss.enttaeuscht.
Dribbel-Clip dribbel (06_13, tiefer Laufschritt mit Ball, Schleife), Tempo in extras.tempi.
Tempo in Modellgröße (× Größenverhältnis), echte Zykluslängen in extras.perioden (für die Schrittlänge im Spiel).
"""
import sys, os, gzip, json, math
import bpy, bmesh
from mathutils import Vector, Matrix, Quaternion

argv = sys.argv[sys.argv.index('--') + 1:]
MH, SYS, CMU, ZIEL = argv[:4]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from cmu_mocap import Skelett, lies_amc, pose as cmu_pose, BvhSkelett, lies_bvh

def lade(asf, datei):
    """ASF/AMC oder BVH (gleiche CMU-Aufnahmen, BVH ohne eigenes ASF) laden."""
    if datei.endswith('.bvh'):
        sk = BvhSkelett(os.path.join(CMU, datei)); return sk, lies_bvh(os.path.join(CMU, datei), sk)
    return Skelett(os.path.join(CMU, asf)), lies_amc(os.path.join(CMU, datei))

SPIEGEL_M = np.diag([-1.0, 1.0, 1.0])
def pose_sp(sk, frame, spiegel=False):
    """Pose wie cmu_pose; gespiegelt: an einer senkrechten Ebene gespiegelt, links und rechts getauscht (Linkshänder aus Rechtshänder)."""
    p = cmu_pose(sk, frame)
    if not spiegel: return p
    M = SPIEGEL_M
    def tausch(n):
        for a, b in (('l', 'r'), ('r', 'l')):
            if n.startswith(a) and (b + n[1:]) in p: return b + n[1:]
        return n
    return {n: (M @ p[tausch(n)][0] @ M, M @ p[tausch(n)][1], M @ p[tausch(n)][2]) for n in p}

# ---------------------------------------------------------------- Körperbau (Makro-Werte wie im MakeHuman-Regler)
MAKRO = dict(gender=1.0, age=0.5, muscle=0.74, weight=0.46, height=0.55, proportions=0.85, rasse={'caucasian': 1.0})


MAKRO_DEF = json.load(open(os.path.join(MH, 'targets', 'macrodetails', 'macro.json')))['macrotargets']


def teile(name, wert):
    """Gewichte der benachbarten Stufen für einen Reglerwert – offene Bereichsgrenzen wie in macro.json (keine Doppelzählung)."""
    erg = {}
    for t in MAKRO_DEF[name]['parts']:
        if t['lowest'] < wert < t['highest']:
            pos = (wert - t['lowest']) / (t['highest'] - t['lowest'])
            if t['low']: erg[t['low']] = erg.get(t['low'], 0) + round(1 - pos, 4)
            if t['high']: erg[t['high']] = erg.get(t['high'], 0) + round(pos, 4)
    return {k: v for k, v in erg.items() if v > 0.01}


GESCHL, ALTER, MUSKEL = teile('gender', MAKRO['gender']), teile('age', MAKRO['age']), teile('muscle', MAKRO['muscle'])
GEWICHT, GROESSE, PROP = teile('weight', MAKRO['weight']), teile('height', MAKRO['height']), teile('proportions', MAKRO['proportions'])
print('MAKRO', GESCHL, ALTER, MUSKEL, GEWICHT, GROESSE, PROP)


def lies_obj(pfad):
    v, vt, f, ft, gruppen, g = [], [], [], [], [], ''
    for z in open(pfad, errors='ignore'):
        t = z.split()
        if not t: continue
        if t[0] == 'v': v.append([float(x) for x in t[1:4]])
        elif t[0] == 'vt': vt.append([float(x) for x in t[1:3]])
        elif t[0] == 'g': g = t[1] if len(t) > 1 else ''
        elif t[0] == 'f':
            a = [x.split('/') for x in t[1:]]
            f.append([int(x[0]) - 1 for x in a]); ft.append([int(x[1]) - 1 if len(x) > 1 and x[1] else -1 for x in a]); gruppen.append(g)
    return np.array(v), np.array(vt) if vt else None, f, ft, gruppen


def lies_target(pfad):
    idx, d = [], []
    with gzip.open(pfad, 'rt') if pfad.endswith('.gz') else open(pfad) as fh:
        for z in fh:
            t = z.split()
            if len(t) == 4 and not z.startswith('#'): idx.append(int(t[0])); d.append([float(x) for x in t[1:]])
    return np.array(idx), np.array(d)


TD = os.path.join(MH, 'targets', 'macrodetails')
V0, VT0, F0, FT0, G0 = lies_obj(os.path.join(MH, '3dobjs', 'base.obj'))
V = V0.copy()
def anwenden(pfad, w):
    if w < 1e-4 or not os.path.exists(pfad): return False
    i, d = lies_target(pfad)
    if len(i): V[i.astype(int)] += d * w
    return True
benutzt = []
for rasse, wr in MAKRO['rasse'].items():
    for ge, wg in GESCHL.items():
        for al, wa in ALTER.items():
            if anwenden(os.path.join(TD, f'{rasse}-{ge}-{al}.target.gz'), wr * wg * wa): benutzt.append(f'{rasse}-{ge}-{al}')
for ge, wg in GESCHL.items():
    for al, wa in ALTER.items():
        for mu, wm in MUSKEL.items():
            for ge2, ww in GEWICHT.items():
                w = wg * wa * wm * ww
                if anwenden(os.path.join(TD, f'universal-{ge}-{al}-{mu}-{ge2}.target.gz'), w): benutzt.append(f'universal-{ge}-{al}-{mu}-{ge2}')
                for h, wh in GROESSE.items():
                    if h: anwenden(os.path.join(TD, 'height', f'{ge}-{al}-{mu}-{ge2}-{h}.target.gz'), w * wh)
                for p, wp in PROP.items():
                    if p: anwenden(os.path.join(TD, 'proportions', f'{ge}-{al}-{mu}-{ge2}-{p}.target.gz'), w * wp)
print('TARGETS', benutzt)

def mh2bl(p): return Vector((p[0] * 0.1, -p[2] * 0.1, p[1] * 0.1))

# Gruppen der Gelenkwürfel (Knochenpositionen) und Körperflächen
gruppen_vert = {}
for f, g in zip(F0, G0):
    gruppen_vert.setdefault(g, set()).update(f)
def gelenk(name): idx = sorted(gruppen_vert[name]); return mh2bl(V[idx].mean(axis=0))

# ---------------------------------------------------------------- Skelett
RIG = json.load(open(os.path.join(MH, 'rigs', 'standard', 'rig.cmu_mb.json')))
GEW = json.load(open(os.path.join(MH, 'rigs', 'standard', 'weights.cmu_mb.json')))['weights']
bpy.ops.wm.read_factory_settings(use_empty=True)
arm_daten = bpy.data.armatures.new('Skelett'); arm = bpy.data.objects.new('Spieler', arm_daten); bpy.context.scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
def pos(spec):
    if spec.get('strategy') == 'CUBE': return gelenk(spec['cube_name'])
    if spec.get('strategy') == 'MEAN': return mh2bl(V[spec['vertex_indices']].mean(axis=0))
    if spec.get('strategy') == 'VERTEX': return mh2bl(V[spec['vertex_index']])
    return Vector(spec['default_position'])
reihen = []
def sortiere(n):
    reihen.append(n)
    for k, b in RIG.items():
        if b['parent'] == n: sortiere(k)
for k, b in RIG.items():
    if not b['parent']: sortiere(k)
for n in reihen:
    b = RIG[n]; eb = arm_daten.edit_bones.new(n); eb.head = pos(b['head']); eb.tail = pos(b['tail'])
    if (eb.tail - eb.head).length < 1e-4: eb.tail = eb.head + Vector((0, 0, 0.02))
    eb.roll = b['roll']
    if b['parent']: eb.parent = arm_daten.edit_bones[b['parent']]; eb.use_connect = False
# Fingerknochen aus dem MakeHuman-Standardskelett (je Finger drei Glieder): Das CMU-Skelett hat nur einen starren Fingerknochen
# je Hand, damit lässt sich keine Faust um den Schläger formen. Namen: LeftF2_1 = linke Hand, Zeigefinger, Grundglied.
RIG_D = json.load(open(os.path.join(MH, 'rigs', 'standard', 'rig.default.json')))
GEW_D = json.load(open(os.path.join(MH, 'rigs', 'standard', 'weights.default.json')))['weights']
FINGER = {}
for sd, seite in (('L', 'Left'), ('R', 'Right')):
    for f in range(1, 6):
        for g in range(1, 4):
            q = RIG_D['finger%d-%d.%s' % (f, g, sd)]; n = '%sF%d_%d' % (seite, f, g); FINGER['finger%d-%d.%s' % (f, g, sd)] = n
            eb = arm_daten.edit_bones.new(n); eb.head = pos(q['head']); eb.tail = pos(q['tail']); eb.roll = q['roll']
            if (eb.tail - eb.head).length < 1e-4: eb.tail = eb.head + Vector((0, 0, 0.01))
            eb.parent = arm_daten.edit_bones['%sF%d_%d' % (seite, f, g - 1)] if g > 1 else arm_daten.edit_bones[seite + ('Hand' if f == 1 else 'FingerBase')]
            eb.use_connect = False
bpy.ops.object.mode_set(mode='OBJECT')

# ---------------------------------------------------------------- Proxies (Kleidung, Haare, Augen …)
def lies_mhclo(pfad):
    d = {'refs': [], 'skala': {}, 'loeschen': set(), 'obj': None, 'mat': None}
    modus = None
    for z in open(pfad, errors='ignore'):
        t = z.split()
        if not t or z.startswith('#'): continue
        if t[0] == 'obj_file': d['obj'] = os.path.join(os.path.dirname(pfad), t[1])
        elif t[0] == 'material': d['mat'] = os.path.normpath(os.path.join(os.path.dirname(pfad), t[1]))
        elif t[0] in ('x_scale', 'y_scale', 'z_scale'): d['skala'][t[0][0]] = (int(t[1]), int(t[2]), float(t[3]))
        elif t[0] == 'verts': modus = 'v'
        elif t[0] == 'delete_verts': modus = 'del'
        elif modus == 'v' and t[0][0].isdigit():
            if len(t) == 1: d['refs'].append(([int(t[0])] * 3, [1, 0, 0], [0, 0, 0]))
            elif len(t) >= 9: d['refs'].append(([int(x) for x in t[0:3]], [float(x) for x in t[3:6]], [float(x) for x in t[6:9]]))
        elif modus == 'del':
            i = 0
            while i < len(t):
                if i + 2 < len(t) and t[i + 1] == '-': d['loeschen'].update(range(int(t[i]), int(t[i + 2]) + 1)); i += 3
                else: d['loeschen'].add(int(t[i])); i += 1
    return d

def passe(d):
    """Proxy-Ecken an den verformten Körper anlegen (gewichtete Dreiecks-Bezüge plus skalierter Versatz)."""
    s = np.ones(3)
    for k, ax in (('x', 0), ('y', 1), ('z', 2)):
        if k in d['skala']: a, b, l = d['skala'][k]; s[ax] = abs(V[a][ax] - V[b][ax]) / l
    P = np.array([sum(w * V[r] for r, w in zip(rs, ws)) + np.array(off) * s for rs, ws, off in d['refs']])
    return P

KNOCHEN = list(RIG.keys()) + list(FINGER.values())
basis_gew = {}
for kn, liste in GEW.items():
    for vi, w in liste: basis_gew.setdefault(vi, {})[kn] = basis_gew.get(vi, {}).get(kn, 0) + w
# Handgewichte aus dem Standardskelett: Finger auf ihre Glieder, Mittelhand auf FingerBase, Handwurzel auf Hand.
# Der Anteil des Unterarms (Übergang am Handgelenk) bleibt wie im CMU-Skelett.
hand_d = {}
for kn, liste in GEW_D.items():
    sd = kn[-1]; seite = {'L': 'Left', 'R': 'Right'}.get(sd)
    if not seite or not kn[:-2].startswith(('finger', 'metacarpal', 'wrist')): continue
    ziel = FINGER.get(kn) or (seite + 'FingerBase' if kn.startswith('metacarpal') else seite + 'Hand')
    for vi, w in liste: hand_d.setdefault(vi, {})[ziel] = hand_d.setdefault(vi, {}).get(ziel, 0) + w
for vi, hd in hand_d.items():
    g = basis_gew.setdefault(vi, {}); hk = [k for k in g if k.endswith(('Hand', 'FingerBase', 'HandFinger1', 'Thumb'))]
    h = sum(g[k] for k in hk) if hk else (1.0 - sum(g.values()) if g else 1.0); s_ = sum(hd.values())
    if s_ <= 0 or h <= 1e-4: continue
    for k in hk: del g[k]
    for k, w in hd.items(): g[k] = g.get(k, 0) + w * h / s_

def gewichte_proxy(d):
    out = []
    for rs, ws, _ in d['refs']:
        acc = {}
        for r, w in zip(rs, ws):
            for kn, g in basis_gew.get(r, {}).items(): acc[kn] = acc.get(kn, 0) + g * w
        out.append(acc)
    return out

def material(name, farbe=(1, 1, 1, 1), bild=None, normal=None, rauh=0.6, alpha=False, metall=0.0, ao=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = farbe; p.inputs['Roughness'].default_value = rauh; p.inputs['Metallic'].default_value = metall
    if bild:
        tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = bpy.data.images.load(bild); nt.links.new(tx.outputs['Color'], p.inputs['Base Color'])
        if alpha: nt.links.new(tx.outputs['Alpha'], p.inputs['Alpha']); m.blend_method = 'CLIP'; m.alpha_threshold = 0.45
    if normal:
        tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = bpy.data.images.load(normal); tn.image.colorspace_settings.name = 'Non-Color'
        nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tn.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], p.inputs['Normal'])
    return m

def netz(name, P, F, FT, VT, gew, mats, mat_index=None, behalten=None):
    """Mesh aus MakeHuman-Koordinaten bauen; behalten = Menge der Flächen-Indizes, die bleiben."""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); vs = [bm.verts.new(mh2bl(p)) for p in P]
    uv = bm.loops.layers.uv.new('UVMap')
    for fi, (f, ft) in enumerate(zip(F, FT)):
        if behalten is not None and fi not in behalten: continue
        try: face = bm.faces.new([vs[i] for i in f])
        except ValueError: continue
        face.smooth = True
        if mat_index: face.material_index = mat_index(fi)
        if VT is not None:
            for l, ti in zip(face.loops, ft): l[uv].uv = VT[ti] if ti >= 0 else (0, 0)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); ob.parent = arm
    for m in mats: me.materials.append(m)
    gruppen = {kn: ob.vertex_groups.new(name=kn) for kn in KNOCHEN}
    for vi, g in enumerate(gew):
        top = sorted(g.items(), key=lambda x: -x[1])[:4]; s = sum(w for _, w in top) or 1
        for kn, w in top: gruppen[kn].add([vi], w / s, 'REPLACE')
    mod = ob.modifiers.new('Skelett', 'ARMATURE'); mod.object = arm
    # lose Ecken entfernen (gelöschte Flächen) – Gewichte bleiben an den übrigen
    bm = bmesh.new(); bm.from_mesh(me); lose = [v for v in bm.verts if not v.link_faces]; bmesh.ops.delete(bm, geom=lose, context='VERTS'); bm.to_mesh(me); bm.free()
    return ob

# Knie- und Hosensaumhöhe (MakeHuman-y): Saum 23 cm über dem Kniegelenk (Sporthose)
knie_y = V[sorted(gruppen_vert['joint-l-knee'])].mean(axis=0)[1]
saum_y = knie_y + 2.3
kleid = lies_mhclo(os.path.join(SYS, 'clothes', 'male_casualsuit06', 'male_casualsuit06.mhclo'))
schuh = lies_mhclo(os.path.join(SYS, 'clothes', 'shoes06', 'shoes06.mhclo'))
loeschen = set(schuh['loeschen']) | {i for i in kleid['loeschen'] if V[i][1] > saum_y + 0.15}

# ---------------------------------------------------------------- Körper (nur Gruppe "body", ohne verdeckte Ecken)
haut = material('Haut', bild=os.path.join(SYS, 'skins', 'young_caucasian_male', 'young_lightskinned_male_diffuse.png'), rauh=0.52)
koerper_f = {i for i, g in enumerate(G0) if g == 'body' and not any(v in loeschen for v in F0[i])}
netz('Koerper', V, F0, FT0, VT0, [basis_gew.get(i, {'Hips': 1}) for i in range(len(V))], [haut], behalten=koerper_f)

# Trikot und Hose: ein MakeHuman-Kleidungsstück; getrennt nach Texturbereich (oben Shirt, unten Jeans), Hose auf Sporthosenlänge gekürzt
P = passe(kleid); KV, KVT, KF, KFT, _ = lies_obj(kleid['obj'])
normal = os.path.join(SYS, 'clothes', 'male_casualsuit06', 'male_casualsuit06_normal.png')
trikot = material('Trikot', farbe=(0.85, 0.1, 0.12, 1), normal=normal, rauh=0.72)
hose = material('Hose', farbe=(0.05, 0.05, 0.06, 1), normal=normal, rauh=0.65)
def ist_shirt(fi): return np.mean([KVT[t][1] for t in KFT[fi]]) > 0.55
behalten = {fi for fi in range(len(KF)) if ist_shirt(fi) or max(P[v][1] for v in KF[fi]) > saum_y - 0.05}
tr = netz('Trikot', P, KF, KFT, KVT, gewichte_proxy(kleid), [trikot, hose], mat_index=lambda fi: 0 if ist_shirt(fi) else 1, behalten=behalten)

bm = bmesh.new(); bm.from_mesh(tr.data)
hosen = [f for f in bm.faces if f.material_index == 1]
geo = list({e for f in hosen for e in f.edges}) + list({v for f in hosen for v in f.verts}) + hosen
bmesh.ops.bisect_plane(bm, geom=geo, plane_co=(0, 0, saum_y * 0.1), plane_no=(0, 0, 1), clear_inner=True)
bm.to_mesh(tr.data); bm.free()

def proxy(pfad, name, mat):
    d = lies_mhclo(pfad); P = passe(d); v, vt, f, ft, _ = lies_obj(d['obj'])
    return netz(name, P, f, ft, vt, gewichte_proxy(d), [mat])
# Schuh: nur die Form; das mitgelieferte Foto zeigt einen Markenschuh, das Spiel zeichnet die Textur selbst (modellSchuhTextur). Platzhalter 8 × 8 grau
neutral = bpy.data.images.new('schuh_neutral', 8, 8); neutral.generated_color = (0.5, 0.5, 0.5, 1); neutral.filepath_raw = os.path.join(bpy.app.tempdir, 'schuh_neutral.png'); neutral.file_format = 'PNG'; neutral.save()
proxy(os.path.join(SYS, 'clothes', 'shoes06', 'shoes06.mhclo'), 'Schuhe', material('Schuhe', bild=neutral.filepath_raw, rauh=0.55))
proxy(os.path.join(SYS, 'hair', 'short02', 'short02.mhclo'), 'Haare', material('Haare', bild=os.path.join(SYS, 'hair', 'short02', 'short02_diffuse.png'), normal=os.path.join(SYS, 'hair', 'short02', 'short02_normal.png'), rauh=0.45, alpha=True))
proxy(os.path.join(SYS, 'eyebrows', 'eyebrow001', 'eyebrow001.mhclo'), 'Brauen', material('Brauen', bild=os.path.join(SYS, 'eyebrows', 'eyebrow001', 'eyebrow001.png'), rauh=0.6, alpha=True))
proxy(os.path.join(SYS, 'eyelashes', 'eyelashes01', 'eyelashes01.mhclo'), 'Wimpern', material('Wimpern', bild=os.path.join(SYS, 'eyelashes', 'eyelashes01', 'eyelashes01.png'), rauh=0.6, alpha=True))
proxy(os.path.join(SYS, 'eyes', 'high-poly', 'high-poly.mhclo'), 'Augen', material('Augen', bild=os.path.join(SYS, 'eyes', 'materials', 'brown_eye.png'), rauh=0.12, alpha=True))  # Hornhaut-Schale liegt im durchsichtigen Texturbereich

# Boden auf y = 0: tiefste Ecke der Schuhe
tief = min((arm.matrix_world @ v.co).z for o in arm.children if o.name.startswith('Schuhe') for v in o.data.vertices)
for o in arm.children: o.data.transform(Matrix.Translation((0, 0, -tief)))
bpy.ops.object.mode_set(mode='OBJECT'); bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for eb in arm_daten.edit_bones: eb.head.z -= tief; eb.tail.z -= tief
bpy.ops.object.mode_set(mode='OBJECT')

# ---------------------------------------------------------------- Bewegungen: CMU → cmu_mb-Skelett
ZUORDNUNG = {'root': 'Hips', 'lhipjoint': 'LHipJoint', 'lfemur': 'LeftUpLeg', 'ltibia': 'LeftLeg', 'lfoot': 'LeftFoot', 'ltoes': 'LeftToeBase',
             'rhipjoint': 'RHipJoint', 'rfemur': 'RightUpLeg', 'rtibia': 'RightLeg', 'rfoot': 'RightFoot', 'rtoes': 'RightToeBase',
             'lowerback': 'LowerBack', 'upperback': 'Spine', 'thorax': 'Spine1', 'lowerneck': 'Neck', 'upperneck': 'Neck1', 'head': 'Head',
             'lclavicle': 'LeftShoulder', 'lhumerus': 'LeftArm', 'lradius': 'LeftForeArm', 'lwrist': 'LeftHand', 'lhand': 'LeftFingerBase', 'lfingers': 'LeftHandFinger1', 'lthumb': 'LThumb',
             'rclavicle': 'RightShoulder', 'rhumerus': 'RightArm', 'rradius': 'RightForeArm', 'rwrist': 'RightHand', 'rhand': 'RightFingerBase', 'rfingers': 'RightHandFinger1', 'rthumb': 'RThumb'}
QUELLE = {v: k for k, v in ZUORDNUNG.items()}
S = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))                     # CMU (y oben, z vorn) → Blender (z oben, −y vorn)
REST = {b.name: b.matrix_local.to_3x3().normalized() for b in arm_daten.bones}
huefte_rest = arm_daten.bones['Hips'].head_local.copy()

def ausrichtung(sk):
    """Je Knochen: Drehung, die die Ruherichtung des Ziels auf die des CMU-Skeletts bringt (kürzester Bogen)."""
    A = {}
    for n in REST:
        q = QUELLE.get(n)
        if not q or q == 'root': A[n] = Matrix.Identity(3); continue
        ds = (S @ Vector(sk.knochen[q]['richtung'])).normalized(); dt = REST[n].col[1].normalized()
        A[n] = dt.rotation_difference(ds).to_matrix()
    return A

# Neutrale Haltung (ruhig stehender Darsteller, CMU 111_28): Rumpf, Hals, Kopf und Schlüsselbeine werden relativ dazu übertragen,
# weil die ASF-Ruhepose eine T-Pose mit angehobenen Schlüsselbeinen ist. Gliedmaßen folgen der Knochenrichtung.
RUMPF = ('LHipJoint', 'RHipJoint', 'LowerBack', 'Spine', 'Spine1', 'Neck', 'Neck1', 'Head', 'LeftShoulder', 'RightShoulder')
def neutral():
    sk = Skelett(os.path.join(CMU, '111.asf')); F = lies_amc(os.path.join(CMU, '111_28.amc')); p = cmu_pose(sk, F[1400])
    Rr = S @ Matrix(p['root'][0].tolist()) @ S.transposed()
    return {n: (Rr.inverted() @ S @ Matrix(p[QUELLE[n]][0].tolist()) @ S.transposed()) for n in RUMPF}
NEUTRAL = neutral()

def welt(sk, F, i, spiegel=False):
    p = pose_sp(sk, F[i], spiegel); out = {}
    for n in REST:
        q = QUELLE.get(n)
        out[n] = S @ Matrix(p[q][0].tolist()) @ S.transposed() if q else None
    return out, S @ Vector(p['root'][1].tolist())

def zyklus(sk, F, n_min, n_max):
    """Gangzyklus suchen: Start a und Länge N mit möglichst gleicher Pose bei a und a+N (Beine und Rumpf)."""
    winkel = np.array([[v for k in ('lfemur', 'rfemur', 'ltibia', 'rtibia', 'lhumerus', 'rhumerus', 'lowerback') for v in f.get(k, [0])] for f in F])
    best = None
    for N in range(n_min, min(n_max, len(F) - 2)):
        for a in range(0, len(F) - N, 2):
            d = np.abs(winkel[a] - winkel[a + N]).mean()
            if best is None or d < best[0]: best = (d, a, N)
    return best

def backe(name, asf, amc, n_min, n_max, ruhe=False, fps=30, einmal=None, spiegel=False, sprung=False, fest=None):
    """einmal=(start, länge): einmaliger Ablauf (Schuss) ohne Schleife; Becken bleibt relativ zum Startpunkt (Gewichtsverlagerung bleibt)."""
    sk, F = lade(asf, amc)
    if einmal:
        a, N = einmal; fehler = 0
    elif fest:                                                               # Zyklus mit vorgegebenem Start und Länge (Schleife)
        a, N = fest; fehler = 0
    elif ruhe:
        sp = np.array([np.array(f['root'][0:3]) for f in F]); v = np.r_[0, np.linalg.norm(np.diff(sp[:, [0, 2]], axis=0), axis=1)]
        ruhig = set(i for i in range(len(F)) if all(v[max(0, i - 6):i + 6] < 0.02))
        best = (0, 0); i = 0
        while i < len(F):                                                  # längster ruhiger Abschnitt
            if i in ruhig:
                j = i
                while j + 1 in ruhig: j += 1
                if j - i > best[1]: best = (i, j - i)
                i = j + 1
            else: i += 1
        N = min(best[1], 480); a = best[0] + (best[1] - N) // 2; fehler = 0
    else:
        fehler, a, N = zyklus(sk, F, n_min, n_max)
    A = ausrichtung(sk)
    # Größenverhältnis: Hüfthöhe des Modells / Hüfthöhe des Darstellers in Ruhe (alle Winkel null)
    ruhe0 = cmu_pose(sk, {'root': [0, 0, 0, 0, 0, 0]}); boden = min(e[2][1] for e in ruhe0.values())
    verh = huefte_rest.z / (-boden)
    # mittlere Blickrichtung und Bewegung über den Zyklus entfernen (auf der Stelle laufen, Blick −y)
    w0, p0 = welt(sk, F, a, spiegel); w1, p1 = welt(sk, F, a + N - 1, spiegel)
    schritt = (p1 - p0); schritt.z = 0
    vor = schritt.normalized() if schritt.length > 0.05 and not einmal else Vector((0, -1, 0))
    if schritt.length <= 0.05 or einmal:                                   # im Stand: Blick aus der Beckenachse (links × oben)
        pp = pose_sp(sk, F[a], spiegel); links = S @ Vector((pp['lfemur'][1] - pp['rfemur'][1]).tolist()); links.z = 0
        fw = links.cross(Vector((0, 0, 1))); vor = fw.normalized() if fw.length > 0.01 else Vector((0, -1, 0))
    D = Matrix.Rotation(-math.pi / 2 - math.atan2(vor.y, vor.x), 3, 'Z')      # Bewegungs-/Blickrichtung auf −y drehen
    tempo = schritt.length * verh / (N / 120.0)                         # in Modellgröße (Becken wird mit verh skaliert)
    act = bpy.data.actions.new(name); arm.animation_data_create(); arm.animation_data.action = act
    for b in arm.pose.bones: b.rotation_mode = 'QUATERNION'
    schritte = max(2, round(N / 120.0 * fps))
    for k in range(schritte + 1):
        t = k / schritte; fi = a + t * (N - 1); i0 = int(fi); i1 = min(i0 + 1, len(F) - 1); u = fi - i0
        W0, P0 = welt(sk, F, i0, spiegel); W1, P1 = welt(sk, F, i1, spiegel)
        # Übergang am Schleifenende: letzte Frames zur Anfangspose überblenden (nicht bei einmaligen Abläufen)
        mischen = 0.0 if einmal else max(0.0, (t - 0.85) / 0.15) if not ruhe else max(0.0, (t - 0.7) / 0.3)
        Wa, Pa = welt(sk, F, a, spiegel)
        welt_rot = {}
        for n in reihen:
            if W0[n] is None: continue
            q = W0[n].to_quaternion().slerp(W1[n].to_quaternion(), u)
            if mischen > 0: q = q.slerp(Wa[n].to_quaternion(), mischen)
            if n in RUMPF:
                qr = W0['Hips'].to_quaternion().slerp(W1['Hips'].to_quaternion(), u)
                if mischen > 0: qr = qr.slerp(Wa['Hips'].to_quaternion(), mischen)
                rel = qr.to_matrix().inverted() @ q.to_matrix()
                welt_rot[n] = D @ qr.to_matrix() @ rel @ NEUTRAL[n].inverted() @ REST[n]
            else:
                welt_rot[n] = D @ q.to_matrix() @ A[n] @ REST[n]
        for n in reihen:
            if n not in welt_rot: continue
            pb = arm.pose.bones[n]; eltern = arm_daten.bones[n].parent
            if eltern is None or eltern.name not in welt_rot: L = REST[n].inverted() @ welt_rot[n]
            else: L = REST[n].inverted() @ REST[eltern.name] @ welt_rot[eltern.name].inverted() @ welt_rot[n]
            pb.rotation_quaternion = L.to_quaternion(); pb.keyframe_insert('rotation_quaternion', frame=k + 1, group=n)
        # Hüfthöhe (relativ zur Ruhe-Höhe des Darstellers) und Seitenschwingen, ohne Vorwärtsbewegung
        p = P0.lerp(P1, u)
        lin = p0 if einmal else p0.lerp(p1, t)
        d = D @ Vector((p.x - lin.x, p.y - lin.y, 0)) * verh
        hz = p.z
        if mischen > 0: d = d.lerp(Vector((0, 0, 0)), mischen); hz = hz + (Pa.z - hz) * mischen
        dz = hz * verh - huefte_rest.z
        hb = arm.pose.bones['Hips']
        hb.location = REST['Hips'].inverted() @ Vector((d.x, d.y, dz)); hb.keyframe_insert('location', frame=k + 1, group='Hips')
    if einmal:
        # Bodenkontakt: in jedem Bild den tiefsten Fußpunkt (Ballen oder Knöchel) auf seine Ruhehöhe bringen,
        # damit die Füße trotz anderer Beinlängen des Darstellers auf dem Boden bleiben (kein Sprung in einem Schuss)
        ruhe_z = {n: arm_daten.bones[n].head_local.z for n in ('LeftToeBase', 'RightToeBase', 'LeftFoot', 'RightFoot')}
        # Mit Sprüngen (Jubel): eine feste Korrektur (Median über alle Bilder), sonst würde der Sprung weggerechnet
        hb = arm.pose.bones['Hips']; sz = bpy.context.scene; K = []
        for k in range(schritte + 1):
            sz.frame_set(k + 1); bpy.context.view_layer.update()
            K.append(min(arm.pose.bones[n].head.z - z0 for n, z0 in ruhe_z.items()))
        fest = float(np.median(K))
        for k in range(schritte + 1):
            sz.frame_set(k + 1); bpy.context.view_layer.update()
            korr = fest if sprung else K[k]
            hb.location = hb.location - REST['Hips'].inverted() @ Vector((0, 0, korr)); hb.keyframe_insert('location', frame=k + 1, group='Hips')
        if sprung: print('BODEN', name, 'fest %.3f, Fuss über Boden max %.3f' % (fest, max(K) - fest))
    act['tempo'] = tempo; PERIODEN[name] = round(N / 120.0, 4)              # echte Zykluslänge (die GLB-Dauer ist auf 24 fps bezogen)
    for fc in act.fcurves:
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
    act.use_fake_user = True
    print('CLIP', name, amc, 'start', a, 'laenge', N, 'fehler %.2f' % fehler, 'tempo %.2f m/s' % tempo)
    return tempo

TEMPI = {}
PERIODEN = {}
TEMPI['stehen'] = backe('stehen', '111.asf', '111_28.amc', 0, 0, ruhe=True)
TEMPI['gehen'] = backe('gehen', '16.asf', '16_32.amc', 100, 150)
TEMPI['traben'] = backe('traben', '16.asf', '16_35.amc', 70, 110)
TEMPI['laufen'] = backe('laufen', '16.asf', '16_46.amc', 60, 100)
TEMPI['schnell'] = backe('schnell', '127.asf', '127_08.amc', 55, 95)
TEMPI['sprint'] = backe('sprint', '143.asf', '143_01.amc', 50, 90)
# Dribbeln: tiefer, vorgebeugter Laufschritt aus „low, fast free style dribble“ (CMU 06_13, BVH), gerader Abschnitt ab Bild 730,
# zwei Schritte (112 Bilder, gesucht mit kleinster Abweichung zwischen Anfang und Ende)
TEMPI['dribbel'] = backe('dribbel', None, '06_13.bvh', 0, 0, fest=(730, 112))

# Schuss: Golfschwung (CMU 64_08, BVH) als Vorlage für Schlagschuss und Handgelenkschuss: Becken, Beine und Rumpf.
# Phasen aus der Handbahn: Ansprechen (letzte Ruhe vor dem Ausholen), höchster Punkt, Treffpunkt (tiefste Hand danach), Ende.
def phasen(asf, datei):
    sk, F = lade(asf, datei)
    H = np.array([(cmu_pose(sk, f)['lwrist'][2] + cmu_pose(sk, f)['rwrist'][2]) / 2 for f in F]); hy = H[:, 1]
    v = np.r_[0, np.linalg.norm(np.diff(H, axis=0), axis=1)] * 120
    oben = int(np.argmax(hy[:int(np.argmax(v))])); treffer = oben + int(np.argmin(hy[oben:oben + 120]))
    ruhig = np.where(v[:oben] < 0.05)[0]; ansprechen = int(ruhig[-1]) if len(ruhig) else 0
    ende = treffer + int(np.argmax(hy[treffer:treffer + 150]))
    return ansprechen, oben, treffer, ende
SCHUSS = {}
for name, sp in (('schlag', False), ('schlagSp', True)):
    an, ob, tr, en = phasen(None, '64_08.bvh'); a0 = max(0, an - 12); N = en + 6 - a0
    backe(name, None, '64_08.bvh', 0, 0, einmal=(a0, N), spiegel=sp)
    SCHUSS[name] = {k: round((f - a0) / 120.0, 4) for k, f in (('ansprechen', an), ('oben', ob), ('treffer', tr), ('ende', en))}
    SCHUSS[name]['dauer'] = round((N - 1) / 120.0, 4)
print('SCHUSS', SCHUSS)
# Ballannahme: Ansprechhaltung eines Putts (64_14, ruhig vor dem Ausholen, dann kurzes Zurücknehmen); im Spiel als additive
# Oberkörperschicht über dem Gang (Rumpf gerundet, Schultern vor, Kopf über dem Ball)
ANNAHME = {}
for name, sp in (('annahme', False), ('annahmeSp', True)):
    a0, N = 240, 231
    backe(name, None, '64_14.bvh', 0, 0, einmal=(a0, N), spiegel=sp)
    ANNAHME[name] = {'ruhe': 0.0, 'auf': round((300 - a0) / 120.0, 4), 'oben': round((355 - a0) / 120.0, 4), 'dauer': round((N - 1) / 120.0, 4)}
print('ANNAHME', ANNAHME)
SCHUSS['annahme'] = ANNAHME['annahme']
# Torjubel: Hocke und Freudensprung mit ausgebreiteten Armen (142_09 „Joy“), danach Arme hoch und Faust („Yes!“, 79_69
# „very happy“, Anfang und Ende neutral, daher als Schleife spielbar)
backe('jubelSprung', None, '142_09.bvh', 0, 0, einmal=(200, 141), sprung=True)
backe('jubel', None, '79_69.bvh', 0, 0, einmal=(100, 621), sprung=True)
SCHUSS['jubel'] = {'sprung': round(140 / 120.0, 4), 'jubel': round(620 / 120.0, 4), 'jubelStart': round(40 / 120.0, 4)}
print('JUBEL', SCHUSS['jubel'])
# Enttäuschung nach Fehlschuss: Kopf sinkt, Schultern fallen, Hand an Stirn und Gesicht („sad“, CMU 79_71, BVH), Bild 60–720.
# Das rechte Bein ist in dieser Aufnahme fehlerhaft (Fuß 0,49 m seitlich bei gestrecktem Knie); im Spiel wirkt nur der Oberkörper.
backe('enttaeuscht', None, '79_71.bvh', 0, 0, einmal=(60, 661))
SCHUSS['enttaeuscht'] = {'dauer': round(660 / 120.0, 4)}
arm.animation_data.action = bpy.data.actions['stehen']
arm['tempi'] = json.dumps(TEMPI); arm['perioden'] = json.dumps(PERIODEN)
arm['schuss'] = json.dumps(SCHUSS)

# ---------------------------------------------------------------- Export
# Glatte Oberflächen: Körper und Kleidung einmal unterteilen (Catmull-Clark, vor dem Skelett angewandt; Gewichte und UVs werden
# mit interpoliert). Ohne das zeigen Ärmel, Saum und Gesicht im Bild Treppen an den Kanten. Haare, Augen, Brauen, Wimpern bleiben.
UNTERTEILT = []
for ob in [o for o in bpy.data.objects if o.type == 'MESH']:
    if any(k in ob.name.lower() for k in ('haar', 'auge', 'braue', 'wimper')): continue
    m = ob.modifiers.new('Glatt', 'SUBSURF'); m.levels = 1; m.render_levels = 1; m.uv_smooth = 'PRESERVE_BOUNDARIES'
    bpy.context.view_layer.objects.active = ob
    with bpy.context.temp_override(object=ob, active_object=ob):
        bpy.ops.object.modifier_move_to_index(modifier='Glatt', index=0); bpy.ops.object.modifier_apply(modifier='Glatt')
    UNTERTEILT.append((ob.name, len(ob.data.vertices)))
print('UNTERTEILT', UNTERTEILT)

# Texturen verkleinern (Ladezeit im Browser); WebP behält den Alphakanal von Haaren, Brauen, Wimpern.
for im in bpy.data.images:
    if not im.size[0]: continue
    n = im.name.lower()
    ziel = 256 if 'eye' in n and 'brow' not in n and 'lash' not in n else 512 if ('brow' in n or 'lash' in n or 'shoes' in n) else 2048 if 'skinned' in n else 1024   # Haut in voller Auflösung (Gesicht in Nahaufnahmen)
    if im.size[0] > ziel: im.scale(ziel, max(1, round(im.size[1] * ziel / im.size[0])))
bpy.ops.export_scene.gltf(filepath=ZIEL, export_format='GLB', export_animation_mode='ACTIONS', export_extras=True, export_image_format='WEBP',
                          export_image_quality=90, export_skins=True, export_all_influences=False, export_apply=False, export_yup=True)
print('FERTIG', ZIEL, os.path.getsize(ZIEL))
