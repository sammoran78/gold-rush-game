// Joins the rules to the valley: what your shovel hits, who you can talk to, hunts, bushrangers and the turn of the years.
import { Person } from './actors/person.js';
import { Player } from './actors/player.js';
import { Dog, Kangaroos, Sheep } from './actors/animals.js';
import { Magpie } from './actors/magpie.js';
import { Rainbow } from './world/rainbow.js';
import { Cockatoos } from './actors/cockatoos.js';
import { Hunt, HIDE } from './actors/trooper.js';
import { Ambush } from './actors/bushrangers.js';
import { CAST, YOU, TROOPER, ROBBERS, here } from './actors/cast.js';
import { GoldSpots } from './world/gold.js';
import { creekAt, WATER, COACH, HILL, HOME, ANVIL, inCamp, byCreek, FIRES, byCamp } from './world/terrain.js';
import { CHAPTERS } from './core/chapters.js';
import { FOODS, DIET } from './core/food.js';
import { WARES } from './core/wares.js';
import { FINDS } from './core/finds.js';
import { after } from './ui/timers.js';
import { money, ounces } from './core/money.js';
import { GOLD, DUST, WET } from './ui/effects.js';
import { banner, bump } from './ui/hud.js';
import { play, speak, stopVoice } from './ui/sound.js';
import { storyList, thenAndNow, wordList, recordList, shelf, badgeList, starList, copyStory } from './ui/cards.js';
import { Guide } from './core/guide.js';
import { Pace } from './core/pace.js';
import { stroll, steps } from './events/stroll.js';
import { Oath } from './events/oath.js';
import { Ending } from './events/ending.js';
import { Evening } from './events/evening.js';
import { Race } from './events/race.js';
import { Weather, SOFT } from './events/weather.js';
import { QUESTIONS } from './core/diary.js';
import { remarks } from './core/remarks.js';
import { Pointer } from './world/pointer.js';
import * as THREE from 'three';
import { toon, merge, part, ball } from './world/shapes.js';
import { dealings, EVENING } from './events/dealings.js';
import { Steed, SEAT } from './actors/steed.js';
import { Newcomer } from './events/newcomer.js';
import { records } from './core/records.js';
import { kindOf } from './core/title.js';
import { Haul, Welcome } from './events/welcome.js';
import { RopeSwing, SWING_ENDS } from './actors/swing.js';
import { Yabbies } from './actors/yabbies.js';
import { extras } from './events/extras.js';
import { trouble } from './events/trouble.js';

const { sin, cos, max, min, hypot, atan2, random, floor, PI } = Math;
// A patch of disturbed ground with something poking out
const MOUND = merge([part(ball(0.5, 9), '#7d4a2a', [0, -0.02, 0], [0, 0, 0], [1, 0.32, 0.85]), part(ball(0.22, 7), '#a8703f', [0.36, 0.04, 0.24], [0, 0, 0], [1, 0.5, 1]), part(ball(0.1, 6), '#e9d9ae', [-0.05, 0.17, 0.05], [0.4, 0, 0.5], [1.5, 0.6, 1])]);
const between = (a, b) => a + random() * (b - a);
const ROCK = 1.8; // how deep you can dig before you hit solid rock
const ROCKING = 4.4; // how fast the cradle tips from side to side
export const ZONE = 0.12; // half the width of the gold band when panning
const DAY_LENGTH = 260; // seconds from one morning to the next
const SMOKE = ['#d9cfc4', '#c4b8ad'];

