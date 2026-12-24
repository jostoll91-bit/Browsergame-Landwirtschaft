// Landschaft, Hof, Dorf, Tiere, Menschen und Verkehr.
import { DORF, GRAS, WALD, WEIDE_R, hash, ix, type Karte, type Rechteck, WASSER } from '../karte.ts';
import * as K from '../kern/index.ts';
import type { Stand } from '../typen.ts';
import type { Objekt } from './felder.ts';
import { bild, boden, dunkel, hell, iso, kreis, lichter, linie, misch, type Palette, quader, schatten, sicht, vieleck, zuSehen } from './werkzeug.ts';

const abend = () => bild.nacht > 0.2;
interface HausOpt { kamin?: boolean; tore?: number; torFarbe?: string; solar?: number; markise?: string }
export function haus(x: number, y: number, w: number, d: number, h: number, rh: number, wand: string, dach: string, o: HausOpt = {}) {
  schatten(x, y, w, d, h + rh);
  const A = iso(x, y + d), V = iso(x + w, y + d), C = iso(x + w, y);
  vieleck(wand, A[0], A[1], V[0], V[1], V[0], V[1] - h, A[0], A[1] - h); vieleck(dunkel(wand, 0.18), V[0], V[1], C[0], C[1], C[0], C[1] - h, ...iso(x + w, y + d / 2, h + rh), V[0], V[1] - h);
  const P = (u: number, z: number) => iso(x + w * u, y + d, z), feld = (f: string, u0: number, u1: number, z0: number, z1: number) => vieleck(f, ...P(u0, z0), ...P(u1, z0), ...P(u1, z1), ...P(u0, z1));
  if (o.tore) for (let i = 0; i < o.tore; i++) { const u = (i + 0.14) / o.tore, v = (i + 0.86) / o.tore; feld(o.torFarbe || '#5b6b62', u, v, 0, h * 0.8); for (let z = 1; z < 4; z++) linie('rgba(0,0,0,.18)', 0.8, ...P(u, h * 0.2 * z), ...P(v, h * 0.2 * z)); }
  else {
    feld('#6d4a30', 0.44, 0.56, 0, h * 0.62); const licht = abend();
    for (const u of [0.1, 0.27, 0.66, 0.83]) { feld('#f6f2e4', u - 0.015, u + 0.115, h * 0.36, h * 0.78); feld(licht ? '#ffd779' : '#5b7f92', u, u + 0.1, h * 0.41, h * 0.73); }
    if (licht) { const q = P(0.5, h * 0.5); lichter.push([q[0], q[1], 34]); }
    if (o.markise) for (let i = 0; i < 6; i++) { const u = 0.04 + i * 0.153, a = P(u, h * 0.86), b = P(u + 0.153, h * 0.86), e = iso(x + w * (u + 0.153), y + d + 0.22, h * 0.6), f = iso(x + w * u, y + d + 0.22, h * 0.6); vieleck(i % 2 ? '#fff8ec' : o.markise, ...a, ...b, ...e, ...f); }
  }
  const g = 0.13, R0 = iso(x - g, y + d / 2, h + rh), R1 = iso(x + w + g, y + d / 2, h + rh), E0 = iso(x - g, y + d + 0.16, h - 2), E1 = iso(x + w + g, y + d + 0.16, h - 2), F0 = iso(x - g, y - 0.16, h - 2), F1 = iso(x + w + g, y - 0.16, h - 2), df = bild.zeit === 3 && !o.solar ? misch(dach, '#f3f8fa', 0.8) : dach;
  vieleck(dunkel(df, 0.16), ...F0, ...F1, ...R1, ...R0); vieleck(df, ...E0, ...E1, ...R1, ...R0);
  const auf = (u: number, v: number): [number, number] => [E0[0] + (E1[0] - E0[0]) * u + (R0[0] - E0[0]) * v, E0[1] + (E1[1] - E0[1]) * u + (R0[1] - E0[1]) * v];
  if (o.solar) for (let i = 0; i < o.solar; i++) for (let j = 0; j < 2; j++) { const u = 0.06 + i * 0.88 / o.solar, v = 0.12 + j * 0.42, b = 0.8 / o.solar; vieleck('#23426b', ...auf(u, v), ...auf(u + b, v), ...auf(u + b, v + 0.36), ...auf(u, v + 0.36)); linie('rgba(190,220,245,.5)', 0.7, ...auf(u + b / 2, v), ...auf(u + b / 2, v + 0.36)); }
  else for (let i = 1; i < 4; i++) linie('rgba(40,20,10,.13)', 0.8, ...auf(0, i / 4), ...auf(1, i / 4));
  if (o.kamin) { const k = iso(x + w * 0.75, y + d * 0.4, h + rh); vieleck(dunkel(wand, 0.3), k[0] - 2.5, k[1] + 5, k[0] + 2.5, k[1] + 5, k[0] + 2.5, k[1] - 7, k[0] - 2.5, k[1] - 7); if (bild.zeit !== 1) for (let i = 0; i < 4; i++) { const t = (bild.jetzt / 2600 + i / 4) % 1; kreis(`rgba(235,238,238,${0.45 * (1 - t)})`, k[0] + t * 13, k[1] - 9 - t * 26, 2 + t * 5); } }
}

