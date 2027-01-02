// The beat: meters, tempo, and the way of a baton. For the MetroGnome, for a real score, and for the games. Without three.js, so that node can test it.
// The ways of two, three, four and six beats follow Karl W. Gehrkens, Essentials in Conducting (1919), chapters 3 to 5, https://www.gutenberg.org/ebooks/22392: the first beat goes down, the last one up, the baton makes a rebound at each beat, and it waits in a hold.
import { CALM, fade, swing } from './beard.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const SLOWEST = 20, FASTEST = 300;

/** The meters of the MetroGnome. beats: the length of each beat, in the note that the tempo counts. parts: into how many eighths (or thirds of a bar) each beat falls. */
export const METERS = [
  { id: '1', name: '1 in a bar', counts: 'bars', beats: [1], parts: [3] },
  { id: '2/4', name: '2/4', counts: 'quarter notes', beats: [1, 1], parts: [2, 2] },
  { id: '3/4', name: '3/4', counts: 'quarter notes', beats: [1, 1, 1], parts: [2, 2, 2] },
  { id: '4/4', name: '4/4', counts: 'quarter notes', beats: [1, 1, 1, 1], parts: [2, 2, 2, 2] },
  { id: '6/8', name: '6/8, in 2', counts: 'dotted quarter notes', beats: [1, 1], parts: [3, 3] },
  { id: '6/8-6', name: '6/8, in 6', counts: 'eighth notes', beats: [1, 1, 1, 1, 1, 1], parts: [1, 1, 1, 1, 1, 1] },
  { id: '5/8-3+2', name: '5/8 as 3 + 2', counts: 'quarter notes', beats: [1.5, 1], parts: [3, 2] },
  { id: '5/8-2+3', name: '5/8 as 2 + 3', counts: 'quarter notes', beats: [1, 1.5], parts: [2, 3] },
  { id: '7/8-2+2+3', name: '7/8 as 2 + 2 + 3', counts: 'quarter notes', beats: [1, 1, 1.5], parts: [2, 2, 3] },
  { id: '7/8-3+2+2', name: '7/8 as 3 + 2 + 2', counts: 'quarter notes', beats: [1.5, 1, 1], parts: [3, 2, 2] },
  { id: '7/8-2+3+2', name: '7/8 as 2 + 3 + 2', counts: 'quarter notes', beats: [1, 1.5, 1], parts: [2, 3, 2] },
];
export const meterOf = id => METERS.find(m => m.id === id) || METERS[3];

/** What can click between the beats. Each gives the places in a beat, as parts of it. */
const even = n => Array.from({ length: n - 1 }, (_, i) => (i + 1) / n), plain = m => m.parts.every(p => p === 2);
export const BETWEEN = [
  { id: 'none', name: 'Nothing', suits: () => true, places: () => [] },
  { id: 'eighths', name: 'Eighths', suits: m => m.id !== '1' && m.parts[0] > 1, places: n => even(n) },
  { id: 'triplets', name: 'Triplets', suits: plain, places: () => even(3) },
  { id: 'swing', name: 'Swing', suits: plain, places: () => [2 / 3] }, // the first of the two eighths is twice as long
  { id: 'sixteenths', name: 'Sixteenths', suits: m => m.id !== '1', places: n => even(2 * n) },
  { id: 'halves', name: '2 in a bar', suits: m => m.id === '1', places: () => even(2) },
  { id: 'thirds', name: '3 in a bar', suits: m => m.id === '1', places: () => even(3) }, // a fast waltz
  { id: 'quarters', name: '4 in a bar', suits: m => m.id === '1', places: () => even(4) },
];
export const betweenOf = (id, meter) => BETWEEN.find(b => b.id === id && b.suits(meter)) || BETWEEN[0];

/** The Italian names with their usual ranges in beats a minute, after https://en.wikipedia.org/wiki/Tempo. They overlap: a name says more about the character than about the speed. */
export const NAMES = [['Larghissimo', 0, 24], ['Grave', 24, 40], ['Largo', 40, 66], ['Adagio', 44, 76], ['Andante', 56, 108], ['Moderato', 108, 120], ['Allegro', 120, 156], ['Vivace', 156, 176], ['Presto', 168, 200], ['Prestissimo', 200, Infinity]];
/** The names that fit a tempo, the slowest first. */
export const namesOf = bpm => NAMES.filter(([, a, z]) => bpm >= a && (bpm < z || (bpm === z && !NAMES.some(([, b]) => b === z)))).map(([n]) => n);

