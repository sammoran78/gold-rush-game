// Joins the rules to the valley: what your shovel hits, who you can talk to, hunts, bushrangers and the turn of the years.
import { Person } from './actors/person.js';
import { Player } from './actors/player.js';
import { Dog, Kangaroos, Sheep } from './actors/animals.js';
import { Cockatoos } from './actors/cockatoos.js';
import { Hunt, HIDE } from './actors/trooper.js';
import { Ambush } from './actors/bushrangers.js';
import { CAST, YOU, TROOPER, ROBBERS, here } from './actors/cast.js';
import { GoldSpots } from './world/gold.js';
import { creekAt, WATER, COACH, HILL, HOME, inCamp, byCreek, onRoad } from './world/terrain.js';
import { CHAPTERS, STEEL, CRADLE, LICENCE, RIGHT, EUREKA } from './core/chapters.js';
import { FOODS, DIET } from './core/food.js';
import { WARES } from './core/wares.js';
import { Mine } from './world/mine.js';
import { REST, FACT } from './core/shaft.js';
import { SCALES } from './core/scales.js';
import { HOMES } from './core/home.js';
import { FINDS } from './core/finds.js';
import { money, ounces } from './core/money.js';
import { GOLD, DUST, WET } from './ui/effects.js';
import { banner, bump } from './ui/hud.js';
import { play } from './ui/sound.js';
import { storyList, shelf, starList, copyStory } from './ui/cards.js';
import { Race } from './events/race.js';
import { Weather, SOFT } from './events/weather.js';
import { QUESTIONS } from './core/diary.js';
import { remarks } from './core/remarks.js';
import { Pointer } from './world/pointer.js';
import * as THREE from 'three';
import { toon, merge, part, ball } from './world/shapes.js';

const { sin, cos, max, min, hypot, atan2, random, floor, PI } = Math;
// A patch of disturbed ground with something poking out
const MOUND = merge([part(ball(0.5, 9), '#7d4a2a', [0, -0.02, 0], [0, 0, 0], [1, 0.32, 0.85]), part(ball(0.22, 7), '#a8703f', [0.36, 0.04, 0.24], [0, 0, 0], [1, 0.5, 1]), part(ball(0.1, 6), '#e9d9ae', [-0.05, 0.17, 0.05], [0.4, 0, 0.5], [1.5, 0.6, 1])]);
const between = (a, b) => a + random() * (b - a);
const ROCK = 1.8; // how deep you can dig before you hit solid rock
export const ZONE = 0.12; // half the width of the gold band when panning
const DAY_LENGTH = 260; // seconds from one morning to the next
const SMOKE = ['#d9cfc4', '#c4b8ad'];
const EVENING = 0.6; // when you can turn in for the night
const FOUND_SHEEP = 18; // pence for bringing it home; made up for play
const LOADED = 8; // bushrangers want at least this many specks

export class Play {
  constructor({ game, valley, view, fx, cards, redraw }) {
    Object.assign(this, { game, valley, view, fx, cards, redraw, clock: 0, panning: null, talk: null, robAt: 0, huntAt: Infinity, caught: false, turnAt: Infinity });
    const H = (x, z) => valley.height(x, z);
    this.spots = new GoldSpots(valley);
    this.person = (look, x = 0, z = 0, face = 0) => {
      const p = new Person({ action: 'idle', ...look });
      p.shadow = valley.shadow(0.42);
      p.root.rotation.y = face;
      p.stand.position.set(x, 0, z);
      valley.scene.add(p.stand);
      return p;
    };
    this.cast = CAST.map((who) => ({ ...who, body: this.person(who.look, ...who.at) }));
    this.you = new Player(this.person(this.look), valley, {
      strike: (x, z) => this.strike(x, z),
      slam: (x, z) => this.slam(x, z),
      jump: () => play('jump'),
      bounce: () => { play('boing'); fx.pop('Boing!', this.you.x, this.you.at.y + 1.6, this.you.z); },
      land: (y) => { play('land'); fx.burst(7, this.you.x, y + 0.05, this.you.z, DUST, { up: 1.8, out: 2, size: 0.1, life: 0.45, g: 5 }); },
      step: (wet) => { play(wet ? 'splash' : 'step'); if (!wet) fx.burst(2, this.you.x, this.you.at.y + 0.05, this.you.z, DUST, { up: 1.2, out: 0.7, size: 0.09, life: 0.4, g: 3 }); },
    });
    this.dog = new Dog(valley, { bark: (d) => { play('bark'); fx.pop('Woof!', d.x, H(d.x, d.z) + 1.4, d.z); } });
    this.roos = new Kangaroos(valley);
    this.birds = new Cockatoos(valley, { fly: () => play('squawk') });
    this.sheep = new Sheep(valley);
    this.weather = new Weather(this);
    this.race = new Race(this, this.cast.find((w) => w.id === 'annie'));
    this.hunt = new Hunt(valley.scene, this.person(TROOPER), {
      H: (x, z) => max(H(x, z), WATER - 0.4) + min(1.4, valley.land.depth(x, z)), // the horse steps over holes
      solid: valley.solid, you: this.you.at, hidden: () => this.hidden, slow: (x, z) => byCreek(x, z, 2.4), on: this.huntEvents(),
    });
    this.gang = new Ambush(ROBBERS.map((r) => this.person(r)), {
      H, solid: valley.solid, you: this.you.at, dog: this.dog,
      safe: () => !game.s.specks || inCamp(this.you.x, this.you.z) || hypot(this.you.x - COACH.x, this.you.z - COACH.z) < 3.5, on: this.gangEvents(),
    });
    this.pointer = new Pointer(valley.scene);
    this.nugget = new THREE.Mesh(merge([[0, 0, 0, 0.5], [0.42, 0.1, 0.1, 0.34], [-0.4, 0.08, -0.05, 0.36], [0.1, 0.3, -0.12, 0.33], [-0.12, -0.16, 0.26, 0.32], [0.62, -0.08, -0.1, 0.2]].map(([x, y, z, r], i) => part(ball(r, 8), ['#ffc93c', '#ffb82a', '#ffd95c'][i % 3], [x, y, z], [i, i, 0], [1, 0.8, 0.9]))), toon);
    this.nugget.visible = false;
    this.nugget.scale.setScalar(1.3);
    valley.scene.add(this.nugget);
    game.on('goal', (g) => { play('cheer'); if (g.on !== 'nugget') fx.pop(`✓ ${g.text}`, this.you.x, this.you.at.y + 2.6, this.you.z, true); })
      .on('chapterDone', () => { this.turnAt = this.clock + 3; })
      .on('starving', () => { this.moaned = this.clock + 3.5; play('no'); banner('You’re starving!', 'Eat within a minute, or you’ll pass out'); })
      .on('over', () => { this.faintAt = this.clock; this.panning = null; this.hunt.stop(); this.gang.stop(); play('robbed'); redraw(); })
      .on('escortBack', (pence) => { play('coin'); bump('cash'); banner('The escort got through', `Your gold sold for ${money(pence)} in Melbourne`); });
    this.mounds = [0, 1].map(() => { const m = new THREE.Mesh(MOUND, toon); valley.scene.add(m); return m; });
    this.dress();
    this.enterYear();
  }
  get look() { return Object.values(this.game.s.wearing).reduce((o, id) => ({ ...o, ...WARES[id].look }), YOU); }
  dress() { // put on whatever you have bought
    const { you, valley } = this, old = you.person;
    you.person = this.person(this.look, you.x, you.z, you.face);
    you.person.stand.position.copy(you.at);
    you.at = you.person.stand.position;
    this.hunt.w.you = this.gang.w.you = you.at;
    valley.scene.remove(old.stand, old.shadow);
    old.skin.geometry.dispose();
    this.dog.bandana.visible = this.game.owns('bandana');
  }
  get hidden() { return !this.you.air && this.valley.land.depth(this.you.x, this.you.z) > HIDE && !!this.idle && !this.panning; }
  get danger() { return this.game.s.starving !== null || (this.hunt.active && !this.game.s.licence) || this.gang.chasing; }
  get chased() { return (this.hunt.chasing && !this.game.s.licence) || this.gang.chasing; }
  get message() { // overrides the usual hint
    if (this.under) return this.mine.shaft.low ? 'Quick! Back to the rope' : this.game.s.energy <= 0 ? 'Too hungry to dig. Go back up and eat' : 'Hold dig to break the ground. Speckled gravel holds gold';
    if (this.game.s.starving !== null && !this.chased) return this.game.s.pence >= FOODS.damper.price ? 'You’re starving! Buy food at the camp' : 'You’re starving! Sell or wash any gold you have, then eat';
    if (this.gang.chasing) return 'Bushrangers! Swerve, or jump and dig to slam them';
    if (this.race.on) return this.race.state === 'ready' ? 'Get ready…' : this.race.mine === 3 ? 'Now back to the start!' : 'Run to the red flag!';
    if (!this.hunt.active && this.sheep.out) return 'Get behind the sheep and chase it to the camp';
    if (!this.hunt.active) return this.rush && this.game.s.load < this.game.full ? 'A new rush! Dig there for double gold' : null;
    if (this.game.s.licence) return 'Licence hunt! You have your paper, so you’re safe';
    return this.hidden ? 'Stay down until the trooper rides off' : 'No licence! Run, or jump into a deep hole and stay still';
  }

