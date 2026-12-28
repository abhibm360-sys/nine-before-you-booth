// One run: pointer samples in, lit lanterns and a time out. No drawing, no clock of its own.
import { TOTAL, PER_VERSE, at } from './course.js';

export const SLACK = 7; // a hit may be this far outside the paper, in stage units
export const PUFF = 0.3; // after a miss the flame is out for this long, so clicking wildly never pays

export class Run {
  constructor(course) {
    this.course = course;
    this.hits = []; // time of each lit lantern; the first one starts the clock at 0
    this.misses = [];
    this.path = []; // [t, x, y, ...] from the first hit to the last
    this.start = null;
    this.out = -1; // the flame is out until this time
  }
  get next() { return this.hits.length; }
  get verse() { return Math.min(2, Math.floor(this.next / PER_VERSE)); }
  get done() { return this.hits.length === TOTAL; }
  get time() { return this.done ? this.hits[TOTAL - 1] : null; }
  clock(now) { return this.start === null ? 0 : this.done ? this.time : now - this.start; }

  move(x, y, now) {
    if (this.start === null || this.done) return;
    const t = now - this.start;
    const n = this.path.length;
    if (n && t - this.path[n - 3] < 1 / 125) return;
    this.path.push(t, x, y);
  }
  /** Returns 'lit', 'miss', 'out' (flame still out) or 'over'. */
  press(x, y, now) {
    if (this.done) return 'over';
    const t = this.clock(now);
    if (this.start !== null && t < this.out) return 'out';
    const l = this.course[this.next];
    const p = at(l, t);
    if (Math.hypot(x - p.x, y - p.y) > l.r + SLACK) {
      if (this.start !== null) { this.misses.push(t); this.out = t + PUFF; }
      return 'miss';
    }
    if (this.start === null) { this.start = now; this.path.push(0, x, y); } else this.path.push(t, x, y);
    this.hits.push(t);
    return 'lit';
  }
}

/** A finished run as a ghost: path at 40 samples a second, hit times, name. */
export const RATE = 40;
export function toGhost(run, name) {
  const time = run.time;
  const n = Math.ceil(time * RATE) + 1;
  const xy = new Int16Array(n * 2);
  let k = 0;
  const p = run.path;
  for (let i = 0; i < n; i++) {
    const t = Math.min(time, i / RATE);
    while (k + 3 < p.length && p[k + 3] <= t) k += 3;
    let x = p[k + 1]; let y = p[k + 2];
    if (k + 3 < p.length && p[k + 3] > p[k]) { const f = (t - p[k]) / (p[k + 3] - p[k]); x += (p[k + 4] - x) * f; y += (p[k + 5] - y) * f; }
    xy[i * 2] = Math.round(x); xy[i * 2 + 1] = Math.round(y);
  }
  return { name, time, hits: run.hits.slice(), misses: run.misses.length, xy };
}
/** Where a ghost is at time t. */
export function ghostAt(g, t) {
  const last = g.xy.length / 2 - 1;
  const f = Math.max(0, Math.min(last, t * RATE));
  const i = Math.min(last - 1, Math.floor(f));
  if (last < 1) return { x: g.xy[0], y: g.xy[1] };
  const u = f - i;
  return { x: g.xy[i * 2] + (g.xy[i * 2 + 2] - g.xy[i * 2]) * u, y: g.xy[i * 2 + 1] + (g.xy[i * 2 + 3] - g.xy[i * 2 + 1]) * u };
}
export function litAt(g, t) {
  let n = 0;
  while (n < g.hits.length && g.hits[n] <= t) n++;
  return n;
}
/** Place in the race right now, 1 is first: more lanterns first, then the earlier last hit. */
export function placeAt(hits, ghosts, t) {
  const mine = hits.length;
  const when = mine ? hits[mine - 1] : 0;
  let place = 1;
  for (const g of ghosts) {
    const n = litAt(g, t);
    if (n > mine || (n === mine && mine > 0 && g.hits[n - 1] < when)) place++;
  }
  return place;
}
// ghosts are kept as text in the browser's storage
export function pack(g) {
  const b = new Uint8Array(g.xy.buffer, g.xy.byteOffset, g.xy.byteLength);
  let s = '';
  for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.subarray(i, i + 4096));
  return { ...g, hits: g.hits.map((h) => Math.round(h * 1000) / 1000), time: Math.round(g.time * 1000) / 1000, xy: btoa(s) };
}
export function unpack(o) {
  const s = atob(o.xy);
  const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return { ...o, xy: new Int16Array(b.buffer) };
}
