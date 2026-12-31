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
    night: { value: 0 }, // 1 when lamps and fires are lit
    fires: { value: [new THREE.Vector4(), new THREE.Vector4()] }, // x, z, and how bright: your campfire and the forge
    time: { value: 0 }, // for the wind and the drifting shadows of clouds
    fogFar: { value: 1e6 }, // distance at which things melt into the haze
    haze: { value: new THREE.Color('#f3dcae') },
    sunDir: { value: new THREE.Vector3(-5, 8, 6).normalize() },
    sun: { value: linear('#fff0cf', 2.4) },
    sky: { value: linear('#fff3dc', 1.5) },
    earth: { value: linear('#b98d78', 1.5) },
  },
  vertexShader: `
    varying vec3 n; varying vec3 c; varying float far;
    uniform float time, night; uniform vec4 fires[2];
    // The shade of passing clouds, worked out for each corner of a shape, so it costs nothing per dot on the screen
    float cloud(vec2 p) {
      float v = sin(p.x * 0.13 + time * 0.16) + sin(p.y * 0.15 - time * 0.09 + p.x * 0.16);
      return 1.0 - 0.24 * clamp((v - 0.7) * 2.5, 0.0, 1.0);
    }
    #ifdef LAMP
      uniform vec4 lamp; varying float lit;
    #endif
    #ifdef BONES
      uniform mat4 bones[BONES]; attribute float bone;
    #endif
    void main() {
      c = color;
      float shine = floor(c.r * 0.5); // a red over 2 marks something that lights up at night: see part()
      c.r -= shine * 2.0;
      vec4 p = vec4(position, 1.0);
      vec3 m = normal;
      #ifdef BONES
        mat4 b = bones[int(bone + 0.5)];
        p = b * p;
        m = mat3(b) * m;
      #endif
      #ifdef USE_INSTANCING
        p = instanceMatrix * p;
        m = mat3(instanceMatrix) * m;
        #ifndef LAMP
          p.x += sin(time * 1.7 + p.x * 0.4 + p.z * 0.3) * position.y * 0.028; // leaves and grass lean in the wind
        #endif
        #ifdef USE_INSTANCING_COLOR
          c *= instanceColor;
        #endif
      #endif
      n = mat3(modelMatrix) * m;
      #ifndef LAMP
        vec3 at = (modelMatrix * p).xyz;
        c *= cloud(at.xz);
        float warm = 0.0; // light on whatever is near a fire
        if (night > 0.0) for (int i = 0; i < 2; i++) { vec2 d = at.xz - fires[i].xy; warm += fires[i].z / (1.0 + dot(d, d) * 0.35); }
        c *= 1.0 + vec3(3.2, 1.3, 0.2) * warm;
        c = mix(c, vec3(3.6, 1.45, 0.3) * (0.3 + color.rgb - vec3(shine * 2.0, 0.0, 0.0)), min(1.0, shine * 0.7) * night); // lit from inside
      #endif
      #ifdef LAMP
        lit = distance((modelMatrix * p).xyz, lamp.xyz) / lamp.w;
      #endif
      vec4 v = modelViewMatrix * p;
      far = -v.z;
      gl_Position = projectionMatrix * v;
    }`,
  fragmentShader: `
    uniform float opacity, fogFar; uniform vec3 sunDir, sun, sky, earth, haze;
    varying vec3 n; varying vec3 c; varying float far;
    #ifdef LAMP
      varying float lit;
    #endif
    void main() {
      vec3 N = normalize(n);
      float d = dot(N, sunDir), band = d > 0.3333 ? 1.0 : d > -0.3333 ? 0.7255 : 0.4118;
      gl_FragColor = vec4(c * (sun * band + mix(earth, sky, N.y * 0.5 + 0.5)), opacity);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, haze, clamp((far / fogFar - 0.5) * 2.2, 0.0, 1.0) * 0.8);
      #ifdef LAMP
        gl_FragColor.rgb *= vec3(1.12, 0.94, 0.72) * (0.07 + 0.93 * (1.0 - smoothstep(0.35, 1.0, lit)));
      #endif
      #include <colorspace_fragment>
    }`,
});

// Draws a figure made of moving parts in one go, instead of one part at a time.
// Pose its groups and meshes as usual (outside the scene), then call `settle` to copy the pose across.
const BONES = 16;
export class Skin extends THREE.Mesh {
  constructor(rig) {
    const m = toon.clone();
    m.defines = { BONES };
    m.uniforms = { ...toon.uniforms, bones: { value: Array.from({ length: BONES }, () => new THREE.Matrix4()) } }; // shares the light with everything else
    super(new THREE.BufferGeometry(), m);
    this.rig = rig;
    this.list = [];
    this.gather();
  }
  gather() { // call again when a part is added
    this.list = [];
    this.rig.traverse((o) => { if (o.isMesh) this.list.push(o); });
    this.geometry.dispose();
    this.geometry = mergeGeometries(this.list.map((o, i) => {
      const g = o.geometry.clone();
      return g.setAttribute('bone', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(i), 1));
    }));
    this.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2);
  }
  settle() {
    this.rig.updateMatrixWorld(true);
    const { value } = this.material.uniforms.bones;
    this.list.forEach((o, i) => (o.visible ? value[i].copy(o.matrixWorld) : value[i].makeScale(0, 0, 0)));
  }
}
// The same figure standing still, as one plain shape.
export function still(rig) {
  const parts = [];
  rig.updateMatrixWorld(true);
  rig.traverse((o) => { if (o.isMesh) parts.push(o.geometry.clone().applyMatrix4(o.matrixWorld)); });
  return mergeGeometries(parts);
}

export const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const place = (p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) =>
  new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V(...s));

// One coloured piece: shape, colour, position, rotation, scale.
// End a colour with +1 (soft) or +2 (bright) to make it light up at night.
export function part(geo, color, p, r, s) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.deleteAttribute('uv');
  g.applyMatrix4(place(p, r, s));
  const [hex, shine = 0] = `${color}`.split('+'), c = new THREE.Color(hex);
  c.r += shine * 2;
  const a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

export const merge = (parts) => mergeGeometries(parts);
export const mesh = (parts, material = toon) => new THREE.Mesh(merge(parts), material);

// Small things get fewer sides, because nobody can see them.
const sides = (r) => (r < 0.05 ? 5 : r < 0.1 ? 7 : r < 0.18 ? 10 : 12);
export const cyl = (a, b, h, n = sides(Math.max(a, b))) => new THREE.CylinderGeometry(a, b, h, n);
export const ball = (r, n = sides(r)) => new THREE.SphereGeometry(r, n, Math.round(n * 0.75));
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const cap = (r, h) => new THREE.CapsuleGeometry(r, h, 3, 8);
// A flat outline given some thickness, facing forward from z = 0 back to z = -depth.
export function slab(points, depth) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth);
}
