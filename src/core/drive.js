// Driving the coach: a winding road with things to dodge, jump and pick up. No graphics here.
// `d` is how far along the road you are and `u` is how far to the right of its middle, both in metres.
const { sin, cos, min, max, abs } = Math;
export const LENGTH = 620, EDGE = 4.6; // of this stage, and from the middle to the side of the road
export const BAGS = 5; // pieces of luggage on the roof
export const LANES = [-2.8, 0, 2.8];
export const QUICK = 42; // seconds for the bonus
export const PAY = { stage: 6, bag: 2, mail: 0.5, quick: 6 }; // pence, all made up for play
export const REST = 70; // seconds before the horses can go again
const CRUISE = 15, FAST = 19, SLOW = 9, HUP = 5, TURN = 7, GRAVITY = 15;
const WIDE = { log: 1.9, hole: 1.55, sheep: 1.3, hump: 1.7, mail: 1.6 }; // how close counts as hitting it
export const FACT = {
  text: 'Cobb & Co began in 1854 with coaches built in America for rough roads. They carried people, mail and even prisoners, and ran to a timetable by changing horses at each stage. A trip of 100 kilometres took one long day.',
  sources: [['State Library Victoria', 'https://ergo.slv.vic.gov.au/explore-history/golden-victoria/impact-society/transport'], ['State Library Victoria blog', 'https://blogs.slv.vic.gov.au/such-was-life/cobb-and-co'], ['Museums Victoria', 'https://collections.museumsvictoria.com.au/articles/15079']],
};

// The shape of the road: how far it swings to the side, how steeply, and how high it is.
export const bend = (d) => 13 * sin(d / 44) + 5 * sin(d / 19 + 1);
export const lean = (d) => (13 / 44) * cos(d / 44) + (5 / 19) * cos(d / 19 + 1);
export const rise = (d) => 1.5 * sin(d / 26) + 0.8 * sin(d / 11);

export class Drive {
  constructor(random = Math.random) {
    Object.assign(this, { d: 0, u: 0, v: 0, up: 0, vy: 0, bags: BAGS, mail: 0, clock: 0, wait: 0, hurt: 0, items: [] });
    const pick = (n) => Math.floor(random() * n);
    let open = 1; // the lane that is always clear; it only ever moves across by one
    for (let d = 60, gap = 25; d < LENGTH - 25; d += gap, gap = max(18, gap - 0.4)) {
      open = min(2, max(0, open + pick(3) - 1));
      const shut = [0, 1, 2].filter((l) => l !== open), what = pick(10);
      const add = (kind, lane, at = d) => this.items.push({ kind, d: at, u: LANES[lane], side: lane > 1 || (lane === 1 && pick(2)) ? 1 : -1 });
      if (what < 2) add('sheep', shut[pick(2)]);
      else if (what < 4) { add('hump', open, d - 9); add('log', open); shut.forEach((l) => add('log', l)); } // fly over the lot
      else if (what < 7) shut.forEach((l) => add(pick(2) ? 'log' : 'hole', l));
      else add(pick(2) ? 'log' : 'hole', shut[pick(2)]);
      if (what >= 4 || pick(2)) for (let i = 0; i < 2; i++) add('mail', open, d + 5 + i * 4);
    }
    this.items.sort((a, b) => a.d - b.d);
  }
  get done() { return this.d >= LENGTH; }
  get air() { return this.up > 0 || this.vy > 0; }
  // Sheep wander on to the road as you come near.
  where(item) { return item.kind === 'sheep' ? item.u + item.side * max(0, min(6, (item.d - this.d) * 0.16)) : item.u; }
  hup() { // call to the horses for a burst of speed
    if (this.wait > 0 || this.done) return false;
    this.v = min(FAST + HUP, this.v + HUP);
    this.wait = 3;
    return true;
  }
  // Time passes. Returns what happened: 'log', 'hole', 'sheep', 'mail', 'hump' or 'land'.
  tick(dt, { x, y }) {
    const said = [];
    this.clock += dt;
    this.wait -= dt;
    this.hurt = max(0, this.hurt - dt);
    const off = abs(this.u) > EDGE, want = off ? SLOW : y > 0 ? FAST : y < 0 ? SLOW : CRUISE;
    this.v += (want - this.v) * min(1, dt * (this.v > want ? 0.9 : 0.7));
    const was = this.d;
    this.d += this.v * dt;
    if (!this.air) this.u += (x * TURN - lean(this.d) * this.v * 0.22) * dt; // bends push you wide
    this.u = max(-EDGE - 2.5, min(EDGE + 2.5, this.u));
    if (this.air) {
      this.vy -= GRAVITY * dt;
      this.up += this.vy * dt;
      if (this.up <= 0) { this.up = this.vy = 0; said.push('land'); }
    }
    for (const it of this.items) {
      if (it.gone || it.d <= was - 1 || it.d > this.d + 1) continue;
      if (abs(this.where(it) - this.u) > WIDE[it.kind]) continue;
      if (it.kind === 'mail') { if (this.up < 1.8) { it.gone = true; this.mail++; said.push('mail'); } continue; }
      if (this.air) continue;
      if (it.kind === 'hump') { it.gone = true; this.vy = 7; this.v = max(this.v, CRUISE); said.push('hump'); continue; }
      if (this.hurt) continue;
      it.gone = it.kind === 'log';
      this.hurt = 1.2; // a moment to recover
      this.v *= 0.45;
      this.bags = max(0, this.bags - 1);
      said.push(it.kind);
    }
    return said;
  }
  get quick() { return this.clock <= QUICK; }
  get pay() { return PAY.stage + this.bags * PAY.bag + Math.floor(this.mail * PAY.mail) + (this.quick ? PAY.quick : 0); }
}
