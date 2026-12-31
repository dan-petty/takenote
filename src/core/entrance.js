// "Let them come in" on the Stage: the players of an ensemble come in one group after the other, related ones together, until all play one chord of C major. No browser code, so that node can test it.
import { BAR, BEAT, CHORDS, hold, joined, listed, share, voiced } from './pace.js';

const NAMES = /^(English|French|Wagner|E-flat|Orfeo|Joe)\b/, LONE = /^(Orfeo|Joe)$/, first = name => name.split(/[,(:]|\. /)[0].trim(), person = name => LONE.test(first(name)) || /^\S+ (\S+ )*[A-Z]\S*$/.test(first(name)); // a group of the lists has a small letter in its last word
/** The short name of a group inside a sentence: "violins", "English horn", "Miles Davis". */
export const called = name => { const s = first(name); return NAMES.test(s) || person(name) ? s : s[0].toLowerCase() + s.slice(1); };
/** Amplifiers stand there, but they are nobody. */
const people = groups => groups.filter(g => !/amplifier/.test(g.inst)).reduce((s, g) => s + g.n, 0);
/** The sentence for the groups that come in now. A musician with a name brings his instrument along: "Bill Evans (piano) comes in." */
export function sentence(groups) {
  const names = [...new Set(groups.map(({ name }) => { const s = called(name), plays = !LONE.test(s) && name.split('. ')[0].split(',')[1]?.trim(); return person(name) ? `${s}${plays ? ` (${plays})` : ''}` : `the ${s}`; }))], n = people(groups), text = listed(names, 9), many = names.length > 1 || (/[^s]s$|timpani$/.test(names[0]) && !person(groups[0].name));
  return `${text[0].toUpperCase()}${text.slice(1)} ${many ? 'come' : 'comes'} in${n > 1 ? `: ${groups.some(g => !g.exact) ? 'about ' : ''}${n} people` : ''}.`;
}

const STEPS = 11, BREATH = 3, TONE = 3 * BEAT; // the most steps before all play together, how many steps one breath or one bow lasts, and the seconds of a stroke
/**
 * groups: [{ inst, name, n, exact, layer, notes: [low, high] or null, short: its tone dies away }], in the order in which they come in.
 * Returns { steps: [{ at, list, text }], events } for perform(). The last step is the chord of all. An event names its step.
 * Who is new is a little louder than the others. A long note is renewed after some steps, as players breathe or turn the bow, and never by all at the same time. What dies away is struck again in each bar, softly, or at every second beat as long as nobody holds a tone. A drum or a cymbal without a pitch sounds only when it comes in and with all. A stroke is as long as one hears it well, so the light can follow it.
 */
export function entrance(groups) {
  const steps = joined(groups, STEPS, (a, b) => a.length + b.length + (a.at(-1).layer === b[0].layer ? 0 : 3)).map(list => ({ list, text: sentence(list) })), notes = new Map(steps.flatMap(({ list }) => voiced(list.map(g => g.notes), CHORDS[0], null).map((v, i) => [list[i], v]))), events = [];
  if (steps.length > 1) steps.push({ list: [], text: `${people(groups) === 2 ? 'Both' : `All ${people(groups).toLocaleString('en-US')} people`} play one chord of C major.` }); let t = 0; steps.forEach((s, k) => { s.at = t; t += s.long = Math.max(hold(s.text, steps[k - 1]?.text), k && k === steps.length - 1 ? 2 * BAR : 0); });
  const last = steps.length - 1, end = k => (steps[k] ? steps[k].at : t), sound = (g, step, start, dur, force) => events.push({ g, id: g.inst, voice: g.voice, note: notes.get(g), step, start, dur, force: force * share(Math.max(1, groups.length / 6), 1) }), add = (g, k, to, force) => sound(g, k, steps[k].at, end(to) - steps[k].at, force);
  const held = steps.findIndex(s => s.list.some(g => !g.short)), strike = (g, k, force) => { const bare = held < 0 || k < held, gap = bare ? 2 * BEAT : BAR, n = g.notes || (bare && k < last) ? Math.round(steps[k].long / gap) : 1; for (let i = 0; i < n; i++) sound(g, k, steps[k].at + i * gap, Math.min(gap, TONE), i ? .27 : force); };
  steps.forEach(({ list }, k) => { for (const g of list) {
    if (g.short) { strike(g, k, .44); if (k < last) { for (let j = k + 1; g.notes && j < last; j++) strike(g, j, .27); strike(g, last, .36); } continue; }
    add(g, k, k + 1, .55); if (k === last) continue; for (let j = k + 1; j < last; j += BREATH) add(g, j, Math.min(last, j + BREATH), .38); add(g, last, last + 1, .46);
  } });
  return { steps, events: events.sort((a, b) => a.start - b.start) };
}
