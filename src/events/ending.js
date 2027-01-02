// The very end: past the crowd on the hill, up the pole with the Eureka flag, then “The End”, fireworks and a way out.
// Everyone is brought back together for this. The flag really flew here in 1854, not in 1858.
import * as THREE from 'three';
import { HILL } from '../world/terrain.js';
import { Fireworks, RISE } from '../world/fireworks.js';
import { SCENE, moment, offered, gap } from '../core/finale.js';
import { GOLD } from '../ui/effects.js';
import { after } from '../ui/timers.js';
import { play as sound, stopVoice } from '../ui/sound.js';

const { sin, cos, max, atan2, min, PI } = Math;
const STILL = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; // no gliding camera for anyone who asks their computer for less movement
const DUSK = 0.8, DARK = 0.9;
const AWAY = atan2(HILL.x, HILL.z); // looking this way from the camp, the Southern Cross is behind the flag
const LOW = 1.35, HIGH = 3.95; // how high the flag starts and ends
// Who stands round the pole: which way from it, as seen from the last view, and how far.
// The Wadawurrung and Chinese characters are left out of this invented scene until consultants have reviewed them.
const RING = [['mate1', 0.75, 1.5], ['crowd0', 1.5, 2.5], ['keeper', 2.05, 2.7], ['crowd1', 2.65, 2.5], ['winder', 3.25, 2.7], ['crowd2', 3.85, 2.5], ['smith', 4.4, 2.7], ['crowd3', 4.95, 2.5], ['annie', 5.5, 2.3]];
const $ = (id) => document.getElementById(id);

export class Ending {
  constructor(play) { Object.assign(this, { play, on: false, t: 0, eye: new THREE.Vector3(), aim: new THREE.Vector3() }); }
  spot(turn, far) { const a = AWAY + PI + turn; return [HILL.x + sin(a) * far, HILL.z + cos(a) * far]; }
  start() {
    const { play } = this, { valley, game, you, dog } = play;
    Object.assign(this, { on: true, t: 0, next: SCENE.sky, done: new Set() });
    stopVoice();
    play.clear();
    $('game').classList.add('ending');
    valley.show({ ...game.chapter.valley, flag: true, marker: false });
    valley.add({ garden: true, escort: true, coach: true, swing: false });
    valley.home(game.s.home);
    valley.flag.rotation.y = AWAY + PI; // side on to the last view
    this.fireworks = new Fireworks();
    valley.scene.add(this.fireworks.mesh);
    play.staff = play.cast.filter((w) => play.staff.includes(w) || w.id.startsWith('crowd'));
    for (const [id, turn, far] of RING) {
      const w = play.staff.find((s) => s.id === id);
      if (w) this.place(w.body, ...this.spot(turn, far));
    }
    const [x, z] = this.spot(-0.55, 1.5), [dx, dz] = this.spot(-1.0, 2.3);
    you.put(x, z, atan2(HILL.x - x, HILL.z - z));
    Object.assign(dog, { x: dx, z: dz, face: atan2(HILL.x - dx, HILL.z - dz), happy: 0, trail: null });
    play.day = DUSK;
    this.hoist(0);
    this.act('idle');
    play.redraw();
  }
  place(body, x, z) {
    const y = this.play.valley.height(x, z);
    body.stand.visible = body.shadow.visible = true;
    body.stand.position.set(x, y, z);
    body.shadow.position.set(x, y + 0.04, z);
    body.root.rotation.y = atan2(HILL.x - x, HILL.z - z);
  }
  act(what) { // what the crowd are doing; you and one of your mates haul on the rope
    for (const [id] of RING) {
      const w = this.play.staff.find((s) => s.id === id);
      if (w) w.body.action = what === 'heave' && id !== 'mate1' ? 'idle' : what;
    }
    this.mine = what;
  }
  hoist(k) { // bundled up at first, and shaken out as it climbs
    const { flag } = this.play.valley, open = min(1, 0.06 + k * k * 0.94);
    flag.position.y = this.play.valley.height(HILL.x, HILL.z) + LOW + (HIGH - LOW) * k;
    flag.scale.set(open, 0.45 + open * 0.55, 1);
  }
  once(name, when, what) { if (this.t >= when && !this.done.has(name)) { this.done.add(name); what(); } }
  tick(dt) {
    const { play } = this, { fx, valley } = play, now = moment(this.t += dt);
    play.day = min(DARK, play.day + (dt * (DARK - DUSK)) / SCENE.top);
    this.once('raise', SCENE.raise, () => this.act('heave'));
    this.hoist(now.hoist);
    this.once('top', SCENE.top, () => {
      this.act('dance');
      const y = valley.height(HILL.x, HILL.z);
      fx.burst(60, HILL.x, y + 4.6, HILL.z, GOLD, { up: 4, out: 4, size: 0.1, life: 1.6, g: 6 });
    });
    this.once('title', SCENE.title, () => $('theEnd').classList.add('on'));
    this.once('exit', SCENE.exit, () => { play.redraw(); after(() => $('act').focus({ preventScroll: true }), 60); });
    if (!this.left && this.t > this.next) {
      this.next = this.t + gap();
      const a = AWAY + (Math.random() - 0.5) * 1.15, far = 38 + Math.random() * 8;
      this.fireworks.launch(HILL.x + sin(a) * far, 19 + Math.random() * 9, HILL.z + cos(a) * far, this.t);
      // Wait for the flash, then for its sound to travel back across the valley.
      after(() => {
        if (!this.left) sound('firework', { pan: sin(AWAY - a), near: 38 / far });
      }, (RISE + far / 343) * 1000);
    }
    this.fireworks.tick(this.t, $('view').height);
    fx.move(dt);
  }
  offer() {
    const what = offered(this.t);
    return what && [what, () => (what === 'Exit' ? this.exit() : this.skip())];
  }
  skip() { this.t = SCENE.raise; this.play.redraw(); } // on to the flag, which is the best part
  exit() {
    if (this.left) return;
    this.left = true;
    $('game').classList.add('leaving');
    after(() => this.play.leave(), 700);
  }
  look(camera, dt) {
    const { valley } = this.play, floor = valley.height(HILL.x, HILL.z), k = STILL ? { pass: 1, climb: this.t < SCENE.raise ? 0 : 1 } : moment(this.t);
    const wide = camera.aspect < 1 ? 1.5 : 1; // further back on a tall screen
    const [x, z] = this.spot(2.5 * (1 - k.pass), (4.3 + k.climb * 3.4) * wide);
    this.eye.set(x, max(valley.height(x, z) + 0.9, floor + 2 + k.climb * 0.2), z);
    this.aim.set(HILL.x, floor + 1.2 + k.climb * 3.4, HILL.z);
    camera.position.copy(this.eye);
    camera.lookAt(this.aim);
    camera.updateMatrixWorld();
  }
}
