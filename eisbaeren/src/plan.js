// Sitzplan von oben: Blockplan mit einem Punkt je Platz und die Reihen eines Blocks in ihrer wirklichen Lage.
import { BLOECKE, umriss, belegung } from './arena-plan.js';
import { PK } from './daten.js';

const JE_M = 736 / 60, X = (x) => 1199 + x * JE_M, Y = (z) => 724 + z * JE_M; // Eis 60 x 30 m
export const planX = (x) => Math.round(X(x)), planY = (z) => Math.round(Y(z));
const FORM = Object.fromEntries(Object.values(BLOECKE).map((b) => { const n = b.plaetze.length, m = b.plaetze.reduce((a, p) => [a[0] + p.x / n, a[1] + p.z / n], [0, 0]); return [b.name, { d: umriss(b.name).map((v) => `M${v.map(([x, z]) => `${planX(x)} ${planY(z)}`).join('L')}Z`).join(''), x: planX(m[0]), y: planY(m[1]) }]; }));
const punkte = (n, ist = () => true) => BLOECKE[n].plaetze.map((p, i) => (ist(i) ? `M${X(p.x).toFixed(1)} ${Y(p.z).toFixed(1)}h0` : '')).join('');

/** art: 'mini' (Minikarte), 'gross' (Blockauswahl in der Buchung) oder 'bild' (Arena-Seite, ohne Bedienung) */
export function planSvg(art) {
  const eis = '<rect x="831" y="540" width="736" height="368" rx="104" class="eis"/>', wahl = art === 'gross';
  const kopf = { mini: 'aria-hidden="true"', gross: 'role="group" aria-label="Blockplan der Uber Arena"', bild: 'role="img" aria-label="Sitzplan der Uber Arena beim Eishockey mit allen Blöcken. Oben die Haupttribüne mit den Spielerbänken, rechts die Hartmut-Nickel-Kurve, links der Haupteingang."' }[art];
  const bloecke = Object.entries(FORM).map(([n, f]) => { const b = BLOECKE[n];
    return `<path${art === 'bild' ? '' : ` data-block="${n}"`} class="b${b.aus ? ' aus' : ''}" d="${f.d}" style="--k:${PK[b.pk].farbe}"${wahl ? ` ${b.aus ? 'aria-disabled="true"' : 'tabindex="0"'} role="button" aria-label="Block ${n}, ${b.seite}"` : ''}/>`; }).join('');
  if (art === 'mini') return `<svg viewBox="340 120 1510 1208" ${kopf}>${eis}${bloecke}<path class="kegel" d=""/><circle class="ich" r="20" hidden/></svg>`;
  const orte = [['Spielerbänke', 1199, 592], ['Strafbänke', 1199, 876]].map(([t, x, y]) => `<text class="ort" x="${x}" y="${y}">${t}</text>`).join('');
  return `<svg viewBox="340 120 1510 1208" ${kopf}>${eis}${orte}${bloecke}<path class="platz" d="${Object.keys(BLOECKE).map((n) => punkte(n)).join('')}"/>${wahl ? '<path class="frei" d=""/>' : ''}${Object.entries(FORM).map(([n, f]) => `<text x="${f.x}" y="${f.y + 9}">${n}</text>`).join('')}</svg>`;
}
/** Freie Plätze eines Spiels im großen Plan weiß zeigen */
export const planFrei = (svg, spielId) => svg.querySelector('.frei').setAttribute('d', Object.keys(BLOECKE).map((n) => { const f = belegung(spielId, n); return punkte(n, (i) => f[i]); }).join(''));

/** Ein Block von oben, Eis oben: jeder Platz an seiner Stelle. gewaehlt(i) sagt, ob Platz i im Warenkorb liegt. */
export function sitzbild(name, frei, gewaehlt) {
  const b = BLOECKE[name], [bx, bz] = b.blick, QUER = 56, TIEF = 40; // Bildpunkte je Meter
  const P = b.plaetze.map((p, i) => ({ i, r: p.r, s: p.s, x: (p.z * bx - p.x * bz) * QUER, y: -(p.x * bx + p.z * bz) * TIEF, w: Math.atan2((p.dz * bx - p.dx * bz) * TIEF, (p.dz * bz + p.dx * bx) * QUER), rolli: p.rolli }));
  const x0 = Math.min(...P.map((p) => p.x)) - 46, y0 = Math.min(...P.map((p) => p.y)) - 20, x1 = Math.max(...P.map((p) => p.x)) + 46, y1 = Math.max(...P.map((p) => p.y)) + 20;
  const ort = (x, y, w = 0) => `style="left:${Math.round(x - x0)}px;top:${Math.round(y - y0)}px${Math.abs(w) > .01 ? `;--w:${(w * 180 / Math.PI).toFixed(1)}deg` : ''}"`, reihen = new Map();
  for (const p of P) reihen.set(p.r, [...(reihen.get(p.r) || []), p]);
  return `<div class="sitzbild" style="width:${Math.round(x1 - x0)}px;height:${Math.round(y1 - y0)}px">${[...reihen].map(([r, l]) => { const rand = (p, d) => `<span ${ort(p.x + d * Math.cos(p.w), p.y + d * Math.sin(p.w))}${d > 0 ? ' aria-hidden="true"' : ''}>${r}</span>`;
    return `<div role="group" aria-label="Reihe ${r}">${rand(l[0], -28)}${l.map((p) => (frei[p.i] ? `<button data-sitz="${p.i}" aria-pressed="${gewaehlt(p.i)}" aria-label="Reihe ${r}, Platz ${p.s}" ${ort(p.x, p.y, p.w)}>${p.s}</button>` : `<i ${p.rolli ? 'class="rolli" ' : ''}${ort(p.x, p.y, p.w)}></i>`)).join('')}${rand(l.at(-1), 28)}</div>`; }).join('')}</div>`;
}
