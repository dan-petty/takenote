// Players tune to each other. A piano divides the octave into twelve equal steps, and only its octaves are pure. Singers, strings and winds can bend a note until harmonics of two notes fall together: then the beats between them go away.
// Springs hold the notes: one between any two that sound together, which wants a pure interval, and a weak one that pulls each note back to the piano, so that a piece cannot drift away. We look for the pitches at which all springs rest.
// The ratios are facts, see docs/SOUND.md. How strong the springs are is our own choice, and musicians differ. No browser code, so that node can test it.
import { familyOf } from './shape.js';
import { atOnce } from './steps.js';
import { clamp } from './tone.js';

/** For 0 to 11 half steps: how many cents the pure interval is wider than that of a piano. 1:1, -, 8:9, 5:6, 4:5, 3:4, -, 2:3, 5:8, 3:5, 9:16, 8:15. The tritone and the small seventh have several pure forms, up to 49 cents apart: here they are in the middle. */
const PURE = [0, 0, 3.9, 15.6, -13.7, -2, 0, 2, 13.7, -15.6, -3.9, -11.7];
/** How strong the spring of each interval is, for each second that the two notes sound together. */
const PULL = [12, 0, .1, .25, 1, 1, .2, 1, .7, .25, .2, .1], HOME = .1 /* the spring to the piano */, AGAIN = 2 /* from a note to the same one after it */, LINE = .15 /* from note to note of a melody, so that it keeps its shape */;
const SHORT = .15; // seconds: notes that sound together for less than this do not tune, and a note that is shorter belongs to the same one beside it: so a roll counts as one long note
/** These have keys, frets or a scale of their own, although their family can bend. */
const FIXED = /viol$|gamba|violone|baryton$|arpeggione|nyckelharpa|clavioline|bagpipe|harmonica|panpipes|alphorn|shofar|^lur$|overtone|regal|^tape/, NOISE = /drum|^tr-|mpc|sp-1200|beatbox|hammer$|roar|sheet|wind-machine/;
/** The most cents that an instrument bends: 0 for keys, frets, bars, bells and electronic ones. Timpani have a player who tunes them to the others. */
export const reach = id => { const f = familyOf(id); return id === 'timpani' ? 12 : FIXED.test(id) || !f.binds ? 0 : f.slides ? 20 : 12; };

/**
 * notes: [{ id, note, at, dur, voice }], times in seconds, in any order, without what has no pitch. Returns a Map from each note that bends to its cents, a whole number: the tape is not finer.
 * A note keeps its pitch from its beginning to its end, for it knows all chords that it will be in. Measured on the scores of the site: a slide within a held note would bring the intervals less than half a cent nearer.
 */
export const intone = notes => atOnce(tuning(notes));
/** The same in small steps, for gently(). */
export function* tuning(notes) {
  const all = [], own = new Map(), same = new Map(), lines = new Map(), bends = new Map(), later = [];
  for (const e of [...notes].sort((p, q) => p.at - q.at)) {
    yield; if (!bends.has(e.id)) bends.set(e.id, NOISE.test(e.id) ? -1 : reach(e.id)); const most = bends.get(e.id); if (most < 0) continue;
    const a = e.at, b = a + (e.dur ?? .4), key = most ? e.note : -1 - e.note, old = same.get(key), who = e.voice ?? e.id, last = lines.get(who), near = old && Math.min(b - a, old.b - old.a) < SHORT ? .1 : -.03; let n = old;
    if (old && a < old.b + near) { n.b = Math.max(n.b, b); n.most = Math.min(n.most, most); } // two players on one note are one note
    else { all.push((n = { a, b, i: all.length, note: e.note, most, sum: 0, root: 0, over: 0, to: [] })); same.set(key, n); if (old && a - old.b < 1) later.push([old, n, AGAIN]); }
    if (last && last !== n && Math.abs(a - last.b) < .1) later.push([last, n, LINE]); lines.set(who, n); own.set(e, n);
  }
  /** A spring: q wants to be so many cents above p. A note keeps three numbers for each of its springs: the other note, how strong, how many cents. */
  const tie = (p, q, pull, by) => { if (p.most) { p.to.push(q.i, pull, -by); p.sum += pull; } if (q.most) { q.to.push(p.i, pull, by); q.sum += pull; } };
  for (const [p, q, pull] of later) { yield; tie(p, q, pull * Math.min(1, p.b - p.a, q.b - q.a), 0); }
  let on = []; for (const n of all) {
    yield; on = on.filter(o => o.b > n.a + SHORT); for (const o of on) {
      const t = Math.min(o.b, n.b) - n.a - SHORT, [p, q] = o.note < n.note ? [o, n] : [n, o], wide = q.note - p.note, k = Math.round(wide) % 12; if (t <= 0 || Math.abs(wide - Math.round(wide)) > .02 /* quarter tones */) continue;
      if (PULL[k]) tie(p, q, t * PULL[k], PURE[k]); q.over += t; if (k === 7) p.root += t; if (k === 5) q.root += t; // the lower note of a fifth is a root
    } on.push(n);
  }
  const x = new Float64Array(all.length), free = all.filter(n => n.most && n.to.length); for (const n of free) { yield; const long = n.b - n.a; n.sum += HOME * (20 / n.most) ** 2 * (1 + long + 2 * Math.min(long, n.root + Math.max(0, long - n.over))); } // the bass and the root carry the chord, and the others go to them
  for (let k = 0, far = 1; k < 100 && far > .03; k++) { yield; far = 0; for (const { i, to, sum, most } of free) { let s = 0; for (let j = 0; j < to.length; j += 3) s += to[j + 1] * (x[to[j]] + to[j + 2]); s = clamp(x[i] + 1.7 * (s / sum - x[i]), -most, most); far = Math.max(far, Math.abs(s - x[i])); x[i] = s; } } // each note goes a little too far: so all come to rest in half the rounds
  return new Map([...own].map(([e, n]) => [e, Math.round(x[n.i])]).filter(([, c]) => c));
}
