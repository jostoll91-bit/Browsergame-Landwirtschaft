// Alle Geräusche entstehen im Browser (Web Audio): Wind, Vögel, Grillen, Regen, Motoren, kleine Klänge. Leise und abschaltbar.
let ctx: AudioContext | null = null, haupt: GainNode, regen: GainNode, motor: GainNode, ton: OscillatorNode, ton2: OscillatorNode, an = false, naechster = 0;
function rauschen(freq: number, q: number, art: BiquadFilterType) { const c = ctx!, b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; s.loop = true; const f = c.createBiquadFilter(); f.type = art; f.frequency.value = freq; f.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(haupt); s.start(); return g; }
/** Muss aus einer Berührung oder einem Klick heraus aufgerufen werden. */
export function starteTon() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
  try {
    ctx = new AudioContext(); haupt = ctx.createGain(); haupt.gain.value = an ? 0.5 : 0; haupt.connect(ctx.destination);
    const wind = rauschen(320, 0.6, 'lowpass'); wind.gain.value = 0.035; regen = rauschen(2400, 0.4, 'bandpass'); motor = ctx.createGain(); motor.gain.value = 0; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 190; motor.connect(haupt); f.connect(motor);
    ton = ctx.createOscillator(); ton.type = 'sawtooth'; ton.frequency.value = 46; ton2 = ctx.createOscillator(); ton2.type = 'square'; ton2.frequency.value = 23.4; ton.connect(f); ton2.connect(f); ton.start(); ton2.start();
  } catch { ctx = null; }
}
export function schalteTon(ein: boolean) { an = ein; if (ctx) haupt.gain.setTargetAtTime(ein ? 0.5 : 0, ctx.currentTime, 0.2); }
function piep(f: number, t: number, d: number, laut: number, bis = f, form: OscillatorType = 'sine') { const c = ctx!, o = c.createOscillator(), g = c.createGain(); o.type = form; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(bis, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + Math.min(0.02, d / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(haupt); o.start(t); o.stop(t + d + 0.02); }
/** Laufend aufrufen: passt die Klangkulisse an Wetter, Jahreszeit, Tageslicht und Nähe der Maschinen an. */
export function kulisse(o: { regen: boolean; winter: boolean; sommer: boolean; nacht: number; motoren: number; pause: boolean }) {
  if (!ctx || !an || ctx.state !== 'running') return; const t = ctx.currentTime;
  regen.gain.setTargetAtTime(o.regen && !o.winter ? 0.05 : 0, t, 1.2); motor.gain.setTargetAtTime(o.pause ? 0 : Math.min(0.055, o.motoren * 0.022), t, 0.6); ton.frequency.setTargetAtTime(44 + o.motoren * 3, t, 0.8);
  if (t < naechster) return;
  if (o.nacht > 0.5 && o.sommer) { for (let i = 0; i < 5; i++) piep(4300, t + i * 0.07, 0.04, 0.008); naechster = t + 0.9 + Math.random() * 1.8; }
  else if (!o.winter && !o.regen && o.nacht < 0.4) { const f = 1900 + Math.random() * 1900, n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) piep(f * (1 + Math.random() * 0.15), t + i * 0.13, 0.09, 0.02, f * (0.8 + Math.random() * 0.5)); naechster = t + 1.8 + Math.random() * 6; }
  else naechster = t + 3;
}
export function klang(art: string) {
  if (!ctx || !an || ctx.state !== 'running') return; const t = ctx.currentTime;
  if (art === 'ziel') [523, 659, 784, 1047].forEach((f, i) => piep(f, t + i * 0.12, 0.5, 0.05)); else if (art === 'gut') [587, 880].forEach((f, i) => piep(f, t + i * 0.08, 0.22, 0.022)); else if (art === 'klick') piep(420, t, 0.05, 0.02, 300, 'triangle'); else if (art === 'kauf') { piep(180, t, 0.18, 0.05, 120, 'triangle'); piep(660, t + 0.12, 0.3, 0.03); }
}
