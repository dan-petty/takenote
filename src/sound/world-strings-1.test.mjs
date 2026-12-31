// The voices of tools/sound/world-strings-1.json: pitch, loudness, start and end, and the things that make each instrument itself. ALL=1 tests more notes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hz as pitchOf } from '../core/music.js';
import { loudness, wave } from './tone.js';
import { strings1Makes, worldStrings1 } from './world-strings-1.js';

const { items, sources } = JSON.parse(readFileSync(new URL('../../tools/sound/world-strings-1.json', import.meta.url))), RATE = 48000;
/** Notes of each instrument, with their cents: its own tones where the page has them. */
const NOTES = {
  kora: [41, 48, 50, 51.85, 53, 55, 56.85, 58, 60, 62, 63.85, 65, 67, 68.85, 70, 72, 74, 75.85, 77, 79, 80.85], ngoni: [53, 55, 58, 60, 63, 65, 67, 70], kundi: [69.43, 71.06, 74.22, 76.43, 77.87], guembri: [36.2, 38.2, 39.8, 41.1, 43.2, 44.8, 46.8, 48.2],
  valiha: [39, 44, 46, 48, 49, 51, 53, 55, 56, 58, 60, 61, 63, 65, 67, 70, 72, 73, 75], tar: [48, 55, 57.05, 58.4, 60, 61.35, 63.4, 65, 67, 69.05, 71.1, 72, 74.05, 76.1, 77.65], dombra: [50, 52, 55, 57, 60, 62, 64, 67, 70, 74], komuz: [45, 47, 50, 53, 57, 60, 62, 65, 69],
  ektara: [45, 48, 50, 52, 55, 57, 60, 62], pipa: [45, 50, 52, 57, 60, 64, 69, 72, 76, 81, 84, 88, 91], koto: [55, 57, 58, 62, 63, 67, 69, 70, 74, 75, 79, 81], shamisen: [48, 50, 52, 53, 55, 57, 60, 62, 65, 67, 70, 72, 75, 78], tonkori: [57, 60, 62, 65, 67], geomungo: [34, 36, 39, 43, 46, 49, 53, 56, 60, 63, 68, 72, 75],
  bandura: [33, 40, 48, 52, 55, 59, 64, 67, 71, 76, 81, 86, 91], bouzouki: [48, 50, 53, 55, 57, 60, 62, 64, 69, 74, 81, 88], 'chapman-stick': [24, 28, 31, 36, 40, 45, 48, 52, 57, 60, 64, 69, 72, 76, 81, 84], 'electric-likembe': [60, 61.76, 63.74, 65.09, 66.78, 68.7, 72.23], otamatone: [30, 36, 42, 48, 54, 60, 66, 72, 78, 84, 90, 96, 102, 108, 114],
};
const some = id => (process.env.ALL ? NOTES[id] : NOTES[id].filter((_, i, l) => i % Math.ceil(l.length / 5) === 0 || i === l.length - 1)), plucks = Object.keys(NOTES).filter(id => id !== 'otamatone');
const sound = (id, n, more = {}) => { const { free, release, ...w } = items[id].with; return strings1Makes[items[id].recipe]({ rate: RATE, note: n, hz: pitchOf(n), force: .8, ...w, ...more }); };
/** The strength of one frequency from one time to another, under a smooth window. */
const at = (x, f, from = .05, to = .45, rate = RATE) => { const a = Math.round(from * rate), n = Math.min(x.length, Math.round(to * rate)) - a, w = 2 * Math.PI * f / rate; let c = 0, s = 0; for (let i = 0; i < n; i++) { const v = x[a + i] * (1 - Math.cos(2 * Math.PI * i / n)); c += v * Math.cos(w * i); s += v * Math.sin(w * i); } return Math.hypot(c, s) / n; };
const db = (a, b) => 20 * Math.log10(a / b);
/** How far a tone is from f, in cents: how fast its phase runs away. */
const off = (x, f, from = .1, to = .5, rate = RATE) => { const n = Math.round(Math.max(.05, 6 / f) * rate), w = 2 * Math.PI * f / rate, hop = n >> 2; let last = null, re = 0, im = 0; for (let a = Math.round(from * rate); a + n < Math.min(x.length, to * rate); a += hop) { let c = 0, s = 0; for (let i = 0; i < n; i++) { const v = x[a + i] * (1 - Math.cos(2 * Math.PI * i / n)); c += v * Math.cos(w * (a + i)); s -= v * Math.sin(w * (a + i)); } if (last) { re += c * last[0] + s * last[1]; im += s * last[0] - c * last[1]; } last = [c, s]; } return 1200 * Math.log2(1 + Math.atan2(im, re) / hop / w); };
/** The pitch that one hears: the first tones of the note, each one as far as it is strong. */
const cents = (x, f, rate = RATE) => { let a = 0, b = 0; for (let k = 1; k <= 5; k++) { const v = at(x, k * f, .1, .5, rate), c = off(x, k * f, .1, .5, rate); if (Math.abs(c) < 60) { a += c * v; b += v; } } return a / b; };
const peak = (x, a = 0, b = x.length) => { let t = 0; for (let i = Math.max(0, Math.round(a)); i < Math.min(b, x.length); i++) t = Math.max(t, Math.abs(x[i])); return t; };

