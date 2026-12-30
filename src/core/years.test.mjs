import test from 'node:test';
import assert from 'node:assert/strict';
import { PX, alive, near, plan, readYear, spans, stage, turns, yearArg } from './years.js';

const viol = { from: 1480, to: 1787, back: 1905 }, lur = { from: -1000, to: -400, back: null }, violin = { from: 1530, to: null };
test('an instrument can come back', () => {
  assert.deepEqual([1400, 1480, 1787, 1800, 1905, 2026].map(y => stage(viol, y)), ['later', 'use', 'use', 'gone', 'use', 'use']);
  assert.equal(stage(lur, 0), 'gone'); assert.equal(alive(lur), false); assert.equal(alive(viol), true); assert.equal(stage(violin, 2026), 'use');
});
test('the slider stops at each change', () => { const t = turns([viol, lur, violin]); assert.deepEqual(t, [-1000, -400, 1480, 1530, 1787, 1905]); assert.equal(near(t, 1600), 1530); assert.equal(near(t, -5000), -1000); });
test('the bars count each instrument once', () => { const s = spans([viol, lur, violin, { from: 1983 }]); assert.equal(s.reduce((a, b) => a + b.n, 0), 4); assert.equal(s[0].n, 1); assert.equal(s.at(-1).from, 1950); });
test('a year has an address, also before the common era', () => { for (const y of [1830, -500, 7]) assert.equal(readYear(yearArg(y)), y); assert.equal(readYear('violin'), null); assert.match(yearArg(-500), /^[a-z0-9-]+$/); });
test('the sections of a period stand side by side', () => {
  const p = plan([9, 0, 4, 1]); assert.deepEqual(p.lanes.map(l => l.n), [3, 0, 1, 1]); assert.equal(p.rows, 4); assert.equal(p.lanes[2].x, p.lanes[0].x + 3 * PX + .5); assert.ok(Math.abs(p.lanes[0].x * -2 - p.W) < 1e-9);
});
