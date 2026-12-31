// The valley: land, creek and sky, and the scenery that changes from year to year.
import * as THREE from 'three';
import { toon, mesh, merge, part, place, ball, still } from './shapes.js';
import { model, gum, eurekaFlag } from './models.js';
import { Terrain, creekAt, WATER, COACH, HILL, HOME, ANVIL, SWING, FIRES, byCamp, inCamp, byCreek, onRoad } from './terrain.js';
import { horse } from '../actors/horse.js';

const { sin, cos, min, max, atan2, hypot, abs, PI } = Math;
const shade = new THREE.MeshBasicMaterial({ color: '#2a1408', transparent: true, opacity: 0.28, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
const disc = new THREE.CircleGeometry(1, 18).rotateX(-PI / 2);

// The Southern Cross, low in the sky behind the hill where the Eureka flag flies: across and up from its middle
const CROSS = [[0, 1], [0.08, -1], [-0.62, 0.05], [0.5, 0.3], [0.32, -0.22]].map(([x, y]) => { const a = atan2(HILL.x, HILL.z) - x * 0.05, up = 0.135 + y * 0.05; return new THREE.Vector3(sin(a) * cos(up), sin(up), cos(a) * cos(up)); });
function makeSky() {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 20, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sunAt: { value: new THREE.Vector3(0.35, 0.3, -0.9) }, night: { value: 0 }, cross: { value: CROSS } },
    vertexShader: 'varying vec3 p; void main() { p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top, low, sunAt, cross[5]; uniform float night; varying vec3 p; void main() {
      vec3 col = mix(low, top, smoothstep(-0.02, 0.42, p.y));
      float s = dot(normalize(p), sunAt);
      col = mix(col, vec3(1.0, 0.86, 0.5), smoothstep(0.96, 0.999, s) * 0.6);
      col = mix(col, vec3(1.0, 0.97, 0.82), step(0.9984, s));
      if (night > 0.0 && p.y > 0.03) {
        vec2 g = p.xz / (p.y + 0.35) * 19.0, cell = floor(g); // a star in some squares of a grid
        float h = fract(sin(dot(cell, vec2(12.99, 78.23))) * 43758.5), star = step(0.86, h) * (1.0 - smoothstep(0.02, 0.05 + 0.09 * fract(h * 97.0), length(fract(g) - 0.3 - 0.4 * fract(h * vec2(31.0, 57.0)))));
        for (int i = 0; i < 5; i++) star = max(star, smoothstep(0.99997, 0.99999, dot(normalize(p), cross[i])));
        col = mix(col, vec3(1.0, 0.97, 0.88), star * night * smoothstep(0.03, 0.12, p.y));
      }
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`,
  }));
  sky.renderOrder = 9; // last, so it only paints what nothing else covers
  const hills = [];
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * PI * 2, d = 50 + (i % 3) * 8;
    hills.push(part(ball(1, 10), ['#7f8f5a', '#8f9862', '#74875c'][i % 3], [sin(a) * d, -2, cos(a) * d], [0, i, 0], [13 + (i % 4) * 3, 8 + (i % 5) * 2.2, 10]));
  }
  const puffs = [];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * PI * 2 + (i % 3) * 0.2, d = 78 + (i % 4) * 8, y = 24 + (i % 5) * 5, w = 4 + (i % 3) * 1.6;
    for (const [dx, dy, k] of [[-1.1, 0, 0.75], [0, 0.35, 1.1], [1.15, 0, 0.8], [2, -0.15, 0.5]])
      puffs.push(part(ball(1, 8), '#fffaf0', [sin(a + (dx * w) / d) * d, y + dy * w, cos(a + (dx * w) / d) * d], [0, a, 0], [w * k * 1.35, w * k * 0.62, w * k]));
  }
  return [sky, mesh(hills), mesh(puffs)];
}

const makeWater = () => new THREE.Mesh(new THREE.PlaneGeometry(70, 12).rotateX(-PI / 2).translate(0, WATER, -10), new THREE.ShaderMaterial({
  transparent: true,
  uniforms: { t: { value: 0 }, mud: { value: 0 }, dim: { value: new THREE.Color(1, 1, 1) } },
  vertexShader: 'varying vec2 w; void main() { w = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float t, mud; uniform vec3 dim; varying vec2 w; void main() {
    float k = w.y + 10.0 - 2.2 * sin(w.x * 0.16);
    float a = sin(w.x * 1.1 + t * 1.6 + sin(k * 2.0) * 1.2) * sin(k * 3.2 + sin(w.x * 0.6 + t) * 0.8);
    vec3 col = mix(mix(vec3(0.06, 0.32, 0.36), vec3(0.34, 0.2, 0.09), mud), mix(vec3(0.12, 0.47, 0.48), vec3(0.44, 0.28, 0.13), mud), step(0.1, a));
    vec3 foam = mix(vec3(0.74, 0.91, 0.84), vec3(0.68, 0.5, 0.3), mud);
    col = mix(col, foam, step(0.86, a));
    col = mix(col, foam, step(2.02 + 0.08 * sin(w.x * 3.0 + t * 2.0), abs(k)));
    gl_FragColor = vec4(col * dim, 0.86);
    #include <colorspace_fragment>
  }`,
}));

