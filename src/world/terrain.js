// Ground you can really dig: a grid of heights, with layers of soil that show as a hole gets deeper.
import * as THREE from 'three';
import { toon } from './shapes.js';

export const SIZE = 60, CELL = 0.4, N = SIZE / CELL, HALF = SIZE / 2, TILES = 5;
export const creekAt = (x) => -10 + 2.2 * Math.sin(x * 0.16);
export const WATER = -0.5, DEEPEST = 1.9;
const { sin, cos, hypot, min, max } = Math;

// A small picture that repeats across the ground: soft blotches in red, tufts and pebbles in green.
function grain() {
  const n = 256, c = document.createElement('canvas'), g = c.getContext('2d'), T = Math.PI * 2;
  c.width = c.height = n;
  const d = g.createImageData(n, n), waves = [[1, 2, 0.3], [3, -1, 1.7], [2, 4, 4], [5, 2, 2.2], [-4, 5, 0.9], [7, -3, 5], [6, 8, 3.1], [11, 5, 1.2], [-9, 10, 2.6]];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v = 0;
    waves.forEach(([a, b, p], i) => (v += Math.sin(((a * x + b * y) / n) * T + p + Math.sin(((b * x) / n) * T + p)) / (1 + i * 0.35)));
    d.data.set([min(255, max(0, 128 + v * 34)), 0, 0, 255], (y * n + x) * 4);
  }
  g.putImageData(d, 0, 0);
  g.globalCompositeOperation = 'lighter';
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = g.strokeStyle = '#00ff00';
  g.lineWidth = 1.6;
  for (let i = 0; i < 90; i++) { // little marks, drawn clear of the edges so they repeat cleanly
    const x = 6 + rnd() * (n - 14), y = 8 + rnd() * (n - 12);
    g.beginPath();
    if (i % 3) { g.moveTo(x, y); g.lineTo(x + 2, y - 5); g.moveTo(x + 3, y); g.lineTo(x + 5, y - 4); g.stroke(); } else { g.ellipse(x, y, 2.4, 1.5, 0, 0, T); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c);
  t.minFilter = THREE.LinearMipmapNearestFilter; // the cheaper kind of blending, which looks the same here
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Where things are in the valley
export const COACH = { x: 18.5, z: 16.5 }, HILL = { x: 13.5, z: 3.5 }, HOME = { x: 5.2, z: 9.2, turn: -2.45 };
export const ANVIL = { x: -10.4, z: -1.5 };
export const SWING = { x: 11.4, z: -4.6 }; // the rope swing hangs over the near bank of the creek
export const inCamp = (x, z, r = 7.5) => hypot((x + 9) * 0.8, z + 1.5) < r;
export const FIRES = [[0.9, 0.9, 1.1], [1.5, 1.5, 1.1], [1.7, 1.8, 1.1], [0.2, 2.6, 1.1]]; // by your camp, at each level: across, forward, height of smoke
// A spot near your camp, given as steps to its right and out from its door.
export const byCamp = (across, out) => [HOME.x + across * cos(HOME.turn) + out * sin(HOME.turn), HOME.z - across * sin(HOME.turn) + out * cos(HOME.turn)];
export const byCreek = (x, z, d) => Math.abs(z - creekAt(x)) < d;
export const onRoad = (x, z, d) => { // the track from the camp to the Melbourne coach
  const t = min(1, max(0, (x * COACH.x + (z - 1) * (COACH.z - 1)) / (COACH.x ** 2 + (COACH.z - 1) ** 2)));
  return hypot(x - COACH.x * t, z - 1 - (COACH.z - 1) * t) < d;
};
const smooth = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function wild(x, z) {
  let h = 0.35 * sin(x * 0.21 + 1) * cos(z * 0.19) + 0.16 * sin(x * 0.53 + z * 0.41);
  h *= 1 - smooth(9, 5, hypot((x + 9) * 0.8, z + 1.5)); // the camp is level
  const c = Math.abs(z - creekAt(x));
  h *= smooth(2.5, 6, c);
  h -= 1.05 * (1 - smooth(1.5, 2.9, c));
  return h + 5.5 * smooth(23, 31, hypot(x, z)) + 0.8 * smooth(20, 26, hypot(x, z)); // hills close the valley in
}

const at = (i, j) => j * (N + 1) + i;
export class Terrain {
  constructor() {
    const n = (N + 1) ** 2;
    this.first = new Float32Array(n);
    this.h = new Float32Array(n);
    const pos = new Float32Array(n * 3), color = new Float32Array(n * 3), tiles = Array.from({ length: TILES ** 2 }, () => []);
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const k = at(i, j), x = i * CELL - HALF, z = j * CELL - HALF, h = wild(x, z);
      this.first[k] = this.h[k] = h;
      pos.set([x, h, z], k * 3);
      if (i < N && j < N) tiles[Math.floor((j * TILES) / N) * TILES + Math.floor((i * TILES) / N)].push(k, at(i, j + 1), at(i + 1, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1));
    }
    const g = (this.geo = new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(color, 3));
    g.setAttribute('dug', new THREE.BufferAttribute(new Float32Array(n), 1));
    const m = toon.clone();
    m.uniforms = { ...toon.uniforms, grain: { value: grain() } }; // shares the light with everything else
    m.vertexShader = m.vertexShader.replace('void main() {', 'attribute float dug; varying float deep; varying vec3 w; void main() { deep = dug; w = position;')
      .replace('c *= cloud(', 'c.y = cloud(').replace('c *= 1.0 + vec3(3.2, 1.3, 0.2) * warm;', 'c.z = warm;'); // green in x, shade in y, firelight in z
    m.fragmentShader = m.fragmentShader
      .replace('void main() {', `varying float deep; varying vec3 w; uniform sampler2D grain;
        void main() {
          vec3 g = texture2D(grain, w.xz * 0.085).rgb;
          float e = deep + (g.r - 0.5) * 0.12, green = c.x + (g.r - 0.5) * 0.55, sharp = 1.0 / (0.03 + far * 0.004);
          vec3 base = mix(vec3(0.585, 0.254, 0.09), vec3(0.67, 0.323, 0.122), clamp((green - 0.3) * sharp + 0.5, 0.0, 1.0));
          base = mix(base, vec3(0.42, 0.41, 0.085), clamp((green - 0.5) * sharp + 0.5, 0.0, 1.0));
          base = mix(base, vec3(0.31, 0.345, 0.07), clamp((green - 0.7) * sharp + 0.5, 0.0, 1.0));
          base *= 1.0 - g.g * 0.2;
          if (e > 0.1) base = vec3(0.2, 0.075, 0.03);
          if (e > 0.55) base = vec3(0.66, 0.33, 0.075);
          if (e > 1.1) base = mix(vec3(0.42, 0.37, 0.3), vec3(0.7, 0.62, 0.48), step(0.6, texture2D(grain, w.xz * 0.6).r));`)
      .replace('c * (', 'base * (c.y + vec3(3.2, 1.3, 0.2) * c.z) * (');
    this.tiles = tiles.map((idx, k) => { // squares that share the same points, so the ones behind you can be skipped
      const t = new THREE.BufferGeometry(), across = SIZE / TILES;
      for (const name in g.attributes) t.setAttribute(name, g.attributes[name]);
      t.setIndex(idx);
      t.boundingSphere = new THREE.Sphere(new THREE.Vector3(((k % TILES) + 0.5) * across - HALF, 2, (Math.floor(k / TILES) + 0.5) * across - HALF), across * 0.71 + 4);
      return new THREE.Mesh(t, m);
    });
  }

  // Fill in every hole and repaint the ground. `wear` runs from 0, grassy, to 1, bare earth.
  reset(wear) {
    this.h.set(this.first);
    const { color } = this.geo.attributes;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const x = i * CELL - HALF, z = j * CELL - HALF;
      const patch = sin(x * 0.45 + sin(z * 0.3) * 2) + cos(z * 0.5 + x * 0.15) + 0.5 * sin(x * 1.7) * sin(z * 1.5) - wear * 1.7;
      const worn = onRoad(x, z, 1.2) || inCamp(x, z, 6) || Math.abs(z - creekAt(x)) < 3.1 + wear;
      color.setX(at(i, j), worn ? 0.22 + 0.05 * patch : min(0.95, max(0.1, 0.62 + patch * 0.17))); // how grassy it is, from 0 to 1
    }
    color.needsUpdate = true;
    this.refresh(0, N, 0, N);
  }

  height(x, z) {
    const u = min(N - 0.001, max(0, (x + HALF) / CELL)), v = min(N - 0.001, max(0, (z + HALF) / CELL));
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = this.h;
    return (h[at(i, j)] * (1 - a) + h[at(i + 1, j)] * a) * (1 - b) + (h[at(i, j + 1)] * (1 - a) + h[at(i + 1, j + 1)] * a) * b;
  }

  depth(x, z) {
    const i = Math.round((x + HALF) / CELL), j = Math.round((z + HALF) / CELL);
    return this.first[at(i, j)] - this.h[at(i, j)];
  }

  dig(x, z, r, amount) {
    const i0 = max(1, Math.floor((x - r + HALF) / CELL)), i1 = min(N - 1, Math.ceil((x + r + HALF) / CELL));
    const j0 = max(1, Math.floor((z - r + HALF) / CELL)), j1 = min(N - 1, Math.ceil((z + r + HALF) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = hypot(i * CELL - HALF - x, j * CELL - HALF - z), k = at(i, j);
      this.h[k] = max(this.first[k] - DEEPEST, this.h[k] - amount * smooth(r, r * 0.45, d));
    }
    this.refresh(max(0, i0 - 1), min(N, i1 + 1), max(0, j0 - 1), min(N, j1 + 1));
  }

  refresh(i0, i1, j0, j1) {
    const { position, normal, dug } = this.geo.attributes, h = this.h;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = at(i, j);
      const dx = h[at(max(0, i - 1), j)] - h[at(min(N, i + 1), j)], dz = h[at(i, max(0, j - 1))] - h[at(i, min(N, j + 1))], l = hypot(dx, 2 * CELL, dz);
      position.setY(k, h[k]);
      normal.setXYZ(k, dx / l, (2 * CELL) / l, dz / l);
      dug.setX(k, this.first[k] - h[k]);
    }
    for (const a of [position, normal, dug]) {
      for (let j = j0; j <= j1; j++) a.addUpdateRange(at(i0, j) * a.itemSize, (i1 - i0 + 1) * a.itemSize);
      a.needsUpdate = true;
    }
  }
}
