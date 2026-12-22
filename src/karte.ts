// Karten der drei Gemarkungen: Gelände, Wege, Felder, Wegsuche. Eine Kachel entspricht einem Hektar.
import type { FruchtId, KartenId, Stand } from './typen.ts';
export const B = 34, H = 34;
export const GRAS = 0, WALD = 1, WASSER = 2, STRASSE = 3, WEG = 4, HOF = 5, FELD = 6, WEIDE = 7, DORF = 8, DEICH = 9;
export type Rechteck = [number, number, number, number];
export interface FeldOrt { id: string; n: string; r: Rechteck; start?: FruchtId[] }
export interface Karte {
  id: KartenId; T: Uint8Array; felder: FeldOrt[]; feld: Record<string, FeldOrt>; spur: Record<string, [number, number][]>; nr: Int16Array; feldAn: (string | null)[];
  waldrand: [number, number][]; gras: [number, number][]; wege: [number, number][]; dorf: Rechteck; haeuser: [number, number][]; kirche: [number, number]; raeder: [number, number][];
}
export const TOR: [number, number] = [17, 18];             // Hofeinfahrt
export const HOFPLATZ = { x: 17, y: 17, b: 7, h: 6 };      // liegt auf jeder Karte gleich
export const WEIDE_R: Rechteck = [17, 23, 7, 2];
export const RAND: [number, number] = [16, 33];            // hier kommen Lohnunternehmer an und Maschinen fahren vom Hof
export const ix = (x: number, y: number) => y * B + x;
export const hash = (x: number, y: number, k = 0) => {
  let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Kacheln eines Feldes in Fahrreihenfolge: Bahnen entlang der langen Seite, hin und zurück. */
export function bahnen([x, y, b, h]: Rechteck) {
  const l: [number, number][] = [];
  if (b >= h) for (let j = 0; j < h; j++) for (let i = 0; i < b; i++) l.push([x + (j % 2 ? b - 1 - i : i), y + j]);
  else for (let i = 0; i < b; i++) for (let j = 0; j < h; j++) l.push([x + i, y + (i % 2 ? h - 1 - j : j)]);
  return l;
}

interface Vorlage { felder: FeldOrt[]; wald: (n: number, rand: number, x: number, y: number) => boolean; wasser: (x: number, y: number) => boolean; deich?: (x: number, y: number) => boolean; dorf: Rechteck; strassen: Rechteck[]; wege: Rechteck[]; haeuser: [number, number][]; kirche: [number, number]; raeder: [number, number][] }
const VORLAGE: Record<KartenId, Vorlage> = {
  boerde: {
    felder: [
      { id: 'haus', n: 'Hausacker', r: [12, 17, 4, 2], start: ['weizen', 'gerste', 'raps'] }, { id: 'garten', n: 'Gartenstück', r: [12, 20, 4, 2], start: ['bohne', 'weizen', 'gerste'] },
      { id: 'kirch', n: 'Kirchbreite', r: [17, 14, 4, 2], start: ['gerste', 'raps', 'weizen'] }, { id: 'lang', n: 'Lange Breite', r: [12, 12, 4, 4], start: ['raps', 'weizen', 'gerste'] },
      { id: 'berg', n: 'Bergacker', r: [17, 9, 4, 4] }, { id: 'sued', n: 'Südhang', r: [10, 23, 6, 3] }, { id: 'ost', n: 'Ostfeld', r: [22, 12, 5, 4] }, { id: 'tief', n: 'Tiefes Land', r: [17, 26, 5, 4] },
      { id: 'west', n: 'Westkamp', r: [5, 12, 6, 4] }, { id: 'moor', n: 'Moorstück', r: [5, 17, 6, 4] }, { id: 'weit', n: 'Weites Feld', r: [25, 17, 5, 5] }, { id: 'hoch', n: 'Hochebene', r: [10, 5, 6, 5] },
    ],
    wald: (n, rand) => (rand < 3 && n > -0.5) || (rand < 6 && n > 1.2), wasser: (x, y) => Math.hypot((x - 26.5) / 3.3, (y - 6) / 2.2) < 1,
    dorf: [24, 25, 8, 7], strassen: [[23, 28, 9, 1]], wege: [[24, 17, 1, 11], [4, 22, 12, 1], [4, 11, 12, 1]],
    haeuser: [[24.6, 26.2], [26.4, 25.7], [28.4, 26.3], [30.2, 25.8], [25.3, 29.3], [27.3, 29.8], [29.5, 29.3], [26.2, 31], [30.3, 31]], kirche: [28.1, 31], raeder: [[3.5, 8], [30.5, 10.5], [6, 28]],
  },
  marsch: {
    felder: [
      { id: 'deich', n: 'Deichkamp', r: [11, 17, 5, 4], start: ['weizen', 'raps', 'gerste'] }, { id: 'sand', n: 'Sandstück', r: [17, 12, 6, 4], start: ['raps', 'weizen', 'bohne'] },
      { id: 'koog', n: 'Alter Koog', r: [10, 10, 6, 5] }, { id: 'norder', n: 'Norderfeld', r: [17, 5, 7, 5] }, { id: 'wester', n: 'Westerkoog', r: [3, 10, 6, 5] }, { id: 'suder', n: 'Süderfeld', r: [10, 23, 6, 6] },
      { id: 'hafen', n: 'Hafenbreite', r: [25, 10, 6, 5] }, { id: 'grode', n: 'Große Grode', r: [25, 17, 6, 6] }, { id: 'polder', n: 'Polder', r: [3, 17, 6, 4] }, { id: 'tiefm', n: 'Tiefland', r: [17, 26, 6, 5] }, { id: 'priel', n: 'Am Priel', r: [3, 23, 6, 5] },
    ],
    wald: (n, rand, x, y) => x > 25 && y < 8 && rand < 4 && n > 0.4, wasser: (x, y) => x < 1 || y < 2 || x === 9 || (y === 22 && x < 16) || (y === 11 && x > 23) || (y === 4 && x > 9 && x < 25), deich: (x, y) => x === 1 || y === 2,
    dorf: [25, 24, 7, 8], strassen: [[23, 27, 9, 1]], wege: [[24, 17, 1, 11], [2, 15, 14, 1], [2, 21, 14, 1]],
    haeuser: [[25.5, 24.6], [27.4, 25.1], [29.4, 24.7], [25.6, 28.6], [27.6, 29], [29.8, 28.5], [26, 30.6]], kirche: [28.4, 30.7], raeder: [[2.5, 6], [6, 6.5], [13, 6.3], [28, 5.5], [31.5, 16], [2.5, 30], [7.5, 30.5]],
  },
  bergland: {
    felder: [
      { id: 'hofb', n: 'Hofbreite', r: [12, 17, 4, 2], start: ['weizen', 'bohne', 'gerste'] }, { id: 'stein', n: 'Steinacker', r: [13, 20, 3, 3], start: ['bohne', 'weizen', 'gerste'] },
      { id: 'linde', n: 'An der Linde', r: [17, 13, 4, 3], start: ['raps', 'weizen', 'gerste'] }, { id: 'kreuz', n: 'Kreuzfeld', r: [12, 13, 4, 3], start: ['gerste', 'raps', 'weizen'] },
      { id: 'hang', n: 'Oberer Hang', r: [17, 9, 4, 3] }, { id: 'eck', n: 'Waldeck', r: [22, 13, 4, 3] }, { id: 'grund', n: 'Mühlengrund', r: [7, 13, 4, 3] }, { id: 'leite', n: 'Sommerleite', r: [7, 17, 4, 3] },
      { id: 'rain', n: 'Hoher Rain', r: [11, 24, 5, 3] }, { id: 'kuhle', n: 'Lehmkuhle', r: [17, 26, 4, 4] }, { id: 'eiche', n: 'Eichenfeld', r: [25, 17, 4, 4] }, { id: 'rode', n: 'Neurode', r: [22, 8, 4, 4] },
      { id: 'kuppe', n: 'Kuppe', r: [11, 7, 5, 4] }, { id: 'winkel', n: 'Winkelacker', r: [6, 22, 4, 4] }, { id: 'gipfel', n: 'Gipfelfeld', r: [17, 4, 4, 4] },
    ],
    wald: (n, rand, x, y) => rand < 3 || n > (hash(x, y, 77) < 0.5 ? 0.1 : 0.6), wasser: (x, y) => Math.abs(x - 29.5 - Math.sin(y * 0.4) * 1.3) < 0.6 && y < 24,
    dorf: [24, 25, 7, 6], strassen: [[23, 27, 8, 1]], wege: [[24, 17, 1, 11], [5, 21, 7, 1], [6, 12, 10, 1], [17, 12, 10, 1]],
    haeuser: [[24.6, 25.3], [26.6, 25.6], [28.6, 25.2], [24.8, 28.6], [27, 28.9]], kirche: [29, 28.7], raeder: [[4.5, 4.5], [31.5, 25]],
  },
};
function baue(id: KartenId): Karte {
  const v = VORLAGE[id], T = new Uint8Array(B * H), setze = ([x, y, b, h]: Rechteck, t: number) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + b; i++) T[ix(i, j)] = t; };
  for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) {
    const rand = Math.min(x, y, B - 1 - x, H - 1 - y), n = Math.sin(x * 0.55 + 2) + Math.cos(y * 0.47) + Math.sin((x - y) * 0.3);
    if (v.wald(n, rand, x, y)) T[ix(x, y)] = WALD;
    if (v.wasser(x, y)) T[ix(x, y)] = WASSER;
    if (v.deich?.(x, y)) T[ix(x, y)] = DEICH;
  }
  setze(v.dorf, DORF); setze([16, 0, 1, H], STRASSE); setze([0, 16, B, 1], STRASSE);
  for (const r of v.wege) setze(r, WEG);
  for (const r of v.strassen) setze(r, STRASSE);
  setze([HOFPLATZ.x, HOFPLATZ.y, HOFPLATZ.b, HOFPLATZ.h], HOF); setze(WEIDE_R, WEIDE);
  for (const f of v.felder) setze(f.r, FELD);
  const spur = Object.fromEntries(v.felder.map(f => [f.id, bahnen(f.r)])), nr = new Int16Array(B * H).fill(-1), feldAn = new Array<string | null>(B * H).fill(null);
  for (const f of v.felder) spur[f.id].forEach(([x, y], i) => { nr[ix(x, y)] = i; feldAn[ix(x, y)] = f.id; });
  const waldrand: [number, number][] = [], gras: [number, number][] = [], wege: [number, number][] = [];
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < B - 2; x++) {
    const t = T[ix(x, y)], n = [T[ix(x + 1, y)], T[ix(x - 1, y)], T[ix(x, y + 1)], T[ix(x, y - 1)]];
    if (t === GRAS && n.includes(WALD)) waldrand.push([x, y]); if (t === GRAS && (n.includes(WEG) || n.includes(STRASSE))) gras.push([x, y]); if (t === WEG) wege.push([x, y]);
  }
  return { id, T, felder: v.felder, feld: Object.fromEntries(v.felder.map(f => [f.id, f])), spur, nr, feldAn, waldrand: waldrand.length ? waldrand : gras, gras, wege, dorf: v.dorf, haeuser: v.haeuser, kirche: v.kirche, raeder: v.raeder };
}
const fertig: Partial<Record<KartenId, Karte>> = {};
export const karte = (s: Pick<Stand, 'karte'> | KartenId): Karte => { const id = typeof s === 'string' ? s : s.karte; return fertig[id] ??= baue(id); };

