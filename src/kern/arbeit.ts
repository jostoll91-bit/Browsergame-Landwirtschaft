// Arbeitsvergabe und Bewegung: Die Mannschaft sucht sich ihre Aufgaben selbst.

import { ARBEIT, FRUECHTE, KARTEN, LOHN, NEBEN, SPIEL, BIO, BIOGAS } from '../daten/spiel.ts';
import { karte, TOR, weg } from '../karte.ts';
import type { ArbeitId, Art, Feld, FruchtId, Job, Maschine, NebenId, Person, Stand } from '../typen.ts';
import { buche, euro, feld, flaeche, frucht, ha, istBio, jahrTag, klemm, melde, ort, waehle, winterruhe, zaehle, zahl, zufall, zwischen } from './basis.ts';
import { einlagern, futterUeberschuss } from './betrieb.ts';
import { bodenFaktor, dauerKlee, erntemenge, feldFertig, fremd, naechsterSchnitt, offeneArbeit, wartezeit, zuwachs } from './feldbau.ts';
import { dieselFaktor, leistung, mitArt, nameVon, notiere, platz, typ, verfuegbar, verschleissFaktor } from './maschinen.ts';
import { frei } from './stufen.ts';
import { pruefeZiele } from './ziele.ts';

const taetig = (s: Stand) => s.jobs.filter(j => !j.lohn && j.typ !== 'heim');
export const freieLeute = (s: Stand) => s.leute.length - taetig(s).length;
export const arbeitVon = (s: Stand, id: number) => s.jobs.find(j => j.wer === id && j.typ !== 'heim');
function wer(s: Stand, art: string): Person | null {
  const l = s.leute.filter(p => !arbeitVon(s, p.id)); if (!l.length) return null;
  return l.find(p => p.mag === art) || l.sort((a, b) => b.erf - a.erf)[0];
}
export const personFaktor = (p: Person | undefined, art: string) => p ? 1 + p.erf * 0.2 + (p.mag === art ? 0.08 : 0) : 1;

