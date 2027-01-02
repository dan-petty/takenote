// node --test src/core/bends.test.mjs   The marks for a pitch that moves: their words, and the line on the body of a note.
import assert from 'node:assert/strict'; import test from 'node:test';
import { lineOf, marksIn, moves } from './bends.js';

const of = (...marks) => marks.map(m => (typeof m === 'string' ? { mark: m, at: 0, long: 2 } : m)), low = line => line.filter(p => p[1] > .5).map(p => p[0]);
test('a piece says which marks it has, and a note says what it does', () => {
  assert.deepEqual(marksIn([{}, { marks: of('fall') }, { marks: of('slide', 'fall') }]), ['slide', 'fall']); assert.deepEqual(marksIn([{}]), []);
  assert.equal(moves(), ''); assert.equal(moves(of('slide', 'fall')), ' It slides up to its pitch. It falls at its end.'); assert.equal(moves(of('slide'), true), ' It slides from the last note.');
});
test('the line goes from one end of the body to the other, and is low where the pitch is low', () => {
  for (const marks of [['slide'], ['bend'], ['fall'], ['slide', 'fall'], ['slide', 'bend', 'fall']]) for (const size of [.1, 1, 9]) { const line = lineOf(of(...marks), 2, size, .6); assert.equal(line[0][0], 0); assert.ok(Math.abs(line.at(-1)[0] - size) < 1e-9); for (const [i, [x, y]] of line.entries()) { assert.ok(y > -1e-9 && y < 1 + 1e-9, `${marks} ${y}`); if (i) assert.ok(x >= line[i - 1][0] - 1e-9, `${marks} goes back`); } }
  const size = 4, slide = low(lineOf(of('slide'), 2, size, .6)), fall = low(lineOf(of('fall'), 2, size, .6)), bend = low(lineOf(of('bend'), 2, size, .6)); assert.ok(Math.max(...slide) < .4); assert.ok(Math.min(...fall) > 3.5); assert.ok(Math.min(...bend) > 1 && Math.max(...bend) < 2.5);
});
test('a bend on the later part of a tied note stands there', () => { const bend = low(lineOf([{ mark: 'bend', at: 1, long: 1 }], 2, 4, .6)); assert.ok(Math.min(...bend) > 2, `${bend}`); });
