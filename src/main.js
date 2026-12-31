import * as THREE from 'three';
import '@fontsource/rokkitt/latin-500.css';
import '@fontsource/rokkitt/latin-700.css';
import '@fontsource/im-fell-english/latin-400.css';
import '@fontsource/caveat/latin-600.css';
import { Person } from './character.js';
import { ground, creekZ, HALF } from './paint.js';
import { landscape, model, scatter } from './world.js';
import { towns } from './towns.js';

await Promise.all(['500', '700'].map((w) => document.fonts.load(`${w} 20px Rokkitt`)));

const $ = (id) => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true });
const scene = new THREE.Scene();
scene.background = new THREE.Color('#8b8a4c');

// A flat, no-perspective camera looking down at 45 degrees.
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 80);
const focus = new THREE.Vector3(0.6, 0, -1);
let viewH = 8.6, viewW = 15;

// Shadows of things that never move are drawn once per visit into a picture laid on the ground.
const caster = new THREE.DirectionalLight('#fff', 1);
caster.position.set(-12, 17, 2);
caster.castShadow = true;
caster.shadow.mapSize.set(2048, 2048);
Object.assign(caster.shadow.camera, { left: -19, right: 19, top: 15, bottom: -15, near: 1, far: 50 });
caster.visible = false;
scene.add(caster);
renderer.shadowMap.autoUpdate = false;
const baked = new THREE.WebGLRenderTarget(2048, 1536);
const catcher = new THREE.ShadowMaterial({ opacity: 0.32 });
const shadowSheet = new THREE.Mesh(new THREE.PlaneGeometry(40, 30).rotateX(-Math.PI / 2).translate(0, 0.008, 0), catcher);
shadowSheet.receiveShadow = true;
shadowSheet.visible = false;
scene.add(shadowSheet);
const above = new THREE.OrthographicCamera(-20, 20, 15, -15, 0.001, 0.025); // sees only a sliver at ground level
above.position.y = 0.03;
above.rotation.x = -Math.PI / 2;
function bakeShadows() {
  const back = scene.background;
  scene.background = null;
  caster.visible = renderer.shadowMap.enabled = renderer.shadowMap.needsUpdate = true;
  shadowSheet.visible = true;
  renderer.setRenderTarget(baked);
  renderer.setClearColor(0, 0);
  renderer.clear();
  renderer.render(scene, above);
  renderer.setRenderTarget(null);
  shadowSheet.visible = false;
  caster.visible = renderer.shadowMap.enabled = false;
  scene.background = back;
}

const { land, setGround } = landscape(baked.texture);
scene.add(land);
let town = new THREE.Group(); // everything that changes with the year

const shade = new THREE.MeshBasicMaterial({ color: '#3d2016', transparent: true, opacity: 0.3, depthWrite: false });
const disc = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2);
function shadow(x, z, rx, rz) {
  const m = new THREE.Mesh(disc, shade);
  m.position.set(x, 0.012, z);
  m.scale.set(rx, 1, rz);
  town.add(m);
  return m;
}

const cards = [], solid = [];
function put(name, x, z, r = 0, scale = 1) {
  const m = model(name);
  const deep = m.userData.deep ?? 0; // buildings stand back from the spot named in the layout
  m.position.set(x, 0, z - deep);
  m.scale.setScalar(scale);
  m.castShadow = true;
  town.add(m);
  cards.push(m);
  if (r) solid.push({ x, z: z - deep, rx: r, rz: deep ? deep + 0.35 : Math.min(r, 0.75) });
}

// Ripples drifting down the creek.
const rippleGeo = new THREE.PlaneGeometry(1, 0.045).rotateX(-Math.PI / 2);
const ripples = Array.from({ length: 34 }, (_, i) => {
  const m = new THREE.Mesh(rippleGeo, new THREE.MeshBasicMaterial({ color: '#e4e6cf', transparent: true, depthWrite: false }));
  m.userData = { off: ((i * 0.618) % 1) * 2.2 - 1.1, k: (i * 0.377) % 1, len: 0.4 + (i % 5) * 0.16 };
  scene.add(m);
  return m;
});

