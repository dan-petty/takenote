// The calculated voices of the acoustic instruments: pitch, loudness, loop, time, and silence after the end. ALL=1 tests every instrument of tools/sound/acoustic.json and more-winds.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hz as pitchOf } from '../core/music.js';
import { recipes } from './recipes.js';
import { answer, bowed, dog, finger, plucked } from './strings.js';
import { jet, lips, reed } from './tubes.js';
import { overtones, sung } from './voices.js';
import { curve, loudness, wave } from './tone.js';

const make = { plucked, bowed, reed, lips, jet, sung, overtones }, RATE = 48000, items = Object.assign(...['acoustic', 'more-winds'].map(name => JSON.parse(readFileSync(new URL(`../../tools/sound/${name}.json`, import.meta.url))).items));
/** Low, middle and high notes: about the range of each instrument. */
const NOTES = { lute: [43, 60, 79], theorbo: [31, 48, 65], mandolin: [55, 72, 88], 'gothic-harp': [41, 62, 84], fortepiano: [29, 60, 91], cimbalom: [36, 60, 88], 'treble-viol': [50, 62, 81], 'hurdy-gurdy': [60, 67, 84], octobass: [24, 33, 43], 'electric-violin': [55, 76, 100],
  shawm: [60, 72, 84], aulos: [48, 55, 62], 'cor-anglais': [52, 64, 81], contrabassoon: [22, 36, 58], 'basset-horn': [41, 60, 84], regal: [36, 60, 84], bandoneon: [36, 60, 83], cornett: [55, 67, 81], cornet: [52, 67, 82], sackbut: [40, 52, 65], 'piccolo-trumpet': [62, 77, 91], 'renaissance-flute': [62, 74, 91], 'boy-soprano': [60, 72, 84], 'overtone-singing': [48, 81, 93] };
const ids = process.env.ALL ? Object.keys(items) : Object.keys(NOTES);
const sound = (id, note, force = .8, rate = RATE) => { const { free, release, answers, hum, buzz, ...w } = items[id].with; return make[items[id].recipe]({ rate, note, hz: pitchOf(note), force, ...w }); };

/** How far a sound is from a pitch, in cents: how long the wave takes until it comes again, as a mean over many places. */
function off(x, rate, hz, from, to) {
  const T = rate / hz, n = Math.max(1, Math.min(9, Math.ceil(260 / T))), size = Math.ceil(Math.max(.03 * rate, 5 * T)), r = [], alike = (a, lag) => { const i = Math.floor(lag), f = lag - i; let ab = 0, bb = 0, aa = 0; for (let k = a; k < a + size; k++) { const u = x[k], v = x[k + i] * (1 - f) + x[k + i + 1] * f; ab += u * v; aa += u * u; bb += v * v; } return ab / Math.sqrt(aa * bb + 1e-20); };
  const last = to - size - n * T * 1.06 - 2; for (let w = 0; w < 24; w++) { const a = Math.floor(from + (last - from) * w / 24); let best = -2, at = 0; for (let c = -56; c <= 56; c += 8) { const v = alike(a, n * T * 2 ** (-c / 1200)); if (v > best) { best = v; at = c; } } for (const d of [4, 2, 1]) for (const c of [at - d, at + d]) { const v = alike(a, n * T * 2 ** (-c / 1200)); if (v > best) { best = v; at = c; } } r.push(at); }
  return r.reduce((s, v) => s + v, 0) / r.length;
}

