// node --test src/sound/ahead.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { ahead } from './ahead.js';

/** Plays twenty seconds of a made instrument into an element that only counts. times: how many times slower the mixer seems to be. Returns how many pieces were there when the music could begin. */
async function begun(t, times) {
  const now = performance.now.bind(performance), reel = { end: 0, frame: 0, n: 0, add(out, n) { this.end += n; this.n++; }, finish() {}, halt() {} }; t.mock.method(performance, 'now', () => now() * times);
  const player = { ctx: { sampleRate: 8000 }, way: null, about: async () => ({ recipe: 'reed', gain: 1, with: {} }), reel: async () => reel }, list = Array.from({ length: 20 }, (_, i) => ({ id: 'oboe', note: 70, force: .6, at: i, dur: .9, voice: 0 }));
  const tape = await ahead(player, list), { n } = reel; tape.stop(); t.mock.restoreAll(); return n;
}
test('a device that mixes slower than it plays begins later, so that the element does not run dry', async t => {
  assert.equal(await begun(t, .001), 3); const slow = await begun(t, 1e4); assert.ok(slow > 30, `${slow} pieces of 40`);
});
