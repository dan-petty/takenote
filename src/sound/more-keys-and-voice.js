// The prepared piano: a string with a thing on it has other partials than a free string, and this file calculates them. The arithmetic needs no browser, so that node can test it.
// recipes.js imports it: import { moreKeysAndVoice } from './more-keys-and-voice.js'; and then: recipes = { ...acoustic, ...electric, ...moreKeysAndVoice }.
import { clamp, dice, level, ringing, tap } from './tone.js';

/**
 * The partials of a string that carries a weight: [{ times, end, hit }]. weight: its mass as a share of the mass of the string. at: its place, hammer: where the hammer hits, both as a share of the length.
 * On both sides of the weight the string swings as a sine. A partial fits when both sines meet at the weight and their bend there can carry it: sin z = weight z sin(at z) sin((1 - at) z).
 * times: the pitch of the partial, as a multiple of the free string. end: how hard it pulls at the bridge. hit: how well the hammer reaches it.
 */
export function loaded({ weight, at, hammer = .12, count = 24 }) {
  const f = z => Math.sin(z) - weight * z * Math.sin(at * z) * Math.sin((1 - at) * z), out = [], step = .04;
  for (let z = .1, a = f(z); out.length < count && z < count * Math.PI; z += step) {
    const b = f(z + step); if (a * b < 0) {
      let p = z, q = z + step; for (let i = 0; i < 22; i++) { const m = (p + q) / 2; if (f(m) * a > 0) p = m; else q = m; } const k = (p + q) / 2, s = Math.sin(at * k), t = Math.sin((1 - at) * k), left = Math.abs(t) > Math.abs(s), A = left ? 1 : t / (s || 1e-9), B = left ? s / (t || 1e-9) : 1; // A sin(k x) before the weight, B sin(k (1 - x)) after it
      const part = (c, l) => c * c * (l / 2 - Math.sin(2 * k * l) / 4 / k), all = part(A, at) + part(B, 1 - at) + weight * (A * s) ** 2, hit = Math.abs(hammer < at ? A * Math.sin(k * hammer) : B * Math.sin(k * (1 - hammer)));
      out.push({ times: k / Math.PI, hit: hit / Math.sqrt(all), end: Math.abs(B) / Math.sqrt(all) });
    } a = b;
  } return out;
}

/** What Cage puts between the strings. grams: its weight. at: its place, as a share of the string from the damper. damp: how much sooner the sound ends, dull: the frequency above which it swallows the sound. buzz: dB of the loose metal that rattles. The weights are those of the kit in the John Cage Trust, and the places are those of the note C4 or near them. */
const THINGS = {
  bolt: { grams: 9, at: .58, damp: 1.6, dull: 6500, buzz: -24 }, screw: { grams: 4, at: .3, damp: 1.5, dull: 8000, buzz: -22 }, long: { grams: 17, at: .42, damp: 1.4, dull: 6000, buzz: -24 }, small: { grams: 3, at: .36, damp: 1.6, dull: 8000, buzz: -24 }, eye: { grams: 5, at: .45, damp: 1.5, dull: 7000, buzz: -20 }, nuts: { grams: 8, at: .33, damp: 1.7, dull: 9000, buzz: -9 },
  rubber: { grams: 4, at: .26, damp: 6, dull: 1000, buzz: null }, plastic: { grams: 1.5, at: .2, damp: 3.6, dull: 2400, buzz: null }, eraser: { grams: 11, at: .24, damp: 8, dull: 700, buzz: null },
};
const between = (t, note) => { const k = Object.keys(t).map(Number).sort((a, b) => a - b), n = k.length - 1; if (note <= k[0]) return t[k[0]]; if (note >= k[n]) return t[k[n]] * 2 ** ((k[n] - note) / 12); let i = 0; while (note > k[i + 1]) i++; return t[k[i]] * (t[k[i + 1]] / t[k[i]]) ** ((note - k[i]) / (k[i + 1] - k[i])); };