/** Tempo by tapping. EQUAL: gaps are equal when each one lies so near to their average. TWICE: seconds, a finger that touches sooner has bounced. LAST: so many gaps make the average. */
const EQUAL = .15, TWICE = .15, LAST = 6, mean = l => l.reduce((a, b) => a + b, 0) / l.length, equal = l => l.every(g => Math.abs(g / mean(l) - 1) <= EQUAL);
/**
 * tap(seconds) returns { bpm, more, even }. bpm: 60 divided by the average of the gaps, or null while the tempo stays as it was: it needs three taps in a row with equal gaps. more: so many taps are missing. even: false when the last gap was another one than that before it.
 * After that each tap that fits joins the average, and one that does not fit changes nothing. Three taps in a row that agree on another tempo begin a new average. After a pause all begins again. Only the time between two taps counts, so it does not matter how late a device is.
 */
export function tapper() {
  let last = -Infinity, good = 0 /* the last tap that belongs to the tempo */, gaps = [] /* that make the tempo */, row = [] /* equal ones that belong to no tempo yet */, said = null;
  const fits = gap => gaps.length > 0 && Math.abs(gap / mean(gaps) - 1) <= EQUAL, join = (list, t, rest = []) => { gaps = list.slice(-LAST); row = rest; good = t; return { bpm: clamp(Math.round(60 / mean(gaps)), SLOWEST, FASTEST), more: 0, even: true }; };
  return t => {
    const gap = t - last; if (gap < TWICE) return said; last = t; if (gap > 60 / SLOWEST * 1.1) { gaps = []; row = []; return (said = { bpm: null, more: 2, even: true }); }
    const n = row.push(gap); while (!equal(row)) row.shift(); const whole = fits(t - good); // the tap between was one too many. But who taps twice as fast looks the same until his next tap, so the row stays
    return (said = fits(gap) ? join([...gaps, gap], t) : row.length > (whole ? 2 : 1) ? join(row.slice(-2), t) : whole ? join([...gaps, t - good], t, row) : { bpm: null, more: 1, even: row.length === n && !gaps[0] });
  };
}

// ---- counting ----
/**
 * What the MetroGnome counts. bpm: the tempo at the start. lead: bars of the count-in. by, every, goal: faster by so many beats after so many bars, up to the goal, or slower down to it. play, rest: so many bars with clicks, then so many in silence.
 * from: the bar from which the training counts: a new tempo of the visitor begins it again. score(bar, k): for a tale or a game that is no usual metronome, what is different in this beat, such as { size, clicks }.
 */
export const SETUP = { bpm: 80, meter: '4/4', between: 'none', strong: true, lead: 0, by: 0, every: 4, goal: 120, play: 0, rest: 0, from: 0 };
/** The tempo of a bar. The count-in has the numbers below 0 and the tempo of the start. */
export const tempoAt = ({ bpm, by, every, goal, from }, bar) => { const steps = Math.max(0, Math.floor((bar - from) / Math.max(1, every))), to = bpm + Math.abs(by) * steps * Math.sign(goal - bpm); return by ? (goal < bpm ? Math.max(goal, to) : Math.min(goal, to)) : bpm; };
/** Is this one of the bars in which the visitor keeps the time alone? */
export const silentAt = ({ play, rest }, bar) => play > 0 && rest > 0 && bar >= 0 && bar % (play + rest) >= play;
/** One beat, for the clicks and for the baton. k: its number in the bar, from 0. usual: its seconds. clicks: [{ at: the part of the beat, role, gain }]. */
export function beatAt(setup, bar, k) {
  const m = meterOf(setup.meter), i = Math.min(k, m.beats.length - 1), bpm = tempoAt(setup, bar), silent = silentAt(setup, bar), short = clamp((bpm / m.beats[i] - 60) / 120, 0, 1);
  return { bar, k: i, of: m.beats.length, bpm, usual: m.beats[i] * 60 / bpm, silent, lead: bar < 0, size: sizeAt(m.beats[i] * 60 / bpm), short: .25 + .5 * short, clicks: silent ? [] : [{ at: 0, role: i || !setup.strong ? 'beat' : 'first' }, ...betweenOf(setup.between, m).places(m.parts[i]).map(at => ({ at, role: 'between' }))], ...setup.score?.(bar, i) };
}
/** The beat after this one. */
export function after(setup, { bar, k }) { const n = meterOf(setup.meter).beats.length; return k + 1 < n ? beatAt(setup, bar, k + 1) : beatAt(setup, bar + 1, 0); }
/** A fast beat has a small way, or the arm would fly. */
const sizeAt = usual => clamp((usual / .6) ** .5, .5, 1.08);