  // ---- The years
  enterYear() {
    const { game, valley } = this, { year } = game;
    this.race.stop();
    this.weather.reset();
    this.used = new Set(); // remarks people have made this year
    this.hunt.stop();
    this.gang.stop();
    this.gang.robbed = this.hunt.catches = 0; // each capture makes the next chase easier
    Object.assign(this, { panning: null, talk: null, caught: false, faintAt: null, turnAt: Infinity, robAt: 0, huntAt: year === 1854 ? this.clock + 25 : Infinity });
    this.nugget.visible = false;
    valley.show(game.chapter.valley);
    valley.add({ garden: year >= 1852, escort: year >= 1852, coach: year >= 1853 });
    valley.home(game.s.home);
    this.sheep.show(false);
    this.team = 0;
    this.staff = this.cast.filter((w) => here(w, year));
    for (const w of this.staff) { w.at = CAST.find((c) => c.id === w.id).at; w.body.root.rotation.y = w.at[2]; } // back where they belong
    for (const w of this.cast) w.body.stand.visible = w.body.shadow.visible = false;
    for (const w of this.staff) {
      const [x, z, face] = w.at;
      if (w.look.action === 'dig') valley.land.dig(x + sin(face) * 1.1, z + cos(face) * 1.1, 1.1, 0.7);
      w.body.stand.visible = w.body.shadow.visible = true;
      w.body.stand.position.y = valley.height(x, z);
      w.body.shadow.position.set(x, valley.height(x, z) + 0.04, z);
      valley.solid.push({ x, z, r: 0.45 });
    }
    this.spots.reset(year === 1851 ? { x: 5.6, z: -2.4 } : null);
    this.day = 0.1;
    this.rush = null;
    this.rushAt = this.clock + between(45, 70);
    this.birds.settle();
    this.dog.trail = null;
    this.stayed = false;
    this.buried = game.buried.map((find) => ({ find, ...(this.spots.somewhere() ?? { x: 6, z: 15 }) }));
    this.mounds.forEach((m, i) => { const b = this.buried[i]; m.visible = !!b; if (b) m.position.set(b.x, valley.height(b.x, b.z), b.z); });
    this.roos.show(max(0, 5 - floor((year - 1851) * 1.3)));
    this.you.put(0, 3, PI);
    this.you.strong = game.s.steel;
    Object.assign(this.dog, { x: 1.6, z: 3.6, spot: null });
    this.view.jumpTo(this.you);
  }
  yearCard(button = 'Start') {
    const { year, title, real } = this.game.chapter;
    this.cards.show({ kind: 'year', year, title: real.headline, text: real.text, source: real.source, buttons: [[`${button} “${title}”`]] });
  }
  turnYear() { // when this year's goals are done and nothing is chasing you
    this.turnAt = Infinity;
    const { game } = this, next = CHAPTERS[game.s.chapter + 1]?.year, won = game.stars.filter((x) => x.won).length;
    play('cheer');
    this.cards.show({
      kind: 'result', title: `${game.year}: ${['', 'you made it', 'a good year', 'a golden year!'][won]}`, text: `You’ve found ${ounces(game.s.found)} of gold so far. This year you dug ${game.s.dug} shovelfuls.`, list: starList(game.stars),
      buttons: [[next ? `On to ${next}` : 'Finish the story', () => this.goOn()], ['Stay a while', () => { this.stayed = true; this.redraw(); }]],
    });
  }
  goOn() {
    this.stayed = false;
    this.redraw();
    if (this.game.advance()) { this.enterYear(); play('cheer'); return this.yearCard('Start'); }
    const { s } = this.game;
    this.cards.show({
      kind: 'year', year: 1858, title: 'You lived through the gold rush', text: `You found ${ounces(s.found)} of gold of your own between 1851 and 1858.`, more: QUESTIONS.slice(0, 2).join(' '),
      list: starList([{ text: `${Object.values(s.stars).reduce((a, b) => a + b, 0) + this.game.stars.filter((x) => x.won).length} of ${CHAPTERS.length * 3} stars`, won: true }, { text: `${s.finds.length} of ${FINDS.length} buried finds`, won: s.finds.length === FINDS.length }]),
      buttons: [['Read your story', () => this.story()], ['Keep digging']],
    });
  }
  gameOver() {
    const { game } = this, { year, s } = game;
    this.faintAt = null;
    const again = (what) => () => { game[what](); this.dress(); this.enterYear(); this.yearCard(); };
    this.cards.show({
      kind: 'over', title: 'You passed out from hunger', text: `Your digging ends in ${year}. You found ${ounces(s.found)} of gold, but you couldn’t keep yourself fed.`, more: DIET.text, source: DIET.source,
      buttons: [[`Try ${year} again`, again('retry')], ...(year > 1851 ? [['Start again from 1851', again('restart')]] : [])],
    });
  }
  story() {
    const { s } = this.game;
    this.cards.show({
      kind: 'long', title: 'Your journal', buttons: [['Back to the game']],
      list: [shelf(s.finds, (f) => { this.cards.press(0); this.showFind(f, 'Back', () => this.story()); }), storyList(s.chapter, s.diary), copyStory(s)],
    });
  }
  showFind(f, label, then) { this.cards.show({ kind: 'find', art: f.art, title: f.name, text: f.text, source: f.source, buttons: [[label, then]] }); }
  unearth(b) {
    this.buried.splice(this.buried.indexOf(b), 1);
    this.mounds.forEach((m) => { if (m.position.x === b.x && m.position.z === b.z) m.visible = false; });
    this.dog.trail = null;
    this.game.found(b.find.id);
    play('cheer');
    this.fx.burst(36, b.x, this.valley.height(b.x, b.z) + 0.4, b.z, GOLD, { up: 6, out: 2.4, size: 0.1, life: 1.2 });
    this.showFind(b.find, 'Put it in your journal');
  }

