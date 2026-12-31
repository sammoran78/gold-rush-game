// Under the Eureka flag at sunset: the view rises from the crowd to the flag while the diggers swear their oath.
// The words are real. Who stands where, and the hour, are not.
import * as THREE from 'three';
import { HILL } from '../world/terrain.js';
import { banner } from '../ui/hud.js';
import { play as sound } from '../ui/sound.js';

const { min, max } = Math;
const LONG = 9, SUNSET = 0.77, DARK = 0.85;
const LINES = {
  join: [[0.6, '“We swear by the', 'Southern Cross…”'], [4.4, '“…to stand truly', 'by each other”']],
  stay: [[0.6, 'The diggers swear an oath', 'You watch from the back of the crowd'], [4.8, 'You walk home alone', 'Behind you, the flag is still flying']],
};

export class Oath {
  constructor(play) { Object.assign(this, { play, on: false, eye: new THREE.Vector3(), aim: new THREE.Vector3() }); }
  start(option, then) {
    const { play } = this, { you, staff } = play;
    Object.assign(this, { on: true, t: 0, said: 0, option, then });
    play.talk = null;
    you.put(...(option === 'join' ? [HILL.x - 0.9, HILL.z + 3.4] : [HILL.x - 3.4, HILL.z + 5]), Math.PI);
    for (const w of staff) if (w.id.startsWith('crowd')) w.body.action = 'kneel';
    play.day = SUNSET;
    document.getElementById('game').classList.add('hauling', 'oath');
    play.redraw();
    this.look(null, 1);
  }
  stop() {
    this.on = false;
    document.getElementById('game').classList.remove('hauling', 'oath');
    for (const w of this.play.staff) if (w.id.startsWith('crowd')) w.body.action = 'idle';
    this.play.view.jumpTo(this.play.you);
    this.play.redraw();
  }
  finish() { if (this.on) { this.stop(); this.then(); } }
  tick(dt) {
    this.t += dt;
    const { play } = this, line = LINES[this.option][this.said];
    play.day = min(DARK, max(play.day, SUNSET) + (dt * (DARK - SUNSET)) / LONG);
    if (line && this.t > line[0]) { this.said++; banner(line[1], line[2]); sound('strum', [-24, -12, -5]); }
    play.fx.move(dt);
    if (this.t > LONG) this.finish();
  }
  look(camera, dt) {
    const { valley } = this.play, floor = valley.height(HILL.x, HILL.z), up = min(1, this.t / 6), ease = up * up * (3 - 2 * up);
    this.eye.lerp(new THREE.Vector3(HILL.x - 7.4, floor + 1.7 + ease * 0.6, HILL.z + 4.4), min(1, dt * 3));
    this.aim.lerp(new THREE.Vector3(HILL.x + 0.4, floor + 1.1 + ease * 1.5, HILL.z + 0.8 - ease * 0.8), min(1, dt * 3));
    if (!camera) return;
    camera.position.copy(this.eye);
    camera.lookAt(this.aim);
    camera.updateMatrixWorld();
  }
}
