import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENE, GAP, moment, offered, gap } from '../src/core/finale.js';

test('the flag goes up before The End, and the way out comes last', () => {
  assert.ok(SCENE.raise < SCENE.top && SCENE.top < SCENE.title && SCENE.title < SCENE.exit);
  assert.equal(moment(0).hoist, 0);
  assert.equal(moment(SCENE.raise).hoist, 0);
  assert.equal(moment(SCENE.top).hoist, 1);
  assert.ok(moment(SCENE.top + 1).climb === 1 && moment(60).pass === 1);
});

test('tapping the key over and over cannot leave before The End has been seen', () => {
  assert.equal(offered(0), null);
  assert.equal(offered(3), 'Skip');
  for (let t = SCENE.raise; t < SCENE.exit; t += 0.1) assert.equal(offered(t), null);
  assert.equal(offered(SCENE.exit), 'Exit');
});

test('fireworks are spaced out, so the sky never flickers', () => {
  assert.ok(gap(() => 0) >= GAP && GAP > 1 / 3);
});
