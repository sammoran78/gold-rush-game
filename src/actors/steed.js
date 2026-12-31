// Your own horse, once you can afford one. It waits where you leave it, and trots after you if you wander off.
import * as THREE from 'three';
import { horse } from './horse.js';
import { Skin } from '../world/shapes.js';
import { byCamp, WATER } from '../world/terrain.js';

const { sin, cos, min, max, abs, hypot, atan2, PI } = Math;
export const SEAT = 0.78; // how high you sit
const STAY = 4.5, FAR = 11, TROT = 5;

export class Steed {
  constructor(valley) {
    Object.assign(this, { valley, x: 0, z: 0, face: 0, v: 0, gait: 0, ridden: false, coming: false, last: new THREE.Vector3(), shadow: valley.shadow(0.62) });
    this.shadow.visible = false;
  }
  get here() { return !!this.skin?.visible; }
  show(owned) { // back at your camp
    if (owned && !this.skin) { this.rig = horse(); this.skin = new Skin(this.rig); this.skin.frustumCulled = false; this.valley.scene.add(this.skin); }
    this.ridden = this.coming = false;
    if (!this.skin) return;
    this.skin.visible = this.shadow.visible = owned;
    [this.x, this.z] = byCamp(-2.9, 1.6);
    this.face = 1.2;
    this.v = 0;
  }
  near(you) { return this.here && !this.ridden && hypot(this.x - you.x, this.z - you.z) < 2.3; }
  move(dt, you) {
    if (!this.here) return;
    if (this.ridden) {
      this.v = min(12, hypot(you.x - this.x, you.z - this.z) / max(dt, 0.001));
      Object.assign(this, { x: you.x, z: you.z, face: you.face });
    } else {
      const dx = you.x - this.x, dz = you.z - this.z, d = hypot(dx, dz);
      this.coming = d > (this.coming ? STAY : FAR);
      this.v += ((this.coming ? TROT : 0) - this.v) * min(1, dt * 4);
      if (this.coming) { const way = atan2(dx, dz) - this.face; this.face += atan2(sin(way), cos(way)) * min(1, dt * 4); }
      this.x += sin(this.face) * this.v * dt;
      this.z += cos(this.face) * this.v * dt;
      for (const o of this.valley.solid) {
        const q = hypot(this.x - o.x, this.z - o.z), r = o.r + 0.6;
        if (q < r && q) { this.x = o.x + ((this.x - o.x) / q) * r; this.z = o.z + ((this.z - o.z) / q) * r; }
      }
    }
    this.gait += this.v * dt;
  }
  pose(t, you) {
    if (!this.here) return;
    const { rig } = this, k = this.gait * 1.9, run = min(1, this.v / 4), floor = max(this.valley.height(this.x, this.z), WATER - 0.4), air = this.ridden && you.air;
    this.lift = abs(sin(k)) * 0.1 * run;
    rig.position.set(this.x, (this.ridden ? max(you.at.y, floor) : floor) + this.lift, this.z);
    rig.rotation.set(air ? -0.03 * you.vy : sin(k) * 0.05 * run, this.face, 0, 'YXZ');
    rig.legs.forEach((l, i) => (l.rotation.x = air ? [-0.9, -0.7, 0.8, 0.6][i] : sin(k + [0, 0.7, PI, PI + 0.7][i]) * 0.75 * run));
    rig.head.rotation.x = run > 0.2 ? sin(k) * 0.1 : 0.15 + max(0, sin(t * 0.5)) * 0.9; // it nibbles the grass while it waits
    this.skin.settle();
    this.shadow.position.set(this.x, floor + 0.04, this.z);
  }
}