/** Welche Gerätearten kommen für eine Arbeit infrage? Die erste wird bevorzugt. */
export function geraeteFuer(k: FruchtId, art: ArbeitId): Art[] {
  switch (art) {
    case 'ernte': return [FRUECHTE[k].frisch ? 'roder' : 'drescher'];
    case 'boden': return ['boden']; case 'saat': return ['saat']; case 'duengen': case 'pflege': return ['pflege']; case 'mahd': case 'stroh': return ['wagen'];
  }
}
export function lohnsatz(k: FruchtId, art: ArbeitId) {
  if (art === 'ernte' && FRUECHTE[k].frisch) return LOHN.roden[k as 'ruebe' | 'kartoffel'];
  return art === 'saat' && k === 'kartoffel' ? LOHN.legen : ARBEIT[art].lohn;
}
interface Gespann { m?: Maschine; g?: Maschine; leistung: number; grund: string }
/** Bestes freies Gespann; sonst der Grund, warum es nicht geht. */
export function gespann(s: Stand, arten: Art[]): Gespann {
  let grund = arten.at(-1) as string, da = false;
  for (const art of arten) {
    const alle = mitArt(s, art); if (!alle.length) continue;
    const fr = alle.filter(m => verfuegbar(s, m)).sort((a, b) => leistung(b) - leistung(a));
    if (!fr.length) { if (!da) grund = art; da = true; continue; }
    da = true;
    if (art === 'drescher' || art === 'roder') return { m: fr[0], leistung: leistung(fr[0]), grund: '' };
    const tr = mitArt(s, 'traktor').filter(m => verfuegbar(s, m)).sort((a, b) => typ(a).ps - typ(b).ps);
    if (!tr.length) { grund = 'traktor'; continue; }
    for (const g of fr) { const t = tr.find(m => typ(m).ps >= typ(g).ps); if (t) return { m: t, g, leistung: leistung(g) * (t.eig.includes('flott') ? 1.1 : 1), grund: '' }; }
    grund = 'ps';
  }
  return { leistung: 0, grund };
}
function rang(s: Stand, f: Feld, art: ArbeitId) {
  const d = jahrTag(s.t), c = frucht(f);
  const r = { ernte: 100, saat: 90 + (30 - Math.min(30, c.b - d)), mahd: 70, stroh: 66, duengen: 60, pflege: 60, boden: 40 + (30 - Math.min(30, wartezeit(f.frucht, s.t))) }[art];
  return (f.zuerst ? 1000 : 0) + r + Math.min(20, s.t - f.seit);
}
const leererJob = (s: Stand): Job => ({ nr: ++s.lfd, typ: 'feld', art: 'boden', feld: '', m: 0, g: 0, wer: 0, leistung: 1, lohn: false, phase: 'hin', x: karte(s).rand[0], y: karte(s).rand[1], rx: 0, ry: -1, pfad: [], rest: 0, ganz: 0, bei: 0, steht: false, weg: false });
function losfahren(s: Stand, j: Job, g: Gespann, ziel: [number, number]) {
  if (g.m) { s.jobs = s.jobs.filter(x => !(x.typ === 'heim' && x.m === g.m!.id)); j.m = g.m.id; j.x = g.m.x; j.y = g.m.y; j.rx = g.m.rx; j.ry = g.m.ry; }
  j.g = g.g?.id || 0; j.pfad = weg(karte(s), j.x, j.y, ziel[0], ziel[1]); s.jobs.push(j);
}
export const duengerKosten = (s: Stand, k: FruchtId) => FRUECHTE[k].duenger * (s.gebaeude.biogas ? BIOGAS.duenger : 1);
function starteFeld(s: Stand, f: Feld, art: ArbeitId, g: Gespann, lohn: boolean, nachbar = false) {
  const j = leererJob(s), p = lohn ? null : wer(s, art), n = ha(s, f), k = nachbar ? fremd(s, f).frucht : f.frucht;
  Object.assign(j, { typ: nachbar ? 'nachbar' : 'feld', art, feld: f.id, lohn, wer: p?.id || 0, leistung: g.leistung * personFaktor(p || undefined, art) });
  losfahren(s, j, g, karte(s).spur[f.id][Math.min(Math.floor(f.erledigt), n - 1)]);
  if (nachbar) return;
  if (art === 'saat' && f.erledigt === 0) { buche(s, 'Saatgut und Pflanzenschutz', -FRUECHTE[k].kosten * n * (istBio(s) ? BIO.saat : 1)); f.verspaetet = Math.max(0, jahrTag(s.t) - FRUECHTE[k].b + 25); }
  if (art === 'duengen' && f.erledigt === 0) buche(s, 'Dünger', -duengerKosten(s, k) * n);
}

