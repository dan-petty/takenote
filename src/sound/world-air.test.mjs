// The voices of tools/sound/world-air.json: pitch, loudness, loop, start and end, and the things that make each instrument itself. ALL=1 tests more notes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hz as pitchOf } from '../core/music.js';
import { loudness } from './tone.js';
import { airMakes, worldAir } from './world-air.js';

const { items, sources } = JSON.parse(readFileSync(new URL('../../tools/sound/world-air.json', import.meta.url))), RATE = 48000;
/** Notes with their cents, as the page has them: a low one and a high one, or all that the instrument has. */
const NOTES = { kakaki: [48.07, 56.57], tambin: [72, 88.71], lesiba: [66.86, 82.02], arghul: [41, 51, 68], nadaswaram: [57, 86], pungi: [60, 72], dungchen: [28.34], suona: [69, 96], hulusi: [67.26, 80.82], sho: [68.6, 89.66], hichiriki: [66.56, 80.6], khaen: [57, 81.05], tongali: [62, 86], putorino: [69, 79], 'ohe-hano-ihu': [65, 72], 'are-are-panpipes': [61, 73], 'native-american-flute': [64.3, 75.2], siku: [62, 83], tarka: [64.59, 76.99], 'uilleann-pipes': [38, 62, 86], launeddas: [45.76, 61.9, 75.3] };
/** Two horns, two tubes or a group sound at once: how far from the note each one lies, in cents, and the harmonic that shows it best. */
const TOGETHER = { dungchen: [4, 10, -21], 'are-are-panpipes': [1, 0, 171.4, 1200, 1371.4], tarka: [3, 0, 31, -27] };
const sound = (id, n, more = {}) => { const { release, hum, ...w } = items[id].with; return airMakes[items[id].recipe]({ rate: RATE, note: Math.round(n), hz: pitchOf(n), force: .8, ...w, ...more }); };
/** The strength of one frequency, in half a second from the start of the loop. */
const at = ({ data, loop }, f, n = RATE / 2) => { const from = Math.round(loop[0] * RATE), c = Math.cos(2 * Math.PI * f / RATE), s = Math.sin(2 * Math.PI * f / RATE), wc = Math.cos(2 * Math.PI / n), ws = Math.sin(2 * Math.PI / n); let a = 0, b = 0, x = 1, y = 0, u = 1, v = 0; for (let i = 0; i < n; i++) { const d = (1 - u) * data[from + i], z = x * c - y * s, q = u * wc - v * ws; a += d * x; b += d * y; y = x * s + y * c; x = z; v = u * ws + v * wc; u = q; } return Math.hypot(a, b) / n; };
const db = (a, b) => 20 * Math.log10(a / b);
/** How far a harmonic is from f, in cents: how fast its phase runs away from f, as a mean over the whole loop, so that a vibrato does not matter. */
const off = ({ data, loop }, f) => {
  const n = Math.round(6 * RATE / f), hop = n >> 2, to = Math.round(loop[1] * RATE) - n, w = 2 * Math.PI * f / RATE; let last = null, sum = 0, count = 0;
  for (let i = Math.round(loop[0] * RATE); i < to; i += hop) { let a = 0, b = 0; for (let j = 0; j < n; j++) { const d = (1 - Math.cos(2 * Math.PI * j / n)) * data[i + j]; a += d * Math.cos(w * (i + j)); b -= d * Math.sin(w * (i + j)); } const now = Math.atan2(b, a); if (last !== null) { sum += Math.atan2(Math.sin(now - last), Math.cos(now - last)); count++; } last = now; }
  return 1200 * Math.log2(1 + sum / count / hop / w);
};

test('every voice starts from silence, stays below 1, is as loud as the others and has a loop without a jump', () => {
  const bad = []; for (const [id, notes] of Object.entries(NOTES)) for (const n of notes) {
    const { data: x, loop } = sound(id, n), say = t => bad.push(`${id} ${n}: ${t}`), [a, b] = loop.map(t => Math.round(t * RATE)); let top = 0, step = 0, mean = 0; for (let i = 0; i < x.length; i++) { top = Math.max(top, Math.abs(x[i])); if (!(Math.abs(x[i]) < 1)) return assert.fail(`${id} ${n}: ${x[i]} at ${i}`); } for (let i = a + 1; i < b; i++) { step = Math.max(step, Math.abs(x[i] - x[i - 1])); mean += x[i]; }
    if (Math.abs(x[0]) > 1e-3) say(`starts at ${x[0]}`); let early = 0; for (let i = 0; i < .001 * RATE; i++) early = Math.max(early, Math.abs(x[i])); if (early > .06 * top) say(`${(early / top).toFixed(3)} of its height after 1 ms`);
    if (b >= x.length || Math.abs(x[a] - x[b]) > 1e-5 || Math.abs(x[b] - x[b - 1]) > step) say('a jump in the loop'); if (Math.abs(mean / (b - a)) > 1e-3) say('not around zero');
    const l = Math.max(...[...Array(Math.floor((b - a) / RATE / .4)).keys()].map(i => loudness(x, RATE, a + Math.round(i * .4 * RATE), a + Math.round((i + 1) * .4 * RATE)))); if (l > -14 || l < -20.6) say(`${l.toFixed(1)} LUFS in its loudest part`);
  } assert.deepEqual(bad, []);
});

