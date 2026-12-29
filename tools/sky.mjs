// How the sky looks later in the day: pictures after 40 and 250 players, title and race.
import { serve, launch } from './browser.mjs';
const { server, port } = await serve('dist/web'); const b = await launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
for (const n of [40, 250]) {
  await p.goto(`http://127.0.0.1:${port}/index.html?dev=1&day=2027-01-13`); await p.waitForFunction(() => document.documentElement.dataset.ready === '1');
  const ms = await p.evaluate((k) => { game.queue.played = k; const t = performance.now(); game.scene.fill(k); game.wall(); return performance.now() - t; }, n);
  await p.waitForTimeout(900); await p.screenshot({ path: `/tmp/nine/sky${n}.jpg`, type: 'jpeg', quality: 88 });
  await p.evaluate(() => { const c = game.course[0]; game.press(c.x, c.y); }); await p.waitForTimeout(700); await p.screenshot({ path: `/tmp/nine/sky${n}r.jpg`, type: 'jpeg', quality: 88 }); console.log(n, 'players drawn in', Math.round(ms), 'ms');
}
await b.close(); server.close();
