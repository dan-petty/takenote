// What players do with the pitch and the breath of their notes by themselves: how one note goes into the next. The tape knows only lines, see ahead.js and alive.js; here is how long they take.
// Measured on 20 trained singers, in 1078 steps from note to note of songs, scales and arpeggios: VocalSet, CC BY 4.0, https://zenodo.org/records/1442513. No browser code, so that node can test it.
import { timesOf } from '../core/bends.js';
import { along } from './shape.js';
import { dice, seedOf } from './tone.js';

/** The sum of some lines through points: it turns where one of them does. Lines that are not there count as nothing. */
export const sum = (...lines) => { const all = lines.filter(Boolean); return all.length < 2 ? all[0] : [...new Set(all.flatMap(l => l.map(p => p[0])))].sort((a, b) => a - b).map(x => [x, all.reduce((s, l) => s + along(l, x), 0)]); };
/**
 * The marks of the score for a note, as lines: { path, breath, glide }. e: { at, dur, marks }, and last: the note before it in the same part, { over, slur }, or null. A slide comes from a half step below, or under a slur all the way from the last note. A bend goes a half step down and back, and a fall goes down three of them, and the breath goes away with it.
 * How far is our own choice, and how fast, see timesOf(): players and styles do it in many ways. A bend to an exact note is written with two notes, a slur and a slide.
 */
export function marked({ at, dur, marks }, last) {
  const has = mark => marks.some(m => m.mark === mark), { slide, fall, bends } = timesOf(marks, dur), out = {}; if (has('slide')) { if (last?.slur && Math.abs(at - last.over) < TOUCH) out.glide = [-.12, .1]; else out.path = [[0, -100], [.2 * slide, -95], [slide, 0]]; }
  for (const [a, b, c, d] of bends) out.path = sum(out.path, [[a, 0], [b, -100], [c, -100], [d, 0]]);
  if (has('fall')) { out.path = sum(out.path, [[fall, 0], [dur + .03, -300]]); out.breath = [[fall, 0], [dur, -12]]; } return out;
}

/** Seconds without a sound that still count as no pause between two notes of a singer: where a chord keeps a note, its singers begin it once more, and the others go on. */
export const TOUCH = .1;
/** Seconds in which a singer ends a note when the next one does not join it, as the same one once more. */
export const AGAIN = .08;
const SPAN = .608; // of a smooth line lies between 10 and 90 % of its way
/**
 * Half of the seconds in which the pitch goes from one note to the next, `by` half steps away. 10 to 90 % of the way took the singers 74 ms for a half step up, 96 for a whole one and 130 for more, and 62 to 84 ms down, whatever the length of the notes. Half of all steps are up to a third faster or slower.
 * The fingers of a bow or a wind under a slur need 20 to 40 ms: this is our guess, we measured none. luck: 0 to 1.
 */
export const reach = (sings, by, luck) => (sings ? (by < 0 ? .07 : by < 1.5 ? .075 : by < 2.5 ? .095 : .13) : .03) * (.7 + .6 * luck) / SPAN / 2;

/**
 * Which note each one comes from in a part of singers: Map(note -> the last note of the same throat). notes: [{ note, at, dur }], in the order of their start.
 * Where the part has chords, each singer goes to a note near his own, and nobody crosses another one: of all such ways it is the one whose steps are shortest together. Who has no partner begins or ends by himself, and so does a note with a dot (apart).
 * left: gets the notes that are over when another one begins: Map(note -> [note, ...]).
 */
export function throats(notes, left = new Map()) {
  const from = new Map(); let open = [];
  for (let i = 0, j; i < notes.length; i = j) {
    const t = notes[i].at, low = (a, b) => a.note - b.note; for (j = i + 1; j < notes.length && notes[j].at - t < .005;) j++;
    const now = notes.slice(i, j).sort(low), over = open.filter(e => Math.abs(e.at + e.dur - t) <= TOUCH).sort(low), ends = over.filter(e => !e.apart), starts = now.length <= ends.length, [few, many] = starts ? [now, ends] : [ends, now], cost = [Array(many.length + 1).fill(0)];
    few.forEach((f, a) => { cost.push([Infinity]); many.forEach((m, b) => cost[a + 1].push(Math.min(cost[a + 1][b], cost[a][b] + Math.abs(f.note - m.note)))); });
    for (let a = few.length, b = many.length; a; b--) if (cost[a][b] < cost[a][b - 1]) { a--; const [new_, old] = starts ? [few[a], many[b - 1]] : [many[b - 1], few[a]]; from.set(new_, old); }
    if (over[0]) left.set(now[0], over);
    open = [...open.filter(e => e.at + e.dur > t + TOUCH), ...now];
  } return from;
}

/** Does one hear how the old note goes into this one? A note that is the first one after a count, or after a jump, has its own beginning. When nobody hears the beginning of a note either, all is as in the piece. */
export const unheard = e => e.past || e.opens != null, joins = (old, e) => !!old && (unheard(e) || (!old.past && (old.lies ?? 0) === (e.lies ?? 0)));
/** Does a note come right after another one of the same throat? */
const goes = (a, b) => a && Math.abs(a.at + a.dur - b.at) <= TOUCH && b.dur > .06;
/** The notes of one breath: [[note, ...], ...]. The same note once more begins again, but its vibrato goes on: for a moment one still hears the last one, and two vibratos are two singers. */
function phrases(notes, from) { const of = new Map(); for (const e of notes) { const last = from.get(e), all = goes(last, e) ? of.get(last) : []; all.push(e); of.set(e, all); } return [...new Set(of.values())]; }

