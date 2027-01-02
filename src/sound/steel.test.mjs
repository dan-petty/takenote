// node --test src/sound/steel.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { lineOf, timesOf } from '../core/bends.js';
import { sorted } from './ahead.js';
import { bar, fretted, steel, string } from './steel.js';

const RATE = 48000, { items } = JSON.parse(readFileSync(new URL('../../tools/sound/electric.json', import.meta.url))), LAP = items['lap-steel'].with, close = (a, b, by, text = '') => assert.ok(Math.abs(a - b) <= by, `${text} ${a} is not within ${by} of ${b}`), hz = n => 440 * 2 ** ((n - 69) / 12), sane = (x, most = 1.05) => { let top = 0; for (const v of x) { assert.ok(Number.isFinite(v)); top = Math.max(top, Math.abs(v)); } assert.ok(top <= most && top > .05, `the peak is ${top}`); };
/** How strong one frequency is in a part of the sound. */
const power = (x, f, from = 0, to = x.length) => { let a = 0, b = 0; const w = 2 * Math.PI * f / RATE; for (let i = from; i < to; i++) { const v = x[i] * (.5 - .5 * Math.cos(2 * Math.PI * (i - from) / (to - from))); a += v * Math.cos(w * i); b += v * Math.sin(w * i); } return Math.hypot(a, b) / (to - from); };
/** The distance of partial k from its place, in cents. */
const off = (x, f, k = 1, from = .1, to = 1.1) => { let best = [0, -1]; const look = (a, b, by) => { for (let c = a; c <= b; c += by) { const p = power(x, k * f * 2 ** (c / 1200), Math.round(from * RATE), Math.round(to * RATE)); if (p > best[1]) best = [c, p]; } }; look(-60, 60, 10); look(best[0] - 8, best[0] + 8, 2); return best[0]; };
const slide = [{ mark: 'slide', at: 0, long: 1 }], play = (notes, o = {}) => steel({ ...LAP, rate: RATE, note: notes[0].note, hz: hz(notes[0].note), path: bar(notes, { ...LAP, ...o }), seconds: Math.ceil(notes.at(-1).at + notes.at(-1).dur + 1) }).data;

