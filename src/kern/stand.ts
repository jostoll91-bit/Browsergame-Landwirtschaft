// Neuer Hof, Zeitablauf, Nachholen, Hofübergabe, Laden und Übernahme alter Spielstände.
import { MASCHINEN, NACHFOLGER, STARTPARK } from '../daten/maschinen.ts';
import { FRUECHTE, JAHRE, KARTEN, LAND, SPIEL } from '../daten/spiel.ts';
import { karte } from '../karte.ts';
import type { Feld, FruchtId, KartenId, Maschine, Stand } from '../typen.ts';
import { buche, chronik, eigene, euro, flaeche, jahr, jahrTag, klemm, melde, zufall } from './basis.ts';
import { arbeite, nebenTag, verteile } from './arbeit.ts';
import { neuePerson, neuerMonat, vertragsMonat } from './betrieb.ts';
import { ereignisTag } from './ereignisse.ts';
import { waehleFrucht, wartezeit } from './feldbau.ts';
import { fahrbar, neuesAngebot, platz, stelleHin, typ, wert } from './maschinen.ts';
import { frei, stufeAusStand } from './stufen.ts';
import { verwalterMonat } from './verwalter.ts';
import { pruefeZiele } from './ziele.ts';

export const VERSION = 3;
const FOLGE: FruchtId[][] = [['raps', 'weizen', 'gerste'], ['weizen', 'gerste', 'raps'], ['bohne', 'weizen', 'gerste'], ['gerste', 'raps', 'weizen']];
const alleFruechte = (v: number) => Object.fromEntries(Object.keys(FRUECHTE).map(k => [k, v])) as Record<FruchtId, number>;
const leeresFeld = (s: Stand, id: string, i: number): Feld => ({
  id, besitz: null, boden: KARTEN[s.karte].boden - 6 + Math.round(zufall(s) * 18), folge: [...FOLGE[i % 4]], fi: 0, stufe: 'stoppel', frucht: 'weizen', saat: 0, reif: 0, schnitt: 0, letzterSchnitt: 0, erledigt: 0, summe: 0,
  geduengt: false, gepflegt: false, stroh: false, vor: [], offen: null, seit: 0, zuerst: false, abgeerntet: -99, verspaetet: 0, letzte: null, fremdAb: -999, fremdBoden: -999,
});
export function neuesSpiel(o: { saatgut?: number; karte?: KartenId; szenario?: string } = {}): Stand {
  const a = SPIEL.start, sz = o.szenario || 'frei', k: KartenId = o.karte || 'boerde';
  const s: Stand = {
    v: VERSION, karte: k, szenario: sz, saatgut: o.saatgut ?? (Math.random() * 1e9) | 0, t: a.tag, beginn: 0, gen: 1, geld: a.geld, kredit: a.kredit, tilgung: SPIEL.tilgung, lfd: 0, ruf: 20,
    leute: [], felder: [], maschinen: [], jobs: [], neben: [], nebenNaechste: a.tag + 60, gebaeude: { lager: 0, stall: 0, solar: 0, werkstatt: 0, laden: 0, biogas: 0 }, haltung: 'stall', sortiment: [], bio: { status: 'nein', seit: 0 },
    lager: alleFruechte(0), markt: alleFruechte(1), satt: alleFruechte(0), verkauf: 'sofort', regeln: { preis: {}, reserve: 10000, tilgen: false, verwalter: false, limit: 15000 }, lohn: { ernte: true, rest: true }, lohnarbeit: true, nebenarbeit: true,
    gebraucht: [], angebote: [], vertraege: [], erfuellt: 0, regen: 0, wetterBis: a.tag + 9, jahrgang: 1, jahrArt: 'normal', ereignis: null, ereignisAb: a.tag + 110, gehabt: [],
    bilanz: { ein: {}, aus: {} }, jahre: [], chronik: [], ziele: {}, stau: {}, log: [], naechsteVerteilung: 0, zaehler: {}, medaille: '', stufe: 1, stufeNeu: false, stufeSeit: -999, stumm: {}, zielRuhe: 0, zielReif: false, land: 0, projekte: [], rueck: true, rueckAb: 0, schlag: null, schlaege: [], milchBis: 0, vorteile: [], besucht: [k],
  };
  s.leute.push(neuePerson(s, true), neuePerson(s, true));
  karte(s).felder.forEach((q, i) => { const f = leeresFeld(s, q.id, i); if (q.start) { f.besitz = 'kauf'; f.boden = KARTEN[k].boden; f.folge = [...q.start]; } s.felder.push(f); });
  if (sz === 'schulden') s.kredit = 260000;
  s.stufe = sz === 'biohof' ? 8 : sz === 'milch' ? 6 : 1;
  if (sz === 'milch') { stelleHin(s, 'c8', 62, 'kauf', { bj: -7, std: 2600 }); s.gebaeude.stall = 1; for (const f of eigene(s).slice(0, 1)) f.folge = ['klee']; }
  if (sz === 'biohof') s.bio = { status: 'ja', seit: 0 };
  for (const f of eigene(s)) { // Im März steht das Wintergetreide schon auf dem Feld
    const q = f.folge[0], c = FRUECHTE[q]; f.frucht = q;
    if (q === 'klee') Object.assign(f, { stufe: 'wachsen', saat: -100, schnitt: 140 }); else if (c.winter) Object.assign(f, { stufe: 'wachsen', saat: c.a - 350, reif: c.reif, geduengt: q === 'gerste' }); else f.stufe = 'bereit';
  }
  for (const [t, z, alter, eig] of STARTPARK) stelleHin(s, t, z, 'kauf', { bj: 1 - alter, std: alter * 420, eig: [...eig], buch: [{ t: s.t, text: 'Gehört seit jeher zum Hof.' }] });
  for (let i = 0; i < 4; i++) s.gebraucht.push(neuesAngebot(s)); vertragsMonat(s);
  melde(s, 'Willkommen auf dem Hof. Deine Mannschaft fängt schon an.', 'gut'); chronik(s, 'Den Hof übernommen.'); return s;
}

