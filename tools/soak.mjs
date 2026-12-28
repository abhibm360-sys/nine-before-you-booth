// Booth test: hundreds of players one after another on a fast clock. Watches memory, storage, errors and the reset.
import { serve, launch } from './browser.mjs';
const players = Number(process.argv[2] || 500);
const { server, port } = await serve('dist/web'); const b = await launch(['--js-flags=--expose-gc', '--enable-precise-memory-info']); const p = await (await b.newContext({ viewport: { width: 320, height: 180 } })).newPage();
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
await p.addInitScript(() => { let t = 1000; window.__tick = (ms) => { t += ms; }; performance.now = () => t; const q = []; window.requestAnimationFrame = (f) => q.push(f); window.__frame = (ms) => { t += ms; for (const f of q.splice(0)) f(t); }; window.setTimeout = ((o) => (f, ms) => (ms >= 1000 ? (window.__later = window.__later || []).push([t + ms, f]) : o(f, ms)))(window.setTimeout); window.__run = () => { const d = (window.__later || []).filter((l) => l[0] <= t); window.__later = (window.__later || []).filter((l) => l[0] > t); d.forEach((l) => l[1]()); }; });
await p.goto(`http://127.0.0.1:${port}/index.html?dev=1&day=2027-01-13`);
const out = await p.evaluate(async (players) => {
  const heap = () => { window.gc?.(); return performance.memory.usedJSHeapSize / 1048576; };
  const at = (l, t) => (l.sway ? { x: l.x + l.sway.dx * Math.sin((t / l.sway.period + l.sway.phase) * Math.PI * 2), y: l.y + l.sway.dy * Math.sin((t / l.sway.period + l.sway.phase) * Math.PI * 2) } : l);
  const EVERY = Math.max(10, Math.round(players / 6)); let lap = Date.now(); const start = heap(); const marks = []; let frames = 0; let walkedOff = 0; const w0 = Date.now(); let slowest = 0;
  const step = (n, ms = 1000 / 60) => { for (let i = 0; i < n; i++) { const a = Date.now(); __frame(ms); __run(); frames++; slowest = Math.max(slowest, Date.now() - a); } };
  for (let k = 0; k < players; k++) {
    if (game.phase !== 'attract') throw new Error(`player ${k} found the booth in phase ${game.phase}`);
    const c = game.course; const quit = k % 17 === 5 ? 4 + (k % 20) : 99; // some people walk away in the middle
    game.press(c[0].x, c[0].y); const pace = 6 + (k * 7) % 13;
    for (let i = 1; i < 27 && i < quit; i++) { const from = game.cursor || c[0]; for (let f = 0; f < pace; f++) { step(1, 1000 / 30); const t = performance.now() / 1000 - game.run.start; const q = at(c[i], t); const u = (f + 1) / pace; game.cursor = { x: from.x + (q.x - from.x) * u, y: from.y + (q.y - from.y) * u }; game.run.move(game.cursor.x, game.cursor.y, performance.now() / 1000); } if (k % 5 === 0 && i % 9 === 4) { game.press(5, 5); step(20); } const t = performance.now() / 1000 - game.run.start; const q = at(c[i], t); game.press(q.x, q.y); }
    if (quit < 27) { walkedOff++; step(18, 500); continue; }
    step(90); if (k % 3 === 0) { document.getElementById('finish').click(); for (const l of 'ANN') game.letter(l); game.save(); step(14, 500); } else step(68, 500);
    await new Promise((r) => setTimeout(r, 0)); // let the browser breathe, as between two real players
    if (k % EVERY === EVERY - 1) { marks.push([+heap().toFixed(1), Date.now() - lap]); lap = Date.now(); }
  }
  return { players, walkedOff, saved: game.queue.played, frames, boothHours: +(performance.now() / 3600000).toFixed(1), msPerFrame: +((Date.now() - w0) / frames).toFixed(2), slowestFrameMs: slowest, heapStart: +start.toFixed(1), heapMBandMs: marks, storageKB: Math.round(localStorage.getItem('nine-before-you/1').length / 1024), board: game.queue.board.length, ghosts: game.rivals.length, sparks: game.scene.sparks.length, phase: game.phase };
}, players);
console.log(JSON.stringify(out)); console.log('errors', errors.length, errors.slice(0, 3)); await b.close(); server.close();
