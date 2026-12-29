// Lock the booth to avoid accidental settings access.
export class Hold {
  constructor(duration = 1.2) {
    this.duration = duration;
    this.start = null;
  }
  press(now) {
    if (this.start !== null) return;
    this.start = now;
  }
  tick(now) {
    if (this.start === null) return 0;
    const elapsed = now - this.start;
    if (elapsed >= this.duration) {
      this.start = null;
      return 1;
    }
    return elapsed / this.duration;
  }
  release() {
    this.start = null;
    return 0;
  }
}
