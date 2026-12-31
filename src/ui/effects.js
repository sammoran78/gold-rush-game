// Flying dirt, water and gold, and words that pop up in the world.
import * as THREE from 'three';

const { sin, cos, min, random, PI } = Math;
const COUNT = 220, AXIS = new THREE.Vector3(1, 1, 0).normalize();
export const GOLD = ['#ffd84a', '#fff0a0', '#ffb91f'], DUST = ['#dcb27e', '#c99a66'], WET = ['#bfe6dc', '#8fcfc6', '#b98d5a'];

export class Effects {
  constructor(scene, camera, layer, height) {
    Object.assign(this, { camera, layer, height, next: 0, bits: Array.from({ length: COUNT }, () => ({ life: 0, x: 0, y: 0, z: 0, spin: 0 })) });
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), COUNT);
    this.mesh.frustumCulled = false;
    for (let i = 0; i < COUNT; i++) this.mesh.setColorAt(i, new THREE.Color('#fff'));
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.a = new THREE.Vector3(); this.b = new THREE.Vector3();
  }
  burst(n, x, y, z, colors, { up = 4, out = 2, size = 0.12, life = 0.9, g = 12 } = {}) {
    const vary = (a, b) => a + random() * (b - a);
    for (let i = 0; i < n; i++) {
      const k = this.next++ % COUNT, a = random() * PI * 2, o = random() * out;
      Object.assign(this.bits[k], { x, y, z, vx: cos(a) * o, vz: sin(a) * o, vy: up * vary(0.6, 1.1), size: size * vary(0.6, 1.3), life: life * vary(0.7, 1.1), g, spin: random() * 6 });
      this.mesh.setColorAt(k, new THREE.Color(colors[i % colors.length]));
    }
    this.mesh.instanceColor.needsUpdate = true;
  }
  clear() { for (const b of this.bits) b.life = 0; }
  move(dt) {
    this.mesh.visible = this.bits.some((b) => b.life > 0); // nothing flying about, nothing to draw
    if (!this.mesh.visible) return;
    this.bits.forEach((b, i) => {
      if (b.life > 0) {
        b.life -= dt;
        b.vy -= b.g * dt;
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        const floor = this.height(b.x, b.z) + 0.04;
        if (b.y < floor) { b.y = floor; b.vy *= -0.3; b.vx *= 0.5; b.vz *= 0.5; }
      }
      const k = b.life > 0 ? b.size * min(1, b.life * 5) : 0;
      this.mesh.setMatrixAt(i, this.m.compose(this.a.set(b.x, b.y, b.z), this.q.setFromAxisAngle(AXIS, b.spin + b.life * 7), this.b.set(k, k, k)));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  onScreen(x, y, z) { // as percentages, or null when behind you
    const v = this.a.set(x, y, z).project(this.camera);
    return v.z > 1 ? null : [((v.x + 1) / 2) * 100, ((1 - v.y) / 2) * 100];
  }
  pop(text, x, y, z, big) {
    const at = this.onScreen(x, y, z);
    if (!at) return;
    const e = document.createElement('b');
    e.className = big ? 'pop big' : 'pop';
    e.textContent = text;
    e.style.left = `${at[0]}%`;
    e.style.top = `${at[1]}%`;
    this.layer.append(e);
    e.addEventListener('animationend', () => e.remove(), { once: true });
  }
}
