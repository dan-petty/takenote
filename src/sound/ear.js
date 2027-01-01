// Hears which note somebody plays, and when it began. No page, no microphone and no clock: it gets blocks of samples and gives events, so that node can test it.
// The pitch comes from the autocorrelation of a window (P. Boersma, 1993), made with a Fourier transform. So the sound of the band can be taken out of the spectrum before, when the caller has it.
import { hz as hzOf } from '../core/music.js';
import FFT from './fft.js';
import { keyOf } from './tone.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), dB = p => 10 * Math.log10(p + 1e-13), hann = n => Float64Array.from({ length: n }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * (i + .5) / n)), mean = l => l.reduce((a, v) => a + v, 0) / l.length;

const KEEP = 128 /* short spectra, .7 s */, WIDE = 2048 /* samples of the window for problems.js, 85 ms or more */;
// How periodic a sound must be to be a tone (1 is perfectly), how far the expected note is ahead of the others, and what each octave down costs, because two periods are a period too: the second number is for a whistle. With the rest of a band between them, two of its periods fit better than one.
const CLEAR = .5, BONUS = .1, COST = [.02, .1];
const QUIET = -85 /* dB of full scale: below it nothing counts. It is so low because a phone makes its microphone no louder when the page does not want it */, OVER = 7 /* dB above the noise of the room */;
const LEFT = -4 /* dB: what is left when the band is taken out must be at least so loud beside the band, else it is only a rest of the band */, ALONE = [10, -10] /* dB: or so much louder than the band at the places of its own partials, and then only so loud beside all of it. Where the band has little, this is the player, also when the band is louder elsewhere */, BESIDE = .03 /* of a pitch: so far beside it lies the strongest place of a partial, when it slides or when something else sounds too */;
const NEAR = .4 /* seconds around its time in which a note is expected */, AGAIN = [4.5, 9] /* dB: so much louder a tone must become to be a new note, when the same note is expected now, and when not */;

/**
 * An ear. rate: samples in a second. low, high: the MIDI numbers to look for. sways: true for voices, which move by up to a half step around their note: then the pitch is the mean of a longer time. pure: true for a whistle. It is one partial and nothing else, so a tone below it is seldom his. Who is tuned higher or lower than 440 Hz gets expected notes that are no whole numbers.
 * expected: [{ t, midi }], t in seconds of the samples: the first sample is at 0.
 * push(block, band): the next samples, any number of them. band: what the loudspeaker plays at the same time, if the caller knows it, moved by the delay from the loudspeaker to the microphone. Returns the notes that became clear: [{ at, note, cents, sure, same, instead }].
 *   at: seconds, when the note began. note: the MIDI number that sounds. cents: how far it is above this note, or below it when negative. sure: 0 to 1. same: it is the same note once more, with a new tongue, bow or syllable. instead: true when this is the event before once more, with a better name: the player slid into the note, and now he is there. Forget the event with the same `at`.
 * frame(f): hears each window, as problems.js needs it.
 * now: { note, cents, sure, level, band, noise } of the last window, for a needle and a lamp. band: the loudness of the band in the microphone, and for a tone that stands alone only the one at its own places. time: the seconds until now.
 */
