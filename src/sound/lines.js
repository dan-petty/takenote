// What players do with the pitch and the breath of their notes by themselves: how one note goes into the next. The tape knows only lines, see ahead.js and alive.js; here is how long they take.
// Measured on 20 trained singers, in 1078 steps from note to note of songs, scales and arpeggios: VocalSet, CC BY 4.0, https://zenodo.org/records/1442513. No browser code, so that node can test it.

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
