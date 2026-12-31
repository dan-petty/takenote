// The voices of tools/sound/world-struck.json: start and end, pitch, loudness, and the things that make each instrument itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loudness } from './tone.js';
import { fiddle, worldStrings2 } from './world-strings-2.js';
import { beaten, clappedTube, drumSkin, gourdBow, seedRattle, shakenTubes, swings, worldStruck } from './world-struck.js';

const { items, sources } = JSON.parse(readFileSync(new URL('../../tools/sound/world-struck.json', import.meta.url))), RATE = 48000, makes = { drumSkin, seedRattle, beaten, clappedTube, shakenTubes, gourdBow, fiddle };
/** Keys with their cents, as the page has them: a low one and a high one, or all that the instrument has. The strokes of the others are in their pads. */
const NOTES = { uhadi: [41, 43, 61.98, 66.86], timbila: [59.35, 70.93], 'jal-tarang': [84, 101], bianzhong: [54.68, 58.82, 83.62], pyeongyeong: [72, 87], 'dan-da': [52.54, 66.24], 'k-long-put': [43, 48, 67], 'pat-waing': [43, 60, 84], gender: [45.37, 77], 'gong-ageng': [31.25, 35.62], angklung: [43, 60, 84], kulintang: [68.28, 87.29], 'marimba-de-chonta': [52.32, 91.92], marimbula: [36, 48], manguare: [42.46, 49.18], lokole: [50, 54], handpan: [50, 62, 69], 'cristal-baschet': [43, 79] };
const hertz = n => 440 * 2 ** ((n - 69) / 12), db = v => 20 * Math.log10(v + 1e-12), notes = id => NOTES[id] ?? items[id].pads.map(p => p[0]);
const sound = (id, n, more = {}) => { const { free, release, ...w } = items[id].with; return makes[items[id].recipe]({ rate: RATE, note: Math.round(n), hz: hertz(n), force: .8, ...w, ...more }); };
/** The strength of one frequency between two times. */
const at = (x, f, from = .03, to = .5) => { const o = Math.round(from * RATE), n = Math.min(x.length, Math.round(to * RATE)) - o; let a = 0, b = 0; for (let i = 0; i < n; i++) { const v = (1 - Math.cos(2 * Math.PI * i / n)) * x[o + i], w = 2 * Math.PI * f / RATE * i; a += v * Math.cos(w); b += v * Math.sin(w); } return Math.hypot(a, b) / n; };
/** The frequency of the strongest tone near f. */
const peak = (x, f, from, to, wide = 60) => { let best = 0, top = 0; for (const step of [wide / 20, wide / 200]) { const mid = best; for (let k = -20; k <= 20; k++) { const c = mid + k * step, v = at(x, f * 2 ** (c / 1200), from, to); if (v > top) { top = v; best = c; } } } return f * 2 ** (best / 1200); };
const top = (x, a = 0, b = x.length) => { let t = 0; for (let i = Math.max(0, a); i < b; i++) t = Math.max(t, x[i], -x[i]); return t; }, cents = (a, b) => 1200 * Math.log2(a / b), ms = t => Math.round(t * RATE / 1000);
/** The energy of all that is above a frequency, beside that of the whole sound. */
const above = (x, f) => { const k = 1 / (1 + 2 * Math.PI * f / RATE), y = Float64Array.from(x); let u = 0, all = 0; for (const v of x) all += v * v; for (let n = 0; n < 5; n++) for (let i = 0, was = 0, now = 0; i < y.length; i++) { now = k * (now + y[i] - was); was = y[i]; y[i] = now; } for (const v of y) u += v * v; return 10 * Math.log10(u / all); };
/** The strength of a tone in the whole sound, as a study takes it from a recording. */
const whole = (x, f) => { let a = 0, b = 0; for (let i = 0; i < x.length; i++) { const w = 2 * Math.PI * f / RATE * i; a += x[i] * Math.cos(w); b += x[i] * Math.sin(w); } return Math.hypot(a, b); };

