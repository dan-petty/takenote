import test from 'node:test';
import assert from 'node:assert/strict';
import { along, waveLines } from './waves.js';
const line = [[0, 0, 0], [1, 0, 0]];
test('points along a path stand at equal steps', () => { const p = along([[0, 0, 0], [1, 0, 0], [1, 1, 0]], 4); assert.deepEqual(p.map(q => q.p), [[0, 0, 0], [.5, 0, 0], [1, 0, 0], [1, .5, 0], [1, 1, 0]]); });
test('a string rests at both ends and swings in the middle', () => {
  const { moving: [m] } = waveLines([{ pts: line, kind: 'string', k: 1, dir: [0, 1, 0], size: .1 }], 0);
  assert.ok(Math.abs(m[0][1]) < 1e-9 && Math.abs(m.at(-1)[1]) < 1e-9); assert.ok(Math.abs(Math.max(...m.map(p => p[1])) - .1) < 1e-3);
});
test('each higher tone of a string has one more point that does not move', () => { for (const k of [1, 2, 3, 5]) assert.equal(waveLines([{ pts: line, kind: 'string', k, dir: [0, 1, 0], size: .1 }], 0).still.length, k - 1); });
test('the wave goes on over a gap between two parts', () => {
  const far = [[2, 0, 0], [3, 0, 0]], { moving: [m] } = waveLines([{ pts: line, kind: 'open', k: 1, dir: [0, 1, 0], size: .1 }, { pts: far, kind: 'open', k: 1, dir: [0, 1, 0], size: .1 }], 0);
  const end = m.findIndex(p => p[0] >= 2); assert.ok(Math.abs(m[end][1] - m[end - 1][1]) < 1e-9); assert.ok(Math.abs(m[end][1]) < 1e-9); // the middle of an open pipe rests
});
test('an instrument in which nothing swings has no waves and gives no error', () => { assert.deepEqual(waveLines([], .3), { moving: [], rest: [], still: [] }); });
