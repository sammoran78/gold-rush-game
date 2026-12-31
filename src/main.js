import * as THREE from 'three';
import { Person, ink } from './character.js';
import { ground, cutout, creekZ, HALF, WORLD } from './paint.js';

const $ = (id) => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true });
const scene = new THREE.Scene();
scene.background = new THREE.Color('#8b8a4c');
scene.add(new THREE.HemisphereLight('#fff3dc', '#b98d78', 1.5));
const sun = new THREE.DirectionalLight('#fff0cf', 2.4);
sun.position.set(-5, 8, 6);
scene.add(sun);

// A flat, no-perspective camera looking down at 45 degrees.
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 80);
const focus = new THREE.Vector3(0.6, 0, -1);
let viewH = 8.6, viewW = 15;

const land = new THREE.Mesh(
  new THREE.PlaneGeometry(WORLD.w, WORLD.d).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ map: ground() }),
);
scene.add(land);

const shade = new THREE.MeshBasicMaterial({ color: '#3d2016', transparent: true, opacity: 0.3, depthWrite: false });
const disc = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2);
function shadow(x, z, rx, rz) {
  const m = new THREE.Mesh(disc, shade);
  m.position.set(x, 0.012, z);
  m.scale.set(rx, 1, rz);
  scene.add(m);
  return m;
}

const cards = [], solid = [];
function put(name, x, z, r = 0, scale = 1) {
  const m = cutout(name);
  m.position.set(x, 0, z);
  m.scale.setScalar(scale);
  scene.add(m);
  cards.push(m);
  if (r) {
    shadow(x + 0.1, z - 0.1, r * 1.08, Math.min(r * 0.45, 0.55));
    solid.push({ x, z, rx: r, rz: Math.min(r, 0.75) });
  }
}

put('smith', -5.6, -2.3, 2.1);
put('forge', -3.1, -2.1, 0.6);
put('anvil', -3.35, -0.55, 0.42);
put('store', 3.6, -4.7, 2);
put('tent', -1, -5.6, 1.7);
put('tentShut', 9.8, -5.6, 1.6);
put('tent', -12, -1.8, 1.7);
put('claim', -0.75, 0.75, 0.25);
put('barrels', -8.2, -1.9, 0.5);
put('windlass', -3.4, 7.6, 1.2);
put('windlass', 7.4, 4.6, 1.2);
put('windlass', 11, 6.2, 1.2);
for (const [n, x, z, s] of [
  ['gum', -9.2, -4.8, 1.05], ['gumTall', 6.9, -5.6, 1], ['gum', -4, -7.4, 1], ['gumTall', 1.6, -8, 1.05], ['gum', 12.6, -7.2, 1],
  ['gumTall', -14.6, -5, 1], ['gum', 14.6, -3.6, 1], ['gumTall', -8.4, 9.9, 1], ['gum', 4.4, 7.4, 0.95], ['gum', 14.6, 5, 1],
  ['gumTall', -13.6, 1.8, 0.95],
]) put(n, x, z, 0.4, s);
for (const [x, z] of [[-7.6, 0.4], [6.3, -2.3], [8.2, -3.4], [0.6, -3.2], [-10.4, -3.2], [3.2, 5.6], [10.6, -3]]) put('stump', x, z, 0.32);
for (let i = 0; i < 46; i++) {
  const x = ((i * 7.31) % 32) - 16, z = ((i * 4.77) % 18) - 9, off = z - creekZ(x);
  if (Math.abs(off) > HALF + 0.5 && !(off < -3.2 && off > -5.4)) put('tuft', x, z, 0, 0.8 + (i % 4) * 0.12);
}
for (const x of [-13, -8.4, -5.8, 2.9, 5.1, 9.6, 13]) put('rock', x, creekZ(x) + (x % 2 > 0 ? -1.1 : 1.15), 0, 0.9);

