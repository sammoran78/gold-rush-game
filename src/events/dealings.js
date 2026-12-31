// Talking, trading, eating, dressing and building: what happens when you press E near someone.
// These are methods of Play, kept apart so each file has one job.
import { HILL, HOME } from '../world/terrain.js';
import { STEEL, CRADLE, LICENCE_SOURCE, RIGHT, EUREKA, VOTE } from '../core/chapters.js';
import { FOODS, served } from '../core/food.js';
import { taleOf } from '../core/tales.js';
import { WARES } from '../core/wares.js';
import { Descent } from './descent.js';
import { Ride } from './ride.js';
import { SCALES } from '../core/scales.js';
import { NAMES } from '../core/names.js';
import { MONEY } from '../core/words.js';
import { HOMES, HORSE, HORSE_FROM } from '../core/home.js';
import { after } from '../ui/timers.js';
import { money, ounces, spoken } from '../core/money.js';
import { GOLD, DUST } from '../ui/effects.js';
import { banner, bump } from '../ui/hud.js';
import { play } from '../ui/sound.js';

const { sin, cos, atan2 } = Math;
export const EVENING = 0.6; // when you can turn in for the night

// What the licence costs you, year by year
const PAPER = {
  1851: 'You paid for half a month, but only about nine days of September are left. After that, it’s 30 shillings a month, whether you find gold or not. Many diggers are angry.',
  1852: 'Your old licence ran out, so that’s another 30 shillings for one month. A digger who finds nothing pays just as much as one who strikes it rich.',
  1853: 'Another 30 shillings for another month. Diggers without a licence can be fined or locked up, and many want the price cut.',
  1854: 'It now costs £1 for one month. You pay the same whether you find gold or not, and you still can’t vote.',
};

