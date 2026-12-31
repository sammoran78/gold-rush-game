// The painted ground: earth, grass, the track and the creek, drawn in code.
import * as THREE from 'three';

let seed = 7;
export const rnd = (a = 1, b) => {
  seed = (seed * 16807) % 2147483647;
  const r = seed / 2147483647;
  return b === undefined ? r * a : a + r * (b - a);
};
const pick = (a) => a[Math.floor(rnd(a.length))];
const TAU = Math.PI * 2;

export const WORLD = { w: 40, d: 30 };
export const creekZ = (x) => 3.4 - 0.26 * x + 0.75 * Math.sin(x * 0.42);
export const HALF = 1.45;

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.lineJoin = g.lineCap = 'round';
  return [c, g];
}

export function texture(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// An uneven blob, like one press of a loaded brush.
function blob(g, x, y, rx, ry, fill, wob = 0.16) {
  const n = 11, p = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, k = 1 + rnd(-wob, wob);
    p.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]);
  }
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = p[i % n], b = p[(i + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    i ? g.quadraticCurveTo(a[0], a[1], m[0], m[1]) : g.moveTo(m[0], m[1]);
  }
  if (fill) { g.fillStyle = fill; g.fill(); }
}

// How worn the creek looks: 0 is before most diggers came, 2 is after three years of digging.
const WATER = [['#6f9a94', '#82aca3', '#9cc0b4'], ['#8c8f6c', '#9a9b78', '#a8a787'], ['#a3834f', '#b3925c', '#c2a36c']];
export function ground(wear) {
  seed = 7;
  const S = 64, [c, g] = canvas(WORLD.w * S, WORLD.d * S);
  const X = (x) => (x + WORLD.w / 2) * S, Z = (z) => (z + WORLD.d / 2) * S;
  g.fillStyle = '#c98a58';
  g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 420; i++) {
    g.globalAlpha = 0.28;
    blob(g, rnd(c.width), rnd(c.height), rnd(30, 190), rnd(16, 80), pick(['#d69a66', '#bd7b4c', '#c4804e', '#dba873']));
  }
  // Grass survives away from the creek and the camp.
  for (let i = 0; i < 260; i++) {
    const x = rnd(-20, 20), z = rnd(-15, 15), off = z - creekZ(x);
    if (off > -9 && off < 5.2 && rnd() > [0.75, 0.1, 0][wear]) continue;
    g.globalAlpha = 0.6;
    blob(g, X(x), Z(z), rnd(50, 170), rnd(26, 80), pick(['#96944f', '#a39c58', '#87894a']));
  }
  g.globalAlpha = 1;
  const strip = (o1, o2, fill, wob = 0) => {
    g.beginPath();
    for (let x = -21; x <= 21; x += 0.25) g.lineTo(X(x), Z(creekZ(x) + o1 + Math.sin(x * 2.7) * wob));
    for (let x = 21; x >= -21; x -= 0.25) g.lineTo(X(x), Z(creekZ(x) + o2 + Math.sin(x * 2.1 + 2) * wob));
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  };
  // A worn track beside the creek.
  strip(-5.2, -3.5, '#dcae7a', 0.16);
  for (let i = 0; i < 90; i++) {
    const x = rnd(-20, 20);
    g.globalAlpha = 0.35;
    blob(g, X(x), Z(creekZ(x) - rnd(3.5, 5.2)), rnd(30, 90), rnd(4, 9), pick(['#c48a5a', '#e6bf8d']));
  }
  g.globalAlpha = 1;
  strip(-HALF - 0.55, HALF + 0.6, '#b06f43', 0.12);
  strip(-HALF - 0.22, HALF + 0.3, '#7d4a2e', 0.1);
  strip(-HALF, HALF, WATER[wear][0], 0.08);
  strip(-HALF + 0.35, HALF - 0.3, WATER[wear][1], 0.12);
  strip(-0.45, 0.5, WATER[wear][2], 0.16);
  // Pebbles.
  for (let i = 0; i < 260; i++) {
    const x = rnd(-20, 20), z = creekZ(x) + rnd(-8, 7), r = rnd(2, 6);
    if (Math.abs(z - creekZ(x)) < HALF + 0.1) continue;
    g.globalAlpha = 0.8;
    g.fillStyle = '#7d4a2e';
    g.beginPath(); g.ellipse(X(x), Z(z) + 1.5, r + 0.5, r * 0.7 + 0.5, 0, 0, TAU); g.fill();
    g.fillStyle = pick(['#c9b9a0', '#a08c78', '#dfcfae']);
    g.beginPath(); g.ellipse(X(x), Z(z), r, r * 0.65, 0, 0, TAU); g.fill();
  }
  return texture(c);
}
