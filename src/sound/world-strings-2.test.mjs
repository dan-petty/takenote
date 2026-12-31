// The voices of tools/sound/world-strings-2.json: pitch, loudness, loop, start and end, and the things that make each instrument itself. ALL=1 tests more notes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hz as pitchOf } from '../core/music.js';
import { loudness } from './tone.js';
import { strings1Makes } from './world-strings-1.js';
import { strings2Makes, worldStrings2 } from './world-strings-2.js';

const { items, sources } = JSON.parse(readFileSync(new URL('../../tools/sound/world-strings-2.json', import.meta.url))), RATE = 48000;
/** Notes that are held as long as the bow moves, or the blade of grass. With their cents, as the page has them. */
const HELD = { goje: [55, 60, 63, 72], umrhubhe: [60.02, 65, 68.86, 74.02], kamancheh: [55, 62, 69, 88, 100], 'karadeniz-kemence': [59, 64, 69, 76], 'qyl-qobyz': [50, 57, 60, 62, 79], ajaeng: [43, 50, 62, 72], gadulka: [57, 64, 69, 76], gusle: [60, 61.5, 62.17, 63.17, 64.5], 'stroh-violin': [55, 69, 84, 100], ukeke: [50, 55] };
const PLUCKED = { gayageum: [39, 46, 51, 58, 68], 'dan-bau': [48, 53, 64, 69, 84], 'kse-diev': [45, 52, 57, 64], 'saung-gauk': [46, 55, 65, 77], sasando: [52, 62, 76], sape: [48, 57, 67], 'appalachian-dulcimer': [50, 57, 66, 86], 'guitarron-chileno': [36, 38, 43, 52, 57, 60, 67], 'guitarron-mexicano': [33, 41, 52], tres: [52, 60, 67, 84] };
const NOTES = { ...HELD, ...PLUCKED }, some = id => (process.env.ALL ? Array.from({ length: Math.round(NOTES[id].at(-1) - NOTES[id][0]) + 1 }, (_, i) => NOTES[id][0] + i) : NOTES[id]);
const makeOf = id => ({ ...strings1Makes, ...strings2Makes })[items[id].recipe === 'strummed' ? (items[id].with.bundles ? 'course' : 'strung') : items[id].recipe], sound = (id, n, more = {}) => { const { free, release, answers, hum, ...w } = items[id].with; return makeOf(id)({ rate: RATE, note: Math.round(n), hz: pitchOf(n), force: .8, ...w, ...more }); };
const db = (a, b) => 20 * Math.log10(a / b), peak = (x, a = 0, b = x.length) => { let t = 0; for (let i = Math.max(0, Math.round(a)); i < Math.min(b, x.length); i++) t = Math.max(t, Math.abs(x[i])); return t; };
/** The strength of one frequency from one time to another, under a smooth window. */
const at = (x, f, from = .05, to = .45) => { const a = Math.round(from * RATE), n = Math.min(x.length, Math.round(to * RATE)) - a, w = 2 * Math.PI * f / RATE; let c = 0, s = 0; for (let i = 0; i < n; i++) { const v = x[a + i] * (1 - Math.cos(2 * Math.PI * i / n)); c += v * Math.cos(w * i); s += v * Math.sin(w * i); } return Math.hypot(c, s) * 2 / n; };
/** How far a tone is from f, in cents: how fast its phase runs away from f, as a mean over all the time, so that a vibrato does not matter. */
const off = (x, f, from, to) => { const n = Math.round(Math.max(.03, 6 / f) * RATE), hop = n >> 2, w = 2 * Math.PI * f / RATE; let last = null, sum = 0, count = 0; for (let a = Math.round(from * RATE); a + n < Math.min(x.length, to * RATE); a += hop) { let c = 0, s = 0; for (let i = 0; i < n; i++) { const v = x[a + i] * (1 - Math.cos(2 * Math.PI * i / n)); c += v * Math.cos(w * (a + i)); s -= v * Math.sin(w * (a + i)); } const now = Math.atan2(s, c); if (last !== null) { sum += Math.atan2(Math.sin(now - last), Math.cos(now - last)); count++; } last = now; } return 1200 * Math.log2(1 + sum / count / hop / w); };
/** The same as at(), but the mean of short pieces: for a tone whose pitch moves. */
const mean = (x, f, from, to) => { let s = 0, n = 0; for (let t = from; t + .1 < to; t += .05) { s += at(x, f, t, t + .1) ** 2; n++; } return Math.sqrt(s / n); };
/** The harmonic of the first four that is the strongest. */
const best = (x, f, from, to) => [1, 2, 3, 4].reduce((a, k) => (at(x, k * f, from, to) > at(x, a * f, from, to) ? k : a));

