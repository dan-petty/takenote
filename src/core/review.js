// What the conductor should show, and what he has shown: the entries after a long rest, the loudness that the composer wants, and a short review at the end. Plain arithmetic, tested in Node.
import { placeOf } from './following.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mean = l => l.reduce((a, b) => a + b, 0) / l.length, middle = l => [...l].sort((a, b) => a - b)[l.length >> 1];

// ---- the entries ----
/** A group that has rested for so many beats needs a sign. SPACE: a conductor can show one entry in so many beats. TOGETHER: who comes in so soon after another one belongs to him. */
const REST = 4, SPACE = 3, TOGETHER = 1.6;
/** So many beats before the entry a sign counts, and so long after it. */
export const BEFORE = 1.6, AFTER = .2;
/**
 * The entries that need a sign: [{ p, groups: [g], rest }], in the order of time. Who is counted in needs one too, see countIn() in timing.js. events: those of parse(). group(event): the number of the group that plays it, or undefined. Groups that come in together share one sign. When two entries are too near, the longer rest wins.
 */
export function entries(events, beats, group) {
  const until = new Map(), all = []; for (const e of events) { const g = group(e); if (g === undefined) continue; const p = placeOf(beats, e.start), rest = p - (until.get(g) ?? (beats[0].count ? -REST : 0)); if (rest >= REST) { const with_ = all.at(-1); if (with_ && p - with_.p < TOGETHER) { if (!with_.groups.includes(g)) with_.groups.push(g); with_.rest = Math.max(with_.rest, rest); } else all.push({ p, groups: [g], rest }); } until.set(g, Math.max(until.get(g) ?? 0, placeOf(beats, e.start + e.dur))); }
  const out = []; for (const e of [...all].sort((a, b) => b.rest - a.rest || a.p - b.p)) if (out.every(o => Math.abs(o.p - e.p) >= SPACE)) out.push(e); return out.sort((a, b) => a.p - b.p);
}

// ---- the loudness ----
/** The loudness of a force between very soft (0) and very loud (1), and of a movement that is so large, as a part of the height of the place. */
export const wish = force => clamp((force - .15) / .8, 0, 1), shown = size => clamp((size - .08) / .42, 0, 1);
/** The gain of the players when the hand shows `level` and the composer wants `want`. They play softer more willingly than louder, and nobody falls silent. */
export const gainOf = (level, want) => 10 ** (clamp((level - want) * 24, -10, 5) / 20);

// ---- the review ----
/** So much may the length of a beat differ from those around it, as a part of it: very steady, steady, and a little free. A finger on glass is not a stick on a drum: people who tap evenly change by 3 to 7 percent. */
const EVEN = [.035, .07, .11], LOUD = 'Loud and soft';
/** Beats that belong together: two on each side of one. The middle one of their tempos is the tempo there, so a new tempo is no fault, may it come at once or slowly. WORST: this part of the beats does not count, because one slip is no fault either. SPREAD: what is left then of the real spread. */
const AROUND = 2, WORST = .1, SPREAD = .74;
/** A new tempo is worth a word from here on, as the fastest beside the slowest. */
const FREE = 1.25;
/** So much of each change of the loudness must be in the hand, or it shows one loudness for all. */
const CHANGE = .45;
/** How far a line of values goes with another one, [[a, b]]: 1 for the same changes, 0 for none or for chance. It is the smaller one of the slope (are the changes large enough?) and of the correlation (do they come at the right places?). */
const goes = l => { const [x, y] = [0, 1].map(k => mean(l.map(v => v[k]))), s = (i, j) => mean(l.map(v => (v[i] - (i ? y : x)) * (v[j] - (j ? y : x)))), both = s(0, 1); return both > 1e-9 ? Math.min(both / s(1, 1), both / Math.sqrt(s(0, 0) * s(1, 1))) : 0; };
/**
 * How the visitor has beaten, from the times alone: a list of { i, q, free } for each beat with its length. q: its tempo, as a part of that of the page. near: the tempo around it. missed: so many beats did not come before it, which means that the hand goes on after them as it did before them. Who takes a new tempo has left out nothing.
 */
