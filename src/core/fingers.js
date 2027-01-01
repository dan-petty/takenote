// The finger guide of "Play along": what the hands of a player do for each note of a piece, from data/fingers.json, and the same in words. No page, so that node can test it. The pictures are in grips.js, and docs/DATA.md explains the data.
// A fingering (f) is, for each kind of player:
//   tube         { down: ['T', '1'], half: ['2'] }        holes and keys, with the names of TUBES in grips.js
//   valves       { down: [1, 3] }
//   slide        { at: 4, valve: true }                   the place, 1 to 7, and the valve for the thumb of a bass trombone
//   strings      { on: 1, at: 4, finger: 2, word: 'high' } the string, 0 is the lowest one, and half steps above the open string. at 0: the open string
//   harmonica    { hole: 4, blow: true }
//   piano        { finger: 3, move: true }                move: the hand goes to a new place. Without a finger only the key is known
//   bars, drum   { hand: 'R' }
import { LITTLE, PALM, THUMB, TUBES } from './grips.js';
import { midi, spoken } from './music.js';

// ---- the data ----
const READ = {
  tube(text) { const ids = text === 'open' ? [] : text.split(' '), half = id => id.endsWith('/'); return { down: ids.filter(id => !half(id)), half: ids.filter(half).map(id => id.slice(0, -1)) }; },
  valves: text => ({ down: text === 'open' ? [] : text.split(' ').map(Number) }), slide: text => ({ at: +text.at(-1), valve: text.startsWith('T') }), strings: ([on, at, finger, word = '']) => ({ on, at, finger, word }), harmonica(text) { const [hole, way] = text.split(' '); return { hole: +hole, blow: way === 'blow' }; },
};
/** One fingering as the data has it, as f. */
export const readOne = (kind, text) => READ[kind](text);
/** A line for keys, bars or drums, "3345 >5432 .", as one f for each note. A space is a bar line, a point is a bar without a note, and > is a move of the hand. */
export const signsOf = line => [...line.matchAll(/(>?)([1-5RL])/g)].map(([, move, by]) => (/[RL]/.test(by) ? { hand: by } : { finger: +by, move: !!move }));
/** Who does the same with his hands as another one has only that name there, and what is different. */
const complete = (players, row) => (row?.as ? { ...complete(players, players[row.as]), ...row } : row);
/**
 * The row of a player. Who is not in the data gets that of his family: of his group in the library, or else the one with the longest beginning of his number in the classification of instruments (hs). Such a row always says that his instrument can differ.
 * who: his entry from playerOf() in band.js.
 */
export function rowOf({ players, families }, who) {
  const near = () => families[who.group] ?? families[Object.keys(families).filter(k => who.hs?.startsWith(k)).sort((a, b) => b.length - a.length)[0]];
  return complete(players, players[who.id] ?? near()) ?? { kind: null, words: 'We have no pictures of the fingers for this instrument yet. Its book or a teacher shows you where they go.' };
}
const NATURAL = [0, 2, 4, 5, 7, 9, 11];
/** The name of a written note as the data has it, "F#4": from its letter on the page and its number. */
export function named({ note, letter }) { const by = [...letter.slice(1)].reduce((n, sign) => n + (sign === '\u266f' ? 1 : -1), 0); return `${letter[0]}${(by > 0 ? '#' : 'b').repeat(Math.abs(by))}${(note - by - NATURAL['CDEFGAB'.indexOf(letter[0])]) / 12 - 1}`; }
/** What a list of notes has for this one. C sharp and D flat are one place on most instruments, and there the list has one of the two names. */
const found = (list = {}, name) => list[name in list ? name : Object.keys(list).find(n => midi(n) === midi(name))];
/** What the visitor reads, in the order of the piece: [{ note: the number of the written note, letter: as the page prints it, sign }]. part, page: from partOf() and pageOf() in band.js. */
const readsOf = (who, part, page) => page.notes.map(n => ({ note: n.note + part.move - (who.written?.shift ?? 0), letter: page.letters.get(String(n.sign)) ?? '', sign: String(n.sign) }));
/** The name of a part in the lines of the data: "joy tune" or "joy own". */
export const wayOf = (piece, own) => `${piece.replace('band-', '')} ${own ? 'own' : 'tune'}`;
/**
 * What the hands do in one piece: { row, way: from wayOf(), each: [{ sign, letter, f }], one for each note that he reads, notes: each different note one time, from low to high, [{ note, letter, place, f, also, why }], moves: his hand changes its place on the keys, words: what is special for the hand in this part, or '' }.
 * place: "low" or "high" when a letter is there two times. also: other ways, [{ f, when }]. f is null where the data has nothing, and why says the reason when the instrument does not have this note.
 * facts: data/fingers.json. piece: its id. own: he plays his own part and not the tune.
 */