export function verteile(s: Stand, dt: number) {
  const offen: [number, Feld, ArbeitId][] = [];
  for (const f of s.felder) {
    if (s.jobs.some(j => j.feld === f.id && (j.typ === 'feld' || j.typ === 'nachbar'))) continue;
    const a = offeneArbeit(s, f);
    if (a !== f.offen) { f.offen = a; f.seit = s.t; }
    if (a && !(ARBEIT[a].trocken && s.regen)) offen.push([rang(s, f, a), f, a]);
  }
  offen.sort((a, b) => b[0] - a[0]);
  let wartend = 0;
  for (const [, f, art] of offen) {
    const g = gespann(s, geraeteFuer(f.frucht, art)), wartet = s.t - f.seit;
    if (g.m && freieLeute(s) > 0) { starteFeld(s, f, art, g, false); continue; }
    if (ARBEIT[art].frei) continue;
    wartend++;
    const grund = g.m ? 'leute' : g.grund, erlaubt = art === 'ernte' ? s.lohn.ernte : s.lohn.rest;
    if (wartet > 5) s.stau[grund] = (s.stau[grund] || 0) + dt;
    if (erlaubt && wartet >= (art === 'ernte' ? LOHN.warteErnte : LOHN.warteRest) && s.jobs.filter(j => j.lohn && j.typ !== 'heim').length < LOHN.max + Math.floor(flaeche(s) / 90)) starteFeld(s, f, art, { leistung: LOHN.leistung, grund: '' }, true);
  }
  // Abfahrer begleiten eigene Erntemaschinen
  for (const e of s.jobs.filter(j => j.typ === 'feld' && j.art === 'ernte' && !j.lohn)) {
    if (freieLeute(s) < 1) break;
    if (s.jobs.some(j => j.typ === 'abfuhr' && j.bei === e.nr)) continue;
    const g = gespann(s, ['wagen']); if (!g.m) break;
    const j = leererJob(s); Object.assign(j, { typ: 'abfuhr', art: 'abfuhr', feld: e.feld, bei: e.nr, wer: wer(s, 'ernte')?.id || 0, leistung: SPIEL.abfuhr + (g.leistung > 4 ? 0.1 : 0) }); losfahren(s, j, g, karte(s).spur[e.feld][0]);
  }
  if (wartend) return;
  if (s.nebenarbeit) for (const n of s.neben) {
    if (freieLeute(s) < 1) break;
    if (s.jobs.some(j => j.typ === 'neben' && j.bei === n.nr)) continue;
    const t = mitArt(s, 'traktor').filter(m => verfuegbar(s, m)).sort((a, b) => typ(a).ps - typ(b).ps)[0], g: Gespann = { m: t, leistung: 1, grund: '' };
    if (!g.m) break;
    const j = leererJob(s), p = wer(s, n.art); Object.assign(j, { typ: 'neben', art: n.art, bei: n.nr, wer: p?.id || 0, rest: n.rest, ganz: NEBEN[n.art].tage, leistung: personFaktor(p || undefined, n.art) }); losfahren(s, j, g, [n.x, n.y]);
  }
  if (s.lohnarbeit && frei(s, 'lohnarbeit') && !winterruhe(s)) lohnarbeit(s);
}
/** Freie Maschinen verdienen beim Nachbarn oder außerhalb der Gemarkung Geld. */
function lohnarbeit(s: Stand) {
  const d = jahrTag(s.t);
  for (const f of s.felder) {
    if (f.besitz || freieLeute(s) < 1 || s.jobs.some(j => j.feld === f.id)) continue;
    const z = fremd(s, f), art: ArbeitId | null = z.stufe === 'reif' && !s.regen && !FRUECHTE[z.frucht].frisch ? 'ernte' : z.stufe === 'stoppel' && d > 190 && d < 320 && s.t - f.fremdAb > 4 && f.fremdBoden < s.t - 200 ? 'boden' : null;
    if (!art) continue;
    const g = gespann(s, geraeteFuer(z.frucht, art)); if (g.m && g.leistung > 1.1) { f.erledigt = 0; starteFeld(s, f, art, g, false, true); }
  }
  if (freieLeute(s) < 2) return;
  // Kurz vor der eigenen Ernte bleiben Drescher und Roder zu Hause
  const bald = (frisch: boolean) => s.felder.some(f => f.besitz && f.frucht !== 'klee' && !!frucht(f).frisch === frisch && (f.stufe === 'reif' || (f.stufe === 'wachsen' && f.reif - s.t < SPIEL.auswaertsTage + 4)));
  const wahl: [Art[], ArbeitId, number, number][] = [[['drescher'], 'ernte', 186, 300], [['roder'], 'ernte', 255, 330], [['boden'], 'boden', 80, 335], [['saat'], 'saat', 80, 330], [['pflege'], 'pflege', 65, 215]];
  for (const [arten, art, a, b] of wahl) {
    if (d < a || d > b || (ARBEIT[art].trocken && s.regen) || (arten[0] === 'drescher' && bald(false)) || (arten[0] === 'roder' && bald(true))) continue;
    const g = gespann(s, arten); if (!g.m || g.m.pause > s.t || (g.g && g.g.pause > s.t) || g.leistung < 1.5) continue;
    const j = leererJob(s), p = wer(s, art), satz = arten[0] === 'roder' ? 330 : ARBEIT[art].lohn;
    Object.assign(j, { typ: 'aus', art, wer: p?.id || 0, rest: SPIEL.auswaertsTage, ganz: SPIEL.auswaertsTage, leistung: g.leistung * personFaktor(p || undefined, art) * satz * SPIEL.auswaerts }); losfahren(s, j, g, karte(s).rand); return;
  }
}

