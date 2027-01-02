// Starts the game: sets up the picture, the controls and the start screen, then runs the clock.
import * as THREE from 'three';
import '@fontsource/rokkitt/latin-500.css';
import '@fontsource/rokkitt/latin-700.css';
import '@fontsource/im-fell-english/latin-400.css';
import './ui/style.css';
import { toon } from './world/shapes.js';
import { Valley } from './world/valley.js';
import { Play, ZONE } from './play.js';
import { Person } from './actors/person.js';
import { Dog } from './actors/animals.js';
import { YOU } from './actors/cast.js';
import { Game } from './core/rules.js';
import { CHAPTERS } from './core/chapters.js';
import { load, save } from './core/save.js';
import { Input } from './ui/input.js';
import { Effects } from './ui/effects.js';
import { FollowCamera } from './ui/camera.js';
import { Cards } from './ui/cards.js';
import { drawHud } from './ui/hud.js';
import { wake, doze, setMuted } from './ui/sound.js';
import { advanceTimers } from './ui/timers.js';
import { music } from './ui/music.js';
import { snap, photo, forget } from './ui/album.js';
import { bush } from './ui/bush.js';
import { creekAt, HOME } from './world/terrain.js';

await document.fonts.load('700 20px Rokkitt');
const $ = (id) => document.getElementById(id);
const FPS_POSE = 14; // people move in steps, like hand-drawn animation

toon.uniforms.fogFar.value = 75;
toon.uniforms.haze.value.set('#f6dcae');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { // some schools turn 3D graphics off
  $('begin').replaceChildren(Object.assign(document.createElement('p'), { id: 'no3d', textContent: 'This computer can’t show 3D graphics, so the game can’t start. Tell your teacher: “WebGL is turned off”.' }));
  $('skip').hidden = true;
  throw e;
}
const scene = new THREE.Scene();
const valley = new Valley(scene);
const view = new FollowCamera(valley);
const fx = new Effects(scene, view.camera, $('game'), (x, z) => valley.height(x, z));

let play = null, started = false, dirty = true, unsaved = false;
function keep() { if (play && unsaved && !play.game.s.over) save(play.game.s); unsaved = false; }
const redraw = () => (dirty = true);
const cards = new Cards((open) => {
  input.off = open || !started;
  input.clear();
  if (!open) $('view').focus({ preventScroll: true });
});
const nextYear = () => { if (play.stayed && !play.chased && !cards.now && !play.trip && !play.scene) play.turnYear(); };
const help = () => { if (!cards.now && !play.trip && !play.scene) play.showWay(); };
const input = new Input($('view'), {
  any: wake,
  jump: () => { play.evening.on ? play.evening.press() : play.swing.on ? play.letGo() : play.trip ? play.trip.jump() : !play.panning && play.you.jump(); },
  act: () => (play.evening.on ? play.evening.press() : play.panning ? play.swirl() : play.offer()?.[1]()),
  side: () => play.swirl(),
  swap: () => (play.evening.on ? play.evening.press() : play.swirl()),
  turn: (a) => view.turn(a),
  story: () => { if (!play.ending.on) play.story(); },
  next: nextYear,
  help,
});
input.off = true;

// Someone to look at behind the start screen
const actor = new Person({ ...YOU, action: 'dig' }), pup = new Dog(valley, { bark() {} });
actor.root.rotation.y = 0.5;
scene.add(actor.stand);
function scenery(t) {
  const x = 2.6, z = 4.6, a = 0.62 + Math.sin(t * 0.12) * 0.16, wide = innerWidth >= 900 ? 1.5 : 0;
  const c = view.camera, y = valley.height(x, z);
  actor.stand.position.set(x, y, z);
  actor.pose(Math.floor(t * FPS_POSE) / FPS_POSE);
  Object.assign(pup, { x: x + 1.5, z: z + 0.5, face: -1.1 });
  pup.pose(t);
  c.position.set(x + Math.sin(a) * 5.4, y + 2, z + Math.cos(a) * 5.4);
  c.lookAt(x - Math.cos(a) * wide, y + 1.15, z + Math.sin(a) * wide);
}

