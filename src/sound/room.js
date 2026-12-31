// The rooms in which the pieces sound. A few early echoes from the walls, and then a net of eight delays that feed each other (a feedback delay network): its cost is the same for one voice and for eighty.
// No browser code, so that node can test it.

/** t60: the seconds until the sound of the room has fallen by 60 dB. high: the same at high tones, as a part of it. size: of the room, 1 is a hall. wet: how loud it is beside the players, in dB. first: milliseconds until the first echo. The values are our choice, from the usual range of such places. */
export const ROOMS = {
  studio: { t60: .35, high: .7, size: .32, wet: -16, first: 4 }, air: { t60: .4, high: .4, size: .8, wet: -19, first: 24 }, club: { t60: .7, high: .55, size: .4, wet: -13, first: 7 }, chamber: { t60: .95, high: .6, size: .5, wet: -11, first: 9 },
  theater: { t60: 1.25, high: .5, size: .75, wet: -11, first: 15 }, hall: { t60: 1.9, high: .5, size: 1, wet: -10, first: 20 }, church: { t60: 2.8, high: .42, size: 1.3, wet: -8.5, first: 24 },
};
const MOST = 256, LINES = [1327, 1523, 1733, 1973, 2239, 2549, 2887, 3307], SPREAD = [113, 337, 241], ECHO = [[0, 1], [.31, -.8], [.57, .7], [.93, -.6], [1.41, .5], [1.87, -.42]], EARS = [[1, 1, -1, 1, 1, -1, -1, 1], [1, -1, 1, 1, -1, -1, 1, 1]]; // samples at 48,000 in a second, all of them prime numbers, so that their echoes never meet; place and strength of the early echoes; the sign of each line at the left and the right ear

/** A delay that is read and written block by block. */
class Delay {
  constructor(n) { this.x = new Float32Array(n); this.i = 0; }
  /** The samples of a block that were written so long ago as the delay is. */
  read(out, n) { const { x } = this; for (let j = 0, i = this.i; j < n; j++) { out[j] = x[i]; if (++i === x.length) i = 0; } }
  write(from, n) { const { x } = this; let i = this.i; for (let j = 0; j < n; j++) { x[i] = from[j]; if (++i === x.length) i = 0; } this.i = i; }
}

export class Room {
  constructor(rate, name) {
    const { t60, high, size, wet, first } = ROOMS[name], k = rate / 48000, ms = rate / 1000, block = () => new Float32Array(MOST);
    this.lines = LINES.map(n => { const d = new Delay(Math.max(MOST, Math.round(n * k * size))), g = -3 * d.x.length / rate / t60, a = 10 ** g, b = 10 ** (g / high) /* at the top */, keep = (a - b) / (a + b); return { d, gain: a * (1 - keep), keep, last: 0, out: block() }; });
    this.spread = SPREAD.map(n => new Delay(Math.round(n * k * Math.sqrt(size)))); this.early = new Float32Array(Math.round(rate * .16)); this.at = 0; this.loud = 10 ** (wet / 20); this.into = block();
    this.taps = [0, 1].map(e => ECHO.map(([t, g], i) => [Math.round(ms * (first + (t + .06 * ((i * 3 + e * 5) % 4)) * 22 * size)), .33 * this.loud * g * (e ? 1 : -1) ** i])); this.start = Math.round(ms * (first + 14 * size));
    this.tail = this.loud * Math.sqrt(1 - this.lines.reduce((s, l) => s + (l.gain / (1 - l.keep)) ** 2, 0) / 8) / 2.8; // a long decay adds up: this keeps the room as loud as it says
  }
  /** Adds the room of x to both sides. At most 256 samples at a time: that is less than the shortest delay, so each delay can do a whole block, and that is fast. */
  play(x, left, right) {
    const { early, lines, spread, into, at, tail } = this, n = x.length, long = early.length, tap = (d, g, to) => { for (let j = 0, i = (at - d + long) % long; j < n; j++) { to[j] += g * early[i]; if (++i === long) i = 0; } };
    for (let j = 0, i = at; j < n; j++) { early[i] = x[j]; if (++i === long) i = 0; } this.at = (at + n) % long; for (const [d, g] of this.taps[0]) tap(d, g, left); for (const [d, g] of this.taps[1]) tap(d, g, right); into.fill(1e-18); tap(this.start, 1, into); // the tiny number: silence must not become slow
    for (const s of spread) { const m = s.x; let i = s.i; for (let j = 0; j < n; j++) { const y = m[i], u = into[j] + .6 * y; m[i] = u; into[j] = y - .6 * u; if (++i === m.length) i = 0; } s.i = i; }
    for (let k = 0; k < 8; k++) { const l = lines[k], { out, gain, keep } = l, a = tail * EARS[0][k], b = tail * EARS[1][k]; let y = l.last; l.d.read(out, n); for (let j = 0; j < n; j++) { y = out[j] * gain + y * keep; out[j] = y; left[j] += a * y; right[j] += b * y; } l.last = y; }
    for (let h = 4; h; h >>= 1) for (let k = 0; k < 8; k++) if (!(k & h)) { const p = lines[k].out, q = lines[k + h].out; for (let j = 0; j < n; j++) { const a = p[j], b = q[j]; p[j] = a + b; q[j] = a - b; } }
    for (let k = 0; k < 8; k++) { const { out, d } = lines[k], g = k & 1 ? -1 : 1; for (let j = 0; j < n; j++) out[j] = out[j] * .35355339 + g * into[j]; d.write(out, n); }
  }
}
