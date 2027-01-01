// node --test src/sound/room.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { Room, ROOMS } from './room.js';
const RATE = 48000, N = 256, near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`), db = v => 10 * Math.log10(v);
/** What the room makes of a sound: [left, right]. */
const ring = (name, x, sec) => { const r = new Room(RATE, name), n = Math.ceil(sec * RATE / N) * N, out = [0, 1].map(() => new Float32Array(n)); for (let i = 0; i < n; i += N) { const b = new Float32Array(N); b.set(x.subarray(Math.min(i, x.length), Math.min(i + N, x.length))); r.play(b, out[0].subarray(i, i + N), out[1].subarray(i, i + N)); } return out; };
const click = Float32Array.of(1), rest = (a, from, to) => { let s = 0; for (let i = Math.round(from * RATE); i < to * RATE; i++) s += a[i] ** 2; return s; };

test('each room fades by 60 dB in the time of the table', () => {
  for (const [name, { t60 }] of Object.entries(ROOMS)) { const [l] = ring(name, click, t60 * 1.6), left = t => db(rest(l, t, t60 * 1.6)), a = .15 * t60 + .05, b = .55 * t60 + .05; near(60 * (b - a) / (left(a) - left(b)), t60, .18 * t60); } // all tones together: the high ones are faster, and a click has many of them
});
test('high tones fade first', () => { const [l] = ring('hall', click, 2), rough = (a, b) => { let d = 0, s = 0; for (let i = a * RATE + 1; i < b * RATE; i++) { d += (l[i] - l[i - 1]) ** 2; s += l[i] ** 2; } return d / s; }; assert.ok(rough(1, 1.5) < .6 * rough(.05, .2)); });
test('the room is as strong in both ears and not alike in them, and no sound comes before the first echo', () => { for (const name in ROOMS) { const [l, r] = ring(name, click, 1); near(db(rest(l, 0, 1) / rest(r, 0, 1)), 0, 1.5); let s = 0; for (let i = 0; i < l.length; i++) s += l[i] * r[i]; assert.ok(Math.abs(s) / Math.sqrt(rest(l, 0, 1) * rest(r, 0, 1)) < .5, name); assert.ok(rest(l, 0, ROOMS[name].first / 1000 - .001) < 1e-20); } });
test('a room is as loud beside the players as the table says, and it never grows', () => {
  let a = 1, z = 0, own = 0; const x = Float32Array.from({ length: 6 * RATE }, () => { a = (a * 16807) % 2147483647; z += .1 * (a / 1073741823.5 - 1 - z); own += z * z / 6 / RATE; return z; }); /* as dark as music */ for (const [name, { wet }] of Object.entries(ROOMS)) { const [l] = ring(name, x, 6), on = (p, q) => rest(l, p, q) / (q - p) / own / RATE; const all = db(on(4, 6)); assert.ok(all < wet + .5 && all > wet - 2.5, `${name}: ${all}`); near(db(on(4, 5) / on(5, 6)), 0, .5); }
});
test('one even low tone is as strong in both ears, as with a head between them', () => {
  for (const name in ROOMS) { const sides = ring(name, click, 1.5); for (const hz of [41.2, 55, 98, 146.8, 220, 440]) { const [l, r] = sides.map(y => { let a = 0, b = 0; for (let i = 0; i < y.length; i++) { a += y[i] * Math.cos(2 * Math.PI * hz * i / RATE); b += y[i] * Math.sin(2 * Math.PI * hz * i / RATE); } return (1 + a) ** 2 + b ** 2; /* the player sits in the middle */ }); near(db(l / r), 0, 1); } }
});
test('a high tone does not ring on in one ear when it is over', () => {
  const long = .5 * RATE; for (let note = 72; note < 109; note += 5) { const w = 2 * Math.PI * 440 * 2 ** ((note - 69) / 12) / RATE, tone = Float32Array.from({ length: long }, (_, i) => Math.min(1, i / 960, (long - i) / 960) * Math.sin(w * i)); for (const name in ROOMS) { const [l, r] = ring(name, tone, 1); near(db(rest(l, .55, .95) / rest(r, .55, .95)), 0, 1.2); } }
});