export class Play {
  constructor({ game, valley, view, fx, cards, redraw, leave }) {
    Object.assign(this, { game, valley, view, fx, cards, redraw, leave, clock: 0, plain: 0, panning: null, talk: null, robAt: 0, huntAt: Infinity, caught: false, turnAt: Infinity, trip: null, trips: {} });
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
    this.cast.find((who) => who.id === 'smith').body.onHammer = () => {
      const distance = hypot(this.you.x - ANVIL.x, this.you.z - ANVIL.z);
      if (distance < 8 && !cards.now) play('anvil', min(1, (8 - distance) / 6));
    };
    this.you = new Player(this.person(this.look), valley, {
      strike: (x, z) => this.strike(x, z),
      slam: (x, z) => { if (!this.yabbies.pounce(this.you)) this.slam(x, z); },
      jump: () => play('jump'),
      bounce: (n, big) => {
        play('boing', n);
        fx.pop(n > 1 ? `Boing × ${n}!` : 'Boing!', this.you.x, this.you.at.y + 1.6, this.you.z, big);
        if (big) fx.burst(12, this.you.x, this.you.at.y, this.you.z, GOLD, { up: 4, out: 3, size: 0.08, life: 0.6 });
        else if (n === 2) fx.pop('Press Jump as you land to go higher', this.you.x, this.you.at.y + 3, this.you.z);
        if (n === 4) fx.pop('“Oi! I’m sleeping in here!”', this.you.x, this.you.at.y + 0.4, this.you.z);
        game.record('bounces', n);
        if (n === 5) game.did('bounce');
      },
      land: (y) => {
        this.yabbies.pounce(this.you);
        if (y < WATER - 0.1 && byCreek(this.you.x, this.you.z, 3)) return play('splash');
        play('land');
        fx.burst(7, this.you.x, y + 0.05, this.you.z, DUST, { up: 1.8, out: 2, size: 0.1, life: 0.45, g: 5 });
      },
      step: (wet) => {
        if (wet && byCreek(this.you.x, this.you.z, 3)) return play('wade');
        if (this.steed.ridden) play('hoof', 0.6); else play('step');
        fx.burst(2, this.you.x, this.you.at.y + 0.05, this.you.z, DUST, { up: 1.2, out: 0.7, size: 0.09, life: 0.4, g: 3 });
      },
    });
    this.dog = new Dog(valley, { bark: (d) => { play('bark'); fx.pop('Woof!', d.x, H(d.x, d.z) + 1.4, d.z); } });
    this.roos = new Kangaroos(valley);
    this.birds = new Cockatoos(valley, { fly: () => play('squawk') });
    this.sheep = new Sheep(valley);
    this.magpie = new Magpie(valley, this.magpieEvents());
    this.yabbies = new Yabbies(valley, this.creekEvents());
    this.swing = new RopeSwing(valley, this.swingEvents());
    this.bow = new Rainbow(valley.scene);
    this.weather = new Weather(this);
    this.evening = new Evening(this);
    this.oath = new Oath(this);
    this.ending = new Ending(this);
    this.newcomer = new Newcomer(this);
    this.steed = new Steed(valley);
    this.haul = new Haul(this);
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
    this.pace = new Pace();
    this.guide = new Guide();
    this.nugget.visible = false;
    this.nugget.scale.setScalar(1.3);
    valley.scene.add(this.nugget);
    game.on('goal', (g) => { this.pace.done(g); play('cheer'); if (g.on !== 'nugget') fx.pop(`✓ ${g.text}`, this.you.x, this.you.at.y + 2.6, this.you.z, true); })
      .on('badge', (b) => after(() => { play('speck', 6); fx.pop(`New badge: ${b.name}!`, this.you.x, this.you.at.y + 2.9, this.you.z, true); }, 1700))
      .on('chapterDone', () => { if (!this.stayed) this.turnAt = this.clock + 3; })
      .on('starving', () => { this.moaned = this.clock + 3.5; play('no'); banner('You’re starving!', 'Eat within a minute, or you’ll pass out'); })
      .on('over', () => { this.faintAt = this.clock; this.panning = null; this.hunt.stop(); this.gang.stop(); play('robbed'); redraw(); })
      .on('escortBack', (pence) => { play('sale'); bump('cash'); banner('The escort got through', `Your gold sold for ${money(pence)} in Melbourne`); });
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
    valley.scene.remove(old.stand);
    if (old.shadow) valley.drop(old.shadow);
    old.skin.geometry.dispose();
    this.dog.bandana.visible = this.game.owns('bandana');
  }
  get hidden() { return !this.you.air && this.valley.land.depth(this.you.x, this.you.z) > HIDE && !!this.idle && !this.panning; }
  get danger() { return this.game.s.starving !== null || (this.hunt.active && !this.game.s.licence) || this.gang.chasing; }
  get chased() { return (this.hunt.chasing && !this.game.s.licence) || this.gang.chasing; }
  get message() { // overrides the usual hint
    if (this.trip) return this.trip.message;
    if (this.evening.on) return 'Tap or press E in time';
    if (this.swing.on) return 'Push ↑ as you swing out and ↓ as you swing back. Jump to let go';
    if (this.game.kindness && !this.chased) return this.game.hint;
    if (this.game.s.starving !== null && !this.chased) return this.game.s.pence >= FOODS.damper.price ? 'You’re starving! Buy food at the camp' : 'You’re starving! Sell or wash any gold you have, then eat';
    if (this.gang.chasing) return 'Bushrangers! Swerve, or jump and dig to slam them';
    if (this.race.on) return this.race.state === 'ready' ? 'Get ready…' : this.race.mine === 3 ? 'Now back to the start!' : 'Run to the red flag!';
    if (!this.hunt.active && this.newcomer.out) return this.newcomer.message;
    if (!this.hunt.active && this.sheep.out) return 'Get behind the sheep and chase it to the camp';
    if (!this.hunt.active) return this.rush && this.game.s.load < this.game.full ? this.rush.bow ? 'Dig at the end of the rainbow for double gold' : 'A new rush! Dig there for double gold' : null;
    if (this.game.s.licence) return 'Licence hunt! You have your paper, so you’re safe';
    return this.hidden ? 'Stay down until the trooper rides off' : 'No licence! Run, or jump into a deep hole and stay still';
  }

