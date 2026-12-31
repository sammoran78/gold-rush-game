// Small sounds made on the spot, so there are no audio files to download.
let ctx, noise;
export let muted = false;
export const setMuted = (m) => { muted = m; if (m && water) hum(0); };
export function wake() {
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') ctx.resume();
}
export const doze = (yes) => { if (ctx) yes ? ctx.suspend() : ctx.resume(); };
// For the music: the clock, one note at a set time, and the steady sound of water
export const audio = () => (muted ? null : ctx);
export function note(f, at, len, gain, type, to = f) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, at);
  if (to !== f) o.frequency.linearRampToValueAtTime(to, at + len);
  o.connect(env(gain, at, len));
  o.start(at);
  o.stop(at + len);
}
let water, flow = 0;
export function hum(gain) {
  if (!water) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    s.buffer = whiteNoise();
    s.loop = true;
    f.type = 'bandpass';
    f.frequency.value = 620;
    f.Q.value = 0.6;
    water = ctx.createGain();
    water.gain.value = 0;
    s.connect(f).connect(water).connect(ctx.destination);
    s.start();
  }
  if (Math.abs(gain - flow) > 0.004 || (!gain && flow)) water.gain.setTargetAtTime((flow = gain), ctx.currentTime, 0.4);
}
function whiteNoise() {
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noise;
}
function env(gain, at, len) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + len);
  g.connect(ctx.destination);
  return g;
}
function tone(f0, f1, len, gain = 0.12, wait = 0, type = 'triangle') {
  const t = ctx.currentTime + wait, o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + len);
  o.connect(env(gain, t, len));
  o.start(t);
  o.stop(t + len);
}
function hiss(freq, len, gain, q = 1) {
  const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  s.buffer = whiteNoise();
  f.type = 'bandpass';
  f.frequency.value = freq * (0.85 + Math.random() * 0.3);
  f.Q.value = q;
  s.connect(f).connect(env(gain, t, len));
  s.start(t, Math.random() * 0.5, len);
}
export const hz = (n) => 392 * 2 ** (n / 12); // semitones from G
const all = {
  reed: ([n, len]) => { const t = ctx.currentTime; note(hz(n), t, len + 0.12, 0.11, 'triangle'); note(hz(n) * 1.004, t, len + 0.1, 0.035, 'square'); note(hz(n + 12), t, len, 0.025, 'triangle'); },
  strum: (chord) => chord.forEach((n) => note(hz(n), ctx.currentTime, chord.length > 1 ? 0.2 : 0.45, chord.length > 1 ? 0.03 : 0.09, 'triangle')),
  dig: () => { hiss(420, 0.16, 0.5); tone(130, 60, 0.12, 0.25); },
  clink: () => { tone(1500, 1100, 0.09, 0.07, 0, 'square'); hiss(2600, 0.08, 0.2); },
  slam: () => { hiss(180, 0.35, 0.9); tone(150, 38, 0.32, 0.4); },
  splash: () => hiss(1300, 0.28, 0.3, 0.7),
  boing: (n = 1) => { const k = 2 ** (Math.min(n - 1, 12) / 12); tone(160 * k, 520 * k, 0.22, 0.16); tone(240 * k, 700 * k, 0.2, 0.06, 0.03, 'square'); },
  jump: () => tone(220, 440, 0.13, 0.09),
  land: () => hiss(240, 0.1, 0.35),
  step: () => hiss(700, 0.045, 0.07),
  ring: (i = 1) => { const f = hz([0, 2, 4, 7, 9, 12][Math.min(i, 6) - 1]); tone(f, f, 0.16, 0.06, 0.02, 'triangle'); },
  speck: (i = 0) => { const f = 880 * 2 ** ([0, 4, 7, 12, 16, 19, 24][i % 7] / 12); tone(f, f, 0.4, 0.11); tone(f * 2, f * 2, 0.25, 0.04); },
  coin: () => { tone(988, 988, 0.08, 0.1, 0, 'square'); tone(1319, 1319, 0.35, 0.1, 0.08, 'square'); },
  cheer: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.35, 0.12, i * 0.1)),
  bark: () => { tone(420, 240, 0.09, 0.16, 0, 'sawtooth'); tone(460, 230, 0.1, 0.16, 0.16, 'sawtooth'); },
  hoof: (near = 1) => { hiss(190, 0.07, 0.6 * near); setTimeout(() => ctx && !muted && hiss(230, 0.06, 0.45 * near), 95); },
  alarm: () => [392, 523, 392, 523].forEach((f, i) => tone(f, f * 0.97, 0.2, 0.13, i * 0.17, 'sawtooth')),
  spot: () => { tone(330, 660, 0.18, 0.13, 0, 'square'); tone(660, 660, 0.2, 0.1, 0.18, 'square'); },
  robbed: () => [330, 294, 247, 196].forEach((f, i) => tone(f, f * 0.96, 0.26, 0.13, i * 0.16, 'sawtooth')),
  eat: () => { [0, 0.16, 0.32].forEach((w) => setTimeout(() => ctx && !muted && hiss(900, 0.07, 0.35), w * 1000)); tone(523, 784, 0.25, 0.1, 0.5); },
  squawk: () => [0, 0.11, 0.2, 0.34].forEach((w, i) => { tone(1300 + i * 90, 780, 0.12, 0.045, w, 'sawtooth'); }),
  caw: () => [0, 0.13, 0.24].forEach((w, i) => { tone(900 + i * 120, 620, 0.13, 0.09, w, 'square'); tone(1400, 980, 0.1, 0.05, w + 0.03, 'sawtooth'); }),
  baa: () => { for (let i = 0; i < 6; i++) tone(i % 2 ? 330 : 390, i % 2 ? 390 : 330, 0.08, 0.09, i * 0.075, 'sawtooth'); },
  phew: () => [587, 494, 440].forEach((f, i) => tone(f, f, 0.22, 0.1, i * 0.12)),
  no: () => tone(200, 150, 0.2, 0.12),
};
export function play(name, arg) {
  if (ctx && !muted) all[name](arg);
}