test('every stroke starts from silence, stays below .8, is as loud as its neighbor and dies away without a step', () => {
  const bad = []; for (const id of plucks) { let last = null; for (const n of some(id)) {
    const { data: x } = sound(id, n), top = peak(x), say = t => bad.push(`${id} ${n}: ${t}`); if (!(top > .2 && top < .801)) say(`peak ${top}`); if (x[0] || peak(x, 0, .0005 * RATE) > .16 * top) say(`starts too hard: ${(peak(x, 0, .0005 * RATE) / top).toFixed(2)} after half a millisecond`);
    if (peak(x, x.length - .002 * RATE) > 1e-4 * top) say('does not end in silence'); let mean = 0; for (const v of x) mean += v; if (Math.abs(mean / x.length) > 1e-3) say('not around zero');
    const l = loudness(x, RATE, 0, Math.round(.4 * RATE)); if (l < -17.8 || l > -15.8) say(`${l.toFixed(1)} LUFS`); if (last != null && Math.abs(l - last) > 1.3) say('a step in the loudness'); last = l;
  } } assert.deepEqual(bad, []);
});

test('every note has its pitch, also between the keys of a piano, and at another rate of the sound card', () => {
  const bad = []; for (const id of Object.keys(NOTES)) for (const [i, n] of some(id).entries()) { const rate = i % 2 ? 44100 : RATE, { data, loop } = sound(id, n, { rate }), x = loop ? data.subarray(Math.round(loop[0] * rate)) : data, c = loop && n > 100 ? off(x, pitchOf(n), .1, 1.9, rate) : cents(x, pitchOf(n), rate); if (!(Math.abs(c) < (loop ? 12 : 9))) bad.push(`${id} ${n}: ${c.toFixed(1)} cents`); } assert.deepEqual(bad, []);
});

test('a note is ready in less than 30 ms on average', () => {
  const best = f => { let b = 1e9; for (let i = 0; i < 3; i++) { const t = performance.now(); f(); b = Math.min(b, performance.now() - t); } return b; }, fixed = () => { let v = 0; for (let i = 0; i < 1e6; i++) v = v * .999 + i * 1e-9; return v; }; // 2 ms on a free core of a laptop of 2024: it tells how busy the computer is
  let sum = 0, other = 0, n = 0; for (const id of Object.keys(NOTES)) for (const note of [NOTES[id][0], NOTES[id].at(-1)]) { sum += best(() => sound(id, note)); other += best(fixed); n++; } const busy = Math.max(1, other / n / 2); assert.ok(sum / n / busy < 30, `${(sum / n).toFixed(1)} ms on a computer that is ${busy.toFixed(1)} times slower than a free one`);
});

test('no two strokes are the same, the same stroke is always the same, and more force makes a brighter tone', () => {
  const high = x => { const N = 32768, n = .35 * RATE, re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < n; i++) re[i] = x[i] * (1 - Math.cos(2 * Math.PI * i / n)); wave(re, im); let a = 0, b = 0; for (let i = 20; i < N / 2; i++) { const p = re[i] ** 2 + im[i] ** 2; b += p; if (i * RATE / N > 1500) a += p; } return db(a, b) / 2; }; // dB of what lies above 1500 Hz
  for (const id of Object.keys(NOTES)) { const n = NOTES[id][2], one = sound(id, n).data; assert.deepEqual(sound(id, n).data, one, id); const two = sound(id, n, { take: 1 }).data; let apart = 0; for (let i = 0; i < .3 * RATE; i++) apart = Math.max(apart, Math.abs(one[i] - two[i])); assert.ok(apart > .02, id); }
  for (const id of plucks) { const n = NOTES[id][1], l = [.4, .8, 1].map(force => high(sound(id, n, { force }).data)); assert.ok(id === 'electric-likembe' ? l[2] > l[0] + .4 : l[1] > l[0] + 1 && l[2] > l[1] + .4, `${id}: ${l.map(v => v.toFixed(1))}`); } // the amplifier of the likembe is always at its limit
});

/** Seconds until a note is 20 dB weaker than at its start. */
const fades = x => { const w = .04 * RATE, e = []; for (let i = 0; i + w < x.length; i += .01 * RATE) { let s = 0; for (let j = i; j < i + w; j++) s += x[j] ** 2; e.push(s); } const top = Math.max(...e.slice(0, 20)), from = e.indexOf(top), k = e.findIndex((v, i) => i > from && v < top / 100); return (k < 0 ? e.length : k - from) / 100; };
const mean = (id, f) => { const l = some(id).map(f); return l.reduce((a, b) => a + b, 0) / l.length; };

