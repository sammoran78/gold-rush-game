import test from 'node:test';
import assert from 'node:assert/strict';
import { TALES } from '../src/core/tales.js';
import { records } from '../src/core/records.js';
import { story } from '../src/core/diary.js';
import { Game, ESCORT_TIME, FINE } from '../src/core/rules.js';
import { CHAPTERS } from '../src/core/chapters.js';
import { FOODS, STARVE, WEAKEST } from '../src/core/food.js';
import { FINDS, findsIn } from '../src/core/finds.js';
import { CAST, here } from '../src/actors/cast.js';
import { money, spoken } from '../src/core/money.js';
import { save, load } from '../src/core/save.js';

const gold = (g, n) => { g.dig(n); return g.wash(); };

test('old money reads the way it was written', () => {
  assert.equal(money(0), '0d');
  assert.equal(money(30), '2s 6d');
  assert.equal(money(240), '£1');
  assert.equal(money(501), '£2 1s 9d');
});

test('every goal can be reached and every real event names a source', () => {
  const events = new Set(['gold', 'sale', 'meal', 'steel', 'find', 'cradle', 'licence', 'escort', 'bedrock', 'sign', 'coach', 'safe', 'choice', 'right', 'letter', 'country', 'support', 'help', 'nugget', 'shaft', 'vote']);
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
  g.s.pence = 100;
  assert.equal(g.caught(), 88, 'you keep a shilling');
  assert.equal(g.caught(), 0);
  g.s.pence = 300;
  assert.equal(g.caught(), 100, 'later fines take a third');
  const rich = Game.at(1854);
  rich.s.pence = FINE + 50;
  assert.equal(rich.caught(), FINE);
  assert.equal(g.huntOver(true), 'caught');
  assert.ok(g.wants('safe'));
  assert.equal(g.huntOver(false), 'escaped');
  assert.ok(!g.wants('safe'));
  g.s.licence = 1;
  assert.equal(g.huntOver(false), 'expired');
});