function fahre(j: Job, dt: number, tempo = 1) {
  let r = SPIEL.fahrTempo * tempo * dt;
  while (r > 0 && j.pfad.length) {
    const [zx, zy] = j.pfad[0], dx = zx - j.x, dy = zy - j.y, e = Math.hypot(dx, dy);
    if (e > 0.01) { if (Math.abs(dx) > Math.abs(dy)) { j.rx = Math.sign(dx); j.ry = 0; } else { j.rx = 0; j.ry = Math.sign(dy); } }
    if (e <= r) { j.x = zx; j.y = zy; j.pfad.shift(); r -= e; } else { j.x += dx / e * r; j.y += dy / e * r; r = 0; }
  }
  return !j.pfad.length;
}
const nimmMit = (m: Maschine | undefined, j: Job) => { if (m) { m.x = j.x; m.y = j.y; m.rx = j.rx; m.ry = j.ry; } };
function nutze(s: Stand, m: Maschine | undefined, h: number, dt: number) {
  if (!m) return;
  m.zustand = Math.max(5, m.zustand - h * (typ(m).art === 'drescher' || typ(m).art === 'roder' ? 0.07 : 0.045) * verschleissFaktor(s, m)); m.std += dt * 8;
  const alt = Math.floor(m.ha / 1000); m.ha += h; if (Math.floor(m.ha / 1000) > alt) notiere(s, m, `${zahl(Math.floor(m.ha / 1000) * 1000)} Hektar geschafft.`);
}
const lerne = (s: Stand, j: Job, m: Maschine | undefined, dt: number) => { const p = s.leute.find(x => x.id === j.wer); if (p) { p.erf = Math.min(1, p.erf + dt / 900 * (m?.eig.includes('liebling') ? 2 : 1)); p.tage += dt; } };
/** Zur Hofeinfahrt oder, wenn es näher ist, zum alten Gut. */
function naechstesTor(s: Stand, x: number, y: number): { tor: [number, number]; gut: boolean } { const g = karte(s).gut; return g && Math.abs(g.tor[0] - x) + Math.abs(g.tor[1] - y) < Math.abs(TOR[0] - x) + Math.abs(TOR[1] - y) ? { tor: g.tor, gut: true } : { tor: TOR, gut: false }; }
function heim(s: Stand, j: Job, m: Maschine | undefined) {
  const k = karte(s), { tor, gut } = naechstesTor(s, j.x, j.y); if (m) m.gut = gut;
  const z = m ? platz(s, m) : k.rand, p = m ? [...weg(k, j.x, j.y, tor[0], tor[1]), z] : weg(k, j.x, j.y, z[0], z[1]);
  s.jobs.push({ ...leererJob(s), typ: 'heim', art: j.art, m: j.m, g: j.g, lohn: j.lohn, pfad: p, x: j.x, y: j.y, rx: j.rx, ry: j.ry }); j.weg = true;
}

