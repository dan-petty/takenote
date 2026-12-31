// Calculated voices of plucked strings from many parts of the world, and of three electric instruments. Pure arithmetic, no browser code. The measures come from tools/sound/world-strings-1.json.
// A string alone is nearly silent. It pulls at a bridge, and a skin or a thin board under the bridge moves the air. Here both sides follow from sizes and weights: a string of so many mm, so thick and of this material, on a skin of so many grams.
// Where the skin moves easily, a partial is loud and soon used up. That is why a lute with a skin is short and dry, and why no two notes of it have quite the same color.
import { recipe } from './acoustic.js';
import { bent } from './sinc.js';
import { finger } from './strings.js';
import { clamp, curve, dice, hills, keyOf, level, lin, loudness, mix, nearest, ringing, shut, smooth, tap, wave } from './tone.js';

const WORK = 6e6 /* steps for one note: with fewer of them a long, low note loses its high partials in the middle */, TAU = 2 * Math.PI, dB = v => 20 * Math.log10(Math.max(1e-12, v)), pitch = n => 440 * 2 ** ((n - 69) / 12);
/** weight: kg for each cubic meter. stretch: Young's modulus in GPa. loss: [a, b], a partial of f kHz needs 1 / (a + b f) seconds to fade by 60 dB when nothing takes its force. The losses of gut, nylon and wire are those in strings.js. Silk and plant fiber are between gut and nylon: estimated. strands: a thick string of this kind is twisted out of many thin ones, so it bends easily. In a free film a thick string of a guembri has tones that lie almost exactly at whole multiples. */
export const MADE = {
  gut: { weight: 1300, stretch: 6, loss: [.16, .55], strands: true }, nylon: { weight: 1140, stretch: 3, loss: [.13, .3] }, silk: { weight: 1150, stretch: 8, loss: [.16, .42], strands: true }, fiber: { weight: 1100, stretch: 6, loss: [.4, .8], strands: true },
  steel: { weight: 7850, stretch: 200, loss: [.1, .13] }, brass: { weight: 8500, stretch: 100, loss: [.12, .15] }, wound: { weight: 5200, stretch: 1.6, loss: [.12, .28] }, // only the thin core of a wound string is stiff
};
/** How much the stiffness of a string of d meters and L meters lifts its high tones: tone k lies at k times sqrt(1 + B k k). */
const bends = (m, d, L, hz) => Math.PI ** 2 * m.stretch * 1e9 * d * d * (m.strands ? Math.min(1, (.0006 / d) ** 2) : 1) / (64 * m.weight * L ** 4 * hz * hz);
/** The ear takes the pitch from the strong low tones together. When they lie too high, a player tunes the string a little lower. list: [[tone, strength], ...]. Returns the factor for the lowest one. */
const tuned = (list, B) => { let a = 0, b = 1e-12; for (const [k, v] of list) { a += v * .5 * Math.log((1 + B * k * k) / (1 + B)); b += v; } return Math.exp(-a / b); };
/** How the tones of a round skin lie above the lowest one. */
const ROUND = [1, 1.59, 2.14, 2.3, 2.65, 2.92, 3.16, 3.5, 3.6, 3.65, 4.06, 4.15, 4.6, 4.83, 5.13, 5.41, 5.55, 6.02, 6.5, 6.75, 7.1, 7.6, 8.1, 8.65, 9.2, 9.9];
const bodies = new Map();
/**
 * The body as a list of ways to swing: { hz, q, give, voice }. give: how fast it moves for a pull of one newton, in m/s. voice: the same, times how well it moves the air.
 * skin or wood: Hz of the lowest way. The ways of a skin lie as those of a drum, those of a board lie at about even steps. mass: kg of the part that moves. air: [Hz, dB] of the air in the body. q: how long it rings. top: Hz up to which its ways are counted. bright: how much better the small, quick ways move the air than the large, slow ones.
 */
