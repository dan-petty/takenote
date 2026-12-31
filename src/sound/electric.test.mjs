import test from 'node:test';
import assert from 'node:assert/strict';
import { GM, PATCHES, coarse, contacts, dice, dust, electric, falling, fm, fretted, ladder, paula, scratch, speech, string, stroke, tine, toneStack, tuned, wheel } from './electric.js';

const RATE = 48000, close = (a, b, by, text = '') => assert.ok(Math.abs(a - b) <= by, `${text} ${a} is not within ${by} of ${b}`), hz = n => 440 * 2 ** ((n - 69) / 12), cents = (a, b) => 1200 * Math.log2(a / b), sane = (x, most = 1.05) => { let top = 0; for (const v of x) { assert.ok(Number.isFinite(v)); top = Math.max(top, Math.abs(v)); } assert.ok(top <= most && top > .05, `the peak is ${top}`); };
/** How strong one frequency is in a part of the sound. */
const power = (x, f, from = 0, to = x.length) => { let a = 0, b = 0; const w = 2 * Math.PI * f / RATE; for (let i = from; i < to; i++) { const v = x[i] * (.5 - .5 * Math.cos(2 * Math.PI * (i - from) / (to - from))); a += v * Math.cos(w * i); b += v * Math.sin(w * i); } return Math.hypot(a, b) / (to - from); };
/** The distance of partial k from its place, in cents. */
const off = (x, f, k = 1, from = .1, to = 1.1) => { let best = [0, -1]; const look = (a, b, by) => { for (let c = a; c <= b; c += by) { const p = power(x, k * f * 2 ** (c / 1200), Math.round(from * RATE), Math.round(to * RATE)); if (p > best[1]) best = [c, p]; } }; look(-60, 60, 10); look(best[0] - 8, best[0] + 8, 2); return best[0]; };

