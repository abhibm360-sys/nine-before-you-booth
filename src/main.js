// The booth loop: ghosts race by themselves, a click on the first lantern starts a run,
// the result, the name, and the next player. Nobody has to press "new game".
// At home (data-edition="home") the queue is you: every run becomes one of the nine, and a run fits into a link to dare a friend.
import { makeCourse, TOTAL, PER_VERSE, VERSES, at } from './core/course.js';
import { Run, toGhost, placeAt, litAt, PUFF } from './core/run.js';
import { Flow, duel } from './core/flow.js';
import { Hold } from './core/hold.js';
import { houseGhosts } from './core/house.js';
import { profile } from './core/profile.js';
import { Queue, clean } from './core/queue.js';
import { Diary, row, evening, lines, table } from './core/evening.js';
import { pack, unpack, ghostOf } from './core/dare.js';
import { Scene } from './view/scene.js';
import { Sound } from './view/audio.js';

const $ = (id) => document.getElementById(id);
const say = (id, text) => { const e = $(id); if (e.textContent !== text) e.textContent = text; };
const params = new URLSearchParams(location.search);
const isBoard = params.has('board');
const atHome = !isBoard && (document.documentElement.dataset.edition === 'home' || params.has('home'));
// inside another site's frame the address is that site's, so a dare always leads to the game's own page
const own = () => (window.top === window ? location.href : document.querySelector('meta[property="og:url"]')?.content || location.href);
const dared = () => (atHome ? unpack(new URLSearchParams(location.hash.slice(1)).get('dare') || '') : null);
const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
const today = () => { const d = new Date(); return params.get('day') || `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const storage = (() => { try { const s = window.localStorage; s.setItem('nine-test', '1'); s.removeItem('nine-test'); return s; } catch { return null; } })();
const wire = (() => { try { return new BroadcastChannel('nine-before-you'); } catch { return null; } })();
const seconds = () => performance.now() / 1000;
const recall = (k) => { try { return storage?.getItem(`nine-before-you/${k}`); } catch { return null; } };
const remember = (k, v) => { try { storage?.setItem(`nine-before-you/${k}`, v); } catch { /* full: the game goes on */ } };

const IDLE = { race: 7, card: 25, name: 20, bye: 6, booth: 60 }; // seconds without a sign of life before the booth resets itself

class Game {
  constructor() {
    this.scene = new Scene($('stage')); this.sound = new Sound();
    this.tries = 2; this.phase = 'attract'; this.cursor = null; this.touch = 0; this.letters = ''; this.hold = new Hold();
    this.home = atHome; this.me = recall('me') || ''; this.newDay(); this.steps(); this.keys(); this.attract();
    this.last = seconds(); this.t0 = this.last;
    requestAnimationFrame(() => this.frame());
  }
  newDay() {
    const dare = dared(); this.day = dare?.day || today(); this.course = makeCourse(this.day); this.house = houseGhosts(this.course, this.day);
    this.dare = dare && ghostOf(this.course, dare); // a dare from another day plays that day's sky and leaves today's scores alone
    this.queue = new Queue(this.day === today() ? storage : null, this.day, this.house); this.diary = new Diary(this.day === today() ? storage : null, this.day); this.rivals = this.lineup();
    if (this.dare) { say('line', `${this.dare.name} lit all 27 lanterns in ${this.dare.time.toFixed(2)} seconds. Beat that ghost.`); document.body.classList.add('dared'); }
  }
  /** The nine of the next race. The ghost from a link always takes one of the places. */
  lineup() { const nine = this.queue.rivals(); return this.dare ? [this.dare, ...nine.slice(0, 8)] : nine; }

  // ---- phases
  show(phase) { this.phase = phase; document.body.dataset.phase = phase === 'race' ? 'race' : phase === 'attract' ? 'attract' : 'done'; this.alive = seconds(); }
  attract() {
    if (!this.dare && today() !== this.day) this.newDay();
    this.best = null; this.left = this.tries; this.letters = ''; this.rivals = this.lineup(); this.t0 = seconds();
    $('card').hidden = $('name').hidden = true; this.scene.clear(); this.show('attract'); this.wall(); this.tell('queue');
    this.run = new Run(this.course);
  }
  begin() {
    this.run = new Run(this.course); $('card').hidden = true; this.scene.clear(); this.place = 0; this.heard = 0; this.told = 0; this.placeAt = 0; this.flow = new Flow(this.course); this.away = this.rivals.map(() => 1); this.met = this.rivals.map(() => 0); $('wall').hidden = true; this.show('race');
    document.querySelectorAll('#steps s').forEach((s) => s.classList.remove('on'));
  }
  press(x, y) {
    const now = seconds(); this.alive = now; this.sound.unlock();
    if (this.phase === 'attract' || this.phase === 'ready') {
      const l = this.course[0]; const p = at(l, 0); // the first lantern is the start button
      if (Math.hypot(x - p.x, y - p.y) > l.r + 22) return;
      this.begin(); x = p.x; y = p.y;
    }
    if (this.phase !== 'race') return;
    const i = this.run.next; const what = this.run.press(x, y, now);
    if (what === 'lit') {
      const p = at(this.course[i], this.run.hits[i]); const end = i % PER_VERSE === PER_VERSE - 1;
      this.scene.burst(p.x, p.y, end); this.scene.ring(p.x, p.y, this.course[i].r); this.sound.lit(i, (p.x - 800) / 900);
      if (i > 0 && this.flow.lit(i, this.run.hits) > 0) { this.scene.flare(p.x, p.y, this.flow.heat); this.sound.flare(this.flow.heat); } document.querySelectorAll('#steps s')[i].classList.add('on');
      if (end) this.scene.release(this.course, Math.floor(i / PER_VERSE), this.run.hits[i]);
      if (this.run.done) this.finish(); else if (end) this.toast(`${VERSES[Math.floor(i / PER_VERSE) + 1].name}: ${VERSES[Math.floor(i / PER_VERSE) + 1].hint}`);
    } else if (what === 'miss' && this.run.start !== null) { this.flow.miss(); this.sound.miss(); this.scene.smoke(x, y); }
  }
  finish() {
    const { run } = this; const time = run.time; this.left--;
    if (!this.best || time < this.best.time) this.best = run;
    const place = placeAt(run.hits, this.rivals, time); const p = profile(this.course, run); const beaten = 10 - place;
    const duel = this.dare && time - this.dare.time;
    say('kicker', this.dare ? (duel < 0 ? `You beat ${this.dare.name} by ${(-duel).toFixed(2)} s!` : `${this.dare.name} stays ahead by ${duel.toFixed(2)} s`) : place === 1 ? 'All nine beaten!' : beaten === 0 ? 'They got you this time' : `You beat ${beaten} of nine`);
    $('time').innerHTML = `${time.toFixed(2)}<small>seconds</small>`;
    const ahead = this.rivals.filter((g) => g.time < time).sort((a, b) => b.time - a.time)[0];
    say('where', ahead ? `${ahead.name} is next: ${(time - ahead.time).toFixed(2)} seconds faster than you.` : 'Nobody in the last nine was faster.');
    $('skills').innerHTML = p.verses.map((v) => `<div><span>${v.name}</span><i style="--v:${v.score}%"></i><b>${v.score}</b></div>`).join('');
    say('tip', p.tip);
    const rows = [...this.rivals.map((g) => ({ n: g.name, t: g.time })), { n: 'You', t: time, me: true }].sort((a, b) => a.t - b.t); const slow = rows[9].t;
    $('race').innerHTML = rows.map((r, i) => `<li${r.me ? ' class="me"' : ''}><span>${i + 1}</span><b></b><i style="--v:${Math.round(18 + 82 * (r.t / slow))}%"></i><span>${r.t.toFixed(2)}</span></li>`).join('');
    [...$('race').querySelectorAll('b')].forEach((b, i) => { b.textContent = rows[i].n; });
    $('again').hidden = !this.home && this.left < 1; say('again', this.home ? 'Again' : this.left === 1 ? 'One more run' : `Again (${this.left} left)`); say('finish', this.home ? (duel < 0 ? `Dare ${this.dare.name} back` : 'Dare a friend') : 'Leave my ghost'); $('link').hidden = true;
    if (this.home) this.keep(run);
    this.show('card'); this.tell('queue'); this.sound.pulse(false, 0); this.scene.finale(place); this.sound.finale(place);
    // the photo finish: the place and the nearest ghost, in hundredths, before the card with the details
    const near = this.dare || [...this.rivals].sort((a, b) => Math.abs(a.time - time) - Math.abs(b.time - time))[0]; const gap = near.time - time;
    say('photo-place', place === 1 ? 'First!' : `${nth(place)} of ten`); say('photo-gap', `${Math.abs(gap).toFixed(2)} s ${gap >= 0 ? 'ahead of' : 'behind'} ${near.name}`); $('photo').hidden = false;
    const mine = run; setTimeout(() => { $('photo').hidden = true; if (this.phase === 'card' && this.run === mine) { $('card').hidden = false; this.alive = seconds(); } }, 2100);
  }
  /** At home every finished run is one of the next nine, without asking. */
  keep(run) { this.queue.add(toGhost(run, 'OLD YOU')); }
  /** The best run of this visit as a link. A phone opens its share sheet, a computer copies the link. */
  async send() {
    const g = toGhost(this.best, this.me || 'YOU'); const url = new URL(own()); url.search = ''; url.hash = `dare=${pack(g, this.day)}`;
    const text = `I lit 27 lanterns in ${g.time.toFixed(2)} seconds. Beat my ghost:`; const done = (what) => { say('finish', what); setTimeout(() => { if (this.phase === 'card') say('finish', 'Dare a friend'); }, 2600); };
    if (matchMedia('(pointer: coarse)').matches && navigator.share) { try { await navigator.share({ title: 'Nine Before You', text, url: url.href }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(`${text} ${url.href}`); done('Link copied. Send it!'); } catch {
      const box = $('link'); box.value = url.href; box.hidden = false; box.focus(); box.select(); // a frame may not use the clipboard, but the old way often still works
      let ok = false; try { ok = document.execCommand('copy'); } catch { /* the link stays on the screen */ } done(ok ? 'Link copied. Send it!' : 'Copy the link');
    }
  }
  again() { if (this.home) this.rivals = this.lineup(); else if (this.left < 1) return; $('card').hidden = true; this.scene.clear(); this.run = new Run(this.course); this.show('attract'); this.phase = 'ready'; this.t0 = seconds(); }
  ask() {
    if (this.home && this.me) { this.send(); return; }
    $('card').hidden = true; $('name').hidden = false; this.show('name'); this.slots();
    say('who', this.home ? 'Who is daring?' : 'Leave your ghost'); say('why', this.home ? 'Three letters for your ghost. Your friend will see them.' : 'The next nine players will race it.'); say('save', this.home ? 'Get my link' : 'Haunt them');
  }
  save() {
    if (this.phase !== 'name' && this.phase !== 'card') return;
    if (this.home) { this.me = clean(this.letters); remember('me', this.me); $('name').hidden = true; $('card').hidden = false; this.show('card'); this.send(); return; }
    this.diary.add(row(new Date(), { time: this.best.time, verses: profile(this.course, this.best).verses })); const place = this.queue.add(toGhost(this.best, clean(this.letters))); $('name').hidden = $('card').hidden = $('photo').hidden = true;
    this.show('bye'); this.scene.send(clean(this.letters)); this.sound.send(); this.toast(place === 1 ? 'Fastest today! Now haunt the next nine.' : place ? `${nth(place)} fastest today. Now haunt the next nine.` : 'You are a ghost now. Haunt the next nine.', true); this.rivals = this.lineup(); this.wall(); this.tell('queue');
  }

  // ---- small parts of the page
  steps() { $('steps').innerHTML = VERSES.map(() => `<i>${'<s></s>'.repeat(PER_VERSE)}</i>`).join(''); }
  toast(text, long) { const e = $('toast'); e.textContent = text; e.classList.remove('go'); void e.offsetWidth; e.style.animationDuration = long ? '4.5s' : ''; e.classList.add('go'); }
  keys() {
    for (const k of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0') { const b = document.createElement('button'); b.type = 'button'; b.textContent = k; b.onclick = () => this.letter(k); $('keys').append(b); }
    $('back').onclick = () => { this.letters = this.letters.slice(0, -1); this.slots(); }; $('save').onclick = () => this.save(); $('again').onclick = () => this.again(); $('finish').onclick = () => this.ask();
  }
  letter(k) { this.alive = seconds(); if (this.letters.length < 3) this.letters += k; this.sound.tap(); this.slots(); }
  slots() { [...$('slots').children].forEach((s, i) => { s.textContent = this.letters[i] || ''; s.classList.toggle('now', i === this.letters.length); }); }
  wall() {
    const { board, played } = this.queue; $('wall').hidden = !isBoard && !board.length; const best = $('best'); best.innerHTML = board.slice(0, isBoard ? 10 : 5).map((e, i) => `<li><span>${i + 1}</span><b></b><span>${e.time.toFixed(2)}</span></li>`).join('');
    [...best.querySelectorAll('b')].forEach((b, i) => { b.textContent = board[i].name === 'OLD YOU' ? 'You' : board[i].name; }); say('count', !played ? 'An empty sky. Light the first lanterns.' : this.home ? `${(played * TOTAL).toLocaleString('en')} lanterns in your sky today` : `${(played * TOTAL).toLocaleString('en')} lanterns in the sky, lit by ${played} ${played === 1 ? 'player' : 'players'} today`);
  }
  /** Overtaking: who is ahead of the player right now, and a sign whenever that changes. */
  meet(hits, t, now) {
    duel(hits, this.rivals, t).forEach((d, i) => {
      if (d === this.away[i]) return; const calm = hits.length < 3 || now - this.met[i] < 0.9; this.away[i] = d; if (calm) return;
      this.met[i] = now; this.scene.passed(i, this.rivals[i].name, d < 0); if (!isBoard) this.sound.place(d < 0);
    });
  }
  /** How the day went, for the people behind the table. */
  report() { $('report').replaceChildren(...lines(evening(this.diary.rows)).map((text) => { const p = document.createElement('p'); p.textContent = text; return p; })); }
  /** What the second screen needs to know. */
  tell(kind) { wire?.postMessage(kind === 'queue' ? { kind, phase: this.phase } : { kind, phase: this.phase, t: this.run.clock(seconds()), hits: this.run.hits, cursor: this.cursor, place: this.place, heat: this.flow?.heat || 0 }); }

  frame() {
    const now = seconds(); const dt = Math.min(0.05, now - this.last); this.last = now; const { run } = this;
    const racing = this.phase === 'race'; let t = racing ? run.clock(now) : (now - this.t0) % 34;
    if (this.phase === 'ready') t = 0;
    if (racing) {
      const place = placeAt(run.hits, this.rivals, t);
      if (place !== this.place && now - this.placeAt > 0.22) { const up = place < this.place; if (this.place) $('place').className = up ? 'up' : 'down'; this.place = place; this.placeAt = now; $('place').firstElementChild.textContent = nth(place); } else if (now - this.placeAt > 0.6) $('place').className = '';
      say('clock', t.toFixed(2)); this.sound.pulse(true, run.verse, this.flow.heat); this.meet(run.hits, t, now);
      const heard = this.rivals.reduce((n, g) => n + litAt(g, t), 0); if (heard > this.heard) { const g = this.rivals[Math.floor(Math.random() * 9)]; const k = Math.min(TOTAL - 1, Math.max(0, litAt(g, t) - 1)); this.sound.ghost(k, (this.course[k].x - 800) / 900); } this.heard = heard;
      if (now - this.alive > IDLE.race) { this.sound.pulse(false, 0); if (!this.home) this.diary.add(row(new Date(), null)); this.attract(); }
    } else this.sound.pulse(false, 0);
    if (this.phase === 'attract' && !this.dare && today() !== this.day) this.attract(); // the laptop may run through the night: the first player of the morning gets a new course and an empty list
    if (!this.home && $('booth').open && now - this.served > IDLE.booth) $('booth').close(); // nobody stands behind settings that were left open
    if (this.phase === 'card' && !this.home && now - this.alive > IDLE.card) this.save();
    if (this.phase === 'name' && !this.home && now - this.alive > IDLE.name) this.save();
    if (this.phase === 'bye' && now - this.alive > IDLE.bye) this.attract();
    const progress = this.hold.tick(now);
    const gear = $('gear');
    const p = `${progress * 100}%`;
    if (gear.style.getPropertyValue('--progress') !== p) gear.style.setProperty('--progress', p);
    const text = atHome ? 'Options' : progress > 0 && progress < 1 ? 'Hold for settings' : 'Booth';
    if (gear.textContent !== text) gear.textContent = text;
    if (progress === 1) { this.served = now; this.report(); $('booth').showModal(); this.hold.release(); }
    const out = racing && run.start !== null ? Math.max(0, (run.out - t) / PUFF) : 0; const cursor = this.cursor && (racing || this.phase === 'attract' || this.phase === 'ready') ? { ...this.cursor, out } : null;
    const phase = racing ? 'race' : this.phase === 'attract' || this.phase === 'ready' ? 'attract' : 'done';
    this.scene.draw({ course: this.course, t, phase, hits: racing ? run.hits : [], ghosts: this.rivals, cursor, now, heat: racing ? this.flow.heat : 0, away: this.away, players: this.queue.played }, dt);
    if (racing && now - this.told > 1 / 40) { this.told = now; this.tell('frame'); }
    requestAnimationFrame(() => this.frame());
  }
}

/** The second screen: the same picture, fed by the first one, and the ten best of the day. */
class Board extends Game {
  constructor() {
    super(); this.live = null; this.away = this.rivals.map(() => 1); this.met = this.rivals.map(() => 0); this.wall();
    if (wire) wire.onmessage = ({ data }) => {
      if (today() !== this.day) this.newDay();
      if (data.kind === 'queue') { this.queue = new Queue(storage, this.day, this.house); this.rivals = this.queue.rivals(); this.wall(); if (data.phase !== 'race') { this.live = null; document.body.dataset.phase = 'attract'; this.t0 = seconds(); } } else { const before = this.live; this.live = { ...data, got: seconds() }; document.body.dataset.phase = 'race'; if (data.hits.length > (before?.hits.length ?? 0)) this.lit(data.hits); }
    };
  }
  lit(hits) { const i = hits.length - 1; const p = at(this.course[i], hits[i]); this.scene.burst(p.x, p.y, i % PER_VERSE === 8); this.scene.ring(p.x, p.y, this.course[i].r); if (i % PER_VERSE === 8) this.scene.release(this.course, Math.floor(i / PER_VERSE), hits[i]); document.querySelectorAll('#steps s').forEach((s, k) => s.classList.toggle('on', k <= i)); }
  press() {}
  attract() { this.phase = 'attract'; this.run = new Run(this.course); }
  frame() {
    if (!this.live) { const now = seconds(); const dt = Math.min(0.05, now - this.last); this.last = now; this.scene.draw({ course: this.course, t: (now - this.t0) % 34, phase: 'attract', hits: [], ghosts: this.rivals, cursor: null, now, players: this.queue.played }, dt); } else {
      const now = seconds(); const dt = Math.min(0.05, now - this.last); this.last = now; const l = this.live; const t = l.t + Math.min(0.1, now - l.got);
      $('place').firstElementChild.textContent = nth(l.place || 1); say('clock', t.toFixed(2)); this.scene.draw({ course: this.course, t, phase: 'race', hits: l.hits, ghosts: this.rivals, cursor: l.cursor ? { ...l.cursor, out: 0 } : null, now, heat: l.heat, away: this.away, players: this.queue.played }, dt); this.meet(l.hits, t, now); if (now - l.got > 8) this.live = null;
    }
    requestAnimationFrame(() => this.frame());
  }
}

if (isBoard) document.body.classList.add('board');
const game = isBoard ? new Board() : new Game();
const stage = $('stage');
const spot = (e) => game.scene.toStage(e.clientX, e.clientY);
addEventListener('resize', () => game.scene.resize());
stage.addEventListener('pointermove', (e) => { for (const q of e.getCoalescedEvents?.() ?? [e]) { const p = spot(q); game.cursor = p; game.run?.move(p.x, p.y, seconds()); } if (game.phase === 'race') game.alive = Math.max(game.alive, seconds() - 3); });
stage.addEventListener('pointerdown', (e) => { e.preventDefault(); const p = spot(e); game.cursor = p; game.run?.move(p.x, p.y, seconds()); game.press(p.x, p.y); });
stage.addEventListener('pointerleave', () => { if (game.phase !== 'race') game.cursor = null; });
stage.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  if (game.phase === 'name' && !isBoard) { if (/^[a-z0-9]$/i.test(e.key)) game.letter(e.key.toUpperCase()); else if (e.key === 'Backspace') $('back').click(); else if (e.key === 'Enter') game.save(); }
});
if (!isBoard) {
  const box = $('booth'); box.addEventListener('pointerdown', () => { game.served = seconds(); }); box.addEventListener('change', () => { game.served = seconds(); });
  const gear = $('gear');
  gear.onpointerdown = (e) => { e.preventDefault(); if (atHome) $('booth').showModal(); else game.hold.press(seconds()); };
  gear.onpointerup = gear.onpointerleave = gear.onpointercancel = () => { game.hold.release(); gear.textContent = atHome ? 'Options' : 'Booth'; gear.style.setProperty('--progress', '0%'); };
  gear.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (atHome) $('booth').showModal(); else game.hold.press(seconds()); } };
  gear.oncontextmenu = (e) => e.preventDefault(); // a long press on a touch screen must not open a menu
  gear.onkeyup = gear.onblur = () => { game.hold.release(); gear.textContent = atHome ? 'Options' : 'Booth'; gear.style.setProperty('--progress', '0%'); };
  $('close').onclick = () => box.close();
  // at home the same game can be passed around: two runs each, three letters, the board on a second screen
  const dress = () => { document.body.classList.toggle('home', game.home); say('settings', atHome ? 'Options' : 'Booth settings'); say('fastest', game.home ? 'Your best today' : "Today's fastest"); };
  $('party').onchange = (e) => { game.home = !e.target.checked; dress(); game.attract(); }; dress(); if (atHome) { $('gear').setAttribute('aria-label', 'Options'); addEventListener('hashchange', () => location.reload()); } else $('party').closest('label').hidden = true;
  $('tries').onchange = (e) => { game.tries = +e.target.value; game.left = game.tries; }; $('sound').onchange = (e) => { game.sound.unlock(); game.sound.set(e.target.checked); };
  $('open').onclick = () => { const u = new URL(location.href); u.searchParams.set('board', '1'); window.open(u, 'nine-board', 'popup,width=1280,height=720'); };
  $('full').onclick = () => { box.close(); (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); };
  const file = (text, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = `nine-before-you-${name}-${game.day}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  $('csv').onclick = () => file(game.queue.csv(), 'fastest'); $('visits').onclick = () => file(table(game.diary.rows), 'visits');
  let sure = 0; $('wipe').onclick = (e) => { if (Date.now() - sure > 4000) { sure = Date.now(); e.target.textContent = 'Press again to clear everything'; setTimeout(() => { e.target.textContent = 'Clear ghosts and scores'; }, 4000); return; } sure = 0; game.queue.clear(); game.diary.clear(); game.attract(); box.close(); };
}
if (matchMedia('(pointer: coarse)').matches) $('start').firstElementChild.textContent = 'Tap the first lantern';
if (params.has('dev')) window.game = game;
document.documentElement.dataset.ready = '1';
