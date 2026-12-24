// Felder Kachel für Kachel: Erde, Saat, wachsende Bestände, Stoppeln, Ballen.
import { FRUECHTE } from '../daten/spiel.ts';
import { hash, ix, type Karte } from '../karte.ts';
import * as K from '../kern/index.ts';
import type { Feld, FruchtId, Stand } from '../typen.ts';
import { bild, boden, dunkel, hell, iso, kreis, linie, misch, raute, sicht, vieleck } from './werkzeug.ts';

export type Objekt = [number, () => void];
export const HOEHE: Record<FruchtId, number> = { weizen: 10, gerste: 9, raps: 12, mais: 22, bohne: 9, klee: 5, ruebe: 7, kartoffel: 8 };
const GRUEN: Record<FruchtId, string> = { weizen: '#6da544', gerste: '#85b254', raps: '#6f9f47', mais: '#4d8c38', bohne: '#6c9c50', klee: '#62a845', ruebe: '#4f9440', kartoffel: '#4c8a45' };
const ERDE = '#8b6444', STOPPEL = '#cdb16b';
/** Sichtbares Wachstum: Winterfrüchte bleiben bis zum Frühling klein. */
function gestalt(k: FruchtId, g: number) {
  const c = FRUECHTE[k]; let h;
  if (k === 'klee') h = 0.25 + 0.75 * g; else if (c.winter) h = g < 0.5 ? 0.04 + g * 0.24 : 0.16 + Math.min(1, (g - 0.5) / 0.33) * 0.84; else h = 0.03 + Math.min(1, g / 0.65) * 0.97;
  return { h: HOEHE[k] * h, reife: k === 'klee' || k === 'ruebe' ? 0 : Math.max(0, Math.min(1, (g - 0.84) / 0.15)) };
}
/** Aktuelle Höhe eines Bestands in Bildpunkten. */
export const bestandsHoehe = (k: FruchtId, g: number) => gestalt(k, g).h;
export function bestand(x: number, y: number, k: FruchtId, g: number, tag: number, quer: boolean, o: { winter?: boolean; nass?: boolean; fremd?: boolean; trocken?: boolean }, objekte: Objekt[]) {
  const [a, b] = iso(x, y), v = hash(x, y, 2) * 0.1, { h, reife } = gestalt(k, g), q = FRUECHTE[k], bluete = k === 'raps' && tag > 100 && tag < 146 ? Math.min(1, (tag - 100) / 8, (146 - tag) / 8) : 0;
  const rillen = (farbe: string, n: number, br = 1) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; if (quer) linie(farbe, br, ...iso(x + t, y), ...iso(x + t, y + 1)); else linie(farbe, br, ...iso(x, y + t), ...iso(x + 1, y + t)); } };
  let farbe = misch(misch(GRUEN[k], '#3d7a30', v * 2), q.farbe, reife); if (bluete) farbe = misch(farbe, '#f5d922', bluete); if (k === 'raps' && reife) farbe = misch(farbe, '#b98f4a', reife * 0.7); if (k === 'kartoffel' && reife) farbe = misch(farbe, '#a58f4e', reife * 0.7);
  if (o.trocken) farbe = misch(farbe, '#cdb667', 0.22); if (o.fremd) farbe = misch(farbe, '#9a9a86', 0.22); if (o.winter) farbe = misch(farbe, '#eef4f5', 0.5); if (o.nass) farbe = dunkel(farbe, 0.07);
  if (h < 3) {
    raute(o.winter ? '#e2e8e8' : misch(misch(ERDE, '#4a3020', v + (o.nass ? 0.12 : 0)), farbe, k === 'klee' ? 0.85 : 0.12 + h * 0.16), a, b);
    if (sicht.zoom > 0.5) { if (k === 'kartoffel') rillen('rgba(60,38,24,.45)', 4, 3); rillen(farbe, k === 'kartoffel' || k === 'ruebe' ? 4 : 5, 0.7 + h * 0.8); } return;
  }
  objekte.push([x + y + 1, () => {
    const w = sicht.ruhig ? 0.3 : Math.sin(bild.jetzt / 900 - x * 0.9 + y * 0.5) * 0.5 + 0.5, L = iso(x, y + 1), V = iso(x + 1, y + 1), R = iso(x + 1, y), c = bild.c;
    vieleck(dunkel(farbe, 0.2), L[0] - 1, L[1], V[0], V[1] + 0.5, V[0], V[1] - h, L[0] - 1, L[1] - h); vieleck(dunkel(farbe, 0.34), V[0], V[1] + 0.5, R[0] + 1, R[1], R[0] + 1, R[1] - h, V[0], V[1] - h);
    raute(misch(farbe, '#fff6c8', w * (0.06 + reife * 0.12)), a, b - h); if (sicht.zoom <= 0.5) return;
    c.save(); c.translate(0, -h); const breit = k === 'mais' || k === 'ruebe' || k === 'kartoffel'; rillen(dunkel(farbe, 0.16), breit ? 4 : 5, breit ? 2.2 : 1); c.restore();
    if (k === 'mais' || k === 'bohne') for (let i = 0; i < 5; i++) { const [u, z] = iso(x + hash(x, y, i + 30), y + hash(x, y, i + 40), h); linie(hell(farbe, 0.25), 1.2, u, z + 2, u + (w - 0.5), z - 4); }
    const bl = bluete ? '#fff08a' : k === 'klee' ? '#e6b7d2' : k === 'kartoffel' && g > 0.45 && g < 0.75 ? '#f7f2ff' : ''; if (bl) for (let i = 0; i < 6; i++) { const [u, z] = iso(x + hash(x, y, i + 30), y + hash(x, y, i + 40), h); kreis(bl, u, z - 1, 1.3, 1); }
  }]);
}
export function feldKachel(s: Stand, karte: Karte, f: Feld, x: number, y: number, objekte: Objekt[]) {
  const i = karte.nr[ix(x, y)], [a, b] = iso(x, y), tag = K.jahrTag(s.t), fertig = i < f.erledigt - 0.5, r = karte.feld[f.id].r, quer = r[2] < r[3], winter = K.schnee(s), nass = !!s.regen, fremdlauf = !f.besitz;
  let k = f.frucht, g = K.wuchs(s, f), art: 'wuchs' | 'stoppel' | 'erde' | 'saat' = 'wuchs';
  if (fremdlauf) { const n = K.fremd(s, f); k = n.frucht; g = n.g; const lohn = s.jobs.find(j => j.typ === 'nachbar' && j.feld === f.id); if (n.stufe === 'stoppel') art = lohn?.art === 'boden' && fertig ? 'erde' : 'stoppel'; else if (n.stufe === 'erde') art = 'erde'; else if (lohn && fertig) art = 'stoppel'; }
  else if (f.stufe === 'stoppel') art = fertig && f.offen !== 'stroh' ? 'erde' : 'stoppel';
  else if (f.stufe === 'bereit') art = fertig ? 'saat' : 'erde';
  else if (f.stufe === 'reif' && fertig) art = FRUECHTE[k].frisch ? 'erde' : 'stoppel';
  else if (k === 'klee' && fertig) g = 0.05;
  const v = hash(x, y, 2) * 0.1;
  const rillen = (farbe: string, n: number, br = 1) => { for (let q = 0; q < n; q++) { const t = (q + 0.5) / n; if (quer) linie(farbe, br, ...iso(x + t, y), ...iso(x + t, y + 1)); else linie(farbe, br, ...iso(x, y + t), ...iso(x + 1, y + t)); } };
  if (art === 'erde' || art === 'saat') {
    raute(misch(misch(ERDE, '#4a3020', v + (nass ? 0.12 : 0)), '#eef3f4', winter ? 0.6 : 0), a, b);
    if (sicht.zoom > 0.5) { const damm = art === 'saat' && k === 'kartoffel'; rillen(winter ? 'rgba(90,70,60,.3)' : 'rgba(50,30,18,.38)', art === 'saat' && !damm ? 6 : 4, art === 'saat' && !damm ? 0.9 : damm ? 3 : 1.8); if (art === 'saat') rillen('rgba(215,185,135,.25)', 3, 0.8); }
    return;
  }
  if (art === 'stoppel') {
    raute(misch(misch(STOPPEL, '#8f7a45', v * 2 + (nass ? 0.12 : 0) + Math.min(0.4, Math.max(0, s.t - f.abgeerntet - 20) / 150)), '#eef3f4', winter ? 0.65 : 0), a, b); if (sicht.zoom > 0.5) rillen('rgba(110,85,35,.35)', 5, 0.9);
    const stroh = !fremdlauf && f.stufe === 'stoppel' && FRUECHTE[f.vor[0] || 'klee'].stroh, frisch = s.t - f.abgeerntet < 30;
    if (stroh && f.stroh && !fertig && sicht.zoom > 0.5) rillen('rgba(236,209,131,.8)', 2, 3.5);
    if (stroh && frisch && i % 3 === 1 && (f.offen === 'stroh' ? fertig : !f.stroh) && !(f.offen === 'boden' && fertig) && K.hat(s, 'wagen')) objekte.push([x + y + 1, () => { const [u, w] = iso(x + 0.5, y + 0.5); boden(u + 3, w + 2, 8, 3.5); kreis('#d9b75c', u + 2, w - 4, 6, 6); kreis('#ecd183', u - 2, w - 4, 5.4, 6); linie('#b8923d', 0.9, u - 5, w - 4, u + 1, w - 4); }]);
    return;
  }
  bestand(x, y, k, g, tag, quer, { winter, nass, fremd: fremdlauf, trocken: (!fremdlauf && (f.schaden || 0) > 0.08) || s.jahrArt === 'duerre' && tag > 140 && tag < 260 }, objekte);
}
