// Small changes of time, length and force, as players make them, so that a score does not sound like a machine. Each change follows a published rule of music performance, see docs/SOUND.md.
// The amounts are our own, and small: one can feel them, and nobody should notice them. The same piece gives the same result each time. No browser code, so that node can test it.
import { familyOf } from './shape.js';
import { atOnce } from './steps.js';
import { clamp, dice } from './tone.js';

/** Seconds: the most that a single note moves against the beat. */
export const MOST = .015;
const GRID = .02 /* seconds between two points of the curve of the tempo */, ARCH = .015 /* of the tempo, from the ends of a phrase to its middle */, LAST = .74 /* of the tempo, at the last note */, OCTAVE = 1.2 /* dB for an octave higher */, PHRASE = 1.1 /* dB from the ends of a phrase to its middle */, COMMA = .3 /* seconds, where the score has a comma for the breath */, LONGER = 1.9 /* times as long as its neighbors: a note that ends a phrase */;
const arch = u => 4 * u * (1 - u), middle = l => [...l].sort((a, b) => a - b)[l.length >> 1];

/** Does the score get faster toward its end, as with "stringendo al fine"? Then nobody slows down there. bars: from parse(). The last two bars count against those eight bars before. */
export function hurries(bars) { const pace = k => { const [a, b] = bars.slice(k - 2, k); return (b?.at - a?.at) / (b?.w - a?.w); }, n = bars.length; return n > 10 && pace(n) < .98 * pace(n - 8); }

/** The freedom of the players in real time. Their times are seconds of the score, and at half speed each of these lasts two: then a breath of a tenth of a second would be a hole of two tenths. A player breathes as fast in slow music as in quick music, so at a slow speed everything that somebody does by himself gets shorter by this, and lasts as long as at full speed. */
const human = speed => Math.min(1, speed);

/** The time of the players for each time of the score. bars: [{ at, n }]. All players have the same curve, so they stay together. speed: as in perform(). Returns { at(score), back(players) }. */
export function tempo(length, bars, last, speed = 1) {
  const full = bars.filter(b => b.n > 0).map(b => b.at), phrases = full.filter((_, i) => i % 4 === 0), long = full.length > 1 ? middle(full.slice(1).map((t, i) => t - full[i])) : 2, rit = hurries(bars) ? 0 : Math.min(long, 2.5, length / 6), n = Math.ceil(length / GRID) + 2, t = new Float64Array(n);
  for (let i = 1, k = 0; i < n; i++) {
    const s = (i - .5) * GRID; while (phrases[k + 1] <= s) k++; const a = phrases[k] ?? 0, b = phrases[k + 1] ?? length, arc = full.length > 3 && s >= a && b - a > 1.5 ? ARCH * human(speed) * (arch((s - a) / (b - a)) - 2 / 3) : 0, x = rit > 0 ? clamp((s - last + rit) / rit) : 0;
    t[i] = t[i - 1] + GRID / ((1 + arc) * Math.cbrt(1 + (LAST ** 3 - 1) * x)); // the end: the tempo of a runner who stops
  }
  const find = v => { let a = 0, b = n - 2; while (a < b) { const m = (a + b + 1) >> 1; if (t[m] <= v) a = m; else b = m - 1; } return a; };
  return { at: s => { const x = Math.max(0, s) / GRID, i = Math.min(n - 2, Math.floor(x)); return t[i] + (x - i) * (t[i + 1] - t[i]); }, back: v => { const i = find(v); return (i + (v - t[i]) / (t[i + 1] - t[i])) * GRID; } };
}

/**
 * A bass that comes again and again without a change, as under a canon or a chaconne: how many chords one turn has, or 0. Such a line has no long note and no rest that ends a phrase, so each turn is one.
 * A turn has four chords or more, lasts four seconds or more, and comes at least six times. A shorter figure is an accompaniment, and that goes on.
 */
export function ground(chords, gaps) {
  const low = chords.map(c => c.list[0].note), n = chords.length, again = k => { for (let i = 0; i + k < n - 1 /* the last one is longer */; i++) if (low[i] !== low[i + k] || Math.abs(gaps[i] - gaps[i + k]) > .05 * gaps[i]) return false; return true; };
  for (let k = 1; k <= 16 && 6 * k <= n; k++) if (again(k)) return k > 3 && chords[k].start - chords[0].start >= 4 ? k : 0; return 0;
}

/** The points of a held note that gets louder or softer, as gains. start and at: when it begins, and the time of the players. */
const grown = (e, start, at) => e.grow && { grow: e.grow.map(([t, by]) => [Math.max(0, at(e.start + t) - start), by ** 1.4]) };
/**
 * events: from parse(), in any order. bars: from parse(). free: false keeps everything as it is written: dances, drum machines and all that a sequencer plays. speed: as in perform(). At a slow one the breaths, the small gaps and the small shifts of the players last no longer for the ear than at full speed, and only the music itself gets longer, with the slower end.
 * Returns { notes, at, back }. notes: [{ e, start, dur, force, swell, grow }], one for each event in the same order, in the time of the players. swell: how much louder the middle of a long note is, in dB. grow: [[seconds after its start, gain]] for a held note that the score makes louder or softer. Such a note has no swell of its own.
 */