test('every stroke begins and ends in silence, stays below 1 and is as loud as a drum may be', () => {
  const bad = []; for (const id of Object.keys(items)) for (const n of notes(id)) for (const [rate, force] of [[48000, .8], [44100, 1]]) {
    const { data: x, loop } = sound(id, n, { rate, force }), say = t => bad.push(`${id} ${n} at ${rate}: ${t}`), high = top(x); if (!x.every(Number.isFinite)) say('no number'); if (high > .81) say(`peak ${high}`);
    if (Math.abs(x[0]) > 1e-6 || top(x, 0, 5) > .012 * high) say(`starts at ${top(x, 0, 5) / high}`); if (!loop && (Math.abs(x.at(-1)) > 1e-5 || top(x, x.length - 480) > 1e-3 * high)) say('is cut off'); let mean = 0; for (const v of x) mean += v / x.length; if (Math.abs(mean) > 1e-4) say('not around zero');
    const w = Math.round(.4 * rate), y = new Float32Array(Math.max(w, x.length)); y.set(x); let l = -99; for (let i = 0; i + w <= y.length; i += w >> 2) l = Math.max(l, loudness(y, rate, i, i + w)); l += 28 * Math.log10(force); if (l > -14 || l < -30) say(`${l.toFixed(1)} LUFS`);
  } assert.deepEqual(bad, []);
});

test('no tone stops or starts at once while a stroke rings', () => {
  const bad = []; for (const id of Object.keys(items)) { if (!['beaten', 'gourdBow', 'clappedTube'].includes(items[id].recipe) && !['atumpan', 'bata', 'talking-drum', 'ghatam'].includes(id)) continue; for (const n of notes(id)) {
    const { data: x } = sound(id, n), high = top(x), q = 48, blocks = []; for (let i = 3; i + q < x.length; i += q) { let t = 0; for (let j = i; j < i + q; j++) t = Math.max(t, Math.abs(x[j] - 3 * x[j - 1] + 3 * x[j - 2] - x[j - 3]) / 2); blocks.push(t); }
    for (let i = 40; i < blocks.length; i++) { const beside = Math.max(...blocks.slice(i - 6, i), ...blocks.slice(i + 1, i + 7)); if (blocks[i] > 1.6 * beside && db((blocks[i] - beside) / high) > -60) bad.push(`${id} ${n}: a corner at ${i} ms`); }
  } } assert.deepEqual(bad, []);
});

test('a tuned instrument has its own notes', () => {
  const bad = []; for (const [id, list] of Object.entries(NOTES)) if (id !== 'angklung') for (const n of list) { const f = hertz(n), x = sound(id, n).data, c = cents(peak(x, f, .03, Math.max(.4, 30 / f)), f); if (Math.abs(c) > 4) bad.push(`${id} ${n}: ${c.toFixed(1)} cents`); } assert.deepEqual(bad, []);
});

test('the logs of a manguare swing as often as the study says', () => { for (const [n, f] of [[42, 95], [49, 140]]) assert.ok(Math.abs(cents(peak(sound('manguare', n).data, f, .03, .5), f)) < 6, `${n}`); });

test('each stroke is a little different, and the same take is always the same', () => {
  for (const id of Object.keys(items)) if (items[id].recipe !== 'fiddle') { const n = notes(id)[0], one = sound(id, n).data; assert.deepEqual(sound(id, n).data, one); const two = sound(id, n, { take: 1 }).data; let apart = 0; for (let i = 0; i < one.length; i++) apart = Math.max(apart, Math.abs((two[i] ?? 0) - one[i])); assert.ok(apart > .01, id); }
  const turns = [], c = { sampleRate: RATE, currentTime: 0, createGain: () => ({ gain: { value: 0, setValueAtTime() {}, setTargetAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} }, connect: n => n, disconnect() {} }), createBuffer: (_, n) => ({ duration: n / RATE, copyToChannel(x) { turns.push(x.reduce((s, v) => s + v * v, 0)); } }), createBufferSource: () => ({ connect: n => n, disconnect() {}, start() {}, stop() {}, playbackRate: { value: 1 } }) }, { recipe, with: w } = items.atumpan; for (let i = 0; i < 6; i++) worldStruck[recipe](c, {}, { note: 60, hz: hertz(60), at: i, force: .8, ...w }); assert.equal(new Set(turns).size, 4, 'four versions come in turn');
});

test('a harder stroke is brighter', () => { for (const id of ['talking-drum', 'bata', 'atumpan', 'lokole', 'marimba-de-chonta', 'gender', 'pat-waing', 'ghatam']) { const n = notes(id)[0], [hard, soft] = [1, .35].map(force => above(sound(id, n, { force }).data, 2500)); assert.ok(hard > soft + 1.5, `${id}: ${hard.toFixed(1)} and ${soft.toFixed(1)} dB`); } });

