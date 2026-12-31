// node --test src/sound/sinc.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { fast } from './simd.js'; import { kernel, padded, plain, read, TAPS } from './sinc.js';
const db = v => 20 * Math.log10(v), sound = padded(Float32Array.from({ length: 60000 }, (_, i) => .4 * Math.sin(i * .05) + .3 * Math.sin(i * .9 + 1) + .2 * Math.sin(i * i * 1e-5))), worst = (a, b) => a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0);

test('WebAssembly and JavaScript read the same sound: steady, sliding, over many pages of its memory, and two octaves higher', () => {
  for (const [place, step, more, n] of [[0, 1, 0, 300], [.37, 1739 / 2048, 0, 20000], [.9, 1.3, 2e-6, 256], [.5, 1.9, -3e-6, 700], [3.2, 8397 / 2048, 0, 14000], [.1, 615 / 2048, 0, 9000]]) {
    const a = new Float32Array(n + 20).fill(7), b = a.slice(), t = kernel(step); assert.equal(fast(sound, 1, place, step, more, a, 10, n, t, TAPS), true); plain(sound, 1, place, step, more, b, 10, n, t); assert.ok(db(worst(a, b)) < -125, `step ${step}: ${db(worst(a, b))}`);
    assert.ok(a.slice(0, 10).every(v => v === 7) && a.slice(10 + n).every(v => v === 7), 'it writes nothing beside its place'); assert.ok(a.slice(10, 10 + n).some(v => Math.abs(v) > .3));
  }
});
test('a browser without WebAssembly gets the same sound from JavaScript', async t => {
  const own = globalThis.WebAssembly; t.after(() => { globalThis.WebAssembly = own; }); globalThis.WebAssembly = undefined; const { fast: none } = await import('./simd.js?without'), y = new Float32Array(9); assert.equal(none(sound, 1, 0, 1, 0, y, 0, 9, kernel(1), TAPS), false); assert.ok(y.every(v => v === 0));
});
test('it also reads with steps that are longer than its memory, and with steps that nearly come to rest', () => { for (const [step, more, n] of [[9000, 0, 6], [1, -1 / 256, 256]]) { const a = new Float32Array(n), b = a.slice(); read(sound, 1, 0, step, more, a, 0, n, kernel(1)); plain(sound, 1, 0, step, more, b, 0, n, kernel(1)); assert.ok(db(worst(a, b)) < -125); } });
