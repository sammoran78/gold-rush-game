// A shower of rain: one set of lines that falls in the graphics chip and follows the view.
import * as THREE from 'three';

const N = 240, WIDE = 16, HIGH = 11;
export class Rain {
  constructor(scene) {
    const p = new Float32Array(N * 6), end = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      const at = [(Math.random() - 0.5) * WIDE, Math.random() * HIGH, (Math.random() - 0.5) * WIDE];
      p.set([...at, ...at], i * 6);
      end[i * 2 + 1] = 1;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('end', new THREE.BufferAttribute(end, 1));
    this.lines = new THREE.LineSegments(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { t: { value: 0 }, much: { value: 0 }, eye: { value: new THREE.Vector3() } },
      vertexShader: `uniform float t; uniform vec3 eye; attribute float end; void main() {
        vec3 p = position;
        p.xz = mod(p.xz - eye.xz + ${WIDE / 2}.0, ${WIDE}.0) - ${WIDE / 2}.0 + eye.xz;
        p.y = mod(p.y - t * 15.0, ${HIGH}.0) - 4.0 + eye.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(p + end * vec3(0.05, 0.55, 0.0), 1.0);
      }`,
      fragmentShader: 'uniform float much; void main() { gl_FragColor = vec4(0.86, 0.93, 0.97, 0.55 * much); }',
    }));
    this.lines.frustumCulled = false;
    this.lines.visible = false;
    scene.add(this.lines);
  }
  pose(t, much, eye) {
    this.lines.visible = much > 0.02;
    const { uniforms: u } = this.lines.material;
    u.t.value = t % 1000;
    u.much.value = much;
    u.eye.value.copy(eye);
  }
}
