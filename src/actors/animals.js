// Your dog, who can smell gold and chases bushrangers, and the kangaroos.
import * as THREE from 'three';
import { toon, Skin, mesh, merge, part, ball, cyl, box, cap } from '../world/shapes.js';
import { model } from '../world/models.js';
import { WATER, inCamp, byCreek } from '../world/terrain.js';

const { sin, cos, max, min, abs, hypot, atan2, random, PI } = Math;
const angle = (a) => atan2(sin(a), cos(a));

export class Dog {
  constructor(valley, on) {
    Object.assign(this, { valley, on, x: 1.6, z: 3.6, face: PI, v: 0, wait: 3, hop: 0, happy: 0, spot: null, g: new THREE.Group(), shadow: valley.shadow(0.32) });
    const C = '#c98a4a', W = '#f2e2c2', D = '#4a2f22';
    this.g.add(mesh([
      part(cap(0.15, 0.34), C, [0, 0.4, 0], [PI / 2, 0, 0]), part(ball(0.13, 10), W, [0, 0.36, 0.2]),
      part(cyl(0.075, 0.1, 0.22, 9), C, [0, 0.54, 0.26], [0.7, 0, 0]),
    ]));
    this.head = new THREE.Group();
    this.head.position.set(0, 0.64, 0.34);
    this.head.add(mesh([
      part(ball(0.15, 12), C), part(ball(0.085, 10), W, [0, -0.04, 0.14], [0, 0, 0], [0.9, 0.8, 1.3]), part(ball(0.035, 8), D, [0, -0.01, 0.25]),
      ...[-1, 1].flatMap((s) => [part(ball(0.022, 6), '#241510', [s * 0.065, 0.045, 0.125]), part(new THREE.ConeGeometry(0.06, 0.16, 6), D, [s * 0.1, 0.15, -0.02], [0, 0, -s * 0.25])]),
    ]));
    this.tail = new THREE.Group();
    this.tail.position.set(0, 0.48, -0.28);
    this.tail.add(mesh([part(cap(0.035, 0.24), C, [0, 0.12, -0.06], [-0.5, 0, 0]), part(ball(0.045, 8), W, [0, 0.25, -0.13])]));
    this.legs = [[-0.09, 0.2], [0.09, 0.2], [-0.09, -0.18], [0.09, -0.18]].map(([x, z]) => {
      const l = new THREE.Group();
      l.position.set(x, 0.34, z);
      l.add(mesh([part(cyl(0.045, 0.035, 0.32, 7), C, [0, -0.16, 0]), part(ball(0.05, 7), W, [0, -0.31, 0.02])]));
      this.g.add(l);
      return l;
    });
    this.bandana = mesh([part(cyl(0.12, 0.14, 0.07, 10), '#d8432f', [0, 0.56, 0.27], [0.7, 0, 0]), part(new THREE.ConeGeometry(0.1, 0.16, 4), '#d8432f', [0, 0.47, 0.4], [PI - 0.3, 0, 0], [1, 1, 0.4])]);
    this.bandana.visible = false;
    this.trail = null; // something buried that it is leading you to
    this.g.add(this.head, this.tail, this.bandana);
    this.skin = new Skin(this.g);
    this.skin.frustumCulled = false;
    valley.scene.add(this.skin);
  }
  // foe: a bushranger to chase. seek: whether to lead you to gold.
  move(dt, you, face, spots, { foe, seek }) {
    this.wait -= dt;
    this.happy = max(0, this.happy - dt);
    if (this.happy) { this.v = 0; this.face += angle(atan2(you.x - this.x, you.z - this.z) - this.face) * min(1, dt * 8); return; }
    this.hop = max(0, this.hop - dt);
    if (foe || !seek || (this.spot && (this.spot.left <= 0 || hypot(this.spot.x - you.x, this.spot.z - you.z) > 26))) this.spot = null;
    if (!this.spot && seek && !foe) this.spot = spots.nearest(you.x, you.z);
    const near = hypot(this.x - you.x, this.z - you.z), lead = foe ? null : this.trail ?? this.spot;
    let to = [you.x + sin(face + 2.3) * 1.5, you.z + cos(face + 2.3) * 1.5]; // at heel
    if (foe) to = [foe.x, foe.z];
    else if (lead) { // stay in sight: run ahead, then wait for you
      const spot = [lead.x + 1.7, lead.z + 0.6];
      to = near > 9 && hypot(spot[0] - this.x, spot[1] - this.z) > 1 ? [this.x, this.z] : spot;
    }
    const dx = to[0] - this.x, dz = to[1] - this.z, d = hypot(dx, dz), go = d > (lead || foe ? 0.3 : 0.9);
    this.v += ((go ? min(6.6, 2 + d * 2) : 0) - this.v) * min(1, dt * 8);
    if (go) {
      this.face += angle(atan2(dx, dz) - this.face) * min(1, dt * 9);
      this.x += (dx / d) * min(d, this.v * dt);
      this.z += (dz / d) * min(d, this.v * dt);
    } else this.face += angle(atan2(you.x - this.x, you.z - this.z) - this.face) * min(1, dt * 5);
    for (const o of this.valley.solid) {
      const q = hypot(this.x - o.x, this.z - o.z), r = o.r + 0.3;
      if (q < r && q) { this.x = o.x + ((this.x - o.x) / q) * r + 0.02; this.z = o.z + ((this.z - o.z) / q) * r; }
    }
    if (lead && this.wait < 0 && near < 22) {
      this.wait = go ? 4 : 2.4;
      if (!go || near > 6) { this.hop = 0.3; this.on.bark(this); }
    }
  }
  pose(t) {
    const run = min(1, this.v / 4), ground = this.valley.height(this.x, this.z), hop = sin((this.hop / 0.3) * PI) * 0.3;
    this.g.position.set(this.x, max(ground, WATER - 0.2) + hop + abs(sin(t * 13)) * 0.07 * run, this.z);
    this.g.rotation.set(sin(t * 13) * 0.08 * run, this.face, 0);
    this.legs.forEach((l, i) => (l.rotation.x = sin(t * 13 + (i % 3 ? PI : 0)) * 0.8 * run));
    this.tail.rotation.z = sin(t * (this.happy ? 30 : 16)) * (this.happy ? 1 : 0.6);
    if (this.happy) this.g.rotation.z = sin(t * 9) * 0.12;
    this.head.rotation.x = hop ? -0.4 : sin(t * 2) * 0.06;
    this.shadow.position.set(this.x, ground + 0.05, this.z);
    this.skin.settle();
  }
}