test('Hammond: the gears give an exact A and every other wheel is less than 2 cents off', () => {
  assert.equal(wheel(46), 440); close(wheel(85), 4189.09, .01); close(wheel(91), 5924.57, .01);
  for (let w = 1; w <= 84; w++) close(cents(wheel(w), hz(w + 23)), 0, .71, `wheel ${w}`);
  for (let w = 85; w <= 91; w++) close(cents(wheel(w), hz(w + 23)), 0, 2, `wheel ${w}`);
});
test('Hammond: a key reaches nine wheels, and an octave is repeated where the wheels end', () => {
  assert.deepEqual(contacts(69), [34, 53, 46, 58, 65, 70, 74, 77, 82]); assert.deepEqual(contacts(36).slice(0, 3), [13, 20, 13]);
  for (let n = 36; n <= 96; n++) for (const w of contacts(n)) assert.ok(w >= 13 && w <= 91);
});
test('a ladder as two filters has the response of its polynomial for each setting', () => {
  for (const [kind, a, b, c] of [['moog', 4, 6, 4], ['tb303', 6.727, 14.142, 9.514], ['vcs3', 8.335, 20.207, 13.677]]) for (let peak = 0; peak <= .981; peak += .07) {
    const w2 = c / a, e = 1 + peak * (b * w2 - w2 * w2 - 1), two = ladder(kind, peak);
    for (const w of [.1, .5, 1, 2, 6]) { const s = w * Math.sqrt(w2), true_ = e / Math.hypot(s ** 4 - b * s * s + e, c * s - a * s ** 3), ours = two.reduce((g, f) => g / Math.hypot(1 - (w / f.w) ** 2, w / f.w / f.q), 1); close(20 * Math.log10(ours / true_), 0, .01, `${kind} ${peak} ${w}`); }
  }
  assert.ok(ladder('moog', .98)[1].q > 50); close(ladder('moog', .98)[1].w, 1, .01); // almost a whistle, at the pitch of the filter
});
test('the tone knobs follow the parts of the Bassman', () => {
  // The same circuit, solved node by node: A and B are the ends of the treble knob, W its middle, C lies behind the resistor of 56k, D is the middle of the third knob and E its top.
  const solve = (w, t, m, l) => {
    const names = 'ABCDEW', Y = names.split('').map(() => names.split('').map(() => [0, 0])), I = names.split('').map(() => [0, 0]), add = (a, b, g) => { const i = names.indexOf(a), j = names.indexOf(b); for (const p of [i, j]) if (p >= 0) { Y[p][p][0] += g[0]; Y[p][p][1] += g[1]; } if (i >= 0 && j >= 0) for (const [p, q] of [[i, j], [j, i]]) { Y[p][q][0] -= g[0]; Y[p][q][1] -= g[1]; } if (b === 'in') { I[i][0] += g[0]; I[i][1] += g[1]; } }, R = r => [1 / r, 0], C = c => [0, w * c];
    add('A', 'in', C(.25e-9)); add('C', 'in', R(56e3)); add('A', 'W', R((1 - t) * 250e3)); add('W', 'B', R(t * 250e3)); add('C', 'B', C(20e-9)); add('C', 'D', C(20e-9)); add('B', 'E', R(l * 1e6)); add('E', 'D', R((1 - m) * 25e3)); add('D', 'ground', R(m * 25e3));
    const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], inv = a => { const d = a[0] ** 2 + a[1] ** 2; return [a[0] / d, -a[1] / d]; };
    for (let k = 0; k < 6; k++) { const v = inv(Y[k][k]); for (let r = 0; r < 6; r++) if (r !== k) { const f = mul(Y[r][k], v); for (let q = 0; q < 6; q++) { const p = mul(f, Y[k][q]); Y[r][q] = [Y[r][q][0] - p[0], Y[r][q][1] - p[1]]; } const p = mul(f, I[k]); I[r] = [I[r][0] - p[0], I[r][1] - p[1]]; } }
    return Math.hypot(...mul(I[5], inv(Y[5][5])));
  };
  for (const [treble, middle, bass] of [[.7, .5, .3], [.2, .8, .9], [.9, .1, .1]]) { const { b, a } = toneStack({ treble, middle, bass }, 384000); for (const f of [60, 200, 700, 2500, 6000]) { const z = v => Math.hypot(v.reduce((s, x, i) => s + x * Math.cos(2 * Math.PI * f / 384000 * i), 0), v.reduce((s, x, i) => s + x * Math.sin(2 * Math.PI * f / 384000 * i), 0)); close(20 * Math.log10(z(b) / z(a) / solve(2 * Math.PI * f, treble, middle, bass)), 0, .1, `${treble} ${middle} ${bass} at ${f} Hz`); } }
});
test('strings are in tune, die away, and are silent where the pickup has a still point', () => {
  for (const n of [28, 40, 52, 64, 76, 88]) { const { data } = string({ hz: hz(n), rate: RATE, seconds: 2, stiff: .1 }); sane(data, 1.3); close(off(data, hz(n), n < 40 ? 2 : 1), 0, 3, `note ${n}`); assert.ok(Math.abs(data.at(-1)) < 1e-3); }
  const x = string({ hz: 110, rate: RATE, seconds: 1.5, pickups: [.25], pluck: .11, stiff: 0 }).data; assert.ok(power(x, 440) < .02 * power(x, 330)); // a pickup at a quarter of the string cannot hear partial 4
  assert.ok(power(x, 3300, 0, RATE / 2) > 4 * power(x, 3300, RATE, 1.5 * RATE)); // high partials die first
});
test('a player finds a note at the lowest fret', () => { const open = [40, 45, 50, 55, 59, 64]; assert.deepEqual(fretted(40, open, .648), { from: 40, fret: 0, length: .648 }); assert.equal(fretted(52, open, .648).fret, 2); close(fretted(76, open, .648).length, .324, 1e-9); });
test('a tine is in tune, and a harder blow gives more overtones', () => {
  const soft = tine({ hz: 220, rate: RATE, seconds: 1.5, force: .2 }).data, hard = tine({ hz: 220, rate: RATE, seconds: 1.5, force: 1 }).data; sane(hard, 2); close(off(hard, 220), 0, 1); assert.ok(power(hard, 660) / power(hard, 220) > 3 * power(soft, 660) / power(soft, 220));
});
test('FM patches are in tune and finite', () => {
  for (const name of Object.keys(PATCHES)) for (const n of [36, 60, 84]) { const { data } = fm({ hz: hz(n), rate: RATE, seconds: 1.3, ...PATCHES[name](.8, 1) }); sane(data); close(off(data, hz(n)), 0, 4, `${name} ${n}`); }
  const plain = fm({ hz: 200, rate: RATE, seconds: 1, ops: [{ ratio: 1, size: 1, fall: 9, by: [1], heard: 1 }, { ratio: 2, size: 1, fall: 9, end: 0 }] }).data; close(power(plain, 600, 4800, 24000) / power(plain, 200, 4800, 24000), .4401 / (.7652 + .4401) * 1, .25); // the Bessel functions say how strong the side tones are
});
test('drums: each number of General MIDI has a sound with a clean end', () => {
  for (const [note, [name, high]] of Object.entries(GM)) { const x = stroke([name, high], { rate: 28000 }); sane(x, 1); assert.ok(Math.abs(x.at(-1)) < 1e-3, `${note} ${name}`); }
  assert.deepEqual(stroke(['snare']), stroke(['snare']));
});
test('few bits: 8 bits with a bent scale keep soft sounds', () => { const steps = new Set(coarse(Float32Array.from({ length: 9999 }, (_, i) => i / 5000 - 1), 6)); assert.ok(steps.size <= 64); const soft = coarse(Float32Array.of(.004, 1, -1), 8, 255); close(soft[0], .004, 3e-4); close(soft[1], 1, 1e-6); assert.equal(coarse(Float32Array.of(.003), 8)[0], 0); });
test('few bits: a sound that an amplifier lets fall gets smaller steps with it, and dies away to the end', () => {
  const dies = 1000, x = Float32Array.from({ length: 7000 }, (_, i) => Math.exp(-i / dies) * Math.sin(i * .3)), old = coarse(x, 6), now = falling(x, dies, 6), top = (y, a) => y.slice(a, a + 100).reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  assert.equal(top(old, 5000), 0, 'steps of one size: silent too early'); for (const a of [0, 2000, 5000, 6900]) close(top(now, a) / Math.exp(-a / dies), 1, .06, `at ${a}`); const steps = new Set(Array.from(now, (v, i) => (v * Math.exp(i / dies)).toFixed(4))); assert.ok(steps.size <= 64, `${steps.size} steps`);
});
test('Amiga: the divided clock is a little off, but less than 5 cents', () => { for (let n = 36; n <= 84; n++) { const p = paula(hz(n)); close(cents(p.hz, hz(n)), 0, 5, `note ${n}`); assert.ok(p.period >= 113); } });
test('Auto-Tune: only whole semitones, and it ends on the note', () => { const t = tuned(); assert.ok(t.every(([, s]) => Number.isInteger(s))); assert.ok(t.length > 4); assert.equal(t.at(-1)[1], 0); assert.ok(t.at(-1)[0] < .6); });
test('voice, records and noise are finite and the same each time', () => { sane(speech(16000), 1); sane(dust(RATE, 1), 2); for (const move of ['push', 'pull', 'baby', 'transform', 'stop']) { const x = scratch({ rate: RATE, move, seconds: 1 }); sane(x, 3); } const a = dice(4), b = dice(4); for (let i = 0; i < 99; i++) { const v = a(); assert.equal(v, b()); assert.ok(v >= -1 && v <= 1); } });
test('each voice of the list has a recipe', async () => { const { readFileSync } = await import('node:fs'), { items, sources } = JSON.parse(readFileSync(new URL('../../tools/sound/electric.json', import.meta.url))); for (const [id, s] of Object.entries(items)) { assert.ok(electric[s.recipe], id); assert.ok(s.what && s.basis, id); assert.ok(!s.source || sources[s.source], id); const l = s.with?.level; if (Array.isArray(l)) assert.deepEqual(l, [...l].sort((a, b) => a[0] - b[0]), `${id}: the levels must go up by note`); } });

