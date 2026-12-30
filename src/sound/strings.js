// Calculated voices of strings: plucked, struck and bowed. Pure arithmetic, no browser code. The measures come with each instrument from data/sounds.json.
import { clamp, curve, dice, hills, level, lin, mix, ringing, steady, tap } from './tone.js';

/** What a string is made of. stiff: how much its high partials are too high, for a string of 650 mm. loss: [a, b], a partial of f kHz needs 1 / (a + b f) seconds to fade by 60 dB. Measured on recordings: gut on a harp, nylon on a guitar, wire on a harpsichord and a psaltery. */
const MADE = { gut: { stiff: 5e-5, loss: [.16, .62] }, nylon: { stiff: 5e-5, loss: [.13, .3] }, wire: { stiff: 1.6e-5, loss: [.13, .14] }, steel: { stiff: 2.4e-5, loss: [.13, .2] }, wound: { stiff: 6e-5, loss: [.1, .3] } };

/** Which string plays a note, and how long the part is that swings: { string, mm }. open: the notes of the open strings. An open string has its full length, and a finger shortens it. lengths: { note: mm } for instruments with a string for each note. */
export function finger({ note, open, mm, lengths }) {
  if (lengths) return { string: 0, mm: lengthOf(lengths, note) };
  const s = open.reduce((a, o, i) => (o <= note + .01 && (a < 0 || o > open[a]) ? i : a), -1), i = s < 0 ? open.indexOf(Math.min(...open)) : s; return { string: i, mm: [mm].flat()[Math.min(i, [mm].flat().length - 1)] * 2 ** (-Math.max(0, note - open[i]) / 12) };
}
const lengthOf = (t, note) => { const k = Object.keys(t).map(Number).sort((a, b) => a - b), n = k.length - 1; if (note <= k[0]) return t[k[0]] * 2 ** ((k[0] - note) / 24); if (note >= k[n]) return t[k[n]] * 2 ** ((k[n] - note) / 12); let i = 0; while (note > k[i + 1]) i++; return t[k[i]] * (t[k[i + 1]] / t[k[i]]) ** ((note - k[i]) / (k[i + 1] - k[i])); };

/** How a hollow box passes on the string, in dB: weak below the swing of its air, strong at the air and at the wood, and with many small hills above. soft: the frequency above which it gets 12 dB weaker for each octave. */
export function box({ air = 100, wood = 200, soft = 3000, hill = 4, seed = 1, honk = null }) {
  const h = hills(seed, hill), peak = (f, at, db, q) => db / (1 + (q * (f / at - at / f)) ** 2);
  return f => -Math.max(0, 12 * Math.log2(air / f)) + peak(f, air, 4, 5) + peak(f, wood, 5, 4) + (honk ? peak(f, honk[0], honk[1], honk[2] ?? 1.5) : 0) - 10 * Math.log10(1 + (f / soft) ** 4) + h(f) * clamp(f / wood);
}

/**
 * A string that is plucked or struck: { data } or null.
 * place: where, in mm from the bridge, or a share of the string if it is below 1, or { note: mm }. end: the blade of a clavichord, which hits the end of the string. struck: a hammer with the time of contact in ms, else a pluck. courses: cents of the strings that sound together, one list for all or one for each course. octave: the first string of the pair sounds an octave higher.
 * bray: a hook that rattles against the string. knock: dB of the box and the finger. double: seconds between the strings of a pair.
 */
