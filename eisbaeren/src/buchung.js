// Ticketbuchung: 3D-Arena, Sitzplan als Alternative, Warenkorb und Kasse. Alles simuliert, es wird nichts gesendet.
import qrcode from 'qrcode-generator';
import { BLOECKE, REIHENFOLGE, KAPAZITAET, belegung, freiAnzahl, bestePlaetze } from './arena-plan.js';
import { planSvg, planFrei, planX, planY, sitzbild } from './plan.js';
import { PK, TARIFE, MAX_TICKETS, HALTEZEIT_MIN, SPIELE, team, datum, euro } from './daten.js';
import { erstelleArena } from './arena3d.js';
import { esc, heimspiele } from './seiten.js';
import { gehe } from './adresse.js';

const wurzel = document.getElementById('buchung');
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, e = wurzel) => e.querySelector(s);
const zahl = (n) => n.toLocaleString('de-DE');
const nurMenge = (b) => b.steh || b.gast; // Stehplatz und Gästeblock: freie Platzwahl
const GRUPPEN = {
  steh: ['Fankurve, stehen', (b) => b.steh], oben: ['Oberrang', (b) => b.rang === 'oben' && !b.aus],
  unten: ['Unterrang', (b) => b.rang === 'unten' && !b.steh && b.pk !== 'premium'], premium: ['Premium an der Bank', (b) => b.pk === 'premium'],
};
const SUITE_PLAETZE = 4;
const ORTE = { lounge: 'Lounge', bar: 'An der Bar', fenster: 'Vom Balkon' }, BLICKE = { ufer: 'Vom Spreeufer', brunnen: 'Am Brunnen' };
const SCHRIFTEN = [...[400, 500, 600].map((w) => `${w} 20px Barlow`), ...[600, 700, 800].map((w) => `${w} 20px "Barlow Condensed"`)]; // für die gezeichneten Tafeln in der Arena

let arena = null, arenaFehler = false, einstieg = 0, spiel = null, sicht = { art: 'uebersicht' }, gruppe = null, letzter = null;
let korb = [], ende = 0, takt = 0, menge = 2, lauf = 0, schritt = 1, planBlock = null;
let kontakt = { vor: '', nach: '', mail: '' }, zahlart = '';

const zugabe = (t) => PK[t.pk].preis[t.tarif] ?? PK[t.pk].preis[0];
const summe = () => korb.reduce((s, t) => s + zugabe(t), 0);
const tickets = (n) => `${n} ${n === 1 ? 'Ticket' : 'Tickets'}`;
const imKorb = (b, i) => korb.findIndex((t) => t.block === b && t.i === i);
const platzText = (t) => {
  if (t.pk === 'suite') return ['Executive Suite 334', 'Ledersessel und Fanschal. Essen und Getränke zahlst du vor Ort.'];
  const b = BLOECKE[t.block]; if (t.i == null) return [`Block ${t.block}`, b.steh ? 'Stehplatz, freie Platzwahl' : 'Gästeblock, freie Platzwahl'];
  const p = b.plaetze[t.i]; return [`Block\u00a0${t.block}, Reihe\u00a0${p.r}, Platz\u00a0${p.s}`, b.seite];
};
const mengeFrei = (n) => Math.max(0, freiAnzahl(spiel.id, n) - korb.filter((t) => t.block === n).length);
const bandeMeter = (p) => Math.max(1, Math.round(Math.hypot(Math.max(Math.abs(p.x) - 30, 0), Math.max(Math.abs(p.z) - 15, 0))));

/* ---------- Gerüst ---------- */
function geruest() {
  wurzel.innerHTML = `
  <div class="szene"><canvas aria-hidden="true"></canvas><p class="laedt">Die Arena wird aufgebaut</p></div>
  <header class="bu-oben">
    <a class="rund" href="#/" aria-label="Buchung schließen">✕</a>
    <label class="spielwahl"><span class="vh">Spiel wählen</span><select></select></label>
    <button class="pille" data-tu="zurueck" hidden></button>
    <span class="luecke"></span>
    <button class="pille" data-tu="beste">Beste Plätze</button>
    <button class="pille" data-tu="plan">Sitzplan</button>
    <button class="pille korbknopf" data-tu="kasse" hidden></button>
  </header>
  <p class="bu-demo">Demo: Belegung simuliert, Einzelpreise teils Beispielwerte.</p>
  <div class="tipp" hidden></div>
  <div class="mini">${planSvg('mini')}</div>
  <div class="leiste" role="region" aria-label="Auswahl"></div>
  <div class="meldung" role="status" aria-live="polite"></div>
  <dialog class="blatt" id="planblatt" aria-label="Sitzplan"></dialog>
  <dialog class="blatt schmal" id="besteblatt" aria-label="Beste Plätze finden"></dialog>
  <dialog class="blatt" id="kasse" aria-label="Kasse"></dialog>
  <dialog class="blatt schmal" id="wechselblatt" aria-label="Spiel wechseln">${blattkopf('Spiel wechseln?')}<p>Der Warenkorb gilt nur für ein Spiel. Beim Wechsel wird er geleert.</p><div class="blattfuss"><button class="knopf still" data-tu="zu">Hier bleiben</button><button class="knopf rot" data-tu="wechseln">Leeren und wechseln</button></div></dialog>`;
  $('.spielwahl select').addEventListener('change', (e) => { if (korb.length) zeigeBlatt($('#wechselblatt')); else gehe('#/tickets/' + e.target.value); });
  wurzel.addEventListener('close', (e) => { if (e.target.id === 'wechselblatt') $('.spielwahl select').value = spiel.id; if (!wurzel.hidden && !$('dialog[open]')) arena?.start(); }, true);
  wurzel.addEventListener('click', klick);
  wurzel.addEventListener('submit', absenden);
  wurzel.addEventListener('change', (e) => {
    const t = e.target.closest('[data-tarif]'); if (t) { korb[+t.dataset.tarif].tarif = +t.value; kasse(); korbStand(); $(`[data-tarif="${t.dataset.tarif}"]`)?.focus(); }
    if (e.target.name === 'zahlart') zahlart = e.target.value;
  });
  wurzel.addEventListener('keydown', (e) => { const p = e.target.closest('path[data-block]'); if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); p.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !wurzel.hidden && !$('dialog[open]') && sicht.art !== 'uebersicht') zurueck(); });
}

