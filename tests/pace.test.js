import test from 'node:test';
import assert from 'node:assert/strict';
import { Pace, PLAN, OPENING, GAP, REST } from '../src/core/pace.js';
import { CHAPTERS } from '../src/core/chapters.js';
import { DILEMMAS } from '../src/core/dilemmas.js';

const run = (p, secs, o) => { for (let i = 0; i < secs * 10; i++) p.tick(0.1, o); };
const setup = () => { const started = [], o = { calm: true, running: false, start: (k) => { started.push(k); o.running = true; return true; } }; return { p: new Pace(), started, o }; };

test('a year opens quietly, and interruptions come one at a time with a gap between', () => {
  const { p, started, o } = setup();
  p.done({ id: 'steel' });
  p.done({ id: 'petition' });
  run(p, OPENING - 1, o);
  assert.deepEqual(started, []);
  run(p, 2, o);
  assert.deepEqual(started, ['sheep']);
  run(p, 60, o);
  assert.equal(started.length, 1, 'the next one waits while this one is going on');
  o.running = false;
  run(p, GAP - 1, o);
  assert.equal(started.length, 1);
  assert.ok(!p.quiet);
  run(p, 2, o);
  assert.deepEqual(started, ['sheep', 'newcomer']);
});
test('nothing starts while you are busy, or straight after a goal', () => {
  const { p, started, o } = setup();
  o.calm = false;
  run(p, OPENING + 1, o);
  p.done({ id: 'steel' });
  run(p, 60, o);
  assert.equal(started.length, 0);
  o.calm = true;
  p.done({ id: 'first-find' });
  run(p, REST - 1, o);
  assert.equal(started.length, 0);
  run(p, 2, o);
  assert.equal(started.length, 1);
});
test('the plan names real goals, never the last of a year, and leaves room for every choice', () => {
  for (const id of Object.keys(PLAN)) {
    assert.ok(CHAPTERS.some((c) => c.goals.some((g) => g.id === id)), id);
    assert.ok(!CHAPTERS.some((c) => c.goals.at(-1).id === id), id);
  }
  const slots = (year) => CHAPTERS.find((c) => c.year === year).goals.flatMap((g) => PLAN[g.id] ?? []);
  for (const d of DILEMMAS) assert.ok(slots(d.year).includes('choice') && slots(d.echo.year).includes('echo'), d.id);
});
