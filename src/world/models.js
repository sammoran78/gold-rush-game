// Shapes for the tents, shops, trees, carts and tools. None of it moves, so each piece is one simple shape.
import * as THREE from 'three';
import { V, part, merge, place, cyl, ball, box, cap, slab } from './shapes.js';

const { PI, sin, cos, sqrt, atan2 } = Math;
const WOOD = '#a06c3d', PALE = '#c4915a', DARK = '#7a4d2b', IRON = '#5b6468', STEEL = '#8d979a', HOLE = '#33201a';

const turn = (parts, y) => parts.map((g) => g.applyMatrix4(place([0, 0, 0], [0, y, 0])));
const rod = (a, b, r, color, n = 7) => { // a round pole between two points
  const A = V(...a), B = V(...b), d = B.clone().sub(A), len = d.length();
  const g = part(cyl(r, r, len, n), color);
  g.applyMatrix4(new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1)));
  return g;
};

const barrel = (x, z, s = 1) => [
  part(new THREE.LatheGeometry([[0, 0], [0.2, 0], [0.26, 0.16], [0.27, 0.3], [0.26, 0.44], [0.2, 0.6], [0, 0.6]].map((p) => new THREE.Vector2(...p)), 14), WOOD, [x, 0, z], [0, 0, 0], [s, s, s]),
  part(cyl(0.18, 0.18, 0.02), PALE, [x, 0.605 * s, z], [0, 0, 0], [s, 1, s]),
  ...[0.13, 0.46].map((y) => part(cyl(0.272, 0.272, 0.045), IRON, [x, y * s, z], [0, 0, 0], [s, s, s])),
];
const shovel = (x, z) => [
  rod([x, 0.36, z], [x, 1.25, z - 0.22], 0.025, PALE),
  part(box(0.2, 0.3, 0.03), STEEL, [x, 0.22, z + 0.03], [-0.24, 0, 0]),
];

// Walls with a pitched roof. Front faces +z; w is half the width.
function gable(w, wall, peak, depth, walls, roof, over = 0.12) {
  const rise = peak - wall, len = sqrt(w * w + rise * rise), a = atan2(rise, w), ext = len + over;
  return [
    part(slab([[-w, 0], [w, 0], [w, wall], [0, peak], [-w, wall]], depth), walls, [0, 0, depth / 2]),
    ...[-1, 1].map((s) => part(box(ext, 0.06, depth + over * 2), roof,
      [s * (Math.cos(a) * ext) / 2, peak + 0.03 - (Math.sin(a) * ext) / 2, 0], [0, 0, -s * a])),
  ];
}
const CANVAS = '#cdbf9e+1', FLY = '#dccfac+1'; // canvas glows when there is a lamp inside

function tent(open, face = -0.5) {
  const w = 1.15, d = 2.3, f = d / 2;
  const p = gable(w, 0.75, 1.95, d, CANVAS, FLY, 0.08);
  if (open) {
    p.push(part(slab([[-0.52, 0], [0.52, 0], [0, 1.5]], 0.02), '#4b3226+2', [0, 0, f + 0.02]));
    for (const s of [-1, 1]) p.push(part(slab([[s * 0.72, 0], [s * 0.44, 0], [s * 0.2, 0.78], [0, 1.55]], 0.04), FLY, [0, 0, f + 0.05]));
  } else p.push(part(box(0.03, 1.5, 0.03), '#bfae86', [0, 0.78, f + 0.01]));
  p.push(rod([0, 1.9, f + 0.06], [0, 2.15, f + 0.06], 0.03, DARK));
  for (const s of [-1, 1]) for (const z of [f, 0, -f]) p.push(rod([s * w, 0.76, z], [s * (w + 0.5), 0, z], 0.013, '#8f7a54', 5));
  return turn(p, face);
}

