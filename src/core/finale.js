// When each thing happens in the last scene, in seconds. The fanfare's final chord lands as the flag reaches the top.
export const SCENE = { raise: 7, top: 11, sky: 12, title: 12.6, exit: 15.4 };
const { min, max } = Math;
const ease = (k) => k * k * (3 - 2 * k);
const part = (t, from, to) => ease(min(1, max(0, (t - from) / (to - from))));

/** Where everything has got to at time t: shares from 0 to 1. */
export const moment = (t) => ({
  pass: part(t, 0, 9), // the walk round the crowd
  climb: part(t, 6.4, 12), // the view rising to the flag
  hoist: part(t, SCENE.raise, SCENE.top),
});

/** What the action key does: nothing at first, so a key pressed too often neither skips the scene nor leaves it. */
export const offered = (t) => (t >= SCENE.exit ? 'Exit' : t > 1.6 && t < SCENE.raise ? 'Skip' : null);

/** Seconds until the next firework. Never closer than this, so the sky does not flicker. */
export const GAP = 0.75;
export const gap = (random = Math.random) => GAP + random() * 0.6;
