// A newcomer walks in off the road and does not know where anything is. Show them the way: they follow you.
// The people and what they say are invented. The crowds of newcomers are real: see 1852 in chapters.js.
import { COACH, WATER } from '../world/terrain.js';
import { GOLD } from '../ui/effects.js';
import { money } from '../core/money.js';
import { banner, bump } from '../ui/hud.js';
import { play as sound } from '../ui/sound.js';

const { sin, cos, min, max, hypot, atan2 } = Math;
const THANKS = 12; // pence; made up for play
const PACE = 5.4, CLOSE = 0.5, LOST = 9;
const LOOKS = [
  { shirt: '#6f7f4a', trousers: '#4a3f38', skin: '#efc3a0', hair: '#c98a3a', hat: '#5a4636', beard: '#c98a3a', swag: '#8a3f38' },
  { shirt: '#7d5a86', trousers: '#7d5a86', skirt: '#7d5a86', skin: '#e2a57c', hair: '#3a241a', bun: true, braces: false, swag: '#c9a24a' },
  { shirt: '#c9b48a', trousers: '#3f4a5a', skin: '#a9714d', hair: '#1f1512', hat: '#c9b48a', swag: '#3f6a6a' },
];
const HELLO = ['I’ve walked all the way from Melbourne!', 'Four months on a ship, and now I’m lost.', 'Everyone back home said you can pick gold off the ground.'];
const WANTS = [
  { to: 'smith', ask: 'Where can I get a shovel?', place: 'the shovel maker', bye: 'A shovel! Now I’ll be rich. Here, for your trouble.' },
  { to: 'keeper', ask: 'Where can I buy some food?', place: 'the general store', bye: 'Is that damper I smell? Thank you, friend!' },
  { to: 'officer', ask: 'Do I really need a licence?', place: 'the commissioner', bye: 'Thirty shillings? I haven’t found any gold yet!' },
];

export class Newcomer {
  constructor(play) { Object.assign(this, { play, state: 'off', n: Math.floor(Math.random() * 3), left: 0, met: 0 }); }
  get out() { return this.state === 'wait' || this.state === 'follow'; }
  get message() { return this.state === 'wait' ? 'Someone new is waving on the Melbourne track. Go and say hello' : `Show them the way to ${this.want.place}`; }
  get goal() { return this.play.staff.find((w) => w.id === this.want.to).at; }
  get target() { return this.state === 'wait' ? [this.x, this.z] : this.goal; }
  begin() {
    const { play } = this, k = this.n++;
    this.stop();
    this.want = WANTS[k % WANTS.length];
    this.hello = HELLO[k % HELLO.length];
    Object.assign(this, { state: 'wait', x: COACH.x * 0.82, z: COACH.z * 0.82, left: 80, called: 0 });
    this.body = play.person(LOOKS[k % LOOKS.length], this.x, this.z, atan2(-this.x, -this.z));
    sound('spot');
    banner('A newcomer!', 'They look lost, over by the Melbourne track');
    play.redraw();
  }
  stop() {
    this.state = 'off';
    if (!this.body) return;
    this.play.valley.scene.remove(this.body.stand);
    this.play.valley.drop(this.body.shadow);
    this.body.skin.geometry.dispose();
    this.body.skin.material.dispose();
    this.body = null;
  }
  offer() {
    const { you } = this.play;
    if (this.state !== 'wait' || hypot(this.x - you.x, this.z - you.z) > 2.8) return null;
    return ['Say hello', () => {
      this.state = 'follow';
      this.left = 75;
      this.play.say(this.body, `${this.hello} ${this.want.ask}`);
      this.play.redraw();
    }];
  }
  tick(dt) {
    if (this.state === 'off') return;
    const { play } = this, { you, valley, game } = play;
    this.left -= dt;
    if (this.state === 'bye') { if (this.left < 0) this.stop(); return; }
    if (this.left < 0) { play.fx.pop('The newcomer went on alone', you.x, you.at.y + 2.4, you.z); this.stop(); return play.redraw(); }
    const side = this.state === 'follow' ? 1.5 : 0; // walk beside you, not between you and the camera
    const dx = you.x + cos(you.face) * side - this.x, dz = you.z - sin(you.face) * side - this.z, d = hypot(dx, dz);
    this.walking = this.state === 'follow' && d > CLOSE && d < LOST;
    if (d < 6) this.face = atan2(dx, dz);
    if (this.walking) {
      const v = min(PACE, (d - CLOSE) * 4 + 1) * dt;
      this.x += (dx / d) * v;
      this.z += (dz / d) * v;
      for (const o of valley.solid) {
        const q = hypot(this.x - o.x, this.z - o.z), r = o.r + 0.3;
        if (q < r && q) { this.x = o.x + ((this.x - o.x) / q) * r; this.z = o.z + ((this.z - o.z) / q) * r; }
      }
      this.face = atan2(dx, dz);
    } else if (this.state === 'follow' && d >= LOST && (this.called -= dt) < 0) { this.called = 4; play.fx.pop('“Wait for me!”', this.x, valley.height(this.x, this.z) + 2.4, this.z); }
    const [gx, gz] = this.goal;
    if (this.state !== 'follow' || hypot(gx - this.x, gz - this.z) > 3.6) return;
    this.state = 'bye';
    this.walking = false;
    this.left = 4.5;
    this.face = atan2(gx - this.x, gz - this.z);
    game.reward(THANKS);
    game.did('guide');
    sound('coin');
    bump('cash');
    play.say(this.body, this.want.bye);
    play.quiet = play.clock + 6; // let them finish
    play.fx.burst(20, this.x, valley.height(this.x, this.z) + 1.2, this.z, GOLD, { up: 4, out: 2, size: 0.08 });
    play.fx.pop(`+${money(THANKS)}`, you.x, you.at.y + 2.4, you.z, true);
    play.redraw();
  }
  pose(t) {
    if (!this.body) return;
    const y = max(this.play.valley.height(this.x, this.z), WATER - 0.4), { body } = this;
    body.stand.position.set(this.x, y, this.z);
    body.shadow.position.set(this.x, y + 0.05, this.z);
    if (this.face !== undefined) { const r = body.root.rotation; r.y += atan2(sin(this.face - r.y), cos(this.face - r.y)) * 0.2; }
    body.action = this.walking ? 'walk' : this.state === 'wait' ? 'wave' : 'idle';
    body.pose(this.walking ? Math.floor(t * 1.5 * 16) / 16 : t);
  }
}