test('the Eureka meeting waits for the other goals', () => {
  const g = Game.at(1854);
  assert.ok(!g.wants('choice'));
  gold(g, 30);
  assert.ok(!g.wants('choice'));
  g.track('safe');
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
    for (const goal of g.chapter.goals) for (let n = 0; !g.done(goal); n++) g.track(goal.on, goal.on === 'gold' ? 5 : 1, goal.on === 'sign' ? n : undefined);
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
  g.s.progress['licence-1852'] = 1;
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
  assert.match(g.hint, /food/);
  g.earn(100);
  g.eat('damper');
  assert.match(g.hint, /shovel maker/);
  g.s.energy = 10;
  assert.match(g.hint, /hungry/);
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

test('digging uses energy, and with none left you cannot dig', () => {
  const swings = (g) => { let n = 0; while (g.work()) n++; assert.equal(g.s.starving, STARVE); return n; };
  assert.equal(swings(new Game()), 36); // easier while you are learning
  assert.equal(swings(new Game({ chapter: 1, steel: false })), 25);
});

test('starving ends the game unless you eat in time', () => {
  const g = new Game({ pence: 100 });
  let over = 0;
  g.on('over', () => over++);
  while (g.work());
  g.tick(STARVE - 1);
  assert.ok(g.eat('damper'));
  assert.equal(g.s.starving, null);
  while (g.work());
  g.tick(STARVE + 1);
  assert.equal(over, 1);
  assert.ok(g.s.over);
  g.tick(100);
  assert.equal(over, 1, 'only once');
});

test('a poor diet weakens you and fresh food puts it right', () => {
  const g = Game.at(1852);
  g.s.pence = 10000;
  for (let i = 0; i < 20; i++) g.eat('mutton');
  assert.equal(g.s.health, WEAKEST);
  assert.equal(g.s.energy, WEAKEST, 'you cannot hold more than your health allows');
  g.eat('stew');
  g.eat('stew');
  assert.equal(g.s.health, 100);
});

test('food costs money, and Lee Wing arrives in 1852', () => {
  assert.equal(new Game({ pence: 5 }).eat('damper'), false);
  assert.equal(new Game({ pence: 500 }).eat('stew'), false);
});

test('after passing out you can try the year again as you began it', () => {
  const g = Game.at(1853);
  const { pence } = g.s;
  g.s.pence = 0;
  g.track('sign', 1, 'smith');
  g.passOut();
  g.retry();
  assert.equal(g.year, 1853);
  assert.equal(g.s.pence, pence);
  assert.equal(g.s.over, false);
  assert.equal(g.goals.find((x) => x.id === 'petition').have, 0);
  g.passOut();
  g.retry();
  assert.equal(g.s.pence, pence, 'and again');
  g.restart();
  assert.equal(g.year, 1851);
});

// Plays 60 buckets at a set yield. Each takes about 50 seconds of walking, digging and washing.
function digger({ yield: specks, eats }) {
  const g = Game.at(1852);
  for (let b = 0; b < 60 && !g.s.over; b++) {
    for (let i = 0; i < 5; i++) if (g.work()) g.dig(specks / 5);
    g.tick(50);
    g.wash();
    g.sellStore();
    if (eats && g.s.energy < 45) for (const id of ['stew', 'mutton', 'damper']) if (g.s.pence >= FOODS[id].price) { g.eat(id); break; }
  }
  return g.s;
}
test('the balance: finding gold and eating keeps you going, and either alone does not', () => {
  const good = digger({ yield: 5, eats: true });
  assert.equal(good.over, false);
  assert.ok(good.pence > 240, `enough left over for a licence, not ${good.pence}`);
  assert.ok(digger({ yield: 5, eats: false }).over, 'never eating');
  assert.ok(digger({ yield: 0, eats: true }).over, 'never finding gold');
});

test('the year cannot turn once you have passed out', () => {
  const g = Game.at(1853);
  for (const goal of g.goals) g.s.progress[goal.id] = goal.need;
  assert.ok(g.chapterDone);
  g.passOut();
  assert.equal(g.advance(), false);
  assert.equal(g.year, 1853);
});

test('finds, a perfect wash and the goals each win a star', () => {
  const g = Game.at(1851);
  assert.equal(g.stars.filter((x) => x.won).length, 0);
  for (const f of g.buried) assert.ok(g.found(f.id));
  assert.equal(g.buried.length, 0);
  assert.equal(g.found('slate'), false, 'only once');
  g.dig(3);
  assert.equal(g.wash(true), 5);
  g.dig(0);
  assert.equal(g.wash(true), 0, 'no gold, no bonus');
  for (const goal of g.goals) g.s.progress[goal.id] = goal.need;
  assert.equal(g.stars.filter((x) => x.won).length, 3);
  g.advance();
  assert.equal(g.s.stars[1851], 3);
  assert.equal(g.s.perfect, 0);
});

test('every year has two finds, each with a source', () => {
  for (const c of CHAPTERS) assert.equal(findsIn(c.year).length, 2);
  for (const f of FINDS) assert.match(f.source[1], /^https:/);
});

test('clothes are bought once and then yours to change', () => {
  const g = new Game({ pence: 60 });
  assert.ok(g.wear('blue'));
  assert.ok(g.wear('green'));
  assert.equal(g.s.pence, 12);
  assert.ok(g.wear('blue'), 'already yours');
  assert.equal(g.s.pence, 12);
  assert.equal(g.s.wearing.shirt, 'blue');
  assert.equal(g.wear('top'), false);
});

test('the arrow always points at someone or somewhere real', () => {
  const places = new Set([undefined, 'creek', 'hill', 'signer', 'teller', 'helper', ...CAST.map((w) => w.id)]);
  for (const c of CHAPTERS) for (const g of c.goals) assert.ok(places.has(g.to), g.to);
});

test('your camp grows when you can pay, and a night there restores energy', () => {
  const g = Game.at(1852);
  g.s.pence = 60;
  g.s.energy = 40;
  assert.ok(g.build());
  assert.equal(g.s.home, 1);
  assert.equal(g.build(), false);
  assert.ok(g.rest());
  assert.equal(g.s.energy, 58);
  g.s.energy = 0.1;
  g.tire(1);
  assert.equal(g.rest(), false);
});

test('the store scales can be wrong, and checking them pays off only when they are', () => {
  const g = Game.at(1853);
  g.s.pence = 0;
  g.s.specks = 20;
  assert.equal(g.weigh(0), null); // the first sale is never questioned
  const said = g.weigh(0);
  assert.equal(said, 14);
  assert.ok(g.checkScales(said));
  g.sellStore();
  assert.equal(g.s.pence, 12 + 20 * 7);
  g.s.specks = 20;
  g.weigh();
  assert.equal(g.weigh(0.9), 20);
  assert.equal(g.checkScales(20), false);
  assert.equal(g.sellStore(14), 14 * 7);
  assert.equal(g.s.specks, 0);
});

test('your story is written down once, in your own year, and survives saving', () => {
  const g = Game.at(1854);
  g.caught();
  g.caught();
  g.s.pence = 300;
  g.buyLicence();
  g.choose('join');
  const again = new Game(JSON.parse(JSON.stringify(g.s)));
  assert.deepEqual(again.s.diary.map((d) => d.id), ['caught', 'licence', 'join']);
  const text = story(again.s);
  assert.match(text, /1854: .*\n.*\n.*\nMy story: A trooper caught me.*Eureka flag/);
  assert.ok(!text.includes('1855:') && !text.includes('undefined'));
});

test('the storekeeper gives one free meal, and only to someone with nothing', () => {
  const g = new Game();
  g.tire(200);
  assert.ok(g.kindness);
  assert.equal(g.next[1], 'keeper');
  assert.ok(g.acceptHelp());
  assert.ok(g.s.energy > 0 && g.s.starving === null);
  g.tire(200);
  assert.equal(g.acceptHelp(), false);
  g.tick(61);
  assert.ok(g.s.over);
});

test('a horse can be bought once, from 1855, and is still yours in 1858', () => {
  const early = Game.at(1854), g = Game.at(1855);
  early.s.pence = g.s.pence = 400;
  assert.equal(early.buyHorse(), false);
  assert.ok(g.buyHorse());
  assert.equal(g.buyHorse(), false, 'one is enough');
  assert.ok(new Game(JSON.parse(JSON.stringify(g.s))).s.horse);
});

test('old money can be read out in words', () => {
  assert.equal(spoken(56), '4s 8d is 4 shillings and 8 pence');
  assert.equal(spoken(253), '£1 1s 1d is 1 pound and 1 shilling and 1 penny');
});

test('you can vote in 1855, once, and only with a miner’s right', () => {
  const g = Game.at(1855);
  g.s.right = false;
  assert.equal(g.vote('big'), false);
  g.s.pence = 240;
  g.buyRight();
  assert.equal(g.vote('big'), true);
  assert.equal(g.vote('many'), false);
  assert.equal(g.s.rule, 'big');
  assert.ok(g.s.diary.some((d) => d.id === 'big'));
});

test('once your dog has a name, the hints use it', () => {
  const g = new Game();
  assert.equal(g.hint, 'Look for a glint in the ground. Your dog can sniff out gold too');
  g.name('dog', 'Biscuit');
  assert.equal(g.hint, 'Look for a glint in the ground. Biscuit can sniff out gold too');
});

test('records only change when you beat them', () => {
  const g = new Game();
  assert.equal(g.record('leap', 6.1), true);
  assert.equal(g.record('leap', 5), false);
  g.s.found = 120;
  assert.deepEqual(records(g.s), [['Gold found', '1.20 oz'], ['Longest jump from the rope swing', '6.1 metres']]);
});

test('people who walk about never crowd anyone else', () => {
  for (const w of CAST.filter((c) => c.route)) for (const [x, z] of w.route) for (const o of CAST) {
    if (o === w || !o.reach) continue;
    const spots = o.route ?? [o.at];
    for (const [ox, oz] of spots) assert.ok(Math.hypot(ox - x, oz - z) > 3.5, `${w.id} and ${o.id}`);
  }
});

test('the licence comes in during 1851, costs what it did, and runs out every year', () => {
  assert.deepEqual([1851, 1852, 1853, 1854, 1855].map((y) => Game.at(y).licenceFee), [180, 360, 360, 240, 0]);
  const g = new Game();
  assert.ok(!g.needsLicence, 'nobody asks before you have found your feet');
  for (const id of ['first-gold', 'first-sale', 'meal', 'steel']) g.s.progress[id] = 99;
  assert.ok(g.needsLicence);
  g.s.pence = 179;
  assert.ok(!g.buyLicence());
  g.s.pence = 190;
  assert.ok(g.buyLicence());
  assert.equal(g.s.pence, 10);
  assert.ok(!g.wants('licence') && !g.needsLicence);
  assert.ok(!g.buyLicence(), 'one at a time');
  g.s.progress['first-find'] = 1;
  assert.ok(g.advance());
  assert.equal(g.s.licence, 0);
  assert.ok(g.wants('licence'), 'and again next year');
  assert.ok(g.needsLicence, 'shown from the first day, because troopers may come before you reach that goal');
  g.s.pence = 360;
  assert.ok(g.buyLicence(), 'you can pay before the goals ahead of it are done');
  assert.ok(!g.wants('licence'));
  const late = Game.at(1854);
  late.s.pence = 240;
  late.s.progress['gold-1854'] = 30;
  assert.ok(late.buyLicence());
  assert.ok(!late.wants('safe'));
});

test('Lee Wing and the Wadawurrung woman have stories that run through the years, with sources', () => {
  for (const [id, years] of Object.entries(TALES)) for (const [year, tale] of Object.entries(years)) {
    const chapter = CHAPTERS.find((c) => c.year === +year), who = CAST.find((c) => c.id === id);
    assert.ok(chapter && here(who, +year), `${id} ${year}`);
    assert.match(tale.source[1], /^https:/);
    if (tale.on) assert.equal(chapter.goals.find((g) => g.on === tale.on).to, id);
  }
  const g = Game.at(1854);
  g.s.pence = 100;
  assert.equal(g.eat('eel'), false, 'no eels once the creek is mud');
  const early = Game.at(1852);
  early.s.pence = 300;
  assert.equal(early.caught(), 100, 'a fine before 1854 leaves you most of your savings');
});
