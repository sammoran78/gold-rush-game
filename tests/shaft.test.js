import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Shaft, SIZE, MIDDLE, CANDLE, FLOOD } from '../src/core/shaft.js';
import { Game } from '../src/core/rules.js';

test('every shaft has gold you can reach', () => {
  for (let i = 0; i < 400; i++) {
    const s = new Shaft(), seen = new Set(), next = [[MIDDLE, MIDDLE]];
    while (next.length) {
      const [x, y] = next.pop(), key = y * SIZE + x;
      if (!s.at(x, y) || s.at(x, y).kind === 'rock' || seen.has(key)) continue;
      seen.add(key);
      next.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    const gold = s.cells.map((c, k) => (c.gold ? k : -1)).filter((k) => k >= 0);
    assert.ok(gold.length >= 2 && gold.every((k) => seen.has(k)));
    assert.equal(s.cells.filter((c) => c.kind === 'nugget').length, 1);
  }
});

test('blocks break, water costs light, and the candle goes out once', () => {
  const s = new Shaft();
  Object.assign(s.at(0, 0), { kind: 'gravel', hits: 2, gold: 5 });
  assert.equal(s.hit(0, 0).what, 'crack');
  assert.deepEqual(s.hit(0, 0), { what: 'gravel', gold: 5 });
  assert.equal(s.specks, 5);
  assert.equal(s.hit(-1, 0).what, 'rock');
  Object.assign(s.at(1, 0), { kind: 'wet', hits: 1 });
  s.hit(1, 0);
  assert.equal(s.candle, CANDLE - FLOOD);
  assert.equal(s.burn(100), true);
  assert.equal(s.burn(1), false);
});

test('you share the shaft’s gold with your mate', () => {
  const g = Game.at(1855);
  assert.equal(g.share(9), 5);
  assert.equal(g.s.specks, 5);
  assert.equal(g.share(0), 0);
});

test('the giant nugget is reachable, and can be dug free on all four sides', () => {
  for (let i = 0; i < 300; i++) {
    const s = Shaft.welcome(), [gx, gy] = s.giant, seen = new Set(), next = [[MIDDLE, MIDDLE]];
    assert.equal(s.hit(gx, gy).what, 'giant');
    assert.ok(s.clear < 4);
    while (next.length) { // dig everything that can be reached
      const [x, y] = next.pop(), key = y * SIZE + x;
      if (!s.at(x, y) || ['rock', 'giant'].includes(s.at(x, y).kind) || seen.has(key)) continue;
      seen.add(key);
      while (s.solid(x, y)) s.hit(x, y);
      next.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    assert.equal(s.clear, 4);
  }
});