  // ---- Digging
  slam(x, z) { // a jumping dig: two shovelfuls at once
    const { fx, you, roos } = this, y = you.at.y;
    play('slam');
    fx.burst(26, you.x, y + 0.1, you.z, DUST, { up: 2.4, out: 5.5, size: 0.14, life: 0.55, g: 6 });
    this.strike(x, z);
    if (this.game.s.load < this.game.full) this.strike(x, z);
    this.view.shake = 0.24;
    roos.startle(you);
    this.gang.slammed(you.x, you.z);
  }
  strike(x, z) {
    const { game, valley: { land }, fx, spots, you } = this, { steel } = game.s, y = you.at.y;
    const final = game.year === 1858 && hypot(x - HILL.x, z - HILL.z) < 2.4;
    if (hypot(x - HOME.x, z - HOME.z) < 3.5) { play('no'); return fx.pop('Not your own camp!', x, y + 1.2, z); }
    if (byCreek(x, z, 3) || inCamp(x, z) || hypot(x, z) > 25 || hypot(x - COACH.x, z - COACH.z) < 3.2 || (game.year === 1854 && hypot(x - HILL.x, z - HILL.z) < 3.5)) {
      play('no');
      return fx.pop(inCamp(x, z) ? 'Not in the camp!' : 'Can’t dig here', x, y + 1.2, z);
    }
    const was = land.depth(x, z), gold = spots.at(x, z);
    if (was > ROCK) {
      play('clink');
      this.view.shake = 0.1;
      if (gold) spots.move(gold);
      this.dog.spot = null;
      return fx.pop(gold ? 'This hole’s worked out' : 'Solid rock', x, y + 1, z);
    }
    if (gold && game.s.load >= game.full) { play('no'); return fx.pop('Bucket full', x, y + 1.2, z); } // don't waste good dirt
    if (!game.work()) return; // hitting rock costs nothing, so a worked-out hole can't starve you
    land.dig(x, z, steel ? 1.5 : 1.15, steel ? 0.62 : 0.38);
    const top = land.height(x, z), deep = land.depth(x, z);
    play(was > 1 ? 'clink' : 'dig');
    this.view.shake = 0.09;
    fx.burst(steel ? 20 : 13, x, top + 0.2, z, was > 1 ? ['#c9bfa9', '#a79c88'] : was > 0.45 ? ['#d79b45', '#c08436'] : ['#8a5230', '#6b3d22'], { up: 5, out: 2.4, size: 0.15 });
    if (deep > ROCK && was <= ROCK) {
      if (final && game.wants('nugget')) return this.findNugget(x, z);
      game.track('bedrock', 1, `${Math.round(x / 3)},${Math.round(z / 3)}`);
    }
    const b = this.buried.find((q) => hypot(q.x - x, q.z - z) < 1.7);
    if (b && deep > 0.45) return this.unearth(b);
    if (game.s.load >= game.full) return fx.pop('Bucket full', x, top + 1.3, z);
    let n = 0, big = false;
    if (gold && was > 0.3) { // gold lies in the clay and gravel, not the topsoil
      big = was > 1.2 && steel && random() < 0.06; // a rare nugget, deep down
      n = big ? 25 + floor(random() * 30) : min(gold.left, (was > 1 ? 3 + floor(random() * 4) : 1 + floor(random() * 2)) * (gold.rich ? 2 : 1));
      gold.left -= n;
      fx.burst(big ? 40 : 8, x, top + 0.2, z, GOLD, { up: 5.5, out: 1.2, size: 0.08, life: 1.1 });
      play(big ? 'cheer' : 'speck', game.s.load);
      fx.pop(big ? 'A nugget!' : 'Something’s glinting!', x, top + 1.3, z, big);
      if (gold.left <= 0) { spots.move(gold); this.dog.spot = null; }
    }
    game.dig(n);
    bump('bucket');
  }
  findNugget(x, z) {
    this.nugget.position.set(x, this.valley.height(x, z), z);
    this.nugget.visible = true;
    this.rise = 0;
    this.fx.burst(90, x, this.valley.height(x, z) + 0.6, z, GOLD, { up: 8, out: 3.5, size: 0.12, life: 1.6 });
    this.game.track('nugget');
    setTimeout(() => banner('The Welcome Nugget!', '2,217 ounces, shared by 22 miners'), 2600); // let the nugget have its moment first
    this.turnAt = this.clock + 7.5;
  }

