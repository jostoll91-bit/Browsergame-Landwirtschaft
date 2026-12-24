// Fuhrpark: Kauf, Gebrauchtmarkt, Leasing, Teilen, Wert, Überholung.
import { EIGENHEITEN, FAHRBAR, HERKUNFT, MARKEN, MASCHINEN } from '../daten/maschinen.ts';
import { SPIEL } from '../daten/spiel.ts';
import { HOFPLATZ, karte } from '../karte.ts';
import type { Angebot, Art, Eigenheit, Kaufart, Maschine, Modell, Stand } from '../typen.ts';
import { buche, euro, jahr, klemm, melde, waehle, zaehle, zufall } from './basis.ts';
import { frei, modellFrei } from './stufen.ts';
import { pruefeZiele } from './ziele.ts';

export const typ = (m: { typ: string }): Modell => MASCHINEN[m.typ];
export const marke = (m: { typ: string }) => MARKEN[typ(m).marke];
export const nameVon = (m: Maschine) => m.name || typ(m).n;
export const fahrbar = (m: Maschine) => FAHRBAR.includes(typ(m).art);
export const mitArt = (s: Stand, art: Art) => s.maschinen.filter(m => typ(m).art === art);
export const hat = (s: Stand, art: Art) => s.maschinen.some(m => typ(m).art === art);
export const maxPs = (s: Stand) => Math.max(0, ...mitArt(s, 'traktor').map(m => typ(m).ps));
export const leistung = (m: { typ: string; eig: Eigenheit[] }) => typ(m).leistung * marke(m).tempo * (m.eig.includes('flott') ? 1.1 : 1);
export const dieselFaktor = (m: Maschine) => marke(m).diesel * (m.eig.includes('durstig') ? 1.4 : 1) * (m.eig.includes('sparsam') ? 0.7 : 1);
export const verschleissFaktor = (s: Stand, m: Maschine) => marke(m).verschleiss * (m.eig.includes('klapprig') ? 1.4 : 1) * (s.gebaeude.werkstatt ? 0.5 : 1);
export const notiere = (s: Stand, m: Maschine, text: string) => { m.buch.unshift({ t: s.t, text }); if (m.buch.length > 24) m.buch.pop(); };

/** Fester Stellplatz je fahrbarer Maschine auf dem Hof. */
export function platz(s: Stand, m: Maschine): [number, number] {
  const r = s.maschinen.filter(fahrbar).indexOf(m), g = m.gut ? karte(s).gut : null;
  if (g) return [g.r[0] + 0.55 + (r % 5) * 1.05, g.r[1] + 2.6 + (Math.floor(r / 5) % 3) * 0.8];
  return [HOFPLATZ.x + 0.55 + (r % 4) * 1.05, HOFPLATZ.y + 3 + (Math.floor(r / 4) % 3) * 0.92 + Math.floor(r / 12) * 0.4];
}
export function stelleHin(s: Stand, t: string, zustand: number, art: Maschine['art'], o: Partial<Maschine> = {}) {
  const m: Maschine = { id: ++s.lfd, typ: t, name: '', zustand, art, kaputt: 0, x: 0, y: 0, rx: 1, ry: 0, bj: jahr(s), std: 0, ha: 0, verdient: 0, eig: [], lack: '', buch: [], pause: 0, ...o };
  s.maschinen.push(m); if (fahrbar(m)) [m.x, m.y] = platz(s, m);
  return m;
}
export const nurGebraucht = (s: Stand) => s.szenario === 'altmetall';
export const kaufPreis = (t: string, art: Kaufart) => art === 'neu' ? MASCHINEN[t].preis : art === 'geteilt' ? MASCHINEN[t].preis * 0.5 : 0;
export function kaufe(s: Stand, t: string, art: Kaufart) {
  const d = MASCHINEN[t]; if (!d || d.nurAlt || nurGebraucht(s)) return false;
  const p = kaufPreis(t, art); if (s.geld < p) return false;
  buche(s, 'Maschinenkauf', -p);
  const m = stelleHin(s, t, 100, art === 'neu' ? 'kauf' : art);
  notiere(s, m, art === 'neu' ? 'Fabrikneu auf den Hof gekommen.' : art === 'leasing' ? 'Geleast.' : 'Gemeinsam mit dem Nachbarn angeschafft.');
  melde(s, `${d.n} ${art === 'leasing' ? 'geleast' : art === 'geteilt' ? 'mit dem Nachbarn geteilt' : 'gekauft'}.`, 'gut');
  zaehle(s, 'gekauft'); zaehle(s, 'art_' + art); pruefeZiele(s); return true;
}
export function wert(s: Stand, m: Pick<Maschine, 'typ' | 'zustand' | 'bj' | 'eig' | 'art'>) {
  if (m.art === 'leasing') return 0;
  const alter = Math.max(0, jahr(s) - m.bj), f = m.eig.includes('klassiker') ? 1 + Math.min(1.2, Math.max(0, alter - 15) * 0.05) : Math.max(0.6, 1 - alter * 0.012);
  return Math.round(typ(m).preis * marke(m).wert * (0.14 + 0.42 * m.zustand / 100) * f * (m.art === 'geteilt' ? 0.5 : 1) / 100) * 100;
}
export const inArbeit = (s: Stand, m: Maschine) => s.jobs.some(j => j.typ !== 'heim' && (j.m === m.id || j.g === m.id));
/** Geteilte Maschinen stehen jede dritte Zeitspanne beim Nachbarn. */
export const beimNachbarn = (s: Stand, m: Maschine) => m.art === 'geteilt' && Math.floor((s.t + m.id * 13) / 24) % 3 === 0;
export const verfuegbar = (s: Stand, m: Maschine) => m.kaputt <= s.t && !inArbeit(s, m) && !beimNachbarn(s, m);
export function verkaufeMaschine(s: Stand, id: number) {
  const m = s.maschinen.find(x => x.id === id); if (!m || inArbeit(s, m)) return false;
  s.jobs = s.jobs.filter(j => j.m !== id); buche(s, 'Maschinenverkauf', wert(s, m)); s.maschinen = s.maschinen.filter(x => x !== m);
  melde(s, `${nameVon(m)} ${m.art === 'leasing' ? 'zurückgegeben' : 'verkauft'}.`); return true;
}
export const ueberholKosten = (s: Stand, m: Maschine) => Math.round(typ(m).preis * SPIEL.ueberholung * Math.max(0, 96 - m.zustand) / 100 * (s.gebaeude.werkstatt ? 0.65 : 1) * (m.art === 'geteilt' ? 0.5 : 1) / 50) * 50;
export function ueberhole(s: Stand, id: number) {
  const m = s.maschinen.find(x => x.id === id); if (!m || m.zustand >= 92 || inArbeit(s, m)) return false;
  const k = ueberholKosten(s, m); if (s.geld < k) return false;
  buche(s, 'Überholung', -k); m.zustand = 96; m.kaputt = s.t + 6; m.eig = m.eig.filter(e => e !== 'klapprig');
  notiere(s, m, 'Komplett überholt.'); melde(s, `${nameVon(m)} wird überholt und läuft bald wie neu.`, 'gut'); zaehle(s, 'ueberholt'); pruefeZiele(s); return true;
}

