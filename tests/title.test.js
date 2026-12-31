import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kindOf, KIND_DEEDS } from '../src/core/title.js';
import { deed } from '../src/core/diary.js';

const with_ = (ids, finds = []) => ({ diary: ids.map((id) => ({ year: 1851, id })), finds });
test('what you did decides what kind of digger you were', () => {
  assert.equal(kindOf(with_(['bounce', 'swing', 'annie', 'sign'])).name, 'The Daredevil');
  assert.equal(kindOf(with_(['purse:back', 'family:share', 'guide', 'annie'])).name, 'The Good Neighbour');
  assert.equal(kindOf(with_(['purse:keep', 'inform:tell', 'family:pass', 'coach'])).name, 'The Fortune Seeker');
  assert.ok(kindOf(with_([])).name);
});
test('every deed that counts is one the diary knows', () => {
  for (const id of KIND_DEEDS) if (id !== 'finds') assert.ok(deed(id), id);
});
