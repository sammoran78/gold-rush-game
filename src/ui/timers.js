// Delayed gameplay and HUD effects advance only while the game is running.
const pending = new Set();
export function after(callback, ms) {
  const timer = { callback, ms };
  pending.add(timer);
  return () => pending.delete(timer);
}

export function advanceTimers(dt) {
  for (const timer of pending) {
    timer.ms -= dt * 1000;
    if (timer.ms <= 0) {
      pending.delete(timer);
      timer.callback();
    }
  }
}
