// A flock of cockatoos that feeds on the ground and bursts into the air when you run at it.
import * as THREE from 'three';
import { toon, merge, part, ball } from '../world/shapes.js';
import { inCamp, byCreek } from '../world/terrain.js';

const { sin, cos, hypot, atan2, random, max, min, abs, PI } = Math;
const W = '#fbf7ea', N = 9;
const body = merge([
  part(ball(0.15, 8), W, [0, 0.2, 0], [0.5, 0, 0], [0.85, 0.85, 1.5]), part(ball(0.095, 8), W, [0, 0.39, 0.17]), part(ball(0.04, 6), '#3a3533', [0, 0.37, 0.27], [0, 0, 0], [0.8, 1.1, 1]),
  part(new THREE.ConeGeometry(0.045, 0.2, 5), '#f4c531', [0, 0.51, 0.1], [-0.7, 0, 0]), part(new THREE.ConeGeometry(0.09, 0.3, 5), W, [0, 0.12, -0.3], [-1.9, 0, 0], [1, 1, 0.4]),
]);
const wing = merge([part(ball(0.2, 6), W, [0.22, 0, -0.02], [0, 0.2, 0], [1.25, 0.12, 0.6])]);

export class Cockatoos {
  constructor(valley, on) { // on: { fly() }
    this.valley = valley;
    this.on = on;
    this.bodies = new THREE.InstancedMesh(body, toon, N);
    this.wings = new THREE.InstancedMesh(wing, toon, N * 2);
    this.bodies.frustumCulled = this.wings.frustumCulled = false;
    valley.scene.add(this.bodies, this.wings);
    this.birds = Array.from({ length: N }, (_, i) => ({ dx: sin(i * 2.4) * (0.5 + i * 0.22), dz: cos(i * 2.4) * (0.5 + i * 0.22), face: i * 1.7, o: new THREE.Object3D(), w: new THREE.Object3D() }));
    this.settle();
  }
  settle(away = { x: 0, z: 3 }) { // land somewhere open, well away from you
    const { valley } = this;
    for (let i = 0; i < 200; i++) {
      this.x = random() * 38 - 19;
      this.z = random() * 38 - 19;
      if (hypot(this.x, this.z) < 20 && hypot(this.x - away.x, this.z - away.z) > 11 && !inCamp(this.x, this.z, 9) && !byCreek(this.x, this.z, 5) && !valley.solid.some((o) => hypot(o.x - this.x, o.z - this.z) < o.r + 2.4)) break;
    }
    this.up = 0; // seconds since they took off, or 0
  }
  move(dt, you) {
    if (this.up) { this.up += dt; if (this.up > 9) this.settle(you); } else if (hypot(this.x - you.x, this.z - you.z) < 5.5) {
      this.up = 0.01;
      this.way = atan2(this.x - you.x, this.z - you.z);
      this.on.fly();
    }
  }
  pose(t) {
    const { valley, up } = this, flap = up ? sin(t * 26) : 0;
    this.birds.forEach((b, i) => {
      const k = max(0, up - (i % 4) * 0.12), out = k * (4.2 + (i % 3) * 0.7), a = (this.way ?? 0) + (i - N / 2) * 0.09;
      const x = this.x + b.dx + sin(a) * out, z = this.z + b.dz + cos(a) * out;
      const y = up ? valley.height(this.x, this.z) + min(16, k * 2 + k * k * 0.45) : valley.height(x, z);
      const peck = up ? 0 : max(0, sin(t * 3 + i * 1.9)) * 0.7;
      b.o.position.set(x, y, z);
      b.o.rotation.set(up ? 0.35 : peck, up ? a : b.face + sin(t * 0.4 + i) * 0.4, 0, 'YXZ');
      b.o.updateMatrix();
      this.bodies.setMatrixAt(i, b.o.matrix);
      for (const s of [0, 1]) { // the second wing is the first one turned round
        b.w.position.set(0, 0.26, 0);
        b.w.rotation.set(0, s ? PI : 0, up ? (flap * 0.8 + 0.1) : -1.35);
        b.w.scale.setScalar(up ? 1.25 : 0.7);
        b.w.updateMatrix();
        this.wings.setMatrixAt(i * 2 + s, b.w.matrix.premultiply(b.o.matrix));
      }
    });
    this.bodies.instanceMatrix.needsUpdate = this.wings.instanceMatrix.needsUpdate = true;
  }
}
