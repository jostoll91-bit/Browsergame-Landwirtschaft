// Ein vollständiges Bild der Gemarkung. Keine Spiellogik.
import { MASCHINEN } from '../daten/maschinen.ts';
import { FRUECHTE } from '../daten/spiel.ts';
import { DEICH, DORF, FELD, GRAS, HOF, STRASSE, WALD, WASSER, WEG, WEIDE, hash, ix, karte, type Karte } from '../karte.ts';
import * as K from '../kern/index.ts';
import type { Stand } from '../typen.ts';
import { fahrzeug, lackVon, type Form } from './fahrzeuge.ts';
import { bestandsHoehe, feldKachel, type Objekt } from './felder.ts';
import { baeume, baum, dorf, gutshof, hof, neben, projekte, verkehr, wild, windrad } from './welt.ts';
import { bild, dunkel, iso, kreis, lichter, linie, misch, PAL, raute, sicht, vieleck, zentriere, zuSehen } from './werkzeug.ts';

const flocken = Array.from({ length: 80 }, (_, i) => [hash(i, 1), hash(i, 2), 0.4 + hash(i, 3)]);
const LOHNGERAET: Record<string, string> = { boden: 'g5', saat: 's4', duengen: 'x6', pflege: 'x6', mahd: 'c8', stroh: 'c8' };
const FORM: Partial<Record<string, Form>> = { duengen: 'streuer', mahd: 'maeher', stroh: 'presse', abfuhr: 'anhaenger' };
const DAUER = 300000; // ein Lichttag in Millisekunden, unabhängig vom Spieltempo
/** Dunkelheit 0..1: die meiste Zeit Tag, kurze blaue Stunde. */
export const nachtBei = (jetzt: number) => { const u = (jetzt % DAUER) / DAUER; return u < 0.74 ? 0 : u < 0.83 ? (u - 0.74) / 0.09 : u < 0.92 ? 1 : (1 - u) / 0.08; };
export interface Ansicht { auswahl: string | null; ueber: string | null; folge: number; pur: boolean; schilder?: boolean; frei?: boolean }
export function maschinenOrt(s: Stand, id: number): [number, number] | null { const m = s.maschinen.find(q => q.id === id); if (!m) return null; const j = s.jobs.find(q => q.m === id || q.g === id); if (j) return j.typ === 'aus' && j.phase === 'arbeit' ? null : [j.x, j.y]; return K.fahrbar(m) ? K.platz(s, m) : [20, 19]; }

