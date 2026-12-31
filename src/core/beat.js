// Digging in rhythm: press Dig again as the shovel lifts and the next swing comes quicker. Holding the button still digs at the usual speed.
export const LIFT = 0.55, MOST = 5; // how far through a swing the good moment starts, and the longest run that adds speed
export class Beat {
  constructor() { Object.assign(this, { run: 0, good: false, missed: false }); }
  get pace() { return 1 + Math.min(this.run, MOST) * 0.1; }
  press(swing) { if (swing >= LIFT && !this.missed) this.good = true; else if (swing > 0) this.missed = true; }
  /** One swing has ended. Answers whether the next should follow straight on. */
  next() {
    const { good } = this;
    this.run = good ? this.run + 1 : 0;
    this.good = this.missed = false;
    return good;
  }
  stop() { this.run = 0; this.good = this.missed = false; }
}
