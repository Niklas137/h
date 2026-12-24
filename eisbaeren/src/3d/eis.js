// Eisfläche, Bande, Glas, Tore und Bänke wie bei einem Heimspiel der Eisbären.
// Maße: DEL-Regelbuch 2026/27, Regel 1. Werbung unter dem Eis: Lage, Größe und Drehung aus einem Vereinsfoto vom Oktober 2026
// (eisbaeren.de, Premium Seat) in die Draufsicht gerechnet und mit Spielfotos vom 06.12. und 13.12.2026 abgeglichen.
// Marken stehen als Text in eigener Schrift. Drei Eckfelder sind auf den Fotos nicht lesbar und hier nur angedeutet.
import * as THREE from 'three';
import { zufall } from '../arena-plan.js';
import { V, C, SCHRIFT, SCHRIFT2, Sammler, rundRechteck, teilen, leinwand, hallenMaterial, leuchtMaterial, HALLENLICHT, dazu, mix } from './grund.js';

export const EISWEG = rundRechteck(30, 15, 8.5, 14); // 60 x 30 m, Eckradius 8,5 m
// Farben, wie sie durch das Eis zu sehen sind: am Vereinsfoto und an vier Spielfotos vom Dezember 2026 gemessen, deutlich blasser als die Farbe selbst
const ROT = '#d79fa3', BLAU = '#8bb2db', HELLBLAU = '#c5ddf1', DECKUNG = .66;

