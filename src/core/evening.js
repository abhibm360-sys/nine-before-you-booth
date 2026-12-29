// How the day went: numbers for the people who run the booth. One row per visit, no names.
// A row is [minute of the day, time in hundredths, flick, precision, tracking]; a time of 0 is a visitor who walked away.

const two = (n) => String(n).padStart(2, '0');
const clock = (minute) => `${two(Math.floor(minute / 60))}:${two(minute % 60)}`;
const plain = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const HOUR = 60;
const KEY = 'nine-before-you/diary';
const ENOUGH = 10; // visitors before it makes sense to talk about a busiest hour

export function row(date, run) { return [date.getHours() * 60 + date.getMinutes(), ...(run ? [Math.round(run.time * 100), ...run.verses.map((v) => v.score)] : [0, 0, 0, 0])]; }
export function good(r) { return Array.isArray(r) && r.length === 5 && plain(r[0], 1439) && plain(r[1], 1e6) && r.slice(2).every((n) => plain(n, 100)); }

export function evening(rows) {
  const done = rows.filter((r) => r[1] > 0); const minutes = rows.map((r) => r[0]).sort((a, b) => a - b); const starts = done.map((r) => r[0]).sort((a, b) => a - b); const times = done.map((r) => r[1]).sort((a, b) => a - b);
  const mean = (k) => (done.length ? Math.round(done.reduce((s, r) => s + r[k], 0) / done.length) : 0); const half = times.length / 2;
  const hours = []; if (done.length) for (let h = Math.floor(starts[0] / HOUR); h <= Math.floor(starts[starts.length - 1] / HOUR); h++) hours.push({ hour: h, players: 0 }); for (const m of starts) hours[Math.floor(m / HOUR) - hours[0].hour].players++;
  let rate = 0; for (let from = 0, to = 0; to < starts.length; to++) { while (starts[to] - starts[from] >= HOUR) from++; rate = Math.max(rate, to - from + 1); }
  return {
    players: done.length, left: rows.length - done.length,
    first: rows.length ? clock(minutes[0]) : null, last: rows.length ? clock(minutes[minutes.length - 1]) : null,
    best: times.length ? times[0] / 100 : null, middle: times.length ? Math.round(Number.isInteger(half) ? (times[half - 1] + times[half]) / 2 : times[Math.floor(half)]) / 100 : null,
    skills: { flick: mean(2), precision: mean(3), tracking: mean(4) },
    hours, busiest: hours.reduce((a, b) => (a && a.players >= b.players ? a : b), null), rate,
  };
}

/** The same in a few sentences. */
export function lines(e) {
  if (!e.players && !e.left) return ['Nobody has played yet.'];
  const out = []; const many = (n) => `${n} ${n === 1 ? 'visitor' : 'visitors'}`;
  if (!e.players) out.push('Nobody has finished a run yet.'); else {
    out.push(`${many(e.players)} played ${e.first === e.last ? `at ${e.first}` : `between ${e.first} and ${e.last}`}.`);
    if (e.players >= ENOUGH) out.push(`Busiest hour: ${two(e.busiest.hour)}:00 to ${two(e.busiest.hour + 1)}:00 with ${many(e.busiest.players)}. At the peak ${e.rate} in sixty minutes.`);
    out.push(`Fastest ${e.best.toFixed(2)} seconds, middle ${e.middle.toFixed(2)} seconds.`, `Average skills: flick ${e.skills.flick}, precision ${e.skills.precision}, tracking ${e.skills.tracking}.`);
  }
  if (e.left) out.push(`${many(e.left)} walked away in the middle of a run.`);
  return out;
}

export function table(rows) { return `time,seconds,flick,precision,tracking\n${rows.map((r) => `${clock(r[0])},${r[1] ? [(r[1] / 100).toFixed(2), ...r.slice(2)].join(',') : ',,,'}\n`).join('')}`; }

/** The rows of today, kept in this browser. Damaged or old records are left out; without storage the day goes on in memory. */
export class Diary {
  constructor(store, day) { this.store = store; this.day = day; this.rows = []; try { const o = JSON.parse(store?.getItem(KEY) || 'null'); if (o?.day === day && Array.isArray(o.rows)) this.rows = o.rows.filter(good); } catch { /* damaged: start with an empty page */ } }
  add(r) { this.rows.push(r); this.save(); }
  clear() { this.rows = []; this.save(); }
  save() { try { this.store?.setItem(KEY, JSON.stringify({ day: this.day, rows: this.rows })); } catch { /* full */ } }
}
