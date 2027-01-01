// node --test src/sound/answer.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { hz, midi } from '../core/music.js'; import { Answer, stringsOf } from './answer.js'; import { BLOCK } from './tape.js';
const RATE = 48000, MOST = -12, near = (a, b, d, what = '') => assert.ok(Math.abs(a - b) <= d, `${what} ${a} is not ${b}`), db = v => 20 * Math.log10(v), top = a => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0), rms = (a, from = 0, to = a.length) => Math.sqrt(a.subarray(from, to).reduce((s, v) => s + v * v, 0) / (to - from));
const json = f => JSON.parse(fs.readFileSync(new URL(`../../data/${f}.json`, import.meta.url), 'utf8')), about = new Map(['sounds', 'sounds-world'].flatMap(f => Object.entries(json(f).items))), of = (list, rate = RATE) => stringsOf([...list.map((e, i) => ({ at: i, dur: 1, voice: 0, ...e })), { id: 'triangle', at: 0 } /* somebody that the strings can hear */], about, rate);
const scale = (id, more) => [60, 62, 64, 65, 67, 69, 71].map(note => ({ id, note, ...more })), free = (made, ...notes) => [{ id: 'x', made, pan: 0, far: 5 / 12, strings: notes.map(note => ({ note, free: true, turns: [] })) }];
/** What the strings add to a sound in the middle: only them, as the room gets them, and as loud as on one side when far is 5/12. */
const ring = (banks, sound, sec, rate = RATE) => { const a = new Answer(rate, banks), n = Math.ceil(sec * rate / BLOCK) * BLOCK, out = new Float32Array(n), l = new Float32Array(BLOCK), r = new Float32Array(BLOCK); for (let i = 0; i < n; i += BLOCK) { for (let j = 0; j < BLOCK; j++) l[j] = r[j] = sound(i + j); a.hear(l, r); a.play(l, r, out.subarray(i, i + BLOCK)); } return out; };
const tone = (f, end = Infinity, rate = RATE) => i => (i < end * rate ? Math.sin(2 * Math.PI * f * i / rate) : 0), beside = a => db(rms(a, a.length - RATE / 2) * Math.SQRT2), noise = () => { let a = 1; return () => (a = (a * 16807) % 2147483647) / 1073741823.5 - 1; };
/** The strength and the phase of one frequency in a part of a sound. */
const part = (a, f, from, n, rate) => { let x = 0, y = 0; for (let i = 0; i < n; i++) { const w = 1 - Math.cos(2 * Math.PI * i / n), p = 2 * Math.PI * f * (from + i) / rate; x += w * a[from + i] * Math.cos(p); y -= w * a[from + i] * Math.sin(p); } return [Math.hypot(x, y) / n, Math.atan2(y, x)]; };

