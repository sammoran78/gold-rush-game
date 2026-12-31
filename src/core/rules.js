// The rules of the game, with no graphics, sound or page in them, so they can be tested on their own.
import { BADGES, badges } from './badges.js';
import { CHAPTERS, STEEL, CRADLE, LICENCE, RIGHT } from './chapters.js';
import { FOODS, served, FULL, WEAKEST, DIG, DIG_STEEL, DIG_FIRST, HUNGER, HUNGRY, STARVE, RESTED } from './food.js';
import { FINDS, findsIn } from './finds.js';
import { WARES } from './wares.js';
import { waiting, priceOf } from './dilemmas.js';
import { SCALES } from './scales.js';
import { YABBIES, YABBY } from './creek.js';
import { HOMES, HORSE, HORSE_FROM } from './home.js';

export const STORE_PRICE = 7, CITY_PRICE = 9; // pence a speck, about £3 and £3 15s an ounce; estimates
export const ESCORT_FEE = 12, ESCORT_TIME = 45; // sourced: 1s an ounce. The wait is made up for play
export const MONTH = 4; // a licence lasts four hunts; made up for play
export const FINE = 1200; // sourced: up to £5

const KEPT = ['gold', 'steel', 'cradle', 'escort', 'coach', 'sign', 'bedrock', 'right', 'shaft', 'nugget', 'letter', 'country', 'support']; // events that go in your story

const fresh = () => ({
  chapter: 0, load: 0, inLoad: 0, specks: 0, pence: 0, found: 0,
  steel: false, cradle: false, licence: 0, right: false, sent: null, choice: null, finished: false,
  finds: [], stars: {}, diary: [], perfect: 0, streak: 0, dug: 0, owned: [], wearing: {}, home: 0, sales: 0, fines: 0,
  energy: FULL, health: FULL, starving: null, over: false, helped: false, chosen: {}, yabbies: {}, river: false, told: false, records: {}, rule: null, names: {}, horse: false,
  progress: {}, seen: [],
});
const CHEAPEST = Math.min(...Object.values(FOODS).map((f) => f.price));

export class Game {
  constructor(saved) {
    this.s = { ...fresh(), ...saved };
    this.listeners = {};
    if (!this.s.start) this.remember();
  }
  remember() { this.s.start = null; this.s.start = JSON.stringify(this.s); } // so you can try this year again
  on(name, fn) { (this.listeners[name] ??= []).push(fn); return this; }
  emit(name, data) { for (const fn of this.listeners[name] ?? []) fn(data); }

  // ---- Where you are in the story
  get chapter() { return CHAPTERS[this.s.chapter]; }
  get year() { return this.chapter.year; }
  get full() { return this.s.cradle ? 10 : 5; }
  get swirls() { return this.s.cradle ? 8 : 12; }
  get fee() { return ESCORT_FEE * Math.ceil(this.s.specks / 100); }
  count(goal) { return Math.min(goal.count ?? 1, this.s.progress[goal.id] ?? 0); }
  done(goal) { return this.count(goal) >= (goal.count ?? 1); }
  open(goal) { return !goal.last || this.chapter.goals.every((g) => g.last || this.done(g)); }
  /** The first goal still to do, which the hint is about. */
  get goal() { return this.chapter.goals.find((g) => !this.done(g)); }
  /** Whether the story has got as far as this goal, so new things can arrive one by one. */
  reached(id) {
    const at = CHAPTERS.findIndex((c) => c.goals.some((g) => g.id === id)), goals = this.chapter.goals;
    if (at !== this.s.chapter) return at < this.s.chapter;
    return !this.goal || goals.findIndex((g) => g.id === id) <= goals.indexOf(this.goal);
  }
  get goals() { return this.chapter.goals.map((g) => ({ ...g, have: this.count(g), need: g.count ?? 1, done: this.done(g), open: this.open(g) })); }
  get chapterDone() { return this.chapter.goals.every((g) => this.done(g)); }

  // Count something towards this year's goals. `who` makes sure the same person only counts once.
  track(event, n = 1, who) {
    if (KEPT.includes(event) && !(event === 'gold' && this.s.diary.some((d) => d.id === 'gold'))) this.did(event);
    if (who !== undefined) {
      const key = `${this.year}:${event}:${who}`;
      if (this.s.seen.includes(key)) return;
      this.s.seen.push(key);
    }
    for (const g of this.chapter.goals) {
      if (g.on !== event || this.done(g) || !this.open(g)) continue;
      this.s.progress[g.id] = (this.s.progress[g.id] ?? 0) + n;
      if (this.done(g)) this.emit('goal', g);
    }
    this.emit('change');
    if (this.chapterDone) this.emit('chapterDone', this.chapter);
  }
  // Write something you did into your story, once a year at most. The words are in diary.js.
  did(id) {
    if (this.s.diary.some((d) => d.id === id && d.year === this.year)) return;
    const first = !this.s.diary.some((d) => d.id === id);
    this.s.diary = [...this.s.diary, { year: this.year, id }];
    const badge = first && BADGES.find((b) => b.id === id);
    if (badge) this.emit('badge', badge);
  }
  get badges() { return badges(this.s, FINDS.length); }
  wants(event) { return this.chapter.goals.some((g) => g.on === event && !this.done(g) && this.open(g)); }
  seen(event, who) { return this.s.seen.includes(`${this.year}:${event}:${who}`); }

