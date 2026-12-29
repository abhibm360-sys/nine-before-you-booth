// The picture: a night above the clouds, paper lanterns, nine ghosts and your flame.
// draw(state) needs nothing but the state, so the second screen shows a run with the same code.
import { STAGE, PER_VERSE, TOTAL, at } from '../core/course.js';
import { ghostAt, litAt } from '../core/run.js';
import { rng } from '../core/rng.js';

const TINT = ['#9fe8ff', '#ffc4e1', '#c9f5b0', '#ffe39a', '#c8c1ff', '#ffb8a1', '#a9f0d8', '#f3d1ff', '#dfe7f2'];
const SKY = [['#0a0d2b', '#1d2360', '#4a3f8f'], ['#10133a', '#33297a', '#8a4c9c'], ['#1b1b4d', '#5a3a8e', '#e0788e'], ['#3b3f86', '#b8628f', '#ffc38a']];
// the flame gets hotter while you are in flow: size, outer, middle and core colour, trail
const HEAT = [[1, '#ff8a2e', '#ffcf4d', '#fffbe0', '255,170,80'], [1.16, '#ff6a1f', '#ffd23a', '#fffdf0', '255,196,84'], [1.34, '#2f8bff', '#7fe3ff', '#ffffff', '120,215,255'], [1.55, '#a04bff', '#ff9df2', '#ffffff', '226,160,255']];
const LIE = 40; // the course leaves room for the clock at the top; lying down it is moved to the middle
const FONT = '"Baloo 2", system-ui, sans-serif';

