// A bush waltz made up for this game, a faster beat for chases, and the sounds of the valley.
// Notes are booked a moment ahead, so the music keeps time even when the picture is slow.
import { note, hum, audio } from './sound.js';

const G = 392, hz = (n) => G * 2 ** (n / 12); // notes are counted in semitones from G
// [note, beats]; null is a rest
const TUNE = [
  [-5, 1], [0, 1], [4, 1], [2, 2], [0, 1], [-3, 1], [0, 1], [-3, 1], [-5, 3],
  [-5, 1], [0, 1], [4, 1], [7, 2], [4, 1], [2, 3], [2, 2], [4, 1],
  [5, 1], [4, 1], [2, 1], [4, 2], [0, 1], [-3, 1], [-1, 1], [0, 1], [-5, 3],
  [-5, 1], [0, 1], [4, 1], [2, 2], [-1, 1], [0, 3], [0, 2], [null, 1],
];
const CHORDS = { G: [-24, -8, -5], C: [-19, -7, -3], D: [-17, -6, -1] };
const BARS = 'GDCGGGDDCGCGGDGG'; // one chord for each bar
const BEAT = 0.42, CHASE = [-24, -24, -21, -24, -19, -24, -21, -17], REST = 24;

const melody = TUNE.reduce((all, [n, len]) => { all.list.push([all.at, n, len]); all.at += len; return all; }, { at: 0, list: [] });
let next = 0, step = 0, chasing = false, bird = 6;

// Call every frame. `creek` is how close the water is, from 0 to 1.
export function music({ chased, creek, dusk, on, quiet }) {
  const ctx = audio();
  if (!ctx) return;
  const now = ctx.currentTime;
  hum(quiet ? 0 : 0.012 + creek * 0.05);
  if (!quiet && now > bird) { bird = now + 7 + Math.random() * 14; dusk ? crickets(now) : magpie(now); }
  if (chased !== chasing || next < now - 1) { chasing = chased; step = 0; next = now + 0.1; }
  if (!on) { next = now + 0.2; step = 0; return; }
  while (next < now + 0.35) {
    if (chasing) {
      const n = CHASE[step % CHASE.length];
      note(hz(n), next, 0.16, 0.13, 'sawtooth');
      if (step % 4 === 2) note(hz(n + 24), next, 0.1, 0.05, 'square');
      next += 0.17;
      step++;
      continue;
    }
    const verse = Math.floor(step / 48) % 2, beat = step % 48, chord = CHORDS[BARS[Math.floor(beat / 3)]];
    if (beat % 3) for (const n of chord.slice(1)) note(hz(n), next, 0.22, 0.022, 'triangle');
    else note(hz(chord[0]), next, 0.5, 0.075, 'triangle');
    for (const [at, n, len] of melody.list) if (at === beat && n !== null) {
      const up = verse ? 12 : 0;
      note(hz(n + up), next, len * BEAT * 0.95, 0.04, 'triangle');
      note(hz(n + up) * 1.004, next, len * BEAT * 0.9, 0.012, 'square'); // two reeds, slightly apart, like a concertina
    }
    next += BEAT;
    if (++step % 96 === 0) next += REST; // then leave the bush some quiet
  }
}
// A magpie's warble
function magpie(t) {
  const base = 900 + Math.random() * 300;
  for (let i = 0; i < 5; i++) note(base * [1, 1.5, 1.25, 1.7, 1.2][i], t + i * 0.13, 0.15, 0.02, 'sine', base * [1.4, 1.1, 1.6, 1.3, 0.9][i]);
}
function crickets(t) { for (let i = 0; i < 9; i++) note(3900, t + i * 0.09 + (i > 4 ? 0.3 : 0), 0.04, 0.008, 'square'); }
