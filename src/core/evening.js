export function row(date, run) {
  const minute = date.getHours() * 60 + date.getMinutes();
  if (!run) {
    return [minute, 0, 0, 0, 0];
  }
  const hundredths = Math.round(run.time * 100);
  const flick = run.verses[0].score;
  const precision = run.verses[1].score;
  const tracking = run.verses[2].score;
  return [minute, hundredths, flick, precision, tracking];
}

export function good(r) {
  if (!Array.isArray(r) || r.length !== 5) return false;
  return r.every(v => typeof v === 'number' && Number.isInteger(v)) &&
    r[0] >= 0 && r[0] < 1440 &&
    r[1] >= 0 &&
    r[2] >= 0 && r[2] <= 100 &&
    r[3] >= 0 && r[3] <= 100 &&
    r[4] >= 0 && r[4] <= 100;
}

export function evening(rows) {
  const finished = rows.filter(r => r[1] > 0);
  const left = rows.filter(r => r[1] === 0);

  if (rows.length === 0) {
    return { players: 0, left: 0, first: null, last: null, best: null, middle: null, skills: { flick: 0, precision: 0, tracking: 0 }, hours: [], busiest: null, rate: 0 };
  }

  const sortedRows = [...rows].sort((a, b) => a[0] - b[0]);
  const formatTime = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  
  const first = formatTime(sortedRows[0][0]);
  const last = formatTime(sortedRows[sortedRows.length - 1][0]);

  if (finished.length === 0) {
    return { players: 0, left: left.length, first, last, best: null, middle: null, skills: { flick: 0, precision: 0, tracking: 0 }, hours: [], busiest: null, rate: 0 };
  }

  const times = finished.map(r => r[1] / 100).sort((a, b) => a - b);
  const best = times[0];
  const middle = times.length % 2 === 0 ? (times[times.length / 2 - 1] + times[times.length / 2]) / 2 : times[Math.floor(times.length / 2)];
  
  const skills = {
    flick: Math.round(finished.reduce((sum, r) => sum + r[2], 0) / finished.length),
    precision: Math.round(finished.reduce((sum, r) => sum + r[3], 0) / finished.length),
    tracking: Math.round(finished.reduce((sum, r) => sum + r[4], 0) / finished.length)
  };

  const firstFinished = Math.floor(Math.min(...finished.map(r => r[0])) / 60);
  const lastFinished = Math.floor(Math.max(...finished.map(r => r[0])) / 60);
  
  const hours = [];
  for (let h = firstFinished; h <= lastFinished; h++) {
    hours.push({ hour: h, players: finished.filter(r => Math.floor(r[0] / 60) === h).length });
  }

  const busiest = hours.length > 0 ? hours.reduce((a, b) => (b.players > a.players ? b : a)) : null;

  const finishedTimes = finished.map(r => r[0]).sort((a, b) => a - b);
  let rate = 0;
  let leftIdx = 0;
  for (let rightIdx = 0; rightIdx < finishedTimes.length; rightIdx++) {
    while (finishedTimes[rightIdx] - finishedTimes[leftIdx] >= 60) {
      leftIdx++;
    }
    rate = Math.max(rate, rightIdx - leftIdx + 1);
  }

  return { players: finished.length, left: left.length, first, last, best, middle: Number(middle.toFixed(2)), skills, hours, busiest, rate };
}

export function lines(e) {
  if (e.players === 0 && e.left === 0) return ['Nobody has played yet.'];
  
  const res = [];
  if (e.players === 0) {
    res.push('Nobody has finished a run yet.');
  } else {
    if (e.first === e.last) {
      res.push(`${e.players} visitor${e.players === 1 ? '' : 's'} played at ${e.first}.`);
    } else {
      res.push(`${e.players} visitor${e.players === 1 ? '' : 's'} played between ${e.first} and ${e.last}.`);
    }
    if (e.busiest) {
      res.push(`Busiest hour: ${String(e.busiest.hour).padStart(2, '0')}:00 to ${String(e.busiest.hour + 1).padStart(2, '0')}:00 with ${e.busiest.players} visitors. At the peak ${e.rate} in sixty minutes.`);
    }
    res.push(`Fastest ${e.best.toFixed(2)} seconds, middle ${e.middle.toFixed(2)} seconds.`);
    res.push(`Average skills: flick ${e.skills.flick}, precision ${e.skills.precision}, tracking ${e.skills.tracking}.`);
  }
  
  if (e.left > 0) {
    res.push(`${e.left} visitor${e.left === 1 ? '' : 's'} walked away in the middle of a run.`);
  }
  
  return res;
}

export function table(rows) {
  let res = 'time,seconds,flick,precision,tracking\n';
  for (const r of rows) {
    const time = `${String(Math.floor(r[0] / 60)).padStart(2, '0')}:${String(r[0] % 60).padStart(2, '0')}`;
    if (r[1] === 0) {
      res += `${time},,,,,\n`;
    } else {
      res += `${time},${(r[1] / 100).toFixed(2)},${r[2]},${r[3]},${r[4]}\n`;
    }
  }
  return res;
}
