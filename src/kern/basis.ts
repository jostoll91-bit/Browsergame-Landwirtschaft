// Grundfunktionen: Zufall, Kalender, Buchungen, Meldungen, Zugriff auf Felder und Flächen.
import { FRUECHTE, MONATE } from '../daten/spiel.ts';
import { karte } from '../karte.ts';
import type { Feld, Stand } from '../typen.ts';

export const klemm = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Reproduzierbarer Zufall, der im Spielstand liegt. */
export function zufall(s: Stand) {
  s.saatgut = (s.saatgut + 0x6d2b79f5) | 0;
  let t = s.saatgut; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const waehle = <X>(s: Stand, l: readonly X[]): X => l[Math.floor(zufall(s) * l.length)];
export const jahrTag = (t: number) => ((t % 360) + 360) % 360;
export const jahrVon = (t: number) => Math.floor(t / 360) + 1;
export const jahr = (s: Stand) => jahrVon(s.t);
export const monat = (s: Stand) => Math.floor(jahrTag(s.t) / 30);
export const datum = (t: number) => `${MONATE[Math.floor(jahrTag(t) / 30)].slice(0, 3)} J${jahrVon(t)}`;
/** Liegt der Tag im Zeitraum? Der Zeitraum darf über den Jahreswechsel gehen. */
export const zwischen = (d: number, a: number, b: number) => a <= b ? d >= a && d <= b : d >= a || d <= b;
export const winterruhe = (s: Stand) => { const d = jahrTag(s.t); return d >= 348 || d < 45; };
export const schnee = (s: Stand) => { const d = jahrTag(s.t); return d >= 340 || d < 50; };
export const euro = (v: number) => Math.round(v).toLocaleString('de-DE') + ' €';
export const zahl = (v: number, n = 0) => v.toLocaleString('de-DE', { maximumFractionDigits: n });

export function melde(s: Stand, text: string, art = '') { s.log.unshift({ t: s.t, text, art, nr: ++s.lfd }); if (s.log.length > 40) s.log.pop(); }
export function chronik(s: Stand, text: string) { s.chronik.unshift({ t: s.t, text, gen: s.gen }); if (s.chronik.length > 200) s.chronik.pop(); }
export function buche(s: Stand, kat: string, betrag: number) {
  if (!betrag) return;
  s.geld += betrag;
  const k = betrag > 0 ? s.bilanz.ein : s.bilanz.aus;
  k[kat] = (k[kat] || 0) + Math.abs(betrag);
}
export const zaehle = (s: Stand, k: string, n = 1) => { s.zaehler[k] = (s.zaehler[k] || 0) + n; };

export const feld = (s: Stand, id: string) => s.felder.find(f => f.id === id)!;
export const ort = (s: Stand, id: string) => karte(s).feld[id];
export const ha = (s: Stand, f: Feld) => karte(s).spur[f.id].length;
export const eigene = (s: Stand) => s.felder.filter(f => f.besitz);
export const flaeche = (s: Stand) => eigene(s).reduce((n, f) => n + ha(s, f), 0);
export const gesamtFlaeche = (s: Stand) => s.felder.reduce((n, f) => n + ha(s, f), 0);
export const bodenSchnitt = (s: Stand) => eigene(s).reduce((n, f) => n + f.boden * ha(s, f), 0) / Math.max(1, flaeche(s));
export const istBio = (s: Stand) => s.bio.status !== 'nein';
export const frucht = (f: Feld) => FRUECHTE[f.frucht];
