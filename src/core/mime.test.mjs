// node --test src/core/mime.test.mjs   When nobody comes, he rests and the page draws nothing.
import test from 'node:test'; import assert from 'node:assert/strict'; import { STILL, fields } from './acting.js'; import { REST } from './beat.js';
const heard = {}; globalThis.addEventListener = (type, f) => { heard[type] = f; }; const { mime } = await import('./mime.js'); delete globalThis.addEventListener;
const all = p => [p.sink, ...p.lean, p.turn, ...p.head, ...p.left.hand];
let ms = 1000; // all pages have one clock, and it never goes back
/** He waits on a page whose clock the test moves on. run(sec) returns how many pictures changed, and jump is the most that a number of his pose changed from one picture to the next. */
const waits = t => {
  let drawn = 0, shown = null, jump = 0; t.mock.method(performance, 'now', () => ms); const he = mime({ eng: { stir() { drawn++; }, touch() {} } }, { node: { matrixWorld: { getMaxScaleOnAxis: () => 1 } }, moves: [], feet: {}, pose(p) { if (shown && p.sink !== undefined) jump = Math.max(jump, ...all(p).map((v, i) => Math.abs(v - all(shown)[i]))); if (p.sink !== undefined) shown = p; } });
  return { he, run(sec, now = null) { const was = drawn; for (let i = 0; i < sec * 30; i++) { ms += 1000 / 30; he.tick(now); } return drawn - was; }, get shown() { return shown; }, get jump() { return jump; } };
};
test('after about half a minute without anybody he stands still, and a touch, a key, a turn of the wheel or a move of the pointer wakes him softly', t => {
  const o = waits(t); assert.ok(o.run(25) > 250); o.run(20); for (const type of ['pointerdown', 'pointermove', 'wheel', 'keydown']) { assert.equal(o.run(60), 0, 'the page draws nothing'); assert.ok(all(o.shown).every((v, i) => Math.abs(v - all(fields(STILL, REST))[i]) < 1e-3)); heard[type](); assert.ok(o.run(25) > 250, type); o.run(20); } assert.ok(o.jump < .05, `${o.jump}`);
});
test('who moves the pointer now and then has him awake, also in the breath with which he goes to rest', t => { const o = waits(t); for (let i = 0; i < 40; i++) { o.run(11); heard.pointermove(); } assert.ok(o.run(11) > 110); for (const sec of [24, 25, 26, 27]) { o.run(60); heard.keydown(); o.run(sec); heard.keydown(); assert.ok(o.run(20) > 200); } assert.ok(o.jump < .05, `${o.jump}`); });
test('music wakes him too, and after it he waits again before he rests', t => { const o = waits(t); o.run(60); const beats = [0, 1, 2, 3].map(k => ({ t: k, end: k + 1, usual: 1, k, of: 4, size: 1, short: .3, loud: .6 })); assert.ok(o.run(2, { at: [0, .5, 0, 0, 1], beats, i: 1, f: .5 }) > 0); assert.ok(o.run(20) > 200); o.run(30); assert.equal(o.run(30), 0); });
