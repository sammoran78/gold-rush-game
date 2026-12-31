import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Song } from '../src/core/tune.js';

test('playing every note in time is perfect, and doing nothing scores nothing', () => {
  const s = new Song(), idle = new Song();
  while (!s.done) { s.tick(1 / 60); idle.tick(1 / 60); if (s.notes.some((n) => !n.done && Math.abs(n.at - s.t) < 0.02)) assert.equal(s.press().done, 'perfect'); }
  assert.equal(s.share, 1);
  assert.equal(s.best, s.notes.length);
  assert.equal(idle.hits, 0);
  assert.ok(idle.notes.every((n) => n.done === 'missed'));
});

test('pressing at the wrong moment plays nothing', () => {
  const s = new Song();
  s.tick(0.5);
  assert.equal(s.press(), null);
});
