// node --test src/sound/level.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { peak, softer } from './level.js'; import { heard } from './player.js';
const RATE = 8000, wave = (hz, top) => ({ numberOfChannels: 1, getChannelData: () => Float32Array.from({ length: RATE }, (_, i) => top * Math.sin(2 * Math.PI * hz * i / RATE)) });
const s = { gain: 1.2, files: { list: [{ note: 60, cents: 0, buffer: wave(262, .9) }, { note: 72, cents: 0, buffer: wave(523, .3) }] } }, near = (a, b, d = .01) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
/** The notes added up, sample by sample, as the mixer does it. */
const mixed = (notes, k) => { let top = 0; const all = notes.map(n => { const h = heard(s, n.note, n.force * k); return { ...n, x: h.near.buffer.getChannelData(0), loud: h.loud, step: h.step }; }); for (let i = 0; i < 3 * RATE; i++) { let v = 0; for (const n of all) { const t = i / RATE - n.at; if (t >= 0 && t < n.dur) v += n.loud * n.x[Math.floor(t * RATE * n.step) % RATE]; } top = Math.max(top, Math.abs(v)); } return top; };
test('one loud note comes down to the limit, and a soft one stays as it is', () => {
  const loud = [{ s, note: 60, force: .75, at: 0, dur: 1 }], k = softer(loud, .2); assert.ok(peak(s, 60, .75) > .6); near(peak(s, 60, .75 * k), .2, 1e-6); near(mixed(loud, k), .2); assert.equal(softer([{ s, note: 72, force: .5, at: 0, dur: 1 }], .2), 1);
});
test('notes that sound together count together, notes after each other do not', () => {
  const chord = [60, 64, 67, 72].map(note => ({ s, note, force: .75, at: 0, dur: 1 })), line = chord.map((n, i) => ({ ...n, at: i * .5, dur: .3 })), k = softer(chord, .38); assert.ok(k < softer(line, .38)); for (const [list, f] of [[chord, k], [line, softer(line, .38)]]) { const top = mixed(list, f); assert.ok(top <= .38 && top > .2, `${top}`); }
});
test('a sound without a recording counts too', () => { const n = { s: { recipe: 'organ' }, note: 60, force: 1, at: 0, dur: 1 }; assert.equal(softer([n], .4), 1); assert.ok(softer([n, n, n, n], .4) < 1); });