function ways({ skin = 0, wood = 0, mass = .03, air = null, q = 11, top = 9000, bright = .5, seed = 1, step = .55 }) {
  const key = JSON.stringify([skin, wood, mass, air, q, top, bright, seed, step]), old = bodies.get(key); if (old) return old;
  const r = dice(seed * 77 + 5), low = skin || wood, list = [], at = skin ? ROUND.map((v, i) => v * (i ? 1 + (r() - .5) * .07 : 1)) : Array.from({ length: 14 }, (_, i) => 1 + i * step * (1 + (r() - .5) * .5)).sort((a, b) => a - b), one = q / (TAU * low * mass / 4);
  while (at.at(-1) * low < top) at.push(at.at(-1) * (1.045 + .03 * r())); // higher up the ways lie so close that they flow into each other
  for (const v of at) { const hz = low * v; if (hz > top) break; const i = list.length, give = one / v * (i ? .25 + .75 * r() : 1), sharp = q * (skin ? .8 + .5 * r() : .8 + .8 * r()); list.push({ hz, q: sharp, give, voice: give * v ** bright * (i ? (r() < .5 ? -1 : 1) * (.45 + .3 * r()) : 1) }); }
  if (air) list.unshift({ hz: air[0], q: 7, give: one * .15, voice: one * lin(air[1]) }); bodies.set(key, list); return list;
}

/**
 * A plucked string on a body: { data }. All sizes in mm.
 * open and mm, or lengths: which string gives the note and how long it is, as in strings.js. gauge: how thick the string is: one number, one for each string, or { note: mm }. made: of what, for all, for each string, or { note: what } from this note up.
 * place: from the bridge to the finger or pick, in mm or as { note: mm }. tip: how wide the finger or the pick is. soft: Hz, how fast it lets go: a soft stroke does it more slowly, so it is darker. stopped: how many times more a string loses under a fingertip on a neck without frets.
 * body: see ways(). big: Hz above which the body is large enough to move the air well. dull: Hz above which the bridge is too heavy to follow.
 * color: [[Hz, dB, q], ...]: bands that a recording of the real instrument shows and the simple body does not have.
 * knock: dB of the hand or the stick that hits the body with the string, and hit, how many ms that takes. click: dB of the nail or the pick on the string, and scrape, how many seconds it takes.
 * snap: dB of the hiss far above the tones when a nail, a pick or a plectrum lets go. Recordings of koto and shamisen have it 15 to 25 dB below the tone, for a twentieth of a second.
 * rise: seconds in which the note begins. A fingertip needs longer than a pick.
 * bend: cents by which a hard stroke starts too high, because it pulls the string tight. courses: cents of the strings of a pair. stagger: seconds between them.
 * pull: for a string that stands straight up on the skin, as in the ektara. It moves the skin less by its swing than by its pull, and the pull is strongest twice in each swing. So the tones 2, 4, 6 are strong, and at the start, when the string swings widest, the skin gets a slow tug. pull: how strong this is.
 * squeeze: 0 to 1, how far a hand presses the legs that hold the string, and reach: how many semitones lower it is at 1.
 * halo: the open strings beside it that answer, and answer: how loud, in dB. sawari: { strings, db, at }: strings that touch the wood near the peg and buzz, as on the shamisen. rings: { db, hz }: metal rings on the neck that shiver with the string.
 * take: which of the strokes. A hand never does the same thing twice.
 */
