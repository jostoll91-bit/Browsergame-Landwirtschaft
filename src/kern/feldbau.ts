// Fruchtfolge, Wachstum, Ertrag und die Frage, welche Arbeit ein Feld gerade braucht.
import { ARBEIT, BIO, FRUECHTE, KARTEN, MONATE, SPIEL } from '../daten/spiel.ts';
import type { ArbeitId, Feld, FruchtId, Stand } from '../typen.ts';
import { feld, frucht, ha, istBio, jahrTag, klemm, winterruhe, zahl, zwischen } from './basis.ts';
import { hat } from './maschinen.ts';

export const wartezeit = (k: FruchtId, t: number) => { const c = FRUECHTE[k], d = jahrTag(t); return d >= c.a && d <= c.b - 4 ? 0 : jahrTag(c.a - d); };
/** Legt die nächste Frucht fest. Passt das Zeitfenster nicht mehr, springt eine Zwischenlösung ein statt eines verlorenen Jahres. */
export function waehleFrucht(s: Stand, f: Feld) {
  let k = f.folge[f.fi % f.folge.length];
  if (wartezeit(k, s.t) > 290) k = (['bohne', 'weizen', 'klee'] as FruchtId[]).reduce((a, b) => wartezeit(b, s.t) < wartezeit(a, s.t) ? b : a);
  f.frucht = k;
}
export const naechsterSchnitt = (ab: number) => { for (let j = Math.floor(ab / 360); ; j++) for (const d of FRUECHTE.klee.schnitte!) if (j * 360 + d >= ab) return j * 360 + d; };
export const dauerKlee = (f: Feld) => f.folge.every(k => k === 'klee');
export function feldFertig(s: Stand, f: Feld) {
  f.vor.unshift(f.frucht); f.vor.length = Math.min(f.vor.length, 3);
  f.stufe = 'stoppel'; f.abgeerntet = s.t; f.erledigt = 0; f.summe = 0; f.gepfluegt = false; f.fi = (f.fi + 1) % f.folge.length; waehleFrucht(s, f);
}
export function setzeFolge(s: Stand, id: string, folge: FruchtId[]) {
  const f = feld(s, id); f.folge = folge.filter(k => FRUECHTE[k]).slice(0, 4);
  if (!f.folge.length) f.folge = ['weizen'];
  f.fi = 0;
  if (f.stufe === 'stoppel' || f.stufe === 'bereit') { if (!s.jobs.some(j => j.typ === 'feld' && j.feld === id && j.art === 'saat')) waehleFrucht(s, f); }
  else { const i = f.folge.indexOf(f.frucht); f.fi = i >= 0 ? i : f.folge.length - 1; } // laufende Frucht bleibt stehen
}
/** Wachstum 0..1 */
export function wuchs(s: Stand, f: Feld) {
  if (f.stufe === 'reif') return 1;
  if (f.stufe !== 'wachsen') return 0;
  if (f.frucht === 'klee') { const von = Math.max(f.saat, f.letzterSchnitt || 0); return klemm((s.t - von) / Math.max(20, f.schnitt - von), 0.03, 1); }
  return klemm((s.t - f.saat) / (f.reif - f.saat), 0, 1);
}
export function folgeFaktor(f: Feld) {
  let v = 1; if (f.vor[0] === f.frucht) v *= 0.84;
  if (frucht(f).hack && f.vor.slice(0, 2).includes(f.frucht)) v *= 0.9;
  return v;
}
/** Je besser der Boden schon ist, desto weniger legt er noch zu. */
export const zuwachs = (boden: number, plus: number) => plus > 0 ? plus * klemm((100 - boden) / 35, 0.1, 1) : plus;
export const bodenFaktor = (f: Feld) => 0.55 + 0.45 * f.boden / 70;
/** Einzelne Ertragsfaktoren, damit die Oberfläche sie erklären kann. */
export function ertragsFaktoren(s: Stand, f: Feld): [string, number][] {
  const c = frucht(f), bio = istBio(s);
  return [
    ['Boden', bodenFaktor(f)], ['Fruchtfolge', folgeFaktor(f)], ['Dünger', f.geduengt || !c.duenger || bio ? 1 : SPIEL.ohneDuenger], ['Pflege', f.gepflegt || !c.pf ? 1 : bio ? BIO.ohnePflege : SPIEL.ohnePflege],
    ['Pflug', f.gepfluegt ? SPIEL.gepfluegt : 1], ['Walze', f.gewalzt ? SPIEL.gewalzt : 1], ['späte Saat', 1 - Math.min(0.2, f.verspaetet * 0.006)], ['Gegend', KARTEN[s.karte].ertrag[f.frucht] ?? 1], ['Bio', bio ? BIO.ertrag : 1], ['Wetter', s.jahrgang],
  ];
}
export const ertragFaktor = (s: Stand, f: Feld) => ertragsFaktoren(s, f).reduce((n, [, v]) => n * v, 1);