export function plucked({ rate, note, hz, force = .8, open = [40], mm = 650, lengths = null, made = 'gut', place = 110, struck = 0, end = false, courses = [0], stagger = .003, body = {}, knock = -16, click = -30, bray = 0, longest = 5, seconds = null, seed = 1, fade = 1, octave = false, lufs = -20 }) {
  const { string, mm: len } = finger({ note, open, mm, lengths }), m = MADE[[made].flat()[Math.min(string, [made].flat().length - 1)]], at = clamp(typeof place === 'object' ? lengthOf(place, note) / len : place < 1 ? place : place / len, .02, .5), stiff = m.stiff * (650 / len) ** 2 * (hz < 130 ? 1.4 : 1), touch = .55 + .56 * force, b = box({ seed, ...body, soft: (body.soft ?? 3000) * touch }), loss = f => 1 / ((m.loss[0] + m.loss[1] * f / 1000) * fade), list = [], K = Math.min(90, Math.floor(rate * .42 / hz)), first = Math.sqrt(1 + stiff), roll = dice(note + 1000 * seed);
  const long = seconds ?? clamp(loss(hz) * .8, .7, longest), own = Array.isArray(courses[0]) ? courses[Math.min(string, courses.length - 1)] : courses, sounding = octave && string < octave ? [0, 1200] : own;
  sounding.forEach((cents, i) => {
    const f0 = hz * 2 ** (cents / 1200); for (let k = 1; k <= K; k++) {
      if (i > 1 && k > 9) break; const f = f0 * k * Math.sqrt(1 + stiff * k * k) / first; if (f > Math.min(15000, rate * .42)) break; // the third and fourth string only add to the low partials
      const shape = end ? 1 : Math.abs(Math.sin(Math.PI * k * at)) + .03, way = struck ? 1 / (1 + (f * struck / 1000 / touch) ** 2) : 1 / k, db = 20 * Math.log10(shape * way) + b(f) - (i ? 1.5 : 0) - (cents === 1200 ? 3 : 0), t = loss(f), from = i * stagger;
      list.push({ hz: f, db, t60: t, at: from, phase: roll() * 6.28 }); if (k < 8 && !i) list.push({ hz: f * 1.0004, db: db - 13, t60: t * 2.1, at: from, phase: 1.4 }); // the string also swings along the wood, where it loses less
      if (bray && k > 3 && k < 46 && !i) list.push({ hz: f * (1 + .0008 * Math.sin(k * 7)), db: 20 * Math.log10(shape + .3) + bray - 6 * Math.log2(Math.max(1, f / 2600)) - 6 * Math.log2(Math.max(1, 900 / f)) + 3 * Math.sin(k * 3.1), t60: .55 + .9 / (1 + f / 2500), at: .004, phase: k });
    }
  });
  const top = Math.max(...list.map(p => p.db)), air = body.air ?? 100, wood = body.wood ?? 200; for (const [f, d, t] of [[air, 0, .22], [wood, 1, .18], [wood * 1.72, -3, .12], [wood * 2.63, -6, .08]]) list.push({ hz: f, db: top + knock + d, t60: t, at: 0 });
  const data = ringing(list, rate, long, -58), rise = Math.round((made === 'gut' ? .0018 : .0009) * rate); for (let i = 0; i < rise; i++) data[i] *= i / rise; tap(data, rate, { db: top + click, at: struck ? 1400 : made === 'gut' ? 1800 : 3600, q: .7, time: struck ? .03 : .014, seed: note });
  const n = Math.round(Math.min(.45 * long, .5) * rate); for (let i = 0; i < n; i++) data[data.length - 1 - i] *= Math.sin(i / n * Math.PI / 2) ** 2; return { data: level(data, rate, { lufs, gate: true }) };
}

/** How the body of a violin passes on a string, in dB, without the 1/k of the string itself. Measured on eight notes of a free recording. */
const VIOLIN = curve({ 160: -30, 200: -20, 252: -9, 317: -6, 400: -5, 504: -2, 635: -3, 800: -4, 1008: -4, 1270: -7, 1600: -7, 2016: -4, 2540: -3, 3200: -2, 4032: -1, 5080: -4, 6400: -10, 8063: -17, 10159: -22 }, 14, -14);
/** The same for a body of another length in mm: its low swings move with the size of the box, and those of the bridge much less. */
export function wooden({ body = 355, soft = 0, nasal = 0, hill = 5, seed = 1 }) { const s = (355 / body) ** 1.25, t = (355 / body) ** .45, h = hills(seed, hill, 14); return f => { const x = clamp(Math.log2(f / (300 * s)) / 3), g = f / Math.exp(mix(Math.log(s), Math.log(t), x)); return VIOLIN(g) + h(f) - soft * Math.max(0, Math.log2(g / 1800)) + nasal * Math.exp(-(Math.log2(f / 1500) ** 2) / .5); }; }

