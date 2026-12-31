// The flat, painted world: a ground picture plus upright cut-outs, all drawn in code.
import * as THREE from 'three';

let seed = 7;
export const rnd = (a = 1, b) => {
  seed = (seed * 16807) % 2147483647;
  const r = seed / 2147483647;
  return b === undefined ? r * a : a + r * (b - a);
};
const pick = (a) => a[Math.floor(rnd(a.length))];
const TAU = Math.PI * 2, INK = '#2b1a14';

export const WORLD = { w: 40, d: 30 };
export const creekZ = (x) => 3.4 - 0.26 * x + 0.75 * Math.sin(x * 0.42);
export const HALF = 1.45;

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.lineJoin = g.lineCap = 'round';
  return [c, g];
}

function texture(c) {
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

export function ground() {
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
    if (off > -9 && off < 5.2 && rnd() > 0.1) continue;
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
  strip(-HALF, HALF, '#8c8f6c', 0.08);
  strip(-HALF + 0.35, HALF - 0.3, '#9a9b78', 0.12);
  strip(-0.45, 0.5, '#a8a787', 0.16);
  g.lineWidth = 3;
  for (const o of [-HALF - 0.22, HALF + 0.02]) {
    g.beginPath();
    for (let x = -21; x <= 21; x += 0.25)
      g.lineTo(X(x), Z(creekZ(x) + o + Math.sin(x * (o < 0 ? 2.7 : 2.1) + (o < 0 ? 0 : 2)) * 0.1));
    g.strokeStyle = INK;
    g.globalAlpha = 0.75;
    g.stroke();
  }
  // Clay heaps, pebbles and pick marks.
  for (const [x, z, r] of [[-9.5, 2.3, 1.3], [5.6, -1.4, 1], [-3.2, 8, 1.4], [8, 5, 1.5], [2.4, 7.2, 1.1], [-13, 11, 1.4]]) {
    g.globalAlpha = 1;
    blob(g, X(x), Z(z) + 8, r * S * 1.08, r * S * 0.62, '#8f5d35');
    blob(g, X(x), Z(z), r * S, r * S * 0.55, '#d8a648');
    blob(g, X(x) - 10, Z(z) - 10, r * S * 0.66, r * S * 0.3, '#ebc56d');
  }
  for (let i = 0; i < 520; i++) {
    const x = rnd(-20, 20), z = creekZ(x) + rnd(-8, 7), r = rnd(2, 6);
    if (Math.abs(z - creekZ(x)) < HALF + 0.1) continue;
    g.globalAlpha = 0.8;
    g.fillStyle = INK;
    g.beginPath(); g.ellipse(X(x), Z(z) + 1.5, r + 1.5, r * 0.75 + 1, 0, 0, TAU); g.fill();
    g.fillStyle = pick(['#c9b9a0', '#a08c78', '#dfcfae']);
    g.beginPath(); g.ellipse(X(x), Z(z), r, r * 0.65, 0, 0, TAU); g.fill();
  }
  return texture(c);
}

// Each painter draws on a w by h world-unit card at 100 px a unit, standing on its bottom edge.
const poly = (g, pts, fill, lw = 4) => {
  g.beginPath();
  pts.forEach((p) => g.lineTo(...p));
  g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); }
};

function sign(g, x, y, w, h, lines, tilt = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  poly(g, [[0, 0], [w, 2], [w - 2, h], [2, h - 1]], '#d9b27a');
  g.strokeStyle = '#b98a50';
  g.lineWidth = 2;
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(6, (h * i) / 4); g.lineTo(w - 8, (h * i) / 4 + rnd(-2, 2)); g.stroke(); }
  g.fillStyle = '#3a2117';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  lines.forEach(([t, s], i) => {
    g.font = `700 ${s}px Rockwell, "Roboto Slab", "Rokkitt", Georgia, serif`;
    g.fillText(t, w / 2, (h * (i + 0.55)) / lines.length, w - 14);
  });
  g.restore();
}