  advance() {
    if (!this.chapterDone || this.s.over) return false;
    if (this.s.chapter === CHAPTERS.length - 1) { this.s.finished = true; this.emit('change'); return false; }
    this.escortBack();
    this.s.stars = { ...this.s.stars, [this.year]: this.stars.filter((x) => x.won).length };
    this.s.perfect = this.s.dug = this.s.fines = 0;
    this.s.chapter++;
    this.s.licence = 0;
    this.s.energy = this.s.health = Math.max(RESTED, this.s.health); // a good rest between chapters
    this.s.starving = null;
    this.remember();
    this.emit('year', this.chapter);
    this.emit('change');
    return true;
  }
  // Start at any year, with what you would have earned by then.
  static at(year) {
    const chapter = CHAPTERS.findIndex((c) => c.year === year);
    if (chapter < 0) throw new Error(`No chapter for ${year}`);
    const progress = {};
    for (const c of CHAPTERS.slice(0, chapter)) for (const g of c.goals) progress[g.id] = g.count ?? 1;
    return new Game({ chapter, progress, steel: chapter > 0, cradle: chapter > 1, home: chapter > 1 ? 1 : 0, right: chapter > 4, pence: chapter * 40, found: chapter * 45 });
  }

  // ---- Extras: buried finds, stars and things to wear
  found(id) { // true the first time
    if (this.s.finds.includes(id)) return false;
    this.s.finds = [...this.s.finds, id];
    this.track('find');
    if (this.s.finds.length === FINDS.length) this.emit('badge', BADGES.find((b) => b.id === 'finds'));
    return true;
  }
  get buried() { return findsIn(this.year).filter((f) => !this.s.finds.includes(f.id)); }
  get stars() { // three to win each year
    const all = findsIn(this.year).length;
    return [
      { text: 'Finish the year’s goals', won: this.chapterDone },
      { text: `Dig up ${all} buried finds (${all - this.buried.length}/${all})`, won: !this.buried.length },
      { text: 'Wash a bucket perfectly', won: this.s.perfect > 0 },
    ];
  }
  owns(id) { return this.s.owned.includes(id); }
  wear(id) { // buy it if you need to, then put it on
    const w = WARES[id];
    if (!this.owns(id) && !this.buy(w.price, () => (this.s.owned = [...this.s.owned, id]), 'wares')) return false;
    this.s.wearing = { ...this.s.wearing, [w.slot]: id };
    this.emit('change');
    return true;
  }

  // ---- Your camp
  get nextHome() { return HOMES[this.s.home + 1] ?? null; }
  build() { return !!this.nextHome && this.buy(this.nextHome.price, () => { this.s.home++; this.did(`home${this.s.home}`); }, 'home'); }
  rest() { // sleep until morning; you can't sleep on an empty stomach
    if (this.s.starving !== null || this.s.over) return false;
    this.s.energy = Math.min(this.s.health, this.s.energy + HOMES[this.s.home].rest);
    this.escortBack();
    this.emit('change');
    return true;
  }
  reward(pence) { this.earn(pence); }
  cheerUp(n) { this.s.energy = Math.min(this.s.health, this.s.energy + n); this.emit('change'); }

  // ---- The creek
  get yabbies() { return Math.max(0, (YABBIES[this.year] ?? 0) - (this.s.yabbies[this.year] ?? 0)); }
  catchYabby() {
    if (!this.yabbies) return false;
    this.s.yabbies = { ...this.s.yabbies, [this.year]: (this.s.yabbies[this.year] ?? 0) + 1 };
    if (this.s.starving !== null) this.s.starving = null;
    this.cheerUp(YABBY);
    if (Object.values(this.s.yabbies).reduce((a, b) => a + b) >= 3) this.did('yabbies');
    return true;
  }

