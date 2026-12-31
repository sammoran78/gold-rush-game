// A rope tied to a big gum by the creek. Push in time to go higher, then let go and fly.
import { mesh, part, cyl } from '../world/shapes.js';
import { creekAt, SWING, WATER } from '../world/terrain.js';

const { sin, cos, min, abs, hypot, sign } = Math;
export const ROPE = 3.6, HANDS = 1.72; // length of rope, and how high you hold it
const TUG = 5.2, PUSH = 1.05, HIGHEST = 1.2;
export const SWING_ENDS = 1854; // the tree is cut down for the mines

export class RopeSwing {
  constructor(valley, on) { // on: { landed(metres, splash, across) }
    Object.assign(this, { valley, on: false, events: on, a: 0, v: 0, flying: false });
    this.rope = mesh([part(cyl(0.035, 0.035, ROPE, 5), '#c9a36a', [0, -ROPE / 2, 0]), part(cyl(0.05, 0.05, 0.7, 6), '#8a5f38', [0, -ROPE, 0], [0, 0, Math.PI / 2])]);
    valley.scene.add(this.rope);
  }
  hang(year, you) {
    this.on = this.flying = false;
    if (you) you.fling = null;
    this.a = this.v = 0;
    this.rope.visible = year < SWING_ENDS;
    this.top = this.valley.height(SWING.x, SWING.z) + ROPE + HANDS + 0.25;
    this.rope.position.set(SWING.x, this.top, SWING.z);
  }
  near(you) { return this.rope.visible && !this.on && !you.air && hypot(you.x - SWING.x, you.z - SWING.z) < 1.9; }
  grab(you) {
    this.on = you.air = true;
    you.face = Math.PI;
    you.vy = you.slam = you.swing = 0;
    this.a = -0.35;
    this.v = 0;
  }
  // Where your feet are as you hang
  hold(you) { you.at.set(SWING.x, this.top - cos(this.a) * ROPE - HANDS, SWING.z - sin(this.a) * ROPE); }
  move(dt, you, push) { // push: 1 out over the creek, -1 back
    if (!this.rope.visible) return;
    const pull = -TUG * sin(this.a) - this.v * (this.on ? 0.06 : 0.9) + (this.on ? push * PUSH + sign(this.v) * 0.12 : 0);
    this.v += pull * dt;
    this.a += this.v * dt;
    if (abs(this.a) > HIGHEST) { this.a = sign(this.a) * HIGHEST; this.v = 0; }
    if (this.on) this.hold(you);
    else if (this.flying && !you.air) {
      this.flying = false;
      this.events.landed(abs(you.z - SWING.z), you.at.y < WATER - 0.1, you.z < creekAt(you.x) - 2);
    }
  }
  leap(you) {
    this.on = false;
    this.flying = true;
    const speed = this.v * ROPE;
    you.fling = { x: 0, z: -speed * cos(this.a) };
    you.vy = speed * sin(this.a) + 2.4; // and a kick of your own
    you.flip = abs(speed) > 5 ? 1 : 0;
    you.face = speed < 0 ? 0 : Math.PI;
    return min(1, abs(speed) / 9);
  }
  pose() { this.rope.rotation.x = this.a; }
}