export class Scene {
  constructor(canvas) {
    this.c = canvas; this.x = canvas.getContext('2d'); this.sparks = []; this.rise = []; this.mood = 0; this.seen = []; this.lean = [];
    this.rings = []; this.notes = []; this.trail = []; this.fire = []; this.spin = []; this.wind = 0; this.climb = 0; this.sent = null; this.full = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.resize();
  }
  resize() {
    const w = this.c.clientWidth || 1; const h = this.c.clientHeight || 1;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr);
    this.W = this.c.width; this.H = this.c.height;
    // an upright phone gets the same course lying on its side: across becomes down, so every distance and every ghost stays the same
    this.tall = this.H > this.W * 1.1; this.w = this.tall ? STAGE.h : STAGE.w; this.h = this.tall ? STAGE.w : STAGE.h;
    this.s = Math.min(this.W / this.w, this.H / this.h);
    this.ox = (this.W - this.w * this.s) / 2; this.oy = (this.H - this.h * this.s) / 2;
    this.dpr = dpr;
    this.paint();
  }
  /** Screen point to stage point. */
  toStage(cx, cy) { const b = this.c.getBoundingClientRect(); const x = ((cx - b.left) * this.dpr - this.ox) / this.s; const y = ((cy - b.top) * this.dpr - this.oy) / this.s; return this.tall ? { x: y, y: x + LIE } : { x, y }; }
  /** Stage point to the point where it is drawn. */
  view(p) { return this.tall ? { ...p, x: p.y - LIE, y: p.x } : p; }

  sheet(w, h, fn) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); fn(c.getContext('2d'), c.width, c.height); return c; }

  /** Everything that does not change is drawn once. */
  paint() {
    const { W, H, s } = this;
    this.skies = SKY.map((k) => this.sheet(W, H, (x) => {
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, k[0]); g.addColorStop(0.58, k[1]); g.addColorStop(1, k[2]); x.fillStyle = g; x.fillRect(0, 0, W, H);
    }));
    this.stars = this.sheet(W, H, (x) => {
      const r = rng(11);
      for (let i = 0; i < 190; i++) { const q = (0.5 + r() * r() * 1.8) * s; x.globalAlpha = 0.25 + r() * 0.65; x.fillStyle = r() < 0.2 ? '#ffe9b8' : '#ffffff'; x.beginPath(); x.arc(r() * W, r() ** 1.4 * H * 0.74, q, 0, 7); x.fill(); }
      // a small crescent, out of the way of the clock and never to be mistaken for a lantern
      const mx = this.ox + (this.tall ? 690 : 1262) * s; const my = this.oy + (this.tall ? 150 : 58) * s; const m = 30 * s; x.globalAlpha = 1;
      const g = x.createRadialGradient(mx, my, m * 0.5, mx, my, m * 4); g.addColorStop(0, 'rgba(255,240,205,.26)'); g.addColorStop(1, 'rgba(255,240,205,0)'); x.fillStyle = g; x.fillRect(mx - m * 4, my - m * 4, m * 8, m * 8);
      const c = this.sheet(m * 3, m * 3, (k, w) => { k.fillStyle = '#fff1cf'; k.beginPath(); k.arc(w / 2, w / 2, m, 0, 7); k.fill(); k.globalCompositeOperation = 'destination-out'; k.beginPath(); k.arc(w / 2 - m * 0.46, w / 2 - m * 0.2, m * 0.9, 0, 7); k.fill(); });
      x.drawImage(c, mx - c.width / 2, my - c.height / 2);
    });
    this.clouds = [[0.16, 96, 21, '#343b79', '#5560ab', 6], [0.09, 82, 34, '#4a4893', '#7875cc', 11], [0.02, 74, 57, '#6a61b0', '#a49ce2', 19]].map(([up, size, seed, low, top, pace]) => ({ pace, img: this.sheet(W * 1.6, H * 0.36, (x, w, h) => this.puffs(x, w, h, H * up, size * s, seed, low, top)) , y: H * 0.64 }));
    this.lamps = {}; this.full = 0;
    this.dots = [[2.6, 0.5], [5, 0.62], [8.5, 0.7], [1.25, 0.3]].map(([r, a]) => this.sheet(r * 9 * s, r * 9 * s, (x, w) => { const c = w / 2; const g = x.createRadialGradient(c, c, 0, c, c, c); g.addColorStop(0, `rgba(255,190,96,${a})`); g.addColorStop(0.35, 'rgba(255,150,60,.16)'); g.addColorStop(1, 'rgba(255,130,50,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); x.fillStyle = '#ffd992'; x.beginPath(); x.ellipse(c, c, r * s * 0.86, r * s, 0, 0, 7); x.fill(); x.fillStyle = '#fff3cd'; x.beginPath(); x.ellipse(c, c + r * s * 0.2, r * s * 0.45, r * s * 0.5, 0, 0, 7); x.fill(); }));
    this.crowd = [7, 13, 22].map((pace) => ({ pace, img: this.sheet(W * 1.3, H * 0.86, () => {}) }));
    this.glow = this.sheet(256, 256, (x) => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,214,130,.95)'); g.addColorStop(0.25, 'rgba(255,170,70,.42)'); g.addColorStop(0.6, 'rgba(255,130,50,.12)'); g.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); });
  }
  /** A bank of round clouds that repeats sideways without a seam: one shape, a light rim on every crown. */
  puffs(x, w, h, drop, size, seed, low, top) {
    const r = rng(seed); const base = h - drop; const list = [];
    for (let a = 0; a < w - size * 0.3; a += size * (0.55 + r() * 0.35)) list.push([a, base - r() * size * 0.9, size * (0.55 + r() * 0.65)]);
    const shape = (dx, dy, k) => { x.beginPath(); for (const [a, b, q] of list) for (const o of [-w, 0, w]) { x.moveTo(a + o + dx + q * k, b + dy); x.arc(a + o + dx, b + dy, q * k, 0, 7); } x.rect(0, base - size * 0.42 + dy, w, h); x.fill(); };
    x.fillStyle = top; shape(0, 0, 1);
    x.globalCompositeOperation = 'source-atop';
    const g = x.createLinearGradient(0, base - size * 1.2, 0, base + size * 0.9); g.addColorStop(0, top); g.addColorStop(1, low);
    x.fillStyle = g; shape(size * 0.07, size * 0.13, 0.97);
    x.fillStyle = low; x.globalAlpha = 0.5; shape(size * 0.12, size * 0.52, 0.9); x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
  }
  /** A round paper lantern, drawn once for each size and state. */
  lamp(r, state) {
    const key = `${r}${state}`; if (this.lamps[key]) return this.lamps[key];
    const R = r * this.s; const pad = R * 0.6;
    const img = this.sheet((R + pad) * 2, (R + pad) * 2, (x, w) => {
      const c = w / 2; x.translate(c, c);
      const [a, b, rib, wood] = { lit: ['#fff6cf', '#ff9b3a', 'rgba(196,74,22,.42)', '#7a3b22'], next: ['#8a93d6', '#4a53a6', 'rgba(255,228,150,.5)', '#ffe08a'], dim: ['#4c559c', '#2c3372', 'rgba(150,160,220,.34)', '#5a64ac'] }[state];
      x.strokeStyle = wood; x.lineWidth = R * 0.07; x.beginPath(); x.moveTo(0, -R * 1.02); x.lineTo(0, -R * 1.3); x.stroke();
      x.beginPath(); x.moveTo(0, R); x.lineTo(0, R * 1.36); x.stroke();
      const g = x.createRadialGradient(0, R * 0.12, R * 0.1, 0, 0, R); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill();
      x.save(); x.beginPath(); x.arc(0, 0, R, 0, 7); x.clip(); x.strokeStyle = rib; x.lineWidth = Math.max(1, R * 0.055);
      for (const q of [0.34, 0.7]) { x.beginPath(); x.ellipse(0, 0, R * q, R * 1.02, 0, 0, 7); x.stroke(); }
      for (const q of [-0.62, -0.22, 0.22, 0.62]) { x.beginPath(); x.moveTo(-R, R * q); x.quadraticCurveTo(0, R * (q + 0.13), R, R * q); x.stroke(); }
      x.fillStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.ellipse(-R * 0.42, -R * 0.46, R * 0.24, R * 0.13, -0.7, 0, 7); x.fill(); x.restore();
      x.fillStyle = wood; for (const q of [-1, 1]) { x.beginPath(); x.roundRect(-R * 0.36, q * R * 0.94 - R * 0.1, R * 0.72, R * 0.2, R * 0.08); x.fill(); }
    });
    return (this.lamps[key] = img);
  }
  /** Every player of the day leaves 27 lanterns in the sky. They are drawn once and stay.
   *  The first 45 players are near; everybody after that joins a far river of lights, so a full day stays readable. */
  fill(players) {
    for (; this.full < players; this.full++) {
      const r = rng(5000 + this.full);
      for (let i = 0; i < TOTAL; i++) {
        const far = this.full >= 45; const k = far ? 0 : i === 0 && this.full % 2 === 0 ? 2 : i % 9 < 3 ? 1 : 0; const { img } = this.crowd[k]; const x = img.getContext('2d'); const d = this.dots[far ? 3 : k];
        const px = r() * img.width; const py = far ? (0.36 + 0.13 * Math.sin((px / img.width) * 6.2832 + 0.6) + (r() + r() + r() - 1.5) * 0.15) * img.height : (0.03 + r() ** (k ? 1.1 : 0.8) * 0.9) * img.height;
        for (const o of [0, px < d.width ? img.width : px > img.width - d.width ? -img.width : 0]) x.drawImage(d, px + o - d.width / 2, py - d.height / 2);
      }
    }
  }
  at(img, x, y, k = 1) { const w = img.width * k; const h = img.height * k; this.x.drawImage(img, this.ox + x * this.s - w / 2, this.oy + y * this.s - h / 2, w, h); }
  shine(x, y, r, alpha) { const { x: c } = this; c.globalAlpha = alpha; const w = r * 2 * this.s; c.drawImage(this.glow, this.ox + x * this.s - w / 2, this.oy + y * this.s - w / 2, w, w); c.globalAlpha = 1; }

  burst(px, py, big) { const { x, y } = this.view({ x: px, y: py }); for (let i = 0; i < (big ? 26 : 12); i++) { const a = Math.random() * 7; const v = (big ? 260 : 170) * (0.3 + Math.random()); this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.4 + Math.random() * 0.4, t: 0, r: 2 + Math.random() * 3 }); } }
  /** A lantern catches fire: a ring of light runs outwards. */
  ring(px, py, r, col) { const { x, y } = this.view({ x: px, y: py }); this.wave(x, y, r, col); }
  wave(x, y, r, col = '255,214,130') { this.rings.push({ x, y, r, t: 0, col }); }
  note(x, y, text, up) { this.notes.push({ x, y, text, up, t: 0 }); if (this.notes.length > 4) this.notes.shift(); }
  /** You overtook a ghost, or it overtook you. */
  passed(i, name, up) { const p = this.seen[i]; if (!p) return; if (up) { this.spin[i] = 1; for (let k = 0; k < 9; k++) { const a = Math.random() * 7; this.sparks.push({ x: p.x, y: p.y, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, life: 0.5, t: 0, r: 5, smoke: true, col: TINT[i % 9] }); } } this.note(p.x, p.y - 46, name, up); }
  flare(px, py, level) { const { x, y } = this.view({ x: px, y: py }); this.wave(x, y, 60, HEAT[level][4]); this.wave(x, y, 20, HEAT[level][4]); for (let i = 0; i < 18; i++) { const a = Math.random() * 7; const v = 160 + Math.random() * 220; this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.55, t: 0, r: 3 + Math.random() * 3, col: HEAT[level][2] }); } }
  finale(place) { const n = place === 1 ? 16 : place <= 3 ? 10 : 6; for (let i = 0; i < n; i++) this.fire.push({ t: 0.15 + i * (place === 1 ? 0.17 : 0.24) + Math.random() * 0.1, x: this.w * (0.12 + Math.random() * 0.76), y: this.h * (0.14 + Math.random() * 0.37), col: [...TINT][Math.floor(Math.random() * 9)] }); }
  /** The player's own lantern, with the three letters on it, goes up into the sky. */
  send(name) { this.sent = { name, t: 0 }; }
  smoke(px, py) { const { x, y } = this.view({ x: px, y: py }); for (let i = 0; i < 7; i++) this.sparks.push({ x: x + (Math.random() - 0.5) * 12, y: y - 14, vx: (Math.random() - 0.5) * 30, vy: -60 - Math.random() * 50, life: 0.6, t: 0, r: 6 + Math.random() * 6, smoke: true }); }
  /** A finished verse floats away. */
  release(course, verse, t) { this.wind = 1; for (let i = verse * PER_VERSE; i < (verse + 1) * PER_VERSE; i++) { const p = this.view(at(course[i], t)); this.rise.push({ x: p.x, y: p.y, r: course[i].r, t: -Math.random() * 0.25, w: Math.random() * 7 }); } }
  clear() { this.sparks = []; this.rise = []; this.rings = []; this.notes = []; this.trail = []; this.fire = []; this.spin = []; this.sent = null; this.wind = 0; }

  draw(state, dt) {
    const { x: c, W, H, s } = this; const { course, t, phase, hits, ghosts, now } = state; const cursor = state.cursor && this.view(state.cursor);
    const race = phase === 'race'; const n = hits.length; const verse = Math.min(2, Math.floor((phase === 'done' ? TOTAL - 1 : n) / PER_VERSE));
    // the sky gets lighter from verse to verse
    const want = phase === 'attract' ? 0 : phase === 'done' ? 3 : verse; this.mood += (want - this.mood) * Math.min(1, dt * 1.6);
    const lo = Math.min(3, Math.floor(this.mood)); const f = this.mood - lo;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.drawImage(this.skies[lo], 0, 0); if (f > 0.01 && lo < 3) { c.globalAlpha = f; c.drawImage(this.skies[lo + 1], 0, 0); }
    c.globalAlpha = Math.max(0.12, 1 - this.mood * 0.28); c.drawImage(this.stars, 0, 0); c.globalAlpha = 1;
    this.fill(state.players || 0);
    const goal = phase === 'attract' ? 0 : phase === 'done' ? 1.6 : verse; this.climb += (goal - this.climb) * Math.min(1, dt * 2.4); this.wind = Math.max(0, this.wind - dt * 1.5);
    if (this.full) for (const k of this.crowd) { const w = k.img.width; const o = -((now * k.pace * s) % w); const y = Math.sin(now * 0.25 + k.pace) * 5 * s + this.climb * k.pace * 1.6 * s; c.globalAlpha = race ? 0.42 : 1; c.drawImage(k.img, o, y); if (o + w < W) c.drawImage(k.img, o + w, y); } c.globalAlpha = 1;
    this.clouds.forEach((k, i) => { const w = k.img.width; const o = -((now * k.pace * s) % w); const y = k.y + this.climb * H * (0.035 + 0.03 * i); c.drawImage(k.img, o, y); if (o + w < W) c.drawImage(k.img, o + w, y); });
    if (this.wind > 0 && !this.calm) { // up through the clouds to the next verse
      const u = 1 - this.wind; const k = this.clouds[1].img; c.globalAlpha = 0.34 * Math.sin(Math.PI * Math.min(1, u * 1.1)); for (const [d, y0] of [[0.2, -0.9], [0.55, -1.5]]) c.drawImage(k, -W * d, (y0 + u * 3.1) * H * 0.62, k.width * 1.25, k.height * 1.5);
      c.strokeStyle = '#fff'; c.lineCap = 'round'; for (let i = 0; i < 22; i++) { const x = ((i * 0.618) % 1) * W; const y = (((i * 0.37) % 1) + u * (1.6 + (i % 5) * 0.3)) % 1.3 * H - H * 0.15; c.globalAlpha = 0.22 * this.wind; c.lineWidth = (1.5 + (i % 3)) * s; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - (70 + (i % 4) * 40) * s * this.wind); c.stroke(); } c.globalAlpha = 1;
    }
    for (const f of this.fire) { f.t -= dt; if (f.t <= 0 && !f.done) { f.done = true; this.wave(f.x, f.y, 90); for (let i = 0; i < 34; i++) { const a = (i / 34) * 6.283; const v = 210 + (i % 2) * 90 + Math.random() * 30; this.sparks.push({ x: f.x, y: f.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.9 + Math.random() * 0.5, t: 0, r: 4.5, col: i % 3 ? f.col : '#fff3cd', slow: true }); } } } this.fire = this.fire.filter((f) => !f.done);

    for (const l of this.rise) { l.t += dt; if (l.t < 0) { this.shine(l.x, l.y, l.r * 2.6, 0.7); this.at(this.lamp(l.r, 'lit'), l.x, l.y); continue; } const u = l.t; const y = l.y - 70 * u - 190 * u * u; const x = l.x + Math.sin(u * 2 + l.w) * 16 * u; const a = Math.max(0, 1 - u / 2.3); this.shine(x, y, l.r * 2.6, 0.7 * a); c.globalAlpha = a; this.at(this.lamp(l.r, 'lit'), x, y); c.globalAlpha = 1; }
    this.rise = this.rise.filter((l) => l.t < 2.3);

    if (phase !== 'done') {
      const from = verse * PER_VERSE; const spots = []; for (let i = from; i < from + PER_VERSE; i++) spots.push(this.view(at(course[i], race ? t : now)));
      if (n > 0 && n - from >= 0) { // the way from the last lantern to the next one
        const a = n > from ? spots[n - 1 - from] : cursor; const b = spots[n - from];
        if (a && b) { c.save(); c.setLineDash([3 * s, 13 * s]); c.lineDashOffset = -now * 90 * s; c.lineCap = 'round'; c.lineWidth = 4 * s; c.strokeStyle = 'rgba(255,226,150,.5)'; c.beginPath(); c.moveTo(this.ox + a.x * s, this.oy + a.y * s); c.lineTo(this.ox + b.x * s, this.oy + b.y * s); c.stroke(); c.restore(); }
      }
      spots.forEach((p, k) => { const i = from + k; const l = course[i]; if (i < n) { const u = race ? Math.max(0, t - hits[i]) : 9; const pop = 1 + 0.42 * Math.exp(-9 * u) * Math.cos(17 * u); this.shine(p.x, p.y, l.r * (2.8 + 2.6 * Math.exp(-6 * u)), 0.75 + 0.25 * Math.exp(-6 * u)); this.at(this.lamp(l.r, 'lit'), p.x, p.y, pop); } else if (i !== n) { if (phase === 'attract') c.globalAlpha = 0.75; this.at(this.lamp(l.r, 'dim'), p.x, p.y); c.globalAlpha = 1; } if (race && i === n + 1) { c.strokeStyle = 'rgba(255,226,150,.55)'; c.lineWidth = 2.5 * s; c.beginPath(); c.arc(this.ox + p.x * s, this.oy + p.y * s, (l.r + 7) * s, 0, 7); c.stroke(); } });
      this.ghosts(state, race ? 0.62 : 0.9);
      const i = n; const l = course[i]; if (l) {
        const p = spots[n - from]; const beat = 0.5 + 0.5 * Math.sin(now * (race ? 11 : 4)); this.shine(p.x, p.y, l.r * (2.2 + 0.5 * beat), 0.42 + 0.2 * beat); this.at(this.lamp(l.r, 'next'), p.x, p.y);
        c.strokeStyle = '#ffe08a'; c.lineWidth = 5 * s; c.beginPath(); c.arc(this.ox + p.x * s, this.oy + p.y * s, (l.r + 9 + beat * 7) * s, 0, 7); c.stroke();
      }
    } else this.ghosts(state, 0.95);

    for (const q of this.rings) { q.t += dt; const u = q.t / 0.45; if (u >= 1) continue; c.globalAlpha = (1 - u) ** 1.5; c.strokeStyle = `rgb(${q.col})`; c.lineWidth = 10 * (1 - u) * s; c.beginPath(); c.arc(this.ox + q.x * s, this.oy + q.y * s, (q.r + 120 * (1 - (1 - u) ** 3)) * s, 0, 7); c.stroke(); } c.globalAlpha = 1; this.rings = this.rings.filter((q) => q.t < 0.45);
    for (const q of this.sparks) { q.t += dt; if (q.slow) { q.vx *= 1 - 2.6 * dt; q.vy *= 1 - 2.6 * dt; q.vy -= 210 * dt; } q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.smoke ? -20 : 320) * dt; const a = Math.max(0, 1 - q.t / q.life); c.globalAlpha = a * (q.smoke ? 0.4 : 1); c.fillStyle = q.col || (q.smoke ? '#c9cbe6' : '#ffd977'); c.beginPath(); c.arc(this.ox + q.x * s, this.oy + q.y * s, q.r * (q.smoke ? 1 + q.t * 2 : a) * s, 0, 7); c.fill(); }
    c.globalAlpha = 1; this.sparks = this.sparks.filter((q) => q.t < q.life);
    for (const q of this.notes) { q.t += dt; const u = q.t / 0.85; if (u >= 1) continue; c.globalAlpha = Math.min(1, (1 - u) * 2.4); c.textAlign = 'center'; const k = (q.up ? 1 + 0.5 * Math.exp(-q.t * 14) : 1) * s; c.font = `800 ${Math.round((q.up ? 34 : 25) * k)}px ${FONT}`; const x = this.ox + q.x * s; const y = this.oy + (q.y - (q.up ? 58 : -20) * (1 - (1 - u) ** 2)) * s; c.lineWidth = 7 * s; c.lineJoin = 'round'; c.strokeStyle = 'rgba(12,14,52,.85)'; const text = q.up ? `Passed ${q.text}` : `${q.text} is ahead`; c.strokeText(text, x, y); c.fillStyle = q.up ? '#b6ffc3' : '#ffb39e'; c.fillText(text, x, y); } c.globalAlpha = 1; this.notes = this.notes.filter((q) => q.t < 0.85);
    this.own(dt);
    if (cursor) this.tail(cursor, now, state.heat || 0); else this.trail.length = 0;
    if (cursor) this.flame(cursor, now, cursor.out, state.heat || 0);
  }
  /** The light your flame leaves behind; longer and brighter in flow. */
  tail(cur, now, heat) {
    const { x: c, s, trail } = this; if (cur.out) { trail.length = 0; return; }
    const last = trail[trail.length - 1]; if (!last || Math.hypot(last.x - cur.x, last.y - cur.y) > 3) trail.push({ x: cur.x, y: cur.y, now });
    const keep = 0.12 + 0.07 * heat; while (trail.length && now - trail[0].now > keep) trail.shift();
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (let i = 1; i < trail.length; i++) { const u = i / trail.length; c.strokeStyle = `rgba(${HEAT[heat][4]},${0.5 * u})`; c.lineWidth = (6 + 7 * heat) * u * s; c.beginPath(); c.moveTo(this.ox + trail[i - 1].x * s, this.oy + trail[i - 1].y * s); c.lineTo(this.ox + trail[i].x * s, this.oy + trail[i].y * s); c.stroke(); }
    c.restore();
  }
  own(dt) {
    const q = this.sent; if (!q) return; const { x: c, s } = this; q.t += dt; const u = q.t; if (u > 5) { this.sent = null; return; }
    const mid = this.h * 0.489; const y = u < 1.1 ? this.h + 100 - (this.h + 100 - mid) * (1 - (1 - u / 1.1) ** 3) : mid - 26 * (u - 1.1) - 70 * Math.max(0, u - 2.4) ** 2.2; const k = u < 2.4 ? 1 : Math.max(0.12, 1 - (u - 2.4) * 0.36); const x = this.w / 2 + Math.sin(u * 1.4) * 14; const a = Math.min(1, (5 - u) * 1.5);
    c.globalAlpha = a; this.shine(x, y, 330 * k, 0.9 * a); c.globalAlpha = a; this.at(this.lamp(96, 'lit'), x, y, k); c.font = `800 ${Math.round(78 * k * s)}px ${FONT}`; c.textAlign = 'center'; c.fillStyle = '#7a2b12'; c.fillText(q.name, this.ox + x * s, this.oy + (y + 27 * k) * s); c.globalAlpha = 1;
  }
  ghosts({ ghosts, t, phase, now, course, away }, alpha) {
    const order = ghosts.map((g, i) => [g, i]).sort((a, b) => b[1] - a[1]);
    for (const [g, i] of order) {
      let p;
      if (phase === 'done') { const a = now * 0.5 + i * 0.7; p = { x: this.w / 2 + Math.cos(a) * this.w * (0.35 + 0.025 * Math.sin(i)), y: this.h * (0.52 + 0.233 * Math.sin(a * 1.3 + i)) }; } else { p = this.view(ghostAt(g, t)); const end = g.time; if (t > end) { const u = t - end; p = { x: p.x + Math.sin(u * 2 + i) * 40, y: p.y - u * 40 + Math.cos(u * 3 + i) * 16 }; } }
      const o = this.seen[i] || p; const v = (p.x - o.x); this.lean[i] = (this.lean[i] || 0) * 0.86 + Math.max(-1, Math.min(1, v / 22)) * 0.14; this.seen[i] = p;
      const fade = phase === 'race' && t > g.time ? Math.max(0, 1 - (t - g.time) / 3) : 1;
      const sp = (this.spin[i] = Math.max(0, (this.spin[i] || 0) - 0.03)); const rank = phase === 'race' && away ? away[i] : 1;
      if (g.dare) this.shine(p.x, p.y, 105, 0.5 * alpha * fade); // the ghost from the link is easy to find
      this.ghost(p.x, p.y, i, g.name, g.dare ? Math.min(1, alpha * 1.5) * fade : alpha * fade * (rank < 0 ? 0.5 : 1), now, this.lean[i] + sp * sp * 12.566, (g.dare ? 1.2 : phase === 'race' ? (rank < 0 ? 0.7 : 0.88) : 1) * (1 - 0.35 * Math.sin(sp * Math.PI)), rank < 0);
    }
  }
  ghost(px, py, i, name, alpha, now, lean = 0, size = 1, sad = false) {
    if (alpha <= 0) return; const { x: c, s } = this; const k = s * size; const w = 27 * k; const h = 34 * k; const bob = Math.sin(now * 3 + i) * 3 * k;
    c.save(); c.translate(this.ox + px * s, this.oy + py * s + bob); c.rotate(lean * 0.5); c.globalAlpha = alpha; c.fillStyle = TINT[i % 9]; c.beginPath(); c.arc(0, -h * 0.25, w, Math.PI, 0); c.lineTo(w, h * 0.75);
    for (let q = 0; q < 4; q++) { const a = w - (q + 0.5) * (w / 2); const b = w - (q + 1) * (w / 2); const y = h * 0.75 + (q % 2 ? 1 : -1) * 0 + Math.sin(now * 6 + i + q) * 3 * k; c.quadraticCurveTo(a, y + 11 * k, b, h * 0.75 + Math.sin(now * 6 + i + q + 1) * 2 * k); }
    c.closePath(); c.fill(); c.globalAlpha = alpha * 0.35; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-w * 0.45, -h * 0.42, w * 0.22, h * 0.3, 0.4, 0, 7); c.fill(); c.globalAlpha = alpha;
    const shut = (now * 0.7 + i * 1.7) % 4 < 0.12; c.fillStyle = '#20244f'; for (const q of [-1, 1]) { c.beginPath(); c.ellipse(q * w * 0.36, -h * 0.2, 4 * k, shut ? 1 * k : 5.6 * k, 0, 0, 7); c.fill(); }
    if (sad) { c.strokeStyle = '#20244f'; c.lineWidth = 2.4 * k; c.beginPath(); c.arc(0, h * 0.2, 5 * k, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); } else { c.beginPath(); c.arc(0, h * 0.02, 5.4 * k, 0, Math.PI); c.fill(); }
    c.rotate(-lean * 0.5); c.font = `700 ${Math.round(17 * k)}px ${FONT}`; c.textAlign = 'center'; c.fillStyle = '#fff'; c.shadowColor = 'rgba(10,12,40,.8)'; c.shadowBlur = 5 * s; c.fillText(name, 0, h * 0.75 + 27 * k); c.restore();
  }
  flame({ x: px, y: py }, now, out, heat = 0) {
    const { x: c, s } = this; const [big, ...cols] = HEAT[heat]; if (!out) this.shine(px, py, 62 * big, 0.8);
    c.save(); c.translate(this.ox + px * s, this.oy + py * s);
    if (out) { c.strokeStyle = 'rgba(210,214,240,.9)'; c.lineWidth = 4 * s; c.beginPath(); c.arc(0, 0, 15 * s, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - out)); c.stroke(); c.fillStyle = '#aeb3d8'; c.beginPath(); c.arc(0, 0, 5 * s, 0, 7); c.fill(); c.restore(); return; }
    for (const [k, col] of [[big, cols[0]], [0.68 * big, cols[1]], [0.36 * big, cols[2]]]) { const w = 12 * k * s; const h = (30 + Math.sin(now * 23) * 3) * k * s; const q = Math.sin(now * 17) * 2.5 * s * k; c.fillStyle = col; c.beginPath(); c.moveTo(q, -h); c.bezierCurveTo(w * 1.1, -h * 0.35, w, w * 0.9, 0, w * 0.95); c.bezierCurveTo(-w, w * 0.9, -w * 1.1, -h * 0.35, q, -h); c.fill(); }
    c.restore();
  }
}
export { litAt, TINT };
