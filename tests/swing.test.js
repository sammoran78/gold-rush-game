import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { RopeSwing } from '../src/actors/swing.js';
import { Player } from '../src/actors/player.js';
import { SWING, creekAt } from '../src/world/terrain.js';

const none = () => {};
function setUp() {
  const valley = { solid: [], scene: { add: none }, height: (x, z) => (Math.abs(z - creekAt(x)) < 2.2 ? -1 : 0) }, landings = [];
  const you = new Player({ stand: { position: new THREE.Vector3(SWING.x, 0, SWING.z) } }, valley, { jump: none, land: none, step: none, strike: none, slam: none });
  const swing = new RopeSwing(valley, { landed: (...l) => landings.push(l) });
  swing.hang(1851, you);
  return { you, swing, landings };
}
const DT = 1 / 60;
function ride(push, letGo) { // swing until letGo says so, then fly
  const { you, swing, landings } = setUp();
  swing.grab(you);
  let most = 0, t = 0;
  for (; t < 40 && !letGo(swing, t); t += DT) { swing.move(DT, you, push(swing)); most = Math.max(most, swing.a); }
  swing.leap(you);
  for (let i = 0; i < 300 && !landings.length; i++) { you.move(DT, { steer: { x: 0, y: 0 }, camera: 0 }); swing.move(DT, you, 0); }
  return { most, t, landing: landings[0], you };
}
test('pushing in time takes you across the creek in under 12 seconds', () => {
  const { landing: [metres, splash, across], t, you } = ride((s) => Math.sign(s.v), (s) => s.a > 0.65 && s.v > 1.8);
  assert.ok(t < 12, `${t} seconds`);
  assert.ok(across && !splash, `landed ${metres} m away`);
  assert.equal(you.fling, null);
});
test('letting go straight away drops you near the rope or in the creek', () => {
  const { landing: [metres, , across] } = ride(() => 0, (s, t) => t > 1);
  assert.ok(!across && metres < 5);
});
test('the rope goes when the tree is cut down', () => {
  const { you, swing } = setUp();
  assert.ok(swing.near(you));
  swing.hang(1854, you);
  assert.ok(!swing.near(you));
});
