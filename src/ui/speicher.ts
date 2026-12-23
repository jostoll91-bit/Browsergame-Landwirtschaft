// Speicherplätze, Einstellungen, Jahresbilder. Jeder Zugriff darf fehlschlagen (privates Fenster, voller Speicher).
import * as K from '../kern/index.ts';
import type { Stand } from '../typen.ts';
export interface Einstellung { ton: boolean; licht: boolean; tempo: number; platz: number; tipp: number; schilder: boolean; zu: boolean; liste: boolean }
const STANDARD: Einstellung = { ton: true, licht: true, tempo: 1, platz: 1, tipp: 0, schilder: true, zu: true, liste: false };
const lies = (k: string) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const schreib = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
export const einstellung: Einstellung = { ...STANDARD, ...lies('hofhalm_einstellung') };
export const merke = () => schreib('hofhalm_einstellung', einstellung);
const key = (p: number) => 'hofhalm_stand_' + p;
export interface Platz { s: Stand; zeit: number }
export function lade(p: number): Platz | null { let r = lies(key(p)); if (!r && p === 1) r = lies('hof_spielstand_v1'); const s = K.lade(r?.s); return s ? { s, zeit: +r.zeit || Date.now() } : null; }
export let speicherOk = true;
export function speichere(s: Stand) { speicherOk = schreib(key(einstellung.platz), { s, zeit: Date.now() }); merke(); }
export const loesche = (p: number) => { try { localStorage.removeItem(key(p)); localStorage.removeItem('hofhalm_bilder_' + p); if (p === 1) localStorage.removeItem('hof_spielstand_v1'); } catch { /* egal */ } };
export interface Jahresbild { jahr: number; bild: string }
export const bilder = (): Jahresbild[] => lies('hofhalm_bilder_' + einstellung.platz) || [];
export function merkeBild(b: Jahresbild) { let l = [b, ...bilder().filter(x => x.jahr !== b.jahr)].slice(0, 24); while (l.length && !schreib('hofhalm_bilder_' + einstellung.platz, l)) l = l.slice(0, l.length >> 1); }
export function alsText(s: Stand) { const b = new TextEncoder().encode(JSON.stringify(s)); let t = ''; for (const x of b) t += String.fromCharCode(x); return btoa(t); }
export function ausText(t: string): Stand | null {
  try { const roh = t.trim(); return K.lade(JSON.parse(roh.startsWith('{') ? roh : new TextDecoder().decode(Uint8Array.from(atob(roh.replace(/\s+/g, '')), c => c.charCodeAt(0))))); } catch { return null; }
}