// ---------------- Neues Land ----------------
/** Die nächste Erweiterung, die auf dieser Stufe zu haben ist. */
export const neuesLand = (s: Stand) => (s.land === 0 && frei(s, 'bach')) || (s.land === 1 && frei(s, 'gutshof')) ? LAND[s.land] : null;
function ergaenzeFelder(s: Stand) { karte(s).felder.forEach((q, i) => { if (!s.felder.some(f => f.id === q.id)) s.felder.push(leeresFeld(s, q.id, i)); }); }
export function kaufeLand(s: Stand) {
  const l = neuesLand(s); if (!l || s.geld < l.preis) return false;
  buche(s, 'Neues Land', -l.preis); s.land++; ergaenzeFelder(s); melde(s, `${l.n} gehört jetzt zur Gemarkung. Sechs neue Felder sind zu haben.`, 'ziel'); chronik(s, `Neues Land erschlossen: ${l.n}.`); pruefeZiele(s); return true;
}

/** Ein Schritt von dt Tagen (höchstens ein halber Tag). */
export function schritt(s: Stand, dt: number) {
  const m0 = Math.floor(s.t / 30), t0 = Math.floor(s.t); s.t += dt;
  if (s.t >= s.wetterBis) { const r = JAHRE[s.jahrArt].regen * KARTEN[s.karte].regen; s.regen = s.regen ? 0 : 1; s.wetterBis = s.t + (s.regen ? (1 + zufall(s) * 3) * Math.min(1.4, 0.5 + r * 0.5) : (4 + zufall(s) * 11) / Math.max(0.4, r)); }
  for (const f of s.felder) {
    if (!f.besitz) continue;
    if (f.stufe === 'wachsen' && f.frucht !== 'klee' && s.t >= f.reif) { f.stufe = 'reif'; f.summe = 0; f.erledigt = 0; for (const j of s.jobs) if (j.typ === 'feld' && j.feld === f.id) { j.typ = 'heim'; j.pfad = [[j.x, j.y]]; } }
    if (f.stufe === 'bereit' && f.erledigt === 0 && jahrTag(s.t) > FRUECHTE[f.frucht].b && wartezeit(f.frucht, s.t) > 290 && !s.jobs.some(j => j.typ === 'feld' && j.feld === f.id)) waehleFrucht(s, f);
  }
  for (const j of [...s.jobs]) arbeite(s, j, dt);
  s.jobs = s.jobs.filter(j => !j.weg);
  s.naechsteVerteilung -= dt; if (s.naechsteVerteilung <= 0) { verteile(s, 0.5); s.naechsteVerteilung = 0.5; }
  if (Math.floor(s.t) !== t0) { nebenTag(s); if (frei(s, 'ereignis')) ereignisTag(s); }
  if (Math.floor(s.t / 30) !== m0) { neuerMonat(s); verwalterMonat(s); }
}
export function vergehe(s: Stand, tage: number) { while (tage > 1e-6) { const d = Math.min(0.25, tage); schritt(s, d); tage -= d; } }
export function nachholen(s: Stand, sekunden: number) {
  const tage = Math.min(SPIEL.offlineTage, sekunden / SPIEL.sekProTag); if (tage < 5) return null;
  const g = s.geld, k = s.kredit, e = s.zaehler.ernte || 0; vergehe(s, tage);
  return { tage: Math.round(tage), geld: s.geld - g, kredit: s.kredit - k, ernten: (s.zaehler.ernte || 0) - e };
}