export function strung({ rate, note, hz, force = .8, take = 0, open = [40], mm = 650, lengths = null, gauge = .8, made = 'nylon', place = 100, tip = 6, soft = 5000, stopped = 1, body = {}, big = 500, dull = 3500, color = [], knock = -20, hit = 2, click = -30, scrape = .028, snap = -60, rise = .0024, bend = 0, courses = [0], stagger = .003, pull = 0, squeeze = 0, reach = 7, halo = null, answer = -20, sawari = null, rings = null, fade = 1, along = -13, longest = 4, seed = 1, lufs = -16.5 }) {
  hz *= 2 ** (-squeeze * reach / 12); note -= squeeze * reach; const { string, mm: len } = finger({ note, open, mm, lengths }), pick = v => [v].flat()[Math.min(string, [v].flat().length - 1)], own = v => (v && typeof v === 'object' && !Array.isArray(v) ? finger({ note, lengths: v }).mm : pick(v)), m = MADE[typeof made === 'object' && !Array.isArray(made) ? made[Object.keys(made).filter(k => k <= note + .3).at(-1) ?? Object.keys(made)[0]] : pick(made)], d = own(gauge) / 1000, L = len / 1000;
  const roll = dice(seed * 1009 + Math.round(note * 10) * 7 + take), life = dice(take * 31 + seed + 3 + Math.round(note) * 1013), some = v => 1 + (life() - .5) * v, touch = clamp(force / .8, .2, 1.3) ** 1.2, at = clamp(own(place) / len * some(.22), .015, .5), wide = tip * some(.3) * (1.4 - .5 * force) / len, let_go = soft * touch * some(.3), thud = knock + (life() - .5) * 3;
  const mass = m.weight * Math.PI * d * d / 4, drag = 2 * L * hz * mass, stiff = bends(m, d, L, hz), held = !lengths && note > open[string] + .3 ? stopped : 1; // drag: how much force the string has for its speed, in kg/s
  const list = [], swings = ways({ seed, ...body }), air = f => f / Math.hypot(f, big) / (1 + (f / dull) ** 2) * color.reduce((g, [at, db, q]) => g * lin(db / (1 + (q * (f / at - at / f)) ** 2)), 1), K = Math.min(100, Math.floor(rate * .42 / hz)), first = Math.sqrt(1 + stiff), extra = pick(courses), pair = Array.isArray(extra) ? extra : [courses].flat(), loss = f => (m.loss[0] + m.loss[1] * f / 1000) * fade * held;
  const gives = f => { let g = 0; for (const w of swings) g += w.give / (1 + (w.q * (f / w.hz - w.hz / f)) ** 2); return g; }, give = f => Math.sqrt(gives(f) * (gives(f * .84) + gives(f * .92) + gives(f * 1.09) + gives(f * 1.19)) / 4); // a real body has more ways to swing than this list. So half of the loss follows the neighbors, and no note dies much sooner than the next one
  // What the body makes of a swing of the frequency f, as a complex number. The ways of the body add up or cancel each other.
  const heard = f => { let a = 0, b = 0; for (const w of swings) { const x = w.q * (f / w.hz - w.hz / f), n = w.voice / (1 + x * x); a += n; b -= n * x; } return [a * air(f), b * air(f)]; };
  const heavy = 6.91, free = swings.map(() => [0, 0]), late = hills(seed + 9, 2.6, 4), t1 = 1 / (loss(hz) + 2 * hz * drag * give(hz) / heavy), low = tuned([1, 2, 3, 4, 5, 6].map(k => [k, Math.hypot(...heard(k * hz)) * Math.abs(Math.sin(Math.PI * k * at)) / k]), stiff); let top = -200; // late: skin, wood and air bring the tones to the ear a little apart, so that they do not all peak in one point
  pair.forEach((cents, no) => {
    const from = no * stagger * some(.5), f0 = hz * low * 2 ** ((cents + (life() - .5) * 1.2) / 1200), parts = []; let rest = 0; free.forEach(c => { c[0] = c[1] = 0; });
    for (let k = 1; k <= K; k++) {
      const f = f0 * k * Math.sqrt(1 + stiff * k * k) / first; if (f > Math.min(13000, rate * .42)) break;
      const still = Math.sin(Math.PI * k * at), a = (still + (still < 0 ? -.045 : .045)) / k / (1 + (k * wide * 1.6) ** 2) / Math.sqrt(1 + (f / let_go) ** 4) * lin(5 * (force - .8) * Math.log2(1 + f / 600)), t60 = (.84 + .32 * roll()) / (loss(f) + 2 * f0 * drag * give(f) / heavy), [x, y] = heard(f), size = Math.hypot(x, y) * Math.abs(a), turn = Math.atan2(y, x) + (a < 0 ? Math.PI : 0) + Math.PI / 2 + late(f);
      parts.push([f, a, t60]); rest -= a; const db = dB(size) - (cents > 1100 ? 5 : no ? 1 : 0); top = Math.max(top, db); list.push({ hz: f, db, t60, at: from, phase: turn });
      if (pull) { const p = pull * a * a, twice = 2 * f, [u, v] = heard(twice); parts.push([twice, p, t60 / 2], [0, p, t60 / 2]); rest -= 2 * p; if (twice < 13000) list.push({ hz: twice, db: dB(Math.hypot(u, v) * p), t60: t60 / 2, at: from, phase: Math.atan2(v, u) + Math.PI / 2 + late(twice) }); }
      if (k < 26) list.push({ hz: f * (1 + (.0001 + .0006 * roll()) * (roll() < .5 ? -1 : 1)), db: db + along + 8 * (roll() - .6), t60: 1.2 / (loss(f) + .5 * f0 * drag * give(f) / heavy), at: from, phase: turn + 2 * (life() - .5) }); // the string also swings along the skin. There it loses less and sounds a hair higher or lower: so each partial fades in its own way
    }
    // The body starts at rest. So each of its ways also rings by itself for a moment: this is the "tock" of the start.
    parts.push([0, rest, 1e9]); swings.forEach((w, i) => {
      const al = Math.PI * w.hz / w.q, wd = TAU * w.hz * Math.sqrt(1 - 1 / (4 * w.q * w.q)), Rr = w.voice * al, Ri = w.voice * al * al / wd; // the residue of the pole -al + i wd
      for (const [f, a, t60] of parts) for (const s of [1, -1]) { const u = al - heavy / t60, v = s * TAU * f - wd, n = u * u + v * v, x = u / n, y = -v / n; free[i][0] -= a * (Rr * x - Ri * y); free[i][1] -= a * (Rr * y + Ri * x); }
      const size = Math.hypot(...free[i]) * air(w.hz); if (size > 0) list.push({ hz: w.hz, db: dB(size), t60: heavy / al, at: from, phase: Math.atan2(free[i][1], free[i][0]) + Math.PI / 2 + late(w.hz) });
    });
  });
  if (thud > -60) { const loud = Math.max(...swings.map(w => Math.abs(w.voice))); for (const w of swings) { const v = Math.abs(w.voice) / loud * air(w.hz) / air(swings[0].hz) / (1 + (w.hz * hit / 1000 * 1.5) ** 2); list.push({ hz: w.hz, db: top + thud + dB(v) + 5 * (force - .8), t60: heavy * w.q / (Math.PI * w.hz), at: .0005 * hit, phase: roll() < .5 ? 0 : Math.PI }); } }
  const long = clamp(Math.max(...list.map(p => p.t60 * (p.db - top + 46) / 60)), .5, longest), wake = (f, db, t60, rise) => { const phase = roll() * TAU; list.push({ hz: f, db, t60, phase }, { hz: f, db, t60: Math.min(rise * 3, t60 * .5), phase: phase + Math.PI }); }; // a tone that comes up and dies away
  if (halo) for (const n of halo) { if (Math.abs(n - note) < .3) continue; const f = pitch(n); for (let j = 1; j <= 6; j++) for (let k = 1; k <= 10; k++) if (Math.abs(1200 * Math.log2(j * f / (k * hz))) < 16) { const p = heard(j * f); wake(j * f, dB(Math.hypot(...p) * Math.abs(Math.sin(Math.PI * k * at)) / k) + answer - 2 * j, 1 / (m.loss[0] * 1.6 + m.loss[1] * j * f / 1000), .16); } }
  if (sawari && (sawari.strings ?? [0]).includes(string)) for (let k = 3; k * hz < 6500 && k < 60; k++) {
    const f = hz * k * Math.sqrt(1 + stiff * k * k) / first, far = Math.log2(f / (sawari.at ?? 2000)); wake(f, top + sawari.db - 5 * far * far + 9 * (roll() - .5) + 10 * (force - .8) - (note > open[string] + .3 ? 12 : 0), t1 * (.6 + .5 * roll()) / (1 + f / 2600), .02 + .05 / (1 + f / 1500)); // the last part: a finger on the string lifts it off the wood
  }
  const data = ringing(list, rate, long, -64, WORK), n = data.length;
  if (rings) shiver(data, rate, { hz, seed: seed + take, ...rings, db: rings.db + 8 * (force - .8) }); if (click > -60) tap(data, rate, { db: top + click + (life() - .5) * 3, at: clamp(let_go * .7, 900, 5000), q: .45, time: scrape, seed: note * 10 + take });
  if (snap > -60) tap(data, rate, { db: top + snap + (life() - .5) * 3 + 8 * (force - .8), at: 7500, q: .6, time: .11, seed: note * 10 + take + 50 });
  const out = bend ? bent(data, rate, t => bend * force ** 2 * some(.3) * Math.exp(-t / (.12 * Math.min(2, t1)))) : data; return { data: even(shut(out, rate, rise, Math.min(.4 * n / rate, .5)), rate, lufs + (life() - .5) * .8) };
}
/** Brings a stroke to a loudness: that of its first .4 seconds, so that no note of a scale jumps out. A start that is higher than .8 gets softer itself, on a smooth curve, and nothing is cut off. */
function even(data, rate, lufs) {
  const n = Math.min(data.length, Math.round(.4 * rate)), most = (a, b) => { let t = 0; for (let i = a; i < Math.min(b, data.length); i++) t = Math.max(t, Math.abs(data[i])); return t; };
  for (let again = 0; again < 3; again++) {
    const g = lin(lufs - loudness(data, rate, 0, n)); for (let i = 0; i < data.length; i++) data[i] *= g; const top = most(0, data.length); if (top <= .8) break;
    let last = 0; for (let i = 0; i < data.length; i++) if (Math.abs(data[i]) > .8) last = i; const z = last + Math.round(.05 * rate), less = 1 - .8 / top; for (let i = 0; i < Math.min(z, data.length); i++) data[i] *= 1 - less * (i < last ? 1 : .5 + .5 * Math.cos(Math.PI * (i - last) / (z - last)));
  }
  const top = most(0, data.length); if (top > .8) for (let i = 0; i < data.length; i++) data[i] *= .8 / top; return data;
}
/** Small metal rings that hang loosely on the neck. Each swing of the string throws them a little, so they whisper in its rhythm and fall silent before it. hz: about where they ring. */
function shiver(data, rate, { hz, db = -30, at = 4200, seed = 1 }) {
  const r = dice(seed + 40), tones = [1, 1.31, 1.72].map(v => at * v * (1 + (r() - .5) * .06)).filter(f => f < rate * .4), n = Math.min(data.length, Math.round(1.1 * rate)), slow = Math.exp(-1 / (.012 * rate)), kick = new Float32Array(n); let e = 0, top = 0; const env = new Float32Array(n); for (let i = 0; i < n; i++) { const a = Math.abs(data[i]); e = a > e ? e + (a - e) * .02 : e * slow; env[i] = e; top = Math.max(top, e); }
  const w = Math.max(8, Math.round(.0004 * rate)); for (let t = 1 / hz; t * rate < n - w; t += 1 / hz) { const i = Math.round((t + (r() - .5) * .16 / hz) * rate), a = clamp((env[Math.max(0, i)] / top - .16) / .84) ** 1.2 * (.35 + .65 * r()); if (a > 0 && i > .01 * rate) for (let j = 0; j < w && i + j < n; j++) kick[i + j] += a * Math.sin(Math.PI * j / w) ** 2; }
  const sum = new Float32Array(n); let most = 1e-9; for (const f of tones) { const g = 10 ** (-3 / (.05 * rate)), c = 2 * g * Math.cos(TAU * f / rate), d = g * g, s = Math.sin(TAU * f / rate) / w; let y = 0, z = 0; for (let i = 0; i < n; i++) { const v = kick[i] * s + c * y - d * z; z = y; y = v; sum[i] += v; } } for (const v of sum) most = Math.max(most, Math.abs(v)); let loud = 0; for (const v of data) loud = Math.max(loud, Math.abs(v)); const g = loud * lin(db) / most; for (let i = 0; i < n; i++) data[i] += sum[i] * g;
}

