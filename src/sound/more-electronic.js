// More calculated voices: two tools that work with tape, an organ with transistors, a step sequencer, and a synthesizer that feels the finger.
// The first half fills lists of samples with plain arithmetic, so that node can test the pitch, the loudness and the loops. The recipes at the end play them. See docs/SOUND.md.
// This file does not import recipes.js, which imports this one: a circle of modules fails when a page loads them in another order.
import { dice, fretted, ladder, speech, string } from './electric.js';
import { level } from './tone.js';

const TAU = 2 * Math.PI, near = (v, n = 1) => Math.max(n, Math.round(v)), up = s => 2 ** (s / 12), ease = x => (x <= 0 ? 0 : x >= 1 ? 1 : .5 - .5 * Math.cos(Math.PI * x));
/** A sawtooth without the false tones of a hard step. p: the place in the wave, 0 to 1. d: how far it goes with each sample. */
const saw = (p, d) => { let e = 0; if (p < d) { const u = p / d; e = u + u - u * u - 1; } else if (p > 1 - d) { const u = (p - 1) / d; e = u * u + u + u + 1; } return 2 * p - 1 - e; };
/** A pulse: a sawtooth minus itself a little later. A width of .5 is a square wave. */
const pulse = (p, d, width = .5) => { const q = p - width; return saw(p, d) - saw(q < 0 ? q + 1 : q, d); };
/** A filter with two poles that may move while it runs. */
class Filter {
  constructor(high = false) { this.high = high; this.p = this.r = 0; }
  set(hz, q, rate) { const w = TAU * Math.min(hz, rate * .42) / rate, c = Math.cos(w), k = Math.sin(w) / 2 / q, n = 1 / (1 + k), m = this.high ? (1 + c) / 2 * n : (1 - c) / 2 * n; this.b0 = m; this.b1 = this.high ? -2 * m : 2 * m; this.a1 = -2 * c * n; this.a2 = (1 - k) * n; return this; }
  run(v) { const y = this.b0 * v + this.p; this.p = this.b1 * v - this.a1 * y + this.r; this.r = this.b0 * v - this.a2 * y; return y; }
}

/**
 * An organ with transistors. Twelve oscillators make the highest notes, and circuits halve them, so the ranks of a key are square waves in fixed steps from each other.
 * ranks: [steps from the key, loudness] for the drawbars 16, 8, 4 and IV. flute: the share that goes through a soft filter, reed: the share that does not. vibrato: Hz and cents, one speed for all keys.
 */
export function divided({ hz, rate, ranks = [[-12, .7], [0, 1], [12, .8], [19, .3], [24, .3], [28, .25], [36, .25]], flute = .8, reed = .55, vibrato = [6.5, 9], seconds = .92 }) {
  const turns = near(seconds * hz / 2), len = Math.round(turns * 2 / hz * rate), shakes = near(vibrato[0] * len / rate), deep = vibrato[1] * Math.LN2 / 1200, data = new Float32Array(len), before = Math.round(rate * .04), turn = TAU * shakes / len;
  const voices = ranks.map(([s, a]) => [near(s % 12 ? turns * 2 * up(s) : turns * 2 ** (s / 12 + 1)) / len, a]).filter(([d]) => d * rate < 9000), sum = new Float32Array(len), soft = new Filter().set(Math.max(600, hz * 1.3), .7, rate), thin = new Filter(true).set(Math.max(260, hz * .9), .7, rate), end = new Filter().set(6500, .6, rate);
  for (const [d, a] of voices) { let p = 0, run = d; for (let i = 0; i < len; i++) { if (i % 16 === 0) run = d * (1 + deep * Math.sin(turn * (i + 8))); sum[i] += a * pulse(p, d); p += run; if (p >= 1) p--; } }
  for (let i = -before; i < len; i++) { const v = sum[i < 0 ? i + len : i], y = end.run(flute * 1.5 * soft.run(v) + reed * .5 * thin.run(v)); if (i >= 0) data[i] = y; } // the filters begin a little earlier, so that the end of the loop fits its start
  return { data: level(data, rate), loop: [0, len / rate] };
}

