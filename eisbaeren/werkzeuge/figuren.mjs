// Erzeugt texturen/figuren.bin: weiche Zuschauerkörper aus Abstandsfunktionen (Surface Nets), Normalen und Verschattung eingerechnet.
// Aufruf: node werkzeuge/figuren.mjs    Es sind frei modellierte Figuren, keine Abbilder echter Personen.
import { writeFileSync, mkdirSync } from 'node:fs';
const { hypot, max, min, abs, sin, cos, floor, sqrt, PI } = Math; const klemm = (v, a, b) => max(a, min(b, v));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/* Grundkörper: je [Abstandsfunktion, Teil]. Teile: 0 Jacke, 1 Haut, 2 Haar/Mütze, 3 Hose, 4 Zweitfarbe (Schal, Becher), 5 Schuhe */
const kegel = (a, b, r1, r2) => { const ba = sub(b, a), l = dot(ba, ba); return (p) => { const pa = sub(p, a), h = klemm(dot(pa, ba) / l, 0, 1); return hypot(pa[0] - ba[0] * h, pa[1] - ba[1] * h, pa[2] - ba[2] * h) - (r1 + (r2 - r1) * h); }; };
const ei = (c, r, dreh = 0) => { const co = cos(dreh), si = sin(dreh); return (p) => { let [x, y, z] = sub(p, c); [y, z] = [y * co + z * si, z * co - y * si]; const k0 = hypot(x / r[0], y / r[1], z / r[2]), k1 = hypot(x / r[0] ** 2, y / r[1] ** 2, z / r[2] ** 2); return k0 < 1e-6 ? -min(...r) : k0 * (k0 - 1) / k1; }; };
const ring = (c, R, r, sy = 1, kipp = 0) => { const co = cos(kipp), si = sin(kipp); return (p) => { let [x, y, z] = sub(p, c); [y, z] = [y * co + z * si, z * co - y * si]; return hypot(hypot(x / 1.0, z / 1.12) - R, y / sy) * min(1, sy) - r; }; };
const quader = (c, h, r) => (p) => { const q = [abs(p[0] - c[0]) - h[0] + r, abs(p[1] - c[1]) - h[1] + r, abs(p[2] - c[2]) - h[2] + r]; return hypot(max(q[0], 0), max(q[1], 0), max(q[2], 0)) + min(max(...q), 0) - r; };
const weich = (a, b, k) => { const h = klemm(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h); };
const hash = (i, j, k) => { const s = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - floor(s); };
const rausch = (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z), f = [x - i, y - j, z - k].map((t) => t * t * (3 - 2 * t)); let s = 0; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) s += hash(i + a, j + b, k + c) * (a ? f[0] : 1 - f[0]) * (b ? f[1] : 1 - f[1]) * (c ? f[2] : 1 - f[2]); return s - .5; };