// ---- the way of the baton ----
// The places of the beats as the conductor sees them: x to his right, y up, and 1 is the height from which the first beat falls. Who looks at him sees a mirror.
const WAYS = { // five: he beats a two and a three, or a three and a two. This one way for all five is a common one of today
  1: [[0, 0]],
  2: [[0, 0], [.3, .14]],
  3: [[0, 0], [.62, .03], [.16, .2]],
  4: [[0, 0], [-.55, .03], [.62, .03], [.14, .22]],
  5: [[0, 0], [-.35, .03], [-.68, .06], [.62, .03], [.14, .22]],
  6: [[0, 0], [-.3, .03], [-.62, .06], [.62, .03], [.4, .12], [.12, .26]],
};
/** Where he holds the baton when he does nothing: low, beside him. And his beard hangs still. */
export const REST = [.05, -.22, 0, 0, 1];
/** After the last beat the baton sinks to its rest in DOWN seconds, and the beard swings a little longer: all is still after SINK. sinkAt(): the place `sec` seconds later. from: where it was. to: where it belongs now, when he begins again before it is down. */
const DOWN = .6; export const SINK = CALM, sinkAt = (from, sec, to = REST) => { const e = smooth(clamp(sec / DOWN, 0, 1)), old = fade(from.slice(2), sec), way = (a, b) => a + (b - a) * e; return to.map((v, i) => (i < 2 ? way(from[i], v) : i < 4 ? v + old[i - 2] : way(old[2], v))); };
/** How far one place is from another: below a hair he need not be drawn again. */
export const apart = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
/** How many beats a way can have. */
export const MOST = 6;
const smooth = f => f * f * (3 - 2 * f);
/** The arm throws the point of a long staff farther than the usual way, by these parts of it: to the sides and where a beat stands, between two beats, and before the first beat of a bar, which comes from above his hat already. A beat of TIME seconds or more leaves room for all of that, and one of QUICK or less for nothing: there the point flies fast enough. */
const WIDER = .32, HIGHER = .5, FIRST = .15, QUICK = .32, TIME = .6, throws = (b, arm) => (arm ? smooth(clamp((b.usual - QUICK) / (TIME - QUICK), 0, 1)) : 0);
const spot = (b, arm) => (b?.of ? WAYS[b.of][b.k].map(v => v * b.size * (1 + WIDER * throws(b, arm))) : REST), high = (b, arm) => (b.k ? (b.of === 2 ? .52 : .42) * (1 + HIGHER * throws(b, arm)) : 1 + FIRST * throws(b, arm)) * b.size;
/**
 * The place of the baton between two beats, f from 0 to 1. a or b is null at rest. At f = 0 and f = 1 stands the point of a beat: the lowest place, with a sharp turn when the notes are short and a rounder one when they are long.
 * After the rebound the baton waits at its highest place while a hold lasts (held), and what comes next begins from there. arm: true for the way that his arm gives to the point of his staff. Returns [x, y].
 */
