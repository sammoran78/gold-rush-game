// The coach road: its own small scene, so the valley costs nothing while you drive.
import * as THREE from 'three';
import { toon, merge, part, place, box, ball, cyl, Skin } from './shapes.js';
import { model } from './models.js';
import { horse } from '../actors/horse.js';
import { bend, lean, rise, LENGTH, EDGE, BAGS } from '../core/drive.js';

const { sin, cos, min, abs, atan2, PI } = Math;
const AHEAD = 95, BEHIND = 14, STEP = 3; // metres of road that are drawn
const heading = (d) => atan2(lean(d), -1);
const bank = (u, d) => (abs(u) < EDGE + 1 ? 0 : (abs(u) - EDGE - 1) * 0.13 + sin(d * 0.09 + u) * 0.5 * min(1, (abs(u) - EDGE - 1) / 6));
const at = (d, u = 0) => [bend(d) + u, rise(d) + bank(u, d), -d];
const turned = (geo) => geo.clone().rotateY(PI / 2); // models face along x; the road runs along z

// The ground, as one long ribbon
function ground() {
  const across = [-46, -26, -14, -8, -EDGE - 0.8, -EDGE + 0.4, -1.5, -0.9, 0.9, 1.5, EDGE - 0.4, EDGE + 0.8, 8, 14, 26, 46];
  const ink = ['#93984e', '#a2a050', '#aea453', '#b99a4e', '#cf8f50', '#d99a5c', '#b87842', '#dba064', '#b87842', '#d99a5c', '#cf8f50', '#b99a4e', '#aea453', '#a2a050', '#93984e'].map((c) => new THREE.Color(c));
  const p = [], c = [], dirt = new THREE.Color('#d08a4e');
  for (let d = -30; d < LENGTH + 120; d += STEP) for (let i = 0; i < across.length - 1; i++) {
    const [a, b] = [across[i], across[i + 1]], q = [at(d, a), at(d, b), at(d + STEP, a), at(d + STEP, b)], side = i < 4 || i > 10, k = side && sin(d * 0.21 + i * 1.9) + sin(d * 0.07 + i * 4) > 0.75 ? dirt : ink[i], shade = 1 + sin(d * 1.7 + i * 2.3) * 0.045;
    for (const n of [0, 1, 2, 1, 3, 2]) { p.push(...q[n]); c.push(k.r * shade, k.g * shade, k.b * shade); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, toon);
}
const wood = '#7a5236';
const SHAPES = {
  log: () => merge([part(cyl(0.3, 0.34, 2.7, 9), wood, [0, 0.3, 0], [0, 0, PI / 2]), ...[-1.36, 1.36].map((x) => part(cyl(0.25, 0.25, 0.03, 9), '#d9b98c', [x, 0.3, 0], [0, 0, PI / 2])), part(cyl(0.07, 0.1, 0.6, 6), wood, [0.5, 0.65, 0], [0.3, 0, 0.5])]),
  hole: () => merge([part(cyl(1.25, 1.25, 0.04, 14), '#8a5230', [0, 0.02, 0]), part(cyl(1, 1, 0.04, 14), '#5b3a22', [0, 0.04, 0]), part(cyl(0.75, 0.75, 0.04, 12), '#7fa3a0', [0.1, 0.06, 0.1])]),
  hump: () => merge([part(ball(1.7, 14), '#c57f43', [0, -0.15, 0], [0, 0, 0], [1, 0.38, 0.9]), ...[-0.5, 0, 0.5].map((x) => part(box(0.3, 0.03, 0.9), '#ffd15c', [x, 0.52 - abs(x) * 0.12, 0], [0, 0, -x * 0.25]))]),
  mail: () => merge([part(ball(0.46, 10), '#fff3d2', [0, 0.85, 0], [0, 0, 0], [1, 1.15, 0.8]), part(cyl(0.47, 0.47, 0.2, 12), '#d8432f', [0, 0.85, 0], [0, 0, 0], [1.02, 1, 0.83]), part(cyl(0.2, 0.26, 0.26, 8), '#fff3d2', [0, 1.42, 0]), part(cyl(0.21, 0.21, 0.08, 8), '#d8432f', [0, 1.34, 0])]),
  sheep: () => turned(model('sheep').geo).rotateY(PI / 2),
};
const ROOM = { grass: 60,  log: 14, hole: 12, hump: 5, mail: 16, sheep: 5, gum: 26, tall: 26, rock: 24 };

export class Road {
  constructor(valley) {
    this.valley = valley;
    this.scene = new THREE.Scene();
    this.scene.add(ground());
    const { gum, tall, rock, grass } = valley.shapes;
    this.meshes = Object.fromEntries(Object.entries({ ...Object.fromEntries(Object.entries(SHAPES).map(([k, make]) => [k, make()])), gum, tall, rock, grass }).map(([kind, geo]) => {
      const m = new THREE.InstancedMesh(geo, toon, ROOM[kind]);
      m.frustumCulled = false;
      this.scene.add(m);
      return [kind, m];
    }));
    // Bush on both sides
    this.bush = [];
    for (let i = 0; i * 4.4 < LENGTH + 110; i++) {
      const side = i % 2 ? 1 : -1, r = abs(sin(i * 12.9)), u = side * (8.2 + r * 15), d = i * 4.4;
      if (d < LENGTH - 6 || d > LENGTH + 14 || side < 0) this.bush.push({ kind: ['gum', 'tall', 'gum', 'tall', 'rock'][i % 5], d, u, s: 1.2 + r * 0.7, r: i });
    }
    for (let i = 0; i * 1.7 < LENGTH + 100; i++) this.bush.push({ kind: 'grass', d: i * 1.7, u: (i % 2 ? 1 : -1) * (5.8 + abs(sin(i * 7.7)) * 6), s: 1.4 + abs(sin(i)), r: i });
    // The changing station at the end
    const inn = new THREE.Mesh(turned(model('home3').geo).rotateY(PI), toon), tired = new THREE.Mesh(model('stall').geo, toon);
    inn.position.set(...at(LENGTH + 6, 9));
    tired.position.set(...at(LENGTH + 1, 8));
    this.scene.add(inn, tired);
    // The coach, its luggage and its horses
    this.coach = new THREE.Group();
    this.coach.add(new THREE.Mesh(model('coach').geo, toon));
    this.bags = new THREE.InstancedMesh(merge([part(box(0.42, 0.3, 0.6), '#ffffff', [0, 0.15, 0]), part(box(0.44, 0.05, 0.62), '#5b3a22', [0, 0.15, 0])]), toon, BAGS);
    this.bags.frustumCulled = false;
    [[-0.5, 1.7, -0.3], [-0.5, 1.7, 0.32], [0.05, 1.7, 0.3], [0.05, 1.7, -0.32], [-0.35, 2, 0]].forEach(([x, y, z], i) => {
      this.bags.setMatrixAt(i, place([x, y, z], [0, [0.1, -0.15, 0.2, 0, 0.3][i], 0]));
      this.bags.setColorAt(i, new THREE.Color(['#a8503c', '#4f7f9a', '#d9a441', '#6f8a3c', '#8d5f8a'][i]));
    });
    this.bags.instanceMatrix.needsUpdate = true;
    this.coach.add(this.bags);
    this.horses = [-0.55, 0.55].map((side) => {
      const h = horse(), skin = new Skin(h);
      skin.frustumCulled = false;
      this.scene.add(skin);
      return { h, skin, side };
    });
    this.scene.add(this.coach);
    this.eye = new THREE.Vector3();
    this.aim = new THREE.Vector3();
    this.seat = new THREE.Vector3();
  }
  height(x, z) { return rise(-z) + bank(x - bend(-z), -z); }
  enter(drive, you) {
    this.drive = drive;
    this.scene.add(this.valley.backdrop, you.person.stand);
    this.valley.backdrop.children[1].scale.setScalar(1.75); // push the hills back, clear of the road
    this.jolt = 0;
    this.pose(0, you);
    this.look(null, 1);
  }
  leave() {
    this.valley.backdrop.children[1].scale.setScalar(1);
    this.valley.backdrop.position.set(0, 0, 0);
    this.valley.scene.add(this.valley.backdrop);
  }
  // Only what is near you is drawn; the rest of the road waits its turn.
  fill() {
    const { drive } = this, n = {}, near = (i) => i.d > drive.d - BEHIND && i.d < drive.d + AHEAD;
    const add = ({ kind, d, u, s = 1, r = 0 }, lift = 0) => {
      n[kind] ??= 0;
      if (n[kind] >= ROOM[kind]) return;
      const [x, y, z] = at(d, u);
      this.meshes[kind].setMatrixAt(n[kind]++, place([x, y + lift, z], [0, r, 0], [s, s, s]));
    };
    for (const b of this.bush) if (near(b)) add(b);
    for (const i of drive.items) if (!i.gone && near(i)) add({ kind: i.kind, d: i.d, u: drive.where(i), r: i.kind === 'sheep' ? (i.side > 0 ? PI : 0) : i.kind === 'mail' ? drive.clock * 3 : heading(i.d) }, i.kind === 'sheep' ? abs(sin(drive.clock * 9)) * 0.15 : i.kind === 'mail' ? sin(drive.clock * 5) * 0.1 : 0);
    for (const [kind, m] of Object.entries(this.meshes)) { m.count = n[kind] ?? 0; m.instanceMatrix.needsUpdate = true; }
  }
  pose(t, you) {
    const { drive, coach } = this, { d, u, up } = drive, h = heading(d), run = min(1, drive.v / 8);
    const [x, y, z] = at(d, u), rattle = up ? 0 : sin(d * 1.9) * 0.03 * run;
    coach.position.set(x, y + up + abs(rattle), z);
    coach.rotation.set(sin(d * 1.3) * 0.025 * run + this.jolt * sin(t * 40) * 0.12, h - PI / 2, min(0.25, drive.vy * 0.03) + rattle, 'YXZ');
    this.bags.count = drive.bags;
    coach.updateMatrixWorld();
    this.seat.set(0.95, 1.62, 0).applyMatrix4(coach.matrixWorld);
    you.at.copy(this.seat).add({ x: 0, y: -0.42, z: 0 });
    you.person.root.rotation.y = h;
    you.person.root.scale.setScalar(1.05);
    you.person.action = 'ride';
    you.person.pose(t);
    for (const { h: horse, skin, side } of this.horses) {
      const f = d + 3.7, [hx, hy, hz] = at(f, u + side * 1.1), k = d * 1.15 + side;
      horse.position.set(hx, hy + up + abs(sin(k)) * 0.14 * run, hz);
      horse.rotation.set(sin(k) * 0.05 * run, heading(f), 0, 'YXZ');
      horse.legs.forEach((l, i) => (l.rotation.x = up ? [-0.9, -0.7, 0.8, 0.6][i] : sin(k + [0, 0.7, PI, PI + 0.7][i]) * 0.75 * run));
      horse.head.rotation.x = sin(k) * 0.1 * run;
      skin.settle();
    }
    this.fill();
  }
  look(camera, dt, shake = 0) {
    const { d, u, up, v } = this.drive, back = 8.2 + v * 0.06, b = at(d - back, u * 0.75), f = at(d + 9, u * 0.6);
    this.jolt = Math.max(0, this.jolt - dt * 1.6);
    this.eye.lerp(new THREE.Vector3(b[0], b[1] + 5.1 + up * 0.4, b[2]), min(1, dt * 14));
    this.aim.lerp(new THREE.Vector3(f[0], f[1] + 1.2 + up * 0.3, f[2]), min(1, dt * 14));
    this.valley.backdrop.position.set(this.eye.x, 0, this.eye.z);
    if (!camera) return;
    camera.position.copy(this.eye);
    camera.position.y += (Math.random() - 0.5) * shake;
    camera.lookAt(this.aim);
    camera.updateMatrixWorld();
  }
}
