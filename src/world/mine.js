// Underground: its own small scene, so the valley costs nothing while you are down here.
import * as THREE from 'three';
import { toon, merge, part, box, ball, cyl } from './shapes.js';
import { Pointer } from './pointer.js';
import { Shaft, SIZE, MIDDLE, CANDLE } from '../core/shaft.js';

const { sin, cos, max, min, floor, round, abs, atan2, PI } = Math;
const S = 1.9, HIGH = 1.55; // the size of one block
const angle = (a) => atan2(sin(a), cos(a));
const mid = (i) => (i - MIDDLE) * S;
const cell = (v) => round(v / S) + MIDDLE;

// The usual toon shading, but lit by your candle
const lamp = toon.clone();
lamp.defines = { LAMP: 1 };
lamp.uniforms = { ...toon.uniforms, lamp: { value: new THREE.Vector4() } };

const flecks = (n, colour, r) => Array.from({ length: n }, (_, i) => {
  const a = i * 2.4, top = i % 3 === 0;
  return part(ball(r * (0.8 + (i % 3) * 0.3), 6), colour, top ? [sin(a) * 0.6, HIGH, cos(a) * 0.6] : [i % 2 ? sin(a) * 0.7 : 0.93 * (i % 4 ? 1 : -1), 0.3 + ((i * 0.37) % 1), i % 2 ? 0.93 : sin(a) * 0.7]);
});
const block = (colour, top, extra = []) => merge([part(box(S, HIGH, S), colour, [0, HIGH / 2, 0]), part(box(S * 0.96, 0.05, S * 0.96), top, [0, HIGH, 0]), ...extra]);
const SHAPES = {
  clay: () => block('#a8693c', '#bd7c49', [part(ball(0.16, 6), '#8f5631', [0.5, HIGH, 0.3], [0, 0, 0], [1.4, 0.4, 1]), part(ball(0.12, 6), '#8f5631', [-0.4, HIGH, -0.5], [0, 0, 0], [1.4, 0.4, 1])]),
  gravel: () => block('#8f8472', '#a89c86', [...flecks(9, '#d8ccb2', 0.11), ...flecks(7, '#ffcf3f', 0.09).map((g) => g.rotateY(0.9))]),
  nugget: () => block('#8f8472', '#a89c86', [part(ball(0.42, 9), '#ffc93c', [0.1, HIGH + 0.05, 0.1], [0, 0, 0], [1.2, 0.7, 1]), part(ball(0.28, 8), '#ffdf7a', [-0.3, HIGH, 0.4]), part(ball(0.3, 8), '#ffc93c', [0.2, 0.8, 0.9])]),
  wet: () => block('#5f5a56', '#4f7f8a', [part(cyl(0.03, 0.05, 0.9, 6), '#7fc2c9', [0.4, 0.7, 0.96]), part(cyl(0.03, 0.05, 0.6, 6), '#7fc2c9', [-0.3, 0.9, 0.96])]),
  giant: () => merge([part(box(S, 0.1, S), '#6f4327', [0, -0.05, 0]), part(box(S * 0.7, 0.5, S * 0.7), '#8f8472', [0, 0.25, 0]), ...[[0, 0.95, 0, 0.72], [0.45, 0.8, 0.2, 0.5], [-0.45, 0.85, -0.1, 0.55], [0.1, 1.35, -0.2, 0.48], [-0.2, 0.7, 0.45, 0.48]].map(([x, y, z, r], i) => part(ball(r, 9), ['#ffc93c', '#ffb82a', '#ffd95c'][i % 3], [x, y, z], [i, i, 0], [1, 0.85, 0.95]))]),
  rock: () => block('#565059', '#6b6470', [part(ball(0.5, 7), '#6b6470', [0.2, HIGH, -0.2], [0, 0, 0], [1.2, 0.5, 1]), part(ball(0.35, 7), '#7b7480', [-0.5, HIGH, 0.4], [0, 0, 0], [1, 0.5, 1])]),
  open: () => part(box(S, 0.1, S), '#6f4327', [0, -0.05, 0]),
};

