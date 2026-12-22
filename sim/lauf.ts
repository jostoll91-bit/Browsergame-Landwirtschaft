// npm run sim -- [Durchläufe] [Jahre]
import { MASCHINEN } from '../src/daten/maschinen.ts';
import type { MarkeId } from '../src/typen.ts';
import { spiele, STILE, type Stil } from './bot.ts';
const n = +(process.argv[2] || 5), jahre = +(process.argv[3] || 20), med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1], alle = new Set<string>();
for (const stil of STILE) {
  const l = Array.from({ length: n }, (_, i) => spiele(100 + i, stil, jahre)); for (const r of l) for (const t of r.gekauft) alle.add(t);
  console.log(`\n## ${stil.n}: Jahr | Geld T€ | Kredit T€ | ha | Boden | Maschinen | Leute | Überschuss T€ | Ziele | Klicks`);
  for (const j of [1, 2, 3, 5, 7, 10, 14, 19]) if (j < jahre) console.log(`${j + 1}: ` + ['geld', 'kredit', 'ha', 'boden', 'masch', 'leute', 'plus', 'ziele'].map(k => med(l.map(r => r.verlauf[j][k]))).join(' | ') + ' | ' + med(l.map(r => r.klicksJahr[j])));
  if (process.argv[4]) { const b = l[0].s.jahre[0], f = (o: Record<string, number>) => Object.entries(o).sort((x, y) => y[1] - x[1]).map(([k, v]) => k + ' ' + Math.round(v / 1000)).join(', '); console.log('  + ' + f(b.ein)); console.log('  - ' + f(b.aus)); console.log('  ' + l[0].s.maschinen.map(m => m.typ).join(' ')); }
}
for (const marke of ['brummer', 'halmer', 'ostrad', 'tannhof'] as MarkeId[]) for (const basis of STILE.slice(3)) for (const seed of [7, 8, 9]) for (const t of spiele(seed, { ...basis, marke } as Stil, 20).gekauft) alle.add(t);
for (const art of ['leasing', 'geteilt'] as const) for (const t of spiele(9, { ...STILE[2], art }, 14).gekauft) alle.add(t);
console.log('\nNie im Einsatz:', Object.keys(MASCHINEN).filter(t => !alle.has(t)).join(' ') || 'keine Maschine');
