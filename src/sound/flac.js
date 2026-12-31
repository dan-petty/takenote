// Samples in the two forms that an <audio> element takes: FLAC in small pieces of MP4, for MediaSource, and a WAV file. Plain arithmetic without browser code, so that node can test it.
// FLAC may keep each sample as it is ("verbatim"). That needs no encoder, and a phone has nothing to calculate but two checksums. The forms: RFC 9639, "Encapsulation of FLAC in ISO Base Media File Format" of xiph.org, and ISO/IEC 14496-12.

const u16 = n => [n >>> 8 & 255, n & 255], u32 = n => [n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255], zeros = n => new Array(n).fill(0), FULL = 8388607; /* 24 bits */
/** A box of MP4: its length, its name and what is in it, as lists of bytes. */
const box = (name, ...parts) => { const all = parts.flat(); return [...u32(8 + all.length), ...[...name].map(c => c.charCodeAt(0)), ...all]; };
const table = (bits, poly) => Uint16Array.from({ length: 256 }, (_, n) => { let c = n << (bits - 8); for (let k = 0; k < 8; k++) c = c & 1 << (bits - 1) ? c << 1 ^ poly : c << 1; return c & (1 << bits) - 1; }), CRC8 = table(8, 0x07), CRC16 = table(16, 0x8005);
/** Two sides as whole numbers of 24 bits, one after the other in x from `at` on. big: the high byte comes first. step: bytes from one sample of a side to the next. */
function put(x, at, side, from, n, step, big) { const a = big ? 0 : 2, c = 2 - a; for (let i = from, to = from + n; i < to; i++, at += step) { const v = Math.round((side[i] > 1 ? 1 : side[i] < -1 ? -1 : side[i]) * FULL); x[at + a] = v >> 16; x[at + 1] = v >> 8; x[at + c] = v; } }

export const TYPE = 'audio/mp4; codecs="flac"';
/** The beginning of the stream. rate: samples in a second, size: samples in each frame. */
export function head(rate, size) {
  const matrix = [1, 0, 0, 0, 1, 0, 0, 0, 1].flatMap((v, i) => (i === 8 ? u32(0x40000000) : [...u16(v), 0, 0])), info = [...u16(size), ...u16(size), ...zeros(6), rate >>> 12, rate >>> 4 & 255, (rate & 15) << 4 | 1 << 1 | 1, 0x70, ...zeros(20)]; // two sides, 24 bits, no number of samples, no sum
  const entry = box('fLaC', zeros(6), u16(1), zeros(8), u16(2), u16(24), zeros(4), u16(rate), u16(0), box('dfLa', zeros(4), [0x80, 0, 0, 34], info)), none = zeros(8);
  const media = box('mdia', box('mdhd', zeros(12), u32(rate), zeros(4), u16(0x55c4), u16(0)), box('hdlr', none, [...'soun'].map(c => c.charCodeAt(0)), zeros(13)), box('minf', box('smhd', none), box('dinf', box('dref', zeros(4), u32(1), box('url ', [0, 0, 0, 1]))), box('stbl', box('stsd', zeros(4), u32(1), entry), box('stts', none), box('stsc', none), box('stsz', none, zeros(4)), box('stco', none))));
  return new Uint8Array([...box('ftyp', [...'iso6'].map(c => c.charCodeAt(0)), zeros(4), [...'iso6mp41'].map(c => c.charCodeAt(0))), ...box('moov', box('mvhd', zeros(12), u32(rate), zeros(4), u32(0x10000), u16(0x100), zeros(10), matrix, zeros(24), u32(2)), box('trak', box('tkhd', [0, 0, 0, 7], none, u32(1), none, none, u16(0), u16(0), u16(0x100), u16(0), matrix, none), media), box('mvex', box('trex', zeros(4), u32(1), u32(1), u32(size), zeros(8))))]);
}
/** The next piece: left and right, a whole number of frames long. at: its first sample in the stream. */
export function piece(left, right, at, size) {
  const n = left.length / size, k = at / size, utf = f => (f < 0x80 ? [f] : f < 0x800 ? [0xc0 | f >> 6, 0x80 | f & 63] : f < 0x10000 ? [0xe0 | f >> 12, 0x80 | f >> 6 & 63, 0x80 | f & 63] : [0xf0 | f >> 18, 0x80 | f >> 12 & 63, 0x80 | f >> 6 & 63, 0x80 | f & 63]);
  const heads = Array.from({ length: n }, (_, i) => { const h = [0xff, 0xf8, 0x70, 0x1c, ...utf(k + i), ...u16(size - 1)]; return [...h, h.reduce((c, b) => CRC8[c ^ b], 0)]; }), long = heads.map(h => h.length + 2 * (1 + 3 * size) + 2);
  const traf = off => box('moof', box('mfhd', zeros(4), u32(k + 1)), box('traf', box('tfhd', [0, 2, 0, 0], u32(1)), box('tfdt', [1, 0, 0, 0], u32(Math.floor(at / 2 ** 32)), u32(at >>> 0)), box('trun', [0, 0, 2, 1], u32(n), u32(off), long.flatMap(u32)))), first = traf(traf(0).length + 8), data = long.reduce((a, b) => a + b, 0), x = new Uint8Array(first.length + 8 + data);
  x.set(first); x.set([...u32(8 + data), 0x6d, 0x64, 0x61, 0x74], first.length); let o = first.length + 8;
  heads.forEach((h, i) => { const from = o; x.set(h, o); o += h.length; for (const side of [left, right]) { x[o++] = 2; /* verbatim */ put(x, o, side, i * size, size, 3, true); o += 3 * size; } let c = 0; for (let j = from; j < o; j++) c = (c << 8 ^ CRC16[c >> 8 ^ x[j]]) & 0xffff; x[o++] = c >> 8; x[o++] = c & 255; }); return x;
}
/** A whole sound as a WAV file. */
export function wav(left, right, rate) {
  const data = 6 * left.length, low = (n, k) => Array.from({ length: k }, (_, i) => n >>> 8 * i & 255), word = s => [...s].map(c => c.charCodeAt(0)), x = new Uint8Array(44 + data);
  x.set([...word('RIFF'), ...low(36 + data, 4), ...word('WAVEfmt '), ...low(16, 4), ...low(1, 2), ...low(2, 2), ...low(rate, 4), ...low(6 * rate, 4), ...low(6, 2), ...low(24, 2), ...word('data'), ...low(data, 4)]); put(x, 44, left, 0, left.length, 6, false); put(x, 47, right, 0, right.length, 6, false); return x;
}
