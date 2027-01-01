// The voices of tools/sound/world-air.json: pitch, loudness, loop, start and end, and the things that make each instrument itself. ALL=1 tests more notes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hz as pitchOf } from '../core/music.js';
import { loudness } from './tone.js';
import { airMakes, worldAir } from './world-air.js';

const { items, sources } = JSON.parse(readFileSync(new URL('../../tools/sound/world-air.json', import.meta.url))), RATE = 48000;
/** Notes with their cents, as the page has them: a low one and a high one, or all that the instrument has. */
const NOTES = { kakaki: [48.07, 56.57], tambin: [72, 88.71], lesiba: [66.86, 82.02], arghul: [41, 51, 68], nadaswaram: [57, 86], pungi: [60, 72], dungchen: [28.34], suona: [69, 96], sho: [68.6, 89.66], hichiriki: [66.56, 80.6], khaen: [57, 81.05], tongali: [62, 86], putorino: [69, 79], 'ohe-hano-ihu': [65, 72], 'are-are-panpipes': [61, 73], 'native-american-flute': [64.3, 75.2], siku: [62, 83], tarka: [64.59, 76.99], 'uilleann-pipes': [38, 62, 86], launeddas: [45.76, 61.9, 75.3] };
/** Two horns, two tubes or a group sound at once: how far from the note each one lies, in cents, and the harmonic that shows it best. */
const TOGETHER = { dungchen: [4, 10, -21], 'are-are-panpipes': [1, 0, 171.4, 1200, 1371.4], tarka: [3, 0, 31, -27] };
const sound = (id, n, more = {}) => { const { release, hum, ...w } = items[id].with; return airMakes[items[id].recipe]({ rate: RATE, note: Math.round(n), hz: pitchOf(n), force: .8, ...w, ...more }); };
/** The strength of one frequency, in half a second from the start of the loop. */
const at = ({ data, loop }, f, n = RATE / 2) => { const from = Math.round(loop[0] * RATE), c = Math.cos(2 * Math.PI * f / RATE), s = Math.sin(2 * Math.PI * f / RATE), wc = Math.cos(2 * Math.PI / n), ws = Math.sin(2 * Math.PI / n); let a = 0, b = 0, x = 1, y = 0, u = 1, v = 0; for (let i = 0; i < n; i++) { const d = (1 - u) * data[from + i], z = x * c - y * s, q = u * wc - v * ws; a += d * x; b += d * y; y = x * s + y * c; x = z; v = u * ws + v * wc; u = q; } return Math.hypot(a, b) / n; };
const db = (a, b) => 20 * Math.log10(a / b);
/** How far a harmonic is from f, in cents: how fast its phase runs away from f, as a mean over the whole loop, so that a vibrato does not matter. harmonic: of a string whose other harmonics are strong too, so that one look must be longer. */
const off = ({ data, loop, harmonic = 1 }, f) => {
  const n = Math.round(6 * harmonic * RATE / f), hop = n >> 2, to = Math.round(loop[1] * RATE) - n, w = 2 * Math.PI * f / RATE; let last = null, sum = 0, count = 0;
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
    const f = pitchOf(n), s = sound(id, n, TOGETHER[id] && { wobble: null, wind: null }); if (TOGETHER[id]) { const [k, ...each] = TOGETHER[id], long = Math.min(2 * RATE, Math.floor((s.loop[1] - s.loop[0]) * RATE)), quiet = Math.max(...each); for (const c of each) if (at(s, k * f * 2 ** (c / 1200), long) < 2.5 * at(s, k * f * 2 ** ((quiet + 60) / 1200), long)) bad.push(`${id} ${n}: nothing at ${c} cents`); continue; }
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
  const h = (id, n, k) => at(sound(id, n, { wobble: null, wind: null }), k * pitchOf(n)), over = (id, n, a, b) => db(h(id, n, a), h(id, n, b));
  assert.ok(over('siku', 62, 3, 2) > -4 && over('siku', 62, 3, 4) > 8, 'a closed tube has strong odd harmonics'); assert.ok(over('arghul', 56, 3, 2) > 1, 'a cylinder that is closed at the reed too');
  assert.ok(over('native-american-flute', 72, 3, 2) > 5, 'the third harmonic of the flute is above the second');
  const pipe = sound('khaen', 69, { around: 0 }) /* the reeds alone: what comes late changes each harmonic in its own way */, half = (pipe.loop[1] - pipe.loop[0]) / 2, draw = { data: pipe.data, loop: [half + .4, 0] }, blow = { data: pipe.data, loop: [.4, 0] }, f = pitchOf(69); assert.ok(db(at(blow, 2 * f), at(blow, 3 * f)) > 4 && db(at(draw, 3 * f), at(draw, 2 * f)) > -1.5 && db(at(draw, 3 * f), at(blow, 3 * f)) > 5, 'the khaen: the second harmonic when the player blows, the third when he draws');
  const string = sound('lesiba', 72.69), beside = db(at(string, 7 * string.string), at(string, 6 * string.string)); assert.equal(string.harmonic, 7); assert.ok(Math.abs(string.string - pitchOf(39)) < .3); assert.ok(beside > 4 && beside < 18, `the mouth picks one harmonic, and one still hears those beside it: ${beside.toFixed(1)} dB`);
});

