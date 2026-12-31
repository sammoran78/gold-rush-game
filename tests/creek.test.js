import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/core/rules.js';
import { YABBIES, YABBY } from '../src/core/creek.js';

test('the creek feeds you less each year, and not at all once it is mud', () => {
  const counts = [1851, 1852, 1853, 1854, 1855, 1858].map((year) => {
    const game = Game.at(year);
    let n = 0;
    while (game.catchYabby()) n++;
    return n;
  });
  assert.deepEqual(counts, [...Object.values(YABBIES), 0, 0, 0]);
});
test('a yabby can save you from starving, but never fills you past your health', () => {
  const game = new Game();
  Object.assign(game.s, { energy: 0, starving: 5 });
  game.catchYabby();
  assert.equal(game.s.starving, null);
  assert.equal(game.s.energy, YABBY);
  Object.assign(game.s, { energy: 49, health: 50 });
  game.catchYabby();
  assert.equal(game.s.energy, 50);
  const again = new Game({ yabbies: { ...game.s.yabbies } });
  assert.equal(again.yabbies, YABBIES[1851] - 2);
});
