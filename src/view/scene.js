// The picture: a night above the clouds, paper lanterns, nine ghosts and your flame.
// draw(state) needs nothing but the state, so the second screen shows a run with the same code.
import { STAGE, PER_VERSE, TOTAL, at } from '../core/course.js';
import { ghostAt, litAt } from '../core/run.js';
import { rng } from '../core/rng.js';

const TINT = ['#9fe8ff', '#ffc4e1', '#c9f5b0', '#ffe39a', '#c8c1ff', '#ffb8a1', '#a9f0d8', '#f3d1ff', '#dfe7f2'];
const SKY = [['#0a0d2b', '#1d2360', '#4a3f8f'], ['#10133a', '#33297a', '#8a4c9c'], ['#1b1b4d', '#5a3a8e', '#e0788e'], ['#3b3f86', '#b8628f', '#ffc38a']];
const FONT = '"Baloo 2", system-ui, sans-serif';

export class Scene {
  constructor(canvas) {
    this.c = canvas; this.x = canvas.getContext('2d'); this.sparks = []; this.rise = []; this.mood = 0; this.seen = []; this.lean = [];
    this.resize();
  }
  resize() {
    const w = this.c.clientWidth || 1; const h = this.c.clientHeight || 1;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr);
    this.W = this.c.width; this.H = this.c.height;
    this.s = Math.min(this.W / STAGE.w, this.H / STAGE.h);
    this.ox = (this.W - STAGE.w * this.s) / 2; this.oy = (this.H - STAGE.h * this.s) / 2;
    this.dpr = dpr;
    this.paint();
  }
  /** Screen point to stage point. */
  toStage(cx, cy) { const b = this.c.getBoundingClientRect(); return { x: ((cx - b.left) * this.dpr - this.ox) / this.s, y: ((cy - b.top) * this.dpr - this.oy) / this.s }; }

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
      const mx = this.ox + 1262 * s; const my = this.oy + 58 * s; const m = 30 * s; x.globalAlpha = 1;
      const g = x.createRadialGradient(mx, my, m * 0.5, mx, my, m * 4); g.addColorStop(0, 'rgba(255,240,205,.26)'); g.addColorStop(1, 'rgba(255,240,205,0)'); x.fillStyle = g; x.fillRect(mx - m * 4, my - m * 4, m * 8, m * 8);
      const c = this.sheet(m * 3, m * 3, (k, w) => { k.fillStyle = '#fff1cf'; k.beginPath(); k.arc(w / 2, w / 2, m, 0, 7); k.fill(); k.globalCompositeOperation = 'destination-out'; k.beginPath(); k.arc(w / 2 - m * 0.46, w / 2 - m * 0.2, m * 0.9, 0, 7); k.fill(); });
      x.drawImage(c, mx - c.width / 2, my - c.height / 2);
    });
    this.clouds = [[0.16, 96, 21, '#343b79', '#5560ab', 6], [0.09, 82, 34, '#4a4893', '#7875cc', 11], [0.02, 74, 57, '#6a61b0', '#a49ce2', 19]].map(([up, size, seed, low, top, pace]) => ({ pace, img: this.sheet(W * 1.6, H * 0.36, (x, w, h) => this.puffs(x, w, h, H * up, size * s, seed, low, top)) , y: H * 0.64 }));
    this.lamps = {};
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
  at(img, x, y, k = 1) { const w = img.width * k; const h = img.height * k; this.x.drawImage(img, this.ox + x * this.s - w / 2, this.oy + y * this.s - h / 2, w, h); }
  shine(x, y, r, alpha) { const { x: c } = this; c.globalAlpha = alpha; const w = r * 2 * this.s; c.drawImage(this.glow, this.ox + x * this.s - w / 2, this.oy + y * this.s - w / 2, w, w); c.globalAlpha = 1; }

  burst(x, y, big) { for (let i = 0; i < (big ? 26 : 12); i++) { const a = Math.random() * 7; const v = (big ? 260 : 170) * (0.3 + Math.random()); this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.4 + Math.random() * 0.4, t: 0, r: 2 + Math.random() * 3 }); } }
  smoke(x, y) { for (let i = 0; i < 7; i++) this.sparks.push({ x: x + (Math.random() - 0.5) * 12, y: y - 14, vx: (Math.random() - 0.5) * 30, vy: -60 - Math.random() * 50, life: 0.6, t: 0, r: 6 + Math.random() * 6, smoke: true }); }
  /** A finished verse floats away. */
  release(course, verse, t) { for (let i = verse * PER_VERSE; i < (verse + 1) * PER_VERSE; i++) { const p = at(course[i], t); this.rise.push({ x: p.x, y: p.y, r: course[i].r, t: -Math.random() * 0.25, w: Math.random() * 7 }); } }
  clear() { this.sparks = []; this.rise = []; }

  draw(state, dt) {
    const { x: c, W, H, s } = this; const { course, t, phase, hits, ghosts, cursor, now } = state;
    const race = phase === 'race'; const n = hits.length; const verse = Math.min(2, Math.floor((phase === 'done' ? TOTAL - 1 : n) / PER_VERSE));
    // the sky gets lighter from verse to verse
    const want = phase === 'attract' ? 0 : phase === 'done' ? 3 : verse; this.mood += (want - this.mood) * Math.min(1, dt * 1.6);
    const lo = Math.min(3, Math.floor(this.mood)); const f = this.mood - lo;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.drawImage(this.skies[lo], 0, 0); if (f > 0.01 && lo < 3) { c.globalAlpha = f; c.drawImage(this.skies[lo + 1], 0, 0); }
    c.globalAlpha = Math.max(0.12, 1 - this.mood * 0.28); c.drawImage(this.stars, 0, 0); c.globalAlpha = 1;
    for (const k of this.clouds) { const w = k.img.width; const o = -((now * k.pace * s) % w); c.drawImage(k.img, o, k.y); if (o + w < W) c.drawImage(k.img, o + w, k.y); }

    for (const l of this.rise) { l.t += dt; if (l.t < 0) { this.shine(l.x, l.y, l.r * 2.6, 0.7); this.at(this.lamp(l.r, 'lit'), l.x, l.y); continue; } const u = l.t; const y = l.y - 70 * u - 190 * u * u; const x = l.x + Math.sin(u * 2 + l.w) * 16 * u; const a = Math.max(0, 1 - u / 2.3); this.shine(x, y, l.r * 2.6, 0.7 * a); c.globalAlpha = a; this.at(this.lamp(l.r, 'lit'), x, y); c.globalAlpha = 1; }
    this.rise = this.rise.filter((l) => l.t < 2.3);

    if (phase !== 'done') {
      const from = verse * PER_VERSE; const spots = []; for (let i = from; i < from + PER_VERSE; i++) spots.push(at(course[i], race ? t : now));
      if (n > 0 && n - from >= 0) { // the way from the last lantern to the next one
        const a = n > from ? spots[n - 1 - from] : cursor; const b = spots[n - from];
        if (a && b) { c.save(); c.setLineDash([3 * s, 13 * s]); c.lineDashOffset = -now * 90 * s; c.lineCap = 'round'; c.lineWidth = 4 * s; c.strokeStyle = 'rgba(255,226,150,.5)'; c.beginPath(); c.moveTo(this.ox + a.x * s, this.oy + a.y * s); c.lineTo(this.ox + b.x * s, this.oy + b.y * s); c.stroke(); c.restore(); }
      }
      spots.forEach((p, k) => { const i = from + k; const l = course[i]; if (i < n) { this.shine(p.x, p.y, l.r * 2.8, 0.75); this.at(this.lamp(l.r, 'lit'), p.x, p.y); } else if (i !== n) { if (phase === 'attract') c.globalAlpha = 0.75; this.at(this.lamp(l.r, 'dim'), p.x, p.y); c.globalAlpha = 1; } if (race && i === n + 1) { c.strokeStyle = 'rgba(255,226,150,.55)'; c.lineWidth = 2.5 * s; c.beginPath(); c.arc(this.ox + p.x * s, this.oy + p.y * s, (l.r + 7) * s, 0, 7); c.stroke(); } });
      this.ghosts(state, race ? 0.62 : 0.9);
      const i = n; const l = course[i]; if (l) {
        const p = spots[n - from]; const beat = 0.5 + 0.5 * Math.sin(now * (race ? 11 : 4)); this.shine(p.x, p.y, l.r * (2.2 + 0.5 * beat), 0.42 + 0.2 * beat); this.at(this.lamp(l.r, 'next'), p.x, p.y);
        c.strokeStyle = '#ffe08a'; c.lineWidth = 5 * s; c.beginPath(); c.arc(this.ox + p.x * s, this.oy + p.y * s, (l.r + 9 + beat * 7) * s, 0, 7); c.stroke();
      }
    } else this.ghosts(state, 0.95);

    for (const q of this.sparks) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.smoke ? -20 : 320) * dt; const a = Math.max(0, 1 - q.t / q.life); c.globalAlpha = a * (q.smoke ? 0.4 : 1); c.fillStyle = q.smoke ? '#c9cbe6' : '#ffd977'; c.beginPath(); c.arc(this.ox + q.x * s, this.oy + q.y * s, q.r * (q.smoke ? 1 + q.t * 2 : a) * s, 0, 7); c.fill(); }
    c.globalAlpha = 1; this.sparks = this.sparks.filter((q) => q.t < q.life);
    if (cursor) this.flame(cursor, now, cursor.out);
  }
  ghosts({ ghosts, t, phase, now, course }, alpha) {
    const order = ghosts.map((g, i) => [g, i]).sort((a, b) => b[1] - a[1]);
    for (const [g, i] of order) {
      let p;
      if (phase === 'done') { const a = now * 0.5 + i * 0.7; p = { x: 800 + Math.cos(a) * (560 + 40 * Math.sin(i)), y: 470 + Math.sin(a * 1.3 + i) * 210 }; } else { p = ghostAt(g, t); const end = g.time; if (t > end) { const u = t - end; p = { x: p.x + Math.sin(u * 2 + i) * 40, y: p.y - u * 40 + Math.cos(u * 3 + i) * 16 }; } }
      const o = this.seen[i] || p; const v = (p.x - o.x); this.lean[i] = (this.lean[i] || 0) * 0.86 + Math.max(-1, Math.min(1, v / 22)) * 0.14; this.seen[i] = p;
      const fade = phase === 'race' && t > g.time ? Math.max(0, 1 - (t - g.time) / 3) : 1;
      this.ghost(p.x, p.y, i, g.name, alpha * fade, now, this.lean[i], phase === 'race' ? 0.82 : 1);
    }
  }
  ghost(px, py, i, name, alpha, now, lean = 0, size = 1) {
    if (alpha <= 0) return; const { x: c, s } = this; const k = s * size; const w = 27 * k; const h = 34 * k; const bob = Math.sin(now * 3 + i) * 3 * k;
    c.save(); c.translate(this.ox + px * s, this.oy + py * s + bob); c.rotate(lean * 0.5); c.globalAlpha = alpha; c.fillStyle = TINT[i % 9]; c.beginPath(); c.arc(0, -h * 0.25, w, Math.PI, 0); c.lineTo(w, h * 0.75);
    for (let q = 0; q < 4; q++) { const a = w - (q + 0.5) * (w / 2); const b = w - (q + 1) * (w / 2); const y = h * 0.75 + (q % 2 ? 1 : -1) * 0 + Math.sin(now * 6 + i + q) * 3 * k; c.quadraticCurveTo(a, y + 11 * k, b, h * 0.75 + Math.sin(now * 6 + i + q + 1) * 2 * k); }
    c.closePath(); c.fill(); c.globalAlpha = alpha * 0.35; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-w * 0.45, -h * 0.42, w * 0.22, h * 0.3, 0.4, 0, 7); c.fill(); c.globalAlpha = alpha;
    const shut = (now * 0.7 + i * 1.7) % 4 < 0.12; c.fillStyle = '#20244f'; for (const q of [-1, 1]) { c.beginPath(); c.ellipse(q * w * 0.36 + lean * 5 * k, -h * 0.2, 4 * k, shut ? 1 * k : 5.6 * k, 0, 0, 7); c.fill(); }
    c.beginPath(); c.ellipse(lean * 5 * k, h * 0.09, 3.4 * k, 2.6 * k, 0, 0, 7); c.fill();
    c.rotate(-lean * 0.5); c.font = `700 ${Math.round(17 * k)}px ${FONT}`; c.textAlign = 'center'; c.fillStyle = '#fff'; c.shadowColor = 'rgba(10,12,40,.8)'; c.shadowBlur = 5 * s; c.fillText(name, 0, h * 0.75 + 27 * k); c.restore();
  }
  flame({ x: px, y: py }, now, out) {
    const { x: c, s } = this; if (!out) this.shine(px, py, 62, 0.8);
    c.save(); c.translate(this.ox + px * s, this.oy + py * s);
    if (out) { c.strokeStyle = 'rgba(210,214,240,.9)'; c.lineWidth = 4 * s; c.beginPath(); c.arc(0, 0, 15 * s, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - out)); c.stroke(); c.fillStyle = '#aeb3d8'; c.beginPath(); c.arc(0, 0, 5 * s, 0, 7); c.fill(); c.restore(); return; }
    for (const [k, col] of [[1, '#ff8a2e'], [0.68, '#ffcf4d'], [0.36, '#fffbe0']]) { const w = 12 * k * s; const h = (30 + Math.sin(now * 23) * 3) * k * s; const q = Math.sin(now * 17) * 2.5 * s * k; c.fillStyle = col; c.beginPath(); c.moveTo(q, -h); c.bezierCurveTo(w * 1.1, -h * 0.35, w, w * 0.9, 0, w * 0.95); c.bezierCurveTo(-w, w * 0.9, -w * 1.1, -h * 0.35, q, -h); c.fill(); }
    c.restore();
  }
}
export { litAt, TINT };
