import test from 'node:test';
import assert from 'node:assert/strict';
import { Guide, READ, SHOW, STUCK } from '../src/core/guide.js';

const run = (g, secs, o) => { for (let i = 0; i < secs * 10; i++) g.tick(0.1, o); };

test('a hint shows once when it is new, then leaves you to explore', () => {
  const g = new Guide(), a = { text: 'dig', key: 1 }, b = { text: 'wash', key: 2 };
  run(g, 1, a);
  assert.ok(g.read > 0);
  run(g, READ, a);
  assert.equal(g.read, 0);
  run(g, 1, b);
  assert.ok(g.read > 0);
  run(g, 1, { text: 'dig', key: 3 });
  assert.equal(g.read, 0, 'not the same hint twice');
});
test('the arrow comes only when you ask, and goes away again', () => {
  const g = new Guide(), o = { text: 'dig', key: 1 };
  run(g, STUCK * 3, o);
  assert.equal(g.arrow, 0);
  g.ask();
  run(g, 1, o);
  assert.ok(g.arrow > 0 && g.read > 0);
  run(g, SHOW, o);
  assert.equal(g.arrow, 0);
});
test('if nothing goes right for a while the hint comes back, but not while you explore a finished year', () => {
  const g = new Guide(), o = { text: 'dig', key: 1 };
  run(g, STUCK + 1, o);
  assert.ok(g.nudge && g.read > 0);
  const free = new Guide();
  run(free, STUCK * 3, { ...o, free: true });
  assert.ok(!free.nudge);
});