/** A stand-in for the audio context of a browser that knows only what is joined to what, and when each source starts. */
const wires = () => {
  const all = [], param = () => { const p = { value: 0, ins: [] }; for (const k of ['setTargetAtTime', 'setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setValueCurveAtTime', 'cancelScheduledValues']) p[k] = () => p; return p; };
  const make = kind => () => { const n = { kind, ins: [], to: [], connect(t) { n.to.push(t); t.ins.push(n); return t; }, disconnect() {}, start(t = 0) { n.from = t; }, stop() {}, setPeriodicWave() {} }; for (const k of ['gain', 'frequency', 'detune', 'Q', 'offset', 'delayTime', 'pan', 'playbackRate']) n[k] = param(); all.push(n); return n; };
  return { all, sampleRate: RATE, currentTime: 0, destination: make('end')(), createPeriodicWave: () => ({}), createBuffer: (_, n, rate) => { const x = new Float32Array(n); return { length: n, duration: n / rate, copyToChannel: d => x.set(d), getChannelData: () => x }; }, ...Object.fromEntries(['BiquadFilter', 'BufferSource', 'ChannelMerger', 'ChannelSplitter', 'ConstantSource', 'Convolver', 'Delay', 'DynamicsCompressor', 'Gain', 'IIRFilter', 'Oscillator', 'StereoPanner', 'WaveShaper'].map(k => [`create${k}`, make(k)])) };
};
test('an envelope behind a shaper waits for the samples that Chromium holds back', async () => {
  const { readFileSync } = await import('node:fs'), { items } = JSON.parse(readFileSync(new URL('../../tools/sound/electric.json', import.meta.url))), bad = []; let seen = 0; const walk = (n, next, f, been = new Set()) => { if (been.has(n)) return; been.add(n); f(n); for (const m of next(n)) walk(m, next, f, been); };
  for (const [id, { recipe, with: w }] of Object.entries(items)) for (const note of [40, 60]) {
    const c = wires(), out = c.createGain(); out.connect(c.destination); electric[recipe](c, out, { note, hz: hz(note), at: 1, force: .8, ...w }); for (const s of c.all) if (s.kind === 'WaveShaper' && s.oversample !== 'none') walk(s, n => n.to ?? [], g => {
      for (const p of [...g.gain.ins, ...g.detune.ins]) walk(p, n => [...n.ins, ...n.gain.ins], q => { const x = q.kind === 'BufferSource' && q.loop && q.buffer.getChannelData(0); if (!x || x[0] !== 0 || x.at(-1) !== 1) return; seen++; const late = { '2x': 128, '4x': 192 }[s.oversample] / RATE; if (q.from < 1 + late - 1e-9) bad.push(`${id} ${note}: ${((q.from - 1) * RATE).toFixed()} samples after a shaper with ${s.oversample}`); });
    });
  }
  assert.deepEqual([...new Set(bad)], []); assert.ok(seen > 10, `${seen} envelopes`);
});