// ---------------- Hofübergabe ----------------
export const VORTEILE: Record<string, { n: string; d: string }> = {
  kapital: { n: 'Startkapital', d: '60.000 € mehr auf dem Konto' }, leute: { n: 'Die Mannschaft kommt mit', d: 'alle Leute mit ihrer Erfahrung' }, ruf: { n: 'Guter Name', d: 'Ruf startet bei 65: bessere Verträge, mehr Kundschaft' }, boden: { n: 'Bodenwissen', d: 'alle Felder starten mit 10 Punkten mehr' }, halle: { n: 'Die drei Lieblinge', d: 'deine drei am meisten genutzten eigenen Maschinen kommen mit' },
};
export const kannUebergeben = (s: Stand) => frei(s, 'uebergabe') && s.kredit <= 0 && s.t - s.beginn >= SPIEL.uebergabe.jahre * 360 && flaeche(s) >= SPIEL.uebergabe.flaeche;
export function uebergib(s: Stand, vorteil: string, zielKarte: KartenId): Stand {
  const n = neuesSpiel({ karte: zielKarte, saatgut: s.saatgut }), v = [...s.vorteile, vorteil];
  // Die Zeit läuft weiter: gleicher Tag im Jahr, neuer Hof
  const versatz = Math.ceil((s.t - n.t) / 360) * 360; n.t += versatz; n.beginn = Math.floor(n.t / 360) * 360; n.wetterBis += versatz; n.ereignisAb += versatz; n.nebenNaechste += versatz;
  for (const f of n.felder) { f.saat += versatz; f.reif += versatz; f.schnitt += versatz; f.abgeerntet += versatz; f.fremdAb += versatz; f.fremdBoden += versatz; } for (const a of n.gebraucht) { a.seit += versatz; a.bj += versatz / 360; } for (const a of n.angebote) a.seit += versatz; for (const m of n.maschinen) m.bj += versatz / 360;
  n.gen = s.gen + 1; n.vorteile = v; n.ziele = s.ziele; n.jahre = s.jahre; n.chronik = s.chronik; n.zaehler = s.zaehler; n.erfuellt = s.erfuellt; n.gehabt = s.gehabt; n.regeln = s.regeln; n.stufe = Math.max(n.stufe, s.stufe); n.stumm = {}; n.rueck = s.rueck; n.besucht = [...new Set([...s.besucht, zielKarte])]; n.log = []; n.lfd = Math.max(n.lfd, s.lfd) + 100;
  const mal = (k: string) => v.filter(x => x === k).length;
  n.geld += 60000 * mal('kapital'); if (mal('ruf')) n.ruf = Math.min(100, 65 + 10 * (mal('ruf') - 1)); for (const f of n.felder) f.boden = klemm(f.boden + 10 * mal('boden'), 30, 95);
  if (vorteil === 'leute') n.leute = s.leute.map(p => ({ ...p }));
  if (vorteil === 'halle') for (const m of s.maschinen.filter(q => q.art === 'kauf').sort((a, b) => b.std + (fahrbar(b) ? 1e6 : 0) - a.std - (fahrbar(a) ? 1e6 : 0)).slice(0, 3)) { const q: Maschine = { ...m, kaputt: 0, pause: 0, rx: 1, ry: 0 }; n.maschinen.push(q); if (fahrbar(q)) [q.x, q.y] = platz(n, q); }
  chronik(n, `Hof übergeben. Die ${n.gen}. Generation beginnt: ${KARTEN[zielKarte].n}.`); melde(n, `Die ${n.gen}. Generation übernimmt. Willkommen in: ${KARTEN[zielKarte].n}.`, 'ziel'); pruefeZiele(n); return n;
}

