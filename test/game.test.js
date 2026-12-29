import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse, difficulty, at, TOTAL, TARGET_BITS, BITS_SLACK, STAGE, PER_VERSE } from '../src/core/course.js';
import { Run, toGhost, ghostAt, litAt, placeAt, pack, unpack, PUFF } from '../src/core/run.js';
import { pack as packDare, unpack as unpackDare, ghostOf } from '../src/core/dare.js';
import { rng } from '../src/core/rng.js';
import { simulate, houseGhosts, HOUSE } from '../src/core/house.js';
import { profile } from '../src/core/profile.js';
import { Flow, duel } from '../src/core/flow.js';
import { Hold } from '../src/core/hold.js';
import { Queue, clean, GHOSTS, BOARD } from '../src/core/queue.js';

const day = (i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test('every day of the year has a course: same length, same difficulty, inside the screen', () => {
  for (let i = 0; i < 365; i++) {
    const c = makeCourse(day(i));
    assert.equal(c.length, TOTAL);
    assert.ok(Math.abs(difficulty(c) - TARGET_BITS) <= BITS_SLACK);
    for (const l of c) for (let t = 0; t < 4; t += 0.1) { const p = at(l, t); assert.ok(p.x > l.r && p.x < STAGE.w - l.r && p.y > 150 && p.y < STAGE.h - l.r); }
  }
});
test('the nine lanterns of a verse never cover each other', () => {
  const c = makeCourse('2027-03-01');
  for (let v = 0; v < 3; v++) for (let t = 0; t < 6; t += 0.05) for (let i = v * 9; i < v * 9 + PER_VERSE; i++) for (let j = i + 1; j < v * 9 + PER_VERSE; j++) {
    const a = at(c[i], t); const b = at(c[j], t);
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > c[i].r + c[j].r);
  }
});
test('the same day gives the same course, another day another one', () => {
  assert.deepEqual(makeCourse('2027-01-13'), makeCourse('2027-01-13'));
  assert.notDeepEqual(makeCourse('2027-01-13'), makeCourse('2027-01-14'));
});
test('the first lantern starts the clock, a wrong click before it costs nothing', () => {
  const c = makeCourse('a'); const r = new Run(c);
  assert.equal(r.press(5, 5, 50), 'miss'); assert.equal(r.misses.length, 0);
  assert.equal(r.press(c[0].x, c[0].y, 60), 'lit'); assert.equal(r.clock(61.5), 1.5);
});
test('a miss puts the flame out, so wild clicking never pays', () => {
  const c = makeCourse('a'); const r = new Run(c);
  r.press(c[0].x, c[0].y, 0);
  assert.equal(r.press(5, 5, 0.5), 'miss');
  const p = at(c[1], 0.6);
  assert.equal(r.press(p.x, p.y, 0.5 + PUFF - 0.01), 'out');
  assert.equal(r.press(p.x, p.y, 0.5 + PUFF + 0.01), 'lit');
});
test('lanterns count only in order', () => {
  const c = makeCourse('b'); const r = new Run(c);
  r.press(c[0].x, c[0].y, 0);
  assert.equal(r.press(c[5].x, c[5].y, 1), 'miss'); assert.equal(r.next, 1);
});
test('house ghosts finish, without a miss, slower and slower', () => {
  for (let i = 0; i < 40; i++) {
    const g = houseGhosts(makeCourse(day(i)), day(i));
    assert.equal(g.length, HOUSE.length);
    for (const x of g) assert.equal(x.hits.length, TOTAL);
    assert.ok(g[0].time > 9 && g[0].time < 14, `fastest ${g[0].time}`);
    assert.ok(g[8].time > 23 && g[8].time < 34, `slowest ${g[8].time}`);
    for (let k = 1; k < 9; k++) assert.ok(g[k].time > g[k - 1].time - 0.5);
  }
});
test('a ghost replays the run it came from', () => {
  const c = makeCourse('c'); const run = simulate(c, 1.3, 5); const g = toGhost(run, 'ABC');
  for (let i = 1; i < TOTAL; i++) { const p = ghostAt(g, g.hits[i]); const l = at(c[i], g.hits[i]); assert.ok(Math.hypot(p.x - l.x, p.y - l.y) < c[i].r + 25, `lantern ${i}`); assert.equal(litAt(g, g.hits[i] + 1e-6), i + 1); }
  const back = unpack(pack(g));
  assert.deepEqual([...back.xy], [...g.xy]); assert.ok(Math.abs(back.time - g.time) < 0.001);
  assert.ok(JSON.stringify(pack(g)).length < 12000, 'small enough for local storage');
});
test('dare: pack/unpack round trip', () => {
  const c = makeCourse('2027-01-01');
  for (let i = 0; i < 40; i++) {
    const run = simulate(c, 1 + (i % 10) * 0.1, i);
    const g = toGhost(run, `P${i}`);
    const text = packDare(g, day(i));
    assert.equal(text.length, 63);
    const back = unpackDare(text);
    assert.ok(back);
    assert.equal(back.name, g.name);
    assert.equal(back.day, day(i));
    assert.equal(back.misses, g.misses);
    for (let j = 0; j < 27; j++) assert.ok(Math.abs(back.hits[j] - g.hits[j]) < 0.0025 + 1e-9);
  }
});
test('dare: invalid dare text gives null', () => {
  const g = { name: 'ABC', hits: Array(27).fill(0).map((_, i) => i * 1), misses: 0 };
  const text = packDare(g, '2027-01-01').split('');
  assert.strictEqual(unpackDare(null), null);
  assert.strictEqual(unpackDare(text.slice(0, 62).join('')), null);
  assert.strictEqual(unpackDare(text.map((c, i) => i === 0 ? '!' : c).join('')), null);

  // Comprehensive test for character validity
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  for (let i = 0; i < 63; i++) {
    for (const char of chars) {
      if (text[i] === char) continue;
      const t = [...text];
      t[i] = char;
      const res = unpackDare(t.join(''));
      assert.ok(res === null || (res.hits.length === 27), `failed at ${i} ${char}`);
    }
  }

  // Edge cases
  assert.strictEqual(unpackDare('A'.repeat(63)), null); // wrong version
  assert.strictEqual(unpackDare(packDare({ name: 'ABC', hits: Array(27).fill(0).map((_, i) => i * 0.1), misses: 0 }, '2027-01-01')), null); // total under 5s
  assert.strictEqual(unpackDare(''), null); // empty
  assert.strictEqual(unpackDare('123'), null); // number
  assert.strictEqual(unpackDare(undefined), null); // undefined

  const random = rng(1);
  for (let i = 0; i < 2000; i++) {
    const s = Array(63).fill(0).map(() => chars[Math.floor(random() * 64)]).join('');
    try { unpackDare(s); } catch { assert.fail('should not throw'); }
  }
});
test('dare: a rude name in a link written by hand comes out as YOU, a gap no hand can do is refused', () => {
  const even = { name: 'ABC', hits: Array.from({ length: 27 }, (_, i) => i), misses: 0 };
  // open the text, change bytes, repair the checksum: what a stranger with a script would do
  const forge = (change) => { const b = [...atob(packDare(even, '2027-01-01').replace(/-/g, '+').replace(/_/g, '/'))].map((c) => c.charCodeAt(0)); change(b); b[46] = b.slice(0, 46).reduce((n, v) => n + v, 0) % 256; return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''); };
  assert.equal(unpackDare(forge(() => {})).name, 'ABC');
  assert.equal(unpackDare(forge((b) => { b[3] = 65; b[4] = 83; b[5] = 83; })).name, 'YOU');
  assert.equal(unpackDare(forge((b) => { b[7] = 0; b[8] = (b[8] & 15) | (11 << 4); })), null); // 55 ms
  assert.equal(unpackDare(forge((b) => { b[0] = 2; })), null);
  assert.equal(unpackDare(123), null);
});
test('dare: the rebuilt ghost meets every lantern on time and never jumps', () => {
  let worst = 0; let jump = 0;
  for (let k = 0; k < 40; k++) {
    const c = makeCourse(day(k)); const dare = unpackDare(packDare(toGhost(simulate(c, 1 + (k % 14) / 10, k), 'ABC'), day(k))); const g = ghostOf(c, dare);
    assert.equal(g.hits.length, TOTAL); assert.equal(g.dare, true);
    for (let i = 0; i < TOTAL; i++) { const p = ghostAt(g, g.hits[i]); const l = at(c[i], g.hits[i]); worst = Math.max(worst, Math.hypot(p.x - l.x, p.y - l.y)); assert.equal(litAt(g, g.hits[i] + 0.001), i + 1); }
    for (let i = 2; i < g.xy.length; i += 2) jump = Math.max(jump, Math.hypot(g.xy[i] - g.xy[i - 2], g.xy[i + 1] - g.xy[i - 1]));
  }
  // a ghost is stored 40 times a second, so between two samples it can be a little off; the smallest lantern has a radius of 25
  assert.ok(worst < 4, `off by ${worst}`); assert.ok(jump < 160, `jump of ${jump}`);
});
test('the place in the race agrees with the final times', () => {
  const c = makeCourse('d'); const ghosts = houseGhosts(c, 'd'); const run = simulate(c, 1.37, 9);
  const place = placeAt(run.hits, ghosts, run.time);
  assert.equal(place, 1 + ghosts.filter((g) => g.time < run.time).length);
});
test('the queue keeps nine ghosts and ten best times, and survives a restart', () => {
  const c = makeCourse('e'); const house = houseGhosts(c, 'e'); const store = memory(); const q = new Queue(store, 'e', house);
  assert.equal(q.rivals().length, GHOSTS); assert.ok(q.rivals().every((g) => g.house));
  for (let i = 0; i < 25; i++) { q.add(toGhost(simulate(c, 1 + (i * 7 % 11) / 10, i), clean(`P${i}`))); assert.equal(q.rivals().length, GHOSTS); }
  assert.equal(q.ghosts.length, GHOSTS); assert.equal(q.board.length, BOARD); assert.equal(q.rivals()[0].name, 'P24');
  for (let i = 1; i < BOARD; i++) assert.ok(q.board[i].time >= q.board[i - 1].time);
  const again = new Queue(store, 'e', house); assert.deepEqual(again.board, q.board.map((b) => ({ ...b }))); assert.equal(again.ghosts[3].name, q.ghosts[3].name);
  assert.equal(new Queue(store, 'f', house).board.length, 0, 'a new day starts empty');
});
test('full or missing storage does not stop the game', () => {
  const c = makeCourse('g'); const bad = { getItem: () => '{broken', setItem: () => { throw new Error('full'); } };
  for (const s of [bad, null, undefined]) { const q = new Queue(s, 'g', houseGhosts(c, 'g')); assert.equal(q.add(toGhost(simulate(c, 1.2, 3), 'ABC')), 1); }
});
test('names are three clean letters', () => { assert.equal(clean('abhishek'), 'ABH'); assert.equal(clean('<b>'), 'B'); assert.equal(clean('ass'), 'YOU'); assert.equal(clean(''), 'YOU'); });
test('the profile rates a good run above a slow one, and always has a tip', () => {
  const c = makeCourse('h'); const good = profile(c, simulate(c, 1, 1)); const slow = profile(c, simulate(c, 2, 1));
  for (let k = 0; k < 3; k++) { assert.ok(good.verses[k].score > slow.verses[k].score + 20); assert.ok(good.verses[k].score <= 100 && slow.verses[k].score >= 0); }
  assert.ok(good.tip.length > 10 && slow.tip.length > 10);
});