test('a held note starts from silence, is as loud as the others, and its loop goes on without a jump, a corner or a pump', () => {
  const bad = []; for (const id of Object.keys(HELD)) for (const n of some(id)) {
    const { data: x, loop } = sound(id, n), [a, b] = loop.map(t => Math.round(t * RATE)), top = peak(x), say = t => bad.push(`${id} ${n}: ${t}`), corner = i => Math.abs(x[i] - 3 * x[i - 1] + 3 * x[i - 2] - x[i - 3]) / 2; if (!(top > .05 && top < .801)) say(`peak ${top}`); if (peak(x, 0, .001 * RATE) > .06 * top) say('starts too hard');
    let far = 0, here = 0, beside = 0, all = 0; for (let i = 0; i < 30; i++) far = Math.max(far, Math.abs(x[a + i] - x[b + i])); if (!(far < 1e-3 * top)) say(`a jump of ${db(far, top).toFixed(0)} dB in the loop`); for (let i = -60; i < 60; i++) here = Math.max(here, corner(b + Math.min(i, x.length - b - 1))); for (let i = 60; i < .075 * RATE; i++) beside = Math.max(beside, corner(b - i)); if (db(Math.max(1e-9, here - beside), top) > -60) say(`a corner of ${db(here - beside, top).toFixed(0)} dB at the join`);
    for (let i = a; i < b; i++) all += x[i]; if (Math.abs(all / (b - a)) > 1e-3) say('not around zero'); const L = []; for (let i = a; i + .4 * RATE <= b; i += Math.round(.2 * RATE)) L.push(loudness(x, RATE, i, i + Math.round(.4 * RATE))); const l = Math.max(...L); if (l > -17.5 || l < -20.3) say(`${l.toFixed(1)} LUFS in its loudest part`); if (l - Math.min(...L) > 2.6) say(`${(l - Math.min(...L)).toFixed(1)} dB up and down`);
  } assert.deepEqual(bad, []);
});

test('a plucked note starts from silence, is as loud as the others and dies away to nothing', () => {
  const bad = []; for (const id of Object.keys(PLUCKED)) for (const n of some(id)) {
    const { data: x } = sound(id, n), top = peak(x), say = t => bad.push(`${id} ${n}: ${t}`), part = (a, b) => loudness(x, RATE, Math.round(a * RATE), Math.round(b * RATE)); if (!(top > .2 && top < .801)) say(`peak ${top}`); if (Math.abs(x[0]) > 1e-3 || peak(x, 0, .0003 * RATE) > .1 * top) say(`starts too hard: ${(peak(x, 0, .0003 * RATE) / top).toFixed(2)}`); if (peak(x, x.length - .002 * RATE) > 1e-4 * top) say('does not end in silence');
    const l = part(0, .4); if (l > -14 || l < -17.5) say(`${l.toFixed(1)} LUFS`); if (part(1, 1.4) > l - 4) say('does not die away'); let all = 0; for (const v of x) all += v; if (Math.abs(all / x.length) > 1e-3) say('not around zero');
  } assert.deepEqual(bad, []);
});

test('every note has its pitch, also between the keys of a piano', () => {
  const bad = []; for (const id of Object.keys(NOTES)) for (const n of some(id)) {
    const { data: x, loop } = sound(id, n, HELD[id] ? { pair: null } : { shake: null }), f = pitchOf(n), [from, to] = loop ?? [.12, .7], k = best(x, f, from, Math.min(to, from + .5)), c = off(x, k * f, from, to), wide = { lipbow: 8, strummed: 8 /* a stiff string is tuned a little low, see strung() */ }[items[id].recipe] ?? 4; if (!(Math.abs(c) < wide)) bad.push(`${id} ${n}: ${c.toFixed(1)} cents at harmonic ${k}`);
  } assert.deepEqual(bad, []);
});

