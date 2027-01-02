// Fireworks, all in one draw call. The graphics chip works out where every spark is, so nothing is sent to it but the time.
import * as THREE from 'three';

const SHELLS = 6, SPARKS = 110, { random, cos, sin, sqrt, PI } = Math;
export const RISE = 1.1, GLOW = 2.3; // seconds on the way up, and seconds to fade
const COLORS = ['#ffb52a', '#ff5a3c', '#4fb4ff', '#ffe27a', '#ff6fa8', '#7fe05a'].map((c) => new THREE.Color(c));

export class Fireworks {
  constructor() {
    const way = new Float32Array(SHELLS * SPARKS * 3), id = new Float32Array(SHELLS * SPARKS * 2);
    for (let i = 0; i < SHELLS * SPARKS; i++) {
      const y = random() * 2 - 1, a = random() * PI * 2, r = sqrt(1 - y * y), far = 0.8 + random() * 0.2;
      way.set([cos(a) * r * far, y * far, sin(a) * r * far], i * 3);
      id.set([Math.floor(i / SPARKS), random()], i * 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(way, 3));
    geo.setAttribute('id', new THREE.BufferAttribute(id, 2));
    this.next = 0;
    this.shells = Array.from({ length: SHELLS }, () => new THREE.Vector4(0, 0, 0, -99)); // where each bursts, and when
    this.hues = Array.from({ length: SHELLS }, () => new THREE.Color());
    this.mesh = new THREE.Points(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { t: { value: 0 }, tall: { value: 600 }, shells: { value: this.shells }, hues: { value: this.hues } },
      vertexShader: `uniform float t, tall; uniform vec4 shells[${SHELLS}]; uniform vec3 hues[${SHELLS}]; attribute vec2 id; varying vec4 tint; void main() {
        vec4 s = shells[int(id.x + 0.5)];
        float age = t - s.w, size = 0.0, show = 0.0;
        vec3 at = s.xyz;
        if (age > ${(-RISE).toFixed(2)} && age < 0.0) { // a streak of sparks on the way up
          float up = clamp(1.0 + age / ${RISE.toFixed(2)} - id.y * 0.16, 0.0, 1.0);
          at.y -= 14.0 * (1.0 - up) * (1.0 - up);
          at.x += position.x * 0.12;
          show = (1.0 - id.y) * 0.5;
          size = 0.34;
        } else if (age >= 0.0 && age < ${GLOW.toFixed(2)}) { // and then a great round burst that slows, droops and twinkles out
          float k = age / ${GLOW.toFixed(2)};
          at += position * 12.0 * (1.0 - exp(-age * 2.6));
          at.y -= age * age * 0.75;
          show = (1.0 - k * k) * (k > 0.45 ? 0.65 + 0.35 * sin(age * 16.0 + id.y * 40.0) : 1.0);
          size = 0.95 * (1.0 - k * 0.5);
        }
        tint = vec4(mix(vec3(1.0), hues[int(id.x + 0.5)], smoothstep(0.0, 0.12, age)), show);
        vec4 p = modelViewMatrix * vec4(at, 1.0);
        gl_Position = show > 0.0 ? projectionMatrix * p : vec4(2.0, 2.0, 2.0, 1.0);
        gl_PointSize = max(2.0, size * tall / max(1.0, -p.z));
      }`,
      fragmentShader: `varying vec4 tint; void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(tint.rgb, tint.a * (1.0 - smoothstep(0.35, 1.0, d)));
        #include <colorspace_fragment>
      }`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10; // after the sky
  }
  /** Sends one up to burst at a point, RISE seconds from now. */
  launch(x, y, z, now) {
    const i = this.next++ % SHELLS;
    this.shells[i].set(x, y, z, now + RISE);
    this.hues[i].copy(COLORS[this.next % COLORS.length]);
  }
  tick(now, tall) {
    this.mesh.material.uniforms.t.value = now;
    this.mesh.material.uniforms.tall.value = tall;
  }
}
