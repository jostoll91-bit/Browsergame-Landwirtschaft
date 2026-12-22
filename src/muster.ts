// Musterseite für die Grafik: npm run dev, dann /muster.html
import { MARKEN, MASCHINEN } from './daten/maschinen.ts';
import { FRUECHTE } from './daten/spiel.ts';
import { portraet } from './grafik/fahrzeuge.ts';
import { bestand, type Objekt } from './grafik/felder.ts';
import { bild, sicht } from './grafik/werkzeug.ts';
import type { FruchtId } from './typen.ts';
const m = document.getElementById('m')!; m.innerHTML = Object.entries(MASCHINEN).map(([t, d]) => `<div><canvas data-t="${t}"></canvas>${d.n}</div>`).join('');
for (const c of m.querySelectorAll('canvas')) { const d = MASCHINEN[c.dataset.t!]; portraet(c, d, MARKEN[d.marke].lack); }
const f = document.getElementById('f') as HTMLCanvasElement, c = f.getContext('2d')!; f.width = f.clientWidth; f.height = 560; Object.assign(sicht, { w: f.width, h: f.height, zoom: 1, dpr: 1, ruhig: true }); bild.c = c; c.translate(330, 20);
const o: Objekt[] = []; (Object.keys(FRUECHTE) as FruchtId[]).forEach((k, i) => { for (let w = 0; w < 2; w++) for (let g = 0; g < 6; g++) bestand(g * 1.15 + w * 8, i * 1.15, k, g / 5, k === 'raps' && g === 3 ? 120 : 200, false, { winter: w === 1 }, o); }); o.sort((a, b) => a[0] - b[0]); for (const q of o) q[1]();
