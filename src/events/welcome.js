// The finale: down a deep shaft with your team to dig all round a giant nugget, then haul it to the top.
import { Descent } from './descent.js';
import { Shaft } from '../core/shaft.js';
import { HILL } from '../world/terrain.js';
import { GOLD } from '../ui/effects.js';
import { banner } from '../ui/hud.js';
import { play as sound } from '../ui/sound.js';

const { hypot, min, max, ceil } = Math;
export const DEEP = 180; // feet, as deep as the real one
const PULL = 13, SLIP = 7; // feet for each heave, and how fast it slips back; made up for play
export const STORY = {
  title: 'The Welcome Nugget',
  text: 'Miners on the night shift found it on 9 June 1858. It took them half an hour to haul it up. Richard Jeffery wheeled it home in a wheelbarrow and hid it in his oven until morning.',
  source: ['Ballarat and District Genealogical Society', 'https://www.ballaratgenealogy.org.au/ballarat-history/the-welcome-nugget'],
};

export class Welcome extends Descent {
  get message() { return this.freed ? 'It’s free! Your team ties on the rope' : this.seen ? 'Dig away the ground on all four sides of it' : 'Follow the speckled gravel to something big'; }
  get meter() { const n = this.shaft.clear; return { label: 'Dug', share: n / 4, text: `${n} of 4 sides`, low: false }; }
  offer() { return this.freed ? null : super.offer(); }
  start() {
    this.world.enter(this.play.you, Shaft.welcome());
    this.freed = null;
    this.seen = false;
    this.play.away(this);
    sound('land');
    banner(`${DEEP} feet down`, 'Your team is on the night shift');
  }
  tick(dt, input) {
    const { world, shaft, play: { you, game, fx, view } } = this;
    shaft.candle = max(shaft.candle, 30); // your mates keep the candles lit
    you.strength = max(1, game.strength);
    view.shake = max(0, view.shake - dt * 0.6);
    world.move(dt, you, { steer: input.steer, dig: input.dig && !this.freed }, (hit, x, z) => this.struck(hit, x, z));
    fx.move(dt);
    if (!this.freed && shaft.clear === 4) {
      this.freed = world.t;
      sound('cheer');
      const [x, z] = world.giant;
      fx.burst(60, x, 1.4, z, GOLD, { up: 7, out: 3, size: 0.12, life: 1.4 });
      fx.pop('It’s enormous!', x, 2.4, z, true);
      this.play.redraw();
    }
    if (this.freed && world.t > this.freed + 2.6) this.up();
  }
  struck(hit, x, z) {
    if (hit.what !== 'giant') return super.struck(hit, x, z);
    const { fx, view, game } = this.play;
    if (!this.seen) { this.seen = true; sound('cheer'); banner('What is THAT?', 'It won’t budge. Dig all the way round it'); game.emit('change'); } else sound('clink');
    view.shake = 0.12;
    fx.burst(10, x, 1.7, z, GOLD, { up: 4, out: 1.6, size: 0.09, life: 0.8 });
  }
  up() {
    const { play, shaft } = this;
    play.back();
    if (shaft.specks) play.game.share(shaft.specks);
    play.haul.start();
  }
}

export class Haul {
  constructor(play) { Object.assign(this, { play, on: false, feet: 0, tellAt: Infinity }); }
  get team() { const { staff } = this.play; return staff.filter((w) => w.digs && hypot(w.at[0] - HILL.x, w.at[1] - HILL.z) < 6); }
  get message() { return 'Press E or tap, again and again. Don’t let it slip!'; }
  get meter() { return { label: 'Rope', share: this.feet / DEEP, text: `${ceil(DEEP - this.feet)} feet to go`, low: false }; }
  start() {
    const { play } = this;
    Object.assign(this, { on: true, feet: 0, tug: 0, cry: 0 });
    play.you.put(HILL.x, HILL.z + 2.6, Math.PI);
    play.view.jumpTo(play.you);
    for (const w of this.team) w.body.action = 'heave';
    document.getElementById('game').classList.add('hauling');
    banner('Haul it up!', 'It weighs as much as a grown man');
    play.redraw();
  }
  stop() {
    if (this.on) for (const w of this.team) w.body.action = w.look.action ?? 'idle';
    this.on = false;
    document.getElementById('game').classList.remove('hauling');
    this.tellAt = Infinity;
  }
  pull() {
    const { play } = this;
    if (!this.on) return;
    this.feet = min(DEEP, this.feet + PULL);
    this.tug = 1;
    play.view.shake = 0.05;
    sound('dig');
    if (++this.cry % 4 === 1) { const w = this.team[(this.cry >> 2) % max(1, this.team.length)]; if (w) play.fx.pop('Heave!', w.at[0], play.valley.height(...w.at) + 2.2, w.at[1]); }
    if (this.feet === DEEP) {
      this.stop();
      play.findNugget(HILL.x, HILL.z);
      this.tellAt = play.clock + 6;
      play.redraw();
    }
  }
  tick(dt) {
    const { play } = this;
    if (play.clock > this.tellAt) { this.tellAt = Infinity; play.cards.show({ kind: 'find', title: STORY.title, text: STORY.text, source: STORY.source, buttons: [['Hooray!']] }); }
    if (!this.on) return;
    this.tug = max(0, this.tug - dt * 4);
    this.feet = max(0, this.feet - SLIP * dt);
  }
}