const rooShape = merge([
  part(ball(0.34, 10), '#b98a5e', [0, 0.72, -0.05], [0.5, 0, 0], [0.8, 1.35, 0.9]), part(ball(0.2, 9), '#e6cfa6', [0, 0.78, 0.16], [0.4, 0, 0], [0.8, 1.4, 0.6]),
  part(cyl(0.08, 0.13, 0.36, 8), '#b98a5e', [0, 1.2, 0.2], [0.35, 0, 0]), part(ball(0.13, 9), '#b98a5e', [0, 1.42, 0.3], [0.3, 0, 0], [0.85, 0.9, 1.35]), part(ball(0.04, 6), '#3a261c', [0, 1.39, 0.47]),
  ...[-1, 1].flatMap((s) => [
    part(new THREE.ConeGeometry(0.05, 0.28, 6), '#a67a52', [s * 0.09, 1.64, 0.2], [-0.2, 0, -s * 0.25]), part(ball(0.02, 6), '#1c110c', [s * 0.095, 1.46, 0.36]),
    part(ball(0.18, 8), '#a67a52', [s * 0.2, 0.46, 0], [0, 0, 0], [0.6, 1.2, 1.1]), part(box(0.1, 0.07, 0.5), '#8a623f', [s * 0.2, 0.05, 0.12]), part(cyl(0.035, 0.03, 0.3, 6), '#8a623f', [s * 0.17, 0.88, 0.3], [0.9, 0, 0]),
  ]),
  part(new THREE.ConeGeometry(0.11, 1, 8), '#a67a52', [0, 0.32, -0.66], [-1.95, 0, 0]),
]);

