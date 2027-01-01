// The rooms in which the pieces sound. A few early echoes from the walls, and then a net of eight delays that feed each other (a feedback delay network): its cost is the same for one voice and for eighty.
// No browser code, so that node can test it.

/** t60: the seconds until the sound of the room has fallen by 60 dB. high: the same at high tones, as a part of it. size: of the room, 1 is a hall. wet: how loud it is beside the players, in dB. first: milliseconds until the first echo. The values are our choice, from the usual range of such places. */
export const ROOMS = {
  studio: { t60: .35, high: .7, size: .32, wet: -16, first: 4 }, air: { t60: .4, high: .4, size: .8, wet: -19, first: 24 }, club: { t60: .7, high: .55, size: .4, wet: -13, first: 7 }, chamber: { t60: .95, high: .6, size: .5, wet: -11, first: 9 },
  theater: { t60: 1.25, high: .5, size: .75, wet: -11, first: 15 }, hall: { t60: 1.9, high: .5, size: 1, wet: -10, first: 20 }, church: { t60: 2.8, high: .42, size: 1.3, wet: -8.5, first: 24 },
};
const MOST = 256, LINES = [1327, 1523, 1733, 1973, 2239, 2549, 2887, 3307], SPREAD = [113, 337, 241], ECHO = [[0, 1], [.31, -.8], [.57, .7], [.93, -.6], [1.41, .5], [1.87, -.42]]; // samples at 48,000 in a second, all of them prime numbers, so that their echoes never meet; place and strength of the early echoes
const LOW = 800, LIFT = Math.SQRT2 - 1; // Hz: a head is small beside the waves of lower tones, so both ears hear them alike. Else one even tone of a clarinet was 10 dB louder in one ear for a moment. Half of their power goes away with the difference, and the lift brings it back

/** A delay: its samples in a ring, and the place where the oldest one stands. */
const delay = n => ({ x: new Float32Array(n), i: 0 });
/** Adds six echoes of a line of samples to a block. at: where the sound of now begins in x. echoes: [samples ago, strength]. */
function six(x, at, [[a, u], [b, v], [c, w], [d, p], [e, q], [f, r]], to, n) { for (let j = 0, i = at; j < n; j++, i++) to[j] += u * x[i - a] + v * x[i - b] + w * x[i - c] + p * x[i - d] + q * x[i - e] + r * x[i - f]; }
/**
 * The net: eight delays, and what comes out of them goes into all of them again, mixed so that nothing gets stronger or weaker on the way (a Hadamard matrix). All eight in one loop: that is about three times as fast as one after the other. It does the samples from j to `to`, and no delay may come to the end of its ring there.
 * Some lines count with a minus on the left and others on the right, so that the ears hear two different rooms.
 */
function net([l0, l1, l2, l3, l4, l5, l6, l7], into, left, right, tail, j, to) {
  const { x: x0, i: i0, gain: g0, keep: k0 } = l0, { x: x1, i: i1, gain: g1, keep: k1 } = l1, { x: x2, i: i2, gain: g2, keep: k2 } = l2, { x: x3, i: i3, gain: g3, keep: k3 } = l3, { x: x4, i: i4, gain: g4, keep: k4 } = l4, { x: x5, i: i5, gain: g5, keep: k5 } = l5, { x: x6, i: i6, gain: g6, keep: k6 } = l6, { x: x7, i: i7, gain: g7, keep: k7 } = l7, H = Math.SQRT1_2 / 2;
  let y0 = l0.last, y1 = l1.last, y2 = l2.last, y3 = l3.last, y4 = l4.last, y5 = l5.last, y6 = l6.last, y7 = l7.last;
  for (let i = 0; j < to; j++, i++) {
    y0 = x0[i0 + i] * g0 + y0 * k0; y1 = x1[i1 + i] * g1 + y1 * k1; y2 = x2[i2 + i] * g2 + y2 * k2; y3 = x3[i3 + i] * g3 + y3 * k3; y4 = x4[i4 + i] * g4 + y4 * k4; y5 = x5[i5 + i] * g5 + y5 * k5; y6 = x6[i6 + i] * g6 + y6 * k6; y7 = x7[i7 + i] * g7 + y7 * k7;
    left[j] += tail * (y0 + y1 - y2 + y3 + y4 - y5 - y6 + y7); right[j] += tail * (y0 - y1 + y2 + y3 - y4 - y5 + y6 + y7); const s = into[j];
    const a0 = y0 + y4, a1 = y1 + y5, a2 = y2 + y6, a3 = y3 + y7, a4 = y0 - y4, a5 = y1 - y5, a6 = y2 - y6, a7 = y3 - y7, b0 = a0 + a2, b1 = a1 + a3, b2 = a0 - a2, b3 = a1 - a3, b4 = a4 + a6, b5 = a5 + a7, b6 = a4 - a6, b7 = a5 - a7;
    x0[i0 + i] = H * (b0 + b1) + s; x1[i1 + i] = H * (b0 - b1) - s; x2[i2 + i] = H * (b2 + b3) + s; x3[i3 + i] = H * (b2 - b3) - s; x4[i4 + i] = H * (b4 + b5) + s; x5[i5 + i] = H * (b4 - b5) - s; x6[i6 + i] = H * (b6 + b7) + s; x7[i7 + i] = H * (b6 - b7) - s;
  }
  l0.last = y0; l1.last = y1; l2.last = y2; l3.last = y3; l4.last = y4; l5.last = y5; l6.last = y6; l7.last = y7;
}

