// Handy-Gamepad-Prüfung (Pixel 7 quer): fester Stick links, Knöpfe A/B/X/Y, LB/LT, RB/RT im Spiel 5 gegen 5 und im Penaltyschießen
const { devices } = require('playwright');
const { start, foto } = require('./lib');
(async () => {
  const { b, p, logs } = await start({ ctx: { ...devices['Pixel 7 landscape'] }, einst: { tutorial: true, wiederholung: false }, mitRender: true });
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, punkte) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punkte.map(([x, y, id]) => ({ x, y, id })) });
  const fehler = []; const pruef = (ok, text, info) => { console.log((ok ? 'OK   ' : 'FAIL ') + text, info !== undefined ? JSON.stringify(info) : ''); if (!ok) fehler.push(text); };
  const mitte = (sel) => p.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; }, sel);
  const sim = async (sek) => { const t0 = await p.evaluate(() => window.__fps.Spiel.simZeit); await p.waitForFunction(([t0, sek]) => window.__fps.Spiel.simZeit >= t0 + sek, [t0, sek], { timeout: 60000 }); };   // echte Spielschleife (Eingaben wie auf dem Gerät)
  // Spiel 5 gegen 5 mit Mensch (Team A), Anspiel abwarten
  await p.evaluate(() => { const F = window.__fps, L = F.TeamDB.liste; F.Spiel.starteSpiel5(L[0], L[8], 'A'); F.Spiel.pausiert = true; });
  await p.evaluate(() => { const S = window.__fps.Spiel, M = window.__fps.Match; let i = 0; while (M.phase !== 'spiel' && i < 1200) { S.schritt(1 / 120); i++; } S.pausiert = false; });
  await p.waitForTimeout(400);
  const knoepfe = await p.evaluate(() => [...document.querySelectorAll('#padSteuer .pk')].map(b => b.dataset.k + ':' + b.querySelector('small').textContent));
  pruef(knoepfe.length === 8 && knoepfe.includes('A:Schuss') && knoepfe.includes('B:Pass') && knoepfe.includes('Y:Wechsel'), 'Gamepad-Knöpfe im 5 gegen 5 (A Schuss, B Pass, X Lupfer, Y Wechsel, LB/LT/RB/RT)', knoepfe);
  // Alle Knöpfe im Bild, nicht übereinander, groß genug für den Daumen
  const lage = await p.evaluate(() => { const r = [...document.querySelectorAll('#padSteuer .pk')].map(b => b.getBoundingClientRect()); let ueber = 0;
    for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) if (r[i].left < r[j].right && r[j].left < r[i].right && r[i].top < r[j].bottom && r[j].top < r[i].bottom) ueber++;
    return { imBild: r.every(q => q.left >= 0 && q.top >= 0 && q.right <= innerWidth && q.bottom <= innerHeight), ueber, min: Math.min(...r.map(q => Math.min(q.width, q.height))) }; });
  pruef(lage.imBild && lage.ueber === 0 && lage.min >= 36, 'Knöpfe im Bild, ohne Überlappung, mindestens 36 px', lage);
  // Fester Stick: sichtbar ohne Berührung; Daumen links bewegt den gesteuerten Spieler
  const j0 = await p.evaluate(() => ({ sichtbar: !document.getElementById('joystick').classList.contains('versteckt'), fest: document.getElementById('joystick').classList.contains('fest'), F: window.__fps.Eingabe.joyFest }));
  const pos0 = await p.evaluate(() => window.__fps.Match.steuer.s.pos.toArray());
  await touch('touchStart', [[j0.F.x, j0.F.y, 1]]); await touch('touchMove', [[j0.F.x + 60, j0.F.y, 1]]);
  const lenk = await p.evaluate(() => window.__fps.Eingabe.lenkung()); await sim(0.8);
  const pos1 = await p.evaluate(() => window.__fps.Match.steuer.s.pos.toArray()); await touch('touchEnd', []);
  pruef(j0.sichtbar && j0.fest && lenk.quelle === 'joy' && lenk.x > 0.5 && Math.hypot(pos1[0] - pos0[0], pos1[2] - pos0[2]) > 0.8, 'Fester Stick sichtbar und steuert den Spieler', { j0, lenk, weg: +Math.hypot(pos1[0] - pos0[0], pos1[2] - pos0[2]).toFixed(2) });
  // Y = Wechsel: gesteuerter Spieler wechselt
  // Y = Wechsel: der Wechselbefehl kommt an (hat das eigene Team den Ball, schaltet das Spiel danach wieder auf den Ballführer)
  const vor = await p.evaluate(() => { const M = window.__fps.Match, w = M.wechseln.bind(M); window.__wech = 0; M.wechseln = (m) => { if (m) window.__wech++; return w(m); }; return M.ents.indexOf(M.steuer); });
  await p.waitForFunction(() => window.__fps.Match.phase === 'spiel', null, { timeout: 60000 });   // nach Tor/Pfiff nimmt das Spiel keinen Wechsel an
  const y = await mitte('#padSteuer .pk[data-k="Y"]'); await touch('touchStart', [[y.x, y.y, 3]]); await touch('touchEnd', []); await sim(0.05);
  const nach = await p.evaluate(() => ({ i: window.__fps.Match.ents.indexOf(window.__fps.Match.steuer), wech: window.__wech }));
  pruef(nach.wech === 1, 'Y löst den Spielerwechsel aus', { vor, nach });
  // A halten = laden (aktionGehalten), mit Ball: Schuss nach dem Loslassen; B mit Ball = Pass
  // Zustände des gesteuerten Spielers je Bild mitschreiben (der Ladevorgang ist kurz, die KI-Assistenz übernimmt erst nach 1,2 s ohne Eingabe)
  let gehalten, lade, nachSchuss;
  for (let versuch = 0; versuch < 3; versuch++) {   // nimmt ein Gegner während des Ladens den Ball ab, wird der Versuch wiederholt
    await p.waitForFunction(() => window.__fps.Match.phase === 'spiel', null, { timeout: 60000 });   // nach Tor/Pfiff erst das Anspiel abwarten
    await p.evaluate(() => { const M = window.__fps.Match; if (!M.steuer.s.imSchussbereich()) M.steuer.s.pos.set(5, 0, 0); M.gibBall(M.steuer); M.eingabeT = 0;   /* Schuss nur in der Angriffshälfte */ window.__zs = new Set(); const f = () => { const s = M.steuer.s; window.__zs.add(s.zustand + (s.zustand === "laden" ? ":" + (s.power || 0).toFixed(2) + (s.kontrolle ? "k" : "-") : "")); if (M.steuer.A && M.steuer.A.laden) window.__zs.add("absicht"); requestAnimationFrame(f); }; f(); });
    const a = await mitte('#padSteuer .pk[data-k="A"]'); await p.evaluate(() => { const M = window.__fps.Match; if (!M.steuer.s.kontrolle) M.gibBall(M.steuer); }); await touch('touchStart', [[a.x, a.y, 4]]); await touch('touchMove', [[a.x - 30, a.y - 30, 4]]);
    gehalten = await p.evaluate(() => ({ ak: window.__fps.Eingabe.aktionGehalten(), an: document.querySelector('#padSteuer .pk[data-k="A"]').classList.contains('an'), rx: window.__fps.Eingabe.vpad.rx }));
    await sim(0.3); lade = await p.evaluate(() => [...window.__zs].some(z => z.startsWith("laden")) ? "laden" : [...window.__zs].join("/"));
    await touch('touchEnd', []); await sim(0.6);
    nachSchuss = await p.evaluate(() => ({ z: window.__fps.Match.steuer.s.zustand, abg: !!window.__fps.Match.steuer.s.abgeschossen, zs: [...window.__zs], ballV: +Math.hypot(window.__fps.ball.v.x, window.__fps.ball.v.z).toFixed(1) }));
    if ([...nachSchuss.zs].includes('schuss') || nachSchuss.ballV > 3) break;
  }
  pruef(gehalten.ak && gehalten.an && gehalten.rx < -0.3 && lade === 'laden' && nachSchuss.zs.includes('absicht') && (nachSchuss.zs.includes('schuss') || nachSchuss.ballV > 3), 'A halten: Absicht „laden“ beim gesteuerten Spieler, Ziehen zielt, Loslassen schießt', { gehalten, lade, nachSchuss });
  // Gesten-Einstellung schaltet das Gamepad ab (Rückfall)
  const gesten = await p.evaluate(() => { const F = window.__fps; F.Einst.touchSteuerung = 'gesten'; F.HUD.trickLeiste('match'); const weg = !document.getElementById('padSteuer') && !F.Eingabe.padModus; F.Einst.touchSteuerung = 'pad'; F.HUD.trickLeiste('match'); return weg && !!document.getElementById('padSteuer'); });
  pruef(gesten, 'Einstellung „Gesten“ blendet das Gamepad aus, „Gamepad“ wieder ein');
  await foto(p, process.argv[2] || '/tmp/pad_5v5.png');
  // Penaltyschießen (Schütze): B = Täuschung, Y = Kamera
  await p.evaluate(() => window.__fps.HUD.trickLeiste('schuetze'));
  const kS = await p.evaluate(() => [...document.querySelectorAll('#padSteuer .pk')].map(b => b.dataset.k + ':' + b.querySelector('small').textContent));
  pruef(kS.includes('B:Täuschung') && kS.includes('Y:Kamera'), 'Gamepad als Schütze (B Täuschung, Y Kamera)', kS);
  await p.evaluate(() => window.__fps.HUD.trickLeiste('torwart'));
  pruef(await p.evaluate(() => !document.getElementById('padSteuer')), 'Als Torhüter Gesten-Bedienung (kein Gamepad)');
  pruef(!logs.length, 'keine Konsolenmeldungen', logs.slice(0, 5));
  console.log(fehler.length ? `${fehler.length} FEHLER` : 'Gamepad-Prüfung bestanden');
  await b.close(); process.exit(fehler.length ? 1 : 0);
})().catch(e => { console.log('ABBRUCH', e.message); process.exit(1); });