// ---------------- Laden ----------------
/** Prüft einen gespeicherten Stand und hebt ältere Fassungen an. Unbrauchbares wird verworfen. */
export function lade(roh: unknown): Stand | null {
  const r = roh as Record<string, any> | null; if (!r || typeof r !== 'object' || !Array.isArray(r.felder) || !Array.isArray(r.maschinen)) return null;
  if (r.v === 1) return ausPrototyp(r);
  if ((r.v !== VERSION && r.v !== 2) || !KARTEN[r.karte as KartenId]) return null;
  const s = { ...neuesSpiel({ karte: r.karte, saatgut: 1 }), ...r, v: VERSION } as Stand;
  if (r.v === 2) { vereinfache(s); stufeAusStand(s); }
  s.maschinen = s.maschinen.filter(m => MASCHINEN[m.typ]); s.gebraucht = s.gebraucht.filter(m => MASCHINEN[m.typ]); s.jobs = s.jobs.filter(j => !j.m || s.maschinen.some(m => m.id === j.m)); s.land = klemm(Math.floor(s.land) || 0, 0, 2); ergaenzeFelder(s); s.felder = s.felder.filter(f => karte(s).feld[f.id]); return s;
}
/** Fassung 2 kannte 15 Maschinenarten. Vorhandene Maschinen werden zum Nachfolger; doppelte Kleingeräte werden erstattet. */
function vereinfache(s: Stand) {
  let geld = 0; const behalten: Maschine[] = [];
  for (const m of s.maschinen) {
    if (!(m.typ in NACHFOLGER)) { behalten.push(m); continue; }
    const neu = NACHFOLGER[m.typ], doppelt = neu && !fahrbar({ ...m, typ: neu }) && behalten.some(q => q.typ === neu);
    if (!neu || doppelt) { if (m.art !== 'leasing') geld += wert(s, { ...m, typ: neu || 'g3' }); continue; }
    behalten.push({ ...m, typ: neu });
  }
  s.maschinen = behalten; s.gebraucht = s.gebraucht.map(a => ({ ...a, typ: a.typ in NACHFOLGER ? NACHFOLGER[a.typ] || '' : a.typ })).filter((a, i, l) => a.typ && l.findIndex(q => q.typ === a.typ) === i);
  s.jobs = []; s.stau = {}; for (const f of s.felder) f.offen = null;
  for (const m of s.maschinen) if (fahrbar(m)) [m.x, m.y] = platz(s, m);
  if (geld) { buche(s, 'Maschinenverkauf', geld); melde(s, `Die Halle ist aufgeräumt: Weniger Gerätearten, doppelte Geräte wurden für ${euro(geld)} verkauft.`, 'ziel'); }
}
function ausPrototyp(r: Record<string, any>): Stand {
  const n = neuesSpiel({ karte: 'boerde', saatgut: r.saatgut | 0 }), typen: Record<string, string> = { t75: 't75', t130: 't130', t220: 't220', g3: 'g3', g5: 'g5', g7: 'g7', s3: 's3', s4: 's4', s6: 's6', d12: 'x3', d24: 'x6', m3: 'c8', m6: 'c18', e4: 'e4', e7: 'e7', e10: 'e10' };
  Object.assign(n, { t: r.t, geld: r.geld, kredit: r.kredit, jahrgang: r.jahrgang, regen: r.regen, wetterBis: r.wetterBis, verkauf: r.verkauf, lohn: r.lohn, ereignisAb: r.t + 40, nebenNaechste: r.t + 5, maschinen: [], jobs: [], stau: {} });
  for (const k of Object.keys(n.gebaeude) as (keyof Stand['gebaeude'])[]) n.gebaeude[k] = r.gebaeude?.[k] || 0;
  for (const k of Object.keys(n.lager) as FruchtId[]) { n.lager[k] = r.lager?.[k] || 0; n.markt[k] = r.markt?.[k] || 1; }
  for (const f of r.felder) { const z = n.felder.find(x => x.id === f.id); if (z) for (const k of ['besitz', 'boden', 'folge', 'fi', 'stufe', 'saat', 'reif', 'schnitt', 'erledigt', 'summe', 'geduengt', 'gepflegt', 'vor', 'seit', 'abgeerntet'] as const) if (f[k] !== undefined) (z as any)[k] = f[k]; if (z) z.frucht = f.frucht || f.folge?.[0] || 'weizen'; }
  for (const m of r.maschinen) if (typen[m.typ]) stelleHin(n, typen[m.typ], m.zustand, m.art === 'leasing' ? 'leasing' : 'kauf', { bj: jahr(n) - 4, std: 1500, buch: [{ t: r.t, text: 'Aus dem Prototyp übernommen.' }] });
  if (!n.maschinen.some(m => typ(m).art === 'pflege')) stelleHin(n, 'x3', 66, 'kauf', { bj: jahr(n) - 9, std: 3000 });
  while (n.leute.length < (r.leute || 2)) n.leute.push(neuePerson(n)); if (r.ziele) n.ziele = { ...r.ziele };
  n.chronik = []; chronik(n, 'Spielstand aus dem Prototyp übernommen.'); n.gebraucht.forEach(a => { a.seit = r.t; }); n.angebote.forEach(a => { a.seit = r.t; }); stufeAusStand(n); return n;
}
