// Players come in one after the other. On the Stage, "Let them come in": the groups of an ensemble, related ones together, until all play one chord of C major. In the Range, "Hear this note": the sections or the instruments that have one note.
// No browser code, so that node can test it.
import { BAR, BEAT, CHORDS, hold, joined, listed, share, voiced } from './pace.js';

/* Names of people, firms and peoples keep their large letter, and so does a name of letters and numbers, such as SP-1200. */
const NAMES = /^(English|French|Wagner|E-flat|E-mu|Orfeo|Joe|Rhodes|Hammond|Wurlitzer|Leslie|Moog|Buchla|Roland|Yamaha|Simmons|Akai|Korg|Prophet|Jupiter|Fairlight|LinnDrum|Minimoog|Mellotron|Synclavier|Seaboard|Eurorack|Auto-Tune|Hardanger|Turkish|Mahler|Celtic|Stroh|Apache|Haudenosaunee|Hawaiian|Native American|Appalachian|Chapman|Colombian|Saraswati)\b|^[A-Z]+(-?\d|[A-Z])/, LONE = /^(Orfeo|Joe)$/, first = name => name.split(/[,(:]|\. /)[0].trim();
/** Is this the name of a musician? */
export const person = name => LONE.test(first(name)) || /^\S+ (\S+ )*[A-Z]\S*$/.test(first(name)); // a group of the lists has a small letter in its last word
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
 * How long each one of the steps [{ list }] plays: [{ g, k: its step, to: the step before which it ends, stays: it plays in the last step, too }]. stay: who has come in goes on until all play once more together in the last step. Else each one ends with its step.
 * most: so many go on at once, and then the first ones make room. heavy: the same for those with { heavy } alone.
 */
function spans(steps, { stay = true, most = Infinity, heavy = Infinity } = {}) {
  const last = steps.length - 1, all = steps.flatMap(({ list }, k) => list.map(g => ({ g, k }))), some = all.filter(x => x.g.heavy), next = (l, x, n) => l[l.indexOf(x) + n]?.k ?? Infinity;
  return all.map(x => { const to = stay ? Math.min(next(all, x, most), x.g.heavy ? next(some, x, heavy) : Infinity) : x.k; return { ...x, to: Math.min(to, last), stays: to === Infinity }; });
}
/**
 * The sounds of steps in which some come in, in their order: [{ g, step, start, dur, force }]. steps: [{ at, long, list }], and those of a list have { short: its tone dies away, notes: it has a pitch }. all: from spans(). force(what, short, step): how loud one is that is new ('in'), was there before ('on') or plays with all ('all').
 * A long note is renewed after some steps, as players breathe or turn the bow, and never by all at the same time. What dies away is struck again in each bar, softly, or at every second beat as long as nobody holds a tone. A drum or a cymbal without a pitch sounds only when it comes in and with all. A stroke is as long as one hears it well, so the light can follow it.
 */
function sounds(steps, all, force) {
  const events = [], last = all.some(x => x.stays) ? steps.length - 1 : Infinity, end = k => (steps[k] ? steps[k].at : steps.at(-1).at + steps.at(-1).long), sound = (g, step, start, dur, what) => events.push({ g, step, start, dur, force: force(what, g.short, step) });
  const held = new Set(all.filter(({ g }) => !g.short).flatMap(({ k, to, stays }) => [k, ...Array.from({ length: Math.max(0, to - k) }, (_, i) => k + i), ...(stays ? [last] : [])]));
  const add = (g, k, to, what) => { if (!g.short) return sound(g, k, end(k), end(to) - end(k), what); const bare = !held.has(k), gap = bare ? 2 * BEAT : BAR, n = g.notes || (bare && k < last) ? Math.round(steps[k].long / gap) : 1; for (let i = 0; i < n; i++) sound(g, k, end(k) + i * gap, Math.min(gap, TONE), i ? 'on' : what); };
  for (const { g, k, to, stays } of all) { add(g, k, k + 1, 'in'); for (let j = k + 1, by = g.short ? 1 : BREATH; j < to && (g.notes || !g.short); j += by) add(g, j, Math.min(to, j + by), 'on'); if (stays && k < last) add(g, last, last + 1, 'all'); }
  return events.sort((a, b) => a.start - b.start);
}
/** Gives each step its time: until one has read its text. least: seconds of the last one. */
const timed = (steps, least = 0) => { let t = 0; steps.forEach((s, k) => { s.at = t; t += s.long = Math.max(hold(s.text, steps[k - 1]?.text), k && k === steps.length - 1 ? least : 0); }); return t; };

/**
 * groups: [{ inst, name, n, exact, layer, notes: [low, high] or null, short: its tone dies away }], in the order in which they come in.
 * Returns { steps: [{ at, list, text }], events } for perform(). The last step is the chord of all. An event names its step. Who is new is a little louder than the others.
 */
export function entrance(groups) {
  const steps = joined(groups, STEPS, (a, b) => a.length + b.length + (a.at(-1).layer === b[0].layer ? 0 : 3)).map(list => ({ list, text: sentence(list) })), notes = new Map(steps.flatMap(({ list }) => voiced(list.map(g => g.notes), CHORDS[0], null).map((v, i) => [list[i], v]))), crowd = share(Math.max(1, groups.length / 6), 1), FORCE = { in: [.55, .44], on: [.38, .27], all: [.46, .36] };
  if (steps.length > 1) steps.push({ list: [], text: `${people(groups) === 2 ? 'Both' : `All ${people(groups).toLocaleString('en-US')} people`} play one chord of C major.` }); timed(steps, 2 * BAR);
  return { steps, events: sounds(steps, spans(steps), (what, short) => FORCE[what][+!!short] * crowd).map(q => ({ ...q, id: q.g.inst, voice: q.g.voice, note: notes.get(q.g) })) };
}

/** So many of the instruments that keep playing sound at once. Measured: with 24 held tones the mixer needs 7 % of the time that they sound, with 48 of them 15 %, and a slow phone is about ten times slower. More of them also hide the one that comes in. */
const CROWD = 24;
/** And so many of those that the browser plays with parts of its own, beside the tape: one needs 1 to 14 % of the time that it sounds. The way by file makes all their sounds before the start. */
const HEAVY = 3;
/**
 * All who have one note play it, in four ways. groups: the sections, [{ name, of: how many of it can play the note, joins: the words for the octave in which it plays, or nothing, list: [{ id, name, note, bend, short, heavy }] }]. each: the instruments come in one by one, and not a whole section at once. keep: who has come in goes on until all play together. Else each one ends before the next.
 * Returns { steps: [{ at, long, list, group, title, more, on, text }], events, long } for perform(). title says who comes in, more says how many there are, and on is who sounds.
 */
export function turns(groups, { keep = true, each = false } = {}) {
  const all = groups.flatMap(g => g.list), N = all.length, at = new Map(all.map((x, i) => [x, i])); if (!N) return { steps: [], events: [], long: 0 };
  const steps = groups.flatMap(group => (each ? group.list.map(x => ({ group, list: [x] })) : [{ group, list: group.list }])); if (keep && steps[1]) steps.push({ group: null, list: [] });
  const last = steps.length - 1, who = spans(steps, { stay: keep, ...(each && { most: CROWD, heavy: HEAVY }) }); let come = 0; steps.forEach((s, k) => { s.on = who.filter(x => x.k === k || (x.k < k && k < x.to) || (x.stays && k === last)).map(x => x.g); });
  for (const [k, s] of steps.entries()) {
    const now = s.on.length; come += s.list.length; if (!s.group) [s.title, s.more] = now < N ? [`All ${N} have come in.`, `${now} of them play together.`] : [`${N === 2 ? 'Both' : `All ${N}`} play together.`, ''];
    else { s.more = !keep ? (each ? `${come} of ${N}.` : `Section ${k + 1} of ${groups.length}.`) : !each ? `${come} play now.` : now < come ? `${now} play now, ${come} of ${N} have come in.` : `${come} of ${N} play now.`; s.title = each ? `${s.list[0].name}.` : section(s.group, s.more, steps[k - 1]?.text); } s.text = `${s.title} ${s.more}`.trim();
  }
  const long = timed(steps, 2 * BAR), fresh = k => share(steps[k].list.length, .7), old = k => steps[k].on.length - steps[k].list.length;
  const loud = { in: fresh, on: k => Math.min(.87 * fresh(k), share(2 ** Math.round(Math.log2(Math.max(1, old(k)))), .64)) /* few different ones: a synthesizer needs its sound only once */, all: k => share(steps[k].on.length, .88) }; // so who comes in is a little louder than all the others together, and the whole grows by 3 dB
  return { steps, long, events: sounds(steps, who, (what, short, k) => loud[what](k) * (short ? .8 : 1)).map(q => ({ ...q, id: q.g.id, note: q.g.note, bend: q.g.bend, voice: at.get(q.g) })) };
}
/** Who plays for a section, with as many names as one can read in two bars, together with what follows and after the words that were there. */
function section({ name, of, joins, list }, more, was) {
  const names = list.map(x => x.name), n = names.length, count = n < of ? `${n} of ${of}` : n > 2 ? `all ${n}` : n === 2 ? 'both' : 'the only one', how = joins && `${/[^s]s$/.test(name) ? 'join' : 'joins'} ${joins}`;
  const say = m => (!m ? `${name}, ${count}, ${how}.` : `${name}${!how ? `, ${count}` : n < of ? `, ${count}, ${how}` : ` ${how}`}: ${listed(names, m)}.`); let m = n; while (m > +!how && hold(`${say(m)} ${more}`, was) > 2 * BAR) m--; return say(m);
}
