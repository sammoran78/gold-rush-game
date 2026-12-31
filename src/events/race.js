// Annie, who lives on the diggings, races you round three flags. First one back wins sixpence.
import * as THREE from 'three';
import { toon, mesh, part, cyl, slab } from '../world/shapes.js';
import { inCamp, byCreek } from '../world/terrain.js';
import { banner, bump } from '../ui/hud.js';
import { play as sound } from '../ui/sound.js';

const { sin, cos, min, hypot, atan2, abs, random, PI } = Math;
const angle = (a) => atan2(sin(a), cos(a));
export const PRIZE = 6; // pence, made up for play
const SPEED = 6, FASTEST = 7, NEAR = 2, FLAGS = 3;

export class Race {
  constructor(play, runner) { // runner: one of the cast, { at, body }
    Object.assign(this, { play, runner, state: 'off', wins: 0, best: null });
    this.flag = mesh([part(cyl(0.04, 0.05, 2.2, 6), '#e6d5ab', [0, 1.1, 0]), slabbed()], toon);
    this.flag.visible = false;
    play.valley.scene.add(this.flag);
  }
  get on() { return this.state !== 'off'; }
  get target() { return this.on ? this.course[this.mine] : null; }
  start() {
    const { play, runner } = this, { you, valley } = play, [x, z] = runner.at;
    this.course = [];
    let from = { x, z };
    for (let k = 0; k < 200 && this.course.length < FLAGS; k++) { // clear ground, a good run apart
      const a = random() * PI * 2, d = 9 + random() * 5, p = { x: from.x + sin(a) * d, z: from.z + cos(a) * d };
      if (hypot(p.x, p.z) > 20 || inCamp(p.x, p.z) || byCreek(p.x, p.z, 4) || valley.solid.some((o) => hypot(o.x - p.x, o.z - p.z) < o.r + 1.4)) continue;
      if (this.course.some((q) => hypot(q.x - p.x, q.z - p.z) < 7)) continue;
      this.course.push((from = p));
    }
    if (this.course.length < FLAGS) return play.say(runner.body, 'Not now, I’m worn out!');
    this.course = [...this.course.map((p) => [p.x, p.z]), [x, z]];
    Object.assign(this, { state: 'ready', t: 3, mine: 0, theirs: 0, x, z, v: 0, run: 0, face: runner.at[2], clock: 0, said: 4 });
    you.put(x + 1.4, z + 0.4, atan2(this.course[0][0] - x, this.course[0][1] - z));
    play.view.jumpTo(you);
    play.talk = null;
    play.redraw();
  }
  stop() {
    if (!this.on) return;
    this.state = 'off';
    this.flag.visible = false;
    const { at, body } = this.runner;
    body.action = 'idle';
    body.stand.position.set(at[0], this.play.valley.height(at[0], at[1]), at[1]);
    body.shadow.position.set(at[0], this.play.valley.height(at[0], at[1]) + 0.04, at[1]);
    body.root.rotation.y = at[2];
    this.play.redraw();
  }
  finish(won) {
    const { play, runner } = this, time = this.clock;
    this.stop();
    if (!won) { sound('phew'); banner('Annie wins!', 'Ask for another go'); return play.say(runner.body, 'Too slow! Want to try again?'); }
    this.wins++;
    const record = this.best === null || time < this.best;
    if (record) this.best = time;
    play.game.reward(PRIZE);
    play.game.did('annie');
    sound('cheer');
    bump('cash');
    banner('You win!', `${time.toFixed(1)} seconds${record && this.wins > 1 ? ', your best yet' : ''}, and a sixpence`);
    play.say(runner.body, 'You’re quick! Here’s your sixpence.');
  }
  tick(dt) {
    if (!this.on) return;
    const { play } = this, { you, valley, fx } = play;
    if (play.danger) { play.say(this.runner.body, 'Look out! We’ll race later.'); return this.stop(); }
    if (this.state === 'ready') {
      this.t -= dt;
      const n = Math.ceil(this.t);
      if (n < this.said && n > 0) { this.said = n; sound('clink'); fx.pop(String(n), you.x, you.at.y + 2.3, you.z, true); }
      if (this.t > 0) return;
      this.state = 'run';
      sound('spot');
      fx.pop('Go!', you.x, you.at.y + 2.3, you.z, true);
    }
    this.clock += dt;
    const goal = this.course[this.mine];
    if (hypot(goal[0] - you.x, goal[1] - you.z) < NEAR) {
      if (++this.mine >= this.course.length) return this.finish(true);
      sound('speck', this.mine * 2);
      play.redraw();
    }
    // Annie runs the same way, a little slower than you can sprint
    const to = this.course[this.theirs], d = hypot(to[0] - this.x, to[1] - this.z);
    if (d < NEAR * 0.7 && ++this.theirs >= this.course.length) return this.finish(false);
    let want = atan2(to[0] - this.x, to[1] - this.z);
    for (const o of valley.solid) {
      const ox = o.x - this.x, oz = o.z - this.z, off = angle(atan2(ox, oz) - want);
      if (hypot(ox, oz) < o.r + 1.6 && abs(off) < 1) want -= (off >= 0 ? 1 : -1) * (1.2 - abs(off));
    }
    this.v += (min(FASTEST, SPEED + this.wins * 0.25) - this.v) * min(1, dt * 3);
    this.face += angle(want - this.face) * min(1, dt * 8);
    this.x += sin(this.face) * this.v * dt;
    this.z += cos(this.face) * this.v * dt;
    for (const o of valley.solid) {
      const q = hypot(this.x - o.x, this.z - o.z), r = o.r + 0.25;
      if (q < r && q) { this.x = o.x + ((this.x - o.x) / q) * r; this.z = o.z + ((this.z - o.z) / q) * r; }
    }
    this.run += this.v * dt * 0.27;
    if (this.clock > 60) this.finish(false);
  }
  pose() {
    if (!this.on) return;
    const { play: { valley }, runner: { body } } = this, y = valley.height(this.x, this.z), [fx, fz] = this.course[this.mine];
    body.action = this.state === 'run' ? 'walk' : 'idle';
    body.stand.position.set(this.x, y, this.z);
    body.shadow.position.set(this.x, y + 0.04, this.z);
    body.root.rotation.y = this.face;
    if (this.state === 'run') body.pose(Math.floor(this.run * 16) / 16);
    this.flag.visible = true;
    this.flag.position.set(fx, valley.height(fx, fz), fz);
  }
}
const slabbed = () => part(slab([[0, 0], [0.8, 0.25], [0, 0.5]], 0.04), '#d8432f', [0.03, 1.65, 0]);
