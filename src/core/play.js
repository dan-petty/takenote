// How one plays an instrument, in words: finds the guide of an instrument in data/play/, sorts it by the years of a player, and keeps the time of an exercise. No imports, so that node can test it.

/** The four steps from the first day to a player of many years, as they stand in the data, and their short names for a button. */
export const STEPS = [['first weeks', 'First weeks'], ['first year', 'First year'], ['years 2 to 5', 'Years 2 to 5'], ['long-term player', 'Long-term']];
/** Which file has the guides of a group. The electric instruments with strings or keys stand with their older relatives. */
const FILE = { bowed: 'bowed', plucked: 'plucked', keyboards: 'keyboards', 'flutes-and-oboes': 'flutes-and-double-reeds', 'clarinets-and-saxophones': 'single-reeds-and-brass', brass: 'single-reeds-and-brass', 'tuned-percussion': 'percussion', 'drums-and-effects': 'percussion', electric: 'electric-and-electronic', electronic: 'electric-and-electronic', voice: 'voice' };
export const FILES = [...new Set(Object.values(FILE))];
const WITH = { plucked: 'electric-guitar electric-bass lap-steel pedal-steel', keyboards: 'hammond-organ clavinet rhodes-piano wurlitzer-piano mellotron combo-organ clavioline ondes-martenot trautonium theremin telharmonium' };
export const fileOf = ({ id, group }) => (group === 'electric' && Object.keys(WITH).find(f => WITH[f].split(' ').includes(id))) || FILE[group];