// Ripples drifting down the creek.
const rippleGeo = new THREE.PlaneGeometry(1, 0.045).rotateX(-Math.PI / 2);
const ripples = Array.from({ length: 34 }, (_, i) => {
  const m = new THREE.Mesh(rippleGeo, new THREE.MeshBasicMaterial({ color: '#e4e6cf', transparent: true, depthWrite: false }));
  m.userData = { off: ((i * 0.618) % 1) * 2.2 - 1.1, k: (i * 0.377) % 1, len: 0.4 + (i % 5) * 0.16 };
  scene.add(m);
  return m;
});

const people = [];
function cast(o, x, z, facing) {
  const p = new Person(o);
  p.stand.position.set(x, 0, z);
  p.root.rotation.y = facing;
  scene.add(p.stand);
  p.shadow = shadow(x, z, 0.42, 0.3);
  people.push(p);
  if (!o.player) solid.push({ x, z, rx: 0.45, rz: 0.4 });
  return p;
}
const edge = (x, side = -1) => creekZ(x) + side * (HALF + 0.12);
const player = cast({ player: true, shirt: '#c8402f', trousers: '#4d6379', skin: '#e2a57c', hair: '#6b3f24', hat: '#8a6238', scarf: '#e0b84f', carry: 'pan', size: 1.08 }, 0.5, -0.5, 0.5);
cast({ action: 'hammer', shirt: '#e8dcc0', trousers: '#5a4a3d', skin: '#d79a74', hair: '#8b8078', beard: '#a49a90', apron: '#7a4a2c', size: 1.1 }, -3.9, -0.85, 0.75);
cast({ action: 'idle', shirt: '#4f7d78', trousers: '#4f7d78', skirt: '#4f7d78', skin: '#e8b490', hair: '#7c3f22', apron: '#f0e4c8', bun: true, braces: false, phase: 1.3 }, 5.35, -3.7, 0.1);
cast({ action: 'pan', shirt: '#8a8a55', trousers: '#5e4b3a', skin: '#c98d66', hair: '#3a261c', hat: '#6b4a30', beard: '#3a261c', phase: 0.8 }, -4.3, edge(-4.3), 0.15);
cast({ action: 'pan', shirt: '#e8dcc0', trousers: '#6b5138', skin: '#e2a57c', hair: '#a8662f', hat: '#a77f4c', phase: 2.1 }, 3.9, edge(3.9), -0.35);
cast({ action: 'rock', shirt: '#b8742f', trousers: '#4a4f57', skin: '#d79a74', hair: '#2f201a', hat: '#4b372b' }, 6.2, edge(6.2) - 0.85, 1.25);
cast({ action: 'dig', shirt: '#5a7390', trousers: '#5e4b3a', skin: '#a86f4b', hair: '#241814', hat: '#8a6238', phase: 0.5 }, -8.2, 2.9, -0.9);
cast({ action: 'dig', shirt: '#c8402f', trousers: '#6b5138', skin: '#e2a57c', hair: '#a8662f', beard: '#a8662f', hat: '#6b4a30' }, 1.2, 5.3, 0.9);
cast({ action: 'dig', shirt: '#e8dcc0', trousers: '#4d6379', skin: '#d79a74', hair: '#3a261c', hat: '#a77f4c', phase: 1.1 }, -5.6, 7.3, 0.7);

// Movement: click or tap, or arrow keys and WASD.
let goal = null, panning = 0, stuck = 0;
const claim = { x: 0.9, z: edge(0.9) };
const keys = new Set();
const flag = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.27, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff3c9', transparent: true, depthWrite: false }));
flag.position.y = 0.02;
flag.visible = false;
scene.add(flag);

function clampToBank(p) {
  p.x = THREE.MathUtils.clamp(p.x, -13.5, 13.5);
  p.z = THREE.MathUtils.clamp(p.z, -7.2, edge(p.x));
  return p;
}
// Find a way round tents and people: a breadth-first search on a coarse grid.
const PAD = 0.3, CELL = 0.4;
const blocked = (x, z) => z > edge(x) + 0.01 || z < -7.2 || Math.abs(x) > 13.5 ||
  solid.some((s) => ((x - s.x) / (s.rx + PAD)) ** 2 + ((z - s.z) / (s.rz + PAD)) ** 2 < 1);
