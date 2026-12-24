// Prüft die gebaute Seite im Browser. Aufruf: npm test (alles) oder node pruefung/pruefen.mjs seiten|kauf|mobil|regeln
import { createRequire } from 'node:module'; import assert from 'node:assert/strict';
let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/')('playwright'); } const { chromium } = pw;
const URL0 = 'file://' + process.cwd() + '/dist/index.html', nur = process.argv[2]; const fehler = [];
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function seite(mobil, opt = {}) {
  const c = await b.newContext({ viewport: mobil ? { width: 390, height: 780 } : { width: 1100, height: 700 }, hasTouch: !!mobil, isMobile: !!mobil, reducedMotion: 'reduce', ...opt });
  const p = await c.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => m.type() === 'error' && fehler.push(m.text())); p.on('request', (r) => /^https?:/.test(r.url()) && fehler.push('Netzaufruf ' + r.url())); return p;
}
const auf = async (p, id = '2027-01-02') => { await p.goto(`${URL0}#/tickets/${id}`); await p.waitForFunction(() => window.EBB?.arena); await p.waitForTimeout(500); };
const block = (p, n) => p.evaluate((x) => document.querySelector(`.mini [data-block="${x}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })), n);
const sitzeImBild = (p, n) => p.evaluate((x) => { const f = []; for (let i = 0; i < 260; i++) { const q = EBB.arena.projiziere(x, i); if (q[0] > innerWidth * .25 && q[0] < innerWidth * .75 && q[1] > innerHeight * .35 && q[1] < innerHeight * .6) f.push(q); } return f; }, n);
async function sitzKlicken(p, n, tipp) { for (const q of (await sitzeImBild(p, n)).filter((_, i) => i % 4 === 0)) { await (tipp ? p.touchscreen.tap(...q) : p.mouse.click(...q)); if (await p.$('[data-tu=hiersitzen]')) return; } assert.fail('Kein Sitz anklickbar in ' + n); }
async function bezahlen(p) {
  await p.click('.leiste [data-tu=kasse]'); await p.click('[data-schritt="2"]'); await p.click('#kasse form .rot'); assert.equal(await p.locator('.fehler').count(), 3);
  await p.fill('[name=vor]', 'Test'); await p.fill('[name=nach]', 'Person'); await p.fill('[name=mail]', 'test@example.org'); await p.click('#kasse form .rot');
  await p.click('#kasse form .rot'); assert.equal(await p.locator('.fehler').count(), 1); await p.check('[value=sepa]'); await p.click('#kasse form .rot'); await p.click('[data-tu=abbruch]'); await p.click('#kasse form .rot'); await p.click('[data-tu=zahlen]');
}
const T = {
  async seiten() { for (const m of [0, 1]) { const p = await seite(m); for (const r of ['', 'spiele', 'team', 'arena', 'impressum', 'datenschutz', 'bildnachweis']) { await p.goto(`${URL0}#/${r}`); await p.waitForTimeout(150); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Querscrollen ' + r); assert.equal(await p.locator('h1').count(), 1, r); assert.deepEqual(await p.evaluate(async () => { const x = [...document.images]; await Promise.all(x.map((i) => i.decode().catch(() => {}))); return x.filter((i) => !i.naturalWidth || !i.hasAttribute('alt')).length; }), 0, 'Bild fehlt ' + r); } if (m) { await p.click('#menue'); await p.click('#nav [href="#/team"]'); await p.waitForFunction(() => /Team/.test(document.title)); } } },
  async kauf() { const p = await seite(); await auf(p); const [x, y] = await p.evaluate(() => EBB.arena.projiziereBlock('205')); await p.mouse.move(x, y); await p.waitForSelector('.tipp:not([hidden])'); await p.mouse.click(x, y); await p.waitForSelector('[data-tu=rang]'); await block(p, '207'); await sitzKlicken(p, '207'); await p.click('[data-tu=hiersitzen]'); assert.match(await p.textContent('.leiste'), /m bis zur Bande/); await bezahlen(p); assert.equal(await p.locator('.ticket').count(), 1); assert.match(await p.textContent('#kasse'), /ungültig/); },
  async mobil() { const p = await seite(1); await auf(p); await block(p, '103'); await sitzKlicken(p, '103', true); assert.match(await p.textContent('.leiste'), /95,00/); await p.click('.leiste [data-tu=kasse]'); assert.equal(await p.locator('#kasse select option').count(), 2, 'Premium ohne Ermäßigung'); await p.selectOption('#kasse select', '2'); assert.match(await p.textContent('.summe'), /66,50/); assert.ok(await p.evaluate(() => document.querySelector('#kasse').scrollWidth <= document.querySelector('#kasse').clientWidth)); },
  async regeln() { // ohne 3D: Sitzplan, Stehplatz, Höchstmenge, Suite, Partnerblock, Ablauf der Reservierung
    const p = await seite(); await p.addInitScript(() => { HTMLCanvasElement.prototype.getContext = ((g) => function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); })(HTMLCanvasElement.prototype.getContext); }); await p.clock.install();
    await p.goto(URL0 + '#/tickets/2027-01-14'); await p.clock.runFor(1500); fehler.length = 0; await p.waitForSelector('#planblatt[open]'); assert.equal(await p.locator('[data-tu=suite]').count(), 0, 'Suite nur an Suite-Tagen');
    await p.focus('.plan [data-block="E211"]'); await p.keyboard.press('Enter'); for (let i = 0; i < 7; i++) await p.click('.detail [data-tu=plus]'); assert.ok(await p.isDisabled('.detail [data-tu=plus]')); await p.click('.detail [data-tu=mengedazu]'); assert.match(await p.textContent('#planblatt .blattfuss'), /8 Tickets.*152,00/s);
    await p.focus('.plan [data-block="207"]'); await p.keyboard.press('Enter'); await p.click('[data-sitz]'); assert.match(await p.textContent('.meldung'), /Mehr als 8/);
    await p.clock.runFor(9 * 60e3); await p.click('.blattfuss [data-tu=kasse]'); assert.ok(await p.isVisible('.laenger')); await p.clock.runFor(70e3); assert.match(await p.textContent('.meldung'), /abgelaufen/); assert.ok(await p.isHidden('.korbknopf'));
    await p.click('.bu-oben [data-tu=beste]'); await p.selectOption('[name=n]', '4'); await p.click('#besteblatt form button'); assert.equal(await p.locator('[data-sitz][aria-pressed=true]').count(), 4);
  },
};
for (const [n, f] of Object.entries(T)) if (!nur || nur === n) { try { await f(); console.log('ok   ', n); } catch (e) { process.exitCode = 1; console.log('FEHLER', n, e.message.split('\n').slice(0, 4).join(' ')); } }
await b.close(); if (fehler.length) { process.exitCode = 1; console.log('Browserfehler:', [...new Set(fehler)].slice(0, 5)); }