/**
 * A steel string that a finger taps down on a fret, before a magnet: { data }. Nobody plucks. The string lies a little too high and falls with the finger, so its first shape is a straight slope down to the fret. In that shape each partial moves as fast as the next one: a bright tone without the hollow of a pluck.
 * But a fingertip is soft and needs a few thousandths of a second. soft: Hz above which it is too slow. pickup: mm from the bridge to the magnet. coil: Hz above which the coil hears little. touch: dB of the finger on the fret. fade: how many times faster than the bare wire it fades, for all strings or for each one: the finger is not a clamp.
 */
export function tapped({ rate, note, hz, force = .8, take = 0, open = [40], mm = 914, gauge = .5, made = 'steel', pickup = 110, width = 18, soft = 1500, coil = 4200, touch = -34, fade = 1, longest = 4.5, seed = 1, lufs = -16.5 }) {
  const { string, mm: len } = finger({ note, open, mm }), pick = v => [v].flat()[Math.min(string, [v].flat().length - 1)], m = MADE[pick(made)], d = pick(gauge) / 1000, stiff = bends(m, d, len / 1000, hz), low = tuned([1, 2, 3, 4, 5, 6].map(k => [k, 1]), stiff), first = Math.sqrt(1 + stiff);
  const life = dice(take * 37 + seed + Math.round(note * 10)), some = v => 1 + (life() - .5) * v, slow = soft * (.45 + .7 * force) * some(.5), at = pick(pickup) / len, list = []; let top = -200, long = .5;
  for (let k = 1; k < 100; k++) {
    const f = hz * low * k * Math.sqrt(1 + stiff * k * k) / first; if (f > Math.min(11000, rate * .42)) break; const w = Math.PI * k * width / 2 / len, hears = (Math.sin(Math.PI * k * at) + .04) * (Math.sin(w) / w), a = hears / (1 + (f / slow) ** 2) / Math.sqrt(1 + (f / coil) ** 4), t60 = some(.24) / ((m.loss[0] + m.loss[1] * f / 1000) * pick(fade)), db = dB(Math.abs(a)) + 3 * (life() - .5), late = Math.atan2(f / slow, 1) * 2 + (f / coil) * .9; top = Math.max(top, db);
    list.push({ hz: f, db, t60, phase: (a < 0 ? Math.PI : 0) - late * .5 }); if (k < 12) list.push({ hz: f * (1 + .0003 * some(1)), db: db - 11, t60: t60 * 1.7, phase: 2 }); // the string swings along the fretboard too
  }
  for (const p of list) long = Math.max(long, p.t60 * (p.db - top + 46) / 60); const data = ringing(list, rate, Math.min(longest, long), -64, WORK); tap(data, rate, { db: top + touch + 6 * (force - .8), at: 1500, q: .7, time: .012, seed: note * 10 + take });
  return { data: even(shut(data, rate, .003, .4), rate, lufs + (life() - .5) * .8) };
}