function clear(a, b) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.1);
  for (let i = 1; i < n; i++) if (blocked(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false;
  return true;
}
function route(from, to) {
  if (clear(from, to) && !blocked(to.x, to.z)) return [to];
  const key = (i, j) => i * 1000 + j, at = (i, j) => ({ x: i * CELL, z: j * CELL });
  const s = [Math.round(from.x / CELL), Math.round(from.z / CELL)], came = new Map([[key(...s), null]]), queue = [s];
  let best = s, bestD = Infinity;
  for (let q = 0; q < queue.length; q++) {
    const c = queue[q], p = at(...c), d = Math.hypot(p.x - to.x, p.z - to.z);
    if (d < bestD) { bestD = d; best = c; }
    if (d < CELL * 0.6) break;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const n = [c[0] + a, c[1] + b], g = at(...n);
      if (came.has(key(...n)) || blocked(g.x, g.z)) continue;
      came.set(key(...n), c);
      queue.push(n);
    }
  }
  const path = [];
  for (let c = best; c; c = came.get(key(...c))) path.unshift(at(...c));
  if (!blocked(to.x, to.z) && bestD < CELL) path.push(to);
  const out = [];
  let here = from;
  while (path.length) { // skip corners that aren't needed
    let i = path.length - 1;
    while (i > 0 && !clear(here, path[i])) i--;
    here = path[i];
    out.push(here);
    path.splice(0, i + 1);
  }
  return out;
}
let path = [];
function walkTo(x, z) {
  path = route(player.stand.position, clampToBank(new THREE.Vector3(x, 0, z)));
  goal = path.shift() ?? null;
  panning = stuck = 0;
  const end = path.at(-1) ?? goal;
  if (end) flag.position.set(end.x, 0.02, end.z);
}
const ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
$('view').addEventListener('pointerdown', (e) => {
  const r = e.target.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
  const hit = ray.ray.intersectPlane(floor, new THREE.Vector3());
  if (!hit) return;
  walkTo(hit.x, hit.z);
});
const MOVE = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'n', s: 'n' };
addEventListener('keydown', (e) => {
  const k = MOVE[e.key] ?? MOVE[e.key.toLowerCase?.()];
  if (k) { keys.add(k); goal = null; path = []; panning = 0; e.preventDefault(); }
  if (e.key.toLowerCase() === 'e') startPan();
});
addEventListener('keyup', (e) => keys.delete(MOVE[e.key] ?? MOVE[e.key.toLowerCase?.()]));
addEventListener('blur', () => keys.clear());

const near = () => Math.hypot(player.stand.position.x - claim.x, player.stand.position.z - claim.z) < 1.5;
function startPan() {
  if (!near() || panning) return;
  goal = null;
  panning = 6;
  player.stand.position.set(claim.x, 0, claim.z);
  heading = 0;
}
$('pan').addEventListener('click', startPan);

let stepped = true;
$('stepped').addEventListener('change', (e) => (stepped = e.target.checked));
$('lines').addEventListener('change', (e) => (ink.visible = e.target.checked));

