import test from 'node:test';
import assert from 'node:assert/strict';
import { FAHRBAR, MASCHINEN } from '../src/daten/maschinen.ts';
import { ARBEIT, BIO, FRUECHTE, KARTEN, SPIEL } from '../src/daten/spiel.ts';
import { FELD, HOFPLATZ, WEIDE_R, ix, karte, TOR, weg, WALD, WASSER, RAND } from '../src/karte.ts';
import * as K from '../src/kern/index.ts';
import type { Art, FruchtId, KartenId, Stand } from '../src/typen.ts';

const ALLE = Object.keys(KARTEN) as KartenId[], neu = (saatgut = 1, o = {}) => K.neuesSpiel({ saatgut, ...o });
const gesund = (s: Stand) => { for (const v of [s.geld, s.kredit, ...Object.values(s.lager), ...s.felder.map(f => f.boden), ...s.maschinen.map(m => m.zustand)]) assert.ok(Number.isFinite(v)); };

for (const id of ALLE) test(`Karte ${id}: Felder überschneiden sich nicht, liegen frei und sind trocken erreichbar`, () => {
  const k = karte(id), gesehen = new Set<number>();
  for (const f of k.felder) {
    for (const [x, y] of k.spur[f.id]) {
      assert.equal(k.T[ix(x, y)], FELD); assert.ok(!gesehen.has(ix(x, y)), f.n); gesehen.add(ix(x, y)); assert.ok(x !== 16 && y !== 16, f.n + ' liegt auf der Straße');
      for (const [a, b, c, d] of [[HOFPLATZ.x, HOFPLATZ.y, HOFPLATZ.b, HOFPLATZ.h], WEIDE_R]) assert.ok(!(x >= a && x < a + c && y >= b && y < b + d), f.n + ' liegt auf dem Hof');
    }
    const p = weg(k, TOR[0], TOR[1], ...k.spur[f.id][0]); assert.deepEqual(p.at(-1), k.spur[f.id][0]); assert.ok(!p.some(([x, y]) => k.T[ix(x, y)] === WASSER), f.n + ': Weg führt durchs Wasser');
  }
  assert.equal(new Set(k.felder.map(f => f.id)).size, k.felder.length); assert.ok(k.waldrand.length > 3 && k.gras.length > 10 && k.wege.length > 3);
  for (const [x, y] of [...k.haeuser, k.kirche]) assert.ok(k.T[ix(Math.floor(x), Math.floor(y))] !== WALD);
  assert.ok(weg(k, RAND[0], RAND[1], ...TOR).length < 25);
});
test('gleicher Zufallswert ergibt den gleichen Verlauf', () => { const a = neu(7), b = neu(7); K.vergehe(a, 500); K.vergehe(b, 500); assert.equal(JSON.stringify(a), JSON.stringify(b)); });
test('H1: ohne jeden Eingriff läuft der Hof zehn Jahre, auf jeder Karte und in jedem Szenario', () => {
  for (const karte of ALLE) for (const n of [1, 2]) { const s = neu(n, { karte }); K.vergehe(s, 3600); gesund(s); assert.ok(s.kredit < 60000, `${karte} Kredit ${s.kredit}`); assert.ok(s.geld > 0); assert.equal(s.zaehler.stundung || 0, 0, karte); assert.ok(s.ereignis, 'Ereignis wartet geduldig'); }
  for (const q of K.SZENARIEN) { const s = neu(3, { szenario: q.id, karte: q.karte }); K.vergehe(s, 3600); gesund(s); assert.ok(s.geld > SPIEL.dispo, q.id); assert.ok((s.zaehler.stundung || 0) < 6, q.id + ' Stundungen ' + s.zaehler.stundung); }
});
test('jede Frucht wird immer wieder geerntet, kein Feld hängt fest', () => {
  for (const k of Object.keys(FRUECHTE) as FruchtId[]) {
    const s = neu(3); for (const f of K.eigene(s)) K.setzeFolge(s, f.id, [k]); K.vergehe(s, 1800); const vorher = (s.zaehler['f_' + k] || 0) + (s.zaehler.futter || 0); K.vergehe(s, 720); assert.ok((s.zaehler['f_' + k] || 0) + (s.zaehler.futter || 0) > vorher, k);
  }
});
test('größeres Gerät braucht einen starken Traktor', () => {
  const s = neu(); s.geld = 1e6; s.lohn.rest = false; s.lohnarbeit = false; s.maschinen = s.maschinen.filter(m => K.typ(m).art !== 'grubber');
  K.kaufe(s, 'g7', 'neu'); K.vergehe(s, 360); assert.ok(s.stau.ps > 5); assert.ok(!s.jobs.some(j => j.art === 'boden')); K.kaufe(s, 't220', 'neu'); K.vergehe(s, 60); assert.ok(K.eigene(s).some(f => f.stufe !== 'stoppel'));
});
test('Kaufen und gleich wieder verkaufen bringt nie Gewinn', () => {
  const s = neu(5); for (const t in MASCHINEN) if (!MASCHINEN[t].nurAlt) { s.geld = 1e6; const g = s.geld; assert.ok(K.kaufe(s, t, 'neu')); K.verkaufeMaschine(s, s.maschinen.at(-1)!.id); assert.ok(s.geld < g + 13000, t); }
  for (let i = 0; i < 300; i++) { const a = K.neuesAngebot(s); s.gebraucht = [a]; s.geld = 1e6; K.kaufeGebraucht(s, a.nr); const m = s.maschinen.at(-1)!; assert.ok(K.wert(s, m) < a.preis, `${a.typ} ${a.preis} ${K.wert(s, m)}`); s.maschinen.pop(); }
});
test('Überholen lohnt nicht als Handel', () => { const s = neu(5); s.geld = 1e6; for (const m of [...s.maschinen]) { const w = K.wert(s, m), k = K.ueberholKosten(s, m); assert.ok(K.ueberhole(s, m.id)); assert.ok(K.wert(s, m) - w < k); } });
test('Leasing und Teilen: halber Preis, geteilte Maschinen sind zeitweise beim Nachbarn', () => {
  const s = neu(); s.geld = 1e6; const g = s.geld; K.kaufe(s, 'e7', 'geteilt'); assert.equal(g - s.geld, MASCHINEN.e7.preis / 2 - 3000 - 12000); const m = s.maschinen.at(-1)!; let weg = 0; for (let i = 0; i < 720; i++) { s.t += 1; if (K.beimNachbarn(s, m)) weg++; } assert.ok(weg > 180 && weg < 300);
  K.kaufe(s, 'e10', 'leasing'); assert.ok(Math.abs(K.leasingkosten(s) - MASCHINEN.e10.preis * SPIEL.leasing) < 1); assert.equal(K.wert(s, s.maschinen.at(-1)!), 0);
});
test('Gebrauchtangebote bleiben mindestens sechs Monate', () => { const s = neu(4), nr = s.gebraucht.map(a => a.nr); K.vergehe(s, 175); assert.ok(nr.every(n => s.gebraucht.some(a => a.nr === n))); K.vergehe(s, 720); assert.ok(s.gebraucht.length >= 5 && s.gebraucht.length <= 8); });
test('bei Regen wird nicht gedroschen, Gespanne bleiben stehen und machen danach weiter', () => {
  const s = neu(2); while (!s.felder.some(f => f.besitz && f.stufe === 'reif' && f.erledigt > 0.5)) K.vergehe(s, 0.25);
  s.regen = 1; s.wetterBis = s.t + 30; const f = s.felder.find(x => x.besitz && x.stufe === 'reif' && x.erledigt > 0.5)!, stand = f.erledigt; K.vergehe(s, 5); assert.equal(f.erledigt, stand); assert.ok(ARBEIT.ernte.trocken); s.regen = 0; K.vergehe(s, 1); assert.notEqual(f.erledigt, stand);
});
test('Anhänger beschleunigt die eigene Ernte', () => {
  const lauf = (mit: boolean) => { const s = neu(6); s.geld = 1e6; s.lohnarbeit = false; K.stelleEin(s); K.stelleEin(s); K.kaufe(s, 'e4', 'neu'); if (mit) K.kaufe(s, 'a8', 'neu'); let tage = 0, ab = false; for (let i = 0; i < 1000; i++) { K.vergehe(s, 0.25); if (s.jobs.some(j => j.typ === 'feld' && j.art === 'ernte' && j.phase === 'arbeit' && !j.steht)) tage++; ab ||= s.jobs.some(j => j.typ === 'abfuhr'); } assert.equal(ab, mit); return tage; }; assert.ok(lauf(true) < lauf(false));
});
test('Lohnarbeit und Nebenarbeit bringen Geld und lassen sich abschalten', () => {
  const s = neu(3); s.geld = 5e5; K.kaufe(s, 'e7', 'neu'); K.stelleEin(s); K.vergehe(s, 720); assert.ok(s.zaehler.lohnarbeit > 1000); assert.ok(s.zaehler.neben >= 3); assert.ok(s.maschinen.some(m => m.verdient > 0));
  const q = neu(3); q.lohnarbeit = q.nebenarbeit = false; K.vergehe(q, 720); assert.ok(!q.zaehler.lohnarbeit && !q.zaehler.neben);
});
test('Bio: Umstellung dauert zwei Jahre, kein Dünger, bessere Preise', () => {
  const s = neu(3); s.geld = 3e5; K.setzeBio(s, true); K.kaufe(s, 'k6', 'neu'); const p = K.preis(s, 'weizen'); K.vergehe(s, BIO.jahre * 360 + 31); assert.equal(s.bio.status, 'ja'); assert.ok(!s.jahre[0].aus['Dünger']); s.jahrArt = 'normal'; s.markt.weizen = 1; assert.ok(K.preis(s, 'weizen') > FRUECHTE.weizen.preis * 0.8 * BIO.preis); void p;
});
test('Milch, Hofladen und Biogas verbrauchen Vorräte und buchen Einnahmen', () => {
  const s = neu(3); s.geld = 2e6; K.baue(s, 'stall'); K.baue(s, 'laden'); K.baue(s, 'biogas'); assert.ok(K.setzeWare(s, 0, 'mehl') || s.sortiment[0] === 'mehl'); s.lager.klee = 200; s.lager.weizen = 50; s.lager.mais = 100; K.vergehe(s, 62); assert.ok(s.lager.klee < 200 && s.lager.weizen < 50 && s.lager.mais < 100); assert.ok(s.bilanz.ein.Milch > 0 && s.bilanz.ein.Hofladen > 0 && s.bilanz.ein.Biogasstrom > 0);
  assert.equal(K.setzeWare(neu(), 0, 'kaese'), false);
});
test('Verträge haben keine Frist und werden beim Verkauf zuerst bedient', () => {
  const s = neu(3); s.angebote = [{ nr: 1, kunde: 'Test', frucht: 'weizen', menge: 50, rest: 50, preis: 300, bonus: 1000, seit: s.t }]; assert.ok(K.nimmVertrag(s, 1)); s.lager.weizen = 30; K.verkaufe(s, 'weizen', 30); assert.equal(s.vertraege[0].rest, 20); s.t += 3600; s.lager.weizen = 40; const g = s.geld; K.verkaufe(s, 'weizen', 40); assert.equal(s.vertraege.length, 0); assert.ok(s.geld - g > 20 * 300 + 1000);
});
test('Verkaufsregel wartet auf den Preis', () => { const s = neu(3); s.gebaeude.lager = 3; s.verkauf = 'regel'; s.lager.weizen = 100; s.regeln.preis.weizen = 9999; K.vergehe(s, 28); assert.equal(s.lager.weizen, 100); s.regeln.preis.weizen = 1; K.vergehe(s, 31); assert.equal(s.lager.weizen, 0); });
test('Ereignisse: jede Antwort funktioniert und nichts läuft ab', () => { for (const e of K.EREIGNISSE) e.a.forEach((_, i) => { const s = neu(i + 1); s.ereignis = e.id; K.vergehe(s, 400); assert.equal(s.ereignis, e.id); assert.ok(K.antworte(s, i)); assert.equal(s.ereignis, null); gesund(s); }); });
test('Leute lernen dazu und arbeiten schneller', () => { const s = neu(3), e = s.leute[0].erf; K.vergehe(s, 720); assert.ok(s.leute[0].erf > e); assert.ok(K.personFaktor({ ...s.leute[0], erf: 1 }, 'x') > K.personFaktor({ ...s.leute[0], erf: 0 }, 'x')); assert.equal(K.entlasse(s, s.leute[0].id), false); });
test('Verwalter handelt nur mit Erlaubnis und unter seinem Limit', () => { const s = neu(3); K.vergehe(s, 1080); assert.equal(s.zaehler.gekauft || 0, 0); s.regeln.verwalter = true; s.regeln.limit = 9000; K.vergehe(s, 720); assert.ok((s.zaehler.gekauft || 0) > 0); assert.ok(s.geld > 0); });
test('Hofübergabe nimmt Vorteil und Chronik mit und beginnt neu', () => {
  const s = neu(3); s.kredit = 0; s.t = 3700; s.beginn = 0; for (const f of s.felder) f.besitz = 'kauf'; assert.ok(K.kannUebergeben(s)); s.chronik.push({ t: 1, text: 'x', gen: 1 }); const n = K.uebergib(s, 'kapital', 'marsch'); assert.equal(n.gen, 2); assert.equal(n.karte, 'marsch'); assert.equal(n.geld, SPIEL.start.geld + 60000); assert.ok(n.t >= s.t); assert.ok(n.chronik.some(c => c.text === 'x')); assert.ok(!K.kannUebergeben(n)); K.vergehe(n, 1100); gesund(n); assert.ok(n.zaehler.ernte > 3);
  const h = K.uebergib(s, 'halle', 'bergland'); assert.equal(h.maschinen.length, 9); K.vergehe(h, 400); gesund(h);
});
test('leeres Konto beendet nichts, die Bank stundet', () => { const s = neu(); s.geld = -30000; const k = s.kredit; K.vergehe(s, 31); assert.ok(s.kredit > k && s.geld > SPIEL.dispo); });
test('Nachholen nach der Pause ist auf ein Jahr begrenzt', () => { const s = neu(), t = s.t, r = K.nachholen(s, 86400 * 30)!; assert.equal(r.tage, 360); assert.ok(Math.abs(s.t - t - 360) < 0.01); assert.equal(K.nachholen(s, 2), null); });
test('Spielstand übersteht Speichern und Laden; Fremdes wird verworfen', () => { const s = neu(4); K.vergehe(s, 400); const l = K.lade(JSON.parse(JSON.stringify(s)))!; K.vergehe(s, 300); K.vergehe(l, 300); assert.equal(l.geld, s.geld); for (const x of [null, 5, {}, { v: 99, felder: [], maschinen: [] }]) assert.equal(K.lade(x), null); });
test('ein Stand aus dem Prototyp lädt weiter', async () => {
  const { readFileSync } = await import('node:fs'); const alt = JSON.parse(readFileSync(new URL('./prototyp-stand.json', import.meta.url), 'utf8')); const s = K.lade(alt)!; assert.ok(s); assert.equal(s.geld, alt.geld); assert.equal(K.flaeche(s), alt.felder.filter((f: any) => f.besitz).reduce((n: number, f: any) => n + karte('boerde').spur[f.id].length, 0)); assert.equal(s.leute.length, alt.leute); K.vergehe(s, 720); gesund(s); assert.ok(s.zaehler.ernte > 3);
});
test('jede Maschinenart hat eine Aufgabe und jeder Traktor im Handel zieht etwas', () => { const arten = new Set(Object.values(MASCHINEN).map(m => m.art)); assert.equal(arten.size, 15); for (const m of Object.values(MASCHINEN)) if (!FAHRBAR.includes(m.art as Art)) assert.ok(Object.values(MASCHINEN).some(t => t.art === 'traktor' && t.ps >= m.ps), m.n); });
test('der Rat ist immer brauchbar: ausführbar oder ohne Knopf, und nie Sparen bei vollem Konto', () => {
  for (const karte of ALLE) { const s = neu(9, { karte }); for (let i = 0; i < 120; i++) { K.vergehe(s, 30); const v = K.vorschlag(s), g = s.geld; assert.ok(v.titel && v.text); if (v.tu) { assert.ok(v.kosten <= s.geld, v.titel); assert.ok(v.tu(), v.titel + ' ' + v.text); assert.ok(s.geld <= g + 100000); } s.geld = Math.max(s.geld, i > 60 ? 2e6 : 0); if (s.geld >= 2e6) assert.ok(!K.vorschlag(s).text.includes('Sparen'), v.text); } gesund(s); }
});
test('20 Hofjahre bringen regelmäßig Neues (H4)', async () => {
  const { spiele, STILE } = await import('../sim/bot.ts'); const { s, verlauf } = spiele(11, STILE[2], 20); let still = 0, laengste = 0, vor = ''; for (const v of verlauf) { const jetzt = [v.ha, v.masch, v.ziele, v.leute].join(); still = jetzt === vor ? still + 1 : 0; laengste = Math.max(laengste, still); vor = jetzt; } assert.ok(laengste <= 4, `${laengste} Jahre ohne Neues`); assert.ok(Object.keys(s.ziele).length >= 15);
});
test('das Feldschild sagt in jeder Lage etwas Kurzes und Passendes', () => {
  const s = neu(8), arten = new Set<string>(); K.setzeFolge(s, 'garten', ['klee', 'kartoffel']);
  for (let i = 0; i < 1440; i++) { K.vergehe(s, 1); for (const f of K.eigene(s)) { const k = K.kurzstatus(s, f); assert.ok(k.frucht && k.text && k.text.length <= 28, k.text); assert.ok(k.anteil >= 0 && k.anteil <= 1.0001, `${k.text} ${k.anteil}`); assert.ok(!/undefined|NaN/.test(k.text)); arten.add(k.art); if (s.jobs.some(j => j.typ === 'feld' && j.feld === f.id)) assert.equal(k.art, 'arbeit'); } }
  assert.equal(arten.size, 4);
});