/**
 * A bowed string: { data, loop }. body: length of the box in mm. bow: mm between bow and bridge. soft: dB for each octave that gut or a light bow takes from the high partials. rasp: dB of the noise of the hair. wheel: a wheel in place of a bow, which never turns back. flat: 0 to 1, a pickup in place of the wooden body.
 */
export function bowed({ rate, note, hz, force = .8, open = [55, 62, 69, 76], mm = 328, body = 355, bow = 30, soft = 0, nasal = 0, rasp = -27, wobble = { rate: 5.6, cents: 14, db: 1 }, attack = null, wheel = false, flat = 0, courses = [0], hill = 5, seed = 1, seconds = 2.6, lufs = -20 }) {
  const { mm: len } = finger({ note, open, mm }), at = clamp(bow / len, .03, .3), wood = wooden({ body, soft, nasal, hill, seed }), w = f => wood(f) * (1 - flat) - flat * (4 + 1.5 * Math.max(0, Math.log2(f / 3000)) + 2 * Math.max(0, Math.log2(300 / f))), dull = (1 - force) * 7, start = attack ?? clamp(.03 + 7 / hz, .05, .2);
  const strength = (f, k) => -20 * Math.log10(k) + w(f) + 20 * Math.log10(.25 + .75 * Math.abs(Math.sin(Math.PI * k * at)) ** .3) - dull * Math.max(0, Math.log2(f / 1200)); // a string that sticks and slips makes a saw, and partial k has 1/k of its strength
  return { ...steady({ rate, hz, seconds, seed: seed * 131 + note, lufs, strength, breath: (f, k) => strength(f, k) + rasp + 5 * clamp(k / 16), hiss: { db: rasp - 20, at: 2600 * (355 / body) ** .3, q: .6 }, attack: start, late: .03, scoop: wheel ? 0 : 9, burst: wheel ? 1 : 5, burstTime: .045, wobble, drift: wheel ? 2.4 : 2, alive: wheel ? 1.4 : 1, parts: courses.map((c, i) => ({ cents: c, db: i ? -2 : 0 })), pulse: 0 }) };
}
/** The strings below that nobody touches: they answer to the note, start late and ring on after it. A soft tone of a few partials that beat slowly. */
export const answer = ({ rate, hz, seed = 1, lufs = -36 }) => steady({ rate, hz, seed, lufs, seconds: 3.2, attack: .5, late: 0, alive: 5, drift: .5, pulse: 0, top: 5200, strength: (f, k) => (k % 2 ? -3 : 0) - 5 * Math.log2(k) - 6 * Math.max(0, Math.log2(f / 2500)), parts: [{ cents: 0 }, { cents: 3, db: -3 }, { cents: -4, db: -4 }] });
/** The loose foot of the hurdy-gurdy, the dog, that jumps on the wood when the crank is jerked: a short nasal rattle in the rhythm of its string. */
export function dog({ rate, hz, force = .8, seconds = .16 }) {
  const n = Math.round(seconds * rate), data = steady({ rate, hz, lufs: -21, seconds: .5, attack: .012, late: 0, top: 9000, pulse: 1, drift: 0, alive: 4, strength: (f, k) => curve({ 150: -14, 700: -5, 1600: 0, 3500: -3, 6000: -14 }, 6)(f) + (k % 2 ? 2 : -2), breath: f => -16 + 3 * Math.log2(f / 1500), burst: 1 }).data.slice(0, n);
  for (let i = 0; i < n; i++) data[i] *= lin((force - 1) * 10) * Math.min(1, i / (.008 * rate)) * Math.cos(i / n * Math.PI / 2) ** .7; return { data };
}