/**
 * A steel tongue over a small box, a magnet with a coil, an amplifier that is driven far too hard, and a horn: { data }.
 * second: how many times higher the next tone of the tongue is, and [dB, seconds]. ring: seconds until the tongue is 60 dB weaker at middle C. near: the other tongues, as notes, that shiver along. drive: how many times too loud the amplifier gets it.
 * horn: [Hz, Hz], what is left of the sound between a low and a high edge. All of this runs twice as fast as the sound at the end, and the horn takes away what is too high before every second sample goes, so that the cut tops make no false tones.
 */
export function likembe({ rate, note, hz, force = .8, take = 0, second = 6.7, over = [-16, .4], ring = 2.4, near = [], drive = 22, horn = [420, 3300], seed = 1, longest = 2.4, lufs = -16.5 }) {
  const life = dice(take * 41 + seed + Math.round(note * 10)), fast = 2 * rate, t60 = ring * Math.sqrt(262 / hz) * (1 + (life() - .5) * .1), hard = drive * (.4 + .75 * force), long = clamp(t60 * (Math.log10(hard) * 20 + 30) / 60, .6, longest), n = Math.round(long * rate), N = n * 2, x = new Float64Array(N), add = (f, a, t, phase) => { const w = TAU * f / fast, r = 10 ** (-3 / (t * fast)), c = 2 * r * Math.cos(w), d = r * r; let y = a * Math.sin(phase), z = a * Math.sin(phase - w) / r; for (let i = 0; i < N; i++) { x[i] += y; const v = c * y - d * z; z = y; y = v; } };
  add(hz, 1, t60, 0); if (hz * second < 9000) add(hz * second * (1 + (life() - .5) * .01), lin(over[0] + 6 * (force - .8) + (life() - .5) * 4), over[1], 0);
  near.map(m => [Math.abs(12 * Math.log2(pitch(m) / hz)), pitch(m)]).filter(([apart]) => apart > .5 && apart < 6).sort((a, b) => a[0] - b[0]).slice(0, 2).forEach(([apart, f]) => add(f, lin(-31 - 2 * apart), t60, 0));
  // The magnet pulls more on a tongue that comes close, so one half of the swing is larger. Then two stages cut the tops off, and between them a small coupling part keeps the lowest tones away.
  let slow = 0, dc = 0; const lowest = TAU * 160 / fast, bias = .5, soft = v => v / Math.sqrt(1 + v * v), rest = soft(bias), rise = .0035 * fast; for (let i = 0; i < N; i++) { let v = x[i] * hard; v = soft(v * (1 + .3 * x[i]) + bias) - rest; dc += (v - dc) * lowest; v = soft(1.8 * (v - dc)); slow += (v - slow) * .4; x[i] = slow * (i < rise ? .5 - .5 * Math.cos(Math.PI * i / rise) : 1); }
  for (const q of [.54, 1.31]) pass(x, fast, horn[1], q); pass(x, fast, horn[0], .8, true); bell(x, fast, horn[0] * 2.1, 3, 5); bell(x, fast, horn[1] * .62, 3, 4);
  const data = new Float32Array(n); for (let i = 0; i < n; i++) data[i] = x[2 * i]; return { data: even(shut(data, rate, .002, Math.min(.35, long * .35)), rate, lufs + (life() - .5) * .8) };
}
/** A filter with two poles, in place: low or high pass, and a bell that lifts a band by some dB. */
function sweep(x, b0, b1, b2, a1, a2) { let p = 0, r = 0; for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + p; p = b1 * v - a1 * y + r; r = b2 * v - a2 * y; x[i] = y; } }
function pass(x, rate, hz, q, high = false) { const w = TAU * Math.min(hz, rate * .45) / rate, c = Math.cos(w), k = Math.sin(w) / 2 / q, a = 1 + k, m = (high ? 1 + c : 1 - c) / 2 / a; sweep(x, m, high ? -2 * m : 2 * m, m, -2 * c / a, (1 - k) / a); }
function bell(x, rate, hz, q, db) { const A = 10 ** (db / 40), w = TAU * hz / rate, c = Math.cos(w), k = Math.sin(w) / 2 / q, a = 1 + k / A; sweep(x, (1 + k * A) / a, -2 * c / a, (1 - k * A) / a, -2 * c / a, (1 - k / A) / a); }

