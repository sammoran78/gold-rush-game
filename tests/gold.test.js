import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/core/rules.js';
import { GoldSpots } from '../src/world/gold.js';
import { HOME, HILL, COACH, inCamp } from '../src/world/terrain.js';

test('gold and buried finds are never put where you are not allowed to dig', () => {
  const spots = new GoldSpots({ land: { depth: () => 0 }, solid: [] });
  for (let i = 0; i < 3000; i++) {
    const at = spots.somewhere();
    const from = (p) => Math.hypot(at.x - p.x, at.z - p.z);
    assert.ok(from(HOME) > 3.5 && from(HILL) > 3.5 && from(COACH) > 3.2 && !inCamp(at.x, at.z), JSON.stringify(at));
  }
});

test('perfect washes in a row catch more each time, until you slip', () => {
  const g = new Game(), washed = [true, true, true, true, true, false, true].map((perfect) => { g.dig(3); return g.wash(perfect); });
  assert.deepEqual(washed, [5, 6, 7, 8, 8, 3, 5]);
  assert.ok(g.badges.find((b) => b.id === 'streak').won);
});
