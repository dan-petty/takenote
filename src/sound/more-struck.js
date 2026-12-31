// Calculated voices of drums without a body, of glass and steel that are rubbed, of a steel sheet that is shaken, and of the lion's roar.
// Pure arithmetic without browser code, so that node can test it. The measures come with each instrument from data/sounds.json.
import { recipe } from './acoustic.js';
import { clamp, dice, level, ringing, steady, tap } from './tone.js';

const fall = (data, n) => { n = Math.min(n, data.length); for (let i = 0; i < n; i++) data[data.length - 1 - i] *= Math.sin(i / n * Math.PI / 2) ** 2; return data; };
const rise = (data, n) => { for (let i = 0; i < n; i++) data[i] *= i / n; return data; };

/**
 * A bell, a rod or a skin that is struck once: { data }. tones: [times the note, dB, share of the time]. t60: seconds until a tone of the share 1 is 60 dB weaker, for a note of 440 Hz; size: how much longer the lower ones ring.
 * hard: Hz above which the hammer does not reach. pair: cents between the two halves of each tone, because no bell is perfectly round: it makes the tone beat. knock: { db, at, time }: the noise of the blow.
 */
export function rung({ rate, note = 69, hz, force = .8, tones, t60 = 4, size = .6, hard = 6000, pair = 0, knock = null, longest = 5, seed = 1, lufs = -20 }) {
  const roll = dice(seed * 101 + note), top = hard * (.55 + .56 * force), list = [];
  for (const [times, db, share = 1] of tones) { const f = hz * times, d = db - 10 * Math.log10(1 + (f / top) ** 3), t = t60 * share * (440 / hz) ** size; list.push({ hz: f, db: d, t60: t, phase: roll() * 6.28 }); if (pair) list.push({ hz: f * 2 ** (pair / 1200), db: d - 7, t60: t, phase: roll() * 6.28 }); }
  const data = rise(ringing(list, rate, clamp(Math.max(...list.map(p => p.t60)) * .8, .4, longest), -62), Math.round(.0008 * rate));
  if (knock) tap(data, rate, { q: .8, time: .02, ...knock, seed: note + seed }); return { data: level(fall(data, Math.round(Math.min(.6 * rate, data.length * .4))), rate, { lufs, gate: true }) };
}

/** Glass or steel that a wet finger or a bow rubs: { data, loop }. shape: dB of harmonics 1, 2, 3 ... The tone needs time to wake up. hiss: { db }: the finger or the hair on the rim. */
export function rubbed({ rate, note = 69, hz, force = .8, shape = [0, -40], attack = .25, scoop = 0, hiss = { db: -48 }, wobble = null, drift = 2, alive = 1.5, seconds = 2.6, seed = 1, lufs = -20 }) {
  const n = shape.length, lean = (force - .8) * 14; return steady({ rate, hz, seconds, seed: seed * 131 + note, lufs, attack, late: .1, scoop, wobble, drift, alive, pulse: .2, hiss: hiss && { at: clamp(hz * 1.6, 700, 5000), q: .5, ...hiss }, strength: (f, k) => (k <= n ? shape[k - 1] : shape[n - 1] - 8 * (k - n)) + (k > 1 ? lean : 0) });
}