// ---------------- Natur ----------------
export interface Baum { x: number; y: number; s: number; nadel?: boolean; busch?: boolean; obst?: boolean; v: number }
const wald: Partial<Record<string, Baum[]>> = {};
export function baeume(k: Karte): Baum[] {
  return wald[k.id + k.land] ??= (() => {
    const l: Baum[] = [], berg = k.id === 'bergland' ? 0.72 : 0.5;
    for (let y = 0; y < k.h; y++) for (let x = 0; x < k.b; x++) {
      const t = k.T[ix(x, y)], h = hash(x, y, 1);
      if (t === WALD) for (let i = 0; i < (h < 0.55 ? 2 : 1); i++) l.push({ x: x + 0.2 + hash(x, y, 5 + i) * 0.6, y: y + 0.2 + hash(x, y, 8 + i) * 0.6, s: 0.85 + hash(x, y, 11 + i) * 0.5, nadel: hash(x, y, 14 + i) < berg, v: hash(x, y, 17 + i) });
      else if (t === GRAS && h < (k.id === 'marsch' ? 0.05 : 0.12)) l.push({ x: x + 0.5, y: y + 0.5, s: h < 0.06 ? 0.7 + h * 5 : 0.6, busch: h >= 0.06, v: hash(x, y, 20) });
      else if (t === DORF && h < 0.25) l.push({ x: x + 0.15, y: y + 0.8, s: 0.6 + h, v: hash(x, y, 20) });
    }
    for (const [x, y] of [[17.25, 17.15], [23.75, 21.8], [15.6, 19.5]]) l.push({ x, y, s: 1, v: hash(x | 0, y | 0, 3) });
    return l;
  })();
}
export function baum(t: Baum, P: Palette, trocken = false) {
  const [a, b] = iso(t.x, t.y), s = t.s, z = bild.zeit, w = sicht.ruhig ? 0 : Math.sin(bild.jetzt / 1500 + t.x + t.y * 0.6) * 1.1 * s, laub = trocken && z === 1 ? misch(P.laub[(t.v * 3) | 0], '#b9a24e', 0.25) : P.laub[(t.v * 3) | 0];
  if (t.busch) { boden(a + 3, b, 9 * s, 3.5 * s); const f = z === 3 ? '#c4d0d4' : laub; kreis(dunkel(f, 0.12), a, b - 5 * s, 9 * s, 7 * s); kreis(f, a - 1.5 * s, b - 7 * s, 7 * s, 5 * s); return; }
  boden(a + 7 * s, b + 2, 13 * s, 5 * s); vieleck('#6b4a30', a - 1.8 * s, b, a + 1.8 * s, b, a + 1.2 * s, b - 14 * s, a - 1.2 * s, b - 14 * s);
  if (t.nadel) for (let i = 0; i < 3; i++) { const y = b - (7 + i * 10) * s, r = (13 - i * 3.3) * s, o = w * (i + 1) / 3, f = z === 3 ? misch(P.nadel, '#f3f8fa', 0.35) : P.nadel; vieleck(hell(f, 0.1), a - r + o, y, a + o, y + 2 * s, a + o * 1.3, y - 18 * s); vieleck(dunkel(f, 0.14), a + o, y + 2 * s, a + r + o, y, a + o * 1.3, y - 18 * s); }
  else if (z === 3) for (const [dx, dy] of [[-8, 27], [7, 29], [0, 34], [-4, 20], [9, 22]]) linie('#7b6a5a', 1.5 * s, a, b - 13 * s, a + dx * s + w, b - dy * s);
  else { const f = laub, x = a + w; kreis(dunkel(f, 0.16), x + 3 * s, b - 20 * s, 13 * s, 10 * s); kreis(f, x - 3 * s, b - 23 * s, 12 * s, 10 * s); kreis(f, x + 2 * s, b - 30 * s, 9 * s, 8 * s); kreis(hell(f, 0.18), x - 4 * s, b - 29 * s, 6 * s, 5 * s); if (t.obst) for (let i = 0; i < 7; i++) kreis(z === 0 ? '#ffe9f0' : '#d2432f', x + (hash(i, 3) - 0.5) * 20 * s, b - (16 + hash(i, 5) * 18) * s, z === 0 ? 2 : 1.7); }
}
export function windrad(x: number, y: number, ph: number) {
  const [a, b] = iso(x, y), w = sicht.ruhig ? ph : bild.jetzt / 1400 + ph, h = 118; boden(a + 14, b + 4, 20, 5);
  vieleck('#f4f6f5', a - 3, b, a + 3, b, a + 1.4, b - h, a - 1.4, b - h); vieleck('#d5dcdc', a, b, a + 3, b, a + 1.4, b - h, a, b - h);
  for (let i = 0; i < 3; i++) { const r = w + i * Math.PI * 2 / 3, u = Math.cos(r), v = Math.sin(r); vieleck('#ffffff', a - v * 2, b - h + u * 2, a + u * 46, b - h + v * 46, a + v * 2.4, b - h - u * 2.4); } kreis('#c9d2d2', a, b - h, 3.2); if (abend()) { kreis('#e2493a', a, b - h - 4, 1.8); }
}