/** Cents from the middle of a note to a turn of the vibrato, as in the recordings of each voice, and for a calculated voice as in its recipe. SHORT: seconds; a shorter note has no vibrato. */
const WIDE = { soprano: 90, 'mezzo-soprano': 76, alto: 85, countertenor: 36, castrato: 42, 'boy-soprano': 12, tenor: 50, baritone: 40, 'bass-baritone': 25, bass: 45 }, HZ = 5.5, SHORT = .35, OCTAVE = 7 /* dB */, EARLY = .06 /* seconds, and no more: a change of the choice would come too late for the note, see REACH in ahead.js */;
/**
 * The vibrato of notes that go into each other, as its turns: [[second, cents], ...]. It opens: after a rest the first halves of its waves have 55, 70 and 90 % of the whole width, and after a join 76, 80 and 96 %. This is the middle of 1066 notes of the same 20 singers.
 * Each note has its own width, up to 25 % more or less, and its own speed.
 */
function shakes(all, wide, roll) {
  const line = [], around = () => 2 * roll() - 1; let t = -Infinity, up = 1, still = true;
  for (const [i, e] of all.entries()) {
    const size = wide * (1 + .25 * around()), half = .5 / (HZ + .4 * around()), side = roll() < .5 ? -1 : 1, open = i ? .72 : .5, over = e.at + e.dur + (i < all.length - 1 ? 0 : .4) /* while it fades */;
    if (e.dur < SHORT) { if (!still) line.push([t, 0]); still = true; continue; } if (still) { t = Math.max(t, e.at); line.push([t, 0]); t += half / 2; up = side; still = false; }
    for (let n = 0; t < over; n++, t += half * (1 + .06 * around())) { line.push([t, up * size * Math.min(1, open + n * (1 - open) / 3) * (1 + .1 * around())]); up = -up; }
  } return line;
}
/** The points of a line that one note needs, in its own time. */
const during = (line, e) => { const a = line.findLastIndex(p => p[0] < e.at - .3), b = line.findIndex(p => p[0] > e.at + e.dur + .6); return line.slice(Math.max(0, a), b < 0 ? undefined : b + 1).map(([t, v]) => [t - e.at, v]); };
/**
 * How he blows a note: { breath, path, early }. first: there is a rest before it. Then it comes from -20 dB, the longer the note the more slowly, and begins 24 to 70 cents too high or too low. `early`: so many seconds before its time, because one hears it later. last: there is a rest after it, and it falls around its end.
 * Measured in 261 first notes of the same songs: 70 ms from -20 to -3 dB in notes under .3 s, 110 under .6, 190 under 1 and 220 in longer ones, and half of them began 24 to 70 cents beside the pitch and were there after .1 s. The last notes fell from -3 to -20 dB in .18 s, half of them in .1 to .3.
 */
function blows({ dur }, first, last, roll) {
  const own = -3.5 * roll(), breath = [], note = { breath };
  if (first) { const rise = Math.min(.22, .06 + .2 * dur) * (.65 + .44 * roll()) / .7, a = -(note.early = Math.min(EARLY, rise / 2)); breath.push([a, own - 20], [a + rise, own]); note.path = [[a, (24 + 46 * roll()) * (roll() < .5 ? -1 : 1)], [a + Math.min(.12 + .1 * roll(), .6 * dur), 0]]; } else breath.push([0, own]);
  if (last) { const fall = Math.min(2 * (.1 + .2 * roll()), .7 * dur), a = Math.max(breath.at(-1)[0] + .01, dur - .72 * fall); breath.push([a, own], [a + fall, own - 24]); }
  return note;
}
/**
 * What a singer who is alone does by himself: Map(note -> { vibrato, breath, path, early, loud }), lines as in sorting() in ahead.js. loud: a gain. An octave higher is 7 dB louder, where the same singers had 11, and all notes together are as loud as they were. In a section each one does it in another way, and nobody hears a single one.
 * The bows keep the movement of their recordings. In the violin it is small, 8 to 21 cents, and the cello opens it by itself.
 */
export function sing(notes, from, id, seed) {
  const own = new Map(), next = new Set(from.values()), usual = notes.reduce((t, e) => t + e.note, 0) / notes.length; let sum = 0, long = 0;
  phrases(notes, from).forEach((all, k) => { const vibrato = shakes(all, WIDE[id] ?? 0, dice(seedOf(seed, k))), roll = dice(seedOf(seed, k, 1)); for (const e of all) { const again = roll.copy(), last = !next.has(e); let note = blows(e, !from.has(e), last, roll); if (from.has(e) && !joins(from.get(e), e)) note = blows(e, true, last, again); const loud = 10 ** (OCTAVE * (e.note - usual) / 240); own.set(e, { vibrato: during(vibrato, e), ...note, loud }); sum += e.dur * (loud * 10 ** (Math.max(...note.breath.map(p => p[1])) / 20)) ** 2; long += e.dur; } });
  const even = Math.sqrt(long / sum); for (const o of own.values()) o.loud *= even; return own;
}
