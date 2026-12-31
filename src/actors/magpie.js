// A magpie guarding its nest. It swoops when you come near its tree. Jump at it to scare it off.
import * as THREE from 'three';
import { Skin, mesh, part, ball } from '../world/shapes.js';

const { sin, cos, max, min, hypot, atan2, random, PI } = Math;
const B = '#22242b', W = '#f6f4ec';
const SWOOPS = 3, PASS = 1.7; // seconds from the start of a swoop to your head
const NEST = 6.5; // how close to its tree is too close
const between = (a, b) => a + random() * (b - a);

export class Magpie {
  constructor(valley, on) { // on: { warn(), hit(), scared(), gone() }
    Object.assign(this, { valley, on, state: 'off', x: 0, y: 0, z: 0, face: 0, tilt: 0, n: 0, t: 0, shadow: valley.shadow(0.35) });
    this.rig = new THREE.Group();
    this.rig.add(mesh([
      part(ball(0.2, 9), B, [0, 0, 0], [0, 0, 0], [0.8, 0.75, 1.5]), part(ball(0.13, 8), B, [0, 0.12, 0.3]), part(ball(0.15, 8), W, [0, 0.12, 0.13], [0, 0, 0], [1, 0.8, 1.2]),
      part(new THREE.ConeGeometry(0.045, 0.24, 6), '#c9d2d6', [0, 0.1, 0.5], [PI / 2, 0, 0]), part(new THREE.ConeGeometry(0.13, 0.4, 6), W, [0, 0, -0.42], [-PI / 2, 0, 0], [1, 1, 0.3]), part(ball(0.02, 6), '#c96a3a', [0.1, 0.16, 0.38]), part(ball(0.02, 6), '#c96a3a', [-0.1, 0.16, 0.38]),
    ]));
    this.wings = [-1, 1].map((s) => {
      const w = new THREE.Group();
      w.add(mesh([part(ball(0.3, 7), B, [s * 0.32, 0, 0], [0, 0, 0], [1.3, 0.12, 0.62]), part(ball(0.14, 6), W, [s * 0.24, 0.02, 0.03], [0, 0, 0], [1.3, 0.2, 0.7])]));
      w.position.set(s * 0.1, 0.05, 0);
      this.rig.add(w);
      return w;
    });
    this.skin = new Skin(this.rig);
    this.skin.frustumCulled = false;
    valley.scene.add(this.skin);
    this.rest(30, 60);
    this.hide();
  }
  get active() { return this.state !== 'off'; }
  rest(a, b) { this.wait = between(a, b); }
  hide() { this.state = 'off'; this.skin.visible = this.shadow.visible = false; }
  begin(tree) {
    Object.assign(this, { nest: tree, n: 0 });
    this.skin.visible = this.shadow.visible = true;
    this.line(tree);
    this.on.warn();
  }
  line(from) { // the next swoop: from high on one side of you, over your head and up the other side
    this.state = 'swoop';
    this.t = 0;
    this.from = { x: from.x, z: from.z };
    this.met = false;
  }
  // `calm`: nothing more important is going on
  move(dt, you, calm) {
    if (this.state === 'off') {
      this.wait -= dt;
      if (this.wait > 0 || !calm) return;
      const tree = this.valley.standing.find(([x, z]) => hypot(x - you.x, z - you.z) < NEST);
      if (tree) this.begin({ x: tree[0], z: tree[1] });
      return;
    }
    this.t += dt;
    if (this.state === 'leave') {
      this.x += sin(this.face) * 9 * dt; this.z += cos(this.face) * 9 * dt; this.y += 5 * dt;
      this.tilt = -0.4;
      if (this.t > 3) { this.hide(); this.rest(70, 130); this.on.gone(); }
      return;
    }
    const k = this.t / PASS, ground = this.valley.height(you.x, you.z);
    if (k < 1) { // it follows you, so running won't shake it off
      const dx = you.x - this.from.x, dz = you.z - this.from.z;
      Object.assign(this, { x: this.from.x + dx * k, z: this.from.z + dz * k, y: ground + 1.95 + 4.6 * (1 - k) ** 2 * (0.4 + k), face: atan2(dx, dz), tilt: 0.45 * (1 - k) });
      this.end = this.face;
    } else {
      this.x += sin(this.end) * 8 * dt; this.z += cos(this.end) * 8 * dt; this.y += (k - 1) * 9 * dt;
      this.tilt = -0.35;
    }
    const near = hypot(this.x - you.x, this.z - you.z);
    if (you.air && near < 2.6 && you.at.y > ground + 0.25 && !this.met) return this.leave(true);
    if (!this.met && k >= 1) { this.met = true; this.on.hit(); }
    if (k > 1.9) {
      if (++this.n >= SWOOPS || hypot(you.x - this.nest.x, you.z - this.nest.z) > NEST * 2.4) return this.leave(false);
      this.line(this);
    }
  }
  leave(scared) { this.state = 'leave'; this.t = 0; if (scared) { this.face += PI * 0.6; this.on.scared(); } }
  pose(t) {
    if (!this.active) return;
    this.rig.position.set(this.x, this.y, this.z);
    this.rig.rotation.set(this.tilt, this.face, 0, 'YXZ');
    const flap = this.state === 'swoop' && this.t < PASS ? 0.5 + sin(t * 9) * 0.12 : sin(t * 24) * 0.8;
    this.wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * flap));
    this.rig.scale.setScalar(1.1);
    this.skin.settle();
    this.shadow.position.set(this.x, this.valley.height(this.x, this.z) + 0.05, this.z);
    this.shadow.scale.setScalar(max(0.15, min(0.5, 0.6 - this.y * 0.05)));
  }
}
