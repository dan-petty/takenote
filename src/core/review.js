// What the conductor should show, and what he has shown: the entries after a long rest, the loudness that the composer wants, and a short review at the end. Plain arithmetic, tested in Node.
import { placeOf, secondOf } from './following.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mean = l => l.reduce((a, b) => a + b, 0) / l.length, middle = l => [...l].sort((a, b) => a - b)[l.length >> 1];

// ---- the entries ----
/** A group that has rested for so many beats needs a sign. SPACE: a conductor can show one entry in so many beats. TOGETHER: who comes in so soon after another one belongs to him. */
const REST = 4, SPACE = 3, TOGETHER = 1.6;
/** So many beats before the entry a sign counts, and so long after it. */
export const BEFORE = 1.6, AFTER = .2;
/**
 * The entries that need a sign: [{ p, groups: [g], rest }], in the order of time. events: those of parse(). group(event): the number of the group that plays it, or undefined. Groups that come in together share one sign. When two entries are too near, the longer rest wins.
 */
export function entries(events, beats, group) {
  const until = new Map(), all = []; for (const e of events) { const g = group(e); if (g === undefined) continue; const p = placeOf(beats, e.start), rest = p - (until.get(g) ?? 0); if (rest >= REST) { const with_ = all.at(-1); if (with_ && p - with_.p < TOGETHER) { if (!with_.groups.includes(g)) with_.groups.push(g); with_.rest = Math.max(with_.rest, rest); } else all.push({ p, groups: [g], rest }); } until.set(g, Math.max(until.get(g) ?? 0, placeOf(beats, e.start + e.dur))); }
  const out = []; for (const e of [...all].sort((a, b) => b.rest - a.rest || a.p - b.p)) if (out.every(o => Math.abs(o.p - e.p) >= SPACE)) out.push(e); return out.sort((a, b) => a.p - b.p);
}

// ---- the loudness ----
/** The loudness of a force between very soft (0) and very loud (1), and of a movement that is so large, as a part of the height of the place. */
export const wish = force => clamp((force - .15) / .8, 0, 1), shown = size => clamp((size - .08) / .42, 0, 1);
/** The gain of the players when the hand shows `level` and the composer wants `want`. They play softer more willingly than louder, and nobody falls silent. */
export const gainOf = (level, want) => 10 ** (clamp((level - want) * 24, -10, 5) / 20);

// ---- the review ----
/** So much may the length of a beat change from one to the next, as a part of it: very steady, steady, and a little free. */
const EVEN = [.03, .055, .09];
/**
 * What the visitor hears about his conducting. beats: from written(). hand: his beats, [{ i, t, level }], level 0 to 1 or null. entries and given: how many there were, and to how many he gave a sign. asks: what counts here, of 'loud' and 'entries'. until: how many beats the music has gone, when it did not come to its end.
 * Returns { lines: [{ name, text, part }], tip }, part from 0 to 1, or null when there are too few beats for a review.
 */
export function review({ beats, hand, entries = 0, given = 0, asks = [], until = beats.length }) {
  const usual = i => beats[clamp(i, 0, beats.length - 1)].usual, way = []; for (let k = 1; k < hand.length; k++) { const [a, b] = [hand[k - 1], hand[k]]; if (b.i - a.i === 1 && a.i >= -1 && !beats[a.i]?.hold && !beats[a.i]?.lift) way.push({ i: a.i, r: Math.log(usual(a.i) / (b.t - a.t)) }); }
  if (way.length < 5) return null; const off = []; for (let k = 1; k + 1 < way.length; k++) if (way[k + 1].i - way[k - 1].i === 2) off.push((way[k].r - (way[k - 1].r + way[k + 1].r) / 2) ** 2); // a tempo that changes slowly is no fault
  const jitter = off.length ? Math.sqrt(mean(off) / 1.5) : 0, speed = Math.exp(middle(way.map(w => w.r))) - 1, by = Math.round(Math.abs(speed) * 100), missed = until - new Set(hand.filter(h => h.i >= 0 && h.i < until).map(h => h.i)).size, lines = [], tips = [], add = (name, part, text, tip) => { lines.push({ name, text, part: clamp(part, 0, 1) }); tips.push([part, tip]); };
  add('Steadiness', 1 - Math.max(0, jitter - .02) / .12 - 2 * missed / until, `${jitter < EVEN[0] ? 'Very steady.' : jitter < EVEN[1] ? 'Steady.' : jitter < EVEN[2] ? 'A little uneven.' : 'Uneven: your beats were ' + Math.round(jitter * 100) + ' percent too long or too short.'}${missed > 1 ? ` ${missed} beats did not come.` : ''}`, missed > until / 8 ? 'Go on with your beat in the rests and in the long notes too. The players count with you.' : 'Count the small notes between the beats. Then the next beat has its place.');
  add('Tempo', 1 - (Math.abs(speed) - .04) / .3, by < 4 ? 'As the score asks.' : `${by} percent ${speed > 0 ? 'faster' : 'slower'} than the mark in the score.`, speed > 0 ? 'Take a deep breath before you begin, and sing the first bar in your head. Your tempo ran ahead of the mark.' : 'Do not wait for the players. Give each beat in your own time, and they will come.');
  if (asks.includes('entries') && entries) add('Entries', given / entries, given === entries ? `All ${entries} signs came in time.` : `${given} of ${entries} signs came in time. The others came in softly.`, 'Look at the next group one bar before its entry. Give the sign on the beat before it.');
  if (asks.includes('loud')) { const l = hand.filter(h => h.i >= 0 && h.i < beats.length && h.level != null).map(h => [h.level, wish(beats[h.i].loud)]); if (l.length > 5) { const miss = mean(l.map(([a, b]) => Math.abs(a - b))), over = mean(l.map(([a, b]) => a - b)); add('Loud and soft', 1 - (miss - .1) / .4, miss < .16 ? 'You showed what the composer wants.' : over > .12 ? 'Often larger than the composer wants.' : over < -.12 ? 'Often smaller than the composer wants.' : 'The changes came late or were too small.', over > .12 ? 'Make a soft place really small: only the point of the baton moves.' : 'Let a loud place grow over a whole bar, and use your arm.'); } }
  const [low, tip] = tips.reduce((a, b) => (b[0] < a[0] ? b : a)); return { lines, tip: low > .85 ? 'There is nothing to correct. Try a freer tempo: slower at the end of a phrase, and back again.' : tip };
}
/** Is the level done? Nothing that counts in it may be weak. */
export const passed = result => !!result && result.lines.every(l => l.part >= .5);
