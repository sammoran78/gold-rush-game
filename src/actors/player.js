// You: running, jumping, and swinging a shovel. What a shovelful means is decided elsewhere.
import { Beat } from '../core/beat.js';
import { WATER } from '../world/terrain.js';

const { sin, cos, max, min, hypot, atan2, PI } = Math;
const clamp = (v, a, b) => min(b, max(a, v));
const angle = (a) => atan2(sin(a), cos(a));
const EDGE = 25.5, REACH = 1.15;

export class Player {
  constructor(person, valley, on) { // on: { strike(x, z), slam(x, z), step(wet), jump(), land() }
    Object.assign(this, { person, valley, on, at: person.stand.position, face: PI, vy: 0, air: false, squash: 0, run: 0, swing: 0, bitten: false, stride: 0, moving: false, strong: false, slam: 0, warm: 0, beat: new Beat(), held: false, tap: 0, spring: 7.2, seat: 0, flip: 0, bounces: 0, pace: 1, strength: 1, fling: null, lean: 0 });
  }
  get x() { return this.at.x; }
  get z() { return this.at.z; }
  front(d = REACH) { return [this.at.x + sin(this.face) * d, this.at.z + cos(this.face) * d]; }
  get sprint() { return min(1, max(0, this.warm - 1)); }
  put(x, z, face = this.face) { this.at.set(x, this.valley.height(x, z), z); this.face = face; this.air = false; this.fling = null; this.swing = this.slam = this.warm = 0; }
  jump() {
    this.tap = 0.24; // pressed just before touching canvas, it throws you higher
    if (this.air) return;
    this.vy = this.spring;
    this.air = true;
    this.on.jump();
  }
  // steer: { x, y } from the keys, camera: where the view points, dig: is the button held, still: busy panning
  // calm: nobody is chasing you, so you can break into a sprint
  move(dt, { steer, camera, dig, still, aim, calm }) {
    const { at, valley } = this;
    this.tap -= dt;
    this.flip = max(0, this.flip - dt * 1.3);
    if (dig && this.air && !this.slam && !still && this.vy < 5) { this.slam = 1; this.vy = 3; } // hang for a moment, then come down hard
    if (this.slam === 1 && this.vy < 0) { this.slam = 2; this.vy = -15; }
    if (dig && !this.held) this.beat.press(this.swing);
    this.held = dig;
    const digging = !still && !this.air && !this.slam && (dig || this.swing > 0);
    this.moving = !still && !digging && !this.fling && !!(steer.x || steer.y);
    if (this.fling && this.air) { at.x += this.fling.x * dt; at.z += this.fling.z * dt; } // thrown from the rope swing
    if (this.moving) {
      const want = camera + atan2(-steer.x, steer.y), wet = valley.height(at.x, at.z) < WATER - 0.1, v = ((wet ? 3 : 6) + this.sprint * 1.6) * this.pace * (this.slam ? 0.3 : 1);
      this.face += angle(want - this.face) * min(1, dt * 14);
      at.x += sin(want) * v * dt;
      at.z += cos(want) * v * dt;
      this.run += dt * (wet ? 0.8 : 1.35 + this.sprint * 0.3) * this.pace;
      this.stride += dt;
      if (this.stride > 0.27 - this.sprint * 0.05 && !this.air) { this.stride = 0; this.on.step(wet); }
    }
    this.warm = this.moving && calm && valley.height(at.x, at.z) > WATER ? min(2, this.warm + dt) : 0;
    const d = hypot(at.x, at.z);
    if (d > EDGE) { at.x *= EDGE / d; at.z *= EDGE / d; }
    for (const o of valley.solid) {
      const q = hypot(at.x - o.x, at.z - o.z), r = o.r + 0.3;
      if (o.bouncy && this.air && q < r) { // land on a tent and it throws you back up
        const up = at.y - valley.height(o.x, o.z);
        if (up > 0.65) {
          if (this.vy < 0 && up < 1.1 + 0.7 * (1 - q / r)) { const big = this.tap > 0; this.vy = big ? 13 : 10.5; this.flip = big ? 1 : 0; this.slam = this.tap = 0; this.on.bounce(++this.bounces, big); }
          continue;
        }
      }
      if (q < r && q > 0) { at.x = o.x + ((at.x - o.x) / q) * r; at.z = o.z + ((at.z - o.z) / q) * r; }
    }
    const floor = max(valley.height(at.x, at.z), WATER - 0.55);
    if (this.air) {
      this.vy -= 20 * dt;
      at.y += this.vy * dt;
      if (at.y <= floor && this.vy < 0) { this.air = false; this.fling = null; this.bounces = this.flip = 0; this.squash = 0.22; if (this.slam === 2) { this.squash = 0.36; this.on.slam(...this.front(0.35)); } else this.on.land(floor); this.slam = 0; }
    } else if (at.y - floor > 0.7) { this.air = true; this.vy = 0; }
    if (!this.air) at.y += (floor - at.y) * min(1, dt * 16);

    if (digging) { // one swing: down, bite, lift
      this.swing += dt * (this.strong ? 2.1 : 1.65) * this.strength * this.beat.pace;
      if (this.swing > 0.22 && !this.bitten) { this.bitten = true; this.on.strike(...this.front()); }
      if (this.swing >= 1) {
        this.bitten = false;
        this.swing = this.beat.next() ? 0.001 : 0; // a well-timed press carries straight on
      }
      if (aim && this.swing < 0.05) this.face += clamp(angle(atan2(aim.x - at.x, aim.z - at.z) - this.face), -0.2, 0.2) * 0.3;
    } else this.beat.stop();
    this.digging = digging;
    this.squash = max(0, this.squash - dt * 1.6);
  }
  pose(t, special) { // special: 'pan', 'hide' or 'faint'
    const { person } = this, q = this.air ? clamp(this.vy * 0.018, -0.08, 0.12) : -this.squash;
    const over = this.lean || (this.flip ? (1 - this.flip) * PI * 2 : 0), mid = this.lean ? 1.72 : 0.9; // a somersault turns about the middle, a swing about the hands
    person.root.rotation.set(over, this.face, 0, 'YXZ');
    person.root.position.set(-mid * sin(this.face) * sin(over), mid * (1 - cos(over)) + this.seat, -mid * cos(this.face) * sin(over));
    person.root.scale.set(1.05 * (1 - q * 0.6), 1.05 * (1 + q), 1.05 * (1 - q * 0.6));
    person.shadow.position.set(this.at.x, this.valley.height(this.at.x, this.at.z) + 0.05, this.at.z);
    person.action = special?.action ?? (this.slam ? 'slam' : this.digging ? 'dig' : this.air || this.moving ? 'walk' : 'idle');
    person.pose(special ? special.t : person.action === 'walk' ? (this.air ? 0.18 : Math.floor(this.run * 16) / 16) : person.action === 'dig' ? this.swing / 0.55 : t);
  }
}
