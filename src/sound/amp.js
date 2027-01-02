// The sound of the harmonica of the blues: the player holds a cheap microphone in his closed hands, and it goes into a small tube amplifier that is turned up. All of it is calculated here. Plain arithmetic, so that the worker of the tape and node can run it, and below the same of parts of the browser.
// The numbers come from a comparison with free recordings of harmonicas through driven amplifiers, which we only measured: with these numbers our recordings come nearest to their spectrum. The echo is our choice: one repeat, as a tape machine makes it.
const HANDS = { low: [942, 1.918], high: [949, 2.009], mic: [6000, .7] } /* closed hands ring at one pitch, and what lies above it or below it gets weak: [Hz, Q] */, OPEN = { low: [350, .7], high: [4200, .7], gain: .5 } /* open hands do not, and they give less */;
const DRIVE = 37.3, BIAS = .252 /* the tube is flatter on one side */, LOW = 60, HIGH = 7000 /* Hz: what goes from the first tube to the second */, MORE = 1.944, BOX = [110, .8], HILL = [2400, 1.2, -2.7 /* dB */], TOP = [4785, 1.095], EDGE = [5981, .6] /* the loudspeaker */;
const ECHO = { after: .118 /* seconds */, gain: .24, again: .18, low: 220, high: 2600 }, OUT = .129 /* so that a usual breath is as loud as a recording */, EASY = .16, TAU = 2 * Math.PI;
/** The gain of a recording before the hands for a usual breath, 0 dB, and its force. The tube answers to each dB, so this is part of the sound. */
export const BREATH = .6, FULL = .8;
/** The same for a breath of this force. */
export const blown = force => BREATH * (force / FULL) ** 1.4;
/** The highest sample that comes out for a level of 1, about. */
export const PEAK = .25;
/** How much louder a breath of so many dB comes out than one of 0 dB, in dB. The tube holds what is loud: 12 dB less breath is only 5 dB softer. Measured with our recordings, within 1 dB. */
export const held = db => -10 * Math.log10((1 + EASY * 10 ** (-db / 10)) / (1 + EASY));

/** A filter of second order, as a BiquadFilterNode has it: [b0, b1, b2, a1, a2]. */
function biquad(kind, [hz, q, db = 0], rate) {
  const w = TAU * hz / rate, c = Math.cos(w), s = Math.sin(w) / (2 * q), g = 10 ** (db / 40), [b, a] = kind === 'low' ? [[(1 - c) / 2, 1 - c, (1 - c) / 2], [1 + s, -2 * c, 1 - s]] : kind === 'high' ? [[(1 + c) / 2, -1 - c, (1 + c) / 2], [1 + s, -2 * c, 1 - s]] : [[1 + s * g, -2 * c, 1 - s * g], [1 + s / g, -2 * c, 1 - s / g]]; return [...b, a[1], a[2]].map(v => v / a[0]);
}
/** What nobody can hear is nothing: a processor is thirty times slower with numbers that are nearly zero. */
const still = v => (Math.abs(v) < 1e-18 ? 0 : v);
/** Filters one after the other, which keep what they have heard. */
class Chain {
  constructor(...all) { this.all = all.map(f => Float64Array.of(...f, 0, 0)); }
  run(x) { for (const f of this.all) { const n = x.length, b0 = f[0], b1 = f[1], b2 = f[2], a1 = f[3], a2 = f[4]; let p = f[5], q = f[6]; for (let i = 0; i < n; i++) { const u = x[i], y = b0 * u + p; p = b1 * u - a1 * y + q; q = b2 * u - a2 * y; x[i] = y; } f[5] = still(p); f[6] = still(q); } return x; }
  copy() { const c = new Chain(); c.all = this.all.map(f => f.slice()); return c; }
}
const WIDE = 8, SIZE = 4096, table = f => Float64Array.from({ length: SIZE + 2 }, (_, i) => f((i / SIZE * 2 - 1) * WIDE)), first = x => Math.tanh(x + BIAS) - Math.tanh(BIAS), one = table(first), two = table(Math.tanh);
/** What a tube makes of v: a straight line between two numbers of its table. */
function look(t, v) { const p = (v / WIDE + 1) * SIZE / 2, i = p > 0 ? (p < SIZE ? p | 0 : SIZE) : 0, e = p > 0 && p < SIZE ? p - i : 0; return t[i] + e * (t[i + 1] - t[i]); }

