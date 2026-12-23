// Alle Maschinen. Marken und Modelle sind frei erfunden. ps = Leistung (Traktor) oder Bedarf (Gerät), leistung = Hektar je Tag.
import type { Art, Eigenheit, MarkeId, Modell } from '../typen.ts';

export const MARKEN: Record<MarkeId, { n: string; d: string; lack: string; verschleiss: number; diesel: number; tempo: number; wert: number }> = {
  brummer: { n: 'Brummer', d: 'robust, verschleißt langsam', lack: '#c8402b', verschleiss: 0.72, diesel: 1, tempo: 1, wert: 1.04 },
  halmer: { n: 'Halmer', d: 'schnell, aber teurer', lack: '#3f8f4f', verschleiss: 1, diesel: 1.1, tempo: 1.12, wert: 1 },
  ostrad: { n: 'Ostrad', d: 'günstig, braucht mehr Zuwendung', lack: '#2f6fb0', verschleiss: 1.35, diesel: 1.05, tempo: 0.98, wert: 0.92 },
  tannhof: { n: 'Tannhof', d: 'sparsam im Verbrauch', lack: '#5b6470', verschleiss: 1, diesel: 0.6, tempo: 1, wert: 1 },
};
const m = (art: Art, marke: MarkeId, name: string, ps: number, leistung: number, preis: number, br = 0.6, gr = 1, nurAlt = false): Modell => ({ art, marke, n: name, ps, leistung, preis, br, gr, nurAlt });

export const MASCHINEN: Record<string, Modell> = {
  t45: m('traktor', 'brummer', 'Brummer 45', 45, 0, 14000, 0, 0.72, true),
  t75: m('traktor', 'brummer', 'Brummer 75', 75, 0, 32000, 0, 0.82),
  t80: m('traktor', 'ostrad', 'Ostrad 80', 80, 0, 25000, 0, 0.83),
  t130: m('traktor', 'brummer', 'Brummer 130', 130, 0, 68000, 0, 0.98),
  t150: m('traktor', 'ostrad', 'Ostrad 150', 150, 0, 62000, 0, 1),
  t185: m('traktor', 'tannhof', 'Tannhof 185', 185, 0, 114000, 0, 1.07),
  t220: m('traktor', 'brummer', 'Brummer 220', 220, 0, 152000, 0, 1.14),
  t300: m('traktor', 'halmer', 'Halmer 300', 300, 0, 245000, 0, 1.24),

  g3: m('boden', 'ostrad', 'Grubber 3 m', 65, 1.2, 9000, 0.55),
  g5: m('boden', 'brummer', 'Grubber 5 m', 120, 2.8, 21000, 0.78),
  g7: m('boden', 'halmer', 'Grubber 7 m', 180, 5, 44000, 0.96),
  g9: m('boden', 'tannhof', 'Grubber 9 m', 280, 7.6, 84000, 1.1),
  s3: m('saat', 'ostrad', 'Sämaschine 3 m', 60, 1.2, 14000, 0.55),
  s4: m('saat', 'tannhof', 'Sämaschine 4 m', 115, 2.8, 36000, 0.75),
  s6: m('saat', 'halmer', 'Sämaschine 6 m', 190, 5, 88000, 0.96),
  s9: m('saat', 'brummer', 'Sämaschine 9 m', 275, 8, 148000, 1.1),
  x3: m('pflege', 'ostrad', 'Pflegegerät 12 m', 50, 3.2, 12000, 0.7),
  x6: m('pflege', 'halmer', 'Pflegegerät 24 m', 110, 7, 42000, 1.05),
  x9: m('pflege', 'tannhof', 'Pflegegerät 36 m', 190, 11, 82000, 1.25),
  c8: m('wagen', 'tannhof', 'Transportwagen 8 t', 65, 2.4, 24000, 0.6),
  c18: m('wagen', 'halmer', 'Transportwagen 18 t', 130, 5, 62000, 0.75),

  e4: m('drescher', 'halmer', 'Ährenkönig 4', 0, 1.7, 70000, 0.9, 0.95),
  e7: m('drescher', 'brummer', 'Dreschmeister 7', 0, 3.7, 165000, 1.05, 1.1),
  e10: m('drescher', 'halmer', 'Ährenkönig 10', 0, 6.4, 345000, 1.2, 1.25),
  r2: m('roder', 'ostrad', 'Rodefix 2', 0, 1.0, 98000, 0.7, 1),
  r6: m('roder', 'halmer', 'Rodefix 6', 0, 3.2, 190000, 1, 1.2),
};
/** Modelle bis Version 1.0.0-rc.2 und ihr heutiger Nachfolger. null = gibt es nicht mehr, der Wert wird erstattet. */
export const NACHFOLGER: Record<string, string | null> = {
  t110: 't130', t145: 't150', t240: 't220', p3: 'g3', p5: 'g5', p8: 'g7', l2: 's3', l4: 's4', d12: 'x3', f12: 'x3', k6: 'x3', w6: 'x3', d24: 'x6', f24: 'x6', k12: 'x6', w12: 'x6', m3: 'c8', a8: 'c8', b1: 'c8', m6: 'c18', a18: 'c18', b2: 'c18', e5: 'e4', e8: 'e7', v1: null,
};
export const FAHRBAR: Art[] = ['traktor', 'drescher', 'roder'];
export const STARTPARK: [string, number, number, Eigenheit[]][] = [['t75', 58, 21, ['treu']], ['t80', 47, 17, ['klapprig']], ['g3', 60, 14, []], ['s3', 62, 12, []], ['x3', 68, 9, []]];
export const EIGENHEITEN: Record<Eigenheit, { n: string; d: string }> = {
  treu: { n: 'treu', d: 'geht fast nie kaputt' }, durstig: { n: 'durstig', d: 'braucht 40 % mehr Diesel' }, flott: { n: 'flott', d: 'schafft 10 % mehr' }, klapprig: { n: 'klapprig', d: 'verschleißt schneller' },
  liebling: { n: 'Liebling der Mannschaft', d: 'wer damit fährt, lernt doppelt so schnell' }, sparsam: { n: 'sparsam', d: 'braucht 30 % weniger Diesel' }, klassiker: { n: 'Klassiker', d: 'wird mit den Jahren wertvoller' },
};
export const HERKUNFT = ['Aus erster Hand, immer in der Halle gestanden.', 'Der Vorbesitzer geht in Rente.', 'Stand lange still, läuft aber sofort an.', 'Vom Nachbarn, der sich vergrößert hat.', 'Ein bisschen Rost, viel Charme.', 'Gepflegt, mit dickem Wartungsheft.', 'Aus einer Hofauflösung.', 'Das Radio funktioniert auch noch.'];
export const LACKE: [string, string][] = [['#c8402b', 'Rot'], ['#3f8f4f', 'Grün'], ['#2f6fb0', 'Blau'], ['#5b6470', 'Grau'], ['#e0a02b', 'Gelb'], ['#e07a2c', 'Orange'], ['#7a4a8f', 'Violett'], ['#e9e4d6', 'Creme']];