test('every note has its pitch, also between the keys of a piano', () => {
  const bad = []; for (const [id, notes] of Object.entries(NOTES)) for (const n of notes) {
    const f = pitchOf(n), s = sound(id, n); if (TOGETHER[id]) { const [k, ...each] = TOGETHER[id], long = Math.min(2 * RATE, Math.floor((s.loop[1] - s.loop[0]) * RATE)), quiet = Math.max(...each); for (const c of each) if (at(s, k * f * 2 ** (c / 1200), long) < 2.5 * at(s, k * f * 2 ** ((quiet + 60) / 1200), long)) bad.push(`${id} ${n}: nothing at ${c} cents`); continue; }
    const k = [1, 2, 3].reduce((a, c) => (at(s, f * c) > at(s, f * a) ? c : a)), c = off(s, f * k); if (Math.abs(c) > 4) bad.push(`${id} ${n}: ${c.toFixed(1)} cents`);
  } assert.deepEqual(bad, []);
});

test('each blast is a little different, and the same take is always the same', () => {
  for (const id of ['kakaki', 'suona', 'siku', 'sho', 'lesiba', 'putorino']) { const n = NOTES[id][0], one = sound(id, n).data; assert.deepEqual(sound(id, n).data, one); let apart = 0; sound(id, n, { take: 1 }).data.forEach((v, i) => { apart = Math.max(apart, Math.abs(v - one[i])); }); assert.ok(apart > .01, id); }
});

test('more force makes a brighter tone', () => {
  for (const [id, n, up] of [['kakaki', 48, 5], ['suona', 69, 5], ['tongali', 62, 2], ['khaen', 57, 5]]) { const [loud, soft] = [1, .4].map(force => { const s = sound(id, n, { force }), f = pitchOf(n); return db(at(s, up * f) + at(s, (up + 1) * f), at(s, f)); }); assert.ok(loud > soft + 2, `${id}: ${loud.toFixed(1)} and ${soft.toFixed(1)} dB`); }
});

test('the models follow what was measured', () => {
  const h = (id, n, k) => at(sound(id, n, { wobble: null }), k * pitchOf(n)), over = (id, n, a, b) => db(h(id, n, a), h(id, n, b));
  assert.ok(over('siku', 62, 3, 2) > -4 && over('siku', 62, 3, 4) > 8, 'a closed tube has strong odd harmonics'); assert.ok(over('arghul', 56, 3, 2) > 1, 'a cylinder that is closed at the reed too');
  assert.ok(Math.abs(over('hulusi', 72, 3, 1) - 4) < 4 && over('hulusi', 72, 3, 2) > 20, 'the C5 of the hulusi as in the recording'); assert.ok(over('native-american-flute', 72, 3, 2) > 5, 'the third harmonic of the flute is above the second');
  const pipe = sound('khaen', 69), half = (pipe.loop[1] - pipe.loop[0]) / 2, draw = { data: pipe.data, loop: [half + .4, 0] }, blow = { data: pipe.data, loop: [.4, 0] }, f = pitchOf(69); assert.ok(db(at(blow, 2 * f), at(blow, 3 * f)) > 4 && db(at(draw, 3 * f), at(draw, 2 * f)) > -1.5 && db(at(draw, 3 * f), at(blow, 3 * f)) > 5, 'the khaen: the second harmonic when the player blows, the third when he draws');
  const string = sound('lesiba', 72.69); assert.equal(string.harmonic, 7); assert.ok(Math.abs(string.string - pitchOf(39)) < .3); assert.ok(db(at(string, 7 * string.string), at(string, 6 * string.string)) > 18, 'the mouth picks one harmonic');
  const start = sound('hulusi', 74), alone = { data: start.data, loop: [0, 0] }; assert.ok(at(alone, 345, 2400) > 2 * at(alone, 560, 2400), 'the reed of the hulusi speaks before the pipe');
});

/** A stand-in for the audio context of a browser, which keeps a list of the sources. */
const pretend = () => { const sources = [], param = () => { const p = { value: 0 }; for (const k of ['setTargetAtTime', 'setValueAtTime', 'linearRampToValueAtTime', 'cancelScheduledValues']) p[k] = () => {}; return p; }, node = more => ({ connect: n => n, ...more });
  return { sampleRate: RATE, currentTime: 0, sources, createGain: () => node({ gain: param() }), createBuffer: (_, n, rate) => ({ duration: n / rate, copyToChannel() {} }), createBufferSource: () => { const s = node({ start: t => { s.from = t; }, stop: t => { s.to = t; } }); sources.push(s); return s; } }; };

test('the drones hum on under the tune, a low key gives the long pipe alone, and nothing sounds on after the end', () => {
  for (const [id, drones, low] of [['arghul', 1, 41], ['uilleann-pipes', 3, 38], ['launeddas', 1, 46], ['pungi', 1, null]]) {
    const c = pretend(), way = {}, { recipe, with: w } = items[id], play = (note, at) => worldAir[recipe](c, way, { note, hz: pitchOf(note), at, force: .5, ...w }); const first = play(65, 1), second = play(66, 1.4); first(1.5); const third = play(68, 1.9); second(2); third(3);
    assert.equal(c.sources.length, 3 + drones, `${id}: the drones start once`); assert.ok(c.sources.every(s => s.to < 3.6), id); if (low) { const n = c.sources.length; play(low, 9)(9.5); assert.equal(c.sources.length, n + 1, `${id}: the long pipe alone`); }
  }
  for (const [id, { recipe, with: w }] of Object.entries(items)) { const c = pretend(), end = worldAir[recipe](c, {}, { note: 72, hz: pitchOf(72), at: 1, force: .8, ...w }), left = end(2); assert.ok(left > 0 && left < 2, id); for (const s of c.sources) assert.ok(s.loop && s.to <= 2 + left + .35, id); }
});

test('each sound says that it is calculated, from what, and has a source', () => { for (const [id, v] of Object.entries(items)) { assert.match(v.what, /^Calculated/, id); assert.ok(v.basis.length > 200 && sources[v.source]?.url && sources[v.source].license, id); assert.equal(typeof worldAir[v.recipe], 'function', id); } });