export function ear({ rate = 48000, low = 45, high = 90, sways = false, pure = false, expected = [], frame = null } = {}) {
  // Low instruments need long windows and no high frequencies, so 48000 samples in a second become 12000 for them, and 24000 for the others. Then the steps last 10.7 ms, the short windows 21 ms and their steps 5.3 ms. Other rates are halved as often as they need: a Bluetooth microphone may give 16000.
  const once = Math.max(0, Math.round(Math.log2(rate / 24000))), deep = hzOf(high + 1) * 16 < rate / 2 ** once / 2, halves = once + (deep ? 1 : 0), own = rate / 2 ** halves, unit = deep ? 64 : 128, HOP = 2 * unit, SHORT = 4 * unit, FINE = unit, N = (4.6 * own / hzOf(low) > 8 * unit ? 16 : 8) * unit, minLag = Math.max(4, Math.floor(own / hzOf(high + 1))), maxLag = Math.min(Math.floor(N * .6), Math.ceil(own / hzOf(low - 1.5)));
  const long = spectrum(N, 2 * N), short = spectrum(SHORT, SHORT), wide = frame && spectrum(WIDE, WIDE), thin = thinner(halves), thinBand = thinner(halves), mic = new Float64Array(8192), other = new Float64Array(8192), like = new Float64Array(maxLag + 2), shape = long.lags(long.window).slice(0, maxLag + 2);
  const fine = Array.from({ length: KEEP }, () => new Float64Array(SHORT / 2 + 1)); let count = 0, fines = 0, looks = 0, given = false, floor = null, clear = false /* was there a tone in the last window, also one that the band hides? */, track = [], tone = null, before = null, out = [], now = { note: null, cents: 0, sure: 0, level: -120, band: -120, noise: -120 };
  const lowest = Math.floor(.75 * hzOf(low) * 2 * N / own), highest = Math.min(N + 1, Math.ceil(Math.max(4500, 2.5 * hzOf(high)) * 2 * N / own)) /* 8000 samples have nothing above 4000 Hz */; // what lies outside tells nothing of the note: steps on the floor, hum, a hi-hat
  const removers = () => [remover(N + 1, HOP / own, lowest, highest), remover(SHORT / 2 + 1, FINE / own)]; let [away, awayFast] = removers();
  const time = () => count / own, near = t => expected.filter(e => Math.abs(e.t - t) < NEAR), at = n => (n - (N / 2)) / own, fineAt = k => (k * FINE - SHORT / 2) / own; // the middle of a window

  /**
   * How a note climbs in the short windows from second a to b: { at, by, steep }. by: dB from the softest moment before to the loudest one after it. It is the mean of the partials, each in dB: a new tongue lifts all of them, and vibrato lifts some while others fall.
   * at: when its loudness is 12 dB below the top, or half of the way up when it was not so soft before. fall: dB that it fell before: without a fall there was no new tongue.
   */
  function climb(midi, a, b) {
    const w = own / SHORT, f = hzOf(midi), k0 = Math.max(fines - KEEP + 1, 1, Math.floor((a * own + SHORT / 2) / FINE)), k1 = Math.min(fines, Math.ceil((b * own + SHORT / 2) / FINE)), n = k1 - k0 + 1, none = { at: null, by: 0, fall: 0, steep: 0 }; if (n < 4) return none;
    const rows = []; for (let h = f; h < Math.min(6000, own / 2 - 2 * w) && rows.length < 14; h += f) { const i = Math.round(h / w), row = new Float64Array(n); let high = 0; for (let k = 0; k < n; k++) { const p = fine[(k0 + k) % KEEP]; row[k] = i > 1 ? p[i - 1] + p[i] + p[i + 1] : p[i] + p[i + 1]; high = Math.max(high, row[k]); } rows.push({ row, high }); }
    const loud = new Float64Array(n);
    const most = Math.max(...rows.map(r => r.high)); if (!(most > 0)) return none; const l = new Float64Array(n); let m = 0; for (const { row } of rows) for (let k = 0; k < n; k++) loud[k] += row[k]; for (let k = 0; k < n; k++) loud[k] = dB(loud[k]); for (const { row, high } of rows) if (high > most * .003) { m++; for (let k = 0; k < n; k++) l[k] += dB(row[k] / high + 1e-4); } for (let k = 0; k < n; k++) l[k] /= m;
    let best = none; for (let i = 1; i < n; i++) { let dip = i, high = i; for (let j = Math.max(0, i - 12); j <= i; j++) if (l[j] <= l[dip]) dip = j; for (let j = i; j < Math.min(n, i + 9); j++) if (l[j] > l[high]) high = j; const by = l[high] - l[dip]; if (by <= best.by + .01) continue; let end = dip; for (let k = dip; k < Math.min(n, dip + 24); k++) if (loud[k] > loud[end]) end = k; const line = Math.max(loud[end] - 12, (loud[end] + loud[dip]) / 2); let j = dip; while (j < end && loud[j] < line) j++; const part = j > dip ? clamp((line - loud[j - 1]) / (loud[j] - loud[j - 1] || 1), 0, 1) : 1; let fall = 0; for (let k = 0; k < dip; k++) fall = Math.max(fall, l[k] - l[dip]);
      best = { at: fineAt(k0 + j - 1 + part) + .004, by, fall, steep: (l[Math.min(n - 1, dip + 6)] - l[dip]) / by }; }
    return best;
  }
  /** How loud a tone of f Hz is, and how loud the band is at the places of its partials. Both in dB. */
  function places(p, f) { const w = own / 2 / N; let tone = 0, band = 0; for (let h = 1; h < 12 && h * f / w < highest; h++) { const at = Math.round(h * f / w), far = Math.max(1, Math.round(BESIDE * at)); let k = at; for (let i = at - far; i <= at + far; i++) if (p[i] > p[k]) k = i; for (let i = k - 2; i <= k + 2 && i < highest; i++) { tone += p[i]; band += away.part[i]; } } return [tone, band].map(v => dB(v / N / long.sum)); }
  /** One long window: the period of the sound, with the expected notes a little ahead. */
  function look() {
    looks++; const t = at(count), p = long.power(mic, count), q = given ? long.power(other, count, true) : null; for (const l of q ? [p, q] : [p]) { l.fill(0, 0, lowest); l.fill(0, highest); } const gone = given ? dB(away(p, q) / N / long.sum) : -120; const r = long.fromPower(p), level = dB(r[0] / long.sum), want = near(t).map(e => e.midi);
    const seen = { t, level, band: gone, midi: null, v: 0 }; floor = floor === null ? Math.max(QUIET, Math.min(level, -50)) : level < floor ? floor + .3 * (level - floor) : clear ? floor : Math.min(floor + .02, -35); /* a tone is no noise: while it sounds the noise of the room is not learned, or a soft one without a pause would go under in it. So it is also for a tone that the band hides */
    let band = gone; clear = false; if (r[0] > 0 && level > QUIET) {
      for (let i = 1; i <= maxLag + 1; i++) like[i] = r[i] / r[0] / shape[i] * shape[0]; const peaks = [];
      for (let i = minLag; i <= maxLag; i++) if (like[i] > .3 && like[i] >= like[i - 1] && like[i] > like[i + 1]) { const [lag, v] = top(like, i), midi = keyOf(own / lag); peaks.push({ lag, v, midi, score: v - COST[+pure] * Math.log2(lag / minLag) }); }
      for (const q of peaks) if (want.some(m => Math.abs(m - q.midi) < .7) && !peaks.some(o => { const n = q.lag / o.lag; return n > 1.5 && Math.abs(n - Math.round(n)) < .07 && o.v > q.v - .012; })) q.score += BONUS; // a part of the period fits as well: then the note is higher, and the expected one gets no help. Ten periods of a whistle are a low note too
      const best = peaks.reduce((a, b) => (b.score > (a?.score ?? 0) ? b : a), null); clear = best?.v >= CLEAR;
      if (clear && level > floor + OVER) { let { lag } = best; for (let n = 2; n <= 8 && (n + .5) * best.lag < maxLag; n++) { const i = Math.round(lag * n); let k = i; for (let j = i - 2; j <= i + 2; j++) if (like[j] > like[k]) k = j; if (like[k] < .8 * best.v || Math.abs(k - i) > 2) break; const [l] = top(like, k); if (Math.abs(l / n / best.lag - 1) > .015) break; lag = l / n; } const [mine, there] = given ? places(p, own / lag) : [0, -120], alone = mine > there + ALONE[0]; if (alone) band = there; if (level > gone + (alone ? ALONE[1] : LEFT)) { seen.midi = keyOf(own / lag); seen.v = Math.min(1, best.v); } }
    }
    frame?.({ t, hz: seen.midi === null ? 0 : hzOf(seen.midi), clear: seen.v, db: level, band: gone, look: () => [wide.power(mic, count).map(v => v * 2 / WIDE / wide.sum), own / WIDE] }); track.push(seen); if (track.length > 64) track.shift(); follow(); const note = seen.midi === null ? null : Math.round(seen.midi); now = { note, cents: note === null ? 0 : Math.round(100 * (seen.midi - note)), sure: seen.v, level, band, noise: floor };
  }
  /** Joins windows to notes. A new note begins with a new pitch, or with a tongue, a bow or a syllable: then its partials become louder in a moment. */
  function follow() {
    const last = track.at(-1), t = last.t;
    if (!tone) { const l = track.slice(-3); if (l.every(s => s.midi !== null) && spread(l) < (sways ? 1.6 : .6)) begin(l[0].t, l); return; }
    if (last.midi === null) { if (++tone.gone > 3) { say(true); before = tone.note; tone = null; } return; }
    tone.gone = 0; tone.all.push(last); const n = sways ? 12 : 3, fresh = track.slice(-n), old = tone.midi;
    if (t - tone.at > .11 && looks & 1) { // louder in a moment? Each second window is enough to see it.
      const c = (Math.abs(old - last.midi) < .2 ? [old] : [old, last.midi]).map(m => climb(m, Math.max(tone.at + .03, t - .3), t + .02)).reduce((a, b) => (b.by > a.by ? b : a)), soon = expected.some(e => Math.abs(e.t - c.at) < .2 && e.t - tone.at > .15);
      const least = AGAIN[soon ? 0 : 1] + (sways ? 3 : 0) + (given && last.band > last.level - 15 ? (soon ? 1.5 : 5) : 0); /* vibrato makes a voice louder and softer as well, and so does a band that is not taken out perfectly */ if (c.by > least && c.fall > .7 * least && c.steep > .3 && c.at - tone.at > .09 && c.at < t - .015) { say(true); before = tone.note; return begin(c.at, track.filter(s => s.midi !== null && s.t > c.at), true, null, clamp((c.by - 2) / 10, .3, 1)); }
    }
    if (tone.all.length >= n + (sways ? 4 : 0) && fresh.every(s => s.midi !== null)) { // another pitch?
      const m = mean(fresh.map(s => s.midi)), apart = Math.abs(m - old), known = expected.some(e => Math.abs(e.t - t) < .5 && Math.abs(e.midi - m) < .5); if (apart > (sways && !known ? 1.2 : .62) && (sways ? fresh.slice(-5).every(s => Math.abs(s.midi - m) < Math.abs(s.midi - old)) : spread(fresh) < .5 && fresh.every(s => Math.abs(s.midi - old) > .55))) { const young = !tone.told && ripe(tone.all.slice(0, -n)).length < 3; if (!young) { tone.all.splice(-n); say(true); before = tone.note; } return begin(fresh.find(s => Math.abs(s.midi - m) < Math.abs(s.midi - old))?.t ?? fresh[0].t, fresh, false, young ? tone.at : null); }
    }
    tone.midi = middle(tone); say(false);
  }
  const spread = l => { let a = Infinity, b = -Infinity; for (const { midi } of l) { a = Math.min(a, midi); b = Math.max(b, midi); } return b - a; };
  /** The windows that lie inside a note and not across its beginning. */
  const ripe = (l, o = tone) => l.filter(s => s.t > o.at + .35 * N / own + .02);
  const middle = o => { const r = ripe(o.all, o), l = (r.length ? r : o.all).slice(sways ? 0 : -24).map(s => s.midi); return sways ? mean(l) : l.sort((a, b) => a - b)[l.length >> 1]; };
  /** from: about when. exact: it is already known. first: a note that lasted only a moment was the attack of this one, and it began there. */
  function begin(from, all, exact, first = null, sharp = 1) { const m = all.length ? all.at(-1).midi : tone?.midi, c = exact ? null : climb(m, from - .6 * N / own - .03, time()), at = exact ? from : c.by > 5 ? c.at : first ?? from; tone = { at, midi: m, gone: 0, all: [...all], told: false, note: null, sharp }; tone.midi = middle(tone); say(false); }
  /** The name of a pitch: that of an expected note when it is near enough, else the nearest one. */
  const nameOf = midi => { const o = tone, near = expected.filter(e => Math.abs(e.t - o.at) < NEAR).map(e => e.midi).filter(m => Math.abs(m - midi) < .62).sort((a, b) => Math.abs(a - midi) - Math.abs(b - midi))[0]; return { note: Math.round(near ?? midi), fits: near !== undefined }; };
  const steady = l => l.length >= 8 && spread(l.slice(-8)) < (sways ? 1.2 : .3); // .09 s of the same pitch
  /** Tells a note once: at once when it is the expected one. When it is not, the pitch must stand still first, because beginners often slide into a note from below. A note that never stands still is told with little `sure`. */
  function say(over) {
    const o = tone; if (o.told) return settle(); const l = ripe(o.all, o), k = l.length; if (k < 4) return; const midi = sways || k >= 24 ? o.midi : mean(l.slice(-4).map(s => s.midi)), { note, fits } = nameOf(midi), still = spread(l.slice(-4)) < (sways ? .3 : .45), free = !expected.some(e => Math.abs(e.t - o.at) < NEAR), calm = steady(l);
    if (!(over || k >= 40 || (k >= 14 && calm) || (still && (fits || free)))) return; o.told = true; o.note = note; o.said = midi; const v = mean(l.map(s => s.v)), sharp = o.sharp * (fits || calm || free ? 1 : .45);
    out.push({ at: o.at, note, cents: Math.round(100 * (midi - note)), sure: +(clamp((v - .4) / .5, 0, 1) * sharp).toFixed(2), same: before === note });
  }
  /** Somebody slid into the note for so long that the slide had a name already. Where the pitch stands still now, there is the note: it is told once more, with instead: true. */
  function settle() {
    const o = tone, l = o.all.slice(-8); if (sways || track.at(-1).t - o.at > .6 || !steady(l)) return; const m = mean(l.map(s => s.midi)), { note } = nameOf(m); if (note === o.note || Math.abs(m - o.said) < .35) return;
    o.note = note; o.said = m; out.push({ at: o.at, note, cents: Math.round(100 * (m - note)), sure: +clamp((mean(l.map(s => s.v)) - .4) / .5, 0, 1).toFixed(2), same: false, instead: true });
  }

  return {
    push(block, band) {
      given = !!band; for (let i = 0; i < block.length; i++) { const s = thin(block[i]), b = band ? thinBand(band[i]) : 0; if (s === null) continue; mic[count & 8191] = s; other[count & 8191] = b || 0; count++; if (count % FINE === 0) { fines++; const p = short.power(mic, count); if (given) awayFast(p, short.power(other, count, true)); fine[fines % KEEP].set(p); } if (count % HOP === 0 && count >= N) look(); }
      const l = out; out = []; return l;
    },
    /** The band came at other times than the caller thought. So what the ear learned of its loudness is wrong, and it learns it again. */
    learn() { [away, awayFast] = removers(); },
    /** The last note, when the piece is over. */
    end() { if (tone) say(true); tone = null; const l = out; out = []; return l; },
    get now() { return now; }, get time() { return count / own; }, get window() { return N / own; },
  };
}

