// The calculated voices of tools/sound/more-electronic.json: pitch, loudness, loop, time, and silence after the end.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { divided, echoes, moreElectronic, pattern, swelling, voiceLoop } from './more-electronic.js';
import { loudness } from './tone.js';

const RATE = 48000, { items, sources } = JSON.parse(readFileSync(new URL('../../tools/sound/more-electronic.json', import.meta.url))), hz = n => 440 * 2 ** ((n - 69) / 12), last = v => v[v.length - 1];
/** How strong one frequency is in a part of the sound. */
const power = (x, f, from, to, rate = RATE) => { let a = 0, b = 0; const w = 2 * Math.PI * f / rate; for (let i = from; i < to; i++) { const v = x[i] * (1 - Math.cos(2 * Math.PI * (i - from) / (to - from))); a += v * Math.cos(w * i); b += v * Math.sin(w * i); } return Math.hypot(a, b) / (to - from); };
/** How many cents the strongest tone near f is away from it. */
const off = (x, f, from, to, rate = RATE) => { let best = [0, -1]; const look = (a, b, by) => { for (let c = a; c <= b; c += by) { const p = power(x, f * 2 ** (c / 1200), from, to, rate); if (p > best[1]) best = [c, p]; } }; look(-60, 60, 10); look(best[0] - 8, best[0] + 8, 2); return best[0]; };
const sound = (id, note) => { const { level, release, home, apart, ...w } = items[id].with, o = { hz: hz(note), rate: RATE, force: .8, ...w }; return id === 'tape-recorder' ? voiceLoop({ hz: home }) : id === 'sequencer' ? pattern(o) : id === 'cs-80' ? swelling({ ...o, apart }) : divided(o); };

test('each voice has a recipe and a source that the list knows', () => { for (const [id, s] of Object.entries(items)) { assert.equal(typeof moreElectronic[s.recipe], 'function', id); assert.ok(sources[s.source], id); assert.match(s.what, /^Calculated: /); } });

test('organ and synthesizers: in tune, as loud as a recording, and with a loop that has no jump', () => {
  for (const [id, notes] of [['combo-organ', [36, 60, 84]], ['cs-80', [36, 60, 96]], ['sequencer', [36, 60, 84]]]) for (const note of notes) {
    const { data: x, loop } = sound(id, note), [a, b] = loop.map(v => Math.round(v * RATE)), text = `${id} ${note}`; let step = 0; for (let i = 1; i < x.length; i++) { if (!(Math.abs(x[i]) < 1)) assert.fail(`${text}: ${x[i]}`); step = Math.max(step, Math.abs(x[i] - x[i - 1])); }
    assert.ok(Math.abs(loudness(x, RATE, 0, x.length, true) + 20) < 1.5, text); assert.ok(Math.abs(x[a] - x[b - 1]) <= step, text); if (id !== 'sequencer') { const y = id === 'cs-80' ? swelling({ hz: hz(note), rate: RATE, apart: 0 }).data : x, c = Math.abs(off(y, hz(note), a, b)); assert.ok(c <= 4 || hz(note) * (2 ** (c / 1200) - 1) < .3, `${text}: ${c} cents`); } // the two voices of the synthesizer are apart on purpose, so the test puts them together. A low note may be .3 Hz off: the pulse changes its width, and that spreads the tone a little
  }
});

test('sequencer: each step has the pitch of its knob, and a knob at zero is a rest', () => {
  const { pitch, loud, step } = items.sequencer.with, { data } = sound('sequencer', 60), n = Math.round(step * RATE);
  pitch.forEach((s, k) => { const from = k * n, to = from + n; if (!loud[k]) return assert.ok(data.slice(from, to).every(v => v === 0)); const f = hz(60 + s); assert.ok(power(data, f, from, to) > 3 * power(data, f * 2 ** (1 / 1.7), from, to), `step ${k + 1}`); });
});

test('organ: the drawbar of 16 feet sounds one octave below the key, and the flute alone is softer in tone than the reed alone', () => {
  const share = o => { const { data: x } = divided({ hz: 262, rate: RATE, ranks: [[0, 1]], vibrato: [6.5, 0], ...o }); return power(x, 262 * 5, 0, x.length) / power(x, 262, 0, x.length); }, low = divided({ hz: 262, rate: RATE, ranks: [[-12, 1]], vibrato: [6.5, 0] }).data;
  assert.ok(power(low, 131, 0, low.length) > 50 * power(low, 262, 0, low.length)); assert.ok(share({ flute: 0, reed: 1 }) > 4 * share({ flute: 1, reed: 0 }));
});

test('tape: the echoes come when the heads read them, get softer, and never run away', () => {
  const { dry, wet, half } = echoes({ hz: hz(52), note: 52, rate: RATE }), peak = (x, rate, a, b) => x.subarray(Math.round(a * rate), Math.round(b * rate)).reduce((m, v) => Math.max(m, Math.abs(v)), 0), [first] = items['tape-echo'].with.heads;
  assert.ok(peak(wet, half, 0, first - .01) < 1e-3); assert.ok(peak(wet, half, first, first + .05) > .2 * peak(dry, RATE, 0, .05)); assert.ok(peak(wet, half, 2.5, 2.9) < .1 * peak(wet, half, first, first + .4)); assert.ok(Math.abs(last(wet)) < 1e-3 && Math.abs(last(dry)) < 1e-3);
});

test('a note is ready in less than 30 ms on average', () => {
  // On a busy computer all takes longer. A fixed piece of arithmetic between the notes, 2 ms on a free core of a laptop of 2024, tells how much.
  const best = f => { let b = 1e9; for (let i = 0; i < 4; i++) { const t = performance.now(); f(); b = Math.min(b, performance.now() - t); } return b; }, fixed = () => { let v = 0; for (let i = 0; i < 1e6; i++) v = v * .999 + i * 1e-9; return v; };
  let sum = 0, other = 0, n = 0; for (const f of [() => echoes({ hz: 220, note: 57, rate: RATE }), ...['combo-organ', 'sequencer', 'cs-80', 'tape-recorder'].map(id => () => sound(id, 60))]) { sum += best(f); other += best(fixed); n++; } const busy = Math.max(1, other / n / 2); assert.ok(sum / n / busy < 30, `${(sum / n).toFixed(1)} ms on a computer that is ${busy.toFixed(1)} times slower than a free one`);
});

test('nothing sounds after the end', () => {
  const sources_ = [], param = () => ({ value: 0, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {} }), node = more => ({ connect: n => n, ...more }), c = { sampleRate: RATE, currentTime: 0, createGain: () => node({ gain: param() }), createStereoPanner: () => node({ pan: param() }), createBuffer: () => ({ copyToChannel() {} }), createBufferSource: () => { const s = node({ playbackRate: param(), connect: n => { if (n.connect) sources_.push(s); /* else it is a fade, see gate.js */ return n; }, start: t => { s.from = t; }, stop: t => { s.to = t; } }); return s; } };
  for (const [id, s] of Object.entries(items)) { sources_.length = 0; const left = moreElectronic[s.recipe](c, node(), { note: 60, hz: hz(60), at: 1, force: .8, ...s.with })(2); assert.ok(sources_.length, id); for (const v of sources_) { assert.equal(v.from, 1, id); assert.ok(v.to > 2 && v.to <= 2 + left + .35, `${id}: ${v.to}`); } }
});