function shop(w, d, big, face = -0.42) {
  const f = d / 2, wall = big ? 1.55 : 1.35, peak = wall + (big ? 1.05 : 0.95);
  const p = gable(w, wall, peak, d, '#b98350', '#8b7a64', 0.12);
  const rise = peak - wall, a = atan2(rise, w);
  for (const s of [-1, 1]) for (const k of [0.3, 0.62, 0.94]) // battens holding the bark down
    p.push(part(box(0.06, 0.05, d + 0.26), '#6f604e', [s * w * k, peak + 0.09 - rise * k, 0], [0, 0, -s * a]));
  for (let x = -w + 0.2; x < w - 0.05; x += 0.26) { // cover strips between the boards
    const top = wall + (peak - wall) * (1 - Math.abs(x) / w) - 0.06;
    p.push(part(box(0.045, top, 0.03), '#9d6b3e', [x, top / 2, f + 0.01]));
  }
  for (let z = -f + 0.2; z < f; z += 0.3) for (const s of [-1, 1]) p.push(part(box(0.03, wall, 0.045), '#9d6b3e', [s * (w + 0.01), wall / 2, z]));
  const dx = -w * 0.45;
  p.push(part(box(0.66, 1.2, 0.05), DARK, [dx, 0.6, f + 0.03]), part(box(0.52, 1.1, 0.05), HOLE, [dx, 0.55, f + 0.05]));
  for (const x of big ? [w * 0.18, w * 0.68] : [w * 0.45])
    p.push(
      part(box(0.58, 0.58, 0.05), DARK, [x, 0.85, f + 0.03]), part(box(0.46, 0.46, 0.05), '#ffdf8c+2', [x, 0.85, f + 0.05]),
      part(box(0.05, 0.46, 0.06), DARK, [x, 0.85, f + 0.06]), part(box(0.46, 0.05, 0.06), DARK, [x, 0.85, f + 0.06]),
    );
  if (big) {
    p.push(part(box(w * 2 + 0.3, 0.07, 0.9), '#cbb38d', [0, 1.42, f + 0.42], [0.2, 0, 0]));
    for (const s of [-1, 0, 1]) p.push(rod([s * w, 0, f + 0.78], [s * w, 1.36, f + 0.78], 0.045, DARK));
    p.push(part(box(w * 2 + 0.3, 0.08, 0.9), PALE, [0, 0.04, f + 0.42]));
  }
  return turn(p, face);
}

export function gum(tall, fine = 16, puff = 1) { // puff: how rounded the leaf clumps are
  const h = tall ? 3.5 : 2.9, B = '#e6d9be', p = [];
  p.push(part(cyl(0.12, 0.2, h * 0.62, 9), B, [0.05, h * 0.31, 0], [0, 0, -0.05]));
  p.push(part(cyl(0.2, 0.3, 0.16, 9), '#cdbb98', [0, 0.07, 0]));
  for (const [y, a] of [[0.5, 0.3], [0.95, 2], [1.4, 0.9]]) p.push(part(box(0.09, 0.34, 0.03), '#c2a988', [0.03 + Math.sin(a) * 0.17, y, Math.cos(a) * 0.17], [0, a, 0]));
  const fork = [0.1, h * 0.58, 0];
  const tips = [[-0.95, h * 0.88, 0.15], [0.95, h * 0.92, 0], [0.1, h * 1.12, -0.25], [-0.3, h * 0.95, -0.6], [0.4, h * 0.82, 0.62]];
  for (const t of tips) p.push(rod(fork, t, 0.065, B));
  const greens = ['#7d8a48', '#6b7a3f', '#8d9a54', '#6f7f42', '#98a45e'];
  tips.forEach((t, i) => p.push( // wide, flat clumps with gaps between, as on a river gum
    part(ball(0.7, fine), greens[i], [t[0], t[1] + 0.1, t[2]], [0, i, 0.06 * (i - 2)], [1.12, 0.4 * puff, 0.9]),
    part(ball(0.42, fine - 2), greens[(i + 2) % 5], [t[0] * 1.35 + 0.22, t[1] - 0.1, t[2] * 1.3 + 0.25], [0, i, 0], [1.1, 0.42 * puff, 1]),
    ...(fine < 12 ? [] : [part(ball(0.36, 14), greens[(i + 4) % 5], [t[0] - 0.42, t[1] + 0.02, t[2] + 0.36], [0, i, 0], [1.1, 0.42, 1])]),
  ));
  return p;
}

