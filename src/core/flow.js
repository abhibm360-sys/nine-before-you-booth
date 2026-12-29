// Flow: quick lanterns in a row make the flame hotter, a slow one or a miss cools it. No influence on the time.
import { at, bits, PER_VERSE } from './course.js';
import { litAt } from './run.js';

/** Seconds per bit of difficulty that still count as quick: flick, precision, tracking. */
export const QUICK = [0.27, 0.33, 0.31];
export const STEPS = [3, 7, 12]; // quick lanterns needed for warm, hot and white hot

export class Flow {
  constructor(course) { this.course = course; this.count = 0; }
  get heat() { return STEPS.filter((s) => this.count >= s).length; }
  /** Call after lantern i is lit; returns how many levels the flame went up. */
  lit(i, hits) {
    const a = at(this.course[i - 1], hits[i - 1]); const b = at(this.course[i], hits[i]);
    const pace = (hits[i] - hits[i - 1]) / bits(Math.hypot(b.x - a.x, b.y - a.y), this.course[i].r);
    const before = this.heat;
    this.count = pace <= QUICK[Math.floor(i / PER_VERSE)] ? this.count + 1 : Math.max(0, this.count - 2);
    return this.heat - before;
  }
  miss() { this.count = Math.floor(this.count / 2); }
}

/** For every ghost: 1 if it is ahead of the player at time t, -1 if it is behind. */
export function duel(hits, ghosts, t) {
  const n = hits.length; const when = n ? hits[n - 1] : 0;
  return ghosts.map((g) => { const k = litAt(g, t); return k > n || (k === n && n > 0 && g.hits[n - 1] < when) ? 1 : -1; });
}