test('a note is ready in less than 30 ms on average', () => {
  const best = f => { let b = 1e9; for (let i = 0; i < 3; i++) { const t = performance.now(); f(); b = Math.min(b, performance.now() - t); } return b; }, fixed = () => { let v = 0; for (let i = 0; i < 1e6; i++) v = v * .999 + i * 1e-9; return v; }; // 2 ms on a free core of a laptop of 2024: it tells how busy the computer is
  let sum = 0, other = 0, n = 0; for (const id of Object.keys(NOTES)) for (const note of [NOTES[id][0], NOTES[id].at(-1)]) { sum += best(() => sound(id, note)); other += best(fixed); n++; } const busy = Math.max(1, other / n / 2); assert.ok(sum / n / busy < 30, `${(sum / n).toFixed(1)} ms on a computer that is ${busy.toFixed(1)} times slower than a free one`); if (process.env.ALL) console.log((sum / n).toFixed(1), 'ms, the computer is', busy.toFixed(2), 'times slower than a free one');
});

test('no two notes are the same, the same take is always the same, and more force makes a brighter tone', () => {
  for (const id of Object.keys(NOTES)) { const n = NOTES[id][1], one = sound(id, n).data, two = sound(id, n, { take: 1 }).data; assert.deepEqual(sound(id, n).data, one); let apart = 0; for (let i = 0; i < Math.min(one.length, two.length); i++) apart = Math.max(apart, Math.abs(two[i] - one[i])); assert.ok(apart > .01, id); }
  for (const [id, n] of [['goje', 57], ['kamancheh', 62], ['stroh-violin', 62], ['gayageum', 51], ['tres', 60], ['sape', 57]]) { const [loud, soft] = [1, .35].map(force => { const x = sound(id, n, { force, pair: null }).data, f = pitchOf(n), from = HELD[id] ? .5 : .02, sum = (a, b) => { let s = 0; for (let k = a; k <= b; k++) s += mean(x, k * f, from, from + .4) ** 2; return Math.sqrt(s); }; return db(sum(6, 14), sum(1, 4)); }); assert.ok(loud > soft + 1, `${id}: ${loud.toFixed(1)} and ${soft.toFixed(1)} dB`); }
});

test('the bow lives: the pitch and each harmonic move a little and never in the same way, and the breath of the hair stays far below the tone', () => {
  for (const id of ['goje', 'gusle', 'kamancheh', 'gadulka', 'ajaeng', 'stroh-violin']) {
    const n = NOTES[id][1], f = pitchOf(n), { data: x, loop: [a, b] } = sound(id, n), k = best(x, f, a, a + .5), spread = v => { const m = v.reduce((p, q) => p + q) / v.length; return Math.sqrt(v.reduce((p, q) => p + (q - m) ** 2, 0) / v.length); }, levels = [], cents = []; for (let t = a; t + .1 < b; t += .1) { levels.push([k, k + 1].map(h => db(at(x, h * f, t, t + .1), 1))); cents.push(off(x, k * f, t, t + .1)); }
    assert.ok(spread(cents) > 1 && spread(cents) < 32, `${id}: ${spread(cents).toFixed(1)} cents`); const apart = spread(levels.map(([p, q]) => p - q)); assert.ok(apart > .4 && apart < 5, `${id}: ${apart.toFixed(1)} dB`);
    const bare = sound(id, n, { bare: true }).data; let tone = 0, hiss = 0; for (let i = Math.round(a * RATE); i < b * RATE; i++) { tone += bare[i] ** 2; hiss += (x[i] - bare[i]) ** 2; } const below = 10 * Math.log10(tone / hiss); assert.ok(below > 18 && below < 32, `${id}: the hair is ${below.toFixed(1)} dB below the tone`);
  }
});

