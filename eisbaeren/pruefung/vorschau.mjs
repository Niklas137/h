// Rendert das Vorschaubild der Arena für die Startseite aus der gebauten Seite.
import { createRequire } from 'node:module'; const { chromium } = createRequire('/')('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const s = await b.newPage({ viewport: { width: 1600, height: 900 } }); await s.goto('file://' + process.cwd() + '/dist/index.html#/tickets/2026-12-29');
await s.waitForFunction(() => window.EBB?.arena, null, { timeout: 60000 }); await s.addStyleTag({ content: '.bu-oben,.leiste,.mini,.bu-demo{display:none!important}' });
await s.evaluate(() => { const a = EBB.arena; a.stop(); a.dachAuf(); a.orbit.az = a.orbit.a = 2.5; a.orbit.dz = a.orbit.d = .72; a.orbit.hz = a.orbit.h = .62; for (let i = 0; i < 8; i++) a.bild(.3); });
await s.screenshot({ path: process.argv[2] || 'arena3d.png' }); await b.close();
