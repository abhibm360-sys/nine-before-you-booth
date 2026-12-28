// What a run says about the player's aim.
import { VERSES, PER_VERSE, TOTAL, at, bits } from './course.js';

/** Seconds a very good player and a beginner need per bit of difficulty, verse by verse. */
const PACE = { flick: [0.15, 0.36], precision: [0.19, 0.44], tracking: [0.17, 0.42] };

export function profile(course, run) {
  const verses = VERSES.map((v, k) => {
    const from = k * PER_VERSE;
    let time = 0; let hard = 0; let straight = 0; let path = 0;
    for (let i = Math.max(1, from); i < from + PER_VERSE; i++) {
      const a = at(course[i - 1], run.hits[i - 1]); const b = at(course[i], run.hits[i]);
      const d = Math.hypot(b.x - a.x, b.y - a.y);
      time += run.hits[i] - run.hits[i - 1]; hard += bits(d, course[i].r); straight += d;
      path += walked(run.path, run.hits[i - 1], run.hits[i]);
    }
    const perBit = time / hard;
    const [best, slow] = PACE[v.id];
    return { id: v.id, name: v.name, time, score: Math.round(100 * Math.max(0, Math.min(1, (slow - perBit) / (slow - best)))), detour: Math.max(0, path / straight - 1), misses: run.misses.filter((t) => t > (from ? run.hits[from - 1] : 0) && t <= run.hits[from + PER_VERSE - 1]).length };
  });
  return { verses, accuracy: TOTAL / (TOTAL + run.misses.length), tip: tip(verses, run) };
}
function walked(p, a, b) {
  let sum = 0;
  for (let i = 3; i < p.length; i += 3) if (p[i] > a && p[i] <= b) sum += Math.hypot(p[i + 1] - p[i - 2], p[i + 2] - p[i - 1]);
  return sum;
}
/** One sentence a player can use on the next run. */
function tip(verses, run) {
  const worst = verses.reduce((a, b) => (b.score < a.score ? b : a));
  if (run.misses.length >= 4) return `${run.misses.length} misses cost you about ${(run.misses.length * 0.3).toFixed(1)} s. Land first, then click.`;
  if (worst.detour > 0.32) return `Your hand travels ${Math.round(worst.detour * 100)}% further than it has to in ${worst.name}. Slow the last third of the move.`;
  if (worst.id === 'flick') return 'Look at the next lantern before you light this one.';
  if (worst.id === 'precision') return 'Small lanterns: ease off early and let the last bit be slow.';
  return 'Drifting lanterns: aim where it will be, not where it is.';
}
