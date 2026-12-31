// node --test src/sound/takes.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { takes } from './takes.js';
import { padded } from './sinc.js';
const RATE = 48000, sine = secs => Float32Array.from({ length: secs * RATE }, (_, i) => .5 * Math.sin(i * .06)), note = more => ({ at: 0, end: null, step: 1, gain: 1, rise: 48, fall: 4800, ...more, data: padded(more.data, more.loop) });
/** A mixer and all that it has made: ask(samples) or ask({ ... }). frame: 0 gives plain samples. */
function mixer(notes, more) { const got = { left: [], over: false, tops: [] }, mix = takes(m => { got.left.push(...m.out[0]); got.tops.push(...m.tops); got.over = m.over; }), ask = m => mix({ id: 1, ...(typeof m === 'number' ? { next: m, at: got.left.length } : m) }); mix({ id: 1, rate: RATE, notes, frame: 0, ...more }); return { got, ask }; }
const same = (a, b, d = 1e-6) => { assert.equal(a.length, b.length); for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > d) assert.fail(`sample ${i}: ${a[i]} is not ${b[i]}`); };
test('a note in small pieces, or from its middle on, is the same as in one piece', () => {
  const notes = [note({ data: sine(1), loop: [9600, 40000], step: 1.07, tone: 3000 }), note({ data: sine(2), at: 700, gain: .3 })], whole = mixer(notes), parts = mixer(notes), late = mixer(notes, { skip: 24000 }); whole.ask(72000); for (let i = 0; i < 15; i++) parts.ask(4800); same(parts.got.left, whole.got.left); assert.equal(parts.got.tops.length, 15); late.ask(48000); same(late.got.left, whole.got.left.slice(24000));
});
test('a key that goes up lets the note die away, but not a drum beside it', () => {
  const { got, ask } = mixer([note({ data: sine(1), loop: [9600, 40000] })]); ask(9600); ask({ stop: 12000 }); for (let i = 0; i < 20 && !got.over; i++) ask(4800); assert.ok(got.over); assert.ok(Math.max(...got.left.slice(10000, 12000)) > .45); assert.ok(got.left.slice(16900).every(v => Math.abs(v) < 1e-6)); for (let i = 12000; i < 16900; i++) assert.ok(Math.abs(got.left[i] - got.left[i - 1]) < .04);
  const drum = mixer([note({ data: sine(1), fall: 0 })]); drum.ask(9600); drum.ask({ stop: 12000 }); drum.ask(30000); assert.ok(Math.max(...drum.got.left.slice(36000)) > .45);
});
test('a longer version of the same note takes over without a step, also on two sides', () => {
  const long = sine(3), wave = long.map(v => .6 * v), notes = [note({ data: long.slice(0, RATE), side: -1 }), note({ data: wave.slice(0, RATE), side: 1 })], a = mixer(notes), b = mixer([note({ data: long, side: -1 }), note({ data: wave, side: 1 })]); a.ask(24000); a.ask({ longer: [padded(long), padded(wave)] }); a.ask(72000); b.ask(96000); same(a.got.left, b.got.left);
  const early = mixer(notes); early.ask({ longer: [padded(long), padded(wave)] }); early.ask(96000); same(early.got.left, b.got.left); assert.ok(!early.got.over, 'also when it comes before the first sample');
  const again = mixer(notes, { skip: 72000, longer: [padded(long), padded(wave)] }); again.ask(24000); same(again.got.left, b.got.left.slice(72000));
});
