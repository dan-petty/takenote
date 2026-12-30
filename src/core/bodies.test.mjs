import test from 'node:test'; import assert from 'node:assert/strict';
import { around, strings } from './bodies.js';
const line = (z, x0 = 0, x1 = .6) => [[x0, 0, z], [x1, 0, z]], body = (what, pts) => ({ what, pts }), box = (x0, x1, y0, y1, z0, z1) => [[x0, y0, z0], [x1, y1, z1]];
test('of four strings only the one with the wave sounds, also when a finger makes it shorter', () => {
  const four = [0, .007, .014, .021].map((z, i) => body(i, line(z))), wave = [[.3, 0, .0071], [.6, 0, .0071]]; assert.deepEqual(strings(four, [wave]), [1]);
});
test('the two strings of a lute that stand close together sound both', () => { const six = [0, .002, .012, .014].map((z, i) => body(i, line(z))); assert.deepEqual(strings(six, [line(.012)]), [2, 3]); });
test('when no string lies on the wave, or all are one body, the whole part sounds', () => { assert.equal(strings([body('a', line(.02)), body('b', line(.03))], [line(0)]), null); assert.equal(strings([body('a', line(0))], [line(0)]), null); });
test('of many pipes only the one around the wave sounds, and not the board that holds them', () => {
  const pipes = [0, .1, .2].map((x, i) => body(i, box(x - .03, x + .03, 0, 2, -.03, .03))), board = body('board', box(-1, 1, -.1, 2.1, -.2, .2)); assert.deepEqual(around([...pipes, board], [[.1, 0, 0], [.1, 2, 0]]), [1]); assert.equal(around(pipes, [[.5, 0, 0], [.5, 2, 0]]), null);
});