test('the drums do what was measured', () => {
  const pitch = (id, n, f, from, to) => peak(sound(id, n).data, f, from, to, 500), up = [pitch('talking-drum', 60, 92, 0, .06), pitch('talking-drum', 60, 157, .3, .6)], down = [pitch('talking-drum', 67, 157, 0, .07), pitch('talking-drum', 67, 91, .3, .6)];
  assert.ok(cents(up[1], up[0]) > 750 && cents(down[0], down[1]) > 750, `the arm pulls the skin up and lets it go: ${[...up, ...down].map(Math.round)}`); assert.ok(Math.abs(cents(pitch('talking-drum', 65, 158, .05, .5), 158)) < 15);
  const deep = items.ghatam.with.strokes[64], wall = sound('ghatam', 64, { strokes: { 64: { ...deep, rush: null, touch: null } } }).data; assert.ok(Math.abs(cents(peak(wall, 561, .1, .35, 200), 561)) < 15, 'the clay does not follow the air'); assert.ok(Math.abs(cents(peak(wall, 138, .3, .8, 300), 138)) < 40, 'the air goes up when the mouth opens');
  for (const [n, f] of [[60, 143], [64, 220], [69, 485]]) assert.ok(Math.abs(cents(pitch('bata', n, f, .05, .35), f)) < 60, `bata ${n}`); const iya = sound('bata', 60).data, bright = above(iya, 2800); assert.ok(bright > -46 && bright < -34, `the high part of the iyá: ${bright.toFixed(1)} dB`);
  const pat = sound('pat-waing', 60).data; for (const [k, d] of [[2.01, -10], [3.03, -19]]) { const v = db(whole(pat, hertz(60) * k) / whole(pat, hertz(60))); assert.ok(Math.abs(v - d) < 5, `pat waing ${k}: ${v.toFixed(1)} dB`); }
});

test('bars, bells and gongs have the tones that were measured', () => {
  const beside = (id, n, k, from = .003, to = .12) => { const x = sound(id, n).data; return db(at(x, peak(x, hertz(n) * k, from, to, 12), from, to) / at(x, hertz(n), from, to)); }, is = (id, n, k, want, off = 5, ...t) => { const v = beside(id, n, k, ...t); assert.ok(Math.abs(v - want) < off, `${id} ${n}, tone ${k}: ${v.toFixed(1)} dB and not ${want}`); };
  is('pyeongyeong', 72, 1.5, -8); is('pyeongyeong', 72, 2.3, -14); const wood = sound('marimba-de-chonta', 60).data; for (const [k, d] of [[2.7, -16], [5, -18]]) { const v = Math.max(...[...Array(25)].map((_, i) => db(whole(wood, hertz(60) * k * (.988 + i / 1000)) / whole(wood, hertz(60))))); assert.ok(Math.abs(v - d) < 4, `the bar of the marimba, tone ${k}: ${v.toFixed(1)} dB`); }
  is('kulintang', 75.05, 915 / 624, -13, 5, .01, .4); is('handpan', 62, 2.004, -20, 4, .02, .6); is('handpan', 50, .515, -8, 5, .02, .4); is('gender', 57.46, 3, -25.5, 5, .1, 1.2);
  const [a, b] = [54.68, 58.82], low = sound('bianzhong', a).data, high = sound('bianzhong', b).data; for (const [x, own, other] of [[low, a, b], [high, b, a]]) { const v = db(at(x, hertz(other), .1, 1.5) / at(x, hertz(own), .1, 1.5)); assert.ok(v < -14 && v > -26, `the other note of a bell: ${v.toFixed(1)} dB`); }
  const gong = sound('gong-ageng', 31.25).data; for (const f of [99.35, 100.27, 80.17]) assert.ok(at(gong, f, .5, 6) > 4 * at(gong, f + 5.5, .5, 6), `${f} Hz in the great gong`);
  const bar = sound('gender', 60, {}).data, fall = db(at(bar, hertz(60), 6, 6.5) / at(bar, hertz(60), 1, 1.5)); assert.ok(fall > -22 && fall < -14, `a bar of the gender after five seconds: ${fall.toFixed(1)} dB`);
});

test('the thin skin of a timbila buzzes only while the note is loud', () => { const x = sound('timbila', 59.35).data, y = sound('timbila', 59.35, { mirliton: null }).data, f = hertz(59.35), more = (from, to) => db(at(x, 6 * f, from, to) / at(x, f, from, to)); assert.ok(more(.02, .2) > db(at(y, 6 * f, .02, .2) / at(y, f, .02, .2)) + 12); assert.ok(more(.6, .8) < more(.02, .2) - 10); });