function eisKarte(gross, logo) {
  return leinwand(gross ? 4096 : 2048, gross ? 2048 : 1024, (x, w, h) => {
    const m = w / 60, X = (v) => (v + 30) * m, Z = (v) => (v + 15) * m, r = zufall('eis');
    x.fillStyle = '#f3f8fb'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const a = r() * w, b = r() * h, k = (3 + r() * 9) * m, g = x.createRadialGradient(a, b, 0, a, b, k); g.addColorStop(0, i % 3 ? 'rgba(214,230,240,.20)' : 'rgba(255,255,255,.30)'); g.addColorStop(1, 'rgba(230,240,248,0)'); x.fillStyle = g; x.fillRect(a - k, b - k, 2 * k, 2 * k); }
    const schrift = (t, a, b, hoehe, f, { dreh = 0, s = SCHRIFT, g = 800, breite, deck = 1, kursiv = false } = {}) => { x.save(); x.translate(X(a), Z(b)); x.rotate(dreh); x.globalAlpha *= deck; if (kursiv) x.transform(1, 0, -.2, 1, 0, 0); x.fillStyle = f; x.font = `${g} ${hoehe * 1.38 * m}px ${s}`; x.textAlign = 'center'; x.textBaseline = 'middle'; const mw = x.measureText(t).width / m; if (breite) x.scale(breite / mw, 1); x.fillText(t, 0, hoehe * .06 * m); x.restore(); };
    const kreis = (a, b, rad, f, strich) => { x.beginPath(); x.arc(X(a), Z(b), rad * m, 0, 7); if (strich) { x.strokeStyle = f; x.lineWidth = strich * m; x.stroke(); } else { x.fillStyle = f; x.fill(); } };
    const strich = (x0, z0, x1, z1, b, f) => { x.strokeStyle = f; x.lineWidth = b * m; x.beginPath(); x.moveTo(X(x0), Z(z0)); x.lineTo(X(x1), Z(z1)); x.stroke(); };
    /* Werbung unter dem Eis. Örtliche Felder: Mitte und Drehung wie auf dem Eis, u nach rechts, v nach unten, Angaben in Metern */
    x.globalAlpha = DECKUNG;
    const GRAU = '#4b525b', TIEF = '#22324e', PINK = '#c94f7c', GELB = '#f3cf57', SERIFE = 'Rockwell, "Roboto Slab", Georgia, "Times New Roman", serif';
    const ort = (cx, cz, grad) => { const w = grad * Math.PI / 180, c = Math.cos(w), k = Math.sin(w), p = (u, v) => [cx + u * c - v * k, cz + u * k + v * c];
      const innen = (f) => { x.save(); x.translate(X(cx), Z(cz)); x.rotate(w); f(); x.restore(); };
      return { p, innen, text: (t, u, v, hoehe, f, o = {}) => { const [a, b] = p(u, v); schrift(t, a, b, hoehe, f, { ...o, dreh: w + (o.dreh || 0) }); }, feld: (u0, v0, u1, v1, f) => innen(() => { x.fillStyle = f; x.fillRect(u0 * m, v0 * m, (u1 - u0) * m, (v1 - v0) * m); }), linie: (l, b, f) => innen(() => { x.strokeStyle = f; x.lineWidth = b * m; x.beginPath(); l.forEach(([u, v], i) => x[i ? 'lineTo' : 'moveTo'](u * m, v * m)); x.stroke(); }) }; };
    // Zeichen, die auf keinem Foto lesbar sind: weiche, buchstabenhohe Marken in passender Farbe
    const andeutung = (o, u0, u1, v, hoehe, f, n) => { const q = 7, c = document.createElement('canvas'); c.width = Math.ceil((u1 - u0) * q) + 4; c.height = Math.ceil(hoehe * q) + 4; zeichen(c.getContext('2d'), r, 2, 2, c.width - 4, c.height - 4, n, f); o.innen(() => x.drawImage(c, (u0 - 2 / q) * m, (v - hoehe / 2 - 2 / q) * m, c.width / q * m, c.height / q * m)); };
    const mit = (k, f) => { const a = x.globalAlpha; x.globalAlpha = a * k; f(); x.globalAlpha = a; };
    // Mittelkreis und Mittelzone
    mit(.58, () => { for (const [t, f, z] of [['LIQUI', '#1f58b5', -1.26], ['MOLY', '#d3222f', 1.26]]) { x.fillStyle = f; x.fillRect(X(-3.55), Z(z - 1.14), 7.1 * m, 2.28 * m); mit(1.7, () => schrift(t, 0, z, 1.92, '#f6fafc', { breite: 6.3 })); } });
    for (const s of [-1, 1]) schrift('T', s * 10, 0, 3, '#cf4f97', { g: 700, s: SERIFE, breite: 2.4, deck: .68 });
    schrift('GASAG', -2.65, -7.2, .6, TIEF, { g: 800, s: SCHRIFT2, breite: 4, deck: 1.3 }); schrift('Uber', 2.87, -8.1, 1.05, GRAU, { g: 600, s: SCHRIFT2, breite: 2.6, deck: 1.05 }); schrift('Arena', 3.0, -6.3, .95, GRAU, { g: 500, s: SCHRIFT2, breite: 3.25, deck: 1.05 });
    mit(.8, () => { x.fillStyle = '#d5273a'; x.fillRect(X(-5.04), Z(6.4), 2 * m, 1.93 * m); mit(1.25, () => schrift('PENNY.', -4.02, 7.32, .6, '#f6fafc', { breite: 1.72 })); }); x.strokeStyle = '#b9bfc8'; x.lineWidth = .05 * m; x.strokeRect(X(-3.04), Z(6.42), 2.22 * m, 1.89 * m); schrift('DEL', -1.95, 7.32, .78, '#d5273a', { breite: 1.7, kursiv: true, deck: .62 });
    ['B', 'E', 'S', 'T'].forEach((t, i) => { schrift(t, 1.12 + i * 1.09, 7.35, 1.12, GRAU, { g: 700, s: SERIFE, breite: .86 }); x.fillStyle = '#8d4a8c'; x.fillRect(X(1.57 + i * 1.09), Z(7.25), .17 * m, .2 * m); });
    // Bullykreis links hinten: Eisbären Strom, Kulturplakatierung (beide aus Buchstabenabstand und Farbe erschlossen)
    { const o = ort(-20, -7, -19); o.text('EISBÄREN', -.92, -2.62, .6, TIEF, { breite: 2.62, deck: 1.35 }); o.linie([[.66, -2.95], [.66, -2.29]], .05, TIEF); o.text('STROM', 1.7, -2.62, .6, TIEF, { g: 700, breite: 1.62, deck: 1.15 }); o.text('Kulturplakatierung', .35, 2.54, .6, '#d0287c', { g: 600, s: SCHRIFT2, breite: 6.4, deck: .75 }); }
    // Bullykreis rechts hinten: Sparda-Bank, von beiden Seiten lesbar
    { const o = ort(20, -7, 20); for (const k of [0, Math.PI]) o.innen(() => { x.rotate(k); x.beginPath(); x.arc(0, 0, 3.73 * m, 0, 7); x.clip(); x.fillStyle = '#2358a8'; x.fillRect(-4 * m, -4 * m, 8 * m, 1.89 * m); x.fillStyle = '#ea7a35'; x.fillRect(-4 * m, -2.05 * m, 8 * m, .23 * m); }); o.text('Sparda-Bank', 0, -2.66, .62, '#f6fafc', { g: 600, s: SCHRIFT2, breite: 3.5 }); o.text('Sparda-Bank', 0, 2.66, .62, '#f6fafc', { g: 600, s: SCHRIFT2, breite: 3.5, dreh: Math.PI }); }
    // Bullykreis links vorn: MASCOT WORKWEAR zweimal
    { const o = ort(-20, 7, -27); for (const [a, b, d] of [[-2.67, -1.42, 0], [2.12, 3.22, .35]]) { o.text('MASCOT', .02 + d, a, .86, GRAU, { g: 700, s: SCHRIFT2, breite: 5.1 }); o.text('®', 2.8 + d, a - .28, .3, GRAU, { g: 700, s: SCHRIFT2 }); o.text('WORKWEAR', .15 + d, b, .62, GRAU, { g: 700, s: SCHRIFT2, breite: 5.4 }); } }
    // Bullykreis rechts vorn: Autohaus König und Jeep
    { const o = ort(20, 7, 27), [a, b] = o.p(.175, -2.2), k = ort(a, b, 30); k.feld(-2.16, -1.25, 2.16, 1.25, GELB); mit(.55, () => k.feld(-1.85, -1.02, 1.85, -.36, '#2d3947')); k.text('AUTOHAUS', 0, -.69, .44, '#fbe9ad', { breite: 3.2 }); k.text('KÖNIG', 0, .27, .82, '#2d3947', { g: 700, s: SCHRIFT2, breite: 3.6, deck: .62 }); k.text('MOBILITÄT IM MITTELPUNKT', 0, .98, .2, '#2d3947', { g: 600, breite: 3.6, deck: .62 }); o.text('Jeep', -.24, 2.36, 2.1, '#59626b', { g: 700, s: SCHRIFT2, breite: 5.9 }); }
    // Hinter den Toren: LEONARDO Hotels, außen zur Mitte und innen zur Endbande lesbar
    for (const s of [-1, 1]) { const q = Math.PI / 2 * s; schrift('LEONARDO', s * 28.87, 0, .64, PINK, { dreh: q, g: 600, s: SCHRIFT2, breite: 5.5 }); schrift('Hotels', s * 28.2, 0, .42, PINK, { dreh: q, g: 500, s: SCHRIFT2, breite: 1.5, kursiv: true }); schrift('LEONARDO', s * 27.45, .75 * s, .36, PINK, { dreh: -q, g: 600, s: SCHRIFT2, breite: 2.9 }); schrift('Hotels', s * 27.45, -1.6 * s, .34, PINK, { dreh: -q, g: 500, s: SCHRIFT2, breite: 1.15, kursiv: true }); }
    // Ecke links hinten: Neumann-Gerüstbau-GmbH auf Gelb, Schrift zur Mitte hin höher, Gerüst vereinfacht
    { const o = ort(-27.4, -5.6, -90), B = '#5b6a8c'; o.feld(-1.22, -1.22, 3.5, 1.1, GELB); o.linie([[-.67, -.95], [-.67, .87]], .09, B); o.linie([[-.27, -.92], [-.27, -.42]], .09, B); o.linie([[-.27, .5], [-.27, .64]], .09, B); o.linie([[-1.07, .37], [3.3, .37]], .045, B); o.linie([[-1.07, .47], [3.3, .47]], .03, B); o.linie([[-1.07, .37], [-.72, .07], [-.5, -.05]], .04, B);
      const t = 'NEUMANN-GERÜSTBAU-GMBH', n = t.length; o.innen(() => { x.fillStyle = B; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `800 ${m}px ${SCHRIFT}`; for (let i = 0; i < n; i++) { const h2 = .42 + .5 * Math.sin(Math.PI * (i + .5) / n) ** 1.2, bw = x.measureText(t[i]).width; x.save(); x.translate((-.42 + i * .164) * m, .25 * m); x.scale(.142 * m / bw * (t[i] === '-' ? .5 : 1), h2 / .7); x.fillText(t[i], 0, 0); x.restore(); } }); }
    // Übrige Ecken: Lage und Farbe belegt, Text nicht lesbar
    { const o = ort(27.7, -6.9, 90); andeutung(o, -.95, 2.05, 0, .38, GRAU, 10); o.innen(() => { x.strokeStyle = GRAU; x.lineWidth = .14 * m; x.beginPath(); x.arc(-1.8 * m, .9 * m, .42 * m, 0, 7); x.stroke(); }); o.feld(-.4, -.75, .2, -.35, '#d0506a'); }
    andeutung(ort(-27.55, 7.1, -90), -2.3, 2.3, 0, .62, '#59616e', 12); { const o = ort(26.65, 8.2, 90); o.innen(() => { x.fillStyle = '#3f63a6'; x.beginPath(); x.arc(-2.95 * m, 0, .46 * m, 0, 7); x.fill(); }); andeutung(o, -2.2, 1.2, 0, .8, '#3f63a6', 6); andeutung(o, 1.5, 3.5, 0, .8, '#3f63a6', 4); }
    if (logo) { x.globalAlpha = .95; const k = 4.1 * m; x.drawImage(logo, X(0) - k, Z(0) - k, 2 * k, 2 * k); }
    /* Linien nach Regel 1.5 bis 1.9 */
    x.globalAlpha = .9;
    const ecke = (v) => { const d = Math.abs(v) - 21.5; return d <= 0 ? 15 : 6.5 + Math.sqrt(Math.max(0, 8.5 * 8.5 - d * d)); };
    for (const s of [-1, 1]) { strich(s * 7.5, -15, s * 7.5, 15, .3, BLAU); const e = ecke(26); strich(s * 26, -e, s * 26, e, .05, ROT); for (const t of [-1, 1]) strich(s * 26, t * 3.4, s * 30, t * 4.3, .05, ROT); }
    strich(0, -15, 0, 15, .3, ROT); x.fillStyle = '#f3f8fb'; for (let z = -15; z < 15; z += .6) x.fillRect(X(-.03), Z(z), .06 * m, .3 * m);
    kreis(0, 0, 4.5, BLAU, .05); kreis(0, 0, .15, BLAU);
    x.beginPath(); x.arc(X(0), Z(15), 3 * m, Math.PI, 2 * Math.PI); x.strokeStyle = ROT; x.lineWidth = .05 * m; x.stroke(); // Schiedsrichterkreis vor der Zeitnahme
    const punkt = (a, b) => { x.save(); x.beginPath(); x.arc(X(a), Z(b), .3 * m, 0, 7); x.clip(); x.fillStyle = '#f7fafc'; x.fillRect(X(a) - m, Z(b) - m, 2 * m, 2 * m); x.fillStyle = ROT; x.fillRect(X(a) - .22 * m, Z(b) - m, .44 * m, 2 * m); x.restore(); kreis(a, b, .285, ROT, .03); };
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      punkt(s * 6, t * 7); punkt(s * 20, t * 7); kreis(s * 20, t * 7, 4.5, ROT, .05);
      for (const o of [-1, 1]) { for (const d of [-.85, .85]) strich(s * 20 + d, t * 7 + o * 4.5, s * 20 + d, t * 7 + o * 5.1, .05, ROT); // Striche außen am Kreis
        for (const p of [-1, 1]) { const ax = s * 20 + o * .6, az = t * 7 + p * .225; strich(ax, az, ax + o * 1.2, az, .05, ROT); strich(ax, az, ax, az + p * .9, .05, ROT); } } // L-Marken
    }
    for (const s of [-1, 1]) { // Torraum: 2,44 m breit, Bogen mit 1,83 m
      const cx = X(s * 26), cz = Z(0), a = Math.asin(1.22 / 1.83), k = Math.cos(a) * 1.83; x.beginPath(); x.moveTo(cx, cz - 1.22 * m); x.lineTo(cx - s * k * m, cz - 1.22 * m); x.arc(cx, cz, 1.83 * m, s > 0 ? Math.PI + a : -a, s > 0 ? Math.PI - a : a, s > 0); x.lineTo(cx, cz + 1.22 * m); x.closePath(); x.fillStyle = HELLBLAU; x.fill(); x.strokeStyle = ROT; x.lineWidth = .05 * m; x.stroke(); strich(s * 26, -1.22, s * 26, 1.22, .05, ROT);
      for (const t of [-1, 1]) strich(s * (26 - 1.22), t * 1.22, s * (26 - 1.22), t * 1.09, .05, ROT);
    }
    /* Eis über der Farbe: Schleier und Laufspuren */
    x.globalAlpha = .13; x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
    x.lineCap = 'round'; for (let i = 0; i < 1500; i++) { const a = r() * w, b = r() * h, l = (1.5 + r() * 5) * m, q = r() * 6.3, k = (r() - .5) * 1.4; x.globalAlpha = .05 + r() * .13; x.strokeStyle = r() < .75 ? '#ffffff' : '#c4d8e4'; x.lineWidth = (.012 + r() * .03) * m; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + Math.cos(q) * l * .5, b + Math.sin(q) * l * .5, a + Math.cos(q + k) * l, b + Math.sin(q + k) * l); x.stroke(); }
    x.globalAlpha = 1;
  });
}
const kratzer = () => leinwand(512, 512, (x, w) => { const r = zufall('kratzer'); x.fillStyle = '#808080'; x.fillRect(0, 0, w, w); for (let i = 0; i < 420; i++) { const a = r() * w, b = r() * w, l = 30 + r() * 190, q = r() * 6.3, k = (r() - .5) * 1.6; x.strokeStyle = r() < .6 ? '#fff' : '#333'; x.globalAlpha = .08 + r() * .3; x.lineWidth = .5 + r() * 1.3; for (const dx of [-w, 0, w]) for (const dz of [-w, 0, w]) { x.beginPath(); x.moveTo(a + dx, b + dz); x.quadraticCurveTo(a + dx + Math.cos(q) * l / 2, b + dz + Math.sin(q) * l / 2, a + dx + Math.cos(q + k) * l, b + dz + Math.sin(q + k) * l); x.stroke(); } } }, { wdh: true, srgb: false });