export const dealings = {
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
        ['Play a tune by the fire', () => this.evening.start(), { note: late ? 'The neighbours will come and dance' : 'Wait for evening', off: !late || !this.evening.ready || s.starving !== null }],
        ...(next ? [[`${next.name}, ${money(next.price)}`, () => {
          if (!game.build()) return play('no');
          valley.home(s.home);
          play('build');
          bump('cash');
          this.fx.burst(40, HOME.x, valley.height(HOME.x, HOME.z) + 1.2, HOME.z, GOLD, { up: 6, out: 4, size: 0.1 });
          const a = atan2(you.x - HOME.x, you.z - HOME.z); // step back from the new walls
          you.at.x = HOME.x + sin(a) * 2.9;
          you.at.z = HOME.z + cos(a) * 2.9;
          banner(`Your ${next.name.toLowerCase()}!`, 'Your camp is getting better');
        }, { note: next.note, off: s.pence < next.price }]] : []),
        ...(game.year >= HORSE_FROM && !s.horse ? [[`A horse, ${money(HORSE)}`, () => {
          if (!game.buyHorse()) return play('no');
          this.steed.show(true);
          play('cheer');
          bump('cash');
          this.christen('horse', 'Your own horse! What will you call it?', (name) => banner(`${name} is yours!`, `Stand beside ${name} and ${matchMedia('(pointer: coarse)').matches ? 'tap the button' : 'press E'} to ride`));
        }, { note: 'Ride fast and jump high', off: s.pence < HORSE }]] : []),
        ['Not now'],
      ],
    });
  },
  christen(pet, title, then) { // choose a name
    this.cards.show({ kind: 'menu names', title, text: '', buttons: NAMES[pet].map((name) => [name, () => { this.game.name(pet, name); then(name); }]) });
  },
  recruit(who) { // off they go to the claim, to wait for you there
    this.say(who.body, 'Count me in! See you at the red flag.', who.id + '-recruit');
    play('cheer');
    this.game.track('help', 1, who.id);
    const n = this.team++, a = [2.3, -2.3, 3.6][n] ?? 0, x = HILL.x + sin(a) * 3.4, z = HILL.z + cos(a) * 3.4;
    after(() => {
      if (this.game.year !== 1858) return;
      this.fx.burst(14, who.at[0], this.valley.height(who.at[0], who.at[1]) + 0.5, who.at[1], DUST, { up: 2.5, out: 1.5, size: 0.14, life: 0.7 });
      who.at = [x, z, atan2(HILL.x - x, HILL.z - z)];
      who.body.root.rotation.y = who.at[2];
      who.body.stand.position.set(x, this.valley.height(x, z), z);
      who.body.shadow.position.set(x, this.valley.height(x, z) + 0.04, z);
    }, 2200);
  },
  chat(who) { this.say(who.body, who.says[this.game.year], who.id + '-' + this.game.year); },
  hear(who, tale) { // part of someone's own story
    const { game } = this;
    play('speck', 2);
    this.cards.show({ title: tale.title, text: tale.text, more: tale.more, source: tale.source, buttons: [[tale.button ?? 'Carry on', () => { game.track('tale', 1, who.id); if (tale.on) game.track(tale.on); }]] });
  },
  buy(who, ok, thanks, tooDear, { success, refusal, sound = 'coin' } = {}) {
    if (!ok) { play('no'); return this.say(who.body, tooDear, refusal); }
    play(sound);
    bump('cash');
    this.fx.burst(30, this.you.x, this.you.at.y + 1.4, this.you.z, GOLD, { up: 6, out: 3, size: 0.09 });
    this.say(who.body, thanks, success);
    this.you.strong = this.game.s.steel;
  },
  sold(who, pence, words) {
    if (!this.game.s.told && pence) { // the first money you make
      this.game.s.told = true;
      this.cards.show({ title: `You earned ${money(pence)}`, text: MONEY.text, more: `So ${spoken(pence)}. A meal costs ${money(FOODS.damper.price)}.`, source: MONEY.source, buttons: [['Got it']] });
    }
    if (pence) {
      // The escort pays on return. The other buyers pay here and now.
      if (who.id === 'guard') play('coin');
      else { play('sale'); bump('cash'); }
      this.noticed();
    }
    this.say(who.body, words);
    return pence;
  },
  business(who) {
    const { game } = this, { s, year } = game;
    if (who.id === 'keeper' && game.kindness) return ['Ask for help', () => {
      game.acceptHelp();
      play('eat');
      bump('energy');
      this.say(who.body, 'You poor thing! Eat this. Just this once, mind. Sell me some gold and buy your own next time.', 'keeper-help');
    }];
    if (game.hungry && s.specks && who.id === 'keeper') return this.trade(who);
    const meal = who.sells && this.food(who), tale = taleOf(who.id, year);
    if (game.hungry && meal) return meal;
    if (tale && !this.danger && !game.seen('tale', who.id)) return [tale.on === 'support' ? 'Help Lee Wing' : 'Talk', () => this.hear(who, tale)];
    if (who.signs && game.wants('sign') && !game.seen('sign', who.id)) return ['Ask for a signature', () => { this.chat(who); play('speck', 2); game.track('sign', 1, who.id); }];
    if (who.digs && game.wants('help') && !game.seen('help', who.id)) return ['Ask them to join you', () => this.recruit(who)];
    if (who.id === 'keeper' && !s.specks) return meal;
    if (who.sells && who.id !== 'keeper' && s.energy < s.health - 15 && meal) return meal;
    switch (who.id) {
      case 'annie':
        return this.danger || !game.reached('gold-1852') ? null : ['Race Annie', () => this.race.start()];
      case 'winder':
        return year >= 1855 && this.clock > (this.trips.shaft?.readyAt ?? 0) && s.starving === null && !this.danger ? ['Go down the shaft', () => this.go('shaft', Descent)] : null;
      case 'keeper':
        return this.trade(who);
      case 'smith':
        if (!s.steel) return [`New steel, ${money(STEEL)}`, () => this.buy(who, game.buySteel(), 'There! She’ll cut through clay like butter.', `New steel is ${money(STEEL)}. Come back when you’ve sold some gold.`, { success: 'smith-steel', sound: 'forge' })];
        if (!s.cradle && year >= 1852) return [`Cradle, ${money(CRADLE)}`, () => this.buy(who, game.buyCradle(), 'Rock it like a baby and the gold stays behind.', `A cradle is ${money(CRADLE)}. It washes twice as much dirt.`, { success: 'smith-cradle', refusal: 'smith-cost' })];
        return null;
      case 'officer':
        if (game.licenceFee && !s.licence) return [`Licence, ${money(game.licenceFee)}`, () => {
          const ok = game.buyLicence();
          this.buy(who, ok, 'Keep it on you. A trooper may ask for it.', `That’s ${money(game.licenceFee)}, gold or no gold. No licence, no digging!`);
          if (ok) this.cards.show({ kind: 'paper', title: 'Your gold licence', text: PAPER[year], source: LICENCE_SOURCE, buttons: [['Keep it safe']] });
        }];
        if (year >= 1855 && !s.right) return [`Miner’s right, ${money(RIGHT)}`, () => {
          const ok = game.buyRight();
          this.buy(who, ok, 'That’s good for a whole year.', 'It’s one pound for the whole year. Come back when you have it.', { refusal: 'officer-cost' });
          if (ok) this.cards.show({ kind: 'paper', recording: 'officer-right', title: 'Your miner’s right', text: 'It costs £1 for a whole year, not a month. You may dig for gold, and now you have a vote.', buttons: [['Keep it safe']] });
        }];
        return null;
      case 'guard':
        if (!s.specks || s.sent) return null;
        return [`Send gold, fee ${money(game.fee)}`, () => {
          const got = game.sendEscort();
          if (!got) { play('no'); return this.say(who.body, 'The fee would eat all of that. Bring me more.', 'guard-fee'); }
          this.sold(who, got, `Locked in the strongbox. You’ll get ${money(got)} when we’re back.`);
        }];
      case 'buyer':
        if (s.specks) return ['Sell at the Melbourne price', () => { if (this.gang.active) this.gang.flee(); const got = game.sellCity(); this.sold(who, got, `You made it! ${money(got)}, the full Melbourne price.`); }];
        return game.reached('letter') && !this.danger && this.clock > (this.trips.coach?.readyAt ?? 0) ? ['Drive the coach', () => this.go('coach', Ride)] : null;
      default: return null;
    }
  },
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
  },
  // Buy a meal: straight away if they sell one thing, or from a list.
  food(who) {
    const { game } = this, list = who.sells.filter((id) => served(id, game.year));
    if (!list.length) return null;
    const eat = (id) => () => {
      if (!game.eat(id)) { play('no'); return this.say(who.body, `That’s ${money(FOODS[id].price)}. Come back when you have it.`); }
      play('eat');
      bump('energy');
      if (FOODS[id].health > 0) this.say(who.body, 'That’ll do you good.');
      else if (game.s.health < 70) this.say(who.body, 'You look poorly. You need fresh food, not more mutton.', 'keeper-food');
      else this.say(who.body, 'There you are. Eat up.', 'keeper-eat');
    };
    if (who.id !== 'keeper') return [`${FOODS[list[0]].name}, ${money(FOODS[list[0]].price)}`, eat(list[0])];
    return ['Buy food and clothes', () => this.cards.show({
      kind: 'menu', title: 'General store', recording: 'keeper-' + game.year, text: `“${who.says[game.year]}” You have ${money(game.s.pence)}.`,
      buttons: [...list.map((id) => { const f = FOODS[id]; return [`${f.name}, ${money(f.price)}`, eat(id), { note: f.note, off: game.s.pence < f.price }]; }), ['Clothes and boots', () => this.wares(who)], ['Not now']],
    })];
  },
  wares(who) {
    const { game } = this, { wearing } = game.s;
    const pick = (id) => () => {
      if (!game.wear(id)) return play('no');
      play('coin');
      bump('cash');
      this.dress();
      this.fx.burst(24, this.you.x, this.you.at.y + 1.2, this.you.z, GOLD, { up: 5, out: 2.4, size: 0.08 });
      if (id === 'top') this.say(who.body, 'Well, look at you!', 'keeper-hat');
      else if (id === 'bandana') this.say(who.body, 'Your dog looks very fine.', 'keeper-dog');
      else this.say(who.body, 'That suits you.', 'keeper-wear');
    };
    this.cards.show({
      kind: 'menu wares', title: 'Clothes and boots', text: `You have ${money(game.s.pence)}.`,
      buttons: [...Object.entries(WARES).map(([id, w]) => {
        const on = wearing[w.slot] === id, own = game.owns(id);
        return [`${w.name}${own ? '' : `, ${money(w.price).replaceAll(' ', '\u00a0')}`}`, pick(id), { note: on ? 'Wearing it' : own ? 'Yours. Put it on' : w.note, off: on || (!own && game.s.pence < w.price) }];
      }), ['Not now']],
    });
  },
  vote() {
    const { game } = this;
    if (!game.s.right) { play('no'); return banner('You need a miner’s right', 'Buy one from the commissioner to get your vote'); }
    const pick = (rule) => () => {
      game.vote(rule);
      this.spots.reset(null, rule);
      this.dog.spot = null;
      play('cheer');
      for (const w of this.staff) if (w.id.startsWith('crowd')) w.body.action = 'dance';
      this.cards.show({ title: 'The hands are counted', text: VOTE.after[rule], more: VOTE.real, sources: VOTE.sources, buttons: [['Carry on']] });
    };
    this.cards.show({ kind: 'menu', title: VOTE.title, text: VOTE.text, buttons: Object.entries(VOTE.options).map(([k, [label, note]]) => [label, pick(k), { note }]) });
  },
  meeting() {
    const pick = (option) => () => this.oath.start(option, () => {
      this.cards.show({ title: 'The Eureka Stockade', text: EUREKA.after[option], more: EUREKA.real, source: EUREKA.source, buttons: [['Carry on', () => this.game.choose(option)]] });
    });
    this.cards.show({ title: EUREKA.title, text: EUREKA.text, buttons: Object.entries(EUREKA.options).map(([k, label]) => [label, pick(k)]) });
  },
};
