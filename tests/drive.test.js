import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Drive, LENGTH, BAGS, PAY, LANES, lean } from '../src/core/drive.js';

// Steers for the clearest line, looking a little way ahead, as a careful player would.
function careful(drive) {
  const BAD = ['log', 'hole', 'sheep'];
  const near = drive.items.filter((i) => !i.gone && i.d > drive.d - 1 && i.d < drive.d + 24);
  const hump = near.find((i) => i.kind === 'hump');
  let to = hump?.u;
  if (to === undefined) {
    const first = near.find((i) => BAD.includes(i.kind)), row = near.filter((i) => first && BAD.includes(i.kind) && i.d < first.d + 3);
    const free = LANES.filter((u) => !row.some((i) => Math.abs(i.u - u) < 1));
    to = (free.length ? free : LANES).sort((a, b) => Math.abs(a - drive.u) - Math.abs(b - drive.u))[0];
  }
  const need = to - drive.u + lean(drive.d) * 0.6;
  return { x: Math.abs(need) < 0.25 ? 0 : Math.sign(need), y: 0 };
}
const seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647; // the same roads every time
const run = (drive, steer) => { for (let i = 0; i < 6000 && !drive.done; i++) drive.tick(1 / 30, steer(drive)); return drive; };

test('a careful driver keeps most of the luggage on any road', () => {
  const kept = Array.from({ length: 200 }, (_, i) => run(new Drive(seeded(i * 991 + 7)), careful)).map((d) => { assert.ok(d.done); return d.bags; });
  const mean = kept.reduce((a, b) => a + b) / kept.length;
  assert.ok(mean > 3.2, `kept ${mean} of ${BAGS}`);
});

test('nobody is stuck: even without steering the coach gets there and earns something', () => {
  for (let i = 0; i < 50; i++) {
    const d = run(new Drive(seeded(i * 77 + 3)), () => ({ x: 0, y: 0 }));
    assert.ok(d.d >= LENGTH && d.clock < 90 && d.bags >= 0 && d.pay >= PAY.stage);
  }
});

test('a hump throws you over logs, and calling to the horses needs a rest', () => {
  const d = new Drive(() => 0.5);
  d.items = [{ kind: 'hump', d: 30, u: 0, side: 1 }, { kind: 'log', d: 39, u: 0, side: 1 }];
  const said = [];
  while (d.d < 60) { d.u = 0; said.push(...d.tick(1 / 30, { x: 0, y: 0 })); }
  assert.deepEqual(said, ['hump', 'land']);
  assert.equal(d.hup(), true);
  assert.equal(d.hup(), false);
});
