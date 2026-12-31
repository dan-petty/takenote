// node --test src/sound/flac.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { head, piece, wav } from './flac.js';
const FULL = 8388607, view = x => new DataView(x.buffer, x.byteOffset, x.byteLength), deep = new Set(['moov', 'trak', 'mdia', 'minf', 'dinf', 'stbl', 'mvex', 'moof', 'traf']);
/** The boxes of an MP4 file by name: where the inside of each one begins and ends. A length that is wrong leaves a box that does not fit. */
function boxes(x, from = 0, to = x.length, all = {}) { let at = from; while (at < to) { const n = view(x).getUint32(at), name = String.fromCharCode(...x.slice(at + 4, at + 8)); assert.ok(n >= 8 && at + n <= to, `${name} fits`); all[name] = [at + 8, at + n]; if (deep.has(name)) boxes(x, at + 8, at + n, all); at += n; } assert.equal(at, to); return all; }
/** The checksum of FLAC bit by bit, without a table. */
const sum = (bytes, bits, poly) => { let c = 0; for (const b of bytes) for (let k = 7; k >= 0; k--) { const top = c >> bits - 1 & 1 ^ b >> k & 1; c = c << 1 & (1 << bits) - 1; if (top) c ^= poly; } return c; };
/** The number of a frame, 1 to 4 bytes long as in UTF-8. */
const number = (x, at) => { const n = x[at] < 0x80 ? 1 : Math.clz32(~(x[at] << 24)); let v = n === 1 ? x[at] : x[at] & (1 << 7 - n) - 1; for (let i = 1; i < n; i++) v = v << 6 | x[at + i] & 63; return [v, n]; };

test('a piece gives back each sample, with right checksums and lengths, at each place of the stream', () => {
  const size = 48, n = 3 * size, left = Float32Array.from({ length: n }, (_, i) => Math.sin(i * .3)), right = Float32Array.from({ length: n }, (_, i) => 1.2 * Math.cos(i * .21)); // the right side is too loud: it has to stop at the limit and not turn over
  for (const first of [0, 126, 2046, 65535, 70000]) {
    const x = piece(left, right, first * size, size), v = view(x), all = boxes(x); assert.equal(v.getUint32(all.tfdt[0] + 4) * 2 ** 32 + v.getUint32(all.tfdt[0] + 8), first * size); let at = all.mdat[0]; assert.equal(v.getUint32(all.trun[0] + 8) + all.moof[0] - 8, at); assert.equal(v.getUint32(all.trun[0] + 4), 3);
    for (let f = 0; f < 3; f++) {
      const long = v.getUint32(all.trun[0] + 12 + 4 * f), [k, bytes] = number(x, at + 4); assert.equal(k, first + f); assert.equal(v.getUint16(at + 4 + bytes), size - 1); assert.equal(sum(x.slice(at, at + 7 + bytes), 8, 0x07), 0); assert.equal(sum(x.slice(at, at + long), 16, 0x8005), 0);
      for (const [s, side] of [left, right].entries()) for (let i = 0; i < size; i++) { const o = at + 7 + bytes + s * (1 + 3 * size) + 1 + 3 * i, got = (v.getInt8(o) << 16 | x[o + 1] << 8 | x[o + 2]) / FULL; assert.ok(Math.abs(got - Math.max(-1, Math.min(1, side[f * size + i]))) < 1e-7); } at += long;
    } assert.equal(at, all.mdat[1]);
  }
});
test('the head has boxes that fit, and a WAV file gives back each sample', () => {
  boxes(head(48000, 480)); const l = Float32Array.of(0, .5, -1, 2), r = Float32Array.of(-.25, 1, 0, -3), x = wav(l, r, 48000), v = view(x); assert.equal(v.getUint32(4, true), x.length - 8); assert.equal(v.getUint32(40, true), x.length - 44);
  const got = Array.from({ length: 8 }, (_, i) => (v.getInt8(46 + 3 * i) << 16 | v.getUint16(44 + 3 * i, true)) / FULL); for (const [i, want] of [0, -.25, .5, 1, -1, 0, 1, -1].entries()) assert.ok(Math.abs(got[i] - want) < 1e-6, `${i}: ${got[i]}`);
});