test('the wire of the bow is struck, and the gourd brings one partial forward', () => { const step = (n, k) => { const x = sound('uhadi', n).data, low = hertz(n) / k; return db(at(x, hertz(n), .3, 1) / Math.max(at(x, low * (k - 1), .3, 1), at(x, low * (k + 1), .3, 1))); }; for (const [n, k] of [[61.98 - 1.96, 3], [66.86, 4]]) assert.ok(step(n, k) > 6, `partial ${k}: ${step(n, k).toFixed(1)} dB`);
  const x = sound('uhadi', 41).data, f = hertz(41), fades = [2, 3, 4, 5, 6, 8].map(p => db(at(x, p * f, .05, .35) / at(x, p * f, .85, 1.15))); assert.ok(Math.max(...fades) > Math.min(...fades) + 5, `no two partials fade alike: ${fades.map(Math.round)}`); assert.ok(above(x.subarray(0, ms(50)), 2500) > above(x.subarray(ms(400), ms(900)), 2500) + 12, 'the stalk rustles only at the start');
});

test('the Cristal Baschet is close to a pure tone, as in the video that was measured', () => { for (const n of [52, 60, 72, 79]) { const x = sound('cristal-baschet', n).data, l = Array.from({ length: 12 }, (_, i) => db(at(x, (i + 1) * hertz(n), 1, 2) / at(x, hertz(n), 1, 2))), far = l.filter((_, i) => i && (i + 1) * hertz(n) > 1300); assert.ok(l[1] > -45 && l[1] < -5 && l[2] < -20 && l[3] < -20 && Math.max(...far) < -20, `${n}: ${l.map(Math.round)}`); } });

test('a loop goes on without a jump and without pumping', () => {
  for (const n of NOTES.angklung) { const { data: x, loop } = sound('angklung', n), [a, b] = loop.map(t => Math.round(t * RATE)), step = i => Math.abs(x[i] - x[i - 1]); assert.ok(Math.abs(x[a] - x[b]) < 1e-4 && Math.abs(step(a) - step(b)) < 1e-4, `angklung ${n}`); const l = []; for (let i = a; i + .4 * RATE <= b; i += 4800) l.push(loudness(x, RATE, i, i + .4 * RATE)); assert.ok(Math.max(...l) - Math.min(...l) < 4, `angklung ${n}: ${(Math.max(...l) - Math.min(...l)).toFixed(1)} dB`); }
  const x = sound('angklung', 60).data; let knocks = 0; for (let i = ms(650); i < ms(3650); i += ms(10)) { const now = top(x, i, i + ms(10)), was = top(x, i - ms(10), i); if (now > 1.5 * was && now > .1) knocks++; } assert.ok(knocks > 20 && knocks < 40, `${knocks} knocks in three seconds`);
});

test('the seeds of a rattle arrive at the wall together', () => { const x = sound('kayamb', 62).data, power = (a, b) => { let e = 0; for (let i = ms(a); i < ms(b); i++) e += x[i] ** 2; return 10 * Math.log10(e / (b - a)); }; assert.ok(power(520, 680) > power(20, 150) + 6, 'the hiss swells'); assert.ok(power(760, 860) > power(620, 720) - 22, 'the seeds come to rest and do not stop at once'); const one = sound('haudenosaunee-horn-rattle', 60).data; assert.ok(top(one, 0, ms(30)) > 2 * top(one, ms(90)), 'one stroke, and then nearly nothing'); });

test('low tones are calculated at a lower rate and come out clean', () => {
  const push = new Float32Array(200); for (let i = 1; i < 200; i++) push[i] = (1 - Math.cos(2 * Math.PI * i / 200)) / 200; for (const f of [60, 640, 1300, 2600]) { const x = swings({ rate: RATE, seconds: .5, tones: [{ hz: f, db: 0, t60: 1 }], push }); for (const own of [RATE / 8, RATE / 4, RATE / 2]) if (own - f > 2 * f) { const v = db(at(x, own - f, .05, .4) / at(x, f, .05, .4)); assert.ok(v < -58, `${f} Hz, mirror at ${own - f}: ${v.toFixed(0)} dB`); } }
});

test('each sound says that it is calculated, from what, and has a source', () => { for (const [id, v] of Object.entries(items)) { assert.match(v.what, /^Calculated/, id); assert.ok(v.basis.length > 190 && sources[v.source]?.url && sources[v.source].license, id); assert.equal(typeof (worldStruck[v.recipe] ?? worldStrings2[v.recipe]), 'function', id); for (const k of ['buzz', 'hum', 'answers', 'at']) assert.ok(!(k in v.with), `${id}: recipe() takes ${k} for itself`); for (const p of v.pads ?? []) assert.ok(Number.isInteger(p[0]) && p[1], id); assert.ok(v.pads || NOTES[id], id); } });