/** Maschendraht/Netz mit sauberer Glättung in jeder Entfernung. uv in Maschen. */
export const netzMaterial = (farbe, { dick = .09, deck = 1 } = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uF: { value: C(farbe) }, uW: { value: dick }, uDeck: { value: deck } },
  vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform vec3 uF; uniform float uW,uDeck; varying vec2 vU; float l(float x){ float f=max(fwidth(x),1e-4),d=abs(fract(x-.5)-.5); return mix(clamp((uW-d)/f+.5,0.,1.),2.*uW,clamp(f*1.6-.4,0.,1.)); }
    void main(){ float a=1.-(1.-l(vU.x))*(1.-l(vU.y)); gl_FragColor=vec4(uF,a*uDeck);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` });

/** Lofted Fläche zwischen zwei gleich langen Linien, uv in Maschen */
function loft(linien, masche) { const pos = [], uv = [], idx = [], n = linien[0].length; let u; linien.forEach((l, j) => { u = 0; l.forEach((p, i) => { if (i) u += Math.hypot(...p.map((v, k) => v - l[i - 1][k])); pos.push(...p); uv.push(u / masche, j * 1.25 / (linien.length - 1) / masche); }); }); for (let j = 0; j < linien.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; idx.push(a, a + 1, a + n + 1, a, a + n + 1, a + n); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; }

/** Buchstabenhohe Marken für Schrift, die auf keinem Foto lesbar ist */
function zeichen(y, r, x0, y0, breite, hoehe, n, f) { const b = breite / n; y.fillStyle = f; for (let i = 0; i < n; i++) { const a = x0 + i * b, l = b * .74, d = Math.max(1.6, b * .24); y.fillRect(a, y0, d, hoehe); if (r() < .75) y.fillRect(a + l - d, y0 + (r() < .4 ? hoehe * .45 : 0), d, hoehe * (r() < .5 ? .55 : 1)); for (const k of [0, .42, .84]) if (r() < .62) y.fillRect(a, y0 + hoehe * k, l, hoehe * .17); } }

/* ---------- LED-Bande: sechs Szenen, jede ein Viertel des Umfangs lang und viermal rundum ---------- */
// Szene 1, 3 und 4: Spielfotos vom Dezember 2026, Abstände dort gemessen. Szene 2: Vereinsfoto vom Oktober 2026, jede Marke an der gemessenen Stelle;
// drei Felder sind dort nicht lesbar, an ihrer Stelle steht hier der Vereinsname. Szene 5: weitere Namen aus den Dezemberfotos, dazu Verein und Sparda-Bank
// (beide nicht auf der LED belegt). Szene 6: Partnerliste des Vereins. Reihenfolge und Abstände der Szenen 5 und 6 sind angenommen.
const SZENEN = 6;
const bandeKarte = (umfang) => leinwand(4096, 96 * SZENEN, (x, w, h) => {
  const V = umfang / 4, m = w / V, z = h / SZENEN, GRAU = '#4d525c', DUNKEL = '#2b2f39', BLAU = '#4650d8';
  x.fillStyle = '#f1ecfb'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle';
  /** Text von a bis b Metern in Zeile j, Versalhöhe k der Bandenhöhe. Ohne b: natürliche Breite um die Mitte a */
  const text = (j, t, a, b, k, f, { g = 800, s = SCHRIFT, y = .53, zieh = 1 } = {}) => { x.font = `${g} ${z * k * 1.42}px ${s}`; const n = x.measureText(t).width, l = b == null ? n * zieh * m / 141 : (b - a) * m, c = b == null ? a * m : (a + b) / 2 * m; x.fillStyle = f; for (const o of [-w, 0, w]) { if (c + o + l / 2 < 0 || c + o - l / 2 > w) continue; x.save(); x.translate(c + o, (j + y) * z); x.scale(l / n, 1); x.fillText(t, 0, z * k * .05); x.restore(); } };
  const kasten = (j, a, y, b, l, f) => { x.fillStyle = f; x.fillRect(a * m, (j + y) * z, b * m, l * z); };
  for (let i = 0; i < 9; i++) { const a = (i + .5) * V / 9 - 2.2; // Abstand 4,6 m
    kasten(0, a, .13, .82, .36, '#2458c0'); kasten(0, a, .51, .82, .36, '#d6283a'); text(0, 'LIQUI', a + .06, a + .76, .28, '#fff', { y: .31 }); text(0, 'MOLY', a + .06, a + .76, .28, '#fff', { y: .69 }); text(0, 'FOR THE DRIVERS', a + 1.02, a + 4.3, .52, GRAU);
    text(2, 'Burgermeister', a + .25, a + 4.05, .52, '#1f9f62', { g: 700 }); }
  text(1, 'aohostels.com', .5, 5, .5, BLAU, { g: 700, s: SCHRIFT2 }); text(1, 'aohostels.com', 5.65, 10.15, .5, BLAU, { g: 700, s: SCHRIFT2 }); text(1, 'EISBÄREN BERLIN', 12.2, 19.15, .5, '#1f3f8f'); text(1, 'EISBÄREN BERLIN', 21.3, 26.6, .5, '#a3203c'); text(1, 'SEIT 1954', 27.6, 30.2, .42, GRAU, { g: 700 });
  text(1, 'ZEMKE', 30.9, 35.4, .6, '#666b75'); text(1, 'CARAVAN-PARK', 36.2, 39.1, .5, DUNKEL); text(1, 'am', 39.3, 39.75, .34, DUNKEL, { g: 600 }); text(1, 'BARNIM', 39.95, 41.2, .5, DUNKEL);
  for (let i = 0; i < 6; i++) text(3, 'mit der Uber App. Jetzt Fahrt buchen', (i + .5) * V / 6, null, .28, '#7f859c', { g: 400, s: SCHRIFT2 });
  [['GASAG', '#1d2f6f', 1.5], ['BERLINER RUNDFUNK 91.4', '#22408f'], ['MASCOT WORKWEAR', '#4a4458'], ['PROVEN EXPERT', '#16907a'], ['APEX', '#37407e', 1.3], ['EISBÄREN BERLIN', '#7d1a33'], ['SPARDA-BANK BERLIN', '#1f55a5']].forEach(([t, f, zieh = 1], i, l) => text(4, t, (i + .5) * V / l.length, null, .54, f, { zieh }));
  [['hella', '#1f6fb5', 1.2], ['CAMP DAVID', DUNKEL], ['CONTIPARK', '#c4571f'], ['LEONARDO HOTELS', '#c0457a'], ['COSY WASCH', '#1f7fb0'], ['RUDOLF WEBER', '#2d5a3c'], ['SCHLENTZEK & KÜHN', GRAU], ['SVEN WALTER LOGISTIK', '#8a2f2f'], ['UNIVERSAL', '#2a4d8f']].forEach(([t, f, zieh = 1], i, l) => text(5, t, (i + .5) * V / l.length, null, .46, f, { zieh, g: 700 }));
}, { wdh: true });
/** Fortlaufende Leiste: je Wiederholungen je Karte, Schrift füllt den Anteil breite. punkt: Farbe des letzten Zeichens */
const leiste = (text, grund, farbe, { w, h, je = 1, breite = .62, hoehe = .62, punkt = null, s = SCHRIFT, g = 800 }) => leinwand(w, h, (x) => {
  x.fillStyle = grund; x.fillRect(0, 0, w, h); x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = `${g} ${h * hoehe * 1.42}px ${s}`; const kern = punkt ? text.slice(0, -1) : text, a = x.measureText(kern).width, b = x.measureText(text).width, k = breite * w / je / b;
  for (let i = 0; i < je; i++) { x.save(); x.translate((i + .5) * w / je - b * k / 2, h * (.5 + hoehe * .05)); x.scale(k, 1); x.fillStyle = farbe; x.fillText(kern, 0, 0); if (punkt) { x.fillStyle = punkt; x.fillText(text.at(-1), a, 0); } x.restore(); } }, { wdh: true });

export function baueEis(u, { gross = true, logo = null } = {}) {
  const g = new THREE.Group(), zeit = { value: 0 }, DS = THREE.DoubleSide;
  /* ---- Eis ---- */
  const s = new Sammler(); s.farbe('#ffffff').flaeche(EISWEG, 0);
  const eis = s.netz(new THREE.ShaderMaterial({ uniforms: { ...u, uKarte: { value: eisKarte(gross, logo) }, uKratz: { value: kratzer() }, uSpiegel: { value: null }, uSpiegelM: { value: new THREE.Matrix4() }, uSpiegelK: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform sampler2D uKarte,uKratz,uSpiegel,uRausch; uniform mat4 uSpiegelM; uniform float uSpiegelK,uHalle,uUeber; varying vec3 vP;
      void main(){ vec2 uv=vec2((vP.x+30.)/60.,.5-vP.z/30.); vec3 a=texture2D(uKarte,uv).rgb; vec3 v=cameraPosition-vP; float d=length(v); v/=d;
        float k=texture2D(uKratz,vP.xz*.19).r-.5, k2=texture2D(uKratz,vP.zx*.071+.37).r-.5, ra=texture2D(uRausch,vP.xz*.028).g-.5; float nah=exp(-d*.022);
        a*=1.+(k*.20+k2*.13)*nah+ra*.05;
        vec2 q=abs(vP.xz)-vec2(21.5,6.5); float rand=8.5-length(max(q,0.))-min(max(q.x,q.y),0.); // Abstand zur Bande
        float l=(.80+.15*exp(-dot(vP.xz*vec2(.045,.07),vP.xz*vec2(.045,.07))))*(1.-.20*exp(-rand*1.7)); vec3 c=a*l*vec3(.955,.985,1.03)*mix(.12,mix(1.34,1.06,uUeber),uHalle);
        float f=.035+.75*pow(1.-max(v.y,0.),4.5);
        if(uSpiegelK>0.){ vec4 p=uSpiegelM*vec4(vP,1.); vec2 t=p.xy/p.w+vec2(k,k2)*.012; float b=clamp(1.2/d*3.,.004,.045); vec3 r=vec3(0.); float g=0.;
          for(int i=-3;i<=3;i++){ float w=exp(-float(i*i)*.16); r+=texture2D(uSpiegel,t+vec2(k*.004*float(i),float(i)*b*.33)).rgb*w; g+=w; }
          c=mix(c,c*.70+r/g*1.1,min(1.,f*1.2+.12)*uSpiegelK); } else c=mix(c,vec3(.62,.70,.82)*uHalle,f*.35);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); eis.name = 'eis'; g.add(eis);

  /* ---- Bande ---- */
  const umfang = teilen(EISWEG, 1, true).length ? EISWEG.reduce((l, p, i) => { const q = EISWEG[(i + 1) % EISWEG.length]; return l + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0) : 0;
  const nach = (d) => rundRechteck(30 + d, 15 + d, 8.5 + d, 14), b = new Sammler(), jeMeter = (d, l) => { const w = umfang + 2 * Math.PI * d; return Math.round(w / l) / w; }; // Karten je Meter, geht rundum auf
  b.farbe('#e9b423').band(EISWEG, 0, .1, { zu: true }); b.farbe('#eef1f6').band(EISWEG, .25, .28, { zu: true }).band(EISWEG, .96, 1.02, { zu: true });
  const flach = (w0, w1, y, f) => { b.farbe(f); for (let i = 0; i < w0.length; i++) { const j = (i + 1) % w0.length; b.viereck([w0[i][0], y, w0[i][1]], [w0[j][0], y, w0[j][1]], [w1[j][0], y, w1[j][1]], [w1[i][0], y, w1[i][1]], { n: [0, 1, 0] }); } };
  const oben = nach(-.02); b.farbe('#1f55c4').band(oben, 1.02, 1.09, { zu: true }); flach(oben, nach(.14), 1.09, '#2a63d6'); b.farbe('#f0f2f6').band(nach(.14), .0, 1.09, { zu: true, aussen: true, ao: [.5, 1] });
  const kante = nach(.05); b.farbe('#15245c').band(nach(.09), 1.09, 1.24, { zu: true, aussen: true });
  for (const p of teilen(EISWEG, 2.4, true)) { b.farbe('#c9ced8'); const n = [p.dz, -p.dx], k = .012; b.viereck([p.x - p.dx * k - n[0] * .004 * -1, .27, p.z - p.dz * k], [p.x + p.dx * k, .27, p.z + p.dz * k], [p.x + p.dx * k, 1.0, p.z + p.dz * k], [p.x - p.dx * k, 1.0, p.z - p.dz * k]); }
  g.add(b.netz(hallenMaterial(u, { seite: DS, koernung: .05, glanz: .25, leuchtet: .1 })));
  const led = new Sammler({ uv: 2 }); led.farbe('#ffffff').band(nach(-.006), .28, .96, { zu: true, uvM: 4 / umfang });
  const ledMat = new THREE.ShaderMaterial({ side: DS, uniforms: { ...u, uKarte: { value: bandeKarte(umfang) }, uZeit: zeit }, defines: { SZ: SZENEN.toFixed(1) },
    vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D uKarte; uniform float uZeit,uHalle; varying vec2 vU; void main(){ float t=uZeit/9.; float s=floor(t),f=smoothstep(.94,1.,fract(t)); vec2 q=vec2(vU.x,(.012+(1.-vU.y)*.976)/SZ);
        vec3 a=texture2D(uKarte,vec2(q.x,1.-(q.y+mod(s,SZ)/SZ))).rgb,b=texture2D(uKarte,vec2(q.x,1.-(q.y+mod(s+1.,SZ)/SZ))).rgb; vec3 c=mix(a,b,f);
        vec2 g=vU*vec2(3800.,68.),e=fwidth(g); float p=1.-smoothstep(.25,.6,max(e.x,e.y)); vec2 r=fract(g)-.5; c*=mix(1.,smoothstep(.62,.2,length(r))*1.45,p); gl_FragColor=vec4(c*mix(.25,1.12,uHalle),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const ledNetz = led.netz(ledMat); ledNetz.layers.enable(1); g.add(ledNetz);
  const rot = new Sammler({ uv: 2 }); rot.farbe('#ffffff').band(EISWEG, .1, .25, { zu: true, uvM: jeMeter(0, 2) }); const rotN = rot.netz(hallenMaterial(u, { karte: leiste('PENNY.', '#cf1b2f', '#fff', { w: 1024, h: 64, je: 2, punkt: '#f6c62f' }), seite: DS, koernung: .03, leuchtet: .12 })); rotN.layers.enable(1); g.add(rotN);
  const gas = new Sammler({ uv: 2 }); gas.farbe('#ffffff').band(kante, 1.09, 1.24, { zu: true, uvM: jeMeter(.05, 3.6) }); g.add(gas.netz(hallenMaterial(u, { karte: leiste('GASAG', '#1a3364', '#e9eef6', { w: 1024, h: 48, je: 4, breite: .66, hoehe: .5, s: SCHRIFT2 }), seite: DS, koernung: .03, leuchtet: .1 })));

  /* ---- Glas, aus einem Vereinsfoto vom Oktober 2026 zurückgerechnet (auf etwa 0,2 m): Oberkante Kurven 3,46 m, Gegenseite 2,88 m, Haupttribüne 2,67 m, vor den Spielerbänken keines ---- */
  const G = new Sammler({ uv: 2 }), P = new Sammler(), BO = 8.58 * Math.PI / 2, HK = 3.46, HG = 2.88, HH = 2.67;
  // Punkt der Glaslinie 8 cm hinter der Bandenkante; Lauf ab x 21,5 der Gegenseite über Kurve, Haupttribüne und anderes Ende
  const ort = (s) => { const L = [BO, 13, BO, 43, BO, 13, BO, 43]; let k = 0; s = (s + 4 * BO + 112) % (4 * BO + 112); while (k < 7 && s > L[k]) s -= L[k++]; const q = k >> 1, a = (k % 2 ? q : q - 1 + s / BO) * Math.PI / 2, c = Math.cos(a), n = Math.sin(a), w = k % 2 ? s : 0; return [(q < 2 ? 21.5 : -21.5) + 8.58 * c - n * w, (q === 1 || q === 2 ? 6.5 : -6.5) + 8.58 * n + c * w]; };
  const nah = (x) => 2 * BO + 34.5 - x, fern = (x) => 4 * BO + 90.5 + x, PF = { n: ['#d6dde4', .09, .05], w: ['#f4f6f9', .07, .07], s: ['#12151b', .05, .07], b: ['#1b58c8', .09, .07] };
  const pfosten = (x, z, dx, dz, y0, y1, art) => { const [f, w, t] = PF[art]; P.farbe(f); const e = (u, v, y) => [x + dx * u - dz * v, y, z + dz * u + dx * v], K = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [u * w / 2, v * t / 2]);
    for (let k = 0; k < 4; k++) { const A = K[k], B = K[(k + 1) % 4]; P.viereck(e(...B, y0), e(...A, y0), e(...A, y1), e(...B, y1)); } P.viereck(e(...K[0], y1), e(...K[3], y1), e(...K[2], y1), e(...K[1], y1), { n: [0, 1, 0] });
    if (art === 'n') { P.farbe('#4d555f'); for (let y = y0 + .16; y < y1 - .05; y += .27) for (const v of [-t / 2 - .004, t / 2 + .004]) P.viereck(e(-.013, v, y - .013), e(.013, v, y - .013), e(.013, v, y + .013), e(-.013, v, y + .013)); } }; // Schrauben
  let tafeln = 0; const scheibe = (a, c, y0, y1, kante = '#eef4f8') => { tafeln++; G.farbe('#ffffff').viereck([a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]] }); P.farbe(kante).balken([a[0], y1, a[1]], [c[0], y1, c[1]], .018, .018); };
  // Lauf, Glashöhe bis zum nächsten Eintrag (0: offen), Pfostenart; w Tore in der Gegenbande, s Türen, b Enden der Bänke
  const paar = (s, h, art, d = .2) => [[s, h, art], [s + d, h, art]], reihe = (l, h, art = 'n') => l.map((s) => [s, h, art]);
  const FELDER = [...paar(1.11, HK, 'w', .16), [2.1, HK, 'n'], ...paar(2.85, HK, 'w', .16), [3.9, HK, 'n'], ...paar(4.73, HK, 'w', .16), ...reihe([6.25, 7.71, 9.18, 10.56, 12, 13.4, 14.8, 16.18, 17.7, 19.27, 20.71, 22.26, 23.72, 25.3, 26.88, 28.3, 29.9, 31.6, 33.2], HK), ...paar(34.9, HK, 's'), ...paar(36, HK, 's'), ...paar(37.1, HK, 's'), [39, HH, 'n'],
    ...reihe([20.7, 17.7, 14.72, 11.73, 8.75, 7.52].map(nah), HH), ...paar(nah(6.63), HH, 's'), ...paar(nah(5.83), HH, 's'), ...reihe([3.51, .55, -.55, -3.51].map(nah), HH), ...paar(nah(-5.63), HH, 's'), ...paar(nah(-6.43), HH, 's'), ...reihe([-7.52, -8.75, -11.73, -14.72, -17.7, -20.7].map(nah), HH),
    [83.9, HK, 'n'], ...paar(85.6, HK, 's'), ...paar(86.7, HK, 's'), ...paar(87.8, HK, 's'), ...reihe([89.7, 91.2, 92.8, 94.4, 96, 97.6, 99.15, 100.7, 102.2, 103.75, 105.3, 106.8, 108.4, 109.9, 111.45, 112.96, 114.34, 115.83, 117.27, 118.68], HK), [119.56, HK, 'w'], ...paar(120.39, HK, 'w'), ...paar(121.14, HK, 'w'), ...paar(121.86, HK, 'w'),
    [fern(-21), HG, 'w'], ...reihe([-19.23, -17.78, -16.33].map(fern), HG), [fern(-14.53), 0, 'b'], [fern(-1.37), HG, 'b'], [fern(1.48), 0, 'b'], ...[14.5, 14.76, 15.12].map((x) => [fern(x), HG, 'w']), [fern(15.83), HG, 'b'], ...reihe([16.58, 18.12, 19.66].map(fern), HG), [fern(21.2), HK, 'n']];
  FELDER.forEach(([s, h, art], i) => { const [t] = FELDER[(i + 1) % FELDER.length], hv = FELDER[(i + FELDER.length - 1) % FELDER.length][1], a = ort(s), c = ort(t), e = ort(s + .05), l = Math.hypot(e[0] - a[0], e[1] - a[1]), o = Math.max(h, hv);
    pfosten(a[0], a[1], (e[0] - a[0]) / l, (e[1] - a[1]) / l, 1.08, o + (art === 'n' ? .01 : .03), art); if (h) scheibe(a, c, 1.1, h); });
  for (const [a, c] of [[119.56, fern(-21)], [1.11, 4.89]]) for (let i = 0; i < 4; i++) { const p = ort(mix(a, c, i / 4)), r = ort(mix(a, c, (i + 1) / 4)); P.farbe('#f4f6f9').balken([p[0], HK + .02, p[1]], [r[0], HK + .02, r[1]], .07, .07); } // Rahmen der beiden Tore
  // Glas hinter den Bänken und um Strafbänke und Zeitnehmer, ohne Pfosten
  const wand = (x0, z0, x1, z1, y0, y1, n = 1) => { for (let i = 0; i < n; i++) scheibe([mix(x0, x1, i / n), mix(z0, z1, i / n)], [mix(x0, x1, (i + 1) / n), mix(z0, z1, (i + 1) / n)], y0, y1); };
  for (const [x0, x1] of [[-14.5, -1.4], [1.5, 6.4], [7.1, 14.5]]) wand(x0, -17, x1, -17, 1.15, HG, Math.round((x1 - x0) / 2.2)); for (const x of [-14.5, -1.4, 1.5, 14.5]) wand(x, -15.1, x, -17, 1.1, HG);
  for (const t of [-1, 1]) { wand(t * 7.52, 15.1, t * 7.52, 17, 1.1, HH); wand(t * 3.2, 15.6, t * 3.2, 17, 1.1, HH); for (const x of [7.52, 3.2]) pfosten(t * x, 17, 1, 0, 1, HH, 'n'); } wand(-7.52, 17, 7.52, 17, 1.2, HH, 6);
  const pf = P.netz(hallenMaterial(u, { koernung: 0, leuchtet: .16, seite: DS })); pf.layers.enable(1); g.add(pf);
  // Spiegelung an beiden Glasflächen: Blickt man von gegenüber darauf, liegt das helle Eis im Glas; aus der Nähe spiegelt sich die dunkle eigene Tribüne
  const glas = G.netz(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: DS, uniforms: { ...u, uGlas: { value: 1 } }, vertexShader: 'varying vec3 vP,vN; varying vec2 vU; void main(){ vU=uv; vP=position; vN=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D uRausch; uniform float uHalle,uGlas; varying vec3 vP,vN; varying vec2 vU; void main(){ vec3 v=normalize(cameraPosition-vP),n=normalize(vN); float f=.045+.955*pow(1.-abs(dot(v,n)),5.); f=2.*f/(1.+f);
      vec3 r=reflect(-v,n); float hell=.03; if(r.y<-.001){ vec2 q=abs(vP.xz+r.xz*(vP.y/-r.y))-vec2(21.5,6.5); hell=mix(.62,.03,smoothstep(-.4,.4,length(max(q,0.))+min(max(q.x,q.y),0.)-8.5)); }
      float s=texture2D(uRausch,vP.xz*.21+vP.y*.13).g; f=min(1.,f+.05*s*hell*(1.-.6*vU.y)); gl_FragColor=vec4(vec3(.90,.95,1.)*hell*mix(.12,1.,uHalle),f*uGlas);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); glas.renderOrder = 6; glas.name = 'glas'; g.add(glas);
  // Fangnetz hinter den Toren, mindestens bis zur Torlinie
  const N = new Sammler({ uv: 2 }), S = new Sammler(); for (const t of [-1, 1]) { const w = nach(.12).filter(([x]) => x * t > 25.9).sort((a, c) => Math.atan2(a[1], a[0] * t) - Math.atan2(c[1], c[0] * t)); N.band(w, 3.5, 15.5, { uvM: 1 }); S.farbe('#20242c'); for (let i = 1; i < w.length; i++) S.balken([w[i - 1][0], 15.5, w[i - 1][1]], [w[i][0], 15.5, w[i][1]], .05); }
  for (let i = 0; i < N.ex.uv.d.length; i += 2) { N.ex.uv.d[i] *= 22; N.ex.uv.d[i + 1] *= 12 * 22; } const fang = N.netz(netzMaterial('#0e1116', { dick: .03, deck: .7 })); fang.renderOrder = 7; const netz = new THREE.Group(); netz.add(fang, S.netz(hallenMaterial(u, { seite: DS }))); g.add(netz);

  /* ---- Tore ---- */
  const T = new Sammler(), kurve = (p) => new THREE.CatmullRomCurve3(p.map((q) => V(...q)), false, 'centripetal').getPoints(36).map((v) => [v.x, v.y, v.z]);
  const unten = kurve([[0, .03, -.915], [.32, .03, -1.07], [.74, .03, -.96], [1.02, .03, -.52], [1.1, .03, 0], [1.02, .03, .52], [.74, .03, .96], [.32, .03, 1.07], [0, .03, .915]]), ob = kurve([[0, 1.22, -.915], [.2, 1.215, -.9], [.4, 1.21, -.74], [.52, 1.205, -.38], [.55, 1.2, 0], [.52, 1.205, .38], [.4, 1.21, .74], [.2, 1.215, .9], [0, 1.22, .915]]);
  const zwischen = (t) => unten.map((p, i) => [mix(p[0], ob[i][0], t) - Math.sin(t * Math.PI) * .07 * (p[0] > .2 ? 1 : 0), mix(p[1], ob[i][1], t), mix(p[2], ob[i][2], t)]);
  const netze = [loft([0, .25, .5, .75, 1].map(zwischen), .045), loft([ob, ob.map((p) => [0, 1.22, p[2]])], .045)];
  T.farbe('#d0182c'); T.rohr([0, 0, -.915], [0, 1.22, -.915], .03, 8).rohr([0, 0, .915], [0, 1.22, .915], .03, 8).rohr([0, 1.22, -.945], [0, 1.22, .945], .03, 8); for (let i = 1; i < unten.length; i++) T.rohr(unten[i - 1], unten[i], .028, 6);
  T.farbe('#f4f5f7'); for (let i = 1; i < ob.length; i++) T.rohr([ob[i - 1][0], ob[i - 1][1] + .01, ob[i - 1][2]], [ob[i][0], ob[i][1] + .01, ob[i][2]], .045, 7);
  T.farbe('#14171d'); dazu(T, new THREE.CylinderGeometry(.036, .036, .19, 10).translate(.5, 1.36, .12)); T.farbe('#d0182c'); dazu(T, new THREE.CylinderGeometry(.02, .034, .05, 10).translate(.5, 1.48, .12));
  const pol = new Sammler({ uv: 2 }); pol.farbe('#ffffff').band(unten.slice(6, 31).map((p) => [p[0] + .02, p[2]]), .06, .27, { uvM: 1 / .62 }).band(unten.slice(6, 31).map((p) => [p[0] - .01, p[2]]), .06, .27, { uvM: 1 / .62, aussen: true });
  for (const t of [-1, 1]) for (const e of [-1, 1]) { const P = (a, y) => [a, y, t * (.945 + (1.17 - y) * .06) + e * .006]; pol.zu(P(.05, .8), P(.17, .8), P(.17, 1.17), P(.05, 1.17), [0, 0, e], { uv: e > 0 ? [[0, 1], [0, 0], [1, 0], [1, 1]] : [[0, 0], [0, 1], [1, 1], [1, 0]] }); }
  const torG = [T.geometrie(), pol.geometrie()], torM = [hallenMaterial(u, { seite: DS, koernung: .02, leuchtet: .16, glanz: .35 }), hallenMaterial(u, { karte: leiste('PENNY.', '#cf1b2f', '#fff', { w: 256, h: 80, breite: .84, punkt: '#f6c62f' }), seite: DS, koernung: .02, leuchtet: .16 }), netzMaterial('#f2f5f8', { dick: .075, deck: .95 })];
  const schatten = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.4).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vU; void main(){ float a=smoothstep(1.,.2,length(vU)); gl_FragColor=vec4(.10,.17,.27,a*.30); }' }));
  for (const t of [-1, 1]) { const o = new THREE.Group(); o.add(new THREE.Mesh(torG[0], torM[0]), new THREE.Mesh(torG[1], torM[1]), ...netze.map((n) => new THREE.Mesh(n, torM[2]))); const sc = schatten.clone(); sc.position.set(.55, .012, 0); o.add(sc); o.rotation.y = t < 0 ? Math.PI : 0; o.position.x = 26 * t; o.children.forEach((c, i) => { c.layers.enable(1); if (i > 1) c.renderOrder = 3; }); g.add(o); }

  /* ---- Bänke ---- */
  const B = new Sammler(), rueck = new Sammler({ uv: 2 });
  for (const t of [-1, 1]) { const x0 = t > 0 ? 1.5 : -14.5, x1 = t > 0 ? 14.5 : -1.4; B.farbe('#1a1e28').quader(x0, 0, -16.95, x1, .22, -15.16); B.farbe('#20335f').quader(x0 + .3, .6, -16.72, x1 - .3, .68, -16.38); B.farbe('#141821').quader(x0 + .3, .22, -16.6, x1 - .3, .6, -16.5); B.farbe('#dfe4ec').quader(x0, .22, -16.98, x1, 1.12, -16.92); B.farbe('#12214f').quader(x0, .92, -15.32, x1, 1.0, -15.16);
    for (let i = 0; i < 7; i++) { const x = mix(x0, x1, (i + .5) / 7); B.farbe(t < 0 ? '#7d1a33' : '#d9dee6').quader(x - .035, 1.0, -15.28, x + .035, 1.2, -15.21); } } // Trinkflaschen auf der Ablage
  B.farbe('#1a1e28').quader(-1.4, 0, -16.95, 1.5, .2, -15.16); // offenes Feld zwischen den Bänken
  B.farbe('#1a1e28').quader(-7.5, 0, 15.16, 7.5, .2, 16.95); for (const t of [-1, 1]) { B.farbe('#20335f').quader(Math.min(t * 3.5, t * 7.2), .6, 16.35, Math.max(t * 3.5, t * 7.2), .68, 16.7); B.farbe('#dfe4ec').quader(Math.min(t * 3.2, t * 7.5), .2, 16.88, Math.max(t * 3.2, t * 7.5), 1.12, 16.94); } B.farbe('#2b3140').quader(-2.2, .2, 15.5, 2.2, 1.0, 16.0); B.farbe('#e9edf3').quader(-2.2, 1.0, 15.42, 2.2, 1.05, 16.05);
  for (const x of [-1.4, -.2, 1.0]) B.farbe('#0c0f15').quader(x - .22, 1.05, 15.68, x + .22, 1.36, 15.71);
  g.add(B.netz(hallenMaterial(u, { koernung: .06 })));
  const rk = leinwand(1024, 40, (x, w, h) => { x.fillStyle = '#13225a'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = `800 32px ${SCHRIFT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; ['EISBÄREN BERLIN', 'LIQUI MOLY', 'EISBÄREN BERLIN', 'UBER ARENA'].forEach((t, i) => x.fillText(t, (i + .5) * w / 4, h * .55)); }, { wdh: true });
  for (const t of [-1, 1]) rueck.farbe('#fff').viereck([t > 0 ? 1.5 : -14.5, .34, -16.9], [t > 0 ? 14.5 : -1.4, .34, -16.9], [t > 0 ? 14.5 : -1.4, .85, -16.9], [t > 0 ? 1.5 : -14.5, .85, -16.9], { uv: [[0, 0], [1, 0], [1, 1], [0, 1]] }); g.add(rueck.netz(hallenMaterial(u, { karte: rk, koernung: .03, seite: DS })));
  return { gruppe: g, netz, eis, glas, zeit, umfang, tafeln };
}