/** A singer does not play the voice. */
export const verb = x => (x.section === 'voice' ? 'sing' : 'play');
/** The name of an instrument inside a sentence: "alto flute", but "French horn" and "Roland TR-808". */
export const called = ({ name }) => { const n = name.replace(/ \(.*/, ''); return /^(English|French|Wagner|Hammond|Leslie|Rhodes|Wurlitzer|Hardanger|Celtic|Turkish|Mahler|Moog|Buchla|Simmons|Synclavier|Minimoog|Mellotron|Eurorack|[A-Z]-)|^.+[A-Z\d]/.test(n) ? n : n.charAt(0).toLowerCase() + n.slice(1); };

// ---- the words that the scene and the text pages (tools/pages.mjs) both show ----
/** In sight on each page, also when all its rows are closed. */
export const CARE = 'Stop when something hurts. This is general information, and no medical advice. For pain ask a doctor or a physiotherapist who knows musicians.';
/** What an instrument (x) says that has no complete guide, and is played like another one (y). */
export const near = (x, y) => `The ${called(x)} has no complete guide of its own. What this page does not say about it is the same as for the ${called(y)}.`;
const HOLD = { sit: 'How to sit and', stand: 'How to stand and', floor: 'How to sit on the floor and', walk: 'How to walk and', machine: 'How to stand and' };
export const holds = (g, x) => `${HOLD[g.form.how]} ${verb(x)}`;
export const PLACE = { head: 'Head', neck: 'Neck', shoulders: 'Shoulders', back: 'Back', 'left-elbow': 'Left elbow', 'right-elbow': 'Right elbow', 'left-wrist': 'Left wrist', 'right-wrist': 'Right wrist', 'left-hand': 'Left hand', 'right-hand': 'Right hand', hips: 'Hips', knees: 'Knees', feet: 'Feet', mouth: 'Mouth', breath: 'Breath', eyes: 'Eyes', instrument: 'Instrument' };
/** What stands behind a statement on health, in short. The long words are the `labels` of body.json. */
export const PROOF = { trial: 'controlled trial', review: 'review of studies', study: 'study', survey: 'survey', clinical: 'advice of clinics', teachers: 'custom of teachers' };
export const WHEN = { stop: 'Stop at once', soon: 'See a doctor soon', today: 'See a doctor today', emergency: 'Call an ambulance' };
/** Above the exercises of a guide: most who come for them train because something hurts. */
export const SORE = 'If something hurts now, ask a doctor or a physiotherapist before you train.';
/** The names of the rows for a child, for a player who comes back after months or years, and for one who was hurt. */
export const CHILD = x => `When a child ${verb(x)}s`, BACK = 'Back after a break', HURT = 'Back after an injury';
/** The parts of the body with exercises, from the head down, and where each one is on the figure. */
export const PARTS = [['face', 'Jaw and lips', 'mouth'], ['neck', 'Neck', 'neck'], ['shoulders', 'Shoulders', 'shoulders'], ['back', 'Upper back', 'back'], ['breath', 'Breath', 'breath'], ['core', 'Belly and lower back', 'core'], ['forearms', 'Forearms', 'forearm'], ['hands', 'Hands', 'left-hand'], ['hips', 'Hips', 'hips'], ['legs', 'Legs', 'knees']];
/** Puts the source itself in the place of its number, at any depth. */
export const sourced = (o, refs) => (Array.isArray(o) ? o.map(v => sourced(v, refs)) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === 'ref' ? refs[v] : k === 'also' && Number.isInteger(v?.[0]) ? v.map(i => refs[i]) : sourced(v, refs)])) : o);
/** The guide of an instrument, or null. An instrument that is played like another one (`as`) has its own words first, and then those of the other one. */
export function guide(id, file) {
  const raw = file.items[id]; if (!raw) return null; const own = sourced(raw, file.refs), base = raw.as && raw.as !== id ? guide(raw.as, file) : null, both = k => { const all = own[k] || []; return [...all, ...(base?.[k] || []).filter(x => !all.some(y => (x.name || x.when || x.exercise || x.sign) && (x.name || x.when || x.exercise || x.sign) === (y.name || y.when || y.exercise || y.sign)))]; };
  const form = { ...base?.form, ...own.form, points: [...(own.form?.points || []), ...(base?.form?.points || []).filter(p => !own.form?.points?.some(q => q.at === p.at))] };
  return { ...(raw.as && { as: raw.as }), form, first: own.first || base?.first || [], ...Object.fromEntries(['technique', 'faults', 'grow', 'strong', 'special', 'watch'].map(k => [k, both(k)])), studies: sourced(file.studies || [], file.refs).filter(s => s.for.includes(id)) };
}
/** Is there a guide for it? The regional instruments of the world have none yet, so no button leads there. tools/data.test.mjs fails when that changes. */
export const hasGuide = x => !x.world;
/** Can one begin with it? Nobody begins with a siren or as a castrato: a guide without a time for the first weeks has no words for a child, and none for a way back. */
export const begins = g => g.grow.some(x => x.when === STEPS[0][0]);
/** A voice has no pads that grow old, and nobody can take it along to the doctor (`thing`). */
const fits = (x, all) => all.filter(t => !t.thing || x.section !== 'voice');
/** What the parents of a child read: first what the guide says about children (`child`), then the facts for every child (all). */
export const young = (x, g, all) => [...g.form.points.map(p => ({ ...p, text: `${PLACE[p.at]}: ${p.text}` })), ...g.faults.map(f => ({ ...f, text: `${f.sign} ${f.cause} ${f.fix}` })), ...g.watch.map(w => ({ ...w, text: `${w.text} ${w.prevent || ''}`.trim() }))].filter(t => t.child).concat(fits(x, all));
/** The way back after a break: { own: the words of the guide, or nothing, facts: those for every player (all) }. A guide with its own blocks needs no second plan (`plan`). */
export const back = (x, g, all) => { const own = g.grow.find(t => t.when === 'after a break'); return { own, facts: fits(x, all).filter(t => !t.plan || !timeOf(own?.time)) }; };
/** What belongs to one step. Techniques stand from easy to hard, so of those without a step the first half belongs to the first year. */
export function step(g, when) {
  const i = STEPS.findIndex(s => s[0] === when), last = i === STEPS.length - 1, half = g.technique.length / 2;
  return { technique: g.technique.filter((t, k) => (t.when || STEPS[k < half ? 1 : 2][0]) === when), faults: i === 1 ? g.faults : [], grow: g.grow.filter(x => x.when === when), strong: last ? g.strong : [], special: last ? g.special : [], watch: last ? g.watch : [], studies: g.studies.filter(s => s.level === when) };
}

/** Which parts of the figure a technique is about: only those that its words name with their side, because a wrong place is worse than none. The name of the technique counts first. */
export function about({ name, how }) {
  const find = t => { const out = new Set(), both = (word, part) => word.test(t) && ['left', 'right'].forEach(s => out.add(`${s}-${part}`)); for (const [, side, part] of t.matchAll(/\b(left|right) (hand|thumb|finger|wrist|arm|forearm|elbow|foot)/gi)) out.add(`${side.toLowerCase()}-${/arm|elbow/i.test(part) ? 'forearm' : /foot/i.test(part) ? 'foot' : 'hand'}`); both(/\b(both|two) hands\b/i, 'hand'); both(/\b(feet|ankles?)\b/i, 'foot'); if (/\b(lips?|embouchure|mouth|tongue|jaw|chin)\b/i.test(t)) out.add('head'); if (/\b(breath|breathe|belly)\b/i.test(t)) out.add('waist'); return [...out]; }, first = find(name); return first.length ? first : find(how);
}