function begin(game, { fresh }) {
  wake();
  scene.remove(actor.stand, pup.skin);
  valley.shadows.length = 0;
  if (play) location.reload(); // only one game at a time
  if (game.year === 1851 && !game.s.dug) forget();
  if (game.year > 1851 && !photo(1851)) { valley.show(CHAPTERS[0].valley); valley.add({ swing: true }); snap(1851, renderer, scene, valley); } // for anyone starting later
  play = new Play({ game, valley, view, fx, cards, redraw, leave: () => { save(game.s); location.reload(); } });
  game.on('change', () => { redraw(); unsaved = true; }).on('goal', () => save(game.s)).on('year', () => save(game.s)).on('over', () => save({ ...JSON.parse(game.s.start), start: game.s.start }));
  started = true;
  input.off = false;
  $('start').hidden = true;
  $('game').classList.add('playing');
  if (fresh) play.yearCard(); else save(game.s);
  if (game.chapterDone) play.turnAt = 1;
}

// The start screen
const saved = load(CHAPTERS.length);
$('continue').hidden = !saved;
if (saved) $('continue').textContent = `Carry on from ${CHAPTERS[saved.chapter].year}`;
$('continue').addEventListener('click', () => begin(new Game(saved), { fresh: false }));
$('new').textContent = saved ? 'Start again from 1851' : 'Start in 1851';
$('new').addEventListener('click', () => begin(new Game(), { fresh: true }));
$('jump').append(...CHAPTERS.slice(1).map((c) => {
  const b = Object.assign(document.createElement('button'), { textContent: c.year });
  b.addEventListener('click', () => begin(Game.at(c.year), { fresh: true }));
  return b;
}));
(saved ? $('continue') : $('new')).focus({ preventScroll: true });
$('act').addEventListener('click', () => { wake(); play.offer()?.[1](); });
$('pan').addEventListener('pointerdown', () => play.swirl());
$('storyButton').addEventListener('click', () => { if (!cards.now) play.story(); });
$('onward').addEventListener('click', nextYear);
$('help').addEventListener('click', help);
let sound = 0; // 0 everything, 1 no music, 2 silent
$('mute').addEventListener('click', () => {
  sound = (sound + 1) % 3;
  setMuted(sound === 2);
  $('mute').textContent = ['Sound on', 'Music off', 'Sound off'][sound];
});

let sharp = Math.min(devicePixelRatio, 1.5);
function resize() {
  const w = $('game').clientWidth, h = $('game').clientHeight;
  renderer.setPixelRatio(sharp);
  renderer.setSize(w, h, false);
  view.resize(w, h);
}
addEventListener('resize', resize);
const paused = $('paused');
let animations = [];
function togglePause() {
  if (!started || cards.now) return;
  input.clear();
  if (paused.open) {
    paused.close();
    input.off = false;
    $('view').focus({ preventScroll: true });
    for (const animation of animations) animation.play();
    animations = [];
    last = since = performance.now();
    frames = 0;
  } else {
    input.off = true;
    animations = $('game').getAnimations({ subtree: true }).filter((a) => a.playState === 'running');
    for (const animation of animations) animation.pause();
    paused.showModal();
    keep();
  }
  doze(paused.open || document.hidden);
}
$('pause').addEventListener('click', togglePause);
$('resume').addEventListener('click', togglePause);
paused.addEventListener('cancel', (e) => { e.preventDefault(); togglePause(); });
addEventListener('keydown', (e) => {
  if (e.code === 'KeyP' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) togglePause();
});
addEventListener('visibilitychange', () => { keep(); doze(document.hidden || paused.open); });
resize();

