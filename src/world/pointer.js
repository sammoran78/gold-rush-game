// The golden arrow: one at your feet that turns towards the next place to go, and one that bobs above it.
import * as THREE from 'three';
import { slab } from './shapes.js';

const { sin, cos, hypot, atan2, PI } = Math;
const gold = new THREE.MeshBasicMaterial({ color: '#ffc93c' });

export class Pointer {
  constructor(scene) {
    const arrow = slab([[0, 0.42], [-0.3, 0], [-0.12, 0], [-0.12, -0.3], [0.12, -0.3], [0.12, 0], [0.3, 0]], 0.08);
    this.near = new THREE.Mesh(arrow.clone().rotateX(PI / 2), gold);
    this.far = new THREE.Mesh(arrow.rotateX(PI), gold);
    scene.add(this.near, this.far);
  }
  pose(t, you, to, height) {
    const d = to ? hypot(to[0] - you.x, to[1] - you.z) : 0;
    this.near.visible = d > 5;
    this.far.visible = d > 2.2;
    if (!this.far.visible) return;
    const a = atan2(to[0] - you.x, to[1] - you.z), r = 1.25 + sin(t * 6) * 0.08, x = you.x + sin(a) * r, z = you.z + cos(a) * r;
    this.near.position.set(x, Math.max(height(x, z), you.at.y) + 0.14, z);
    this.near.rotation.y = a;
    this.far.position.set(to[0], height(to[0], to[1]) + 2.75 + sin(t * 5) * 0.16, to[1]);
    this.far.rotation.y = t * 2;
    this.far.scale.setScalar(1.5);
  }
}
