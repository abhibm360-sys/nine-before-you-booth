import test from 'node:test';
import assert from 'node:assert';
import { row, good, evening, lines, table } from '../src/core/evening.js';

test('evening functionality', () => {
  const day = [
    row(new Date(2026, 0, 1, 14, 0), { time: 10.0, verses: [{score: 50}, {score: 50}, {score: 50}] }),
    row(new Date(2026, 0, 1, 13, 0), { time: 20.0, verses: [{score: 60}, {score: 60}, {score: 60}] }),
    row(new Date(2026, 0, 1, 15, 0), null),
    row(new Date(2026, 0, 1, 12, 0), { time: 15.0, verses: [{score: 70}, {score: 70}, {score: 70}] }),
    row(new Date(2026, 0, 1, 14, 30), { time: 12.0, verses: [{score: 80}, {score: 80}, {score: 80}] }),
    row(new Date(2026, 0, 1, 11, 0), null),
    row(new Date(2026, 0, 1, 14, 15), { time: 11.0, verses: [{score: 90}, {score: 90}, {score: 90}] }),
  ];

  const e = evening(day);
  assert.strictEqual(e.players, 5);
  assert.strictEqual(e.left, 2);
  assert.strictEqual(e.first, '11:00');
  assert.strictEqual(e.last, '15:00');
  assert.strictEqual(e.best, 10.0);
  assert.strictEqual(e.middle, 12.0); // times: [10, 11, 12, 15, 20]. Middle is 12.
  assert.deepStrictEqual(e.skills, { flick: 70, precision: 70, tracking: 70 });

  // Median of even count
  const evenRows = [
    [0, 1000, 0, 0, 0],
    [0, 2000, 0, 0, 0],
    [0, 3000, 0, 0, 0],
    [0, 4000, 0, 0, 0],
  ];
  assert.strictEqual(evening(evenRows).middle, 25.0); // (20+30)/2 = 25

  // Hour without players
  const hoursRows = [
    [60, 1000, 0, 0, 0],
    [180, 1000, 0, 0, 0],
  ];
  assert.strictEqual(evening(hoursRows).hours.length, 3); // 1:00, 2:00, 3:00

  // Busiest hour tie
  const busiestRows = [
    [60, 1000, 0, 0, 0],
    [60, 2000, 0, 0, 0],
    [120, 3000, 0, 0, 0],
    [120, 4000, 0, 0, 0],
  ];
  assert.strictEqual(evening(busiestRows).busiest.hour, 1);

  // No rows
  assert.strictEqual(evening([]).players, 0);

  // Only walked away
  const walkedAwayRows = [
    [60, 0, 0, 0, 0],
    [120, 0, 0, 0, 0],
  ];
  assert.strictEqual(evening(walkedAwayRows).players, 0);
  assert.strictEqual(evening(walkedAwayRows).left, 2);

  // One visitor
  const oneVisitor = [
    [60, 1000, 50, 50, 50],
  ];
  const e1 = evening(oneVisitor);
  assert.strictEqual(e1.players, 1);
  assert.strictEqual(lines(e1)[0], '1 visitor played at 01:00.');

  // lines() sentences
  assert.strictEqual(lines(evening([]))[0], 'Nobody has played yet.');
  assert.strictEqual(lines(evening([[60, 0, 0, 0, 0]]))[0], 'Nobody has finished a run yet.');

  // CSV
  const tableRows = [
    [840, 1150, 90, 100, 100],
    [849, 0, 0, 0, 0]
  ];
  const expectedTable = 'time,seconds,flick,precision,tracking\n14:00,11.50,90,100,100\n14:09,,,,,\n';
  assert.strictEqual(table(tableRows), expectedTable);

  // Good()
  const malformed = [
    null,
    undefined,
    [],
    [1, 2, 3, 4],
    [1, 2, 3, 4, 5, 6],
    ['0', 100, 50, 50, 50],
    [0, 1.5, 50, 50, 50],
    [0, 100, 101, 50, 50],
    [1440, 100, 50, 50, 50],
    [-1, 100, 50, 50, 50]
  ];
  for (const m of malformed) {
    assert.strictEqual(good(m), false);
  }
  assert.strictEqual(good([0, 100, 50, 50, 50]), true);

  // 3000 rows
  const manyRows = [];
  for(let i=0; i<3000; i++) manyRows.push([i%1440, 1000, 50, 50, 50]);
  const start = Date.now();
  evening(manyRows);
  const end = Date.now();
  assert.ok(end - start < 50, `Too slow: ${end - start}ms`);

  // Arguments unchanged
  const dayCopy = [...day];
  evening(day);
  assert.deepStrictEqual(day, dayCopy);
});
