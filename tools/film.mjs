// The film for the contest: a visit at the booth from start to score, the second screen, and how Junie helped. node tools/film.mjs [fps] [w] [h] [out] [only this scene]
// Time belongs to this script: the page gets a clock, timers, animations and an audio context that only move when a frame is taken.
import { spawn, execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { serve, launch } from './browser.mjs';
import { makeCourse } from '../src/core/course.js';
import { simulate } from '../src/core/house.js';
import { toGhost, litAt, pack as packGhost } from '../src/core/run.js';
import { pack } from '../src/core/dare.js';
const [, , FPS = '60', W = 1920, H = 1080, out = 'publish/film.mp4', ONLY = ''] = process.argv; const fps = +FPS; const DAY = '2027-01-05'; const LEN = 130;
await mkdir('publish', { recursive: true });
const { server, port } = await serve('dist/one'); const b = await launch();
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
const silent = '/tmp/film-silent.mp4'; const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-preset', 'medium', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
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
    players.forEach((o) => g.queue.add(un(o))); g.attract(); g.rivals = g.queue.rivals(); window.film = { say(t, [from, to, text] = [9, 9, '']) { const k = Math.min(1, Math.max(0, (t - from) / 0.2)) * Math.min(1, Math.max(0, (to - t) / 0.2)); cap.firstChild.textContent = text; cap.style.opacity = k; cap.style.transform = `translateY(${(1 - k) * 14}px)`; } };
    const cv = document.getElementById('stage'); window.film.fire = (type, x, y) => { const s = g.scene; const r = cv.getBoundingClientRect(); cv.dispatchEvent(new PointerEvent(type, { clientX: r.left + (x * s.s + s.ox) / s.dpr, clientY: r.top + (y * s.s + s.oy) / s.dpr, pointerType: 'mouse', pointerId: 1, bubbles: true, isPrimary: true })); };
  }, { players });
  return p;
}
let sound = null; const at = () => frames / fps;
async function film(p, name, sec, { cap, run, from = 0, act, hum, feed } = {}) {
  marks.push([name, +at().toFixed(2)]); let k = 0; let hit = 0; const n = Math.round(sec * fps);
  await p.evaluate((t) => { window.__at = t; }, at());
  for (let f = 0; f < n; f++) {
    const t = f / fps; const todo = [];
    if (run) { const u = t - from; while (k + 2 < run.path.length && run.path[k] <= u) { todo.push(['pointermove', run.path[k + 1], run.path[k + 2]]); k += 3; } while (hit < run.hits.length && run.hits[hit] <= u) { const h = run.hits[hit]; let q = 0; while (q + 3 < run.path.length && run.path[q + 3] <= h) q += 3; todo.push(['pointerdown', run.path[q + 1], run.path[q + 2]]); hit++; } }
    await p.evaluate(({ dt, todo, t, cap }) => { for (const [e, x, y] of todo.slice(-6)) window.film.fire(e, x, y); window.film.say(t, cap); window.__tick(dt); }, { dt: 1 / fps, todo, t, cap });
    if (hum && f % Math.round(fps * 0.36) === 0) await p.evaluate(([i]) => { const s = window.game.sound; s.ghost(i % 27, Math.sin(i) * 0.5); if (i % 4 === 0) s.ghost((i + 9) % 27, -0.3); }, [Math.floor(f / Math.round(fps * 0.36))]);
    if (feed) await p.evaluate(({ t, r }) => { const g = window.game; let q = 0; while (q + 3 < r.path.length && r.path[q + 3] <= t) q += 3; const hits = r.hits.filter((h) => h <= t); const n = hits.length; const before = g.live?.hits.length ?? 0; g.live = { t, hits, cursor: { x: r.path[q + 1], y: r.path[q + 2] }, place: 1 + g.rivals.filter((o) => { const m = o.hits.filter((h) => h <= t).length; return m > n || (m === n && n && o.hits[n - 1] < hits[n - 1]); }).length, heat: Math.min(3, Math.floor(n / 6)), got: performance.now() / 1000 }; document.body.dataset.phase = 'race'; if (n > before) g.lit(hits); }, { t: t + (feed.from || 0), r: feed });
    if (act) for (const [when, js] of act) if (Math.abs(t - when) < 0.5 / fps) await p.evaluate(js);
    const jpg = await p.screenshot({ type: 'jpeg', quality: 95 }); if (!ff.stdin.write(jpg)) await new Promise((r) => { ff.stdin.once('drain', r); }); frames++;
  }
}
const pcm = async (p) => { const s = await p.evaluate(async () => { const buf = await window.__tape.startRendering(); const L = buf.getChannelData(0); const R = buf.getChannelData(1); const o = new Int16Array(L.length * 2); for (let i = 0; i < L.length; i++) { o[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; o[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; } const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }); const buf = Buffer.from(s, 'base64'); if (!sound) sound = new Int32Array(buf.length / 2); const a = new Int16Array(buf.buffer, buf.byteOffset, buf.length / 2); for (let i = 0; i < a.length; i++) sound[i] += a[i]; };


const want = (n) => !ONLY || ONLY.split(',').includes(n);
const me = simulate(course, 1.04, 4242); const lead = (g) => { let last = 0; let flips = 0; let was = false; for (let t = 0; t < me.time; t += 0.02) { const m = litAt(me, t); const n = litAt(g, t); const ahead = n > m || (n === m && n > 0 && g.hits[n - 1] < me.hits[m - 1]); if (ahead) last = t; if (ahead !== was) flips++; was = ahead; } return { last, flips }; };
const pool = Array.from({ length: 4000 }, (_, i) => toGhost(simulate(course, 0.98 + (i % 40) / 100, 100 + i), 'X')).map((g) => { const { last, flips } = lead(g); return { g, t: last, flips }; }).filter((o) => o.g.time > me.time);
const line = [1.6, 2.6, 3.6, 4.6, 5.7, 6.8, 8.0, 9.2, me.time - 0.35].map((w) => { pool.sort((a, b) => Math.abs(a.t - w) + a.flips * 0.12 - Math.abs(b.t - w) - b.flips * 0.12); return pool.shift(); });
const rivals = line.map((o, i) => packGhost({ ...o.g, name: names[i] }));
const click = (p, sel) => p.evaluate((s) => document.querySelector(s).click(), sel);
// ---- 1. a whole visit, as it happens
if (want('visit')) {
  const p = await open('', rivals); await p.evaluate(() => window.game.sound.unlock());
  await film(p, 'wait', 4.6, { cap: [0.5, 4.4, 'A booth game for the queue. No menu, no tutorial.'] });
  await film(p, 'run', me.time + 2.1, { run: me, cap: [0.6, 4.4, 'You race the last nine players, live, as ghosts.'] });
  await film(p, 'card', 5.2, { cap: [0.4, 5.0, 'Three skills and one tip, read from your own mouse path.'] });
  await p.evaluate(() => { window.game.ask(); }); await film(p, 'name', 2.6, { act: [[0.5, () => window.game.letter('A')], [0.9, () => window.game.letter('B')], [1.3, () => window.game.letter('I')]], cap: [0.2, 2.5, 'Three letters.'] });
  await p.evaluate(() => { window.game.save(); }); await film(p, 'bye', 6.4, { cap: [0.6, 5.8, 'Now you are a ghost. You haunt the next nine.'] });
  // ---- 2. the next player starts and walks away
  const g2 = simulate(course, 1.25, 77); const cut = { path: g2.path.slice(0, 3 * 150), hits: g2.hits.filter((h) => h < 3.4) };
  await film(p, 'next', 1.6, { cap: [0.2, 1.6, 'The next player meets ABI.'] }); await film(p, 'leaves', 4.2, { run: cut, cap: [0.2, 4.0, 'The next player meets ABI.'] });
  await p.evaluate(() => { window.game.alive -= 5.2; }); await film(p, 'empty', 3.4, { cap: [0.1, 3.3, 'Walked off? Seven seconds later the booth is ready again.'] }); await pcm(p); await p.close();
}
// ---- 3. a day at the booth
for (const [n, sec, text] of [[45, 4.2, 'Every player leaves 27 lanterns in the sky.'], [250, 4.6, 'By the evening it is a river of light.']]) if (want('sky')) {
  const p = await open('', crowd(n, 0)); await p.evaluate(() => { for (const id of ['title', 'start', 'wall']) document.getElementById(id).hidden = true; window.game.phase = 'bye'; window.game.sound.unlock(); window.game.scene.send('ABI'); window.game.sound.send(); }); await film(p, `sky ${n}`, sec, { cap: [0.2, sec - 0.2, text] }); await pcm(p); await p.close();
}
if (want('board')) { const p = await open('&board=1', crowd(38, 0)); await p.evaluate(() => { const g = window.game; g.wall(); }); await p.addStyleTag({ content: '#cap{right:29%!important}' }); await p.evaluate(() => window.game.sound.unlock()); await film(p, 'board', 7, { hum: true, feed: { path: me.path, hits: me.hits, from: 2.4 }, cap: [0.3, 6.8, 'The second screen, live. No Wi-Fi needed.'] }); await pcm(p); await p.close(); }
if (want('report')) { const p = await open('', crowd(38, 0)); await p.evaluate(() => { const g = window.game; let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 226; i++) { const m = 600 + Math.floor(((r() + r()) / 2) * 480); g.diary.rows.push(r() < 0.05 ? [m, 0, 0, 0, 0] : [m, 1040 + Math.floor(r() * r() * 1700), 30 + Math.floor(r() * 70), 25 + Math.floor(r() * 70), 20 + Math.floor(r() * 70)]); } g.report(); g.sound.unlock(); document.getElementById('booth').showModal(); document.activeElement.blur(); document.getElementById('booth').append(document.getElementById('cap')); }); await film(p, 'report', 5, { hum: true, cap: [0.3, 4.8, 'And in the evening the organisers know how it went.'] }); await pcm(p); await p.close(); }
// ---- 4. how it was made: pages of our own, in the look of the game
const sheet = async (name, sec, title, rows) => { const p = await open('', crowd(24, 5)); await p.evaluate(({ title, rows }) => { for (const id of ['title', 'start', 'wall']) document.getElementById(id).hidden = true; window.game.phase = 'bye'; window.game.attract = () => {}; window.game.sound.unlock(); const d = document.createElement('section'); d.id = 'sheet'; const h = document.createElement('h2'); h.textContent = title; d.append(h); for (const [a, b, at] of rows) { const r = document.createElement('div'); r.dataset.at = at; const x = document.createElement('b'); x.textContent = a; const y = document.createElement('span'); y.textContent = b; r.append(x, y); d.append(r); } document.body.append(d); const say = window.film.say; window.film.say = (t, c) => { say(t, c); d.querySelectorAll('div').forEach((r) => { const k = Math.min(1, Math.max(0, (t - r.dataset.at) / 0.35)); r.style.opacity = k; r.style.transform = `translateY(${(1 - k) * 18}px)`; }); }; }, { title, rows }); await p.addStyleTag({ content: '#sheet{position:fixed;left:7%;right:7%;top:11%;padding:38px 46px 34px;border-radius:26px;background:rgba(12,15,52,.94);font:600 25px/1.32 "Baloo 2",sans-serif;color:#eef0ff;z-index:8}#sheet h2{font:800 46px/1.1 "Baloo 2",sans-serif;color:#ffcf6b;margin:0 0 20px}#sheet div{display:grid;grid-template-columns:250px 1fr;gap:26px;padding:12px 0 9px;border-top:1px solid rgba(160,170,255,.22);opacity:0}#sheet b{color:#9fe8ff;font-weight:800}' }); await film(p, name, sec, { hum: true }); await pcm(p); await p.close(); };
if (want('junie')) {
  await sheet('junie', 17, 'Made with Junie, the JetBrains coding agent', [['The rules first', '.junie/guidelines.md: the core never reads a clock, every change has a test, a test is never made weaker to get it green.', 0.5], ['Task 1: the lock', 'Booth settings open only after a long press. Players stay out.', 4.0], ['Task 2: the dare', 'A whole run in a link of 63 characters. Our review found a loosened test. The second pass was right, and it told us where our own limit was wrong.', 6.8], ['Task 3: the evening', 'How many played, when, how well. The numbers for the organisers.', 10.6], ['Task 4: the review', 'Junie reads code it did not write, and asks what goes wrong at a fair.', 13]]);
  await sheet('midnight', 9.5, 'What that review found', [['The bug', 'The laptop runs through the night. The first player of the morning would have raced on yesterday’s course.', 0.4], ['The test', 'Two minutes to midnight, then nine in the morning, on both screens. It failed before the repair and passes now.', 3.6], ['The log', 'Every task, every mistake, ours included: docs/how-it-was-made.md', 6.6]]);
}
// ---- 5. the name
if (want('end')) { const p = await open('', crowd(20, 3)); await p.evaluate(() => { document.getElementById('line').textContent = 'One file, one laptop, no network. Open source.'; document.getElementById('start').hidden = true; document.getElementById('wall').hidden = true; window.game.sound.unlock(); window.game.sound.send(); window.game.scene.finale(1); }); await film(p, 'end', 4.2); await pcm(p); await p.close(); }
ff.stdin.end(); await new Promise((r) => { ff.on('close', r); }); await b.close(); server.close();
const stop = at(); sound ??= new Int32Array(48000 * 2 * LEN); const o = new Int16Array(sound.length); for (let i = 0; i < o.length; i++) o[i] = Math.max(-32768, Math.min(32767, sound[i])); await writeFile('/tmp/film.pcm', Buffer.from(o.buffer));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', silent, '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', '/tmp/film.pcm', '-af', `afade=t=out:st=${(stop - 0.8).toFixed(2)}:d=0.8,loudnorm=I=-15:TP=-1.5:LRA=11`, '-ar', '48000', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-t', String(stop), '-movflags', '+faststart', out]);
console.log(`${frames} frames, ${stop.toFixed(2)} s -> ${out}`, JSON.stringify(marks));
