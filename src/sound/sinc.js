// Reads a sound between its samples, for another pitch and for the true height of a peak. Plain arithmetic, so that node can test it.
export const TAPS = 14, HALF = TAPS / 2, PHASES = 2048; const BETA = 8.6;
const bessel = v => { let s = 1, t = 1; for (let k = 1; k < 30; k++) { t *= (v / 2 / k) ** 2; s += t; } return s; }, kernels = new Map(); let hill = null; /* a Kaiser window */
/** Samples with 7 more before and after them, so that nobody has to ask for the ends. loop: see tail(). */
export function padded(data, loop) { const p = new Float32Array(data.length + TAPS); p.set(data, HALF); return tail(p, loop); }
/** Behind the end of padded samples the sound goes on as its loop does. loop: [from, to] in samples without the padding, or null. */
export function tail(p, loop) { const n = p.length - TAPS; for (let i = 0; loop && i < HALF; i++) p[n + HALF + i] = p[HALF + Math.min(n - 1, Math.max(0, Math.round(loop[0] + n - loop[1]) + i))]; return p; }
/**
 * The weights of the 14 samples around a place between two samples: a sinc under a window. The error is 84 dB below a tone up to 12 kHz; a curve through four points has only 39 dB at 7 kHz. When the pitch goes up, the cut goes down, and nothing folds back from above.
 * A step is a whole number of parts of 1/2048 of a sample. That is at most .4 cents wrong, and each place that the sound is read at is in the table: nothing between two rows has to be calculated.
 */
export function kernel(step) {
  const cut = Math.round(38 / Math.max(1, step)) / 40, old = kernels.get(cut); if (old) return old; const t = new Float32Array(PHASES * TAPS), place = (p, k) => k - HALF + 1 - p / PHASES; hill ??= t.map((_, i) => { const u = place(i / TAPS | 0, i % TAPS) / HALF; return Math.abs(u) >= 1 ? 0 : bessel(BETA * Math.sqrt(1 - u * u)) / bessel(BETA); });
  for (let p = 0; p < PHASES; p++) { let sum = 0; for (let k = 0; k < TAPS; k++) { const x = Math.PI * cut * place(p, k); sum += t[p * TAPS + k] = (x ? Math.sin(x) / x : 1) * hill[p * TAPS + k]; } for (let k = 0; k < TAPS; k++) t[p * TAPS + k] /= sum; }
  kernels.set(cut, t); return t;
}
/** Writes y from sample `from` to `to`: each one is read `pace` parts of a sample further on in x. All counts are small whole numbers: with fractions this loop needs ten times as long. */
export function stretch(x, y, from, to, pace, t) {
  const whole = Math.floor(pace / PHASES), part = pace % PHASES, at = from * pace; let i = Math.floor(at / PHASES) + 1, p = at % PHASES;
  for (let n = from; n < to; n++) {
    const a = p * TAPS; y[n] = x[i] * t[a] + x[i + 1] * t[a + 1] + x[i + 2] * t[a + 2] + x[i + 3] * t[a + 3] + x[i + 4] * t[a + 4] + x[i + 5] * t[a + 5] + x[i + 6] * t[a + 6] + x[i + 7] * t[a + 7] + x[i + 8] * t[a + 8] + x[i + 9] * t[a + 9] + x[i + 10] * t[a + 10] + x[i + 11] * t[a + 11] + x[i + 12] * t[a + 12] + x[i + 13] * t[a + 13];
    i += whole; p += part; if (p >= PHASES) { p -= PHASES; i++; }
  }
}
/** The value of x at a place that is counted in parts of a sample. t: from kernel(). There must be 7 samples on both sides. */
export function between(x, pos, t) { let y = 0, i = Math.floor(pos / PHASES) - HALF + 1, a = (pos % PHASES) * TAPS; for (const end = a + TAPS; a < end; a++, i++) y += x[i] * t[a]; return y; }
/** Moves the pitch of a finished note, as a hand does that pulls the string. cents: the pitch at each time in seconds. Each place between two samples comes from the 14 around it. */
export function bent(data, rate, cents) {
  const n = data.length, x = padded(data), t = kernel(1.02), y = new Float32Array(n), hop = 128, last = (n - 1) * PHASES; let p = 0, v = 2 ** (cents(0) / 1200) * PHASES;
  for (let i = 0; i < n && p < last; i += hop) { const w = 2 ** (cents((i + hop) / rate) / 1200) * PHASES; slip(x, y, i, Math.min(n, i + hop), p, v, (w - v) / hop, last, t); p += hop * v + (w - v) * (hop - 1) / 2; v = w; } return y;
}
function slip(x, y, from, to, p, v, dv, last, t) {
  for (let j = from; j < to && p < last; j++) {
    const q = p | 0, i = ((q / PHASES) | 0) + 1, a = q % PHASES * TAPS; y[j] = x[i] * t[a] + x[i + 1] * t[a + 1] + x[i + 2] * t[a + 2] + x[i + 3] * t[a + 3] + x[i + 4] * t[a + 4] + x[i + 5] * t[a + 5] + x[i + 6] * t[a + 6] + x[i + 7] * t[a + 7] + x[i + 8] * t[a + 8] + x[i + 9] * t[a + 9] + x[i + 10] * t[a + 10] + x[i + 11] * t[a + 11] + x[i + 12] * t[a + 12] + x[i + 13] * t[a + 13];
    p += v; v += dv;
  }
}
