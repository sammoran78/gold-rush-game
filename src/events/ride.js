// Taking the reins of the coach for one stage of the road to Melbourne.
import { Road } from '../world/road.js';
import { Drive, LENGTH, BAGS, QUICK, REST, FACT } from '../core/drive.js';
import { money } from '../core/money.js';
import { GOLD, DUST, WET } from '../ui/effects.js';
import { banner, bump } from '../ui/hud.js';
import { play as sound } from '../ui/sound.js';

const SHOUT = { log: 'Crunch!', hole: 'Splash! A pothole', sheep: 'Baa!' };

export class Ride {
  constructor(play) { Object.assign(this, { play, world: new Road(play.valley), readyAt: 0, told: false, best: null, hoof: 0 }); }
  get name() { return 'coach'; }
  get scene() { return this.world.scene; }
  get music() { return { chased: this.drive.clock > 0 }; }
  get message() { return this.drive.d < 90 ? 'Steer left and right. Space or Jump calls “Hup!”' : this.drive.bags ? 'Dodge the logs, and catch the mail' : 'All the luggage has gone! Keep going'; }
  get meter() { return { label: 'Road', share: this.drive.d / LENGTH, text: `Luggage ${this.drive.bags} · Mail ${this.drive.mail}`, low: !this.drive.bags }; }
  offer() { return null; }
  height(x, z) { return this.world.height(x, z); }
  start() {
    this.drive = new Drive();
    this.world.enter(this.drive, this.play.you);
    this.play.away(this);
    banner('Take the reins!', 'Get the mail and luggage to the next stage');
    sound('spot');
  }
  jump() {
    if (!this.drive.hup()) return;
    const { at } = this.play.you;
    sound('jump');
    this.play.fx.pop('Hup! Hup!', at.x, at.y + 2.4, at.z);
  }
  tick(dt, input) {
    const { drive, world, play: { fx, you, view } } = this;
    for (const what of drive.tick(dt, input.steer)) {
      const { x, y, z } = world.coach.position;
      if (what === 'mail') { sound('speck', drive.mail); if (drive.mail % 5 === 0) fx.pop(`${drive.mail} mail bags!`, x, y + 3.6, z); fx.burst(8, x, y + 1.5, z - 2, GOLD, { up: 4, out: 2, size: 0.1 }); continue; }
      if (what === 'hump') { sound('boing'); fx.pop('Wheee!', x, y + 3.4, z, true); continue; }
      if (what === 'land') { sound('slam'); view.shake = 0.3; fx.burst(24, x, y + 0.2, z, DUST, { up: 3, out: 4, size: 0.16, life: 0.6 }); continue; }
      sound(what === 'sheep' ? 'baa' : 'slam');
      view.shake = 0.35;
      world.jolt = 1;
      fx.burst(18, x, y + 0.6, z - 1, what === 'hole' ? WET : DUST, { up: 5, out: 3, size: 0.16 });
      fx.burst(6, x, y + 2.4, z, ['#a8503c', '#4f6f8a', '#e0b04a'], { up: 6, out: 4, size: 0.34, life: 1.4 }); // there goes a bag
      fx.pop(SHOUT[what], x, y + 3.4, z);
    }
    if ((this.hoof -= drive.v * dt) < 0) {
      this.hoof = 4.5;
      if (!drive.air) { const { x, y, z } = world.coach.position; sound('hoof', 0.45); fx.burst(2, x, y + 0.2, z + 1.4, DUST, { up: 1.8, out: 1.2, size: 0.2, life: 0.7, g: 3 }); }
    }
    view.shake = Math.max(0, view.shake - dt * 0.6);
    fx.move(dt);
    you.moving = false;
    if (drive.done) this.end();
  }
  end() {
    const { drive, play } = this, { pay, bags, mail, quick, clock } = drive, first = !this.told, record = this.best === null || pay > this.best;
    this.told = true;
    this.best = Math.max(pay, this.best ?? 0);
    this.readyAt = play.clock + REST;
    play.back();
    play.game.reward(pay);
    play.game.did('drove');
    sound('cheer');
    bump('cash');
    play.cards.show({
      title: 'Fresh horses!', text: `You reached the next stage in ${clock.toFixed(0)} seconds${quick ? `, with a bonus for beating ${QUICK}` : ''}. ${bags === BAGS ? 'All the luggage arrived' : bags ? `${bags} of ${BAGS} bags arrived` : 'No luggage arrived'}, with ${mail} mail bag${mail === 1 ? '' : 's'}. You earn ${money(pay)}${record && !first ? ', your best yet' : ''}.`,
      ...(first ? { more: FACT.text, sources: FACT.sources } : {}), buttons: [['Carry on']],
    });
  }
  pose(t) { this.world.pose(t, this.play.you); }
  look(camera, dt) { this.world.look(camera, dt, this.play.view.shake); }
}