  // ---- Panning
  startPan() {
    const { you } = this, side = you.z > creekAt(you.x) ? 1 : -1;
    you.at.z = creekAt(you.x) + side * 2.55;
    you.face = side > 0 ? PI : 0;
    this.panning = { n: 0, t: 0, wait: 0, zone: 0.5, good: 0, bad: 0 };
    this.redraw();
  }
  // Swirl when the marker is over the gold band to wash faster. A mistimed swirl still washes a little.
  get marker() { return 0.5 + sin(this.panning.t * (this.game.s.cradle ? 3.4 : 2.7)) * 0.5; }
  swirl() {
    const pan = this.panning, { you, fx, game } = this;
    if (!pan || pan.wait > 0) return;
    const good = Math.abs(this.marker - pan.zone) < ZONE;
    pan.n += good ? 3 : 1;
    pan.wait = good ? 0.2 : 0.6;
    good ? pan.good++ : pan.bad++;
    pan.zone = between(0.14, 0.86);
    play('splash');
    if (good) play('speck', pan.good);
    const [x, z] = you.front(0.75), y = you.at.y;
    fx.burst(7, x, y + 0.55, z, WET, { up: 2.6, out: 1.5, size: 0.07, life: 0.5 });
    if (good && pan.n < game.swirls) fx.pop(['Good!', 'Great!', 'Perfect!'][min(2, pan.good - 1)], x, y + 1.3, z);
    if (pan.n >= game.swirls) {
      this.panning = null;
      const n = game.wash(pan.bad ? 0 : 2);
      if (n) {
        fx.burst(12 + n * 2, x, y + 0.7, z, GOLD, { up: 5, out: 1.6, size: 0.09, life: 1.2, g: 9 });
        for (let i = 0; i < min(n, 7); i++) setTimeout(() => play('speck', i), i * 80);
        fx.pop(pan.bad ? `${ounces(n)} of gold!` : `Perfect! ${ounces(n)}`, x, y + 1.5, z, true);
        bump('gold');
      } else { play('no'); fx.pop('Only mud this time', x, y + 1.4, z); }
    }
    this.redraw();
  }