/** One note of a prepared piano: { data }. lengths: { note: mm of the string }. things: { note: 'bolt rubber' }, a key without an entry sounds as a normal piano. Metal sits between two of the three strings of a note, and each of them carries half of it. Rubber, plastic and the eraser touch all three. */
export function prepared({ rate, note, hz, force = .8, lengths, things = {}, longest = 3.2, seed = 1, lufs = -20 }) {
  const mm = between(lengths, note), own = (things[note] ?? '').split(' ').filter(Boolean).map(n => THINGS[n]), roll = dice(note + 1000 * seed), wide = clamp(1.25 - (note - 40) * .0075, .8, 1.35), mass = 7.85e-3 * Math.PI * (wide / 2) ** 2 * mm * (note < 41 ? 2.2 : 1), list = [], soft = 2200 * (.5 + .7 * force), many = note < 32 ? 1 : note < 41 ? 2 : 3, metal = own.filter(t => t.damp < 3); // the lowest strings are wound with copper
  for (let s = 0; s < many; s++) {
    const mine = own.filter(t => t.damp > 3 || (metal.indexOf(t) % 2 ? s > 0 : s < 2)), heavy = mine.reduce((a, t) => (t.grams > (a?.grams ?? 0) ? t : a), null), damp = mine.reduce((a, t) => Math.max(a, t.damp), 1), dull = mine.reduce((a, t) => Math.min(a, t.dull), 12000), tune = 2 ** ((s - 1) * .7 / 1200), K = clamp(Math.floor(8000 / hz), 5, 26);
    const set = heavy ? loaded({ weight: heavy.grams / 2 / mass, at: heavy.at + (roll() - .5) * .06, count: K }) : Array.from({ length: K }, (_, i) => ({ times: i + 1, hit: Math.SQRT2 * Math.abs(Math.sin((i + 1) * Math.PI * .12)), end: Math.SQRT2 }));
    for (const p of set) {
      const f = hz * tune * p.times * Math.sqrt(1 + 2.4e-5 * (650 / mm) ** 2 * p.times ** 2), db = 20 * Math.log10(p.hit * p.end + 1e-4) - 10 * Math.log10(1 + (f / soft) ** 4) - 10 * Math.log10(1 + (f / dull) ** 2) - Math.max(0, 14 * Math.log2(95 / f)), t60 = 7 / (1 + hz / 330) / (1 + f / 2600) / damp;
      if (f < rate * .42) list.push({ hz: f, db: db - (s ? 1.5 : 0), t60: Math.max(.09, t60), phase: roll() * 6.28 });
    }
    if (s < 2) for (const t of mine) if (t.buzz != null) for (let i = 0; i < 7; i++) list.push({ hz: 1500 + 5200 * roll(), db: t.buzz + (force - .8) * 18 - 5 * roll(), t60: .1 + .4 * roll(), at: .004 + .02 * roll(), phase: roll() * 6.28 }); // the thread and the nuts hit the string again and again
  }
  const top = Math.max(...list.map(p => p.db)); for (const [f, d, t] of [[92, -17, .2], [185, -15, .16], [330, -20, .1]]) list.push({ hz: f, db: top + d, t60: t }); // the wood
  const slow = Math.max(...list.map(p => p.t60)), long = clamp(slow * .8, .5, longest), data = ringing(list, rate, long, -56), rise = Math.round(.0012 * rate), n = Math.round(.35 * long * rate); for (let i = 0; i < rise; i++) data[i] *= i / rise;
  tap(data, rate, { db: top - (own.length ? 15 : 24), at: own.some(t => t.damp > 3) ? 420 : 1300, q: .7, time: .035, seed: note }); for (let i = 0; i < n; i++) data[data.length - 1 - i] *= Math.sin(i / n * Math.PI / 2) ** 2; return { data: level(data, rate, { lufs, gate: true }) };
}

const kept = new Map();
/** Starts a calculated note and returns the function that ends it. The last notes stay in memory. */
const play = make => (c, out, { at, force, release = .16, ...o }) => {
  const e = { ...o, force: Math.round(force * 6) / 6, rate: c.sampleRate }, key = JSON.stringify([e.note, e.hz, e.force, e.rate, e.seed]), r = kept.get(key) ?? make(e); kept.delete(key); kept.set(key, r); if (kept.size > 24) kept.delete(kept.keys().next().value);
  const b = c.createBuffer(1, r.data.length, c.sampleRate), s = c.createBufferSource(), g = c.createGain(); b.copyToChannel(r.data, 0); s.buffer = b; g.gain.value = force ** 1.4; s.connect(g).connect(out); s.start(at); return when => { g.gain.setTargetAtTime(0, when, release / 3); s.stop(when + release * 2.5); return release * 2.5; };
};
export const moreKeysAndVoice = { prepared: play(prepared) };