// The light through a day. Each colour can have a strength after it.
const ink = new THREE.Color();
const tint = (c) => { const [hex, power = 1] = c.split(' '); return Object.assign(new THREE.Color(hex), { power: +power }); };
const DAY = [
  { at: 0, high: 0.2, sun: '#ffe0b0 2.3', sky: '#ffeedd 1.45', earth: '#b98d86 1.45', haze: '#f7dcb4', top: '#5f9fc0', low: '#f8d79c' },
  { at: 0.2, high: 0.3, sun: '#fff0cf 2.4', sky: '#fff3dc 1.5', earth: '#b98d78 1.5', haze: '#f6dcae', top: '#4f9ac8', low: '#f2dcae' },
  { at: 0.55, high: 0.3, sun: '#fff0cf 2.4', sky: '#fff3dc 1.5', earth: '#b98d78 1.5', haze: '#f6dcae', top: '#4f9ac8', low: '#f2dcae' },
  { at: 0.72, high: 0.12, sun: '#ffc98a 2.5', sky: '#ffe0bc 1.4', earth: '#b57f70 1.4', haze: '#f6bd84', top: '#6d8fb4', low: '#fbb46c' },
  { at: 0.84, high: -0.02, sun: '#8f94dc 1.6', sky: '#a3aaea 1.35', earth: '#7668a4 1.3', haze: '#7f7ab4', top: '#22326c', low: '#e0866f' },
  { at: 0.92, high: -0.1, sun: '#8b96e0 1.55', sky: '#9ba8ec 1.35', earth: '#6d68a8 1.3', haze: '#6f74b4', top: '#1a285c', low: '#6d6cac' },
].map((d) => ({ ...d, ...Object.fromEntries(['sun', 'sky', 'earth', 'haze', 'top', 'low'].map((n) => [n, tint(d[n])])) }));
DAY.push({ ...DAY[0], at: 1.001 });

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
const TENTS = [[-14.5, 2.4, 0.4], [-9.5, 6.6, 2.6], [-17.5, -3.6, 0.6], [4.6, 13.4, 2.4], [-12.4, 14.6, 2.6], [-15.4, 6.4, 1.9], [14.6, -2.8, -0.6], [8.6, 14.8, 3.2], [-19.4, 1.4, 1.2], [20.6, 7.6, -1.2]];
const WINDLASSES = [[-17.2, 11.4, 0.4], [-7.4, 12.6, 1.2], [19.6, -4.4, -0.5], [19.4, 0.4, 0.3], [-20, 8.4, 0.9], [0.6, 17.6, 0]];
const SHEEP = [[7, 9], [8.6, 10.4], [-10, 14], [-11.6, 15.2], [15, 11]];
const clearOf = (list, x, z, d) => list.every(([a, b]) => hypot(a - x, b - z) > d);
const free = (x, z, d) => !inCamp(x, z) && !byCreek(x, z, d) && !onRoad(x, z, 2.2) && hypot(x - COACH.x, z - COACH.z) > 4.5
  && hypot(x - HILL.x, z - HILL.z) > 5.5 && hypot(x - 2.9, z + 4) > 3.5 && !(abs(x - SWING.x - 0.8) < 3.4 && z < 0 && z > -20); // room to fly off the rope swing