function windlass() {
  const p = [part(box(1.5, 0.02, 1), HOLE, [0, 0.012, 0])];
  for (const z of [-0.55, 0.55]) p.push(part(box(1.75, 0.13, 0.13), WOOD, [0, 0.065, z]));
  for (const x of [-0.8, 0.8]) {
    p.push(part(box(0.13, 0.13, 1.2), WOOD, [x, 0.065, 0]));
    for (const s of [-1, 1]) p.push(rod([x, 0, s * 0.5], [x, 1.25, -s * 0.07], 0.055, PALE));
  }
  p.push(
    rod([-0.95, 1.12, 0], [0.95, 1.12, 0], 0.11, WOOD, 12), rod([-0.3, 1.12, 0], [0.3, 1.12, 0], 0.145, '#cdb07a', 12),
    rod([0, 1, 0.12], [0, 0.02, 0.12], 0.02, '#8d6b3c', 5),
    rod([0.95, 1.12, 0], [1.12, 1.12, 0], 0.03, IRON), rod([1.12, 1.12, 0], [1.12, 0.84, 0.12], 0.03, IRON), rod([1.12, 0.84, 0.12], [1.36, 0.84, 0.12], 0.03, PALE),
    part(ball(0.6, 14), '#a8703f', [1.75, 0, -0.35], [0, 0, 0], [1, 0.55, 0.75]),
  );
  return p;
}

const wheels = (at, half) => at.flatMap(([x, r]) => [-half, half].flatMap((z) => [
  part(new THREE.TorusGeometry(r, 0.05, 6, 18), DARK, [x, r + 0.04, z]), part(cyl(0.09, 0.09, 0.14, 8), '#e0b04a', [x, r + 0.04, z], [PI / 2, 0, 0]),
  ...[0, 1, 2, 3].map((i) => part(box(r * 2, 0.05, 0.04), WOOD, [x, r + 0.04, z], [0, 0, (i * PI) / 4])),
]));
const smithExtras = (z) => [-1.7, -1.35, -1].flatMap((x) => shovel(x, z));

const campfire = (x, z) => [
  ...[0, 1, 2, 3, 4, 5].map((i) => part(ball(0.11, 6), '#8b7e74', [x + sin(i * 1.05) * 0.36, 0.06, z + cos(i * 1.05) * 0.36])),
  part(new THREE.ConeGeometry(0.17, 0.45, 7), '#ff7a2e+2', [x, 0.24, z]), part(new THREE.ConeGeometry(0.09, 0.28, 7), '#ffe08a+2', [x, 0.2, z + 0.1]),
  ...[0, 2.1, 4.2].map((a) => rod([x + sin(a) * 0.5, 0, z + cos(a) * 0.5], [x, 1.05, z], 0.025, WOOD, 5)), part(cyl(0.11, 0.1, 0.16, 9), IRON, [x, 0.62, z]),
];
const chimney = (x, h) => [part(box(0.55, h * 0.55, 0.6), '#8b7e74', [x, h * 0.27, -0.2]), part(box(0.36, h * 0.5, 0.4), '#a2958a', [x, h * 0.75, -0.2])];
const patch = (x, z) => [part(box(1.3, 0.1, 1.5), '#6b3d22', [x, 0.04, z]), ...[-0.4, 0, 0.4].flatMap((dx) => [-0.5, 0, 0.5].map((dz) => part(ball(0.15, 7), dx ? '#8fa648' : '#6f8a3c', [x + dx, 0.16, z + dz])))];