test('low, middle and high notes: in tune, clean, as loud as a recording, and with a loop that has no jump', () => {
  const bad = []; for (const id of ids) for (const note of NOTES[id] ?? [48, 60, 72]) {
    const s = sound(id, note), x = s.data, say = t => bad.push(`${id} ${note}: ${t}`); let top = 0, broken = 0, step = 0; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (!(a < 1)) broken++; else if (a > top) top = a; if (i && Math.abs(x[i] - x[i - 1]) > step) step = Math.abs(x[i] - x[i - 1]); }
    if (broken) say(`${broken} values are not numbers below 1`); if (Math.abs(x[0]) > .02) say(`starts with a click of ${x[0]}`);
    const [from, to] = s.loop ? s.loop.map(v => Math.round(v * RATE)) : [Math.round(.06 * RATE), Math.min(x.length, Math.round(.7 * RATE))], cents = off(x, RATE, pitchOf(note), from, to); if (Math.abs(cents) > 10) say(`${cents.toFixed(1)} cents off`);
    const lufs = loudness(x, RATE, 0, x.length, true); if (Math.abs(lufs + 20) > (s.loop ? 1.5 : 4.5)) say(`${lufs.toFixed(1)} LUFS`);
    if (s.loop) { if (Math.abs(x[to] - x[from]) > 1e-6 || Math.abs(x[to - 1] - x[from - 1]) > 1e-3 + top * .02) say('the end of the loop does not fit its start'); if (Math.abs(x[from] - x[to - 1]) > step) say('a jump in the loop'); }
    else if (Math.abs(x[x.length - 1]) > 1e-3) say('does not end in silence');
  }
  assert.deepEqual(bad, []);
});

test('a note is ready in less than 30 ms on average', () => {
  // On a busy computer all takes longer. A fixed piece of arithmetic between the notes, 2 ms on a free core of a laptop of 2024, tells how much.
  const best = f => { let b = 1e9; for (let i = 0; i < 3; i++) { const t = performance.now(); f(); b = Math.min(b, performance.now() - t); } return b; }, fixed = () => { let v = 0; for (let i = 0; i < 1e6; i++) v = v * .999 + i * 1e-9; return v; };
  let sum = 0, other = 0, n = 0; for (const id of ids) for (const note of NOTES[id] ?? [60]) { sum += best(() => sound(id, note)); other += best(fixed); n++; }
  const mean = sum / n, busy = Math.max(1, other / n / 2); assert.ok(mean / busy < 30, `${mean.toFixed(1)} ms on a computer that is ${busy.toFixed(1)} times slower than a free one`);
});

test('more force makes a brighter tone, the same note sounds the same each time, and another rate of the sound card has the same pitch', () => {
  const middle = (x, rate) => { const n = 8192, re = Float64Array.from({ length: n }, (_, i) => x[30000 + i] * (1 - Math.cos(2 * Math.PI * i / n))), im = new Float64Array(n); wave(re, im); let a = 0, b = 0; for (let i = 1; i < n / 2; i++) { const p = re[i] ** 2 + im[i] ** 2; a += i * p; b += p; } return a / b * rate / n; };
  for (const id of ['sackbut', 'cor-anglais', 'treble-viol']) { assert.ok(middle(sound(id, 57, 1).data, RATE) > 1.08 * middle(sound(id, 57, .4).data, RATE), id); assert.deepEqual(sound(id, 57).data, sound(id, 57).data); const s = sound(id, 57, .8, 44100), [a, b] = s.loop.map(v => Math.round(v * 44100)); assert.ok(Math.abs(off(s.data, 44100, 220, a, b)) < 10, id); }
});

test('the models follow the real measures', () => {
  assert.deepEqual(finger({ note: 43, open: [43, 48], mm: 690 }), { string: 0, mm: 690 }); assert.ok(Math.abs(finger({ note: 60, open: [43, 48], mm: 690 }).mm - 345) < 1e-9); // an octave above the open string: half of it
  assert.equal(finger({ note: 31, open: [31, 45], mm: [1707, 933] }).mm, 1707); assert.ok(Math.abs(finger({ note: 66, lengths: { 60: 670, 72: 340 } }).mm - Math.sqrt(670 * 340)) < 1e-9);
  const partial = (x, f, rate = RATE) => { let a = 0, b = 0; const n = Math.round(24 * rate / 220); for (let i = 0; i < n; i++) { const w = 1 - Math.cos(2 * Math.PI * i / n); a += w * x[i + 30000] * Math.cos(2 * Math.PI * f * i / rate); b += w * x[i + 30000] * Math.sin(2 * Math.PI * f * i / rate); } return 20 * Math.log10(Math.hypot(a, b) + 1e-9); };
  const aulos = sound('aulos', 57).data; assert.ok(partial(aulos, 660) - partial(aulos, 440) > 8, 'a cylinder that is closed at the reed has weak even harmonics'); const oboe = sound('cor-anglais', 57).data; assert.ok(Math.abs(partial(oboe, 660) - partial(oboe, 440)) < 8, 'a cone has them all');
  assert.ok(Math.abs(curve({ 100: 0, 400: -12 })(200) + 6) < 1e-9);
});

