// All sound is made here while you play: 27 lanterns are 27 notes, so a clean fast run plays the tune.
const A4 = 440;
const hz = (n) => A4 * 2 ** ((n - 69) / 12);
/** Three verses of nine notes, and the chord under each verse. */
export const TUNE = [62, 66, 69, 71, 69, 66, 67, 69, 74, 64, 67, 71, 73, 71, 67, 69, 71, 76, 66, 69, 74, 76, 74, 71, 73, 76, 81];
const CHORDS = [[38, 50, 57, 62, 66], [40, 52, 59, 64, 67], [43, 50, 59, 62, 69]];

export class Sound {
  constructor() { this.ctx = null; this.on = true; this.beat = 0; this.next = 0; this.bed = null; }

  unlock() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      try { this.attach(new C({ latencyHint: 'interactive' })); } catch { return; }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  attach(ctx) {
    this.ctx = ctx;
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -10; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.12;
    lim.connect(ctx.destination);
    this.master = this.gain(this.on ? 0.85 : 0, lim);
    this.wet = this.gain(0.35, this.master);
    const len = Math.floor(ctx.sampleRate * 1.9);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.4; d[i] = lp * (1 - i / len) ** 3; } }
    this.echo = ctx.createConvolver(); this.echo.buffer = ir; this.echo.connect(this.wet);
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const n = this.noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    this.music = this.gain(0, this.master);
    this.tone = ctx.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 600; this.tone.connect(this.music);
  }
  gain(v, to) { const g = this.ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  set(on) { this.on = on; if (this.ctx) this.master.gain.setTargetAtTime(on ? 0.85 : 0, this.ctx.currentTime, 0.04); }

  /** One struck note: a bell with a little wood in it. */
  strike(note, vol, { t = this.ctx.currentTime, pan = 0, long = 1.3, wet = 0.5, bright = 1 } = {}) {
    const { ctx } = this;
    const out = this.gain(vol, null); const p = ctx.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, pan));
    out.connect(p); p.connect(this.master); const w = this.gain(wet, this.echo); p.connect(w);
    for (const [m, a, l] of [[1, 1, long], [2.004, 0.34 * bright, long * 0.6], [3.01, 0.16 * bright, long * 0.35], [5.4, 0.1 * bright, 0.09]]) {
      const o = ctx.createOscillator(); o.frequency.value = hz(note) * m;
      const g = this.gain(0, out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0006, t + l);
      o.connect(g); o.start(t); o.stop(t + l + 0.02);
    }
  }
  hiss(vol, from, to, long, t = this.ctx.currentTime) {
    const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long);
    const g = this.gain(0, this.master); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0005, t + long);
    s.connect(f); f.connect(g); s.start(t); s.stop(t + long + 0.02);
  }
  lit(i, pan) { if (!this.ctx) return; this.strike(TUNE[i], 0.34, { pan }); if (i % 9 === 8) this.sweep(i === 26); }
  ghost(i, pan) { if (!this.ctx) return; this.strike(TUNE[i] + 12, 0.028, { pan, long: 0.25, wet: 0.9, bright: 0.2 }); }
  miss() { if (!this.ctx) return; this.hiss(0.32, 1900, 260, 0.28); }
  sweep(end) {
    const t = this.ctx.currentTime;
    this.hiss(0.1, 500, 6000, 0.5, t);
    if (end) [62, 69, 74, 78, 81, 86].forEach((n, k) => this.strike(n, 0.2, { t: t + 0.09 * k, long: 2.6, pan: (k - 2.5) * 0.2 }));
  }
  /** The flame gets hotter: a quick run upwards, higher each time. */
  flare(level) { if (!this.ctx) return; const t = this.ctx.currentTime; this.hiss(0.09, 900, 7000, 0.35, t); [0, 7, 12].forEach((d, k) => this.strike(69 + level * 5 + d, 0.1, { t: t + 0.045 * k, long: 0.6, wet: 0.8 })); }
  finale(place) { if (!this.ctx) return; const t = this.ctx.currentTime + 0.35; const n = place === 1 ? 12 : place <= 3 ? 8 : 5; for (let k = 0; k < n; k++) { const at = t + k * 0.19; const g = this.gain(0, this.master); g.gain.setValueAtTime(0.3, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.3); const o = this.ctx.createOscillator(); o.frequency.setValueAtTime(130, at); o.frequency.exponentialRampToValueAtTime(42, at + 0.2); o.connect(g); o.start(at); o.stop(at + 0.32); this.hiss(0.07, 5200, 1500, 0.4, at); } }
  send() { if (!this.ctx) return; const t = this.ctx.currentTime; [50, 57, 62, 66, 69, 74, 78, 81].forEach((n, k) => this.strike(n, 0.16, { t: t + 0.13 * k, long: 2.4, wet: 0.9, pan: (k - 3.5) * 0.12 })); }
  tap() { if (this.ctx) this.strike(74, 0.1, { long: 0.2, wet: 0.2 }); }
  place(up) { if (this.ctx) this.strike(up ? 86 : 57, up ? 0.06 : 0.05, { long: 0.3, wet: 0.6, bright: 0.4 }); }

  /** The bed under a run: a soft pulse that opens up from verse to verse. Call it every frame. */
  pulse(racing, verse, heat = 0) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (racing !== this.bed) { this.bed = racing; this.music.gain.setTargetAtTime(racing ? 0.5 : 0, now, racing ? 0.05 : 0.5); this.next = now + 0.02; this.beat = 0; }
    if (!racing) return;
    this.tone.frequency.setTargetAtTime([700, 1300, 2400][verse] * (1 + 0.45 * heat), now, 0.25);
    const step = 60 / 126 / 2;
    while (this.next < now + 0.12) {
      const t = this.next; const b = this.beat++; const chord = CHORDS[verse];
      if (b % 2 === 0) { const o = this.ctx.createOscillator(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); const g = this.gain(0, this.music); g.gain.setValueAtTime(0.62, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.connect(g); o.start(t); o.stop(t + 0.22); }
      if (heat > 0 && b % 2) this.hiss(0.035 + 0.02 * heat, 7000, 9000, 0.05, t); // hats come in with the flow
      if (heat > 1 && b % 4 === 2) this.hiss(0.12, 2200, 1200, 0.12, t);
      const n = chord[[0, 2, 3, 2, 4, 2, 3, 1][b % 8]];
      const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n); const g = this.gain(0, this.tone);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(b % 8 === 0 ? 0.24 : 0.13, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + step * 1.3); o.connect(g); o.start(t); o.stop(t + step * 1.4);
      this.next += step;
    }
  }
}