/** Welche Arbeit braucht das Feld jetzt? */
export function offeneArbeit(s: Stand, f: Feld): ArbeitId | null {
  if (!f.besitz || winterruhe(s)) return null;
  const d = jahrTag(s.t), c = frucht(f);
  if (f.stufe === 'stoppel') {
    if (f.stroh && (s.t - f.abgeerntet > 16 || !hat(s, 'presse'))) f.stroh = false;
    return f.stroh ? 'stroh' : 'boden';
  }
  if (f.stufe === 'bereit') return d >= c.a && d <= c.b ? 'saat' : null;
  if (f.stufe === 'reif') return 'ernte';
  if (f.frucht === 'klee') return s.t >= f.schnitt ? 'mahd' : null;
  if (s.t - f.saat < 25) return null;
  if (!f.gewalzt && c.winter && d < 75 && hat(s, 'walze')) return 'walzen';
  if (!f.geduengt && c.duenger && !istBio(s) && zwischen(d, ...c.dw!)) return 'duengen';
  if (!f.gepflegt && c.pf && zwischen(d, ...c.pf)) return 'pflege';
  return null;
}

/** Felder der Nachbarn folgen dem Kalender. fremdAb/fremdBoden merken sich, was unsere Mannschaft dort schon erledigt hat. */
const FREMD: FruchtId[] = ['weizen', 'mais', 'gerste', 'raps', 'weizen'];
export function fremd(s: Stand, f: Feld): { frucht: FruchtId; g: number; stufe: 'stoppel' | 'erde' | 'wachsen' | 'reif' } {
  const nr = s.felder.indexOf(f), y0 = Math.floor(s.t / 360);
  for (const y of [y0, y0 + 1]) {
    const k = FREMD[(((nr * 2 + y) % 5) + 5) % 5], c = FRUECHTE[k], reif = y * 360 + c.reif, saat = y * 360 + c.a + 12 - (c.winter ? 360 : 0);
    if (s.t < saat || s.t > reif + 22 || f.fremdAb >= reif) continue;
    return { frucht: k, g: klemm((s.t - saat) / (reif - saat), 0, 1), stufe: s.t >= reif ? 'reif' : 'wachsen' };
  }
  return { frucht: 'weizen', g: 0, stufe: f.fremdBoden > s.t - 120 && f.fremdBoden >= f.fremdAb ? 'erde' : 'stoppel' };
}
export const erntemenge = (s: Stand, f: Feld) => ha(s, f) * frucht(f).ertrag * ertragFaktor(s, f);

const TUT: Record<ArbeitId, string> = { stroh: 'Stroh wird gepresst', boden: 'Boden wird bearbeitet', saat: 'wird gesät', walzen: 'wird gewalzt', duengen: 'wird gedüngt', pflege: 'wird gepflegt', mahd: 'wird gemäht', ernte: 'wird gedroschen' };
const WARTET: Record<ArbeitId, string> = { stroh: 'Stroh liegt bereit', boden: 'wartet auf Bearbeitung', saat: 'wartet auf Aussaat', walzen: 'wartet auf die Walze', duengen: 'wartet auf Dünger', pflege: 'wartet auf Pflege', mahd: 'wartet auf den Schnitt', ernte: 'reif, wartet auf Ernte' };
const monatVon = (t: number) => MONATE[Math.floor(jahrTag(t) / 30)];
export interface Kurzstatus { frucht: string; text: string; anteil: number; art: 'arbeit' | 'wartet' | 'waechst' | 'ruht' }
/** Das Wichtigste zu einem eigenen Feld in zwei kurzen Zeilen, für das Schild auf der Karte. */
export function kurzstatus(s: Stand, f: Feld): Kurzstatus {
  const j = s.jobs.find(x => x.typ === 'feld' && x.feld === f.id), c = frucht(f), g = wuchs(s, f), n = f.erledigt / ha(s, f);
  if (j) { const a = j.art as ArbeitId; return { frucht: c.kurz, anteil: n, art: 'arbeit', text: j.steht ? (s.regen && ARBEIT[a].trocken ? 'Pause bei Regen' : 'kurze Pause') : j.phase === 'hin' && !n ? 'Maschine kommt' : a === 'ernte' && c.frisch ? 'wird gerodet' : TUT[a] }; }
  if (f.offen && s.t - f.seit > 4) return { frucht: c.kurz, anteil: n || g, art: 'wartet', text: s.regen && ARBEIT[f.offen].trocken ? 'wartet auf trockenes Wetter' : WARTET[f.offen] };
  if (f.stufe === 'reif') return { frucht: c.kurz, anteil: 1, art: 'waechst', text: 'reif' };
  if (f.stufe === 'wachsen') return { frucht: c.kurz, anteil: g, art: 'waechst', text: f.frucht === 'klee' ? `Schnitt im ${monatVon(f.schnitt)}` : `Ernte im ${monatVon(f.reif)}` };
  if (f.stufe === 'stoppel' && f.letzte && s.t - f.abgeerntet < 14) return { frucht: FRUECHTE[f.letzte.frucht].kurz, anteil: 0, art: 'ruht', text: `${zahl(f.letzte.t)} t geerntet` };
  return { frucht: c.kurz, anteil: 0, art: 'ruht', text: wartezeit(f.frucht, s.t) ? `Aussaat ab ${MONATE[Math.floor(c.a / 30)]}` : 'wird bald gesät' };
}
