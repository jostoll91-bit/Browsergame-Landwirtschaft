// Kurzer Vergleich aller Spielweisen: npm run vergleich -- [Durchläufe]
import { spiele, STILE } from './bot.ts';
const n = +(process.argv[2] || 4), med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];
console.log('Spielweise | Überschuss Jahr 1/3/6/10, Mittel 11–20 (T€) | alle Felder | schuldenfrei | Kasse Jahr 10/20 | Maschinen Jahr 3/10/20 | Klicks je Jahr 1–5/11–20 | Boden Jahr 20 | Stundungen | Jahr der Stufen 2–8');
for (const stil of STILE) {
  const l = Array.from({ length: n }, (_, i) => spiele(100 + i, stil, 20)), v = (j: number, k: string) => med(l.map(r => r.verlauf[j][k])), mit = (r: typeof l[0], a: number, b: number) => r.verlauf.slice(a, b).reduce((x, y) => x + y.plus, 0) / (b - a);
  const z = (k: string) => { const a = l.map(r => r.s.ziele[k] ? Math.floor(r.s.ziele[k] / 360) + 1 : 99); const m = med(a); return m === 99 ? '–' : 'J' + m; }, kl = (a: number, b: number) => med(l.map(r => Math.round(r.klicksJahr.slice(a, b).reduce((x, y) => x + y, 0) / (b - a))));
  console.log(`${stil.n} | ${[0, 2, 5, 9].map(j => v(j, 'plus')).join('/')}, ${Math.round(med(l.map(r => mit(r, 10, 20))))} | ${z('alles')} | ${z('schuldenfrei')} | ${v(9, 'geld')}/${v(19, 'geld')} | ${v(2, 'masch')}/${v(9, 'masch')}/${v(19, 'masch')} | ${kl(0, 5)}/${kl(10, 20)} | ${v(19, 'boden')} | ${med(l.map(r => r.s.zaehler.stundung || 0))} | ${[2, 3, 4, 5, 6, 7, 8].map(n => { const m = med(l.map(r => { const i = r.verlauf.findIndex(v => v.stufe >= n); return i < 0 ? 99 : i + 1; })); return m === 99 ? '–' : m; }).join(' ')}`);
}