test('a stroke dies away and does not swell again', () => {
  for (const id of plucks) for (const n of some(id)) { const { data: x } = sound(id, n), w = Math.round(Math.max(.05, 3 / pitchOf(n)) * RATE), e = []; for (let i = 0; i + w < x.length; i += .01 * RATE) e.push(loudness(x, RATE, i, i + w)); const from = e.indexOf(Math.max(...e.slice(0, 15))); let least = 0, up = 0; for (const v of e.slice(from)) { if (v < e[from] - 25) break; least = Math.min(least, v - e[from]); up = Math.max(up, v - e[from] - least); } assert.ok(up < 2, `${id} ${n}: ${up.toFixed(1)} dB up again`); }
});

test('the models follow what is known of the instruments', () => {
  // The strongest tones: in the free recordings of a koto and a shamisen they lie between 600 and 2000 Hz, and in those of a kora and a guembri below 350 Hz.
  const share = (id, n, a, b) => { const { data: x } = sound(id, n), f = pitchOf(n); let inside = 0, all = 0; for (let k = 1; k * f < 8000; k++) { const v = at(x, k * f, .03, .3) ** 2; all += v; if (k * f >= a && k * f < b) inside += v; } return inside / all; };
  assert.ok(mean('koto', n => share('koto', n, 600, 2000)) > .5, 'koto'); assert.ok(mean('shamisen', n => share('shamisen', n, 500, 2000)) > .5, 'shamisen'); assert.ok(share('guembri', 36.2, 50, 350) > .6 && share('kora', 48, 100, 400) > .6, 'guembri and kora');
  // A skin takes the force out of a string fast, a wooden box less so, and the stick has no body at all.
  assert.ok(mean('ngoni', n => fades(sound('ngoni', n).data)) < .7 * mean('valiha', n => fades(sound('valiha', n).data)), 'skin and bamboo'); assert.ok(mean('kundi', n => fades(sound('kundi', n).data)) < .5); assert.ok(mean('chapman-stick', n => fades(sound('chapman-stick', n).data)) > 1);
  // A thick string of gut or silk is twisted out of thin ones: its tones lie nearly at whole multiples.
  for (const [id, n] of [['guembri', 36.2], ['geomungo', 34]]) { const x = sound(id, n, { bend: 0 }).data, f = pitchOf(n); assert.ok(Math.abs(off(x, 5 * f) - off(x, 2 * f)) < 16, id); }
  for (const id of ['tar', 'bouzouki']) { const low = sound(id, 48).data; assert.ok(db(at(low, pitchOf(60)), at(low, pitchOf(48))) > -6, `the low pair of the ${id} has a string one octave higher`); }
  assert.ok(fades(sound('bandura', 40).data) > 1.2, 'nothing stops the strings of the bandura'); const of = made => sound('bandura', 40, { made }).data; assert.deepEqual(of({ 33: 'wound', 55: 'steel' }), of('wound')); assert.deepEqual(of({ 33: 'wound', 40: 'steel' }), of('steel'), 'what a string is made of can change from one note up');
  const buzz = n => { const f = pitchOf(n), sum = more => { const x = sound('shamisen', n, more).data; let s = 0; for (let k = Math.ceil(1400 / f); k * f < 2600; k++) s += at(x, k * f, .25, .6); return s; }; return db(sum({}), sum({ sawari: null })); }; assert.ok(buzz(48) > 3, 'the low string of the shamisen buzzes on the wood'); assert.ok(Math.abs(buzz(65)) < .5, 'and the others do not');
});

test('the ektara: a string that pulls straight up on its skin, and a hand that bends the note', () => {
  const n = 52, f = pitchOf(n), pulled = sound('ektara', n).data, plain = sound('ektara', n, { pull: 0 }).data; assert.ok(db(at(pulled, 2 * f), at(pulled, f)) > db(at(plain, 2 * f), at(plain, f)) + 1, 'it pulls twice in each swing');
  const half = sound('ektara', n, { squeeze: .5 }).data; assert.ok(Math.abs(cents(half, pitchOf(n - 3.5))) < 9);
});

test('the electric likembe is driven hard, lasts longer than its tongue, and has no false tones', () => {
  const n = 63.74, f = pitchOf(n), plain = { over: [-200, .1], near: [] }, x = sound('electric-likembe', n, plain).data, clean = sound('electric-likembe', n, { ...plain, drive: .05 }).data; let on = 0, between = 0; for (let k = 2; k < 12; k++) { on = Math.max(on, at(x, k * f, .3, 1.1)); between = Math.max(between, at(x, (k + .37) * f, .3, 1.1)); }
  assert.ok(db(between, on) < -75, `${db(between, on).toFixed(0)} dB between the tones`); assert.ok(db(at(x, 3 * f), at(x, f)) > db(at(clean, 3 * f), at(clean, f)) + 25); assert.ok(fades(x) > 1.5 * fades(clean));
});