/* ---------- Öffnen und Schließen ---------- */
export function oeffne(id, ort) { // ort 'platz': gleich mit dem Uber Platz beginnen
  const heim = heimspiele(); const s = SPIELE.find((x) => x.id === id && x.heim);
  if (!s) { gehe('#/tickets/' + heim[0].id, true); return; }
  if (!wurzel.firstChild) geruest();
  const neu = !spiel || spiel.id !== s.id; if (neu) { if (korb.length) leeren(); spiel = s; }
  wurzel.hidden = false; document.body.classList.add('bucht');
  const liste = heim.includes(s) ? heim : [s, ...heim];
  $('.spielwahl select').innerHTML = liste.map((x) => { const d = datum(x.zeit); return `<option value="${x.id}"${x.id === s.id ? ' selected' : ''}>${d.wt}, ${d.tag}. ${d.monat}, ${d.uhr} Uhr: ${esc(team(x.gegner).name)}</option>`; }).join('');
  sicht = ort === 'platz' && !arenaFehler ? { art: 'platz', ort: 'ufer' } : { art: 'uebersicht' }; gruppe = null; zeichne();
  requestAnimationFrame(() => setTimeout(async () => {
    await Promise.all(SCHRIFTEN.map((f) => document.fonts.load(f, 'AÄß'))).catch(() => {}); if (wurzel.hidden || spiel !== s) return; const erstmals = !arena;
    if (!arena && !arenaFehler) {
      try { arena = erstelleArena($('canvas'), { ruhig, onHover: tipp, onBlock: zuBlock, onSitz: sitzKlick }); window.EBB = { arena }; } catch (e) { arenaFehler = true; }
    }
    $('.laedt').hidden = true;
    if (arenaFehler) { wurzel.classList.add('ohne3d'); sicht = { art: 'uebersicht' }; zeichne(); plan(); return; }
    if (neu) arena.setSpiel({ id: s.id, ...team(s.gegner), gegner: team(s.gegner).name });
    arena.setFilter(null); clearTimeout(einstieg); cancelAnimationFrame(lauf); kegel();
    const hinein = (warte) => { if (sicht.art !== 'uebersicht') return; arena.uebersicht({ dachAuf: false }); einstieg = setTimeout(() => arena.dachAuf(), warte); };
    if (sicht.art === 'platz') { arena.platz('ufer', { sofort: true }); arena.start(); }
    else if (erstmals && !ruhig) { arena.platz('ufer', { sofort: true }); arena.start(); einstieg = setTimeout(() => hinein(1500), 1700); } // Ankommen auf dem Uber Platz, dann hinein
    else { arena.start(); hinein(ruhig ? 0 : 900); }
  }, 30));
}
export function schliesse() {
  if (wurzel.hidden) return; wurzel.querySelectorAll('dialog[open]').forEach((d) => d.close());
  wurzel.hidden = true; document.body.classList.remove('bucht'); arena?.stop(); clearTimeout(einstieg); cancelAnimationFrame(lauf);
}
function kegel() { // Standort und Blickrichtung auf der Minikarte
  lauf = requestAnimationFrame(kegel); const p = $('.mini .kegel'); if (!p) return; const an = sicht.art !== 'uebersicht' && sicht.art !== 'platz'; const ich = $('.mini .ich');
  if (!an) { p.setAttribute('d', ''); ich.setAttribute('hidden', ''); return; }
  const { x, z, w } = arena.blickrichtung(), X = planX(x), Y = planY(z), r = 420, o = .42;
  p.setAttribute('d', `M${X} ${Y}L${X + Math.cos(w - o) * r} ${Y + Math.sin(w - o) * r}A${r} ${r} 0 0 1 ${X + Math.cos(w + o) * r} ${Y + Math.sin(w + o) * r}Z`);
  ich.removeAttribute('hidden'); ich.setAttribute('cx', X); ich.setAttribute('cy', Y);
}

