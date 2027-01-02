// What players do with the pitch and the breath of their notes by themselves: how one note goes into the next. The tape knows only lines, see ahead.js and alive.js; here is how long they take.
// Measured on 20 trained singers, in 1078 steps from note to note of songs, scales and arpeggios: VocalSet, CC BY 4.0, https://zenodo.org/records/1442513. No browser code, so that node can test it.
import { timesOf } from '../core/bends.js';
import { along, curved } from './shape.js';
import { clamp, dice, mix, seedOf } from './tone.js';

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
const WIDE = { soprano: 90, 'mezzo-soprano': 76, alto: 85, countertenor: 36, castrato: 42, 'boy-soprano': 12, tenor: 50, baritone: 40, 'bass-baritone': 25, bass: 45 }, HZ = 5.7, SHORT = .35, OCTAVE = 7 /* dB */, LUCK = 1.2 /* dB from note to note, at most */, FALL = 1.8 /* dB from the strongest place of a breath to its last note */, TOP = .35 /* of the breath: where that is */, CALM = .75, AGAINST = 6 /* dB between two notes of the same pitch */, EARLY = .05 /* seconds, and not above .06: a change of the choice would come too late for the note, see REACH in ahead.js */;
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
/** A breath closes at the end of a note: seconds from -3 to -20 dB, and half of them up to .08 more. The singers took .11 to .13 s, and in the whole songs .1 to .2. */
const CLOSE = .09, BRIEF = .3 /* seconds */, SHARE = .25 /* of the dip between two notes for a choir and an overtone singer: a choir does not get softer as one man, and under the melody of the other one his drone goes on */;
/**
 * How he goes from one note to the next, `by` half steps away: { glide, dip }. glide: [from, to], seconds around the start of the new note in which the pitch goes there. dip: how much softer he is in the middle of it, in dB. dur: the shorter one of the two notes.
 * Measured in eight recordings of "Der Leiermann" and in 20 trained singers, see docs/SOUND.md. 10 to 90 % of the way take 40 to 70 ms for one or two half steps, 50 to 100 for three or four, and 80 to 125 for a wider leap up, all of it in notes of about .4 s. Long notes have more time for it.
 * In a note shorter than BRIEF he gets less soft: in quick scales and arpeggios of the same 20 singers the strength moves by .7 dB, as much as in slow ones.
 * Going up he gets softer first, and the pitch comes after the new note has begun. Going down it falls while the old note ends. One hears two or three slides in ten steps, most of them in wide leaps up: the others are quick, and his voice is softer there.
 */
export function step(by, dur, roll) {
  const wide = Math.abs(by), up = by > 0, quick = roll() < (wide < 2.5 ? 0 : wide < 4.5 ? .8 : up ? .5 : .75), way = (wide < 1.5 ? .055 : wide < 2.5 ? .06 : wide < 4.5 ? .08 : up ? .115 : .085) * (quick ? wide < 4.5 ? .6 : .4 : 1) * mix(.75, 1.6, clamp((dur - .2) / .8)) * (.75 + .5 * roll()), half = Math.min(way / SPAN / 2, .45 * dur), late = up ? .2 * way + .005 : -.02;
  return { glide: [late - half, late + half], dip: ((quick ? 4.5 : wide < 2.5 ? 2.5 : 3) + 2 * roll()) * clamp(dur / BRIEF, .3, 1) };
}
/**
 * How he blows a note of `dur` seconds: { breath, path, early }, in dB below its strongest place. before, after: the dip between it and its neighbors, or null where there is a rest. Each note is a small hill.
 * After a rest he begins softly and mostly a little too low: 40 to 120 cents, and he is there after .1 to .2 s. `early`: so many seconds before its time, because one hears it later. Before a rest he closes the note around its end.
 */