// Each entry: parts, then options. Signs are flat lettering boards: [lines, x, y, z, width, height, turn].
const MODELS = {
  tent: () => [tent(true), {}],
  tentShut: () => [tent(false, -0.6), {}],
  camp: () => [tent(true, -0.35), { sign: [['GOLD', 'COMMISSIONER'], 0, 1.42, 1.32, 1.75, 0.6, -0.35] }],
  smith: () => [[...tent(true, -0.45), ...smithExtras(1.15)], { sign: [["M. O'REILLY", 'SHOVEL MAKER'], 0, 1.42, 1.32, 1.9, 0.62, -0.45] }],
  store: () => [[...tent(true, -0.45), ...barrel(-1.75, 0.75), ...barrel(-1.25, 1.15, 0.85)], { sign: [['GENERAL STORE'], 0, 1.42, 1.32, 1.95, 0.44, -0.45] }],
  smithTimber: () => [[...shop(1.35, 2.2), ...[-2.35, -2.02, -1.7].flatMap((x) => shovel(x, 0.75))], { sign: [["M. O'REILLY", 'SHOVEL MAKER'], 0, 1.68, 1.3, 1.95, 0.64, -0.42] }],
  smithBig: () => [[...shop(1.75, 2.4, true, -0.3), ...[-2.3, -1.98].flatMap((x) => shovel(x, 1.05))], { sign: [["O'REILLY & CO.", 'TOOLS & IRONWORK'], 0, 2.0, 1.4, 2.5, 0.74, -0.3] }],
  storeTimber: () => [[...shop(1.45, 2.2), ...barrel(-1.85, 0.6), ...barrel(-1.6, 1.15, 0.85)], { sign: [['GENERAL STORE'], 0, 1.66, 1.3, 2.1, 0.44, -0.42] }],
  forge: () => [[
    part(box(1.05, 0.72, 0.7), '#8b7e74', [0, 0.36, 0]), part(box(1.15, 0.1, 0.8), '#a2958a', [0, 0.75, 0]),
    ...[[-0.3, 0.2], [0.2, 0.42], [-0.1, 0.55], [0.35, 0.16]].map(([x, y]) => part(box(0.26, 0.13, 0.02), '#75695f', [x, y, 0.35])),
    part(ball(0.36, 12), '#3b2a24', [0, 0.8, 0], [0, 0, 0], [1, 0.3, 0.8]),
    part(new THREE.ConeGeometry(0.2, 0.55, 8), '#ff7a2e+2', [0, 1.1, 0]), part(new THREE.ConeGeometry(0.13, 0.34, 8), '#ff9a3c', [0.17, 1, 0.08], [0, 0, -0.25]),
    part(new THREE.ConeGeometry(0.11, 0.34, 8), '#ffe08a+2', [0, 1.03, 0.14]),
  ], {}],
  anvil: () => [[
    part(cyl(0.24, 0.28, 0.42), '#8d5f38', [0, 0.21, 0]), part(cyl(0.25, 0.25, 0.02), PALE, [0, 0.43, 0]),
    part(box(0.34, 0.1, 0.22), IRON, [0, 0.49, 0]), part(box(0.2, 0.16, 0.16), IRON, [0, 0.6, 0]), part(box(0.5, 0.14, 0.24), IRON, [0, 0.73, 0]),
    part(new THREE.ConeGeometry(0.1, 0.34, 10), IRON, [0.4, 0.74, 0], [0, 0, -PI / 2]), part(box(0.3, 0.05, 0.08), '#ff9a3c', [0, 0.825, 0.02]),
  ], {}],
  claim: () => [[part(box(0.12, 1.15, 0.1), WOOD, [0, 0.57, 0])], { sign: [['CLAIM', 'No. 14'], 0, 1.05, 0.09, 1.1, 0.68, 0] }],
  stall: () => [[
    part(box(1.7, 0.62, 0.6), WOOD, [0, 0.31, 0]), part(box(1.85, 0.07, 0.75), PALE, [0, 0.65, 0]),
    ...[-0.6, -0.2, 0.2].map((x) => part(box(0.05, 0.6, 0.02), DARK, [x, 0.31, 0.305])),
    ...[[-0.72, '#6f8a3c', 0.16], [-0.4, '#8fa648', 0.15], [-0.13, '#d9772f', 0.11], [0.1, '#d9772f', 0.11], [0.38, '#efe8cc', 0.14], [0.7, '#6f8a3c', 0.16]]
      .map(([x, c, r]) => part(ball(r, 10), c, [x, 0.68 + r * 0.8, 0.1])),
    ...[[-0.55, '#8fa648', 0.15], [-0.2, '#6f8a3c', 0.15], [0.24, '#efe8cc', 0.13], [0.54, '#d9772f', 0.12]].map(([x, c, r]) => part(ball(r, 10), c, [x, 0.7 + r, -0.17])),
  ], {}],
  coach: () => [[ // the Melbourne coach
    part(box(1.5, 0.95, 1.05), '#a8402c', [0, 1.15, 0]), part(box(1.6, 0.09, 1.15), DARK, [0, 1.66, 0]), part(box(1.55, 0.12, 1.1), '#e0b04a', [0, 0.72, 0]),
    part(box(0.4, 0.4, 0.02), '#33201a', [-0.45, 1.32, 0.53]), part(box(0.4, 0.4, 0.02), '#33201a', [0.45, 1.32, 0.53]), part(box(0.5, 0.45, 0.95), DARK, [1.0, 1.0, 0]),
    ...[[-0.55, 0.24], [0.05, 0.3]].map(([x, w]) => part(box(w * 2, 0.26, 0.6), PALE, [x, 1.83, 0])),
    ...wheels([[-0.65, 0.48], [0.8, 0.4]], 0.62), rod([1.2, 0.6, 0], [2.6, 0.75, 0], 0.045, DARK),
  ], { sign: [['MELBOURNE'], 0, 1.86, 0.5, 1.6, 0.34, 0] }],
  cart: () => [[ // the gold escort's cart, with its strongbox
    part(box(1.5, 0.1, 0.95), PALE, [0, 0.68, 0]), ...[-0.47, 0.47].map((z) => part(box(1.5, 0.32, 0.05), WOOD, [0, 0.86, z])), part(box(0.05, 0.32, 0.95), WOOD, [-0.73, 0.86, 0]),
    part(box(0.72, 0.42, 0.55), IRON, [-0.1, 0.94, 0]), part(box(0.76, 0.06, 0.59), '#3d4548', [-0.1, 1.15, 0]), part(box(0.1, 0.14, 0.03), '#e0b04a', [-0.1, 1.02, 0.29]),
    ...wheels([[0, 0.52]], 0.58), rod([0.7, 0.62, 0.3], [2.1, 0.75, 0.3], 0.035, DARK), rod([0.7, 0.62, -0.3], [2.1, 0.75, -0.3], 0.035, DARK),
  ], { sign: [['GOLD ESCORT'], 0, 0.86, 0.46, 1.4, 0.28, 0] }],
  stump: () => [[part(cyl(0.15, 0.22, 0.24, 8), '#a58a66', [0, 0.1, 0]), part(cyl(0.145, 0.145, 0.02, 8), '#d9c094', [0, 0.225, 0])], {}],
  flagpole: () => [[part(cyl(0.05, 0.08, 5, 8), PALE, [0, 2.5, 0]), part(ball(0.1, 8), DARK, [0, 5.05, 0]), part(cyl(0.9, 1.3, 0.35, 12), '#c98a55', [0, 0.1, 0])], {}],
  swingTree: () => [[ // an old river gum with one long branch, straight out to the side
    part(cyl(0.26, 0.42, 4.6, 9), '#e6d9be', [2.5, 2.3, 0], [0, 0, 0.05]), part(cyl(0.42, 0.62, 0.3, 9), '#cdbb98', [2.6, 0.12, 0]),
    rod([2.4, 4.3, 0], [-0.7, 5.75, 0], 0.13, '#e6d9be'), rod([2.4, 4.2, 0], [3.9, 6.1, 0.5], 0.13, '#e6d9be'), rod([2.4, 4.2, 0], [2.1, 6.5, -0.6], 0.12, '#e6d9be'),
    ...[[-0.9, 6.1, 0, 0.9], [0.6, 6.5, 0.4, 1.1], [2.1, 7.1, -0.6, 1.5], [3.9, 6.6, 0.5, 1.4], [3, 6.2, -1.2, 1]].map(([x, y, z, r], i) => part(ball(r, 9), ['#7d8a48', '#8d9a54', '#6b7a3f', '#98a45e', '#6f7f42'][i], [x, y, z], [0, i, 0], [1.15, 0.6, 1])),
  ], {}],
  marker: () => [[part(cyl(0.035, 0.035, 2.6, 7), PALE, [0, 1.3, 0]), part(box(0.8, 0.5, 0.03), '#d8432f', [0.42, 2.3, 0])], {}],
  home0: () => [[...campfire(0.9, 0.9), part(cap(0.17, 0.75), '#b0523a', [-0.35, 0.16, 0], [0, 0, PI / 2]), part(ball(0.16, 8), '#efe4c8', [-0.95, 0.2, 0], [0, 0, 0], [0.8, 0.7, 1.3])], {}],
  home1: () => [[...tent(true, 0), ...campfire(1.5, 1.5), ...barrel(-1.45, 0.9, 0.7)], {}],
  home2: () => [[...shop(0.95, 1.8, false, 0), ...chimney(1.1, 2.5), ...campfire(1.7, 1.8), ...barrel(-1.55, 0.7, 0.8)], {}],
  home3: () => [[...shop(1.25, 2, true, 0), ...chimney(1.4, 3), ...barrel(-1.7, 0.9), ...patch(2.3, 1.2), ...campfire(0.2, 2.6)], {}],
  windlass: () => [windlass(), {}],
  sheep: () => [turn([
    part(ball(0.34, 12), '#f1e7cf', [0, 0.5, 0], [0, 0, 0], [1.25, 0.95, 0.9]), part(ball(0.2, 10), '#fbf4e2', [-0.3, 0.68, 0]),
    part(ball(0.15, 10), '#5b463b', [-0.5, 0.62, 0], [0, 0, 0.3], [1.25, 0.95, 0.85]),
    ...[-0.12, 0.12].map((z) => part(ball(0.06, 8), '#5b463b', [-0.42, 0.72, z * 1.2], [0, 0, 0], [0.7, 0.6, 1.4])),
    ...[[-0.22, 0.13], [-0.22, -0.13], [0.22, 0.13], [0.22, -0.13]].map(([x, z]) => part(cyl(0.04, 0.035, 0.32, 7), '#4b3a32', [x, 0.16, z])),
  ], 0.5), {}],
  gum: () => [gum(false), {}],
  gumTall: () => [gum(true), {}],
};

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}
function texture(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function board([lines, x, y, z, w, h, face]) {
  const [c, g] = canvas(w * 160, h * 160);
  g.fillStyle = '#e0bb84';
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#c99d62';
  g.lineWidth = 3;
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, (c.height * i) / 4); g.lineTo(c.width, (c.height * i) / 4); g.stroke(); }
  g.fillStyle = '#3a2117';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const size = (c.height / lines.length) * 0.82;
  g.font = `700 ${size}px Rokkitt, Rockwell, Georgia, serif`;
  lines.forEach((t, i) => g.fillText(t, c.width / 2, (c.height * (i + 0.55)) / lines.length, c.width - 26));
  const at = place([0, 0, 0], [0, face, 0]).multiply(place([x, y, z])); // measured from the front wall
  const plank = part(box(w + 0.06, h + 0.06, 0.07), DARK);
  plank.applyMatrix4(at);
  const text = new THREE.PlaneGeometry(w, h).translate(0, 0, 0.045).applyMatrix4(at);
  return { plank, text, map: texture(c) };
}