export class Valley {
  constructor(scene) {
    this.scene = scene;
    this.land = new Terrain();
    this.solid = []; // round things you can't walk through: { x, z, r }
    this.water = makeWater();
    this.now = null;
    this.shadows = []; // of things that move, drawn together
    this.dark = new THREE.InstancedMesh(disc, shade, 64);
    this.dark.frustumCulled = false;
    const [sky, hills, clouds] = makeSky();
    this.sky = sky;
    this.clouds = clouds;
    // Nearest things first, so the ground, hills and sky never paint what will be covered up.
    for (const tile of this.land.tiles) tile.renderOrder = 6;
    this.water.renderOrder = 7;
    hills.renderOrder = clouds.renderOrder = 8;
    this.backdrop = new THREE.Group(); // moves with you when you leave the valley
    this.backdrop.add(sky, hills, clouds);
    scene.add(this.backdrop, ...this.land.tiles, this.water, this.dark);
    this.daylight(0.1);
    this.trees = scatter(11, 46, (x, z) => free(x, z, 3.4) && hypot(x, z - 3) > 5 && clearOf(TENTS, x, z, 2.8) && clearOf(WINDLASSES, x, z, 2.6) && hypot(x - HOME.x, z - HOME.z) > 4, 1.15, 1.8);
    // Fell trees nearest the camp first.
    this.trees.sort((a, b) => hypot(b[0] + 3, b[1]) - hypot(a[0] + 3, a[1]));
    this.shapes = { gum: merge(gum(false, 8, 1.75)), tall: merge(gum(true, 8, 1.75)) };
    this.shapes.grass = merge([-0.6, -0.25, 0.1, 0.45].map((a, k) => part(new THREE.ConeGeometry(0.05, 0.5 - abs(a) * 0.2, 3, 1, true), k % 2 ? '#8f9450' : '#b5b56a', [a * 0.35, 0.2, (k % 2) * 0.12], [0, 0, -a])));
    this.shapes.daisy = merge([[-0.24, 0.3, 0.05], [0.16, 0.38, 0.16], [0.05, 0.26, -0.2]].flatMap(([x, y, z]) => [
      part(new THREE.ConeGeometry(0.02, y, 3, 1, true), '#8f9450', [x, y / 2, z]),
      part(new THREE.ConeGeometry(0.1, 0.07, 6, 1, true), '#ffd84a', [x, y + 0.02, z], [Math.PI, 0, 0]),
      part(new THREE.CircleGeometry(0.1, 6), '#ffd84a', [x, y + 0.05, z], [-Math.PI / 2, 0, 0]),
      part(new THREE.CircleGeometry(0.045, 5), '#c98a1e', [x, y + 0.062, z], [-Math.PI / 2, 0, 0]),
    ]));
    this.shapes.rock = merge([part(ball(0.4, 7), '#a89a88', [0, 0.12, 0], [0, 0, 0], [1.2, 0.8, 1]), part(ball(0.24, 7), '#bfae98', [0.42, 0.06, 0.2])]);
  }
  height(x, z) { return this.land.height(x, z); }
  slope(x, z) { const h = (a, b) => this.height(x + a, z + b); return [atan2(h(0, 1) - h(0, -1), -2) + PI, 0, atan2(h(1, 0) - h(-1, 0), 2)]; } // the turn that lays something flat on the ground
  // Colour everything for a time of day, from 0 (morning) through noon and dusk to 1 (morning again).
  daylight(when, wet = 0) {
    const next = DAY.findIndex((d) => d.at > when), a = DAY[next - 1], b = DAY[next], k = (when - a.at) / (b.at - a.at);
    const { sun, sky, earth, haze } = toon.uniforms, blend = (name, out, i) => out.lerpColors(a[name], b[name], k).multiplyScalar(i);
    for (const [u, name] of [[sun, 'sun'], [sky, 'sky'], [earth, 'earth']]) u.value.setFromColor(blend(name, ink, (a[name].power + (b[name].power - a[name].power) * k) * (1 - wet * (name === 'sun' ? 0.5 : 0.08)) / PI));
    blend('haze', haze.value, 1);
    const air = (this.mood?.much ?? 0) * (1 - max(0, min(1, (when - 0.66) / 0.1, (0.995 - when) / 0.05))); // each year has its own weather, by day
    if (air) haze.value.lerp(this.mood.haze, air);
    haze.value.lerp(ink.set('#a9b1b0'), wet * 0.7);
    blend('top', this.sky.material.uniforms.top.value, 1);
    blend('low', this.sky.material.uniforms.low.value, 1);
    if (air) { this.sky.material.uniforms.low.value.lerp(this.mood.haze, air); this.sky.material.uniforms.top.value.lerp(this.mood.haze, air * 0.45); }
    for (const n of ['top', 'low']) this.sky.material.uniforms[n].value.lerp(ink.set(n === 'top' ? '#7d8c94' : '#b9bfba'), wet * 0.75);
    toon.uniforms.night.value = this.night = max(0, min(1, (when - 0.73) / 0.08, (0.995 - when) / 0.05));
    this.water.material.uniforms.dim.value.setRGB(1 - 0.58 * this.night, 1 - 0.54 * this.night, 1 - 0.2 * this.night);
    this.sky.material.uniforms.night.value = this.night * (1 - wet);
    this.sky.material.uniforms.sunAt.value.set(0.35, a.high + (b.high - a.high) * k, -0.9).normalize();
  }