export function ways(beats, hand) {
  const usual = i => beats[clamp(Math.floor(i + 1e-6), 0, beats.length - 1)].usual, still = i => { const b = beats[Math.floor(i + 1e-6)]; return b?.hold || b?.lift; }, all = [];
  for (let k = 1; k < hand.length; k++) { const [a, b] = [hand[k - 1], hand[k]], part = a.i % 1 || b.i % 1 ? .5 : 1; if (a.i >= -1 && !still(a.i)) all.push({ i: b.i, q: usual(a.i) * part / (b.t - a.t), steps: Math.round((b.i - a.i) / part), part, missed: 0 }); }
  const plain = (k, by) => { for (k += by; all[k]; k += by) if (all[k].steps < 2) return all[k].q; return NaN; }; for (const [k, w] of all.entries()) if (w.steps > 1 && w.i > 0) { const [a, b] = [plain(k, -1), plain(k, 1)], q = Math.min(a || b, b || a), n = Math.round(q / w.q); if (n > 1) { w.missed = Math.floor((Math.min(n, w.steps) - 1) * w.part); w.q *= n; } }
  return all.map((w, k) => { const r = Math.min(AROUND, k, all.length - 1 - k); return { ...w, near: middle(all.slice(k - r, k + r + 1).map(x => x.q)), alone: !r }; });
}
/**
 * What the visitor hears about his conducting. beats: from written(). hand: his beats, [{ i, t, level }], level 0 to 1 or null. entries and given: how many there were, and to how many he gave a sign. asks: what counts here, of 'loud' and 'entries'. until: how many beats the music has gone, when it did not come to its end.
 * Returns { lines: [{ name, text, part }], tip }, or null when there are too few beats for a review. part: 0 to 1, and null for what is only told: the tempo is the choice of the conductor.
 */
export function review({ beats, hand, entries = 0, given = 0, asks = [], until = beats.length }) {
  const way = ways(beats, hand); if (way.length < 5) return null; const off = way.filter(w => !w.alone).map(w => Math.log(w.q / w.near) ** 2).sort((a, b) => a - b), jitter = Math.sqrt(mean(off.slice(0, Math.ceil(off.length * (1 - WORST))))) / SPREAD, missed = way.reduce((n, w) => n + w.missed, 0) + Math.max(0, Math.floor(until - 1 - hand.at(-1).i));
  const lines = [], tips = [], add = (name, part, text, tip) => { lines.push({ name, text, part: clamp(part, 0, 1) }); tips.push([part, tip]); }, near = way.filter(w => !w.alone).map(w => w.near), bpm = q => Math.round(60 / beats[0].usual * q), [slow, fast] = [Math.min(...near), Math.max(...near)], changes = fast / slow > FREE, speed = middle(way.map(w => w.q)) - 1, by = Math.round(Math.abs(speed) * 100), halves = way.filter(w => w.part < 1).length > way.length / 2;
  add('Steadiness', 1 - Math.max(0, jitter - .03) / .18 - 2 * missed / until, `${jitter < EVEN[0] ? 'Very steady.' : jitter < EVEN[1] ? 'Steady.' : jitter < EVEN[2] ? 'Almost steady.' : `A beat was about ${Math.round(jitter * 100)} percent longer or shorter than those around it.`}${missed > 1 ? ` They played ${missed} beats without you.` : ''}`, missed > until / 8 ? 'Go on with your beat in the rests and in the long notes too. The players count with you.' : 'Count the small notes between the beats. Then the next beat has its place.');
  lines.push({ name: 'Tempo', part: null, text: `${changes ? `From ${bpm(slow)} to ${bpm(fast)} beats a minute, and the players went with you. This page proposes ${bpm(1)}.` : by < 4 ? 'As this page proposes it.' : `${by} percent ${speed > 0 ? 'faster' : 'slower'} than this page proposes. The choice is yours.`}${halves ? ' You gave two taps for each beat.' : ''}` });
  if (asks.includes('entries') && entries) add('Entries', given / entries, given === entries ? (entries > 1 ? `All ${entries} signs came in time.` : 'Your sign came in time.') : `${given} of ${entries} ${entries > 1 ? 'signs' : 'sign'} came in time. Who gets no sign comes in softly.`, 'Look at the next group one bar before its entry. Give the sign on the beat before it.');
  if (asks.includes('loud')) {
    const l = hand.filter(h => h.i >= 0 && h.i < beats.length && h.level != null).map(h => [h.level, wish(beats[h.i].loud)]);
    if (l.length > 5) {
      const miss = mean(l.map(([a, b]) => Math.abs(a - b))), over = mean(l.map(([a, b]) => a - b)), change = goes(l), same = change < CHANGE;
      add(LOUD, Math.min(1 - (miss - .1) / .4, .5 * change / CHANGE), same ? 'Your loudness hardly changed with the music.' : miss < .16 ? 'You showed what the composer wants.' : over > .12 ? 'Often larger than the composer wants.' : over < -.12 ? 'Often smaller than the composer wants.' : 'The changes came late or were too small.', !same && over > .12 ? 'Make a soft place really small: only the point of the baton moves.' : 'Let a loud place grow over a whole bar, and use your arm. In a soft place only the point of the baton moves.');
    } else add(LOUD, 0, 'You did not show it.', 'Draw the beat, and make the movement larger and smaller. With the space bar, the arrow keys up and down change the loudness.');
  }
  const [low, tip] = tips.reduce((a, b) => (b[0] < a[0] ? b : a)); return { lines, tip: low > .8 ? `There is nothing to correct. ${changes ? 'Next time, try to stop for a moment, and go on: the players wait for you.' : 'Try a freer tempo: slower at the end of a phrase, and back again.'}` : tip };
}
/** Is the level done? Nothing that counts in it may be weak. */
export const passed = result => !!result && result.lines.every(l => l.part === null || l.part >= .5);