const people = [];
const edge = (x, side = -1) => creekZ(x) + side * (HALF + 0.12);
function cast(o, x, z, facing) {
  const p = new Person(o);
  if (z === 'edge') z = edge(x);
  if (z === 'bank') z = edge(x) - 0.85;
  p.stand.position.set(x, 0, z);
  p.root.rotation.y = facing;
  town.add(p.stand);
  p.shadow = shadow(x, z, 0.42, 0.3);
  people.push(p);
  if (!o.player) solid.push({ x, z, rx: 0.45, rz: 0.4 });
  return p;
}

let player, now, year;
const grounds = {};
function visit(y) {
  year = y;
  now = towns[y];
  const at = player?.stand.position.clone() ?? new THREE.Vector3(0.5, 0, -0.6);
  scene.remove(town);
  town = new THREE.Group();
  scene.add(town);
  cards.length = solid.length = people.length = 0;
  setGround(grounds[y] ??= ground(now.wear));
  scene.background.set(['#87894a', '#a88a52', '#c08a5a'][now.wear]);
  for (const p of now.props) put(...p);
  for (const [n, x, z, s] of now.trees) put(n, x, z, 0.4, s);
  for (const [x, z] of now.stumps) solid.push({ x, z, rx: 0.32, rz: 0.32 });
  for (const [x, z, r] of now.heaps) solid.push({ x, z, rx: r * 0.95, rz: r * 0.7 });
  const small = scatter(now); // stumps, heaps, grass and rocks share one mesh
  small.castShadow = true;
  town.add(small);
  bakeShadows();
  for (const p of now.people) cast(...p);
  player = cast({ player: true, shirt: '#c8402f', trousers: '#4d6379', skin: '#e2a57c', hair: '#6b3f24', hat: '#8a6238', scarf: '#e0b84f', carry: 'pan', size: 1.08 }, at.x, at.z, 0.5);
  if (blocked(at.x, at.z)) player.stand.position.set(0.5, 0, -0.6);
  goal = null; path = []; panning = 0; talk = null;
  posed = -1;
  showHud();
}

