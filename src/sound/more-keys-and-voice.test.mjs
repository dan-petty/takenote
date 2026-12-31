// The prepared piano: the partials of a string with a weight on it, and the notes of tools/sound/more-keys-and-voice.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loaded, moreKeysAndVoice, prepared } from './more-keys-and-voice.js';

const RATE = 48000, hz = n => 440 * 2 ** ((n - 69) / 12), { release, ...w } = JSON.parse(readFileSync(new URL('../../tools/sound/more-keys-and-voice.json', import.meta.url))).items['prepared-piano'].with;

test('a string without a weight has whole harmonics, and a bolt on C4 brings the lowest partial down to about an octave below', () => {
  loaded({ weight: 1e-7, at: .3, count: 8 }).forEach((p, i) => assert.ok(Math.abs(p.times - i - 1) < 1e-3, `${p.times}`));
  const low = 261.63 * loaded({ weight: 4.5 / 3.82, at: .58 })[0].times; assert.ok(low > 125 && low < 150, `${low} Hz, and the thesis of S. P. Anderson calculates 130 to 145 Hz`);
});
test('all notes are clean, end in silence, and rubber makes them short', () => {
  const at = (x, t) => { let s = 0; for (let i = 0; i < 2400; i++) s += x[Math.round(t * RATE) + i] ** 2; return 10 * Math.log10(s / 2400 + 1e-12); };
  for (const note of [21, 36, 50, 60, 64, 67, 72, 89, 105, 108]) { const x = prepared({ rate: RATE, note, hz: hz(note), ...w }).data; assert.ok(x.every(v => Math.abs(v) < 1), `${note}`); assert.ok(Math.abs(x[0]) < .02 && Math.abs(x.at(-1)) < 1e-3, `${note}: a click`); if (/rubber/.test(w.things[note])) assert.ok(at(x, .25) < at(x, .01) - 24, `${note} rings on`); }
});
test('the recipe starts and ends a note', () => {
  const calls = [], node = () => { let heard = false; /* else it is a fade, see gate.js */ return { gain: { value: 0 }, connect: o => { heard = !!o.connect; return o; }, start: t => heard && calls.push(['start', t]), stop: t => heard && calls.push(['stop', t]) }; }, c = { sampleRate: RATE, createBuffer: () => ({ copyToChannel() {} }), createBufferSource: node, createGain: node };
  const end = moreKeysAndVoice.prepared(c, {}, { note: 60, hz: hz(60), at: 1, force: .8, release, ...w }); assert.ok(end(2) > 0); assert.deepEqual(calls[0], ['start', 1]); assert.equal(calls.at(-1)[0], 'stop'); assert.ok(calls.at(-1)[1] > 2);
});
