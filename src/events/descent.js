// A trip down the deep shaft: dig by candlelight, then get back to the rope.
import { Mine } from '../world/mine.js';
import { REST, CANDLE, FACT } from '../core/shaft.js';
import { ounces } from '../core/money.js';
import { GOLD, WET } from '../ui/effects.js';
import { banner, bump } from '../ui/hud.js';
import { play as sound } from '../ui/sound.js';

const { max, min, floor } = Math;

export class Descent {
  constructor(play) { Object.assign(this, { play, world: new Mine(), readyAt: 0, told: false }); }
  get shaft() { return this.world.shaft; }
  get name() { return 'shaft'; }
  get scene() { return this.world.scene; }
  get music() { return { chased: false }; }
  get message() { return this.shaft.low ? 'Quick! Back to the rope' : this.play.game.s.energy <= 0 ? 'Too hungry to dig. Go back up and eat' : 'Hold dig to break the ground. Speckled gravel holds gold'; }
  get meter() { return { label: 'Candle', share: this.shaft.candle / CANDLE, text: `Gold ${ounces(this.shaft.specks)}`, low: this.shaft.low }; }
  offer() { return this.world.atRope(this.play.you) && this.world.t > 1.5 ? ['Ride the rope up', () => this.end(false)] : null; }
  height() { return 0; }
  jump() {}
  start() {
    this.world.enter(this.play.you);
    this.warned = false;
    this.play.away(this);
    sound('land');
    banner('Down you go!', 'Dig out the gold, then get back to the rope');
  }
  tick(dt, input) {
    const { world, shaft, play: { you, game, fx, view } } = this;
    you.strength = game.strength;
    view.shake = max(0, view.shake - dt * 0.6);
    world.move(dt, you, { steer: input.steer, dig: input.dig && game.s.energy > 0 }, (hit, x, z) => this.struck(hit, x, z));
    if (shaft.low && !this.warned) { this.warned = true; sound('alarm'); banner('The air is going bad!', 'Get back to the rope'); }
    fx.move(dt);
    game.tick(dt);
    const out = shaft.burn(dt);
    if (out || this.play.faintAt !== null) this.end(!world.atRope(you));
  }
  struck({ what, gold }, x, z) {
    const { play: { you, game, fx, view }, shaft } = this;
    if (what === 'open') return;
    const near = [(x + you.x * 2) / 3, 0.9, (z + you.z * 2) / 3];
    if (what === 'rock') { sound('clink'); view.shake = 0.1; return fx.pop('Solid rock', x, 1.9, z); }
    game.tire(1.2);
    sound(what === 'clay' ? 'dig' : what === 'wet' ? 'splash' : 'clink');
    view.shake = 0.08;
    fx.burst(12, ...near, what === 'wet' ? WET : what === 'clay' ? ['#a8693c', '#8f5631'] : ['#c9bfa9', '#8f8472'], { up: 4, out: 2.2, size: 0.15 });
    if (what === 'wet') fx.pop('Water! The candle sputters', x, 1.9, z);
    if (!gold) return;
    fx.burst(min(40, gold * 3), x, 0.8, z, GOLD, { up: 5.5, out: 1.8, size: 0.1, life: 1.1 });
    sound(what === 'nugget' ? 'cheer' : 'speck', shaft.specks);
    fx.pop(what === 'nugget' ? 'A nugget!' : `+${ounces(gold)}`, x, 1.9, z, what === 'nugget');
  }
  end(late) {
    const { play, shaft } = this, all = shaft.specks, kept = late ? floor(all / 2) : all;
    this.readyAt = play.clock + REST;
    play.back();
    if (play.faintAt !== null) return;
    const share = play.game.share(kept), first = !this.told;
    this.told = true;
    sound(kept ? 'cheer' : 'phew');
    bump('gold');
    const title = late ? 'The candle went out!' : kept ? 'Up you come!' : 'Nothing this time';
    const text = late ? `Your mate hauls you up in the dark, and you drop half the gold. You share the ${ounces(kept)} that’s left, so you get ${ounces(share)}.`
      : kept ? `You brought up ${ounces(kept)}. You and your mate share it, so you get ${ounces(share)}.` : 'You came up with an empty bucket. Look for the speckled gravel next time.';
    play.cards.show({ title, text, ...(first ? { more: FACT.text, sources: FACT.sources } : {}), buttons: [['Carry on']] });
  }
  pose(t) {
    const { you } = this.play;
    this.world.pointer.pose(t, you, this.shaft.low ? [0, 0] : null, () => 0);
    you.pose(t);
  }
  look(camera, dt) { this.world.look(camera, dt, this.play.you, this.play.view.shake); }
}