export class Mine {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#140b08');
    this.meshes = Object.fromEntries(Object.entries(SHAPES).map(([kind, make]) => {
      const m = new THREE.InstancedMesh(make(), lamp, 160);
      m.frustumCulled = false;
      this.scene.add(m);
      return [kind, m];
    }));
    const rope = new THREE.Mesh(merge([part(cyl(0.04, 0.04, 9, 6), '#cdb07a', [0, 5.2, 0]), part(cyl(0.34, 0.26, 0.55, 10), '#8d5f38', [0, 0.45, 0]), part(cyl(0.36, 0.36, 0.06, 10), '#6b7378', [0, 0.62, 0])]), lamp);
    rope.position.set(0, 0, -0.55);
    this.scene.add(rope);
    this.pointer = new Pointer(this.scene);
    this.eye = new THREE.Vector3();
  }
  get giant() { return this.shaft.giant.map(mid); }
  enter(you, shaft = new Shaft()) {
    this.shaft = shaft;
    this.scene.add(you.person.stand);
    you.at.set(0, 0, 0.35);
    you.face = 0;
    Object.assign(you, { swing: 0, slam: 0, warm: 0, air: false, squash: 0, vy: 0, moving: false, digging: false });
    this.draw();
    this.t = 0;
    this.eye.set(0, 13, 5);
  }
  draw() { // which block goes where; only needed when one breaks
    const n = {}, m = new THREE.Matrix4();
    const add = (kind, x, y) => { n[kind] ??= 0; this.meshes[kind].setMatrixAt(n[kind]++, m.makeTranslation(mid(x), 0, mid(y))); };
    for (let y = -1; y <= SIZE; y++) for (let x = -1; x <= SIZE; x++) add(this.shaft.at(x, y)?.kind ?? 'rock', x, y);
    for (const [kind, mesh] of Object.entries(this.meshes)) { mesh.count = n[kind] ?? 0; mesh.instanceMatrix.needsUpdate = true; }
  }
  atRope(you) { return max(abs(you.x), abs(you.z)) < S * 0.75; }
  // Walk between the blocks and swing at whatever is in front. `strike(result, x, z)` hears about each hit.
  move(dt, you, { steer, dig }, strike) {
    this.t += dt;
    const { at } = you, blocked = (x, z) => [-0.36, 0.36].some((a) => [-0.36, 0.36].some((b) => this.shaft.solid(cell(x + a), cell(z + b))));
    const digging = dig || you.swing > 0;
    you.moving = !!(steer.x || steer.y) && !digging;
    if (steer.x || steer.y) {
      const want = PI + atan2(-steer.x, steer.y);
      you.face += angle(want - you.face) * min(1, dt * 14);
      if (you.moving) {
        const v = 4.8 * dt, x = at.x + sin(want) * v, z = at.z + cos(want) * v;
        if (!blocked(x, at.z)) at.x = x; else if (!steer.x) at.x += (mid(cell(at.x)) - at.x) * min(1, dt * 8);
        if (!blocked(at.x, z)) at.z = z;
        else if (!steer.x) at.x += (mid(cell(at.x)) - at.x) * min(1, dt * 8); // slide into line with the gap
        if (steer.x && !steer.y) at.z += (mid(cell(at.z)) - at.z) * min(1, dt * 5);
        you.run += dt * 1.2;
      }
    }
    if (digging) {
      you.swing += dt * 2.3 * you.strength;
      if (you.swing > 0.22 && !you.bitten) {
        you.bitten = true;
        const side = round(you.face / (PI / 2)) * (PI / 2), x = cell(at.x) + round(sin(side)), y = cell(at.z) + round(cos(side));
        const result = this.shaft.hit(x, y);
        strike(result, mid(x), mid(y));
        if (!['rock', 'open', 'crack', 'giant'].includes(result.what)) this.draw();
      }
      if (you.swing >= 1) { you.swing = 0; you.bitten = false; }
    }
    you.digging = digging;
  }
  look(camera, dt, you, shake) { // from high up behind, so the blocks never hide you
    this.eye.lerp(new THREE.Vector3(you.x * 0.94, 7.4, you.z + 4.9), min(1, dt * 6));
    camera.position.copy(this.eye);
    camera.position.x += (Math.random() - 0.5) * shake;
    camera.lookAt(this.eye.x, 0.4, this.eye.z - 6);
    camera.updateMatrixWorld();
    const { candle, low } = this.shaft, wave = floor(this.t * 9), flicker = low ? (wave % 3) * 0.5 : (wave % 4) * 0.08;
    lamp.uniforms.lamp.value.set(you.x, 1.2, you.z, max(2.2, 3.8 + 2.4 * min(1, candle / (CANDLE * 0.7)) - flicker));
  }
}
