#!/usr/bin/env python3
"""Erzeugt floorball-penalty/offline.html: wie index.html, aber Three.js, der GLTF-Lader und das Spielermodell
(modelle/spieler.glb) sind eingebettet (kein CDN, kein Internet nötig).

Aufruf (aus dem Repository-Stamm):
    npm pack three@0.160.0 && tar xzf three-0.160.0.tgz package/build/three.module.min.js package/LICENSE package/examples/jsm/loaders/GLTFLoader.js package/examples/jsm/utils/BufferGeometryUtils.js package/examples/jsm/utils/SkeletonUtils.js
    python3 floorball-penalty/werkzeuge/offline_bauen.py package/build/three.module.min.js package/LICENSE
Die Zusatzmodule werden neben dem Three.js-Build gesucht (package/examples/jsm/...).
"""
import base64, hashlib, pathlib, re, sys

ORDNER = pathlib.Path(__file__).resolve().parent.parent
CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js'
ZUSATZ = {
    'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js': 'examples/jsm/loaders/GLTFLoader.js',
    'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/BufferGeometryUtils.js': 'examples/jsm/utils/BufferGeometryUtils.js',
    'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/SkeletonUtils.js': 'examples/jsm/utils/SkeletonUtils.js',
}
MODUL_START = '<script type="module">'

def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    three = pathlib.Path(sys.argv[1]).read_bytes()
    lizenz = pathlib.Path(sys.argv[2]).read_text(encoding='utf-8').strip() if len(sys.argv) > 2 else 'MIT License, Copyright © 2010-2023 three.js authors'
    if not re.search(rb'(REVISION\s*=\s*|^const t=)["\']160["\']', three[:4000] if b'@license' in three[:200] else three, re.M):
        sys.exit('Falsche Three.js-Version: erwartet wird 0.160.0 (REVISION 160).')
    html = (ORDNER / 'index.html').read_text(encoding='utf-8')
    if html.count(CDN) != 1:
        sys.exit('CDN-Adresse in index.html nicht genau einmal gefunden.')
    daten = 'data:text/javascript;base64,' + base64.b64encode(three).decode('ascii')
    hinweis = ('<!-- Offline-Fassung: Three.js r160 ist eingebettet (sha256 ' + hashlib.sha256(three).hexdigest() + ').\n'
               + lizenz.replace('--', '- -') + '\n-->\n')
    html = html.replace(CDN, daten).replace('<!doctype html>', '<!doctype html>\n' + hinweis, 1)
    # Zusatzmodule: relative Importe auf die Namen der Import-Map umstellen (data:-Module kennen keine relativen Pfade)
    paket = pathlib.Path(sys.argv[1]).resolve().parent.parent
    for url, rel in ZUSATZ.items():
        if html.count(url) != 1:
            sys.exit('Adresse nicht genau einmal gefunden: ' + url)
        quelle = (paket / rel).read_text(encoding='utf-8').replace("from '../utils/BufferGeometryUtils.js'", "from 'three/addons/utils/BufferGeometryUtils.js'")
        html = html.replace(url, 'data:text/javascript;base64,' + base64.b64encode(quelle.encode('utf-8')).decode('ascii'))
    # Spielermodell einbetten (wird von RealSpieler.laden() aus #spieler-glb gelesen)
    glb = (ORDNER / 'modelle' / 'spieler.glb').read_bytes()
    if html.count(MODUL_START) != 1:
        sys.exit('Modul-Skript nicht genau einmal gefunden.')
    html = html.replace(MODUL_START, '<script id="spieler-glb" type="application/octet-stream">' + base64.b64encode(glb).decode('ascii') + '</script>\n' + MODUL_START, 1)
    ziel = ORDNER / 'offline.html'
    ziel.write_text(html, encoding='utf-8')
    print(ziel, len(html), 'Zeichen')

if __name__ == '__main__':
    main()