export class Kangaroos {
  constructor(valley) {
    this.valley = valley;
    this.all = [[9, 7], [10.6, 8.2], [8.2, 9.4], [-14, 12], [-12.5, 13.4]].map(([x, z], i) => {
      const g = new THREE.Object3D();
      g.scale.setScalar(i % 2 ? 0.8 : 1.05);
      return { x, z, g, face: i, t: i * 0.3, fear: 0, shadow: valley.shadow(0.45) };
    });
    this.herd = new THREE.InstancedMesh(rooShape, toon, this.all.length); // drawn together
    this.herd.frustumCulled = false;
    valley.scene.add(this.herd);
  }
  startle(at) { for (const r of this.all) if (hypot(r.x - at.x, r.z - at.z) < 12) { r.fear = 2.2; r.face = atan2(r.x - at.x, r.z - at.z); } }
  show(n) { this.all.forEach((r, i) => { r.g.visible = r.shadow.visible = i < n; }); this.herd.count = n; }
  move(dt, you) {
    for (const r of this.all) {
      if (!r.g.visible) continue;
      if (hypot(r.x - you.x, r.z - you.z) < 6.5) { r.fear = 2.2; r.face = atan2(r.x - you.x, r.z - you.z) + sin(r.t * 3) * 0.3; }
      r.fear = max(0, r.fear - dt);
      r.t += dt;
      const hop = r.fear > 0 || r.t % 7 < 1.1, k = (r.t * 2.1) % 1;
      if (hop) {
        const v = r.fear > 0 ? 7 : 1.6;
        r.x += sin(r.face) * v * dt;
        r.z += cos(r.face) * v * dt;
        if (hypot(r.x, r.z) > 24 || inCamp(r.x, r.z) || byCreek(r.x, r.z, 3.5)) { r.face += 9.6 * dt; r.x += (3 - r.x) * dt * 0.4; r.z += (8 - r.z) * dt * 0.4; }
      } else if (random() < dt * 0.1) r.face += random() * 2 - 1;
      const ground = this.valley.height(r.x, r.z);
      r.g.position.set(r.x, ground + (hop ? sin(k * PI) * (r.fear > 0 ? 1.1 : 0.35) : 0), r.z);
      r.g.rotation.set(hop ? cos(k * PI) * -0.28 : 0.12 + sin(r.t * 1.3) * 0.08, r.face, 0, 'YXZ');
      r.shadow.position.set(r.x, ground + 0.04, r.z);
      r.g.updateMatrix();
    }
    this.all.forEach((r, i) => this.herd.setMatrixAt(i, r.g.matrix));
    this.herd.instanceMatrix.needsUpdate = true;
  }
}

// A runaway sheep. It trots away from you, so get behind it and drive it to the camp.
export class Sheep {
  constructor(valley) {
    Object.assign(this, { valley, x: 0, z: 0, face: 0, v: 0, out: false, m: new THREE.Mesh(model('sheep').geo, toon), shadow: valley.shadow(0.42) });
    valley.scene.add(this.m);
    this.show(false);
  }
  show(out) { this.out = this.m.visible = this.shadow.visible = out; }
  move(dt, you) {
    if (!this.out) return;
    const dx = this.x - you.x, dz = this.z - you.z, d = hypot(dx, dz) || 1, scared = d < 4.6;
    if (scared) { // mostly straight away from you, leaning towards home
      const hx = -7 - this.x, hz = 0 - this.z, h = hypot(hx, hz) || 1, way = atan2(dx / d + (hx / h) * 0.45, dz / d + (hz / h) * 0.45);
      this.face += angle(way - this.face) * min(1, dt * 6);
    }
    this.v += ((scared ? 4.3 : 0) - this.v) * min(1, dt * 5);
    this.x += sin(this.face) * this.v * dt;
    this.z += cos(this.face) * this.v * dt;
    for (const o of this.valley.solid) {
      const q = hypot(this.x - o.x, this.z - o.z), r = o.r + 0.45;
      if (q < r && q) { this.x = o.x + ((this.x - o.x) / q) * r; this.z = o.z + ((this.z - o.z) / q) * r; }
    }
    const far = hypot(this.x, this.z), bank = byCreek(this.x, this.z, 3.2);
    if (far > 23) { this.x *= 23 / far; this.z *= 23 / far; }
    if (bank) this.z += dt * 5;
  }
  pose(t) {
    if (!this.out) return;
    const run = min(1, this.v / 3), y = this.valley.height(this.x, this.z);
    this.m.position.set(this.x, y + abs(sin(t * 11)) * 0.16 * run, this.z);
    this.m.rotation.set(0, this.face + 1.07, sin(t * 11) * 0.09 * run);
    this.shadow.position.set(this.x, y + 0.04, this.z);
  }
}