test('strings are in tune, die away, and are silent where the pickup has a still point', () => {
  for (const n of [28, 40, 52, 64, 76, 88]) { const { data } = string({ hz: hz(n), rate: RATE, seconds: 2, stiff: .1 }); sane(data, 1.3); close(off(data, hz(n), n < 40 ? 2 : 1), 0, 3, `note ${n}`); assert.ok(Math.abs(data.at(-1)) < 1e-3); }
  const x = string({ hz: 110, rate: RATE, seconds: 1.5, pickups: [.25], pluck: .11, stiff: 0 }).data; assert.ok(power(x, 440) < .02 * power(x, 330)); // a pickup at a quarter of the string cannot hear partial 4
  assert.ok(power(x, 3300, 0, RATE / 2) > 4 * power(x, 3300, RATE, 1.5 * RATE)); // high partials die first
});
test('a player finds a note at the lowest fret', () => { const open = [40, 45, 50, 55, 59, 64]; assert.deepEqual(fretted(40, open, .648), { from: 40, fret: 0, length: .648 }); assert.equal(fretted(52, open, .648).fret, 2); close(fretted(76, open, .648).length, .324, 1e-9); });
test('the bar slides into a marked note from a half step below, and the picture of the note says the same', () => {
  const way = bar([{ note: 65, at: 0, dur: 1, marks: slide }], { vibrato: [5.9, 0] }); assert.deepEqual(way[0], [0, -100]); const there = way.find(([, c]) => c === 0)[0]; close(there, timesOf(slide, 1, 'lap-steel').slide, .001); close(lineOf(slide, 1, 100, 1, 'lap-steel').find(([, down]) => down < 1e-6)[0], 100 * there, 1);
  assert.ok(timesOf(slide, 1, 'violin').slide < there, 'a finger is faster'); assert.equal(bar([{ note: 65, at: 0, dur: 1 }])[0][1], 0, 'without a mark the bar is there when the string is struck');
  const x = play([{ note: 65, at: 0, dur: 2, marks: slide }], { vibrato: [5.9, 0] }); sane(x); close(off(x, hz(65), 1, .4, 1.4), 0, 3); assert.ok(power(x, hz(64.1), 0, .05 * RATE) > power(x, hz(65.9), 0, .05 * RATE));
});
test('a slide goes over to the next note in its time, stays between the two, and is there on the beat', () => {
  for (const to of [61, 64, 66, 70, 77]) {
    const notes = [{ note: 65, at: 0, dur: 1 }, { note: to, at: 1, dur: 1, marks: slide }], way = bar(notes, { vibrato: [5.9, 0] }), by = 100 * (to - 65);
    assert.ok(way.every(([, c]) => c >= Math.min(0, by) - .1 && c <= Math.max(0, by) + .1)); const from = Math.max(...way.filter(p => p[1] === 0).map(p => p[0])), there = Math.min(...way.filter(p => Math.abs(p[1] - by) < .1).map(p => p[0])); assert.ok(from > .7 && from < 1 && there > 1 && there < 1.2, `${to}: ${from} to ${there}`);
    const x = play(notes, { vibrato: [5.9, 0] }); sane(x); close(off(x, hz(65), 1, .1, .7), 0, 3, `${to}`); close(off(x, hz(to), 1, 1.25, 1.95), 0, 3, `${to}`);
  }
});
test('the bar trembles only on a long note, begins late, and is still when it slides', () => {
  const notes = [{ note: 65, at: 0, dur: 1.5 }, { note: 70, at: 1.5, dur: 1.5, marks: slide }], way = bar(notes, { seed: 3 }), waves = way.filter(([t, c]) => (t < 1.2 ? Math.abs(c) > 1 : t > 1.9 && Math.abs(c - 500) > 1)); assert.ok(waves.length > 12); assert.ok(Math.min(...waves.map(w => w[0])) > .2); assert.ok(Math.max(...waves.map(w => Math.min(Math.abs(w[1]), Math.abs(w[1] - 500)))) < 40);
  assert.ok(!way.some(([t, c]) => t > 1.37 && t < 1.8 && (c < -.1 || c > 500.1))); assert.equal(bar([{ note: 65, at: 0, dur: .4 }]).length, 1); assert.notDeepEqual(bar(notes, { seed: 4 }), way, 'two notes do not tremble in the same way'); assert.deepEqual(bar(notes, { seed: 3 }), way);
});
test('the partials of a steel guitar move with the bar, and the string dies away without a click', () => {
  const x = play([{ note: 68, at: 0, dur: 3 }]), part = k => Array.from({ length: 24 }, (_, i) => 20 * Math.log10(power(x, k * hz(68), (.5 + i * .08) * RATE | 0, (.7 + i * .08) * RATE | 0))), moved = l => { const n = l.length, m = (n - 1) / 2, a = l.reduce((s, v) => s + v, 0) / n, b = l.reduce((s, v, i) => s + (i - m) * (v - a), 0) / l.reduce((s, _, i) => s + (i - m) ** 2, 0); return Math.sqrt(l.reduce((s, v, i) => s + (v - a - b * (i - m)) ** 2, 0) / n); };
  assert.ok([1, 2, 3, 4].some(k => moved(part(k)) > .5), 'nothing moves'); assert.ok(Math.abs(x[0]) < .02 && Math.abs(x.at(-1)) < .001); let step = 0, top = 0; for (let i = 1; i < x.length; i++) { step = Math.max(step, Math.abs(x[i] - x[i - 1])); top = Math.max(top, Math.abs(x[i])); } assert.ok(step < .35 * top, `a step of ${step / top}`);
});
test('under a slur of the score one stroke plays all notes, and what nobody hears has its own', () => {
  const about = new Map([['lap-steel', { recipe: 'steel', with: LAP }]]), list = (...more) => [[65, 0, 1, true], [70, 1, 1, false, slide], [65, 2, 1]].map(([note, at, dur, slur, marks], i) => ({ id: 'lap-steel', voice: 4, note, at, dur, slur, marks, force: .8, ...more[i] })), notes = l => sorted(l, about, RATE).notes;
  const two = notes(list()); assert.equal(two.length, 2); assert.equal(two[0].end, 2 * RATE); assert.ok(two[0].more.path.some(([t, c]) => t > 1 && c === 500)); assert.ok(two[0].more.seconds >= 2.2); assert.equal(two[1].at, 2 * RATE); assert.ok(two[1].more.path.every(([, c]) => Math.abs(c) < 50));
  for (const own of [{ past: true }, { past: true, out: true }]) assert.equal(notes(list(own)).length, 3, JSON.stringify(own)); const led = notes(list({ i: 0 }, { i: 1 }, { i: 2 })); assert.equal(led.length, 3); assert.equal(led[1].more.path[0][1], -500, 'when somebody conducts, each note is struck, and the bar comes from the last one');
});
