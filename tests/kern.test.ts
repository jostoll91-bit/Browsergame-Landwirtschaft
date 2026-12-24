import test from 'node:test';
import assert from 'node:assert/strict';
import { FAHRBAR, MASCHINEN } from '../src/daten/maschinen.ts';
import { ARBEIT, BIO, FRUECHTE, KARTEN, SPIEL } from '../src/daten/spiel.ts';
import { FELD, HOFPLATZ, WEIDE_R, ix, karte, TOR, weg, WALD, WASSER } from '../src/karte.ts';
import * as K from '../src/kern/index.ts';
import type { Art, FruchtId, KartenId, Stand } from '../src/typen.ts';

const ALLE = Object.keys(KARTEN) as KartenId[], neu = (saatgut = 1, o = {}) => { const s = K.neuesSpiel({ saatgut, ...o }); s.stufe = 8; return s; }, frisch = (saatgut = 1, o = {}) => K.neuesSpiel({ saatgut, ...o });
const gesund = (s: Stand) => { for (const v of [s.geld, s.kredit, ...Object.values(s.lager), ...s.felder.map(f => f.boden), ...s.maschinen.map(m => m.zustand)]) assert.ok(Number.isFinite(v)); };

for (const id of ALLE) for (const land of [0, 1, 2]) test(`Karte ${id}, Ausbau ${land}: Felder überschneiden sich nicht, liegen frei und sind trocken erreichbar`, () => {
  const k = karte({ karte: id, land }), gesehen = new Set<number>();
  for (const f of k.felder) {
    for (const [x, y] of k.spur[f.id]) {
      assert.equal(k.T[ix(x, y)], FELD); assert.ok(!gesehen.has(ix(x, y)), f.n); gesehen.add(ix(x, y)); assert.ok(x !== 16 && y !== 16, f.n + ' liegt auf der Straße');
      for (const [a, b, c, d] of [[HOFPLATZ.x, HOFPLATZ.y, HOFPLATZ.b, HOFPLATZ.h], WEIDE_R]) assert.ok(!(x >= a && x < a + c && y >= b && y < b + d), f.n + ' liegt auf dem Hof');
    }
    const p = weg(k, TOR[0], TOR[1], ...k.spur[f.id][0]); assert.deepEqual(p.at(-1), k.spur[f.id][0]); assert.ok(!p.some(([x, y]) => k.T[ix(x, y)] === WASSER), f.n + ': Weg führt durchs Wasser');
  }
  assert.equal(new Set(k.felder.map(f => f.id)).size, k.felder.length); assert.ok(k.waldrand.length > 3 && k.gras.length > 10 && k.wege.length > 3);
  for (const [x, y] of [...k.haeuser, k.kirche]) assert.ok(k.T[ix(Math.floor(x), Math.floor(y))] !== WALD);
  assert.ok(weg(k, k.rand[0], k.rand[1], ...TOR).length < 40); assert.equal(k.felder.length, karte(id).felder.length + land * 6);
  for (let y = 0; y < 34; y++) for (let x = 0; x < 34; x++) if (x !== 16 && y !== 16) assert.equal(k.T[ix(x, y)], karte(id).T[ix(x, y)], 'altes Land bleibt');
  for (const [x, y] of Object.values(k.orte)) for (const [a, b] of [[0.2, 0.2], [1.7, 0.2], [0.2, 1.7], [1.7, 1.7]]) assert.ok(![FELD, WASSER].includes(k.T[ix(Math.floor(x + a), Math.floor(y + b))]), `Dorfprojekt bei ${x},${y}`);
});
test('gleicher Zufallswert ergibt den gleichen Verlauf', () => { const a = neu(7), b = neu(7); K.vergehe(a, 500); K.vergehe(b, 500); assert.equal(JSON.stringify(a), JSON.stringify(b)); });
test('H1: ohne jeden Eingriff läuft der Hof zehn Jahre, auf jeder Karte und in jedem Szenario', () => {
  for (const karte of ALLE) for (const n of [1, 2]) { const s = frisch(n, { karte }); K.vergehe(s, 3600); gesund(s); assert.ok(s.kredit < 60000, `${karte} Kredit ${s.kredit}`); assert.ok(s.geld > 0); assert.equal(s.zaehler.stundung || 0, 0, karte);  }
  for (const q of K.SZENARIEN) { const s = frisch(3, { szenario: q.id, karte: q.karte }); K.vergehe(s, 3600); gesund(s); assert.ok(s.geld > SPIEL.dispo, q.id); assert.ok((s.zaehler.stundung || 0) < 6, q.id + ' Stundungen ' + s.zaehler.stundung); }
});
test('jede Frucht wird immer wieder geerntet, kein Feld hängt fest', () => {
  for (const k of Object.keys(FRUECHTE) as FruchtId[]) {
    const s = neu(3); for (const f of K.eigene(s)) K.setzeFolge(s, f.id, [k]); K.vergehe(s, 1800); const vorher = (s.zaehler['f_' + k] || 0) + (s.zaehler.futter || 0); K.vergehe(s, 720); assert.ok((s.zaehler['f_' + k] || 0) + (s.zaehler.futter || 0) > vorher, k);
  }
});
test('größeres Gerät braucht einen starken Traktor', () => {
  const s = neu(); s.geld = 1e6; s.lohn.rest = false; s.lohnarbeit = false; s.maschinen = s.maschinen.filter(m => K.typ(m).art !== 'boden');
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
  const lauf = (mit: boolean) => { const s = neu(6); s.geld = 1e6; s.lohnarbeit = false; K.stelleEin(s); K.stelleEin(s); K.kaufe(s, 'e4', 'neu'); if (mit) K.kaufe(s, 'c8', 'neu'); let tage = 0, ab = false; for (let i = 0; i < 1000; i++) { K.vergehe(s, 0.25); if (s.jobs.some(j => j.typ === 'feld' && j.art === 'ernte' && j.phase === 'arbeit' && !j.steht)) tage++; ab ||= s.jobs.some(j => j.typ === 'abfuhr'); } assert.equal(ab, mit); return tage; }; assert.ok(lauf(true) < lauf(false));
});
test('Lohnarbeit und Nebenarbeit bringen Geld und lassen sich abschalten', () => {
  const s = neu(3); s.geld = 5e5; K.kaufe(s, 'e7', 'neu'); K.stelleEin(s); K.vergehe(s, 720); assert.ok(s.zaehler.lohnarbeit > 1000); assert.ok(s.zaehler.neben >= 3); assert.ok(s.maschinen.some(m => m.verdient > 0));
  const q = neu(3); q.lohnarbeit = q.nebenarbeit = false; K.vergehe(q, 720); assert.ok(!q.zaehler.lohnarbeit && !q.zaehler.neben);
});
test('Bio: Umstellung dauert zwei Jahre, kein Dünger, bessere Preise', () => {
  const s = neu(3); s.geld = 3e5; K.setzeBio(s, true); const p = K.preis(s, 'weizen'); K.vergehe(s, BIO.jahre * 360 + 31); assert.equal(s.bio.status, 'ja'); assert.ok(!s.jahre[0].aus['Dünger']); s.jahrArt = 'normal'; s.markt.weizen = 1; assert.ok(K.preis(s, 'weizen') > FRUECHTE.weizen.preis * 0.8 * BIO.preis); void p;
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
test('Verwalter handelt nur mit Erlaubnis und unter seinem Limit', () => { const s = neu(3); K.vergehe(s, 1080); assert.equal(s.zaehler.gekauft || 0, 0); s.regeln.verwalter = true; s.regeln.limit = 40000; K.vergehe(s, 720); assert.ok((s.zaehler.gekauft || 0) > 0); assert.ok(s.geld > 0); });
test('Hofübergabe nimmt Vorteil und Chronik mit und beginnt neu', () => {
  const s = neu(3); s.kredit = 0; s.t = 3700; s.beginn = 0; for (const f of s.felder) f.besitz = 'kauf'; assert.ok(K.kannUebergeben(s)); s.chronik.push({ t: 1, text: 'x', gen: 1 }); const n = K.uebergib(s, 'kapital', 'marsch'); assert.equal(n.gen, 2); assert.equal(n.karte, 'marsch'); assert.equal(n.geld, SPIEL.start.geld + 60000); assert.ok(n.t >= s.t); assert.ok(n.chronik.some(c => c.text === 'x')); assert.ok(!K.kannUebergeben(n)); K.vergehe(n, 1100); gesund(n); assert.ok(n.zaehler.ernte > 3);
  const h = K.uebergib(s, 'halle', 'bergland'); assert.equal(h.maschinen.length, 8); K.vergehe(h, 400); gesund(h);
});
test('leeres Konto beendet nichts, die Bank stundet', () => { const s = neu(); s.geld = -30000; const k = s.kredit; K.vergehe(s, 31); assert.ok(s.kredit > k && s.geld > SPIEL.dispo); });
test('Nachholen nach der Pause ist auf ein Jahr begrenzt', () => { const s = neu(), t = s.t, r = K.nachholen(s, 86400 * 30)!; assert.equal(r.tage, 360); assert.ok(Math.abs(s.t - t - 360) < 0.01); assert.equal(K.nachholen(s, 2), null); });
test('Spielstand übersteht Speichern und Laden; Fremdes wird verworfen', () => { const s = neu(4); K.vergehe(s, 400); const l = K.lade(JSON.parse(JSON.stringify(s)))!; K.vergehe(s, 300); K.vergehe(l, 300); assert.equal(l.geld, s.geld); for (const x of [null, 5, {}, { v: 99, felder: [], maschinen: [] }]) assert.equal(K.lade(x), null); });
test('ein Stand aus dem Prototyp lädt weiter', async () => {
  const { readFileSync } = await import('node:fs'); const alt = JSON.parse(readFileSync(new URL('./prototyp-stand.json', import.meta.url), 'utf8')); const s = K.lade(alt)!; assert.ok(s); assert.equal(s.geld, alt.geld); assert.equal(K.flaeche(s), alt.felder.filter((f: any) => f.besitz).reduce((n: number, f: any) => n + karte('boerde').spur[f.id].length, 0)); assert.equal(s.leute.length, alt.leute); K.vergehe(s, 720); gesund(s); assert.ok(s.zaehler.ernte > 3);
});
test('jede Maschinenart hat eine Aufgabe und jeder Traktor im Handel zieht etwas', () => { const arten = new Set(Object.values(MASCHINEN).map(m => m.art)); assert.equal(arten.size, 7); assert.ok(Object.keys(MASCHINEN).length <= 28); for (const m of Object.values(MASCHINEN)) if (!FAHRBAR.includes(m.art as Art)) assert.ok(Object.values(MASCHINEN).some(t => t.art === 'traktor' && t.ps >= m.ps), m.n); });
test('der Rat ist immer brauchbar: ausführbar oder ohne Knopf, und nie Sparen bei vollem Konto', () => {
  for (const karte of ALLE) { const s = neu(9, { karte }); for (let i = 0; i < 120; i++) { K.vergehe(s, 30); const v = K.vorschlag(s), g = s.geld; if (!v) continue; assert.ok(v.titel && v.warum && v.nutzen && v.warten && v.was?.n, v.id); if (v.kosten) assert.ok(v.was!.n.length > 3); if (v.tu) { assert.ok(v.kosten <= s.geld, v.titel); assert.ok(v.tu(), v.titel); assert.ok(s.geld <= g + 100000); } s.geld = Math.max(s.geld, i > 60 ? 2e6 : 0); if (s.geld >= 2e6) assert.ok(!/fehlen noch|knapp/.test(K.vorschlag(s)?.nutzen || ''), v.id); } gesund(s); }
});
test('20 Hofjahre bringen regelmäßig Neues (H4)', async () => {
  const { spiele, STILE } = await import('../sim/bot.ts'); const { s, verlauf } = spiele(11, STILE[2], 20); let still = 0, laengste = 0, vor = ''; for (const v of verlauf) { const jetzt = [v.ha, v.masch, v.ziele, v.leute].join(); still = jetzt === vor ? still + 1 : 0; laengste = Math.max(laengste, still); vor = jetzt; } assert.ok(laengste <= 4, `${laengste} Jahre ohne Neues`); assert.ok(Object.keys(s.ziele).length >= 15);
});
test('das Feldschild sagt in jeder Lage etwas Kurzes und Passendes', () => {
  const s = neu(8), arten = new Set<string>(); K.setzeFolge(s, 'garten', ['klee', 'kartoffel']);
  for (let i = 0; i < 1440; i++) { K.vergehe(s, 1); for (const f of K.eigene(s)) { const k = K.kurzstatus(s, f); assert.ok(k.frucht && k.text && k.text.length <= 28, k.text); assert.ok(k.anteil >= 0 && k.anteil <= 1.0001, `${k.text} ${k.anteil}`); assert.ok(!/undefined|NaN/.test(k.text)); arten.add(k.art); if (s.jobs.some(j => j.typ === 'feld' && j.feld === f.id)) assert.equal(k.art, 'arbeit'); } }
  assert.equal(arten.size, 4);
});
test('Hofstufen: frisch gibt es nur Felder und wenige Maschinen, Neues kommt einzeln und mit Abstand', () => {
  const s = frisch(5); assert.equal(s.stufe, 1); for (const k of ['pacht', 'drescher', 'leute', 'buero', 'bio'] as const) assert.ok(!K.frei(s, k)); assert.ok(!K.fruchtFrei(s, 'kartoffel') && K.fruchtFrei(s, 'weizen')); assert.ok(Object.keys(MASCHINEN).filter(t => K.modellFrei(s, t)).length <= 12);
  s.zaehler.ernte = 1; s.zaehler.neuland = 1; K.pruefeStufe(s); assert.equal(s.stufe, 2, 'nie zwei Stufen auf einmal'); assert.ok(s.stufeNeu); s.t += SPIEL.stufenAbstand + 1; K.pruefeStufe(s); assert.equal(s.stufe, 3);
  for (let i = 1; i < K.STUFEN.length; i++) assert.ok(K.STUFEN[i].neu.length > 40 && K.STUFEN[i - 1].ziel);
});
test('Hofstufen sind durch normales Spielen erreichbar', async () => { const { spiele, STILE } = await import('../sim/bot.ts'); for (const karte of ALLE) { const { verlauf } = spiele(12, STILE[2], 16, { karte }); assert.ok(verlauf.at(-1)!.stufe >= 8, karte); assert.ok(verlauf[5].stufe >= 4, `${karte}: Jahr 6 Stufe ${verlauf[5].stufe}`); } });
test('ein Stand aus Fassung 2 wird übernommen: Maschinen zusammengefasst, nichts Genutztes gesperrt', async () => {
  const { readFileSync } = await import('node:fs'), alt = JSON.parse(readFileSync(new URL('./stand-fassung2.json', import.meta.url), 'utf8')), s = K.lade(structuredClone(alt))!; assert.ok(s); assert.equal(s.v, K.VERSION); assert.ok(s.maschinen.every(m => MASCHINEN[m.typ])); assert.ok(s.geld >= alt.geld);
  assert.equal(s.maschinen.filter(m => K.fahrbar(m)).length, alt.maschinen.filter((m: any) => /^[tre]\d/.test(m.typ)).length, 'Traktoren und Erntemaschinen bleiben alle'); assert.ok(s.maschinen.some(m => m.name === 'Trude')); for (const k in s.gebaeude) if ((s.gebaeude as any)[k]) assert.ok(K.bauFrei(s, k as any), k);
  assert.ok(!s.stufeNeu); K.vergehe(s, 720); gesund(s); assert.ok(s.zaehler.ernte > (alt.zaehler.ernte || 0)); assert.deepEqual(K.lade(JSON.parse(JSON.stringify(s)))!.maschinen.length, s.maschinen.length);
});
test('Ereignisse zeigen ihre Wirkung vorher und nachher gleich an', () => {
  for (const e of K.EREIGNISSE) e.a.forEach((a, i) => { const s = neu(i + 3); s.ereignis = e.id; s.geld = 50000; const g = s.geld, vor = K.vorschau(s, i); assert.equal(s.geld, g); assert.equal(s.ereignis, e.id); const r = K.antworte(s, i)!; assert.ok(r.folge, e.id); if (!a.zufall) assert.deepEqual(r.wirkung, vor, e.id); if (a.geld) assert.ok(r.wirkung.some(w => w.text.includes('€'))); });
  const s = neu(1); s.ruf = 0; const teuer = K.abstand(s, s.felder.find(f => !f.besitz)!); s.ruf = 100; assert.ok(K.abstand(s, s.felder.find(f => !f.besitz)!) < teuer * 0.8, 'Ruf macht Land günstiger');
});
test('ein wartendes Feld erklärt sich, und „So lassen“ gilt ein Jahr', () => {
  const s = neu(3); s.lohn.rest = false; s.maschinen = s.maschinen.filter(m => K.typ(m).art !== 'pflege'); let w = null; for (let i = 0; i < 90 && !w; i++) { K.vergehe(s, 1); for (const f of K.eigene(s)) if (f.offen === 'duengen' || f.offen === 'pflege') w = K.warum(s, f); } assert.ok(w); assert.match(w!.grund, /kein eigenes Gerät/); assert.match(w!.folge, /%/); assert.ok(w!.dann);
  s.geld = 3e5; const v = K.vorschlag(s)!; assert.ok(v); K.legeWeg(s, v.id); assert.notEqual(K.vorschlag(s)?.id, v.id); s.t += 361; assert.ok(!(s.stumm[v.id] > s.t));
});
test('das Stufenziel meldet sich nur, wenn das Geld reicht oder ein Jahr vergangen ist', () => {
  const s = frisch(4); s.stufe = 6; s.gebaeude.solar = 1; s.geld = 5000; assert.ok(K.zielZeigen(s)); const z = K.zielSchritt(s)!; assert.equal(z.ort, 'hof'); assert.ok(!z.reicht); assert.match(z.text, /Hofladen für 32\.000 €.*fehlen noch 27\.000 €/);
  K.zielWeg(s); assert.ok(!K.zielZeigen(s)); s.t += 200; assert.ok(!K.zielZeigen(s), 'ohne Geld bleibt es still');
  s.geld = 4e5; assert.ok(K.zielSchritt(s)!.reicht); assert.ok(K.zielZeigen(s), 'sobald das Geld reicht, einmal melden'); K.zielWeg(s); s.t += 300; assert.ok(!K.zielZeigen(s), 'danach nicht wieder drängen'); s.t += 61; assert.ok(K.zielZeigen(s), 'nach einem Jahr wieder');
  for (let i = 1; i <= 7; i++) { s.stufe = i; const q = K.zielSchritt(s); if (i === 1) assert.equal(q, null); else if (q) assert.ok(q.kosten > 0 && q.text.includes('€')); } s.stufe = 10; assert.ok(!K.zielZeigen(s));
  const alt = JSON.parse(JSON.stringify(s)); delete alt.zielRuhe; delete alt.zielReif; assert.equal(K.lade(alt)!.zielRuhe, 0);
});
test('der Markt merkt sich Mengen: große Verkäufe drücken den Preis, kleine nicht, und er erholt sich', () => {
  const s = neu(2), g = K.preis(s, 'weizen'); s.lager.weizen = 100; const klein = K.verkaufe(s, 'weizen', 100); assert.ok(Math.abs(klein / 100 / g - 1) < 0.001, 'kleine Höfe merken nichts'); s.lager.weizen = 2000; const gross = K.verkaufe(s, 'weizen', 2000); assert.ok(gross / 2000 < g * 0.92 && gross / 2000 > g * SPIEL.markt.tief); assert.ok(K.marktFaktor(s, 'weizen') < 0.9); assert.equal(K.marktFaktor(s, 'raps'), 1); s.lohnarbeit = false; K.vergehe(s, 330); assert.ok(K.marktFaktor(s, 'weizen') > 0.97);
});
test('Größe kostet: Leitung, Unterhalt und Pacht steigen erst ab 100 Hektar', () => { const s = neu(2); assert.equal(K.leitungskosten(s), 0); assert.equal(K.gebaeudekosten(s), 0); const p = K.pachtHa(s); for (const f of s.felder) f.besitz = 'pacht'; assert.ok(K.leitungskosten(s) > 500); assert.ok(K.pachtHa(s) > p * 1.05); s.gebaeude.lager = 2; assert.ok(K.gebaeudekosten(s) > 0); });
test('Rückschläge sind begrenzt, treffen sofort und jede Antwort funktioniert auch spät', () => {
  for (const e of K.RUECKSCHLAEGE) for (const i of [0, 1]) for (const spaet of [0, 200]) {
    const s = neu(i + 5); s.geld = 60000; s.gebaeude.stall = 1; s.rueck = false; while (!e.wenn!(s)) K.vergehe(s, 1); s.geld = 60000; const b = 6000, g = s.geld, q = K.loeseAus(s, e.id, b)!; assert.ok(q && q.text && q.hilft, e.id); assert.ok(q.wert <= b * 1.01, `${e.id} ${q.wert}`); assert.ok(s.geld >= g - b);
    K.vergehe(s, spaet); assert.equal(s.ereignis, e.id); s.geld = 60000; const vor = K.vorschau(s, i), r = K.antworte(s, i)!; assert.ok(r.folge, e.id); assert.deepEqual(r.wirkung, vor); assert.equal(s.schlag, null); assert.ok(s.geld >= 60000 - b); K.vergehe(s, 360); gesund(s);
  }
});
test('Rückschläge: ab Stufe 4, etwa alle zwei Jahre, abschaltbar, nie ins Minus', async () => {
  const lauf = (an: boolean) => { const s = neu(8); s.rueck = an; s.geld = 2e5; let min = 1e9; for (let i = 0; i < 7200; i++) { K.vergehe(s, 1); if (s.ereignis) { const vor = s.zaehler.stundung || 0; K.antworte(s, 0) || K.antworte(s, 1); assert.equal(s.zaehler.stundung || 0, vor); } min = Math.min(min, s.geld); } return [s.zaehler.rueckschlag || 0, min]; };
  const [n, min] = lauf(true); assert.ok(n >= 7 && n <= 13, `${n} in 20 Jahren`); assert.ok(min > 0); assert.equal(lauf(false)[0], 0);
  const s = frisch(8); s.stufe = 3; s.geld = 1e5; K.vergehe(s, 1500); if (s.stufe < 4) assert.ok(!s.zaehler.rueckschlag); s.geld = 100; assert.ok(K.schadenBudget(s) < 50, 'wer nichts hat, verliert nichts');
});
test('neues Land: Felder kommen dazu, Arbeit läuft weiter, Maschinen parken auch auf dem Gut', () => {
  for (const karteId of ALLE) {
    const s = neu(4, { karte: karteId }), n = s.felder.length; K.vergehe(s, 200); assert.ok(!K.kaufeLand(s), 'erst auf Stufe 9'); s.stufe = 10; s.geld = 5e6; assert.ok(K.kaufeLand(s) && K.kaufeLand(s) && !K.kaufeLand(s)); assert.equal(s.felder.length, n + 12);
    for (const f of s.felder) K.nimmFeld(s, f.id, 'pacht'); for (let i = 0; i < 6; i++) K.stelleEin(s); for (const t of ['t220', 't220', 'e10', 'g9', 's9', 'x9']) K.kaufe(s, t, 'neu'); s.geld = 2e6; let gut = false; for (let i = 0; i < 1440; i++) { K.vergehe(s, 0.5); gut ||= s.maschinen.some(m => m.gut); } gesund(s); assert.ok(gut, 'Gut wird genutzt');
    assert.ok(s.felder.filter(f => /^[jg]\d$/.test(f.id)).every(f => f.vor.length > 0), karteId + ': alle neuen Felder geerntet'); const l = K.lade(JSON.parse(JSON.stringify(s)))!; assert.equal(l.felder.length, s.felder.length); assert.equal(l.land, 2);
  }
});
test('Dorfprojekte kosten Geld, bringen Ruf und bleiben; der neue Hof beginnt ohne', () => { const s = neu(4); s.geld = 3e6; assert.ok(!K.stifte(s, 'allee')); s.stufe = 9; for (const k of ['allee', 'spielplatz', 'muehle', 'freibad', 'turm'] as const) { const r = s.ruf; assert.ok(K.stifte(s, k)); assert.ok(s.ruf >= r); assert.ok(!K.stifte(s, k)); } assert.ok(s.ziele.projekte); const n = K.uebergib(s, 'kapital', 'marsch'); assert.deepEqual([n.projekte.length, n.land], [0, 0]); });
