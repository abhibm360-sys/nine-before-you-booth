import { clean } from './queue.js';
import { at } from './course.js';
import { toGhost } from './run.js';

export const pack = (ghost, day) => {
  const bytes = new Uint8Array(47);
  bytes[0] = 1; // version
  const d = Math.floor((new Date(day) - new Date('2026-01-01')) / 86400000);
  bytes[1] = d >> 8;
  bytes[2] = d & 0xff;
  const name = ghost.name.padEnd(3, ' ');
  for (let i = 0; i < 3; i++) bytes[3 + i] = name.charCodeAt(i);
  bytes[6] = Math.min(255, ghost.misses);
  for (let i = 0; i < 26; i++) {
    const gap = Math.min(4095, Math.round((ghost.hits[i + 1] - ghost.hits[i]) / 0.005));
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
  for (let i = 0; i < 46; i++) sum += bytes[i];
  bytes[46] = sum % 256;

  let binary = '';
  for (let i = 0; i < 47; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
};

export const unpack = (text) => {
  if (typeof text !== 'string' || text.length !== 63) return null;
  if (/[^A-Za-z0-9-_]/.test(text)) return null;
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = new Uint8Array(47);
  for (let i = 0; i < 47; i++) bytes[i] = binary.charCodeAt(i);
  if (bytes[0] !== 1) return null;
  let sum = 0;
  for (let i = 0; i < 46; i++) sum += bytes[i];
  if (bytes[46] !== sum % 256) return null;

  const dayOffset = (bytes[1] << 8) | bytes[2];
  const day = new Date(Date.UTC(2026, 0, 1 + dayOffset)).toISOString().slice(0, 10);
  const name = clean(String.fromCharCode(bytes[3], bytes[4], bytes[5]));
  const misses = bytes[6];
  const hits = [0];
  let total = 0;
  for (let i = 0; i < 26; i++) {
    const offset = 7 + Math.floor(i * 1.5);
    let gap;
    if (i % 2 === 0) gap = ((bytes[offset] << 4) | (bytes[offset + 1] >> 4));
    else gap = (((bytes[offset] & 0x0f) << 8) | bytes[offset + 1]);
    if (gap < 12) return null;
    total += gap * 0.005;
    hits.push(total);
  }
  if (total < 5) return null;
  return { name, day, hits, misses };
};

const ease = (u) => u * u * u * (10 + u * (6 * u - 15));

export const ghostOf = (course, dare) => {
  const path = [0, course[0].x, course[0].y];
  let t = 0;
  for (let i = 0; i < 26; i++) {
    const l1 = course[i];
    const l2 = course[i + 1];
    const p1 = at(l1, dare.hits[i]);
    const p2 = at(l2, dare.hits[i+1]);
    const duration = dare.hits[i + 1] - dare.hits[i];
    const steps = Math.round(duration * 90);
    const bend = (i % 2 === 0 ? 1 : -1) * 0.07 * Math.hypot(p2.x - p1.x, p2.y - p1.y);
    for (let j = 1; j <= steps; j++) {
      const u = j / steps;
      const e = ease(u);
      const side = Math.sin(u * Math.PI) * bend;
      const x = p1.x + (p2.x - p1.x) * e - (p2.y - p1.y) * side / Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const y = p1.y + (p2.y - p1.y) * e + (p2.x - p1.x) * side / Math.hypot(p2.x - p1.x, p2.y - p1.y);
      path.push(dare.hits[i] + u * duration, x, y);
    }
  }
  const run = { time: dare.hits[26], path, hits: dare.hits, misses: [] };
  const ghost = toGhost(run, dare.name);
  return { ...ghost, misses: dare.misses, hits: dare.hits, dare: true };
};
