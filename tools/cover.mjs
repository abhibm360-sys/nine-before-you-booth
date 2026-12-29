// Cover pictures in the sizes the shops ask for, drawn by the game itself. node tools/cover.mjs
import { mkdir } from 'node:fs/promises';
import { serve, launch } from './browser.mjs';
await mkdir('publish', { recursive: true }); const { server, port } = await serve('dist/home'); const b = await launch();
for (const [name, w, h, k] of [['cover', 1920, 1080, 1], ['cover-630x500', 1260, 1000, 1], ['cover-800x800', 1200, 1200, 1]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } }); await p.goto(`http://127.0.0.1:${port}/index.html?dev=1&day=2027-01-05`); await p.waitForFunction(() => document.documentElement.dataset.ready === '1'); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(({ w, h }) => {
    const g = window.game; g.frame = () => {}; const { scene } = g; for (const id of ['start', 'wall', 'gear', 'hud', 'line']) document.getElementById(id).hidden = true;
    const wide = w / h > 1.5; const S = wide ? 1 : w / h > 1.1 ? 1.12 : 1.02; scene.calm = true; scene.climb = 0.5; scene.mood = 1.75; scene.paint(); scene.fill(26); scene.s *= wide ? 1 : 1.35 * S; scene.ox = (scene.W - 1600 * scene.s) / 2; scene.oy = (scene.H - 900 * scene.s) / 2 + (wide ? 0 : h * 0.04);
    // nine ghosts in a line behind one flame, and the lanterns it has already lit
    const way = (u) => ({ x: 800 + (wide ? 560 : 350) * (u * 2 - 1), y: 610 - Math.sin(u * 3.3 + 0.2) * 120 + u * -40 }); const c = scene.x;
    const lit = [[0.06, -165, 46], [0.24, -120, 38], [0.42, 135, 44], [0.6, 150, 34], [0.02, 120, 36], [0.79, 140, 42]].map(([u, d, r]) => { const q = way(u); return { x: q.x, y: q.y + d, r }; });
    const state = { course: g.course, t: 0, phase: 'done', hits: [], ghosts: [], cursor: null, now: 3.1, heat: 0, players: 26 }; scene.draw(state, 0); scene.mood = 1.75; scene.draw(state, 0);
    lit.forEach((l) => { scene.shine(l.x, l.y, l.r * 3, 0.8); scene.at(scene.lamp(l.r, 'lit'), l.x, l.y); });
    for (let i = 8; i >= 0; i--) { const q = way(0.02 + 0.092 * (8 - i)); let now = 3.1 + i * 0.4; while ((now * 0.7 + i * 1.7) % 4 < 0.2) now += 0.3; scene.ghost(q.x, q.y + (i % 2 ? 12 : -12), i, '', 0.96, now, 0.35, wide ? 1.75 : 1.6); }
    const end = way(0.93); scene.shine(end.x, end.y, 210, 0.95); c.save(); const s0 = scene.s; scene.s = s0 * 3; scene.ox -= end.x * s0 * 2; scene.oy -= end.y * s0 * 2; scene.flame({ x: end.x, y: end.y }, 3.1, 0, 1); c.restore();
    const t = document.getElementById('title'); t.style.cssText = `top:${wide ? 9 : 8}%;transition:none`; t.querySelector('h1').style.fontSize = wide ? '11.5vw' : '15.4vw'; if (!wide) { t.querySelector('h1').innerHTML = 'Nine<br>Before You'; t.querySelector('h1').style.lineHeight = '.95'; }
  }, { w, h });
  await p.waitForTimeout(200); await p.screenshot({ path: `publish/${name}.png` }); await p.screenshot({ path: `publish/${name}.jpg`, type: 'jpeg', quality: 90 }); await p.close();
}
await b.close(); server.close();