let heading = 0.5;
function move(dt) {
  const p = player.stand.position;
  let dx = keys.has('r') - keys.has('l'), dz = (keys.has('n') - keys.has('u')) * Math.SQRT2;
  if (goal) {
    dx = goal.x - p.x;
    dz = goal.z - p.z;
    if (Math.hypot(dx, dz) < 0.08) goal = path.shift() ?? null;
  }
  const len = Math.hypot(dx, dz);
  const walking = !panning && len > 0.05;
  if (walking) {
    const before = p.clone(), step = Math.min(2.7 * dt, goal ? len : 9);
    p.x += (dx / len) * step;
    p.z += (dz / len) * step;
    for (const s of solid) { // slide around anything in the way
      const rx = s.rx + PAD - 0.05, rz = s.rz + PAD - 0.05, u = (p.x - s.x) / rx, v = (p.z - s.z) / rz, q = Math.hypot(u, v);
      if (q < 1 && q > 0) {
        p.x = s.x + (u / q) * rx;
        p.z = s.z + (v / q) * rz;
        const tx = -v * rx, tz = u * rz, side = Math.sign(tx * dx + tz * dz) || 1, tl = Math.hypot(tx, tz);
        p.x += (tx / tl) * side * step * 0.6;
        p.z += (tz / tl) * side * step * 0.6;
      }
    }
    clampToBank(p);
    stuck = before.distanceTo(p) < step * 0.2 ? stuck + dt : 0;
    if (stuck > 0.4) { goal = null; path = []; stuck = 0; }
    heading = Math.atan2(dx, dz);
  }
  const turn = Math.atan2(Math.sin(heading - player.root.rotation.y), Math.cos(heading - player.root.rotation.y));
  player.root.rotation.y += turn * Math.min(1, dt * 12);
  panning = Math.max(0, panning - dt);
  player.action = panning ? 'pan' : walking ? 'walk' : 'idle';
  player.shadow.position.set(p.x, 0.012, p.z);
  flag.visible = !!goal;
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(w, h, false);
  viewH = Math.min(10, 19 * (h / w));
  if (w < h) viewH = 9.5;
  viewW = (viewH * w) / h;
  Object.assign(camera, { left: -viewW / 2, right: viewW / 2, top: viewH / 2, bottom: -viewH / 2 });
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

const spot = new THREE.Vector3();
let last = performance.now(), clock = 0, posed = -1, frames = 0, since = last;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock += dt;
  move(dt);

  // Holding each pose for a twelfth of a second gives the hand-drawn feel.
  const tick = stepped ? Math.floor(clock * 12) / 12 : clock;
  if (tick !== posed) {
    posed = tick;
    for (const p of people) if (!reduced || p === player || posed === 0) p.pose(tick);
  }

  for (const r of ripples) {
    const { off, k, len } = r.userData, u = (k + (reduced ? 0 : tick * 0.022)) % 1, x = 17 - u * 34;
    const slope = (creekZ(x + 0.2) - creekZ(x - 0.2)) / 0.4;
    r.position.set(x, 0.015, creekZ(x) + off);
    r.rotation.y = -Math.atan(slope);
    r.scale.x = len * (0.8 + 0.4 * Math.sin(tick * 2 + k * 9));
    r.material.opacity = 0.35 + 0.35 * Math.sin(tick * 1.4 + k * 20);
  }

  const p = player.stand.position;
  for (const c of cards) { // see through whatever the player walks behind
    const { w, h } = c.userData, hidden = h > 1.5 && p.z < c.position.z && c.position.z - p.z < h * 1.3 && Math.abs(p.x - c.position.x) < w * 0.45;
    c.material.opacity += ((hidden ? 0.35 : 1) - c.material.opacity) * Math.min(1, dt * 8);
  }

  const mx = Math.max(0, 17 - viewW / 2);
  spot.set(THREE.MathUtils.clamp(p.x, -mx, mx), 0, THREE.MathUtils.clamp(p.z - 0.5, -3, 3));
  focus.lerp(spot, Math.min(1, dt * 4));
  camera.position.set(focus.x, 30, focus.z + 30);
  camera.lookAt(focus);
  camera.updateMatrixWorld();

  spot.set(claim.x, 0, claim.z).project(camera);
  const btn = $('pan');
  btn.hidden = !near() || panning > 0;
  btn.style.left = `${((spot.x + 1) / 2) * innerWidth}px`;
  btn.style.top = `${((1 - spot.y) / 2) * innerHeight + 34}px`;

  renderer.render(scene, camera);
  if (++frames && now - since > 1000) {
    $('fps').textContent = Math.round((frames * 1000) / (now - since));
    frames = 0;
    since = now;
  }
  requestAnimationFrame(frame);
}
for (const p of people) p.pose(0);
requestAnimationFrame(frame);
if (import.meta.env.DEV) window.test = { player, renderer, go: walkTo };