export class Amp {
  constructor(rate) {
    const f = (kind, at, r = rate) => biquad(kind, at, r), twice = 2 * rate; Object.assign(this, { closed: new Chain(f('high', HANDS.low), f('low', HANDS.high), f('low', HANDS.mic)), wide: new Chain(f('high', OPEN.low), f('low', OPEN.high)), cone: new Chain(f('low', TOP, twice), f('low', EDGE, twice)), box: new Chain(f('high', BOX), f('hill', HILL)), far: new Chain(f('high', [ECHO.low, .7]), f('low', [ECHO.high, .7])), last: new Float64Array(3), tube: new Float64Array(3), kh: Math.exp(-TAU * LOW / twice), kl: 1 - Math.exp(-TAU * HIGH / twice), line: new Float64Array(Math.round(ECHO.after * rate)), at: 0, open: 0 });
  }
  copy() { const o = Object.assign(Object.create(Amp.prototype), this); for (const k of ['closed', 'wide', 'cone', 'box', 'far']) o[k] = this[k].copy(); for (const k of ['last', 'tube', 'line']) o[k] = this[k].slice(); return o; }
  /** Plays a block of samples, in place. open: how far the hands are open at its end, 0 to 1. */
  block(x, open = 0) {
    const n = x.length, y = new Float64Array(2 * n), { last, tube, kh, kl, line } = this, was = this.open; if (open || was) { const w = this.wide.run(x.slice()), c = this.closed.run(x); for (let i = 0; i < n; i++) { const u = was + (open - was) * i / n; x[i] = (1 - u) * c[i] + u * OPEN.gain * w[i]; } } else this.closed.run(x); this.open = open;
    // The tubes get twice the samples, so that what they add above the hearing does not come back as a wrong tone. The hands let little through above 6 kHz: four samples are enough to find the one between them.
    let [a, b, c] = last; for (let i = 0; i < n; i++) { const d = x[i]; y[2 * i] = b; y[2 * i + 1] = (9 * (b + c) - a - d) / 16; a = b; b = c; c = d; } last.set([a, b, c]);
    let [h, k, l] = tube; const g = (1 + kh) / 2; for (let i = 0; i < 2 * n; i++) { const u = look(one, DRIVE * y[i]); h = g * (u - k) + kh * h; k = u; l += kl * (h - l); y[i] = look(two, MORE * l); } tube.set([h, k, l].map(still));
    this.cone.run(y); for (let i = 0; i < n; i++) x[i] = OUT * y[2 * i]; this.box.run(x);
    const e = x.slice(), m = line.length; let { at } = this; for (let i = 0; i < n; i++) { const o = line[at]; line[at] = e[i] + ECHO.again * o; e[i] = o; if (++at === m) at = 0; } this.at = at; this.far.run(e); for (let i = 0; i < n; i++) x[i] += ECHO.gain * e[i]; return x;
  }
}
/** The same way for one note that the browser plays by itself: parts of the browser, each with the numbers above. out: where it goes, with its gain. Returns the part that takes the note. */
export function wired(c, out, level) {
  const filter = (type, [hz, q, db = 0]) => { const f = c.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = type === 'peaking' ? q : 20 * Math.log10(q); /* a lowpass counts it in dB */ f.gain.value = db; return f; }, gain = v => { const g = c.createGain(); g.gain.value = v; return g; }, tube = t => { const w = c.createWaveShaper(); w.curve = Float32Array.from(t.subarray(0, SIZE + 1)); w.oversample = '2x'; return w; }, chain = (...l) => { l.reduce((a, b) => (a.connect(b), b)); return l[0]; };
  const end = filter('peaking', HILL), sum = gain(OUT * level), late = c.createDelay(.2), again = gain(ECHO.again); late.delayTime.value = ECHO.after; sum.connect(out); chain(end, sum); chain(end, late, filter('highpass', [ECHO.low, .7]), filter('lowpass', [ECHO.high, .7]), gain(ECHO.gain), sum); chain(late, again, late);
  return chain(filter('highpass', HANDS.low), filter('lowpass', HANDS.high), filter('lowpass', HANDS.mic), gain(DRIVE / WIDE), tube(one), filter('highpass', [LOW, .7]), filter('lowpass', [HIGH, .7]), gain(MORE / WIDE), tube(two), filter('highpass', BOX), filter('lowpass', TOP), filter('lowpass', EDGE), end);
}
