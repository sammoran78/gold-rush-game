// The valley: land, creek and sky, and the scenery that changes from year to year.
import * as THREE from 'three';
import { toon, mesh, merge, part, place, ball } from './shapes.js';
import { model, gum, eurekaFlag } from './models.js';
import { Terrain, creekAt, WATER, COACH, HILL, inCamp, byCreek, onRoad } from './terrain.js';
import { horse } from '../actors/horse.js';

const { sin, cos, hypot, abs, PI } = Math;
const shade = new THREE.MeshBasicMaterial({ color: '#2a1408', transparent: true, opacity: 0.28, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
const disc = new THREE.CircleGeometry(1, 18).rotateX(-PI / 2);

function makeSky() {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 20, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 p; void main() { p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 p; void main() {
      vec3 col = mix(vec3(0.92, 0.72, 0.42), vec3(0.2, 0.5, 0.72), smoothstep(-0.02, 0.42, p.y));
      float s = dot(normalize(p), normalize(vec3(0.35, 0.3, -0.9)));
      col = mix(col, vec3(1.0, 0.86, 0.5), smoothstep(0.96, 0.999, s) * 0.6);
      col = mix(col, vec3(1.0, 0.97, 0.82), step(0.9984, s));
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`,
  }));
  sky.renderOrder = -1;
  const hills = [];
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * PI * 2, d = 50 + (i % 3) * 8;
    hills.push(part(ball(1, 12), ['#7f8f5a', '#8f9862', '#74875c'][i % 3], [sin(a) * d, -2, cos(a) * d], [0, i, 0], [13 + (i % 4) * 3, 8 + (i % 5) * 2.2, 10]));
  }
  return [sky, mesh(hills)];
}

const makeWater = () => new THREE.Mesh(new THREE.PlaneGeometry(70, 12).rotateX(-PI / 2).translate(0, WATER, -10), new THREE.ShaderMaterial({
  transparent: true,
  uniforms: { t: { value: 0 }, mud: { value: 0 } },
  vertexShader: 'varying vec2 w; void main() { w = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float t, mud; varying vec2 w; void main() {
    float k = w.y + 10.0 - 2.2 * sin(w.x * 0.16);
    float a = sin(w.x * 1.1 + t * 1.6 + sin(k * 2.0) * 1.2) * sin(k * 3.2 + sin(w.x * 0.6 + t) * 0.8);
    vec3 col = mix(mix(vec3(0.06, 0.32, 0.36), vec3(0.34, 0.2, 0.09), mud), mix(vec3(0.12, 0.47, 0.48), vec3(0.44, 0.28, 0.13), mud), step(0.1, a));
    vec3 foam = mix(vec3(0.74, 0.91, 0.84), vec3(0.68, 0.5, 0.3), mud);
    col = mix(col, foam, step(0.86, a));
    col = mix(col, foam, step(2.02 + 0.08 * sin(w.x * 3.0 + t * 2.0), abs(k)));
    gl_FragColor = vec4(col, 0.86);
    #include <colorspace_fragment>
  }`,
}));

// The same seeded numbers every time, so a tree that survives stays where it was.
function seeded(seed) { return (a, b) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); }; }
function scatter(seed, n, test, s0, s1) {
  const rnd = seeded(seed), out = [];
  for (let k = 0; out.length < n && k < n * 40; k++) {
    const x = rnd(-27, 27), z = rnd(-27, 27), s = rnd(s0, s1), r = rnd(0, 6.3);
    if (test(x, z, out)) out.push([x, z, s, r]);
  }
  return out;
}

// [x, z, turn]. Later years use more of each list.
const TENTS = [[-14.5, 2.4, 0.4], [-9.5, 6.6, 2.6], [-17.5, -3.6, 0.6], [4.6, 13.4, 2.4], [-3.4, 8.6, 3.4], [-15.4, 6.4, 1.9], [14.6, -2.8, -0.6], [8.6, 14.8, 3.2], [-19.4, 1.4, 1.2], [20.6, 7.6, -1.2]];
const WINDLASSES = [[4.8, 8.9, 0.4], [-7.4, 12.6, 1.2], [9.6, 0.4, -0.5], [19.4, 0.4, 0.3], [-20, 8.4, 0.9], [0.6, 17.6, 0]];
const SHEEP = [[7, 9], [8.6, 10.4], [-10, 14], [-11.6, 15.2], [15, 11]];
const clearOf = (list, x, z, d) => list.every(([a, b]) => hypot(a - x, b - z) > d);
const free = (x, z, d) => !inCamp(x, z) && !byCreek(x, z, d) && !onRoad(x, z, 2.2) && hypot(x - COACH.x, z - COACH.z) > 4.5
  && hypot(x - HILL.x, z - HILL.z) > 5.5 && hypot(x - 2.9, z + 4) > 3.5;

export class Valley {
  constructor(scene) {
    this.scene = scene;
    this.land = new Terrain();
    this.solid = []; // round things you can't walk through: { x, z, r }
    this.water = makeWater();
    this.now = null;
    scene.add(...makeSky(), this.land.mesh, this.water);
    this.trees = scatter(11, 46, (x, z) => free(x, z, 3.4) && hypot(x, z - 3) > 5 && clearOf(TENTS, x, z, 2.8) && clearOf(WINDLASSES, x, z, 2.6), 1.15, 1.8);
    // Fell trees nearest the camp first.
    this.trees.sort((a, b) => hypot(b[0] + 3, b[1]) - hypot(a[0] + 3, a[1]));
    this.shapes = { gum: merge(gum(false, 9, 1.75)), tall: merge(gum(true, 9, 1.75)) };
    this.shapes.grass = merge([-0.6, -0.25, 0.1, 0.45].map((a, k) => part(new THREE.ConeGeometry(0.05, 0.5 - abs(a) * 0.2, 4), k % 2 ? '#8f9450' : '#b5b56a', [a * 0.35, 0.2, (k % 2) * 0.12], [0, 0, -a])));
    this.shapes.rock = merge([part(ball(0.4, 7), '#a89a88', [0, 0.12, 0], [0, 0, 0], [1.2, 0.8, 1]), part(ball(0.24, 7), '#bfae98', [0.42, 0.06, 0.2])]);
  }
  height(x, z) { return this.land.height(x, z); }