/**
 * A guitar string and what a loop of tape says after it: { dry, wet, half }, and half is the rate of wet. heads: the seconds from the head that records to each head that plays, here 1 : 2 : 3. loud: how loud each one is.
 * again: the share of the echo that goes back on the tape. top, low: Hz that are left after each turn. wow: how uneven the tape runs.
 */
export function echoes({ hz, note, rate, open = [40, 45, 50, 55, 59, 64], scale = .648, pickup = .162, pluck = .12, heads = [.16, .32, .48], loud = [.62, .5, .42], again = .42, top = 3200, low = 140, wow = .0012, seconds = 3.4 }) {
  const { length } = fretted(note, open, scale), dry = string({ hz, rate, seconds: 1.4, pluck: Math.min(.45, pluck / length), pickups: [Math.min(.45, pickup / length)], width: .03, ring: 5, dull: .8, stiff: .1 }).data;
  // The echoes have no high part, so half of the samples are enough for them.
  const half = rate / 2, len = Math.round(half * seconds), n = dry.length >> 1, wet = new Float32Array(len), tape = new Float32Array(len), dark = new Filter().set(top, .7, half), thin = new Filter(true).set(low, .7, half), slow = TAU * .8 / half, quick = TAU * 6.1 / half, [h1, h2, h3] = heads.map(s => s * half), [l1, l2, l3] = loud; let run = 1;
  const hear = p => { if (p < 0) return 0; const j = p | 0, v = tape[j]; return v + (p - j) * (tape[j + 1] - v); };
  for (let i = 0; i < len; i++) {
    if (i % 32 === 0) run = 1 + wow * Math.sin(slow * i) + wow / 4 * Math.sin(quick * i);
    const e = thin.run(dark.run(l1 * hear(i - h1 * run) + l2 * hear(i - h2 * run) + l3 * hear(i - h3 * run))); wet[i] = e; const v = (i < n ? .5 * (dry[2 * i] + dry[2 * i + 1]) : 0) + again * e; tape[i] = v / (1 + .35 * Math.abs(v)); // the tape takes a loud sound softer
  }
  const f = Math.round(half * .3); for (let i = 0; i < f; i++) wet[len - 1 - i] *= i / f;
  const all = wet.slice(); for (let i = 0; i < n; i++) all[i] += dry[2 * i]; let k = 0; for (let i = 0; i < len; i++) if (Math.abs(all[i]) > Math.abs(all[k])) k = i; const was = all[k]; level(all, half, { gate: true }); const g = all[k] / (was || 1);
  for (let i = 0; i < dry.length; i++) dry[i] *= g; for (let i = 0; i < len; i++) wet[i] *= g; return { dry, wet, half };
}

/** A loop of tape with a calculated voice on it that says "see, oh, ah, oo" on one pitch. It has the hiss of a tape, and it runs a little unevenly. It has no high part, so 24000 samples a second are enough. */
export function voiceLoop({ rate = 24000, hz = 196, hiss = .006, wow = .0014 }) {
  const x = speech(rate, hz), len = x.length, data = new Float32Array(len), rnd = dice(9), top = new Filter().set(7000, .7, rate), depth = wow * len / TAU;
  for (let i = -1000; i < len; i++) { const p = (i + depth * Math.sin(TAU * i / len) + len) % len, j = Math.floor(p), v = 1.3 * (x[j] + (p - j) * (x[(j + 1) % len] - x[j])), y = top.run(v / (1 + .3 * Math.abs(v))); if (i >= 0) data[i] = y + hiss * rnd(); }
  return { data: level(data, rate, { gate: true }), loop: [0, len / rate], rate };
}

/**
 * One turn of a step sequencer that plays a synthesizer. Each step has three knobs, as on the real panel. pitch: semitones above the key. open: how far the filter opens. loud: how loud the step is, and 0 is a rest.
 * step: seconds. cut: where the closed filter stands, as a multiple of the pitch. peak: how much the filter whistles.
 */
