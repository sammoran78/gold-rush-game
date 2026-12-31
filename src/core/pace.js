// Room to breathe: only one interruption at a time, and a quiet stretch after each.
// Goals never wait for this. It only decides when something else may come along.
export const OPENING = 100, GAP = 75, REST = 6; // quiet seconds at the start of a year, after an interruption, and after a finished goal

// What may come along once a goal is done, first choice first. The opening goals of the game have nothing at all.
// 'echo' is an old choice coming back and 'choice' is a new one: see dilemmas.js. The others are in extras.js.
export const PLAN = {
  meal: ['choice'],
  steel: ['sheep'],
  cradle: ['echo', 'newcomer'],
  'gold-1852': ['choice'],
  bedrock: ['echo', 'rush'],
  petition: ['newcomer'],
  hunt: ['choice'],
  right: ['echo'],
  shaft: ['rush'],
};

export class Pace {
  constructor() { this.reset(); }
  reset() { Object.assign(this, { wait: OPENING, queue: [], busy: false }); }
  /** Nothing has interrupted you for a while. */
  get quiet() { return !this.busy && this.wait <= 0; }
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