/** The top of the parabola through three points: [place, height]. */
function top(l, i) { const a = l[i - 1], b = l[i], c = l[i + 1], d = a - 2 * b + c, x = d < 0 ? clamp(.5 * (a - c) / d, -.5, .5) : 0; return [i + x, b - .25 * (a - c) * x]; }
/** Halves the rate so many times: a low-pass of 31 values, and each second sample. Returns null for the others. */
function thinner(times) { if (!times) return v => v; const n = 31, h = hann(n + 1).slice(0, n).map((w, i) => { const x = i - 15; return (x ? Math.sin(Math.PI * x * .46) / (Math.PI * x) : .46) * (.54 + .46 * Math.cos(Math.PI * x / 15.5)); }), sum = h.reduce((a, v) => a + v, 0), line = new Float64Array(64), next = thinner(times - 1); let k = 0; for (let i = 0; i < n; i++) h[i] /= sum; return v => { line[k & 63] = v; k++; if (k & 1) return null; let s = 0; for (let i = 0; i < n; i++) s += h[i] * line[(k - 1 - i) & 63]; return next(s); }; }
/** Windows of n samples, made longer with silence to `size`, and their spectra. */
function spectrum(n, size) {
  const f = new FFT(size), half = size / 2, window = hann(n), line = new Float64Array(size), spec = new Float64Array(2 * size), back = new Float64Array(2 * size), kinds = [new Float64Array(half + 1), new Float64Array(half + 1)]; let sum = 0; for (const w of window) sum += w * w;
  const power = p => { f.realTransform(spec, line); for (let i = 0; i <= half; i++) p[i] = spec[2 * i] ** 2 + spec[2 * i + 1] ** 2; return p; }, lagsOut = new Float64Array(half);
  /** The autocorrelation, from the power of each frequency. The power is real and even, so the way back is the same transform. */
  const fromPower = p => { for (let i = 0; i <= half; i++) { line[i] = p[i]; if (i && i < half) line[size - i] = p[i]; } f.realTransform(back, line); for (let i = 0; i < half; i++) lagsOut[i] = back[2 * i] / size; return lagsOut; };
  return { window, sum, fromPower, power(ring, end, second) { for (let i = 0; i < n; i++) line[i] = window[i] * ring[(end - n + i) & 8191]; line.fill(0, n); return power(kinds[second ? 1 : 0]); }, lags(x) { for (let i = 0; i < size; i++) line[i] = i < n ? x[i] : 0; return Float64Array.from(fromPower(power(kinds[0]))); } };
}
/**
 * Takes the band out of a spectrum. It learns by itself how loud each frequency comes from the loudspeaker to the microphone, from its first sound on. The player only adds to it, so the lower values of the last seconds are those of the band alone. The echo of the room fades slowly after the band.
 * Returns a function (power of the microphone, power of the band) that changes the first one and returns the power of the band in all of them. part: the power of the band in each one.
 */
