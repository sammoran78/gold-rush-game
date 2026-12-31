// A playable test: run about a gold rush valley, dig real holes, wash the dirt and sell what you find.
import * as THREE from 'three';
import '@fontsource/rokkitt/latin-500.css';
import '@fontsource/rokkitt/latin-700.css';
import '@fontsource/im-fell-english/latin-400.css';
import { Person } from './character.js';
import { toon, mesh, merge, part, place, ball, cyl, box, cap } from './shapes.js';
import { model, gum } from './world.js';
import { Terrain, creekAt, WATER, HALF as EDGE } from './terrain.js';
import { Ambush } from './rob.js';
import { Hunt, HIDE, horse } from './hunt.js';
import { play, wake, setMuted, muted } from './sound.js';

await document.fonts.load('700 20px Rokkitt');
const $ = (id) => document.getElementById(id);
const { sin, cos, max, min, hypot, atan2, random, PI } = Math;
const clamp = THREE.MathUtils.clamp;
const between = (a, b) => a + random() * (b - a);
const angle = (a) => atan2(sin(a), cos(a));

toon.uniforms.fogFar.value = 75;
toon.uniforms.haze.value.set('#f6dcae');
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 160);
const land = new Terrain();
const H = (x, z) => land.height(x, z);
scene.add(land.mesh);

// Sky, sun and far hills
{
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
  scene.add(sky);
  const hills = [];
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * PI * 2, d = 50 + (i % 3) * 8;
    hills.push(part(ball(1, 12), ['#7f8f5a', '#8f9862', '#74875c'][i % 3], [sin(a) * d, -2, cos(a) * d], [0, i, 0], [13 + (i % 4) * 3, 8 + (i % 5) * 2.2, 10]));
  }
  scene.add(mesh(hills));
}

