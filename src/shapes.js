// Shared toon material and the small kit of shapes that people and scenery are built from.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Three flat bands of light instead of a smooth fade. The sun never moves and the camera never turns,
// so the light is a couple of fixed sums, which is much cheaper than general-purpose lighting.
const linear = (hex, k) => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(k / Math.PI); };
export const toon = new THREE.ShaderMaterial({
  vertexColors: true,
  uniforms: {
    opacity: { value: 1 },
    fogFar: { value: 1e6 }, // distance at which things melt into the haze
    haze: { value: new THREE.Color('#f3dcae') },
    sunDir: { value: new THREE.Vector3(-5, 8, 6).normalize() },
    sun: { value: linear('#fff0cf', 2.4) },
    sky: { value: linear('#fff3dc', 1.5) },
    earth: { value: linear('#b98d78', 1.5) },
  },
  vertexShader: `
    varying vec3 n; varying vec3 c; varying float far;
    void main() {
      c = color;
      vec4 p = vec4(position, 1.0);
      vec3 m = normal;
      #ifdef USE_INSTANCING
        p = instanceMatrix * p;
        m = mat3(instanceMatrix) * m;
      #endif
      n = mat3(modelMatrix) * m;
      vec4 v = modelViewMatrix * p;
      far = -v.z;
      gl_Position = projectionMatrix * v;
    }`,
  fragmentShader: `
    uniform float opacity, fogFar; uniform vec3 sunDir, sun, sky, earth, haze;
    varying vec3 n; varying vec3 c; varying float far;
    void main() {
      vec3 N = normalize(n);
      float d = dot(N, sunDir), band = d > 0.3333 ? 1.0 : d > -0.3333 ? 0.7255 : 0.4118;
      gl_FragColor = vec4(c * (sun * band + mix(earth, sky, N.y * 0.5 + 0.5)), opacity);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, haze, smoothstep(fogFar * 0.45, fogFar, far) * 0.8);
      #include <colorspace_fragment>
    }`,
});

export const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const place = (p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) =>
  new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V(...s));

// One coloured piece: shape, colour, position, rotation, scale.
export function part(geo, color, p, r, s) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.deleteAttribute('uv');
  g.applyMatrix4(place(p, r, s));
  const c = new THREE.Color(color);
  const a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

export const merge = (parts) => mergeGeometries(parts);
export const mesh = (parts, material = toon) => new THREE.Mesh(merge(parts), material);

export const cyl = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
export const ball = (r, n = 16) => new THREE.SphereGeometry(r, n, Math.round(n * 0.75));
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const cap = (r, h) => new THREE.CapsuleGeometry(r, h, 4, 12);
// A flat outline given some thickness, facing forward from z = 0 back to z = -depth.
export function slab(points, depth) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth);
}
