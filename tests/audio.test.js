import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { CAST } from '../src/actors/cast.js';

const root = new URL('../src/audio/', import.meta.url);
const voices = readdirSync(new URL('voices/', root));

test('yearly recordings follow the dialogue of the people present that year', () => {
  const speakers = ['mate1', 'mate2', 'mate3', 'keeper', 'officer', 'guard', 'buyer', 'winder'];
  const expected = speakers.flatMap((id) => {
    const who = CAST.find((person) => person.id === id);
    return Object.keys(who.says).map((year) => id + '-' + year + '.ogg');
  });
  assert.deepEqual(voices.filter((name) => /-18\d\d\.ogg$/.test(name)).sort(), expected.sort());
});

test('the game ships compressed mono Opus files for the instruments, effects and dialogue', () => {
  const effects = readdirSync(root).filter((name) => name.endsWith('.ogg'));
  for (const key of ['waltz', 'chase', 'fanfare', 'firework1', 'firework2', 'firework3', 'firework4',
    'reed', 'guitar', 'splash', 'pour', 'creek', 'rain', 'fire', 'sale', 'clang1', 'clang2', 'clang3', 'clunk1', 'clunk2', 'clunk3']) {
    assert.ok(effects.includes(key + '.ogg'), key);
  }
  for (const name of [...effects, ...voices.map((file) => 'voices/' + file)]) {
    const bytes = readFileSync(new URL(name, root));
    assert.equal(bytes.toString('ascii', 0, 4), 'OggS', name);
    const header = bytes.indexOf('OpusHead');
    assert.ok(header > 0, name);
    assert.equal(bytes[header + 9], 1, name);
  }
});
