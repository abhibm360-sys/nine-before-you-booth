// The queue: the last nine players are the ghosts, the ten best of the day are on the board.
// Everything stays in this browser. No network, no account.
import { pack, unpack } from './run.js';

export const GHOSTS = 9;
export const BOARD = 10;
const KEY = 'nine-before-you/1';
const RUDE = ['ASS', 'CUM', 'FAG', 'FUC', 'FUK', 'FUX', 'JEW', 'KKK', 'KYS', 'NIG', 'SEX', 'TIT', 'WTF', 'COK', 'DIK', 'GAY', 'NZI', 'SHT', 'PUS', 'VAG', 'CNT', 'DIE'];
export const clean = (name) => { const n = String(name).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3); return !n || RUDE.includes(n) ? 'YOU' : n; };

export class Queue {
  /** @param store something like localStorage; when it is missing or full the game goes on in memory */
  constructor(store, day, house) {
    this.store = store; this.house = house; this.day = day;
    this.ghosts = []; this.board = []; this.played = 0;
    this.load();
  }
  load() {
    let o = null;
    try { o = JSON.parse(this.store?.getItem(KEY) || 'null'); } catch { o = null; }
    if (!o || o.day !== this.day) return; // a new day: new course, empty board
    try { this.ghosts = o.ghosts.map(unpack); this.board = o.board; this.played = o.played; } catch { this.ghosts = []; this.board = []; this.played = 0; }
  }
  save() {
    try { this.store?.setItem(KEY, JSON.stringify({ day: this.day, ghosts: this.ghosts.map(pack), board: this.board, played: this.played })); return true; } catch { return false; }
  }
  /** The nine to race against: real players first, house ghosts fill the gaps, fastest house ghost leaves first. */
  rivals() {
    const gap = GHOSTS - this.ghosts.length;
    return [...this.ghosts, ...this.house.slice(this.house.length - gap)];
  }
  /** A player is finished: becomes a ghost, may enter the board. Returns the place on the board or 0. */
  add(ghost) {
    this.ghosts.unshift(ghost);
    this.ghosts.length = Math.min(this.ghosts.length, GHOSTS);
    this.played++;
    const entry = { name: ghost.name, time: ghost.time, n: this.played };
    this.board.push(entry);
    this.board.sort((a, b) => a.time - b.time || a.n - b.n);
    this.board.length = Math.min(this.board.length, BOARD);
    this.save();
    return this.board.indexOf(entry) + 1;
  }
  clear() { this.ghosts = []; this.board = []; this.played = 0; this.save(); }
  csv() { return `place,name,seconds\n${this.board.map((e, i) => `${i + 1},${e.name},${e.time.toFixed(3)}`).join('\n')}\n`; }
}