export function stroke(a, b, f, held = false, arm = false) {
  const [ax, ay] = spot(a, arm), [bx, by] = spot(b, arm), short = b ? b.short : a.short, first = b?.k === 0, top = Math.max(b ? high(b, arm) : .2, held ? .8 * (b || a).size : 0), round = 1.5 - .5 * short;
  const side = held ? smooth(clamp(f * 2, 0, 1)) * .5 + smooth(clamp(f * 2 - 1, 0, 1)) * .5 : smooth(first ? Math.min(1, f / .6) : f); // to the first beat he comes from straight above
  const hop = Math.sin(Math.PI * f), up = (f < .5 ? a : b) ? hop ** round : hop * hop; // out of the rest and into it he moves softly
  return [ax + (bx - ax) * side, ay + (by - ay) * smooth(f) + top * (b && !first && short > .6 ? .8 : 1) * up];
}
/** Does a beat last longer than it is written, as in a hold? The beats of a score say it themselves. zero: when it would have begun in the tempo that it has now, see sound/metronome.js. */
export const waits = b => b.hold ?? b.held ?? b.end - (b.zero ?? b.t) > b.usual * 1.25;
/** How far a beat has gone at t, from 0 to 1. A beat that waits goes up, stays there, and comes down in its own time. marks: [[time, part], ...] when its tempo has changed on the way. */
export function phase(b, t) {
  const i = b.marks?.findLastIndex(m => m[0] <= t), [t0, f0] = b.marks?.[Math.max(0, i)] || [b.t, 0], next = b.marks?.[i + 1], held = waits(b), f = next ? f0 + (t - t0) / (next[0] - t0) * (next[1] - f0) : f0 + (t - t0) / (held || b.marks ? b.usual : b.end - b.t);
  return clamp(!held || f < .5 ? f : Math.max(.5, 1 - (b.end - t) / b.usual), 0, 1);
}
/** The index of the last thing that has begun at t, or -1. */
export function lastOf(list, t) { let a = 0, z = list.length; while (a < z) { const m = (a + z) >> 1; if (list[m].t <= t) a = m + 1; else z = m; } return a - 1; }
/**
 * Where the baton is at a moment. beats: [{ t, end, usual, k, of, size, short }] in the order of time; end is the time of the next beat. Before the first beat he lifts the baton, for `rise` seconds if it has that, and after the last one he lets it sink.
 * Returns { at, beat, since, beats, i, f }. at: [x, y] of the baton and then the swing of the beard, see beard.js. beat is the present one, or null, and since how many seconds ago it was. i, f: its number in the list `beats` and how far it has gone, for acting.js; -1 in the upbeat.
 */
export function pose(beats, t) {
  const i = lastOf(beats, t), a = beats[i], next = beats[i + 1], first = beats[0]; if (!first) return { at: [...REST], beat: null, since: Infinity, beats, i: -1, f: 0 };
  if (!a) { const long = first.rise ?? clamp(first.usual, .3, 1), f = 1 - (first.t - t) / long; return { at: f <= 0 ? [...REST] : [...stroke(null, first, f), ...REST.slice(2)], beat: null, since: Infinity, beats, i: -1, f: Math.max(0, f) }; }
  const since = t - a.t, sway = f => swing(beats[i - 1], a, f, waits(a), a.n ?? i); if (!next && t > a.end) return { at: [...REST.slice(0, 2), ...fade(sway(1), t - a.end)], beat: null, since, beats, i, f: 1 };
  const f = phase(a, t); return { at: [...stroke(a, next, f, waits(a)), ...sway(f)], beat: a, since, beats, i, f };
}
/** The whole way of one bar as points, for a line in the air, and the place of each beat. beat: a list of the beats of a bar, from beatAt() or follow(). arm: as in stroke(). */
export function wayOf(beats, steps = 24, arm = false) { return { line: beats.flatMap((a, i) => Array.from({ length: steps }, (_, j) => stroke(a, beats[(i + 1) % beats.length], j / steps, false, arm))).concat([spot(beats[0], arm)]), beats: beats.map(b => spot(b, arm)) }; }

// ---- a real score ----
/** The beats of a bar, as parts of a whole note. unit: the note that the tempo of this bar counts, and quick(length): is a beat of this length too short for an arm? Then two or three beats become one. */
export function split(num, den, unit, quick = () => false) {
  const bar = num / den, threes = num % 3 === 0 && num > 3 && den >= 8, odd = num >= 5 && num % 2 && num % 3 && (den >= 8 || num > 6), groups = () => { const twos = Array((num - 3) / 2).fill(2 / den), all = num === 5 ? [3 / den, ...twos] : [...twos, 3 / den]; return all.length > MOST ? [bar] : all; }; // 5/8 is 3 + 2, 7/8 is 2 + 2 + 3
  let n = Math.round(bar / unit); if (odd && unit * den !== 1) return groups();
  if (n < 1 || Math.abs(n * unit - bar) > 1e-6 || (threes && unit * den > 1 && unit * den % 3)) n = threes ? num / 3 : num; // a 6/8 has two beats, also where the tempo is given in quarter notes: three of them are another meter
  while ((n > MOST || quick(bar / n)) && n > 1) { if (threes && n % 3 === 0) n /= 3; else if (n % 2 === 0) n /= 2; else if (n % 3 === 0) n /= 3; else if (odd && n === num) return groups(); else break; }
  return Array(n > MOST ? 1 : n).fill(bar / (n > MOST ? 1 : n));
}
/**
 * The beats of a score that parse() has read, for pose(): [{ t, end, w, usual, k, of, bar, size, short }], with w: its place in whole notes. The first ones can lie before 0: an upbeat is the end of a bar, and he begins that bar where a whole beat fits.
 * A tempo that changes is in the clock of the score. In a hold the beats that nobody plays fall away, and he waits.
 */