test('a string answers to a tone at its pitch and at its partials, and not to the note beside it', () => {
  const to = f => beside(ring(free('wire', 57), tone(f), 7)), f = hz(57); near(to(f), MOST, .3); for (const k of [2, 3]) { const v = to(k * f); assert.ok(v > MOST - 6 && v < MOST, `partial ${k}: ${v}`); } for (const n of [56, 58]) assert.ok(to(hz(n)) < MOST - 34, `note ${n}`);
  near(beside(ring(free('wire', 64), tone(3 * hz(45)), 7)), MOST - 7, 2); // the third partial of an A finds the string of an E, 2 cents beside it
});
test('when the tone stops the string rings on at its own pitch, as long as the wire or the gut lets it', () => {
  for (const rate of [44100, 48000]) for (const [made, note, a, b, k = 1] of [['gut', 24, .16, .62], ['gut', 62, .16, .62], ['nylon', 55, .13, .3], ['wire', 74, .13, .14], ['steel', 92, .13, .2], ['steel', 108, .13, .2], ['gut', 24, .16, .62, 4], ['gut', 48, .16, .62, 8], ['wire', 45, .13, .14, 8]]) {
    const f = k * hz(note), long = 1 / (a + b * f / 1000), x = ring(free(made, note), tone(f, 1, rate), 1.1 + long * .8, rate), n = Math.round(Math.min(.3, long / 5) * rate), p = Math.round(1.05 * rate), gap = Math.round(.4 * long * rate), [s, u] = part(x, f, p, n, rate), [t, v] = part(x, f, p + gap, n, rate);
    near(60 * gap / rate / db(s / t), long, (k > 1 ? .15 : .02) * long, `${made} ${note}, partial ${k}`); const turn = (v - u) / 2 / Math.PI; near(1200 * Math.log2(1 + (turn - Math.round(turn)) * rate / gap / f), 0, .3, `${made} ${note}, partial ${k}: cents`);
  }
});
test('all strings of an instrument together are never louder than that, and its best note is', () => {
  const N = 4 * RATE; for (const id of ['harp', 'triple-harp', 'classical-guitar', 'theorbo', 'viola-d-amore', 'grand-piano']) {
    const banks = of(id === 'grand-piano' ? Array.from({ length: 30 }, (_, i) => ({ id, note: 45 + i, at: 0, dur: 99 })) : scale(id)); banks[0].far = 5 / 12; for (const s of banks[0].strings) Object.assign(s, { free: true, turns: [] }); const x = ring(banks, i => (i ? 0 : 1), 4), l = []; assert.equal(banks.length, 1);
    for (let note = 24; note <= 108; note++) { const w = 2 * Math.PI * hz(note) / RATE, c = Math.cos(w), s = Math.sin(w); let p = 1, q = 0, re = 0, im = 0; for (let i = 0; i < N; i++) { re += x[i] * p; im += x[i] * q; const t = p * c - q * s; q = p * s + q * c; p = t; } l.push(db(Math.hypot(re, im))); } assert.ok(Math.max(...l) < MOST + .3 && Math.max(...l) > MOST - .5, `${id}: ${Math.max(...l)}`);
  }
});
test('nothing can build up: each string loses a part of its sound in each swing, at every rate', () => {
  for (const rate of [22050, 44100, 48000, 96000, 192000]) for (const made of ['gut', 'nylon', 'wire', 'steel']) for (const s of new Answer(rate, free(made, ...Array.from({ length: 88 }, (_, i) => 21 + i))).banks[0].strings) { assert.ok(s.k >= 0 && s.k < 1 && s.g / (1 - s.k) < 1, `${made}, ${s.period} samples at ${rate}`); assert.ok(Math.abs(s.c) < 1 && s.n > 0); }
  const banks = of([...scale('harp'), ...scale('sitar'), ...scale('grand-piano')]), roll = noise(), x = ring(banks, i => (i < 3 * RATE ? roll() : 0), 9), on = t => rms(x, t * RATE, (t + 1) * RATE); assert.ok(top(x) < .8); for (let t = 3; t < 8; t++) assert.ok(on(t + 1) < .7 * on(t)); assert.ok(on(8) < .01 * on(2));
  assert.ok(top(ring(banks, () => 1, 3)) < 1.5); assert.ok(top(ring(banks, () => 0, 2)) < 1e-15);
});
test('the strings hear the players and not each other, twice as loud is twice as loud, and each time is the same', () => {
  const a = of(scale('harp')), b = of(scale('sitar')), play = (banks, g = 1) => { const roll = noise(); return ring(structuredClone(banks), () => g * roll(), 1); }, x = play(a), y = play(b), both = play([...a, ...b]), loud = play(a, 2); assert.deepEqual(play(a), x);
  let off = 0; for (let i = 0; i < x.length; i++) off = Math.max(off, Math.abs(both[i] - x[i] - y[i]), Math.abs(loud[i] - 2 * x[i])); assert.ok(off < 1e-6, off);
});
test('a finger stops a string without a click, and it can answer again', () => {
  const banks = of([{ id: 'classical-guitar', note: 52, at: 3, dur: 1 }, { id: 'classical-guitar', note: 50, at: 5 }]); banks[0].far = 5 / 12; const x = ring(banks, tone(hz(50)), 9), at = (a, b) => rms(x, a * RATE, b * RATE), bend = (a, b) => { let m = 0; for (let i = a * RATE; i < b * RATE; i++) m = Math.max(m, Math.abs(x[i] - 2 * x[i - 1] + x[i - 2])); return m; };
  assert.ok(at(2, 2.9) > .02); assert.ok(at(3.1, 4) < .02 * at(2, 2.9)); assert.ok(at(5.5, 6) > .5 * at(2, 2.9), 'the open string is not stopped'); assert.ok(bend(2.9, 4.2) < 2.5 * bend(2, 2.9));
});
test('a piece without free strings needs nothing, a harp alone, a harp and a sitar, and an orchestra neither', () => { for (const l of [scale('harp'), [...scale('harp'), ...scale('sitar')]]) assert.equal(stringsOf(l.map(e => ({ at: 0, dur: 1, ...e })), about, RATE), null); assert.equal(of([...scale('flute'), ...scale('violin'), ...scale('snare-drum'), ...scale('lute-player'), ...scale('pipe-organ')]), null); assert.equal(of([]), null); assert.ok(of([...scale('harp'), ...scale('flute')])); const all = ['harp', 'flute', 'oboe', 'clarinet', 'violin', 'cello', 'trumpet', 'viola', 'bassoon', 'french-horn', 'trombone']; assert.ok(of(all.flatMap(id => scale(id)))); assert.equal(of([...all, 'tuba'].flatMap(id => scale(id))), null); });
test('a harp has the scale of the piece, a guitar what no finger stops, and a piano what no damper stops', () => {
  const notes = b => b[0].strings.map(s => s.note), harp = notes(of([...[62, 64, 66, 67, 69, 71, 73].map(note => ({ id: 'harp', note })), { id: 'flute', note: 65, dur: .5 }])); assert.equal(harp.length, 47); assert.ok(harp.includes(66) && harp.includes(73) && !harp.includes(65) && !harp.includes(72));
  const guitar = of([{ id: 'classical-guitar', note: 52, at: 1, dur: 1 }, { id: 'classical-guitar', note: 53, at: 2, dur: 1 }, { id: 'classical-guitar', note: 55, at: 2, dur: 1 }, { id: 'classical-guitar', note: 61, at: 5, dur: .5 }, { id: 'classical-guitar', note: 38, at: 9 }])[0].strings; assert.deepEqual(guitar.map(s => [s.note, ...s.turns.map(t => t / RATE)]), [[40], [45], [50, 1, 3], [55], [59, 5, 5.5], [64]]); assert.ok(guitar.every(s => s.free));
  const keys = [{ id: 'grand-piano', note: 60, at: 1, dur: 2 }, { id: 'grand-piano', note: 100, at: 1, dur: 2 }], [piano] = of(keys); assert.deepEqual(notes([piano]), [...Array.from({ length: 17 }, (_, i) => 92 + i), 60]); assert.deepEqual(piano.strings.at(-1), { note: 60, free: false, turns: [RATE, 3 * RATE] }); assert.ok(piano.strings.slice(0, -1).every(s => s.free && !s.turns.length)); assert.deepEqual(notes(of([{ id: 'fortepiano', note: 60 }])), [60]);
  assert.deepEqual(notes(of([{ id: 'lute', note: 60 }])), about.get('lute').with.open); assert.equal(of([{ id: 'lute', note: 60 }])[0].made, 'gut');
});
test('all free strings are inside the range of their instrument', () => {
  let n = 0; for (const f of fs.readdirSync(new URL('../../data/instruments/', import.meta.url))) for (const { id, range } of json(`instruments/${f.slice(0, -5)}`).items) { const b = about.has(id) && of([...scale(id), ...scale(id, { dur: 9 }), { id, note: 61 }]); if (!b || !range) continue; n++; for (const { note } of b[0].strings) assert.ok(note >= midi(range.low) - 1 && note <= midi(range.high), `${id}: ${note}`); } assert.ok(n > 25, n);
});
test('the strings sound from the place of their instrument', () => { const l = new Float32Array(BLOCK).fill(.1), r = new Float32Array(BLOCK).fill(.1), a = new Answer(RATE, of([{ id: 'harp', note: 60, place: { pan: -.6, far: 0 } }])); for (let i = 0; i < 40; i++) { l.fill(0); r.fill(0); if (!i) l[0] = r[0] = 1; a.hear(l, r); a.play(l, r, new Float32Array(BLOCK)); } assert.ok(rms(l) > 1.5 * rms(r) && rms(r) > 0); });
