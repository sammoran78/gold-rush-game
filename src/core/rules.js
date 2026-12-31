// The rules of the game, with no graphics, sound or page in them, so they can be tested on their own.
import { CHAPTERS, STEEL, CRADLE, LICENCE, RIGHT } from './chapters.js';

export const STORE_PRICE = 7, CITY_PRICE = 9; // pence a speck, about £3 and £3 15s an ounce; estimates
export const ESCORT_FEE = 12, ESCORT_TIME = 45; // sourced: 1s an ounce. The wait is made up for play
export const MONTH = 4; // a licence lasts four hunts; made up for play
export const FINE = 1200; // sourced: up to £5

const fresh = () => ({
  chapter: 0, load: 0, inLoad: 0, specks: 0, pence: 0, found: 0,
  steel: false, cradle: false, licence: 0, right: false, sent: null, choice: null, finished: false,
  progress: {}, seen: [],
});

export class Game {
  constructor(saved) {
    this.s = { ...fresh(), ...saved };
    this.listeners = {};
  }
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
  get goals() { return this.chapter.goals.map((g) => ({ ...g, have: this.count(g), need: g.count ?? 1, done: this.done(g), open: this.open(g) })); }
  get chapterDone() { return this.chapter.goals.every((g) => this.done(g)); }

  // Count something towards this year's goals. `who` makes sure the same person only counts once.
  track(event, n = 1, who) {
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
  wants(event) { return this.chapter.goals.some((g) => g.on === event && !this.done(g) && this.open(g)); }
  seen(event, who) { return this.s.seen.includes(`${this.year}:${event}:${who}`); }

  advance() {
    if (!this.chapterDone) return false;
    if (this.s.chapter === CHAPTERS.length - 1) { this.s.finished = true; this.emit('change'); return false; }
    this.escortBack();
    this.s.chapter++;
    this.s.licence = 0;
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
    return new Game({ chapter, progress, steel: chapter > 0, cradle: chapter > 1, right: chapter > 4, pence: chapter * 40, found: chapter * 45 });
  }

  // ---- Digging and washing
  dig(specks) { // one shovelful into the bucket
    if (this.s.load >= this.full) return false;
    this.s.load++;
    this.s.inLoad += specks;
    this.emit('change');
    return true;
  }
  wash() {
    const n = this.s.inLoad;
    this.s.load = this.s.inLoad = 0;
    this.s.specks += n;
    this.s.found += n;
    if (n) this.track('gold', n);
    this.emit('change');
    return n;
  }

  // ---- Selling
  sellStore() {
    const got = this.take() * STORE_PRICE;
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
  tick(dt) { if (this.s.sent && (this.s.sent.left -= dt) <= 0) this.escortBack(); }
  take() { const n = this.s.specks; this.s.specks = 0; return n; }
  earn(pence) { this.s.pence += pence; this.emit('change'); }
  robbed() { const n = this.take(); this.emit('change'); return n; }

  // ---- Buying
  buy(price, set, event) {
    if (this.s.pence < price) return false;
    this.s.pence -= price;
    set();
    this.track(event);
    return true;
  }
  buySteel() { return this.buy(STEEL, () => (this.s.steel = true), 'steel'); }
  buyCradle() { return this.buy(CRADLE, () => (this.s.cradle = true), 'cradle'); }
  buyLicence() { return this.buy(LICENCE, () => (this.s.licence = MONTH), 'safe'); }
  buyRight() { return this.buy(RIGHT, () => (this.s.right = true), 'right'); }

  // ---- Licence hunts
  caught() { const took = Math.min(this.s.pence, FINE); this.s.pence -= took; this.emit('change'); return took; }
  huntOver(wasCaught) { // returns what happened
    if (this.s.licence) { this.s.licence--; this.emit('change'); return this.s.licence ? 'checked' : 'expired'; }
    if (wasCaught) return 'caught';
    this.track('safe');
    return 'escaped';
  }
  choose(option) { this.s.choice = option; this.track('choice'); }

  // ---- What to do next, in one line
  get hint() {
    const { s } = this, goal = this.chapter.goals.find((g) => !this.done(g) && this.open(g));
    if (!goal) return 'Dig, wash and sell as much gold as you like';
    if (goal.on === 'gold' || goal.on === 'sale' || goal.cost > s.pence || goal.gold > s.specks || goal.on === 'safe') {
      if (s.load >= this.full) return 'Your bucket is full. Wash it in the creek';
      if (s.specks >= 5 && (goal.cost > s.pence || goal.on === 'sale')) return 'Take your gold to the general store';
      if (goal.on === 'safe') return goal.hint;
      return s.inLoad ? 'There’s gold in that dirt! Fill your bucket' : 'Follow your dog and dig where it barks';
    }
    return goal.hint;
  }
}