test('each harmonic trembles for itself, as fast as in recordings of real fiddles', () => {
  for (const id of Object.keys(HELD).filter(k => items[k].recipe === 'fiddle')) for (const n of [60, 69]) {
    const f = pitchOf(n), { data: x, loop: [a, b] } = sound(id, n, { bare: true, pair: null, answers: 0 }), ks = [], l = []; for (let k = Math.ceil(1500 / f); k * f < 3200; k++) ks.push(k); for (let t = a; t + .06 < b; t += .02) l.push(ks.map(k => db(at(x, k * f, t, t + .06), 1)));
    let sum = 0, count = 0; for (let i = 2; i < l.length - 2; i++) { const quick = l[i].map((v, j) => v - (l[i - 2][j] + l[i - 1][j] + v + l[i + 1][j] + l[i + 2][j]) / 5), all = quick.reduce((p, q) => p + q) / quick.length; for (const v of quick) { sum += (v - all) ** 2; count++; } } const far = Math.sqrt(sum / count); assert.ok(far > 1 && far < 4, `${id} ${n}: ${far.toFixed(2)} dB in a tenth of a second`); // a tone that stands still sounds electric
  }
});

test('the bodies are those that were measured', () => {
  const over = (id, n, a, b, o) => { const { data: x, loop: [from] } = sound(id, n, o); return db(mean(x, a * pitchOf(n), from, from + 1.5), mean(x, b * pitchOf(n), from, from + 1.5)); };
  assert.ok(over('gusle', 60, 3, 1) > 12, 'the third harmonic of the gusle is far above its ground tone'); assert.ok(over('stroh-violin', 57, 4, 1) > 15, 'the horn lets no low tone out'); assert.ok(over('ajaeng', 48, 5, 1) > 15, 'the ground tone of the ajaeng is weak'); assert.ok(over('goje', 63, 1, 4) > 10, 'the skin of the goje is dark'); assert.ok(over('kamancheh', 55, 5, 1) > 5, 'the kamancheh speaks through the nose');
  const bow = sound('umrhubhe', 67), low = pitchOf(67) / bow.harmonic, x = bow.data, from = bow.loop[0]; assert.equal(bow.harmonic, 4); assert.ok(Math.abs(bow.root - pitchOf(43)) < .1); assert.ok(db(mean(x, 4 * low, from, from + 1), mean(x, 3 * low, from, from + 1)) > 12, 'the mouth picks one harmonic'); assert.ok(db(mean(x, 2 * low, from, from + 1), mean(x, 3 * low, from, from + 1)) > 3, 'the octave of the deep tone stays strong');
  const two = sound('karadeniz-kemence', 69), g = pitchOf(69); assert.ok(Math.abs(db(mean(two.data, g * 2 ** (-498 / 1200), .5, 2), mean(two.data, g, .5, 2))) < 12, 'the second string sounds a fourth below'); assert.ok(over('qyl-qobyz', 62, 3, 1) < over('qyl-qobyz', 61, 3, 1) - 3, 'a touched string is thinner than a held one');
});

test('a harmonic that comes and goes does not make the bow sharper', () => {
  for (const id of ['ajaeng', 'gusle', 'karadeniz-kemence']) { const high = alive => { const { data: x, loop: [a, b] } = sound(id, 62, { alive, bare: true, pair: null }), f = pitchOf(62), sum = (from, to) => { let s = 0; for (let k = Math.ceil(from / f); k * f < to; k++) s += mean(x, k * f, a, b) ** 2; return Math.sqrt(s); }; return db(sum(2000, 6000), sum(200, 1000)); }, more = high(2.4) - high(.01); assert.ok(Math.abs(more) < 1.2, `${id}: ${more.toFixed(1)} dB more from 2 to 6 kHz`); }
});