// The creek
const water = new THREE.Mesh(new THREE.PlaneGeometry(70, 12, 1, 1).rotateX(-PI / 2).translate(0, WATER, -10), new THREE.ShaderMaterial({
  transparent: true,
  uniforms: { t: { value: 0 } },
  vertexShader: 'varying vec2 w; void main() { w = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float t; varying vec2 w; void main() {
    float k = w.y + 10.0 - 2.2 * sin(w.x * 0.16);
    float a = sin(w.x * 1.1 + t * 1.6 + sin(k * 2.0) * 1.2) * sin(k * 3.2 + sin(w.x * 0.6 + t) * 0.8);
    vec3 col = mix(vec3(0.06, 0.32, 0.36), vec3(0.12, 0.47, 0.48), step(0.1, a));
    col = mix(col, vec3(0.72, 0.9, 0.82), step(0.86, a));
    col = mix(col, vec3(0.75, 0.92, 0.85), step(2.02 + 0.08 * sin(w.x * 3.0 + t * 2.0), abs(k)));
    gl_FragColor = vec4(col, 0.86);
    #include <colorspace_fragment>
  }`,
}));
scene.add(water);

// Trees, grass and rocks are stamped out many times from one shape each.
const solid = [];
function stamp(geo, spots) {
  const m = new THREE.InstancedMesh(geo, toon, spots.length);
  spots.forEach(([x, z, s, r], i) => m.setMatrixAt(i, place([x, H(x, z) - 0.05, z], [0, r, 0], [s, s, s])));
  m.frustumCulled = false;
  scene.add(m);
}
let seed = 11;
const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const camp = (x, z) => hypot((x + 9) * 0.8, z + 1.5) < 7.5;
const spots = (n, test, s0, s1) => {
  const out = [];
  for (let k = 0; out.length < n && k < n * 30; k++) {
    const x = rnd(-27, 27), z = rnd(-27, 27);
    if (test(x, z)) out.push([x, z, rnd(s0, s1), rnd(0, 6.3)]);
  }
  return out;
};
const RICH = [[6.6, -2.2], [12, 2], [17, -4], [-4, 13], [11, 12], [-17, 9], [20, 9]].map(([x, z]) => ({ x, z, left: 16 }));
const COACH = { x: 18.5, z: 16.5 }, onRoad = (x, z, d) => { // the track from the camp to the Melbourne coach
  const t = clamp((x * COACH.x + (z - 1) * (COACH.z - 1)) / (COACH.x ** 2 + (COACH.z - 1) ** 2), 0, 1.3);
  return hypot(x - COACH.x * t, z - 1 - (COACH.z - 1) * t) < d;
};
const byCreek = (x, z, d) => Math.abs(z - creekAt(x)) < d;
const trees = spots(42, (x, z) => !camp(x, z) && !onRoad(x, z, 2.2) && hypot(x - COACH.x, z - COACH.z) > 4.5 && hypot(x - 2.9, z + 4) > 3.5 && !byCreek(x, z, 3.4) && hypot(x, z - 3) > 5 && RICH.every((g) => hypot(x - g.x, z - g.z) > 3.4), 1.15, 1.8);
trees.forEach(([x, z, s]) => solid.push({ x, z, r: 0.35 * s }));
stamp(merge(gum(false, 9, 1.75)), trees.filter((_, i) => i % 2));
stamp(merge(gum(true, 9, 1.75)), trees.filter((_, i) => !(i % 2)));
stamp(merge([-0.6, -0.25, 0.1, 0.45].map((a, k) => part(new THREE.ConeGeometry(0.05, 0.5 - Math.abs(a) * 0.2, 4), k % 2 ? '#8f9450' : '#b5b56a', [a * 0.35, 0.2, (k % 2) * 0.12], [0, 0, -a]))),
  spots(260, (x, z) => !camp(x, z) && !byCreek(x, z, 3), 0.8, 1.5));
stamp(merge([part(ball(0.4, 7), '#a89a88', [0, 0.12, 0], [0, 0, 0], [1.2, 0.8, 1]), part(ball(0.24, 7), '#bfae98', [0.42, 0.06, 0.2])]),
  [...spots(26, (x, z) => !camp(x, z), 0.6, 1.3), ...spots(16, (x, z) => Math.abs(Math.abs(z - creekAt(x)) - 2.3) < 0.3, 0.7, 1.2)]);

const upright = new THREE.Matrix4();
function building(name, x, z, r, turned = 0) {
  const m = model(name, upright);
  m.rotation.y = turned;
  m.position.set(x, H(x, z), z);
  scene.add(m);
  solid.push({ x, z, r });
}
building('smith', -12.5, -3.4, 1.7);
building('store', -6.6, -4, 1.7);
building('tentShut', -14.5, 2.4, 1.6);
building('forge', -9.9, -3, 0.65);
building('anvil', -10.4, -1.5, 0.4);
building('camp', -1.6, -5, 1.7);
building('cart', 2.9, -4.6, 1.0, -0.2);
building('coach', COACH.x, COACH.z, 1.4, PI);
{
  const h = horse(); // it stands in front of the coach, waiting
  h.position.set(COACH.x - 2.7, H(COACH.x - 2.7, COACH.z), COACH.z);
  h.rotation.y = -PI / 2;
  scene.add(h);
  solid.push({ x: COACH.x - 2.7, z: COACH.z, r: 0.8 });
}
building('stall', -14.6, -1.2, 0.9);

// Round shadows under everything that moves or stands
const dark = new THREE.MeshBasicMaterial({ color: '#2a1408', transparent: true, opacity: 0.28, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
const disc = new THREE.CircleGeometry(1, 18).rotateX(-PI / 2);
{
  const m = new THREE.InstancedMesh(disc, dark, trees.length);
  trees.forEach(([x, z, s], i) => m.setMatrixAt(i, place([x + 0.4, H(x, z) + 0.05, z - 0.4], [0, 0, 0], [1.25 * s, 1, 1.1 * s])));
  scene.add(m);
}
const blob = (r) => { const m = new THREE.Mesh(disc, dark); m.scale.setScalar(r); scene.add(m); return m; };

// People
const upr = { upright: true };
function person(o, x, z, face) {
  const p = new Person({ ...upr, ...o });
  p.stand.position.set(x, H(x, z), z);
  p.root.rotation.y = face;
  scene.add(p.stand);
  p.blob = blob(0.42);
  p.blob.position.set(x, H(x, z) + 0.03, z);
  return p;
}
const you = person({ shirt: '#d8432f', trousers: '#4d6379', skin: '#e2a57c', hair: '#6b3f24', hat: '#9a6b38', scarf: '#f0c04c' }, 0, 3, PI);
const smith = person({ action: 'hammer', shirt: '#e8dcc0', trousers: '#5a4a3d', skin: '#d79a74', hair: '#8b8078', beard: '#a49a90', apron: '#7a4a2c', size: 1.1 }, -10.95, -1.8, 0.9);
const keeper = person({ action: 'idle', shirt: '#4f7d78', trousers: '#4f7d78', skirt: '#4f7d78', skin: '#e8b490', hair: '#7c3f22', apron: '#f0e4c8', bun: true, braces: false }, -5.3, -1.6, 0.25);
const officer = person({ action: 'idle', shirt: '#34486b', trousers: '#ddd0b4', skin: '#e2a57c', hair: '#8b8078', beard: '#8b8078', cap: '#34486b', braces: false, size: 1.08 }, -0.3, -2.7, 0.1);
// The Wadawurrung trader and Lee Wing are placeholders for consultants to review: names, clothes and words.
const trader = person({ action: 'idle', shirt: '#8b5e3d', trousers: '#6b5138', skin: '#8a5a3e', hair: '#241814', cloak: '#85766a', braces: false, phase: 0.4 }, -5.4, 4.4, 0.9);
const gardener = person({ action: 'idle', shirt: '#56708a', trousers: '#4a4f57', skin: '#dba67c', hair: '#201713', hat: '#b08a55', apron: '#cdbb92', braces: false, phase: 2 }, -14.6, -2.5, 0.2);
const guard = person({ action: 'idle', shirt: '#34486b', trousers: '#ddd0b4', skin: '#c98d66', hair: '#3a261c', cap: '#34486b', braces: false, phase: 1.3 }, 4.7, -3.4, -0.2);
const buyer = person({ action: 'idle', shirt: '#3f4a45', trousers: '#33383a', skin: '#e2a57c', hair: '#a8662f', beard: '#a8662f', hat: '#2f2a28', scarf: '#c9a24a', braces: false, phase: 2.2 }, COACH.x + 1.9, COACH.z - 1.6, PI + 0.3);
const robbers = [
  person({ shirt: '#4b3a4a', trousers: '#33302f', skin: '#d79a74', hair: '#2f201a', hat: '#2e2522', mask: '#b23a2e', braces: false }, 0, 0, 0),
  person({ shirt: '#3c4a3a', trousers: '#4a3a2e', skin: '#e2a57c', hair: '#6b3f24', hat: '#4a3526', mask: '#3f5f8a', braces: false, size: 1.1 }, 0, 0, 0),
];
const mates = [ // other diggers, who shout when troopers come
  person({ action: 'dig', shirt: '#b8742f', trousers: '#4a4f57', skin: '#d79a74', hair: '#2f201a', hat: '#4b372b' }, 9.2, -0.4, -1),
  person({ action: 'dig', shirt: '#8a8a55', trousers: '#5e4b3a', skin: '#c98d66', hair: '#3a261c', hat: '#6b4a30', beard: '#3a261c', phase: 0.7 }, 1.6, 10.4, 2.4),
];
for (const o of [officer, guard, buyer, trader, gardener, ...mates]) solid.push({ x: o.stand.position.x, z: o.stand.position.z, r: 0.45 });
for (const o of mates) land.dig(o.stand.position.x + sin(o.root.rotation.y) * 1.1, o.stand.position.z + cos(o.root.rotation.y) * 1.1, 1.1, 0.7);
solid.push({ x: -10.95, z: -1.8, r: 0.45 }, { x: -5.3, z: -1.6, r: 0.45 });

// Your dog
const dog = { x: 1.6, z: 3.6, face: PI, v: 0, bark: 3, g: new THREE.Group(), blob: blob(0.32), at: null };
{
  const C = '#c98a4a', W = '#f2e2c2', D = '#4a2f22';
  dog.g.add(mesh([
    part(cap(0.15, 0.34), C, [0, 0.4, 0], [PI / 2, 0, 0]), part(ball(0.13, 10), W, [0, 0.36, 0.2]),
    part(cyl(0.075, 0.1, 0.22, 9), C, [0, 0.54, 0.26], [0.7, 0, 0]),
  ]));
  dog.head = new THREE.Group();
  dog.head.position.set(0, 0.64, 0.34);
  dog.head.add(mesh([
    part(ball(0.15, 12), C), part(ball(0.085, 10), W, [0, -0.04, 0.14], [0, 0, 0], [0.9, 0.8, 1.3]), part(ball(0.035, 8), D, [0, -0.01, 0.25]),
    ...[-1, 1].flatMap((s) => [part(ball(0.022, 6), '#241510', [s * 0.065, 0.045, 0.125]), part(new THREE.ConeGeometry(0.06, 0.16, 6), D, [s * 0.1, 0.15, -0.02], [0, 0, -s * 0.25])]),
  ]));
  dog.tail = new THREE.Group();
  dog.tail.position.set(0, 0.48, -0.28);
  dog.tail.add(mesh([part(cap(0.035, 0.24), C, [0, 0.12, -0.06], [-0.5, 0, 0]), part(ball(0.045, 8), W, [0, 0.25, -0.13])]));
  dog.legs = [[-0.09, 0.2], [0.09, 0.2], [-0.09, -0.18], [0.09, -0.18]].map(([x, z]) => {
    const l = new THREE.Group();
    l.position.set(x, 0.34, z);
    l.add(mesh([part(cyl(0.045, 0.035, 0.32, 7), C, [0, -0.16, 0]), part(ball(0.05, 7), W, [0, -0.31, 0.02])]));
    dog.g.add(l);
    return l;
  });
  dog.g.add(dog.head, dog.tail);
  scene.add(dog.g);
}

// Kangaroos that bound away when you get close
const rooShape = merge([
  part(ball(0.34, 10), '#b98a5e', [0, 0.72, -0.05], [0.5, 0, 0], [0.8, 1.35, 0.9]), part(ball(0.2, 9), '#e6cfa6', [0, 0.78, 0.16], [0.4, 0, 0], [0.8, 1.4, 0.6]),
  part(cyl(0.08, 0.13, 0.36, 8), '#b98a5e', [0, 1.2, 0.2], [0.35, 0, 0]), part(ball(0.13, 9), '#b98a5e', [0, 1.42, 0.3], [0.3, 0, 0], [0.85, 0.9, 1.35]), part(ball(0.04, 6), '#3a261c', [0, 1.39, 0.47]),
  ...[-1, 1].flatMap((s) => [
    part(new THREE.ConeGeometry(0.05, 0.28, 6), '#a67a52', [s * 0.09, 1.64, 0.2], [-0.2, 0, -s * 0.25]), part(ball(0.02, 6), '#1c110c', [s * 0.095, 1.46, 0.36]),
    part(ball(0.18, 8), '#a67a52', [s * 0.2, 0.46, 0], [0, 0, 0], [0.6, 1.2, 1.1]), part(box(0.1, 0.07, 0.5), '#8a623f', [s * 0.2, 0.05, 0.12]), part(cyl(0.035, 0.03, 0.3, 6), '#8a623f', [s * 0.17, 0.88, 0.3], [0.9, 0, 0]),
  ]),
  part(new THREE.ConeGeometry(0.11, 1, 8), '#a67a52', [0, 0.32, -0.66], [-1.95, 0, 0]),
]);
const roos = [[9, 7], [10.6, 8.2], [8.2, 9.4], [-14, 12], [-12.5, 13.4]].map(([x, z], i) => {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(rooShape, toon));
  g.scale.setScalar(i % 2 ? 0.8 : 1.05);
  scene.add(g);
  return { x, z, g, face: i, t: i * 0.3, fear: 0, blob: blob(0.45) };
});

// Flying dirt, water drops and gold
const BITS = 220, bits = Array.from({ length: BITS }, () => ({ life: 0 }));
const bitMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), BITS);
bitMesh.frustumCulled = false;
for (let i = 0; i < BITS; i++) bitMesh.setColorAt(i, new THREE.Color('#fff'));
scene.add(bitMesh);
let nextBit = 0;
function burst(n, x, y, z, colors, { up = 4, out = 2, size = 0.12, life = 0.9, g = 12 } = {}) {
  for (let i = 0; i < n; i++) {
    const k = nextBit++ % BITS, a = random() * PI * 2, o = random() * out;
    Object.assign(bits[k], { x, y, z, vx: cos(a) * o, vz: sin(a) * o, vy: up * between(0.6, 1.1), size: size * between(0.6, 1.3), life: life * between(0.7, 1.1), g, spin: random() * 6 });
    bitMesh.setColorAt(k, new THREE.Color(colors[i % colors.length]));
  }
  bitMesh.instanceColor.needsUpdate = true;
}
const GOLD = ['#ffd84a', '#fff0a0', '#ffb91f'];

// ---- The game ----
const s = { load: 0, inLoad: 0, specks: 0, pence: 0, steel: false, cradle: false, licence: 0, sent: null, trips: 0, robbed: 0, nextRob: 0, found: 0, hunts: 0, hidden: 0, next: Infinity, mode: 'run', swirl: 0, side: 0, step: 0, sold: false, washed: false };
const CITY = 9, ESCORT = 12, TRIP = 45, CARRY = 8; // Melbourne pays more; the escort charges 1s an ounce; robbers want at least 8 specks
const PRICE = 7, STEEL = 30, CRADLE = 120, LICENCE = 240, MONTH = 4, FINE = 1200; // the cradle's price and a month of 4 hunts are made up for play
const full = () => (s.cradle ? 10 : 5), swirls = () => (s.cradle ? 8 : 12);
// a speck is a hundredth of an ounce, worth about 7 pence; new steel is 2s 6d
const money = (d) => [d >= 240 && `£${Math.floor(d / 240)}`, d % 240 >= 12 && `${Math.floor((d % 240) / 12)}s`, (d % 12 || !d) && `${d % 12}d`].filter(Boolean).join(' ');
function hud() {
  $('gold').textContent = `${(s.specks / 100).toFixed(2)} oz`;
  $('cash').textContent = money(s.pence);
  $('bucket').innerHTML = Array.from({ length: full() }, (_, i) => `<i class="${i < s.load ? 'on' : ''}"></i>`).join('');
  $('paper').textContent = s.licence ? `${s.licence} hunt${s.licence > 1 ? 's' : ''}` : 'none';
  $('paperBox').classList.toggle('none', !s.licence);
  const lost = hunt.active && !s.licence;
  $('goal').classList.toggle('danger', lost || gang.chasing);
  $('goal').textContent = lost ? (hidden() ? 'Stay down until the trooper rides off' : 'No licence! Run, or jump into a deep hole and stay still')
    : gang.chasing ? 'Bushrangers! Run for the coach or the camp, and let your dog help'
    : s.steel && s.specks >= 5 ? 'Sell at the store, or get more from Melbourne: send it by escort or carry it to the coach'
    : hunt.active ? 'Licence hunt! You have your paper, so you’re safe'
    : s.steel && !s.licence && s.pence >= LICENCE ? 'You can afford a licence. Buy one at the commissioner’s tent'
    : s.steel && s.licence && !s.cradle ? `Save ${money(CRADLE)} for a cradle, to wash twice as much dirt`
    : s.steel && s.cradle && s.specks < 5 && s.load < full() ? `You’ve found ${(s.found / 100).toFixed(2)} oz so far. Can you reach ${(Math.floor(s.found / 100) + 1).toFixed(0)} oz?`
    : s.steel && s.specks < 5 && s.load < full() ? `Save ${money(LICENCE)} for a licence, or dodge the troopers`
    : !s.steel && s.pence >= STEEL ? 'Ask the shovel maker for new steel on your shovel'
    : s.specks >= 5 ? 'Sell your gold at the general store'
    : s.load >= full() ? 'Your bucket is full. Wash it at the creek'
    : s.load && s.inLoad ? 'There’s gold in that dirt! Fill your bucket'
    : s.washed ? 'Dig up more dirt. Your dog can smell a good spot'
    : 'Follow your dog and dig where it barks';
}
function pop(text, x, y, z, big) {
  const v = new THREE.Vector3(x, y, z).project(camera), e = document.createElement('b');
  if (v.z > 1) return;
  e.className = big ? 'pop big' : 'pop';
  e.textContent = text;
  e.style.left = `${((v.x + 1) / 2) * 100}%`;
  e.style.top = `${((1 - v.y) / 2) * 100}%`;
  $('game').append(e);
  setTimeout(() => e.remove(), 1300);
}
function bump(id) { $(id).animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); }

const keys = new Set(), p = you.stand.position;
let vy = 0, air = false, squash = 0, runT = 0, digT = 0, hitDone = false, wantDig = false, camYaw = PI, drag = null, look = 0, shake = 0, face = PI, stepT = 0, slow = 0;
const front = (d) => [p.x + sin(face) * d, p.z + cos(face) * d];
const near = (o, d) => hypot(o.stand.position.x - p.x, o.stand.position.z - p.z) < d;
const atCreek = () => byCreek(p.x, p.z, 3.4);
const rich = (x, z) => RICH.find((g) => g.left > 0 && hypot(g.x - x, g.z - z) < 2.6);

function offer() { // what the action key does here
  if (s.mode !== 'run') return null;
  if (near(keeper, 2.6)) return s.specks ? ['Sell your gold', sell] : ['Talk', () => say(keeper, 'Bring me gold and I’ll weigh it fairly.')];
  if (near(smith, 2.6)) return s.cradle ? ['Talk', () => say(smith, 'I’ve nothing left to sell you. Off you go!')]
    : s.steel ? [`Cradle, ${money(CRADLE)}`, buyCradle] : [`New steel, ${money(STEEL)}`, buy];
  if (near(officer, 2.6)) return s.licence ? ['Talk', () => say(officer, 'Your licence is in order. Keep it on you.')] : [`Licence, ${money(LICENCE)}`, buyLicence];
  if (near(guard, 2.7)) return s.sent ? ['Talk', () => say(guard, 'Your gold is on its way to Melbourne.')] : s.specks ? [`Send gold, fee ${money(fee())}`, sendGold] : ['Talk', () => say(guard, 'We take gold to Melbourne under guard. It’s one shilling an ounce.')];
  if (near(buyer, 2.7)) return s.specks ? ['Sell at the Melbourne price', sellCity] : ['Talk', () => say(buyer, 'I pay Melbourne prices, if your gold gets this far.')];
  if (near(trader, 2.4)) return ['Talk', () => say(trader, 'The creek ran clear before the diggers came. Look at it now.')];
  if (near(gardener, 2.8)) return ['Talk', () => say(gardener, 'Fresh vegetables today. They sell faster than gold comes out of the ground.')];
  if (atCreek() && s.load) return ['Wash your dirt', startPan];
  return null;
}
function say(who, text) {
  s.talk = { who, until: clock + 4 };
  $('bubble').textContent = text;
}
function sell() {
  const d = s.specks * PRICE;
  s.pence += d;
  say(keeper, `That’s ${(s.specks / 100).toFixed(2)} ounces. Here’s ${money(d)} for it.`);
  s.specks = 0;
  if (!s.sold) s.next = clock + 40; // the first hunt comes once you know the ropes
  s.sold = true;
  play('coin');
  bump('cash');
  hud();
}
function buy() {
  if (s.pence < STEEL) { play('no'); return say(smith, `New steel is ${money(STEEL)}. Come back when you’ve sold some gold.`); }
  s.pence -= STEEL;
  s.steel = true;
  play('cheer');
  burst(30, p.x, p.y + 1.4, p.z, GOLD, { up: 6, out: 3, size: 0.09 });
  say(smith, 'There! She’ll cut through clay like butter.');
  hud();
}
const fee = () => ESCORT * Math.ceil(s.specks / 100);
function sendGold() { // safe but slow
  const d = s.specks * CITY - fee();
  if (d <= 0) { play('no'); return say(guard, 'The fee would eat all of that. Bring me more.'); }
  s.sent = { pence: d, at: clock + TRIP };
  s.specks = 0;
  play('coin');
  say(guard, `Locked in the strongbox. You’ll get ${money(d)} when we’re back.`);
  hud();
}
function sellCity() {
  const d = s.specks * CITY, first = !s.trips++;
  s.pence += d;
  s.specks = 0;
  if (gang.active) gang.flee();
  play(first ? 'cheer' : 'coin');
  bump('cash');
  burst(20, p.x, p.y + 1.4, p.z, GOLD, { up: 5, out: 2, size: 0.09 });
  say(buyer, `You made it! ${money(d)}, the full Melbourne price.`);
  hud();
}
const gang = new Ambush(robbers, {
  H, solid, you: you.stand.position, dog,
  safe: () => !s.specks || camp(p.x, p.z) || hypot(p.x - COACH.x, p.z - COACH.z) < 3.5,
  on: {
    spring(m) { play('alarm'); banner('Bail up!', 'Bushrangers want your gold'); s.gang = m; hud(); },
    scared(m) { play('bark'); pop('Call off that dog!', m.x, H(m.x, m.z) + 2.3, m.z); hud(); },
    caught() {
      const n = s.specks;
      s.specks = 0;
      s.robbed++;
      s.nextRob = clock + 40;
      play('robbed');
      burst(24, p.x, p.y + 1, p.z, GOLD, { up: 5, out: 3, size: 0.09 });
      card('Robbed!', `The bushrangers take your ${(n / 100).toFixed(2)} ounces of gold. In 1853, bushrangers held up a real gold escort near Heathcote and took more than 2,000 ounces.`, 'Dig up some more');
      hud();
    },
    end() { s.nextRob = clock + 60; play('phew'); if (s.specks) pop('They’ve run off!', p.x, p.y + 2.2, p.z, true); hud(); },
  },
});
function watchRoad() { // is anyone waiting for you, and has the escort come back?
  if (s.sent && clock > s.sent.at) {
    s.pence += s.sent.pence;
    banner('The escort got through', `Your gold sold for ${money(s.sent.pence)} in Melbourne`);
    s.sent = null;
    play('coin');
    bump('cash');
    hud();
  }
  const far = hypot(p.x - COACH.x, p.z - COACH.z);
  if (s.steel && s.specks >= CARRY && s.mode === 'run' && !gang.active && !hunt.active && clock > s.nextRob && !camp(p.x, p.z) && far < 17 && far > 9 && onRoad(p.x, p.z, 5)) gang.spring(atan2(COACH.x - p.x, COACH.z - p.z));
}
function buyCradle() {
  if (s.pence < CRADLE) { play('no'); return say(smith, `A cradle is ${money(CRADLE)}. It washes twice as much dirt.`); }
  s.pence -= CRADLE;
  s.cradle = true;
  play('cheer');
  burst(30, p.x, p.y + 1.4, p.z, GOLD, { up: 6, out: 3, size: 0.09 });
  say(smith, 'Rock it like a baby and the gold stays behind.');
  hud();
}
function buyLicence() {
  if (s.pence < LICENCE) { play('no'); return say(officer, `One pound for one month. No licence, no digging!`); }
  s.pence -= LICENCE;
  s.licence = MONTH;
  play('cheer');
  hud();
  card('Your gold licence', 'It costs £1 and lasts one month. Diggers paid the same whether they found gold or not, and most had no vote on it.', 'Keep it safe', true);
}
function card(title, text, button, paper) { // stops the game until you close it
  keys.clear();
  s.paused = true;
  $('card').className = paper ? 'paper' : '';
  $('cardTitle').textContent = title;
  $('cardText').textContent = text;
  $('cardGo').textContent = button;
  $('card').hidden = false;
  $('banner').hidden = true;
  $('cardGo').focus();
}
function closeCard() { $('card').hidden = true; s.paused = false; $('view').focus(); }
$('cardGo').addEventListener('click', closeCard);

// Licence hunts
const hidden = () => !air && land.depth(p.x, p.z) > HIDE && !keys.size && s.mode === 'run';
const hunt = new Hunt(scene, person({ action: 'ride', shirt: '#34486b', trousers: '#ddd0b4', skin: '#e2a57c', hair: '#6b3f24', cap: '#34486b', braces: false }, 0, 0, 0), blob(0.9), {
  H: (x, z) => max(H(x, z), WATER - 0.4) + min(1.4, land.depth(x, z)), solid, you: you.stand.position, hidden,
  slow: (x, z) => byCreek(x, z, 2.4),
  on: {
    warn() {
      s.hunts++;
      play('alarm');
      banner('Joe! Joe!', s.licence ? 'Troopers are coming to check licences' : 'That’s the diggers’ warning: troopers are coming!');
      hud();
    },
    start() { play('spot'); hud(); },
    spot() { if (!s.licence) { play('spot'); pop('You there! Stop!', hunt.x, H(hunt.x, hunt.z) + 3.2, hunt.z); } },
    lose() { if (!s.licence) { play('phew'); pop('Where did they go?', hunt.x, H(hunt.x, hunt.z) + 3.2, hunt.z); } },
    hoof(near) { if (near > 0) play('hoof', near); },
    caught() {
      if (s.licence) { s.checked = true; play('coin'); return say(hunt.rider, 'Licence? All in order. Good day to you.'); }
      s.caught = true;
      s.mode = 'run';
      $('pan').hidden = true;
      $('goal').hidden = false;
      const took = min(s.pence, FINE);
      s.pence -= took;
      play('no');
      Object.assign(p, { x: 1.1, z: -1 });
      p.y = H(p.x, p.z);
      camYaw = face = PI + 0.6;
      card('Caught with no licence!', `${took ? `The fine takes your ${money(took)}.` : 'You have no money for the fine, so you spend a night in the lock-up.'} In real life the fine was up to £5, and half of it could go to the officer who caught you.`, 'Back to digging');
    },
    end() {
      if (s.licence) { s.licence--; if (!s.licence) banner('Your licence has run out', 'Another month costs another £1'); }
      else if (!s.caught) { play('cheer'); banner('You got away!', 'The trooper gave up'); }
      s.caught = false;
      s.next = clock + between(70, 100);
      hud();
    },
  },
});
hunt.rider.blob.visible = false;
function banner(big, small) {
  const b = $('banner');
  b.innerHTML = `<b>${big}</b><span>${small}</span>`;
  b.hidden = false;
  clearTimeout(banner.t);
  banner.t = setTimeout(() => (b.hidden = true), 3600);
}
function startPan() {
  s.mode = 'pan';
  s.swirl = s.side = 0;
  const side = p.z > creekAt(p.x) ? 1 : -1;
  p.z = creekAt(p.x) + side * 2.55;
  face = side > 0 ? PI : 0;
  $('pan').hidden = false;
  $('goal').hidden = true;
  $('fill').style.width = '0';
}
function swirl(dir) {
  if (s.mode !== 'pan' || dir === s.side) return;
  s.side = dir;
  s.swirl++;
  $('fill').style.width = `${(s.swirl / swirls()) * 100}%`;
  play('splash');
  const [x, z] = front(0.75);
  burst(7, x, p.y + 0.55, z, ['#bfe6dc', '#8fcfc6', '#b98d5a'], { up: 2.6, out: 1.5, size: 0.07, life: 0.5 });
  if (s.swirl >= swirls()) finishPan(x, z);
}
function finishPan(x, z) {
  const n = s.inLoad;
  s.mode = 'run';
  $('pan').hidden = true;
  $('goal').hidden = false;
  s.load = s.inLoad = 0;
  s.washed = true;
  if (n) {
    burst(12 + n * 2, x, p.y + 0.7, z, GOLD, { up: 5, out: 1.6, size: 0.09, life: 1.2, g: 9 });
    for (let i = 0; i < min(n, 7); i++) setTimeout(() => play('speck', i), i * 80);
    pop(n >= 14 ? `A nugget! ${(n / 100).toFixed(2)} oz` : `${n} speck${n > 1 ? 's' : ''} of gold!`, x, p.y + 1.5, z, true);
    s.specks += n;
    s.found += n;
    bump('gold');
  } else { play('no'); pop('Only mud this time', x, p.y + 1.4, z); }
  hud();
}

function workedOut(g) { // the gold runs out here, and there is more somewhere else
  for (let i = 0; i < 200; i++) {
    const x = between(-20, 20), z = between(-20, 20);
    if (hypot(x, z) > 21 || camp(x, z) || byCreek(x, z, 5) || hypot(x - g.x, z - g.z) < 7 || land.depth(x, z) > 0.1 || solid.some((o) => hypot(o.x - x, o.z - z) < o.r + 1.6)) continue;
    Object.assign(g, { x, z, left: 16 });
    break;
  }
  dog.at = null;
}
function strike() { // the shovel hits the ground
  const [x, z] = front(1.15), r = s.steel ? 1.5 : 1.15;
  if (byCreek(x, z, 3) || camp(x, z) || hypot(x, z) > 25) { play('no'); return pop(camp(x, z) ? 'Not in the camp!' : 'Can’t dig here', x, p.y + 1.2, z); }
  const was = land.depth(x, z);
  const g = rich(x, z);
  if (was > 1.8) {
    if (g) workedOut(g);
    play('clink');
    shake = 0.1;
    return pop(g ? 'This hole’s worked out' : 'Solid rock', x, p.y + 1, z);
  }
  if (g && s.load >= full()) { play('no'); return pop('Bucket full', x, p.y + 1.2, z); } // don't waste good dirt
  land.dig(x, z, r, s.steel ? 0.62 : 0.38);
  const y = H(x, z), layer = was > 1 ? ['#c9bfa9', '#a79c88'] : was > 0.45 ? ['#d79b45', '#c08436'] : ['#8a5230', '#6b3d22'];
  play(was > 1 ? 'clink' : 'dig');
  shake = 0.09;
  burst(s.steel ? 20 : 13, x, y + 0.2, z, layer, { up: 5, out: 2.4, size: 0.15 });
  if (s.load >= full()) return pop('Bucket full', x, y + 1.3, z);
  s.load++;
  bump('bucket');
  if (g && was > 0.3) { // gold lies in the clay and gravel, not the topsoil
    const big = was > 1.2 && s.steel && random() < 0.06; // a rare nugget, deep down
    const n = big ? 25 + Math.floor(random() * 30) : min(g.left, was > 1 ? 3 + Math.floor(random() * 4) : 1 + Math.floor(random() * 2));
    g.left -= n;
    s.inLoad += n;
    burst(big ? 40 : 8, x, y + 0.2, z, GOLD, { up: 5.5, out: 1.2, size: 0.08, life: 1.1 });
    play('speck', s.load);
    if (big) play('cheer');
    pop(big ? 'A NUGGET!' : 'Something’s glinting!', x, y + 1.3, z, big);
    if (g.left <= 0) workedOut(g);
  }
  hud();
}

function jump() {
  if (air || s.mode !== 'run') return;
  vy = 7.2;
  air = true;
  play('jump');
}
function act() { wake(); offer()?.[1](); }

const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', KeyF: 'dig', ShiftLeft: 'dig', ShiftRight: 'dig' };
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey) return;
  wake();
  if (s.paused) { if (['KeyE', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); if (!e.repeat) closeCard(); } return; }
  $('start').hidden = true;
  const k = MAP[e.code];
  if (k) {
    keys.add(k);
    if (k === 'l' && !e.repeat) swirl(-1);
    if (k === 'r' && !e.repeat) swirl(1);
  } else if (e.code === 'Space') { if (!e.repeat) jump(); }
  else if (e.code === 'KeyE') { if (!e.repeat) act(); }
  else return;
  e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(MAP[e.code]));
addEventListener('blur', () => keys.clear());
$('view').addEventListener('pointerdown', (e) => {
  wake();
  if (!$('start').hidden) { $('start').hidden = true; return; }
  drag = { x: e.clientX, moved: 0 };
  $('view').setPointerCapture(e.pointerId);
  if (s.mode === 'pan') return swirl(s.side === 1 ? -1 : 1);
  wantDig = e.pointerType === 'mouse';
});
$('view').addEventListener('pointermove', (e) => {
  if (!drag) return;
  const d = e.clientX - drag.x;
  drag.x = e.clientX;
  drag.moved += Math.abs(d);
  if (drag.moved > 8) { wantDig = false; camYaw -= d * 0.007; look = 1.5; }
});
for (const n of ['pointerup', 'pointercancel']) $('view').addEventListener(n, () => { drag = null; wantDig = false; });
$('start').addEventListener('click', () => { wake(); $('start').hidden = true; });
$('act').addEventListener('click', act);
$('mute').addEventListener('click', () => { setMuted(!muted); $('mute').textContent = muted ? 'Sound off' : 'Sound on'; });
for (const b of document.querySelectorAll('[data-hold]')) { // on-screen buttons for touch
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    wake();
    $('start').hidden = true;
    const k = b.dataset.hold;
    if (k === 'jump') return jump();
    keys.add(k);
    if (k === 'l') swirl(-1);
    if (k === 'r') swirl(1);
  });
  for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, () => keys.delete(b.dataset.hold));
}

function movePlayer(dt) {
  const digging = s.mode === 'run' && !air && (keys.has('dig') || wantDig || digT > 0);
  let ix = keys.has('r') - keys.has('l'), iz = keys.has('u') - keys.has('d');
  const moving = s.mode === 'run' && !digging && (ix || iz);
  if (moving) {
    const want = camYaw + atan2(-ix, iz), wet = H(p.x, p.z) < WATER - 0.1;
    face += angle(want - face) * min(1, dt * 14);
    const v = wet ? 3 : 6;
    p.x += sin(want) * v * dt;
    p.z += cos(want) * v * dt;
    if (iz >= 0 && look <= 0) camYaw += angle(want - camYaw) * min(1, dt * (iz ? 1.6 : 0.9));
    runT += dt * (wet ? 0.8 : 1.35);
    stepT += dt;
    if (stepT > 0.27 && !air) { stepT = 0; play(wet ? 'splash' : 'step'); if (!wet) burst(2, p.x, p.y + 0.05, p.z, ['#dcb27e'], { up: 1.2, out: 0.7, size: 0.09, life: 0.4, g: 3 }); }
  }
  look = max(0, look - dt);
  const d = hypot(p.x, p.z);
  if (d > 25.5) { p.x *= 25.5 / d; p.z *= 25.5 / d; }
  for (const o of solid) {
    const q = hypot(p.x - o.x, p.z - o.z), r = o.r + 0.3;
    if (q < r && q > 0) { p.x = o.x + ((p.x - o.x) / q) * r; p.z = o.z + ((p.z - o.z) / q) * r; }
  }
  const floor = max(H(p.x, p.z), WATER - 0.55);
  if (air) {
    vy -= 20 * dt;
    p.y += vy * dt;
    if (p.y <= floor && vy < 0) { air = false; squash = 0.22; play('land'); burst(7, p.x, floor + 0.05, p.z, ['#dcb27e', '#c99a66'], { up: 1.8, out: 2, size: 0.1, life: 0.45, g: 5 }); }
  } else if (p.y - floor > 0.7) { air = true; vy = 0; }
  if (!air) p.y += (floor - p.y) * min(1, dt * 16);

  if (digging) { // one swing: down, bite, lift
    digT += dt * (s.steel ? 2.1 : 1.65);
    if (digT > 0.22 && !hitDone) { hitDone = true; strike(); }
    if (digT >= 1) { digT = 0; hitDone = false; }
    const [x, z] = front(1.15), g = rich(x, z);
    if (g && digT < 0.05) face += clamp(angle(atan2(g.x - p.x, g.z - p.z) - face), -0.2, 0.2) * 0.3;
  }
  you.action = s.mode === 'pan' ? 'pan' : hunt.active && hidden() ? 'hide' : digging ? 'dig' : air || moving ? 'walk' : 'idle';
  you.root.rotation.y = face;
  squash = max(0, squash - dt * 1.6);
  const q = air ? clamp(vy * 0.018, -0.08, 0.12) : -squash;
  you.root.scale.set(1.05 * (1 - q * 0.6), 1.05 * (1 + q), 1.05 * (1 - q * 0.6));
}

function moveDog(dt) {
  dog.bark -= dt;
  const heel = [p.x + sin(face + 2.3) * 1.5, p.z + cos(face + 2.3) * 1.5];
  if (dog.at && (dog.at.left <= 0 || hypot(dog.at.x - p.x, dog.at.z - p.z) > 26)) dog.at = null;
  if (!dog.at && s.load < full() && s.specks < 5) dog.at = RICH.filter((g) => g.left > 0).sort((a, b) => hypot(a.x - p.x, a.z - p.z) - hypot(b.x - p.x, b.z - p.z))[0] ?? null;
  const lead = !gang.chasing && dog.at && s.load < full() && s.mode === 'run';
  let to = heel;
  const foe = gang.closest; // your dog sees off bushrangers
  if (foe) dog.at = null;
  if (lead) { // stay in sight: run ahead, then wait for you
    const gap = hypot(dog.x - p.x, dog.z - p.z), left = hypot(dog.at.x + 1.7 - dog.x, dog.at.z + 0.6 - dog.z);
    to = gap > 9 && left > 1 ? [dog.x, dog.z] : [dog.at.x + 1.7, dog.at.z + 0.6];
  }
  if (foe) to = [foe.x, foe.z];
  const dx = to[0] - dog.x, dz = to[1] - dog.z, d = hypot(dx, dz), go = d > (lead || foe ? 0.3 : 0.9);
  dog.v += ((go ? min(6.6, 2 + d * 2) : 0) - dog.v) * min(1, dt * 8);
  if (go) { dog.face += angle(atan2(dx, dz) - dog.face) * min(1, dt * 9); dog.x += (dx / d) * min(d, dog.v * dt); dog.z += (dz / d) * min(d, dog.v * dt); }
  else dog.face += angle(atan2(p.x - dog.x, p.z - dog.z) - dog.face) * min(1, dt * 5);
  for (const o of solid) { const q = hypot(dog.x - o.x, dog.z - o.z), r = o.r + 0.3; if (q < r && q) { dog.x = o.x + ((dog.x - o.x) / q) * r; dog.z = o.z + ((dog.z - o.z) / q) * r; dog.x += 0.02; } }
  if (lead && dog.bark < 0 && hypot(dog.x - p.x, dog.z - p.z) < 22) {
    dog.bark = go ? 4 : 2.4;
    if (!go || hypot(dog.x - p.x, dog.z - p.z) > 6) { dog.hop = 0.3; play('bark'); pop('Woof!', dog.x, H(dog.x, dog.z) + 1.4, dog.z); }
  }
  dog.hop = max(0, (dog.hop ?? 0) - dt);
}
function poseDog(t) {
  const run = min(1, dog.v / 4), y = max(H(dog.x, dog.z), WATER - 0.2), hop = sin((dog.hop / 0.3) * PI) * 0.3;
  dog.g.position.set(dog.x, y + hop + Math.abs(sin(t * 13)) * 0.07 * run, dog.z);
  dog.g.rotation.set(sin(t * 13) * 0.08 * run, dog.face, 0);
  dog.legs.forEach((l, i) => (l.rotation.x = sin(t * 13 + (i % 3 ? PI : 0)) * 0.8 * run));
  dog.tail.rotation.z = sin(t * 16) * 0.6;
  dog.head.rotation.x = hop ? -0.4 : sin(t * 2) * 0.06;
}
function moveRoos(dt) {
  for (const r of roos) {
    const d = hypot(r.x - p.x, r.z - p.z);
    if (d < 6.5) { r.fear = 2.2; r.face = atan2(r.x - p.x, r.z - p.z) + sin(r.t * 3) * 0.3; }
    r.fear = max(0, r.fear - dt);
    r.t += dt;
    const hop = r.fear > 0 || (r.t % 7) < 1.1;
    const k = (r.t * 2.1) % 1;
    if (hop) {
      const v = r.fear > 0 ? 7 : 1.6;
      r.x += sin(r.face) * v * dt;
      r.z += cos(r.face) * v * dt;
      if (hypot(r.x, r.z) > 24 || camp(r.x, r.z) || byCreek(r.x, r.z, 3.5)) { r.face += 2.4 * dt * 4; r.x += (3 - r.x) * dt * 0.4; r.z += (8 - r.z) * dt * 0.4; }
    } else if (random() < dt * 0.1) r.face += between(-1, 1);
    const up = hop ? sin(k * PI) * (r.fear > 0 ? 1.1 : 0.35) : 0, g = H(r.x, r.z);
    r.g.position.set(r.x, g + up, r.z);
    r.g.rotation.set(hop ? cos(k * PI) * -0.28 : 0.12 + sin(r.t * 1.3) * 0.08, r.face, 0, 'YXZ');
    r.blob.position.set(r.x, g + 0.04, r.z);
  }
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), A = new THREE.Vector3(), B = new THREE.Vector3(), AX = new THREE.Vector3(1, 1, 0).normalize();
function moveBits(dt) {
  for (let i = 0; i < BITS; i++) {
    const b = bits[i];
    if (b.life > 0) {
      b.life -= dt;
      b.vy -= b.g * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const f = H(b.x, b.z) + 0.04;
      if (b.y < f) { b.y = f; b.vy *= -0.3; b.vx *= 0.5; b.vz *= 0.5; }
    }
    const k = b.life > 0 ? b.size * min(1, b.life * 5) : 0;
    bitMesh.setMatrixAt(i, M.compose(A.set(b.x || 0, b.y || 0, b.z || 0), Q.setFromAxisAngle(AX, (b.spin || 0) + b.life * 7), B.set(k, k, k)));
  }
  bitMesh.instanceMatrix.needsUpdate = true;
}

const eye = new THREE.Vector3(0, 4, 12), aim = new THREE.Vector3(0, 1.4, 3);
function moveCamera(dt) {
  const pan = s.mode === 'pan';
  let back = pan ? 2.7 : 6.4;
  const up = pan ? 1.9 : 3.1, yaw = pan ? face + 2.4 : camYaw;
  if (!pan) for (const o of solid) { // come closer rather than look through a tree or tent
    const ox = p.x - o.x, oz = p.z - o.z, along = ox * sin(yaw) + oz * cos(yaw), aside = Math.abs(ox * cos(yaw) - oz * sin(yaw));
    if (aside < o.r + 0.45 && along > 0.4) back = min(back, max(2.4, along - o.r - 0.6));
  }
  const x = p.x - sin(yaw) * back, z = p.z - cos(yaw) * back;
  A.set(x, max(p.y + up, H(x, z) + 1.1), z);
  B.set(p.x + sin(yaw) * (pan ? 0 : 1.4), p.y + (pan ? 0.6 : 1.35), p.z + cos(yaw) * (pan ? 0 : 1.4));
  eye.lerp(A, min(1, dt * 7));
  aim.lerp(B, min(1, dt * 10));
  camera.position.copy(eye);
  if (shake > 0) { shake = max(0, shake - dt * 0.6); camera.position.y += (random() - 0.5) * shake; camera.position.x += (random() - 0.5) * shake; }
  camera.lookAt(aim);
}

let sharp = min(devicePixelRatio, 1.5);
function resize() {
  const w = $('game').clientWidth, h = $('game').clientHeight;
  renderer.setPixelRatio(sharp);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w < h ? 68 : 52;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

let clock = 0, last = performance.now(), posed = -1, frames = 0, since = last;
function tick(dt) {
  clock += dt;
  movePlayer(dt);
  moveDog(dt);
  moveRoos(dt);
  moveBits(dt);
  watchRoad();
  gang.move(dt);
  if (clock > s.next && !gang.active) { s.next = Infinity; hunt.warn(); }
  hunt.move(dt);
  if (hunt.active && hidden() !== s.wasHidden) { s.wasHidden = hidden(); hud(); }
}
function frame(ms) {
  const dt = clamp((ms - last) / 1000, 0, 0.1);
  last = ms;
  for (let left = s.paused || !$('start').hidden ? 0 : dt; left > 0; left -= 0.034) tick(min(left, 0.034));
  const t = Math.floor(clock * 14) / 14;
  if (t !== posed) { // stepped, hand-drawn motion
    posed = t;
    you.pose(you.action === 'walk' ? (air ? 0.18 : Math.floor(runT * 16) / 16) : you.action === 'dig' ? digT / 0.55 : you.action === 'pan' ? s.swirl * 0.32 + t * 0.25 : t);
    smith.pose(t);
    for (const o of [keeper, officer, guard, buyer, trader, gardener, ...mates]) o.pose(t);
    hunt.pose(t);
    gang.pose(t);
    poseDog(t);
  }
  water.material.uniforms.t.value = clock;
  you.blob.position.set(p.x, H(p.x, p.z) + 0.05, p.z);
  dog.blob.position.set(dog.x, H(dog.x, dog.z) + 0.05, dog.z);
  moveCamera(dt);

  const o = offer();
  $('act').hidden = !o || s.paused;
  $('danger').style.opacity = hunt.active && !s.licence ? (hunt.chasing ? 0.75 : 0.3) : gang.chasing ? 0.6 : 0;
  if (o) $('actText').textContent = o[0];
  const b = $('bubble');
  if (s.talk && (clock > s.talk.until || !near(s.talk.who, 4.5))) s.talk = null;
  b.hidden = !s.talk;
  if (s.talk) {
    camera.updateMatrixWorld();
    A.copy(s.talk.who.stand.position).setY(s.talk.who.stand.position.y + 2.15).project(camera);
    b.style.left = `${clamp(((A.x + 1) / 2) * 100, 20, 80)}%`;
    b.style.top = `${clamp(((1 - A.y) / 2) * 100, 26, 70)}%`;
  }
  renderer.render(scene, camera);
  if (++frames && ms - since > 1000) {
    const fps = Math.round((frames * 1000) / (ms - since));
    $('fps').textContent = fps;
    frames = 0;
    since = ms;
    slow = fps < 38 ? slow + 1 : 0;
    if (slow >= 3 && sharp > 0.7) { sharp = max(0.7, sharp - 0.2); slow = 0; resize(); } // trade sharpness for speed
  }
  requestAnimationFrame(frame);
}
hud();
requestAnimationFrame(frame);
if (location.hash === '#test') window.test = { gang, money, person: you, renderer, scene, camera, hunt, land, hidden, closeCard, face: () => face, s, p, RICH, dog, keys, you, swirl, act, jump, info: () => ({ ...renderer.info.render, sharp }), turn: (f) => { face = camYaw = f; }, go: (x, z) => { p.x = x; p.z = z; p.y = H(x, z); }, offer: () => offer()?.[0], skip: (t) => { for (let i = 0; i < t * 30; i++) tick(1 / 30); } };
