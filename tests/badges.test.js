import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/core/rules.js';
import { BADGES } from '../src/core/badges.js';
import { DEEDS } from '../src/core/diary.js';

test('each badge is won once, by something the diary has words for', () => {
  for (const b of BADGES) assert.ok(b.id === 'finds' || DEEDS[b.id], b.id);
  const game = new Game(), said = [];
  game.on('badge', (b) => said.push(b.id));
  game.did('annie');
  game.did('annie');
  game.did('steel');
  assert.deepEqual(said, ['annie']);
  assert.deepEqual(game.badges.filter((b) => b.won).map((b) => b.id), ['annie']);
});
