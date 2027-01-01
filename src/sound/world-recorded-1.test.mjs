// The calculated voices of tools/sound/world-recorded-1.json: pitch, loudness, start, end and loop, and what the two recipes of world-recorded-1.js do. ALL=1 tests more notes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hz as pitchOf } from '../core/music.js';
import { loudness } from './tone.js';
import { airMakes } from './world-air.js';
import { strings1Makes } from './world-strings-1.js';
import { strings2Makes } from './world-strings-2.js';
import { recorded1Makes, worldRecorded1 } from './world-recorded-1.js';

const { items, sources } = JSON.parse(readFileSync(new URL('../../tools/sound/world-recorded-1.json', import.meta.url))), RATE = 48000, makes = { ...airMakes, ...strings1Makes, ...strings2Makes, ...recorded1Makes };
/** Notes of each instrument, with their cents: its own tones where the page has them. */
const NOTES = {
  fujara: [43, 55, 62.02, 70.86, 79, 91], erhu: [62, 69, 76, 84, 105], 'morin-khuur': [53, 58, 65, 82], sarangi: [36, 48, 60, 72], sarod: [36, 43, 48, 53, 60, 72], dranyen: [43, 48, 53, 60],
  'saraswati-veena': [34, 39, 46, 51, 57.95, 63.07, 75], begena: [36, 38.1, 39.85, 43.25, 44.65], karnay: [52.74, 59.76, 64.74], trutruka: [59.86, 63.02, 65.69, 68], 'sea-organ': [36, 43, 50, 59],
};
const some = id => (process.env.ALL ? NOTES[id] : NOTES[id].filter((_, i, l) => i === 0 || i === l.length - 1)), plucks = ['sarod', 'dranyen', 'saraswati-veena', 'begena'];
const sound = (id, n, more = {}) => { const { free, release, tones, ...w } = items[id].with; return makes[items[id].recipe]({ rate: RATE, note: n, hz: pitchOf(n), force: .8, ...w, ...more }); };
/** The strength of one frequency from one time to another, under a smooth window. */
const at = (x, f, from = .05, to = .45) => { const a = Math.round(from * RATE), n = Math.min(x.length, Math.round(to * RATE)) - a, w = 2 * Math.PI * f / RATE; let c = 0, s = 0; for (let i = 0; i < n; i++) { const v = x[a + i] * (1 - Math.cos(2 * Math.PI * i / n)); c += v * Math.cos(w * i); s += v * Math.sin(w * i); } return Math.hypot(c, s) / n; };
const db = (a, b) => 20 * Math.log10(a / b), peak = (x, a = 0, b = x.length) => { let t = 0; for (let i = Math.max(0, Math.round(a)); i < Math.min(b, x.length); i++) t = Math.max(t, Math.abs(x[i])); return t; };
/** How far a harmonic is from f, in cents: how fast its phase runs away from f, as a mean from one time to another, so that a vibrato does not matter. */
const off = (x, f, from, to) => { const n = Math.round(Math.max(.05, 6 / f) * RATE), hop = n >> 2, w = 2 * Math.PI * f / RATE; let last = null, sum = 0, count = 0; for (let i = Math.round(from * RATE); i + n < Math.min(x.length, to * RATE); i += hop) { let a = 0, b = 0; for (let j = 0; j < n; j++) { const d = (1 - Math.cos(2 * Math.PI * j / n)) * x[i + j]; a += d * Math.cos(w * (i + j)); b -= d * Math.sin(w * (i + j)); } const now = Math.atan2(b, a); if (last !== null) { sum += Math.atan2(Math.sin(now - last), Math.cos(now - last)); count++; } last = now; } return 1200 * Math.log2(1 + sum / count / hop / w); };

test('every voice starts from silence, stays below 1, is as loud as the others, and ends or goes round without a step', () => {
  const bad = []; for (const id of Object.keys(NOTES)) for (const n of some(id)) {
    const { data: x, loop } = sound(id, n), say = t => bad.push(`${id} ${n}: ${t}`), top = peak(x); if (!(top > .1 && top < .81)) say(`peak ${top}`); if (Math.abs(x[0]) > 1e-4 * top || peak(x, 0, .0005 * RATE) > .16 * top) say(`starts too hard: ${(peak(x, 0, .0005 * RATE) / top).toFixed(2)} after half a millisecond`);
    let mean = 0, l = -99; for (const v of x) mean += v; if (Math.abs(mean / x.length) > 1e-3) say('not around zero'); for (let i = 0; i + .4 * RATE <= x.length; i += .4 * RATE) l = Math.max(l, loudness(x, RATE, i, i + .4 * RATE)); if (l > -14 || l < -20.2) say(`${l.toFixed(1)} LUFS in its loudest part`);
    if (!loop) { if (peak(x, x.length - .002 * RATE) > 1e-4 * top) say('does not end in silence'); continue; } const [a, b] = loop.map(t => Math.round(t * RATE)); let step = 0; for (let i = a + 1; i < b; i++) step = Math.max(step, Math.abs(x[i] - x[i - 1])); if (b >= x.length || Math.abs(x[a] - x[b]) > 1e-5 || Math.abs(x[b] - x[b - 1]) > step) say('a jump in the loop');
  } assert.deepEqual(bad, []);
});

