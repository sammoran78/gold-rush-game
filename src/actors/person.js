// Toon-shaded 3D people, built from simple shapes and posed in code.
import * as THREE from 'three';
import { V, part, mesh, Skin, cyl, ball, box, cap } from '../world/shapes.js';

const DOWN = V(0, -1, 0);
const { sin, cos, max, min, PI } = Math;
const THIGH = 0.36, SHIN = 0.4, UPPER = 0.27, FORE = 0.27, STAND = THIGH + SHIN + 0.04;
const WOOD = '#9a6a3c', STEEL = '#8d979a';

const props = {
  pan: () => mesh([
    part(cyl(0.27, 0.17, 0.09, 20), STEEL),
    part(cyl(0.2, 0.2, 0.012, 20), '#b9a273', [0, 0.045, 0]),
    part(cyl(0.1, 0.1, 0.012, 12), '#8d6a3c', [0.04, 0.05, 0.03]),
  ]),
  shovel: () => mesh([
    part(cyl(0.022, 0.022, 1.0, 8), WOOD, [0, 0.1, 0]),
    part(box(0.18, 0.04, 0.04), WOOD, [0, 0.61, 0]),
    part(box(0.2, 0.27, 0.025), STEEL, [0, -0.5, 0]),
  ]),
  squeezebox: () => mesh([
    ...[-0.17, 0.17].map((x) => part(box(0.05, 0.24, 0.2), '#8f3b2c', [x, 0, 0])),
    ...[-0.12, -0.04, 0.04, 0.12].map((x, i) => part(box(0.05, i % 2 ? 0.17 : 0.21, i % 2 ? 0.14 : 0.18), i % 2 ? '#e9d9ae' : '#3d5a6b', [x, 0, 0])),
  ]),
  hammer: () => mesh([
    part(cyl(0.02, 0.02, 0.42, 8), WOOD, [0, 0, 0.13], [PI / 2, 0, 0]),
    part(box(0.1, 0.2, 0.1), '#5b6064', [0, 0, 0.35]),
  ]),
  cradle: () => mesh([
    part(box(0.5, 0.2, 0.95), WOOD, [0, 0.2, 0.1]),
    part(box(0.42, 0.02, 0.8), '#b98d4f', [0, 0.31, 0.15]),
    part(box(0.46, 0.22, 0.4), '#b07c48', [0, 0.41, -0.18]),
    part(box(0.36, 0.02, 0.3), '#6d5537', [0, 0.525, -0.18]),
    part(cyl(0.022, 0.022, 0.4, 8), WOOD, [0, 0.7, -0.4]),
    part(cap(0.05, 0.4), '#7d532e', [0, 0.07, -0.2], [0, 0, PI / 2]),
    part(cap(0.05, 0.4), '#7d532e', [0, 0.07, 0.4], [0, 0, PI / 2]),
  ]),
};

export class Person {
  constructor(o) {
    this.o = o;
    this.phase = o.phase ?? 0;
    this.action = o.action ?? 'idle';
    this.root = new THREE.Group();
    this.stand = new THREE.Group(); // where they are; root is which way they face, and holds the moving parts
    this.hips = new THREE.Group();
    this.torso = new THREE.Group();
    this.head = new THREE.Group();
    this.root.add(this.hips);
    this.hips.add(this.torso);
    this.torso.add(this.head);
    this.head.position.y = 0.6;
    this.build();
    this.root.scale.setScalar(o.size ?? 1);
    this.skin = new Skin(this.root);
    this.stand.add(this.skin);
  }

