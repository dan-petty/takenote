import test from 'node:test'; import assert from 'node:assert/strict'; import { calm } from './calm.js'; import { glow } from './glow.js';
/** Plays notes [start, end] of things at 60 pictures in a second: the seconds in which each light goes on and off. */
const play = (notes, end) => {
  let now = 0; const g = glow(() => now), lit = {}; let was = []; for (let i = 0; i <= end * 60; i++) { const old = now; now = i / 60; for (const [who, a, b] of notes) { if (b > old && b <= now) g.turn(who, -1); if ((a > old || !i) && a <= now) g.turn(who, 1); } g.see(list => { for (const who of [...was, ...list]) if (was.includes(who) !== list.includes(who)) (lit[who] ??= []).push(now); was = list; }); } return lit;
};
test('quick notes keep one light, and it goes out after them', () => { const { a } = play(Array.from({ length: 16 }, (_, i) => ['a', i / 8, i / 8 + .06]), 4); assert.equal(a.length, 2); assert.ok(a[1] > 1.93 && a[1] < 2.5, `${a[1]}`); });
test('a short note on each second beat of a quick march keeps its light, too', () => { const q = 60 / 148; assert.equal(play(Array.from({ length: 8 }, (_, i) => ['a', 2 * i * q, (2 * i + 1) * q]), 8).a.length, 2); });
test('a slow beat shows, but not when the visitor wants no flashing: then a light goes with the phrases', () => {
  const beats = [...Array.from({ length: 8 }, (_, i) => ['a', i, i + .3]), ['a', 14, 15]]; assert.equal(play(beats, 20).a.length, 18); calm.on = true; try { assert.equal(play(beats, 20).a.length, 4); } finally { calm.on = false; }
});
test('two voices of one group are one light, and silence comes at once', () => {
  let now = 0, list = null; const g = glow(() => now), see = () => g.see(l => { list = l; }); g.turn('a', 1); g.turn('a', 1); g.turn(undefined, 1); see(); assert.deepEqual(list, ['a']); g.turn('a', -1); now = 5; list = null; see(); assert.equal(list, null, 'nothing new, nothing to draw'); g.clear(); see(); assert.deepEqual(list, []);
});
