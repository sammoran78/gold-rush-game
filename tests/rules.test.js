import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, ESCORT_TIME, FINE } from '../src/core/rules.js';
import { CHAPTERS } from '../src/core/chapters.js';
import { money } from '../src/core/money.js';
import { save, load } from '../src/core/save.js';

const gold = (g, n) => { g.dig(n); return g.wash(); };

test('old money reads the way it was written', () => {
  assert.equal(money(0), '0d');
  assert.equal(money(30), '2s 6d');
  assert.equal(money(240), '£1');
  assert.equal(money(501), '£2 1s 9d');
});

test('every goal can be reached and every real event names a source', () => {
  const events = new Set(['gold', 'sale', 'steel', 'cradle', 'escort', 'bedrock', 'sign', 'coach', 'safe', 'choice', 'right', 'story', 'nugget']);
  const ids = CHAPTERS.flatMap((c) => c.goals.map((g) => g.id));
  assert.equal(new Set(ids).size, ids.length);
  CHAPTERS.forEach((c, i) => {
    assert.ok(!i || c.year > CHAPTERS[i - 1].year);
    assert.match(c.real.source[1], /^https:/);
    for (const g of c.goals) assert.ok(events.has(g.on), g.on);
  });
});

test('a bucket holds only so much, and a cradle doubles it', () => {
  const g = new Game();
  for (let i = 0; i < 5; i++) assert.ok(g.dig(1));
  assert.equal(g.dig(9), false);
  assert.equal(g.wash(), 5);
  g.s.cradle = true;
  assert.equal(g.full, 10);
});

test('the store pays at once, the escort pays more but later', () => {
  const g = Game.at(1852);
  g.s.pence = 0;
  gold(g, 10);
  assert.equal(g.sellStore(), 70);
  gold(g, 30);
  assert.equal(g.sendEscort(), 30 * 9 - 12);
  assert.equal(g.s.pence, 70);
  g.tick(ESCORT_TIME - 1);
  assert.equal(g.s.pence, 70);
  g.tick(2);
  assert.equal(g.s.pence, 70 + 258);
  gold(g, 1);
  assert.equal(g.sendEscort(), 0, 'the fee would eat it');
  assert.equal(g.s.specks, 1, 'and you keep your gold');
});

test('you cannot buy what you cannot afford', () => {
  const g = new Game({ pence: 29 });
  assert.equal(g.buySteel(), false);
  assert.equal(g.s.pence, 29);
  g.earn(1);
  assert.ok(g.buySteel());
  assert.equal(g.s.pence, 0);
});

test('the same person signs only once', () => {
  const g = Game.at(1853);
  g.track('sign', 1, 'smith');
  g.track('sign', 1, 'smith');
  assert.equal(g.goals.find((x) => x.id === 'petition').have, 1);
});

test('licence hunts: caught, escaped, and shown a licence', () => {
  const g = Game.at(1854);
  g.s.pence = FINE + 5;
  assert.equal(g.caught(), FINE);
  assert.equal(g.huntOver(true), 'caught');
  assert.ok(g.wants('safe'));
  assert.equal(g.huntOver(false), 'escaped');
  assert.ok(!g.wants('safe'));
  g.s.licence = 1;
  assert.equal(g.huntOver(false), 'expired');
});

test('the Eureka meeting waits for the other goals', () => {
  const g = Game.at(1854);
  g.choose('join');
  assert.equal(g.chapterDone, false);
  g.track('safe');
  gold(g, 20);
  assert.ok(g.wants('choice'));
  g.choose('stay');
  assert.ok(g.chapterDone);
});

test('the whole story can be played from 1851 to 1858', () => {
  const g = new Game(), years = [];
  let ends = 0;
  g.on('chapterDone', () => ends++);
  for (let i = 0; i < CHAPTERS.length; i++) {
    years.push(g.year);
    assert.equal(g.advance(), false, 'not before the goals are done');
    for (const goal of g.chapter.goals) for (let n = 0; !g.done(goal); n++) g.track(goal.on, goal.on === 'gold' ? 5 : 1, goal.on === 'sign' || goal.on === 'story' ? n : undefined);
    if (i < CHAPTERS.length - 1) assert.ok(g.advance());
  }
  assert.deepEqual(years, [1851, 1852, 1853, 1854, 1855, 1858]);
  assert.equal(ends, 6);
  g.advance();
  assert.ok(g.s.finished);
});

test('moving on a year pays out gold still with the escort', () => {
  const g = Game.at(1852);
  g.s.pence = 0;
  g.s.cradle = true;
  g.track('cradle');
  gold(g, 30);
  g.sendEscort();
  assert.ok(g.advance());
  assert.equal(g.s.pence, 258);
});

test('hints follow what you are carrying', () => {
  const g = new Game();
  assert.match(g.hint, /dog/);
  for (let i = 0; i < 5; i++) g.dig(2);
  assert.match(g.hint, /creek/);
  g.wash();
  assert.match(g.hint, /store/);
  g.sellStore();
  assert.match(g.hint, /shovel maker/);
});

test('progress is saved, and a damaged save is ignored', () => {
  const box = new Map(), store = { setItem: (k, v) => box.set(k, v), getItem: (k) => box.get(k) ?? null };
  assert.equal(load(6, store), null);
  const g = Game.at(1853);
  assert.ok(save(g.s, store));
  assert.deepEqual(load(6, store), JSON.parse(JSON.stringify(g.s)));
  store.setItem('gold-rush-1', '{"chapter":99}');
  assert.equal(load(6, store), null);
  store.setItem('gold-rush-1', 'nonsense');
  assert.equal(load(6, store), null);
  assert.equal(save(g.s, { setItem() { throw new Error('refused'); } }), false);
});