function feld(teile, { k = .035, falten = .007 } = {}) { // gleiche Teile weich, verschiedene knapp verschmolzen
  return (p) => { const je = {}; for (const [f, t] of teile) { const d = f(p); je[t] = je[t] === undefined ? d : weich(je[t], d, k); }
    if (falten && je[0] !== undefined && je[0] < .1) je[0] += (rausch(p[0] * 17, p[1] * 11, p[2] * 17) + .5 * rausch(p[0] * 37, p[1] * 25, p[2] * 37)) * falten * 1.6;
    if (falten && je[3] !== undefined && je[3] < .1) je[3] += rausch(p[0] * 21, p[1] * 13, p[2] * 21) * falten; let d = 1e9, t = 0; for (const [n, v] of Object.entries(je)) if (v < d) { d = v; t = +n; } return [d, t]; };
}
function koerper({ steht, haende, vor = 0, extra = [], kapuze = true, schal = false }) {
  const h = steht ? .96 : .5, sch = h + (steht ? .47 : .49), z0 = steht ? 0 : -.06, zs = z0 + vor, hals = sch + .06, T = [];
  T.push([ei([0, h + .06, z0], [.19, .17, .145]), 0], [ei([0, h + .27, z0 + vor * .55], [.195, .22, .14]), 0], [kegel([-.15, sch - .05, zs], [.15, sch - .05, zs], .088, .088), 0], [ei([0, sch - .1, zs - .015], [.2, .13, .13]), 0]);
  T.push([kegel([0, sch - .02, zs], [0, sch + .1, zs + .012], .058, .052), 1], [ring([0, hals - .015, zs + .005], .082, .026, 1.5), 0]); if (kapuze) T.push([ei([0, hals - .035, zs - .115], [.125, .085, .07], .35), 0], [ring([0, hals + .01, zs - .045], .095, .03, 1.1, .5), 0]);
  if (schal) T.push([ring([0, hals + .015, zs + .01], .083, .04, 1.25, .12), 4], [kegel([.05, hals - .02, zs + .11], [.07, h + .22, zs + .15], .036, .04), 4], [kegel([-.03, hals - .02, zs + .115], [-.05, h + .3, zs + .155], .034, .038), 4]);
  for (const s of [-1, 1]) { const hd = haende[s < 0 ? 0 : 1], S = [s * .2, sch - .05, zs], el = hd.el, ha = hd.ha; T.push([kegel(S, el, .072, .06), 0], [kegel(el, ha, .06, .048), 0], [ei([ha[0] + (ha[0] - el[0]) * .16, ha[1] + (ha[1] - el[1]) * .16, ha[2] + (ha[2] - el[2]) * .16], [.045, .05, .045]), 1]);
    if (steht) T.push([kegel([s * .092, h, z0], [s * .11, .5, .015], .102, .078), 3], [kegel([s * .11, .5, .015], [s * .115, .1, -.02], .076, .062), 3], [ei([s * .12, .045, .045], [.052, .048, .13]), 5]);
    else T.push([kegel([s * .095, h - .01, z0 + .03], [s * .135, h + .02, .4], .1, .078), 3], [kegel([s * .135, h + .01, .4], [s * .14, .12, .37], .074, .058), 3], [ei([s * .145, .05, .43], [.052, .05, .13]), 5]); }
  return { f: feld([...T, ...extra]), kopf: [0, sch + .19, zs + .02] };
}
const H = (el, ha) => ({ el, ha });
const KOERPER = {
  s0: koerper({ steht: 0, haende: [H([-.29, .72, .06], [-.13, .62, .27]), H([.29, .72, .06], [.12, .63, .28])] }),
  s1: koerper({ steht: 0, vor: .14, schal: true, haende: [H([-.27, .7, .28], [-.06, .74, .47]), H([.27, .7, .28], [.05, .72, .48])] }),
  s2: koerper({ steht: 0, haende: [H([-.31, .76, .16], [-.05, .98, .32]), H([.31, .76, .16], [.045, .99, .33])], kapuze: false }),
  s3: koerper({ steht: 0, schal: true, haende: [H([-.29, .72, .06], [-.13, .62, .27]), H([.29, .75, .13], [.13, .88, .34])], extra: [[kegel([.115, .86, .4], [.115, .99, .4], .036, .043), 4]] }),
  t0: koerper({ steht: 1, haende: [H([-.31, 1.16, -.03], [-.23, .95, .13]), H([.31, 1.16, -.03], [.23, .95, .13])] }),
  t1: koerper({ steht: 1, schal: true, haende: [H([-.33, 1.6, .1], [-.09, 1.88, .12]), H([.33, 1.6, .1], [.08, 1.89, .13])], kapuze: false }),
  t2: koerper({ steht: 1, haende: [H([-.35, 1.58, .06], [-.42, 1.86, .08]), H([.35, 1.58, .06], [.42, 1.86, .08])], extra: [[quader([0, 1.93, .1], [.5, .085, .012], .012), 4]] }),
  t3: koerper({ steht: 1, schal: true, haende: [H([-.31, 1.16, .02], [-.16, 1.12, .24]), H([.31, 1.62, .04], [.27, 1.92, .1])] }),
};
/* Köpfe: Ursprung Kopfmitte, Blick +z */
const schaedel = [[ei([0, .02, -.008], [.078, .1, .097]), 1], [ei([0, -.045, .022], [.058, .066, .07]), 1], [ei([0, -.012, .098], [.013, .026, .02], -.3), 1], [ei([0, -.055, .083], [.024, .009, .012]), 1], [ei([-.081, -.005, -.006], [.012, .028, .018]), 1], [ei([.081, -.005, -.006], [.012, .028, .018]), 1], [ei([0, -.095, -.02], [.05, .06, .05]), 1]];
const strähnen = (f, s = .006, fx = 70, fy = 14) => (p) => f(p) + rausch(p[0] * fx, p[1] * fy, p[2] * fx) * s * 2;
const schnitt = (f, g) => (p) => max(f(p), g(p)); // g<0 behalten
const vorn = (y, z) => (p) => min(-1, 0) || max(-(p[1] - y) * .8 + (p[2] - z) * .55, -1); // Haaransatz
const KOPF = {
  kurz: [...schaedel, [schnitt(strähnen(ei([0, .032, -.014], [.09, .108, .108])), vorn(.03, .05)), 2]],
  lang: [...schaedel, [schnitt(strähnen(ei([0, .03, -.014], [.093, .11, .112])), vorn(.028, .055)), 2], [strähnen(ei([0, -.09, -.065], [.095, .17, .062]), .009), 2], [strähnen(kegel([-.078, .0, -.02], [-.085, -.17, .0], .03, .026)), 2], [strähnen(kegel([.078, .0, -.02], [.085, -.17, .0], .03, .026)), 2]],
  muetze: [...schaedel, [strähnen(ei([0, .05, -.014], [.095, .108, .112]), .003, 60, 60), 2], [ring([0, .032, -.01], .088, .018, 1.7, -.12), 4], [strähnen(ei([0, .172, -.02], [.034, .032, .034]), .012, 90, 90), 4]].map((q, i) => i === 7 ? [schnitt(q[0], (p) => .01 - p[1]), 2] : q),
  kappe: [...schaedel, [schnitt(ei([0, .044, -.012], [.09, .098, .107]), (p) => .028 - p[1]), 2], [ei([0, .034, .12], [.066, .009, .062], .18), 2], [schnitt(strähnen(ei([0, .0, -.02], [.085, .09, .104])), (p) => max(p[1] - .035, p[2] - .02, -.055 - p[1])), 4]],
  glatze: [...schaedel, [schnitt(strähnen(ei([0, .004, -.016], [.0835, .092, .1035]), .002), (p) => max(p[1] - .045, p[2] - .025, -.05 - p[1])), 2]],
  dutt: [...schaedel, [schnitt(strähnen(ei([0, .032, -.014], [.089, .106, .108])), vorn(.03, .05)), 2], [strähnen(ei([0, .06, -.14], [.042, .04, .036]), .01, 80, 80), 2]],
};
function netz(f, lo, hi, zelle) { // Naive Surface Nets, danach auf die Fläche gezogen
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / zelle) + 1), S = new Float32Array(n[0] * n[1] * n[2]), at = (i, j, k) => i + n[0] * (j + n[1] * k), P = (i, j, k) => [lo[0] + i * zelle, lo[1] + j * zelle, lo[2] + k * zelle];
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) S[at(i, j, k)] = f(P(i, j, k))[0];
  const nr = new Map(), V = [], I = [], E = [[0, 0, 0, 1, 0, 0], [0, 1, 0, 1, 1, 0], [0, 0, 1, 1, 0, 1], [0, 1, 1, 1, 1, 1], [0, 0, 0, 0, 1, 0], [1, 0, 0, 1, 1, 0], [0, 0, 1, 0, 1, 1], [1, 0, 1, 1, 1, 1], [0, 0, 0, 0, 0, 1], [1, 0, 0, 1, 0, 1], [0, 1, 0, 0, 1, 1], [1, 1, 0, 1, 1, 1]];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) { let c = 0, q = [0, 0, 0]; for (const [a, b, d, e, g, h] of E) { const u = S[at(i + a, j + b, k + d)], v = S[at(i + e, j + g, k + h)]; if (u < 0 === v < 0) continue; const t = u / (u - v); q[0] += a + (e - a) * t; q[1] += b + (g - b) * t; q[2] += d + (h - d) * t; c++; } if (c) { nr.set(at(i, j, k), V.length); V.push(P(i + q[0] / c, j + q[1] / c, k + q[2] / c)); } }
  const v = (i, j, k) => nr.get(at(i, j, k));
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const s = S[at(i, j, k)] < 0; for (const [di, dj, dk, a, b, c, d] of [[1, 0, 0, [i, j - 1, k - 1], [i, j, k - 1], [i, j, k], [i, j - 1, k]], [0, 1, 0, [i - 1, j, k - 1], [i - 1, j, k], [i, j, k], [i, j, k - 1]], [0, 0, 1, [i - 1, j - 1, k], [i, j - 1, k], [i, j, k], [i - 1, j, k]]]) { if (s === S[at(i + di, j + dj, k + dk)] < 0) continue; const q = [v(...a), v(...b), v(...c), v(...d)]; if (!s) q.reverse(); I.push(q[0], q[1], q[2], q[0], q[2], q[3]); } }
  const grad = (p, e = .004) => { const g = [f([p[0] + e, p[1], p[2]])[0] - f([p[0] - e, p[1], p[2]])[0], f([p[0], p[1] + e, p[2]])[0] - f([p[0], p[1] - e, p[2]])[0], f([p[0], p[1], p[2] + e])[0] - f([p[0], p[1], p[2] - e])[0]], l = hypot(...g) || 1; return g.map((x) => x / l); };
  const N = [], A = [], T = []; V.forEach((p, i) => { for (let r = 0; r < 3; r++) { const g = grad(p), d = klemm(f(p)[0], -zelle * .4, zelle * .4) * .8; p = [p[0] - g[0] * d, p[1] - g[1] * d, p[2] - g[2] * d]; } V[i] = p; const g = grad(p, .006); N.push(g); T.push(f(p)[1]); let ao = 0; for (const [w, w2] of [[.03, 1], [.07, .8], [.14, .5]]) ao += max(0, w - f([p[0] + g[0] * w, p[1] + g[1] * w, p[2] + g[2] * w])[0]) / w * w2; A.push(klemm(1 - ao * .42, .12, 1)); });
  return { V, N, A, T, I };
}
const teile = [], kopf = []; const packe = (name, m, mitte = [0, 0, 0]) => { const nv = m.V.length, ni = m.I.length, b = Buffer.alloc(nv * 12 + ni * 2); m.V.forEach((p, i) => { p.forEach((x, k) => b.writeInt16LE(Math.round(klemm(x, -4, 4) * 8000), i * 12 + k * 2)); m.N[i].forEach((x, k) => b.writeInt8(Math.round(x * 127), i * 12 + 6 + k)); b.writeUInt8(Math.round(m.A[i] * 255), i * 12 + 9); b.writeUInt8(m.T[i], i * 12 + 10); }); m.I.forEach((x, i) => b.writeUInt16LE(x, nv * 12 + i * 2)); kopf.push([name, nv, ni, ...mitte.map((x) => +x.toFixed(3))]); teile.push(b); console.log(name.padEnd(8), nv, 'Punkte', ni / 3, 'Dreiecke'); };
for (const [n, k] of Object.entries(KOERPER)) packe(n, netz(k.f, [-.62, -.05, -.4], [.62, 2.12, .72], .042), k.kopf);
for (const [n, t] of Object.entries(KOPF)) packe('k_' + n, netz(feld(t, { k: .018, falten: 0 }), [-.16, -.32, -.24], [.16, .25, .24], .0155));
const j = Buffer.from(JSON.stringify(kopf)), l = Buffer.alloc(4), pad = Buffer.alloc((4 - (j.length % 4)) % 4, 32); l.writeUInt32LE(j.length + pad.length); mkdirSync('texturen', { recursive: true }); const alles = Buffer.concat([l, j, pad, ...teile]); writeFileSync('texturen/figuren.bin', alles); console.log((alles.length / 1024).toFixed(0), 'KB');
