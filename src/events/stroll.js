// People with somewhere to be: they walk a short round, rest at each stop, and stand still when you come near.
const { sin, cos, atan2, hypot, min } = Math;

export function stroll(play, dt) {
  const { you, valley, staff, race } = play;
  for (const w of staff) {
    const { route, pace, body } = w;
    if (!route || (race.on && race.runner === w) || !['idle', 'walk', 'wave'].includes(body.action)) continue;
    w.stop ??= 0;
    w.rest = (w.rest ?? 2) - dt;
    const [x, z] = w.at, [tx, tz] = route[(w.stop + 1) % route.length], far = hypot(tx - x, tz - z);
    const wait = w.rest > 0 || play.talk?.body === body || hypot(you.x - x, you.z - z) < 4.2;
    if (!wait) body.action = 'walk';
    else if (body.action === 'walk') body.action = 'idle';
    if (wait) continue;
    const want = atan2(tx - x, tz - z), r = body.root.rotation, step = min(far, pace * dt), nx = x + sin(want) * step, nz = z + cos(want) * step, y = valley.height(nx, nz);
    r.y += atan2(sin(want - r.y), cos(want - r.y)) * min(1, dt * 8);
    w.at = [nx, nz, want];
    w.run = (w.run ?? 0) + step * 0.27;
    Object.assign(w.solid, { x: nx, z: nz });
    body.stand.position.set(nx, y, nz);
    body.shadow.position.set(nx, y + 0.04, nz);
    if (far < 0.1) { w.stop = (w.stop + 1) % route.length; w.rest = 1.5 + 4 / pace; }
  }
}
export const steps = (w, t) => (w.body.action === 'walk' ? Math.floor((w.run ?? 0) * 16) / 16 : t);
