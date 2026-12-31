// The note-reading game: its steps, its questions, and what comes back when. No page and no clock, so that node can test it. The room itself is scenes/practice/read.js, and timing.js judges what one plays in time.
// A step of the scale is a number, and 0 is the middle C, as in score.js. All notes here are the written ones: a clarinet in B flat reads a C and sounds a B flat.
import { midi } from './music.js';
import { CLEFS, natural } from './score.js';
const mod = (a, b) => ((a % b) + b) % b, range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i), pick = (list, random) => list[Math.floor(random() * list.length) % list.length];
const shuffled = (list, random) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(random() * (i + 1)) % (i + 1); [a[i], a[k]] = [a[k], a[i]]; } return a; };

// ---- names and places ----
export const NAMES = { letters: [...'CDEFGAB'], syllables: ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'] };
const SIGNS = { '-1': '\u266d', 0: '', 1: '\u266f' };
/** The name of a note, with its sign or, for a voice that reads it aloud, with a word. */
export const wordOf = ({ step, acc = 0 }, names = 'letters', aloud = false) => `${NAMES[names][mod(step, 7)]}${aloud ? { '-1': ' flat', 0: '', 1: ' sharp' }[acc] : SIGNS[acc]}`;
/** A written note as a number of half steps, as a keyboard has it. The player sounds it `shift` half steps higher. */
export const noteOf = ({ step, acc = 0 }) => natural(step) + acc;
/** Is this the name of the note? letter: from 0 for C to 6 for B. sign: -1, 0 or 1, or undefined where nobody asks for it. */
export const isName = ({ step, acc = 0 }, letter, sign) => letter === mod(step, 7) && (sign === undefined || sign === acc);
/** The note that a name plays: the one that stands there, or for another letter the nearest note with that name, without a sign. */
export const soundOf = (want, letter) => { const step = [-1, 0, 1].map(o => 7 * (Math.floor(want.step / 7) + o) + letter).reduce((a, b) => (Math.abs(b - want.step) < Math.abs(a - want.step) ? b : a)); return noteOf(step === want.step ? want : { step }); };
/** Where a note stands, counted from the lowest line of the staff: 0 is that line, 1 the space above it. */
export const posOf = (step, clef) => step - CLEFS[clef];
/** The same in words, for a visitor who cannot see it and for all others as a help. */
export function placeOf(pos) {
  if (pos >= 0 && pos <= 8) return pos % 2 ? `in the ${['first', 'second', 'third', 'fourth'][(pos - 1) / 2]} space from below` : `on the ${['lowest', 'second', 'middle', 'fourth', 'highest'][pos / 2]} line`;
  const far = pos < 0 ? -pos : pos - 8, side = pos < 0 ? 'below' : 'above', n = Math.floor(far / 2), line = ['', 'first', 'second', 'third', 'fourth', 'fifth'][n]; return !n ? `just ${side} the staff` : far % 2 ? `just ${side} the ${line} short line ${side} the staff` : `on the ${line} short line ${side} the staff`;
}
/** The sign that is printed before a note, in words. sign: as abcjs names it, or nothing. */
export const signWord = sign => ({ sharp: ', with a sharp', flat: ', with a flat', natural: ', with a natural sign' }[sign] || '');
/** A rhythm in words: "quarter note, 2 eighth notes, quarter rest. half note". bars: from printed() in printed.js. */
export function lengthsOf(bars) {
  const LONG = { 1: 'whole', .5: 'half', .25: 'quarter', .125: 'eighth', .0625: 'sixteenth' };
  return bars.map(b => { const out = []; let three = false; for (const e of b.els.filter(e => e.duration)) { const plain = LONG[e.duration], what = [`${plain || LONG[e.duration / 1.5]} ${e.rest ? 'rest' : 'note'}`, plain ? '' : ' with a dot'], last = out.at(-1); three ||= !!e.startTriplet; if (last?.what.join() === what.join() && last.three === three) last.n++; else out.push({ what, n: 1, three }); if (e.endTriplet) three = false; } return out.map(({ what: [name, dot], n, three }) => `${n > 1 ? `${n} ${name}s` : name}${dot}${three ? ' in one beat' : ''}`).join(', '); }).join('. ');
}
/** The letter of ABC notation for a note, with its octave. */
export const abcNote = (step, sign = '') => { const o = Math.floor(step / 7), l = 'CDEFGAB'[mod(step, 7)]; return sign + (o > 0 ? l.toLowerCase() + "'".repeat(o - 1) : l + ','.repeat(-o)); };
/** A question or a card as a score. */
export const abcOf = ({ clef = 'treble', key = 'C', meter = 'none', unit = '1/4', tempo = '1/4=60', body, one = false }) => `X:1\nM:${meter}\nL:${unit}\nQ:${tempo}\nK:${key} ${one ? 'clef=perc stafflines=1' : `clef=${clef}`}\n${body}\n`;

// ---- the players ----
/** The instruments to choose from. Each one has recordings, and its clefs and its range are in the data of the page. */
export const PLAYERS = ['grand-piano', 'violin', 'viola', 'cello', 'double-bass', 'classical-guitar', 'harp', 'recorder', 'flute', 'oboe', 'clarinet', 'bassoon', 'alto-saxophone', 'tenor-saxophone', 'trumpet', 'french-horn', 'trombone', 'tuba', 'marimba', 'soprano', 'alto', 'tenor', 'bass'];
/** What the game must know of an instrument: { id, name, shift, clefs, low, high }. shift: half steps from the written note to the one that sounds. low, high: the written range. */
export const playerOf = x => { const { shift = 0, clefs = ['treble'] } = x.written || {}; return { id: x.id, name: x.name, shift, clefs: clefs.filter(c => MARKS[c]), low: midi(x.range.low) - shift, high: midi(x.range.high) - shift }; };
/** Does the instrument have this note? */
const has = (player, step, acc = 0) => natural(step) + acc >= player.low && natural(step) + acc <= player.high;

// ---- the landmarks ----
/** The notes to know by heart, the most useful first: the one that the clef itself shows, and then notes that stand far from each other. */
const MARKS = { treble: [4, 0, 7, 10], bass: [-4, 0, -7, -10], alto: [0, 4, -4, -7], tenor: [0, -4, 4, -7] };
/** What the clef shows. */
const CLEF = { treble: 'The clef curls around the line of G.', bass: 'The two dots of the clef stand around the line of F.', alto: 'The middle of the clef is the line of C.', tenor: 'The middle of the clef is the line of C.' };
export const marksOf = (player, clef) => MARKS[clef].filter(s => has(player, s)).slice(0, 3);
/** How a teacher would help: from the nearest landmark to the note. */
export function helpOf({ step, acc = 0 }, clef, player, names) {
  const from = marksOf(player, clef).reduce((a, b) => (Math.abs(b - step) < Math.abs(a - step) ? b : a)), d = step - from, word = wordOf({ step, acc }, names), base = wordOf({ step: from }, names); if (!d) return step === MARKS[clef][0] ? `This is ${word}. ${CLEF[clef].replace(/[GFC]\.$/, `${base}.`)}` : `This is ${word}, ${acc ? `the landmark ${base} with a ${acc > 0 ? 'sharp' : 'flat'}` : `a landmark ${placeOf(posOf(step, clef))}`}.`;
  return `This is ${word}, ${Math.abs(d) === 1 ? 'one step' : `${Math.abs(d)} steps`} ${d > 0 ? 'above' : 'below'} the landmark ${base}.`;
}

// ---- the steps ----
export const FLOORS = ['First notes', 'The staff', 'Signs and lines', 'Shapes', 'Real music'];
export const MOVES = [{ id: 'step-up', name: 'Step up', by: 1 }, { id: 'skip-up', name: 'Skip up', by: 2 }, { id: 'step-down', name: 'Step down', by: -1 }, { id: 'skip-down', name: 'Skip down', by: -2 }, { id: 'same', name: 'Same note', by: 0 }];
export const SIZES = [2, 3, 4, 5, 6, 7, 8].map(n => ({ id: String(n), name: String(n), aloud: ['second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'octave'][n - 2] }));
/** Pieces of rhythm: [text, length, where they may begin in a bar]. The length is in quarter notes, and in eighths for 6/8. */
const CELLS = {
  quarter: ['B', 1], half: ['B2', 2, [0, 2]], whole: ['B4', 4, [0]], rest: ['z', 1], pause: ['z2', 2, [0, 2]], pair: ['B/B/', 1], long: ['B3', 3, [0]], dotted: ['B3/B/', 2, [0, 1, 2]], four: ['B//B//B//B//', 1], tail: ['B/B//B//', 1], head: ['B//B//B/', 1], triplet: ['(3B/B/B/', 1], off: ['B/BB/', 2, [0, 1, 2]], lift: ['z/B/', 1],
  sway: ['B2B', 3], three: ['BBB', 3], held: ['B3', 3], six: ['B6', 6, [0]], wait: ['B2z', 3],
};
/**
 * The way from nothing to real music. Each step has one new thing. floor: its part of the way. kind: how one answers: 'name' says the names of notes, 'move', 'size' and 'chord' choose a button, 'tap' taps a rhythm, 'time' plays in time.
 * say: what the teacher says first. cells, fresh, meters, bpm: for a rhythm, and fresh are the new pieces. music: which passages of the pieces fit, see passage().
 */
export const COURSE = [
  { id: 'marks', floor: 0, kind: 'name', name: 'Landmarks', say: 'Learn these notes by heart. From them you find all the others.' },
  { id: 'moves', floor: 0, kind: 'move', name: 'Step or skip', say: 'A step goes from a line to the next space. A skip goes from a line to the next line, or from a space to the next space.' },
  { id: 'pulse', floor: 0, kind: 'tap', name: 'Long and short', say: 'In these rhythms a filled note with a stem lasts one beat. An open one with a stem lasts two, and an open one without a stem four.', cells: ['quarter', 'half', 'whole'], fresh: ['half'], meters: ['4/4'], bpm: 76 },
  { id: 'near', floor: 0, kind: 'name', name: 'Neighbors', say: 'One step up or down from a landmark: say the landmark, then the next letter.' },
  { id: 'lines', floor: 1, kind: 'name', name: 'The five lines', say: 'From line to line you skip one letter.' },
  { id: 'spaces', floor: 1, kind: 'name', name: 'The four spaces', say: 'From space to space you skip one letter too.' },
  { id: 'rests', floor: 1, kind: 'tap', name: 'Rests', say: 'A rest is silence that you count. Do not tap there.', cells: ['quarter', 'half', 'rest', 'pause'], fresh: ['rest'], meters: ['4/4', '3/4'], bpm: 76 },
  { id: 'staff', floor: 1, kind: 'name', name: 'The whole staff', say: 'Lines and spaces together. Look for the nearest landmark.' },
  { id: 'eighths', floor: 1, kind: 'tap', name: 'Two in a beat', say: 'Two eighth notes with a beam share one beat. Count: one and two and.', cells: ['quarter', 'half', 'pair', 'rest'], fresh: ['pair'], meters: ['4/4', '3/4'], bpm: 72 },
  { id: 'groups', floor: 1, kind: 'name', name: 'Small groups', say: 'Read the first note of a group. Then follow its shape: up, down, step or skip.' },
  { id: 'dots', floor: 2, kind: 'tap', name: 'Dots', say: 'A dot adds half of its length to a note: a quarter note with a dot lasts one beat and a half.', cells: ['quarter', 'pair', 'dotted', 'long', 'half'], fresh: ['dotted', 'long'], meters: ['4/4', '3/4'], bpm: 72 },
  { id: 'ledger', floor: 2, kind: 'name', name: 'Above and below', say: 'Short lines go on where the staff ends. Count from the staff, or from a landmark.' },
  { id: 'signs', floor: 2, kind: 'name', name: 'Sharp, flat, natural', say: 'A sharp makes a note a half step higher, a flat a half step lower. A natural sign takes them away.' },
  { id: 'keys', floor: 2, kind: 'name', name: 'Key signatures', say: 'Signs after the clef count for the whole line, and for these letters in each octave.' },
  { id: 'sixteenths', floor: 2, kind: 'tap', name: 'Four in a beat', say: 'Two beams: four sixteenth notes share one beat.', cells: ['quarter', 'pair', 'four', 'tail', 'head', 'half'], fresh: ['four', 'tail', 'head'], meters: ['2/4', '4/4'], bpm: 60 },
  { id: 'phrase', floor: 2, kind: 'name', name: 'First melodies', say: 'These notes are from real pieces. Take your time.', music: { altered: 2, most: 8, leap: 5, low: -2, high: 10 } }, // real music shows a key and natural signs, so it comes after them
  { id: 'intervals', floor: 3, kind: 'size', name: 'Intervals', say: 'Count both notes and all between them. A step is a 2, a skip is a 3. Odd numbers go from line to line, or from space to space.' },
  { id: 'chords', floor: 3, kind: 'chord', name: 'Chords', say: 'Three notes, all on lines or all in spaces: the lowest one gives the name. If one gap is wider, the upper note of that gap gives it.' },
  { id: 'threes', floor: 3, kind: 'tap', name: 'Three in a beat', say: 'In 6/8 a bar has two large beats, and each one has three eighth notes.', cells: ['held', 'three', 'sway', 'six', 'wait'], fresh: ['three', 'sway'], meters: ['6/8'], bpm: 54 },
  { id: 'ahead', floor: 3, kind: 'name', name: 'Look ahead', say: 'When you name a note, the next one goes away. So look one note ahead.', music: { altered: 9, most: 12, leap: 8, low: -4, high: 12 }, hide: true },
  { id: 'offbeat', floor: 4, kind: 'tap', name: 'Between the beats', say: 'Some notes begin between two beats. Go on counting: one and two and.', cells: ['quarter', 'pair', 'off', 'lift', 'dotted'], fresh: ['off', 'lift'], meters: ['4/4'], bpm: 72 },
  { id: 'triplets', floor: 4, kind: 'tap', name: 'Triplets', say: 'A small 3 stands at three notes: they share one beat, and each one is equally long.', cells: ['quarter', 'pair', 'half', 'triplet'], fresh: ['triplet'], meters: ['4/4', '3/4'], bpm: 66 },
  { id: 'time', floor: 4, kind: 'time', name: 'Play in time', say: 'Now pitch and rhythm together, slowly. A curved line from a note to the same note makes one long note of them: play it once. If you miss a note, go on with the next one.', music: { altered: 9, most: 10, leap: 7, low: -3, high: 11 }, gap: .55 },
  { id: 'true', floor: 4, kind: 'time', name: 'Play with the others', say: 'The true tempo, or a little slower if the notes are very fast. The other players play with you.', music: { altered: 9, most: 14, leap: 8, low: -4, high: 12 }, gap: .24, others: true },
];
export const stepOf = id => COURSE.find(s => s.id === id);

// ---- the pools: what a step asks for, in the order in which it is taught ----
const note = (clef, step, acc = 0, sign) => ({ id: noteId(clef, { step, acc: sign === '=' ? 'n' : acc }), want: [{ step, acc }], clef, body: abcNote(step, sign ?? { '-1': '_', 0: '', 1: '^' }[acc]) });
/** Key signatures with the letters that they change, in the order in which they come. */
const KEYS = { G: [1, 'F'], F: [-1, 'B'], D: [1, 'FC'], Bb: [-1, 'BE'], A: [1, 'FCG'], Eb: [-1, 'BEA'], E: [1, 'FCGD'], Ab: [-1, 'BEAD'] };
const steps = (player, clef, a, b) => range(a, b).map(p => p + CLEFS[clef]).filter(s => has(player, s));
/** The name of a note in the memory. */
export const noteId = (clef, { step, acc = 0 }) => `${clef}:${step}:${acc}`;
/** The notes that a step teaches, or [] for a step without fixed notes. */
export function notesOf(id, player, clef) {
  const marks = marksOf(player, clef), near = list => [...list].sort((a, b) => Math.min(...marks.map(m => Math.abs(m - a))) - Math.min(...marks.map(m => Math.abs(m - b)))), plain = list => list.map(s => note(clef, s)), at = (...p) => steps(player, clef, -1, 9).filter(s => p.includes(posOf(s, clef)));
  switch (id) {
    case 'marks': return plain(marks);
    case 'near': return plain([...new Set(marks.flatMap(m => [m + 1, m - 1]))].filter(s => has(player, s)).concat(marks));
    case 'lines': return plain(at(0, 2, 4, 6, 8));
    case 'spaces': return plain(at(1, 3, 5, 7));
    case 'staff': return plain(near(steps(player, clef, -1, 9)));
    case 'ledger': return plain([-2, 10, -3, 11, -4, 12, -5, 13, -6, 14].map(p => p + CLEFS[clef]).filter(s => has(player, s)));
    case 'signs': return [[3, 1], [6, -1], [0, 1], [2, -1], [4, 1], [5, -1], [3, 0], [6, 0], [1, 1], [1, -1]].map(([l, acc]) => { const s = steps(player, clef, 0, 9).find(s => mod(s, 7) === l && has(player, s, acc)); return s === undefined ? null : note(clef, s, acc, acc ? undefined : '='); }).filter(Boolean);
    default: return [];
  }
}
/** All things that a step asks for: [{ id, make(random) }]. make gives the question, because its octave or its first note may differ each time. */
function poolOf(step, player, clef) {
  const staff = steps(player, clef, -1, 9), fixed = notesOf(step.id, player, clef).map(q => ({ id: q.id, make: () => q }));
  switch (step.id) {
    case 'keys': return Object.entries(KEYS).flatMap(([key, [acc, letters]]) => [...letters.slice(-2), 'CAGDE'[letters.length]].map(l => ({ id: `key:${key}:${l}`, make: random => { const own = letters.includes(l) ? acc : 0, s = pick(staff.filter(s => mod(s, 7) === 'CDEFGAB'.indexOf(l) && has(player, s, own)), random); return { ...note(clef, s, 0, ''), id: `key:${key}:${l}`, key, want: [{ step: s, acc: own }] }; } })));
    case 'moves': return MOVES.map(m => ({ id: `move:${m.id}`, make: random => { const a = pick(staff.filter(s => staff.includes(s + m.by)), random); return { id: `move:${m.id}`, want: m.id, clef, body: `${abcNote(a)} ${abcNote(a + m.by)}`, notes: [a, a + m.by].map(step => ({ step, acc: 0 })) }; } }));
    case 'intervals': return SIZES.map(({ id }) => ({ id: `size:${id}`, make: random => { const by = id - 1, a = pick(staff.filter(s => staff.includes(s + by)), random), both = random() < .5; return { id: `size:${id}`, want: id, clef, body: both ? `[${abcNote(a)}${abcNote(a + by)}]` : (random() < .5 ? [a, a + by] : [a + by, a]).map(s => abcNote(s)).join(' '), notes: [a, a + by].map(step => ({ step, acc: 0 })) }; } }));
    case 'chords': return [0, 1, 2].flatMap(turn => [0, 4, 3, 1, 5, 2, 6].map(root => ({ id: `chord:${root}/${turn}`, make: random => { const shape = [[0, 2, 4], [2, 4, 7], [4, 7, 9]][turn], a = pick(range(-14, 14).filter(s => mod(s, 7) === root && shape.every(d => staff.includes(s + d))), random); return a === undefined ? null : { id: `chord:${root}/${turn}`, want: String(root), clef, body: `[${shape.map(d => abcNote(a + d)).join('')}]`, notes: shape.map(d => ({ step: a + d, acc: 0 })) }; } }))).filter(c => c.make(() => 0));
    default: return fixed;
  }
}

// ---- what comes back when ----
const MINUTE = 6e4, DAY = 864e5;
/** How long a thing rests after so many right answers, in milliseconds. A longer rest after each success is the idea of spaced repetition. */
export const RESTS = [0, 10 * MINUTE, DAY, 3 * DAY, 7 * DAY, 21 * DAY, 60 * DAY];
/** An answer that comes later than this shows that the visitor had to count. It is as right as a quick one, and he does not hear of it: the thing only rests for a day at most, so that he meets it more often. */
export const QUICK = 5; const SLOWLY = 2;
/** A clean memory from what the device has kept: { notes: { id: [box, due] }, steps: { id: [stars, rounds] } }. Another version of this page can have written it. */
export function memoryOf(old) { const pair = v => Array.isArray(v) && v.length === 2 && v.every(n => Number.isFinite(n) && n >= 0), clean = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, v]) => pair(v))); return { notes: Object.fromEntries(Object.entries(clean(old?.notes)).map(([k, [b, d]]) => [k, [Math.min(RESTS.length - 1, Math.round(b)), d]])), steps: Object.fromEntries(Object.entries(clean(old?.steps)).map(([k, [s, n]]) => [k, [Math.min(3, Math.round(s)), Math.round(n)]])) }; }
/** Keeps the first answer to a thing. right, quick: true or false. now: milliseconds. A right answer before its time changes nothing: ten answers in one minute are not ten days. */
export function learn(memory, id, { right, quick = true }, now) { const [box, due] = memory.notes[id] || [0, 0]; if (!right) memory.notes[id] = [0, now]; else if (due <= now) { const next = Math.min(RESTS.length - 1, quick ? box + 1 : Math.max(box, Math.min(SLOWLY, box + 1))); memory.notes[id] = [next, now + RESTS[next]]; } }
/** Which things of a pool come in a round, n of them. First what is due or was wrong, then at most `fresh` new ones in the order of teaching, then what is known. In a small pool a thing comes again, but never twice in a row. */
export function choose(pool, memory, now, n, random, fresh = 4) {
  const box = p => memory.notes[p.id], due = pool.filter(p => box(p) && box(p)[1] <= now).sort((a, b) => box(a)[0] - box(b)[0] || box(a)[1] - box(b)[1]), new_ = pool.filter(p => !box(p)).slice(0, fresh), rest = shuffled(pool.filter(p => box(p) && box(p)[1] > now), random), base = [...due, ...new_, ...rest].slice(0, n), out = shuffled(base, random); if (!base.length) return out;
  const more = [...new_, ...due, ...rest].slice(0, Math.max(3, new_.length)); while (out.length < n) out.push(...shuffled(more, random).slice(0, n - out.length));
  for (let i = 1; i < out.length; i++) if (out[i].id === out[i - 1].id) { const k = out.findIndex((p, j) => p.id !== out[i].id && out[j - 1]?.id !== out[i].id && out[j + 1]?.id !== out[i].id && p.id !== out[i - 1].id && p.id !== out[i + 1]?.id); if (k >= 0) [out[i], out[k]] = [out[k], out[i]]; }
  return out;
}
/** A wrong thing comes back after two others. queue: the questions, i: the present one. */
export const again = (queue, i) => { if (queue.filter(q => q.id === queue[i].id && q.back).length < 2) queue.splice(Math.min(queue.length, i + 3), 0, { ...queue[i], back: true }); };

// ---- a round ----
/** Small groups: shapes in steps from the first note. */
const SHAPES = [[0, 1, 2], [0, -1, -2], [0, 2, 4], [0, -2, -4], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 1, 2, 3], [0, 2, 1], [0, -2, -1], [0, 1, 2, 0], [0, 2, 4, 2]];
function groups(player, clef, random) {
  const staff = steps(player, clef, -1, 9), marks = marksOf(player, clef), one = i => { const shape = pick(SHAPES.slice(0, 6 + 2 * i), random), from = pick([...marks, ...staff].filter(s => shape.every(d => staff.includes(s + d))), random); return shape.map(d => from + d); };
  return Array.from({ length: 4 }, (_, i) => { const two = [one(i), one(i)]; return { id: 'group', want: two.flat().map(step => ({ step, acc: 0 })), clef, body: two.map(g => g.map(s => abcNote(s)).join('')).join(' y ') /* a gap between groups helps to see them */ }; });
}
/** One line of rhythm: two bars from the pieces of the step, with at least one of the new ones and at least four notes. */
export function rhythm(step, random) {
  const meter = pick(step.meters, random), [num, den] = meter.split('/').map(Number), full = den === 8 ? num : num * 4 / den, usual = den === 8 ? 3 : 1;
  for (let i = 0; ; i++) {
    const used = [], bars = [0, 1].map(() => { let at = 0, out = ''; while (at < full) { const fits = step.cells.filter(c => { const [, long, on] = CELLS[c]; return at + long <= full && (!on || on.includes(at)) && !(full === 4 && long === 2 && at === 1) /* the middle of a bar of four stays easy to see */; }), c = pick(fits, random); used.push(c); out += `${CELLS[c][0]} `; at += CELLS[c][1]; } return out.trim(); }), body = `${bars.join(' | ')} |]`, notes = (body.match(/B/g) || []).length;
    if (i > 200 || (notes >= 4 && !/^z|\sz\d* \|\]$/.test(body) /* a note begins and ends the line */ && used.some(c => step.fresh.includes(c)) && new Set(used).size > 1)) return { id: `rhythm:${step.id}`, meter, unit: den === 8 ? '1/8' : '1/4', tempo: `${usual === 3 ? '3/8' : '1/4'}=${step.bpm}`, body, one: true };
  }
}
/**
 * A passage of a piece for a player: { by, steps, clef } as readAs() of printed.js wants it with shift, or null when it does not fit. It can go up or down by octaves, and the smallest move wins. p: one line of data/phrases.json. music: the limits of a step.
 * altered: how many notes may have a sharp or a flat. most: how many notes. leap: the largest way between two notes, in steps. low, high: places on the staff.
 */