  // Many copies of one shape, drawn together.
  stamp(geo, spots, material = toon, matrix = ([x, z, s, r]) => place([x, this.height(x, z) - 0.05, z], [0, r, 0], [s, s, s])) {
    if (!spots.length) return;
    const m = new THREE.InstancedMesh(geo, material, spots.length);
    spots.forEach((p, i) => { m.setMatrixAt(i, matrix(p)); });
    m.frustumCulled = false;
    this.now.add(m);
    return m;
  }
  put(name, x, z, r, turn = 0, bouncy = false) { // canvas is bouncy
    const { geo, sign } = model(name), at = place([x, this.height(x, z), z], [0, turn, 0]);
    this.pieces.push(geo.clone().applyMatrix4(at));
    if (sign) {
      const m = new THREE.Mesh(sign.text, new THREE.MeshBasicMaterial({ map: sign.map, transparent: true }));
      m.matrixAutoUpdate = false;
      m.matrix.copy(at);
      this.now.add(m);
    }
    if (r) this.solid.push({ x, z, r, bouncy });
  }

  // Rebuild the scenery for one year.
  show({ trees, tents, windlasses, sheep, wear, mud, store, smith, flag, marker, mood = ['#ffffff', 0, 75] }) {
    this.mood = { haze: new THREE.Color(mood[0]), much: mood[1] };
    toon.uniforms.fogFar.value = mood[2];
    if (this.now) {
      this.scene.remove(this.now);
      this.now.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.userData.own) o.geometry.dispose(); });
    }
    this.now = new THREE.Group();
    this.pieces = [];
    this.solid.length = 0;
    if (this.house) this.scene.remove(this.house);
    this.house = null;
    this.scene.add(this.now);
    this.land.reset(wear);
    this.water.material.uniforms.mud.value = mud;

    const standing = this.standing = this.trees.slice(0, trees);
    standing.forEach(([x, z, s]) => this.solid.push({ x, z, r: 0.35 * s, tree: true }));
    this.stamp(this.shapes.gum, standing.filter((_, i) => i % 2));
    this.stamp(this.shapes.tall, standing.filter((_, i) => !(i % 2)));
    this.stamp(model('stump').geo, this.trees.slice(trees));
    this.stamp(disc, standing, shade, ([x, z, s]) => place([x + 0.4, this.height(x + 0.4, z - 0.4) + 0.06, z - 0.4], this.slope(x + 0.4, z - 0.4), [1.25 * s, 1, 1.1 * s]));
    const open = (x, z) => !inCamp(x, z) && !byCreek(x, z, 3) && clearOf(WINDLASSES.slice(0, windlasses), x, z, 1.4) && clearOf(TENTS.slice(0, tents), x, z, 1.5), tufts = scatter(5, Math.round(280 * (1 - wear * 0.75)), open, 0.8, 1.5);
    const daisies = wear < 0.5 ? Math.round(70 * (1 - wear * 1.6)) : 0; // gone once the ground is dug over
    this.grass = this.stamp(this.shapes.grass, tufts.slice(daisies));
    this.daisies = this.stamp(this.shapes.daisy, tufts.slice(0, daisies));
    this.stamp(this.shapes.rock, [...scatter(8, 26, (x, z) => !inCamp(x, z) && !onRoad(x, z, 1.6), 0.6, 1.3), ...scatter(9, 16, (x, z) => abs(abs(z - creekAt(x)) - 2.3) < 0.3, 0.7, 1.2)]);

    this.put(smith, -12.5, -3.4, smith === 'smith' ? 1.7 : 2, 0, smith === 'smith');
    this.put(store, -6.6, -4, 1.7, 0, store === 'store');
    this.put('camp', -1.6, -5, 1.7, 0, true);
    this.put('forge', -9.9, -3, 0.65);
    this.put('anvil', ANVIL.x, ANVIL.z, 0.4);
    TENTS.slice(0, tents).forEach(([x, z, t]) => this.put('tentShut', x, z, 1.6, t, true));
    WINDLASSES.slice(0, windlasses).forEach(([x, z, t]) => { this.put('windlass', x, z, 1, t); this.land.dig(x + 1.6, z + 1.1, 0.9, 0.5); });
    SHEEP.slice(0, sheep).forEach(([x, z], i) => this.put('sheep', x, z, 0.5, i * 1.7));
    if (flag) {
      this.put('flagpole', HILL.x, HILL.z, 0.5);
      this.flag = eurekaFlag();
      this.flag.userData.own = true;
      this.flag.position.set(HILL.x + 0.05, this.height(HILL.x, HILL.z) + 3.95, HILL.z);
      this.now.add(this.flag);
    } else this.flag = null;
    if (marker) { this.put('marker', HILL.x + 1.5, HILL.z + 1.2, 0.2); this.put('windlass', HILL.x, HILL.z, 1); }
  }
  // Things that arrive partway through the story
  add({ garden, escort, coach, swing }) {
    this.put(swing ? 'swingTree' : 'stump', SWING.x + (swing ? 0 : 2.5), SWING.z);
    if (swing) this.solid.push({ x: SWING.x + 2.55, z: SWING.z, r: 0.45, tree: true });
    if (garden) this.put('stall', -14.6, -1.2, 0.9);
    if (escort) this.put('cart', 2.9, -4.6, 1, -0.2);
    if (coach) {
      this.put('coach', COACH.x, COACH.z, 1.4, PI);
      const h = horse(), x = COACH.x - 2.7;
      h.position.set(x, this.height(x, COACH.z), COACH.z);
      h.rotation.y = -PI / 2;
      this.pieces.push(still(h));
      this.solid.push({ x, z: COACH.z, r: 0.8 });
    }
    const m = new THREE.Mesh(merge(this.pieces), toon);
    m.userData.own = true;
    this.now.add(m);
    this.pieces = [];
  }
  // Your own camp, on its own so that it can be rebuilt when you improve it
  home(level) {
    if (this.house) { this.scene.remove(this.house); this.solid.splice(this.solid.indexOf(this.houseSolid), 1); }
    this.house = new THREE.Mesh(model(`home${level}`).geo, toon);
    this.house.position.set(HOME.x, this.height(HOME.x, HOME.z), HOME.z);
    this.house.rotation.y = HOME.turn;
    this.houseSolid = { x: HOME.x, z: HOME.z, r: [0.7, 1.6, 1.7, 2][level], bouncy: level === 1 };
    this.solid.push(this.houseSolid);
    this.scene.add(this.house);
    const [across, out] = FIRES[level];
    toon.uniforms.fires.value[0].set(...byCamp(across, out), 0, 0);
    toon.uniforms.fires.value[1].set(-9.9, -3, 0, 0); // the forge
  }
  tick(clock) {
    if (this.grass) this.grass.visible = !this.plain;
    if (this.daisies) this.daisies.visible = !this.plain;
    this.water.material.uniforms.t.value = clock;
    toon.uniforms.time.value = Math.floor(clock * 14) / 14; // in steps, like everything else that moves
    this.clouds.rotation.y = clock * 0.004;
    if (this.night) toon.uniforms.fires.value.forEach((f, i) => { f.z = this.night * (0.85 + 0.15 * sin(toon.uniforms.time.value * (9 + i * 2)) * sin(clock * 5.3)); });
    let n = 0;
    for (const m of this.shadows) if (m.visible) { m.updateMatrix(); this.dark.setMatrixAt(n++, m.matrix); }
    this.dark.count = n;
    this.dark.instanceMatrix.needsUpdate = true;
  }
  pose(t) { this.flag?.wave(t); }

  drop(shadow) { this.shadows.splice(this.shadows.indexOf(shadow), 1); }
  // A soft round shadow for something that moves
  shadow(r) {
    const m = new THREE.Object3D();
    m.scale.setScalar(r);
    this.shadows.push(m);
    return m;
  }
}
