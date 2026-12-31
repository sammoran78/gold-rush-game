import test from 'node:test';
import assert from 'node:assert/strict';
import { Beat } from '../src/core/beat.js';

test('digging in rhythm speeds up, up to a limit', () => {
  const b = new Beat();
  for (let i = 0; i < 9; i++) { b.press(0.7); assert.equal(b.next(), true); }
  assert.equal(b.run, 9);
  assert.equal(b.pace, 1.5);
});
test('holding the button digs at the usual speed', () => {
  const b = new Beat();
  for (let i = 0; i < 5; i++) assert.equal(b.next(), false);
  assert.equal(b.pace, 1);
});
test('pressing as fast as you can does not count as rhythm', () => {
  const b = new Beat();
  for (const s of [0.2, 0.4, 0.6, 0.8]) b.press(s);
  assert.equal(b.next(), false);
  assert.equal(b.run, 0);
});
