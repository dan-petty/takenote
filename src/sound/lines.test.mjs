// node --test src/sound/lines.test.mjs   The line of a note: where its pitch goes, its vibrato and its breath, from the list to the samples.
import test from 'node:test'; import assert from 'node:assert/strict';
import { sorted } from './ahead.js'; import { Alive, alive, contour } from './alive.js'; import { mixer } from './mixer.js'; import { curved } from './shape.js'; import { padded } from './sinc.js'; import { dice } from './tone.js';
const R = 48000, near = (a, b, d, what = '') => assert.ok(Math.abs(a - b) <= d, `${what} ${a} is not ${b}`), db = v => 20 * Math.log10(v + 1e-12), rms = a => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length), lin = d => 10 ** (d / 20);
const sine = (hz, secs = 3) => Float32Array.from({ length: secs * R }, (_, i) => .5 * Math.sin(2 * Math.PI * hz * i / R)), still = () => ({ cents: 0, bright: 0, gain: 1 }), sound = (x, loop = [R, 2 * R]) => ({ data: padded(x, loop), loop });
/** A voice with harmonics, whose pitch goes as cents(t) says. */
const voice = (hz, cents, secs = 2) => { let p = 0; return Float32Array.from({ length: secs * R }, (_, i) => { p += hz * 2 ** (cents(i / R) / 1200) / R; let s = 0; for (let h = 1; h < 9 && h * hz < 9000; h++) s += Math.sin(2 * Math.PI * h * p + h * h) * [0, .5, 1, .5][h] || Math.sin(2 * Math.PI * h * p) * .12; return .15 * s; }); };
const play = (s, secs, o = {}, place = 0) => { const a = new Alive(s, 1, R, { roll: dice(5), curve: still, ...o }), out = new Float32Array(Math.round(secs * R / 256) * 256), one = new Float32Array(256); for (let i = 0; i < out.length; i += 256) { a.read(one, 0, 256, place); out.set(one, i); } return out; };
/** The cents beside hz at each rising zero of a wave without harmonics: [[second, cents], ...]. */
const pitch = (x, hz) => { const ups = []; for (let i = 1; i < x.length; i++) if (x[i - 1] < 0 && x[i] >= 0) ups.push(i - x[i] / (x[i] - x[i - 1])); return ups.slice(1).map((t, k) => [(t + ups[k]) / 2 / R, 1200 * Math.log2(R / (t - ups[k]) / hz)]); };
/** What is left of a sound above a frequency, in dB. */
const above = (x, hz) => { let s = [...x]; for (let k = 0; k < 8; k++) { const c = Math.exp(-2 * Math.PI * hz / R); let p = s[0], y = 0; s = s.map(v => { y = c * (y + v - p); p = v; return y; }); } return db(rms(s.slice(4800))); };

test('a smooth line goes through each point, turns only there, and stays where it is outside', () => {
  const points = [[0, 0], [.1, -200], [.2, -200], [.5, 0], [.6, 30]], f = curved(points); for (const [x, y] of points) near(f(x), y, 1e-9); near(f(-1), 0, 0); near(f(9), 30, 0); near(f(.15), -200, 1e-9); near(f(.05), -100, 1e-9);
  for (let x = 0, last = 0; x <= .1; x += .002) { assert.ok(f(x) <= last + 1e-9); last = f(x); } for (let x = .2, last = -200; x <= .6; x += .002) { assert.ok(f(x) >= last - 1e-9); last = f(x); }
});
test('the pitch follows its line within 3 cents, also over the end of the loop, and nothing else comes with it', () => {
  const path = [[.5, 0], [.65, -200], [1, -200], [1.15, 0], [1.9, 0], [2, 300]], f = curved(path), x = play(sound(sine(440)), 2.4, { path }); let worst = 0; for (const [t, c] of pitch(x, 440)) worst = Math.max(worst, Math.abs(c - f(t))); assert.ok(worst < 3, `${worst} cents`);
  const y = play(sound(sine(1000)), 2.4, { path }); assert.ok(above(y, 4000) < -75, `${above(y, 4000)} dB`);
});
test('a high tone that is bent up does not fold back', () => { const x = play(sound(sine(20000)), 1, { path: [[0, 0], [.1, 900]] }); assert.ok(rms(x.slice(R / 2)) < lin(-40), `${db(rms(x.slice(R / 2)))} dB`); });
test('the movement that lies in a recording is found, and held still', () => {
  for (const hz of [99, 220, 522.5]) /* whole waves in the loop */ {
    const s = sound(voice(hz, t => 60 * Math.sin(2 * Math.PI * 5.5 * t)), [.4 * R, (.4 + 4 / 5.5) * R]), c = contour(s.data, s.loop, hz, R); near(c.size, 60, 4, hz); const x = padded(play(s, 1.6, { own: c }, 2000)), left = contour(x, [.2 * R, 1.4 * R], hz, R); assert.ok(!left || left.size < 11, `${hz}: ${left?.size}`);
  }
  const s = sound(voice(220, () => 0)); assert.equal(contour(s.data, s.loop, 220, R), null);
});
test('a note with a vibrato has only that one, and its breath makes it softer and darker', () => {
  const s = sound(voice(440, t => 60 * Math.sin(2 * Math.PI * 5.5 * t)), [.4 * R, (.4 + 4 / 5.5) * R]), n = { id: 'tenor', note: 69, held: true, dur: 1.5, force: .6, enter: 0, swell: 0, slide: null }, take = more => { const a = alive({ ...n, ...more }, s, 1, R, dice(3), 0, 440), out = new Float32Array(256 * 280), one = new Float32Array(256); for (let i = 0; i < out.length; i += 256) { a.read(one, 0, 256, 2000); out.set(one, i); } return out; }, size = x => contour(padded(x), [.2 * R, 1.4 * R], 440, R)?.size ?? 0;
  assert.ok(size(take({})) > 50); assert.ok(size(take({ vibrato: [] })) < 15); near(size(take({ vibrato: Array.from({ length: 20 }, (_, k) => [k * .09, k % 2 ? 30 : -30]) })), 30, 6);
  const loud = take({ vibrato: [], breath: [[0, 0]] }), soft = take({ vibrato: [], breath: [[0, -6]] }); near(db(rms(soft)) - db(rms(loud)), -6, .8); assert.ok(above(soft, 2500) - above(loud, 2500) < -8);
  assert.equal(alive({ ...n, dur: .4 }, s, 1, R, dice(3)), null); assert.ok(alive({ ...n, dur: .4, path: [[0, 0]] }, s, 1, R, dice(3)));
});
test('a copy goes on with its line, sample by sample', () => { const s = sound(voice(220, t => 60 * Math.sin(2 * Math.PI * 5.5 * t))), a = new Alive(s, 1, R, { roll: dice(5), curve: Object.assign(still, { copy: () => still }), path: [[0, -100], [.2, 0]], vibrato: [[.1, 0], [.2, 40], [.3, -40], [.4, 40]], own: contour(s.data, s.loop, 220, R) }), one = new Float32Array(256), two = new Float32Array(256); for (let i = 0; i < 30; i++) a.read(one, 0, 256, 500); const b = a.copy(); for (let i = 0; i < 80; i++) { a.read(one, 0, 256); b.read(two, 0, 256); assert.deepEqual(one, two); } });

