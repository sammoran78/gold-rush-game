// The camp waltz, made up for this game, and the timing for playing along. No sound here.
export const BEAT = 0.42; // seconds
// [note, beats]; notes are counted in semitones from G, and null is a rest
export const TUNE = [
  [-5, 1], [0, 1], [4, 1], [2, 2], [0, 1], [-3, 1], [0, 1], [-3, 1], [-5, 3],
  [-5, 1], [0, 1], [4, 1], [7, 2], [4, 1], [2, 3], [2, 2], [4, 1],
  [5, 1], [4, 1], [2, 1], [4, 2], [0, 1], [-3, 1], [-1, 1], [0, 1], [-5, 3],
  [-5, 1], [0, 1], [4, 1], [2, 2], [-1, 1], [0, 3], [0, 2], [null, 1],
];
export const CHORDS = { G: [-24, -8, -5], C: [-19, -7, -3], D: [-17, -6, -1] };
export const BARS = 'GDCGGGDDCGCGGDGG'; // one chord for each bar
export const MELODY = TUNE.reduce((all, [n, len]) => { all.list.push([all.at, n, len]); all.at += len; return all; }, { at: 0, list: [] });

const EARLY = 3, WINDOW = 0.2, SPOT_ON = 0.09; // seconds
// Playing along: press on the notes that fall on the first beat of a bar, and any that are held.
export class Song {
  constructor(easy = true) {
    this.t = -EARLY;
    this.notes = MELODY.list.filter(([at, n, len]) => n !== null && (!easy || at % 3 === 0 || len > 1)).map(([at, n, len]) => ({ at: at * BEAT, n, len: len * BEAT, done: null }));
    this.hits = this.best = this.run = 0;
    this.end = MELODY.at * BEAT + 0.6;
  }
  get done() { return this.t >= this.end; }
  // Time passes. Returns the notes that slipped by.
  tick(dt) {
    this.t += dt;
    const missed = this.notes.filter((n) => !n.done && this.t > n.at + WINDOW);
    for (const n of missed) { n.done = 'missed'; this.run = 0; }
    return missed;
  }
  // You press. Returns the note with `done` set to 'perfect' or 'good', or null if there was nothing to play.
  press() {
    const near = this.notes.filter((n) => !n.done && Math.abs(n.at - this.t) <= WINDOW).sort((a, b) => Math.abs(a.at - this.t) - Math.abs(b.at - this.t))[0];
    if (!near) return null;
    near.done = Math.abs(near.at - this.t) <= SPOT_ON ? 'perfect' : 'good';
    this.hits++;
    this.best = Math.max(this.best, ++this.run);
    return near;
  }
  get share() { return this.hits / this.notes.length; }
}
