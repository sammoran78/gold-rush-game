import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/core/rules.js';
import { DILEMMAS } from '../src/core/dilemmas.js';
import { CHAPTERS } from '../src/core/chapters.js';
import { deed, story } from '../src/core/diary.js';

test('every choice is asked once, written down, and comes back once', () => {
  for (const d of DILEMMAS) for (const o of d.options) {
    const at = (y) => CHAPTERS.findIndex((c) => c.year === y);
    const g = new Game({ chapter: at(d.year), pence: 100 });
    assert.equal(g.waiting.id, d.id);
    assert.equal(g.waiting.echo, false);
    g.decide(d.id, o.id);
    assert.equal(g.s.pence, 100 + o.pence);
    assert.equal(g.waiting?.id === d.id, false);
    assert.ok(deed(`${d.id}:${o.id}`) && story(g.s).includes(o.deed));
    g.s.chapter = at(d.echo.year);
    const w = g.waiting;
    assert.ok(w.echo && w.id === d.id);
    g.hear(w);
    assert.notEqual(g.waiting?.echo, true);
  }
});

test('you are never offered a choice you cannot pay for', () => {
  const g = new Game({ chapter: 1, pence: 0 });
  assert.deepEqual(g.waiting.options.map((o) => o.id), ['pass']);
});
