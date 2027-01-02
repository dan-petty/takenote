// node --test src/sound/nodes.test.mjs   The notes of synthesizers as samples, with a card that only writes down what it is asked for.
import assert from 'node:assert/strict'; import test from 'node:test';
import { bound, offline, RATE } from './nodes.js'; import { recipes } from './recipes.js';

const line = (notes, more) => notes.map(([note, at, dur, slur]) => ({ id: 'tb-303', voice: 0, note, at, dur, force: .7, slur, ...more }));
test('the notes of a slur are one piece for a synthesizer, and all others stay alone', () => {
  const plain = line([[64, 0, .1], [62, .12, .1], [60, .24, .1]]); assert.deepEqual(bound(plain), plain); const slid = line([[64, 0, .13, true], [62, .12, .13, true], [60, .24, .1], [57, .36, .1]]), all = bound(slid); assert.equal(all.length, 2); assert.deepEqual(all[0].then.map(n => [n.note, n.at]), [[62, .12], [60, .24]]); assert.equal(all[1], slid[3]);
  const two = [...slid.slice(0, 2), ...line([[40, .05, .2, true]], { voice: 1 })].sort((a, b) => a.at - b.at); assert.deepEqual(bound(two).map(n => [n.voice, n.then?.length]), [[0, 1], [1, undefined]], 'another player does not stand between them'); assert.equal(bound([slid[0], { ...slid[1], cut: { at: 1, fall: .1 } }]).length, 2); assert.equal(bound([slid[0], { ...slid[1], off: true }]).length, 2); assert.equal(bound(line([[64, 0, .13, true], [67, 0, .13, true]])).length, 2, 'a chord');
});
test('they are made with one card: each key goes up before the next one goes down in the order of the calls, at its own time', async t => {
  const calls = []; let cards = 0; t.after(() => { delete recipes.slid; delete globalThis.OfflineAudioContext; }); globalThis.OfflineAudioContext = class { constructor(sides, n) { cards++; this.n = n; } async startRendering() { return { getChannelData: () => new Float32Array(this.n).fill(1) }; } };
  recipes.slid = (c, out, { note, at }) => { calls.push(['down', note, +at.toFixed(3)]); return when => { calls.push(['up', note, +when.toFixed(3)]); return .03; }; }; const s = { recipe: 'slid', with: {} }, [e] = bound(line([[64, 2, .13, true], [62, 2.12, .1]])); await offline(s, { ...e }); cards = 0; calls.length = 0;
  const [x] = await offline(s, { ...e }); assert.equal(cards, 1); assert.deepEqual(calls, [['down', 64, .01], ['up', 64, .14], ['down', 62, .13], ['up', 62, .23]]); assert.ok(x.length >= (.12 + .1 + .03) * RATE, `${x.length}`);
});
