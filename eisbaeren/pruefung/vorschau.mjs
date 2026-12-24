// Rendert die beiden 3D-Bilder der Website (Arena von oben, Uber Platz) aus der gebauten Seite. Aufruf: node pruefung/vorschau.mjs [ordner]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/')('playwright');
const ziel = process.argv[2] || '.', b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const BILDER = { arena3d: (a) => { a.uebersicht({ dachAuf: true }); a.orbit.az = a.orbit.a = 2.5; a.orbit.dz = a.orbit.d = .74; a.orbit.hz = a.orbit.h = .66; }, platz3d: (a) => a.platz('ufer', { sofort: true }) };
await Promise.all(Object.entries(BILDER).map(async ([name, tun]) => {
  const s = await b.newPage({ viewport: { width: 1600, height: 900 }, reducedMotion: 'reduce' }); await s.addInitScript(() => { window.EBB_GUETE = 'hoch'; }); await s.goto('file://' + process.cwd() + '/dist/index.html#/tickets/2026-12-29');
  await s.waitForFunction(() => window.EBB?.arena, null, { timeout: 90000 }); await s.addStyleTag({ content: '.bu-oben,.leiste,.mini,.bu-demo{display:none!important}' }); await s.waitForTimeout(400);
  await s.evaluate(`(() => { const a = EBB.arena; a.stop(); (${tun})(a); a.bild(.3, 4); })()`); await s.screenshot({ path: `${ziel}/${name}.png` }); console.log(name);
})); await b.close();
