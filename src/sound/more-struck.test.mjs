// The voices of tools/sound/gaps.json: pitch, loudness, loop, time, and silence at the end.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { hz } from '../core/music.js'; import * as made from './more-struck.js'; import { plucked } from './strings.js'; import { loudness } from './tone.js'; import { recipes } from './recipes.js';
const items = JSON.parse(readFileSync(new URL('../../tools/sound/gaps.json', import.meta.url))).items, RATE = 48000, NOTES = { carillon: [48, 60, 84], 'toy-piano': [60, 84], 'hammered-dulcimer': [50, 88], 'glass-armonica': [55, 91], 'musical-saw': [56, 89], 'roto-toms': [45, 69], 'wind-machine': [48, 72], 'thunder-sheet': [60], 'lions-roar': [60] };
const sound = (id, note, force = .8) => { const { free, release, ...w } = items[id].with; return { ...made, plucked }[items[id].recipe]({ rate: RATE, note, hz: hz(note), force, ...w }); };
/** The strength of one frequency in the first second. */
const at = (x, f) => { let a = 0, b = 0; const n = Math.min(RATE, x.length - 1e4); for (let i = 0; i < n; i++) { const w = 1 - Math.cos(2 * Math.PI * i / n), p = 2 * Math.PI * f * i / RATE; a += w * x[i + 1e4] * Math.cos(p); b += w * x[i + 1e4] * Math.sin(p); } return Math.hypot(a, b); };
test('each voice is clean, as loud as a recording, and ends in silence or in its own loop', () => {
  for (const [id, notes] of Object.entries(NOTES)) for (const note of notes) {
    const { data: x, loop } = sound(id, note), l = loudness(x, RATE, 0, x.length, true); assert.ok(x.every(v => Math.abs(v) < 1), id); assert.ok(Math.abs(x[0]) < .01, id); assert.ok(Math.abs(l + 20) < 5.5, `${id} ${note}: ${l.toFixed(1)} LUFS`);
    if (!loop) assert.ok(Math.abs(x.at(-1)) < 1e-3, id); else { const [a, b] = loop.map(v => Math.round(v * RATE)); let step = 0; for (let i = a + 1; i < b; i++) step = Math.max(step, Math.abs(x[i] - x[i - 1])); assert.ok(b < x.length && Math.abs(x[a] - x[b - 1]) <= step, `${id}: a jump in the loop`); }
  }
});
test('the pitch is right: the tone is strongest at its note', () => {
  for (const [id, times] of [['toy-piano', 1], ['glass-armonica', 1], ['musical-saw', 1], ['roto-toms', 1], ['carillon', 2]]) for (const note of NOTES[id]) { const { data } = sound(id, note), f = hz(note) * times; assert.ok(at(data, f) > 1.5 * at(data, f * 1.02) && at(data, f) > 1.5 * at(data, f / 1.02), `${id} ${note}`); }
});
test('the wind gets louder and higher when the crank turns faster', () => {
  const rough = x => { let a = 0, b = 0; for (let i = 1; i < x.length; i++) { a += (x[i] - x[i - 1]) ** 2; b += x[i] ** 2; } return a / b; }, slow = sound('wind-machine', 48).data, fast = sound('wind-machine', 72).data; assert.ok(rough(fast) > 1.5 * rough(slow)); assert.ok(loudness(fast, RATE) > loudness(slow, RATE) + 2);
});
test('the page finds each recipe', () => { for (const [id, v] of Object.entries(items)) assert.equal(typeof recipes[v.recipe], 'function', id); });