/** A tenor with one recording of C4. */
const files = { 60: 'tenor/60' }; files.list = [{ note: 60, cents: 0, loop: [.5, 1.5], buffer: { getChannelData: () => sine(261.6256, 2) } }]; const about = new Map([['tenor', { files, gain: 1, release: .2 }]]), sung = list => sorted(list.map((e, i) => ({ id: 'tenor', force: .7, voice: 0, dur: 1, at: i, ...e })), about, R).notes;
test('a glide: both notes follow one line, and they cross in its middle', () => {
  const [a, b] = sung([{ note: 60 }, { note: 64, glide: [-.1, .08], cross: .05 }]); near(a.end, .975 * R, 1); near(b.at, .975 * R, 1); near(a.fall, .05 * R, 1); near(b.lead, .025, 1e-4); assert.ok(a.bound); const one = curved(a.path), two = curved(b.path); near(one(.5), 0, 0); for (let t = -.1; t < .09; t += .01) near(one(1 + t), 400 + two(t), 1e-6); near(two(.2), 0, 0); near(one(1.2), 400, 0);
  const c = sung([{ note: 60 }, { note: 60, glide: [-.1, .08] }]); assert.ok(c[0].bound); assert.ok(!sung([{ note: 60 }, { note: 60 }])[0].bound, 'the same note once more has its own beginning');
  const d = sung([{ note: 60, past: true }, { note: 64, glide: [-.1, .08] }])[1]; assert.ok(!d.enter && !d.path, 'a note after a jump too');
});
test('the next note does not come, because the visitor has changed his choice: the pitch stays, and no note sounds twice', () => {
  const both = sorted([{ note: 60, at: 0, dur: 1 }, { note: 65, at: 1, dur: 1, glide: [-.12, .1] }].map(e => ({ id: 'tenor', force: .7, voice: 0, ...e })), about, R), samples = () => [{ key: 'tenor/60', data: padded(sine(261.6256, 2)), loop: [.5 * R, 1.5 * R] }], ask = change => { const out = [], mix = mixer(m => out.push(m.out[0])); mix({ turn: 1, each: 1, rate: R, room: null, notes: both.notes, others: [], samples: samples(), keys: ['tenor/60'] }); for (let i = 0; i < 2; i++) mix({ turn: 1, next: R / 2, keep: 0 }); if (change) { mix({ turn: 1, lot: 1, back: 1, x: R, cut: null, notes: [], others: [], samples: [], strings: null, rate: R }); out.length = 1; mix({ turn: 1, next: R / 2, keep: 0 }); } return Float32Array.from([...out[0], ...out[1]]); };
  const high = x => Math.max(...pitch(x, 261.6256).filter(([t]) => t > .6 && t < .99).map(([, c]) => c)); assert.ok(high(ask(false)) > 200); assert.ok(high(ask(true)) < 12);
});
