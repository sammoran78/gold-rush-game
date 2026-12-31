// The bottom of a deep shaft: a grid of ground to dig through by candlelight. No graphics here.
export const SIZE = 9, MIDDLE = 4;
export const CANDLE = 50, LOW = 14; // seconds of light, and when it starts to gutter; made up for play
export const FLOOD = 8; // seconds lost when you break into water
export const REST = 90; // seconds before the next trip down
const HITS = { clay: 1, gravel: 2, nugget: 3, wet: 1, rock: Infinity, giant: Infinity };
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const FACT = {
  text: 'At Eureka, miners dug as deep as 120 feet, about 37 metres. The air at the bottom could turn hot and stale. In 1855 a digger wrote in his diary that they had to stop work “as the candles would not burn”.',
  sources: [['Eurekapedia', 'https://eurekapedia.org/Eureka_Lead'], ['Goldfields Guide', 'https://www.goldfieldsguide.com.au/blog/163/windsails']],
};

export class Shaft {
  constructor(random = Math.random) {
    const pick = (n) => Math.floor(random() * n);
    this.cells = Array.from({ length: SIZE * SIZE }, () => ({ kind: 'clay', gold: 0, hits: 1 }));
    this.candle = CANDLE;
    this.specks = 0;
    const set = (x, y, kind, gold = 0) => Object.assign(this.at(x, y), { kind, gold, hits: HITS[kind] ?? 0 });
    const far = (x, y) => Math.max(Math.abs(x - MIDDLE), Math.abs(y - MIDDLE));
    // Hard rock, never two pieces touching, so there is always a way round.
    for (let i = 0; i < 60; i++) {
      const x = 1 + pick(SIZE - 2), y = 1 + pick(SIZE - 2);
      if (far(x, y) > 1 && !this.round(x, y).some((c) => c.kind === 'rock')) set(x, y, 'rock');
    }
    // The old river bed: a winding seam of gravel, with a nugget at the end.
    let x = MIDDLE, y = MIDDLE, sx = pick(2) ? 1 : -1, sy = pick(2) ? 1 : -1, end = null;
    for (let i = 0; i < 40 && Math.max(x, y) < SIZE && Math.min(x, y) >= 0; i++) {
      if (far(x, y) > 1) { if (this.at(x, y).kind !== 'rock') { set(x, y, 'gravel', 2 + pick(4)); end = [x, y]; } }
      if (pick(2)) x += sx; else y += sy;
    }
    if (end) set(...end, 'nugget', 12 + pick(10));
    for (let i = 0, n = 0; i < 60 && n < 5; i++) {
      const wx = pick(SIZE), wy = pick(SIZE);
      if (far(wx, wy) > 1 && this.at(wx, wy).kind === 'clay') { set(wx, wy, 'wet'); n++; }
    }
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(MIDDLE + dx, MIDDLE + dy, 'open');
  }
  // Under Bakery Hill in 1858: a seam of gravel that leads to one giant nugget.
  static welcome(random = Math.random) {
    const s = new Shaft(random), side = () => (random() < 0.5 ? -1 : 1), [gx, gy] = [MIDDLE + 3 * side(), MIDDLE + 2 * side()];
    const set = (x, y, kind, gold = 0) => { if (s.at(x, y).kind !== 'open') Object.assign(s.at(x, y), { kind, gold, hits: HITS[kind] }); };
    s.cells.forEach((c) => { if (['gravel', 'nugget', 'wet'].includes(c.kind)) Object.assign(c, { kind: 'clay', gold: 0, hits: 1 }); });
    for (let x = MIDDLE, y = MIDDLE; x !== gx || y !== gy;) {
      if (y === gy || (x !== gx && random() < 0.6)) x += Math.sign(gx - x); else y += Math.sign(gy - y);
      set(x, y, 'gravel', 2);
    }
    for (const [dx, dy] of SIDES) if (s.at(gx + dx, gy + dy).kind === 'rock') set(gx + dx, gy + dy, 'clay');
    set(gx, gy, 'giant');
    s.giant = [gx, gy];
    return s;
  }
  get clear() { return SIDES.filter(([dx, dy]) => !this.solid(this.giant[0] + dx, this.giant[1] + dy)).length; } // sides dug away
  at(x, y) { return x >= 0 && y >= 0 && x < SIZE && y < SIZE ? this.cells[y * SIZE + x] : null; }
  round(x, y) { return [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => this.at(x + dx, y + dy))).filter(Boolean); }
  solid(x, y) { return this.at(x, y)?.kind !== 'open'; }
  // One swing of the pick. Returns what happened: 'open' (nothing there), 'rock', 'crack', or the kind that broke, with its gold.
  hit(x, y) {
    const c = this.at(x, y);
    if (!c || c.kind === 'rock') return { what: 'rock' };
    if (c.kind === 'giant') return { what: 'giant' };
    if (c.kind === 'open') return { what: 'open' };
    if (--c.hits > 0) return { what: 'crack' };
    const { kind, gold } = c;
    Object.assign(c, { kind: 'open', gold: 0 });
    this.specks += gold;
    if (kind === 'wet') this.candle = Math.max(1, this.candle - FLOOD);
    return { what: kind, gold };
  }
  // Time passes. Returns true at the moment the candle goes out.
  burn(dt) {
    const was = this.candle;
    this.candle = Math.max(0, was - dt);
    return was > 0 && !this.candle;
  }
  get low() { return this.candle < LOW; }
}
