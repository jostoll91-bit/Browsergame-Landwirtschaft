// Zeichenwerkzeug: Kamera, isometrische Umrechnung, Grundformen, Farben. Licht kommt von links oben.
export const KB = 64, KH = 32;
export const sicht = { w: 1, h: 1, dpr: 1, zoom: 1, x: 0, y: 0, ruhig: false, licht: true, b: 34, t: 34 }; // b und t: aktuelle Größe der Gemarkung
/** Gemeinsamer Zustand eines Bildes: Zeichenfläche, Uhr, Jahreszeit (0 Frühling bis 3 Winter), Dunkelheit 0..1. */
export const bild = { c: null as unknown as CanvasRenderingContext2D, jetzt: 0, zeit: 0, nacht: 0, kontur: false };
export type Punkt = [number, number];
export const iso = (x: number, y: number, z = 0): Punkt => [(x - y) * KB / 2, (x + y) * KH / 2 - z];
export const zuKachel = (px: number, py: number): Punkt => {
  const a = ((px - sicht.w / 2) / sicht.zoom + sicht.x) / (KB / 2), b = ((py - sicht.h / 2) / sicht.zoom + sicht.y) / (KH / 2);
  return [(a + b) / 2, (b - a) / 2];
};
export const zuBild = (x: number, y: number, z = 0): Punkt => { const [a, b] = iso(x, y, z); return [(a - sicht.x) * sicht.zoom + sicht.w / 2, (b - sicht.y) * sicht.zoom + sicht.h / 2]; };
export function klemmeSicht() { sicht.x = Math.max(-sicht.t * 26, Math.min(sicht.b * 26, sicht.x)); sicht.y = Math.max(60, Math.min((sicht.b + sicht.t) * 15, sicht.y)); }
export function zentriere(x: number, y: number, sanft = 1) { const [a, b] = iso(x, y); sicht.x += (a - sicht.x) * sanft; sicht.y += (b - sicht.y) * sanft; klemmeSicht(); }
export function zoome(px: number, py: number, f: number) {
  const wx = (px - sicht.w / 2) / sicht.zoom + sicht.x, wy = (py - sicht.h / 2) / sicht.zoom + sicht.y;
  sicht.zoom = Math.max(sicht.b > 34 ? 0.25 : 0.35, Math.min(2.6, sicht.zoom * f)); sicht.x = wx - (px - sicht.w / 2) / sicht.zoom; sicht.y = wy - (py - sicht.h / 2) / sicht.zoom; klemmeSicht();
}
export const zuSehen = (a: number, b: number, m = 90) => { const x = (a - sicht.x) * sicht.zoom + sicht.w / 2, y = (b - sicht.y) * sicht.zoom + sicht.h / 2, z = sicht.zoom; return x > -m * z && x < sicht.w + m * z && y > -m * z && y < sicht.h + m * 1.4 * z; };

export interface Palette { gras: string; wiese: string; wald: string; wasser: string; weg: string; himmel: string; laub: string[]; nadel: string }
export const PAL: Palette[] = [
  { gras: '#8fbf57', wiese: '#a4cb62', wald: '#6a9f49', wasser: '#4b93b8', weg: '#c3a878', himmel: '#cfe6e4', laub: ['#79b04a', '#8cbd55', '#689f42'], nadel: '#35713a' },
  { gras: '#80b049', wiese: '#94bb50', wald: '#588c3c', wasser: '#3f86ab', weg: '#c9ae7c', himmel: '#c8e2e6', laub: ['#558f38', '#649c42', '#497f31'], nadel: '#2d6433' },
  { gras: '#a3a552', wiese: '#b5ab58', wald: '#8a8a40', wasser: '#4a7f98', weg: '#b89a6c', himmel: '#ead9c0', laub: ['#cf7f2f', '#dca23a', '#b05c2b'], nadel: '#315f33' },
  { gras: '#e7eef0', wiese: '#dee8eb', wald: '#d3dfe3', wasser: '#a9cad8', weg: '#d8d6cd', himmel: '#d5e0e8', laub: ['#7f6f60', '#7f6f60', '#7f6f60'], nadel: '#325a3e' },
];
const hx = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const cache = new Map<string, string>();
export function misch(a: string, b: string, t: number) {
  t = Math.round(Math.max(0, Math.min(1, t)) * 32) / 32; const k = a + b + t; let r = cache.get(k);
  if (!r) { const x = hx(a), y = hx(b); r = '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); if (cache.size > 8000) cache.clear(); cache.set(k, r); }
  return r;
}
export const dunkel = (f: string, t = 0.2) => misch(f, '#1a1410', t), hell = (f: string, t = 0.15) => misch(f, '#fff8dc', t);
const KONTUR = 'rgba(38,26,18,.55)', SCHATTEN = 'rgba(25,30,20,.18)';
export function vieleck(f: string, ...p: number[]) { const c = bild.c; c.fillStyle = f; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); if (bild.kontur) { c.strokeStyle = KONTUR; c.lineWidth = 0.8; c.lineJoin = 'round'; c.stroke(); } }
export function kreis(f: string, x: number, y: number, rx: number, ry = rx) { const c = bild.c; c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); }
export function linie(f: string, b: number, ...p: number[]) { const c = bild.c; c.strokeStyle = f; c.lineWidth = b; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); }
export const boden = (x: number, y: number, rx: number, ry: number) => kreis(SCHATTEN, x, y, rx, ry);
export function raute(f: string, a: number, b: number, e = 0.5) { const c = bild.c; c.fillStyle = f; c.beginPath(); c.moveTo(a, b - e); c.lineTo(a + 32 + e * 2, b + 16); c.lineTo(a, b + 32 + e); c.lineTo(a - 32 - e * 2, b + 16); c.closePath(); c.fill(); }
/** Quader in Weltkoordinaten: Oberseite, linke und rechte Seite. */
export function quader(x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, f: string, oben?: string) {
  const L = iso(x0, y1, z0), V = iso(x1, y1, z0), R = iso(x1, y0, z0), h = z1 - z0, O = iso(x0, y0, z1);
  vieleck(misch(f, '#1a1410', 0.1), L[0], L[1], V[0], V[1], V[0], V[1] - h, L[0], L[1] - h);
  vieleck(misch(f, '#1a1410', 0.28), V[0], V[1], R[0], R[1], R[0], R[1] - h, V[0], V[1] - h);
  vieleck(oben || hell(f, 0.14), O[0], O[1], R[0], R[1] - h, V[0], V[1] - h, L[0], L[1] - h);
}
export function schatten(x: number, y: number, b: number, t: number, h = 8) {
  const o = h / 40, c = bild.c, p = [iso(x, y + t), iso(x + b, y + t), iso(x + b, y), iso(x + b + o, y + o * 0.2), iso(x + b + o, y + t + o * 0.3), iso(x + o * 0.4, y + t + o * 0.3)];
  c.fillStyle = SCHATTEN; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.fill();
}
/** Lichter, die nach der Abenddämmerung über das Bild gelegt werden. */
export const lichter: [number, number, number][] = [];
