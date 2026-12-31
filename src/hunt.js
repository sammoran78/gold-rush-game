// Licence hunts: a mounted trooper rides in, looks for you and asks for your paper.
import * as THREE from 'three';
import { mesh, part, ball, cyl, box, cap } from './shapes.js';

const { sin, cos, max, min, hypot, atan2, random, PI } = Math;
const angle = (a) => atan2(sin(a), cos(a));
export const WARNING = 9, LENGTH = 38, SIGHT = 12, REACH = 1.7, HIDE = 0.8;

export function horse() {
  const C = '#7a4a2e', D = '#2f1d16', W = '#efe2c8', g = new THREE.Group();
  g.add(mesh([
    part(cap(0.34, 0.85), C, [0, 1.12, 0], [PI / 2, 0, 0]), part(ball(0.37, 12), C, [0, 1.16, -0.45]),
    part(cyl(0.17, 0.27, 0.8, 10), C, [0, 1.55, 0.68], [0.6, 0, 0]),
    part(box(0.07, 0.75, 0.2), D, [0, 1.68, 0.56], [0.6, 0, 0]),
    part(box(0.62, 0.07, 0.5), '#34486b', [0, 1.46, -0.02]), part(box(0.4, 0.1, 0.42), D, [0, 1.52, -0.02]),
    part(cap(0.075, 0.55), D, [0, 1.0, -0.88], [0.25, 0, 0]),
  ]));
  g.head = new THREE.Group();
  g.head.position.set(0, 1.92, 0.92);
  g.head.add(mesh([
    part(ball(0.18, 10), C), part(cyl(0.1, 0.16, 0.42, 9), C, [0, -0.1, 0.24], [-1.15, 0, 0]), part(ball(0.11, 9), D, [0, -0.19, 0.44]),
    part(box(0.07, 0.34, 0.02), W, [0, 0.0, 0.265], [-1.0, 0, 0]),
    ...[-1, 1].flatMap((s) => [part(new THREE.ConeGeometry(0.055, 0.17, 6), C, [s * 0.09, 0.22, -0.03]), part(ball(0.03, 6), '#150d0a', [s * 0.15, 0.04, 0.09])]),
  ]));
  g.legs = [[-0.2, 0.45], [0.2, 0.45], [-0.2, -0.5], [0.2, -0.5]].map(([x, z]) => {
    const l = new THREE.Group();
    l.position.set(x, 0.98, z);
    l.add(mesh([part(cyl(0.12, 0.07, 0.55, 8), C, [0, -0.25, 0]), part(cyl(0.06, 0.065, 0.42, 8), W, [0, -0.7, 0]), part(cyl(0.08, 0.1, 0.12, 8), D, [0, -0.92, 0.02])]));
    g.add(l);
    return l;
  });
  g.add(g.head);
  return g;
}

export class Hunt {
  // world gives { H, solid, you, hidden(), slow(x, z), on: { warn, start, spot, lose, hoof, caught, end } }
  constructor(scene, rider, blob, world) {
    Object.assign(this, { rider, blob, w: world, horse: horse(), state: 'off', t: 0, x: 0, z: 0, v: 0, face: 0, gait: 0, hoof: 0, seen: 0, detour: 0 });
    this.horse.visible = rider.stand.visible = blob.visible = false;
    scene.add(this.horse);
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
    this.horse.visible = this.rider.stand.visible = this.blob.visible = true;
    this.w.on.start();
  }
  look(spread) { // choose somewhere to search near where you were last seen
    const { you } = this.w;
    this.goal = [you.x + (random() - 0.5) * 2 * spread, you.z + (random() - 0.5) * 2 * spread];
    const d = hypot(...this.goal);
    if (d > 24) this.goal = this.goal.map((v) => (v * 24) / d);
  }
  leave() {
    if (this.state === 'leave') return;
    this.state = 'leave';
    this.t = 9;
    const d = hypot(this.x, this.z) || 1;
    this.goal = [(this.x / d) * 32, (this.z / d) * 32];
  }
  off() {
    this.state = 'off';
    this.horse.visible = this.rider.stand.visible = this.blob.visible = false;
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
        if (!hidden || this.chasing) { on.caught(); return this.leave(); }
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
    const top = (this.chasing ? 5.6 : this.state === 'leave' ? 6 : 4.2) * (this.w.slow(this.x, this.z) ? 0.55 : 1);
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
    if (!this.horse.visible) return;
    const k = this.gait * 2.1, run = min(1, this.v / 4), bob = Math.abs(sin(k)) * 0.12 * run, y = (this.y ?? 0) + bob;
    this.horse.position.set(this.x, y, this.z);
    this.horse.rotation.set(sin(k) * 0.05 * run, this.face, 0, 'YXZ');
    this.horse.legs.forEach((l, i) => (l.rotation.x = sin(k + [0, 0.7, PI, PI + 0.7][i]) * 0.75 * run));
    this.horse.head.rotation.x = sin(k) * 0.1 * run + (run < 0.3 ? 0.15 : 0);
    this.rider.stand.position.set(this.x - sin(this.face) * 0.05, y + 0.78, this.z - cos(this.face) * 0.05);
    this.rider.root.rotation.y = this.face;
    this.rider.pose(t);
    this.blob.position.set(this.x, (this.y ?? 0) + 0.06, this.z);
  }
}
