// Regressionsprüfung: Laden, Regeltests, KI-Statistik, Kelle am Ball, Maus/Tastatur, Tricks, Torhüter, Parcours, freies Training, Spiel 5 gegen 5, Turnier, Editor, Tuning, HUD
// Aufruf: node regression.js [Filter]   (Filter = regulärer Ausdruck auf die Abschnittsnummer, z. B. "^(3|4)")
const { start } = require('./lib');
const fs = require('fs');
const erg = [];
const pruef = (name, ok, info = '') => { erg.push({ name, ok: !!ok, info }); console.log((ok ? 'OK   ' : 'FAIL ') + name + (info ? '  ' + info : '')); };
(async () => {
  const { b, p, logs } = await start({ w: 1280, h: 720, quali: 'niedrig', fans: 0.2, einst: { tutorial: true, wiederholung: false } });
  const st = () => p.evaluate(() => { const F = window.__fps, S = F.Spiel, s = S.schuetze, T = S.torwart; return { z: S.zustand, s: s.zustand, pos: [+s.pos.x.toFixed(2), +s.pos.z.toFixed(2)], vel: [+s.vel.x.toFixed(2), +s.vel.z.toFixed(2)], yaw: +s.yaw.toFixed(2), trick: s.trick && s.trick.name, zorro: s.zorro, kontrolle: s.kontrolle, power: +s.power.toFixed(2), ballY: +F.ball.p.y.toFixed(3), tw: T.zustand, twPos: [+T.pos.x.toFixed(2), +T.pos.z.toFixed(2)], erg: S.versuch && S.versuch.ergebnis && S.versuch.ergebnis.code }; });
  const screenOf = (z, y) => p.evaluate(([z, y]) => { const F = window.__fps; F.kamera.updateMatrixWorld(); const v = new F.V3(16.5, y, z).project(F.kamera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; }, [z, y]);
  const wf = (f, arg, ms = 30000) => p.waitForFunction(f, arg, { timeout: ms });
  const nur = process.argv[2] ? new RegExp(process.argv[2]) : null;
  const abschnitt = async (name, f) => { if (nur && !nur.test(name)) return; try { await f(); } catch (e) { let diag = ''; try { diag = await p.evaluate(() => { const F = window.__fps, a = document.activeElement, el = document.querySelector('#tuning [data-preset="arcade"]'), r = el.getBoundingClientRect(), o = document.elementFromPoint(r.left + 5, r.top + 5); return ' | aktiv=' + a.tagName + '#' + a.id + ' tuningOffen=' + F.TuningPanel.offen + ' klasse=' + document.getElementById('tuning').className + ' knopfX=' + Math.round(r.left) + ' oben=' + (o && (o.id || o.className || o.tagName)) + ' tasten=' + [...F.Eingabe.tasten].join(',') + ' zustand=' + F.Spiel.zustand; }); } catch (x) {} pruef(name + ' (Abbruch)', false, String(e.message).split('\n')[0] + diag); try { await p.evaluate(() => { const F = window.__fps; if (Math._r) Math.random = Math._r; F.Spiel.abbrechen(); if (F.TuningPanel.offen) F.TuningPanel.schliessen(); F.UI.hauptmenue(); }); } catch (x) {} } };
  // Auf simulierte Spielzeit warten statt auf die Uhr: im Headless-Browser setzt requestAnimationFrame gelegentlich über eine Sekunde aus
  const simWarten = async (sek) => { const t0 = await p.evaluate(() => window.__fps.Spiel.simZeit); await p.waitForFunction(([t0, sek]) => window.__fps.Spiel.simZeit >= t0 + sek || !!(window.__fps.Spiel.versuch && window.__fps.Spiel.versuch.ergebnis), [t0, sek], { timeout: 30000 }); };
  const zumMenue = async () => { await p.evaluate(() => { const F = window.__fps; F.Spiel.abbrechen(); F.UI.hauptmenue(); }); await p.waitForTimeout(150); };

  // 1) Regeltests
  await abschnitt('1) Regeltests', async () => {
  const rt = await p.evaluate(() => window.__fps.Regeltests.ausfuehren());
  pruef('Regeltests', rt.every(x => x.ok), `${rt.filter(x => x.ok).length}/${rt.length}` + rt.filter(x => !x.ok).map(x => ' ✘' + x.name + '=' + x.info).join(''));

  });
  // 2) KI gegen KI: Trefferquote und gültige Entscheidungen
  await abschnitt('2) KI gegen KI', async () => {
  const ki = await p.evaluate((N) => {
    const F = window.__fps, S = F.Spiel, L = F.TeamDB.liste, codes = {}; let n = 0, tore = 0, fehler = 0;
    const o = S.auswerten.bind(S); S.auswerten = (e) => { codes[e.code] = (codes[e.code] || 0) + 1; n++; if (e.tor) tore++; o(e); };
    for (let m = 0; m < N; m++) { S.starteMatch(L[m % L.length], L[(m + 5) % L.length], null); let k = 0; while (S.zustand !== 'ergebnis' && k < 120 * 500) { try { S.schritt(1 / 120); } catch (e) { fehler++; codes['EXC ' + e.message] = 1; break; } if (S.zustand === 'wiederholung') S.replayEnde(); k++; } }
    S.auswerten = o; return { n, tore, quote: tore / n, codes, fehler };
  }, 10);
  pruef('KI gegen KI', ki.fehler === 0 && ki.quote > 0.28 && ki.quote < 0.72, `${ki.n} Versuche, Quote ${(ki.quote * 100).toFixed(0)} %, ${JSON.stringify(ki.codes)}`);
  await zumMenue();

  });
  // 2b) Kelle am Ball: beim Abschuss liegt das Kellenblatt am Ball (auch bei Schlagschuss und Zorro)
  await abschnitt('2b) Kelle am Ball', async () => {
    const kb = await p.evaluate((N) => {
      const F = window.__fps, S = F.Spiel, L = F.TeamDB.liste, werte = [], typen = {}; const tmp = new F.V3(), ab = new F.V3();
      S.starteMatch(L[1], L[3], null); let vers = 0, k = 0, vorher = false;
      while (vers < N && k < 120 * 900) {
        S.schritt(1 / 120); k++; if (S.zustand === 'wiederholung') S.replayEnde(); if (S.zustand === 'ergebnis') S.starteMatch(L[(vers + 2) % 12], L[(vers + 7) % 12], null);
        const sch = S.schuetze, jetzt = sch.zustand === 'schuss' && sch.abgeschossen;
        if (jetzt && !vorher) { const f = sch.fig.ferse, bp = F.ball.pp; ab.copy(sch.fig.kelleDir).multiplyScalar(0.28); tmp.copy(bp).sub(f); const t = Math.max(0, Math.min(1, tmp.dot(ab) / ab.lengthSq())); tmp.copy(f).addScaledVector(ab, t); werte.push(tmp.distanceTo(bp) - 0.036); typen[sch.schuss.typ] = (typen[sch.schuss.typ] || 0) + 1; vers++; }
        vorher = jetzt;
      }
      return { n: werte.length, max: Math.max(...werte), mittel: werte.reduce((a, b) => a + b, 0) / werte.length, typen };
    }, 24);
    pruef('Kelle am Ball beim Abschuss', kb.n >= 20 && kb.max < 0.09, `${kb.n} Schüsse, Abstand Blatt–Ball: Mittel ${(kb.mittel * 100).toFixed(1)} cm, größter ${(kb.max * 100).toFixed(1)} cm, ${JSON.stringify(kb.typen)}`);
    await zumMenue();
  });

  // 3) Mensch schießt: W laufen, Maus zielt, halten/loslassen
  await abschnitt('3) Mensch schießt', async () => {
  await p.click('[data-m="training"]'); await p.waitForTimeout(200); await p.click('[data-art="schiessen"]');
  await wf(() => window.__fps.Spiel.zustand === 'anlauf' && window.__fps.Spiel.menschSchiesst);
  const s0 = await st(); await p.keyboard.down('KeyA'); await simWarten(0.6); const s1 = await st(); await p.keyboard.up('KeyA');
  await p.keyboard.down('KeyW'); await simWarten(0.5); const s2 = await st(); await p.keyboard.up('KeyW');
  pruef('WASD-Lauf', s1.pos[1] < s0.pos[1] - 0.4 && s1.vel[1] < -1.5 && s2.pos[0] > s1.pos[0] + 0.3 && s2.vel[0] > 1.5, JSON.stringify({ start: s0.pos, nachA: s1.pos, tempoA: s1.vel, nachW: s2.pos, tempoW: s2.vel }));
  let sc = await screenOf(-0.55, 0.25); await p.mouse.move(sc.x, sc.y); await p.waitForTimeout(120); await p.mouse.down();
  await wf(() => window.__fps.Spiel.schuetze.power > 0.45 || window.__fps.Spiel.versuch.ergebnis);
  sc = await screenOf(-0.55, 0.25); await p.mouse.move(sc.x, sc.y); await p.waitForTimeout(120);
  const sicht = await p.evaluate(() => { const S = window.__fps.Spiel; return { kraft: S.zielKraft.visible, streu: +S.zielStreu.scale.x.toFixed(3), bahn: S.bahn.visible, kreis: S.zielKreis.visible }; });
  await p.mouse.up();
  await wf(() => window.__fps.Spiel.schussInfo || window.__fps.Spiel.versuch.ergebnis);
  const si = await p.evaluate(() => { const S = window.__fps.Spiel; return S.schussInfo ? { ziel: [S.schussInfo.ziel.z, S.schussInfo.ziel.y], cur: [S.zielCursor.z, S.zielCursor.y], typ: S.schussInfo.typ, kmh: Math.round(S.schussInfo.speed * 3.6), tempo: document.getElementById('tempoAnzeige').textContent } : null; });
  pruef('Maus-Zielen', si && Math.abs(si.cur[0] + 0.55) < 0.08 && Math.abs(si.cur[1] - 0.25) < 0.08 && Math.abs(si.ziel[0] - si.cur[0]) < 0.25, JSON.stringify(si));
  pruef('Zielanzeige (Kraftbogen, Streukreis, Flugbahn)', sicht.kraft && sicht.kreis && sicht.bahn && sicht.streu > 0.15, JSON.stringify(sicht));
  await wf(() => window.__fps.Spiel.versuch.ergebnis); pruef('Schuss wird gewertet', true, (await st()).erg);

  });
  // 4) Tricks beim Anlauf
  await abschnitt('4) Tricks beim Anlauf', async () => {
  await wf(() => window.__fps.Spiel.zustand === 'anlauf' && window.__fps.Spiel.schuetze.zustand === 'lauf' && window.__fps.Spiel.schuetze.pos.x > 1, null, 40000);
  await p.evaluate(() => { const S = window.__fps.Spiel; S.schuetze.daten = Object.assign({}, S.schuetze.daten, { technik: 100 }); S.welt.druck = 0; Math._r = Math.random; Math.random = () => 0.3; });
  const ohneTrick = () => wf(() => !window.__fps.Spiel.schuetze.trick, null, 5000);
  await p.keyboard.press('KeyQ'); await simWarten(0.08); const tq = await st(); await ohneTrick();
  await p.keyboard.press('KeyE'); await simWarten(0.12); const te = await st(); await ohneTrick(); const te2 = await st();
  await p.keyboard.press('KeyR'); await wf(() => window.__fps.Spiel.schuetze.zorro || window.__fps.Spiel.versuch.ergebnis, null, 8000).catch(() => {}); await simWarten(0.2); const tr = await st();
  await p.evaluate(() => { Math.random = Math._r; });
  pruef('Tricks (Zieher, Drehung, Zorro)', tq.trick === 'zieher' && te.trick === 'drehung' && tr.zorro && tr.ballY > 0.2, JSON.stringify({ q: tq.trick, e: te.trick, yaw: [te.yaw, te2.yaw], zorro: tr.zorro, ballY: tr.ballY, erg: tr.erg }));
  await p.keyboard.press('Space'); await p.waitForTimeout(50);
  await zumMenue();

  });
  // 5) Mensch hält: Bewegung im Torraum, Raus (F), Parade per Klick
  await abschnitt('5) Mensch hält', async () => {
  await p.click('[data-m="training"]'); await p.waitForTimeout(200); await p.click('[data-art="halten"]');
  await wf(() => window.__fps.Spiel.zustand === 'anlauf' && window.__fps.Spiel.menschHaelt);
  // KI-Schütze für die Bewegungsprüfung ausbremsen: er läuft langsam vorwärts und schießt nicht
  await p.evaluate(() => { const S = window.__fps.Spiel, k = S.kiS, o = k.absicht.bind(k); k.plan.trick = null; k.plan.finteBei = -1; k.absicht = (dt, sch) => { const A = o(dt, sch); A.laden = false; A.finte = false; A.trick = null; A.tempo = 0.16; A.richtung.set(1, 0, 0); return A; }; });
  const g0 = await st(); await p.keyboard.down('KeyW'); await simWarten(1.3); await p.keyboard.up('KeyW'); const g1 = await st();
  await p.keyboard.down('KeyA'); await simWarten(0.8); await p.keyboard.up('KeyA'); const g2 = await st();
  pruef('Torhüter im Torraum', g1.twPos[0] < g0.twPos[0] - 0.8 && Math.abs(g2.twPos[1] - g1.twPos[1]) > 0.5 && g1.twPos[0] >= 16.5 - 3.35, JSON.stringify({ start: g0.twPos, nachW: g1.twPos, nachA: g2.twPos }));
  await p.keyboard.press('KeyF'); await simWarten(0.15); const g3 = await st();
  pruef('Torhüter Raus (F)', g3.tw === 'raus' || g3.tw === 'liegtVorn', g3.tw);
  await zumMenue();
  // Parade: neuer Versuch; der Klick auf den Zielpunkt wird im Augenblick des Schusses als Zeigerereignis ausgelöst (60 ms Reaktionszeit)
  await p.click('[data-m="training"]'); await p.waitForTimeout(200); await p.click('[data-art="halten"]');
  await wf(() => window.__fps.Spiel.zustand === 'anlauf' && window.__fps.Spiel.menschHaelt);
  await p.evaluate(() => { const F = window.__fps, S = F.Spiel, o = S.beiSchuss.bind(S); S.kiS.plan.trick = null;
    S.beiSchuss = (s, info) => { o(s, info); S.beiSchuss = o; F.kamera.updateMatrixWorld(); const v = info.ziel.clone().project(F.kamera), x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight, c = F.renderer.domElement;
      const ev = (typ) => new PointerEvent(typ, { clientX: x, clientY: y, pointerId: 7, pointerType: 'mouse', button: 0, bubbles: true }); window.__klick = [Math.round(x), Math.round(y)];
      setTimeout(() => { c.dispatchEvent(ev('pointerdown')); window.dispatchEvent(ev('pointerup')); }, 60); }; });
  await wf(() => window.__fps.Spiel.versuch.ergebnis, null, 60000);
  const g6 = await p.evaluate(() => { const S = window.__fps.Spiel; return { aktion: S.torwart.aktion && S.torwart.aktion.typ, erg: S.versuch.ergebnis.code, klick: window.__klick }; });
  pruef('Torhüter Parade per Klick', ['hecht', 'fuss', 'butterfly', 'fangen'].includes(g6.aktion), JSON.stringify(g6));
  await zumMenue();
  });

  // 5b) Parcours: Testfahrer steuert über die normale Eingabe durch alle Übungen, Schuss, Wertung
  await abschnitt('5b) Parcours', async () => {
    await p.click('[data-m="parcours"]');
    const pr = await p.evaluate(() => {
      const F = window.__fps, S = F.Spiel, E = F.Eingabe, PC = F.PARCOURS, W = [], alt = E.lenkung;
      S.pausiert = true; let i = 0; while (S.zustand !== 'anlauf' && i < 1200) { S.schritt(1 / 120); i++; }
      const start = { boden: F.halle.bodenArt, koerper: document.body.classList.contains('parcours'), gesperrt: S.welt.schussGesperrt };
      // Schuss vor den Übungen ist gesperrt
      E.tasten.add('Enter'); for (let k = 0; k < 60; k++) S.schritt(1 / 120); const frueh = S.schuetze.zustand; E.tasten.delete('Enter');
      PC.slalom.forEach((c, k) => { const s = k === 1 ? -c.seite : c.seite; W.push([c.x - 0.9, s * 0.9], [c.x + 0.4, s * 0.9]); });   // Hütchen 2 absichtlich auf der falschen Seite
      for (const c of PC.drehungen) { W.push([c.x - 1.6, c.z]); for (let k = 1; k <= 15; k++) { const a = Math.PI + k / 12 * Math.PI * 2; W.push([c.x + Math.cos(a) * 1.55, c.z + Math.sin(a) * 1.55]); } }
      for (const g of PC.tore) W.push([g.x - 1.3, g.z], [g.x + 0.5, g.z]);
      W.push([12.6, 0]);
      const ziel = new F.V3(); let wi = 0, halten = 0, geschossen = false, t = 0;
      E.lenkung = () => { if (wi >= W.length) return { x: 0, y: 0, quelle: 'keine' }; const sp = S.schuetze.pos; ziel.set(W[wi][0] - sp.x, 0, W[wi][1] - sp.z); if (ziel.length() < 0.45) { wi++; return E.lenkung(); } ziel.normalize(); const { r, f } = F.Kam.rechtsVorne(); return { x: ziel.dot(r), y: ziel.dot(f), quelle: 'pad' }; };
      const meld = []; const om = F.HUD.meldung.bind(F.HUD); F.HUD.meldung = (tx, a) => { if (tx) meld.push(tx); om(tx, a); };
      while (S.zustand === 'anlauf' && t < 70) { S.schritt(1 / 120); t += 1 / 120; const P = F.Parcours.z;
        if (P && P.uebung >= 3 && wi >= W.length && !geschossen) { S.zielCursor = { z: 0.6, y: 0.9 }; if (halten === 0) E.tasten.add('Enter'); halten += 1 / 120; if (halten > 0.55) { E.tasten.delete('Enter'); geschossen = true; } } }
      for (let k = 0; k < 900 && S.zustand !== 'ergebnis'; k++) { S.schritt(1 / 120); if (S.zustand === 'wiederholung') S.replayEnde(); }
      E.lenkung = alt; F.HUD.meldung = om; S.pausiert = false;
      const erg = document.querySelector('.parcoursErg');
      return { start, frueh, wege: wi + '/' + W.length, geschossen, zustand: S.zustand, meld, text: erg ? erg.innerText.replace(/\n+/g, ' | ') : '', best: localStorage.getItem('fps_parcours_v1') };
    });
    pruef('Parcours: Start (blauer Boden, Schuss gesperrt)', pr.start.boden === 'kunststoff' && pr.start.koerper && pr.start.gesperrt && pr.frueh === 'lauf', JSON.stringify(pr.start) + ' früher Schuss → ' + pr.frueh);
    pruef('Parcours: alle Übungen und Schuss', pr.wege.split('/')[0] === pr.wege.split('/')[1] && pr.geschossen && pr.zustand === 'ergebnis' && pr.meld.filter(m => m === 'Drehung!').length === 2 && pr.meld.some(m => m.startsWith('Falsche Seite')), pr.meld.join(' · '));
    pruef('Parcours: Wertung und Bestwert', /Punkte/.test(pr.text) && /Fehler [1-9]/.test(pr.text) && !!pr.best, pr.text.slice(0, 160) + ' | gespeichert ' + pr.best);
    await p.click('.parcoursErg [data-menue]'); await p.waitForTimeout(200);
    const weg = await p.evaluate(() => ({ boden: window.__fps.halle.bodenArt, koerper: document.body.classList.contains('parcours'), sichtbar: window.__fps.Parcours.gruppe.visible }));
    pruef('Parcours: Aufräumen beim Verlassen', weg.boden === 'arena' && !weg.koerper && !weg.sichtbar, JSON.stringify(weg));
  });

  // 5c) Freies Training: kein Zeitlimit, keine Torhüterraum-Regel, beliebig viele Schüsse mit Ballrückgabe, Hütchen optional
  await abschnitt('5c) Freies Training', async () => {
    await p.click('[data-m="training"]'); await p.waitForTimeout(200); await p.click('[data-hut]'); await p.click('[data-art="frei"]');
    const fr = await p.evaluate(() => {
      const F = window.__fps, S = F.Spiel, E = F.Eingabe, alt = E.lenkung, ziel = new F.V3();
      S.pausiert = true; let i = 0; while (S.zustand !== 'anlauf' && i < 600) { S.schritt(1 / 120); i++; }
      const start = { modus: S.modus, huetchen: F.Parcours.gruppe.visible, info: document.getElementById('trainingInfo').textContent };
      for (let k = 0; k < 120 * 25; k++) S.schritt(1 / 120);                       // 25 s stehen: kein Zeitlimit
      const nachWarten = { zustand: S.zustand, ergebnis: S.versuch.ergebnis };
      const geh = (x, z, max = 1800) => { E.lenkung = () => { const sp = S.schuetze.pos; ziel.set(x - sp.x, 0, z - sp.z); if (ziel.length() < 0.12) return { x: 0, y: 0, quelle: 'keine' }; ziel.normalize(); const { r, f } = F.Kam.rechtsVorne(); return { x: ziel.dot(r), y: ziel.dot(f), quelle: 'pad' }; }; for (let k = 0; k < max; k++) S.schritt(1 / 120); E.lenkung = alt; };
      for (let v = 0; v < 3 && !(S.schuetze.pos.x > 15.55 && Math.abs(S.schuetze.pos.z) < 1.2); v++) geh(15.95, 1.0, 900);   // bis zu drei Anläufe (der Torhüter kann den Schützen abdrängen)                                                              // in den Torhüterraum laufen (1 × 2,5 m ab x = 15,5), neben dem Torhüter
      const imRaum = { x: +S.schuetze.pos.x.toFixed(2), z: +S.schuetze.pos.z.toFixed(2), ergebnis: S.versuch.ergebnis, zustand: S.zustand };
      geh(9, 0, 900);
      const schuesse = [];
      for (let n = 0; n < 3; n++) {
        let w = 0; while (!(S.schuetze.kontrolle && S.zustand === 'anlauf' && S.freiWarte < 0) && w < 1200) { S.schritt(1 / 120); w++; }
        S.zielCursor = { z: n % 2 ? -0.55 : 0.55, y: 0.5 }; E.tasten.add('Enter'); for (let k = 0; k < 60; k++) S.schritt(1 / 120); E.tasten.delete('Enter');
        let k = 0; while (S.freiWarte < 0 && k < 1500) { S.schritt(1 / 120); k++; }
        schuesse.push(S.versuch.ergebnis ? S.versuch.ergebnis.code : 'liegt');
        k = 0; while (S.freiWarte >= 0 && k < 400) { S.schritt(1 / 120); k++; }
      }
      const ende = { kontrolle: S.schuetze.kontrolle, zustand: S.zustand, tr: Object.assign({}, S.training), info: document.getElementById('trainingInfo').textContent };
      S.pausiert = false; return { start, nachWarten, imRaum, schuesse, ende };
    });
    pruef('Freies Training: Start mit Hütchen', fr.start.modus === 'frei' && fr.start.huetchen && /Freies Training|FREIES TRAINING/i.test(fr.start.info), JSON.stringify(fr.start));
    pruef('Freies Training: kein Zeitlimit, kein Torhüterraum-Fehlversuch', fr.nachWarten.zustand === 'anlauf' && !fr.nachWarten.ergebnis && !(fr.imRaum.ergebnis && fr.imRaum.ergebnis.code === 'torraum') && fr.imRaum.zustand === 'anlauf' && fr.imRaum.x > 15.5 && Math.abs(fr.imRaum.z) < 1.25,   /* wirklich im Torhüterraum */ JSON.stringify({ nachWarten: fr.nachWarten, imRaum: fr.imRaum }));
    pruef('Freies Training: 3 Schüsse, Ball kommt zurück', fr.ende.tr.schuesse === 3 && fr.ende.kontrolle && fr.ende.zustand === 'anlauf', JSON.stringify({ schuesse: fr.schuesse, zaehler: fr.ende.tr, info: fr.ende.info }));
    await zumMenue();
    const weg = await p.evaluate(() => ({ koerper: document.body.className, huetchen: window.__fps.Parcours.gruppe.visible, ring: window.__fps.Parcours.spielerRing.visible }));
    pruef('Freies Training: Aufräumen', !/frei/.test(weg.koerper) && !weg.huetchen && !weg.ring, JSON.stringify(weg));
  });

  // 5d) Spiel 5 gegen 5: Start über das Menü, Laufen, Pass, Schuss, komplettes Spiel bis zum Endstand, Aufräumen
  await abschnitt('5d) Spiel 5 gegen 5', async () => {
    await p.click('[data-m="spiel5"]'); await p.waitForTimeout(250); await p.click('[data-dauer="1"]'); await p.click('[data-los]');
    const sp = await p.evaluate(() => {
      const F = window.__fps, S = F.Spiel, M = F.Match, E = F.Eingabe, alt = E.lenkung, erg = {};
      S.pausiert = true; let i = 0; while (M.phase !== 'spiel' && i < 600) { S.schritt(1 / 120); i++; }
      erg.start = { zustand: S.zustand, spieler: M.ents.length, torhueter: M.gks.length, steuer: !!M.steuer, zweiTore: F.ball.zweiTore, penaltyFiguren: S.figL.objekt.visible || S.figT.objekt.visible };
      // Laufen: gesteuerter Spieler bewegt sich mit der Eingabe
      M.steuer = M.ents[3]; M.eingabeT = 0; const p0 = M.steuer.s.pos.clone();
      E.lenkung = () => ({ x: 1, y: 0, quelle: 'tasten' }); for (let k = 0; k < 90; k++) S.schritt(1 / 120); E.lenkung = alt;
      erg.lauf = +M.steuer.s.pos.distanceTo(p0).toFixed(2);
      // Pass mit Leertaste
      // Gegner können in dieser Teilprüfung den Ball nicht erobern (geprüft wird die Pass- und Schussmechanik, nicht der Zufall)
      const sperre = () => M.ents.forEach(x => { if (x.team === 'B') x.s.ballSperre = 3; });
      sperre(); const ich = M.steuer; M.gibBall(ich); for (let k = 0; k < 20; k++) S.schritt(1 / 120);
      erg.vorPass = { steuerIch: M.steuer === ich, kontrolle: ich.s.kontrolle, phase: M.phase, zustand: ich.s.zustand };
      // In den 20 Schritten kann ein Gegner den Ball erobert oder der Auto-Wechsel die Steuerung verlegt haben
      // Ein Pfiff (Foul irgendwo auf dem Feld) unterbricht: erst den Freischlag ausführen lassen, dann passen
      { let w = 0; while (M.phase !== 'spiel' && w < 1200) { S.schritt(1 / 120); w++; } sperre(); }
      M.steuer = ich; if (!ich.s.kontrolle) M.gibBall(ich);
      S.ereignis({ typ: 'finte' }); erg.passBewegung = M.besitzer && M.besitzer.s.zustand; const passZiel = M.passEmpfaenger; for (let k = 0; k < 40; k++) S.schritt(1 / 120); erg.pass = { besitzerNachPass: M.besitzer ? M.besitzer.team : null, empfaenger: !!passZiel && (M.passEmpfaenger === passZiel || M.besitzer === passZiel), steuerGewechselt: M.steuer !== ich };   // Ball unterwegs oder schon beim Empfänger
      // Schuss: Ball geben, Enter halten und loslassen
      let geschossen = null; const ob = M.beiSchuss.bind(M); M.beiSchuss = (s, info, team) => { geschossen = { team, kmh: Math.round(info.speed * 3.6) }; ob(s, info, team); };
      sperre(); M.gibBall(M.steuer); for (let k = 0; k < 20; k++) S.schritt(1 / 120); E.tasten.add('Enter'); for (let k = 0; k < 70; k++) S.schritt(1 / 120); E.tasten.delete('Enter'); for (let k = 0; k < 60; k++) S.schritt(1 / 120);
      M.beiSchuss = ob; erg.schuss = geschossen;
      // Rest des Spiels im Zeitraffer
      let n = 0, fehler = null; while (S.zustand === 'match' && n < 120 * 300) { try { S.schritt(1 / 120); } catch (e) { fehler = e.message; break; } n++; }
      erg.ende = { zustand: S.zustand, stand: M.stand, tore: M.tore.length, fehler, text: (document.querySelector('.parcoursErg') || {}).innerText || '' };
      S.pausiert = false; return erg;
    });
    pruef('Spiel 5 gegen 5: Start', sp.start.zustand === 'match' && sp.start.spieler === 10 && sp.start.torhueter === 2 && sp.start.steuer && sp.start.zweiTore && !sp.start.penaltyFiguren, JSON.stringify(sp.start));
    pruef('Spiel 5 gegen 5: Laufen, Pass, Schuss', sp.lauf > 0.8 && sp.passBewegung === 'schuss' && (sp.pass.empfaenger || sp.pass.besitzerNachPass === 'A') && sp.pass.steuerGewechselt && sp.schuss && sp.schuss.team === 'A', JSON.stringify({ lauf: sp.lauf, vorPass: sp.vorPass, schlag: sp.passBewegung, pass: sp.pass, schuss: sp.schuss }));
    pruef('Spiel 5 gegen 5: drei Drittel bis zum Endstand', sp.ende.zustand === 'ergebnis' && !sp.ende.fehler && /Endstand/.test(sp.ende.text) && /Revanche/.test(sp.ende.text) && (sp.ende.stand.A !== sp.ende.stand.B || /Penaltyschießen/.test(sp.ende.text)), JSON.stringify({ stand: sp.ende.stand, tore: sp.ende.tore, fehler: sp.ende.fehler }));
    await p.click('.parcoursErg [data-menue]'); await p.waitForTimeout(200);
    const weg = await p.evaluate(() => { const F = window.__fps; return { sichtbar: F.Match.sichtbar, zweiTore: F.ball.zweiTore, penalty: F.Spiel.figL.objekt.visible && F.Spiel.figT.objekt.visible, koerper: document.body.className }; });
    pruef('Spiel 5 gegen 5: Aufräumen', !weg.sichtbar && !weg.zweiTore && weg.penalty && !/match/.test(weg.koerper), JSON.stringify(weg));
  });

  // 5e) Laufstil: 25 s KI gegen KI, alle Feldspieler, jede Simulationsstufe (Füße, Knie, Rhythmus, Schräglage)
  await abschnitt('5e) Laufstil', async () => {
    const g = await p.evaluate(() => {
      const F = window.__fps, S = F.Spiel, M = F.Match, L = F.TeamDB.liste, V = F.THREE.Vector3, dt = 1 / 120;
      S.starteSpiel5(L[0], L[8], null); S.pausiert = true;
      const gleit = [], st = { n: 0, ik: 0, knie: 0, kreuz: 0, nan: 0, boden: 0, kurve: 0, innen: 0, sprintN: 0, sprintSchritte: 0, bremsP: 0, bremsN: 0, laufP: 0, laufN: 0 }, alt = new Map(), a = new V(), c = new V();
      for (let i = 0; i < 25 * 120 && S.zustand === 'match'; i++) {
        S.schritt(dt); if (M.phase !== 'spiel') { alt.clear(); continue; }
        for (const e of M.ents) {
          const s = e.s, fig = s.fig, J = fig.j, P = s.anim.letzte, o = alt.get(e) || {}; if (!P) continue;
          const wy = fig.wurzel.rotation.y, wc = Math.cos(wy), ws = Math.sin(wy), sp = s.speed, w = [];
          for (const [n, si] of [['L', 0], ['R', 1]]) {
            const pf = fig.planer.f[si], f = J['fuss' + n].getWorldPosition(new V()), kp = [-0.078, 0.03, 0.13].map(z => J['fuss' + n].localToWorld(new V(0, -0.08, z)));
            w.push(f); if (!isFinite(f.x + f.y + f.z)) st.nan++; if (f.y < 0.05) st.boden++;
            if (pf.ziel && f.distanceTo(pf.ziel) > 0.1) st.ik++;
            if (!pf.schwingt && o['s' + n] === false && o['k' + n] && pf.kt > 0.02) { const d = Math.min(...kp.map((q, j) => Math.hypot(q.x - o['k' + n][j].x, q.z - o['k' + n][j].z))); if (d < 0.2) gleit.push(d / dt); }
            if (pf.schwingt && o['s' + n] === false && s.zustand === 'lauf' && sp > 4.4) st.sprintSchritte++;
            o['k' + n] = kp; o['s' + n] = pf.schwingt;
            const h = J['huefte' + n].getWorldPosition(a), kn = J['knie' + n].getWorldPosition(new V()), m = c.copy(h).add(f).multiplyScalar(0.5);
            if ((kn.x - m.x) * ws + (kn.z - m.z) * wc < -0.01) st.knie++;
          }
          const dx = w[0].x - w[1].x, dz = w[0].z - w[1].z; if (dx * wc - dz * ws < -0.02) st.kreuz++;
          if (s.zustand === 'lauf') {
            if (sp > 4.4) st.sprintN++;
            if (Math.abs(s.neigS || 0) > 3) { st.kurve++; if (P.roll * s.neigS < 0) st.innen++; }
            if ((s.neigV || 0) < -4 && sp > 1.5) { st.bremsN++; st.bremsP += P.pitch; } else if (Math.abs(s.neigV || 0) < 1 && sp > 3) { st.laufN++; st.laufP += P.pitch; }
          }
          alt.set(e, o); st.n++;
        }
      }
      gleit.sort((x, y) => x - y);
      const r = { proben: st.n, gleitP99: +(gleit[Math.floor(gleit.length * 0.99)] || 0).toFixed(3), ikUeber10cm: st.ik, knieHinten: st.knie, beineGekreuzt: st.kreuz, nan: st.nan, unterBoden: st.boden,
        sprintSchritteProS: st.sprintN ? +(st.sprintSchritte / (st.sprintN / 120)).toFixed(2) : null, kurveInnen: st.kurve ? +(st.innen / st.kurve).toFixed(3) : null,
        vorlageBremsen: st.bremsN ? +(st.bremsP / st.bremsN).toFixed(3) : null, vorlageLauf: st.laufN ? +(st.laufP / st.laufN).toFixed(3) : null };
      S.pausiert = false; S.parcoursAufraeumen(); S.leerlauf(); F.UI.hauptmenue(); return r;
    });
    pruef('Laufstil: Füße bleiben stehen, Beine sauber', g.proben > 5000 && g.gleitP99 < 0.15 && g.ikUeber10cm === 0 && g.knieHinten === 0 && g.beineGekreuzt <= g.proben * 0.0004 &&   /* Grundrate gemessen ~0,01 % (Einzelbilder beim Umspringen) */ g.nan === 0 && g.unterBoden === 0, JSON.stringify({ proben: g.proben, gleitP99: g.gleitP99, ik: g.ikUeber10cm, knie: g.knieHinten, kreuz: g.beineGekreuzt, nan: g.nan, boden: g.unterBoden }));
    pruef('Laufstil: Rhythmus und Haltung', g.sprintSchritteProS > 3.4 && g.sprintSchritteProS < 4.6 && g.kurveInnen > 0.95 && g.vorlageBremsen < g.vorlageLauf - 0.1, JSON.stringify({ sprintSchritteProS: g.sprintSchritteProS, kurveInnen: g.kurveInnen, vorlageBremsen: g.vorlageBremsen, vorlageLauf: g.vorlageLauf }));
  });

  // 5f) Ballannahme: 180 s KI gegen KI – Blatt am Ball, weiches Abfedern, Passquote
  await abschnitt('5f) Ballannahme', async () => {
    const a = await p.evaluate(() => {
      const F = window.__fps, S = F.Spiel, M = F.Match, L = F.TeamDB.liste, ball = F.ball, dt = 1 / 120;
      const st = { passe: 0, ziel: 0, annahmen: 0, blatt: [], koerper: 0, ruck: [], fehler: null, erwartet: 0 };
      const np = new F.THREE.Vector3(), blattAbst = (e) => { const fe = e.s.fig.ferse, kd = e.s.fig.kelleDir, ab = kd.clone().multiplyScalar(0.28), t = Math.max(0, Math.min(1, ball.p.clone().sub(fe).dot(ab) / ab.lengthSq())); return np.copy(fe).addScaledVector(ab, t).distanceTo(ball.p); };
      const op = M.pass, og = M.gibBall; let beob = null, passZiel = null;
      M.pass = function (e, m) { st.passe++; passZiel = m; return op.call(this, e, m); };
      const osch = M.beiSchuss; M.beiSchuss = function (sch, info, team) { if (passZiel && passZiel.s === sch && sch.schuss && sch.schuss.direkt) { st.ziel++; passZiel = null; } return osch.call(this, sch, info, team); };   // Direktschuss = Pass ist angekommen
      M.gibBall = function (e) {
        if (!ball.kinematisch && ball.v.length() > 3 && M.phase === 'spiel') {
          const ausPass = passZiel === e && M.passEmpfaenger === e; passZiel = null;   // nur echte Pässe (keine Abwürfe, Abpraller, Blocks)
          if (ausPass) { st.ziel++; st.annahmen++; const d = blattAbst(e); st.blatt.push(d); if (d > 0.3) st.koerper++; if (e.s.annahmeW > 0.5) st.erwartet++; }
          const d = blattAbst(e);
          beob = d < 0.15 ? { e, n: 0, alt: ball.v.clone(), max: 0 } : null;
        }
        return og.call(this, e);
      };
      const zf = Math.random; let sz = 7; Math.random = () => { sz = (sz * 16807) % 2147483647; return sz / 2147483647; };   // fester Zufall: bei gleichem Code gleiche Spielszenen (einzeln zweimal ruckP90 303,7; vorher schwankte der Wert zufällig zwischen 586 und 774)
      S.starteSpiel5(L[0], L[8], null); S.pausiert = true;
      for (let i = 0; i < 180 * 120 && S.zustand === 'match'; i++) {
        try { S.schritt(dt); } catch (e) { st.fehler = e.message; break; }
        if (beob) { if (M.besitzer !== beob.e || beob.e.s.zustand !== 'lauf') { if (beob.n > 2) st.ruck.push(beob.max); beob = null; } else { beob.max = Math.max(beob.max, ball.v.clone().sub(beob.alt).length() / dt); beob.alt = ball.v.clone(); if (++beob.n >= 36) { st.ruck.push(beob.max); beob = null; } } }
      }
      M.pass = op; M.gibBall = og; M.beiSchuss = osch; Math.random = zf;
      const q = (x, z) => { const s = x.slice().sort((u, v) => u - v); return s.length ? +s[Math.min(s.length - 1, Math.floor(s.length * z))].toFixed(3) : null; };
      S.pausiert = false; S.parcoursAufraeumen(); S.leerlauf(); F.UI.hauptmenue();
      return { passe: st.passe, quote: +(st.ziel / Math.max(1, st.passe)).toFixed(3), annahmen: st.annahmen, erwartet: +(st.erwartet / Math.max(1, st.annahmen)).toFixed(3), blattP50: q(st.blatt, 0.5), koerperAnteil: +(st.koerper / Math.max(1, st.annahmen)).toFixed(3), ruckP50: q(st.ruck, 0.5), ruckP90: q(st.ruck, 0.9), ruckN: st.ruck.length, fehler: st.fehler };
    });
    pruef('Ballannahme: Blatt geht zum Ball, kaum Annahmen mit dem Körper', a.annahmen >= 30 && a.erwartet > 0.6 && a.blattP50 < 0.1 && a.koerperAnteil < 0.15 && !a.fehler, JSON.stringify({ annahmen: a.annahmen, erwartet: a.erwartet, blattP50: a.blattP50, koerperAnteil: a.koerperAnteil, fehler: a.fehler }));
    pruef('Ballannahme: Ball wird weich abgefedert, Pässe kommen an', a.ruckN >= 30 && a.ruckP50 < 260 && a.ruckP90 < 700 && a.quote > 0.5   /* mit torseitiger Deckung fängt die Abwehr mehr ab (gemessen 0,60–0,70) */, JSON.stringify({ passe: a.passe, quote: a.quote, ruckP50: a.ruckP50, ruckP90: a.ruckP90, ruckN: a.ruckN }));
  });

  // 5g) Schusstäuschung und Direktschuss als Mensch (Penalty-Training und Spiel 5 gegen 5)
  await abschnitt('5g) Schusstäuschung und Direktschuss', async () => {
    await p.click('[data-m="training"]'); await p.waitForTimeout(200); await p.click('[data-art="schiessen"]');
    await wf(() => window.__fps.Spiel.zustand === 'anlauf' && window.__fps.Spiel.menschSchiesst);
    const pen = await p.evaluate(() => {
      const F = window.__fps, S = F.Spiel, E = F.Eingabe, alt = E.lenkung, sch = () => S.schuetze, erg = { ablauf: [] };
      const merke = () => { const z = sch().zustand; if (erg.ablauf[erg.ablauf.length - 1] !== z) erg.ablauf.push(z); };
      S.pausiert = true; E.lenkung = () => ({ x: 0, y: 1, quelle: 'tasten' });
      for (let k = 0; k < 90; k++) S.schritt(1 / 120);
      E.lenkung = alt; E.tasten.add('Enter');
      for (let k = 0; k < 200 && !(sch().zustand === 'laden' && sch().power > 0.35); k++) { S.schritt(1 / 120); merke(); }
      erg.kraftVorher = +sch().power.toFixed(2); S.ereignis({ typ: 'finte' });
      for (let k = 0; k < 30; k++) { S.schritt(1 / 120); merke(); }
      erg.inTaeuschung = sch().zustand; erg.ballDabei = sch().kontrolle;
      for (let k = 0; k < 40; k++) { S.schritt(1 / 120); merke(); }
      erg.nachTaeuschung = sch().zustand; erg.kraftNach = +sch().power.toFixed(2);
      E.tasten.delete('Enter');
      for (let k = 0; k < 120 && !S.schussInfo; k++) { S.schritt(1 / 120); merke(); }
      erg.schuss = !!S.schussInfo; S.pausiert = false; return erg;
    });
    pruef('Schusstäuschung (Penalty): Ausholen, Täuschung, weiter halten, Schuss', pen.inTaeuschung === 'taeuschung' && pen.ballDabei && pen.nachTaeuschung === 'laden' && pen.kraftNach > 0 && pen.kraftNach < pen.kraftVorher + 0.3 && pen.schuss, JSON.stringify(pen));
    await p.evaluate(() => { const F = window.__fps; F.Spiel.leerlauf(); F.UI.hauptmenue(); });
    const m = await p.evaluate(() => {
      const F = window.__fps, S = F.Spiel, M = F.Match, E = F.Eingabe, L = F.TeamDB.liste, erg = {};
      S.starteSpiel5(L[0], L[8], 'A'); S.pausiert = true; let i = 0; while (M.phase !== 'spiel' && i < 900) { S.schritt(1 / 120); i++; }
      const R = M.steuer, P = M.ents.find(e => e.team === 'A' && e !== R), TX = F.Spiel.welt ? 0 : 0;
      const stelle = () => { M.ents.forEach(e => { if (e.team === 'B') { e.s.ballSperre = 5; e.s.pos.set(12, 0, e.i % 2 ? 8 : -8); e.s.vel.set(0, 0, 0); e.s.fig.planer.bereit = false; } }); };
      // Direktschuss: Mitspieler passt, Mensch hält den Schuss gedrückt
      stelle(); const tx = 18.5 - 7.5;
      R.s.pos.set(tx, 0, 1.6); R.s.vel.set(0, 0, 0); R.s.yaw = Math.PI / 2; R.s.fig.planer.bereit = false; R.s.setzeZustand('lauf');
      P.s.pos.set(tx - 2.5, 0, -4.2); P.s.vel.set(0, 0, 0); P.s.yaw = 0.3; P.s.fig.planer.bereit = false; P.s.setzeZustand('lauf');
      M.gibBall(P); for (let k = 0; k < 6; k++) S.schritt(1 / 120);
      let geschossen = null; const ob = M.beiSchuss.bind(M); M.beiSchuss = (s, info, team) => { if (!geschossen) geschossen = { team, direkt: !!(s.schuss && s.schuss.direkt), kmh: Math.round(info.speed * 3.6), wer: s === R.s }; ob(s, info, team); };
      M.pass(P, R); E.tasten.add('Enter'); const ablauf = [];
      for (let k = 0; k < 150 && !geschossen; k++) { S.schritt(1 / 120); const z = R.s.zustand + (R.s.direkt ? '*' : ''); if (ablauf[ablauf.length - 1] !== z) ablauf.push(z); }
      E.tasten.delete('Enter'); erg.direkt = { ablauf, geschossen };
      // Schusstäuschung im Spiel: Ball am Schläger, ausholen, Leertaste, weiter halten, abziehen
      for (let k = 0; k < 40; k++) S.schritt(1 / 120);
      stelle(); M.steuer = R; R.s.pos.set(tx, 0, 0.8); R.s.vel.set(0, 0, 0); R.s.setzeZustand('lauf'); R.s.fig.planer.bereit = false; M.gibBall(R); geschossen = null;
      for (let k = 0; k < 10; k++) S.schritt(1 / 120);
      E.tasten.add('Enter'); const ab2 = [];
      for (let k = 0; k < 150 && !(R.s.zustand === 'laden' && R.s.power > 0.35); k++) S.schritt(1 / 120);
      S.ereignis({ typ: 'finte' });
      for (let k = 0; k < 140 && !geschossen; k++) { S.schritt(1 / 120); if (ab2[ab2.length - 1] !== R.s.zustand) ab2.push(R.s.zustand); if (k === 70) E.tasten.delete('Enter'); }
      E.tasten.delete('Enter'); M.beiSchuss = ob; erg.taeuschung = { ablauf: ab2, geschossen, taeuschungen: M.statistik.taeuschungen };
      S.pausiert = false; S.parcoursAufraeumen(); S.leerlauf(); F.UI.hauptmenue(); return erg;
    });
    pruef('Direktschuss (Spiel 5 gegen 5): Ausholen ohne Ball, Schlag trifft den Pass', m.direkt.ablauf.includes('laden*') && m.direkt.ablauf.includes('schuss*') && m.direkt.geschossen && m.direkt.geschossen.direkt && m.direkt.geschossen.wer, JSON.stringify(m.direkt));
    pruef('Schusstäuschung (Spiel 5 gegen 5): Leertaste beim Ausholen, danach Schuss', m.taeuschung.ablauf.includes('taeuschung') && m.taeuschung.geschossen && m.taeuschung.geschossen.wer && m.taeuschung.taeuschungen >= 1, JSON.stringify(m.taeuschung));
  });

  // 5h) Mimik und Statur: Ausdrücke folgen dem Spielgeschehen, Maske deckt nur das Gesicht, jeder Spieler hat seine Statur
  await abschnitt('5h) Mimik und Statur', async () => {
    const mm = await p.evaluate(() => {
      const F = window.__fps, S = F.Spiel, M = F.Match, L = F.TeamDB.liste, erg = {};
      S.starteSpiel5(L[0], L[8], null); S.pausiert = true; let i = 0; while (M.phase !== 'spiel' && i < 900) { S.schritt(1 / 120); i++; }
      const e = M.ents.find(x => x.team === 'A'), s = e.s, f = s.fig, lauf = (n) => { for (let k = 0; k < n; k++) S.schritt(1 / 120); };
      const zustand = () => ({ name: f.mimikName, deck: +f.mats.mimik.opacity.toFixed(2), sichtbar: f.mimikMesh.visible });
      erg.neutral = zustand();
      s.mimikEreignis = { name: 'freude', t: 1 }; lauf(90); erg.freude = zustand();
      s.mimikEreignis = { name: 'frust', t: 1 }; lauf(90); erg.frust = zustand();
      // Mensch hält den Schuss: Spieler bleibt im Ausholen. Pfiffe oder Ballverlust abwarten und bis zu dreimal neu ansetzen; gewertet wird das Ausholen, sobald es eintritt
      s.mimikEreignis = null; erg.anstrengung = null;
      for (let versuch = 0; versuch < 3 && !(erg.anstrengung && erg.anstrengung.sichtbar && erg.anstrengung.zustand === 'laden' && erg.anstrengung.deck > 0.8); versuch++) {
        let w = 0; while (M.phase !== 'spiel' && w < 1200) { S.schritt(1 / 120); w++; }
        M.steuer = e; M.eingabeT = 0; M.ents.forEach(x => { if (x.team === 'B') x.s.ballSperre = 3; }); M.gibBall(e); F.Eingabe.tasten.add('Enter');
        for (let k = 0; k < 90; k++) { S.schritt(1 / 120); if (k > 45 && s.zustand === 'laden') { const z = zustand(); if (z.sichtbar && z.deck > 0.8) { erg.anstrengung = { ...z, zustand: s.zustand, versuch }; break; } } }
        if (!erg.anstrengung || erg.anstrengung.zustand !== 'laden') erg.anstrengung = { ...zustand(), zustand: s.zustand, versuch };
        F.Eingabe.tasten.delete('Enter');
      }
      const g = f.mimikMesh.geometry, uv = g.getAttribute('uv'), ix = g.getIndex(); let uvOk = true; for (let k = 0; k < ix.count; k++) { const u = uv.getX(ix.getX(k)), v = uv.getY(ix.getX(k)); if (u < 0 || u > 1 || v < 0 || v > 1) { uvOk = false; break; } }
      erg.maske = { dreiecke: ix.count / 3, uvOk };
      const st = M.ents.map(x => x.s.fig.statur), morph = M.ents.every(x => x.s.fig.koerperMeshes.some(me => me.morphTargetInfluences && me.morphTargetInfluences[0] === x.s.fig.statur));
      erg.statur = { min: +Math.min(...st).toFixed(2), max: +Math.max(...st).toFixed(2), verschieden: new Set(st.map(v => v.toFixed(2))).size, morph };
      // Kleidung: über 4 Teams (40 Spieler) muss jedes Merkmal vorkommen und das sichtbare Material zum Aussehen passen
      let stimmt = true; const z = { unterzieher: 0, tights: 0, brille: 0, n: 0 };
      for (const [a, b] of [[0, 8], [1, 3]]) { if (a) { S.starteSpiel5(L[a], L[b], null); S.schritt(1 / 120); }
        for (const e of M.ents) { const f = e.s.fig, A = f.aussehen; z.n++; if (A.unterzieher) z.unterzieher++; if (A.tights) z.tights++; if (A.brille) z.brille++;
          if ((f.armMesh.material === f.mats.unterzieher) !== !!A.unterzieher || (f.beinMesh.material === f.mats.tights) !== !!A.tights || f.brille.visible !== !!A.brille) stimmt = false; } }
      erg.kleidung = { ...z, stimmt };
      S.pausiert = false; S.parcoursAufraeumen(); S.leerlauf(); F.UI.hauptmenue(); return erg;
    });
    pruef('Mimik: Freude, Frust und Anstrengung werden eingeblendet', !mm.neutral.sichtbar && mm.freude.name === 'freude' && mm.freude.deck > 0.9 && mm.frust.name === 'frust' && mm.frust.deck > 0.9 && mm.anstrengung.name === 'anstrengung' && mm.anstrengung.deck > 0.7, JSON.stringify({ neutral: mm.neutral, freude: mm.freude, frust: mm.frust, anstrengung: mm.anstrengung }));
    pruef('Mimik-Maske und Statur', mm.maske.dreiecke > 200 && mm.maske.uvOk && mm.statur.morph && mm.statur.verschieden >= 6 && mm.statur.min >= -0.45 && mm.statur.max <= 1 && mm.statur.max - mm.statur.min > 0.4, JSON.stringify({ maske: mm.maske, statur: mm.statur }));
    pruef('Kleidung: Unterzieher, Tights und Brille passend zum Aussehen', mm.kleidung.stimmt && mm.kleidung.unterzieher > 0 && mm.kleidung.tights > 0 && mm.kleidung.brille > 0 && mm.kleidung.unterzieher < mm.kleidung.n, JSON.stringify(mm.kleidung));
  });

  // 5i) Zweikampf: Stocherstoß statt Teleport, Abschirmen, Körperkontakt (180 s KI gegen KI)
  await abschnitt('5i) Zweikampf', async () => {
    const z = await p.evaluate(() => {
      const F = window.__fps, S = F.Spiel, M = F.Match, L = F.TeamDB.liste, ball = F.ball, V = F.THREE.Vector3, st = { fehler: null, ruck: [], ueberlapp: 0, proben: 0, frei: 0, stoss: 0, schutz: 0, besitzT: 0 };
      const os = M.stochern; M.stochern = function (e, B) { const f0 = M.fouls.A + M.fouls.B; os.call(this, e, B); if (M.fouls.A + M.fouls.B > f0) { st.gepfiffen = (st.gepfiffen || 0) + 1; return; } st.stoss++; if (M.besitzer === null && !ball.kinematisch && ball.v.length() > 1.5) st.frei++; };   // gepfiffener Stockschlag (Freischlag, Vorteil oder Penalty) zählt nicht als Stoß
      S.starteSpiel5(L[1], L[3], null); S.pausiert = true; let letzt = null, wer = null, n = 0, max = 0, alt = ball.v.clone();
      for (let i = 0; i < 180 * 120 && S.zustand === 'match'; i++) {
        try { S.schritt(1 / 120); } catch (e) { st.fehler = e.message; break; }
        const b = M.besitzer, dv = ball.v.clone().sub(alt).length() * 120; alt = ball.v.clone();
        if (b && letzt && b.team !== letzt.team) { wer = b; n = 1; max = 0; } if (b) letzt = b;
        if (wer) { if (M.besitzer !== wer || wer.s.zustand !== 'lauf') { if (n > 3) st.ruck.push(max); wer = null; } else { if (n > 1) max = Math.max(max, dv); if (++n > 12) { st.ruck.push(max); wer = null; } } }   // Übernahmebild auslassen: dort kann noch der Schlag des Passgebers liegen
        if (b) { st.besitzT++; if (b.s.schutzW > 0.4) st.schutz++; }
        if (M.phase === 'spiel' && i % 6 === 0) { const E = M.ents; for (let x = 0; x < E.length; x++) for (let y = x + 1; y < E.length; y++) { st.proben++; if (M.welt(E[x], new V()).distanceTo(M.welt(E[y], new V())) < 0.5) st.ueberlapp++; } }
      }
      // Fester Ablauf: Verteidiger direkt am Ballführer, stochert mit Ausfallschritt – mindestens ein Stoß ist sicher
      if (S.zustand === 'match' && M.phase === 'spiel') {
        const T = M.ents.find(e => e.team === 'A'), D = M.ents.find(e => e.team === 'B'); M.gibBall(T);
        for (let k = 0; k < 360 && M.besitzer === T; k++) { T.s.pos.set(0, 0, 0); T.s.vel.set(0, 0, 0); T.s.yaw = Math.PI / 2; D.s.pos.set(-0.75, 0, -0.2); D.s.vel.set(0, 0, 0); D.lunge = 0.45; D.s.ballSperre = 0; S.schritt(1 / 120); }
      }
      M.stochern = os; st.ruck.sort((x, y) => x - y);
      const r = { stoesse: st.stoss, freiNachStoss: st.frei, gepfiffen: st.gepfiffen || 0, kontakte: M.statistik.kontakte, stolpern: M.statistik.stolpern, schutzAnteil: +(st.schutz / Math.max(1, st.besitzT)).toFixed(3), ueberlapp: st.ueberlapp, ruckP50: Math.round(st.ruck[Math.floor(st.ruck.length / 2)] || 0), ruckN: st.ruck.length, fehler: st.fehler };
      S.pausiert = false; S.parcoursAufraeumen(); S.leerlauf(); F.UI.hauptmenue(); return r;
    });
    pruef('Zweikampf: Stocherstoß macht den Ball frei, weicher Ballgewinn', z.stoesse >= 1 && z.freiNachStoss === z.stoesse && z.ruckN >= 10 && z.ruckP50 < 300 && !z.fehler, JSON.stringify(z));
    pruef('Zweikampf: Abschirmen, Körperkontakt, Straucheln selten, keine Überlappung', z.schutzAnteil > 0.05 && z.kontakte >= 10 && z.stolpern <= 30 && z.ueberlapp === 0, JSON.stringify({ schutzAnteil: z.schutzAnteil, kontakte: z.kontakte, stolpern: z.stolpern, ueberlapp: z.ueberlapp }));
  });

  // 5j) KI-Taktik: Freilaufen (freie Passlinien), Doppelpass, torseitige Manndeckung (180 s KI gegen KI)
  await abschnitt('5j) KI-Taktik', async () => {
    const k = await p.evaluate(() => {
      const F = window.__fps, S = F.Spiel, M = F.Match, L = F.TeamDB.liste, ball = F.ball, V = F.THREE.Vector3, st = { passe: 0, an: 0, zu: 0, angeboten: 0, deckProben: 0, torseitig: 0, nah: 0, fehler: null };
      // Deckungsprobe: Verteidiger (ohne Presser) – nächster Angreifer unter 3 m, torseitig (eigenes Tor im eigenen System bei −x)
      const deckProbe = (z) => { const team = M.besitzer.team === 'A' ? 'B' : 'A'; for (const v of M.ents) { if (v.team !== team || v === M.naechst[team]) continue; const w = M.inSicht(v, M.welt(v, new V()), new V()); let best = null, bd = 99;
        for (const o of M.ents) if (o.team !== team && o !== M.besitzer) { const q = M.inSicht(v, M.welt(o, new V()), new V()), d = Math.hypot(q.x - w.x, q.z - w.z); if (d < bd) { bd = d; best = q; } }
        z.deckProben++; if (bd < 3) z.nah++; if (best && w.x < best.x + 0.3) z.torseitig++; } };
      let pz = null; const op = M.pass, og = M.gibBall;
      M.pass = function (e, m) { st.passe++; pz = m; const q = M.welt(m, new V()), pa = M.welt(e, new V()), d = q.clone().sub(pa);
        for (const o of M.ents) if (o.team !== e.team) { const w = M.welt(o, new V()), t = Math.max(0, Math.min(1, w.clone().sub(pa).dot(d) / d.lengthSq())); if (t > 0.1 && t < 0.95 && pa.clone().addScaledVector(d, t).distanceTo(w) < 0.9) { st.zu++; break; } }
        const r = op.call(this, e, m); if (e.doppel) st.angeboten++; return r; };
      M.gibBall = function (e) { if (pz && !ball.kinematisch) { if (e === pz) st.an++; pz = null; } return og.call(this, e); };
      S.starteSpiel5(L[2], L[5], null); S.pausiert = true;
      for (let i = 0; i < 180 * 120 && S.zustand === 'match'; i++) {
        try { S.schritt(1 / 120); } catch (e) { st.fehler = e.message; break; }
        if (i % 30 === 0 && M.phase === 'spiel' && M.besitzer) deckProbe(st);
      }
      M.pass = op; M.gibBall = og;
      // Vergleich: gleiche Messung 120 s ohne Manndeckung (Formation)
      const od = M.deckung, ohne = { deckProben: 0, nah: 0, torseitig: 0 }; M.deckung = () => null; S.starteSpiel5(L[0], L[8], null); S.pausiert = true;
      for (let i = 0; i < 120 * 120 && S.zustand === 'match'; i++) { S.schritt(1 / 120); if (i % 30 === 0 && M.phase === 'spiel' && M.besitzer) deckProbe(ohne); }
      M.deckung = od;
      const r = { ohneNah: +(ohne.nah / Math.max(1, ohne.deckProben)).toFixed(3), passe: st.passe, quote: +(st.an / Math.max(1, st.passe)).toFixed(3), linieZu: +(st.zu / Math.max(1, st.passe)).toFixed(3), doppelAngeboten: st.angeboten, doppelGespielt: M.statistik.doppelpass, deckungNah: +(st.nah / Math.max(1, st.deckProben)).toFixed(3), deckungTorseitig: +(st.torseitig / Math.max(1, st.deckProben)).toFixed(3), fehler: st.fehler };
      S.pausiert = false; S.parcoursAufraeumen(); S.leerlauf(); F.UI.hauptmenue(); return r;
    });
    pruef('KI-Taktik: Freilaufen mit freien Passlinien, Doppelpass wird angeboten', k.passe >= 40 && k.quote > 0.45 && /* torseitige Deckung fängt mehr ab (gemessen 0,54–0,80) */ k.linieZu < 0.08 && k.doppelAngeboten >= 3 && !k.fehler, JSON.stringify(k));
    pruef('KI-Taktik: Manndeckung deutlich enger als Formation und überwiegend torseitig', k.deckungNah > k.ohneNah + 0.25 && k.deckungTorseitig > 0.6, JSON.stringify({ mitDeckungNah: k.deckungNah, ohneDeckungNah: k.ohneNah, torseitig: k.deckungTorseitig }));
  });

  // 5k) Regeln: Foul → Freischlag (3 m Abstand, Nehmer spielt), 2-Minuten-Strafe (Unterzahl, Anzeige, Ende durch Zeit und durch Gegentor)
  await abschnitt('5k) Regeln und Strafen', async () => {
    const rg = await p.evaluate(() => {
      const F = window.__fps, S = F.Spiel, M = F.Match, L = F.TeamDB.liste, V = F.THREE.Vector3, erg = {};
      S.starteSpiel5(L[0], L[8], null); S.pausiert = true; let i = 0; while (M.phase !== 'spiel' && i < 900) { S.schritt(1 / 120); i++; }
      const A = M.ents.find(e => e.team === 'A'), B = M.ents.find(e => e.team === 'B');
      // Foul von B an A → Freischlag A
      for (const e of M.ents) e.s.kontrolle = false; M.besitzer = null; F.ball.kinematisch = false;   // kein Ballbesitz → kein Vorteil, sondern Freischlag
      M.foul(B, A, 'stock', new V(2, 0, 1), false); erg.phase = M.phase; erg.team = M.fs && M.fs.team;
      let minAbst = 99; for (let k = 0; k < 600 && M.phase === 'freischlag'; k++) { S.schritt(1 / 120); if (M.phase === 'freischlag' && M.phaseT > 1.25) for (const e of M.ents) if (e.team === 'B') minAbst = Math.min(minAbst, M.welt(e, new V()).distanceTo(new V(M.fs.ort.x, 0, M.fs.ort.z))); }
      erg.danach = M.phase; erg.besitzer = M.besitzer && M.besitzer.team; erg.minAbstand = +minAbst.toFixed(2);
      // Freischlag am Torraum: Ort wird 3,5 m herausgeschoben
      for (const e of M.ents) e.s.kontrolle = false; M.besitzer = null; F.ball.kinematisch = false;
      M.foul(B, A, 'stock', new V(15.5, 0, 0.5), false); erg.ortX = M.fs && +M.fs.ort.x.toFixed(2); erg.ortZ = M.fs && +M.fs.ort.z.toFixed(2); for (let k = 0; k < 900 && M.phase === 'freischlag'; k++) S.schritt(1 / 120);
      // Strafe: Unterzahl und Anzeige
      const vorher = M.ents.filter(e => e.team === 'B').length; M.strafe(B, 'stoss'); M.hudStand(true);
      erg.unterzahl = [vorher, M.ents.filter(e => e.team === 'B').length]; erg.anzeige = /⏱/.test(document.getElementById('hudInfo') ? document.getElementById('hudInfo').innerHTML : document.body.innerHTML);
      const dauer = M.strafen[0] && M.strafen[0].dauer;
      // Strafzeit läuft nur im laufenden Spiel; Unterbrechungen verlängern die Wartezeit (höchstens + 30 s)
      for (let k = 0; k < (dauer + 30) * 120 && M.strafen.some(x => x.e === B); k++) S.schritt(1 / 120);
      erg.nachZeit = { strafeVorbei: !M.strafen.some(x => x.e === B), zurueck: M.ents.includes(B), sichtbar: B.s.fig.objekt.visible };
      // Gegentor beendet sofort eine Strafe des Teams, das das Tor kassiert
      const C = M.ents.find(e => e.team === 'B'); M.strafen = M.strafen.filter(x => x.team !== 'B'); M.ents = M.ents.filter(e => e.team !== 'B' || M.alle.includes(e)); M.strafe(C, 'stock');
      const vorTor = M.ents.filter(e => e.team === 'B').length; M.tor('A'); erg.nachTor = { zurueck: M.ents.includes(C), feldVorher: vorTor, feld: M.ents.filter(e => e.team === 'B').length };
      S.pausiert = false; S.parcoursAufraeumen(); S.leerlauf(); F.UI.hauptmenue(); return erg;
    });
    pruef('Regeln: Foul führt zum Freischlag, Gegner 3 m entfernt, gefoultes Team spielt', rg.phase === 'freischlag' && rg.team === 'A' && rg.danach === 'spiel' && rg.besitzer === 'A' && rg.minAbstand >= 2.99 && Math.abs(Math.hypot(Math.max(0, Math.abs(rg.ortZ) - 1.25), Math.max(0, 15.5 - rg.ortX)) - 3.5) < 0.05,   /* IFF 506: 3,5 m vom Torhüterraum */ JSON.stringify(rg));
    pruef('Regeln: 2-Minuten-Strafe mit Unterzahl, endet nach Zeit und durch Gegentor', rg.unterzahl[0] === 5 && rg.unterzahl[1] === 4 && rg.anzeige && rg.nachZeit.strafeVorbei && rg.nachZeit.zurueck && rg.nachZeit.sichtbar && rg.nachTor.zurueck && rg.nachTor.feld === rg.nachTor.feldVorher + 1, JSON.stringify({ unterzahl: rg.unterzahl, anzeige: rg.anzeige, nachZeit: rg.nachZeit, nachTor: rg.nachTor }));
  });

  // 5l) Linien und Ermüdung: 180 s KI gegen KI – Wechsel beider Teams, Spielerzahl, Plätze, Bank hinter der Bande, Eiszeit beider Reihen
  await abschnitt('5l) Linien und Ermüdung', async () => {
    const li = await p.evaluate(() => {
      const F = window.__fps, S = F.Spiel, M = F.Match, L = F.TeamDB.liste, g = { fehler: null, zahlFalsch: 0, doppelt: 0, bankImFeld: 0, unsichtbar: 0, proben: 0, eMin: 1, eMax: 0 };
      S.starteSpiel5(L[4], L[6], null); S.pausiert = true;
      for (let i = 0; i < 180 * 120 && S.zustand === 'match'; i++) {
        try { S.schritt(1 / 120); } catch (e) { g.fehler = e.message; break; }
        if (i % 30 === 0) { g.proben++;
          for (const t of ['A', 'B']) { const ist = M.ents.filter(e => e.team === t); if (ist.length !== 5 - M.strafen.filter(x => x.team === t).length) g.zahlFalsch++; if (new Set(ist.map(e => e.i)).size !== ist.length) g.doppelt++; }
          for (const e of M.alle) { if (!e.s.fig.objekt.visible) g.unsichtbar++; if (!M.ents.includes(e) && Math.abs(e.s.fig.wurzel.position.z) < 10.2) g.bankImFeld++; g.eMin = Math.min(g.eMin, e.s.energie); g.eMax = Math.max(g.eMax, e.s.energie); } }
      }
      const eis = (r) => M.alle.filter(e => e.reihe === r).reduce((s, e) => s + e.eis, 0);
      const r = { ...g, wechselA: M.linie.A.anzahl, wechselB: M.linie.B.anzahl, eisReihe1: Math.round(eis(1)), eisReihe2: Math.round(eis(2)), eMin: +g.eMin.toFixed(2), eMax: +g.eMax.toFixed(2) };
      S.pausiert = false; S.parcoursAufraeumen(); S.leerlauf(); F.UI.hauptmenue(); return r;
    });
    pruef('Linien: beide Teams wechseln, beide Reihen spielen', li.wechselA >= 2 && li.wechselB >= 2 && li.eisReihe2 > li.eisReihe1 * 0.4 && !li.fehler, JSON.stringify({ wechselA: li.wechselA, wechselB: li.wechselB, eisReihe1: li.eisReihe1, eisReihe2: li.eisReihe2, fehler: li.fehler }));
    pruef('Linien: Spielerzahl, Plätze, Bank hinter der Bande, Energie im Rahmen', li.zahlFalsch === 0 && li.doppelt === 0 && li.bankImFeld === 0 && li.unsichtbar === 0 && li.eMin >= 0.15 && li.eMax <= 1, JSON.stringify({ zahlFalsch: li.zahlFalsch, doppelt: li.doppelt, bankImFeld: li.bankImFeld, unsichtbar: li.unsichtbar, eMin: li.eMin, eMax: li.eMax, proben: li.proben }));
  });

  // 5m) Saison: Spielplan (jeder gegen jeden, Rückrunde), Wertung 3/2/1/0, eigenes Spiel wird eingetragen, Speichern und Laden, Meister
  await abschnitt('5m) Saison', async () => {
    const sa = await p.evaluate(() => {
      const F = window.__fps, Sa = F.Saison, S = F.Spiel, M = F.Match, L = F.TeamDB.liste, ids = L.slice(0, 5).map(x => x.id), erg = {};
      Sa.neu(ids, ids[0], true);
      const sp = Sa.d.spiele, paare = new Map(); for (const x of sp) { const k = [x.heim, x.gast].sort().join('-'); paare.set(k, (paare.get(k) || 0) + 1); }
      erg.plan = { spiele: sp.length, runden: Sa.d.runden, jedesPaarZweimal: [...paare.values()].every(v => v === 2) && paare.size === 10, heimGetauscht: [...paare.keys()].every(k => { const [a, b] = k.split('-'); return sp.some(x => x.heim === a && x.gast === b) && sp.some(x => x.heim === b && x.gast === a); }), keinDoppelProRunde: [...Array(Sa.d.runden)].every((_, r) => { const t = sp.filter(x => x.runde === r + 1).flatMap(x => [x.heim, x.gast]); return new Set(t).size === t.length; }) };
      // Wertung: Sieg, Sieg nach Penaltyschießen
      const s0 = sp[0], s1 = sp[1];
      Sa.eintragen(s0.id, { th: 4, tg: 2, so: null, torschuetzen: [{ team: s0.heim, name: 'Testschütze' }, { team: s0.heim, name: 'Testschütze' }] });
      Sa.eintragen(s1.id, { th: 3, tg: 3, so: 'gast', torschuetzen: [] });
      const tb = Object.fromEntries(Sa.tabelle().map(z => [z.id, z]));
      erg.wertung = { sieger: tb[s0.heim].pkt, verlierer: tb[s0.gast].pkt, soSieger: tb[s1.gast].pkt, soVerlierer: tb[s1.heim].pkt, torjaeger: Sa.torjaeger()[0] && Sa.torjaeger()[0].tore };
      // eigenes Spiel: Saisonspiel starten, Ergebnis über das Spielende eintragen
      const meins = Sa.naechstesSpiel(); const n0 = sp.filter(x => x.erg).length;
      S.starteSpiel5(F.TeamDB.hole(meins.heim), F.TeamDB.hole(meins.gast), null, meins); M.stand = { A: 2, B: 1 }; M.tore = [{ team: 'A', name: 'X', zeit: '0:10', drittel: 1 }, { team: 'A', name: 'X', zeit: '0:20', drittel: 1 }, { team: 'B', name: 'Y', zeit: '0:30', drittel: 1 }]; M.phase = 'ende'; S.spiel5Ende();
      erg.eigenes = { eingetragen: sp.filter(x => x.erg).length === n0 + 1 && !!Sa.d.spiele.find(x => x.id === meins.id).erg, ergebnis: Sa.d.spiele.find(x => x.id === meins.id).erg, weiterKnopf: !!document.querySelector('[data-saison]') };
      // Speichern und Laden
      const kopie = JSON.stringify(Sa.d.spiele.map(x => x.erg)); Sa.d = null; Sa.laden(); erg.geladen = !!Sa.d && JSON.stringify(Sa.d.spiele.map(x => x.erg)) === kopie;
      // Rest simulieren: Meister = Tabellenerster, Punkte gesamt = 3 je Spiel
      let s; while ((s = Sa.naechstesSpiel())) Sa.eintragen(s.id, Sa.simuliere(s.heim, s.gast));
      const t2 = Sa.tabelle(); erg.ende = { meister: Sa.d.meister === t2[0].id, punkte: t2.reduce((a, z) => a + z.pkt, 0) === sp.length * 3, spiele: t2.reduce((a, z) => a + z.sp, 0) === sp.length * 2 };
      Sa.verwerfen(); S.leerlauf(); F.UI.hauptmenue(); return erg;
    });
    pruef('Saison: Spielplan jeder gegen jeden mit Rückrunde', sa.plan.spiele === 20 && sa.plan.runden === 10 && sa.plan.jedesPaarZweimal && sa.plan.heimGetauscht && sa.plan.keinDoppelProRunde, JSON.stringify(sa.plan));
    pruef('Saison: Wertung, eigenes Spiel, Speichern und Laden, Meister', sa.wertung.sieger === 3 && sa.wertung.verlierer === 0 && sa.wertung.soSieger === 2 && sa.wertung.soVerlierer === 1 && sa.wertung.torjaeger === 2 && sa.eigenes.eingetragen && sa.eigenes.ergebnis.th === 2 && sa.eigenes.ergebnis.tg === 1 && sa.eigenes.weiterKnopf && sa.geladen && sa.ende.meister && sa.ende.punkte && sa.ende.spiele, JSON.stringify({ wertung: sa.wertung, eigenes: sa.eigenes, geladen: sa.geladen, ende: sa.ende }));
  });

  // 5n) Vorteil, verzögerte Strafe, Penalty bei Torchance, Penaltyschießen nach unentschiedenem Saisonspiel
  await abschnitt('5n) Vorteil und Penalty', async () => {
    const vp = await p.evaluate(() => {
      const F = window.__fps, S = F.Spiel, M = F.Match, L = F.TeamDB.liste, V = F.THREE.Vector3, erg = {};
      S.starteSpiel5(L[0], L[8], null); S.pausiert = true; let i = 0; while (M.phase !== 'spiel' && i < 900) { S.schritt(1 / 120); i++; }
      const A = M.ents.find(e => e.team === 'A'), B = M.ents.find(e => e.team === 'B'), sperre = () => M.ents.forEach(e => { if (e.team === 'B') e.s.ballSperre = 3; });
      // 1) Vorteil gespielt, schwere Strafe wird verzögert und bei der nächsten Unterbrechung ausgesprochen
      M.setze(A, -6, 0); M.gibBall(A); sperre(); M.foul(B, A, 'stoss', new V(-6, 0, 0), true);
      erg.vorteil = { aktiv: !!M.vorteil, phase: M.phase };
      for (let k = 0; k < 330; k++) { sperre(); if (M.besitzer !== A) { M.gibBall(A); } S.schritt(1 / 120); }
      erg.verzoegert = { liste: M.verzoegert.length, anzeige: /⚑/.test(document.getElementById('hudInfo').innerHTML), feldB: M.ents.filter(e => e.team === 'B').length };
      M.freischlag('A', new V(-6, 0, 0)); erg.nachUnterbrechung = { strafen: M.strafen.filter(x => x.e === B).length, feldB: M.ents.filter(e => e.team === 'B').length };
      for (let k = 0; k < 900 && M.phase === 'freischlag'; k++) S.schritt(1 / 120);
      // 2) Vorteil verloren: Gegner bekommt den Ball → Freischlag für das gefoulte Team
      const A2 = M.ents.find(e => e.team === 'A'), B2 = M.ents.find(e => e.team === 'B'); M.setze(A2, -4, 2); M.gibBall(A2); M.foul(B2, A2, 'stoss', new V(-4, 0, 2), false);
      const hatteVorteil = !!M.vorteil; M.gibBall(B2); S.schritt(1 / 120); erg.verloren = { hatteVorteil, phase: M.phase, team: M.fs && M.fs.team };
      for (let k = 0; k < 900 && M.phase === 'freischlag'; k++) S.schritt(1 / 120);
      // 3) Penalty bei klarer Torchance: Ballführer nah am Tor, keine weiteren Verteidiger dazwischen
      const A3 = M.ents.find(e => e.team === 'A'), B3 = M.ents.find(e => e.team === 'B'); M.ents.forEach(e => { if (e.team === 'B' && e !== B3) M.setze(e, 8, 0); });
      M.setze(A3, 9.5, 0.5); M.gibBall(A3); M.foul(B3, A3, 'stock', new V(9.5, 0, 0.5), false);
      erg.penalty = { phase: M.phase, schuetze: M.pen && M.pen.e === A3, andereAnBande: M.ents.filter(e => e !== A3).every(e => Math.abs(M.welt(e, new V()).z) > 8) };
      let pT = 0, gkVor = 0; const GK = M.gks.find(g => g.team !== A3.team).T; while (M.phase === 'penalty' && pT < 15) { S.schritt(1 / 120); pT += 1 / 120; gkVor = Math.max(gkVor, 16.5 - Math.abs(GK.pos.x)); }   // Torhüter kommt heraus
      erg.penaltyEnde = { phase: M.phase, dauer: +pT.toFixed(1), eintrag: M.penalties.length, gkVor: +gkVor.toFixed(2) };
      S.pausiert = false; S.parcoursAufraeumen(); S.leerlauf();
      // 4) Saison: Unentschieden → Penaltyschießen spielen (KI gegen KI), erst dann eingetragen
      const Sa = F.Saison, ids = L.slice(0, 4).map(x => x.id); Sa.neu(ids, ids[0], false); const sp = Sa.naechstesSpiel();
      S.starteSpiel5(F.TeamDB.hole(sp.heim), F.TeamDB.hole(sp.gast), null, sp); M.stand = { A: 2, B: 2 }; M.tore = []; M.phase = 'ende'; S.spiel5Ende();
      erg.saisonOffen = { offen: !!Sa.d.offen, nichtEingetragen: !Sa.d.spiele.find(x => x.id === sp.id).erg, knopf: !!document.querySelector('[data-so-spielen]') };
      document.querySelector('[data-so-spielen]').click(); S.pausiert = true; let n = 0; while (S.zustand !== 'ergebnis' && n < 120 * 400) { S.schritt(1 / 120); n++; } S.pausiert = false;
      const e2 = Sa.d.spiele.find(x => x.id === sp.id).erg; erg.saisonSO = { zustand: S.zustand, erg: e2, offen: !!Sa.d.offen, weiter: !!document.querySelector('[data-weiter]'), punkte: Sa.tabelle().reduce((a, z) => a + z.pkt, 0) };
      Sa.verwerfen(); S.leerlauf(); F.UI.hauptmenue(); return erg;
    });
    pruef('Vorteil: weiterspielen, verzögerte Strafe bei der Unterbrechung, sonst Freischlag', vp.vorteil.aktiv && vp.vorteil.phase === 'spiel' && vp.verzoegert.liste === 1 && vp.verzoegert.anzeige && vp.verzoegert.feldB === 5 && vp.nachUnterbrechung.strafen === 1 && vp.nachUnterbrechung.feldB === 4 && vp.verloren.hatteVorteil && vp.verloren.phase === 'freischlag' && vp.verloren.team === 'A', JSON.stringify({ vorteil: vp.vorteil, verzoegert: vp.verzoegert, nachUnterbrechung: vp.nachUnterbrechung, verloren: vp.verloren }));
    pruef('Penalty bei Torchance: Schütze allein, andere an der Bande, Torhüter kommt heraus, endet sauber', vp.penalty.phase === 'penalty' && vp.penalty.schuetze && vp.penalty.andereAnBande && ['tor', 'bully', 'spiel'].includes(vp.penaltyEnde.phase) && vp.penaltyEnde.dauer < 13 && vp.penaltyEnde.eintrag === 1 && vp.penaltyEnde.gkVor > 1.2, JSON.stringify({ penalty: vp.penalty, ende: vp.penaltyEnde }));
    pruef('Saison: Unentschieden → Penaltyschießen spielbar, danach eingetragen', vp.saisonOffen.offen && vp.saisonOffen.nichtEingetragen && vp.saisonOffen.knopf && vp.saisonSO.zustand === 'ergebnis' && vp.saisonSO.erg && vp.saisonSO.erg.th === 2 && vp.saisonSO.erg.tg === 2 && !!vp.saisonSO.erg.so && !vp.saisonSO.offen && vp.saisonSO.weiter && vp.saisonSO.punkte === 3, JSON.stringify({ offen: vp.saisonOffen, so: vp.saisonSO }));
  });

  // 5o) Spielerstatistik: Tore, Vorlagen, Plus-Minus, Schüsse (KI-Spiel bis zum Ende), Scorerliste der Saison, alter Spielstand
  await abschnitt('5o) Spielerstatistik', async () => {
    const st = await p.evaluate(() => {
      const F = window.__fps, S = F.Spiel, M = F.Match, L = F.TeamDB.liste, Sa = F.Saison, erg = {};
      let schussEreignisse = 0; const ob = M.beiSchuss; M.beiSchuss = function (s, i, t) { schussEreignisse++; return ob.call(this, s, i, t); };
      S.starteSpiel5(L[2], L[7], null); S.pausiert = true; let i = 0; while (S.zustand === 'match' && i < 120 * 500) { S.schritt(1 / 120); i++; } M.beiSchuss = ob;
      const l = M.statistikListe();
      erg.spiel = { zustand: S.zustand, tore: M.stand.A + M.stand.B, toreSpieler: l.reduce((a, x) => a + x.tore, 0), vorlagen: l.reduce((a, x) => a + x.vorlagen, 0), mitVorlage: M.tore.filter(x => x.vorlage).length, pmSumme: l.reduce((a, x) => a + x.pm, 0), pmSoll: M.tore.filter(x => !x.ueberzahl).reduce((a, x) => a + x.auf[x.team] - x.auf[x.team === 'A' ? 'B' : 'A'], 0), schuesse: l.reduce((a, x) => a + x.schuesse, 0), schussEreignisse, eis: l.every(x => x.eis >= 0), tabelle: /Vorl\./.test(document.body.innerText) };
      // Saison: simulierte Spiele mit Vorlagen, Scorerliste, alter Spielstand ohne Vorlagenfeld
      Sa.neu(L.slice(0, 6).map(x => x.id), L[0].id, false); let s; while ((s = Sa.naechstesSpiel())) Sa.eintragen(s.id, Sa.simuliere(s.heim, s.gast));
      const sc = Sa.scorer(); erg.saison = { scorer: sc.length, vorlagen: sc.reduce((a, x) => a + x.vorlagen, 0), punkteOk: sc.every(x => x.punkte === x.tore + x.vorlagen), sortiert: sc.every((x, k) => k === 0 || sc[k - 1].punkte >= x.punkte) };
      const k = Object.keys(Sa.d.tore)[0]; delete Sa.d.tore[k].vorlagen; delete Sa.d.tore[k].pm; delete Sa.d.tore[k].pmSp; Sa.d.gefeiert = true; Sa.speichern(); Sa.d = null; Sa.laden();   // Meisterehrung gilt als gezeigt, die Ansicht öffnet direkt die Liste
      let altOk = true; try { const z = Sa.scorer(); altOk = z.every(x => Number.isFinite(x.punkte)); F.UI.saisonHub('torjaeger'); altOk = altOk && /Scorer/.test(document.body.innerText); } catch (e) { altOk = false; }
      erg.alt = altOk; Sa.verwerfen(); S.leerlauf(); F.UI.hauptmenue(); return erg;
    });
    pruef('Spielerstatistik: Tore = Endstand, Plus-Minus-Summe = Feldbesetzung je Tor (0 bei gleicher Zahl), Schüsse vollständig, Vorlagen', st.spiel.zustand === 'ergebnis' && st.spiel.toreSpieler === st.spiel.tore && st.spiel.vorlagen === st.spiel.mitVorlage && st.spiel.pmSumme === st.spiel.pmSoll && st.spiel.schuesse === st.spiel.schussEreignisse && st.spiel.eis && (st.spiel.tabelle || st.spiel.tore === 0),   /* 0:0 → keine Scorertabelle */ JSON.stringify(st.spiel));
    pruef('Spielerstatistik: Scorerliste der Saison, alter Spielstand lädt', st.saison.scorer > 10 && st.saison.vorlagen > 0 && st.saison.punkteOk && st.saison.sortiert && st.alt, JSON.stringify({ saison: st.saison, alt: st.alt }));
  });

  // 5p) Karriere: Start auf Kader-Kopien, Saisonabschluss (Preisgeld, Entwicklung), Transfer (Tausch, Kosten, Budgetgrenze), nächste Saison, Speichern
  await abschnitt('5p) Karriere', async () => {
    const ka = await p.evaluate(() => {
      const F = window.__fps, Sa = F.Saison, K = F.Karriere, L = F.TeamDB.liste, erg = {}, meins = L[3].id;
      K.start(meins, false); let s; while ((s = Sa.naechstesSpiel())) Sa.eintragen(s.id, Sa.simuliere(s.heim, s.gast));
      const vor = Sa.d.karriere.budget; K.abschliessen(); K.abschliessen();   // zweimal: Preisgeld nur einmal
      const h = Sa.d.karriere.historie; erg.abschluss = { eintraege: h.length, geldOk: Sa.d.karriere.budget === vor + K.preisgeld(h[0].platz, L.length), entwicklung: (Sa.d.karriere.entwicklung || []).length };
      // Transfer: billigsten eigenen gegen einen bezahlbaren Spieler tauschen
      const D = Sa.d, eigen = D.kader[meins], raus = eigen.schuetzen.slice().sort((a, b) => K.wert(a) - K.wert(b))[0];
      const ziel = D.teams.filter(id => id !== meins).flatMap(id => D.kader[id].schuetzen.map(sp => ({ id, sp }))).filter(x => K.kosten(x.sp, raus) <= D.karriere.budget).sort((a, b) => K.wert(b.sp) - K.wert(a.sp))[0];
      const b0 = D.karriere.budget, kosten = K.kosten(ziel.sp, raus), ok = K.transfer(ziel.id, ziel.sp.name, raus.name);
      erg.transfer = { ok, budget: D.karriere.budget === b0 - kosten, rein: eigen.schuetzen.some(x => x.name === ziel.sp.name), raus: D.kader[ziel.id].schuetzen.some(x => x.name === raus.name), standardUnveraendert: !F.TeamDB.hole(meins).schuetzen.some(x => x.name === ziel.sp.name), nummern: new Set([...eigen.schuetzen.map(x => x.nummer), eigen.torwart.nummer]).size === 6 };
      // zu teuer: abgelehnt
      const teuer = D.teams.filter(id => id !== meins).flatMap(id => D.kader[id].schuetzen.map(sp => ({ id, sp }))).sort((a, b) => K.wert(b.sp) - K.wert(a.sp))[0]; const b1 = D.karriere.budget; D.karriere.budget = 5;
      erg.zuTeuer = !K.transfer(teuer.id, teuer.sp.name, eigen.schuetzen[0].name) && D.karriere.budget === 5; D.karriere.budget = b1;
      // nächste Saison: Kader bleibt, Nummer 2, KI-Wechsel, gespeichert und ladbar
      K.naechsteSaison(); const D2 = Sa.d; erg.saison2 = { nr: D2.karriere.nr, historie: D2.karriere.historie.length, behalten: D2.kader[meins].schuetzen.some(x => x.name === ziel.sp.name), spiele: D2.spiele.length, offen: D2.spiele.every(x => !x.erg), kiLog: (D2.karriere.kiLog || []).length };
      Sa.d = null; Sa.laden(); erg.geladen = !!Sa.d && Sa.d.karriere.nr === 2 && Sa.team(meins).schuetzen.some(x => x.name === ziel.sp.name);
      F.UI.saisonHub(); erg.ansicht = /Karriere · Saison 2/.test(document.body.innerText);
      Sa.verwerfen(); F.Spiel.leerlauf(); F.UI.hauptmenue(); return erg;
    });
    pruef('Karriere: Saisonabschluss mit Preisgeld (einmal) und Entwicklung, Transfer als Tausch', ka.abschluss.eintraege === 1 && ka.abschluss.geldOk && ka.abschluss.entwicklung === 5 && ka.transfer.ok && ka.transfer.budget && ka.transfer.rein && ka.transfer.raus && ka.transfer.standardUnveraendert && ka.transfer.nummern && ka.zuTeuer, JSON.stringify({ abschluss: ka.abschluss, transfer: ka.transfer, zuTeuer: ka.zuTeuer }));
    pruef('Karriere: nächste Saison mit Kader, KI-Wechseln, Speichern und Ansicht', ka.saison2.nr === 2 && ka.saison2.historie === 1 && ka.saison2.behalten && ka.saison2.offen && ka.saison2.kiLog > 0 && ka.geladen && ka.ansicht, JSON.stringify({ saison2: ka.saison2, geladen: ka.geladen, ansicht: ka.ansicht }));
  });

  // 5q) Spielstatistik: Team, Spieler, Torhüter, Reihen (je 5 Feldspieler), Trainer – exakte Summenprüfungen, Auszeit, Ansicht
  await abschnitt('5q) Spielstatistik', async () => {
    const sq = await p.evaluate(() => {
      const F = window.__fps, S = F.Spiel, M = F.Match, L = F.TeamDB.liste, f = [], sum = (a, k) => a.reduce((s, q) => s + q[k], 0);
      let ev = 0; const ob = M.beiSchuss; M.beiSchuss = function (s, i, t) { ev++; return ob.call(this, s, i, t); };
      S.starteSpiel5(L[2], L[7], null); S.pausiert = true; let i = 0; while (S.zustand === 'match' && i < 120 * 600) { S.schritt(1 / 120); i++; } M.beiSchuss = ob;
      const D = M.statistikDaten(), sp = D.spieler;
      for (const tm of ['A', 'B']) {
        const g = tm === 'A' ? 'B' : 'A', T = D.ts[tm], P = sp.filter(q => q.team === tm), R = D.rs[tm], G = D.gs[g];
        const chk = (n, ok, v) => { if (!ok) f.push(tm + ':' + n + ' ' + JSON.stringify(v)); };
        chk('tore', T.tore === D.stand[tm] && sum(P, 'tore') === T.tore, [T.tore, D.stand[tm]]);
        chk('schuesse', T.schuesse === sum(P, 'schuesse') && T.aufsTor === sum(P, 'aufsTor') && T.tore <= T.aufsTor && T.aufsTor <= T.schuesse, [T.schuesse, T.aufsTor, T.tore]);
        chk('paesse', T.paesse === sum(P, 'paesse') && T.paesseAn === sum(P, 'paesseAn') && T.paesseAn <= T.paesse && T.paesse > 0, [T.paesse, T.paesseAn]);
        chk('ballgewinne', T.ballgewinne >= sum(P, 'ballgewinne'), [T.ballgewinne, sum(P, 'ballgewinne')]);
        chk('fouls', T.fouls === sum(P, 'fouls') && T.fouls === M.fouls[tm] && T.strafMin === sum(P, 'strafMin'), [T.fouls, M.fouls[tm], T.strafMin]);
        chk('ppTore', T.ppTore === M.tore.filter(q => q.team === tm && q.ueberzahl).length, T.ppTore);
        chk('torhueter', G.gegentore === D.stand[tm] && G.aufsTorGegen === T.aufsTor && G.paraden === G.aufsTorGegen - G.gegentore && G.paraden >= 0, G);
        chk('reihenTore', R[1].tf + R[2].tf === T.tore && R[1].tg + R[2].tg === D.stand[g] && R[1].pm === R[1].tf - R[1].tg, R);
        chk('reihenSchuesse', R[1].sf + R[2].sf === T.schuesse && R[1].sg + R[2].sg === D.ts[g].schuesse, R);
        for (const nr of [1, 2]) chk('reihe' + nr, R[nr].spieler.length === 5 && Math.abs(R[nr].eis - sum(P.filter(q => q.reihe === nr), 'eis') / 5) <= 1 && R[nr].eis > 0, R[nr]);
        chk('trainer', D.trainer[tm].linienwechsel === M.linie[tm].anzahl && ['offensiv', 'ausgewogen', 'defensiv'].includes(D.trainer[tm].stil) && D.trainer[tm].name.length > 3, D.trainer[tm]);
      }
      const bes = D.ts.A.besitz + D.ts.B.besitz; if (Math.abs(bes - 100) > 0.11) f.push('besitz ' + bes);
      if (D.ts.A.schuesse + D.ts.B.schuesse < ev) f.push('schussereignisse ' + ev);
      // Trainer fest je Team; menschliche Auszeit wirkt erst bei der nächsten Unterbrechung, höchstens einmal
      const tr1 = JSON.stringify([D.trainer.A.name, D.trainer.A.stil]);
      S.starteSpiel5(L[2], L[7], 'A'); S.pausiert = true; for (let k = 0; k < 120 * 3; k++) S.schritt(1 / 120);
      const tr2 = JSON.stringify([M.trainer.A.name, M.trainer.A.stil]);
      F.UI.pauseAuf(); const knopfStat = !!document.querySelector('[data-p="statistik"]'), knopfAus = !!document.querySelector('[data-p="auszeit"]');
      document.querySelector('[data-p="auszeit"]').click(); const angefragt = M.auszeitWunsch === 'A' && !M.trainer.A.auszeit;
      for (const e of M.alle) if (e.team === 'A') e.s.energie = 0.3;
      M.auszeitPruefen(); const genommen = !!M.trainer.A.auszeit && M.auszeitWunsch === null, energie = M.alle.filter(e => e.team === 'A').every(e => Math.abs(e.s.energie - 0.6) < 1e-9);
      const a1 = JSON.stringify(M.trainer.A.auszeit); M.auszeitWunsch = 'A'; M.auszeitPruefen(); const einmal = JSON.stringify(M.trainer.A.auszeit) === a1;
      F.UI.pauseAuf(); const knopfWeg = !document.querySelector('[data-p="auszeit"]');
      document.querySelector('[data-p="statistik"]').click(); const tabs = [...document.querySelectorAll('[data-st]')].map(x => x.dataset.st).join(','), live = /live/.test(document.querySelector('.kopfzeile h2').innerText);
      let ansichten = 0; for (const tb of ['team', 'spieler', 'tw', 'reihen', 'trainer']) { document.querySelector(`[data-st="${tb}"]`).click(); if (document.querySelector('.karte table') && !/undefined|NaN/.test(document.body.innerText)) ansichten++; }
      document.querySelector('[data-zurueck]').click(); const zurueck = !!document.querySelector('[data-p="weiter"]') && S.pausiert;
      F.UI.pauseZu(); S.leerlauf(); F.UI.hauptmenue();
      return { f, D: { stand: D.stand, ts: D.ts, gs: D.gs }, ui: { gleicherTrainer: tr1 === tr2, knopfStat, knopfAus, angefragt, genommen, energie, einmal, knopfWeg, tabs, live, ansichten, zurueck } };
    });
    pruef('Spielstatistik: Summen exakt (Team = Spieler, Tore ≤ aufs Tor ≤ Schüsse, Paraden, Reihen, Besitz 100 %)', sq.f.length === 0, JSON.stringify(sq.f.length ? sq.f : sq.D).slice(0, 900));
    const u = sq.ui; pruef('Trainer und Auszeit (fest je Team, einmal, Energie), Statistikansicht mit 5 Reitern aus der Pause', u.gleicherTrainer && u.knopfStat && u.knopfAus && u.angefragt && u.genommen && u.energie && u.einmal && u.knopfWeg && u.tabs === 'team,spieler,tw,reihen,trainer' && u.live && u.ansichten === 5 && u.zurueck, JSON.stringify(u));
  });

  // 5r) Turnier 5 gegen 5 und Seitentausch: Gast steuert das eigene Team, Ergebnis richtig herum, K.-o.-Unentschieden per Penaltyschießen, alter Spielstand
  await abschnitt('5r) Turnier 5 gegen 5', async () => {
    const tr = await p.evaluate(() => {
      const F = window.__fps, S = F.Spiel, M = F.Match, L = F.TeamDB.liste, T = F.Turnier, U = F.UI, o = {};
      S.starteSpiel5(L[0], L[1], 'B'); o.gast = M.teams[M.steuer.team].id === L[1].id && M.gks.find(g => g.ki.istGegnerMensch).team === 'B'; S.leerlauf();
      // Turnier über die Oberfläche anlegen, eigenes Spiel als Gast bis zum Ende spielen lassen
      U.turnierSetup(); document.querySelector('[data-g="4"]').click(); document.querySelector('[data-art="spiel5"]').click(); document.querySelector('[data-start]').click();
      o.art = T.d.art === 'spiel5' && /Spiel 5 gegen 5/.test(document.querySelector('.kopfzeile h2').innerText);
      // Eigenes erstes Spiel als Gastspiel ansetzen (im 4er-Gruppenplan ist Position 0 nie Gast)
      { const m = T.d.spiele.find(q => !q.erg && T.istMeins(q)); if (m.heim === T.d.spieler) { m.heim = m.gast; m.gast = T.d.spieler; } T.speichern(); }
      let s; while ((s = T.naechstesSpiel()) && !(T.istMeins(s) && s.gast === T.d.spieler)) { if (T.istMeins(s)) T.eintragen(s.id, T.simuliere5(s.heim, s.gast, false)); else { U.turnierHub(); document.querySelector('[data-sim]').click(); } }
      o.gastSpiel = !!s;
      if (s) {
        U.turnierHub(); document.querySelector('[data-spielen]').click(); const mein = M.teams[M.steuer.team].id === T.d.spieler;
        S.pausiert = true; let i = 0; while (S.zustand === 'match' && i < 120 * 600) { S.schritt(1 / 120); i++; }
        const x = T.d.spiele.find(q => q.id === s.id); o.eintrag = { mein, erg: x.erg, stand: { ...M.stand }, ok: mein && !!x.erg && x.erg.th === M.stand.B && x.erg.tg === M.stand.A, weiter: !!document.querySelector('[data-turnier]') };
        document.querySelector('[data-turnier]').click();
      }
      let k = 0; while ((s = T.naechstesSpiel()) && k++ < 20) { if (T.d.offen) U.turnierSOsimulieren(); else T.eintragen(s.id, T.simuliere5(s.heim, s.gast, s.phase !== 'gruppe')); }
      const sc = T.scorer(); o.ende = { sieger: !!T.d.sieger, punkteOk: sc.every(x => x.punkte === x.tore + x.vorlagen), tore: sc.reduce((a, x) => a + x.tore, 0) === T.d.spiele.reduce((a, x) => a + x.erg.th + x.erg.tg, 0), koSieger: T.d.spiele.filter(x => x.phase !== 'gruppe').every(x => x.erg.sieger) };
      T.neu(L.slice(0, 4).map(x => x.id), L[0].id, false, 'spiel5'); const hf = T.naechstesSpiel(); T.offenSetzen(hf, { th: 2, tg: 2, torschuetzen: [] }, null); U.turnierHub();
      o.offenHub = !!document.querySelector('[data-so-sim]'); U.turnierSOsimulieren(); const h2 = T.d.spiele.find(x => x.id === hf.id); o.koDraw = !!h2.erg && h2.erg.th === 2 && h2.erg.tg === 2 && !!h2.erg.sieger && !!h2.erg.so && !T.d.offen;
      delete T.d.art; T.speichern(); T.laden(); U.turnierHub(); o.alt = /Penaltyschießen/.test(document.querySelector('.kopfzeile h2').innerText);
      T.verwerfen(); S.leerlauf(); U.hauptmenue(); return o;
    });
    pruef('Seitentausch: als Gast steuerst du dein Team, Ergebnis wird richtig herum eingetragen', tr.gast && tr.gastSpiel && tr.eintrag && tr.eintrag.ok && tr.eintrag.weiter, JSON.stringify({ gast: tr.gast, gastSpiel: tr.gastSpiel, eintrag: tr.eintrag }));
    pruef('Turnier 5 gegen 5: Spielart, Scorer = Ergebnisse, K.-o. mit Sieger, Unentschieden per Penaltyschießen, alter Spielstand', tr.art && tr.ende.sieger && tr.ende.punkteOk && tr.ende.tore && tr.ende.koSieger && tr.offenHub && tr.koDraw && tr.alt, JSON.stringify({ art: tr.art, ende: tr.ende, offenHub: tr.offenHub, koDraw: tr.koDraw, alt: tr.alt }));
  });

  // 5s) Offline-Fassung: offline.html entspricht index.html (nur Three.js eingebettet) und läuft ohne jeden Netzzugriff
  await abschnitt('5s) Offline-Fassung', async () => {
    const fs = require('fs'), pfad = require('path'), ordner = pfad.resolve(__dirname, '..');
    const idx = fs.readFileSync(pfad.join(ordner, 'index.html'), 'utf8'), off = fs.existsSync(pfad.join(ordner, 'offline.html')) ? fs.readFileSync(pfad.join(ordner, 'offline.html'), 'utf8') : '';
    // eingebettet sind: Three.js, GLTF-Lader, BufferGeometryUtils (in dieser Reihenfolge der Import-Map) und das Spielermodell
    const cdn = ['build/three.module.js', 'examples/jsm/loaders/GLTFLoader.js', 'examples/jsm/utils/BufferGeometryUtils.js', 'examples/jsm/utils/SkeletonUtils.js'].map(x => 'https://cdn.jsdelivr.net/npm/three@0.160.0/' + x);
    let nr = 0; const ohneKopf = off.replace(/^<!doctype html>\n<!-- Offline-Fassung:[\s\S]*?-->\n/, '<!doctype html>').replace(/data:text\/javascript;base64,[A-Za-z0-9+/=]+/g, () => cdn[nr++] || '?').replace(/<script id="spieler-glb" type="application\/octet-stream">[A-Za-z0-9+/=]+<\/script>\n/, '');
    pruef('Offline-Fassung ist aktuell (gleich index.html bis auf eingebettetes Three.js, GLTF-Lader und Spielermodell)', off.length > 0 && ohneKopf === idx, `offline ${off.length} Zeichen, gleich: ${ohneKopf === idx}`);
    const ctx = await p.context().browser().newContext({ viewport: { width: 1024, height: 640 } }); const netz = [];
    await ctx.route(/^https?:\/\//, (r) => { netz.push(r.request().url().slice(0, 50)); r.abort(); });
    const q = await ctx.newPage(); await q.addInitScript(() => { localStorage.setItem('fps_config_v1', JSON.stringify({ grafik: { qualitaet: 'niedrig', zuschauer: 0 } })); localStorage.setItem('fps_einst_v1', JSON.stringify({ tutorial: true })); });
    await q.goto('file://' + pfad.join(ordner, 'offline.html'), { waitUntil: 'domcontentloaded', timeout: 180000 });
    const da = await q.waitForFunction(() => window.__fps, null, { timeout: 120000 }).then(() => true, () => false);
    const r = da ? await q.evaluate(() => { const t = window.__fps.Regeltests.ausfuehren(); return { ok: t.every(x => x.ok), n: t.length, rev: window.__fps.THREE.REVISION }; }) : null;
    // Realistischer Spieler im freien Training: Modell eingebettet, Gangarten nach Tempo, Hände am Schläger, nach Moduswechsel wieder die bisherige Figur
    let laufTief = null, kn = null, raender = null, schuhe = null;
    let rs = null;
    if (da) {
      await q.evaluate(() => window.__fps.Spiel.starteFrei(false, false));
      const geladen = await q.waitForFunction(() => !!window.__fps.Spiel.schuetze.fig.real, null, { timeout: 60000 }).then(() => true, () => false);
      rs = await q.evaluate((geladen) => {
        const F = window.__fps, S = F.Spiel, fig = S.schuetze.fig, R = fig.real, o = { geladen };
        if (!R) return o;
        F.Bild.ohneRender = true;   // Schleife ohne Zeichnen: Modelle sofort posieren
        // Bereitschaftshaltung im Stand: Becken tiefer, Füße am Boden (über 3 s, kein Aufschaukeln), Hände am Schläger
        let fussMax = 0, hueftMax = 0;
        for (let i = 0; i < 360; i++) { S.schritt(1 / 120); if (i > 60) { fussMax = Math.max(fussMax, R.b.LeftFoot.getWorldPosition(new F.V3()).y, R.b.RightFoot.getWorldPosition(new F.V3()).y); hueftMax = Math.max(hueftMax, R.b.Hips.getWorldPosition(new F.V3()).y); } }
        o.stand = { fussMax: +fussMax.toFixed(3), hueftMax: +hueftMax.toFixed(3) };
        const E = F.Eingabe, alt = E.lenkung; E.lenkung = () => ({ x: 1, y: 0, quelle: 'tasten' });
        for (let i = 0; i < 240; i++) S.schritt(1 / 120);
        const w = Object.fromEntries(Object.entries(R.akt).map(([k, a]) => [k, a.getEffectiveWeight()]));
        o.v = +R.v.toFixed(2); o.summe = +Object.values(w).reduce((a, b) => a + b, 0).toFixed(3); o.lauf = w.laufen + w.sprint + w.traben + (w.dribbel || 0) > 0.99; o.vollWd = +(R.wd || 0).toFixed(2);
        // Trabtempo: Dribbelschritt mit Ball, Fußverankerung (Standfuß bleibt in der Welt stehen) und Schrittkorrektur
        { const e = S.schuetze; e.pos.x = -16; e.pos.z = 0; e.ppos.copy(e.pos); e.vel.set(0, 0, 0); E.lenkung = () => ({ x: 0, y: 0.5, quelle: 'stick' }); for (let i = 0; i < 120; i++) { S.schritt(1 / 120); e.kontrolle = true; }
          let n = 0, an = 0; const weg = [], vor = {};
          for (let i = 0; i < 180; i++) { S.schritt(1 / 120); e.kontrolle = true; for (const l of ['Left', 'Right']) { const A = R.anker && R.anker[l], q = R.b[l + 'ToeBase'].getWorldPosition(new F.V3()); n++;
            if (A && A.an) { an++; if (vor[l]) weg.push(Math.hypot(q.x - vor[l].x, q.z - vor[l].z)); vor[l] = q; } else vor[l] = null; } }
          weg.sort((a, b) => a - b);
          o.dribbel = { wd: +(R.wd || 0).toFixed(2), kontrolle: S.schuetze.kontrolle, v: +R.v.toFixed(2) };
          o.anker = { anteil: +(an / n).toFixed(2), wegP95: weg.length ? +weg[Math.floor(weg.length * 0.95)].toFixed(4) : null, korr: +(R.schrittKorr || 1).toFixed(2) }; }
        const vorn = new F.V3(Math.sin(S.schuetze.yaw), 0, Math.cos(S.schuetze.yaw)), mitte = R.b.Spine.getWorldPosition(new F.V3());
        const schaft = (h) => { const l = h.replace('Hand', ''), p = R.b[l + 'F3_2'].getWorldPosition(new F.V3()).add(R.b[l + 'F4_2'].getWorldPosition(new F.V3())).multiplyScalar(0.5),   /* Faustmitte (Mittelglieder von Mittel- und Ringfinger) */ a = fig.ferse, d = new F.V3(0, 1, 0).applyQuaternion(fig.schaftObj.getWorldQuaternion(new F.THREE.Quaternion())), t = p.clone().sub(a).dot(d); return +p.distanceTo(a.clone().addScaledVector(d, t)).toFixed(3); };
        o.handSchaft = [schaft('LeftHand'), schaft('RightHand')]; o.haendeVorn = ['LeftHand', 'RightHand'].map(h => +R.b[h].getWorldPosition(new F.V3()).sub(mitte).dot(vorn).toFixed(2));
        o.alteFigurVerdeckt = R.verdeckt.length > 5 && R.verdeckt.every(e => !e[0].visible);
        E.lenkung = alt;
        // Schuss mit Mocap (Golfschwung CMU 64_08): Gewicht des Schussclips, Clipzeit beim Treffpunkt, Hände am Schaft
        { const e = S.schuetze, ag = E.aktionGehalten; e.schussUeberall = true; let gehalten = true; E.aktionGehalten = () => gehalten;
          for (let i = 0; i < 400 && e.zustand !== 'laden'; i++) S.schritt(1 / 120);
          for (let i = 0; i < 600; i++) S.schritt(1 / 120);
          const I = F.RealSpieler.schussInfo && F.RealSpieler.schussInfo.schlag; o.schuss = { laden: e.zustand, wsLaden: +(R.ws || 0).toFixed(2), tLaden: R.sZeit && +R.sZeit.toFixed(2), oben: I && I.oben, treffer: I && I.treffer };
          gehalten = false; for (let i = 0; i < 400 && !(e.zustand === 'schuss' && e.schussU >= 0.55); i++) S.schritt(1 / 120);
          o.schuss.zustand = e.zustand; o.schuss.u = +(e.schussU || 0).toFixed(2); o.schuss.ws = +(R.ws || 0).toFixed(2); o.schuss.t = R.sZeit && +R.sZeit.toFixed(2); o.schuss.hs = [schaft('LeftHand'), schaft('RightHand')];
          F.Config.animation.realSchuss = false; for (let i = 0; i < 180; i++) S.schritt(1 / 120); o.schuss.wsAus = +(R.ws || 0).toFixed(3); F.Config.animation.realSchuss = true;
          E.aktionGehalten = ag; e.schussUeberall = false; }
        // Torjubel (CMU 142_09 Sprung, 79_69 Arme hoch): Gewicht, Sprunghöhe des Beckens, Schläger über dem Kopf; nach dem Jubel zurück
        { const e = S.schuetze, alt = e.setzeZustand; e.setzeZustand('jubel'); e.kontrolle = false; let halten = true; e.setzeZustand = function (z) { if (!halten) alt.call(this, z); };
          let huefteMax = 0, huefteMin = 9; const b0 = R.b.Hips.getWorldPosition(new F.V3()).y;
          for (let i = 0; i < 150; i++) { S.schritt(1 / 120); const y = R.b.Hips.getWorldPosition(new F.V3()).y; huefteMax = Math.max(huefteMax, y); huefteMin = Math.min(huefteMin, y); }
          for (let i = 0; i < 300; i++) S.schritt(1 / 120);
          const kelle = fig.schaftObj.getWorldPosition(new F.V3()).y, kopf = R.b.Head.getWorldPosition(new F.V3()).y;
          o.jubel = { wj: +(R.wj || 0).toFixed(2), sprung: +(huefteMax - huefteMin).toFixed(2), kelle: +kelle.toFixed(2), kopf: +kopf.toFixed(2) };
          halten = false; e.setzeZustand = alt; alt.call(e, 'lauf'); for (let i = 0; i < 240; i++) S.schritt(1 / 120); o.jubel.danach = +(R.wj || 0).toFixed(3); }
        // Enttäuschung (CMU 79_71, nur Oberkörper): Gewicht, Kopf sinkt, rechte Hand an der Stirn, Schläger hängt mit der Kelle unten; danach zurück
        { const e = S.schuetze, alt = e.setzeZustand; e.setzeZustand('enttaeuscht'); e.kontrolle = false; let halten = true; e.setzeZustand = function (z) { if (!halten) alt.call(this, z); };
          for (let i = 0; i < 42; i++) S.schritt(1 / 120);
          const kopf0 = R.b.Head.getWorldPosition(new F.V3()).y - R.b.Hips.getWorldPosition(new F.V3()).y;   // Beginn: Kopf noch oben (Aufnahme ab 1 s gesenkt)
          for (let i = 0; i < 150; i++) S.schritt(1 / 120);
          const y = (k) => R.b[k].getWorldPosition(new F.V3()).y;
          o.entt = { we: +(R.we || 0).toFixed(2), kopfAb: +(kopf0 - y('Head') + y('Hips')).toFixed(2), handR: +(y('RightHand') - y('Hips')).toFixed(2), kelle: +fig.kelleObj.getWorldPosition(new F.V3()).y.toFixed(2), fuesse: +Math.max(y('LeftToeBase'), y('RightToeBase')).toFixed(2) };
          halten = false; e.setzeZustand = alt; alt.call(e, 'lauf'); for (let i = 0; i < 240; i++) S.schritt(1 / 120); o.entt.danach = +(R.we || 0).toFixed(3); }
        // Abschalten stellt die bisherige Figur wieder her
        F.Config.animation.realSpieler = false; for (let i = 0; i < 3; i++) S.schritt(1 / 120);
        o.aus = { real: !!fig.real, modellWeg: !R.obj.parent, alteSichtbar: R.verdeckt.length === 0 && fig.objekt.children.length > 0 };
        F.Config.animation.realSpieler = true; F.Bild.ohneRender = false;
        return o;
      }, geladen);
      // Spiel 5 gegen 5: jeder Feldspieler mit eigenem Modell (Teamfarben, Hautton), Torhüter in Ausrüstung
      await q.evaluate(() => { const F = window.__fps, L = F.TeamDB.liste; F.Spiel.starteSpiel5(L[0], L[1], null); F.Spiel.pausiert = true; });
      await q.waitForFunction(() => { const M = window.__fps.Match; return M.ents.filter(e => e.s.fig.objekt.visible).every(e => e.s.fig.real); }, null, { timeout: 60000 }).catch(() => {});
      rs.match = await q.evaluate(() => { const F = window.__fps, M = F.Match, S = F.Spiel; F.Bild.ohneRender = true; for (let i = 0; i < 240; i++) S.schritt(1 / 120); F.Bild.ohneRender = false;
        const sicht = M.ents.filter(e => e.s.fig.objekt.visible), R = sicht.map(e => e.s.fig.real).filter(Boolean);
        const farben = new Set(R.map(r => r.fig.teamFarben.trikot)), objekte = new Set(R.map(r => r.obj)), karten = R.map(r => r.mats.Trikot.map).filter(Boolean);
        // Ballannahme (Putt-Haltung CMU 64_14): weiterspielen, bis ein Spieler einen Pass erwartet, dann Gewicht, Haltung und Griff messen
        let ann = null; F.Bild.ohneRender = true;
        for (let i = 0; i < 120 * 60 && !ann; i++) { S.schritt(1 / 120); const e = M.ents.find(e => e.s.annahmeW > 0.8 && !e.s.kontrolle && e.s.fig.real && e.s.fig.objekt.visible && e.s.fig.real.wa > 0.45);
          if (e) { const Rr = e.s.fig.real, fig = e.s.fig, B = Rr.b, rumpf = () => { const d = B.Neck.getWorldPosition(new F.V3()).sub(B.LowerBack.getWorldPosition(new F.V3())); return Math.acos(d.y / d.length()) * 57.3; };
            const schaft = (h) => { const l = h.replace('Hand', ''), p = B[l + 'F3_2'].getWorldPosition(new F.V3()).add(B[l + 'F4_2'].getWorldPosition(new F.V3())).multiplyScalar(0.5),   /* Faustmitte (Mittelglieder von Mittel- und Ringfinger) */ a = fig.ferse, d = new F.V3(0, 1, 0).applyQuaternion(fig.schaftObj.getWorldQuaternion(new F.THREE.Quaternion())), t = p.clone().sub(a).dot(d); return +p.distanceTo(a.clone().addScaledVector(d, t)).toFixed(3); };
            const mit = rumpf(), hs = [schaft('LeftHand'), schaft('RightHand')], wa = Rr.wa; F.Config.animation.realAnnahme = false; Rr.wa = 0; Rr.dtSumme = 0; Rr.posiere(); const ohne = rumpf(); F.Config.animation.realAnnahme = true; Rr.wa = wa; Rr.dtSumme = 0; Rr.posiere();
            ann = { wa: +wa.toFixed(2), rumpfMit: Math.round(mit), rumpfOhne: Math.round(ohne), hs, oben: fig.s < 0 ? hs[0] : hs[1], unten: fig.s < 0 ? hs[1] : hs[0], los: !!Rr.losgelassen };   /* weit vor dem Körper darf die untere Hand loslassen */ } }
        // Tor: das torschießende Team jubelt (alle fünf), die Feldspieler des anderen Teams zeigen bis zum Anspiel die Enttäuschung (CMU 79_71), danach wieder normal
        let gegentor = null;
        if (M.phase === 'spiel') { M.tor('A'); for (let i = 0; i < 240; i++) S.schritt(1 / 120);
          const B = M.ents.filter(e => e.team === 'B' && e.s.fig.real), A = M.ents.filter(e => e.team === 'A' && e.s.fig.real);
          gegentor = { phase: M.phase, b: B.length, bEntt: B.filter(e => e.s.zustand === 'enttaeuscht' && e.s.fig.real.we > 0.9).length, aEntt: A.filter(e => (e.s.fig.real.we || 0) > 0.1).length, aJubel: A.filter(e => e.s.zustand === 'jubel' && (e.s.fig.real.wj || 0) > 0.9).length };   // Torschütze und Mitspieler jubeln
          for (let i = 0; i < 120 * 2 && M.phase === 'tor'; i++) S.schritt(1 / 120); for (let i = 0; i < 180; i++) S.schritt(1 / 120);
          gegentor.danach = +Math.max(...B.map(e => e.s.fig.real.we || 0)).toFixed(3); gegentor.phaseDanach = M.phase; }
        F.Bild.ohneRender = false;
        // Torhütermodell folgt der Spielfigur in jeder Parade: Hände am Ziel, Knie auf (nicht im) Boden, Maske auf dem Kopf
        const twLage = {}; { const g = M.gks[0], T = g.T || g.t || g.s, R = g.fig.real, W = o => o.getWorldPosition(new F.V3()); if (R) for (const z of ['grund', 'butterfly', 'fuss', 'fangen', 'hecht', 'raus']) {
          T.reset(); const para = { typ: z, seite: 1, hoehe: 0.6, seiteWelt: 1, dauer: 2 }; T.aktion = para; T.zielWelt.set(T.pos.x - 0.3, z === 'fuss' ? 0.15 : 0.6, T.pos.z + 0.5); T.setzeZustand(z, para, 0.01);
          for (let i = 0; i < 36; i++) T.schritt(1 / 120, {}, { p: new F.V3(T.pos.x - 5, 0.2, 0), v: new F.V3() }, {}); R.posiere();
          const hand = Math.max(...[['L', 'Left'], ['R', 'Right']].map(([n, l]) => W(g.fig.j['hand' + n]).distanceTo(W(R.b[l + 'Hand'])))), knie = Math.min(W(R.b.LeftLeg).y, W(R.b.RightLeg).y), maske = Math.max(...R.helmTeile.map(o => W(o).distanceTo(W(R.b.Head))));
          twLage[z] = [hand, knie, maske].map(x => +x.toFixed(3)); } T.reset(); }
        return { gegentor, ann, feld: sicht.length, real: R.length, eigeneModelle: objekte.size, trikotFarben: farben.size, torhueterReal: M.gks.filter(g => g.fig.real).length, twLage, nummernTrikots: karten.length, eigeneTrikots: new Set(karten).size }; });
      // Tiefe, breite Laufhaltung (Videovorlage): Hüfthöhe und seitlicher Fußabstand beim Laufen, Beine nicht gekreuzt, Zehen nicht im Boden
      laufTief = await q.evaluate(() => { const F = window.__fps, S = F.Spiel, M = F.Match, L = F.TeamDB.liste, V = F.V3, W = o => o.getWorldPosition(new V()), r = { n: 0, h: 0, b: 0, kreuz: 0, boden: 0 };
        S.starteSpiel5(L[0], L[1], null); S.pausiert = true; F.Bild.ohneRender = true;
        for (let k = 0; k < 60 * 12; k++) { S.schritt(1 / 60); if (M.phase !== 'spiel') continue; for (const e of M.ents) { const f = e.s.fig, R = f.real; if (!R || f.torwart || R.v < 2 || R.v > 4.4) continue; const g = f.groesse || 1, a = W(R.b.LeftFoot).sub(W(R.b.RightFoot)), y = Math.atan2(new V(0, 0, 1).applyQuaternion(f.wurzel.getWorldQuaternion(new F.THREE.Quaternion())).x, new V(0, 0, 1).applyQuaternion(f.wurzel.getWorldQuaternion(new F.THREE.Quaternion())).z) + (R.twist || 0), q = (a.x * Math.cos(y) - a.z * Math.sin(y)) / g;
          r.n++; r.h += W(R.b.Hips).y / g; r.b += q; if (q < -0.02) r.kreuz++; if (Math.min(W(R.b.LeftToeBase).y, W(R.b.RightToeBase).y) < -0.01) r.boden++; } }
        F.Bild.ohneRender = false; return { n: r.n, huefte: +(r.h / r.n).toFixed(3), breit: +(r.b / r.n).toFixed(3), kreuz: +(r.kreuz / r.n).toFixed(4), boden: r.boden }; });
      // Torwartkleidung: Hose, Bündchen und Kniepolster enden an geraden Kanten (freie Netzränder liegen auf der Schnittebene, keine Zacken)
      raender = await q.evaluate(() => { const F = window.__fps, k = Object.entries(F.RealSpieler.kleid || {}).find(([n]) => n.startsWith('tw|')); if (!k) return null;
        const g = k[1], P = g.attributes.position, I = g.index, key = i => [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 2e4)).join(), o = {};
        for (const [name, gi] of [['hose', 1], ['polster', 4], ['aermel', 2]]) { const G = g.groups.find(x => x.materialIndex === gi), E = new Map(); for (let t = G.start; t < G.start + G.count; t += 3) for (let k = 0; k < 3; k++) { const a = I.getX(t + k), b = I.getX(t + (k + 1) % 3), q = [key(a), key(b)].sort().join('|'); E.set(q, E.has(q) ? null : [a, b]); }
          const h = (i) => gi === 2 ? (Math.abs(P.getX(i)) - 0.525) * 0.539 - (P.getY(i) - 1.13) * 0.539 + (P.getZ(i) - 0.22) * 0.647 : P.getY(i), R = []; E.forEach(v => { if (v) for (const i of v) { const w = h(i); if (P.getX(i) > 0 && (gi === 1 ? w < 0.3 : gi === 2 ? w > -0.02 : w < 0.5)) R.push(w); } });
          o[name] = { n: R.length, welle: +((Math.max(...R) - Math.min(...R)) * 1000).toFixed(1) }; } return o; });   // Höhenunterschied des Randes in mm
      // Schuhe: selbst gezeichnete Textur (kein Foto im Modell), Farben des Spielers in Schaft und Akzentlinie, Stutzen endet gerade
      schuhe = await q.evaluate(() => { const F = window.__fps, S = F.Spiel, R = S.torwart.fig.real || (F.Match.ents.find(e => e.s.fig.real) || { s: { fig: {} } }).s.fig.real; if (!R) return null; const im = R.schuhVorlage.image, m = R.mats.Schuhe.map.image, x = m.getContext('2d').getImageData(900, 950, 1, 1).data;
        const k = Object.entries(F.RealSpieler.kleid || {}).find(([n]) => n.startsWith('feld|')), g = k && k[1]; let welle = null; if (g) { const P = g.attributes.position, I = g.index, G = g.groups.find(x => x.materialIndex === 1), key = i => [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 2e4)).join(), E = new Map(); for (let t = G.start; t < G.start + G.count; t += 3) for (let k = 0; k < 3; k++) { const a = I.getX(t + k), b = I.getX(t + (k + 1) % 3), q = [key(a), key(b)].sort().join('|'); E.set(q, E.has(q) ? null : [a, b]); }
          const y = []; E.forEach(v => { if (v) for (const i of v) if (P.getY(i) < 0.3) y.push(P.getY(i)); }); welle = +((Math.max(...y) - Math.min(...y)) * 1000).toFixed(1); }
        return { vorlage: im.width, textur: m.width, socke: [...x].slice(0, 3), akzent: !!R.mats.Schuhe.userData.akz, stutzenWelle: welle }; });
      // Torhüter-Grundstellung wie in der Videovorlage (nur sichtbar) und Modelle in der Wiederholung
      await q.evaluate(() => { const F = window.__fps, L = F.TeamDB.liste; F.Spiel.starteMatch(L[1], L[5], null); for (const e of [F.Spiel.torwart, F.Spiel.schuetze]) F.RealSpieler.aktivieren(e.fig); });   // Modell nach der Abschaltprüfung wieder anlegen
      await q.waitForFunction(() => { const S = window.__fps.Spiel; return S.torwart.fig.real && S.schuetze.fig.real; }, null, { timeout: 60000 });
    kn = await q.evaluate(() => {
      const F = window.__fps, S = F.Spiel, L = F.TeamDB.liste, merke = [F.Einst.wiederholung, F.Bild.ohneRender], C = F.Config.animation, W = o => o.getWorldPosition(new F.V3()), T = S.torwart, f = T.fig, R = f.real;
      F.Bild.ohneRender = true; const lage = (ein) => { C.realTwKnien = ein; T.reset(); const b = { p: new F.V3(T.pos.x - 5, 0.2, 0), v: new F.V3() }; for (let i = 0; i < 120; i++) T.schritt(1 / 120, {}, b, {});
        const l = o => f.wurzel.worldToLocal(W(o)).toArray(), kn = l(R.b.LeftLeg), hu = l(R.b.LeftUpLeg), fu = l(R.b.LeftFoot), ha = l(R.b.LeftHand), br = l(R.b.Neck), be = l(R.b.Hips);
        return { knieAussen: kn[0], fussAussen: fu[0], schenkel: Math.atan2(Math.hypot(kn[0] - hu[0], kn[2] - hu[2]), hu[1] - kn[1]) * 57.3, rumpf: Math.atan2(br[2] - be[2], br[1] - be[1]) * 57.3, hand: ha }; };
      const zonen = (x) => { C.realTwKnien = x; R.wKn = 1; R.posiere(); f.objekt.updateMatrixWorld(true); f.aktualisiereKapseln(); return f.kapseln.flatMap(k => [...k.a.toArray(), ...k.b.toArray()]); };
        const aus = lage(false), ein = lage(true), z0 = zonen(false), z1 = zonen(true), kapselDiff = Math.max(...z1.map((x, i) => Math.abs(x - z0[i])));   // im selben Augenblick verglichen (Atmung)
      F.Einst.wiederholung = true; F.Bild.ohneRender = true; S.starteMatch(L[1], L[5], null); let k = 0, n = 0, weg = 0, maxAb = 0, letzte = null; const live = [], messe = () => [S.torwart, S.schuetze].flatMap(e => { const B = e.fig.real.b; e.fig.objekt.updateMatrixWorld(true); return [B.LeftHand, B.RightHand, B.LeftFoot, B.RightFoot, B.Head].map(W); });
      while (S.zustand !== 'wiederholung' && k++ < 120 * 120) { S.schritt(1 / 120); if (S.zustand !== 'wiederholung' && S.aufnahme.zeiten.length && S.aufnahme.zeiten[S.aufnahme.zeiten.length - 1] === S.simZeit) { live.push([S.simZeit, messe()]); if (live.length > 1500) live.shift(); } if (S.zustand === 'ergebnis') S.starteMatch(L[1], L[5], null); }
      if (S.zustand === 'wiederholung') { const A = S.replay; for (let t = A.start; t < A.ende; t += 0.1) { const x = live.reduce((a, b) => Math.abs(b[0] - t) < Math.abs(a[0] - t) ? b : a); if (Math.abs(x[0] - t) > 0.02) continue; S.aufnahme.abspielen(x[0]); const P = messe(); P.forEach((q, i) => { maxAb = Math.max(maxAb, q.distanceTo(x[1][i])); }); if (letzte) weg = Math.max(weg, ...P.map((q, i) => q.distanceTo(letzte[i]))); letzte = P; n++; } S.replayEnde(); }
      [F.Einst.wiederholung, F.Bild.ohneRender] = merke;
      return { aus, ein, kapselDiff, n, maxAb, weg };
    });
      await q.evaluate(() => { const F = window.__fps; F.Spiel.abbrechen && F.Spiel.abbrechen(); });
    }
    await ctx.close();
    pruef('Torwartkleidung: Ränder von Hose, Kniepolster und Bündchen ohne Zacken', raender && Object.values(raender).every(x => x.n >= 20 && x.welle < 6), JSON.stringify(raender));
    pruef('Schuhe: eigene Zeichnung ohne Markenfoto, Stutzen schließt gerade am Schuh an', schuhe && schuhe.vorlage === 8 && schuhe.textur === 1024 && schuhe.akzent && schuhe.stutzenWelle !== null && schuhe.stutzenWelle < 6, JSON.stringify(schuhe));
    const r3 = (o) => JSON.stringify(o, (k, v) => typeof v === 'number' ? +v.toFixed(3) : v);
    pruef('Torhüter kniet aufrecht wie in der Videovorlage, Trefferzonen unverändert', kn && kn.kapselDiff < 1e-6 && kn.ein.schenkel < 15 && kn.aus.schenkel > kn.ein.schenkel + 5 && kn.ein.rumpf < 20 && kn.ein.knieAussen > 0.13 && kn.ein.knieAussen < 0.26 && kn.ein.fussAussen > kn.ein.knieAussen + 0.1, kn ? r3({ ein: kn.ein, aus: kn.aus, kapselDiff: kn.kapselDiff }) : 'nicht geladen');
    pruef('Wiederholung: Modelle bewegen sich wie live', kn && kn.n >= 10 && kn.maxAb < 0.05 && kn.weg > 0.1, kn ? r3({ n: kn.n, maxAbweichung: kn.maxAb, bewegung: kn.weg }) : 'nicht geladen');
    pruef('Laufhaltung: tief und breitbeinig wie in der Videovorlage', laufTief && laufTief.n > 500 && laufTief.huefte < 0.9 && laufTief.breit > 0.25 && laufTief.kreuz < 0.01 && laufTief.boden === 0, JSON.stringify(laufTief));
    pruef('Offline-Fassung läuft ohne Netz (Regeltests, Three.js r160)', da && r && r.ok && r.rev === '160' && netz.length === 0, JSON.stringify({ da, r, netz }));
    pruef('Realistischer Spieler (freies Training): Modell geladen, Bereitschaftshaltung im Stand, Mocap-Gang nach Tempo, Hände am Schläger vor dem Körper, Schuss als Mocap-Schwung (Ausholen bis oben, Treffpunkt, Hände am Schaft, abschaltbar), abschaltbar; Ballannahme mit Mocap-Haltung (Rumpf über dem Ball, obere Faust am Schaft, untere am Schaft oder weit vor dem Körper gelöst); Torjubel als Mocap (Sprung, Schläger über dem Kopf; im Spiel 5 gegen 5 jubeln alle fünf); Enttäuschung als Mocap (Kopf sinkt, Hand an die Stirn; im Spiel 5 gegen 5 nach Gegentor); Dribbelschritt mit Ball; Standfuß verankert (kein Fußgleiten); im Spiel 5 gegen 5 alle Feldspieler mit eigenem Modell und Trikot mit Name und Nummer, Torhüter als Menschmodell in Ausrüstung (Hände, Knie und Maske folgen der Spielfigur)',
      rs && rs.geladen && rs.stand && rs.stand.fussMax < 0.2 && rs.stand.hueftMax < 0.93 && rs.v > 3 && Math.abs(rs.summe - 1) < 0.01 && rs.lauf && rs.handSchaft.every(d => d < 0.05) && rs.dribbel && (!rs.dribbel.kontrolle || rs.dribbel.wd > 0.2) && rs.anker && rs.anker.anteil > 0.15 && rs.anker.wegP95 !== null && rs.anker.wegP95 < 0.005 && rs.anker.korr > 0.75 && rs.anker.korr < 1.4 && rs.entt && rs.entt.we > 0.9 && rs.entt.kopfAb > 0.05 && rs.entt.handR > 0.1 && rs.entt.kelle < 0.3 && rs.entt.fuesse < 0.2 && rs.entt.danach < 0.01 && rs.jubel && rs.jubel.wj > 0.9 && rs.jubel.sprung > 0.15 && rs.jubel.kelle > rs.jubel.kopf && rs.jubel.danach < 0.01 && rs.schuss && rs.schuss.laden === 'laden' && rs.schuss.wsLaden > 0.9 && Math.abs(rs.schuss.tLaden - rs.schuss.oben) < 0.15 && rs.schuss.zustand === 'schuss' && rs.schuss.ws > 0.9 && Math.abs(rs.schuss.t - rs.schuss.treffer) < 0.12 && rs.schuss.hs.every(d => d < 0.05) && rs.schuss.wsAus < 0.01 && rs.haendeVorn.every(f => f > 0.05) && rs.alteFigurVerdeckt && !rs.aus.real && rs.aus.modellWeg && rs.match && rs.match.gegentor && rs.match.gegentor.phase === 'tor' && rs.match.gegentor.b === 5 && rs.match.gegentor.bEntt === 5 && rs.match.gegentor.aEntt === 0 && rs.match.gegentor.aJubel === 5 && rs.match.gegentor.danach < 0.01 && rs.match && rs.match.feld === 10 && rs.match.real === 10 && rs.match.eigeneModelle === 10 && rs.match.trikotFarben === 2 && rs.match.torhueterReal === 2 && Object.values(rs.match.twLage).length === 6 && Object.entries(rs.match.twLage).every(([z, [h, k, m]]) => h < (z === 'grund' ? 0.22 : 0.12) && k > 0.06 && k < 0.14 && m < 0.2) && rs.match.nummernTrikots === 10 && rs.match.eigeneTrikots === 10 && rs.match.ann && rs.match.ann.rumpfMit - rs.match.ann.rumpfOhne >= 3 && rs.match.ann.oben < 0.05 && (rs.match.ann.unten < 0.05 || rs.match.ann.los), JSON.stringify(rs));
  });

  // 5t) Regelwerk IFF 2026: Verlängerung (Golden Goal, 2/1 Punkte), Freischlag-Ort, Penalty ohne Bankstrafe, verzögerte Strafe, Penaltypunkt 5 m, Zorro-Verbot, Torhüterraum
  await abschnitt('5t) Regelwerk IFF 2026', async () => {
    const rg = await p.evaluate(() => {
      const F = window.__fps, S = F.Spiel, M = F.Match, L = F.TeamDB.liste, Sa = F.Saison, U = F.UI, ball = F.ball, o = {};
      const lauf = (n) => { for (let i = 0; i < n && S.zustand === 'match'; i++) S.schritt(1 / 120); };
      const start5 = (sp) => { S.starteSpiel5(sp ? Sa.team(sp.heim) : L[0], sp ? Sa.team(sp.gast) : L[1], null, sp); S.pausiert = true; lauf(300); };
      // Verlängerung mit Golden Goal im Saisonspiel
      Sa.neu(L.slice(0, 2).map(x => x.id), L[0].id, false); let n = Sa.naechstesSpiel(); start5(n);
      M.stand.A = 2; M.stand.B = 2; M.drittel = 3; M.uhr = 0.02; lauf(5); const verl = { drittel: M.drittel, uhr: M.uhr, halbe: M.dauer / 2, verl: M.verl };
      lauf(600); M.tor('B'); lauf(400); const e1 = Sa.d.spiele.find(x => x.id === n.id), pk = Sa.tabelle().map(z => z.pkt).sort().join('/');
      o.golden = { verl, zustand: S.zustand, erg: e1.erg, pk }; Sa.verwerfen(); S.leerlauf();
      // Verlängerung ohne Tor → Penaltyschießen; schnelles Spiel ohne Entscheidungspflicht → keine Verlängerung
      Sa.neu(L.slice(0, 2).map(x => x.id), L[0].id, false); n = Sa.naechstesSpiel(); start5(n); M.stand.A = 1; M.stand.B = 1; M.drittel = 3; M.uhr = 0.02; lauf(5); M.uhr = 0.02; lauf(700);
      o.ohneTor = { offen: !!Sa.d.offen && Sa.d.offen.verl }; if (Sa.d.offen) U.saisonSOsimulieren(); o.ohneTor.pk = Sa.tabelle().map(z => z.pkt).sort().join('/'); Sa.verwerfen(); S.leerlauf();
      start5(null); M.stand.A = 1; M.stand.B = 1; M.drittel = 3; M.uhr = 0.02; lauf(5); o.schnell = { verl: M.verl, zustand: S.zustand }; S.leerlauf();
      // Freischlag-Ort, Penalty-Foul, verzögerte Strafe, Torhüterraum
      start5(null); const abst = (x, z) => Math.hypot(Math.max(0, Math.abs(z) - 1.25), Math.max(0, 15.5 - Math.abs(x), Math.abs(x) - 16.5));
      o.fs = [[15, 0.5], [14, 3], [-15.8, -1], [17.5, 3]].map(([x, z]) => { M.phase = 'spiel'; M.freischlag('A', { x, z }); const q = M.fs.ort; return { a: +abst(q.x, q.z).toFixed(2), linie: Math.abs(x) > 16.5 ? (Math.abs(q.x) === 16.5 && Math.abs(q.z) === 8.5) : Math.abs((q.x - Math.sign(x) * 16.5) * z - (x - Math.sign(x) * 16.5) * q.z) < 0.05 }; });
      M.phase = 'spiel'; const A = M.ents.find(x => x.team === 'A'), B = M.ents.find(x => x.team === 'B'); M.gibBall(A); const oT = M.torchance; M.torchance = () => true; const s0 = M.strafen.length; M.foul(B, A, 'stock', ball.p.clone(), true); M.torchance = oT;
      o.penaltyFoul = { phase: M.phase, strafen: M.strafen.length - s0 }; const pw = M.welt(A, new F.V3()); o.penaltyPunkt = { ball: +ball.p.x.toFixed(2), schuetze: +pw.x.toFixed(2) }; M.penaltyEnde(false); S.leerlauf();
      start5(null); M.phase = 'spiel'; const b1 = M.ents.filter(x => x.team === 'B'); M.verzoegert = [{ e: b1[0], art: 'stock', gegen: 'A' }, { e: b1[1], art: 'stoss', gegen: 'A' }]; M.tor('A');
      o.verzoegert = M.strafen.length === 1 && M.strafen[0].e === b1[0]; S.leerlauf();
      start5(null); M.phase = 'spiel'; const tw = M.ents.find(q => q.team === 'A' && q !== M.besitzer); tw.s.pos.set(16, 0, 0.3); const f0 = M.fouls.A; M.torhueterraumPruefen();   // direkt prüfen: im nächsten Schritt schiebt die Kollision mit dem Torhüter den Spieler heraus
      o.twraum = { phase: M.phase, team: M.fs && M.fs.team, foul: M.fouls.A - f0 }; S.leerlauf();
      // Penaltypunkt im Penaltyschießen, Zorro als Einheit
      S.starteMatch(L[0], L[1], null); S.pausiert = true; o.shootoutPunkt = { s: +S.schuetze.pos.x.toFixed(2), b: +ball.p.x.toFixed(2) }; S.leerlauf();
      const R = F.Regelwerk, folge = (y, z) => { const v = {}, s = { zorro: z }; return [1, -1, 1].map(vz => R.zorroVerstoss(v, s, { p: { y }, v: { z: vz } })); };
      o.zorro = { luft: folge(0.3, true), boden: folge(0.0365, true), ohne: folge(0.3, false) };
      U.hauptmenue(); return o;
    });
    pruef('Verlängerung: halbe Drittellänge, Golden Goal beendet, Sieg n. V. 2/1 Punkte; ohne Tor Penaltyschießen; schnelles Spiel ohne Verlängerung', rg.golden.verl.drittel === 4 && rg.golden.verl.verl && rg.golden.verl.uhr === rg.golden.verl.halbe && rg.golden.zustand === 'ergebnis' && rg.golden.erg.verl && rg.golden.erg.tg === 3 && rg.golden.pk === '1/2' && rg.ohneTor.offen && rg.ohneTor.pk === '1/2' && !rg.schnell.verl && rg.schnell.zustand === 'ergebnis', JSON.stringify({ golden: rg.golden, ohneTor: rg.ohneTor, schnell: rg.schnell }));
    pruef('Freischlag 3,5 m vor dem Torhüterraum auf der Linie, hinter der Torlinie zum Bullypunkt; Penalty ohne Bankstrafe; verzögerte Strafe; Torhüterraum', rg.fs.every(x => x.a >= 3.49 && x.linie) && rg.penaltyFoul.phase === 'penalty' && rg.penaltyFoul.strafen === 0 && rg.verzoegert && rg.twraum.phase === 'freischlag' && rg.twraum.team === 'B' && rg.twraum.foul === 1, JSON.stringify({ fs: rg.fs, penaltyFoul: rg.penaltyFoul, verzoegert: rg.verzoegert, twraum: rg.twraum }));
    pruef('Penaltypunkt 5 m vor der Mittellinie (Spiel und Penaltyschießen), Zorro mit zwei Richtungswechseln in der Luft verboten', rg.penaltyPunkt.ball === 5 && Math.abs(rg.penaltyPunkt.schuetze - 4.4) < 0.05 && rg.shootoutPunkt.b === 5 && rg.zorro.luft.join() === 'false,false,true' && !rg.zorro.boden.some(Boolean) && !rg.zorro.ohne.some(Boolean), JSON.stringify({ penaltyPunkt: rg.penaltyPunkt, shootoutPunkt: rg.shootoutPunkt, zorro: rg.zorro }));
  });

  // 5u) Saison-/Turnierstatistik: Torhüter und Schüsse aus allen Spielen, eigenes Team aus gespielten Spielen; Heimrecht im Gruppenplan, neutrales Turnier
  await abschnitt('5u) Saison- und Turnierstatistik', async () => {
    const ag = await p.evaluate(() => {
      const F = window.__fps, S = F.Spiel, M = F.Match, L = F.TeamDB.liste, Sa = F.Saison, T = F.Turnier, U = F.UI, o = {};
      const pruefe = (agg, spiele) => { const f = [], tws = Object.values(agg.tw), gt = spiele.filter(x => x.erg).reduce((a, x) => a + x.erg.th + x.erg.tg, 0), sp = {};
        if (tws.reduce((a, x) => a + x.gegentore, 0) !== gt) f.push('Gegentore ' + gt);
        for (const x of spiele) if (x.erg) { sp[x.heim] = (sp[x.heim] || 0) + 1; sp[x.gast] = (sp[x.gast] || 0) + 1; if (!x.erg.aufs || x.erg.aufs.h < x.erg.th || x.erg.aufs.g < x.erg.tg) f.push('aufs ' + x.id); }
        for (const x of tws) if (x.sp !== sp[x.team]) f.push('sp ' + x.team);
        if (Object.values(agg.team).reduce((a, x) => a + x.aufs, 0) !== tws.reduce((a, x) => a + x.aufsGegen, 0)) f.push('Summe aufs'); return f; };
      // Saison: ein eigenes Gastspiel kurz gespielt (Seitentausch), Rest simuliert
      Sa.neu(L.slice(0, 6).map(x => x.id), L[1].id, false); let n, eigen = null;
      while ((n = Sa.naechstesSpiel())) { if (!eigen && n.gast === L[1].id) { S.starteSpiel5(Sa.team(n.heim), Sa.team(n.gast), 'B', n); S.pausiert = true; for (let i = 0; i < 300; i++) S.schritt(1 / 120);
          for (const tm of ['A', 'A', 'B', 'A']) { M.phase = 'spiel'; M.tor(tm); for (let j = 0; j < 700 && M.phase !== 'spiel'; j++) S.schritt(1 / 120); } M.drittel = 3; M.uhr = 0.02; /* Tore über den normalen Ablauf, damit die Statistik mitzählt */ let i = 0; while (S.zustand === 'match' && i < 2000) { S.schritt(1 / 120); i++; } eigen = { stand: { ...M.stand } }; S.leerlauf(); } else Sa.eintragen(n.id, Sa.simuliere(n.heim, n.gast)); }
      const E = Sa.d.agg.eigen; o.saison = { f: pruefe(Sa.d.agg, Sa.d.spiele), eigen: E && { sp: E.sp, tore: E.tore, gegentore: E.gegentore }, soll: eigen && eigen.stand };
      Sa.d.gefeiert = true; U.saisonHub('statistik'); o.saison.ansicht = !/undefined|NaN/.test(document.body.innerText) && /gespielte Spiele/.test(document.body.innerText) && /Fangquote/.test(document.body.innerText); Sa.verwerfen();
      // Turnier 5 gegen 5 mit 8 Teams komplett simuliert, Statistik nach dem Finale erreichbar
      T.neu(L.slice(0, 8).map(x => x.id), L[0].id, true, 'spiel5'); let s, k = 0; while ((s = T.naechstesSpiel()) && k++ < 40) { if (T.d.offen) U.turnierSOsimulieren(); else T.eintragen(s.id, T.simuliere5(s.heim, s.gast, s.phase !== 'gruppe')); }
      const heim = {}; for (const x of T.d.spiele.filter(x => x.phase === 'gruppe')) heim[x.heim] = (heim[x.heim] || 0) + 1;
      o.turnier = { f: pruefe(T.d.agg, T.d.spiele), sieger: !!T.d.sieger, heim: Object.values(heim).sort().join(''), heimTeams: Object.keys(heim).length, gruppeVerl: T.d.spiele.filter(x => x.phase === 'gruppe' && x.erg.verl).length };
      U.turnierHub(); const knopf = document.querySelector('[data-stat]'); if (knopf) knopf.click(); o.turnier.ansicht = !!knopf && /abgeschlossen/.test(document.querySelector('.kopfzeile h2').innerText) && /Fangquote/.test(document.body.innerText);
      // Heimvorteil: Saison 8 %, Turnier neutral (4000 Simulationen je Fall)
      const zf = Math.random; let sz = 3; Math.random = () => { sz = (sz * 16807) % 2147483647; return sz / 2147483647; };   // fester Zufall: kein Streuen der Prüfung
      Sa.neu(L.slice(0, 2).map(x => x.id), L[0].id, false); let h1 = 0, g1 = 0, h2 = 0, g2 = 0; for (let i = 0; i < 8000; i++) { const a = Sa.simuliere(L[0].id, L[0].id, undefined, undefined, false, false); h1 += a.th; g1 += a.tg; const c = Sa.simuliere(L[0].id, L[0].id, undefined, undefined, true, false); h2 += c.th; g2 += c.tg; }
      Math.random = zf; o.heimvorteil = { saison: +(h1 / g1).toFixed(3), neutral: +(h2 / g2).toFixed(3) }; Sa.verwerfen(); T.verwerfen(); U.hauptmenue(); return o;
    });
    pruef('Saisonstatistik: Gegentore = Tore, Schüsse aufs Tor ≥ Tore, Spiele je Torhüter, eigenes Gastspiel richtig übernommen, Ansicht', ag.saison.f.length === 0 && ag.saison.eigen && ag.saison.eigen.sp === 1 && ag.saison.eigen.tore === ag.saison.soll.A && ag.saison.eigen.gegentore === ag.saison.soll.B && ag.saison.ansicht, JSON.stringify(ag.saison));
    pruef('Turnierstatistik nach dem Finale, Heimspiele je Team 1–2, keine Verlängerung in der Gruppe, Heimvorteil nur in der Saison', ag.turnier.f.length === 0 && ag.turnier.sieger && ag.turnier.heim === '11112222' && ag.turnier.heimTeams === 8 && ag.turnier.gruppeVerl === 0 && ag.turnier.ansicht && ag.heimvorteil.saison > 1.04 && Math.abs(ag.heimvorteil.neutral - 1) < 0.04, JSON.stringify({ turnier: ag.turnier, heimvorteil: ag.heimvorteil }));
  });

  // 5v) Haltung und Bewegungsfluss: Stock schräg (nicht senkrecht), obere Hand tief, Hände auseinander, einhändig ohne Ball, keine Sprünge von Händen/Füßen/Kelle/Kopf, keine X-Beine
  await abschnitt('5v) Haltung und Bewegungsfluss', async () => {
    const hb = await p.evaluate(() => {
      const F = window.__fps, S = F.Spiel, M = F.Match, L = F.TeamDB.liste, V3 = F.V3, Q = F.THREE.Quaternion, zufall = Math.random;
      let s0 = 11; Math.random = () => { s0 = (s0 * 16807) % 2147483647; return s0 / 2147483647; };
      S.starteSpiel5(L[0], L[1], null); S.pausiert = true;
      const teile = ['handL', 'handR', 'fussL', 'fussR', 'kopf'], alt = new Map(), haltung = [], knie = []; const sp = { hand: 0, fuss: 0, kelle: 0, kopf: 0 }, det = []; let n = 0;
      for (let k = 0; k < 120 * 40; k++) { S.schritt(1 / 120); if (M.phase !== 'spiel' && M.phase !== 'freischlag') { alt.clear(); continue; }
        for (const e of M.ents) { const f = e.s.fig, mp = M.welt(e, new V3()), cur = { k, mp: mp.clone(), kelle: f.ferse.clone().sub(mp) }; for (const t of teile) cur[t] = f.j[t].getWorldPosition(new V3()).sub(mp);
          const q = alt.get(e), neuGesetzt = f.planer.f.some(x => x.kt >= 9 && x.kt < 9.05);   /* Schrittplaner gerade neu gesetzt (Umsetzen nach Bank/Strafbank) */ if (q && q.k === k - 1 && q.mp.distanceTo(mp) < 0.15 && !neuGesetzt) { n++;   /* nur direkt aufeinanderfolgende Bilder: eingewechselte Spieler stehen vorher auf der Bank */ for (const t of [...teile, 'kelle']) { const v = cur[t].distanceTo(q[t]) * 120, g = t.slice(0, 4) === 'hand' ? 'hand' : t.slice(0, 4) === 'fuss' ? 'fuss' : t;
            if ((g === 'hand' && v > 40) || (g === 'fuss' && v > 40) || (g === 'kelle' && v > 45) || (g === 'kopf' && v > 25)) { sp[g]++; if (det.length < 6) det.push({ k, t, v: +v.toFixed(0), team: e.team, i: e.i, ph: M.phase, pt: +M.phaseT.toFixed(2), zu: e.s.zustand, anim: e.s.anim.name, ko: e.s.kontrolle, wurzelAbw: +f.wurzel.position.distanceTo(e.dreh ? new V3(-e.s.pos.x, 0, -e.s.pos.z) : e.s.pos).toFixed(2) }); } } }
          alt.set(e, cur);
          if (k % 15 === 0 && M.phase === 'spiel' && !e.s.kontrolle) { const top = f.schaftTop, d = new V3().subVectors(top, f.ferse).normalize(), hl = f.j.handL.getWorldPosition(new V3()), hr = f.j.handR.getWorldPosition(new V3());
            haltung.push({ wink: Math.acos(d.y) * 180 / Math.PI, topH: top.y, gap: Math.abs(new V3().subVectors(hl, f.ferse).dot(d) - new V3().subVectors(hr, f.ferse).dot(d)), ein: f.einhandW || 0 });
            const qi = f.wurzel.getWorldQuaternion(new Q()).invert(); for (const [nn, sg] of [['L', 1], ['R', -1]]) { const h = f.j['huefte' + nn].getWorldPosition(new V3()).applyQuaternion(qi), kk = f.j['knie' + nn].getWorldPosition(new V3()).applyQuaternion(qi), fu = f.j['fuss' + nn].getWorldPosition(new V3()).applyQuaternion(qi), u = (kk.y - fu.y) / ((h.y - fu.y) || 1); knie.push((kk.x - (fu.x + (h.x - fu.x) * u)) * sg); } } } }
      Math.random = zufall; S.leerlauf(); F.UI.hauptmenue();
      const mw = (a, k) => a.reduce((s, x) => s + x[k], 0) / a.length, beid = haltung.filter(x => x.ein < 0.1);
      return { n, sp, det, wink: +mw(haltung, 'wink').toFixed(1), topH: +mw(haltung, 'topH').toFixed(3), gap: +mw(beid, 'gap').toFixed(3), einhand: +(haltung.filter(x => x.ein > 0.5).length / haltung.length).toFixed(2), knieInnen: knie.filter(x => x < -0.02).length, knieN: knie.length };
    });
    pruef('Haltung ohne Ball: Stock schräg (≥ 26°), obere Hand tief (≤ 0,92 m), Hände beidhändig ≥ 17 cm auseinander, teils einhändig', hb.wink >= 26 && hb.topH <= 0.92 && hb.gap >= 0.17 && hb.einhand > 0.03 && hb.einhand < 0.5, JSON.stringify(hb));
    pruef('Bewegungsfluss: keine Sprünge (Hände > 40 m/s; Füße > 40 m/s höchstens 2, vorher rund 30; Kelle > 45 m/s höchstens 3; Kopf > 25 m/s höchstens 2), keine X-Beine', hb.n > 10000 && hb.sp.hand === 0 && hb.sp.fuss <= 2 && hb.sp.kelle <= 3 && hb.sp.kopf <= 2 && hb.knieInnen === 0, JSON.stringify({ n: hb.n, sp: hb.sp, knieInnen: hb.knieInnen, knieN: hb.knieN, det: hb.det }));
  });

  // 5w) Gesicht: modelliertes Relief (Nase, Augenhöhlen mit Augapfel, Lippen, Kinn), feines Netz; Haarschale ohne Pol auf dem Scheitel
  await abschnitt('5w) Gesicht', async () => {
    const ge = await p.evaluate(() => {
      const F = window.__fps, g = F.kopfGeometrie(null), pos = g.getAttribute('position'), V = F.V3;
      // Vorderste Oberfläche in Richtung (nx, ny) auf der Einheitskugel: Punkt mit größtem z unter den Ecken nahe dieser Richtung
      const z = (nx, ny) => { let best = -1, bz = -9; const ziel = new V(nx, ny, Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))).normalize(), v = new V();
        for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const d = v.clone().normalize().dot(ziel); if (d > best) { best = d; bz = v.z; } } return bz; };
      const nase = z(0, -0.14), naseSeite = (z(0.12, -0.14) + z(-0.12, -0.14)) / 2, wange = (z(0.3, -0.14) + z(-0.3, -0.14)) / 2, auge = (z(0.33, 0.112) + z(-0.33, 0.112)) / 2, hoehle = (z(0.22, 0.13) + z(-0.22, 0.13)) / 2, braue = (z(0.31, 0.25) + z(-0.31, 0.25)) / 2;
      const hs = F.kopfGeometrie({ dick: 0.05, oben: 0.04, stirn: 1, nacken: 0.6, tolle: 0, ohr: 0.2, wirr: 0 }), hp = hs.getAttribute('position'); let oben = 0, v2 = new V(); for (let i = 0; i < hp.count; i++) { v2.fromBufferAttribute(hp, i); if (v2.clone().normalize().y > 0.999) oben++; }
      // Ohr: Muscheltiefe = Abstand der Außenfläche in der Mitte zum Rand (seitliche Richtung), linkes Ohr
      const og = F.ohrGeometrie(1), op = og.getAttribute('position'); let xs = []; for (let i = 0; i < op.count; i++) xs.push([op.getX(i), op.getY(i), op.getZ(i)]);
      const mx = xs.reduce((a, q) => a + q[1], 0) / xs.length, mz = xs.reduce((a, q) => a + q[2], 0) / xs.length, aussen = xs.filter(q => q[0] > 0.084), d = (q) => Math.hypot(q[1] - mx, q[2] - mz);
      const mitte = Math.max(...aussen.filter(q => d(q) < 0.006).map(q => q[0])), randX = Math.max(...aussen.map(q => q[0]));
      const ohrMuschel = +((randX - mitte) * 1000).toFixed(1);
      return { ohrMuschelMm: ohrMuschel, ecken: pos.count, naseSchmal: +((nase - naseSeite) * 100).toFixed(2), naseUeberWange: +((nase - wange) * 100).toFixed(2), augapfelUeberHoehlenrand: +((auge - hoehle) * 100).toFixed(2), braueUeberAuge: +((braue - auge) * 100).toFixed(2), haarPolOben: oben, haarRichtung: (() => {
        // Strähnen gekämmt: Helligkeit ändert sich quer zur Strähne (v) deutlich stärker als längs (u)
        const c = F.haarTextur().image, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, W = c.width; let lu = 0, lv = 0;
        for (let y = 0; y < W - 1; y += 3) for (let x = 0; x < W - 1; x += 3) { const i = (y * W + x) * 4; lu += Math.abs(d[i] - d[i + 4]); lv += Math.abs(d[i] - d[i + W * 4]); }
        return +(lv / lu).toFixed(2);
      })() };
    });
    pruef('Gesicht modelliert: Nase ≥ 2 cm über der Wange und schmal (≥ 1,9 cm über 12 % seitlich), Augapfel nicht eingesunken, Brauenbogen vor dem Auge, feines Netz; Haar ohne Pol auf dem Scheitel; Ohrmuschel ≥ 4 mm tief; Haar mit gekämmten Strähnen', ge.ecken > 8000 && ge.naseUeberWange >= 2 && ge.naseSchmal >= 1.9 && ge.augapfelUeberHoehlenrand > -0.3 && ge.braueUeberAuge > 0 && ge.haarPolOben < 3 && ge.ohrMuschelMm >= 4 && ge.haarRichtung >= 1.5,   /* ein Pol wären 47 deckungsgleiche Ecken */ JSON.stringify(ge));
  });

  // 6) Turnier: 8 Teams mit Gruppen, eigene Spiele als KI simuliert, bis zur Siegerehrung
  await abschnitt('6) Turnier', async () => {
  const tn = await p.evaluate(() => { const F = window.__fps, T = F.Turnier, L = F.TeamDB.liste.map(x => x.id); T.neu(L.slice(0, 8), L[0], true); let n = 0; let s; while ((s = T.naechstesSpiel()) && n < 200) { T.eintragen(s.id, T.simuliere(s.heim, s.gast, s.phase !== 'gruppe')); n++; } F.UI.turnierHub(); return { spiele: n, sieger: T.d.sieger, zustand: F.Spiel.zustand, beste: T.beste() }; });
  pruef('Turnier bis zur Siegerehrung', tn.sieger && tn.zustand === 'siegerehrung' && tn.spiele === 15, JSON.stringify({ spiele: tn.spiele, sieger: tn.sieger, zustand: tn.zustand, schuetze: tn.beste.sch && tn.beste.sch.name }));
  await p.evaluate(() => { for (let i = 0; i < 200; i++) window.__fps.Spiel.render(1 / 60, 0); });
  await p.click('[data-menue]'); await p.waitForTimeout(200);

  });
  // 7) Team-Editor und Import (mit bösartigen Werten)
  await abschnitt('7) Team-Editor und Import (mit bösartigen Werten)', async () => {
  await p.click('[data-m="teams"]'); await p.waitForTimeout(200); await p.click('[data-neu]'); await p.waitForTimeout(200);
  await p.fill('[data-t="name"]', 'Testteam <b>'); await p.fill('[data-t="kuerzel"]', 'tst'); await p.click('[data-save]'); await p.waitForTimeout(200);
  const ed = await p.evaluate(() => { const L = window.__fps.TeamDB.liste, x = L.find(t => t.name.startsWith('Testteam')); return { n: L.length, name: x && x.name, kz: x && x.kuerzel, html: document.querySelector('.teamRaster').innerHTML.includes('<b>') }; });
  pruef('Team-Editor speichert, HTML wird maskiert', ed.n === 13 && ed.kz === 'TST' && !ed.html, JSON.stringify(ed));
  fs.writeFileSync(require('path').join(require('os').tmpdir(), 'fps-import.json'), JSON.stringify({ teams: [{ id: '../x<script>', name: '<img src=x onerror=alert(1)>', kuerzel: 'toolong', primaer: 'javascript:1', sekundaer: '#12ab34', muster: 'böse', schuetzen: [{ name: 'A', nummer: 1e9, schuss: -5, technik: 'x', nerven: 500, hand: 'Q' }], torwart: { reflexe: null } }] }));
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-imp]')]); await fc.setFiles(require('path').join(require('os').tmpdir(), 'fps-import.json')); await p.waitForTimeout(400);
  const im = await p.evaluate(() => { const L = window.__fps.TeamDB.liste, x = L[L.length - 1]; return { n: L.length, id: x.id, name: x.name, kz: x.kuerzel, p: x.primaer, s: x.sekundaer, mu: x.muster, sp: x.schuetzen.length, s0: x.schuetzen[0], tw: x.torwart.reflexe, img: !!document.querySelector('.teamRaster img') }; });
  pruef('Import wird gesäubert', im.n === 14 && !im.img && im.p === '#3366cc' && im.s === '#12ab34' && im.mu === 'uni' && im.sp === 5 && im.s0.nummer === 99 && im.s0.schuss === 1 && im.s0.nerven === 100 && im.s0.hand === 'L' && !/[<>./]/.test(im.id), JSON.stringify(im));
  await p.click('[data-std]'); await p.waitForTimeout(200); await p.click('[data-zurueck]'); await p.waitForTimeout(150);

  });
  // 8) Tuning: Panel per T, Preset, Regeltests-Knopf, Live-Wert
  await abschnitt('8) Tuning', async () => {
  await p.keyboard.press('KeyT'); await p.waitForTimeout(350);
  await p.click('#tuning [data-preset="arcade"]'); const arc = await p.evaluate(() => window.__fps.Config.physik.maxSchuss);
  await p.evaluate(() => { document.querySelector('#tuning [data-tests]').closest('details').open = true; }); await p.click('#tuning [data-tests]'); const tt = await p.textContent('#testErgebnis');
  await p.click('#tuning [data-preset="realistisch"]'); const real = await p.evaluate(() => window.__fps.Config.physik.maxSchuss);
  pruef('Tuning-Panel', arc === 40 && real === 34 && /13\/13 bestanden/.test(tt), `arcade=${arc}, realistisch=${real}, ${tt.split('\n').pop()}`);
  await p.keyboard.press('KeyT');

  });
  // 9) Schnelles Spiel als Mensch: kompletter Versuch mit HUD-Texten, Pause, Einstellungen
  await abschnitt('9) Schnelles Spiel als Mensch', async () => {
  await p.click('[data-m="schnell"]'); await p.waitForTimeout(250); await p.click('[data-los]');
  await wf(() => window.__fps.Spiel.zustand === 'anlauf' && window.__fps.Spiel.menschSchiesst, null, 30000);
  const hud = await p.evaluate(() => ({ hinweis: document.getElementById('steuerHinweis').textContent, info: document.getElementById('hudInfo').textContent, stand: document.getElementById('hudStand').textContent, breit: document.getElementById('steuerHinweis').scrollWidth <= innerWidth }));
  pruef('HUD im Spiel', /Laufen/.test(hud.hinweis) && /Zorro/.test(hud.hinweis) && /Schütze/.test(hud.info) && hud.breit, JSON.stringify(hud).slice(0, 260));
  await p.keyboard.press('Escape'); await p.waitForTimeout(200); const pa = await p.evaluate(() => window.__fps.Spiel.pausiert && !!document.querySelector('[data-p="weiter"]'));
  await p.click('[data-p="weiter"]'); const pb = await p.evaluate(() => window.__fps.Spiel.pausiert);
  pruef('Pause', pa && !pb);
  await zumMenue();

  });
  pruef('Keine Konsolenfehler', logs.length === 0, logs.slice(0, 5).join(' || '));
  const fehl = erg.filter(x => !x.ok).length; console.log(`\n${erg.length - fehl}/${erg.length} Prüfungen bestanden`);
  await b.close(); process.exit(fehl ? 1 : 0);
})().catch(e => { console.log('ABBRUCH', e.message.split('\n')[0]); process.exit(2); });