// ---------------- Tiere und Menschen ----------------
export function kuh(x: number, y: number, i: number) {
  const [a, b] = iso(x, y), f = i % 2 ? '#f5f1ea' : '#7a4a30', r = hash(i, 4) < 0.5 ? -1 : 1, kopf = sicht.ruhig ? 0 : Math.max(0, Math.sin(bild.jetzt / 1700 + i * 2)) * 4, c = bild.c; c.save(); c.translate(a, b); c.scale(r, 1); boden(0, 0, 9, 3.4);
  for (const u of [-5, -3, 3, 5]) linie(dunkel(f, 0.3), 1.4, u, -4, u, 0); kreis(f, 0, -7, 7.6, 4.2); if (i % 2) { kreis('#2e2622', -2, -8, 2.8, 2); kreis('#2e2622', 4, -6, 1.8, 1.6); } kreis(f, 8.4, -9 + kopf, 2.8, 2.3); kreis('#e0aaa0', 10.4, -8.3 + kopf, 1.2); c.restore();
}
export function mensch(x: number, y: number, i: number, geht = true) {
  const [a, b] = iso(x, y), s = geht && !sicht.ruhig ? Math.sin(bild.jetzt / 130 + i) * 2 : 0, hemd = ['#3c6fa5', '#c8553d', '#5a8f4e', '#d9a02c', '#7a5a9a', '#4a8a8a'][i % 6]; boden(a, b, 4, 1.8);
  linie('#3b3a44', 2, a - 1, b - 6, a - 1 - s * 0.7, b); linie('#3b3a44', 2, a + 1, b - 6, a + 1 + s * 0.7, b); vieleck(hemd, a - 2.6, b - 6, a + 2.6, b - 6, a + 2.2, b - 13, a - 2.2, b - 13); linie('#e8bf98', 1.4, a - 2.6, b - 12, a - 3.4, b - 7.5 + s * 0.4); linie('#e8bf98', 1.4, a + 2.6, b - 12, a + 3.4, b - 7.5 - s * 0.4); kreis('#e8bf98', a, b - 15.4, 2.4); kreis(['#5a3a22', '#d9b05a', '#2e2622', '#8a4a2a'][i % 4], a, b - 16.8, 2.7, 1.6);
}
function hund(x: number, y: number, r: number) { const [a, b] = iso(x, y), c = bild.c, w = sicht.ruhig ? 0 : Math.sin(bild.jetzt / 90) * 1.5; c.save(); c.translate(a, b); c.scale(r, 1); boden(0, 0, 5, 2); for (const u of [-2.6, 2.4]) linie('#9a6a3c', 1.3, u, -3, u, 0); kreis('#c08a50', 0, -4.6, 4, 2.3); kreis('#c08a50', 4.2, -7, 2.1); kreis('#7a4e2a', 3.4, -7.4, 1, 1.6); linie('#c08a50', 1.4, -3.8, -5, -6, -8 + w); c.restore(); }
function huhn(x: number, y: number, i: number) { const [a, b] = iso(x, y), p = sicht.ruhig ? 0 : Math.max(0, Math.sin(bild.jetzt / 260 + i * 3)) * 2, f = i % 3 ? '#fbf7ee' : '#a9622f'; boden(a, b, 3, 1.3); kreis(f, a, b - 3, 2.8, 2.1); kreis(f, a + 2.4, b - 5.4 + p, 1.4); kreis('#d2432f', a + 2.6, b - 6.8 + p, 0.8); }
function reh(x: number, y: number, i: number) { const [a, b] = iso(x, y), k = sicht.ruhig ? 0 : Math.max(0, Math.sin(bild.jetzt / 2100 + i * 2)) * 5, c = bild.c; c.save(); c.translate(a, b); c.scale(i % 2 ? 1 : -1, 1); boden(0, 0, 7, 2.6); for (const u of [-4, -2.6, 3, 4.4]) linie('#8a5a34', 1.1, u, -6, u, 0); kreis('#b0763f', 0, -8, 6, 3); linie('#b0763f', 2.2, 4.6, -9, 7, -13 + k); kreis('#b0763f', 7.8, -13.6 + k, 2.1, 1.5); linie('#8a5a34', 0.9, 7, -15 + k, 6.4, -18 + k); kreis('#fff8ec', -5.8, -8, 1.3); c.restore(); }
function storch(a: number, b: number, fliegt: boolean) { if (fliegt) { const w = Math.sin(bild.jetzt / 260) * 5; vieleck('#fbfbf7', a - 5, b, a + 5, b - 1, a + 5, b + 1.5, a - 5, b + 2); vieleck('#fbfbf7', a - 1, b, a + 3, b, a - 1, b - 9 - w); vieleck('#2e2622', a - 1, b - 5 - w * 0.6, a + 1.6, b - 4 - w * 0.5, a - 2, b - 11 - w); linie('#e0502f', 1.2, a + 5, b, a + 10, b + 0.6); return; } linie('#e0502f', 1, a - 0.6, b, a - 0.6, b - 6); linie('#e0502f', 1, a + 1, b, a + 1, b - 6); kreis('#fbfbf7', a, b - 9, 3.6, 2.6); kreis('#2e2622', a - 2.6, b - 8.4, 2, 1.2); linie('#fbfbf7', 1.6, a + 2.4, b - 10, a + 3.4, b - 15); kreis('#fbfbf7', a + 3.6, b - 16, 1.6); linie('#e0502f', 1.3, a + 4.6, b - 16, a + 9, b - 14.6); }