  // Many copies of one shape, drawn together.
  stamp(geo, spots, material = toon, matrix = ([x, z, s, r]) => place([x, this.height(x, z) - 0.05, z], [0, r, 0], [s, s, s])) {
    if (!spots.length) return;
    const m = new THREE.InstancedMesh(geo, material, spots.length);
    spots.forEach((p, i) => { m.setMatrixAt(i, matrix(p)); });
    m.frustumCulled = false;
    this.now.add(m);
  }
  put(name, x, z, r, turn = 0) {
    const { geo, sign } = model(name), at = place([x, this.height(x, z), z], [0, turn, 0]);
    this.pieces.push(geo.clone().applyMatrix4(at));
    if (sign) {
      const m = new THREE.Mesh(sign.text, new THREE.MeshBasicMaterial({ map: sign.map, transparent: true }));
      m.matrixAutoUpdate = false;
      m.matrix.copy(at);
      this.now.add(m);
    }
    if (r) this.solid.push({ x, z, r });
  }

  // Rebuild the scenery for one year.
  show({ trees, tents, windlasses, sheep, wear, mud, store, smith, flag, marker }) {
    if (this.now) {
      this.scene.remove(this.now);
      this.now.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.userData.own) o.geometry.dispose(); });
    }
    this.now = new THREE.Group();
    this.pieces = [];
    this.solid.length = 0;
    this.scene.add(this.now);
    this.land.reset(wear);
    this.water.material.uniforms.mud.value = mud;

    const standing = this.trees.slice(0, trees);
    standing.forEach(([x, z, s]) => this.solid.push({ x, z, r: 0.35 * s }));
    this.stamp(this.shapes.gum, standing.filter((_, i) => i % 2));
    this.stamp(this.shapes.tall, standing.filter((_, i) => !(i % 2)));
    this.stamp(model('stump').geo, this.trees.slice(trees));
    this.stamp(disc, standing, shade, ([x, z, s]) => place([x + 0.4, this.height(x, z) + 0.05, z - 0.4], [0, 0, 0], [1.25 * s, 1, 1.1 * s]));
    this.stamp(this.shapes.grass, scatter(5, Math.round(280 * (1 - wear * 0.75)), (x, z) => !inCamp(x, z) && !byCreek(x, z, 3), 0.8, 1.5));
    this.stamp(this.shapes.rock, [...scatter(8, 26, (x, z) => !inCamp(x, z) && !onRoad(x, z, 1.6), 0.6, 1.3), ...scatter(9, 16, (x, z) => abs(abs(z - creekAt(x)) - 2.3) < 0.3, 0.7, 1.2)]);

    this.put(smith, -12.5, -3.4, smith === 'smith' ? 1.7 : 2);
    this.put(store, -6.6, -4, 1.7);
    this.put('camp', -1.6, -5, 1.7);
    this.put('forge', -9.9, -3, 0.65);
    this.put('anvil', -10.4, -1.5, 0.4);
    TENTS.slice(0, tents).forEach(([x, z, t]) => this.put('tentShut', x, z, 1.6, t));
    WINDLASSES.slice(0, windlasses).forEach(([x, z, t]) => { this.put('windlass', x, z, 1, t); this.land.dig(x + 1.6, z + 1.1, 0.9, 0.5); });
    SHEEP.slice(0, sheep).forEach(([x, z], i) => this.put('sheep', x, z, 0.5, i * 1.7));
    if (flag) {
      this.put('flagpole', HILL.x, HILL.z, 0.5);
      this.flag = eurekaFlag();
      this.flag.userData.own = true;
      this.flag.position.set(HILL.x + 0.05, this.height(HILL.x, HILL.z) + 3.95, HILL.z);
      this.now.add(this.flag);
    } else this.flag = null;
    if (marker) this.put('marker', HILL.x + 1.5, HILL.z + 1.2, 0.2);
  }
  // Things that arrive partway through the story
  add({ garden, escort, coach }) {
    if (garden) this.put('stall', -14.6, -1.2, 0.9);
    if (escort) this.put('cart', 2.9, -4.6, 1, -0.2);
    if (coach) {
      this.put('coach', COACH.x, COACH.z, 1.4, PI);
      const h = horse(), x = COACH.x - 2.7;
      h.position.set(x, this.height(x, COACH.z), COACH.z);
      h.rotation.y = -PI / 2;
      this.now.add(h);
      this.solid.push({ x, z: COACH.z, r: 0.8 });
    }
    const m = new THREE.Mesh(merge(this.pieces), toon);
    m.userData.own = true;
    this.now.add(m);
    this.pieces = [];
  }
  tick(clock) { this.water.material.uniforms.t.value = clock; }
  pose(t) { this.flag?.wave(t); }

  // A soft round shadow for something that moves
  shadow(r) {
    const m = new THREE.Mesh(disc, shade);
    m.scale.setScalar(r);
    this.scene.add(m);
    return m;
  }
}