/** A stand-in for the audio context of a browser, which keeps a list of the sources that one hears: what goes into a gain is a fade, see gate.js. */
const pretend = () => { const sources = [], param = () => { const p = { value: 0, last: 0 }; for (const k of ['setTargetAtTime', 'setValueAtTime', 'linearRampToValueAtTime', 'cancelScheduledValues']) p[k] = v => { p.last = v; }; return p; }, node = more => ({ connect: n => n, ...more });
  return { sampleRate: RATE, currentTime: 0, sources, createGain: () => node({ gain: param() }), createBuffer: (_, n, rate) => ({ duration: n / rate, copyToChannel() {} }), createBufferSource: () => { const s = node({ connect: n => { if (n.connect) sources.push(s); return n; }, disconnect() {}, start: t => { s.from = t; }, stop: t => { s.to = t; } }); return s; } }; };

test('nothing sounds on after the end', () => {
  for (const id of Object.keys(items)) { const c = pretend(), { recipe, with: w } = items[id], end = recipes[recipe](c, {}, { note: 60, hz: pitchOf(60), at: 1, force: .8, ...w }), left = end(2); assert.ok(Number.isFinite(left) && left >= 0 && left < 9, `${id}: ${left}`); assert.ok(c.sources.length, id); for (const s of c.sources) assert.ok((s.to ?? s.from + s.buffer.duration) <= 2 + left + .35 && (!s.loop || s.to), id); }
});

test('the drones start once and hum on until the last note ends', () => {
  let way = {}; const c = pretend(), { recipe, with: w } = items['hurdy-gurdy'], play = (note, at) => recipes[recipe](c, way, { note, hz: pitchOf(note), at, force: .5, ...w }), loops = () => c.sources.filter(s => s.loop).length, drones = w.hum.notes.length;
  const first = play(67, 1); assert.equal(loops(), 1 + drones); const second = play(69, 1.4); assert.equal(loops(), 2 + drones); first(1.5); assert.ok(second(2) < 1); const third = play(71, 2.02); assert.equal(loops(), 3 + drones); third(3); assert.equal(c.sources.filter(s => s.to > 3.6 && s.to < 3.9).length, drones);
  c.currentTime = 9; play(67, 9)(9.5); assert.equal(loops(), 4 + 2 * drones); // after a silence they start again
  play(67, 9.6); way = {}; play(67, 9.7); assert.equal(loops(), 6 + 3 * drones); // and also when the player has closed the old way out
});

test('a note with a length that is stopped sooner takes the drones with it, and only once', () => {
  const c = pretend(), way = {}, { recipe, with: w } = items['hurdy-gurdy'], play = (note, at) => recipes[recipe](c, way, { note, hz: pitchOf(note), at, force: .5, ...w }), drones = w.hum.notes.length, over = () => c.sources.filter(s => s.loop).map(s => s.to).sort((a, b) => a - b).slice(-drones);
  const one = play(67, 1); one(9); one(2); assert.ok(over().every(t => t < 3), `${over()}`); // its own end comes first, and then somebody stops it
  const two = play(69, 2.1), three = play(71, 2.2); two(9); two(3); three(4); assert.ok(over().every(t => t > 4 && t < 5), `${over()}`);
});
test('the strings that answer and the dog are clean too', () => {
  for (const s of [answer({ rate: RATE, hz: 220 }), dog({ rate: RATE, hz: 262 })]) { assert.ok(s.data.length > 1000); assert.ok(s.data.every(v => Math.abs(v) < 1)); }
});
