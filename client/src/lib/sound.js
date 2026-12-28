// Night sound made in the browser: wind on the ghat, crickets, and the fire on the balcony.
let ctx, master, wind, fire, cricket;
function build() {
  ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  const buf = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate), d = buf.getChannelData(0); let l = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; }
  const src = (rate, type, f, q) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; s.connect(b).connect(g).connect(master); s.start(); return [g, b]; };
  let b; [wind, b] = src(1, 'bandpass', 380, 0.6); const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.09; lg.gain.value = 190; lfo.connect(lg).connect(b.frequency); lfo.start();
  [fire] = src(1.6, 'lowpass', 520, 0.4);
  cricket = ctx.createGain(); cricket.gain.value = 0; cricket.connect(master);
  for (const [f, r, p] of [[4300, 17, 0.6], [4720, 14, -0.5]]) { const o = ctx.createOscillator(), g = ctx.createGain(), m = ctx.createOscillator(), mg = ctx.createGain(), s = ctx.createOscillator(), sg = ctx.createGain(), g2 = ctx.createGain(), pan = ctx.createStereoPanner(); o.frequency.value = f; m.type = 'square'; m.frequency.value = r; mg.gain.value = 0.5; g.gain.value = 0.5; s.type = 'square'; s.frequency.value = 0.55 + Math.abs(p) * 0.3; sg.gain.value = 0.5; g2.gain.value = 0.5; pan.pan.value = p; m.connect(mg).connect(g.gain); s.connect(sg).connect(g2.gain); o.connect(g).connect(g2).connect(pan).connect(cricket); o.start(); m.start(); s.start(); }
  const crackle = () => { if (ctx.state === 'running' && fire.gain.value > 0.02) { const s = ctx.createBufferSource(), n = ctx.createBuffer(1, 400, ctx.sampleRate), x = n.getChannelData(0); for (let i = 0; i < 400; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / 400) ** 3; s.buffer = n; const g = ctx.createGain(); g.gain.value = fire.gain.value * (0.3 + Math.random()); s.connect(g).connect(master); s.start(); } setTimeout(crackle, 60 + Math.random() * 380); }; crackle();
}
export function setSound(on) { if (on && !ctx) build(); if (!ctx) return; if (on) ctx.resume(); master.gain.setTargetAtTime(on ? 0.5 : 0, ctx.currentTime, 0.5); }
export function mix(w, c, f) { if (!ctx) return; const t = ctx.currentTime; wind.gain.setTargetAtTime(w, t, 0.4); cricket.gain.setTargetAtTime(c * 0.035, t, 0.4); fire.gain.setTargetAtTime(f, t, 0.4); }