  // ---- People
  say(body, text) { this.talk = { body, text, until: this.clock + 4.5 }; }
  // What the action key does where you are standing: [label, action], or null.
  offer() {
    if (this.race.on) return null;
    if (this.under) return this.mine.atRope(this.you) && this.mine.t > 1.5 ? ['Ride the rope up', () => this.ascend(false)] : null;
    if (this.panning || this.faintAt !== null) return null;
    const { you, game } = this;
    if (game.wants('choice') && hypot(you.x - HILL.x, you.z - HILL.z) < 4) return ['Join the meeting', () => this.meeting()];
    const who = this.staff.filter((w) => w.reach && hypot(w.at[0] - you.x, w.at[1] - you.z) < w.reach).sort((a, b) => hypot(a.at[0] - you.x, a.at[1] - you.z) - hypot(b.at[0] - you.x, b.at[1] - you.z))[0];
    if (who) return this.business(who) ?? ['Talk', () => this.chat(who)];
    if (!this.danger && hypot(you.x - HOME.x, you.z - HOME.z) < 3.5) return ['Your camp', () => this.camp()];
    if (byCreek(you.x, you.z, 3.4) && game.s.load) return [game.s.cradle ? 'Wash with your cradle' : 'Wash your dirt', () => this.startPan()];
    if (this.still > 1 && this.clock > (this.patted ?? 0) && !this.danger && hypot(this.dog.x - you.x, this.dog.z - you.z) < 2.6) return ['Pat your dog', () => this.pat()];
    return null;
  }
  camp() { // rest, or build something better
    const { game, valley, you } = this, { s, nextHome: next } = game, late = this.day > EVENING && this.day < 0.99;
    const why = s.starving !== null ? 'You’re too hungry to sleep' : late ? `Wake up with more energy` : 'Come back when the sun is low';
    this.cards.show({
      kind: 'menu', title: HOMES[s.home].name, text: `This is your own camp. You have ${money(s.pence)}.`,
      buttons: [
        ['Rest until morning', () => {
          if (!game.rest()) return;
          this.day = 0.02;
          play('phew');
          bump('energy');
          banner('A new morning', 'You feel rested');
        }, { note: why, off: !late || s.starving !== null }],
        ...(next ? [[`${next.name}, ${money(next.price)}`, () => {
          if (!game.build()) return play('no');
          valley.home(s.home);
          play('cheer');
          bump('cash');
          this.fx.burst(40, HOME.x, valley.height(HOME.x, HOME.z) + 1.2, HOME.z, GOLD, { up: 6, out: 4, size: 0.1 });
          const a = atan2(you.x - HOME.x, you.z - HOME.z); // step back from the new walls
          you.at.x = HOME.x + sin(a) * 2.9;
          you.at.z = HOME.z + cos(a) * 2.9;
          banner(`Your ${next.name.toLowerCase()}!`, 'Your camp is getting better');
        }, { note: next.note, off: s.pence < next.price }]] : []),
        ['Not now'],
      ],
    });
  }
  recruit(who) { // off they go to the claim, to wait for you there
    this.say(who.body, 'Count me in! See you at the red flag.');
    play('cheer');
    this.game.track('help', 1, who.id);
    const n = this.team++, a = [2.3, -2.3, 3.6][n] ?? 0, x = HILL.x + sin(a) * 3.4, z = HILL.z + cos(a) * 3.4;
    setTimeout(() => {
      if (this.game.year !== 1858) return;
      this.fx.burst(14, who.at[0], this.valley.height(who.at[0], who.at[1]) + 0.5, who.at[1], DUST, { up: 2.5, out: 1.5, size: 0.14, life: 0.7 });
      who.at = [x, z, atan2(HILL.x - x, HILL.z - z)];
      who.body.root.rotation.y = who.at[2];
      who.body.stand.position.set(x, this.valley.height(x, z), z);
      who.body.shadow.position.set(x, this.valley.height(x, z) + 0.04, z);
    }, 2200);
  }
  pat() {
    const { dog, you, fx } = this;
    this.patted = this.clock + 25;
    dog.happy = 1.8;
    you.face = atan2(dog.x - you.x, dog.z - you.z);
    play('bark');
    const b = this.buried.sort((p, q) => hypot(p.x - you.x, p.z - you.z) - hypot(q.x - you.x, q.z - you.z))[0];
    if (b) { dog.trail = b; setTimeout(() => fx.pop('Sniff, sniff!', dog.x, dog.valley.height(dog.x, dog.z) + 1.4, dog.z), 1900); }
    for (let i = 0; i < 3; i++) setTimeout(() => fx.pop('♥', dog.x + between(-0.4, 0.4), dog.valley.height(dog.x, dog.z) + 1.3, dog.z), i * 280);
  }
  chat(who) {
    this.say(who.body, who.says[this.game.year]);
    this.game.track('story', 1, who.id);
  }
  buy(who, ok, thanks, tooDear) {
    if (!ok) { play('no'); return this.say(who.body, tooDear); }
    play('cheer');
    bump('cash');
    this.fx.burst(30, this.you.x, this.you.at.y + 1.4, this.you.z, GOLD, { up: 6, out: 3, size: 0.09 });
    this.say(who.body, thanks);
    this.you.strong = this.game.s.steel;
  }
  sold(who, pence, words) {
    play('coin');
    bump('cash');
    this.say(who.body, words);
    return pence;
  }
  business(who) {
    const { game } = this, { s, year } = game;
    if (game.hungry && s.specks && who.id === 'keeper') return this.trade(who);
    if (game.hungry && who.sells) return this.food(who);
    if (who.signs && game.wants('sign') && !game.seen('sign', who.id)) return ['Ask for a signature', () => { this.say(who.body, who.says[1853]); play('speck', 2); game.track('sign', 1, who.id); }];
    if (who.digs && game.wants('help') && !game.seen('help', who.id)) return ['Ask them to join you', () => this.recruit(who)];
    const paying = who.id === 'officer' && !s.right && s.pence >= RIGHT;
    if (year === 1855 && !paying && game.wants('story') && !game.seen('story', who.id) && !(who.id === 'keeper' && s.specks)) return ['Hear their story', () => this.chat(who)];
    if (who.id === 'keeper' && !s.specks) return this.food(who);
    if (who.sells && who.id !== 'keeper' && s.energy < s.health - 15) return this.food(who);
    switch (who.id) {
      case 'annie':
        return this.danger ? null : ['Race Annie', () => this.race.start()];
      case 'winder':
        return this.clock > (this.shaftAt ?? 0) && s.starving === null && !this.danger ? ['Go down the shaft', () => this.descend()] : null;
      case 'keeper':
        return this.trade(who);
      case 'smith':
        if (!s.steel) return [`New steel, ${money(STEEL)}`, () => this.buy(who, game.buySteel(), 'There! She’ll cut through clay like butter.', `New steel is ${money(STEEL)}. Come back when you’ve sold some gold.`)];
        if (!s.cradle && year >= 1852) return [`Cradle, ${money(CRADLE)}`, () => this.buy(who, game.buyCradle(), 'Rock it like a baby and the gold stays behind.', `A cradle is ${money(CRADLE)}. It washes twice as much dirt.`)];
        return null;
      case 'officer':
        if (year === 1854 && !s.licence) return [`Licence, ${money(LICENCE)}`, () => {
          const ok = game.buyLicence();
          this.buy(who, ok, 'Keep it on you. A trooper may ask for it.', 'One pound for one month. No licence, no digging!');
          if (ok) this.cards.show({ kind: 'paper', title: 'Your gold licence', text: 'It costs £1 for one month. You pay the same whether you find gold or not, and you still can’t vote.', buttons: [['Keep it safe']] });
        }];
        if (year >= 1855 && !s.right) return [`Miner’s right, ${money(RIGHT)}`, () => {
          const ok = game.buyRight();
          this.buy(who, ok, 'That’s good for a whole year.', 'It’s one pound for the whole year. Come back when you have it.');
          if (ok) this.cards.show({ kind: 'paper', title: 'Your miner’s right', text: 'It costs £1 for a whole year, not a month. You may dig for gold, and now you have a vote.', buttons: [['Keep it safe']] });
        }];
        return null;
      case 'guard':
        if (!s.specks || s.sent) return null;
        return [`Send gold, fee ${money(game.fee)}`, () => {
          const got = game.sendEscort();
          if (!got) { play('no'); return this.say(who.body, 'The fee would eat all of that. Bring me more.'); }
          this.sold(who, got, `Locked in the strongbox. You’ll get ${money(got)} when we’re back.`);
        }];
      case 'buyer':
        return s.specks ? ['Sell at the Melbourne price', () => { if (this.gang.active) this.gang.flee(); const got = game.sellCity(); this.sold(who, got, `You made it! ${money(got)}, the full Melbourne price.`); }] : null;
      default: return null;
    }
  }
  trade(who) {
    const { game } = this;
const sell = (said) => { const got = game.sellStore(said); this.sold(who, got, `That’s ${ounces(said)}. Here’s ${money(got)} for it.`); };
    const fact = (title, text) => this.cards.show({ title, text, more: SCALES.text, source: SCALES.source, buttons: [['Carry on']] });
    return ['Sell your gold', () => {
      const n = game.s.specks, said = game.weigh();
      if (said === null) return sell(n);
      this.cards.show({
        kind: 'find', art: SCALES.art, title: `“I make that ${ounces(said)}”`, text: 'The storekeeper has weighed your gold. Does that match your purse at the top of the screen?',
        buttons: [['Sell it', () => { sell(said); if (said < n) fact('The scales were wrong!', `You had ${ounces(n)}, but you were paid for ${ounces(said)}. Next time, check.`); }],
          ['Check the scales', () => {
            const caught = game.checkScales(said);
            sell(n);
            play(caught ? 'cheer' : 'no');
            if (caught) fact('Well spotted!', `The scales were wrong. You are paid for all ${ounces(n)}, and get ${money(SCALES.sorry)} to say sorry.`);
            else this.say(who.body, `Fair and square! That’s ${money(SCALES.bother)} for my trouble.`);
          }]],
      });
    }];
  }
  // Buy a meal: straight away if they sell one thing, or from a list.
  food(who) {
    const { game } = this, list = who.sells.filter((id) => FOODS[id].from <= game.year);
    if (!list.length) return null;
    const eat = (id) => () => {
      if (!game.eat(id)) { play('no'); return this.say(who.body, `That’s ${money(FOODS[id].price)}. Come back when you have it.`); }
      play('eat');
      bump('energy');
      this.say(who.body, FOODS[id].health > 0 ? 'That’ll do you good.' : game.s.health < 70 ? 'You look poorly. You need fresh food, not more mutton.' : 'There you are. Eat up.');
    };
    if (who.id !== 'keeper') return [`${FOODS[list[0]].name}, ${money(FOODS[list[0]].price)}`, eat(list[0])];
    return ['Buy food and clothes', () => this.cards.show({
      kind: 'menu', title: 'General store', text: `“${who.says[game.year]}” You have ${money(game.s.pence)}.`,
      buttons: [...list.map((id) => { const f = FOODS[id]; return [`${f.name}, ${money(f.price)}`, eat(id), { note: f.note, off: game.s.pence < f.price }]; }), ['Clothes and boots', () => this.wares(who)], ['Not now']],
    })];
  }
  wares(who) {
    const { game } = this, { wearing } = game.s;
    const pick = (id) => () => {
      if (!game.wear(id)) return play('no');
      play('coin');
      bump('cash');
      this.dress();
      this.fx.burst(24, this.you.x, this.you.at.y + 1.2, this.you.z, GOLD, { up: 5, out: 2.4, size: 0.08 });
      this.say(who.body, id === 'top' ? 'Well, look at you!' : id === 'bandana' ? 'Your dog looks very fine.' : 'That suits you.');
    };
    this.cards.show({
      kind: 'menu wares', title: 'Clothes and boots', text: `You have ${money(game.s.pence)}.`,
      buttons: [...Object.entries(WARES).map(([id, w]) => {
        const on = wearing[w.slot] === id, own = game.owns(id);
        return [`${w.name}${own ? '' : `, ${money(w.price).replaceAll(' ', '\u00a0')}`}`, pick(id), { note: on ? 'Wearing it' : own ? 'Yours. Put it on' : w.note, off: on || (!own && game.s.pence < w.price) }];
      }), ['Not now']],
    });
  }
  meeting() {
    const pick = (option) => () => {
      this.cards.show({ title: 'The Eureka Stockade', text: EUREKA.after[option], more: EUREKA.real, source: EUREKA.source, buttons: [['Carry on', () => this.game.choose(option)]] });
    };
    this.cards.show({ title: EUREKA.title, text: EUREKA.text, buttons: Object.entries(EUREKA.options).map(([k, label]) => [label, pick(k)]) });
  }

