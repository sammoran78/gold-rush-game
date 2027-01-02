import { audio, load, source } from './sound.js';
import { SCENE } from '../core/finale.js';

// Fade each layer independently. Keep silent layers stopped, including while
// decoding, if the player has already left the scene.
const layers = new Map();
let restUntil = 0;
function level(name, volume, fade = 0.24, offset = 0) {
  const ctx = audio();
  let layer = layers.get(name);
  if (!volume) {
    if (!layer) return;
    layers.delete(name);
    layer.gain?.setTargetAtTime(0, ctx.currentTime, fade);
    layer.node?.stop(ctx.currentTime + fade * 5);
    return;
  }
  if (layer) {
    if (Math.abs(layer.volume - volume) > 0.004) {
      layer.volume = volume;
      layer.gain?.setTargetAtTime(volume, ctx.currentTime, fade);
    }
    return;
  }
  layer = { volume };
  layers.set(name, layer);
  start(name, layer, ctx, fade, offset);
}

async function start(name, layer, ctx, fade, offset) {
  const buffer = await load(name);
  if (!buffer || offset >= buffer.duration || layer !== layers.get(name)) return;
  Object.assign(layer, source(buffer, 0));
  if (name === 'waltz') {
    layer.node.onended = () => {
      if (layers.get(name) !== layer) return;
      layers.delete(name);
      restUntil = ctx.currentTime + 24; // give the valley some quiet between verses
    };
  } else layer.node.loop = name !== 'fanfare';
  layer.gain.setTargetAtTime(layer.volume, ctx.currentTime, fade);
  layer.node.start(0, offset);
}

export function music({ chased, creek, rain, fire, on, quiet, ending }) {
  const ctx = audio();
  if (!ctx) return;
  level('creek', quiet ? 0 : creek * 0.42);
  level('rain', quiet ? 0 : rain * 0.14);
  level('fire', quiet ? 0 : fire * 0.52);
  // Rejoin the flag raise in time if music is switched back on partway through.
  const fanfare = on && ending >= SCENE.raise && ending < SCENE.exit;
  level('fanfare', fanfare ? 0.52 : 0, 0.02, ending - SCENE.raise);
  const background = on && (ending == null || ending > 20);
  if (chased) restUntil = Math.max(restUntil, ctx.currentTime + 3);
  level('chase', background && chased ? 0.18 : 0, 0.08);
  level('waltz', background && !chased && ctx.currentTime >= restUntil ? (quiet ? 0.055 : 0.115) : 0, 0.1);
}