export const express = (events, how) => atOnce(playing(events, how));
/** The same in small steps, for gently(). */
export function* playing(events, { bars = [], free = true, speed = 1 } = {}) {
  if (!free || !events.length) return { notes: events.map(e => ({ e, start: e.start, dur: e.dur, force: e.force, swell: 0, ...grown(e, e.start, s => s) })), at: s => s, back: s => s };
  const { at, back } = tempo(Math.max(...events.map(e => e.start + (e.dur || 0))), bars, Math.max(...events.map(e => e.start)), speed), real = human(speed), parts = new Map(), out = new Map(); for (const e of events) (parts.get(e.voice) ?? parts.set(e.voice, []).get(e.voice)).push(e);
  for (const [voice, own] of parts) {
    yield; const roll = dice((Number(voice) || 0) * 7919 + 17), chords = []; for (const e of own.sort((a, b) => a.start - b.start || a.note - b.note)) { const c = chords.at(-1); if (c && e.start - c.start < .005) c.list.push(e); else chords.push({ start: e.start, list: [e] }); }
    const usual = own.reduce((s, e) => s + e.note, 0) / own.length, gap = i => chords[i + 1] ? chords[i + 1].start - chords[i].start : Math.max(...chords[i].list.map(e => e.dur || 0)), gaps = chords.map((_, i) => gap(i)), ends = chords.map((c, i) => { const next = chords[i + 1]; if (!next) return true; if (c.list.some(e => e.slur)) return false; const over = Math.max(...c.list.map(e => e.start + (e.long ?? e.dur ?? 0))) /* a dot is no rest */, near = [gaps[i - 2], gaps[i - 1], gaps[i + 1], gaps[i + 2]].filter(v => v > 0); return next.start - over > .12 || gaps[i] > LONGER * middle(near); }), turn = ground(chords, gaps), luck = dice((Number(voice) || 0) * 7907 + 5); let high = 1, lift = 0; if (turn) for (let i = turn - 1; i < chords.length; i += turn) ends[i] = true;
    for (let i = 0, from = 0, to = -1; i < chords.length; i++) {
      if (i > to) { from = i; to = i; while (to < chords.length - 1 && !(ends[to] && to - from > 1)) to++; /* a phrase has at least three notes */ if (turn) { high = .4 + 1.2 * luck(); lift = 1.6 * (luck() - .5); } /* nobody plays each turn the same */ }
      const c = chords[i], next = chords[i + 1], u = to > from ? (i - from) / (to - from) : .5, short = i && next && gaps[i] < .7 * gaps[i - 1] && gaps[i] < .75 * gaps[i + 1]; // a short note between long ones comes late, and so it is still shorter
      const shift = clamp((short ? Math.min(.011, .08 * gaps[i]) : 0) + (roll() + roll() - 1) * .004, -MOST, MOST) * real; c.shift = i ? shift : Math.max(0, shift);
      for (const e of c.list) {
        const again = next && !e.slur && next.list.some(f => Math.abs(f.note - e.note) < .01), room = next ? next.start - e.start - (e.dur ?? 0) : 1, breath = e.dur == null || room > .03 ? 0 : real * (e.breath ? Math.min(COMMA, .3 * e.dur) : ends[i] && i === to && !familyOf(e.id).sings /* he breathes where the score has a rest */ ? Math.min(.09, .2 * e.dur) * (turn ? high / 1.6 : 1) : again ? clamp(.12 * e.dur, .015, .06) : 0);
        const db = clamp(OCTAVE * (e.note - usual) / 12, -1.5, 1.5) + PHRASE * high * (arch(u) - .6) + lift + (roll() - .5) * .7, start = Math.max(0, at(e.start) + c.shift); out.set(e, { e, start, dur: e.dur == null ? e.dur : Math.max(.03, at(e.start + e.dur - breath) - start), force: clamp(e.force * 10 ** (db / 28), .02, 1), swell: e.dur > .6 && !e.grow ? clamp(.8 + .5 * (e.dur - .6), 0, 1.8) : 0, ...grown(e, start, at) });
      }
    }
    // A note that goes on to the next one ends where that one really begins.
    for (let i = 0; i < chords.length - 1; i++) for (const e of chords[i].list) { const o = out.get(e); if (e.dur && Math.abs(e.start + e.dur - chords[i + 1].start) < .01 && Math.abs(o.start + o.dur - at(e.start + e.dur)) < 1e-9) o.dur = Math.max(.03, out.get(chords[i + 1].list[0]).start - o.start); }
  }
  return { notes: events.map(e => out.get(e)), at, back };
}
