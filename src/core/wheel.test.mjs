import test from 'node:test'; import assert from 'node:assert/strict'; import { source, step } from './wheel.js';
const e = o => ({ deltaMode: 0, deltaX: 0, deltaY: 0, wheelDeltaY: 0, ctrlKey: false, metaKey: false, ...o });
test('a mouse wheel is known by its whole notches', () => {
  for (const o of [{ deltaY: 100, wheelDeltaY: -120 }, { deltaY: -66.67, wheelDeltaY: 120 }, { deltaY: 200, wheelDeltaY: -240 }, { deltaY: 3, deltaMode: 1, wheelDeltaY: -120 }, { deltaY: 4.000244140625, wheelDeltaY: -12 }]) assert.equal(source(e(o)), 'mouse', JSON.stringify(o));
});
test('two fingers on a trackpad slide in small steps, also sideways', () => {
  for (const o of [{ deltaY: 4, wheelDeltaY: -12 }, { deltaY: 1.25, wheelDeltaY: -3 }, { deltaX: 7, deltaY: 2, wheelDeltaY: -6 }, { deltaX: 100, deltaY: 0 }, { deltaX: 3, deltaY: 40, wheelDeltaY: -120 }]) assert.equal(source(e(o)), 'pad', JSON.stringify(o));
});
test('a pinch comes with the Ctrl key', () => { assert.equal(source(e({ deltaY: -2.5, ctrlKey: true, wheelDeltaY: 7 })), 'pinch'); });
test('steps are css pixels, whatever unit the browser uses', () => { assert.deepEqual(step(e({ deltaY: 3, deltaMode: 1 })), [0, 99]); });
