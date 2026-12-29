import test from 'node:test';
import assert from 'node:assert/strict';
import { row, good, evening, lines, table, Diary } from '../src/core/evening.js';
import { profile } from '../src/core/profile.js';
import { makeCourse } from '../src/core/course.js';
import { simulate } from '../src/core/house.js';

const at = (h, m = 0) => h * 60 + m; const v = (minute, seconds = 12, f = 50, p = 50, t = 50) => [minute, Math.round(seconds * 100), f, p, t]; const gone = (minute) => [minute, 0, 0, 0, 0];
const DAY = [v(at(14), 10, 90, 80, 70), v(at(12, 5), 20, 40, 30, 21), gone(at(15, 40)), v(at(14, 59), 15.5, 60, 60, 60), v(at(10, 30), 12.25, 71, 50, 50), gone(at(9, 58)), v(at(14, 20), 11, 80, 81, 82), v(at(15, 10), 30, 10, 20, 30)];

test('a small day, worked out by hand', () => {
  assert.deepEqual(evening(DAY), { players: 6, left: 2, first: '09:58', last: '15:40', best: 10, middle: 13.88, skills: { flick: 59, precision: 54, tracking: 52 }, hours: [{ hour: 10, players: 1 }, { hour: 11, players: 0 }, { hour: 12, players: 1 }, { hour: 13, players: 0 }, { hour: 14, players: 3 }, { hour: 15, players: 1 }], busiest: { hour: 14, players: 3 }, rate: 3 });
});
test('the middle of an odd and an even number of times', () => { assert.equal(evening([10, 30, 11].map((s) => v(600, s))).middle, 11); assert.equal(evening([10, 30, 11, 12].map((s) => v(600, s))).middle, 11.5); });
test('a visit sixty minutes later is no longer in the same hour', () => { assert.equal(evening([v(600), v(630), v(659)]).rate, 3); assert.equal(evening([v(600), v(630), v(660)]).rate, 2); });
test('two hours as busy as each other: the earlier one', () => assert.deepEqual(evening([v(at(13)), v(at(11)), v(at(13, 5)), v(at(11, 9))]).busiest, { hour: 11, players: 2 }));
test('a day without visitors, and one on which everybody walked away', () => {
  const none = { players: 0, left: 0, first: null, last: null, best: null, middle: null, skills: { flick: 0, precision: 0, tracking: 0 }, hours: [], busiest: null, rate: 0 }; assert.deepEqual(evening([]), none); assert.deepEqual(evening([gone(600), gone(660)]), { ...none, left: 2, first: '10:00', last: '11:00' });
  assert.deepEqual(lines(evening([])), ['Nobody has played yet.']); assert.deepEqual(lines(evening([gone(600)])), ['Nobody has finished a run yet.', '1 visitor walked away in the middle of a run.']);
});
test('the sentences', () => {
  assert.deepEqual(lines(evening([v(604, 10.4)])), ['1 visitor played at 10:04.', 'Fastest 10.40 seconds, middle 10.40 seconds.', 'Average skills: flick 50, precision 50, tracking 50.']);
  assert.deepEqual(lines(evening(DAY)), ['6 visitors played between 09:58 and 15:40.', 'Fastest 10.00 seconds, middle 13.88 seconds.', 'Average skills: flick 59, precision 54, tracking 52.', '2 visitors walked away in the middle of a run.']);
  assert.equal(lines(evening(Array.from({ length: 12 }, (_, i) => v(at(9, 40) + i * 4))))[1], 'Busiest hour: 10:00 to 11:00 with 7 visitors. At the peak 12 in sixty minutes.');
});
test('the file for the organisers has five columns in every line', () => { const text = table([v(at(14, 7), 11.5, 90, 100, 100), gone(at(14, 9))]); assert.equal(text, 'time,seconds,flick,precision,tracking\n14:07,11.50,90,100,100\n14:09,,,,\n'); for (const l of text.trim().split('\n')) assert.equal(l.split(',').length, 5); });
test('a row from a real run', () => { const course = makeCourse('2027-01-13'); const run = simulate(course, 1.2, 5); const p = profile(course, run); const r = row(new Date(2027, 0, 13, 9, 5), { time: run.time, verses: p.verses }); assert.ok(good(r)); assert.deepEqual(r, [545, Math.round(run.time * 100), ...p.verses.map((q) => q.score)]); assert.deepEqual(row(new Date(2027, 0, 13, 23, 59), null), [1439, 0, 0, 0, 0]); });
test('damaged rows', () => { for (const r of [null, undefined, 5, 'x', {}, [], [1, 2, 3, 4], [1, 2, 3, 4, 5, 6], ['1', 2, 3, 4, 5], [1.5, 2, 3, 4, 5], [-1, 2, 3, 4, 5], [1440, 2, 3, 4, 5], [1, Infinity, 3, 4, 5], [1, NaN, 3, 4, 5], [1, 2, 101, 4, 5], [1, 2, 3, null, 5]]) assert.equal(good(r), false, JSON.stringify(r)); assert.ok(good([0, 0, 0, 0, 0])); assert.ok(good([1439, 2800, 100, 100, 100])); });
test('nothing is changed by looking at it, and a long day is quick', () => { const rows = Array.from({ length: 3000 }, (_, i) => v((i * 7) % 1440, 10 + (i % 90) / 7)); const before = structuredClone(rows); const t = performance.now(); lines(evening(rows)); table(rows); assert.ok(performance.now() - t < 50); assert.deepEqual(rows, before); });
test('the diary survives a restart, a damaged record and a full storage', () => {
  const store = { text: null, getItem() { return this.text; }, setItem(_, t) { this.text = t; } }; const d = new Diary(store, '2027-01-13'); d.add(v(600)); d.add(gone(601)); assert.deepEqual(new Diary(store, '2027-01-13').rows, d.rows); assert.deepEqual(new Diary(store, '2027-01-14').rows, []);
  store.text = '{"day":"2027-01-13","rows":[[600,1200,50,50,50],[1],"x"]}'; assert.equal(new Diary(store, '2027-01-13').rows.length, 1); store.text = '{{'; assert.equal(new Diary(store, '2027-01-13').rows.length, 0); const no = () => { throw new Error('no'); }; const e = new Diary({ getItem: no, setItem: no }, 'x'); e.add(v(1)); assert.equal(e.rows.length, 1); assert.equal(new Diary(null, 'x').rows.length, 0);
});