const lane = Array.from({ length: 12 }, () => document.createElement('i')); // notes on their way
$('song').append(...lane);
$('song').addEventListener('pointerdown', () => play.evening.press());
function drawPanels() {
  const o = play.offer(), pan = play.panning;
  $('act').hidden = !o || !!cards.now;
  if (o) $('actText').textContent = o[0];
  $('pan').hidden = !pan;
  if (pan) {
    $('fill').style.width = `${(pan.n / play.game.swirls) * 100}%`;
    $('dot').style.left = `${play.marker * 100}%`;
    $('zone').style.left = `${(pan.zone - ZONE) * 100}%`;
  }
  $('hint').hidden = !!pan || !(play.trip || play.haul.on || play.hint);
  $('danger').style.opacity = play.chased ? 0.75 : play.danger ? 0.3 : 0;
  const { talk } = play, b = $('bubble'), head = talk && talk.body.stand.position;
  const at = head && fx.onScreen(head.x, head.y + 2.15, head.z);
  b.hidden = !at || !!cards.now;
  if (at) {
    if (b.textContent !== talk.text) b.textContent = talk.text;
    b.style.left = `${Math.min(80, Math.max(20, at[0]))}%`;
    b.style.top = `${Math.min(70, Math.max(30, at[1]))}%`;
  }
  const job = play.trip ?? (play.haul.on ? play.haul : null);
  $('meter').hidden = !job;
  if (job) {
    const { label, share, text, low } = job.meter;
    $('meterName').textContent = label;
    $('meterNow').style.width = `${share * 100}%`;
    $('haul').textContent = text;
    $('meter').classList.toggle('low', low);
    $('hint').textContent = job.message;
  }
  $('song').hidden = !play.evening.on || !!cards.now;
  if (play.evening.on) {
    const { notes, t } = play.evening.song, near = notes.filter((n) => n.at > t - 0.7 && n.at < t + 3.4);
    lane.forEach((el, i) => {
      const n = near[i];
      el.hidden = !n;
      if (!n) return;
      el.style.left = `${16 + (n.at - t) * 25}%`;
      el.className = n.done ?? '';
    });
  }
  if (dirty) { dirty = false; drawHud(play.game, play); }
}

let clock = 0, last = performance.now(), posed = -1, frames = 0, since = last, slow = 0;
function frame(ms) {
  if (paused.open) return requestAnimationFrame(frame);
  const dt = Math.min(0.1, Math.max(0, (ms - last) / 1000));
  last = ms;
  advanceTimers(dt);
  if (play) {
    if (!cards.now) for (let left = dt; left > 0 && !cards.now; left -= 0.034) play.tick(Math.min(left, 0.034), input);
    const t = Math.floor(play.clock * FPS_POSE) / FPS_POSE;
    if (t !== posed) play.pose((posed = t));
    if (play.photo) { play.photo = false; play.lit = 9; snap(play.game.year, renderer, valley.scene, valley, [play.pointer.near, play.pointer.far]); }
    const scene = play.trip ?? play.scene;
    if (scene) scene.look(view.camera, dt); else view.move(dt, play.you, !!play.panning || play.dog.happy > 0.3);
    drawPanels();
    const { x, z } = play.you, bank = Math.abs(z - creekAt(x));
    bush(dt, { night: valley.night, dusk: play.day > 0.68 || play.day < 0.08, trees: valley.standing.length / 46, creek: Math.max(0, 1 - bank / 9), clean: play.game.year < 1854, on: sound < 2 && !cards.now && !play.trip && !play.scene && !play.chased && play.weather.much < 0.3 });
    music({
      chased: (play.trip ? play.trip.music.chased : play.chased) && !cards.now,
      creek: play.trip ? 0 : Math.max(0, 1 - bank / 10),
      rain: play.trip ? 0 : play.weather.much,
      fire: play.trip || play.ending.on ? 0 : play.evening.on ? 1 : Math.max(0, 1 - Math.hypot(x - HOME.x, z - HOME.z) / 6),
      on: sound === 0 && (!play.scene || play.ending.on), quiet: !!cards.now,
      ending: play.ending.on ? play.ending.t : null,
    });
  } else scenery(clock);
  clock += dt;
  valley.tick(clock);
  if (++frames && ms - since > 1000) { // show the speed, and trade sharpness for it if needed
    const fps = Math.round((frames * 1000) / (ms - since));
    $('fps').textContent = fps;
    frames = 0;
    since = ms;
    if (Math.floor(ms / 1000) % 10 === 0) keep();
    slow = fps < 38 ? slow + 1 : 0;
    if (slow >= 3 && sharp <= 0.7) valley.plain = true; // the last resort: no grass
    if (slow >= 3 && sharp > 0.7) { sharp = Math.max(0.7, sharp - 0.2); slow = 0; resize(); }
  }
  renderer.render(play?.trip?.scene ?? scene, view.camera); // after any resize, which wipes the picture
  requestAnimationFrame(frame);
}
valley.show(CHAPTERS[saved?.chapter ?? 0].valley);
valley.add({ garden: true });
valley.land.dig(3.1, 5.6, 1.2, 0.8);
requestAnimationFrame(frame);
// A way in for automated play-throughs
if (location.hash === '#test') window.test = { get play() { return play; }, cards, view, valley, input, renderer, scene, skip(t) { for (let i = 0; i < t * 30 && !paused.open && !cards.now; i++) play.tick(1 / 30, input); } };