test('the Otamatone: the mouth opens, the loop has no jump and no swell, and the finger slides from note to note', () => {
  for (const n of some('otamatone')) {
    const { data: x, loop } = sound('otamatone', n), [a, b] = loop.map(t => Math.round(t * RATE)), corner = (from, to) => { let m = 0; for (let i = from; i < to; i++) m = Math.max(m, Math.abs(x[i] - 3 * x[i - 1] + 3 * x[i - 2] - x[i - 3])); return m; }; assert.ok(Math.abs(x[a] - x[b]) < 1e-6 && x[0] === 0 && peak(x) < .8, `${n}`);
    const round = Float32Array.from({ length: 2400 }, (_, i) => (i < 1200 ? x[b - 1200 + i] : x[a + i - 1200])); let join = 0; for (let i = 1197; i < 1206; i++) join = Math.max(join, Math.abs(round[i] - 3 * round[i - 1] + 3 * round[i - 2] - round[i - 3])); assert.ok(join < 1.05 * corner(a, b), `${n}: a corner where the loop begins again`);
    const l = [...Array(8).keys()].map(i => loudness(x, RATE, a + Math.round(i / 8 * (b - a)), a + Math.round((i + 1) / 8 * (b - a)))); assert.ok(Math.max(...l) - Math.min(...l) < 2, `${n}: ${l.map(v => v.toFixed(1))}`); assert.ok(l.every(v => Math.abs(v + 20) < 1.6), `${n}`);
  }
  const part = (mouth, f) => at(sound('otamatone', 52, { mouth: [mouth, mouth], shake: [0, 0] }).data, f, .8, 1.4), h = pitchOf(52); assert.ok(db(part(1, 4 * h), part(0, 4 * h)) - db(part(1, 5 * h), part(0, 5 * h)) < 12); assert.ok(db(part(1, 22 * h), part(1, 5 * h)) > db(part(0, 22 * h), part(0, 5 * h)) + 4, 'an open mouth lets more of the high tones out');
  const from = sound('otamatone', 64, { from: pitchOf(59), shake: [0, 0] }).data; assert.ok(at(from, pitchOf(59.6), 0, .03) > at(from, pitchOf(64), 0, .03) && at(from, pitchOf(64), .3, .6) > 20 * at(from, pitchOf(59), .3, .6));
});

/** A stand-in for the audio context of a browser, which keeps a list of the sources that one hears: what goes into a gain is a fade, see gate.js. */
const pretend = () => { const sources = [], param = () => ({ value: 0 }), node = more => ({ connect: n => n, disconnect() {}, ...more }); return { sampleRate: RATE, currentTime: 0, sources, createGain: () => node({ gain: param() }), createBuffer: (_, n, rate) => ({ duration: n / rate, copyToChannel(d) { this.data = d; } }), createBufferSource: () => { const s = node({ connect: n => { if (n.connect) sources.push(s); return n; }, start: t => { s.from = t; }, stop: t => { s.to = t; } }); return s; } }; };

test('nothing sounds on after the end, a repeated note is another stroke, and the Otamatone has one voice', () => {
  for (const [id, { recipe, with: w }] of Object.entries(items)) { const c = pretend(), n = NOTES[id][1], play = worldStrings1[recipe], end = play(c, {}, { note: n, hz: pitchOf(n), at: 1, force: .8, ...w }), left = end(1.2); assert.ok(left > 0 && left < 5, `${id} ${left}`); assert.equal(c.sources.length, 1); if (!w.free) assert.ok(left < .6 && c.sources[0].to <= 1.2 + left + .35, id); play(c, {}, { note: n, hz: pitchOf(n), at: 9, force: .8, ...w }); if (id !== 'otamatone') assert.notDeepEqual(c.sources[0].buffer.data.slice(0, 9000), c.sources[1].buffer.data.slice(0, 9000), id); }
});

test('each sound says that it is calculated, from what, and has a source', () => { for (const id of Object.keys(NOTES)) { const v = items[id]; assert.match(v.what, /^Calculated/, id); assert.ok(v.basis.length > 200 && sources[v.source]?.url && sources[v.source].license, id); assert.equal(typeof worldStrings1[v.recipe], 'function', id); assert.doesNotMatch(v.what + v.basis, /[–—]| - |exotic|primitive|tribal|ethnic/i, id); } assert.equal(Object.keys(items).length, Object.keys(NOTES).length); });