function remover(bins, step, from = 0, to = bins) {
  const gain = new Float64Array(bins).fill(-1), usual = new Float64Array(bins), smooth = new Float64Array(bins), fade = 10 ** (-6 * step / .4), times = new Uint16Array(bins), WIDE = Math.max(4, bins >> 5), PIECE = Math.max(1, WIDE >> 3), MORE = 3, SMALL = .03, part = new Float64Array(bins), RISE = 10 ** (.5 * step), FALL = 10 ** (-1.2 * step) /* 5 and 12 dB in a second: so it stands where three in ten values are lower */; let turn = 0, most = 1e-9;
  return Object.assign((p, b) => {
    let gone = 0; most *= 1 - step / 20; for (let i = from; i < to; i++) if (b[i] > most) most = b[i];
    for (let i = from; i < to; i++) { const s = smooth[i] = Math.max((b[i] + (i ? b[i - 1] : 0) + (i + 1 < bins ? b[i + 1] : 0)) / 3, smooth[i] * fade); if (s < 1e-4 * most || !(p[i] > 0)) continue; const now = p[i] / s, n = ++times[i], first = n < 8, quick = first || now < .1 * gain[i]; gain[i] = gain[i] < 0 || (first && now < gain[i]) ? now : quick ? gain[i] * (now / gain[i]) ** .1 : gain[i] * (now > gain[i] ? RISE : FALL) ** (n < 150 ? 8 : 1); if (times[i] > 6e4) times[i] = 100; } // only where the band is loud it tells something. It learns quickly in the first second and a half, because the player may begin together with the band
    for (let i = (turn++ & 15) * PIECE; i < bins; i += 16 * PIECE) { const l = []; for (let k = Math.max(0, i - WIDE); k <= Math.min(bins - 1, i + WIDE); k += PIECE) if (gain[k] >= 0) l.push(gain[k]); usual.fill(l.length ? l.sort((a, b) => a - b)[l.length >> 1] : 0, i, i + PIECE); } // no frequency is much louder than its neighbors: that would be the player. A sixteenth of it each time, so that no block costs much more than the others
    let all = 0; for (let i = from; i < to; i++) { all += p[i]; gone += part[i] = smooth[i] < 1e-4 * most ? 0 : Math.min(gain[i] < 0 ? usual[i] : gain[i], 6 * usual[i]) * smooth[i]; }
    if (gone > SMALL * all) for (let i = from; i < to; i++) if (part[i]) p[i] = Math.max(p[i] - MORE * part[i], .001 * p[i]); return gone; // a soft band does no harm, and to take it out would only cut into the tone
  }, { part });
}