  // ---- Food and hunger
  get hungry() { return this.s.energy < HUNGRY; }
  get pace() { return (this.s.energy <= 0 ? 0.7 : 1) * (this.owns('boots') ? 1.1 : 1); } // running
  get strength() { return this.hungry ? 0.65 : 1; } // digging
  work() { // one swing of the shovel; false when you have nothing left
    if (this.s.energy <= 0 || this.s.over) return false;
    this.tire(this.s.steel ? DIG_STEEL : this.s.chapter ? DIG : DIG_FIRST);
    return true;
  }
  tire(n) {
    const s = this.s, before = Math.ceil(s.energy);
    s.energy = Math.max(0, s.energy - n);
    if (s.energy <= 0 && s.starving === null) { s.starving = STARVE; this.did('hungry'); this.emit('starving'); }
    if (Math.ceil(s.energy) !== before) this.emit('change');
  }
  eat(id) {
    const f = FOODS[id], s = this.s;
    if (s.pence < f.price || !served(id, this.year)) return false;
    s.pence -= f.price;
    s.health = Math.min(FULL, Math.max(WEAKEST, s.health + f.health));
    s.energy = Math.min(s.health, s.energy + f.energy);
    s.starving = null;
    this.track('meal');
    return true;
  }
  // ---- Hard choices, and how they come back to you
  get waiting() { return waiting(this.s, this.year); }
  decide(id, option) {
    this.s.chosen = { ...this.s.chosen, [id]: { option } };
    this.did(`${id}:${option}`);
    this.earn(priceOf(id, option));
  }
  hear({ id, pence }) {
    this.s.chosen = { ...this.s.chosen, [id]: { ...this.s.chosen[id], told: true } };
    this.earn(pence);
  }
  // Starving with nothing to sell? The storekeeper gives you one free meal in the whole game.
  get kindness() { const { s } = this; return s.starving !== null && !s.helped && !s.specks && s.pence < CHEAPEST; }
  acceptHelp() {
    if (!this.kindness) return false;
    Object.assign(this.s, { helped: true, starving: null, energy: 45 });
    this.did('helped');
    this.emit('change');
    return true;
  }
  passOut() {
    this.s.over = true;
    this.s.starving = null;
    this.emit('over');
  }
  retry() { const { start } = this.s; this.s = { ...fresh(), ...JSON.parse(start), start }; this.emit('change'); }
  restart() { this.s = fresh(); this.remember(); this.emit('change'); }

  // ---- Digging and washing
  dig(specks) { // one shovelful into the bucket
    if (this.s.load >= this.full) return false;
    this.s.load++;
    this.s.dug++;
    this.s.inLoad += specks;
    this.emit('change');
    return true;
  }
  wash(perfect = false) { // a perfect wash catches a little more, and more again for each one in a row
    this.s.streak = perfect ? this.s.streak + 1 : 0;
    const n = this.s.inLoad && this.s.inLoad + (perfect ? Math.min(5, 1 + this.s.streak) : 0);
    if (perfect && n) this.s.perfect++;
    this.record('streak', this.s.streak);
    if (this.s.streak === 3) this.did('streak');
    this.s.load = this.s.inLoad = 0;
    this.s.specks += n;
    this.s.found += n;
    if (n) this.track('gold', n);
    this.emit('change');
    return n;
  }

  // You and your mate share what comes up the shaft. Returns your half.
  share(specks) {
    const mine = Math.ceil(specks / 2);
    this.s.specks += mine;
    this.s.found += mine;
    if (mine) { this.track('gold', mine); this.track('shaft'); }
    this.emit('change');
    return mine;
  }

  // ---- Selling
  // What the storekeeper says your gold weighs, or null when nobody makes a fuss of it.
  weigh(luck = Math.random()) {
    const { specks } = this.s;
    if (this.year < SCALES.from || specks < SCALES.least || ++this.s.sales % SCALES.every) return null;
    return luck < SCALES.cheat ? specks - Math.ceil(specks * SCALES.short) : specks;
  }
  // You asked to check the scales. Returns whether you caught them out.
  checkScales(said) {
    const right = said < this.s.specks;
    if (right) this.did('scales');
    this.earn(right ? SCALES.sorry : -Math.min(SCALES.bother, this.s.pence));
    return right;
  }
  sellStore(said = this.s.specks) {
    this.take();
    const got = said * STORE_PRICE;
    this.earn(got);
    if (got) this.track('sale');
    return got;
  }
  sellCity() {
    const got = this.take() * CITY_PRICE;
    this.earn(got);
    if (got) this.track('coach');
    return got;
  }
  sendEscort() { // safe but slow
    const pence = this.s.specks * CITY_PRICE - this.fee;
    if (pence <= 0 || this.s.sent) return 0;
    this.take();
    this.s.sent = { pence, left: ESCORT_TIME };
    this.track('escort');
    return pence;
  }
  escortBack() {
    if (!this.s.sent) return 0;
    const { pence } = this.s.sent;
    this.s.sent = null;
    this.earn(pence);
    this.emit('escortBack', pence);
    return pence;
  }
  tick(dt) {
    const { s } = this;
    if (s.over) return;
    if (s.sent && (s.sent.left -= dt) <= 0) this.escortBack();
    this.tire(HUNGER * dt);
    if (s.starving === null) return;
    const was = Math.ceil(s.starving);
    if ((s.starving -= dt) <= 0) this.passOut();
    else if (Math.ceil(s.starving) !== was) this.emit('change');
  }
  take() { const n = this.s.specks; this.s.specks = 0; return n; }
  earn(pence) { this.s.pence += pence; this.emit('change'); }
  robbed() { this.did('robbed'); const n = Math.ceil(this.s.specks / 2); this.s.specks -= n; this.emit('change'); return n; } // the rest is hidden in your boot