  build() {
    const { shirt, trousers, skin, hair, hat, tall, apron, beard, braces = true, skirt, bun, boots = '#4a2f22' } = this.o;
    const body = [
      part(cap(0.19, 0.26), shirt, [0, 0.3, 0], [0, 0, 0], [1.08, 1, 0.8]),
      part(cyl(0.2, 0.19, 0.16), trousers, [0, 0.02, 0], [0, 0, 0], [1, 1, 0.82]),
      part(cyl(0.075, 0.085, 0.14), skin, [0, 0.55, 0]),
    ];
    if (this.o.scarf) body.push(part(cyl(0.1, 0.13, 0.07), this.o.scarf, [0, 0.52, 0.01]));
    if (braces && !apron)
      for (const x of [-0.095, 0.095])
        body.push(part(box(0.036, 0.4, 0.02), '#3d2a22', [x, 0.28, 0.152], [-0.04, 0, 0]));
    if (apron) body.push(part(cyl(0.165, 0.2, 0.42, 14), apron, [0, 0.2, 0.035], [0, 0, 0], [1, 1, 0.85]));
    if (this.o.swag) body.push(part(cap(0.12, 0.42), this.o.swag, [0, 0.4, -0.26], [0, 0, PI / 2])); // bedding rolled up on their back
    if (this.o.cloak) body.push(
      part(cyl(0.17, 0.4, 0.8, 16), this.o.cloak, [0, 0.12, -0.03], [0, 0, 0], [1, 1, 0.85]),
      ...[0.3, 0.05, -0.18].map((y) => part(cyl(0.262 - y * 0.29, 0.272 - y * 0.29, 0.02, 16), '#5b3a26', [0, y, -0.03], [0, 0, 0], [1, 1, 0.86])),
    );
    this.torso.add(mesh(body));
    if (skirt) {
      this.skirt = mesh([
        part(cyl(0.19, 0.42, 0.7, 18), skirt, [0, -0.34, 0]),
        ...(apron ? [part(cyl(0.17, 0.33, 0.55, 14), apron, [0, -0.27, 0.075])] : []),
      ]);
      this.hips.add(this.skirt);
    } else if (apron) this.hips.add(mesh([part(cyl(0.19, 0.23, 0.3, 14), apron, [0, -0.13, 0.03])]));

    const h = [
      part(ball(0.2), skin, [0, 0.17, 0], [0, 0, 0], [0.92, 1.05, 0.95]),
      part(ball(0.035), skin, [0, 0.15, 0.2]),
      part(ball(0.045), skin, [-0.185, 0.16, 0]),
      part(ball(0.045), skin, [0.185, 0.16, 0]),
      part(ball(0.02), '#2b1a14', [-0.07, 0.185, 0.175], [0, 0, 0], [1, 1.5, 0.8]),
      part(ball(0.02), '#2b1a14', [0.07, 0.185, 0.175], [0, 0, 0], [1, 1.5, 0.8]),
      part(ball(0.205), hair, [0, 0.2, -0.035], [0, 0, 0], [0.96, 1, 0.92]),
    ];
    if (this.o.mask) h.push( // a kerchief over nose and mouth
      part(ball(0.2), this.o.mask, [0, 0.075, 0.022], [0, 0, 0], [0.98, 0.62, 1.02]),
      part(new THREE.ConeGeometry(0.13, 0.2, 4), this.o.mask, [0, -0.06, 0.13], [PI + 0.25, PI / 4, 0], [1, 1, 0.5]),
    );
    if (beard) h.push(part(ball(0.15), beard, [0, 0.055, 0.075], [0, 0, 0], [1, 0.95, 0.85]));
    if (bun) h.push(part(ball(0.095), hair, [0, 0.33, -0.16]));
    if (this.o.cap) h.push(
      part(cyl(0.21, 0.205, 0.13, 16), this.o.cap, [0, 0.33, -0.01]),
      part(cyl(0.14, 0.15, 0.02, 14), '#2b1a14', [0, 0.28, 0.13], [0.2, 0, 0]),
    );
    if (hat && tall) h.push(
      part(cyl(0.29, 0.3, 0.03, 20), hat, [0, 0.31, -0.02], [-0.1, 0, 0]),
      part(cyl(0.2, 0.19, 0.42, 16), hat, [0, 0.51, -0.03], [-0.06, 0, 0]),
      part(cyl(0.2, 0.205, 0.06, 16), '#b23a2e', [0, 0.35, -0.01], [-0.06, 0, 0]),
    );
    else if (hat) {
      h.push(
        part(cyl(0.32, 0.34, 0.03, 22), hat, [0, 0.31, -0.02], [-0.14, 0, 0]),
        part(cyl(0.16, 0.215, 0.18, 16), hat, [0, 0.39, -0.01]),
        part(cyl(0.215, 0.22, 0.045, 16), '#3d2a22', [0, 0.32, -0.005]),
      );
    }
    this.head.add(mesh(h));

    this.legs = [-1, 1].map((s) => {
      const thigh = new THREE.Group(), shin = new THREE.Group();
      thigh.position.set(s * 0.105, 0, 0);
      shin.position.y = -THIGH;
      thigh.add(mesh([part(cap(0.092, THIGH - 0.06), trousers, [0, -THIGH / 2, 0])]), shin);
      shin.add(mesh([
        part(cap(0.078, SHIN - 0.16), trousers, [0, -0.13, 0]),
        part(cyl(0.09, 0.085, 0.22), boots, [0, -0.26, 0]),
        part(cap(0.075, 0.12), boots, [0, -0.365, 0.06], [PI / 2, 0, 0], [1, 1, 0.8]),
      ]));
      this.hips.add(thigh);
      return { thigh, shin };
    });

    this.arms = [-1, 1].map((s) => {
      const upper = new THREE.Group(), fore = new THREE.Group();
      upper.position.set(s * 0.235, 0.46, 0);
      fore.position.y = -UPPER;
      upper.add(mesh([part(cap(0.07, UPPER - 0.07), shirt, [0, -UPPER / 2, 0])]), fore);
      fore.add(mesh([
        part(cap(0.055, FORE - 0.1), skin, [0, -FORE / 2, 0]),
        part(cyl(0.074, 0.07, 0.09), shirt, [0, -0.05, 0]),
        part(ball(0.068), skin, [0, -FORE, 0]),
      ]));
      this.torso.add(upper);
      return { upper, fore, side: s };
    });
    this.props = {};
  }