export function handsOf(facts, { who, part, page }, piece, own) {
  const row = rowOf(facts, who), { kind } = row, way = wayOf(piece, own), reads = readsOf(who, part, page); if (!kind) return { row, way, each: [], notes: [], moves: false, words: '' };
  const line = signsOf(row.lines?.[way] ?? ''), fits = line.length === reads.length /* a line for other notes is no help */, hand = row.positions?.[row.in?.[way]] /* some parts lie better with the hand in another place */, of = name => (found(hand?.notes, name) ? hand : row) /* where the ways for this note stand */;
  const each = reads.map((r, i) => { if (!READ[kind]) return { ...r, f: fits ? line[i] : kind === 'drum' ? null : {} }; const name = named(r), v = found(of(name).notes, name); return { ...r, f: v ? readOne(kind, v) : null }; });
  const by = new Map(); if (kind !== 'drum') for (const r of each) by.set(r.note, [...(by.get(r.note) ?? []), r]); const fingers = l => [...new Set(l.map(r => r.f.finger))].sort(), moves = kind === 'piano' && (each.some(r => r.f.move) || [...by.values()].some(l => fingers(l).length > 1)); // then one finger has two keys, or a note has two fingers, and the picture of all keys has no numbers
  const once = l => (moves ? { fingers: fingers(l) } : kind === 'bars' ? { hands: new Set(l.map(r => r.f.hand)) } : l[0].f), list = [...by.values()].sort((a, b) => a[0].note - b[0].note);
  const notes = list.map(l => {
    const [{ note, letter }] = l, name = named(l[0]), same = list.filter(([r]) => r.letter === letter).map(([r]) => r.note), more = found(of(name).other, name) ?? [];
    return { note, letter, place: same.length < 2 ? '' : note === same[0] ? 'low' : 'high', f: once(l), also: more.map(([v, when]) => ({ f: readOne(kind, v), when })), why: found(row.why, name) ?? '' };
  });
  return { row, way, each, notes, moves, words: hand?.words ?? '' };
}