// ---------------- Verkehr ----------------
export function verkehr(k: Karte, o: Objekt[], stop: boolean) {
  if (sicht.ruhig) return;
  ([['#e9e4d6', 5200, 0, 1], ['#3f7fb3', 7900, 1, -1], ['#d9a02c', 9700, 0, -1], ['#8b4f8f', 12800, 1, 1]] as [string, number, number, number][]).forEach(([f, tempo, quer, r], i) => {
    const L = quer ? k.b : k.h, u = ((bild.jetzt / tempo * 4 + i * 11) % (L + 14)) - 7, p = r > 0 ? u : L - 1 - u; if (p < 0 || p > L - 1) return;
    const v = 16 + ((r > 0) === !quer ? 0.7 : 0.3); auto(o, quer ? p : v, quer ? v : p, !!quer, f);
  });
  if (stop) for (let i = 0; i < 2; i++) auto(o, 16.98 + i * 0.5, 22.86, false, ['#c8553d', '#5a8f9a'][i]);
}
function auto(o: Objekt[], x: number, y: number, quer: boolean, f: string) { const l = 0.2, b = 0.09, dx = quer ? l : b, dy = quer ? b : l; o.push([x + y, () => { const [a, z] = iso(x, y); if (!zuSehen(a, z)) return; boden(a + 2, z + 1, 11, 5); bild.kontur = true; quader(x - dx, y - dy, x + dx, y + dy, 2, 6, f); quader(x - dx * 0.55, y - dy * 0.75, x + dx * 0.5, y + dy * 0.75, 6, 10, '#7fa3b2', f); bild.kontur = false; if (abend()) lichter.push([a, z - 4, 18]); }]); }

