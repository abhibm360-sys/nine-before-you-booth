// Nine house ghosts, so that the very first player of the day already has a race.
import { rng, hash } from './rng.js';
import { at, bits, TOTAL } from './course.js';
import { Run, toGhost } from './run.js';

/** Name and pace: 1 is a very good player, 2.6 somebody who rarely holds a mouse. */
export const HOUSE = [['WISP', 1.0], ['HUSH', 1.14], ['MIST', 1.28], ['HAZE', 1.42], ['DUSK', 1.58], ['SIGH', 1.76], ['PALE', 1.98], ['COLD', 2.25], ['BOO', 2.6]];

const ease = (u) => u * u * u * (10 + u * (6 * u - 15)); // minimum jerk, the way a hand moves

/** Plays the course like a person: aims, overshoots a little, corrects, clicks. */
export function simulate(course, pace, seed) {
  const random = rng(seed);
  const run = new Run(course);
  const first = at(course[0], 0);
  let t = 100;
  let x = first.x + (random() - 0.5) * 20;
  let y = first.y + (random() - 0.5) * 20;
  run.press(x, y, t);
  while (run.next < TOTAL) {
    const l = course[run.next];
    const now = t - run.start;
    const goal = at(l, now + 0.4 * pace);
    const d = Math.hypot(goal.x - x, goal.y - y);
    const move = (0.05 + 0.118 * bits(d, l.r)) * pace * (0.9 + random() * 0.24);
    const wait = 0.045 * pace * (0.6 + random());
    const aim = at(l, now + wait + move);
    const over = 1 + (random() - 0.35) * 0.1 * pace;
    const sx = x; const sy = y;
    const bend = (random() - 0.5) * 0.14 * d;
    const steps = Math.max(4, Math.round((wait + move) * 90));
    for (let i = 1; i <= steps; i++) {
      const s = (wait + move) * (i / steps);
      const u = Math.max(0, (s - wait) / move);
      const e = u < 0.8 ? ease(u / 0.8) * over : over + (1 - over) * ease((u - 0.8) / 0.2);
      const side = Math.sin(Math.min(1, u / 0.8) * Math.PI) * bend;
      x = sx + (aim.x - sx) * e - ((aim.y - sy) / (d || 1)) * side;
      y = sy + (aim.y - sy) * e + ((aim.x - sx) / (d || 1)) * side;
      run.move(x, y, t + s);
    }
    t += wait + move;
    x = aim.x + (random() - 0.5) * l.r * 0.8;
    y = aim.y + (random() - 0.5) * l.r * 0.8;
    run.press(x, y, t);
  }
  return run;
}
export function houseGhosts(course, name = '') {
  return HOUSE.map(([who, pace], i) => ({ ...toGhost(simulate(course, pace, hash(`${name}/${who}/${i}`)), who), house: true }));
}
