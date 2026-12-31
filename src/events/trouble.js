// What happens when troopers and bushrangers find you.
// These are methods of Play, kept apart so each file has one job.
import { COACH, inCamp, onRoad } from '../world/terrain.js';
import { money, ounces } from '../core/money.js';
import { GOLD } from '../ui/effects.js';
import { banner } from '../ui/hud.js';
import { play, speak } from '../ui/sound.js';

const { min, max, hypot, atan2, PI } = Math;
const between = (a, b) => a + Math.random() * (b - a);
const HUNTS = { 1852: 1, 1853: 2, 1854: 3 }; // how many times troopers come each year. Sourced: checks from 1852, and twice a week from September 1854
const PAID = 40; // seconds from selling your gold to the troopers hearing about it
const LOADED = 8; // bushrangers want at least this many specks

export const trouble = {
  // ---- Trouble
  huntEvents() {
    const shout = (text) => { if (!this.game.s.licence) this.fx.pop(text, this.hunt.x, this.valley.height(this.hunt.x, this.hunt.z) + 3.2, this.hunt.z); };
    return {
      warn: () => { speak('mate1-joe'); banner('Joe! Joe!', this.game.s.licence ? 'Troopers are coming to check licences' : 'That’s the diggers’ warning: troopers are coming!'); this.redraw(); },
      start: () => { play('spot'); this.redraw(); },
      spot: () => { if (!this.game.s.licence) play('spot'); shout('You there! Stop!'); },
      lose: () => { if (!this.game.s.licence) play('phew'); shout('Where did they go?'); },
      hoof: (near) => { if (near > 0) play('hoof', near); },
      caught: () => {
        if (this.game.s.licence) { play('coin'); return this.say(this.hunt.rider, 'Licence? All in order. Good day to you.'); }
        this.caught = true;
        this.panning = null;
        play('no');
        const took = this.game.caught();
        this.you.put(1.1, -1, PI + 0.6);
        this.view.jumpTo(this.you);
        this.cards.show({ title: 'Caught with no licence!', text: `${took ? `The fine takes your ${money(took)}.` : 'You have no money for the fine, so you spend a night in the lock-up.'} In real life the fine was up to £5, and half of it could go to the officer who caught you.`, buttons: [['Back to digging']] });
      },
      end: () => {
        const what = this.game.huntOver(this.caught);
        if (what === 'escaped') banner('You got away!', 'The trooper gave up');
        if (what === 'expired') banner('Your licence has run out', 'Another month costs another £1');
        this.caught = false;
        this.hunts++;
        this.huntAt = this.game.year === 1854 && (this.game.wants('safe') || this.hunts < HUNTS[1854]) ? this.clock + between(80, 110) + 15 * min(3, this.hunt.catches) : Infinity;
        this.breather(30);
        this.redraw();
      },
    };
  },
  gangEvents() {
    return {
      spring: () => { play('alarm'); banner('Bail up!', 'Bushrangers want your gold'); this.redraw(); },
      scared: (m, slam) => { play(slam ? 'cheer' : 'bark'); this.fx.pop(slam ? 'Crikey!' : 'Call off that dog!', m.x, this.valley.height(m.x, m.z) + 2.3, m.z); this.redraw(); },
      caught: () => {
        const n = this.game.robbed();
        const over = this.gang.robbed > 1; // twice is enough for one year
        this.robAt = over ? Infinity : this.clock + 40;
        this.breather(30);
        play('robbed');
        this.fx.burst(24, this.you.x, this.you.at.y + 1, this.you.z, GOLD, { up: 5, out: 3, size: 0.09 });
        this.cards.show({ title: 'Robbed!', text: `The bushrangers take ${ounces(n)} of gold, but they miss the ${ounces(this.game.s.specks)} hidden in your boot. ${over ? 'Troopers are watching the road now, so the way to the coach is clear.' : 'Next time, swerve and sprint, or jump and dig to slam them. Your dog will help too.'}`, buttons: [['Carry on']] });
      },
      end: () => { this.robAt = this.clock + 60; play('phew'); if (this.game.s.specks) this.fx.pop('They’ve run off!', this.you.x, this.you.at.y + 2.2, this.you.z, true); this.redraw(); },
    };
  },
  /** You have just sold some gold, so word gets round that there is a digger worth checking. */
  noticed() {
    const { game } = this;
    if (game.year === 1852 && !game.s.licence && game.s.pence < game.licenceFee) return; // the first time, only once you could have paid
    if (this.huntAt === Infinity && !this.hunt.active && this.hunts < (HUNTS[this.game.year] ?? 0)) this.huntAt = this.clock + PAID;
  },
  // After one lot of trouble, nothing else starts for a while
  breather(seconds) {
    for (const next of ['robAt', 'huntAt', 'rushAt']) this[next] = max(this[next] ?? 0, this.clock + seconds);
  },
  watchRoad() {
    const { you, game } = this, far = hypot(you.x - COACH.x, you.z - COACH.z);
    if (![1853, 1854].includes(game.year) || !(this.pace.clear || game.wants('coach')) || this.gangs > 2 || this.interrupted || game.s.specks < LOADED || this.panning || this.gang.active || this.hunt.active || (this.clock < this.robAt && !(game.wants('coach') && !this.gangs))) return; // they never miss your first trip to the coach
    if (far > 9 && far < 17 && !inCamp(you.x, you.z) && onRoad(you.x, you.z, game.wants('coach') ? 8 : 5)) { this.gangs++; this.gang.spring(atan2(COACH.x - you.x, COACH.z - you.z)); }
  },
};
