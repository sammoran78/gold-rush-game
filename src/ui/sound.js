// Vite embeds the compressed clips in the single HTML file. Decode only what we hear.
const files = import.meta.glob('../audio/**/*.ogg', { eager: true, query: '?inline', import: 'default' });
const buffers = new Map(), recent = new Map();
let ctx, master, background, speech, muted = false;

export function wake() {
  if (!ctx && globalThis.AudioContext) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.destination);
    background = ctx.createGain();
    background.connect(master);
    // Ready the two instruments before the first note in the rhythm game.
    load('guitar');
    load('reed');
  }
  if (ctx?.state === 'suspended') ctx.resume();
}
export const audio = () => muted ? null : ctx;
export function doze(yes) {
  if (ctx) yes ? ctx.suspend() : ctx.resume();
}
export function setMuted(value) {
  muted = value;
  if (!ctx) return;
  if (value) stopVoice();
  master.gain.setTargetAtTime(value ? 0 : 1, ctx.currentTime, 0.008);
}

export function load(name) {
  // A conversation is rarely repeated. Keep only the last few lines in memory.
  const cache = name.startsWith('voices/') ? recent : buffers;
  if (cache.has(name)) return cache.get(name);
  const url = files[`../audio/${name}.ogg`];
  if (!url) return Promise.resolve(null);
  const encoded = url.slice(url.indexOf(',') + 1);
  const data = Uint8Array.fromBase64 ? Uint8Array.fromBase64(encoded) : Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));
  const ready = ctx.decodeAudioData(data.buffer).catch(() => null);
  if (cache === recent && cache.size >= 4) cache.delete(cache.keys().next().value);
  cache.set(name, ready);
  return ready;
}

export function source(buffer, volume, out = background) {
  const node = ctx.createBufferSource(), gain = ctx.createGain();
  node.buffer = buffer;
  gain.gain.value = volume;
  node.connect(gain).connect(out);
  return { node, gain: gain.gain };
}

// A new reply replaces the old one, even if the first file is still decoding.
export function stopVoice() {
  if (!speech) return;
  const now = ctx.currentTime;
  speech.gain?.setTargetAtTime(0, now, 0.01);
  speech.node?.stop(now + 0.05);
  speech = null;
  background.gain.setTargetAtTime(1, now, 0.16);
}
export async function speak(name, onLength) {
  if (speech && speech.name === name) {
    speech.onLength = onLength;
    if (speech.node) onLength?.(speech.node.buffer.duration);
    return;
  }
  stopVoice();
  if (!audio() || !name) return;
  const line = speech = { name, onLength };
  const buffer = await load('voices/' + name);
  if (line !== speech) return;
  if (!buffer) return stopVoice();
  Object.assign(line, source(buffer, 0.94, master));
  background.gain.setTargetAtTime(0.35, ctx.currentTime, 0.045);
  line.node.onended = () => { if (line === speech) stopVoice(); };
  line.node.start();
  line.onLength?.(buffer.duration);
}

async function hit(name, volume, rate = 1, delay = 0, { length, pan } = {}) {
  const buffer = await load(name);
  if (!buffer || muted) return;
  let out = background;
  if (pan && ctx.createStereoPanner) {
    out = ctx.createStereoPanner();
    out.pan.value = pan;
    out.connect(background);
  }
  const { node, gain } = source(buffer, volume, out), at = ctx.currentTime + delay;
  node.playbackRate.value = rate;
  node.start(at);
  if (length) {
    gain.setTargetAtTime(0, at + length, 0.045);
    node.stop(at + length + 0.24);
  }
}

const last = {};
function vary(name, volume, count = 3, rate = 1, pan = 0) {
  const previous = last[name];
  const i = previous === undefined ? Math.floor(Math.random() * count) : (previous + 1 + Math.floor(Math.random() * (count - 1))) % count;
  last[name] = i;
  hit(name + (i + 1), volume, rate * (0.94 + Math.random() * 0.12), 0, { pan });
}
// Bird and insect calls still use sliding notes, scheduled by bush.js.
export function note(f, at, len, gain, type, to = f) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, at);
  o.frequency.linearRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(gain, at + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(background);
  o.start(at);
  o.stop(at + len);
}

