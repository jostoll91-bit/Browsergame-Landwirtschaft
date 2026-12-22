// Alle Maschinen aus Bausteinen: Quader und Räder in Fahrtrichtung (f) und quer dazu (q).
import { MARKEN } from '../daten/maschinen.ts';
import { hash } from '../karte.ts';
import type { Art, Modell } from '../typen.ts';
import { bild, boden, dunkel, hell, iso, kreis, lichter, linie, quader, sicht, zuSehen } from './werkzeug.ts';

export interface Lage { x: number; y: number; rx: number; ry: number; id: number }
export interface Bild { zug: Modell; lack: string; ger?: Modell | null; gerLack?: string; arbeitet?: boolean; ladung?: number; fracht?: string; gross?: boolean }
export const lackVon = (m: { typ?: string; lack?: string } | undefined, d: Modell) => m?.lack || MARKEN[d.marke].lack;
const GLAS = '#9fc9d6', GRAU = '#4a4c50';

export function fahrzeug(l: Lage, b: Bild) {
  const X = l.x + 0.5, Y = l.y + 0.5, dx = l.rx || 0, dy = l.rx ? 0 : (l.ry || 1), gr = b.zug.gr, an = !!b.arbeitet, w = an && !sicht.ruhig ? Math.sin(bild.jetzt / 70) * 0.5 : 0, teile: [number, () => void][] = [], lack = b.lack;
  { const [a, c] = iso(X, Y); if (!b.gross && !zuSehen(a, c, 120)) return; }
  const welt = (f: number, q: number) => [X + (f * dx - q * dy) * gr, Y + (f * dy + q * dx) * gr];
  const kasten = (f0: number, f1: number, q0: number, q1: number, z0: number, z1: number, farbe: string, oben?: string) => { const [ax, ay] = welt(f0, q0), [bx, by] = welt(f1, q1), x0 = Math.min(ax, bx), y0 = Math.min(ay, by), x1 = Math.max(ax, bx), y1 = Math.max(ay, by); teile.push([(x0 + y0 + x1 + y1) / 2 + z0 * 0.012, () => quader(x0, y0, x1, y1, z0 * gr + w, z1 * gr + w, farbe, oben)]); };
  const rad = (f: number, q: number, r: number, felge = '#e6c34a') => { const [ax, ay] = welt(f, q), sx = (dx - dy) * 32, sy = (dx + dy) * 16; teile.push([ax + ay + 0.01, () => { const c = bild.c; for (const o of [-0.03, 0.03]) { const [ux, uy] = welt(f, q + o), [u, v] = iso(ux, uy, r * gr); c.save(); c.translate(u, v); c.transform(sx / 36, sy / 36, 0, 1, 0, 0); kreis('#26221f', 0, 0, r * gr); kreis(felge, 0, 0, r * gr * 0.5); kreis(dunkel(felge, 0.35), 0, 0, r * gr * 0.16); c.restore(); } }]); };
  const raeder = (f: number, q: number, r: number, felge?: string) => { rad(f, -q, r, felge); rad(f, q, r, felge); };
  boden(...iso(X + 0.1, Y + 0.1), 24 * gr, 11 * gr);
  const d = b.zug;
  if (d.art === 'drescher') {
    const k = d.br / 2 / gr; raeder(0.14, 0.23, 8.5); raeder(-0.3, 0.23, 5);
    kasten(-0.46, 0.16, -0.2, 0.2, 7, 22, lack); kasten(-0.36, 0.02, -0.17, 0.17, 22, 26, '#d8b13e', an ? '#ecd27a' : '#cfa93a'); kasten(0.16, 0.36, -0.17, 0.17, 9, 25, GLAS); kasten(0.14, 0.38, -0.19, 0.19, 25, 27, hell(lack, 0.6)); kasten(-0.5, -0.46, -0.14, 0.14, 8, 18, dunkel(lack, 0.3));
    kasten(0.36, 0.48, -0.07, 0.07, 5, 10, '#d8b13e'); kasten(0.48, 0.62, -k, k, 2, 8, '#c93a28'); kasten(0.62, 0.66, -k, k, 5 + (an ? Math.sin(bild.jetzt / 110) : 0), 8, '#e9c84c'); kasten(-0.3, -0.24, 0.2, 0.24, 20, 28, dunkel(lack, 0.1));
    if (d.leistung > 4) kasten(-0.42, -0.2, -0.16, 0.16, 26, 28, dunkel(lack, 0.2));
  } else if (d.art === 'roder') {
    const k = d.br / 2 / gr; raeder(0.2, 0.22, 7.5); raeder(-0.26, 0.24, 9.5); if (d.leistung > 2) raeder(-0.5, 0.24, 9.5);
    kasten(-0.56, 0.1, -0.21, 0.21, 9, 24, lack, an ? '#a9825a' : dunkel(lack, 0.35)); kasten(0.12, 0.32, -0.16, 0.16, 9, 25, GLAS); kasten(0.1, 0.34, -0.18, 0.18, 25, 27, hell(lack, 0.55)); kasten(0.34, 0.6, -k, k, 3, 8, '#8f9498'); kasten(0.42, 0.52, -k * 0.9, k * 0.9, 8, 11, '#d9a02c'); kasten(-0.5, -0.4, 0.21, 0.5, 20, 23, '#8f9498');
  } else {
    const alt = d.ps < 60, stark = d.ps >= 280; raeder(-0.17, 0.19, 8.5); raeder(0.24, 0.19, stark ? 7.4 : 5.4); if (stark) { raeder(-0.17, 0.28, 8.5); raeder(0.24, 0.27, 7.4); }
    kasten(-0.3, 0.36, -0.09, 0.09, 6, 9, '#3a3a3a'); kasten(0.02, 0.38, -0.1, 0.1, 9, stark ? 17.5 : 16, lack); kasten(0.38, 0.41, -0.08, 0.08, 8, 14, dunkel(lack, 0.45));
    if (alt) { kasten(-0.22, -0.02, -0.1, 0.1, 9, 12, dunkel(lack, 0.2)); teile.push([X + Y + 0.03, () => { const [px, py] = iso(...(welt(-0.1, 0) as [number, number]), 13 * gr); linie('#3c5f86', 4, px, py, px, py - 6); kreis('#e8bf98', px, py - 9, 2.6); kreis('#8a5a34', px, py - 10.6, 3, 1.6); }]); }
    else { kasten(-0.26, 0.03, -0.13, 0.13, 9, 23, GLAS); kasten(-0.28, 0.05, -0.15, 0.15, 23, 25.5, d.marke === 'tannhof' ? '#eef0ee' : lack); kasten(0.18, 0.21, 0.05, 0.08, 16, 23, GRAU); }
    const g = b.ger;
    if (g) geraet(g, b.gerLack || '#888', b, kasten, raeder);
  }
  bild.kontur = true; teile.sort((p, q) => p[0] - q[0]); for (const t of teile) t[1](); bild.kontur = false;
  if (bild.nacht > 0.25 && !b.gross) { const [hx, hy] = welt(0.7, 0), [a, c] = iso(hx, hy, 6); lichter.push([a, c, an ? 46 : 26]); }
  if (!an || sicht.ruhig) return;
  const [a, c] = iso(X - dx * 0.7, Y - dy * 0.7), art = b.ger?.art, ku = d.art === 'drescher' ? '225,200,140' : art === 'streuer' ? '255,255,255' : art === 'spritze' ? '225,240,250' : art === 'maeher' || art === 'presse' ? '215,205,120' : '165,135,100';
  for (let i = 0; i < 7; i++) { const t = (bild.jetzt / 900 + i / 7) % 1, z = hash(i, l.id || 1) - 0.5, q = art === 'spritze' ? 1.7 : 1; kreis(`rgba(${ku},${0.4 * (1 - t)})`, a - (dx - dy) * t * 16 + z * 30 * q * (0.4 + t) * (dy ? 1 : -1), c - (dx + dy) * t * 8 - t * (art === 'spritze' ? 2 : 12) + z * 14 * (q - 0.45), 1.8 + t * (art === 'streuer' ? 1 : 6)); }
  if (art === 'grubber' || art === 'pflug') for (let i = 0; i < 4; i++) { const r = bild.jetzt / 700 + i * 1.7, [u, v] = iso(X - dx * 1.3 + Math.cos(r) * 0.7, Y - dy * 1.3 + Math.sin(r * 0.8) * 0.7, 26 + Math.sin(r * 1.3) * 9), fl = Math.sin(bild.jetzt / 90 + i) * 2.5; linie('#ffffff', 1.5, u - 5, v - fl, u, v, u + 5, v - fl); }
}
type Kasten = (f0: number, f1: number, q0: number, q1: number, z0: number, z1: number, farbe: string, oben?: string) => void;
function geraet(g: Modell, f: string, b: Bild, kasten: Kasten, raeder: (f: number, q: number, r: number, felge?: string) => void, _t?: unknown) {
  const k = g.br / 2 / b.zug.gr, an = !!b.arbeitet, gross = g.ps > 100, DEICHSEL = () => kasten(-0.44, -0.3, -0.04, 0.04, 6, 8, '#6a6a6a');
  const teil: Partial<Record<Art, () => void>> = {
    grubber() { DEICHSEL(); kasten(-0.62, -0.42, -k, k, 3, 6, f); kasten(-0.52, -0.48, -k, k, 6, 8, dunkel(f, 0.25)); kasten(-0.74, -0.66, -k, k, 1, 4, '#55565a'); if (gross) raeder(-0.7, 0.12, 4, '#ccc'); },
    pflug() { DEICHSEL(); kasten(-1.02, -0.4, -0.03, 0.03, 9, 11, dunkel(f, 0.2)); const n = g.leistung < 1 ? 3 : g.leistung < 3 ? 5 : 8; for (let i = 0; i < n; i++) { const u = -0.42 - i * 0.8 / n / 1.4, q = -k + (i + 0.5) * 2 * k / n; kasten(u - 0.1, u, q - 0.05, q + 0.04, 1, 7, '#b9bec2', '#e3e6e8'); kasten(u - 0.05, u + 0.03, q - 0.05, q + 0.05, 8, 10, f); } },
    saat() { DEICHSEL(); kasten(-0.62, -0.42, -k, k, 3, 6, '#6d7378'); kasten(-0.58, -0.42, -k * 0.86, k * 0.86, 6, gross ? 17 : 14, f, '#dcc48a'); kasten(-0.72, -0.64, -k, k, 1, 4, '#3c3e40'); },
    leger() { DEICHSEL(); kasten(-0.64, -0.4, -k * 0.8, k * 0.8, 6, 17, f, '#b58a55'); kasten(-0.78, -0.66, -k, k, 1, 6, '#7a5a3e', '#8b6444'); raeder(-0.56, k * 0.9, 4.5); },
    streuer() { kasten(-0.58, -0.34, -0.17, 0.17, 7, gross ? 20 : 17, f, '#f5f0e2'); kasten(-0.63, -0.57, -k * 0.6, k * 0.6, 5, 7, '#8a8f8c'); },
    spritze() { kasten(-0.6, -0.34, -0.15, 0.15, 6, gross ? 21 : 18, '#eef2f3', f); kasten(-0.67, -0.62, an ? -k * 1.5 : -0.16, an ? k * 1.5 : 0.16, an ? 6 : 6, an ? 7.6 : 20, f); if (gross) raeder(-0.5, 0.18, 7); },
    striegel() { DEICHSEL(); for (const u of [-0.44, -0.56, -0.68]) kasten(u - 0.03, u, -k, k, 3, 4.6, f); kasten(-0.72, -0.4, -0.03, 0.03, 5, 6.5, dunkel(f)); },
    walze() { DEICHSEL(); for (const [q0, q1, u] of [[-k, -k / 3, -0.6], [-k / 3, k / 3, -0.52], [k / 3, k, -0.6]]) kasten(u - 0.1, u + 0.04, q0 + 0.01, q1 - 0.01, 0.5, 8, '#777d82', '#a7adb1'); kasten(-0.5, -0.46, -k, k, 8, 9.5, f); },
    maeher() { kasten(-1.06, -0.42, -0.19, 0.19, 6, an ? 22 : 19, f, '#8fb84a'); if (gross) { raeder(-0.66, 0.2, 5.5); raeder(-0.86, 0.2, 5.5); } else raeder(-0.75, 0.2, 5.5); kasten(-0.42, -0.34, -k, k, 1.5, 4, '#7a7f83'); },
    presse() { kasten(-0.46, -0.36, -k * 0.8, k * 0.8, 1.5, 4, '#d9a02c'); kasten(-0.92, -0.46, -0.17, 0.17, 5, gross ? 21 : 19, f, hell(f, 0.2)); raeder(-0.7, 0.2, 5.5); kasten(-0.98, -0.92, -0.13, 0.13, 6, 16, dunkel(f, 0.3)); },
    anhaenger() { DEICHSEL(); const h = gross ? 21 : 16; kasten(gross ? -1.12 : -0.98, -0.44, -0.19, 0.19, 8, h, f, (b.ladung || 0) > 0.05 ? b.fracht || '#e0b23f' : dunkel(f, 0.45)); if ((b.ladung || 0) > 0.6) kasten(gross ? -1 : -0.88, -0.54, -0.12, 0.12, h, h + 3, b.fracht || '#e0b23f'); if (gross) { raeder(-0.66, 0.2, 6); raeder(-0.88, 0.2, 6); } else { raeder(-0.58, 0.2, 5); raeder(-0.86, 0.2, 5); } },
    lader() { const h = an ? 12 + Math.sin(bild.jetzt / 600) * 5 : 9; for (const q of [-0.13, 0.13]) kasten(0.1, 0.52, q - 0.02, q + 0.02, h, h + 2, f); kasten(0.5, 0.64, -0.17, 0.17, h - 4, h + 2, '#6d7378'); },
  };
  teil[g.art]?.();
}
/** Großes Einzelbild für Maschinenhalle, Händler und Musterseite. */
export function portraet(cv: HTMLCanvasElement, d: Modell, lack: string, o: { zeit?: number; hintergrund?: string; zug?: Modell } = {}) {
  const alt = bild.c, n = bild.nacht, dpr = Math.min(2, globalThis.devicePixelRatio || 1), b = cv.clientWidth || 220, h = cv.clientHeight || 130; if (cv.width !== Math.round(b * dpr)) { cv.width = Math.round(b * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext('2d')!; bild.c = c; bild.nacht = 0; if (o.zeit !== undefined) bild.jetzt = o.zeit; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, b, h);
  const faehrt = ['traktor', 'drescher', 'roder'].includes(d.art), k = faehrt ? 0.45 + d.gr * 0.55 : 1, z = Math.min(b / ((d.art === 'traktor' ? 74 : faehrt ? 104 : 122) * k), h / ((d.art === 'traktor' ? 54 : faehrt ? 66 : 62) * k));
  c.translate(b * 0.5, h * (faehrt ? 0.7 : 0.66)); c.scale(z, z); c.translate(0, -16);
  const zug: Modell = faehrt ? d : o.zug || { art: 'traktor', marke: 'brummer', n: '', ps: 120, leistung: 0, preis: 0, br: 0, gr: 1 };
  fahrzeug({ x: faehrt || d.art === 'lader' ? 0 : -0.3, y: 0, rx: faehrt || d.art === 'lader' ? 1 : -1, ry: 0, id: 1 }, { zug, lack: faehrt ? lack : '#aeb5b0', ger: faehrt ? null : d, gerLack: lack, gross: true, ladung: 0.8 }); bild.c = alt; bild.nacht = n;
}