test('a held note does not swell again and again, also when one harmonic is much stronger than the rest', () => {
  for (const [id, n] of [['suona', 76], ['suona', 84], ['uilleann-pipes', 74], ['lesiba', 70.02], ['hichiriki', 76]]) { const { data, loop } = sound(id, n), [a, b] = loop.map(t => Math.round(t * RATE)), x = Float32Array.from({ length: b - a + 19200 }, (_, i) => data[a + i % (b - a)]), l = Array.from({ length: Math.floor((b - a) / 4800) }, (_, i) => loudness(x, RATE, i * 4800, i * 4800 + 19200)), far = Math.max(...l) - Math.min(...l); assert.ok(far < 3, `${id} ${n}: ${far.toFixed(1)} dB`); }
});

test('a mouth organ breathes: there is a little noise between its harmonics, as in a harmonica', () => {
  for (const [id, n] of [['sho', 71], ['sho', 81], ['khaen', 60], ['khaen', 72]]) { const s = sound(id, n), f = pitchOf(n), far = [3, 4, 5, 6].map(k => db(at(s, k * f, 9600), at(s, (k + .5) * f, 9600))).sort((a, b) => a - b); assert.ok(far[1] > 30 && far[1] < 62, `${id} ${n}: ${far.map(Math.round)} dB`); }
});

test('no spectrum is smooth and still as that of a machine: each harmonic has its own strength on each note, and it moves while the note lasts', () => {
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length, spread = a => { const m = mean(a); return Math.sqrt(mean(a.map(v => (v - m) ** 2))); }, K = [...Array(9).keys()].map(k => k + 1);
  const over = (id, n, more) => { const s = sound(id, n, { wobble: null, drift: 0, ...more }), f = pitchOf(n); return K.map(k => [...Array(12).keys()].map(i => 20 * Math.log10(at({ data: s.data, loop: [s.loop[0] + i * .15, 0] }, k * f, 4800)))); };
  for (const [id, a, b] of [['nadaswaram', 69, 71], ['hichiriki', 72.54, 73.58], ['suona', 81, 83], ['launeddas', 62, 64]]) {
    const [x, y] = [a, b].map(n => { const real = over(id, n), bare = over(id, n, { around: 0 }); return { moves: mean(real.map(spread)), own: real.map((v, k) => mean(v) - mean(bare[k])) }; }), apart = spread(x.own.map((v, k) => v - y.own[k]));
    assert.ok(x.moves > 1.8 && x.moves < 6, `${id}: a harmonic moves by ${x.moves.toFixed(1)} dB`); assert.ok(apart > 1.5, `${id}: two notes are only ${apart.toFixed(1)} dB apart`);
  }
});

test('the breath runs through the tube: a closed one makes it loud near 3, 5 and 7 times its note, an open one near all harmonics', () => {
  const noise = (id, n) => { const [a, b] = [sound(id, n, { wobble: null }), sound(id, n, { wobble: null, wind: null })], f = pitchOf(n), g = at(a, f) / at(b, f), d = { loop: a.loop, data: a.data.map((v, i) => v - g * b.data[i]) }; return x => { let sum = 0; for (let c = -24; c <= 24; c += 4) sum += at(d, f * x + c) ** 2; return Math.sqrt(sum); }; };
  const closed = noise('siku', 69), open = noise('tambin', 72); for (const k of [2, 4, 6]) { const beside = (x, k) => db(Math.min(x(k - 1), x(k + 1)), x(k)); assert.ok(beside(closed, k) > 4, `closed: ${beside(closed, k).toFixed(1)} dB at ${k}`); assert.ok(db(open(k), Math.max(open(k - .5), open(k + .5))) > 3, `open, at ${k}`); }
});

