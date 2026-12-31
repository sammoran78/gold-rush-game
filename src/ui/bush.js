// The sounds of the bush: magpies and kookaburras by day, crickets and frogs by night.
// There are fewer birds as the trees are cut down, and no frogs once the creek is mud. All of it is made on the spot.
import { audio, note } from './sound.js';

const { random } = Math;
const between = (a, b) => a + random() * (b - a);
const CALLS = {
  // sliding, flute-like notes
  warble: (t, far) => { let at = t; for (let i = 0, n = 4 + random() * 4; i < n; i++) { const f = between(620, 1250), len = between(0.09, 0.24); note(f, at, len + 0.05, 0.022 * far, 'triangle', f * between(0.8, 1.3)); note(f * 1.5, at, len, 0.006 * far, 'sine', f * 1.4); at += len * 0.85; } },
  // a chuckle that climbs into a laugh and falls away
  laugh: (t, far) => { for (let i = 0; i < 16; i++) { const k = i / 16, f = 420 + 360 * Math.sin(k * Math.PI); note(f, t + i * 0.105, 0.09, 0.028 * far * (0.4 + Math.sin(k * Math.PI)), 'sawtooth', f * (i % 2 ? 1.35 : 0.8)); } },
  cricket: (t, far) => { const f = between(3900, 4300); for (let i = 0; i < 3; i++) note(f, t + i * 0.06, 0.045, 0.012 * far, 'sine'); },
  frog: (t, far) => { for (let i = 0, n = 1 + random() * 3; i < n; i++) note(190, t + i * 0.34, 0.13, 0.05 * far, 'triangle', 120); },
};
let wait = 3;
// night: 0 to 1, dusk: near sunset or sunrise, trees: 0 (bare) to 1, creek: how near the water is, clean: still clear
export function bush(dt, { night, dusk, trees, creek, clean, on }) {
  wait -= dt;
  const ctx = audio();
  if (wait > 0 || !on || !ctx) return;
  const t = ctx.currentTime + 0.05, far = between(0.4, 1);
  if (night > 0.5) {
    const frogs = clean && random() < creek * 0.7;
    CALLS[frogs ? 'frog' : 'cricket'](t, far);
    wait = between(0.5, 1.5);
  } else {
    wait = between(4, 9) / (0.25 + trees);
    if (random() < 0.2 + trees) CALLS[dusk && random() < 0.5 ? 'laugh' : 'warble'](t, far);
  }
}