// ---------------- Hof ----------------
function silo(x: number, y: number, r: number, h: number) { const [a, b] = iso(x, y), R = r * 45, c = bild.c; boden(a + 8, b + 3, R * 1.3, R * 0.7); vieleck('#c9d0d0', a - R, b, a - R, b - h, a, b - h, a, b + R * 0.5); vieleck('#aab4b5', a, b + R * 0.5, a, b - h, a + R, b - h, a + R, b); kreis('#b9c2c3', a, b, R, R * 0.5); vieleck('#c9d0d0', a - R, b, a - R, b - h, a - R * 0.2, b - h, a - R * 0.2, b + R * 0.45); for (let z = 8; z < h; z += 9) { c.strokeStyle = 'rgba(60,70,70,.22)'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(a, b - z, R, R * 0.5, 0, 0, Math.PI); c.stroke(); } vieleck('#e8ecea', a - R, b - h, a + R, b - h, a, b - h - R * 0.8); vieleck('#c3cccc', a, b - h + R * 0.4, a + R, b - h, a, b - h - R * 0.8); }
function gaerbehaelter(x: number, y: number, r: number) { const [a, b] = iso(x, y), R = r * 45, h = 13, c = bild.c; boden(a + 8, b + 3, R * 1.2, R * 0.7); kreis('#8f9a92', a, b, R, R * 0.5); c.fillStyle = '#a7b2a9'; c.fillRect(a - R, b - h, R * 2, h); kreis('#3f7a55', a, b - h, R, R * 0.5); c.fillStyle = '#3f7a55'; c.beginPath(); c.ellipse(a, b - h, R, R * 0.85, 0, Math.PI, 0); c.fill(); c.fillStyle = '#5a9a72'; c.beginPath(); c.ellipse(a - R * 0.25, b - h - 1, R * 0.55, R * 0.6, 0, Math.PI, 0); c.fill(); }
export function hof(s: Stand, o: Objekt[], P: Palette) {
  const g = s.gebaeude, z = (k: string) => s.zaehler[k] || 0, setze = (x: number, y: number, w: number, d: number, f: () => void) => { o.push([x + y + (w + d) / 2, f]); }, r = sicht.ruhig, t = bild.jetzt;
  setze(18, 17.15, 1.9, 1.05, () => { haus(18, 17.15, 1.9, 1.05, 17, 17, '#f4ecd8', '#b9472f', { kamin: true, solar: g.solar > 1 ? 5 : 0 }); if (z('storch') && bild.zeit < 2) { const [a, b] = iso(18.3, 17.65, 33); vieleck('#7a5a3a', a - 8, b, a + 8, b, a + 6, b - 4, a - 6, b - 4); storch(a - 2, b - 4, false); storch(a + 4, b - 3, false); } });
  setze(20.6, 17.15, 2.7, 1.2, () => haus(20.6, 17.15, 2.7, 1.2, 19, 13, '#a9bfae', '#6f8791', { tore: 3, torFarbe: '#3f5b4c', solar: g.solar ? 8 : 0 }));
  for (let i = 0; i < g.lager * 2; i++) { const x = 18.15 + (i % 3) * 0.72, y = 19 + Math.floor(i / 3) * 0.6; o.push([x + y, () => silo(x, y, 0.27, 30 + g.lager * 6)]); }
  if (g.stall) setze(21.9, 19.1, 1.9, 1 + g.stall * 0.55, () => haus(21.9, 19.1, 1.9, 1 + g.stall * 0.55, 13, 12, '#d9c3a0', '#8c4a35', { tore: 2, torFarbe: '#5a4030' }));
  if (g.werkstatt) setze(19.4, 21.95, 1.9, 0.85, () => haus(19.4, 21.95, 1.9, 0.85, 14, 9, '#c7ccd0', '#3f6d8c', { tore: 2, torFarbe: '#d3763a' }));
  if (g.laden) { setze(17.15, 21.75, 1.5, 0.8, () => haus(17.15, 21.75, 1.5, 0.8, 14, 10, '#fbf3e2', '#7a4a35', { markise: '#c8402b' })); s.sortiment.slice(0, g.laden).forEach((_, i) => { const x = 17.4 + i * 0.45; o.push([x + 23.05, () => { quader(x, 22.72, x + 0.28, 22.9, 0, 5, '#a57e53'); for (let q = 0; q < 4; q++) { const [a, b] = iso(x + 0.05 + q * 0.06, 22.8, 6); kreis(['#d2432f', '#e6b83e', '#7fa84a'][(q + i) % 3], a, b, 2); } }]); }); }
  if (g.biogas) for (let i = 0; i < g.biogas; i++) { const x = 23.25 - i * 1.05, y = 23.45 + i * 0.75; o.push([x + y, () => gaerbehaelter(x, y, 0.5)]); }
  const [zx, zy, zb, zh] = WEIDE_R, breit = g.biogas ? zb - 2 : zb;
  if (g.stall && bild.zeit !== 3) { const n = Math.round((3 + g.stall * 4) * (s.haltung === 'weide' ? 1.5 : 0.7)); for (let i = 0; i < n; i++) { const q = r ? 0 : Math.sin(t / 9000 + i * 1.9) * 0.4, x = zx + 0.6 + hash(i, 1) * (breit - 1.2) + q, y = zy + 0.3 + hash(i, 2) * 1.4; o.push([x + y, () => kuh(x, y, i)]); } }
  for (let i = 0; i <= zb; i++) for (const j of [0, zh]) o.push([zx + i + zy + j + (j ? 0.02 : 0), () => { if (i < zb) for (const h of [3.5, 6.5]) linie('#a57e53', 1.2, ...iso(zx + i, zy + j, h), ...iso(zx + i + 1, zy + j, h)); const [a, b] = iso(zx + i, zy + j); vieleck('#8a6742', a - 1, b, a + 1, b, a + 1, b - 8, a - 1, b - 8); }]);
  if (g.laden && s.sortiment.includes('eier')) for (let i = 0; i < 7; i++) { const x = 18.9 + hash(i, 7) * 0.9 + (r ? 0 : Math.sin(t / 3000 + i * 2) * 0.12), y = 22.95 + hash(i, 8) * 0.25; o.push([x + y, () => huhn(x, y, i)]); }
  if (z('hund')) { const q = r ? 0 : t / 2600, x = 20 + Math.sin(q) * 1.6, y = 19.6 + Math.sin(q * 0.7) * 0.35; o.push([x + y, () => hund(x, y, Math.cos(q) > 0 ? 1 : -1)]); }
  if (z('katze')) o.push([20.4 + 18.5, () => { const [a, b] = iso(20.4, 18.5); boden(a, b, 4, 1.6); kreis('#d98a3c', a, b - 2.4, 3.8, 2.2); kreis('#d98a3c', a + 3.4, b - 4.6, 1.8); }]);
  if (z('obst')) for (let i = 0; i < 4; i++) { const b = { x: 17.6 + i * 1.35, y: 25.35, s: 0.62, v: hash(i, 9), obst: true }; o.push([b.x + b.y, () => baum(b, P)]); }
  if (z('bienen')) for (let i = 0; i < 3; i++) { const x = 15.35, y = 22.7 + i * 0.32; o.push([x + y, () => { quader(x, y, x + 0.2, y + 0.2, 1, 8, ['#e6b83e', '#6fa0c8', '#e9e4d6'][i]); if (!r && bild.zeit < 2) { const [a, b] = iso(x + 0.1, y + 0.1, 12); for (let q = 0; q < 3; q++) kreis('#3a2a10', a + Math.sin(t / 200 + q * 2 + i) * 8, b + Math.cos(t / 170 + q * 3) * 5, 0.8); } }]); }
  // Wer gerade nichts zu tun hat, ist auf dem Hof unterwegs
  s.leute.forEach((p, i) => { const j = K.arbeitVon(s, p.id); if (j || abend()) return; const q = r ? i : t / 5200 + i * 1.7, x = 19.4 + Math.sin(q) * 1.9, y = 18.62 + Math.sin(q * 1.3 + i) * 0.22; o.push([x + y, () => mensch(x, y, i)]); });
  if (g.laden && !abend()) for (let i = 0; i < 2; i++) { const x = 17.7 + i * 0.5 + (r ? 0 : Math.sin(t / 4000 + i * 3) * 0.2), y = 23; o.push([x + y, () => mensch(x, y, i + 3, false)]); }
}
export function dorf(k: Karte, o: Objekt[]) {
  const winter = bild.zeit === 3, marsch = k.id === 'marsch', wand = marsch ? ['#a5503c', '#b3604a', '#e9e2d2'] : ['#f1e6d0', '#e8d2b4', '#dfe4df'], dach = marsch ? ['#6d6f78', '#c2a468', '#4f5a62'] : ['#b5523a', '#8d4a3a', '#6d6f78'];
  k.haeuser.forEach(([x, y], i) => o.push([x + y + 1, () => haus(x, y, 1.15, 0.85, 13, 12, wand[i % 3], dach[(i * 2) % 3], { kamin: i % 2 === 0 || winter })]));
  const [x, y] = k.kirche; o.push([x + y + 1.3, () => { haus(x, y, 1.6, 0.9, 19, 14, '#efe9dc', '#6d4b42'); quader(x - 0.6, y + 0.1, x, y + 0.7, 0, 42, '#efe9dc'); const [a, b] = iso(x - 0.3, y + 0.4, 42), L = iso(x - 0.65, y + 0.75, 41), V = iso(x + 0.05, y + 0.75, 41), R = iso(x + 0.05, y + 0.05, 41); vieleck('#5d6f6a', ...L, ...V, a, b - 34); vieleck('#465651', ...V, ...R, a, b - 34); linie('#d8b13e', 1.4, a, b - 34, a, b - 42); linie('#d8b13e', 1.4, a - 3, b - 39, a + 3, b - 39); }]);
  if (marsch) o.push([24.2 + 13.2 - 30, () => leuchtturm(3.4, 3.6)]);
}
function leuchtturm(x: number, y: number) { const [a, b] = iso(x, y); boden(a + 8, b + 3, 16, 6); for (let i = 0; i < 5; i++) { const u = 9 - i * 1.1, v = 9 - (i + 1) * 1.1; vieleck(i % 2 ? '#f6f3ea' : '#c8402b', a - u, b - i * 15, a + u, b - i * 15, a + v, b - i * 15 - 15, a - v, b - i * 15 - 15); vieleck('rgba(20,16,12,.16)', a, b - i * 15, a + u, b - i * 15, a + v, b - i * 15 - 15, a, b - i * 15 - 15); } vieleck('#ffe08a', a - 3.5, b - 75, a + 3.5, b - 75, a + 3.5, b - 83, a - 3.5, b - 83); vieleck('#3a4650', a - 5, b - 83, a + 5, b - 83, a, b - 90); if (abend()) lichter.push([a, b - 79, 70]); }

