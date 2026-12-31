// The view: follows behind you, comes closer for panning, and avoids looking through trees and tents.
import * as THREE from 'three';

const { sin, cos, max, min, abs, atan2, random, PI } = Math;
const STILL = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; // no shaking or zooming for anyone who asks their computer for less movement
const angle = (a) => atan2(sin(a), cos(a));

export class FollowCamera {
  constructor(valley) {
    this.valley = valley;
    this.camera = new THREE.PerspectiveCamera(52, 1, 0.1, 160);
    this.yaw = PI;
    this.rest = 0; // after you drag the view, leave it alone for a moment
    this.jolt = 0;
    this.back = 6.4;
    this.eye = new THREE.Vector3(0, 4, 12);
    this.aim = new THREE.Vector3(0, 1.4, 3);
  }
  get shake() { return this.jolt; }
  set shake(much) { this.jolt = STILL ? 0 : much; }
  turn(amount) { this.yaw += amount; this.rest = 1.5; }
  // Swing round behind you as you run.
  follow(dt, steer, moving) {
    this.rest = max(0, this.rest - dt);
    if (moving && steer.y >= 0 && !this.rest) this.yaw += angle(atan2(-steer.x, steer.y)) * min(1, dt * (steer.y ? 1.6 : 0.9));
  }
  jumpTo(player) { this.yaw = player.face; this.back = 6.4; this.move(1, player, false); }
  move(dt, player, close) {
    const { x: px, y: py, z: pz } = player.at, yaw = close ? player.face + 2.4 : this.yaw;
    let back = close ? 2.7 : 6.4;
    if (!close) for (const o of this.valley.solid) {
      if (!o.tree && o.r < 1.4) continue; // look over people and other low things
      const ox = px - o.x, oz = pz - o.z, along = ox * sin(yaw) + oz * cos(yaw), aside = abs(ox * cos(yaw) - oz * sin(yaw));
      if (aside < o.r + 0.45 && along > 0.4) back = min(back, max(3.4, along - o.r - 0.6));
    }
    this.back += (back - this.back) * (close ? 1 : 0.12); // ease in and out
    back = this.back;
    const up = close ? 1.9 : 3.1 + (6.4 - back) * 0.45; // closer means higher, to see over the top
    const x = px - sin(yaw) * back, z = pz - cos(yaw) * back, ahead = close ? 0 : 1.4;
    this.eye.lerp(new THREE.Vector3(x, max(py + up, this.valley.height(x, z) + 1.1), z), min(1, dt * 7));
    this.aim.lerp(new THREE.Vector3(px + sin(yaw) * ahead, py + (close ? 0.6 : 1.35), pz + cos(yaw) * ahead), min(1, dt * 10));
    this.camera.position.copy(this.eye);
    if (this.shake > 0) {
      this.shake = max(0, this.shake - dt * 0.6);
      this.camera.position.x += (random() - 0.5) * this.shake;
      this.camera.position.y += (random() - 0.5) * this.shake;
    }
    const wide = this.fov + (STILL ? 0 : player.sprint * 7); // the view widens as you sprint
    if (Math.abs(wide - this.camera.fov) > 0.05) { this.camera.fov += (wide - this.camera.fov) * min(1, dt * 5); this.camera.updateProjectionMatrix(); }
    this.camera.lookAt(this.aim);
    this.camera.updateMatrixWorld();
  }
  resize(w, h) {
    this.camera.aspect = w / h;
    this.camera.fov = this.fov = w < h ? 68 : 52;
    this.camera.updateProjectionMatrix();
  }
}