// ---- the words ----
const NTH = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'], COUNT = ['', '', 'two', 'three', 'four'], HAND = { R: 'right hand', L: 'left hand' }, and = (list, last = 'and') => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} ${last} ${list.at(-1)}`);
const FINGER = { [THUMB]: 'thumb', 1: 'the first finger', 2: 'the second finger', 3: 'the third finger', [LITTLE]: 'the little finger', [PALM]: 'the palm' }, key = ({ name }) => `the ${spoken(name)}${name.endsWith('hole') ? '' : ' key'}`;
/** One hand on a tube: "left hand: thumb and the first two fingers". its: what it presses, each with half: true when only half of a hole is closed. */
function oneHand(side, its) {
  const front = [1, 2, 3, LITTLE], hole = n => its.find(p => p.finger === n && !p.name), open = front.findIndex(n => !hole(n)), first = front.slice(0, open < 0 ? front.length : open), half = first.filter(n => hole(n).half), run = first.length > 1 && half.length < 2 ? first : [] /* "the first three fingers" is easier than one after the other */;
  const finger = n => { const keys = and(its.filter(p => p.finger === n && p.name).map(key)), own = !run.includes(n) && hole(n); return own ? `${FINGER[n]}${own.half ? ' half on its hole' : keys && ' on its hole'}${keys && ` and ${keys}`}` : keys && `${FINGER[n]} ${run.includes(n) ? 'also ' : ''}on ${keys}`; };
  return `${side} hand: ${and([finger(THUMB), run.length && `the first ${COUNT[run.length]} fingers${half.length ? ` (the ${NTH[half[0]]} one only half)` : ''}`, ...[...front, PALM].map(finger)].filter(Boolean))}`;
}
const WORDS = {
  tube({ tube }, f) { const its = Object.entries(TUBES[tube].parts).filter(([id]) => f.down.includes(id) || f.half.includes(id)).map(([id, p]) => ({ ...p, half: f.half.includes(id) })); return ['left', 'right'].map(side => [side, its.filter(p => p.hand === side)]).filter(([, l]) => l.length).map(([side, l]) => oneHand(side, l)).join('. ').replace('. right', '. Right') || 'no finger down'; },
  valves: (row, { down }) => (down.length ? `valve${down.length > 1 ? 's' : ''} ${and(down)}` : 'no valve'), slide: (row, { at, valve }) => `${NTH[at]} position${valve ? ' with the thumb on the valve' : ''}${at === 1 ? ', the slide is in' : at === 7 ? ', the slide is far out' : ''}`,
  strings({ strings, frets, short = [] }, { on, at, finger, word }) {
    const s = strings[on], same = strings.map((t, i) => (t === s && i !== short[0] ? i : -1)).filter(i => i >= 0), string = `${on === short[0] ? 'short ' : same.length > 1 ? (on === same[0] ? 'low ' : 'high ') : ''}${s} string`, lies = /^(high|low)$/.test(word);
    return at ? `${lies ? `${word} ` : ''}${NTH[finger]} finger${word && !lies ? `, ${word},` : ''} ${frets ? `in fret ${at} of` : 'on'} the ${string}` : `the open ${string}`;
  },
  harmonica: (row, { hole, blow }) => `hole ${hole}, breathe ${blow ? 'out' : 'in'}`, bars: (row, { hand, hands: [one, other] = [hand] }) => (other ? 'right or left hand' : HAND[one] ?? 'this bar'), piano: ({ hand }, { finger, fingers = [finger] }) => `${HAND[hand]}, ${!fingers[0] ? 'this key' : fingers.join() === '1' ? 'thumb' : `finger ${and(fingers, 'or')}`}`,
};
/** What a card says, and what stands below it after a touch: "G, third finger on the D string". n: one of the notes from handsOf(). It begins with the letter on the card, so that somebody can press it by voice. */
export const say = (row, n) => `${spoken(n.letter)}${n.place && `, the ${n.place} one`}, ${n.f ? WORDS[row.kind](row, n.f) : n.why || 'no picture for this note yet'}`;
/** Another way, for the picture or the sentence below the cards: "valve 3 (quick change)". */
export const sayAlso = (row, { f, when }) => `${WORDS[row.kind](row, f)} (${when})`;
/** The name of a note in a sentence: "G", or "the high G" when the piece has two of them. */
const called = ({ letter, place }) => (place ? `the ${place} ${letter}` : letter);
/** The sentence for instruments that makers build in different ways, and for fingers that teachers choose in different ways: what the page shows is the usual way of this family, or ''. usual.notes: only these notes are not certain. usual.except: but not in these parts. */
export function usualWay({ row: { usual }, way, notes }) {
  if (!usual || usual.except?.includes(way)) return ''; const open = usual.notes?.map(midi), names = open && notes.filter(n => open.includes(n.note)).map(called); if (names && !names.length) return '';
  return `${names ? `${and(names).replace(/^t/, 'T')}: the` : 'The'} usual way for ${usual.family}. ${usual.words}`;
}
/** Where his hand begins on the keys: "Begin with your fifth finger on G." */
export function begins({ each: [first], notes }) { const { finger } = first?.f ?? {}; return finger ? `Begin with your ${finger === 1 ? 'thumb' : `${NTH[finger]} finger`} on ${called(notes.find(n => n.note === first.note))}.` : ''; }
