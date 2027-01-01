// node --test src/core/delay.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { delays } from './delay.js';
/** What a browser keeps, and one that keeps nothing: a private window. */
const box = (all = {}) => ({ all, get() { return structuredClone(this.all); }, set(o) { this.all = structuredClone(o); } }), closed = { get: () => ({}), set() {} }, live = {}, file = { tone: true };

test('a room with no value asks, one measurement is enough for all rooms, and for the next visit', () => {
  const store = box(), page = delays(store, box()), reading = page(live), conducting = page(live); assert.deepEqual([reading.asks, reading.known, reading.by, reading.own, reading.late], [true, false, 0, undefined, 0]);
  reading.set(.12); for (const d of [reading, conducting, delays(store, box())(live)]) assert.deepEqual([d.asks, d.known, d.by, d.own, d.late], [false, true, .12, 0, .12]);
});
test('an <audio> element has its own value, because it is late by another time', () => { const store = box(), page = delays(store, box()); page(file).set(.2); assert.equal(page(live).asks, true); page(live).set(.05); assert.deepEqual([page(file).by, page(live).by], [.2, .05]); assert.deepEqual([delays(store, box())(file).by, delays(store, box())(live).by], [.2, .05]); });
test('a value that the reading game kept before is taken over once, with what the judge had learned', () => {
  const old = box({ delay: .15, own: -.03, stars: [1, 2] }), store = box(), d = delays(store, old)(live); assert.deepEqual([d.asks, d.by, d.own], [false, .15, -.03]); d.set(.3); old.set({ delay: .1 }); assert.equal(delays(store, old)(live).by, .3); assert.equal(delays(store, old)(file).asks, true);
  for (const delay of [undefined, null, 'x', 9]) assert.equal(delays(box(), box({ delay, own: .1 }))(live).asks, true);
});
test('a value in the store that cannot be right is not used', () => {
  for (const by of [9, -1, '0.1', null, NaN, {}]) assert.equal(delays(box({ live: { by } }), box())(live).asks, true, `${by}`); for (const live of [null, 'x', 5, []]) assert.equal(delays(box({ live }), box())({}).asks, true);
  const d = delays(box({ live: { by: .1, own: 7 } }), box())(live); assert.deepEqual([d.by, d.own], [.1, 0]);
});
test('who goes on without it is not asked again in this visit, and has the usual value', () => { const store = box(), page = delays(store, box()), d = page(live); d.skip(); for (const s of [live, file]) assert.deepEqual([page(s).asks, page(s).known, page(s).late], [false, false, 0]); d.set(.1); assert.equal(d.known, true); assert.equal(delays(box(), box())(live).asks, true); });
test('what the judge learns stands beside the value, and a new measurement begins without it', () => {
  const store = box(), d = delays(store, box())(live); d.learn(-.04); assert.deepEqual([d.known, d.asks, d.own, d.late], [false, true, -.04, 0]); d.set(.2); assert.deepEqual([d.by, d.own, d.late], [.2, 0, .2]); d.learn(-.04); assert.ok(Math.abs(d.late - .16) < 1e-9); assert.equal(d.by, .2); assert.equal(delays(store, box())(live).own, -.04); d.set(.1); assert.equal(d.own, 0);
});
test('who taps before the click hears nothing sooner', () => { const d = delays(box(), box())(live); d.set(-.06); assert.deepEqual([d.by, d.late], [-.06, 0]); });
test('it holds until the page closes where the browser keeps nothing', () => { const page = delays(closed, closed); page(live).set(.1); assert.deepEqual([page(live).by, page(live).asks], [.1, false]); });
test('where the page puts the clock of an element right, a value from before stays right, and what it writes an older page can read', () => {
  const right = { tone: true, delay: -.065 }, store = box({ file: { by: -.05, own: -.02 }, live: { by: .03, own: .01 } }), d = delays(store, box())(right), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`); assert.deepEqual([d.asks, d.known, d.own], [false, true, -.02]); near(d.by, .015); assert.equal(d.late, 0);
  d.learn(.04); near(d.late, .055); d.set(.1); near(d.by, .1); assert.deepEqual(store.all, { file: { by: .035, own: 0 }, live: { by: .03, own: .01 } }); near(delays(store, box())(right).by, .1); near(delays(store, box())(file).by, .035);
  for (const by of [-.2, .5]) { d.set(by); const next = delays(store, box())(right); assert.equal(next.asks, false, 'each value that one can measure is there in the next visit'); near(next.by, by); } const old = delays(box(), box({ delay: .15, own: -.03 }))(right); near(old.by, .215); assert.equal(old.own, -.03); assert.equal(delays(box(), box())(right).by, 0);
});
test('the clock of the sound card has a delay of its own, and a value for it stays as it is', () => { const store = box({ live: { by: .12, own: 0 } }), d = delays(store, box())({ delay: .006 }); assert.equal(d.by, .12); d.set(.2); assert.deepEqual(store.all.live, { by: .2, own: 0 }); });