// Recorded open G string (G2) and single concertina reed (G4).
const pitch = (n) => 2 ** (n / 12);
const pluck = (n, volume, delay = 0, length = 0.4) => hit('guitar', volume, pitch(n + 24), delay, { length });
const flourish = (notes, gap, gain) => notes.forEach((n, i) => pluck(n, gain, i * gap));
const effects = {
  reed: ([n, len]) => hit('reed', 0.37, pitch(n), 0, { length: len * 0.9 }),
  strum: (chord) => chord.forEach((n, i) => pluck(n, chord.length > 1 ? 0.16 : 0.34, i * 0.015, chord.length > 1 ? 0.21 : 0.42)),
  dig: () => { vary('dig', 0.62); hit('gravel', 0.27, 1.32, 0.07); },
  clink: () => { vary('clang', 0.24, 3, 0.78); hit('gravel', 0.5, 1.55); },
  clunk: () => vary('clunk', 0.51),
  anvil: (near) => {
    // Leave room for the three quick strikes when the player buys steel.
    if (ctx.currentTime - played.forge < 1.25) return;
    vary('clang', 0.42 * near);
  },
  forge: () => { hit('clang1', 0.82); hit('clang2', 0.67, 1, 0.32); hit('clang3', 0.8, 1, 0.65); },
  build: () => hit('build', 0.64),
  slam: () => { hit('dig1', 0.72, 0.61); hit('gravel', 0.59, 0.95); },
  splash: () => hit('splash', 0.63),
  wade: () => vary('wade', 0.37),
  flick: () => vary('wade', 0.22, 3, 1.48),
  pan: () => vary('pan', 0.36, 2),
  pour: () => hit('pour', 0.57),
  jump: () => hit('step2', 0.17, 1.3),
  land: () => { vary('step', 0.36, 3, 0.76); hit('gravel', 0.19, 1.65); },
  step: () => vary('step', 0.13),
  hoof: (near = 1) => { vary('hoof', 0.48 * near); hit('hoof1', 0.37 * near, 0.85, 0.095); },
  bark: () => vary('bark', 0.38),
  baa: () => hit('baa', 0.32, 0.94 + Math.random() * 0.12),
  sale: () => hit('sale', 0.36),
  coin: () => hit('coin', 0.74, 1.2),
  eat: () => hit('eat', 0.56, 1.15),
  boing: (n = 1) => pluck(Math.min(n, 12) - 12, 0.35),
  ring: (i = 1) => pluck([0, 2, 4, 7, 9, 12][Math.min(i, 6) - 1], 0.2),
  speck: (i = 0) => hit('glint', 0.27, pitch([-5, -1, 2, 7, 11, 14, 19][i % 7])),
  cheer: () => flourish([-12, -8, -5, 0], 0.092, 0.28),
  firework: ({ near, pan }) => vary('firework', 0.45 * near, 4, 1, pan),
  alarm: () => flourish([-17, -12, -17, -12], 0.14, 0.38),
  spot: () => flourish([-5, 0], 0.12, 0.32),
  robbed: () => flourish([-5, -7, -9, -12], 0.17, 0.29),
  phew: () => flourish([0, -5, -8], 0.12, 0.23),
  no: () => pluck(-19, 0.27, 0, 0.11),
  squawk: () => { for (let i = 0; i < 4; i++) note(1300 + i * 90, ctx.currentTime + i * 0.11, 0.12, 0.025, 'triangle', 780); },
  caw: () => { for (let i = 0; i < 3; i++) note(900 + i * 120, ctx.currentTime + i * 0.13, 0.15, 0.045, 'triangle', 620); },
};
const played = {};
export function play(name, arg) {
  if (!audio()) return;
  // A slam can strike twice in a frame, and a goal and a purchase can coincide.
  if (ctx.currentTime - played[name] < (name === 'bark' ? 0.48 : 0.045)) return;
  played[name] = ctx.currentTime;
  effects[name](arg);
}