  prop(name) {
    if (!this.props[name]) {
      this.props[name] = props[name]();
      (name === 'cradle' ? this.root : this.torso).add(this.props[name]);
      this.skin.gather();
    }
    return this.props[name];
  }

  // Bend one arm so its hand lands on a point given in torso space.
  reach(i, target) {
    const { upper, fore, side } = this.arms[i];
    const S = upper.position;
    const d = target.clone().sub(S);
    const len = min(max(d.length(), 0.12), UPPER + FORE - 0.005);
    d.normalize();
    const a = Math.acos((UPPER ** 2 + len ** 2 - FORE ** 2) / (2 * UPPER * len));
    const pole = V(side * 0.7, -0.6, -0.5);
    pole.addScaledVector(d, -pole.dot(d)).normalize();
    const e = d.clone().multiplyScalar(cos(a)).addScaledVector(pole, sin(a));
    upper.quaternion.setFromUnitVectors(DOWN, e);
    const f = d.multiplyScalar(len).addScaledVector(e, -UPPER).normalize();
    fore.quaternion.setFromUnitVectors(DOWN, f).premultiply(upper.quaternion.clone().invert());
  }

  leg(i, hip, knee) {
    this.legs[i].thigh.rotation.x = hip;
    this.legs[i].shin.rotation.x = knee;
  }

  pose(time) {
    const t = time + this.phase;
    const { hips, torso, head } = this;
    for (const p of Object.values(this.props)) p.visible = false;
    hips.position.set(0, STAND, 0);
    hips.rotation.x = 0;
    torso.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    this.leg(0, 0, 0);
    this.leg(1, 0, 0);
    this[this.action](t);
    this.skin.settle();
  }

  idle(t) {
    const b = sin(t * 2);
    this.torso.rotation.x = 0.02 + b * 0.015;
    this.head.rotation.set(-0.12, sin(t * 0.7) * 0.35, 0);
    if (this.o.carry) return this.carry(b * 0.01);
    this.reach(0, V(-0.31, -0.03 + b * 0.008, 0.07));
    this.reach(1, V(0.31, -0.03 + b * 0.008, 0.07));
  }

  carry(y) {
    const p = this.prop(this.o.carry);
    p.visible = true;
    p.position.set(0, 0.14 + y, 0.36);
    p.rotation.set(0.12, 0, 0);
    this.reach(0, V(-0.25, 0.14 + y, 0.33));
    this.reach(1, V(0.25, 0.14 + y, 0.33));
  }

  walk(t) {
    const p = t * 8.5, s = sin(p), c = cos(p);
    this.leg(0, -s * 0.62, 0.12 + max(0, c) * 0.95);
    this.leg(1, s * 0.62, 0.12 + max(0, -c) * 0.95);
    this.hips.position.y = STAND - 0.015 - s * s * 0.055;
    this.torso.rotation.set(0.1, -s * 0.13, c * 0.03);
    this.head.rotation.set(-0.1, s * 0.1, 0);
    if (this.skirt) this.skirt.rotation.set(s * 0.05, 0, c * 0.04);
    if (this.o.carry) return this.carry(Math.abs(c) * 0.02);
    // Each arm swings against the leg on its own side, and the hand lifts as it comes forward.
    this.reach(0, V(-0.29, 0.02 + max(0, -s) * 0.14, -s * 0.28 + 0.06));
    this.reach(1, V(0.29, 0.02 + max(0, s) * 0.14, s * 0.28 + 0.06));
  }