export class Room {
  constructor(rate, name) {
    const { t60, high, size, wet, first } = ROOMS[name], k = rate / 48000, ms = rate / 1000;
    this.lines = LINES.map(n => { const d = delay(Math.max(MOST, Math.round(n * k * size))), g = -3 * d.x.length / rate / t60, a = 10 ** g, b = 10 ** (g / high) /* at the top */, keep = (a - b) / (a + b); return { ...d, gain: a * (1 - keep), keep, last: 0 }; });
    this.spread = SPREAD.map(n => delay(Math.round(n * k * Math.sqrt(size)))); this.long = Math.round(rate * .16); this.early = new Float32Array(this.long + 32 * MOST); this.at = this.long; this.loud = 10 ** (wet / 20); this.into = new Float32Array(MOST); this.ears = [0, 1].map(() => new Float64Array(MOST)); this.low = 1 - Math.exp(-2 * Math.PI * LOW / rate); this.both = this.apart = 0;
    this.taps = [0, 1].map(e => ECHO.map(([t, g], i) => [Math.round(ms * (first + (t + .06 * ((i * 3 + e * 5) % 4)) * 22 * size)), .33 * this.loud * g * (e ? 1 : -1) ** i])); this.start = Math.round(ms * (first + 14 * size));
    this.tail = this.loud * Math.sqrt(1 - this.lines.reduce((s, l) => s + (l.gain / (1 - l.keep)) ** 2, 0) / 8) / 2.8; // a long decay adds up: this keeps the room as loud as it says
  }
  /** Adds the room of x to both sides. At most 256 samples at a time: that is less than the shortest delay of the net. */
  play(x, left, right) {
    const { early, lines, spread, into, long, tail, start, ears: [a, b], low } = this, n = x.length; let { at, both, apart } = this; a.fill(0); b.fill(0); if (at + n > early.length) { early.copyWithin(0, at - long, at); at = long; } early.set(x, at); this.at = at + n;
    six(early, at, this.taps[0], a, n); six(early, at, this.taps[1], b, n); for (let j = 0, i = at - start; j < n; j++, i++) into[j] = early[i] + 1e-18; // the tiny number: silence must not become slow
    for (const s of spread) { const m = s.x; let i = s.i; for (let j = 0; j < n; j++) { const y = m[i], u = into[j] + .6 * y; m[i] = u; into[j] = y - .6 * u; if (++i === m.length) i = 0; } s.i = i; }
    for (let j = 0; j < n;) { let to = n; for (const l of lines) to = Math.min(to, j + l.x.length - l.i); net(lines, into, a, b, tail, j, to); for (const l of lines) if ((l.i += to - j) === l.x.length) l.i = 0; j = to; }
    for (let j = 0; j < n; j++) { const p = a[j], q = b[j]; both += low * ((p + q) / 2 - both); apart += low * ((p - q) / 2 - apart); left[j] += p - apart + LIFT * both; right[j] += q + apart + LIFT * both; } this.both = both; this.apart = apart;
  }
}
