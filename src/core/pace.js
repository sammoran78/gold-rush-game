// Room to breathe: only one interruption at a time, and a quiet stretch after each.
// Goals never wait for this. It only decides when something else may come along.
export const OPENING = 100, GAP = 75, REST = 6, BREATH = 30; // quiet seconds at the start of a year, after an interruption, after a finished goal, and before trouble

// What may come along once a goal is done, first choice first. The opening goals of the game have nothing at all.
// 'echo' is an old choice coming back and 'choice' is a new one: see dilemmas.js. Sheep, newcomers, new rushes and the
// magpie only turn up once the year's goals are done, so the story comes first: see extras.js.
export const PLAN = {
  meal: ['choice'],
  cradle: ['echo'],
  'gold-1852': ['choice'],
  bedrock: ['echo'],
  petition: ['choice'],
  hunt: ['choice'],
  right: ['echo'],
  shaft: ['echo'],
};

export class Pace {
  constructor() { this.reset(); }
  reset() { Object.assign(this, { wait: OPENING, queue: [], busy: false }); }
  /** Nothing has interrupted you for a while. */
  get quiet() { return !this.busy && this.wait <= 0; }
  /** Enough of a pause for troopers or bushrangers, who are part of the story and go before anything else. */
  get clear() { return !this.busy && this.wait <= GAP - BREATH; }
  /** Something has just interrupted you. */
  fuss() { this.wait = GAP; }
  done(goal) {
    if (PLAN[goal.id]) this.queue.push(PLAN[goal.id]);
    this.wait = Math.max(this.wait, REST);
  }
  /** `calm`: you are not in the middle of anything. `running`: an interruption is under way. `start(kind)` answers whether that one could begin. */
  tick(dt, { calm, running, start }) {
    if (running) { this.busy = true; return this.fuss(); }
    this.busy = false;
    if (this.wait > 0) this.wait -= dt;
    else if (calm && this.queue.length && this.queue.shift().some(start)) this.fuss();
  }
}
