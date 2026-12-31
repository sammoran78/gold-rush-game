// Help that waits to be asked. The world shows the way first: people wave, gold glints and the dog barks.
// A hint appears once when it is new, and again if nothing has gone right for a while. The arrow comes only when you ask.
export const READ = 8, SHOW = 14, STUCK = 90; // seconds a hint stays, the arrow stays, and before we think you are stuck
export class Guide {
  constructor() { this.reset(); }
  reset() { Object.assign(this, { idle: 0, arrow: 0, read: 0, nudge: false, text: '', key: '', said: new Set() }); }
  ask() { this.arrow = SHOW; this.read = SHOW; this.nudge = false; this.idle = 0; }
  /** `text`: the hint that fits now. `key`: changes whenever something goes right. `free`: nothing left to do, so nobody is stuck. */
  tick(dt, { text, key, free }) {
    this.arrow = Math.max(0, this.arrow - dt);
    this.read = Math.max(0, this.read - dt);
    this.idle += dt;
    if (key !== this.key) { this.key = key; this.idle = 0; this.nudge = false; }
    if (text !== this.text) {
      this.text = text;
      this.nudge = false;
      this.read = this.arrow; // an old hint goes at once
      if (!this.said.has(text)) { this.said.add(text); this.read = Math.max(READ, this.arrow); }
    }
    if (this.idle > STUCK && !free) { this.idle = 0; this.nudge = true; this.read = READ; }
  }
}