// ---------------- Gebrauchtmarkt ----------------
export function neuesAngebot(s: Stand, zwang?: string): Angebot {
  const alle = Object.keys(MASCHINEN).filter(t => modellFrei(s, t)), arten: Art[] = (['traktor', 'traktor', 'traktor', 'boden', 'saat', 'pflege', 'drescher', 'drescher', 'wagen', 'roder'] as Art[]).filter(a => alle.some(t => MASCHINEN[t].art === a));
  const art = waehle(s, arten), gibt = s.gebraucht.map(g => g.typ), l = alle.filter(t => MASCHINEN[t].art === art && !gibt.includes(t)), t = zwang || waehle(s, l.length ? l : alle), d = MASCHINEN[t];
  const alter = d.nurAlt ? 22 + Math.floor(zufall(s) * 16) : 3 + Math.floor(zufall(s) * zufall(s) * 18), zustand = Math.round(klemm(92 - alter * 2.2 - zufall(s) * 22, 24, 90));
  const eig: Eigenheit[] = [];
  if (zufall(s) < 0.62) eig.push(waehle(s, (Object.keys(EIGENHEITEN) as Eigenheit[]).filter(e => e !== 'klassiker' && (FAHRBAR.includes(d.art) || e === 'treu' || e === 'klapprig' || e === 'flott'))));
  if (alter > 17 && FAHRBAR.includes(d.art)) eig.push('klassiker');
  const guenstig = eig.includes('klapprig') || eig.includes('durstig') ? 0.88 : eig.length ? 1.05 : 1;
  const w = wert(s, { typ: t, zustand, bj: jahr(s) - alter, eig, art: 'kauf' }), p = d.preis * MARKEN[d.marke].wert * (0.2 + 0.43 * zustand / 100) * guenstig * (0.92 + zufall(s) * 0.2);
  return { nr: ++s.lfd, typ: t, zustand, bj: jahr(s) - alter, std: Math.round(alter * (260 + zufall(s) * 380)), preis: Math.round(Math.max(p, w * 1.07) / 100) * 100, eig, seit: s.t, text: Math.floor(zufall(s) * HERKUNFT.length) };
}
/** Einmal im Monat: höchstens ein altes Angebot geht, eines kommt. Jedes bleibt mindestens sechs Monate. */
export function marktMonat(s: Stand) {
  if (!frei(s, 'gebraucht')) return;
  // Wer als Nächstes einen Drescher braucht, findet auch gebraucht einen
  if (frei(s, 'drescher') && !hat(s, 'drescher') && !s.gebraucht.some(a => MASCHINEN[a.typ].art === 'drescher')) s.gebraucht.unshift(neuesAngebot(s, 'e4'));
  const alt = s.gebraucht.filter(a => s.t - a.seit > 180).sort((a, b) => a.seit - b.seit)[0];
  if (alt && s.gebraucht.length >= 7) s.gebraucht = s.gebraucht.filter(a => a !== alt);
  if (s.gebraucht.length < 7) s.gebraucht.push(neuesAngebot(s));
}
export function kaufeGebraucht(s: Stand, nr: number) {
  const a = s.gebraucht.find(x => x.nr === nr); if (!a || s.geld < a.preis) return false;
  buche(s, 'Maschinenkauf', -a.preis); s.gebraucht = s.gebraucht.filter(x => x !== a);
  const m = stelleHin(s, a.typ, a.zustand, 'kauf', { bj: a.bj, std: a.std, eig: a.eig });
  notiere(s, m, `Gebraucht übernommen für ${euro(a.preis)}. ${HERKUNFT[a.text]}`); melde(s, `${MASCHINEN[a.typ].n} gebraucht gekauft.`, 'gut');
  zaehle(s, 'gekauft'); zaehle(s, 'art_gebraucht'); pruefeZiele(s); return true;
}
export const leasingkosten = (s: Stand) => s.maschinen.reduce((n, m) => n + (m.art === 'leasing' ? typ(m).preis * SPIEL.leasing : 0), 0);
