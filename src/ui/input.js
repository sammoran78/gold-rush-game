// Keyboard, mouse and touch, turned into one set of controls.
const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', KeyF: 'dig', ShiftLeft: 'dig', ShiftRight: 'dig' };

export class Input {
  constructor(view, on) { // on: { any(), jump(), act(), side(), swap(), turn(amount), story(), next(), help() }
    this.held = new Set();
    this.mouseDig = false;
    this.off = false; // while a card is open
    this.drag = null;
    const press = (k) => { this.held.add(k); if (k === 'l' || k === 'r') on.side(); };
    addEventListener('keydown', (e) => {
      if (this.off || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = MAP[e.code], once = { Space: on.jump, KeyE: on.act, KeyJ: on.story, KeyN: on.next, KeyH: on.help }[e.code];
      if (!k && !once) return;
      e.preventDefault();
      on.any();
      if (e.repeat) return;
      k ? press(k) : once();
    });
    addEventListener('keyup', (e) => this.held.delete(MAP[e.code]));
    addEventListener('blur', () => this.clear());
    view.addEventListener('pointerdown', (e) => {
      if (this.off) return;
      on.any();
      this.drag = { x: e.clientX, far: 0 };
      view.setPointerCapture(e.pointerId);
      this.mouseDig = e.pointerType === 'mouse';
      on.swap();
    });
    view.addEventListener('pointermove', (e) => {
      const drag = this.drag;
      if (!drag || this.off) return;
      const d = e.clientX - drag.x;
      drag.x = e.clientX;
      drag.far += Math.abs(d);
      if (drag.far > 8) { this.mouseDig = false; on.turn(-d * 0.007); }
    });
    for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, () => { this.drag = null; this.mouseDig = false; });
    for (const b of document.querySelectorAll('[data-hold]')) { // on-screen buttons for touch
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (this.off) return;
        on.any();
        b.dataset.hold === 'jump' ? on.jump() : press(b.dataset.hold);
      });
      for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, () => this.held.delete(b.dataset.hold));
    }
  }
  clear() { this.drag = null; this.held.clear(); this.mouseDig = false; }
  get steer() { const h = this.held; return { x: h.has('r') - h.has('l'), y: h.has('u') - h.has('d') }; }
  get dig() { return this.held.has('dig') || this.mouseDig; }
  get idle() { return !this.held.size && !this.mouseDig; }
}
