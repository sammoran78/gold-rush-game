// Bushrangers: when you carry gold down the Melbourne road, two of them jump out and try to take it.
const { sin, cos, max, min, hypot, atan2, random, PI } = Math;
const angle = (a) => atan2(sin(a), cos(a));
// They get slower each time they rob you, so nobody is stuck for long
const SPEED = 5.5, TIRED = 0.88, GIVE_UP = 16, GRAB = 1.2;

export class Ambush {
  // world gives { H, solid, you, dog, safe(), on: { spring, caught, scared, end } }
  constructor(men, world) {
    this.w = world;
    this.men = men.map((who) => ({ who, x: 0, z: 0, face: 0, v: 0, state: 'off', run: random() }));
    this.t = 0;
    this.robbed = 0;
    this.show();
  }
  get active() { return this.men.some((m) => m.state !== 'off'); }
  get chasing() { return this.men.some((m) => m.state === 'chase' || m.state === 'wait'); }
  get closest() { // the one the dog should go for
    const { dog } = this.w;
    return this.men.filter((m) => m.state === 'chase').sort((a, b) => hypot(a.x - dog.x, a.z - dog.z) - hypot(b.x - dog.x, b.z - dog.z))[0];
  }
  spring(ahead) { // step out in front, one on each side of the road
    const { you, solid } = this.w;
    this.men.forEach((m, i) => {
      const a = ahead + (i ? 0.42 : -0.42);
      m.x = you.x + sin(a) * 9.5;
      m.z = you.z + cos(a) * 9.5;
      for (const o of solid) if (hypot(m.x - o.x, m.z - o.z) < o.r + 0.5) m.x += o.r + 1;
      m.face = atan2(you.x - m.x, you.z - m.z);
      m.state = 'wait';
      m.v = 0;
    });
    this.t = 0;
    this.show();
    this.w.on.spring(this.men[0]);
  }
  // A slam nearby bowls them over, and they run for it. Returns whether it hit anyone.
  slammed(x, z) {
    const hit = this.men.filter((m) => m.state === 'chase' && hypot(m.x - x, m.z - z) < 3.6);
    for (const m of hit) { m.state = 'flee'; m.v = -5; this.w.on.scared(m, true); }
    if (hit.length && !this.chasing) this.w.on.end();
    return hit.length > 0;
  }
  flee() { for (const m of this.men) if (m.state !== 'off') m.state = 'flee'; this.t = 0; }
  stop() { for (const m of this.men) m.state = 'off'; this.show(); }
  show() { for (const m of this.men) m.who.stand.visible = m.who.shadow.visible = m.state !== 'off'; }
  move(dt) {
    if (!this.active) return;
    const { you, dog, H, solid, on } = this.w;
    this.t += dt;
    if (this.chasing && (this.w.safe() || this.t > GIVE_UP)) { this.flee(); on.end(); }
    for (const m of this.men) {
      if (m.state === 'off') continue;
      const gap = hypot(you.x - m.x, you.z - m.z);
      if (m.state === 'wait') { if (this.t > 0.6) m.state = 'chase'; else continue; } // a moment to react
      if (m.state === 'chase') {
        if (hypot(dog.x - m.x, dog.z - m.z) < 1.3 && this.t > 2.6) { m.state = 'flee'; on.scared(m); if (!this.chasing) on.end(); }
        else if (gap < GRAB) { this.robbed++; this.flee(); on.caught(m); return; }
      }
      const away = m.state === 'flee';
      if (away && (gap > 20 || hypot(m.x, m.z) > 27)) { m.state = 'off'; this.show(); continue; }
      let want = away ? atan2(m.x - you.x, m.z - you.z) : atan2(you.x - m.x, you.z - m.z);
      for (const o of solid) {
        const ox = o.x - m.x, oz = o.z - m.z, off = angle(atan2(ox, oz) - want);
        if (hypot(ox, oz) < o.r + 1.8 && Math.abs(off) < 1) want -= (off >= 0 ? 1 : -1) * (1.2 - Math.abs(off));
      }
      m.v += ((away ? 6.5 : SPEED * TIRED ** this.robbed) - m.v) * min(1, dt * 4);
      m.face += angle(want - m.face) * min(1, dt * 7);
      m.x += sin(m.face) * m.v * dt;
      m.z += cos(m.face) * m.v * dt;
      m.run += m.v * dt * 0.225;
      for (const o of solid) { const q = hypot(m.x - o.x, m.z - o.z), r = o.r + 0.3; if (q < r && q) { m.x = o.x + ((m.x - o.x) / q) * r; m.z = o.z + ((m.z - o.z) / q) * r; } }
    }
  }
  pose(t) {
    for (const m of this.men) {
      if (m.state === 'off') continue;
      const y = this.w.H(m.x, m.z), moving = m.state !== 'wait';
      m.who.action = moving ? 'walk' : 'idle';
      m.who.stand.position.set(m.x, y, m.z);
      m.who.root.rotation.y = m.face;
      m.who.shadow.position.set(m.x, y + 0.05, m.z);
      m.who.pose(moving ? Math.floor(m.run * 16) / 16 : t);
    }
  }
}
