// A tune by the campfire: play along on a squeezebox, and the neighbours come to dance.
import * as THREE from 'three';
import { Song, BEAT, BARS, CHORDS } from '../core/tune.js';
import { HOME } from '../world/terrain.js';
import { GOLD, DUST } from '../ui/effects.js';
import { banner, bump } from '../ui/hud.js';
import { play as sound } from '../ui/sound.js';

const { sin, cos, min, max, abs, floor, round } = Math;
// The Wadawurrung and Chinese characters are left out of this invented scene until consultants have reviewed them.
const GUESTS = ['annie', 'keeper', 'smith', 'winder', 'mate3', 'mate1'], ROOM = 4;
const PLACES = [[1.5, 0.5], [2.8, -0.1], [-2.7, 0.1], [2.1, 1.7]]; // beside the fire: across, and towards you
const LIFT = 16; // energy for a perfect tune; made up for play
const DUSK = 0.76;
export const FIRES = [[0.9, 0.9, 1.1], [1.5, 1.5, 1.1], [1.7, 1.8, 1.1], [0.2, 2.6, 1.1]]; // by your camp, at each level: across, forward, height of smoke
export const FACT = {
  text: 'Diggers sang around their campfires almost every night, to forget the hard and boring work. Flutes and accordions were the instruments you heard most.',
  source: ['A “Roaring Decade”, ANU Press', 'https://press-files.anu.edu.au/downloads/press/p27481/mobile/ch01.html'],
};
// A spot near your camp, given as steps to its right and out from its door.
export const byCamp = (across, out) => [HOME.x + across * cos(HOME.turn) + out * sin(HOME.turn), HOME.z - across * sin(HOME.turn) + out * cos(HOME.turn)];

export class Evening {
  constructor(play) { Object.assign(this, { play, song: null, told: false, eye: new THREE.Vector3(), aim: new THREE.Vector3() }); }
  get on() { return !!this.song; }
  get ready() { return !this.sung || this.play.day < 0.5; }
  start() {
    const { play } = this, { you, valley, staff } = play, [ax, az] = FIRES[play.game.s.home];
    this.at = (x, z) => byCamp(ax + x, az + z);
    this.song = new Song(!this.skilled); // every note, once you have played it well
    document.getElementById('game').classList.add('singing');
    [play.dog.x, play.dog.z] = this.at(-0.6, 1.9);
    play.dog.face = HOME.turn - 0.8;
    this.beat = -99;
    play.day = max(play.day, DUSK);
    play.talk = null;
    you.put(...this.at(-1.3, 0.35), HOME.turn);
    this.guests = GUESTS.map((id) => staff.find((w) => w.id === id)).filter(Boolean).slice(0, ROOM);
    this.guests.forEach((w, i) => {
      const [x, z] = this.at(...PLACES[i]);
      w.body.action = 'dance';
      w.body.root.rotation.y = HOME.turn - PLACES[i][0] * 0.16;
      w.body.stand.position.set(x, valley.height(x, z), z);
      play.fx.burst(8, x, valley.height(x, z) + 0.3, z, DUST, { up: 2, out: 1.4, size: 0.12, life: 0.6 });
    });
    banner('Strike up a tune!', 'Press E as each note reaches the ring');
    play.redraw();
    this.look(null, 1);
  }
  press() {
    if (this.song.t < -0.5) return;
    const { song, play: { fx, you } } = this, note = song.press();
    if (!note) return sound('no');
    sound('reed', [note.n, note.len]);
    const great = note.done === 'perfect';
    if (song.run && song.run % 8 === 0) fx.pop(`${song.run} in a row!`, you.x, you.at.y + 2.5, you.z, true);
    else fx.pop(great ? '♪ Perfect' : '♪', you.x + (Math.random() - 0.5) * 1.2, you.at.y + 2.2, you.z);
    if (great) fx.burst(4, you.x, you.at.y + 1.3, you.z, GOLD, { up: 3, out: 1.4, size: 0.08 });
  }
  tick(dt) {
    const { song, play } = this, { game, fx } = play;
    song.tick(dt);
    const beat = floor(song.t / BEAT);
    if (beat !== this.beat) { // the tune keeps going underneath, whether or not you hit the notes
      this.beat = beat;
      const chord = CHORDS[BARS[max(0, floor(beat / 3)) % BARS.length]], first = ((beat % 3) + 3) % 3 === 0;
      if (first) sound('strum', [chord[0]]); else sound('strum', chord.slice(1));
    }
    if ((this.puff = (this.puff ?? 0) - dt) < 0) { this.puff = 0.25; const [x, z] = this.at(0, 0); fx.burst(1, x, play.valley.height(x, z) + 0.7, z, ['#ffb347', '#ff8a3c'], { up: 1.6, out: 0.4, size: 0.06, life: 1.1, g: -0.5 }); }
    play.day = min(0.88, play.day + dt * 0.004);
    fx.move(dt);
    if (song.done) this.end();
    else if (game.s.over) this.stop();
  }
  stop() {
    const { play } = this;
    this.song = null;
    document.getElementById('game').classList.remove('singing');
    for (const w of this.guests ?? []) {
      w.body.action = w.look.action ?? 'idle';
      w.body.stand.position.set(w.at[0], play.valley.height(w.at[0], w.at[1]), w.at[1]);
      w.body.root.rotation.y = w.at[2];
    }
    this.guests = [];
    play.view.jumpTo(play.you);
    play.redraw();
  }
  end() {
    const { play, song } = this, { hits, best, share, notes } = song, first = !this.told;
    this.told = this.sung = true;
    this.skilled ||= share > 0.8;
    this.stop();
    play.game.cheerUp(round(LIFT * share));
    play.game.did('song');
    sound('cheer');
    bump('energy');
    play.cards.show({
      title: share > 0.85 ? 'What a night!' : share > 0.5 ? 'Everyone danced!' : 'A few sore ears', text: `You played ${hits} of ${notes.length} notes, with ${best} in a row. ${share > 0.8 ? 'Next time, try the whole tune!' : share > 0.5 ? 'You feel ready for another day.' : 'Try again tomorrow night.'}`,
      ...(first ? { more: FACT.text, source: FACT.source } : {}), buttons: [['Good night']],
    });
  }
  pose() { // everyone hops in time
    if (!this.on) return;
    const { valley } = this.play, { t, run } = this.song, hop = abs(sin((t / BEAT) * Math.PI / 1.5)) * (0.1 + min(0.22, run * 0.02));
    this.guests.forEach((w, i) => {
      const { position: p } = w.body.stand;
      p.y = valley.height(p.x, p.z) + (i % 2 ? hop : abs(sin((t / BEAT) * Math.PI / 1.5 + 1)) * 0.2);
      w.body.shadow.position.set(p.x, valley.height(p.x, p.z) + 0.04, p.z);
    });
  }
  look(camera, dt) {
    const h = this.play.valley, [x, z] = this.at(0.4, 6.6), [ax, az] = this.at(0.4, 0);
    this.eye.lerp(new THREE.Vector3(x, h.height(x, z) + 2.3, z), min(1, dt * 3));
    this.aim.lerp(new THREE.Vector3(ax, h.height(ax, az) + 0.75, az), min(1, dt * 3));
    if (!camera) return;
    camera.position.copy(this.eye);
    camera.lookAt(this.aim);
    camera.updateMatrixWorld();
  }
}