test('every note has its pitch, also between the keys of a piano', () => {
  const bad = []; for (const id of Object.keys(NOTES)) for (const n of some(id)) { const f = pitchOf(n), { data: x, loop } = sound(id, n), [a, b] = loop ?? [.1, .9], k = [1, 2, 3].reduce((p, c) => (at(x, f * c, a, a + .4) > at(x, f * p, a, a + .4) ? c : p)), c = off(x, f * k, a, b); if (!(Math.abs(c) < 5)) bad.push(`${id} ${n}: ${c.toFixed(1)} cents`); } assert.deepEqual(bad, []);
});

test('no two strokes are the same, the same stroke is always the same, and more force makes a brighter tone', () => {
  for (const id of Object.keys(NOTES)) { const n = NOTES[id][1], one = sound(id, n).data; assert.deepEqual(sound(id, n).data, one, id); const two = sound(id, n, { take: 1 }).data; let apart = 0; for (let i = 0; i < .5 * RATE; i++) apart = Math.max(apart, Math.abs(one[i] - two[i])); assert.ok(apart > .01, id); }
  const high = (x, f) => { let a = 0, b = 0; for (let k = 1; k * f < 5000; k++) { const v = at(x, k * f) ** 2; b += v; if (k * f > 1200) a += v; } return db(a, b) / 2; };
  for (const id of ['begena', 'saraswati-veena', 'sarangi', 'karnay']) { const n = NOTES[id][0], [soft, loud] = [.4, 1].map(force => { const { data, loop } = sound(id, n, { force }); return high(loop ? data.subarray(Math.round(loop[0] * RATE)) : data, pitchOf(n)); }); assert.ok(loud > soft + 1, `${id}: ${soft.toFixed(1)} and ${loud.toFixed(1)} dB`); }
});

test('a string that touches a flat bridge makes new high partials after the stroke, and stays in tune', () => {
  for (const [id, n, from] of [['begena', 36, 1500], ['saraswati-veena', 46, 1500]]) {
    const f = pitchOf(n), high = x => { let s = 0; for (let k = Math.ceil(from / f); k * f < 4000; k++) s += at(x, k * f, .3, .7) ** 2; return Math.sqrt(s) / at(x, f, .3, .7); }, touch = sound(id, n).data, free = sound(id, n, { graze: 0 }).data; assert.ok(db(high(touch), high(free)) > 10, `${id}: ${db(high(touch), high(free)).toFixed(1)} dB`);
  }
  const x = sound('begena', 36).data, buzz = (a, b) => { let s = 0; for (let k = 40; k < 60; k++) s += at(x, k * pitchOf(36), a, b) ** 2; return s; }; assert.ok(buzz(.25, .55) > 2 * buzz(0, .1), 'the buzz of the leather comes after the stroke'); assert.ok(buzz(1.4, 1.7) < buzz(.25, .55) / 10, 'and goes away before the tone');
});

test('the thin strings below a bowed one ring with their own notes only', () => {
  const near = (n, more) => { const s = sound('sarangi', n, { wobble: null, ...more }); return s; }, added = n => { const [a, b] = [near(n), near(n, { halo: -90 })], from = Math.round(a.loop[0] * RATE), g = at(b.data, pitchOf(n), a.loop[0], a.loop[0] + 1) / at(a.data, pitchOf(n), a.loop[0], a.loop[0] + 1); let s = 0, t = 0; for (let i = from; i < from + RATE; i++) { s += (a.data[i] * g - b.data[i]) ** 2; t += b.data[i] ** 2; } return db(s, t) / 2; };
  const on = added(60), between = added(60.5); assert.ok(on > between + 3, `${on.toFixed(1)} and ${between.toFixed(1)} dB`); assert.ok(on < -5 && on > -30, `${on.toFixed(1)} dB`);
  const { data: x, loop: [a, b] } = near(60), [i, j] = [a, b].map(t => Math.round(t * RATE)); let gap = 0; for (let k = 0; k < 64; k++) gap = Math.max(gap, Math.abs(x[i + k] - x[j + k])); assert.ok(gap < 2e-3 * peak(x), 'the strings are full when the loop begins');
});

test('each sound says what it is and where it comes from', () => {
  assert.deepEqual(Object.keys(items).filter(id => items[id].recipe).sort(), Object.keys(NOTES).sort()); for (const name of Object.keys(recorded1Makes)) assert.equal(typeof worldRecorded1[name], 'function');
  for (const [id, { source, what, basis, recipe, notes }] of Object.entries(items)) { assert.ok(sources[source]?.license, id); if (recipe) assert.ok(/^Calculated/.test(what) && basis.length > 100 && !notes && makes[recipe], id); else assert.ok(!/calculated/i.test(what) && Object.keys(notes).length, id); }
  for (const id of plucks) assert.ok(!sound(id, NOTES[id][0]).loop, id);
});