// ---------------- Dorfprojekte und altes Gut ----------------
export function projekte(s: Stand, k: Karte, o: Objekt[], P: Palette) {
  const ruhe = sicht.ruhig, t = bild.jetzt, sommer = bild.zeit === 1, winter = bild.zeit === 3;
  for (const id of s.projekte) {
    const ort = k.orte[id];
    if (id === 'allee') {
      const reihe: [number, number][] = []; for (let y = 25.4; y < k.h - 0.5; y += 1.25) reihe.push([15.86, y], [17.14, y]); for (let x = k.b - 0.7; x > 24.5; x -= 1.25) reihe.push([x, 15.86]);
      reihe.forEach(([x, y], i) => { if (k.T[ix(Math.floor(x), Math.floor(y))] !== WASSER && zuSehen(...iso(x, y))) o.push([x + y, () => baum({ x, y, s: 0.62, v: hash(i, 21) }, P)]); }); continue;
    }
    if (!ort) continue; const [x, y] = ort;
    if (id === 'muehle') o.push([x + y + 2, () => windmuehle(x + 1, y + 1)]);
    if (id === 'turm') o.push([x + y + 2, () => turm(x + 1, y + 1)]);
    if (id === 'freibad') {
      o.push([x + y + 0.2, () => { quader(x, y, x + 2, y + 2, 0, 1.5, winter ? '#dfe5e6' : '#d9cdb4'); vieleck(winter ? '#cfe0e8' : '#4fb4d8', ...iso(x + 0.25, y + 0.3, 2), ...iso(x + 1.75, y + 0.3, 2), ...iso(x + 1.75, y + 1.35, 2), ...iso(x + 0.25, y + 1.35, 2)); for (const v of [0.65, 1]) linie('rgba(255,255,255,.7)', 1, ...iso(x + 0.3, y + v, 2), ...iso(x + 1.7, y + v, 2)); if (!winter && !ruhe) for (let i = 0; i < 3; i++) { const [a, b] = iso(x + 0.5 + i * 0.4 + Math.sin(t / 1800 + i) * 0.12, y + 0.8, 3); kreis('#e8bf98', a, b, 1.7); } }]);
      o.push([x + y + 3, () => { if (winter) return; [[0.35, '#e2493a'], [0.95, '#f2c230'], [1.55, '#3f8fc0']].forEach(([u, f]) => { const [a, b] = iso(x + (u as number), y + 1.72); linie('#8a6742', 1.2, a, b, a, b - 14); vieleck(f as string, a - 8, b - 12, a + 8, b - 12, a, b - 18); }); }]);
    }
    if (id === 'spielplatz') {
      o.push([x + y + 0.2, () => vieleck(winter ? '#e6e8e6' : '#e0c98f', ...iso(x + 0.1, y + 0.1), ...iso(x + 1.9, y + 0.1), ...iso(x + 1.9, y + 1.9), ...iso(x + 0.1, y + 1.9))]);
      o.push([x + y + 1.6, () => { const [a, b] = iso(x + 0.6, y + 0.8); linie('#3f6d8c', 1.6, a - 5, b, a - 5, b - 20); linie('#3f6d8c', 1.6, a + 3, b + 2, a + 3, b - 18); for (let i = 1; i < 5; i++) linie('#3f6d8c', 1, a - 5, b - i * 4, a + 3, b + 2 - i * 4); vieleck('#e2493a', a - 5, b - 19, a + 3, b - 17, a + 24, b + 3, a + 17, b + 5); }]);
      o.push([x + y + 2.8, () => { const [a, b] = iso(x + 1.35, y + 1.25), w = ruhe ? 0 : Math.sin(t / 420) * 6; linie('#a5632f', 2, a - 14, b, a - 9, b - 22); linie('#a5632f', 2, a - 4, b + 3, a - 9, b - 22); linie('#a5632f', 2, a + 12, b + 7, a + 11, b - 15); linie('#a5632f', 2, a - 9, b - 22, a + 11, b - 15); linie('#5a5a5a', 0.9, a, b - 19, a + w, b - 3); linie('#5a5a5a', 0.9, a + 4, b - 17, a + 4 + w, b - 1); vieleck('#f2c230', a - 1 + w, b - 4, a + 5 + w, b - 2, a + 5 + w, b, a - 1 + w, b - 2); if (!abend() && !winter) kreis('#c8553d', a + 2 + w, b - 7, 2.6, 3.4); }]);
      if (!abend()) for (let i = 0; i < (sommer ? 3 : 2); i++) { const u = x + 0.5 + i * 0.5, v = y + 1.75; o.push([u + v, () => mensch(u, v, i + 1, false)]); }
    }
  }
}
function windmuehle(x: number, y: number) {
  const [a, b] = iso(x, y), h = 62, w = sicht.ruhig ? 0.5 : bild.jetzt / 2600; boden(a + 14, b + 4, 30, 11);
  vieleck('#efe6d2', a - 19, b, a, b + 8, a, b - h, a - 11, b - h); vieleck('#cdbfa4', a, b + 8, a + 19, b, a + 11, b - h, a, b - h); vieleck('#6d4a30', a - 12, b + 3, a - 6, b + 5.5, a - 6, b - 12, a - 12, b - 14); for (const z of [26, 42]) vieleck(abend() ? '#ffd779' : '#5b7f92', a - 10, b - z, a - 5, b - z + 2, a - 5, b - z - 6, a - 10, b - z - 8);
  vieleck('#7a3f2e', a - 14, b - h, a + 14, b - h, a + 5, b - h - 15, a - 6, b - h - 15); const c = bild.c; c.save(); c.translate(a - 5, b - h - 3);
  for (let i = 0; i < 4; i++) { c.save(); c.rotate(w + i * Math.PI / 2); linie('#5a4030', 2.4, 0, 0, 0, -44); vieleck('rgba(250,244,228,.92)', 1, -10, 10, -10, 10, -43, 1, -43); for (let q = 1; q < 5; q++) linie('rgba(90,64,48,.55)', 0.8, 1, -10 - q * 6.6, 10, -10 - q * 6.6); c.restore(); } kreis('#5a4030', 0, 0, 3.4); c.restore();
  if (abend()) lichter.push([a, b - 20, 40]);
}
function turm(x: number, y: number) {
  const [a, b] = iso(x, y), h = 92; boden(a + 14, b + 3, 26, 9); const holz = '#9a6f45';
  for (const [u, v, o] of [[-15, -2, -7], [15, -2, 7], [0, 7, 0]] as const) linie(u > 0 ? '#7d5836' : holz, 3, a + u, b + v, a + o, b - h);
  for (let i = 0; i < 5; i++) { const z = i * 18, r = 15 - i * 1.6; linie('#b98b5c', 1.6, a - r, b - z - 2, a, b - z + 6 - i, a + r, b - z - 2); linie('#b98b5c', 1.1, a - r, b - z - 2, a, b - z - 14); linie('#7d5836', 1.1, a, b - z + 5 - i, a + r - 2, b - z - 20); }
  vieleck('#b98b5c', a - 13, b - h, a, b - h + 7, a + 13, b - h, a, b - h - 7); vieleck('#8a6742', a - 13, b - h, a, b - h + 7, a, b - h - 2, a - 13, b - h - 9); vieleck('#735334', a, b - h + 7, a + 13, b - h, a + 13, b - h - 9, a, b - h - 2); for (const u of [-11, 11]) linie(holz, 1.6, a + u, b - h - 8, a + u, b - h - 20); vieleck('#b5523a', a - 17, b - h - 18, a, b - h - 10, a, b - h - 33); vieleck('#8f3f2d', a, b - h - 10, a + 17, b - h - 18, a, b - h - 33); if (!abend()) { bild.c.save(); bild.c.translate(0, -h + 2); mensch(x, y, 2, false); bild.c.restore(); }
}
export function gutshof([x, y]: Rechteck, o: Objekt[]) {
  o.push([x + y + 2.4, () => haus(x + 0.35, y + 0.3, 2.5, 1.2, 24, 18, '#f0dfb8', '#5d6f7a', { kamin: true })]);
  o.push([x + y + 5, () => haus(x + 3.5, y + 0.35, 3.1, 1.35, 20, 14, '#b8694c', '#6d4b42', { tore: 4, torFarbe: '#3f5b4c' })]);
}

