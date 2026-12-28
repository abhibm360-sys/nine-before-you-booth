// The course: three verses of nine lanterns. Each verse trains one part of aiming.
import { rng, hash } from './rng.js';

export const STAGE = { w: 1600, h: 900 };
export const PER_VERSE = 9;
export const VERSES = [
  { id: 'flick', name: 'Flick', hint: 'far and big', r: 44, near: 430, far: 780 },
  { id: 'precision', name: 'Precision', hint: 'close and small', r: 25, near: 130, far: 290 },
  { id: 'tracking', name: 'Tracking', hint: 'drifting', r: 38, near: 260, far: 520 },
];
export const TOTAL = VERSES.length * PER_VERSE;
const EDGE = { left: 120, right: 1480, top: 200, bottom: 780 };
const GAP = 26;

/** Where a lantern is, t seconds after the start of the run. */
export function at(l, t) {
  if (!l.sway) return { x: l.x, y: l.y };
  const s = Math.sin((t / l.sway.period + l.sway.phase) * Math.PI * 2);
  return { x: l.x + l.sway.dx * s, y: l.y + l.sway.dy * s };
}

/** Fitts' law: how hard it is to hit a target of radius r at distance d, in bits. */
export const bits = (d, r) => Math.log2(d / (2 * r) + 1);
export function difficulty(course) {
  let sum = 0;
  for (let i = 1; i < course.length; i++) sum += bits(Math.hypot(course[i].x - course[i - 1].x, course[i].y - course[i - 1].y), course[i].r);
  return sum;
}
/** Every day's course is as hard as every other day's, within this many bits. */
export const TARGET_BITS = 67;
export const BITS_SLACK = 0.6;

function verse(random, spec, from) {
  const list = [];
  let prev = from;
  for (let i = 0; i < PER_VERSE; i++) {
    let done = false;
    for (let tries = 0; tries < 400 && !done; tries++) {
      const angle = random() * Math.PI * 2;
      const d = prev ? spec.near + random() * (spec.far - spec.near) : 0;
      const x = prev ? prev.x + Math.cos(angle) * d : STAGE.w / 2;
      const y = prev ? prev.y + Math.sin(angle) * d : 560;
      const sway = spec.id === 'tracking' ? swayOf(random) : null;
      const mx = sway ? Math.abs(sway.dx) : 0;
      const my = sway ? Math.abs(sway.dy) : 0;
      if (x - mx < EDGE.left || x + mx > EDGE.right || y - my < EDGE.top || y + my > EDGE.bottom) continue;
      const l = { x: Math.round(x), y: Math.round(y), r: spec.r, sway, verse: spec.id };
      if (list.some((o) => tooClose(o, l))) continue;
      list.push(l); prev = l; done = true;
    }
    if (!done) return null;
  }
  return list;
}
function swayOf(random) {
  const along = random() < 0.6;
  const size = 50 + random() * 45;
  return { dx: along ? size : 0, dy: along ? 0 : size * 0.8, period: 1.9 + random() * 1.1, phase: random() };
}
function tooClose(a, b) {
  const reach = (l) => (l.sway ? Math.max(Math.abs(l.sway.dx), Math.abs(l.sway.dy)) : 0);
  return Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r + reach(a) + reach(b) + GAP;
}

/** The course for a name (usually the date): 27 lanterns, the same for everybody. */
export function makeCourse(name) {
  const random = rng(hash(`nine-before-you/${name}`));
  for (let n = 0; n < 20000; n++) {
    const course = [];
    for (const spec of VERSES) {
      const v = verse(random, spec, course[course.length - 1] || null);
      if (!v) break;
      course.push(...v);
    }
    if (course.length === TOTAL && Math.abs(difficulty(course) - TARGET_BITS) <= BITS_SLACK) return course;
  }
  throw new Error(`no course for ${name}`);
}