export function arbeite(s: Stand, j: Job, dt: number) {
  const m = s.maschinen.find(x => x.id === j.m), g = s.maschinen.find(x => x.id === j.g);
  j.steht = false;
  if (j.typ === 'heim') { const an = fahre(j, dt); nimmMit(m, j); if (an) { j.weg = true; if (m) { m.rx = 1; m.ry = 0; } } return; }
  if (m && m.kaputt > s.t) { j.steht = true; return; }
  if (j.typ === 'abfuhr') return abfuhr(s, j, m, dt);
  if (j.phase === 'hin') { const an = fahre(j, dt); nimmMit(m, j); if (an) j.phase = 'arbeit'; return; }
  lerne(s, j, m, dt);
  if (j.typ === 'neben') {
    const n = s.neben.find(x => x.nr === j.bei); j.rest -= dt * j.leistung; if (n) n.rest = j.rest;
    if (j.rest <= 0 || !n) {
      if (n) { const geld = NEBEN[n.art].geld * KARTEN[s.karte].neben; buche(s, 'Nebenarbeit', geld); if (m) m.verdient += geld; zaehle(s, 'neben'); s.neben = s.neben.filter(x => x !== n); }
      heim(s, j, m);
    }
    return;
  }
  if (j.typ === 'aus') { // außerhalb der Karte
    if (j.phase === 'arbeit') { const geld = j.leistung * dt; buche(s, 'Lohnarbeit', geld); if (m) m.verdient += geld; zaehle(s, 'lohnarbeit', geld); nutze(s, m, dt * 1.5, dt); nutze(s, g, dt * 1.5, dt); j.rest -= dt; if (j.rest <= 0) { if (m) m.pause = s.t + SPIEL.auswaertsPause; if (g) g.pause = s.t + SPIEL.auswaertsPause; heim(s, j, m); } }
    return;
  }
  const f = feld(s, j.feld), spur = karte(s).spur[f.id], n = spur.length, art = j.art as ArbeitId;
  if (j.typ === 'nachbar' && f.besitz) { f.erledigt = 0; return heim(s, j, m); }
  if (ARBEIT[art].trocken && s.regen) { j.steht = true; return; }
  const schwach = Math.min(m?.zustand ?? 100, g?.zustand ?? 100);
  if (m && zufall(s) < dt * 0.02 * Math.max(0, 50 - schwach) / 50 * (m.eig.includes('treu') ? 0.12 : 1)) {
    const k = Math.round(typ(m).preis * 0.012 / 50) * 50; m.kaputt = s.t + (s.gebaeude.werkstatt ? 2 : 4); buche(s, 'Reparatur', -k); notiere(s, m, `Repariert für ${euro(k)}.`); melde(s, `${nameVon(m)} macht kurz Pause: Reparatur für ${euro(k)}.`, 'warn'); return;
  }
  const hilfe = art === 'ernte' ? s.jobs.find(x => x.typ === 'abfuhr' && x.bei === j.nr && x.phase !== 'hin') : undefined, h = Math.min(j.leistung * (1 + (hilfe?.leistung || 0)) * dt, n - f.erledigt);
  if (art === 'ernte') f.summe += h * (1 - klemm((s.t - f.reif - SPIEL.kulanz) * SPIEL.verlustTag, 0, 0.4));
  f.erledigt += h; nutze(s, m, h, dt); nutze(s, g, h, dt);
  if (j.lohn) buche(s, 'Lohnunternehmer', -h * lohnsatz(f.frucht, art)); else buche(s, 'Diesel', -h * SPIEL.diesel * (m ? dieselFaktor(m) : 1));
  if (j.typ === 'nachbar') { const geld = h * ARBEIT[art].lohn * SPIEL.nachbar; buche(s, 'Lohnarbeit', geld); if (m) m.verdient += geld; zaehle(s, 'lohnarbeit', geld); }
  const p = Math.min(f.erledigt, n - 1), i = Math.floor(p), a = spur[i], b = spur[Math.min(i + 1, n - 1)], r = p - i;
  j.x = a[0] + (b[0] - a[0]) * r; j.y = a[1] + (b[1] - a[1]) * r; if (b !== a) { j.rx = b[0] - a[0]; j.ry = b[1] - a[1]; }
  nimmMit(m, j);
  if (f.erledigt >= n - 1e-6) { if (j.typ === 'nachbar') { f.erledigt = 0; if (art === 'ernte') f.fremdAb = s.t; else f.fremdBoden = s.t; zaehle(s, 'nachbar'); } else fertig(s, f, art, m); heim(s, j, m); }
}
function abfuhr(s: Stand, j: Job, m: Maschine | undefined, dt: number) {
  const e = s.jobs.find(x => x.nr === j.bei && !x.weg), k = karte(s);
  if (!e) return heim(s, j, m);
  lerne(s, j, m, dt * 0.5); j.rest += dt;
  if (j.phase === 'hin') { if (fahre(j, dt)) { j.phase = 'arbeit'; j.rest = 0; } }
  else if (j.phase === 'arbeit') { // neben der Erntemaschine herfahren
    if (e.phase === 'arbeit') { j.pfad = [[e.x - (e.ry ? 0.75 : 0) - e.rx * 0.3, e.y - (e.rx ? 0.75 : 0) - e.ry * 0.3]]; fahre(j, dt, 1.2); j.rx = e.rx; j.ry = e.ry; }
    if (j.rest > 5) { j.phase = 'zurueck'; const { tor, gut } = naechstesTor(s, j.x, j.y); j.pfad = weg(k, j.x, j.y, tor[0] + (gut ? 0 : 1), tor[1]); }
  } else if (fahre(j, dt)) { j.phase = 'hin'; j.pfad = weg(k, j.x, j.y, Math.round(e.x), Math.round(e.y)); buche(s, 'Diesel', -6); }
  nimmMit(m, j);
}
function fertig(s: Stand, f: Feld, art: ArbeitId, m?: Maschine) {
  const c = frucht(f), n = ha(s, f), name = ort(s, f.id).n; f.erledigt = 0; f.offen = null; f.zuerst = false;
  switch (art) {
    case 'boden': f.stufe = 'bereit'; break;
    case 'stroh': f.stroh = false; buche(s, 'Stroh', n * SPIEL.strohHa); break;
    case 'duengen': f.geduengt = true; break; case 'pflege': f.gepflegt = true; break;
    case 'saat':
      f.stufe = 'wachsen'; f.saat = s.t; f.geduengt = f.gepflegt = false; f.letzterSchnitt = 0;
      if (f.frucht === 'klee') f.schnitt = naechsterSchnitt(s.t + 45); else { f.reif = Math.floor(s.t / 360) * 360 + c.reif; if (f.reif < s.t + 40) f.reif += 360; }
      break;
    case 'mahd': {
      const t = n * c.ertrag * bodenFaktor(f) * s.jahrgang * (KARTEN[s.karte].ertrag.klee ?? 1) * (istBio(s) ? 0.88 : 1); s.lager.klee += t; f.letzterSchnitt = s.t; zaehle(s, 'futter', t);
      const alt = Math.floor(s.t / 360); f.schnitt = naechsterSchnitt(s.t + 40); melde(s, `${name}: ${zahl(t)} t Futter geborgen.`, 'gut');
      if (Math.floor(f.schnitt / 360) > alt) { f.boden = klemm(f.boden + zuwachs(f.boden, c.boden), 30, 100); if (!dauerKlee(f)) feldFertig(s, f); }
      futterUeberschuss(s); break;
    }
    case 'ernte': {
      const t = erntemenge(s, f) * f.summe / n, k = f.frucht; f.letzte = { frucht: k, t, ha: t / n }; s.lager[k] += t; f.boden = klemm(f.boden + zuwachs(f.boden, c.boden), 30, 100);
      if (m) zaehle(s, 'selbst', n); zaehle(s, 'ernte'); if (!ort(s, f.id).start) zaehle(s, 'neuland'); zaehle(s, 'tonnen', t); zaehle(s, 'f_' + k);
      melde(s, `${name}: ${zahl(t)} t ${c.kurz} geerntet (${zahl(t / n, 1)} t/ha).`, 'gut'); feldFertig(s, f); f.stroh = !!c.stroh; einlagern(s, k); pruefeZiele(s);
    }
  }
}
/** Neue Nebenarbeiten tauchen von selbst auf und verschwinden mit der Jahreszeit ohne Nachteil. */
export function nebenTag(s: Stand) {
  const d = jahrTag(s.t); s.neben = s.neben.filter(n => zwischen(d, NEBEN[n.art].von, NEBEN[n.art].bis + 6) || s.jobs.some(j => j.bei === n.nr));
  if (s.t < s.nebenNaechste) return; s.nebenNaechste = s.t + 7 + zufall(s) * 8;
  const moeglich = (Object.keys(NEBEN) as NebenId[]).filter(k => zwischen(d, NEBEN[k].von, NEBEN[k].bis)); if (!moeglich.length || s.neben.length >= 2) return;
  const art = waehle(s, moeglich), k = karte(s), l = { wald: k.waldrand, gras: k.gras, weg: k.wege }[NEBEN[art].ort], [x, y] = waehle(s, l.length ? l : k.gras); s.neben.push({ nr: ++s.lfd, art, x, y, rest: NEBEN[art].tage });
}