export function pattern({ hz, rate, force = .8, pitch = [0, 0, 12, 0, 7, 0, 3, 12, 0, 10, 7, 15], open = [.55, .3, .9, 0, .6, .35, .7, 1, .4, .6, .45, .8], loud = [1, .6, .85, 0, .9, .6, .75, 1, .6, .8, .65, .9], step = .125, cut = 1.2, peak = .5 }) {
  const each = Math.round(step * rate), data = new Float32Array(each * pitch.length), two = ladder('moog', peak), poles = two.map(() => new Filter()), rise = rate * .002, fall = rate * .006;
  for (let k = 0; k < pitch.length; k++) {
    const f = hz * up(pitch[k]), a = f / 2 / rate, b = f * 1.003 / rate; let p = 0, q = 0; if (!loud[k]) continue;
    for (let i = 0; i < each; i++) {
      const t = i / rate; if (i % 24 === 0) { const c = hz * cut * 2 ** ((1 + 3.2 * open[k] * (.55 + .55 * force)) * Math.exp(-t / .07)); two.forEach((w, n) => poles[n].set(c * w.w, w.q, rate)); }
      const v = .6 * saw(p, a) + .5 * pulse(q, b, .4), env = Math.min(1, i / rise, (each - 1 - i) / fall) * Math.exp(-t / .16) * loud[k]; data[k * each + i] = env * poles[1].run(poles[0].run(v)); if ((p += a) >= 1) p--; if ((q += b) >= 1) q--;
    }
  }
  return { data: level(data, rate, { gate: true }), loop: [0, data.length / rate] };
}

/**
 * Two complete voices for each key, as in the synthesizer of 1977: here a sawtooth and a pulse, and each has a filter that takes away the low part and one that takes away the high part. Our filters have 12 dB for each octave.
 * apart: cents between the two, half of them below the key and half above it. bend: cents from which the tone slides up at its start. press: the seconds in which the finger leans on the key. Then the tone gets louder, brighter and begins to shake. vibrato: Hz and cents.
 */
export function swelling({ hz, rate, force = .8, apart = 6, bend = -70, press = [.8, 2.2], vibrato = [5.4, 16], cut = 1.6, sweep = 3.4 }) {
  const turns = near(1.9 * hz), size = Math.round(turns / hz * rate), from = Math.round((press[1] + .1) * rate), len = from + size, data = new Float32Array(len), T = size / rate, extra = Math.round(turns * (2 ** (apart / 1200) - 1)), one = (turns - (extra >> 1)) / size, two = (turns + extra - (extra >> 1)) / size, shakes = near(vibrato[0] * T), wide = near(.7 * T), cents = Math.LN2 / 1200, bright = .55 + .6 * force;
  const f = [0, 1].map(() => [new Filter(true), new Filter()]); let p = 0, q = .3, run = 1, lean = 0, shake = 0, amp = 0, width = .5;
  for (let i = 0; i < len; i++) {
    if (i % 32 === 0) {
      const t = i / rate, j = i - from; lean = ease((t - press[0]) / (press[1] - press[0])); shake = Math.sin(TAU * shakes * j / size) * lean; width = .42 + .16 * Math.sin(TAU * wide * j / size); const body = t < .11 ? ease(t / .11) : .45 + .55 * Math.exp(-(t - .11) / .3);
      const c = hz * cut * bright * (1 + sweep * body * .8 + sweep * .6 * lean) * (1 + .06 * shake) + 120; f.forEach(([h, l], n) => { h.set(hz * (n ? .7 : .4), .9, rate); l.set(c * (n ? 1.25 : 1), 1.3, rate); }); run = 1 + cents * (vibrato[1] * shake + (t < .6 ? bend * Math.exp(-t / .045) : 0)); amp = .74 + .26 * lean;
    }
    const a = one * run, b = two * run, on = i < rate * .07 ? ease(i / rate / .07) : 1; data[i] = on * amp * (.55 * f[0][1].run(f[0][0].run(saw(p, a))) + .42 * f[1][1].run(f[1][0].run(pulse(q, b, width)))); if ((p += a) >= 1) p--; if ((q += b) >= 1) q--;
  }
  return { data: level(data, rate, { from }), loop: [from / rate, len / rate] };
}