test('no two waves of a vibrato are alike, and they leave the pitch where it is', () => {
  const s = sound('hichiriki', 73.6, { wobble: { rate: 4.2, cents: 18 }, around: 0, drift: 0, alive: 0, breath: -200, hiss: null }), f = pitchOf(73.6), n = 960, tops = []; let low = 0, high = 0, sign = 0, sum = 0, count = 0, last = null;
  for (let i = Math.round(s.loop[0] * RATE); i < s.loop[1] * RATE - n; i += 240) { let a = 0, b = 0; for (let j = 0; j < n; j++) { const d = (1 - Math.cos(2 * Math.PI * j / n)) * s.data[i + j], w = 2 * Math.PI * f / RATE * (i + j); a += d * Math.cos(w); b -= d * Math.sin(w); } const now = Math.atan2(b, a); if (last !== null) { const c = 1200 * Math.log2(1 + Math.atan2(Math.sin(now - last), Math.cos(now - last)) / 240 / (2 * Math.PI * f / RATE)); sum += c; count++; low = Math.min(low, c); high = Math.max(high, c); if (c * sign < 0 && Math.abs(c) > 2) { tops.push(sign > 0 ? high : -low); low = high = 0; } if (Math.abs(c) > 2) sign = Math.sign(c); } last = now; }
  assert.ok(tops.length > 10, `${tops.length} half waves`); assert.ok(Math.max(...tops.slice(1)) > 1.25 * Math.min(...tops.slice(1)), tops.map(t => t.toFixed(0)).join(' ')); assert.ok(Math.abs(sum / count) < 1.5, `${(sum / count).toFixed(2)} cents`);
});

/** A stand-in for the audio context of a browser, which keeps a list of the sources that one hears: what goes into a gain is a fade, see gate.js. */
const pretend = () => { const sources = [], node = more => ({ connect: n => n, disconnect() {}, ...more });
  return { sampleRate: RATE, currentTime: 0, sources, createGain: () => node({ gain: { value: 0 } }), createBuffer: (_, n, rate) => ({ duration: n / rate, copyToChannel(x) { this.x = x; } }), createBufferSource: () => { const s = node({ connect: n => { if (n.connect) sources.push(s); return n; }, start: t => { s.from = t; }, stop: t => { s.to = t; } }); return s; } }; };

test('the drones hum on under the tune, a low key gives the long pipe alone, and nothing sounds on after the end', () => {
  for (const [id, drones, low] of [['arghul', 1, 41], ['uilleann-pipes', 3, 38], ['launeddas', 1, 46], ['pungi', 1, null]]) {
    const c = pretend(), way = {}, { recipe, with: w } = items[id], play = (note, at) => worldAir[recipe](c, way, { note, hz: pitchOf(note), at, force: .5, ...w }); const first = play(65, 1), second = play(66, 1.4); first(1.5); const third = play(68, 1.9); second(2); third(3);
    assert.equal(c.sources.length, 3 + drones, `${id}: the drones start once`); assert.equal(c.sources.filter(s => s.from === 1 && s.to > 3.3 && s.to < 3.9).length, drones, `${id}: the drones end with the last note`); if (low) { play(low, 9)(9.5); assert.equal(c.sources.length, 4 + drones, `${id}: the long pipe alone`); }
  }
  for (const [id, { recipe, with: w }] of Object.entries(items)) { const c = pretend(), end = worldAir[recipe](c, {}, { note: 72, hz: pitchOf(72), at: 1, force: .8, ...w }), left = end(2); assert.ok(left > 0 && left < 2, id); for (const s of c.sources) assert.ok(s.loop && s.to <= 2 + left + .35, id); }
});

test('an instrument with a few notes plays the nearest one of them, whatever key goes down', () => {
  for (const [id, key, own] of [['dungchen', 60, 28.34], ['kakaki', 60, 56.57], ['kakaki', 40, 48.07], ['putorino', 71, 69], ['lesiba', 72, 72.69]]) { const c = pretend(), { recipe, with: w } = items[id]; worldAir[recipe](c, {}, { note: key, hz: pitchOf(key), at: 1, force: .8, ...w }); const [v] = c.sources, s = { data: v.buffer.x, loop: [v.loopStart, v.loopEnd], harmonic: id === 'lesiba' ? 7 : 1 }, f = pitchOf(own), k = [1, 2, 3].reduce((a, c) => (at(s, f * c) > at(s, f * a) ? c : a)), cents = id === 'dungchen' ? db(at(s, f * 4), at(s, f * 4.5)) > 12 ? 0 : 99 : off(s, f * k); assert.ok(Math.abs(cents) < 4, `${id} ${key}: ${cents.toFixed(1)} cents`); }
});

test('each sound says that it is calculated, from what, and has a source', () => { for (const [id, v] of Object.entries(items)) { assert.match(v.what, /^Calculated/, id); assert.ok(v.basis.length > 200 && sources[v.source]?.url && sources[v.source].license, id); assert.equal(typeof worldAir[v.recipe], 'function', id); } });