/* ---------- Ansichten ---------- */
function zuBlock(n) {
  const b = BLOECKE[n]; if (b.aus) return melde(`Block ${n}: ${b.aus}.`);
  sicht = { art: 'block', n }; menge = Math.min(2, Math.max(1, MAX_TICKETS - korb.length)); if (letzter && letzter.block !== n) letzter = null; arena?.block(n); zeichne();
}
function zuSitz(n, i) { sicht = { art: 'sitz', n, i }; arena?.sitz(n, i); zeichne(); }
function zuPlatz(ort = 'ufer') { sicht = { art: 'platz', ort }; gruppe = null; arena?.setFilter(null); arena?.platz(ort); zeichne(); }
function zuSuite(ort = 'lounge') { sicht = { art: 'suite', ort }; arena?.suite(ort); zeichne(); }
function zurueck() {
  if (sicht.art === 'sitz') return zuBlock(sicht.n);
  sicht = { art: 'uebersicht' }; letzter = null; gruppe = null; arena?.setFilter(null); arena?.uebersicht(); zeichne();
}
function sitzKlick(n, i) {
  if (nurMenge(BLOECKE[n])) return; const k = imKorb(n, i);
  if (k >= 0) { korb.splice(k, 1); letzter = null; } else if (dazu([{ block: n, i, pk: BLOECKE[n].pk, tarif: 0 }])) letzter = { block: n, i };
  geaendert();
}
function dazu(neu) {
  if (korb.length + neu.length > MAX_TICKETS) { melde(`Mehr als ${MAX_TICKETS} Tickets gehen pro Bestellung nicht.`); return false; }
  if (!korb.length) ende = Date.now() + HALTEZEIT_MIN * 6e4; korb.push(...neu); if (!takt) takt = setInterval(uhr, 500); return true;
}
function geaendert() { if (!korb.length) { clearInterval(takt); takt = 0; } arena?.setAuswahl(korb.filter((t) => t.i != null).map((t) => t.block + ':' + t.i)); zeichne(); }
function leeren() { korb = []; letzter = null; clearInterval(takt); takt = 0; arena?.setAuswahl([]); }
const rest = () => { const s = Math.max(0, Math.ceil((ende - Date.now()) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function uhr() {
  if (Date.now() >= ende) { leeren(); $('#kasse').close(); zeichne(); melde('Die Reservierung ist abgelaufen. Deine Plätze sind wieder frei, wähle sie einfach neu.'); return; }
  wurzel.querySelectorAll('.rest').forEach((e) => { e.textContent = rest(); }); wurzel.querySelectorAll('.laenger').forEach((e) => { e.hidden = ende - Date.now() > 12e4; });
}
let mT; function melde(t) { const m = $('.meldung'); m.textContent = t; m.classList.add('an'); clearTimeout(mT); mT = setTimeout(() => m.classList.remove('an'), 5000); }

/* ---------- Leisten ---------- */
const stepper = (max) => `<span class="stepper"><button data-tu="minus" aria-label="Ein Ticket weniger"${menge <= 1 ? ' disabled' : ''}>−</button><b aria-live="polite">${menge}</b><button data-tu="plus" aria-label="Ein Ticket mehr"${menge >= max ? ' disabled' : ''}>+</button></span>`;
const zurKasse = () => (korb.length ? `<button class="knopf rot" data-tu="kasse">Zur Kasse, ${euro(summe())}</button>` : '');
const symbol = { steh: 'M3 17c4 0 4-10 9-10s5 10 9 10', unten: 'M4 9l3 7h10l3-7', oben: 'M2 6l4 6h12l4-6M6 17h12', premium: 'M5 18V8l4 4 3-7 3 7 4-4v10z', suite: 'M4 6h16v12H4zM12 6v12', platz: 'M3 12c0-4 18-4 18 0M5 11v6M19 11v6M9 10v7M15 10v7M2 19h20' };
function korbStand() { const k = $('.korbknopf'); k.hidden = !korb.length; k.innerHTML = `${tickets(korb.length)} <span class="rest" aria-hidden="true">${rest()}</span>`; }
function zeichne() {
  if (!wurzel.firstChild) return;
  const z = $('[data-tu=zurueck]'), l = $('.leiste'); z.hidden = sicht.art === 'uebersicht'; z.textContent = sicht.art === 'sitz' ? `‹ Block ${sicht.n}` : '‹ Ganze Arena';
  $('.tipp').hidden = true; korbStand(); wurzel.dataset.sicht = sicht.art;
  wurzel.querySelectorAll('.mini path[data-block]').forEach((p) => { const n = p.dataset.block; p.classList.toggle('an', n === sicht.n); p.classList.toggle('fern', !!gruppe && !GRUPPEN[gruppe][1](BLOECKE[n])); });
  if (sicht.art === 'uebersicht') {
    l.innerHTML = `<div class="kategorien">${Object.entries(GRUPPEN).map(([k, [name, f]]) => { const ab = Math.min(...Object.values(BLOECKE).filter((b) => f(b) && !b.aus).map((b) => PK[b.pk].preis[0])); return `<button data-gruppe="${k}" aria-pressed="${gruppe === k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${symbol[k]}"/></svg><span>${name}<small>ab ${euro(ab)}</small></span></button>`; }).join('')}${spiel.suite ? `<button data-tu="suite"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${symbol.suite}"/></svg><span>Executive Suite<small>${euro(PK.suite.preis[0])}</small></span></button>` : ''}${arenaFehler ? '' : `<button data-tu="uberplatz"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${symbol.platz}"/></svg><span>Uber Platz<small>Blick von draußen</small></span></button>`}</div>`;
  } else if (sicht.art === 'platz') {
    l.innerHTML = `<div class="was"><b>Uber Platz</b><span>Früher Mercedes-Platz. Hier geht es zum Haupteingang.</span></div><div class="umschalter" role="group" aria-label="Standort auf dem Platz">${Object.entries(BLICKE).map(([k, n]) => `<button data-blick="${k}" aria-pressed="${sicht.ort === k}">${n}</button>`).join('')}</div><div class="tun"><button class="knopf gold" data-tu="zurueck">In die Arena</button>${zurKasse()}</div>`;
  } else if (sicht.art === 'block') {
    const b = BLOECKE[sicht.n], pr = PK[b.pk].preis[0], frei = mengeFrei(sicht.n);
    if (nurMenge(b)) {
      const max = Math.min(MAX_TICKETS - korb.length, frei);
      l.innerHTML = `${pfeil(-1)}<div class="was"><b>Block ${b.name}</b><span>${b.steh ? 'Stehplatz' : 'Gästeblock'}, freie Platzwahl, je ${euro(pr)}</span></div>${pfeil(1)}<div class="tun"><button class="knopf still" data-tu="hierstehen">Blick ansehen</button>${max > 0 ? `${stepper(max)}<button class="knopf gold" data-tu="mengedazu">${tickets(menge)} nehmen</button>` : ''}${zurKasse()}</div>`;
    } else if (letzter) {
      const p = b.plaetze[letzter.i]; l.innerHTML = `<div class="was"><b>Reihe ${p.r}, Platz ${p.s}</b><span>Block ${b.name}, ${euro(pr)}, liegt im Warenkorb</span></div><div class="tun"><button class="knopf gold" data-tu="hiersitzen">Hier sitzen</button><button class="knopf still" data-tu="weg">Entfernen</button>${zurKasse()}</div>`;
    } else l.innerHTML = `${pfeil(-1)}<div class="was"><b>Block ${b.name}</b><span>${b.seite}. ${frei} frei, je ${euro(pr)}</span>${b.hinweis ? `<span>${b.hinweis}</span>` : ''}</div>${pfeil(1)}<div class="tun"><button class="knopf still" data-tu="rang">${b.rang === 'oben' ? 'Rang darunter' : 'Rang darüber'}</button>${zurKasse()}</div>`;
  } else if (sicht.art === 'sitz') {
    const b = BLOECKE[sicht.n], p = b.plaetze[sicht.i], m = nurMenge(b), drin = imKorb(sicht.n, sicht.i) >= 0;
    l.innerHTML = `<div class="was"><b>${m ? `Blick aus Block ${b.name}` : `Reihe ${p.r}, Platz ${p.s}`}</b><span>${m ? 'Freie Platzwahl' : `Block ${b.name}`}, ${bandeMeter(p)} m bis zur Bande, ${euro(PK[b.pk].preis[0])}</span></div><div class="tun">${m ? '<button class="knopf gold" data-tu="zurueck">Tickets wählen</button>' : `<button class="knopf ${drin ? 'still' : 'gold'}" data-tu="platz">${drin ? 'Entfernen' : 'Platz nehmen'}</button>`}${zurKasse()}</div>`;
  } else {
    const da = korb.filter((t) => t.pk === 'suite').length, max = Math.min(SUITE_PLAETZE - da, MAX_TICKETS - korb.length); menge = Math.max(1, Math.min(menge, max));
    l.innerHTML = `<div class="was"><b>Executive Suite 334</b><span>${euro(PK.suite.preis[0])} pro Person, höchstens ${SUITE_PLAETZE} Plätze</span></div><div class="umschalter" role="group" aria-label="Standort in der Suite">${Object.entries(ORTE).map(([k, n]) => `<button data-ort="${k}" aria-pressed="${sicht.ort === k}">${n}</button>`).join('')}</div><div class="tun">${max > 0 ? `${stepper(max)}<button class="knopf gold" data-tu="suitedazu">${tickets(menge)} nehmen</button>` : ''}${zurKasse()}</div>`;
  }
}
const pfeil = (d) => `<button class="rund" data-pfeil="${d}" aria-label="${d < 0 ? 'Voriger' : 'Nächster'} Block">${d < 0 ? '‹' : '›'}</button>`;
function tipp(h) {
  const t = $('.tipp'); if (!h) { t.hidden = true; return; } const b = BLOECKE[h.name], p = h.art === 'sitz' && b.plaetze[h.i];
  t.innerHTML = p ? `<b>Reihe ${p.r}, Platz ${p.s}</b><span>${imKorb(h.name, h.i) >= 0 ? 'Im Warenkorb' : 'Frei'}, ${euro(PK[b.pk].preis[0])}</span>` : `<b>Block ${h.name}</b><span>${b.seite}</span><span>${b.aus ? b.aus : `${mengeFrei(h.name)} frei, je ${euro(PK[b.pk].preis[0])}`}</span>`;
  t.hidden = false; const r = t.getBoundingClientRect(); t.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, h.x + 16)) + 'px'; t.style.top = Math.max(8, h.y - r.height - 14) + 'px';
}

/* ---------- Klicks ---------- */
function klick(e) {
  if (e.target.matches('dialog')) { e.target.close(); return; }
  const pf = e.target.closest('path[data-block]'); if (pf) { const n = pf.dataset.block; if (pf.closest('dialog')) { if (BLOECKE[n].aus) return melde(`Block ${n}: ${BLOECKE[n].aus}.`); planBlock = n; menge = 1; plan(); $('#planblatt .detail').scrollIntoView({ block: 'nearest' }); $('#planblatt .detail h3').focus(); } else zuBlock(n); return; }
  const k = e.target.closest('button'); if (!k) return; const d = k.dataset;
  if (d.gruppe) { gruppe = gruppe === d.gruppe ? null : d.gruppe; arena?.setFilter(gruppe ? Object.values(BLOECKE).filter(GRUPPEN[gruppe][1]).map((b) => b.name) : null); zeichne(); $(`[data-gruppe=${d.gruppe}]`).focus(); return; }
  if (d.pfeil) { const l = Object.values(REIHENFOLGE).find((r) => r.includes(sicht.n)); let i = l.indexOf(sicht.n); do i = (i + +d.pfeil + l.length) % l.length; while (BLOECKE[l[i]].aus); zuBlock(l[i]); $(`[data-pfeil="${d.pfeil}"]`)?.focus(); return; }
  if (d.ort) { zuSuite(d.ort); $(`[data-ort=${d.ort}]`)?.focus(); return; }
  if (d.blick) { zuPlatz(d.blick); $(`[data-blick=${d.blick}]`)?.focus(); return; }
  if (d.sitz) { const r = k.closest('.sitzraster'), y = r.scrollTop, x = r.scrollLeft; sitzKlick(planBlock, +d.sitz); plan(); const n = $('.sitzraster'); n.scrollTop = y; n.scrollLeft = x; $(`[data-sitz="${d.sitz}"]`)?.focus({ preventScroll: true }); return; }
  if (d.entf) { korb.splice(+d.entf, 1); letzter = null; geaendert(); if (korb.length) kasse(); else $('#kasse').close(); return; }
  if (d.schritt) { schritt = +d.schritt; kasse(); return; }
  const imPlan = !!k.closest('#planblatt'), block = imPlan ? planBlock : sicht.n;
  ({
    zurueck, plan: () => { planBlock = sicht.n || planBlock; plan(); }, beste, suite: () => { menge = 2; zuSuite(); }, uberplatz: () => zuPlatz(), kasse: () => { wurzel.querySelectorAll('dialog[open]').forEach((x) => x.close()); schritt = 1; kasse(); },
    zu: () => k.closest('dialog').close(), hiersitzen: () => zuSitz(letzter.block, letzter.i), weg: () => sitzKlick(letzter.block, letzter.i),
    platz: () => sitzKlick(sicht.n, sicht.i), hierstehen: () => { const b = BLOECKE[sicht.n], r = b.erste - 1 + Math.ceil(b.reihen * .6), l = b.plaetze.map((p, i) => [p, i]).filter(([p]) => p.r === r); zuSitz(sicht.n, l[l.length >> 1][1]); },
    minus: () => { menge--; imPlan ? plan() : zeichne(); }, plus: () => { menge++; imPlan ? plan() : zeichne(); },
    mengedazu: () => { if (dazu(Array.from({ length: menge }, () => ({ block, pk: BLOECKE[block].pk, tarif: 0 })))) melde(`${tickets(menge)} für Block ${block} im Warenkorb.`); menge = 1; geaendert(); if (imPlan) plan(); },
    suitedazu: () => { dazu(Array.from({ length: menge }, () => ({ pk: 'suite', tarif: 0 }))); menge = 1; geaendert(); },
    rang: () => { const b = BLOECKE[sicht.n], m = (x) => [(x.mi[0] + x.ma[0]) / 2, (x.mi[1] + x.ma[1]) / 2], w = (x) => Math.atan2(...m(x)), a = w(b); const ziel = b.rang === 'oben' ? 'unten' : 'oben'; const diff = (x) => { const q = Math.abs(w(x) - a); return Math.min(q, 2 * Math.PI - q); }; zuBlock(Object.values(BLOECKE).filter((x) => x.rang === ziel && !x.aus).sort((x, y) => diff(x) - diff(y))[0].name); },
    laenger: () => { ende = Date.now() + HALTEZEIT_MIN * 6e4; uhr(); }, zahlen: () => bezahlt(), abbruch: () => { schritt = 3; kasse(); melde('Zahlung abgebrochen. Deine Plätze bleiben reserviert.'); },
    fertig: () => { $('#kasse').close(); }, wechseln: () => { const ziel = $('.spielwahl select').value; leeren(); $('#wechselblatt').close(); gehe('#/tickets/' + ziel); }, kalender,
  })[d.tu]?.();
}
const blattkopf = (t) => `<div class="blattkopf"><h2>${t}</h2><button class="rund" data-tu="zu" aria-label="Schließen">✕</button></div>`;
const zeigeBlatt = (d) => { if (!d.open) d.showModal(); arena?.stop(); }; // 3D pausiert hinter offenen Fenstern

/* ---------- Sitzplan als 2D-Alternative ---------- */
function plan() {
  const d = $('#planblatt'); let det = `<h3 tabindex="-1">Block wählen</h3><p>Tippe im Plan auf einen Block. Danach siehst du alle Reihen und Plätze.</p><p>Jeder Punkt ist ein Platz, weiß heißt frei. Beim Eishockey sind es ${zahl(KAPAZITAET.gesamt)}: ${zahl(KAPAZITAET.sitz)} Sitzplätze und ${zahl(KAPAZITAET.steh)} Stehplätze. ${zahl(KAPAZITAET.weitere)} Sitze davon gehören zu Suiten, Logen und Presse und stehen nicht im Plan.</p>`;
  if (planBlock) {
    const b = BLOECKE[planBlock], frei = belegung(spiel.id, planBlock);
    det = `<h3 tabindex="-1">Block ${planBlock}</h3><p>${b.seite}. ${mengeFrei(planBlock)} frei, je ${euro(PK[b.pk].preis[0])}.</p>`;
    if (nurMenge(b)) { const max = Math.min(MAX_TICKETS - korb.length, mengeFrei(planBlock)); det += `<p>Freie Platzwahl${b.steh ? ', Stehplatz' : ''}.</p>${max > 0 ? `<div class="tun">${stepper(max)}<button class="knopf gold" data-tu="mengedazu">${tickets(menge)} nehmen</button></div>` : ''}`; } else {
      if (b.letzte === 24) det += `<p>Reihe 24 ist für Rollstühle und Begleitung. Diese Plätze bucht der Verein persönlich: <a href="tel:+493097184040">030 97 18 40 40</a>.</p>`;
      det += `<div class="sitzraster" tabindex="0" aria-label="Plätze in Block ${planBlock}"><p class="eisrichtung">Eis</p>${sitzbild(planBlock, frei, (i) => imKorb(planBlock, i) >= 0)}</div>`;
    }
  }
  const svg = d.querySelector('.plan'); if (!svg) d.innerHTML = `${blattkopf('Sitzplan')}<div class="planraster"><div class="plan">${planSvg('gross')}<ul class="legende">${Object.entries(PK).filter(([k]) => k !== 'suite').map(([, p]) => `<li style="--k:${p.farbe}">${p.name}, ${euro(p.preis[0])}</li>`).join('')}</ul></div><div class="detail"></div></div><div class="blattfuss"></div>`; if (d.dataset.spiel !== spiel.id) { planFrei(d.querySelector('.plan svg'), spiel.id); d.dataset.spiel = spiel.id; }
  d.querySelector('.detail').innerHTML = det; const sr = d.querySelector('.sitzraster'); d.querySelectorAll('path[data-block]').forEach((p) => p.classList.toggle('an', p.dataset.block === planBlock));
  d.querySelector('.blattfuss').innerHTML = korb.length ? `<span>${tickets(korb.length)}</span>${zurKasse()}` : '<span>Noch nichts gewählt</span>'; zeigeBlatt(d); if (sr) sr.scrollLeft = (sr.scrollWidth - sr.clientWidth) / 2;
}
function beste() {
  const d = $('#besteblatt'); d.innerHTML = `${blattkopf('Beste Plätze finden')}<form data-f="beste"><label>Wie viele nebeneinander?<select name="n">${[1, 2, 3, 4, 5, 6].map((n) => `<option${n === 2 ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label>Preisklasse<select name="k"><option value="1,2,3,4,5,6">Egal, Hauptsache gute Sicht</option>${['6', '5', '4', '3', '2', '1', 'premium'].map((k) => `<option value="${k}">${PK[k].name}, ${euro(PK[k].preis[0])}</option>`).join('')}</select></label><button class="knopf rot riesig">Plätze suchen</button></form>`; zeigeBlatt(d);
}

/* ---------- Kasse ---------- */
const ZAHLARTEN = [['paypal', 'PayPal', 'Weiter zum PayPal-Login'], ['karte', 'Kreditkarte', 'Visa, Mastercard, American Express'], ['apple', 'Apple Pay', 'Bestätigen mit Face ID oder Touch ID'], ['google', 'Google Pay', 'Bestätigen mit deinem Google-Konto'], ['klarna', 'Klarna', 'Sofort oder später bezahlen'], ['sepa', 'SEPA-Lastschrift', 'Abbuchung vom Bankkonto']];
const zeitzeile = () => `<p class="zeit">Reserviert für <b class="rest">${rest()}</b> Minuten <button class="textknopf laenger" data-tu="laenger"${ende - Date.now() > 12e4 ? ' hidden' : ''}>Zeit verlängern</button></p>`;
const spielzeile = () => `<p class="kspiel"><b>Eisbären Berlin gegen ${esc(team(spiel.gegner).name)}</b><span>${datum(spiel.zeit, true)}, Uber Arena</span></p>`;
const schritte = () => `<ol class="schritte">${['Plätze', 'Deine Daten', 'Bezahlen'].map((n, i) => `<li${i + 1 === schritt ? ' aria-current="step"' : ''}>${n}</li>`).join('')}</ol>`;
const summenzeile = () => `<p class="summe"><span>Gesamt inkl. MwSt.</span><b>${euro(summe())}</b></p>`;
function kasse(fehler = {}) {
  const d = $('#kasse'); if (!korb.length) return;
  let h = blattkopf('Kasse') + schritte() + zeitzeile() + spielzeile();
  if (schritt === 1) h += `<ul class="posten">${korb.map((t, i) => { const [a, b] = platzText(t), pr = PK[t.pk].preis; return `<li><div><b>${a}</b><span>${b}</span></div>${t.pk === 'suite' ? '<span>pro Person</span>' : `<label><span class="vh">Tarif für ${a}</span><select data-tarif="${i}">${TARIFE.map(([n], j) => (pr[j] == null ? '' : `<option value="${j}"${t.tarif === j ? ' selected' : ''}>${n}, ${euro(pr[j])}</option>`)).join('')}</select></label>`}<strong>${euro(zugabe(t))}</strong><button class="rund klein" data-entf="${i}" aria-label="${a} entfernen">✕</button></li>`; }).join('')}</ul><details><summary>Wer zahlt weniger?</summary>${TARIFE.slice(1).map(([n, t]) => `<p><b>${n}:</b> ${t}</p>`).join('')}<p><b>Rollstuhlplätze</b> bucht der Verein persönlich: <a href="tel:+493097184040">030 97 18 40 40</a>.</p></details>${summenzeile()}<div class="blattfuss"><button class="knopf still" data-tu="zu">Weiter aussuchen</button><button class="knopf rot" data-schritt="2">Weiter zu deinen Daten</button></div>`;
  if (schritt === 2) { const feld = (n, l, a, t = 'text') => `<label>${l}<input name="${n}" type="${t}" autocomplete="${a}" required value="${esc(kontakt[n])}"${fehler[n] ? ` aria-invalid="true" aria-describedby="f-${n}"` : ''}>${fehler[n] ? `<span class="fehler" id="f-${n}">${fehler[n]}</span>` : ''}</label>`; h += `<form data-f="daten" novalidate><div class="zweifelder">${feld('vor', 'Vorname', 'given-name')}${feld('nach', 'Nachname', 'family-name')}</div>${feld('mail', 'E-Mail für die Tickets', 'email', 'email')}<p class="klein">In dieser Demo bleiben die Angaben in deinem Browser. Es geht keine E-Mail raus.</p><div class="blattfuss"><button type="button" class="knopf still" data-schritt="1">Zurück</button><button class="knopf rot">Weiter zum Bezahlen</button></div></form>`; }
  if (schritt === 3) h += `<form data-f="bestellen" novalidate><fieldset><legend>Wie möchtest du bezahlen?</legend>${fehler.zahlart ? `<p class="fehler" id="f-z">${fehler.zahlart}</p>` : ''}<div class="zahlarten">${ZAHLARTEN.map(([k, n, t]) => `<label><input type="radio" name="zahlart" value="${k}"${zahlart === k ? ' checked' : ''}${fehler.zahlart ? ' aria-describedby="f-z"' : ''}><span><b>${n}</b><small>${t}</small></span></label>`).join('')}</div></fieldset><h3>Deine Bestellung</h3><ul class="kurz">${korb.map((t) => `<li><span>${platzText(t)[0]}${t.pk === 'suite' ? '' : `, ${TARIFE[t.tarif][0]}`}</span><b>${euro(zugabe(t))}</b></li>`).join('')}</ul><p class="klein">Digitale Tickets an ${esc(kontakt.mail)}. Kein Versand, keine weiteren Gebühren in dieser Demo.</p>${summenzeile()}<p class="klein">Es gelten die [AGB des Betreibers] und die [Hausordnung der Arena]. Tickets für Veranstaltungen mit festem Termin haben kein Widerrufsrecht (§ 312g Abs. 2 Nr. 9 BGB).</p><div class="blattfuss"><button type="button" class="knopf still" data-schritt="2">Zurück</button><button class="knopf rot">Zahlungspflichtig bestellen</button></div><p class="klein mitte">Demo: Es wird nichts abgebucht und nichts bestellt.</p></form>`;
  if (schritt === 4) { const z = ZAHLARTEN.find((x) => x[0] === zahlart); h = `<div class="anbieter"><p class="klein">Simuliertes Zahlungsfenster</p><h2 tabindex="-1">${z[1]}</h2><p class="betrag">${euro(summe())}</p><p>Im Echtbetrieb öffnet sich hier die Seite von ${z[1]}. Diese Demo fragt keine Konto- oder Kartendaten ab.</p><button class="knopf rot riesig" data-tu="zahlen">Zahlung simulieren</button><button class="knopf still" data-tu="abbruch">Abbrechen</button></div>`; }
  d.innerHTML = h; zeigeBlatt(d); d.scrollTop = 0; (d.querySelector('[aria-invalid]') || (schritt === 4 && d.querySelector('h2')))?.focus?.();
}
function absenden(e) {
  e.preventDefault(); const f = e.target, w = Object.fromEntries(new FormData(f));
  if (f.dataset.f === 'beste') {
    const n = +w.n; if (korb.length + n > MAX_TICKETS) { $('#besteblatt').close(); return melde(`Du hast schon ${tickets(korb.length)}. Mehr als ${MAX_TICKETS} gehen nicht.`); }
    const b = bestePlaetze(spiel.id, w.k.split(','), n, new Set(korb.map((t) => t.block + ':' + t.i))); $('#besteblatt').close(); if (!b) return melde('So viele Plätze nebeneinander sind dort nicht frei. Probier eine andere Preisklasse.');
    dazu(b.idx.map((i) => ({ block: b.block, i, pk: BLOECKE[b.block].pk, tarif: 0 }))); zuBlock(b.block); letzter = { block: b.block, i: b.idx[n >> 1] }; geaendert(); if (arenaFehler) { planBlock = b.block; plan(); } melde(`${n} ${n === 1 ? 'Platz' : 'Plätze nebeneinander'} in Block ${b.block} gefunden.`); return;
  }
  if (f.dataset.f === 'daten') {
    kontakt = { vor: w.vor.trim(), nach: w.nach.trim(), mail: w.mail.trim() }; const x = {}; if (!kontakt.vor) x.vor = 'Bitte trag deinen Vornamen ein.'; if (!kontakt.nach) x.nach = 'Bitte trag deinen Nachnamen ein.'; if (!/^\S+@\S+\.\S{2,}$/.test(kontakt.mail)) x.mail = 'Die Adresse ist unvollständig. Beispiel: name@beispiel.de';
    if (!Object.keys(x).length) schritt = 3; kasse(x); return;
  }
  if (f.dataset.f === 'bestellen') { if (!zahlart) return kasse({ zahlart: 'Bitte wähle eine Zahlungsart.' }); schritt = 4; kasse(); }
}
function bezahlt() {
  const d = $('#kasse'), nr = 'DEMO-' + spiel.id.replace(/-/g, '') + '-' + String(Date.now()).slice(-5);
  d.innerHTML = `${blattkopf('Das war’s. Viel Spaß beim Spiel!')}<p>So sähe deine Bestätigung aus. Bestellnummer ${nr}.</p><p class="warn">Demo-Tickets, ungültig. Kein Einlass.</p><div class="ticketliste">${korb.map((t, i) => { const q = qrcode(0, 'M'); q.addData(`${nr}-${i + 1} UNGUELTIG`); q.make(); const [a, b] = platzText(t); return `<article class="ticket"><div><small>${datum(spiel.zeit, true)}</small><h3>Eisbären Berlin gegen ${esc(team(spiel.gegner).name)}</h3><p><b>${a}</b><br>${b}</p><p>${t.pk === 'suite' ? '' : TARIFE[t.tarif][0] + ', '}${euro(zugabe(t))}</p></div><div class="qr">${q.createSvgTag({ cellSize: 3, margin: 2, scalable: true, alt: 'QR-Code eines Demo-Tickets' })}<span>DEMO</span></div></article>`; }).join('')}</div><p>Einlass ist 90 Minuten vor Spielbeginn. Taschen nur bis DIN A4.</p><div class="blattfuss"><button class="knopf still" data-tu="kalender">Termin speichern</button><button class="knopf rot" data-tu="fertig">Fertig</button></div>`;
  d.scrollTop = 0; leeren(); schritt = 1; zahlart = ''; if (sicht.art !== 'uebersicht') { sicht = { art: 'uebersicht' }; gruppe = null; arena?.setFilter(null); arena?.uebersicht(); } zeichne();
}
function kalender() {
  const z = spiel.zeit.replace(/[-:]/g, '') + '00', e = String(+z.slice(9, 11) + 3).padStart(2, '0'); const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Konzept//DE', 'BEGIN:VEVENT', `UID:${spiel.id}@konzept.invalid`, `DTSTAMP:${z}Z`, `DTSTART;TZID=Europe/Berlin:${z}`, `DTEND;TZID=Europe/Berlin:${z.slice(0, 9)}${e}${z.slice(11)}`, `SUMMARY:Eisbären Berlin gegen ${team(spiel.gegner).name}`, 'LOCATION:Uber Arena\\, Uber Platz 1\\, 10243 Berlin', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = `eisbaeren-${spiel.id}.ics`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
