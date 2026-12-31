// A rainbow with one foot on a chosen spot. It turns to face you and fades away.
import * as THREE from 'three';

const BANDS = ['#e8503a', '#f5953a', '#ffd84a', '#7fb84f', '#4f9ac8', '#6d6fc0'], R = 15, WIDE = 0.42;

export class Rainbow {
  constructor(scene) {
    const p = [], c = [], N = 40;
    BANDS.forEach((hex, b) => {
      const col = new THREE.Color(hex), r0 = R - b * WIDE, r1 = r0 - WIDE;
      for (let i = 0; i < N; i++) {
        const q = [i, i + 1].flatMap((j) => { const a = (j / N) * Math.PI; return [r0, r1].map((r) => [R - WIDE * 3 - Math.cos(a) * r, Math.sin(a) * r - 0.6, 0]); });
        for (const n of [0, 1, 2, 1, 3, 2]) { p.push(...q[n]); c.push(col.r, col.g, col.b); }
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    this.m.renderOrder = 10;
    this.m.visible = false;
    scene.add(this.m);
    this.on = false;
  }
  show(x, y, z, you) {
    this.on = this.m.visible = true;
    this.m.position.set(x, y, z);
    this.m.rotation.y = Math.atan2(you.x - x, you.z - z); // side on, so you see the whole arch
  }
  pose() {
    const { material } = this.m;
    material.opacity += ((this.on ? 0.6 : 0) - material.opacity) * 0.08;
    if (!this.on && material.opacity < 0.01) this.m.visible = false;
  }
}