  // ---- Buying
  buy(price, set, event) {
    if (this.s.pence < price) return false;
    this.s.pence -= price;
    set();
    this.track(event);
    return true;
  }
  buyHorse() { return this.year >= HORSE_FROM && !this.s.horse && this.buy(HORSE, () => { this.s.horse = true; this.did('horse'); }, 'horse'); }
  buySteel() { return this.buy(STEEL, () => (this.s.steel = true), 'steel'); }
  buyCradle() { return this.buy(CRADLE, () => (this.s.cradle = true), 'cradle'); }
  get licenceFee() { return LICENCE[this.year] ?? 0; } // nobody needs one after 1854
  buyLicence() {
    if (!this.licenceFee || this.s.licence || !this.buy(this.licenceFee, () => { this.s.licence = MONTH; this.did('licence'); }, 'licence')) return false;
    this.track('safe');
    return true;
  }
  /** Whether you ought to have one by now. In 1851 you get time to settle in; after that troopers may check at any time, so it is from day one. */
  get needsLicence() { return this.licenceFee > 0 && !this.s.licence && (this.year > 1851 || this.reached('licence-1851')); }
  buyRight() { return this.buy(RIGHT, () => (this.s.right = true), 'right'); }

  // ---- Licence hunts
  caught() { // you always keep a shilling, and before 1854 or after the first fine you keep two thirds, so that you can still save for a licence
    const { pence, fines } = this.s, took = Math.max(0, Math.min(pence - 12, fines || this.year < 1854 ? Math.floor(pence / 3) : FINE));
    this.did('caught');
    if (took) this.s.fines++;
    this.s.pence -= took;
    this.emit('change');
    return took;
  }
  huntOver(wasCaught) { // returns what happened
    if (this.s.licence) { this.s.licence--; this.emit('change'); return this.s.licence ? 'checked' : 'expired'; }
    if (wasCaught) return 'caught';
    this.did('escaped');
    this.track('safe');
    return 'escaped';
  }
  record(id, n) { // true if it beats your best
    if (n <= (this.s.records[id] ?? 0)) return false;
    this.s.records = { ...this.s.records, [id]: n };
    return true;
  }
  vote(rule) { // only with a miner’s right
    if (!this.s.right || !this.wants('vote')) return false;
    this.s.rule = rule;
    this.did(rule);
    this.track('vote');
    return true;
  }
  choose(option) { this.s.choice = option; this.did(option); this.track('choice'); }

  // ---- What to do next: [one line of advice, the place it means]
  get hint() { return this.next[0].replace(/your dog/i, (it) => this.s.names.dog ?? it); }
  name(pet, name) { this.s.names = { ...this.s.names, [pet]: name }; this.emit('change'); }
  get next() {
    const { s } = this;
    if (this.kindness) return ['You’re starving! Ask the storekeeper for help', 'keeper'];
    if (this.hungry) {
      if (s.pence >= CHEAPEST) return ['You’re getting hungry. Buy some food', this.year >= 1852 && s.pence >= FOODS.stew.price ? 'gardener' : 'keeper'];
      if (s.specks) return ['You’re getting hungry. Sell your gold and buy food', 'keeper'];
      if (s.inLoad) return ['You’re getting hungry. Wash your dirt and hope for gold', 'creek'];
    }
    const { goal } = this;
    if (!goal) return [this.year === 1858 ? 'Dig, wash and sell as much gold as you like' : 'Explore, or press Next year when you’re ready'];
    if (goal.on === 'gold' || goal.on === 'sale' || goal.cost > s.pence || goal.gold > s.specks || goal.on === 'safe') {
      if (s.load >= this.full) return ['Your bucket is full. Wash it in the creek', 'creek'];
      if (s.specks >= 5 && (goal.cost > s.pence || goal.on === 'sale')) return ['Take your gold to the general store', 'keeper'];
      if (goal.on === 'safe') return [goal.hint];
      return [s.inLoad ? 'There’s gold in that dirt! Fill your bucket' : 'Look for a glint in the ground. Your dog can sniff out gold too'];
    }
    return [goal.hint, goal.to];
  }
}
