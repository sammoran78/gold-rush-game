// Licence hunts: a mounted trooper rides in, looks for you and asks for your paper.
import { horse } from './horse.js';
import { Skin } from '../world/shapes.js';

const { sin, cos, max, min, hypot, atan2, random, PI } = Math;
const angle = (a) => atan2(sin(a), cos(a));
export const WARNING = 9, LENGTH = 38, TIRED = 0.9, SIGHT = 12, REACH = 1.7, HIDE = 0.8;

export class Hunt {
  // world gives { H, solid, you, hidden(), slow(x, z), on: { warn, start, spot, lose, hoof, caught, end } }
  constructor(scene, rider, world) {
    Object.assign(this, { rider, w: world, horse: horse(), state: 'off', t: 0, x: 0, z: 0, v: 0, face: 0, gait: 0, hoof: 0, seen: 0, detour: 0, catches: 0 });
    this.horse.visible = rider.stand.visible = rider.shadow.visible = false;
    rider.shadow.scale.setScalar(0.9);
    this.skin = new Skin(this.horse);
    this.skin.visible = this.skin.frustumCulled = false;
    scene.add(this.skin);
  }
  get active() { return this.state !== 'off'; }
  get chasing() { return this.state === 'chase'; }
  warn() {
    if (this.active) return;
    this.state = 'warn';
    this.t = WARNING;
    this.w.on.warn();
  }
  start() {
    const { you } = this.w;
    let a = 0;
    for (let i = 0; i < 40; i++) { // ride in from the edge, well away from you and on dry land
      a = random() * PI * 2;
      this.x = sin(a) * 25;
      this.z = cos(a) * 25;
      if (hypot(this.x - you.x, this.z - you.z) > 20 && !this.w.slow(this.x, this.z)) break;
    }
    this.state = 'search';
    this.t = LENGTH;
    this.look(3);
    this.face = atan2(this.goal[0] - this.x, this.goal[1] - this.z);
    this.horse.visible = this.rider.stand.visible = this.rider.shadow.visible = true;
    this.w.on.start();
  }
  look(spread) { // choose somewhere to search near where you were last seen
    const { you } = this.w;
    this.goal = [you.x + (random() - 0.5) * 2 * spread, you.z + (random() - 0.5) * 2 * spread];
    const d = hypot(...this.goal);
    if (d > 24) this.goal = this.goal.map((v) => (v * 24) / d);
  }
  stop() { if (this.active) { this.state = 'off'; this.horse.visible = this.rider.stand.visible = this.rider.shadow.visible = false; } }
  leave() {
    if (this.state === 'leave') return;
    this.state = 'leave';
    this.t = 9;
    const d = hypot(this.x, this.z) || 1;
    this.goal = [(this.x / d) * 32, (this.z / d) * 32];
  }
  off() {
    this.state = 'off';
    this.horse.visible = this.rider.stand.visible = this.rider.shadow.visible = false;
    this.w.on.end();
  }
  move(dt) {
    if (!this.active) return;
    this.t -= dt;
    if (this.state === 'warn') return this.t <= 0 && this.start();
    const { you, H, solid, on } = this.w, gap = hypot(you.x - this.x, you.z - this.z), hidden = this.w.hidden();
    if (this.state !== 'leave') {
      if (this.t <= 0) this.leave();
      else if (gap < REACH + (hidden && this.chasing ? 0.6 : 0)) {
        if (!hidden || this.chasing) { this.catches++; on.caught(); return this.leave(); }
      } else if (this.chasing) {
        if ((hidden && gap > 3) || gap > SIGHT * 1.5) { this.state = 'search'; this.look(5); on.lose(); } else this.goal = [you.x, you.z];
      } else if (!hidden && gap < SIGHT) { this.state = 'chase'; this.goal = [you.x, you.z]; on.spot(); }
    } else if (this.t <= 0 || hypot(this.x, this.z) > 28) return this.off();
    let dx = this.goal[0] - this.x, dz = this.goal[1] - this.z;
    const d = hypot(dx, dz);
    if (this.state === 'search' && d < 1.2) { this.seen += dt; if (this.seen > 1.2) { this.seen = 0; this.look(9); } }
    let want = atan2(dx, dz);
    for (const o of solid) { // steer round trees and tents
      const ox = o.x - this.x, oz = o.z - this.z, q = hypot(ox, oz), off = angle(atan2(ox, oz) - want);
      if (q < o.r + 2.6 && Math.abs(off) < 1) want -= (off >= 0 ? 1 : -1) * (1.1 - Math.abs(off)) * 1.2;
    }
    const top = (this.chasing ? 5.6 * TIRED ** min(3, this.catches) : this.state === 'leave' ? 6 : 4.2) * (this.w.slow(this.x, this.z) ? 0.55 : 1);
    this.v += ((this.state === 'search' && d < 1.2 ? 0 : top) - this.v) * min(1, dt * 3);
    this.face += angle(want - this.face) * min(1, dt * 5);
    this.x += sin(this.face) * this.v * dt;
    this.z += cos(this.face) * this.v * dt;
    for (const o of solid) { const q = hypot(this.x - o.x, this.z - o.z), r = o.r + 0.55; if (q < r && q) { this.x = o.x + ((this.x - o.x) / q) * r; this.z = o.z + ((this.z - o.z) / q) * r; } }
    this.gait += this.v * dt;
    this.hoof -= this.v * dt;
    if (this.hoof < 0) { this.hoof = 1.7; on.hoof(max(0, 1 - gap / 24)); }
    this.y = H(this.x, this.z);
  }
  pose(t) {
    if (!this.horse.visible) { this.skin.visible = false; return; }
    const k = this.gait * 2.1, run = min(1, this.v / 4), bob = Math.abs(sin(k)) * 0.12 * run, y = (this.y ?? 0) + bob;
    this.horse.position.set(this.x, y, this.z);
    this.horse.rotation.set(sin(k) * 0.05 * run, this.face, 0, 'YXZ');
    this.horse.legs.forEach((l, i) => (l.rotation.x = sin(k + [0, 0.7, PI, PI + 0.7][i]) * 0.75 * run));
    this.skin.visible = true;
    this.horse.head.rotation.x = sin(k) * 0.1 * run + (run < 0.3 ? 0.15 : 0);
    this.skin.settle();
    this.rider.stand.position.set(this.x - sin(this.face) * 0.05, y + 0.78, this.z - cos(this.face) * 0.05);
    this.rider.root.rotation.y = this.face;
    this.rider.pose(t);
    this.rider.shadow.position.set(this.x, (this.y ?? 0) + 0.06, this.z);
  }
}