/** The parts of the page for every player, which is not about one instrument. */
export const TOPICS = [['warm-up', 'Warm up'], ['exercises', 'Exercises'], ['rest', 'Rest and pain'], ['hearing', 'Hearing']];
/** What an address shows: 'violin', 'violin.2' for its second step, 'violin.4.plank' for an exercise from there, or 'exercises.plank'. What nobody knows falls away. */
export function read(arg = '', lib, exercises) {
  const [a, b, c] = arg.split('.'), x = lib.has(a), t = TOPICS.findIndex(([id]) => id === a), n = x && /^[1-4]$/.test(b) ? b - 1 : 0, ex = x ? c : b; return { id: x ? a : null, step: x ? n : Math.max(0, t), ex: exercises.has(ex) && (x || t > -1) ? ex : null };
}
export const write = ({ id, step, ex }) => [id || TOPICS[step][0], ...(id && (step || ex) ? [step + 1] : []), ...(ex ? [ex] : [])].join('.');

const TIME = '(half an hour|an hour|one hour|two hours|(\\d+)(?:\\s*(?:to|or)\\s*\\d+)?[\\s-](minutes?|hours?))', minutes = m => (m ? { 'half an hour': 30, 'an hour': 60, 'one hour': 60, 'two hours': 120 }[m[1].toLowerCase()] ?? m[2] * (/^h/i.test(m[3]) ? 60 : 1) : null), look = (t, before, after = '') => minutes(new RegExp(before + TIME + after, 'i').exec(t));
/** Playing time in words as numbers of minutes: { play, pause, day }, from "Blocks of 25 minutes with a pause of 5 minutes, 60 to 90 minutes in a day". Only the first sentence counts, or the next one for the pause: later ones tell about studies. Of "60 to 90" it takes the smaller one, because nobody should begin with the longest time. What the words do not say is null, and without a block there is nothing to draw. */
export function timeOf(text = '') {
  const [one, two = ''] = text.split(/(?<=[.!?])\s+/), pause = t => look(t, '\\b(?:pause|break|rest)s? of (?:about )?') ?? look(t, '', '(?: of)? (?:pause|break|rest)\\b'), play = look(one, '\\bblocks? of (?:about )?') ?? look(one, '', ' (?:at a time|in one go|blocks?)\\b') ?? (pause(one) && look(one, '^')); return play && { play, pause: pause(one) ?? pause(two), day: look(one, '(?:,|\\band\\b)[^,]*?', ' (?:in|on) (?:a|each|one) day\\b') };
}
/** The blocks and pauses of one day: [['play', 25], ['pause', 5], ...], at most so many blocks. The time of a day holds the short pauses too: an hour with a rest of 5 minutes after each 10 has four blocks and not six. */
export const blocks = ({ play, pause, day }, most = 6) => Array.from({ length: Math.min(most, Math.max(day && day <= play ? 1 : 2, Math.round(pause < play ? ((day || 0) + pause) / (play + pause) : (day || 0) / play))) }, (_, i) => [...(i ? [['pause', pause]] : []), ['play', play]]).flat();

/** The way of a movement from 0 to 1, with a soft start and a soft end. a, b: 1 if it goes on from the movement before it, or into the next one. */
const ease = (t, a, b) => t * t * (3 - 2 * t) + a * t * (1 - t) ** 2 - b * t * t * (1 - t);
/** The clock of an exercise. steps: [[pose, seconds to get there, seconds to hold it, a word], ...], one after the other and then again from the first. Steps with the same word and no pause between them are one movement. all: the seconds of one round. at(t): { from, to: numbers of two poses, k: 0 to 1 on the way, hold: is it held, left: seconds until the next move, round: how many rounds are done }. start(i): the time when pose i is there. next(t): the time when the pose after the one of t is there. */
export function clock(steps) {
  const all = steps.reduce((s, [, go, hold]) => s + go + hold, 0), flows = i => { const [, , hold, word] = steps[i], next = steps[(i + 1) % steps.length]; return !hold && word === next[3] ? 1 : 0; };
  const start = i => steps.slice(0, i).reduce((s, [, go, hold]) => s + go + hold, 0) + steps[i][1] - (steps[i][2] ? 0 : 1e-6) /* a pose without a pause ends in the moment when it is there */;
  const at = t => { const round = Math.floor(t / all + 1e-9); let u = Math.max(0, t - round * all); for (let i = 0; i < steps.length; i++) { const [, go, hold] = steps[i], from = (i || steps.length) - 1; if (u < go) return { from: round || i ? from : i, to: i, k: ease(u / go, flows(from), flows(i)), hold: false, left: go - u, round }; u -= go; if (u < hold || i === steps.length - 1) return { from: i, to: i, k: 1, hold: true, left: Math.max(0, hold - u), round }; u -= hold; } };
  return { all, at, start, next(t) { const { to, round } = at(t), i = (to + 1) % steps.length; return (round + !i) * all + start(i); } };
}
