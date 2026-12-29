// The laptop runs through the night, and somebody leaves the settings open. Needs `npm run build` first.
import { launch } from './browser.mjs';
import assert from 'node:assert/strict';
const b = await launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }); const errors = [];
await ctx.addInitScript(() => { const R = Date; let at = +new R('2027-01-13T23:58:00'); window.__date = (t) => { at = +new R(t); }; window.Date = class extends R { constructor(...a) { super(...(a.length ? a : [at])); } static now() { return at; } }; const real = performance.now.bind(performance); let add = 0; performance.now = () => real() + add; window.__later = (ms) => { add += ms; }; });
const open = async (q) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message)); await p.goto(`file://${process.cwd()}/dist/one/index.html?dev${q}`); await p.waitForSelector('html[data-ready]'); return p; };
const p = await open(''); const board = await open('&board=1'); await p.bringToFront();
const state = (q) => q.evaluate(() => { const g = window.game; return { day: g.day, played: g.queue.played, first: [g.course[4].x, g.course[4].y].map(Math.round).join() }; });
await p.evaluate(() => { const g = window.game; g.queue.add({ ...g.rivals[0], name: 'ABI' }); g.wall(); g.tell('queue'); }); await p.waitForTimeout(300); const evening = await state(p); assert.equal(evening.played, 1); assert.deepEqual(await state(board), evening);
for (const q of [p, board]) await q.evaluate(() => window.__date('2027-01-14T09:00:00')); await p.waitForTimeout(500); const morning = await state(p); assert.equal(morning.day, '2027-01-14'); assert.equal(morning.played, 0); assert.notEqual(morning.first, evening.first); assert.deepEqual(await state(board), morning); console.log('ok a new day, on both screens', evening.day, '->', morning.day);
await p.evaluate(() => { const g = window.game; g.served = performance.now() / 1000; document.getElementById('booth').showModal(); }); await p.waitForTimeout(200); assert.ok(await p.evaluate(() => document.getElementById('booth').open)); await p.evaluate(() => window.__later(61000)); await p.waitForTimeout(300); assert.equal(await p.evaluate(() => document.getElementById('booth').open), false); console.log('ok settings that were left open close');
assert.deepEqual(errors, []); await b.close();
