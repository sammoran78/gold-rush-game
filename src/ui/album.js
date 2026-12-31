// A picture of the valley from the same spot at the start of every year, to show how it changes.
import * as THREE from 'three';
import { toon } from '../world/shapes.js';

const KEY = 'gold-rush-photos', W = 480, H = 270;
const camera = new THREE.PerspectiveCamera(48, W / H, 0.1, 160);
camera.position.set(10, 10.5, 15);
camera.lookAt(-3.5, 0, -5);
camera.updateMatrixWorld();

let photos = {};
try { photos = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* no saved pictures, or storage is blocked */ }
export const photo = (year) => photos[year];
export const forget = () => { photos = {}; };
export function snap(year, renderer, scene, valley, hide = []) {
  const { mood } = valley, fog = toon.uniforms.fogFar, far = fog.value;
  valley.mood = null; // the same light and air every time, so only the valley changes
  fog.value = 75;
  valley.daylight(0.3);
  const shown = hide.map((o) => o.visible);
  for (const o of hide) o.visible = false;
  renderer.render(scene, camera);
  valley.mood = mood;
  fog.value = far;
  hide.forEach((o, i) => { o.visible = shown[i]; });
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  c.getContext('2d').drawImage(renderer.domElement, 0, 0, W, H);
  photos[year] = c.toDataURL('image/jpeg', 0.8);
  try { localStorage.setItem(KEY, JSON.stringify(photos)); } catch { /* keep them for now, just not next time */ }
}