const KOSTEN: Record<number, number> = { [STRASSE]: 1, [WEG]: 1.2, [HOF]: 1.5, [GRAS]: 3, [WEIDE]: 9, [FELD]: 6, [DORF]: 5, [WALD]: 30, [DEICH]: 12, [WASSER]: 200 };
/** Kürzester Weg (Dijkstra mit Halde); Wege werden bevorzugt, Felder und Wasser gemieden. */
export function weg(k: Karte, ax: number, ay: number, zx: number, zy: number): [number, number][] {
  const klemm = (v: number, m: number) => Math.max(0, Math.min(m - 1, Math.round(v)));
  const s = ix(klemm(ax, B), klemm(ay, H)), z = ix(klemm(zx, B), klemm(zy, H));
  if (s === z) return [[zx, zy]];
  const d = new Float32Array(B * H).fill(1e9), von = new Int32Array(B * H).fill(-1), halde: [number, number][] = [[0, s]];
  d[s] = 0;
  while (halde.length) {
    const [dd, c] = halde[0], letzt = halde.pop()!;
    if (halde.length) {
      halde[0] = letzt; let i = 0;
      for (;;) { let q = 2 * i + 1; if (q >= halde.length) break; if (q + 1 < halde.length && halde[q + 1][0] < halde[q][0]) q++; if (halde[i][0] <= halde[q][0]) break; [halde[i], halde[q]] = [halde[q], halde[i]]; i = q; }
    }
    if (c === z) break;
    if (dd > d[c]) continue;
    const x = c % B, y = (c / B) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= B || ny >= H) continue;
      const n = ix(nx, ny), p = KOSTEN[k.T[n]];
      if (dd + p >= d[n]) continue;
      d[n] = dd + p; von[n] = c; halde.push([d[n], n]);
      let i = halde.length - 1;
      while (i) { const q = (i - 1) >> 1; if (halde[q][0] <= halde[i][0]) break; [halde[q], halde[i]] = [halde[i], halde[q]]; i = q; }
    }
  }
  const p: [number, number][] = [];
  for (let c = z; c !== s && c >= 0; c = von[c]) p.push([c % B, (c / B) | 0]);
  return p.reverse();
}
