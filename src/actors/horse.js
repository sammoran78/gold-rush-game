import * as THREE from 'three';
import { mesh, part, ball, cyl, box, cap } from '../world/shapes.js';

const { PI } = Math;

// A bay horse. Its head and legs are separate so they can move.
export function horse() {
  const C = '#7a4a2e', D = '#2f1d16', W = '#efe2c8', g = new THREE.Group();
  g.add(mesh([
    part(cap(0.34, 0.85), C, [0, 1.12, 0], [PI / 2, 0, 0]), part(ball(0.37, 12), C, [0, 1.16, -0.45]),
    part(cyl(0.17, 0.27, 0.8, 10), C, [0, 1.55, 0.68], [0.6, 0, 0]),
    part(box(0.07, 0.75, 0.2), D, [0, 1.68, 0.56], [0.6, 0, 0]),
    part(box(0.62, 0.07, 0.5), '#34486b', [0, 1.46, -0.02]), part(box(0.4, 0.1, 0.42), D, [0, 1.52, -0.02]),
    part(cap(0.075, 0.55), D, [0, 1.0, -0.88], [0.25, 0, 0]),
  ]));
  g.head = new THREE.Group();
  g.head.position.set(0, 1.92, 0.92);
  g.head.add(mesh([
    part(ball(0.18, 10), C), part(cyl(0.1, 0.16, 0.42, 9), C, [0, -0.1, 0.24], [-1.15, 0, 0]), part(ball(0.11, 9), D, [0, -0.19, 0.44]),
    part(box(0.07, 0.34, 0.02), W, [0, 0.0, 0.265], [-1.0, 0, 0]),
    ...[-1, 1].flatMap((s) => [part(new THREE.ConeGeometry(0.055, 0.17, 6), C, [s * 0.09, 0.22, -0.03]), part(ball(0.03, 6), '#150d0a', [s * 0.15, 0.04, 0.09])]),
  ]));
  g.legs = [[-0.2, 0.45], [0.2, 0.45], [-0.2, -0.5], [0.2, -0.5]].map(([x, z]) => {
    const l = new THREE.Group();
    l.position.set(x, 0.98, z);
    l.add(mesh([part(cyl(0.12, 0.07, 0.55, 8), C, [0, -0.25, 0]), part(cyl(0.06, 0.065, 0.42, 8), W, [0, -0.7, 0]), part(cyl(0.08, 0.1, 0.12, 8), D, [0, -0.92, 0.02])]));
    g.add(l);
    return l;
  });
  g.add(g.head);
  return g;
}
