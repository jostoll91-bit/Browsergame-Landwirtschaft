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
  t110: m('traktor', 'tannhof', 'Tannhof 110', 110, 0, 57000, 0, 0.93),
  t130: m('traktor', 'brummer', 'Brummer 130', 130, 0, 68000, 0, 0.98),
  t145: m('traktor', 'halmer', 'Halmer 145', 145, 0, 81000, 0, 1),
  t150: m('traktor', 'ostrad', 'Ostrad 150', 150, 0, 62000, 0, 1),
  t185: m('traktor', 'tannhof', 'Tannhof 185', 185, 0, 114000, 0, 1.07),
  t220: m('traktor', 'brummer', 'Brummer 220', 220, 0, 152000, 0, 1.14),
  t240: m('traktor', 'ostrad', 'Ostrad 240', 240, 0, 142000, 0, 1.15),
  t300: m('traktor', 'halmer', 'Halmer 300', 300, 0, 245000, 0, 1.24),

  g3: m('grubber', 'ostrad', 'Grubber 3 m', 65, 1.2, 9000, 0.55),
  g5: m('grubber', 'brummer', 'Grubber 5 m', 120, 2.8, 21000, 0.78),
  g7: m('grubber', 'halmer', 'Grubber 7 m', 180, 5, 44000, 0.96),
  g9: m('grubber', 'tannhof', 'Grubber 9 m', 280, 7.6, 84000, 1.1),
  p3: m('pflug', 'ostrad', 'Dreischarpflug', 70, 0.9, 8000, 0.45),
  p5: m('pflug', 'brummer', 'Fünfscharpflug', 125, 2, 22000, 0.62),
  p8: m('pflug', 'halmer', 'Achtscharpflug', 215, 4, 48000, 0.85),
  s3: m('saat', 'ostrad', 'Sämaschine 3 m', 60, 1.2, 14000, 0.55),
  s4: m('saat', 'tannhof', 'Säkombination 4 m', 115, 2.8, 36000, 0.75),
  s6: m('saat', 'halmer', 'Säkombination 6 m', 190, 5, 88000, 0.96),
  s9: m('saat', 'brummer', 'Säkombination 9 m', 275, 8, 148000, 1.1),
  l2: m('leger', 'ostrad', 'Kartoffelleger zweireihig', 70, 1, 12000, 0.5),
  l4: m('leger', 'tannhof', 'Kartoffelleger vierreihig', 115, 2.4, 36000, 0.8),
  d12: m('streuer', 'ostrad', 'Düngerstreuer 12 m', 50, 3, 7000, 0.5),
  d24: m('streuer', 'tannhof', 'Düngerstreuer 24 m', 110, 7, 24000, 0.7),
  f12: m('spritze', 'ostrad', 'Feldspritze 12 m', 50, 3.4, 9000, 0.7),
  f24: m('spritze', 'halmer', 'Feldspritze 24 m', 105, 8, 33000, 1.1),
  k6: m('striegel', 'ostrad', 'Striegel 6 m', 60, 3, 10000, 0.8),
  k12: m('striegel', 'brummer', 'Striegel 12 m', 115, 7, 26000, 1.1),
  w6: m('walze', 'ostrad', 'Glattwalze 6 m', 60, 4, 7000, 0.8),
  w12: m('walze', 'brummer', 'Cambridgewalze 12 m', 125, 9, 21000, 1.1),
  m3: m('maeher', 'tannhof', 'Mäh- und Ladewagen', 65, 2, 22000, 0.6),
  m6: m('maeher', 'halmer', 'Großladewagen', 125, 4.5, 62000, 0.8),
  b1: m('presse', 'ostrad', 'Rundballenpresse', 70, 3.4, 15000, 0.5),
  b2: m('presse', 'tannhof', 'Quaderballenpresse', 145, 8, 54000, 0.65),
  a8: m('anhaenger', 'brummer', 'Kipper 8 t', 60, 0.2, 7000, 0.5),
  a18: m('anhaenger', 'halmer', 'Muldenkipper 18 t', 125, 0.35, 26000, 0.6),
  v1: m('lader', 'brummer', 'Frontlader', 60, 0, 9000, 0.4),

  e4: m('drescher', 'halmer', 'Ährenkönig 4', 0, 1.7, 78000, 0.9, 0.95),
  e5: m('drescher', 'ostrad', 'Steppenwolf 5', 0, 2.2, 82000, 1, 1),
  e7: m('drescher', 'brummer', 'Dreschmeister 7', 0, 3.6, 172000, 1.05, 1.1),
  e8: m('drescher', 'tannhof', 'Kornstolz 8', 0, 4.4, 218000, 1.1, 1.14),
  e10: m('drescher', 'halmer', 'Ährenkönig 10', 0, 6.4, 345000, 1.2, 1.25),
  r2: m('roder', 'ostrad', 'Rodefix 2', 0, 1.2, 98000, 0.7, 1),
  r6: m('roder', 'halmer', 'Rodefix 6', 0, 3.2, 235000, 1, 1.2),
};
export const FAHRBAR: Art[] = ['traktor', 'drescher', 'roder'];
export const STARTPARK: [string, number, number, Eigenheit[]][] = [['t75', 58, 21, ['treu']], ['t80', 47, 17, ['klapprig']], ['g3', 60, 14, []], ['s3', 62, 12, []], ['d12', 70, 9, []], ['f12', 66, 10, []]];
export const EIGENHEITEN: Record<Eigenheit, { n: string; d: string }> = {
  treu: { n: 'treu', d: 'geht fast nie kaputt' }, durstig: { n: 'durstig', d: 'braucht 40 % mehr Diesel' }, flott: { n: 'flott', d: 'schafft 10 % mehr' }, klapprig: { n: 'klapprig', d: 'verschleißt schneller' },
  liebling: { n: 'Liebling der Mannschaft', d: 'wer damit fährt, lernt doppelt so schnell' }, sparsam: { n: 'sparsam', d: 'braucht 30 % weniger Diesel' }, klassiker: { n: 'Klassiker', d: 'wird mit den Jahren wertvoller' },
};
export const HERKUNFT = ['Aus erster Hand, immer in der Halle gestanden.', 'Der Vorbesitzer geht in Rente.', 'Stand lange still, läuft aber sofort an.', 'Vom Nachbarn, der sich vergrößert hat.', 'Ein bisschen Rost, viel Charme.', 'Gepflegt, mit dickem Wartungsheft.', 'Aus einer Hofauflösung.', 'Das Radio funktioniert auch noch.'];
export const LACKE: [string, string][] = [['#c8402b', 'Rot'], ['#3f8f4f', 'Grün'], ['#2f6fb0', 'Blau'], ['#5b6470', 'Grau'], ['#e0a02b', 'Gelb'], ['#e07a2c', 'Orange'], ['#7a4a8f', 'Violett'], ['#e9e4d6', 'Creme']];