export function passage(p, player, clef, { altered, most, leap, low, high }) {
  if (p.notes.length > most || p.steps.some((s, i) => i && Math.abs(s - p.steps[i - 1]) > leap)) return null; const own = Math.round(player.shift * 7 / 12);
  for (const o of [0, -1, 1, -2, 2, -3, 3]) { const shift = player.shift - 12 * o, down = own - 7 * o, all = p.steps.map((s, i) => ({ step: s - down, note: p.notes[i] - shift })); if (all.every(({ step, note }) => note >= player.low && note <= player.high && posOf(step, clef) >= low && posOf(step, clef) <= high) && all.filter(({ step, note }) => note !== natural(step)).length <= altered) return { shift, steps: down, clef, octave: o, want: all.map(({ step, note }) => ({ step, acc: note - natural(step) })) }; }
  return null;
}
/** The passages for a step, the short ones first, and those that the visitor has not seen for the longest time. In time, a passage that would go slower than at half its tempo is no melody any more. */
export function passages(phrases, step, player, clef, memory, n, random) {
  const fit = (music, least = 0) => phrases.filter(p => p.gap >= least).map(p => ({ p, to: passage(p, player, clef, music) })).filter(x => x.to && x.to.want.every(w => Math.abs(w.acc) < 2)); let all = fit(step.music, (step.gap || 0) / 2); if (all.length < n) all = fit({ ...step.music, altered: 9, leap: 9, low: -5, high: 13, most: 14 });
  const id = x => `music:${x.p.piece}:${x.p.v}:${x.p.k}`, seen = x => memory.notes[id(x)]?.[1] || 0, out = [], list = shuffled(all, random).sort((a, b) => seen(a) - seen(b)); for (const x of list) { if (out.length === n) break; if (!out.some(o => o.p.piece === x.p.piece)) out.push(x); } for (const x of list) if (out.length < n && !out.includes(x)) out.push(x); // different pieces first
  return out.sort((a, b) => a.p.notes.length - b.p.notes.length).map(x => ({ id: id(x), piece: x.p, to: x.to, clef, want: x.to.want }));
}
/** How many questions a round has: about a minute of them. */
const MANY = { name: 10, move: 10, size: 10, chord: 8, tap: 4, time: 3 };
/** The questions of a round. old: notes from the steps before that are due come back between the new ones, three at most. */
export function round(step, { player, clef, memory, now, random = Math.random, phrases = [] }) {
  const n = MANY[step.kind]; if (step.kind === 'tap') return Array.from({ length: n }, () => rhythm(step, random)); if (step.music) return passages(phrases, step, player, clef, memory, 3, random); if (step.id === 'groups') return groups(player, clef, random);
  const pool = poolOf(step, player, clef), own = new Set(pool.map(p => p.id)), old = step.kind !== 'name' ? [] : COURSE.slice(0, COURSE.indexOf(step)).filter(s => s.kind === 'name').flatMap(s => poolOf(s, player, clef)).filter((p, i, all) => !own.has(p.id) && memory.notes[p.id]?.[1] <= now && all.findIndex(q => q.id === p.id) === i).slice(0, 3);
  const list = choose(pool, memory, now, n - old.length, random); old.forEach((p, i) => list.splice(2 + 3 * i, 0, p)); return list.map(p => p.make(random));
}
/** How far a tap may be beside its note and still be in time, as a part of a beat. Children of 8 scatter by about 9 percent of a beat (Thompson and others, 2015), adults without training by 4 to 8, and musicians by about 5 or less. The first steps have room for a child, and the last ones for an amateur with some practice. */
export const roomOf = step => .2 - .02 * step.floor;
/** What the teacher shows before a round: a question without an answer, and the names under its notes. */
export function cardOf(step, player, clef, names) {
  const all = notesOf(step.id, player, clef), words = list => list.map(w => wordOf(w, names)), low = marksOf(player, clef)[0], room = steps(player, clef, -1, 9), a = room.includes(low + 2) ? low : low - 2;
  if (step.kind === 'tap') return { ...rhythm(step, seeded(step.id.length)), names: [] }; if (all.length) { const list = [...all].sort((p, q) => p.want[0].step - q.want[0].step || p.want[0].acc - q.want[0].acc).slice(0, 11); return { clef, body: list.map(q => q.body).join(' '), names: words(list.map(q => q.want[0])) }; }
  if (step.id === 'moves') return { clef, body: `${abcNote(a)} ${abcNote(a + 1)} y ${abcNote(a)} ${abcNote(a + 2)}`, names: ['', 'step', '', 'skip'] }; if (step.id === 'intervals') return { clef, body: [1, 2, 3, 4].map(d => `[${abcNote(room[1])}${abcNote(room[1] + d)}]`).join(' '), names: ['2', '3', '4', '5'] };
  if (step.id === 'keys') { const f = room.find(s => mod(s, 7) === 3), b = room.find(s => mod(s, 7) === 6); return { clef, key: 'G', body: [b, f].sort((p, q) => p - q).map(s => abcNote(s)).join(' '), names: [b, f].sort((p, q) => p - q).map(s => wordOf({ step: s, acc: s === f ? 1 : 0 }, names)) }; }
  if (step.id === 'chords') { const c = room.find(s => mod(s, 7) === 0 && room.includes(s + 4)) ?? room[1]; return { clef, body: `[${[0, 2, 4].map(d => abcNote(c + d)).join('')}] [${[-3, 0, 2].map(d => abcNote(c + d)).join('')}]`, names: words([{ step: c }, { step: c }]) }; }
  return { clef, body: [0, 1, 2].map(d => abcNote(room[2] + d)).join('') + ' y ' + [0, 2, 4].map(d => abcNote(room[1] + d)).join(''), names: [] };
}
/** The same numbers for the same seed. */
export const seeded = seed => { let n = seed * 7919 + 1; return () => (n = (n * 16807) % 2147483647) / 2147483647; };