/** Baustellen der Nebenarbeiten: Holzstapel, Heuhaufen, Schotter. */
export function neben(s: Stand, o: Objekt[]) {
  for (const n of s.neben) o.push([n.x + n.y + 0.9, () => {
    const [a, b] = iso(n.x + 0.75, n.y + 0.7), teil = 1 - n.rest / 9; boden(a, b + 1, 12, 5);
    if (n.art === 'holz') for (let i = 0; i < 6; i++) { const q = i < 3 ? 0 : i < 5 ? 1 : 2, x = a - 7 + (i - [0, 3, 5][q]) * 6 + q * 3; if (i / 6 > teil + 0.35) continue; kreis('#8a5a34', x + 5, b - 3 - q * 5, 3, 3); linie('#8a5a34', 6, x, b - 3 - q * 5, x + 5, b - 3 - q * 5); kreis('#e0bd8a', x, b - 3 - q * 5, 2.8, 2.8); }
    else if (n.art === 'heu') { kreis('#b9b356', a, b - 4, 10, 7); kreis('#d2cb74', a - 2, b - 6, 7, 5); } else if (n.art === 'hecke') { kreis('#4f7a3a', a - 5, b - 3, 6, 4); kreis('#6b9a4c', a + 3, b - 3, 7, 4); linie('#6b4a30', 1.4, a - 8, b, a + 8, b - 5); } else { kreis('#a9a59a', a, b - 3, 10, 5); kreis('#c4c0b4', a - 2, b - 5, 6, 3); }
  }]);
}
/** Wildtiere am Waldrand und Störche in der Luft. */
export function wild(s: Stand, k: Karte, o: Objekt[], himmel: (() => void)[]) {
  const m = Math.floor(s.t / 12), stelle = k.waldrand[(m * 37) % k.waldrand.length]; if (stelle && !s.jobs.some(j => Math.hypot(j.x - stelle[0], j.y - stelle[1]) < 4)) for (let i = 0; i < 2 + (m % 2); i++) { const x = stelle[0] + 0.3 + hash(i, m) * 0.9, y = stelle[1] + 0.3 + hash(m, i) * 0.9; if (k.T[ix(Math.floor(x), Math.floor(y))] !== WASSER) o.push([x + y, () => reh(x, y, i)]); }
  if (s.zaehler.storch && bild.zeit < 2 && !sicht.ruhig && !abend()) himmel.push(() => { const q = bild.jetzt / 5200, [a, b] = iso(16 + Math.cos(q) * 7, 16 + Math.sin(q) * 7, 90); bild.c.save(); bild.c.translate(a, b); bild.c.scale(-Math.sin(q) - Math.cos(q) > 0 ? 1 : -1, 1); storch(0, 0, true); bild.c.restore(); });
}