test('the plucked strings do what is known of them', () => {
  const x = (id, n, o) => sound(id, n, o).data, fade = (d, f, a, b) => db(at(d, f, a, a + .2), at(d, f, b, b + .2)) / (b - a);
  assert.equal(sound('dan-bau', 67).harmonic, 3); assert.equal(sound('dan-bau', 84).harmonic, 8); assert.equal(sound('kse-diev', 45).harmonic, 1); assert.equal(sound('kse-diev', 57).harmonic, 2);
  const rod = x('dan-bau', 69), f = pitchOf(69); assert.ok(off(rod, f, .02, .1) < -10 && Math.abs(off(rod, f, .15, .35)) < 4, 'the rod pulls the note up'); assert.ok(Math.abs(off(x('dan-bau', 72), pitchOf(72), .02, .1)) < 2, 'a pure harmonic does not slide');
  const silk = x('gayageum', 56), s = pitchOf(56); assert.ok(Math.abs(off(silk, 2 * s, .1, .45)) < 2 && off(silk, 2 * s, .7, 1.9) > 3, 'the left hand can only push the note up'); assert.ok(fade(silk, 8 * s, .05, .35) > 2 * fade(silk, s, .05, .35), 'silk swallows high partials');
  const devil = pitchOf(43), all = x('guitarron-chileno', 43); assert.ok(at(all, 2 * devil) > .2 * at(all, devil), 'the bundle has its octave'); assert.ok(at(x('tres', 52), 2 * pitchOf(52)) > .3 * at(x('tres', 52), pitchOf(52))); assert.ok(db(at(x('tres', 67), pitchOf(55)), at(x('tres', 67), pitchOf(67))) > -15, 'the low string of the pair');
  for (const n of [36, 38, 43, 55]) { const d = x('guitarron-chileno', n); for (let t = .8; t < 2.4; t += .02) { const i = Math.round(t * RATE); let here = 0; for (let j = i; j < i + .02 * RATE; j++) here = Math.max(here, Math.abs(d[j] - 3 * d[j - 1] + 3 * d[j - 2] - d[j - 3]) / 2); assert.ok(db(here, peak(d)) < -58, `${n}: a corner at ${t.toFixed(2)} s`); } }
});

/** A stand-in for the audio context of a browser, which keeps a list of the sources that one hears: what goes into a gain is a fade, see gate.js. */
const pretend = () => { const sources = [], node = more => ({ connect: n => n, disconnect() {}, ...more }); return { sampleRate: RATE, currentTime: 0, sources, createGain: () => node({ gain: { value: 0 } }), createBuffer: (_, n, rate) => ({ duration: n / rate, copyToChannel(d) { this.data = d; } }), createBufferSource: () => { const s = node({ connect: n => { if (n.connect) sources.push(s); return n; }, start: t => { s.from = t; }, stop: t => { s.to = Math.min(s.to ?? Infinity, t); } }); return s; } }; };

test('nothing sounds on after the end, and a note that comes again soon is played in another way', () => {
  for (const [id, { recipe, with: w }] of Object.entries(items)) {
    const c = pretend(), way = {}, n = NOTES[id][1], play = at => worldStrings2[recipe](c, way, { note: Math.round(n), hz: pitchOf(n), at, force: .8, ...w }), left = play(1)(1.2); assert.ok(left > 0 && left < 5.2, `${id} ${left}`); if (!w.free && !w.answers && !w.hum) { assert.ok(left < 1.2, `${id} ${left}`); for (const s of c.sources) assert.ok(s.to <= 1.2 + left + .35, id); }
    const m = c.sources.length; play(2)(2.2); assert.notDeepEqual(c.sources[0].buffer.data.slice(0, 9000), c.sources[m].buffer.data.slice(0, 9000), id); play(20)(20.2); assert.deepEqual(c.sources[0].buffer.data, c.sources[2 * m].buffer.data, `${id}: after a rest it is the first way again`);
  }
});

test('the strings that hum along: each stroke begins them again and ends the old ones, and the low strings sound alone', () => {
  for (const [id, tune, low] of [['sape', 57, 48], ['appalachian-dulcimer', 69, 57]]) { const c = pretend(), way = {}, { recipe, with: w } = items[id], play = (n, at) => worldStrings2[recipe](c, way, { note: n, hz: pitchOf(n), at, force: .8, ...w }); play(tune, 1); play(tune + 2, 1.5); assert.equal(c.sources.length, 4, id); const [, hum] = c.sources; assert.ok(hum.from > 1 && hum.to > 1.5 && hum.to < 2, `${id}: the old hum ends`); play(low, 9); assert.equal(c.sources.length, 5, `${id}: a low string alone`); }
});

test('each sound says that it is calculated, from what, and has a source', () => { for (const [id, v] of Object.entries(items)) { assert.match(v.what, /^Calculated/, id); assert.ok(v.basis.length > 200 && sources[v.source]?.url && sources[v.source].license, id); assert.equal(typeof worldStrings2[v.recipe], 'function', id); assert.doesNotMatch(v.what + v.basis, /[\u2013\u2014]| - |exotic|primitive|tribal|ethnic/i, id); } assert.deepEqual(Object.keys(items).sort(), Object.keys(NOTES).sort()); });
