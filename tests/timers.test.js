import { test } from 'node:test';
import assert from 'node:assert/strict';
import { after, advanceTimers } from '../src/ui/timers.js';

test('delayed effects wait for game time and only run once', () => {
  let calls = 0;
  after(() => calls++, 500);
  advanceTimers(0.25);
  advanceTimers(0);
  assert.equal(calls, 0);
  advanceTimers(0.25);
  advanceTimers(1);
  assert.equal(calls, 1);
});

test('replacing a banner cancels its old timer', () => {
  const events = [];
  const cancel = after(() => events.push('old'), 100);
  cancel();
  after(() => events.push('new'), 200);
  advanceTimers(0.2);
  assert.deepEqual(events, ['new']);
});