/** What the head of the Otamatone does to a sawtooth, in dB, with a wide open mouth and with a closed one. Measured on a free recording of a Deluxe model. The small speaker gives nearly nothing below 350 Hz: there we lose a little less, so that the lowest notes keep their ground. */
const OPEN = curve({ 160: -46, 260: -38, 300: -34, 340: -28, 380: -18, 420: -14, 500: -13, 560: -11.5, 640: -6.5, 1000: -6, 1120: -7, 1250: -11, 1400: -15, 1700: -17, 2000: -20, 2400: -19, 2800: -27, 3150: -30, 3550: -20, 4000: -20, 4500: -30, 5600: -32, 8000: -32, 11000: -40 }, 12, -18);
const SHUT = curve({ 160: -54, 260: -46, 340: -40, 420: -30, 560: -23, 630: -18, 800: -14.5, 1000: -18, 1250: -22, 1600: -30, 1800: -32, 2000: -25, 2240: -30, 2800: -34, 3150: -39, 3550: -38, 4000: -32, 4500: -40, 5600: -47, 8000: -46, 11000: -54 }, 12, -18);
/** mouth: 0 is closed, 1 is wide open. */
const mouthed = mouth => f => mix(SHUT(f), OPEN(f), mouth);
/**
 * The Otamatone: { data, loop }. A circuit makes a sawtooth, and the finger on the strip sets its pitch. from: the pitch in Hz from which the finger slides, or 0. mouth: [closed, open], 0 to 1, how far the hand opens the mouth during the note. shake: [Hz, cents], the vibrato, when the hand shakes the tail.
 * The wave is a sum of harmonics below the edge of hearing, kept as pictures for nine positions of the mouth. So it slides without steps and without false tones.
 */
