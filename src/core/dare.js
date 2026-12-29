// A dare: one run as 63 characters in a link, so a friend can race it without any server.
// The mouse path would be far too long, so the link carries only the name, the day and when each lantern was lit.
// The path in between is rebuilt from the course. Strangers can write such a link by hand: unpack() believes nothing.
import { clean } from './queue.js';
import { at } from './course.js';
import { toGhost } from './run.js';

const STEP = 0.005; // seconds; times are stored in these steps
const BYTES = 47; // version, day (2), name (3), misses, 26 gaps of 12 bits, checksum
const TEXT_LEN = 63;
const MIN_GAP = 12; // 60 ms: no hand is faster

export const pack = (ghost, day) => {
  const bytes = new Uint8Array(BYTES);
  bytes[0] = 1; // version
  const d = Math.floor((new Date(day) - new Date('2026-01-01')) / 86400000);
  bytes[1] = d >> 8;
  bytes[2] = d & 0xff;
  const name = clean(ghost.name).padEnd(3, ' ');
  for (let i = 0; i < 3; i++) bytes[3 + i] = name.charCodeAt(i);
  bytes[6] = Math.min(255, ghost.misses);
  const steps = ghost.hits.map((h) => Math.round(h / STEP)); // round first, then subtract, so that rounding never adds up
  for (let i = 0; i < 26; i++) {
    const gap = Math.min(4095, steps[i + 1] - steps[i]);
    const offset = 7 + Math.floor(i * 1.5);
    if (i % 2 === 0) {
      bytes[offset] = gap >> 4;
      bytes[offset + 1] = (bytes[offset + 1] & 0x0f) | ((gap & 0x0f) << 4);
    } else {
      bytes[offset] = (bytes[offset] & 0xf0) | (gap >> 8);
      bytes[offset + 1] = gap & 0xff;
    }
  }
  let sum = 0;
  for (let i = 0; i < BYTES - 1; i++) sum += bytes[i];
  bytes[BYTES - 1] = sum % 256;

  let binary = '';
  for (let i = 0; i < BYTES; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
};

export const unpack = (text) => {
  if (typeof text !== 'string' || text.length !== TEXT_LEN) return null;
  if (/[^A-Za-z0-9-_]/.test(text)) return null;
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = new Uint8Array(BYTES);
  for (let i = 0; i < BYTES; i++) bytes[i] = binary.charCodeAt(i);
  if (bytes[0] !== 1) return null;
  let sum = 0;
  for (let i = 0; i < BYTES - 1; i++) sum += bytes[i];
  if (bytes[BYTES - 1] !== sum % 256) return null;

  const dayOffset = (bytes[1] << 8) | bytes[2];
  const day = new Date(Date.UTC(2026, 0, 1 + dayOffset)).toISOString().slice(0, 10);
  const name = clean(String.fromCharCode(bytes[3], bytes[4], bytes[5]));
  const misses = bytes[6];
  const hits = [0];
  let totalSteps = 0;
  for (let i = 0; i < 26; i++) {
    const offset = 7 + Math.floor(i * 1.5);
    let gap;
    if (i % 2 === 0) gap = ((bytes[offset] << 4) | (bytes[offset + 1] >> 4));
    else gap = (((bytes[offset] & 0x0f) << 8) | bytes[offset + 1]);
    if (gap < MIN_GAP) return null;
    totalSteps += gap;
    hits.push(totalSteps * STEP);
  }
  if (totalSteps * STEP < 5) return null;
  return { name, day, hits, misses };
};

const ease = (u) => u * u * u * (10 + u * (6 * u - 15));

export const ghostOf = (course, dare) => {
  const path = [0, course[0].x, course[0].y];
  for (let i = 0; i < 26; i++) {
    const l1 = course[i];
    const l2 = course[i + 1];
    const p1 = at(l1, dare.hits[i]);
    const p2 = at(l2, dare.hits[i + 1]);
    const duration = dare.hits[i + 1] - dare.hits[i];
    const steps = Math.round(duration * 90);
    const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const bend = (i % 2 === 0 ? 1 : -1) * 0.07 * dist;
    for (let j = 1; j <= steps; j++) {
      const u = j / steps;
      const e = ease(u);
      const side = Math.sin(u * Math.PI) * bend;
      const x = p1.x + (p2.x - p1.x) * e - (p2.y - p1.y) * side / dist;
      const y = p1.y + (p2.y - p1.y) * e + (p2.x - p1.x) * side / dist;
      path.push(dare.hits[i] + u * duration, x, y);
    }
  }
  const run = { time: dare.hits[26], path, hits: dare.hits, misses: [] };
  const ghost = toGhost(run, dare.name);
  return { ...ghost, misses: dare.misses, hits: dare.hits, dare: true };
};