  // ---- The years
  enterYear() {
    const { game, valley } = this, { year } = game;
    this.race.stop();
    if (this.evening.on) this.evening.stop();
    if (this.oath.on) this.oath.stop();
    this.weather.reset();
    this.used = new Set(); // remarks people have made this year
    this.hunt.stop();
    this.gang.stop();
    this.gang.robbed = this.hunt.catches = 0; // each capture makes the next chase easier
    Object.assign(this, { panning: null, talk: null, caught: false, faintAt: null, turnAt: Infinity, robAt: 0, huntAt: Infinity, hunts: 0, gangs: 0 });
    this.pace.reset();
    this.guide.reset();
    this.swooped = 0;
    this.nugget.visible = false;
    valley.show(game.chapter.valley);
    valley.add({ garden: year >= 1852, escort: year >= 1852, coach: year >= 1853, swing: year < SWING_ENDS });
    this.swing.hang(year, this.you);
    valley.home(game.s.home);
    this.steed.show(game.s.horse);
    this.photo = true; // for the journal
    this.sheep.show(false);
    this.magpie.hide();
    this.newcomer.stop();
    this.haul.stop();
    this.yabbies.stock(game.yabbies, this.you);
    this.bow.on = false;
    this.team = 0;
    this.staff = this.cast.filter((w) => here(w, year));
    for (const w of this.staff) { w.body.action = w.look.action ?? 'idle'; w.at = CAST.find((c) => c.id === w.id).at; w.body.root.rotation.y = w.at[2]; w.stop = 0; } // back where they belong
    for (const w of this.cast) w.body.stand.visible = w.body.shadow.visible = false;
    for (const w of this.staff) {
      const [x, z, face] = w.at;
      if (w.look.action === 'dig') valley.land.dig(x + sin(face) * 1.1, z + cos(face) * 1.1, 1.1, 0.7);
      w.body.stand.visible = w.body.shadow.visible = true;
      w.body.stand.position.set(x, valley.height(x, z), z);
      w.body.shadow.position.set(x, valley.height(x, z) + 0.04, z);
      valley.solid.push((w.solid = { x, z, r: 0.45 }));
    }
    this.spots.reset(year === 1851 ? { x: 5.6, z: -2.4 } : null, game.s.rule);
    this.day = 0.1;
    this.rush = null;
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
    this.cards.show({ kind: 'year', year, title: real.headline, text: real.text, source: real.source, voice: real.voice, buttons: [[`${button} “${title}”`]] });
  }
  turnYear() { // when this year's goals are done and nothing is chasing you
    this.turnAt = Infinity;
    if (this.game.s.finished) return this.finish();
    const { game } = this, next = CHAPTERS[game.s.chapter + 1]?.year, won = game.stars.filter((x) => x.won).length;
    play('cheer');
    this.cards.show({
      kind: 'result', title: `${game.year}: ${['', 'you made it', 'a good year', 'a golden year!'][won]}`, text: `You’ve found ${ounces(game.s.found)} of gold so far. This year you dug ${game.s.dug} shovelfuls.`, list: starList(game.stars),
      buttons: [[next ? `On to ${next}` : 'Finish the story', () => this.goOn()], ['Keep exploring', () => this.stay()]],
    });
  }
  yearDone() { // the year turns only when you say so, so there is always time to look around
    this.turnAt = Infinity;
    if (this.game.year === 1858) return this.turnYear();
    play('cheer');
    banner(`${this.game.year} is done!`, 'Explore as long as you like');
    this.stay();
  }
  stay() { // no goals left, so surprises come now and then
    if (this.stayed) return;
    this.stayed = true;
    this.rushAt = this.clock + between(60, 90);
    this.redraw();
  }
  goOn() {
    this.stayed = false;
    this.redraw();
    if (this.game.advance()) { this.enterYear(); play('cheer'); return this.yearCard('Start'); }
    this.finish();
  }
  finish() { // the story is over: see how it ends, look back over it, or stay and dig
    const { s } = this.game, kind = kindOf(s);
    this.cards.show({
      kind: 'year ending', year: 1858, title: `You were ${kind.name.replace('The', 'the')}`, text: `${kind.why} You found ${ounces(s.found)} of gold of your own between 1851 and 1858.`, more: QUESTIONS[0],
      list: [thenAndNow(), starList([{ text: `${Object.values(s.stars).reduce((a, b) => a + b, 0) + this.game.stars.filter((x) => x.won).length} of ${CHAPTERS.length * 3} stars`, won: true }, { text: `${s.finds.length} of ${FINDS.length} buried finds`, won: s.finds.length === FINDS.length }, { text: `${this.game.badges.filter((b) => b.won).length} of ${this.game.badges.length} badges`, won: this.game.badges.every((b) => b.won) }])],
      buttons: [['End', () => this.ending.start()], ['Read your story', () => this.story('Back', () => this.finish())], ['Keep digging', () => this.stay()]],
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
  clear() { // nothing left running, for the last scene
    this.getOff();
    this.hunt.stop();
    this.gang.stop();
    this.race.stop();
    this.newcomer.stop();
    this.haul.stop();
    this.weather.reset();
    this.magpie.hide();
    this.sheep.show(false);
    this.fx.clear();
    this.guide.reset();
    for (const m of [this.nugget, ...this.mounds]) m.visible = false;
    Object.assign(this, { rush: null, talk: null, panning: null, turnAt: Infinity });
    this.bow.on = false;
  }
  story(label = 'Back to the game', then) {
    const { s } = this.game;
    this.cards.show({
      kind: 'long', title: 'Your journal', buttons: [[label, then]],
      list: [recordList(records(s)), wordList(), badgeList(this.game.badges, this.game.year), shelf(s.finds, (f) => { this.cards.next(); this.showFind(f, 'Back', () => this.story(label, then)); }), storyList(s.chapter, s.diary), copyStory(s)],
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
  beat(x, y, z) { // dig in time and the shovel rings, a note higher each go
    const { game, fx, you: { beat: { run } } } = this;
    if (!run) { if (++this.plain === 12) fx.pop('Tap Dig as the shovel lifts to go faster', x, y + 2.6, z); return; }
    this.plain = 99;
    play('ring', run);
    if (run % 5 === 0) fx.pop(`In rhythm × ${run}!`, x, y + 2.6, z, true);
    game.record('rhythm', run);
  }
  slam(x, z) { // a jumping dig: two shovelfuls at once
    const { fx, you, roos } = this, y = you.at.y;
    if (you.at.y < WATER - 0.1 && byCreek(you.x, you.z, 3)) play('splash');
    else play('slam');
    fx.burst(26, you.x, y + 0.1, you.z, DUST, { up: 2.4, out: 5.5, size: 0.14, life: 0.55, g: 6 });
    this.strike(x, z);
    if (this.game.s.load < this.game.full) this.strike(x, z);
    this.view.shake = 0.24;
    roos.startle(you);
    this.gang.slammed(you.x, you.z);
  }
  // Beginner's luck: the first hole anyone digs has gold in it, and so does the next one after two buckets of mud.
  luck(x, z, deep) {
    if ((this.game.s.found && (this.mud ?? 0) < 2) || deep < 0.3 || deep > 1) return null;
    this.mud = 0;
    this.dog.spot = null;
    return Object.assign(this.spots.nearest(x, z) ?? {}, { x, z });
  }
  strike(x, z) {
    const { game, valley: { land }, fx, spots, you } = this, { steel } = game.s, y = you.at.y;
    if (hypot(x - HOME.x, z - HOME.z) < 3.5) { play('no'); return fx.pop('Not your own camp!', x, y + 1.2, z); }
    if (byCreek(x, z, 3) || inCamp(x, z) || hypot(x, z) > 25 || hypot(x - COACH.x, z - COACH.z) < 3.2 || (game.year >= 1854 && hypot(x - HILL.x, z - HILL.z) < 3.5)) {
      play('no');
      return fx.pop(inCamp(x, z) ? 'Not in the camp!' : 'Can’t dig here', x, y + 1.2, z);
    }
    const was = land.depth(x, z), gold = spots.at(x, z) ?? this.luck(x, z, was);
    if (was > ROCK) {
      play('clunk');
      this.view.shake = 0.1;
      if (gold) spots.move(gold);
      this.dog.spot = null;
      return fx.pop(gold ? 'This hole’s worked out' : 'Solid rock', x, y + 1, z);
    }
    if (gold && game.s.load >= game.full) { play('no'); return fx.pop('Bucket full', x, y + 1.2, z); } // don't waste good dirt
    this.beat(x, y, z);
    if (!game.work()) return; // hitting rock costs nothing, so a worked-out hole can't starve you
    land.dig(x, z, steel ? 1.5 : 1.15, steel ? 0.62 : 0.38);
    const top = land.height(x, z), deep = land.depth(x, z);
    play(deep > ROCK ? 'clunk' : was > 1 ? 'clink' : 'dig');
    this.view.shake = 0.09;
    fx.burst(steel ? 20 : 13, x, top + 0.2, z, was > 1 ? ['#c9bfa9', '#a79c88'] : was > 0.45 ? ['#d79b45', '#c08436'] : ['#8a5230', '#6b3d22'], { up: 5, out: 2.4, size: 0.15 });
    if (deep > ROCK && was <= ROCK) {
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
      if (big) game.did('lucky');
      if (gold.rich && this.rush?.bow) game.did('rainbow');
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
    for (const w of this.staff) if (hypot(w.at[0] - x, w.at[1] - z) < 9) w.body.action = 'dance'; // your team go wild
    for (let i = 1; i < 7; i++) after(() => { // and gold flies everywhere
      this.fx.burst(26, x + between(-3, 3), this.valley.height(x, z) + 0.5, z + between(-3, 3), GOLD, { up: 9, out: 2.5, size: 0.11, life: 1.5 });
      play('speck', i);
    }, i * 420);
    after(() => banner('The Welcome Nugget!', '2,217 ounces, shared by 22 miners'), 2600); // let the nugget have its moment first
    this.turnAt = this.clock + 7;
  }

  // ---- Panning
  startPan() {
    const { you } = this, side = you.z > creekAt(you.x) ? 1 : -1;
    you.at.z = creekAt(you.x) + side * 2.55;
    you.face = side > 0 ? PI : 0;
    document.getElementById('panText').lastChild.textContent = this.game.s.cradle ? ' or tap on gold to rock your cradle' : ' or tap when the dot is on gold';
    this.panning = { n: 0, t: 0, wait: 0, zone: this.game.s.cradle ? 1 - ZONE : 0.5, good: 0, bad: 0 };
    this.redraw();
  }
  // Swirl when the marker is over the gold band to wash faster. A mistimed swirl still washes a little.
  get marker() { return 0.5 + sin(this.panning.t * (this.game.s.cradle ? ROCKING : 2.7)) * 0.5; }
  swirl() {
    const pan = this.panning, { you, fx, game } = this;
    if (!pan || pan.wait > 0) return;
    const good = Math.abs(this.marker - pan.zone) < ZONE;
    pan.n += good ? (game.s.cradle ? 2 : 3) : 1;
    pan.wait = good ? 0.2 : 0.6;
    good ? pan.good++ : pan.bad++;
    pan.zone = game.s.cradle ? 1 - pan.zone : between(0.14, 0.86); // a cradle rocks one way, then the other
    play(pan.n >= game.swirls ? 'pour' : 'pan');
    if (good) play('speck', pan.good);
    const [x, z] = you.front(0.75), y = you.at.y;
    fx.burst(7, x, y + 0.55, z, WET, { up: 2.6, out: 1.5, size: 0.07, life: 0.5 });
    if (good && pan.n < game.swirls) fx.pop(['Good!', 'Great!', 'Perfect!'][min(2, pan.good - 1)], x, y + 1.3, z);
    if (pan.n >= game.swirls) {
      this.panning = null;
      const n = game.wash(!pan.bad), run = game.s.streak;
      this.mud = n ? 0 : (this.mud ?? 0) + 1;
      if (n) {
        fx.burst(12 + n * 2, x, y + 0.7, z, GOLD, { up: 5, out: 1.6, size: 0.09, life: 1.2, g: 9 });
        for (let i = 0; i < min(n, 7); i++) after(() => play('speck', i), i * 80);
        fx.pop(pan.bad ? `${ounces(n)} of gold!` : `Perfect${run > 1 ? ` × ${run}` : ''}! ${ounces(n)}`, x, y + 1.5, z, true);
        bump('gold');
      } else { play('no'); fx.pop('Only mud this time', x, y + 1.4, z); }
    }
    this.redraw();
  }

  // ---- People
  say(body, text, recording) {
    const talk = this.talk = { body, text, until: this.clock + 4.5 };
    speak(recording, (duration) => { talk.until = this.clock + max(4.5, duration + 0.2); });
  }
  // What the action key does where you are standing: [label, action], or null.
  offer() { // on a horse, you get off before doing anything else
    const o = this.choice();
    if (!this.steed.ridden || this.trip) return o;
    return o ? [o[0], () => { this.getOff(); o[1](); }] : this.still > 0.6 ? ['Get off', () => this.getOff()] : null;
  }
  getOn() { this.steed.ridden = true; play('hoof'); this.redraw(); }
  getOff() {
    const { you, steed } = this;
    if (!steed.ridden) return;
    steed.ridden = false;
    you.at.x += cos(you.face) * 1.1;
    you.at.z -= sin(you.face) * 1.1;
    play('land');
    this.redraw();
  }
  choice() {
    if (this.ending.on) return this.ending.offer();
    if (this.haul.on) return ['Heave!', () => this.haul.pull()];
    if (this.swing.on) return ['Let go!', () => this.letGo()];
    if (this.oath.on) return this.oath.t > 1.5 ? ['Carry on', () => this.oath.finish()] : null;
    if (this.race.on || this.evening.on) return null;
    if (this.trip) return this.trip.offer();
    if (this.panning || this.faintAt !== null || this.you.flip) return null;
    const { you, game } = this;
    if (game.wants('choice') && hypot(you.x - HILL.x, you.z - HILL.z) < 4) return ['Join the meeting', () => this.meeting()];
    if (game.wants('vote') && hypot(you.x - HILL.x, you.z - HILL.z) < 4) return ['Join the meeting', () => this.vote()];
    if (game.wants('nugget') && !this.danger && hypot(you.x - HILL.x, you.z - HILL.z) < 4) return ['Climb down with your team', () => this.go('welcome', Welcome)];
    if (game.s.load && byCreek(you.x, you.z, 3.4)) return [game.s.cradle ? 'Wash with your cradle' : 'Wash your dirt', () => this.startPan()];
    const hello = !this.danger && this.newcomer.offer();
    if (hello) return hello;
    const close = this.staff.filter((w) => w.reach && hypot(w.at[0] - you.x, w.at[1] - you.z) < w.reach).sort((a, b) => hypot(a.at[0] - you.x, a.at[1] - you.z) - hypot(b.at[0] - you.x, b.at[1] - you.z));
    for (const who of close) { const deal = this.business(who); if (deal) return deal; } // someone with business comes before a chat
    if (close[0]) return ['Talk', () => this.chat(close[0])];
    if (this.swing.near(you) && !this.danger) return ['Swing on the rope', () => this.swingOn()];
    if (this.steed.near(you) && !this.danger) return [`Ride ${game.s.names.horse ?? 'your horse'}`, () => this.getOn()];
    if (game.reached('cradle') && !this.danger && hypot(you.x - HOME.x, you.z - HOME.z) < [1.9, 2.8, 2.9, 3.2][game.s.home]) return ['Your camp', () => this.camp()];
    if (game.reached('first-find') && this.still > 1 && this.clock > (this.patted ?? 0) && !this.danger && hypot(this.dog.x - you.x, this.dog.z - you.z) < 2.6) return [`Pat ${game.s.names.dog ?? 'your dog'}`, () => (game.s.names.dog ? this.pat() : this.christen('dog', 'What will you call your dog?', () => this.pat()))];
    return null;
  }
  pat() {
    const { dog, you, fx } = this;
    this.patted = this.clock + 25;
    dog.happy = 1.8;
    you.face = atan2(dog.x - you.x, dog.z - you.z);
    play('bark');
    const b = this.buried.sort((p, q) => hypot(p.x - you.x, p.z - you.z) - hypot(q.x - you.x, q.z - you.z))[0];
    if (b) { dog.trail = b; after(() => fx.pop('Sniff, sniff!', dog.x, dog.valley.height(dog.x, dog.z) + 1.4, dog.z), 1900); }
    for (let i = 0; i < 3; i++) after(() => fx.pop('♥', dog.x + between(-0.4, 0.4), dog.valley.height(dog.x, dog.z) + 1.3, dog.z), i * 280);
  }
  // ---- Trips away from the valley: down the shaft, or off with the coach. Each is a small world of its own.
  go(name, Trip) {
    this.trips[name] ??= new Trip(this);
    this.from = [this.you.x, this.you.z, this.you.face];
    this.trips[name].start();
  }
  away(trip) {
    const { fx } = this;
    this.trip = trip;
    stopVoice();
    this.talk = null;
    trip.scene.add(fx.mesh);
    fx.height = (x, z) => trip.height(x, z);
    fx.clear();
    document.getElementById('game').classList.add('away', trip.name);
    this.redraw();
  }
  back() {
    const { you, fx, valley, view } = this;
    document.getElementById('game').classList.remove('away', this.trip.name);
    this.trip.world.leave?.();
    this.trip = null;
    valley.scene.add(you.person.stand, fx.mesh);
    fx.height = (x, z) => valley.height(x, z);
    fx.clear();
    you.put(...this.from);
    view.jumpTo(you);
    if (this.huntAt < this.clock + 12) this.huntAt = this.clock + 12;
    this.redraw();
  }
  /** A scene that has its own camera. */
  get scene() { return [this.evening, this.oath, this.ending].find((s) => s.on); }
  get under() { return !!this.trip && this.trip === this.trips.shaft; }

  // ---- One interruption at a time. pace.js holds the plan.
  get surprised() { return !!this.rush || this.sheep.out || this.newcomer.out; }
  get interrupted() { return this.surprised || this.magpie.active || this.hunt.active || this.gang.active; }
  /** Whether nature may butt in: only once the year's goals are done, and never soon after something else. */
  get wild() { return this.pace.quiet && !this.pace.queue.length && !this.interrupted && this.stayed; }
  keepPace(dt) {
    const { pace, game } = this;
    const calm = this.turnAt === Infinity && !this.haul.on && !this.danger && !this.panning && !this.race.on && !this.talk && !this.you.air && !this.swing.on && this.faintAt === null;
    pace.tick(dt, { calm, running: this.interrupted, start: (kind) => this.surprise(kind) });
    if (this.huntAt === Infinity && !this.hunt.active && pace.clear && game.wants('safe')) this.huntAt = this.clock; // in 1854 they come looking for you
  }

  // ---- Finding your way. guide.js decides when to help.
  /** Things you must be told at once, for as long as they last. */
  get urgent() { return !!this.trip || this.evening.on || this.swing.on || this.race.on || this.danger || this.hunt.active || this.haul.on; }
  get hint() {
    const { guide } = this, text = this.message ?? this.game.hint;
    if (this.urgent) return text;
    if (!guide.read || text !== guide.text) return '';
    return guide.nudge ? `${text}${/[.!?]”?$/.test(text) ? '' : '.'} ${matchMedia('(pointer: coarse)').matches ? 'Tap Show me' : 'Press H'} to see the way` : text;
  }
  showWay() { this.guide.ask(); play('spot'); this.redraw(); }
  findWay(dt) {
    const { guide, game: { s }, you, valley } = this, was = this.hint;
    guide.tick(dt, { text: this.message ?? this.game.hint, key: [s.load, s.specks, s.pence, s.health, s.finds.length, ...Object.values(s.progress)].join(), free: this.stayed && !this.surprised });
    if (this.hint !== was) this.redraw();
    if ((this.glint = (this.glint ?? 0) - dt) > 0) return;
    this.glint = 0.7;
    for (const g of this.spots.spots) { // good ground sparkles a little when you are close, and a new rush sparkles from far away
      const rich = this.rush?.spot === g, far = hypot(g.x - you.x, g.z - you.z);
      if (g.left > 0 && (rich || far < 9)) this.fx.burst(rich ? 5 : 1, g.x + between(-0.8, 0.8), valley.height(g.x, g.z) + 0.2, g.z + between(-0.8, 0.8), GOLD, { up: rich ? 7 : 1.3, out: 0.3, size: rich ? 0.16 : 0.07, life: rich ? 1.6 : 0.8, g: rich ? 4 : 1.2 });
    }
    if (this.sheep.out && hypot(this.sheep.x - you.x, this.sheep.z - you.z) > 8 && this.clock > (this.baaAt ?? 0)) { this.baaAt = this.clock + 6; play('baa'); this.fx.pop('Baa!', this.sheep.x, valley.height(this.sheep.x, this.sheep.z) + 1.5, this.sheep.z); }
  }
  /** Whoever you need waves when they can see you coming. */
  beckon() {
    const { you, target } = this;
    for (const w of this.staff) {
      const far = hypot(w.at[0] - you.x, w.at[1] - you.z), call = target === w.at && far > 3 && far < 16;
      if (call && w.body.action === 'idle') w.body.action = 'wave';
      else if (!call && w.body.action === 'wave') w.body.action = 'idle';
    }
  }

  // Where the golden arrow points: [x, z], or null when there is nowhere particular to go.
  get target() {
    if (this.race.on) return this.race.target;
    const { game, you } = this, to = this.panning || this.gang.chasing || (this.hunt.active && !game.s.licence) ? null : game.next[1];
    if (this.rush && !this.panning && !this.danger && game.s.load < game.full) return [this.rush.spot.x, this.rush.spot.z];
    if (this.newcomer.out && !this.panning && !this.danger) return this.newcomer.target;
    if (this.sheep.out && !this.panning && !this.danger) return this.sheep.near ? [-6, 0.5] : [this.sheep.x, this.sheep.z];
    if (!to) { // you asked, so point at the nearest gold or buried find
      const at = this.guide.arrow && !this.panning && !this.danger && (game.goal?.on === 'find' ? this.buried[0] : this.spots.nearest(you.x, you.z));
      return at ? [at.x, at.z] : null;
    }
    if (to === 'creek') return [you.x, creekAt(you.x) + (you.z > creekAt(you.x) ? 2.6 : -2.6)];
    if (to === 'hill') return [HILL.x, HILL.z];
    const asked = { signer: 'sign', helper: 'help' }[to];
    const who = this.staff.filter((w) => (asked ? w.reach && (asked === 'help' ? w.digs : w.signs) && !game.seen(asked, w.id) : w.id === to));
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
    if (this.talk || this.danger && game.s.starving === null || this.panning || this.race.on || this.clock < (this.quiet ?? 6) || !this.pace.quiet) return;
    const near = this.staff.find((w) => w.reach && hypot(w.at[0] - you.x, w.at[1] - you.z) < 3.8);
    const line = near && remarks(game, { wet: this.weather.wet, dusk: this.day > 0.74 && this.day < 0.9 }, this.used)[0];
    if (!line) return;
    this.used.add(line);
    this.quiet = this.clock + 28;
    this.say(near.body, line);
  }

  // ---- Every moment
  tick(dt, input) {
    this.clock += dt;
    if (this.trip) return this.trip.tick(dt, input);
    if (this.evening.on) return this.evening.tick(dt);
    if (this.oath.on) return this.oath.tick(dt);
    if (this.ending.on) return this.ending.tick(dt);
    const { you, game, dog, view } = this, was = this.hidden, steer = input.steer;
    this.idle = input.idle;
    const fainted = this.faintAt !== null;
    if (fainted && this.clock > this.faintAt + 2.4) return this.gameOver();
    this.still = input.idle && !you.air ? (this.still ?? 0) + dt : 0;
    if (this.panning) { this.panning.t += dt; this.panning.wait -= dt; }
    const { steed } = this;
    if (steed.ridden && (input.dig || fainted)) this.getOff();
    you.pace = game.pace * (steed.ridden ? 1.7 : 1);
    you.spring = steed.ridden ? 8.8 : 7.2;
    you.strength = game.strength * (this.weather.wet ? SOFT : 1);
    if (input.dig && !fainted && game.s.energy <= 0 && this.clock > (this.moaned ?? 0)) { this.moaned = this.clock + 1.5; play('no'); this.fx.pop('Too hungry to dig!', you.x, you.at.y + 2.2, you.z); }
    if (this.swing.on && fainted) this.letGo();
    if (!this.swing.on) you.move(dt, { steer, camera: view.yaw, dig: input.dig && game.s.energy > 0, calm: !this.chased, still: !!this.panning || this.haul.on || fainted || this.race.state === 'ready' || dog.happy > 0.4, aim: input.dig && this.spots.at(...you.front()) });
    this.swing.move(dt, you, Math.sign(steer.y));
    steed.move(dt, you);
    view.follow(dt, this.swing.on ? { x: 0, y: 0 } : steer, you.moving);
    dog.move(dt, you, you.face, this.spots, { foe: this.gang.closest, seek: !this.panning && !this.gang.chasing && game.s.load < game.full && game.s.specks < 5 && game.year !== 1858 });
    this.roos.move(dt, you);
    this.birds.move(dt, you);
    this.sheep.move(dt, you);
    this.newcomer.tick(dt);
    this.magpie.move(dt, you, !this.danger && !this.race.on && !this.panning && !fainted && (this.magpie.active || (this.wild && (this.stayed || !this.swooped))));
    if (!this.race.on) this.rushes(dt);
    this.race.tick(dt);
    this.weather.tick(dt);
    this.creekLife(dt);
    this.haul.tick(dt);
    this.keepPace(dt);
    this.findWay(dt);
    this.beckon();
    stroll(this, dt);
    this.notice();
    if (game.reached('first-find') && (this.twinkle = (this.twinkle ?? 0) - dt) < 0) { // something buried glints when you are near
      this.twinkle = 0.45;
      for (const b of this.buried) if (hypot(b.x - you.x, b.z - you.z) < 11) this.fx.burst(1, b.x + between(-0.3, 0.3), this.valley.height(b.x, b.z) + 0.35, b.z + between(-0.3, 0.3), GOLD, { up: 1.7, out: 0.2, size: 0.1, life: 0.9, g: 1.5 });
    }
    if ((this.puff = (this.puff ?? 0) - dt) < 0) { // smoke from the forge and your own fire
      this.puff = 0.32;
      const [across, out, up] = [FIRES[0], FIRES[1], [1.1, -0.2, 2.9], [1.4, -0.2, 3.3]][game.s.home]; // from the chimney, once you have one
      for (const [x, z, y] of [[-9.9, -3, 1.4], [...byCamp(across, out), up]])
        if (hypot(x - you.x, z - you.z) < 20 && hypot(x - view.camera.position.x, z - view.camera.position.z) > 6) this.fx.burst(1, x, this.valley.height(x, z) + y, z, SMOKE, { up: 0.9, out: 0.12, size: 0.11, life: 1.7, g: -0.4 });
    }
    game.tick(dt);
    this.watchRoad();
    this.gang.move(dt);
    if (this.clock > this.huntAt && this.pace.clear && !this.interrupted && !this.panning && !this.race.on && !this.talk) { this.huntAt = Infinity; this.hunt.warn(); }
    this.hunt.move(dt);
    this.fx.move(dt);
    if (this.nugget.visible) {
      this.rise = min(1, this.rise + dt * 0.5);
      this.nugget.position.y = this.valley.height(this.nugget.position.x, this.nugget.position.z) + 0.3 + this.rise * 3;
      this.nugget.rotation.y += dt * 1.5;
    }
    if (this.talk && (this.clock > this.talk.until || hypot(this.talk.body.stand.position.x - you.x, this.talk.body.stand.position.z - you.z) > 4.5)) { this.talk = null; stopVoice(); }
    if (this.hunt.active && this.hidden !== was) this.redraw();
    const before = this.day;
    this.day = ((this.day ?? 0.1) + dt / DAY_LENGTH) % 1;
    if (before <= EVENING && this.day > EVENING && !this.danger) this.fx.pop('The sun is low. Rest or play a tune at your camp', you.x, you.at.y + 2.6, you.z);
    if (this.clock > this.turnAt && !this.chased && !this.panning && !this.talk && this.faintAt === null) this.yearDone();
  }
  pose(t) {
    const { you } = this;
    if (this.trip) return this.trip.pose(t);
    const { steed } = this;
    steed.pose(t, you);
    you.seat = steed.ridden ? SEAT + steed.lift : 0;
    this.swing.pose();
    you.lean = this.swing.on ? -this.swing.a : 0;
    you.pose(t, this.swing.on ? { action: 'hang', t: this.swing.v } : this.oath.on ? { action: this.oath.option === 'join' ? 'kneel' : 'idle', t } : this.ending.on ? { action: this.ending.mine, t } : this.haul.on ? { action: 'heave', t: 0.4 - this.haul.tug * 0.8 } : steed.ridden ? { action: 'ride', t } : this.faintAt !== null ? { action: 'faint', t } : this.evening.on ? { action: 'squeeze', t } : this.panning ? (this.game.s.cradle ? { action: 'rock', t: (this.panning.t * ROCKING) / 4.2 } : { action: 'pan', t: this.panning.n * 0.32 + t * 0.25 }) : this.dog.happy > 0.4 ? { action: 'pat', t } : this.hunt.active && this.hidden ? { action: 'hide', t } : null);
    for (const w of this.staff) if (hypot(w.at[0] - you.x, w.at[1] - you.z) < 24 && !(this.race.state === 'run' && w === this.race.runner)) w.body.pose(steps(w, t));
    const grey = Math.round(this.weather.much * 20) / 20;
    if (Math.abs(this.day - (this.lit ?? 9)) > 0.002 || grey !== this.grey) this.valley.daylight((this.lit = this.day), (this.grey = grey));
    this.weather.pose(this.clock, this.view.camera);
    this.race.pose();
    this.evening.pose();
    this.birds.pose(t);
    this.sheep.pose(t);
    this.magpie.pose(t);
    this.newcomer.pose(t);
    this.yabbies.pose(t);
    this.bow.pose();
    this.dog.pose(t);
    this.pointer.pose(t, you, this.guide.arrow || this.race.on || this.game.s.starving !== null ? this.target : null, (x, z) => this.valley.height(x, z));
    this.hunt.pose(t);
    this.gang.pose(t);
    this.valley.pose(t);
  }
}
Object.assign(Play.prototype, dealings, extras, trouble);
