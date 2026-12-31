// Yabbies in the shallows. They flick away backwards when you come close, then stop to rest. Jump on one to catch it.
import * as THREE from 'three';
import { mesh, part, ball, toon } from '../world/shapes.js';
import { creekAt, WATER } from '../world/terrain.js';

const { sin, cos, max, min, hypot, atan2, random, PI } = Math;
const MOST = 3, SHY = 2.7, REACH = 1.1, FLICK = 0.32, REST = 1; // seconds of a flick, and of the rest after it
const SHELL = '#3f7f8c', CLAW = '#e0703a';
const spot = new THREE.Object3D();
const shape = () => mesh([
  part(ball(0.16, 8), SHELL, [0, 0.1, 0.02], [0, 0, 0], [0.8, 0.62, 1.5]),
  ...[0, 1, 2].map((i) => part(ball(0.12 - i * 0.02, 7), i % 2 ? SHELL : '#5a9ba6', [0, 0.09, -0.24 - i * 0.12], [0, 0, 0], [1, 0.55, 0.8])),
  part(ball(0.13, 6), CLAW, [0, 0.07, -0.6], [0, 0, 0], [1.4, 0.25, 0.8]),
  ...[-1, 1].flatMap((s) => [part(ball(0.11, 7), CLAW, [s * 0.2, 0.09, 0.42], [0, s * 0.3, 0], [0.7, 0.55, 1.5]), part(ball(0.05, 6), SHELL, [s * 0.17, 0.09, 0.25]), part(ball(0.035, 6), '#22242b', [s * 0.07, 0.2, 0.2])]),
]).geometry;

export class Yabbies {
  constructor(valley, on) { // on: { flick(yabby), caught(yabby) }
    Object.assign(this, { valley, on, all: [], left: 0 });
    this.mesh = new THREE.InstancedMesh(shape(), toon, MOST);
    this.mesh.frustumCulled = false;
    valley.scene.add(this.mesh);
  }
  stock(left, you) { // how many the creek has this year
    this.left = left;
    this.all = [];
    while (this.all.length < min(MOST, left)) this.all.push(this.hatch(you));
  }
  hatch(you) { // somewhere out of reach, near the camp's side of the creek
    let x;
    do x = -13 + random() * 24; while (you && hypot(x - you.x, creekAt(x) - you.z) < 5);
    return { x, z: creekAt(x) + 1 + random(), face: random() * 6, t: 9, away: 0, going: false };
  }
  near(you) { return this.all.some((y) => hypot(y.x - you.x, y.z - you.z) < 6); }
  move(dt, you) {
    for (const y of this.all) {
      y.t += dt;
      const dx = y.x - you.x, dz = y.z - you.z;
      if (y.going) {
        y.x += sin(y.away) * 5.5 * dt; y.z += cos(y.away) * 5.5 * dt;
        const c = creekAt(y.x);
        y.z = max(c - 2.1, min(c + 2.1, y.z));
        y.x = max(-19, min(19, y.x));
        if (y.t > FLICK) { y.going = false; y.t = 0; }
      } else if (!you.air && y.t > REST && hypot(dx, dz) < SHY) {
        Object.assign(y, { going: true, t: 0, away: atan2(dx, dz * 0.5) + (random() - 0.5) * 0.9 });
        y.face = y.away + PI; // tail first, claws up at you
        this.on.flick(y);
      }
    }
  }
  pounce(you) { // you have landed: is there one under you?
    const y = this.all.find((a) => hypot(a.x - you.x, a.z - you.z) < REACH);
    if (!y) return false;
    this.left--;
    this.all.splice(this.all.indexOf(y), 1);
    if (this.left > this.all.length) this.all.push(this.hatch(you));
    this.on.caught(y);
    return true;
  }
  pose(t) {
    this.mesh.count = this.all.length;
    this.mesh.visible = !!this.all.length;
    this.all.forEach((y, i) => {
      spot.position.set(y.x, max(this.valley.height(y.x, y.z), WATER - 0.05) + (y.going ? 0.12 : 0), y.z);
      spot.rotation.set(y.going ? -0.3 : 0, y.face + (y.going ? 0 : sin(t * 2 + i * 2) * 0.25), 0, 'YXZ');
      spot.scale.setScalar(1.7); // bigger than life, so you can spot one from the bank
      spot.updateMatrix();
      this.mesh.setMatrixAt(i, spot.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