const built = {};
// The shape of one model, plus its sign if it has one. Built once, then reused.
export function model(name) {
  return (built[name] ??= (() => {
    const [parts, info] = MODELS[name]();
    const sign = info.sign && board(info.sign);
    return { geo: merge(sign ? [...parts, sign.plank] : parts), sign };
  })());
}

// The Eureka flag: a white cross on blue, with five eight-pointed stars.
export function eurekaFlag() {
  const [c, g] = canvas(512, 332);
  g.fillStyle = '#1d3a6b';
  g.fillRect(0, 0, 512, 332);
  g.fillStyle = '#f3efe2';
  g.fillRect(0, 152, 512, 28);
  g.fillRect(242, 0, 28, 332);
  for (const [x, y, r] of [[256, 166, 56], [256, 52, 48], [256, 280, 48], [70, 166, 48], [442, 166, 48]]) {
    g.beginPath();
    for (let i = 0; i < 16; i++) { const a = (i * PI) / 8, k = i % 2 ? r * 0.55 : r; g.lineTo(x + Math.sin(a) * k, y - Math.cos(a) * k); }
    g.fill();
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.95, 12, 1).translate(1.5, 0, 0), new THREE.MeshBasicMaterial({ map: texture(c), side: THREE.DoubleSide }));
  const p = m.geometry.attributes.position;
  m.wave = (t) => { for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 2.6 - t * 5) * 0.09 * p.getX(i)); p.needsUpdate = true; };
  return m;
}