export function follow({ events, bars, tune, at, clock, unit: counted }) {
  if (!bars?.length || !at) return []; const E = 1e-4, unit = (tune.metaText?.tempo?.duration || []).reduce((a, b) => a + b, 0) || tune.getBeatLength(), head = tune.getMeterFraction(), meters = [{ w: 0, num: +head.num || 4, den: +head.den || 4 }]; let fresh = null;
  for (const el of tune.lines.flatMap(l => l.staff?.[0].voices[0] || [])) { // a new meter counts from the next note or rest
    if (el.el_type === 'meter') fresh = el.type === 'cut_time' ? [2, 2] : el.type === 'common_time' ? [4, 4] : [+el.value?.[0]?.num, +(el.value?.[0]?.den || 4)]; else if (fresh && el.currentTrackWholeNotes !== undefined) { if (fresh[0] > 0 && fresh[1] > 0) meters.push({ w: [el.currentTrackWholeNotes].flat()[0], num: fresh[0], den: fresh[1] }); fresh = null; }
  }
  const time = w => (w < 0 ? w * clock(1 / 64) * 64 : at(w)), stands = w => at(w + 2 * E) - at(w + E) > 1.5 * (clock(w + 2 * E) - clock(w + E)), new_ = new Set(events.map(e => e.start.toFixed(3))), over = Math.max(...events.map(e => e.start + (e.long || e.dur))), out = []; let gone = 0;
  bars.forEach(({ w, n }, i) => {
    const m = meters.findLast(m => m.w <= w + E), full = m.num / m.den, end = bars[i + 1]?.w ?? w + full, has = end - w, rate = (clock(end) - clock(w)) / has; if (!(has > E)) return;
    const beats = split(m.num, m.den, counted?.(w) ?? unit, l => l * rate < .3), missing = full - has, from = missing > E ? (!i ? missing : Math.abs(gone - missing) < E ? gone : 0) : 0; gone = missing > E && !from ? has : 0; // an upbeat, or the second half of a bar that a repeat has cut
    for (let p = -from, k = 0; p < has - E && (i < bars.length - 1 || p < E /* also a bar that is silent */ || time(w + p) < over - .02); p += beats[k], k = (k + 1) % beats.length) {
      const s = w + p; if (p + beats[k] <= E || (p < -E && i)) continue; const t = time(s), stop = time(s + Math.min(beats[k], has - p)), usual = Math.max(.05, beats[k] * rate), last = out.at(-1);
      if (last?.held && stands(s) && stands(s - 3 * E) && !new_.has(t.toFixed(3))) { last.end = stop; continue; } // the same hold goes on
      out.push({ t, end: stop, w: s, usual, k, of: beats.length, num: m.num, bar: n, held: stop - t > 1.25 * Math.max(usual, s < 0 ? 0 : clock(s + Math.min(beats[k], has - p)) - clock(s)) /* a slower tempo that begins in the middle of a bar is no hold */ });
    }
  });
  // How loud and how short the notes of a beat are. A beat without a new note goes on like the one before.
  let j = 0, loud = null, cut = .4; for (const b of out) {
    let n = 0, force = 0, dur = 0; for (; j < events.length && events[j].start < b.end - 1e-3; j++) { const e = events[j]; n++; force += e.force; dur += Math.min(1, e.dur / (e.long || 1)); }
    if (n) { force /= n; loud = loud === null ? force : loud + (force - loud) * .7; cut += (clamp((.92 - dur / n) / .4, 0, 1) - cut) * .7; }
    b.size = sizeAt(b.usual) * clamp(.55 + .6 * (loud ?? .6), .6, 1.15); b.short = cut; b.loud = loud ?? .6;
  }
  return out;
}
