// node --test src/sound/tape.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { padded, Tape } from './tape.js'; import { mixer } from './mixer.js'; import { sorted } from './ahead.js';
const RATE = 48000, near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`), sine = (hz, n, rate = RATE) => Float32Array.from({ length: n }, (_, i) => Math.sin(2 * Math.PI * hz * i / rate)), rms = a => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);
/** How far a is from the best sine of this frequency, as a share of its strength. */
const wrong = (a, hz) => { let s = 0, c = 0; a.forEach((v, i) => { s += v * Math.sin(2 * Math.PI * hz * i / RATE); c += v * Math.cos(2 * Math.PI * hz * i / RATE); }); s *= 2 / a.length; c *= 2 / a.length; return rms(a.map((v, i) => v - s * Math.sin(2 * Math.PI * hz * i / RATE) - c * Math.cos(2 * Math.PI * hz * i / RATE))) / rms(a); };
const one = (o, n = RATE) => { const t = new Tape(RATE); t.add({ at: 0, ...o, data: padded(o.data, o.loop) }); return t.next(n); };

test('at its own pitch a recording comes out as it is', () => { const d = sine(440, RATE); assert.deepEqual(one({ data: d }, RATE - 1), d.slice(0, RATE - 1)); });
test('another speed is another pitch, and the sound stays clean', () => { for (const [hz, step, most] of [[220, 1.5, 1e-4], [440, 2 ** (1 / 12), 1e-3], [1760, 2 ** (-3 / 12), .02]]) near(wrong(one({ data: sine(hz, RATE * 2), step }, RATE / 2), hz * step), 0, most); });
test('a loop has no seam', () => { const d = sine(480, 4000); near(wrong(one({ data: d, loop: [1000, 3000], step: 1.02 }), 480 * 1.02), 0, .002); });
test('after the end of the key the sound falls as in the browser, and then the voice is over', () => {
  const t = new Tape(RATE), d = new Float32Array(RATE).fill(1); t.add({ at: 100, data: padded(d), end: 10100, fade: .1, gain: .5 }); const a = t.next(RATE / 2); assert.equal(a[99], 0); assert.equal(a[100], .5); assert.equal(a[10099], .5); near(a[10100 + 4800], .5 * Math.exp(-3), .001); assert.equal(a[10100 + 12000], 0); assert.equal(t.voices.length, 0);
  const r = new Tape(RATE); r.add({ at: 0, data: padded(d), rise: .001 }); const b = r.next(100); assert.equal(b[0], 0); near(b[24], .5, 1e-6); assert.equal(b[48], 1);
});
test('the lowpass keeps what is low and takes what is high, like the filter of the browser', () => {
  const power = (hz, tone) => rms(one({ data: sine(hz, RATE), tone }).slice(4800, 43200)) / Math.SQRT1_2; near(power(200, 5000), 1, .01); near(power(5000, 5000), 10 ** .05, .01); assert.ok(power(16000, 5000) < .08); near(power(10000, 30000), 1, .001);
});
test('pieces of any size make the same tape', () => {
  const mix = sizes => { const t = new Tape(RATE), out = []; for (let k = 0; k < 40; k++) t.add({ at: k * 977, data: padded(sine(200 + k * 31, 9000), k % 3 ? null : [2000, 8000]), loop: k % 3 ? null : [2000, 8000], step: .8 + k / 50, gain: .1, end: k * 977 + 12000, tone: 3000 + k * 300, rise: .001 }); for (const n of sizes) out.push(...t.next(n)); return out; };
  const whole = mix([60000]); assert.ok(rms(whole) > .05); assert.deepEqual(mix(Array(60).fill(1000)), whole); assert.deepEqual(mix([1, 7, 992, 30000, 29000]), whole);
});

const S = JSON.parse(fs.readFileSync(new URL('../../data/sounds.json', import.meta.url), 'utf8')).items, ids = Object.keys(S), about = new Map(ids.map(id => [id, S[id].files ? { ...S[id], files: Object.assign({ ...S[id].files }, { list: Object.keys(S[id].files).map(n => ({ note: +n, cents: 0, loop: S[id].loops?.[n], buffer: { getChannelData: () => new Float32Array(9) } })) }) } : S[id]]));
test('notes in unison are one note, and only what the mixer cannot make stays for the player', () => {
  const l = [{ id: 'violin', note: 60, force: .5, at: 0, dur: 1 }, { id: 'violin', note: 60, force: .5, at: 0, dur: 1 }, { id: 'violin', note: 60, force: .5, at: 1, dur: 1 }, { id: 'nobody', note: 60, force: .5, at: 0, dur: 1 }], { rest, notes, used } = sorted(l, about, RATE); assert.deepEqual(notes.map(n => [n.at, n.times]), [[0, 2], [RATE, 1]]); assert.equal(rest.length, 0); assert.equal(used.size, 1);
  const live = ids.filter(id => sorted([{ id, note: 60, force: .5, at: 0, dur: 1 }], about, RATE).rest.length); for (const id of live) assert.ok(!S[id].files && (S[id].with?.hum || /electric|synth|organ|machine/.test(JSON.stringify(S[id])) || S[id].recipe), id);
});
test('the mixer answers with calculated notes and recordings, and says when the tape is over', () => {
  const out = [], take = mixer(m => out.push(m)), plucked = Object.values(S).find(s => s.recipe === 'plucked' && !s.with?.hum); take({ turn: 7, rate: 16000, keys: ['a.mp3'], samples: [{ key: 'a.mp3', data: sine(220, 16000, 16000) }], notes: [{ at: 8000, end: 12000, times: 2, key: 'a.mp3', step: 1, gain: .2, fade: .1 }, { at: 0, end: 1000, times: 1, make: 'plucked', more: { ...plucked.with, free: false, answers: 0, release: .1, note: 60, hz: 261.63, force: .7 } }] });
  for (let i = 0; i < 40 && !out.at(-1)?.over; i++) take({ next: 4000 }); assert.ok(out.at(-1).over); assert.ok(out.every(m => m.turn === 7 && m.out.length === 4000)); assert.ok(rms(out[0].out) > .001, 'the string'); near(Math.max(...out[2].out), .4, .01); assert.equal(rms(out[1].out.slice(3000)), 0);
});
