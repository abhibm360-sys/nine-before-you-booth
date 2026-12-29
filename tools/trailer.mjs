// The trailer: the real game, frame by frame, with its own sound. node tools/trailer.mjs [fps] [w] [h] [out]
// Time belongs to this script: the page gets a clock, timers, animations and an audio context that only move when a frame is taken.
import { spawn, execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { serve, launch } from './browser.mjs';
import { makeCourse } from '../src/core/course.js';
import { simulate } from '../src/core/house.js';
import { toGhost, litAt, pack as packGhost } from '../src/core/run.js';
import { pack } from '../src/core/dare.js';
const [, , FPS = '60', W = 1920, H = 1080, out = 'publish/trailer.mp4'] = process.argv; const fps = +FPS; const DAY = '2027-01-05'; const LEN = 40;
await mkdir('publish', { recursive: true });
const { server, port } = await serve('dist/home'); const b = await launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: +W / 1280 });
await ctx.addInitScript((len) => {
  let vt = 0; const frames = []; let timers = []; let id = 1; const born = new Map();
  performance.now = () => vt * 1000; window.requestAnimationFrame = (f) => frames.push(f);
  window.setTimeout = (f, ms = 0) => { timers.push([vt + ms / 1000, f, id]); return id++; }; window.clearTimeout = (k) => { timers = timers.filter((t) => t[2] !== k); };
  let seed = 7; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const tape = new OfflineAudioContext(2, 48000 * len, 48000); Object.defineProperty(tape, 'currentTime', { get: () => window.__at }); Object.defineProperty(tape, 'state', { get: () => 'running' }); tape.resume = async () => {};
  window.AudioContext = function () { return tape; }; window.__at = 0; window.__tape = tape;
  window.__tick = (dt) => {
    vt += dt; window.__at += dt; const due = timers.filter((t) => t[0] <= vt); timers = timers.filter((t) => t[0] > vt); due.forEach((t) => t[1]()); frames.splice(0).forEach((f) => f(vt * 1000));
    for (const a of document.getAnimations()) { if (!born.has(a)) { born.set(a, vt); a.pause(); } const end = a.effect.getComputedTiming().endTime; const t = (vt - born.get(a)) * 1000; if (t >= end) a.finish(); else a.currentTime = t; }
  };
}, LEN);
const css = `#gear{display:none!important}*{cursor:none!important}#cap{position:fixed;left:0;right:0;bottom:3.6%;text-align:center;pointer-events:none;z-index:9;opacity:0}#cap span{display:inline-block;font:800 40px/1.1 "Baloo 2",sans-serif;color:#ffcf6b;padding:11px 30px 9px;border-radius:99px;background:rgba(12,15,52,.82)}`;
const silent = '/tmp/nine-silent.mp4'; const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-preset', 'medium', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
const course = makeCourse(DAY); let frames = 0; const marks = [];
const names = ['ABI', 'ZOE', 'KAI', 'MIA', 'RAJ', 'LEO', 'UMA', 'IVY', 'TOM', 'ANA', 'SAM', 'NIA', 'BEN', 'PIA', 'OZZ', 'EVA'];
const crowd = (n, from, paces) => Array.from({ length: n }, (_, i) => packGhost(toGhost(simulate(course, paces ? paces[i] : 1.3 + ((i * 37) % 90) / 100, 900 + from + i), names[(from + i) % names.length])));
async function open(hash = '', players = []) {
  const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(`http://127.0.0.1:${port}/index.html?dev=1&day=${DAY}${hash}`); await p.waitForFunction(() => document.documentElement.dataset.ready === '1'); await p.evaluate(() => document.fonts.ready);
  await p.addStyleTag({ content: css });
  await p.evaluate(({ players }) => {
    const cap = document.createElement('div'); cap.id = 'cap'; cap.append(document.createElement('span')); document.body.append(cap); const g = window.game; g.queue.store = null; g.queue.clear(); document.getElementById('fastest').textContent = "Today's fastest";
    const un = (o) => { const s = atob(o.xy); const q = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) q[i] = s.charCodeAt(i); return { ...o, xy: new Int16Array(q.buffer) }; };
    players.forEach((o) => g.queue.add(un(o))); g.attract(); window.film = { say(t, [from, to, text] = [9, 9, '']) { const k = Math.min(1, Math.max(0, (t - from) / 0.2)) * Math.min(1, Math.max(0, (to - t) / 0.2)); cap.firstChild.textContent = text; cap.style.opacity = k; cap.style.transform = `translateY(${(1 - k) * 14}px)`; } };
    const cv = document.getElementById('stage'); window.film.fire = (type, x, y) => { const s = g.scene; const r = cv.getBoundingClientRect(); cv.dispatchEvent(new PointerEvent(type, { clientX: r.left + (x * s.s + s.ox) / s.dpr, clientY: r.top + (y * s.s + s.oy) / s.dpr, pointerType: 'mouse', pointerId: 1, bubbles: true, isPrimary: true })); };
  }, { players });
  return p;
}
let sound = null; const at = () => frames / fps;
async function film(p, name, sec, { cap, run, from = 0, act } = {}) {
  marks.push([name, +at().toFixed(2)]); let k = 0; let hit = 0; const n = Math.round(sec * fps);
  await p.evaluate((t) => { window.__at = t; }, at());
  for (let f = 0; f < n; f++) {
    const t = f / fps; const todo = [];
    if (run) { const u = t - from; while (k + 2 < run.path.length && run.path[k] <= u) { todo.push(['pointermove', run.path[k + 1], run.path[k + 2]]); k += 3; } while (hit < run.hits.length && run.hits[hit] <= u) { const h = run.hits[hit]; let q = 0; while (q + 3 < run.path.length && run.path[q + 3] <= h) q += 3; todo.push(['pointerdown', run.path[q + 1], run.path[q + 2]]); hit++; } }
    await p.evaluate(({ dt, todo, t, cap }) => { for (const [e, x, y] of todo.slice(-6)) window.film.fire(e, x, y); window.film.say(t, cap); window.__tick(dt); }, { dt: 1 / fps, todo, t, cap });
    if (act) for (const [when, js] of act) if (Math.abs(t - when) < 0.5 / fps) await p.evaluate(js);
    const jpg = await p.screenshot({ type: 'jpeg', quality: 95 }); if (!ff.stdin.write(jpg)) await new Promise((r) => { ff.stdin.once('drain', r); }); frames++;
  }
}
const pcm = async (p) => { const s = await p.evaluate(async () => { const buf = await window.__tape.startRendering(); const L = buf.getChannelData(0); const R = buf.getChannelData(1); const o = new Int16Array(L.length * 2); for (let i = 0; i < L.length; i++) { o[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; o[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; } const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }); const buf = Buffer.from(s, 'base64'); if (!sound) sound = new Int32Array(buf.length / 2); const a = new Int16Array(buf.buffer, buf.byteOffset, buf.length / 2); for (let i = 0; i < a.length; i++) sound[i] += a[i]; };

// A race worth watching: from many simulated ghosts take nine that start better than the player and are caught one after the other.
const me = simulate(course, 1.04, 4242); const lead = (g) => { let last = 0; let flips = 0; let was = false; for (let t = 0; t < me.time; t += 0.02) { const m = litAt(me, t); const n = litAt(g, t); const ahead = n > m || (n === m && n > 0 && g.hits[n - 1] < me.hits[m - 1]); if (ahead) last = t; if (ahead !== was) flips++; was = ahead; } return { last, flips }; };
const pool = Array.from({ length: 4000 }, (_, i) => toGhost(simulate(course, 0.98 + (i % 40) / 100, 100 + i), 'X')).map((g) => { const { last, flips } = lead(g); return { g, t: last, flips }; }).filter((o) => o.g.time > me.time);
const line = [1.6, 2.6, 3.6, 4.6, 5.7, 6.8, 8.0, 9.2, me.time - 0.35].map((want) => { pool.sort((a, b) => Math.abs(a.t - want) + a.flips * 0.12 - Math.abs(b.t - want) - b.flips * 0.12); return pool.shift(); }); console.log('my run', me.time.toFixed(2), 'caught at', line.map((o) => o.t.toFixed(1)).join(' '), 'flips', line.map((o) => o.flips).join(' '), 'times', line.map((o) => o.g.time.toFixed(2)).join(' '));
const rivals = line.map((o, i) => packGhost({ ...o.g, name: names[i] }));
{ // 1 to 4: the title, a whole run, the photo finish, the card
  const p = await open('', rivals);
  await p.evaluate(() => window.game.sound.unlock());
  await film(p, 'title', 2.4);
  await film(p, 'run', me.time + 2.1, { run: me, cap: [0.5, 3.2, 'Race nine ghosts. Light 27 lanterns first.'] });
  await film(p, 'card', 1.7, {});
  await pcm(p); await p.close();
}
{ // 5: the sky keeps everybody's lanterns
  const p = await open('', crowd(38, 0)); await p.evaluate(() => { for (const id of ['title', 'start', 'wall']) document.getElementById(id).hidden = true; window.game.phase = 'bye'; window.game.sound.unlock(); window.game.scene.send('ABI'); window.game.sound.send(); });
  await film(p, 'sky', 4.2, { cap: [0.3, 4.0, 'Your lantern joins the sky. You join the ghosts.'] }); await pcm(p); await p.close();
}
{ // 6: a link carries the whole run
  const p = await open(`#dare=${pack(toGhost(me, 'ABI'), DAY)}`); await film(p, 'dare', 3.6, { cap: [0.2, 3.4, 'One link carries your ghost to a friend.'] }); await p.close();
}
{ // 7: the name
  const p = await open('', crowd(20, 3)); await p.evaluate(() => { document.getElementById('line').textContent = 'Play free in your browser'; document.getElementById('start').hidden = true; document.getElementById('wall').hidden = true; window.game.sound.unlock(); window.game.sound.send(); window.game.scene.finale(1); }); await film(p, 'name', 3.2); await pcm(p); await p.close();
}
ff.stdin.end(); await new Promise((r) => { ff.on('close', r); }); await b.close(); server.close();
const stop = at(); const o = new Int16Array(sound.length); for (let i = 0; i < o.length; i++) o[i] = Math.max(-32768, Math.min(32767, sound[i])); await writeFile('/tmp/nine.pcm', Buffer.from(o.buffer));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', silent, '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', '/tmp/nine.pcm', '-af', `afade=t=out:st=${(stop - 0.8).toFixed(2)}:d=0.8,loudnorm=I=-15:TP=-1.5:LRA=11`, '-ar', '48000', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-t', String(stop), '-movflags', '+faststart', out]);
console.log(`${frames} frames, ${stop.toFixed(2)} s -> ${out}`, JSON.stringify(marks));