// Movement: click or tap, or arrow keys and WASD.
let goal = null, panning = 0, stuck = 0, talk = null;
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
function greet(who) {
  const { x, z } = who.stand.position, me = player.stand.position, side = me.x < x ? -1 : 1;
  const spots = [[side * 1.05, 0.5], [-side * 1.05, 0.5], [0, 1], [side * 1.2, -0.3]].map(([a, b]) => ({ x: x + a, z: z + b })).filter((s) => !blocked(s.x, s.z));
  const s = spots[0] ?? { x, z: z + 1 };
  walkTo(s.x, s.z);
  talk = { who, open: false };
}
function walkTo(x, z) {
  talk = null;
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
  const who = people.filter((p) => p.o.says).find((p) => { // a generous target around each person
    const s = p.stand.position.clone().project(camera), dx = ((s.x + 1) / 2) * r.width - (e.clientX - r.left), dy = ((1 - s.y) / 2) * r.height - (e.clientY - r.top);
    return Math.abs(dx) < 48 && dy > -24 && dy < 160;
  });
  if (who) return greet(who);
  const hit = ray.ray.intersectPlane(floor, new THREE.Vector3());
  if (!hit) return;
  walkTo(hit.x, hit.z);
});
const MOVE = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'n', s: 'n' };
addEventListener('keydown', (e) => {
  const k = MOVE[e.key] ?? MOVE[e.key.toLowerCase?.()];
  if (k) { keys.add(k); goal = null; path = []; panning = 0; talk = null; e.preventDefault(); }
  if (e.key.toLowerCase() === 'e') act();
  if (e.key === 'Escape') close();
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
// One prompt at a time: talk to whoever is close, or pan at the claim.
const close_ = (p) => Math.hypot(p.stand.position.x - player.stand.position.x, p.stand.position.z - player.stand.position.z);
const neighbour = () => people.filter((p) => p.o.says && close_(p) < 1.7).sort((a, b) => close_(a) - close_(b))[0];
function act() {
  if (document.querySelector('dialog[open]')) return;
  if (near()) return startPan();
  const n = neighbour();
  if (n) talk = { who: n, open: false };
}
$('act').addEventListener('click', act);

function showHud() {
  const { hud, task, done, licence, facts } = now;
  $('gold').textContent = hud.gold;
  $('cash').textContent = hud.cash;
  $('left').textContent = hud.licence;
  $('licence').classList.toggle('low', !!hud.low);
  $('time').textContent = hud.time;
  const a = Math.PI * (1 - hud.sun);
  $('sun').setAttribute('cx', 40 + Math.cos(a) * 32);
  $('sun').setAttribute('cy', 38 - Math.sin(a) * 30);
  $('task').textContent = task;
  $('done').textContent = done;
  $('done').hidden = !done;
  $('sum').textContent = licence.sum;
  $('issued').textContent = licence.to;
  $('fee').textContent = licence.cost;
  $('jyear').textContent = `Ballarat, ${year}`;
  $('facts').replaceChildren(...facts.map((f) => Object.assign(document.createElement('li'), { textContent: f })));
  $('bubble').hidden = true;
}

function drawMap() {
  const c = $('map'), g = c.getContext('2d'), src = grounds[year].image;
  const sx = (x) => ((x + 14.5) / 29) * c.width, sy = (z) => ((z + 8.2) / 17) * c.height, k = src.width / 40;
  g.drawImage(src, (20 - 14.5) * k, (15 - 8.2) * k, 29 * k, 17 * k, 0, 0, c.width, c.height);
  g.fillStyle = 'rgba(244,232,202,.35)';
  g.fillRect(0, 0, c.width, c.height);
  const label = (t, x, z, dot) => {
    g.font = '700 26px Rokkitt, Georgia, serif';
    g.textAlign = 'center';
    g.lineWidth = 7; g.strokeStyle = '#f7edd2'; g.lineJoin = 'round';
    g.strokeText(t, sx(x), sy(z) - 16);
    g.fillStyle = '#2b1a14';
    g.fillText(t, sx(x), sy(z) - 16);
    g.beginPath(); g.arc(sx(x), sy(z), dot ? 11 : 6, 0, 7); g.fillStyle = dot ?? '#2b1a14'; g.fill();
    if (dot) { g.lineWidth = 4; g.strokeStyle = '#2b1a14'; g.stroke(); }
  };
  label('Shovel maker', -5.6, -2.3);
  if (year > 1851) label('General store', 3.6, -4.7);
  if (year > 1853) label('Commissioner', -1.4, -6);
  label('Your claim', 0.9, edge(0.9));
  label('You', player.stand.position.x, player.stand.position.z, '#c8402f');
}

const close = () => document.querySelectorAll('dialog[open]').forEach((d) => d.close());
$('licence').addEventListener('click', () => $('paper').showModal());
$('journal').addEventListener('click', () => { drawMap(); $('book').showModal(); });
for (const d of document.querySelectorAll('dialog'))
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('.shut')) d.close(); });
for (const t of document.querySelectorAll('[role=tab]')) t.addEventListener('click', () => {
  for (const o of document.querySelectorAll('[role=tab]')) {
    o.setAttribute('aria-selected', o === t);
    $(o.getAttribute('aria-controls')).hidden = o !== t;
  }
});
for (const b of document.querySelectorAll('[name=year]')) b.addEventListener('change', () => visit(+b.value));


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
  const w = $('game').clientWidth, h = $('game').clientHeight;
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
function frame(ms) {
  const dt = THREE.MathUtils.clamp((ms - last) / 1000, 0, 0.1);
  last = ms;
  clock += dt;
  move(dt);

  // Holding each pose for a twelfth of a second gives the hand-drawn feel.
  const tick = Math.floor(clock * 12) / 12;
  if (tick !== posed) {
    posed = tick;
    for (const p of people) if (!reduced || p === player || posed === 0) p.pose(tick);
  }

  for (const r of ripples) {
    const { off, k, len } = r.userData, u = (k + (reduced ? 0 : tick * 0.022)) % 1, x = 17 - u * 34;
    const slope = (creekZ(x + 0.2) - creekZ(x - 0.2)) / 0.4;
    r.position.set(x, -0.2, creekZ(x) + off + 0.08);
    r.rotation.y = -Math.atan(slope);
    r.scale.x = len * (0.8 + 0.4 * Math.sin(tick * 2 + k * 9));
    r.material.opacity = 0.35 + 0.35 * Math.sin(tick * 1.4 + k * 20);
  }

  const p = player.stand.position;
  for (const c of cards) { // see through whatever the player walks behind
    const { w, h } = c.userData, hidden = h > 1.5 && p.z < c.position.z && c.position.z - p.z < h * 1.3 && Math.abs(p.x - c.position.x) < w * 0.45;
    const o = c.material.opacity + ((hidden ? 0.3 : 1) - c.material.opacity) * Math.min(1, dt * 8);
    c.material.uniforms.opacity.value = c.material.opacity = o > 0.99 ? 1 : o;
    if (c.material.transparent !== o <= 0.99) { c.material.transparent = o <= 0.99; c.material.needsUpdate = true; }
    if (c.children[0]) c.children[0].material.opacity = c.material.opacity;
  }

  const mx = Math.max(0, 17 - viewW / 2);
  spot.set(THREE.MathUtils.clamp(p.x, -mx, mx), 0, THREE.MathUtils.clamp(p.z - (talk ? 2.4 : 0.5), talk ? -6 : -3, 3));
  focus.lerp(spot, Math.min(1, dt * 4));
  camera.position.set(focus.x, 30, focus.z + 30);
  camera.lookAt(focus);
  camera.updateMatrixWorld();

  if (talk && !talk.open && !goal && close_(talk.who) < 2.4) {
    talk.open = true;
    const w = talk.who.stand.position;
    heading = Math.atan2(w.x - p.x, w.z - p.z);
    $('who').textContent = talk.who.o.name;
    $('says').textContent = talk.who.o.says;
  }
  const { clientWidth: gw, clientHeight: gh } = $('game');
  const bubble = $('bubble'), btn = $('act'), n = near() ? null : neighbour();
  bubble.hidden = !talk?.open;
  if (talk?.open) {
    spot.copy(talk.who.stand.position).project(camera);
    const half = bubble.offsetWidth / 2, x = ((spot.x + 1) / 2) * gw, left = THREE.MathUtils.clamp(x, half + 12, gw - half - 12);
    bubble.style.left = `${left}px`;
    bubble.style.bottom = `${gh - Math.max(bubble.offsetHeight + 90, ((1 - spot.y) / 2) * gh - (gh / viewH) * 1.95)}px`;
    bubble.style.setProperty('--tail', `${THREE.MathUtils.clamp(x - left + half, 24, half * 2 - 24)}px`);
  }
  btn.hidden = panning > 0 || !!goal || !!talk?.open || !(near() || n);
  if (!btn.hidden) {
    btn.textContent = near() ? 'Pan for gold' : 'Talk';
    if (n) spot.copy(n.stand.position).project(camera);
    else spot.set(claim.x, 0, claim.z).project(camera);
    btn.style.left = `${((spot.x + 1) / 2) * gw}px`;
    btn.style.top = `${((1 - spot.y) / 2) * gh + 14}px`;
  }

  renderer.render(scene, camera);
  if (++frames && ms - since > 1000) {
    $('fps').textContent = Math.round((frames * 1000) / (ms - since));
    frames = 0;
    since = ms;
  }
  requestAnimationFrame(frame);
}
visit(1854);
requestAnimationFrame(frame);
if (import.meta.env.DEV || location.hash === '#test') window.test = { visit, walkTo, greet: (i) => greet(people.filter((p) => p.o.says)[i]), info: () => ({ ...renderer.info.render }), at: () => player.stand.position.toArray() };