export function otamatone({ rate, hz, note = 69, force = .8, take = 0, from = 0, mouth = [.15, .85], opens = .12, shake = [5.4, 20], tilt = 1, seconds = 2.2, seed = 1, lufs = -20 }) {
  const life = dice(take * 43 + seed + 7), turns = Math.max(1, Math.round(hz * seconds)), size = Math.round(turns * rate / hz), T = size / rate, lead = Math.round(.75 * rate), len = lead + size + 64, data = new Float32Array(len), N = 4096, K = Math.max(1, Math.min(200, Math.floor(Math.min(11000, rate * .43) / hz))), wide = mouth[0] + (mouth[1] - mouth[0]) * (.55 + .56 * force), shut_ = mouth[0] * (.7 + .6 * life());
  const pictures = Array.from({ length: 9 }, (_, p) => { const re = new Float64Array(N), im = new Float64Array(N), g = mouthed(p / 8); for (let k = 1; k <= K; k++) { const a = lin(g(k * hz)) / k ** tilt; im[k] = -a; im[N - k] = a; } wave(re, im); const t = new Float32Array(N + 1); t.set(re); t[N] = t[0]; return t; });
  const shakes = Math.max(1, Math.round(shake[0] * T)), breaths = Math.max(1, Math.round(.9 * T)), start = from ? 1200 * Math.log2(from / hz) : -35 - 30 * life(), glide = from ? .045 : .022, step = N * turns / size * (1 - (shake[1] * Math.LN2 / 1200) ** 2 / 4), open = opens * (.8 + .5 * life());
  let phase = 0, inc = step, m = 0, amp = 0; const sway = life() * TAU, plan = i => { const t = i / rate, x = TAU * (i - lead) / size, grow = smooth((t - .28) / .4); return [start * Math.exp(-t / glide) + shake[1] * grow * Math.sin(shakes * x), mix(shut_, wide, smooth(t / open)) + .03 * grow * Math.sin(breaths * x + sway)]; };
  let [c0, m0] = plan(0); for (let i = 0; i < lead + size; i += 32) {
    const [c1, m1] = plan(i + 32), a = 2 ** (c0 / 1200) * step, b = 2 ** (c1 / 1200) * step, z = Math.min(i + 32, lead + size); inc = a; const di = (b - a) / 32; m = m0; const dm = (m1 - m0) / 32;
    for (let j = i; j < z; j++) { const q = phase | 0, r = phase - q, u = clamp(m, 0, .9999) * 8, p = u | 0, v = u - p, A = pictures[p], B = pictures[p + 1], y = A[q] + r * (A[q + 1] - A[q]), w = B[q] + r * (B[q + 1] - B[q]); amp = j < .007 * rate ? .5 - .5 * Math.cos(Math.PI * j / (.007 * rate)) : 1; data[j] = (y + v * (w - y)) * amp; phase += inc; if (phase >= N) phase -= N; inc += di; m += dm; } c0 = c1; m0 = m1;
  }
  const gap = Math.min(size >> 2, Math.round(.02 * rate)); for (let i = 0; i < gap; i++) { const q = i / gap; data[lead + size - gap + i] = data[lead + size - gap + i] * (1 - q) + data[lead - gap + i] * q; } // the vibrato ends a hair beside a whole turn: the two ends flow into each other
  for (let i = 0; i < 64; i++) data[lead + size + i] = data[lead + i]; level(data, rate, { lufs, from: lead, to: Math.min(len, lead + rate) }); return { data, loop: [lead / rate, (lead + size) / rate] };
}