// ---- the result ----
/** The share from which a line in time is fine: a bead moves, and the MetroGnome lifts his hat. */
export const FINE = .8;
/** What the teacher says after a line in time: first what was right, then one thing to do. r: from result() in timing.js. */
export function praise({ of, good, near, early, missed, extra, slips, share }) {
  const hit = good + near, all = `All ${of} notes`, some = n => `${n} note${n > 1 ? 's' : ''}`, names = slips ? ` ${slips > 1 ? `${slips} names were` : 'One name was'} another one.` : '';
  if (!hit) return extra ? 'Your taps came at other places. Hear the line, and then try it once more.' : 'No tap came. Hear the line, and then tap where each note begins.';
  if (missed && extra) return `${some(hit)} of ${of} came at the right place. Hear the line, and then try it once more.${names}`;
  if (missed) return `${share >= FINE ? 'Good. ' : ''}${some(hit)} of ${of} came at the right place, and ${missed > 1 ? `${missed} had` : 'one had'} no tap.${names}`;
  if (extra) return `${share >= FINE ? 'Good. ' : ''}${all} are there, and ${extra > 1 ? `${extra} taps were` : 'one tap was'} too many.${names}`;
  if (near && share < 1) return `The rhythm is right. ${some(good)} came in time, and ${near} a little beside it. Listen to the clicks.${names}`;
  return `Very good. ${all} are right${near ? `, and ${near > 1 ? `${near} came a little beside the beat` : `one came a little ${early ? 'early' : 'late'}`}` : ' and in time'}.${names}`;
}
/** Stars for a round. share: the part that was right at the first try, 0 to 1. One star opens the way, and nothing closes it. */
const starsOf = share => (share >= .97 ? 3 : share >= .8 ? 2 : share >= .6 ? 1 : 0);
/** Where the progress of a step is kept. A rhythm is the same in each clef. */
export const placeIn = (step, clef) => (step.kind === 'tap' ? step.id : `${clef}/${step.id}`);
export function finish(memory, step, clef, share) { const k = placeIn(step, clef), [was, n] = memory.steps[k] || [0, 0], stars = starsOf(share); memory.steps[k] = [Math.max(was, stars), n + 1]; return stars; }
/** The first step without a star: there the way goes on. after: a step that is over now; who has begun further on goes on from there. After the last one it is the step with the fewest stars. */
export function nextStep(memory, clef, after) { const stars = s => memory.steps[placeIn(s, clef)]?.[0] || 0, open = COURSE.filter(s => !stars(s)); return open.find(s => COURSE.indexOf(s) > COURSE.indexOf(after)) || open[0] || COURSE.reduce((a, b) => (stars(b) < stars(a) ? b : a)); }