function tent(g, w, h, { open = true, board } = {}) {
  const b = h - 14, f = w * 0.56; // front face spans f..w-20, side runs back to the left
  const peakF = [f + (w - 20 - f) / 2, 74], peakB = [peakF[0] - w * 0.42, 30];
  poly(g, [[22, b - 74], [22, b - 170], peakB, peakF, [f, b - 118], [f, b]], '#d8c7a0');
  poly(g, [[22, b - 170], peakB, peakF, [f, b - 118]], '#f1e5c5');
  g.save(); // stitched seams and a mended patch
  g.strokeStyle = '#c4b189'; g.lineWidth = 2.5;
  for (const k of [0.28, 0.55, 0.8]) {
    g.beginPath();
    g.moveTo(peakB[0] + (peakF[0] - peakB[0]) * k, peakB[1] + (peakF[1] - peakB[1]) * k + 4);
    g.lineTo(22 + (f - 22) * k, b - 170 + 52 * k);
    g.stroke();
  }
  g.setLineDash([5, 5]);
  poly(g, [[110, b - 176], [152, b - 168], [146, b - 134], [106, b - 142]], '#dccb9f', 0);
  g.strokeStyle = '#8f7a54'; g.stroke();
  g.restore();
  poly(g, [[f, b], [f, b - 118], peakF, [w - 20, b - 118], [w - 20, b]], '#e6d7b2');
  if (open) {
    poly(g, [[f + 26, b], [f + 30, b - 100], [peakF[0], peakF[1] + 62], [w - 50, b - 100], [w - 46, b]], '#4b3226');
    poly(g, [[f + 26, b], [f + 30, b - 100], [peakF[0] - 8, peakF[1] + 72], [f + 40, b - 48]], '#f1e5c5', 3);
    poly(g, [[w - 46, b], [w - 50, b - 100], [peakF[0] + 8, peakF[1] + 72], [w - 60, b - 48]], '#cdbb92', 3);
  }
  g.lineWidth = 3;
  g.strokeStyle = '#5c4632';
  for (const [a, z] of [[[22, b - 168], [2, b + 6]], [[w - 20, b - 116], [w - 3, b + 6]]]) {
    g.beginPath(); g.moveTo(...a); g.lineTo(...z); g.stroke();
  }
  if (board) sign(g, ...board);
}

function gum(g, w, h, dead) {
  const x = w / 2, b = h - 10;
  const limb = (pts, wide) => {
    for (const [lw, col] of [[wide + 8, INK], [wide, '#e0d2b6']]) {
      g.beginPath();
      g.moveTo(...pts[0]);
      g.quadraticCurveTo(...pts[1], ...pts[2]);
      g.lineWidth = lw;
      g.strokeStyle = col;
      g.stroke();
    }
  };
  const tips = [[x - w * 0.2, h * 0.32], [x + w * 0.2, h * 0.28], [x + 8, h * 0.17], [x - w * 0.12, h * 0.2], [x + w * 0.23, h * 0.42], [x - w * 0.24, h * 0.46]];
  limb([[x + 4, h * 0.55], [x + w * 0.14, h * 0.45], tips[1]], 16);
  limb([[x, h * 0.6], [x - w * 0.14, h * 0.5], tips[0]], 18);
  limb([[x, b], [x + 26, h * 0.62], tips[2]], 32);
  g.lineWidth = 5; g.strokeStyle = '#b99f7c'; // peeling bark
  for (let i = 0; i < 9; i++) {
    const y = rnd(h * 0.5, b - 16);
    g.beginPath(); g.moveTo(x + 14, y); g.lineTo(x + 10 + rnd(6), y + rnd(16, 40)); g.stroke();
  }
  if (dead) return;
  const cl = tips.map(([a, c]) => [a, c, rnd(0.17, 0.22) * w, rnd(0.085, 0.11) * h]);
  const pass = (grow, col, dy = 0) => {
    const keep = seed;
    for (const [a, c, rx, ry] of cl) blob(g, a, c + dy, rx + grow, ry + grow, col, 0.13);
    seed = keep;
  };
  pass(5, INK);
  pass(0, '#5d6c3a');
  for (const [a, c, rx, ry] of cl) blob(g, a - 5, c - ry * 0.28, rx * 0.84, ry * 0.66, '#7f8a48', 0.16);
  for (const [a, c, rx, ry] of cl) blob(g, a - rx * 0.22, c - ry * 0.45, rx * 0.5, ry * 0.36, '#a3a65c', 0.2);
  for (const [a, c, rx, ry] of cl) // hanging sickle leaves
    for (let i = 0; i < 20; i++) {
      const u = a + rnd(-rx, rx) * 0.92, v = c + ry * rnd(-0.4, 0.95);
      g.beginPath(); g.moveTo(u, v); g.quadraticCurveTo(u + 6, v + 9, u + rnd(-2, 5), v + 19);
      g.lineWidth = 3.4; g.strokeStyle = pick(['#46532c', '#a9ab62', '#5d6c3a']); g.stroke();
    }
}