  // ---- A new rush: word spreads of a rich spot, and for a short while it pays double
  rushes(dt) {
    const { game, spots, you, sheep } = this, { rush } = this;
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
      this.rushAt = this.clock + between(80, 120);
      if (rush.left <= 0) this.fx.pop('The rush is over', you.x, you.at.y + 2.4, you.z);
      return this.redraw();
    }
    if (this.clock < this.rushAt || game.year === 1858 || this.danger || this.panning || this.hunt.active) return;
    if (game.year === 1851 || (this.lastSheep = !this.lastSheep)) {
      const at = spots.somewhere(you);
      if (!at) return;
      Object.assign(sheep, at, { left: 75, near: false });
      sheep.show(true);
      play('baa');
      banner('A runaway sheep!', 'Chase it back to the camp for a reward');
      return this.redraw();
    }
    const spot = spots.spots.filter((g) => g.left > 0 && hypot(g.x - you.x, g.z - you.z) > 7)[0];
    if (!spot) return;
    Object.assign(spot, { left: 40, rich: true });
    this.rush = { spot, left: 50 };
    this.dog.spot = spot;
    play('spot');
    banner('A new rush!', 'Someone’s struck gold! Follow the arrow');
    this.redraw();
  }

  // ---- Down the shaft
  descend() {
    const { you, fx } = this;
    this.mine ??= new Mine();
    this.back = [you.x, you.z, you.face];
    this.talk = null;
    this.mine.enter(you);
    this.mine.scene.add(fx.mesh);
    fx.height = () => 0;
    this.under = true;
    this.warned = false;
    play('land');
    banner('Down you go!', 'Dig out the gold, then get back to the rope');
    document.getElementById('game').classList.add('under');
    this.redraw();
  }
  dark(dt, input) { // every moment underground
    const { mine, you, game, fx, view } = this, { shaft } = mine;
    you.strength = game.strength;
    view.shake = max(0, view.shake - dt * 0.6);
    mine.move(dt, you, { steer: input.steer, dig: input.dig && game.s.energy > 0 }, ({ what, gold }, x, z) => {
      if (what === 'open') return;
      const near = [(x + you.x * 2) / 3, 0.9, (z + you.z * 2) / 3];
      if (what === 'rock') { play('clink'); view.shake = 0.1; return fx.pop('Solid rock', x, 1.9, z); }
      game.tire(1.2);
      play(what === 'clay' ? 'dig' : what === 'wet' ? 'splash' : 'clink');
      view.shake = 0.08;
      fx.burst(12, ...near, what === 'wet' ? WET : what === 'clay' ? ['#a8693c', '#8f5631'] : ['#c9bfa9', '#8f8472'], { up: 4, out: 2.2, size: 0.15 });
      if (what === 'wet') fx.pop('Water! The candle sputters', x, 1.9, z);
      if (!gold) return;
      fx.burst(min(40, gold * 3), x, 0.8, z, GOLD, { up: 5.5, out: 1.8, size: 0.1, life: 1.1 });
      play(what === 'nugget' ? 'cheer' : 'speck', shaft.specks);
      fx.pop(what === 'nugget' ? 'A nugget!' : `+${ounces(gold)}`, x, 1.9, z, what === 'nugget');
    });
    if (shaft.low && !this.warned) { this.warned = true; play('alarm'); banner('The air is going bad!', 'Get back to the rope'); }
    fx.move(dt);
    game.tick(dt);
    const out = shaft.burn(dt);
    if (this.under && (out || this.faintAt !== null)) this.ascend(!mine.atRope(you));
  }
  ascend(late) {
    const { mine, you, game, fx, valley, view } = this, all = mine.shaft.specks, kept = late ? floor(all / 2) : all;
    this.under = false;
    this.shaftAt = this.clock + REST;
    document.getElementById('game').classList.remove('under');
    valley.scene.add(you.person.stand, fx.mesh);
    fx.height = (x, z) => valley.height(x, z);
    you.put(...this.back);
    view.jumpTo(you);
    if (this.huntAt < this.clock + 12) this.huntAt = this.clock + 12;
    this.redraw();
    if (this.faintAt !== null) return;
    const mineShare = game.share(kept), first = !this.told;
    this.told = true;
    play(kept ? 'cheer' : 'phew');
    bump('gold');
    const title = late ? 'The candle went out!' : kept ? 'Up you come!' : 'Nothing this time';
    const text = late ? `Your mate hauls you up in the dark, and you drop half the gold. You share the ${ounces(kept)} that’s left, so you get ${ounces(mineShare)}.`
      : kept ? `You brought up ${ounces(kept)}. You and your mate share it, so you get ${ounces(mineShare)}.` : 'You came up with an empty bucket. Look for the speckled gravel next time.';
    this.cards.show({ title, text, ...(first ? { more: FACT.text, sources: FACT.sources } : {}), buttons: [['Carry on']] });
  }

  // ---- Trouble
  huntEvents() {
    const shout = (text) => { if (!this.game.s.licence) this.fx.pop(text, this.hunt.x, this.valley.height(this.hunt.x, this.hunt.z) + 3.2, this.hunt.z); };
    return {
      warn: () => { play('alarm'); banner('Joe! Joe!', this.game.s.licence ? 'Troopers are coming to check licences' : 'That’s the diggers’ warning: troopers are coming!'); this.redraw(); },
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
        this.huntAt = this.clock + between(60, 90) + 15 * min(3, this.hunt.catches);
        this.redraw();
      },
    };
  }
  gangEvents() {
    return {
      spring: () => { play('alarm'); banner('Bail up!', 'Bushrangers want your gold'); this.redraw(); },
      scared: (m, slam) => { play(slam ? 'cheer' : 'bark'); this.fx.pop(slam ? 'Crikey!' : 'Call off that dog!', m.x, this.valley.height(m.x, m.z) + 2.3, m.z); this.redraw(); },
      caught: () => {
        const n = this.game.robbed();
        this.robAt = this.clock + 40;
        play('robbed');
        this.fx.burst(24, this.you.x, this.you.at.y + 1, this.you.z, GOLD, { up: 5, out: 3, size: 0.09 });
        this.cards.show({ title: 'Robbed!', text: `The bushrangers take your ${ounces(n)} of gold. Dig some more, then try again or send it with the escort.`, buttons: [['Dig up some more']] });
      },
      end: () => { this.robAt = this.clock + 60; play('phew'); if (this.game.s.specks) this.fx.pop('They’ve run off!', this.you.x, this.you.at.y + 2.2, this.you.z, true); this.redraw(); },
    };
  }
  watchRoad() {
    const { you, game } = this, far = hypot(you.x - COACH.x, you.z - COACH.z);
    if (game.year < 1853 || game.year > 1854 || game.s.specks < LOADED || this.panning || this.gang.active || this.hunt.active || this.clock < this.robAt) return;
    if (far > 9 && far < 17 && !inCamp(you.x, you.z) && onRoad(you.x, you.z, 5)) this.gang.spring(atan2(COACH.x - you.x, COACH.z - you.z));
  }

  // Where the golden arrow points: [x, z], or null when there is nowhere particular to go.
  get target() {
    if (this.race.on) return this.race.target;
    const { game, you } = this, to = this.panning || this.gang.chasing || (this.hunt.active && !game.s.licence) ? null : game.next[1];
    if (this.rush && !this.panning && !this.danger && game.s.load < game.full) return [this.rush.spot.x, this.rush.spot.z];
    if (this.sheep.out && !this.panning && !this.danger) return this.sheep.near ? [-6, 0.5] : [this.sheep.x, this.sheep.z];
    if (!to) return null;
    if (to === 'creek') return [you.x, creekAt(you.x) + (you.z > creekAt(you.x) ? 2.6 : -2.6)];
    if (to === 'hill') return [HILL.x, HILL.z];
    const asked = { signer: 'sign', teller: 'story', helper: 'help' }[to];
    const who = this.staff.filter((w) => (asked ? w.reach && (asked === 'story' || (asked === 'help' ? w.digs : w.signs)) && !game.seen(asked, w.id) : w.id === to));
    const near = who.sort((a, b) => hypot(a.at[0] - you.x, a.at[1] - you.z) - hypot(b.at[0] - you.x, b.at[1] - you.z))[0];
    return near ? near.at : null;
  }

  // People turn to look at you, and sometimes call out.
  notice() {
    const { you, game } = this;
    for (const w of this.staff) {
      if (!w.reach || ['dig', 'hammer'].includes(w.look.action) || (this.race.on && w.id === 'annie')) continue;
      const close = hypot(w.at[0] - you.x, w.at[1] - you.z) < 4.5, want = close ? atan2(you.x - w.at[0], you.z - w.at[1]) : w.at[2], r = w.body.root.rotation;
      r.y += atan2(sin(want - r.y), cos(want - r.y)) * 0.09;
    }
    if (this.talk || this.danger && game.s.starving === null || this.panning || this.race.on || this.clock < (this.quiet ?? 6)) return;
    const near = this.staff.find((w) => w.reach && hypot(w.at[0] - you.x, w.at[1] - you.z) < 3.8);
    const line = near && remarks(game, { wet: this.weather.wet, dusk: this.day > 0.74 && this.day < 0.9 }, this.used)[0];
    if (!line) return;
    this.used.add(line);
    this.quiet = this.clock + 14;
    this.say(near.body, line);
  }

  // ---- Every moment
  tick(dt, input) {
    this.clock += dt;
    if (this.under) return this.dark(dt, input);
    const { you, game, dog, view } = this, was = this.hidden, steer = input.steer;
    this.idle = input.idle;
    const fainted = this.faintAt !== null;
    if (fainted && this.clock > this.faintAt + 2.4) return this.gameOver();
    this.still = input.idle && !you.air ? (this.still ?? 0) + dt : 0;
    if (this.panning) { this.panning.t += dt; this.panning.wait -= dt; }
    you.pace = game.pace;
    you.strength = game.strength * (this.weather.wet ? SOFT : 1);
    if (input.dig && !fainted && game.s.energy <= 0 && this.clock > (this.moaned ?? 0)) { this.moaned = this.clock + 1.5; play('no'); this.fx.pop('Too hungry to dig!', you.x, you.at.y + 2.2, you.z); }
    you.move(dt, { steer, camera: view.yaw, dig: input.dig && game.s.energy > 0, calm: !this.chased, still: !!this.panning || fainted || this.race.state === 'ready' || dog.happy > 0.4, aim: input.dig && this.spots.at(...you.front()) });
    view.follow(dt, steer, you.moving);
    dog.move(dt, you, you.face, this.spots, { foe: this.gang.closest, seek: !this.panning && !this.gang.chasing && game.s.load < game.full && game.s.specks < 5 && game.year !== 1858 });
    this.roos.move(dt, you);
    this.birds.move(dt, you);
    this.sheep.move(dt, you);
    if (!this.race.on) this.rushes(dt);
    this.race.tick(dt);
    this.weather.tick(dt);
    this.notice();
    if ((this.twinkle = (this.twinkle ?? 0) - dt) < 0) { // something buried glints when you are near
      this.twinkle = 0.45;
      for (const b of this.buried) if (hypot(b.x - you.x, b.z - you.z) < 11) this.fx.burst(1, b.x + between(-0.3, 0.3), this.valley.height(b.x, b.z) + 0.35, b.z + between(-0.3, 0.3), GOLD, { up: 1.7, out: 0.2, size: 0.1, life: 0.9, g: 1.5 });
    }
    if ((this.puff = (this.puff ?? 0) - dt) < 0) { // smoke from the forge and your own fire
      this.puff = 0.32;
      const h = game.s.home, a = HOME.turn, [fx, fz, up] = [[0.9, 0.9, 1.1], [1.5, 1.5, 1.1], [1.1, -0.2, 2.9], [1.4, -0.2, 3.3]][h];
      for (const [x, z, y] of [[-9.9, -3, 1.4], [HOME.x + fx * cos(a) + fz * sin(a), HOME.z - fx * sin(a) + fz * cos(a), up]])
        if (hypot(x - you.x, z - you.z) < 20 && hypot(x - view.camera.position.x, z - view.camera.position.z) > 6) this.fx.burst(1, x, this.valley.height(x, z) + y, z, SMOKE, { up: 0.9, out: 0.12, size: 0.11, life: 1.7, g: -0.4 });
    }
    game.tick(dt);
    this.watchRoad();
    this.gang.move(dt);
    if (this.clock > this.huntAt && !this.gang.active) { this.huntAt = Infinity; this.hunt.warn(); }
    this.hunt.move(dt);
    this.fx.move(dt);
    if (this.nugget.visible) {
      this.rise = min(1, this.rise + dt * 0.5);
      this.nugget.position.y = this.valley.height(this.nugget.position.x, this.nugget.position.z) + 0.3 + this.rise * 3;
      this.nugget.rotation.y += dt * 1.5;
    }
    if (this.talk && (this.clock > this.talk.until || hypot(this.talk.body.stand.position.x - you.x, this.talk.body.stand.position.z - you.z) > 4.5)) this.talk = null;
    if (this.hunt.active && this.hidden !== was) this.redraw();
    const before = this.day;
    this.day = ((this.day ?? 0.1) + dt / DAY_LENGTH) % 1;
    if (before <= EVENING && this.day > EVENING && !this.danger) this.fx.pop('The sun is low. You can rest at your camp', you.x, you.at.y + 2.6, you.z);
    if (this.clock > this.turnAt && !this.chased && !this.panning && !this.talk && this.faintAt === null) this.turnYear();
  }
  pose(t) {
    const { you } = this;
    if (this.under) { this.mine.pointer.pose(t, you, this.mine.shaft.low ? [0, 0] : null, () => 0); return you.pose(t); }
    you.pose(t, this.faintAt !== null ? { action: 'faint', t } : this.panning ? { action: 'pan', t: this.panning.n * 0.32 + t * 0.25 } : this.dog.happy > 0.4 ? { action: 'pat', t } : this.hunt.active && this.hidden ? { action: 'hide', t } : null);
    for (const w of this.staff) if (hypot(w.at[0] - you.x, w.at[1] - you.z) < 24) w.body.pose(t);
    const grey = Math.round(this.weather.much * 20) / 20;
    if (Math.abs(this.day - (this.lit ?? 9)) > 0.002 || grey !== this.grey) this.valley.daylight((this.lit = this.day), (this.grey = grey));
    this.weather.pose(this.clock, this.view.camera);
    this.race.pose();
    this.birds.pose(t);
    this.sheep.pose(t);
    this.dog.pose(t);
    this.pointer.pose(t, you, this.target, (x, z) => this.valley.height(x, z));
    this.hunt.pose(t);
    this.gang.pose(t);
    this.valley.pose(t);
  }
}