const roll = dice(11); let last = 0;
/** The recipe of a voice. A repeated note is another stroke: four of them take turns, and none comes twice in a row. The note comes from the Hz, so that a tone between two keys has its own string length. tones: an instrument with a few strings only plays the nearest one of them. */
export const strokes = make => { const play = recipe(make); return (c, out, { tones, ...o }) => { last = (last + 1 + Math.floor(roll() * 3)) % 4; const hz = tones ? nearest(tones, o.hz).hz : o.hz; return play(c, out, { ...o, hz, note: Math.round(keyOf(hz) * 100) / 100, take: last }); }; };
const slid = strokes(otamatone), held = new WeakMap();
/** The Otamatone has one voice. When a note follows the last one closely, the finger slides there and does not start again. */
const slides = (c, out, o) => { const was = held.get(c), from = was && o.at >= was.at && o.at - was.until < .09 ? was.hz : 0, now = { hz: o.hz, at: o.at, until: Infinity }; held.set(c, now); const end = slid(c, out, { ...o, from }); return when => { now.until = when; return end(when); }; };
/** The voices, for a mixer that wants the samples, and the recipes, for the page. */
export const strings1Makes = { strung, tapped, likembe, otamatone };
export const worldStrings1 = { strung: strokes(strung), tapped: strokes(tapped), likembe: strokes(likembe), otamatone: slides };