/** A sound of half of the rate at the full rate: noise needs nothing above 12 kHz, and it is ready in half of the time. */
const twice = x => { const y = new Float32Array(2 * x.length); for (let i = 0; i < x.length; i++) { y[2 * i] = x[i]; y[2 * i + 1] = i + 1 < x.length ? .5 * (x[i] + x[i + 1]) : x[i]; } return y; };
let pool = null;
/** Noise around a frequency that moves: adds it to data. at(t), gain(t): Hz and strength at t seconds. turns: 2 for a loop: the first turn only wakes the filter up, so the noise fits its own start. */
function rush(data, rate, { at, gain, q, seed, turns = 1 }) {
  if (!pool) { const r = dice(77); pool = Float32Array.from({ length: 65536 }, () => r() + r() - 1); } const white = pool, skip = seed * 9973 & 65535, n = data.length; let u = 0, v = 0, a = 0, b = 0, c = 0, loud = 0;
  for (let turn = turns; turn > 0; turn--) for (let i = 0; i < n; i++) {
    if (i % 32 === 0) { const t = i / rate, f = Math.min(at(t), rate * .4), g = Math.tan(Math.PI * f / rate); a = 1 / (1 + g * (g + 1 / q)); b = g * a; c = g * b; loud = gain(t) * Math.sqrt(rate / f / q) * .8; } // as strong at each frequency
    const x = white[(i + skip) & 65535] - v, band = a * u + b * x, low = v + b * u + c * x; u = 2 * band - u; v = 2 * low - v; if (turn === 1) data[i] += band * loud;
  }
  return data;
}
/** A large thin sheet of steel that a hand shakes: { data }. Slow waves break up into many small ones: first the rumble, then the crackle. low: Hz of the lowest tones. shakes: in a second. */
export function sheet({ rate, force = .8, low = 34, shakes = 5.5, seconds = 4.5, seed = 1, lufs = -20 }) {
  const slow = rate / 2, n = Math.round(seconds * slow), roll = dice(seed), hand = t => (t < 1.3 ? .55 + .45 * Math.sin(2 * Math.PI * shakes * t) ** 2 : 1) * Math.min(1, t / .05), die = (t, from, half) => (t < from ? Math.sin(t / from * Math.PI / 2) : .5 ** ((t - from) / half)), bumps = Float64Array.from({ length: 64 }, () => .35 + 1.1 * roll()), rough = t => { const u = t * 9 % 63, i = Math.floor(u); return bumps[i] + (bumps[i + 1] - bumps[i]) * (u - i); };
  const data = ringing(Array.from({ length: 36 }, (_, i) => { const f = low * (1 + i * 1.05 + roll() * .7); return { hz: f, db: -4 - 7 * Math.log2(Math.max(1, f / 160)) + 6 * roll(), t60: clamp(6 * (100 / f) ** .5, 1.2, 6), phase: roll() * 6.28 }; }), slow, seconds, -44), top = data.reduce((a, v) => Math.max(a, Math.abs(v)), 0); for (let i = 0; i < n; i++) data[i] *= .5 / top * hand(i / slow);
  const add = (at, q, amp, from, half, s) => rush(data, slow, { at: () => at, q, seed: seed + s, gain: t => amp * die(t, from, half) * hand(t) * rough(t + s) }); add(75, .7, .8, .08, .9, 1); add(260, .6, .5, .15, .65, 2); add(1100, .5, .3 * force, .4, .42, 3); add(3300, .5, .22 * force ** 2, .55, .3, 4);
  return { data: level(fall(rise(twice(data), Math.round(.004 * rate)), Math.round(1.2 * rate)), rate, { lufs, gate: true }) };
}
/** A cord with rosin that is pulled through the skin of a drum: { data }. It sticks and slips, and each slip tugs at the skin. pulls: slips in a second at the start, the middle and the end. skin: the tones of the drum as [Hz, dB, seconds]. rough: how uneven the slips come, 0 to 1. */
export function roar({ rate, force = .8, pulls = [58, 92, 50], skin = [[88, 0, .09], [141, -3, .07], [190, -5, .06], [262, -8, .05], [430, -11, .035], [760, -17, .02], [1500, -26, .012]], rough = .16, seconds = 1.9, seed = 1, lufs = -20 }) {
  const n = Math.round(seconds * rate), roll = dice(seed), kicks = new Float32Array(n), data = new Float32Array(n), arc = t => { const x = t / seconds; return x < .4 ? pulls[0] + (pulls[1] - pulls[0]) * Math.sin(x / .4 * Math.PI / 2) : pulls[1] + (pulls[2] - pulls[1]) * ((x - .4) / .6) ** 1.4; };
  for (let t = .004; t < seconds; t += (1 + (roll() + roll() - 1) * 2 * rough) / arc(t)) { const x = t / seconds, a = Math.sin(Math.min(1, x / .18) * Math.PI / 2) * Math.cos(Math.max(0, (x - .55) / .45) * Math.PI / 2) ** 1.5 * (.6 + .8 * roll()), i = Math.floor(t * rate), w = Math.round(.0011 * rate / (.6 + .5 * force)); for (let j = 0; j < w && i + j < n; j++) kicks[i + j] += a * Math.sin(j / w * Math.PI) ** 2 / w * 20; }
  for (const [f, db, t60] of skin) { const r = 10 ** (-3 / (t60 * 3 * rate)), w = 2 * Math.PI * f / rate, a1 = 2 * r * Math.cos(w), a2 = r * r, g = 10 ** (db / 20) * Math.sin(w); let y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const y = kicks[i] * g + a1 * y1 - a2 * y2; y2 = y1; y1 = y; data[i] += y; } }
  return { data: level(fall(data, Math.round(.15 * rate)), rate, { lufs, gate: true }) };
}
export const moreStruck = { rung: recipe(rung), rubbed: recipe(rubbed), sheet: recipe(sheet), roar: recipe(roar) };
