// A real mouse plays the game: title, race, result, name, ghost. Pictures go to /tmp/nine.
import { serve, launch } from './browser.mjs';
import { mkdir } from 'node:fs/promises';
import { makeCourse, at } from '../src/core/course.js';
await mkdir('/tmp/nine', { recursive: true });
const { server, port } = await serve('dist/web'); const b = await launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
const p = await ctx.newPage(); const errors = []; p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const day = '2027-01-13'; await p.goto(`http://127.0.0.1:${port}/index.html?dev=1&day=${day}`); await p.waitForFunction(() => document.documentElement.dataset.ready === '1');
const bd = await ctx.newPage(); await bd.goto(`http://127.0.0.1:${port}/index.html?dev=1&board=1&day=${day}`); await p.bringToFront(); await p.waitForTimeout(2500);
const shot = (n) => p.screenshot({ path: `/tmp/nine/${n}.jpg`, type: 'jpeg', quality: 88 }); await shot('1-title');
const c = makeCourse(day); const s = 1280 / 1600; const go = async (x, y, steps = 5) => p.mouse.move(x * s, y * s, { steps });
await go(c[0].x, c[0].y); await p.mouse.down(); await p.mouse.up();
for (let i = 1; i < 27; i++) {
  const t = await p.evaluate(() => performance.now() / 1000 - game.run.start); let q = at(c[i], t + 0.16); await go(q.x, q.y, 6);
  for (let k = 0; k < 6; k++) { const u = await p.evaluate(() => performance.now() / 1000 - game.run.start); q = at(c[i], u + 0.03); await go(q.x, q.y, 1); await p.waitForTimeout(40); }
  await p.mouse.down(); await p.mouse.up();
  if (i === 5) await shot('2-flick'); if (i === 13) await shot('3-precision'); if (i === 21) { await shot('4-tracking'); await bd.screenshot({ path: '/tmp/nine/8-board.jpg', type: 'jpeg', quality: 88 }); }
  if ((await p.evaluate(() => game.run.next)) !== i + 1) { await p.waitForTimeout(340); i--; }
}
await p.waitForTimeout(500); await shot('5-end'); await p.waitForTimeout(1500); await shot('6-result'); await p.click('#finish'); await p.waitForTimeout(400); await p.click('#keys button:nth-child(1)'); await p.click('#keys button:nth-child(2)'); await shot('7-name'); await p.click('#save'); await p.waitForTimeout(900); await shot('9-ghost');
await p.waitForTimeout(6500); await shot('10-next'); console.log(await p.evaluate(() => JSON.stringify({ phase: game.phase, board: game.queue.board, ghosts: game.rivals.map((g) => g.name) }))); console.log('errors', errors.length, errors.slice(0, 5)); await b.close(); server.close();
