// Surprises between goals: newcomers, new rushes, rainbows, runaway sheep and a cross magpie.
// These are methods of Play, kept apart so each file has one job.
import { RIVER } from '../core/creek.js';
import { SWING_ENDS } from '../actors/swing.js';
import { inCamp, byCreek, SWING, WATER } from '../world/terrain.js';
import { money } from '../core/money.js';
import { GOLD, WET } from '../ui/effects.js';
import { banner, bump } from '../ui/hud.js';
import { play } from '../ui/sound.js';

const { hypot } = Math;
const between = (a, b) => a + Math.random() * (b - a);
const FOUND_SHEEP = 18; // pence for bringing it home; made up for play

export const extras = {
  // ---- The rope swing
  swingOn() {
    this.swing.grab(this.you);
    this.view.yaw = Math.PI - 0.55;
    this.view.rest = 1;
    play('jump');
    this.redraw();
  },
  letGo() {
    const fast = this.swing.leap(this.you);
    play(fast > 0.5 ? 'boing' : 'jump', 3);
    this.redraw();
  },
  swingEvents() {
    return { landed: (metres, splash, across) => {
      const { you, game } = this, far = Math.round(metres * 10) / 10, best = !splash && game.record('leap', far);
      if (splash) { play('splash'); this.fx.burst(26, you.x, WATER + 0.1, you.z, WET, { up: 5, out: 3, size: 0.1, life: 0.7 }); }
      this.fx.pop(splash ? 'Splash!' : `${far} metres!${best ? ' Your best yet!' : ''}`, you.x, you.at.y + 2.3, you.z, best);
      if (across && !splash) game.did('swing');
      this.redraw();
    } };
  },

  // ---- A new rush: word spreads of a rich spot, and for a short while it pays double
  rushes(dt) {
    const { game, you, sheep, rush } = this;
    if (sheep.out) {
      sheep.left -= dt;
      sheep.near = hypot(sheep.x - you.x, sheep.z - you.z) < 9;
      if (inCamp(sheep.x, sheep.z, 7)) {
        play('coin');
        game.reward(FOUND_SHEEP);
        game.did('sheep');
        bump('cash');
        this.fx.burst(30, sheep.x, this.valley.height(sheep.x, sheep.z) + 0.6, sheep.z, GOLD, { up: 5, out: 2.6, size: 0.09 });
        banner('The sheep is home!', `The storekeeper gives you ${money(FOUND_SHEEP)}`);
      } else if (sheep.left > 0) return;
      else this.fx.pop('The sheep wandered off', you.x, you.at.y + 2.4, you.z);
      sheep.show(false);
      this.rushAt = this.clock + between(70, 110);
      return this.redraw();
    }
    if (rush) {
      rush.left -= dt;
      if (rush.left > 0 && rush.spot.rich && rush.spot.left > 0) return;
      this.rush = null;
      rush.spot.rich = false;
      this.bow.on = false;
      this.rushAt = this.clock + between(80, 120);
      if (rush.left <= 0) this.fx.pop(rush.bow ? 'The rainbow fades' : 'The rush is over', you.x, you.at.y + 2.4, you.z);
      return this.redraw();
    }
    if (!this.stayed || !this.pace.quiet || this.pace.queue.length || this.clock < this.rushAt || game.year === 1858 || this.danger || this.panning || this.hunt.active || this.newcomer.out) return;
    if ((game.year === 1852 || game.year === 1853) && (this.lastGuest = !this.lastGuest)) { this.rushAt = this.clock + between(110, 150); return this.surprise('newcomer'); }
    this.surprise(game.year === 1851 || (this.lastSheep = !this.lastSheep) ? 'sheep' : 'rush');
  },
  /** Starts one surprise. Answers whether it could. */
  surprise(kind) {
    const { spots, you, sheep, game } = this;
    if (kind === 'echo' || kind === 'choice') return !!game.waiting && game.waiting.echo === (kind === 'echo') && this.ask();
    if (kind === 'newcomer') { this.newcomer.begin(); return true; }
    if (kind === 'sheep') {
      const at = spots.somewhere(you);
      if (!at) return false;
      Object.assign(sheep, at, { left: 75, near: false });
      sheep.show(true);
      play('baa');
      banner('A runaway sheep!', 'Chase it back to the camp for a reward');
      this.redraw();
      return true;
    }
    const spot = spots.spots.filter((g) => g.left > 0 && hypot(g.x - you.x, g.z - you.z) > 7)[0];
    if (!spot) return false;
    this.strikeRich(spot, 50);
    play('spot');
    banner('A new rush!', 'Someone’s struck gold! Look for the sparkle');
    return true;
  },
  strikeRich(spot, left, bow = false) {
    Object.assign(spot, { left: 40, rich: true });
    this.rush = { spot, left, bow };
    this.dog.spot = spot;
    this.redraw();
  },
  // ---- After rain there is sometimes a rainbow, and of course there is gold at the end of it
  rainbow() {
    const { spots, you, game, valley } = this;
    if (!this.wild || this.race.on || this.danger || game.year === 1858) return;
    const spot = spots.spots.filter((g) => g.left > 0 && hypot(g.x - you.x, g.z - you.z) > 9)[0];
    if (!spot) return;
    this.strikeRich(spot, 60, true);
    this.bow.show(spot.x, valley.height(spot.x, spot.z), spot.z, you);
    play('cheer');
    banner('A rainbow!', 'Is there gold at the end of it?');
  },
  // ---- A hard choice, or an old one coming back
  ask() {
    const { game } = this, w = game.waiting;
    const pay = (pence) => { if (pence) { play('coin'); bump('cash'); } };
    if (w.echo) this.cards.show({ title: w.title, text: w.text, buttons: [['Carry on', () => { game.hear(w); pay(w.pence); }]] });
    else this.cards.show({ title: w.title, text: w.text, more: 'What will you do?', buttons: w.options.map((o) => [o.label, () => { game.decide(w.id, o.id); pay(o.pence); }]) });
    return true;
  },
  // ---- The creek feeds you while it is clean, and shows what the digging does to it
  creekEvents() {
    return {
      flick: (y) => { play('splash'); this.fx.burst(6, y.x, WATER + 0.1, y.z, WET, { up: 2, out: 1.2, size: 0.08, life: 0.4 }); },
      caught: (y) => {
        this.game.catchYabby();
        play('coin');
        bump('energy');
        this.fx.burst(14, y.x, WATER + 0.3, y.z, WET, { up: 3.4, out: 2, size: 0.09 });
        this.fx.pop(this.game.yabbies ? 'Got a yabby! Dinner!' : 'Got the last yabby this year!', this.you.x, this.you.at.y + 2.4, this.you.z, true);
        this.redraw();
      },
    };
  },
  creekLife(dt) {
    const { you, game, yabbies } = this;
    yabbies.move(dt, you);
    if (game.year >= SWING_ENDS && !this.used.has('swing') && hypot(you.x - SWING.x - 2.5, you.z - SWING.z) < 3.5) {
      this.used.add('swing');
      this.fx.pop('The swing tree is gone, cut down for timber', you.x, you.at.y + 2.4, you.z);
    }
    if (!byCreek(you.x, you.z, 2.2) || this.danger || this.panning || this.race.on || this.talk) return;
    if (game.year >= 1854 && !game.s.river && this.still > 0.4 && this.turnAt === Infinity) {
      game.s.river = true;
      this.cards.show(RIVER);
    } else if (!this.tipped && game.reached('cradle') && this.wild && yabbies.near(you)) {
      this.tipped = true;
      this.pace.fuss();
      banner('A yabby!', 'Jump and land on it to catch your dinner');
    }
  },
  magpieEvents() {
    const above = (text, big) => this.fx.pop(text, this.you.x, this.you.at.y + 2.6, this.you.z, big);
    return {
      warn: () => { this.swooped++; play('caw'); banner('A magpie!', 'Jump as it swoops to scare it away'); },
      hit: () => { play('caw'); this.view.shake = 0.16; this.game.tire(2); above('Swooped!'); },
      scared: () => { play('cheer'); this.game.did('magpie'); above('Shoo!', true); },
      gone: () => {},
    };
  },
};
