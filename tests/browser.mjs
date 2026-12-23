// Browsertest: node tests/browser.mjs [chromium|firefox|webkit]. Braucht vorher `npm run build`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as pw from 'playwright';
import { preview } from 'vite';
const name = process.argv[2] || 'chromium', server = await preview({ preview: { port: 4199, strictPort: true }, logLevel: 'error' }), url = 'http://localhost:4199/#debug';
const browser = await pw[name].launch(process.env.BROWSER_PFAD ? { executablePath: process.env.BROWSER_PFAD } : {});
let schritte = 0; const ok = t => { schritte++; console.log('  ok', t); };
try {
  for (const [art, width, height] of [['PC', 1280, 800], ['neben dem Chat', 700, 800], ['Handy', 390, 844], ['kleines Handy', 360, 640]]) {
    const kontext = await browser.newContext({ viewport: { width, height } }), p = await kontext.newPage(), fehler = [], fremd = [];
    p.on('pageerror', e => fehler.push(e.message)); p.on('console', m => m.type() === 'error' && fehler.push(m.text())); p.on('request', q => { if (!/^(http:\/\/localhost|data:|blob:)/.test(q.url())) fremd.push(q.url()); });
    const hof = f => p.evaluate(f); await p.goto(url); await p.click('#dialog .gross'); assert.ok(await p.isHidden('#dialog'));
    assert.equal(await hof(() => [__hof.an.schilder, document.querySelector('main').classList.contains('zu')].join()), 'true,true', 'Start: Schilder an, Menü zu'); const t0 = await hof(() => __hof.s.t); await p.waitForTimeout(1500); assert.ok(await hof(() => __hof.s.t) > t0 + 0.5, 'Zeit läuft');
    // Feld auf der Karte antippen, Fruchtfolge ändern
    await p.click('[data-a=tippWeg]'); const xy = await hof(() => { const { sicht: v, zentriere } = __hof; zentriere(14, 14); const r = document.getElementById('cv').getBoundingClientRect(); return [r.left + v.w / 2, r.top + v.h / 2]; }); await p.mouse.click(xy[0], xy[1]); assert.equal(await p.innerText('#tafel h2'), 'Lange Breite'); await p.selectOption('#slot3', 'kartoffel'); assert.equal(await hof(() => __hof.s.felder.find(f => f.id === 'lang').folge.at(-1)), 'kartoffel'); await p.click('[data-a^="frucht:1"]'); assert.equal(await hof(() => __hof.s.felder.find(f => f.id === 'lang').folge.join()), 'bohne,weizen,klee');
    // Alle Tafeln: nichts läuft über den Rand
    await hof(() => { const { s, K } = __hof; s.geld = 9e5; for (const k of ['stall', 'laden', 'lager']) K.baue(s, k); __hof.auffrischen(true); });
    for (const [r, us] of [['felder', []], ['maschinen', ['halle', 'gebraucht', 'haendler']], ['hof', ['leute', 'gebaeude', 'zweige']], ['buero', ['markt', 'bank', 'regeln']], ['ziele', ['ziele', 'chronik', 'spiel']]]) {
      await p.click(`#reiter [data-a="reiter:${r}"]`); if (r === 'felder' && await p.isHidden('#tafel')) await p.click('#reiter [data-a="reiter:felder"]');
      for (const u of us.length ? us : ['']) { if (u) await p.click(`[data-a="unter:${u}"]`); const breit = await hof(() => [...document.querySelectorAll('#tafel *')].filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1 && !e.closest('.bilder') && !/INPUT|SELECT/.test(e.tagName)).map(e => e.textContent.slice(0, 40))); assert.deepEqual(breit, [], `${art} ${r}/${u}`); }
    }
    assert.ok(await hof(() => document.documentElement.scrollWidth <= innerWidth), 'kein seitliches Scrollen');
    // Maschine kaufen, benennen, lackieren, begleiten
    await p.click('#reiter [data-a="reiter:maschinen"]'); await p.click('[data-a="unter:haendler"]'); await p.click('[data-a="kauf:t130:neu"]'); await p.click('[data-a="unter:halle"]'); const neu = await hof(() => __hof.s.maschinen.at(-1).id); await p.click(`[data-a="maschine:${neu}"]`); await p.fill('#mname', '<b>Trude</b>'); await p.press('#mname', 'Tab'); await p.click(`[data-a^="lack:${neu}:#7a4a8f"]`); assert.equal(await hof(() => __hof.s.maschinen.at(-1).name), '<b>Trude</b>'); assert.ok(!(await hof(() => document.querySelector('#tafel b')?.textContent === 'Trude')), 'Namen werden als Text gezeigt'); await p.click(`#tafel [data-a="folge:${neu}"]`); assert.ok(await p.isVisible('#folgen')); await p.click('[data-a=folgeEnde]');
    // Zuschauen und zurück
    await p.click('[data-a=kino] >> nth=0'); assert.ok(await p.isHidden('header')); await p.waitForTimeout(300); await p.click('#kinoende'); assert.ok(await p.isVisible('header'));
    // Ereignis beantworten
    await hof(() => { __hof.s.ereignis = 'hund'; __hof.auffrischen(true); }); await p.click('[data-a=ereignis]'); await p.click('[data-a="antwort:0"]'); assert.equal(await hof(() => __hof.s.zaehler.hund), 1);
    // Sicherung: exportieren, verändern, wieder einspielen
    const holReiter = async r => { await p.click(`#reiter [data-a="reiter:${r}"]`); if (await p.isHidden('#tafel')) await p.click(`#reiter [data-a="reiter:${r}"]`); };
    await holReiter('ziele'); await p.click('[data-a="unter:spiel"]'); await p.click('[data-a=sichern]'); const text = await p.inputValue('#sicherung'); const geld = await hof(() => { const g = __hof.s.geld; __hof.s.geld = 1; return g; }); await p.fill('#einspielen', 'Unsinn'); await p.click('[data-a=spieleEin]'); assert.match(await p.innerText('#dialog'), /keine gültige Sicherung/); await p.fill('#einspielen', text); await p.click('[data-a=spieleEin]'); assert.ok(Math.abs(await hof(() => __hof.s.geld) - geld) < 3000);
    // Chronikbild, Hofübergabe, neues Szenario
    await hof(() => { __hof.foto(); Object.assign(__hof.s, { kredit: 0, t: 3700 }); for (const f of __hof.s.felder) f.besitz = 'kauf'; __hof.auffrischen(true); }); await holReiter('ziele'); await p.click('[data-a="unter:chronik"]'); assert.ok(await p.locator('.bilder img').count() >= 1); await p.click('[data-a="unter:ziele"]'); await p.click('[data-a=uebergabe]'); await p.click('[data-a="vorteil:ruf"]'); await p.click('[data-a="zielKarte:marsch"]'); await p.click('[data-a=uebergib]'); assert.deepEqual(await hof(() => [__hof.s.gen, __hof.s.karte]), [2, 'marsch']);
    // Wiederkommen nach einer Stunde
    await p.waitForTimeout(100); await p.goto('about:blank'); await p.goto('http://localhost:4199/muster.html'); await hof(() => { const k = 'hofhalm_stand_1', r = JSON.parse(localStorage[k]); r.zeit -= 3600e3; localStorage[k] = JSON.stringify(r); }); await p.goto(url); await p.waitForSelector('#dialog h2'); assert.match(await p.innerText('#dialog'), /360 Tage/); await p.click('#dialog .gross'); assert.equal(await hof(() => __hof.s.gen), 2);
    await holReiter('ziele'); await p.click('[data-a="unter:spiel"]'); await p.click('[data-a=neuwahl]'); await p.click('[data-a="neuArt:biohof"]'); await p.click('[data-a="neuPlatz:2"]'); await p.click('[data-a=neu]'); assert.deepEqual(await hof(() => [__hof.s.szenario, __hof.s.karte, __hof.s.bio.status]), ['biohof', 'bergland', 'ja']); assert.ok(await hof(() => !!localStorage.hofhalm_stand_1), 'Platz 1 bleibt erhalten');
    // Spielstand aus dem Prototyp
    const alt = readFileSync(new URL('./prototyp-stand.json', import.meta.url), 'utf8'); await p.goto('http://localhost:4199/muster.html'); await p.evaluate(a => { localStorage.clear(); localStorage.hof_spielstand_v1 = JSON.stringify({ s: JSON.parse(a), zeit: Date.now(), tempo: 1 }); }, alt); await p.goto(url); await p.waitForTimeout(400); assert.ok(await p.isHidden('#dialog')); assert.equal(await hof(() => __hof.s.leute.length), JSON.parse(alt).leute);
    assert.deepEqual(fehler, [], 'keine Fehler'); assert.deepEqual(fremd, [], 'keine Abrufe von fremden Servern'); await kontext.close(); ok(`${art} (${width} × ${height})`);
  }
  console.log(`${name}: ${schritte} Größen geprüft`);
} finally { await browser.close(); server.httpServer.close(); }
process.exit(0);
