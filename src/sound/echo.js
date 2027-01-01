// The delay from the loudspeaker to the microphone of the same device. The page plays the clicks of a count and hears them itself. No page and no clock, so that node can test it.
// What comes out is the way out, the way through the air and the way in, all in one. That is exactly what a note has behind it when somebody plays with the band and the microphone hears it.
// core/delay.js has another number: how late a visitor taps with a sound.
import FFT from './fft.js';

const TOGETHER = .004 /* seconds that the clicks may lie apart */, CLEAR = 1.6 /* times that the match must be higher than all others */, EQUAL = .0002 /* seconds: clicks so near each other are no chance, also when somebody talks or counts aloud and the match is not clear. Only a hum fits in many places so well */, RAMP = .005 /* seconds: a hum that begins and ends at once would be a click */, LEAST = .01 /* of the loudest frequency: what is softer tells nothing */;
/**
 * Looks for the same sound several times in a record. wave: the sound. times: when it was played, in seconds of the record. most: the longest delay it looks for. Shorter than the time between two clicks, else one click fits the next one.
 * Returns { by, ok, spread, clear }. by: seconds. spread: how far the delays of the single clicks are apart. clear: how many times higher the match is than all others. ok is false when one cannot trust it: headphones, a silent phone, much noise, or a browser that takes the sound of the page away.
 */
export function delayFrom(record, rate, { wave, times, most }) {
  const n = Math.round(most * rate), span = n + wave.length; let size = 1; while (size < span + wave.length) size *= 2;
  const f = new FFT(size), spec = l => { const a = new Array(2 * size).fill(0), o = f.createComplexArray(); for (let i = 0; i < l.length; i++) a[2 * i] = l[i]; f.transform(o, a); return o; }, C = spec(wave), power = Float64Array.from({ length: size }, (_, i) => C[2 * i] ** 2 + C[2 * i + 1] ** 2), loud = power.reduce((a, v) => Math.max(a, v), 0), sum = new Float64Array(n), each = [];
  for (const t of times) {
    const from = Math.round(t * rate), x = record.slice(from, from + span), ramp = RAMP * rate; for (let i = 0; i < ramp; i++) { x[i] *= i / ramp; x[x.length - 1 - i] *= i / ramp; } const X = spec(x); for (let i = 0; i < 2 * size; i += 2) { const re = X[i] * C[i] + X[i + 1] * C[i + 1], im = X[i + 1] * C[i] - X[i] * C[i + 1], half = i < size ? 2 / (power[i / 2] + LEAST * loud) : 0 /* each frequency counts alike: a wood block rings on one tone, and without this it would fit 8 ms too early as well */; X[i] = re * half; X[i + 1] = im * half; }
    const y = f.createComplexArray(), e = new Float64Array(n); let top = 1e-12; f.inverseTransform(y, X); for (let i = 0; i < n; i++) { e[i] = Math.hypot(y[2 * i], y[2 * i + 1]); top = Math.max(top, e[i]); } /* the height of the match, without its waves */ for (let i = 0; i < n; i++) sum[i] += e[i] / top; each.push(e);
  }
  let best = 0; for (let i = 0; i < n; i++) if (sum[i] > sum[best]) best = i; const reach = Math.round(.012 * rate); for (let i = Math.max(1, best - reach); i < best; i++) if (sum[i] > .5 * sum[best] && sum[i] >= sum[i - 1] && sum[i] >= sum[i + 1]) { best = i; break; } // the straight way comes before the echo of a wall, even when that is louder
  const near = Math.round(.004 * rate), at = place => each.map(e => { let k = Math.max(0, place - near); for (let i = k; i < Math.min(n, place + near); i++) if (e[i] > e[k]) k = i; return k; }), apart = l => (Math.max(...l) - Math.min(...l)) / rate, tops = at(best), middle = [...tops].sort((a, b) => a - b)[tops.length >> 1]; let other = -1; for (let i = 0; i < n; i++) if (Math.abs(i - best) > .06 * rate && !(sum[i] <= sum[other])) other = i;
  const spread = apart(tops), clear = sum[best] / (sum[other] || 1e-9); return { by: middle / rate, ok: clear > CLEAR ? spread < TOGETHER : spread < EQUAL && apart(at(other)) > EQUAL, spread, clear };
}

const THIN = 8000 /* samples in a second are enough here */, FROM = 300, UP = 3600 /* Hz: what a small loudspeaker plays well */, WAYS = .35 /* seconds to both sides */, SIDE = .02 /* seconds around the best place that are still the same place */;
/**
 * Has the delay changed while the band plays? mic, band: the same stretch of time, the second one as it should arrive with the delay that was known. Whole music tells the place better than a click, also under a player, because nobody plays each wave of the band.
 * Returns { by, clear }. by: so many seconds later than thought the band came. clear: how many times better this place fits than all others: without the band it was never 2 in our trials.
 */
export function moved(mic, band, rate) {
  const k = Math.floor(rate / THIN), r = rate / k, n = Math.floor(mic.length / k), most = Math.round(WAYS * r); let size = 1; while (size < n + most) size *= 2;
  const f = new FFT(size), a = new Array(2 * size).fill(0), z = f.createComplexArray(), y = f.createComplexArray(), x = new Array(2 * size).fill(0); for (let i = 0; i < n * k; i++) { const o = 2 * Math.floor(i / k), w = Math.sin(Math.PI * i / (n * k)) ** 2 /* without soft edges the two cuts would fit each other */; a[o] += w * mic[i]; a[o + 1] += w * band[i]; } f.transform(z, a); // one sound is the real part and the other one the imaginary part, so one transform is enough for both
  for (let i = Math.ceil(FROM / r * size); i < UP / r * size; i++) { const p = 2 * i, q = 2 * (size - i), mr = z[p] + z[q], mi = z[p + 1] - z[q + 1], br = z[p + 1] + z[q + 1], bi = z[q] - z[p], re = mr * br + mi * bi, im = mi * br - mr * bi, h = Math.hypot(re, im) /* each frequency counts alike */; if (h) { x[p] = re / h; x[p + 1] = im / h; } }
  f.inverseTransform(y, x); const fit = i => { const o = 2 * ((i + size) % size); return Math.hypot(y[o], y[o + 1]); }; let best = 0, other = 1e-9; for (let i = -most; i <= most; i++) if (fit(i) > fit(best)) best = i; for (let i = -most; i <= most; i++) if (Math.abs(i - best) > SIDE * r) other = Math.max(other, fit(i)); return { by: best / r, clear: fit(best) / other };
}