function blows(dur, before, after, roll) {
  const breath = [], note = { breath }, close = CLOSE + .08 * roll(), top = Math.min(.38 * dur, .16), low = Math.max(.76 * dur, dur - .14);
  if (before == null) { const a = -(note.early = EARLY), slow = mix(.7, 1.2, roll()) * Math.min(1, .5 + dur); breath.push([a, -15], [a + .03 * slow, -10.5], [a + .08 * slow, -6.5], [a + .17 * slow, -2]); note.path = [[a, (roll() < .9 ? -1 : .6) * (40 + 80 * roll())], [a + Math.min(.1 + .1 * roll(), .6 * dur), 0]]; } else breath.push([0, -before]);
  if (top > breath.at(-1)[0] + .02) breath.push([top, 0]);
  if (after == null) { const a = Math.max(breath.at(-1)[0] + .02, dur - .8 * close); breath.push([a, -1], [a + .25 * close, -3], [a + .85 * close, -11], [a + 1.25 * close, -20], [a + 1.25 * close + .04, -45]); } else { if (low > breath.at(-1)[0] + .02) breath.push([low, -Math.min(1.4, after)]); breath.push([Math.max(dur, breath.at(-1)[0] + .02), -after]); }
  return note;
}
/**
 * What a singer who is alone does by himself: Map(note -> { vibrato, breath, path, glide, early, loud }), lines as in sorting() in ahead.js. loud: a gain. An octave higher is 7 dB louder, where the singers had 8 to 16, no two notes are the same, and to the end of a breath he gets softer. All notes together are as loud as they were. In a section each one does it in another way, and nobody hears a single one.
 * He sings a line and not a beat: of the accents of the bar three quarters go. In the recorded songs the strong and the weak eighths of a bar are equally loud.
 * The bows keep the movement of their recordings. In the violin it is small, 8 to 21 cents, and the cello opens it by itself.
 */
export function sing(notes, from, id, seed) {
  const own = new Map(), steps = new Map(), next = new Map([...from].map(([e, last]) => [last, e])), usual = notes.reduce((t, e) => t + e.note, 0) / notes.length, lin = d => 10 ** (d / 20), force = e => e.force ?? .5; let sum = 0, long = 0;
  phrases(notes, from).forEach((all, k) => {
    const vibrato = shakes(all, WIDE[id] ?? 0, dice(seedOf(seed, k))), roll = dice(seedOf(seed, k, 1)), at = i => force(all[i] ?? all[i < 0 ? 1 : all.length - 2] ?? all[0]); all.forEach((e, i) => {
      const last = from.get(e), by = last ? e.note - last.note : 0, u = i / Math.max(3, all.length - 1), one = dice(seedOf(seed, k, i, 2)); if (last) { const go = Math.abs(by) < .01 || Math.abs(by) > 12.5 || !goes(last, e) ? { dip: AGAINST + 2 * one() } : step(by, Math.min(last.dur, e.dur), one); steps.set(e, { ...go, dip: go.dip * (/choir|overtone/.test(id) ? SHARE : 1), fresh: !joins(last, e) }); }
      const line = -LUCK * roll() - FALL * (u < TOP ? (TOP - u) / 2 : u - TOP) / (1 - TOP), calm = ((at(i - 1) + 2 * at(i) + at(i + 1)) / 4 / at(i)) ** (1.4 * CALM); own.set(e, { vibrato: during(vibrato, e), loud: lin(line + OCTAVE * (e.note - usual) / 12) * calm });
    });
  });
  notes.forEach((e, i) => {
    const o = own.get(e), { dip, glide, fresh } = steps.get(e) ?? {}, blow = before => blows(e.dur, before, steps.get(next.get(e))?.dip, dice(seedOf(seed, i, 3))), all = blow(dip), air = curved(all.breath); let power = 0; for (let k = 0; k < 16; k++) power += lin(air((k + .5) / 16 * e.dur)) ** 2 / 16;
    Object.assign(o, fresh ? blow() /* after a jump he takes a new breath, and all else stays as in the whole song */ : all, glide && { glide }); sum += e.dur * (o.loud * force(e) ** 1.4) ** 2 * power; long += e.dur * force(e) ** 2.8;
  });
  const even = Math.sqrt(long / sum); for (const o of own.values()) o.loud *= even; return own;
}
