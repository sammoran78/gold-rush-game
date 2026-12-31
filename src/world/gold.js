// Where the gold is hidden. A worked-out spot moves somewhere fresh, so there is always more to find.
import { inCamp, byCreek, onRoad, HILL, COACH, HOME } from './terrain.js';

const { hypot, random } = Math;
const EACH = 16, COUNT = 7; // specks in one spot, and how many spots at once
const RULES = { big: { each: 26 }, many: { count: 12 } }; // how you voted in 1855
export class GoldSpots {
  constructor(valley) { this.valley = valley; this.spots = []; }
  reset(first, rule) { // `first` is an easy one near the start
    const { each = EACH, count = COUNT } = RULES[rule] ?? {};
    this.each = each;
    this.spots = Array.from({ length: count }, () => ({ x: 0, z: 0, left: 0 }));
    this.spots.forEach((g) => this.move(g));
    if (first) Object.assign(this.spots[0], first, { left: this.each });
  }
  // A fresh spot of ground, clear of everything, or null.
  somewhere(g = { x: 99, z: 99 }) {
    const { land, solid } = this.valley;
    for (let i = 0; i < 400; i++) {
      const x = random() * 40 - 20, z = random() * 40 - 20;
      if (hypot(x, z) > 21 || inCamp(x, z) || byCreek(x, z, 5) || onRoad(x, z, 2) || hypot(x - HILL.x, z - HILL.z) < 5 || hypot(x - COACH.x, z - COACH.z) < 5 || hypot(x - HOME.x, z - HOME.z) < 5.5) continue;
      if (hypot(x - g.x, z - g.z) < 7 || land.depth(x, z) > 0.1 || this.spots.some((o) => o !== g && o.left && hypot(o.x - x, o.z - z) < 5)) continue;
      if (solid.some((o) => hypot(o.x - x, o.z - z) < o.r + 1.6)) continue;
      return { x, z };
    }
    return null;
  }
  move(g) {
    const to = this.somewhere(g);
    return Object.assign(g, to, { left: to ? this.each : 0 });
  }
  at(x, z) { return this.spots.find((g) => g.left > 0 && hypot(g.x - x, g.z - z) < 2.6); }
  nearest(x, z) { return this.spots.filter((g) => g.left > 0).sort((a, b) => hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z))[0] ?? null; }
}