  ride() {
    this.leg(0, -1.2, 1.15);
    this.leg(1, -1.2, 1.15);
    this.legs[0].thigh.rotation.z = -0.5;
    this.legs[1].thigh.rotation.z = 0.5;
    this.torso.rotation.x = 0.12;
    this.reach(0, V(-0.09, 0.16, 0.36));
    this.reach(1, V(0.09, 0.16, 0.36));
  }

  hang(t) { // holding a rope above your head. t: how fast you are swinging
    this.leg(0, -0.5 - t * 0.16, 0.5 + max(0, -t) * 0.25);
    this.leg(1, -0.3 - t * 0.16, 0.6 + max(0, -t) * 0.25);
    this.head.rotation.x = -0.15;
    this.reach(0, V(-0.09, 0.95, 0.12));
    this.reach(1, V(0.09, 1.05, 0.12));
  }

  heave(t) { // leaning back on a rope
    const k = 0.5 + 0.5 * sin(t * 4);
    this.hips.position.y = STAND - 0.06 - k * 0.06;
    this.torso.rotation.x = 0.35 - k * 0.6;
    this.leg(0, -0.6, 0.35 + k * 0.3);
    this.leg(1, 0.2, 0.3);
    this.reach(0, V(-0.07, 0.2 + k * 0.05, 0.46 - k * 0.16));
    this.reach(1, V(0.07, 0.26 + k * 0.05, 0.38 - k * 0.16));
  }

  kneel() { // on one knee, with one hand raised
    this.hips.position.y = 0.42;
    this.leg(0, -1.5, 1.5);
    this.leg(1, 0.1, 1.75);
    this.head.rotation.x = -0.3;
    this.reach(0, V(-0.2, 0.05, 0.2));
    this.reach(1, V(0.3, 0.75, 0.16));
  }

  hide() { // tucked down, holding your hat
    this.crouch();
    this.torso.rotation.x = 0.5;
    this.reach(0, V(-0.2, 0.68, 0.16));
    this.reach(1, V(0.2, 0.68, 0.16));
  }

  faint() { // flat on your back
    this.hips.position.y = 0.2;
    this.hips.rotation.x = -PI / 2;
    this.leg(0, -0.15, 0.1);
    this.leg(1, 0.05, 0.3);
    this.reach(0, V(-0.45, 0.3, 0));
    this.reach(1, V(0.4, 0.05, 0.05));
  }

  crouch() {
    this.hips.position.y = 0.44;
    this.leg(0, -1.42, 2.0);
    this.leg(1, -1.36, 1.94);
  }

  pan(t) {
    this.crouch();
    this.torso.rotation.x = 0.42;
    this.head.rotation.x = -0.3;
    const x = sin(t * 5) * 0.06, z = cos(t * 5) * 0.045;
    const p = this.prop('pan');
    p.visible = true;
    p.position.set(x, 0.1, 0.44 + z);
    p.rotation.set(-0.3 + z * 2, 0, x * 2.2);
    this.reach(0, V(x - 0.25, 0.1, 0.4 + z));
    this.reach(1, V(x + 0.25, 0.1, 0.4 + z));
  }

  dig(t) {
    const k = (t * 0.55) % 1;
    const ease = (a, b) => { const u = min(1, max(0, (k - a) / (b - a))); return u * u * (3 - 2 * u); };
    const push = ease(0, 0.22) - ease(0.3, 0.55), lift = ease(0.3, 0.55) - ease(0.78, 1), toss = ease(0.55, 0.68) - ease(0.78, 1);
    this.hips.position.y = STAND - 0.07 - push * 0.05;
    this.leg(0, -0.5, 0.45);
    this.leg(1, 0.12, 0.35);
    this.torso.rotation.set(0.38 + push * 0.22 - lift * 0.22, toss * 0.75, 0);
    this.head.rotation.x = -0.25;
    const p = this.prop('shovel');
    p.visible = true;
    p.position.set(0, 0.03 - push * 0.13 + lift * 0.1, 0.36 + lift * 0.05);
    p.rotation.set(-0.75 - lift * 0.55, 0, 0.18);
    p.updateMatrix();
    this.reach(1, V(0, 0.4, 0).applyMatrix4(p.matrix));
    this.reach(0, V(0, -0.02, 0).applyMatrix4(p.matrix));
  }