test('flow: quick lanterns heat the flame, a slow one and a miss cool it', () => {
  const course = makeCourse('2027-01-12'); const flow = new Flow(course);
  const hits = [0]; let levels = 0;
  for (let i = 1; i < 14; i++) { hits.push(hits[i - 1] + 0.25); levels += flow.lit(i, hits); }
  assert.equal(flow.heat, 3); assert.equal(levels, 3);
  flow.miss(); assert.equal(flow.count, 6); assert.equal(flow.heat, 1);
  hits.push(hits[13] + 4); assert.ok(flow.lit(14, hits) <= 0); assert.equal(flow.count, 4);
});

test('duel: a ghost is ahead with more lanterns, or with the same number earlier', () => {
  const g = (hits) => ({ hits, time: hits[hits.length - 1] });
  assert.deepEqual(duel([0, 1], [g([0, 0.5, 0.9]), g([0, 1.2]), g([0, 0.8]), g([0])], 1.3), [1, -1, 1, -1]);
});

test('hold: settings button requires 1.2s press', () => {
  const h = new Hold();
  h.press(0);
  assert.ok(Math.abs(h.tick(0.6) - 0.5) < 1e-9);
  assert.ok(Math.abs(h.tick(1.1) - 1.1 / 1.2) < 1e-9);
  assert.equal(h.tick(1.2), 1);
  assert.equal(h.tick(1.3), 0);

  h.press(2);
  assert.ok(Math.abs(h.tick(2.6) - 0.5) < 1e-9);
  h.release();
  assert.equal(h.tick(2.7), 0);

  // leaving and coming back
  h.press(3);
  assert.ok(Math.abs(h.tick(3.6) - 0.5) < 1e-9);
  h.release();
  h.press(4);
  assert.ok(Math.abs(h.tick(4.6) - 0.5) < 1e-9);

  // second press() during a hold
  h.release();
  h.press(5);
  assert.ok(Math.abs(h.tick(5.6) - 0.5) < 1e-9);
  h.press(5.1);
  assert.ok(Math.abs(h.tick(5.6) - 0.5) < 1e-9); // shouldn't restart, elapsed should be 0.6
});
