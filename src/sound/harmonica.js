// How somebody plays the amplified harmonica of the blues, as lines for the tape, see sorting() in ahead.js. The score says the notes and the marks. The breath, the throat, the tongue and the hands are here, and they follow the holes of the harmonica, see core/holes.js.
// Most numbers were measured in free recordings of harmonicas through driven amplifiers. Where players do it in many ways, one of them stands here: this is one player, and not the rule.
import { timesOf } from '../core/bends.js';
import { deep, holeOf, under } from '../core/holes.js';
import { joins, sum, unheard } from './lines.js';
import { lin } from './tone.js';

const TOUCH = .07 /* seconds without a sound that are still no rest */, LONG = .77 /* seconds: a shorter note has no vibrato */, SUNG = .9 /* seconds: the hands open on a last note that is so long */, USUAL = -5, UPBEAT = -8, HIGH = .5 /* dB for a half step above the second hole */, EIGHT = 2 /* dB more breath for two holes */, SMALL = -1.25 /* dB for a half step of a bend: the reed swings less */;
/** Seconds before its time at which a note begins, so that one hears it on the beat: a breath needs its time, and a tongue does not. */
const soon = (e, bound, turns) => (e.accent ? .006 : !bound ? .045 : turns ? .025 : .02);
/** The vibrato of the throat comes late and gets faster. It is more a pulse of the breath than a change of the pitch, and the tube makes it a change of color. */
function throat(dur) { const vibrato = [[.3, 0]], breath = [[.3, 0]]; for (let t = .3, up = 1; (t += .5 / (4.9 + .8 * Math.min(1, t / dur))) < dur + .05; up = -up) { const much = up * Math.min(1, (t - .25) / .6); vibrato.push([t - .05, 13 * much]); breath.push([t - .066, 4.5 * much]); } return { vibrato, breath }; }

/**
 * notes: those of one player, [{ note, at, dur, slur, marks, accent, harp }], in seconds and in the order of time. harp: the lowest note of his harmonica.
 * Returns { lines, slaps }. lines: Map(note -> { path, vibrato, breath, glide, hands, loud, early, extra }), see sorting() in ahead.js. hands: how far they are open, [[second, 0 to 1]]. loud: a gain before the amplifier. extra: it goes with another note, so it does not count for the loudness. slaps: notes that the score does not have: for a moment all holes speak, and then the tongue lies on the lower ones.
 */
export function blows(notes) {
  const lines = new Map(), slaps = [], chords = []; for (const e of notes) { const c = chords.at(-1); if (c && e.at - c[0].at < .005) c.push(e); else chords.push([e]); }
  chords.forEach((chord, k) => {
    const e = chord.reduce((a, b) => (b.note > a.note ? b : a)), { at, dur, harp } = e, before = chords[k - 1]?.at(-1), last = joins(before, e) ? before : undefined, next = chords[k + 1]?.[0], way = n => holeOf(n.note, harp), h = way(e) ?? { hole: 1, blow: false, bend: 0 }, bound = !!last && at - last.at - last.dur < TOUCH, ends = !next || next.at - at - dur >= TOUCH, turns = n => !!n && (way(n)?.blow ?? false) !== h.blow, has = mark => e.marks?.some(m => m.mark === mark), slides = has('slide'), glides = slides && bound && last.slur, long = dur >= LONG, tied = !ends && !!e.slur;
    let path = null, breath; // the pitch, in cents
    if (glides) path = [[0, 0]]; else if (slides) { const low = 20 + 20 * deep(h.hole); path = [[0, -low], [.02, -.95 * low], [.06 + .0009 * low, 0]]; } else if (bound && !turns(last)) path = [[0, -30], [.07, 0]];
    if (h.hole === 3 && h.bend === 1 && !h.blow) path = sum(path, [[0, 45], [.07, 18], [Math.max(.1, .9 * dur), 8]]); /* the third of the blues lies between the two thirds of a piano */ if (has('fall')) path = sum(path, [[Math.max(.4 * dur, dur - .15), 0], [dur + .03, -60]]);
    for (const [a, b, c, d] of timesOf(e.marks, dur).bends) { const low = -100 * Math.max(1, deep(h.hole)); path = sum(path, [[a, 0], [b, low], [c, low], [d, 0]]); }
    // The breath, in dB. It comes from nothing, and it stops for a moment when it turns round or goes to another hole.
    const hit = e.accent ? 3.5 : 0, rise = glides ? 0 : !bound ? .055 : turns(last) ? .035 : .025, early = soon(e, bound, turns(last)), to = tied ? dur + .1 : dur - (ends ? .02 : (turns(next) ? .045 : .022) + soon(next, true, turns(next)) - .012);
    breath = long ? [[0, hit ? -3 : bound ? -5 : -8], [.09, -4], [.5 * dur, 0], [.78 * dur, tied ? 0 : -4], [dur + .05, tied ? 0 : has('fall') ? -22 : -13]] : [[0, glides ? 0 : bound ? -6 : -9], [Math.min(.07, .4 * dur), 0], [.6 * dur, -1], [dur + .04, tied ? -1 : -9]];
    if (rise) breath = sum(breath, [[0, -40], [.25, -16], [.5, -6], [1, 0]].map(([t, v]) => [t * rise - early, v])); if (!tied) breath = sum(breath, [[to - .01, 0], [to + .004, -6], [to + .025, -50]]); if (hit) breath = sum(breath, [[0, hit], [.03, hit], [.07, 0]]);
    const own = long ? throat(dur) : {}, up = !bound && !ends && dur < .3 && next.accent, loud = USUAL + HIGH * (e.note - harp - 7) + (up ? UPBEAT : 0) + (chord[1] ? EIGHT : 0) + SMALL * h.bend, a = Math.max(.3, dur - .78), hands = ends && dur >= SUNG ? [[a, 0], [a + .2, .8], [a + .4, .1], [a + .6, .7], [dur, 0]] : null, { vibrato } = own; breath = sum(breath, own.breath);
    for (const n of chord) lines.set(n, n === e ? { path, vibrato, breath, hands, early, glide: glides ? [-.05, .09] : undefined, loud: lin(loud - (chord[1] ? 2 : 0)) } : { path: sum(path?.map(([t, c]) => [t, .8 * c]), [[0, -4]]), vibrato, breath, early, loud: lin(loud - 4), extra: true });
    if (e.accent && !h.blow) for (const note of under(h.hole, harp).filter(n => n < e.note && !chord.some(c => c.note === n)).slice(0, 3)) { const s = { ...e, note, at: at - .012, dur: .06, marks: undefined, accent: false, slur: false, ...(unheard(e) && { past: true }) }; slaps.push(s); lines.set(s, { breath: [[0, -40], [.006, 0], [.04, 0], [.055, -40]], loud: lin(loud - 8), extra: true }); }
  }); return { lines, slaps };
}