export function zeichne(ctx: CanvasRenderingContext2D, s: Stand, jetzt: number, an: Ansicht) {
  const d = K.jahrTag(s.t), k = karte(s); bild.c = ctx; bild.jetzt = jetzt; bild.zeit = K.schnee(s) ? 3 : d < 150 ? 0 : d < 262 ? 1 : 2; bild.nacht = sicht.licht ? nachtBei(jetzt) : 0; lichter.length = 0; const B = sicht.b = k.b, H = sicht.t = k.h;
  if (an.folge) { const o = maschinenOrt(s, an.folge); if (o) zentriere(o[0] + 0.5, o[1] + 0.5, 0.06); }
  const z = bild.zeit, P = PAL[z], c = ctx, { dpr, zoom } = sicht, objekte: Objekt[] = [], himmel: (() => void)[] = [], duerr = s.jahrArt === 'duerre' && z === 1;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = s.regen ? dunkel(P.himmel, 0.14) : P.himmel; c.fillRect(0, 0, sicht.w, sicht.h);
  c.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * (sicht.w / 2 - sicht.x * zoom), dpr * (sicht.h / 2 - sicht.y * zoom));
  { const L = iso(0, H), V = iso(B, H), R = iso(B, 0); vieleck('#7a5a3e', ...L, ...V, V[0], V[1] + 26, L[0], L[1] + 26); vieleck('#5f452f', ...V, ...R, R[0], R[1] + 26, V[0], V[1] + 26); }
  for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) {
    const [a, b] = iso(x, y); if (!zuSehen(a, b + 16)) continue; const i = ix(x, y), t = k.T[i];
    if (t === FELD) feldKachel(s, k, K.feld(s, k.feldAn[i]!), x, y, objekte); else kachel(s, k, x, y, t, a, b, duerr);
  }
  if (!an.pur) for (const f of k.felder) { // eigene Felder sind immer umrandet: am Boden und, sobald der Bestand steht, auch an dessen Oberkante
    const z = K.feld(s, f.id); if (!z.besitz) continue; umrande(f.r, 0); const h = z.stufe === 'reif' || z.stufe === 'wachsen' ? bestandsHoehe(z.frucht, K.wuchs(s, z)) : 0, schneidet = z.erledigt > 0 && (z.offen === 'ernte' || z.offen === 'mahd');
    if (h >= 3 && !schneidet) objekte.push([f.r[0] + f.r[1] + f.r[2] + f.r[3] - 0.4, () => umrande(f.r, h)]);
  }
  for (const id of new Set([an.ueber, an.auswahl])) { const f = id && k.feld[id]; if (!f) continue; const [x, y, b, h] = f.r, fest = id === an.auswahl; c.setLineDash(fest ? [] : [6, 5]); c.lineJoin = 'round'; linie(fest ? '#fff7d6' : 'rgba(255,255,255,.75)', fest ? 4 : 2, ...iso(x, y), ...iso(x + b, y), ...iso(x + b, y + h), ...iso(x, y + h), ...iso(x, y), ...iso(x + b, y)); c.setLineDash([]); }
  const platzFuer = s.projekte.map(p => k.orte[p]).filter(Boolean) as [number, number][];
  for (const t of baeume(k)) { if (platzFuer.some(([x, y]) => t.x > x - 0.3 && t.x < x + 2.3 && t.y > y - 0.3 && t.y < y + 2.3)) continue; const [a, b] = iso(t.x, t.y); if (zuSehen(a, b)) objekte.push([t.x + t.y, () => baum(t, P, duerr)]); }
  hof(s, objekte, P); dorf(k, objekte); neben(s, objekte); wild(s, k, objekte, himmel); verkehr(k, objekte, s.gebaeude.laden > 0); projekte(s, k, objekte, P); if (k.gut) gutshof(k.gut.r, objekte);
  k.raeder.forEach(([x, y], i) => objekte.push([x + y, () => windrad(x, y, i * 1.1)]));
  for (const m of s.maschinen) if (K.fahrbar(m) && !s.jobs.some(j => j.m === m.id) && !K.beimNachbarn(s, m)) { const [x, y] = K.platz(s, m); objekte.push([x + y + 1, () => fahrzeug({ x: x - 0.1, y: y - 0.3, rx: 0, ry: 1, id: m.id }, { zug: K.typ(m), lack: lackVon(m, K.typ(m)) })]); }
  for (const j of s.jobs) {
    if (j.typ === 'aus' && j.phase === 'arbeit') continue;
    const m = s.maschinen.find(q => q.id === j.m), g = s.maschinen.find(q => q.id === j.g), f = s.felder.find(q => q.id === j.feld), k2 = f ? f.frucht : 'weizen', frisch = FRUECHTE[k2].frisch && j.art === 'ernte';
    const zug = m ? K.typ(m) : MASCHINEN[j.art === 'ernte' ? (frisch ? 'r2' : 'e4') : 't130'], ger = g ? K.typ(g) : !m && j.art !== 'ernte' ? MASCHINEN[LOHNGERAET[j.art]] : null;
    const ladung = j.typ === 'abfuhr' ? j.phase === 'zurueck' ? 1 : j.phase === 'arbeit' ? Math.min(1, j.rest / 5) : 0 : 0;
    objekte.push([j.x + j.y + 1.02, () => fahrzeug({ x: j.x, y: j.y, rx: j.rx, ry: j.ry, id: j.nr }, { zug, lack: m ? lackVon(m, zug) : '#e08a2c', ger, gerLack: g ? lackVon(g, K.typ(g)) : '#e08a2c', form: j.art === 'saat' && k2 === 'kartoffel' ? 'leger' : j.art === 'pflege' ? (K.istBio(s) ? 'striegel' : 'spritze') : FORM[j.art], arbeitet: j.phase === 'arbeit' && !j.steht && j.typ !== 'abfuhr', ladung, fracht: frisch ? '#a9825a' : FRUECHTE[k2].farbe })]);
  }
  objekte.sort((p, q) => p[0] - q[0]); for (const o of objekte) o[1](); for (const h of himmel) h();
  if (!sicht.ruhig && !s.regen) for (let i = 0; i < 4; i++) { const x = ((jetzt / 90 + i * 900) % 3400) - 1700, [, b] = iso(8 + i * 6, 8 + i * 5); kreis('rgba(30,45,60,.035)', x, b, 230, 80); kreis('rgba(30,45,60,.03)', x + 130, b + 26, 190, 66); }
  stimmung(s, d, jetzt); if (!an.pur) schilder(s, k, an); c.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function kachel(s: Stand, k: Karte, x: number, y: number, t: number, a: number, b: number, duerr: boolean) {
  const P = PAL[bild.zeit], z = bild.zeit, v = (Math.sin(x * 0.7) + Math.cos(y * 0.6) + hash(x, y, 2)) * 0.035 + 0.05, T = (i: number, j: number) => i < 0 || j < 0 || i >= k.b || j >= k.h ? -1 : k.T[ix(i, j)];
  let f = t === WALD ? P.wald : t === WASSER ? P.wasser : t === STRASSE ? (z === 3 ? '#c3c7ca' : '#8b8d8f') : t === WEG ? P.weg : t === HOF ? (z === 3 ? '#dddcd6' : '#c9b793') : t === DORF || t === WEIDE || t === DEICH ? P.wiese : P.gras; if (duerr && (t === GRAS || t === WEIDE || t === DORF || t === DEICH)) f = misch(f, '#c9b45e', 0.32);
  raute(t === STRASSE || t === WASSER ? f : misch(f, '#3f5a28', Math.max(0, v)), a, b);
  if (t === DEICH) { const [p, q] = iso(x + 0.5, y + 0.5, 6); raute(misch(f, '#fff8dc', 0.16), p, q - 14, -7); if (hash(x, y, 9) < 0.35 && z !== 3 && sicht.zoom > 0.5) { kreis('#fbf8f0', p + 4, q - 5, 4, 2.8); kreis('#3a322c', p + 8, q - 6, 1.4); } return; }
  if (sicht.zoom < 0.5) return;
  if (t === STRASSE || t === WEG) { // Brücke, wo beiderseits Wasser ist
    const bruecke = T(x, y - 1) === WASSER && T(x, y + 1) === WASSER ? [[x, y, x + 1, y], [x, y + 1, x + 1, y + 1]] : T(x - 1, y) === WASSER && T(x + 1, y) === WASSER ? [[x, y, x, y + 1], [x + 1, y, x + 1, y + 1]] : [];
    for (const [p, q, u, w] of bruecke) { vieleck('#a89c8a', ...iso(p, q), ...iso(u, w), ...iso(u, w, 6), ...iso(p, q, 6)); linie('#d8cfbd', 2, ...iso(p, q, 6), ...iso(u, w, 6)); }
  }
  if (t === STRASSE) { const NS = T(x, y + 1) === STRASSE && T(x, y - 1) === STRASSE, OW = T(x + 1, y) === STRASSE && T(x - 1, y) === STRASSE; if (NS && !OW) linie('rgba(255,255,255,.75)', 1.4, ...iso(x + 0.5, y + 0.2), ...iso(x + 0.5, y + 0.75)); else if (OW && !NS) linie('rgba(255,255,255,.75)', 1.4, ...iso(x + 0.2, y + 0.5), ...iso(x + 0.75, y + 0.5)); }
  else if (t === WASSER) { const o = sicht.ruhig ? 0 : Math.sin(bild.jetzt / 1100 + x * 1.4 + y) * 6; linie('rgba(255,255,255,.35)', 1.2, a - 9 + o, b + 14, a + 3 + o, b + 14); }
  else if (t === WEG && s.jahrArt === 'nass' && hash(x, y, 4) < 0.4) kreis('rgba(90,130,150,.5)', a + 4, b + 17, 8, 3);
  else if (t === GRAS || t === WEIDE) {
    const h = hash(x, y, 6), nahFeld = [T(x + 1, y), T(x - 1, y), T(x, y + 1), T(x, y - 1)].includes(FELD), blueh = s.zaehler.bluehstreifen && nahFeld;
    if (z < 2 && (h < 0.4 || blueh)) for (let i = 0; i < (blueh ? 9 : 3); i++) kreis(['#fdf8e6', '#f6d64c', '#e99ac0', '#8f7fd0', '#e2493a'][Math.floor(h * 30 + i) % (blueh ? 5 : 3)], a + (hash(x, y, i + 60) - 0.5) * 38, b + 16 + (hash(x, y, i + 70) - 0.5) * 17, 1.4, 1.1);
    else if (z !== 3) { linie('rgba(50,85,30,.35)', 1, a - 6, b + 16, a - 7, b + 12); linie('rgba(50,85,30,.35)', 1, a - 5, b + 16, a - 4, b + 11); }
  }
}
/** Regen, Schnee, Nebel, fernes Wetterleuchten und Abendlicht. */
function stimmung(s: Stand, d: number, jetzt: number) {
  const c = bild.c, { dpr, zoom, w, h } = sicht, z = bild.zeit;
  if (z === 2 && !s.regen && d > 270 && Math.floor(s.t / 5) % 3 === 0) for (let i = 0; i < 6; i++) { const x = sicht.ruhig ? 0 : Math.sin(jetzt / 14000 + i) * 60, [a, b] = iso(4 + i * 5, 30 - i * 4); const g = c.createRadialGradient(a + x, b, 10, a + x, b, 260); g.addColorStop(0, 'rgba(240,240,235,.3)'); g.addColorStop(1, 'rgba(240,240,235,0)'); c.fillStyle = g; c.fillRect(a + x - 260, b - 260, 520, 520); }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (s.regen && z !== 3) { c.fillStyle = 'rgba(40,60,80,.13)'; c.fillRect(0, 0, w, h); if (!sicht.ruhig) { c.strokeStyle = 'rgba(225,238,248,.5)'; c.lineWidth = 1.1; c.beginPath(); for (const [u, v, q] of flocken) { const x = ((u + jetzt * 0.00006) % 1) * w, y = ((v + jetzt * 0.0011 * q) % 1) * h; c.moveTo(x, y); c.lineTo(x - 3, y + 13); } c.stroke(); if (z === 1 && jetzt % 17000 < 1400) { const g = c.createLinearGradient(0, 0, 0, h * 0.4); g.addColorStop(0, `rgba(255,250,220,${0.2 * Math.sin(jetzt % 17000 / 1400 * Math.PI)})`); g.addColorStop(1, 'rgba(255,250,220,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h * 0.4); } } }
  if (z === 3 && !sicht.ruhig) for (const [u, v, q] of flocken) kreis('rgba(255,255,255,.9)', ((u + Math.sin(jetzt / 2500 + v * 9) * 0.01 + 1) % 1) * w, ((v + jetzt * 0.00004 * q) % 1) * h, 1 + q);
  const n = bild.nacht;
  if (n > 0.01) {
    const warm = n < 0.6 ? Math.sin(n / 0.6 * Math.PI) * 0.16 : 0; if (warm > 0.01) { c.fillStyle = `rgba(240,140,60,${warm})`; c.fillRect(0, 0, w, h); } c.fillStyle = `rgba(18,28,66,${0.46 * n})`; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'lighter'; for (const [a, b, r] of lichter.slice(0, 60)) { const x = (a - sicht.x) * zoom + w / 2, y = (b - sicht.y) * zoom + h / 2, q = r * zoom, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, `rgba(255,205,110,${0.42 * n})`); g.addColorStop(1, 'rgba(255,190,90,0)'); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); } c.globalCompositeOperation = 'source-over';
  }
  c.setTransform(dpr * zoom, 0, 0, dpr * zoom, dpr * (w / 2 - sicht.x * zoom), dpr * (h / 2 - sicht.y * zoom));
}
function umrande([x0, y0, b, h]: [number, number, number, number], z: number) {
  const e = z ? 0 : 0.05, x = x0 - e, y = y0 - e, u = x0 + b + e, v = y0 + h + e, d = Math.max(1, 0.8 / sicht.zoom), p = [...iso(x, y, z), ...iso(u, y, z), ...iso(u, v, z), ...iso(x, v, z), ...iso(x, y, z), ...iso(u, y, z)];
  bild.c.lineJoin = 'round'; linie('rgba(31,59,44,.55)', 5.5 * d, ...p); linie('#ffe27a', 2.8 * d, ...p);
}
const SCHRIFT = '"Trebuchet MS","Segoe UI",sans-serif', BALKEN = { arbeit: '#f0932b', wartet: '#ffd24d', waechst: '#7cc35a', ruht: '#7cc35a' };
/** Schilder in fester Bildschirmgröße: eigene Felder zeigen Frucht, Stand und Balken; weit weg nur Frucht und Balken. */
function schilder(s: Stand, k: Karte, an: Ansicht) {
  const c = bild.c, nah = sicht.zoom >= 0.8;
  for (const f of k.felder) {
    const z = K.feld(s, f.id), gross = f.id === an.ueber || f.id === an.auswahl; if (z.besitz && an.schilder === false && !gross) continue; if (!z.besitz && !gross && (!an.frei || s.geld <= K.abstand(s, z))) continue;
    const [a, b] = iso(f.r[0] + f.r[2] / 2, f.r[1] + f.r[3] / 2, 26), q = Math.max(0.8, 1 / sicht.zoom); if (!zuSehen(a, b, 160)) continue;
    c.save(); c.translate(a, b); c.scale(q, q); c.textAlign = 'center'; c.textBaseline = 'middle';
    const tafel = (w: number, h: number, farbe: string) => { c.fillStyle = farbe; c.beginPath(); c.roundRect(-w / 2, -h, w, h, 6); c.fill(); c.beginPath(); c.moveTo(-5, -1); c.lineTo(5, -1); c.lineTo(0, 7); c.fill(); };
    if (!z.besitz) { const t = gross ? `${f.n} · ${K.ha(s, z)} ha zu haben` : '+'; c.font = `600 13px ${SCHRIFT}`; tafel(c.measureText(t).width + 16, 21, 'rgba(255,255,255,.88)'); c.fillStyle = '#1c2a20'; c.fillText(t, 0, -10); c.restore(); continue; }
    const st = K.kurzstatus(s, z), lang = nah || gross, titel = gross ? f.n : st.frucht, zeile = gross ? `${st.frucht}: ${st.text}` : st.text;
    c.font = `700 13px ${SCHRIFT}`; let w = c.measureText(titel).width; if (lang) { c.font = `12px ${SCHRIFT}`; w = Math.max(w, c.measureText(zeile).width); } w = Math.max(lang ? 84 : 52, w + 16); const h = lang ? 43 : 27;
    tafel(w, h, 'rgba(31,59,44,.93)'); if (st.art === 'wartet') { c.fillStyle = BALKEN.wartet; c.beginPath(); c.arc(w / 2 - 3, -h + 3, 5, 0, 7); c.fill(); }
    c.fillStyle = '#fff'; c.font = `700 13px ${SCHRIFT}`; c.fillText(titel, 0, -h + 11); if (lang) { c.fillStyle = st.art === 'wartet' ? '#ffe08a' : '#d3e2d7'; c.font = `12px ${SCHRIFT}`; c.fillText(zeile, 0, -h + 26); }
    c.fillStyle = 'rgba(255,255,255,.24)'; c.beginPath(); c.roundRect(-w / 2 + 7, -8.5, w - 14, 4.5, 2.2); c.fill(); if (st.anteil > 0.01) { c.fillStyle = BALKEN[st.art]; c.beginPath(); c.roundRect(-w / 2 + 7, -8.5, Math.max(4, (w - 14) * Math.min(1, st.anteil)), 4.5, 2.2); c.fill(); }
    c.restore();
  }
}