  slam() { // shovel first, knees up
    this.leg(0, -1.2, 1.5);
    this.leg(1, -0.9, 1.4);
    this.torso.rotation.x = 0.35;
    this.head.rotation.x = 0.1;
    const p = this.prop('shovel');
    p.visible = true;
    p.position.set(0, -0.1, 0.32);
    p.rotation.set(-0.25, 0, 0);
    this.reach(0, V(-0.05, 0.12, 0.36));
    this.reach(1, V(0.05, 0.4, 0.3));
  }

  pat(t) { // bent down to the dog
    this.hips.position.y = 0.5;
    this.leg(0, -1.3, 1.85);
    this.leg(1, -0.5, 1.7);
    this.torso.rotation.x = 0.5;
    this.head.rotation.x = -0.15;
    this.reach(1, V(0.12 + sin(t * 11) * 0.09, 0.02, 0.5));
    this.reach(0, V(-0.2, -0.05, 0.25));
  }

  squeeze(t) { // playing the squeezebox, swaying
    const s = sin(t * 5);
    this.torso.rotation.set(-0.05, s * 0.12, s * 0.06);
    this.head.rotation.set(0, 0, -s * 0.12);
    this.leg(1, -0.25 - max(0, s) * 0.2, 0.3); // tapping a foot
    const p = this.prop('squeezebox'), w = 1 + s * 0.35;
    p.visible = true;
    p.position.set(0, 0.2, 0.3);
    p.scale.x = w;
    this.reach(0, V(-0.2 * w, 0.2, 0.3));
    this.reach(1, V(0.2 * w, 0.2, 0.3));
  }

  wave(t) { // over here!
    this.idle(t);
    this.torso.rotation.z = 0.06;
    this.reach(1, V(0.3 + sin(t * 9) * 0.13, 0.62, 0.1));
  }
  dance(t) { // kicking up your heels
    const p = t * 5, s = sin(p);
    this.leg(0, -max(0, s) * 1.1, max(0, s) * 0.9);
    this.leg(1, -max(0, -s) * 1.1, max(0, -s) * 0.9);
    this.torso.rotation.set(0, s * 0.25, s * 0.08);
    if (this.skirt) this.skirt.rotation.set(0, 0, s * 0.14);
    this.reach(0, V(-0.34, 0.5 + s * 0.22, 0.12));
    this.reach(1, V(0.34, 0.5 - s * 0.22, 0.12));
  }

  hammer(t) {
    const k = (t * 1.1) % 1;
    const up = k < 0.6 ? sin((k / 0.6) * PI / 2) : max(0, 1 - (k - 0.6) / 0.14);
    if (up === 0 && !this.hammerDown) this.onHammer?.();
    this.hammerDown = up === 0;
    this.leg(0, -0.2, 0.15);
    this.leg(1, 0.1, 0.1);
    this.torso.rotation.set(0.2 - up * 0.12, -up * 0.2, 0);
    this.head.rotation.x = -0.12;
    const p = this.prop('hammer');
    const hand = V(0.2, 0.12 + up * 0.42, 0.42 - up * 0.16);
    p.visible = true;
    p.position.copy(hand);
    p.rotation.set(0.25 - up * 1.5, -0.25, 0);
    this.reach(1, hand);
    this.reach(0, V(-0.16, 0.12, 0.38));
  }

  rock(t) {
    const r = sin(t * 4.2) * 0.17;
    this.leg(0, -0.35, 0.3);
    this.leg(1, 0.15, 0.2);
    this.hips.position.y = STAND - 0.04;
    this.torso.rotation.set(0.5, 0, -r * 0.35);
    this.head.rotation.x = -0.35;
    const p = this.prop('cradle');
    p.visible = true;
    p.position.set(0, 0, 0.95);
    p.rotation.z = r;
    this.reach(0, V(-0.02 - r * 0.8, 0.12, 0.42));
    this.reach(1, V(0.26, 0.1, 0.36));
  }
}