const barrel = (g, x, y, s = 1) => {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-24, -60); g.quadraticCurveTo(-36, -30, -24, 0); g.quadraticCurveTo(0, 12, 24, 0);
  g.quadraticCurveTo(36, -30, 24, -60); g.closePath();
  g.fillStyle = '#a06c3d'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.ellipse(0, -60, 24, 9, 0, 0, TAU); g.fillStyle = '#c4915a'; g.fill(); g.stroke();
  g.strokeStyle = '#4d5356'; g.lineWidth = 6;
  for (const k of [-46, -14]) { g.beginPath(); g.moveTo(-29, k); g.quadraticCurveTo(0, k + 12, 29, k); g.stroke(); }
  g.restore();
};

export const art = {
  gum: [3.6, 4.4, (g, w, h) => gum(g, w, h)],
  gumTall: [3.4, 5.2, (g, w, h) => gum(g, w, h)],
  tent: [3.9, 2.9, (g, w, h) => tent(g, w, h)],
  tentShut: [3.5, 2.6, (g, w, h) => tent(g, w, h, { open: false })],
  store: [4.4, 3.2, (g, w, h) => {
    tent(g, w, h, { board: [214, 112, 214, 58, [['GENERAL STORE', 25]], 0.02] });
    barrel(g, 176, h - 10, 0.95); barrel(g, 122, h - 6, 0.8);
  }],
  smith: [4.6, 3.3, (g, w, h) => {
    tent(g, w, h, { board: [214, 104, 236, 72, [["M. O'REILLY", 27], ['SHOVEL MAKER', 23]], -0.03] });
    for (let i = 0; i < 4; i++) {
      const x = 48 + i * 42, y = h - 12;
      g.lineWidth = 11; g.strokeStyle = INK; g.beginPath(); g.moveTo(x + 14, y - 122); g.lineTo(x, y - 40); g.stroke();
      g.lineWidth = 5; g.strokeStyle = '#b07c48'; g.stroke();
      poly(g, [[x - 14, y - 46], [x + 13, y - 42], [x + 6, y - 8], [x - 5, y], [x - 16, y - 12]], '#8d979a');
    }
  }],
  anvil: [1.1, 0.95, (g, w, h) => {
    poly(g, [[30, h - 40], [80, h - 40], [84, h - 4], [26, h - 4]], '#8d5f38');
    poly(g, [[14, 16], [94, 16], [104, 24], [74, 36], [68, h - 40], [42, h - 40], [38, 36], [18, 32]], '#5b6468');
    poly(g, [[40, 8], [78, 8], [78, 16], [40, 16]], '#ff9a3c', 3);
  }],
  forge: [1.4, 1.5, (g, w, h) => {
    poly(g, [[12, h - 4], [12, 66], [w - 12, 66], [w - 12, h - 4]], '#8b7e74');
    g.lineWidth = 2; g.strokeStyle = '#5c5049';
    for (const y of [88, 112]) { g.beginPath(); g.moveTo(14, y); g.lineTo(w - 14, y); g.stroke(); }
    blob(g, w / 2, 62, 46, 14, '#3b2a24');
    blob(g, w / 2, 46, 26, 26, '#e8642c'); blob(g, w / 2, 50, 16, 20, '#ffb13d'); blob(g, w / 2, 56, 8, 11, '#ffe9a0');
  }],
  windlass: [2.8, 2, (g, w, h) => {
    blob(g, 214, h - 34, 62, 32, INK); blob(g, 214, h - 36, 57, 28, '#9d6438'); blob(g, 205, h - 46, 36, 14, '#c08650');
    poly(g, [[22, h - 6], [60, h - 50], [176, h - 50], [156, h - 6]], '#33201a');
    poly(g, [[14, h - 2], [22, h - 14], [164, h - 14], [160, h - 2]], '#b07c48');
    for (const [a, z] of [[30, 58], [150, 176]]) {
      poly(g, [[a, h - 6], [a + 12, h - 6], [a + 20, 38], [a + 8, 38]], '#a06c3d', 3);
      poly(g, [[z, h - 44], [z + 10, h - 44], [a + 20, 38], [a + 10, 38]], '#8a5a31', 3);
    }
    poly(g, [[26, 32], [186, 32], [186, 56], [26, 56]], '#c4915a');
    g.strokeStyle = '#8d6b3c'; g.lineWidth = 5;
    for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(80 + i * 7, 31); g.lineTo(82 + i * 7, 57); g.stroke(); }
    g.lineWidth = 4; g.strokeStyle = INK; g.beginPath(); g.moveTo(112, 56); g.lineTo(112, h - 26); g.stroke();
    g.lineWidth = 8; g.beginPath(); g.moveTo(186, 44); g.lineTo(206, 44); g.lineTo(206, 72); g.lineTo(222, 72); g.stroke();
  }],
  claim: [1.3, 1.45, (g, w, h) => {
    poly(g, [[58, 30], [72, 30], [70, h - 4], [60, h - 4]], '#a06c3d');
    sign(g, 10, 14, 108, 62, [['CLAIM', 25], ['No. 14', 24]], -0.05);
  }],
  stump: [0.9, 0.6, (g, w, h) => {
    poly(g, [[12, h - 4], [22, 20], [68, 20], [80, h - 4]], '#b99a74');
    g.beginPath(); g.ellipse(45, 20, 24, 10, 0, 0, TAU); g.fillStyle = '#eccf9d'; g.fill(); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.ellipse(45, 20, 12, 5, 0, 0, TAU); g.stroke();
  }],
  tuft: [0.7, 0.45, (g, w, h) => {
    for (const [lw, c] of [[7, INK], [3.6, '#a3a65c']])
      for (const k of [-24, -13, -3, 8, 19]) {
        g.beginPath(); g.moveTo(35 + k * 0.3, h - 5); g.quadraticCurveTo(35 + k * 0.4, 22, 35 + k, 9 + Math.abs(k) * 0.4);
        g.lineWidth = lw; g.strokeStyle = c; g.stroke();
      }
  }],
  rock: [0.9, 0.55, (g, w, h) => {
    blob(g, 45, 32, 37, 20, INK, 0.1); blob(g, 45, 31, 33, 16.5, '#a08c78', 0.1); blob(g, 39, 25, 21, 8, '#cdbca2', 0.1);
  }],
  barrels: [1.3, 1, (g, w, h) => { barrel(g, 84, h - 12); barrel(g, 40, h - 8, 0.8); }],
};

const cache = {};
export function cutout(name) {
  const [w, h, draw] = art[name];
  if (!cache[name]) {
    const [c, g] = canvas(w * 100, h * 100);
    draw(g, w * 100, h * 100);
    cache[name] = texture(c);
  }
  // Stretched so a 45 degree view shows the art at its painted height.
  const geo = new THREE.PlaneGeometry(w, h * Math.SQRT2).translate(0, (h * Math.SQRT2) / 2, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: cache[name], transparent: true, alphaTest: 0.08 }));
  m.userData = { w, h };
  return m;
}
