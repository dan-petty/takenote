// What players do with the pitch and the breath of their notes by themselves: how one note goes into the next. The tape knows only lines, see ahead.js and alive.js; here is how long they take.
// Measured on 20 trained singers, in 1078 steps from note to note of songs, scales and arpeggios: VocalSet, CC BY 4.0, https://zenodo.org/records/1442513. No browser code, so that node can test it.
import { dice, seedOf } from './tone.js';

/** Seconds without a sound that still count as no pause between two notes of a singer: where a chord keeps a note, its singers begin it once more, and the others go on. */
export const TOUCH = .07;
const SPAN = .608; // of a smooth line lies between 10 and 90 % of its way
/**
 * Half of the seconds in which the pitch goes from one note to the next, `by` half steps away. 10 to 90 % of the way took the singers 74 ms for a half step up, 96 for a whole one and 130 for more, and 62 to 84 ms down, whatever the length of the notes. Half of all steps are up to a third faster or slower.
 * The fingers of a bow or a wind under a slur need 20 to 40 ms: this is our guess, we measured none. luck: 0 to 1.
 */
export const reach = (sings, by, luck) => (sings ? (by < 0 ? .07 : by < 1.5 ? .075 : by < 2.5 ? .095 : .13) : .03) * (.7 + .6 * luck) / SPAN / 2;

/**
 * Which note each one comes from in a part of singers: Map(note -> the last note of the same throat). notes: [{ note, at, dur }], in the order of their start.
 * Where the part has chords, each singer goes to a note near his own, and nobody crosses another one: of all such ways it is the one whose steps are shortest together. Who has no partner begins or ends by himself.
 */
export function throats(notes) {
  const from = new Map(); let open = [];
  for (let i = 0, j; i < notes.length; i = j) {
    const t = notes[i].at, low = (a, b) => a.note - b.note; for (j = i + 1; j < notes.length && notes[j].at - t < .005;) j++;
    const now = notes.slice(i, j).sort(low), ends = open.filter(e => Math.abs(e.at + e.dur - t) <= TOUCH).sort(low), starts = now.length <= ends.length, [few, many] = starts ? [now, ends] : [ends, now], cost = [Array(many.length + 1).fill(0)];
    few.forEach((f, a) => { cost.push([Infinity]); many.forEach((m, b) => cost[a + 1].push(Math.min(cost[a + 1][b], cost[a][b] + Math.abs(f.note - m.note)))); });
    for (let a = few.length, b = many.length; a; b--) if (cost[a][b] < cost[a][b - 1]) { a--; const [new_, old] = starts ? [few[a], many[b - 1]] : [many[b - 1], few[a]]; from.set(new_, old); }
    open = [...open.filter(e => e.at + e.dur > t + TOUCH), ...now];
  } return from;
}

/** Does a note go into the next one of the same throat? The same note once more is a new beginning. */
const goes = (a, b) => a && Math.abs(a.note - b.note) > .01 && Math.abs(a.at + a.dur - b.at) <= TOUCH && b.dur > .06;
/** The notes that go into each other: [[note, ...], ...]. */
function phrases(notes, from) { const of = new Map(); for (const e of notes) { const last = from.get(e), all = goes(last, e) ? of.get(last) : []; all.push(e); of.set(e, all); } return [...new Set(of.values())]; }

/** Cents from the middle of a note to a turn of the vibrato, as in the recordings of each voice, and for a calculated voice as in its recipe. SHORT: seconds; a shorter note has no vibrato. */
const WIDE = { soprano: 90, 'mezzo-soprano': 76, alto: 85, countertenor: 36, castrato: 42, 'boy-soprano': 12, tenor: 50, baritone: 40, 'bass-baritone': 25, bass: 45 }, HZ = 5.5, SHORT = .35;
/**
 * The vibrato of notes that go into each other, as its turns: [[second, cents], ...]. It opens: after a rest the first halves of its waves have 55, 70 and 90 % of the whole width, and after a join 76, 80 and 96 %. This is the middle of 1066 notes of the same 20 singers.
 * Each note has its own width, up to 25 % more or less, and its own speed.
 */
function shakes(all, wide, roll) {
  const line = [], around = () => 2 * roll() - 1; let t = 0, up = 1, still = true;
  for (const [i, e] of all.entries()) {
    const size = wide * (1 + .25 * around()), half = .5 / (HZ + .4 * around()), side = roll() < .5 ? -1 : 1, open = i ? .72 : .5, over = e.at + e.dur + (i < all.length - 1 ? 0 : .4) /* while it fades */;
    if (e.dur < SHORT) { if (!still) line.push([t, 0]); still = true; continue; } if (still) { t = Math.max(t, e.at); line.push([t, 0]); t += half / 2; up = side; still = false; }
    for (let n = 0; t < over; n++, t += half * (1 + .06 * around())) { line.push([t, up * size * Math.min(1, open + n * (1 - open) / 3) * (1 + .1 * around())]); up = -up; }
  } return line;
}
/** The points of a line that one note needs, in its own time. */
const during = (line, e) => { const a = line.findLastIndex(p => p[0] < e.at - .3), b = line.findIndex(p => p[0] > e.at + e.dur + .6); return line.slice(Math.max(0, a), b < 0 ? undefined : b + 1).map(([t, v]) => [t - e.at, v]); };
/**
 * What a singer who is alone does by himself: Map(note -> { vibrato }), lines as in sorting() in ahead.js. In a section each one does it in another way, and nobody hears a single one.
 * The bows keep the movement of their recordings. In the violin it is small, 8 to 21 cents, and the cello opens it by itself.
 */
export function sing(notes, from, id, seed) {
  const own = new Map(); phrases(notes, from).forEach((all, k) => { const vibrato = shakes(all, WIDE[id] ?? 0, dice(seedOf(seed, k))); for (const e of all) own.set(e, { vibrato: during(vibrato, e) }); }); return own;
}
