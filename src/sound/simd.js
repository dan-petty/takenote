// The loop that a piece needs the most time for: each new sample is the sum of 14 old ones, each with its own weight. JavaScript takes one product after the other, and asks for each number whether it is inside of its list. WebAssembly takes four products at once, and needs a fifth of the time in Chromium and an eighth in Firefox.
// The program is so small that it stands here, one instruction after the other. sinc.js has the same loop in JavaScript for a browser that cannot do this (Chromium and Firefox before 2021, Safari before 2023), and a test compares both.

/** Numbers as WebAssembly writes them: 7 bits in each byte, and the highest bit says that more follow. */
const count = n => (n < 128 ? [n] : [n & 127 | 128, ...count(n >> 7)]), whole = n => (n < 64 ? [n] : [n & 127 | 128, ...whole(n >> 7)]) /* here the highest bit left is a sign */, sized = l => [...count(l.length), ...l];
const PAGE = 65536, Y = PAGE, ROW = 16; // its memory: a page for the old samples, a page for the new ones, and then two pages for each table of weights, with 16 numbers in a row: the last two are zero
const I32 = 0x7f, F64 = 0x7c, V128 = 0x7b, ADD = 0x6a, AND = 0x71, LEFT = 0x74, RIGHT = 0x75, FADD = 0x92, DADD = 0xa0, DTIMES = 0xa2, get = i => [0x20, i], set = i => [0x21, i], int = n => [0x41, ...whole(n)], four = (op, ...more) => [0xfd, ...count(op), ...more], TIMES = four(0xe6), PLUS = four(0xe4);
/** What it gets: the bytes to write, the place of the weights, and in samples the first place, the step to the next one and how much the step grows. Its own: the bytes that are written, the place in parts of a sample, where the samples and the weights are, the four sums. */
const [ALL, WEIGHTS, PLACE, STEP, MORE, DONE, PART, A, B, SUM] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], pair = k => [A, B].flatMap(from => [...get(from), ...four(0, 2, 16 * k)]).concat(TIMES), sum = k => [...get(SUM), ...four(0x1f, k)];
const LOOP = [
  0x03, 0x40, ...get(PLACE), 0x44, 0, 0, 0, 0, 0, 0, 0xa0, 0x40 /* 2048 as a double */, DTIMES, 0xaa /* the whole number */, ...set(PART),
  ...get(PART), ...int(11), RIGHT, ...int(2), LEFT, ...set(A), ...get(WEIGHTS), ...get(PART), ...int(2047), AND, ...int(6), LEFT, ADD, ...set(B),
  ...pair(0), ...pair(1), ...PLUS, ...pair(2), ...pair(3), ...PLUS, ...PLUS, ...set(SUM), ...get(DONE), ...sum(0), ...sum(1), FADD, ...sum(2), ...sum(3), FADD, FADD, 0x38, 2, ...count(Y) /* goes to Y + DONE */,
  ...get(PLACE), ...get(STEP), DADD, ...set(PLACE), ...get(STEP), ...get(MORE), DADD, ...set(STEP), ...get(DONE), ...int(4), ADD, 0x22 /* set and keep */, DONE, ...get(ALL), 0x48 /* less */, 0x0d, 0 /* once more */, 0x0b, 0x0b,
], PROGRAM = [[1, 1, 0x60, ...sized([I32, I32, F64, F64, F64]), 0], [3, 1, 0], [5, 1, 0, 2], [7, 2, 1, 0x6d, 2, 0, 1, 0x66, 0, 0] /* it gives out its memory m and the function f */, [10, 1, ...sized([2, 4, I32, 1, V128, ...LOOP])]];
let own; // { f, m, all: its memory as numbers, tables: where each table of weights is }, or null
const open = () => { try { const { f, m } = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0, ...PROGRAM.flatMap(([id, ...l]) => [id, ...sized(l)])]))).exports; return { f, m, all: new Float32Array(m.buffer), tables: new Map() }; } catch { return null; } };

/** Does the work of read() in sinc.js. Returns false when this browser cannot do it. taps: how many weights stand in a row of t. */
export function fast(x, base, place, step, more, y, to, n, t, taps) {
  if (own === undefined) own = open(); if (!own) return false; let at = own.tables.get(t);
  if (at === undefined) { at = own.m.buffer.byteLength; own.m.grow(2); own.all = new Float32Array(own.m.buffer); for (let i = 0, k = at / 4; i < t.length; i += taps, k += ROW) own.all.set(t.subarray(i, i + taps), k); own.tables.set(t, at); }
  while (n > 0) { // as many as its memory has room for
    const wide = Math.abs(step) + Math.abs(more) * n, m = Math.min(n, 4096, 1 + Math.floor(16000 / wide)); base += Math.floor(place); place -= Math.floor(place); own.all.set(x.subarray(base, base + Math.ceil(place + (m - 1) * wide) + ROW), 0);
    own.f(4 * m, at, place, step, more); y.set(own.all.subarray(Y / 4, Y / 4 + m), to); place += m * step + more * m * (m - 1) / 2; step += m * more; to += m; n -= m;
  } return true;
}