// ---------- The recipes ----------
const kept = new Map(), step = f => Math.max(1, Math.round(f * 5)) / 5;
/** The last notes stay in memory, so that a repeated note costs nothing. */
function note(make, o) { const key = make.name + JSON.stringify(o); let r = kept.get(key); kept.delete(key); kept.set(key, r ??= make(o)); if (kept.size > 12) kept.delete(kept.keys().next().value); return r; }
/** The loudness of a note that needs a correction, from a list [[note, factor], ...]. */
const table = (list, n) => { if (!list) return 1; const i = list.findIndex(([m]) => m >= n); if (i < 1) return list.at(i ? -1 : 0)[1]; const [[a, x], [b, y]] = [list[i - 1], list[i]]; return x + (y - x) * (n - a) / (b - a); };
/** Starts samples. rise: seconds, so that a loop does not begin with a click. */
function start(c, out, { data, loop, rate = c.sampleRate }, at, loud, { speed = 1, rise = .003, side = 0 } = {}) {
  const b = c.createBuffer(1, data.length, rate), s = c.createBufferSource(), g = c.createGain(); b.copyToChannel(data, 0); s.buffer = b; s.playbackRate.value = speed; if (loop) { s.loop = true; [s.loopStart, s.loopEnd] = loop; }
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + rise); s.connect(g); if (side) { const p = c.createStereoPanner(); p.pan.value = side; g.connect(p).connect(out); } else g.connect(out); s.start(at); return { s, g };
}
/** Lets samples go out and returns the seconds until it is quiet. */
const stop = ({ s, g }, when, release) => { g.gain.setTargetAtTime(0, when, release / 4); s.stop(when + release * 2); return release * 2; };
const split = ({ note: n, hz, at, force, level: list, release, ...w }) => ({ n, hz, at, loud: force ** 1.4 * table(list, n), force: step(force), release, w });

export const moreElectronic = {
  divided(c, out, o) { const { hz, at, loud, release = .04, w } = split(o), v = start(c, out, note(divided, { hz, rate: c.sampleRate, ...w }), at, loud); return when => stop(v, when, release); },
  /** The string ends with the key. The tape runs on, and its echoes go out slowly. */
  echoes(c, out, o) { const { n, hz, at, loud, release = 1.1, w } = split(o), { dry, wet, half } = note(echoes, { hz, note: n, rate: c.sampleRate, ...w }), a = start(c, out, { data: dry }, at, loud, { rise: .001 }), b = start(c, out, { data: wet, rate: half }, at, loud); return when => { stop(a, when, .07); return stop(b, when + .3, release) + .3; }; },
  /** The key sets the speed of the tape. A second machine plays the same loop a little slower (apart), so the two voices slowly slide away from each other. */
  tapeloop(c, out, o) { const { hz, at, loud, release = .06, w: { home = 196, apart = .006, ...w } } = split(o), tape = note(voiceLoop, { hz: home, ...w }), two = [1, 1 - apart].map((v, i) => start(c, out, tape, at, loud * .68, { speed: hz / home * v, side: i ? .35 : -.35 })); return when => Math.max(...two.map(v => stop(v, when, release))); },
  pattern(c, out, o) { const { hz, at, loud, force, release = .05, w } = split(o), v = start(c, out, note(pattern, { hz, rate: c.sampleRate, force, ...w }), at, loud); return when => stop(v, when, release); },
  swelling(c, out, o) { const { hz, at, loud, force, release = .45, w } = split(o), v = start(c, out, note(swelling, { hz, rate: c.sampleRate, force, ...w }), at, loud); return when => stop(v, when, release); },
};
