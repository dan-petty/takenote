// "Play along": who can play the pieces of data/band/, what he reads, and what sounds when. No page and no clock, so that node can test it. The room is scenes/practice/play.js, and stand.js shows the notes.
// Each piece has two files with the same bars. In the first one the 13 players of a beginner band have a part of their own, and in the second one (-tune) each of them has the whole tune in his own octave. So everybody can play the tune, and the band plays the other file.
import { follow, lastOf } from './beat.js';
import { midi } from './music.js';
import { readAs, signOf } from './printed.js';
import { natural } from './score.js';
import { countIn } from './timing.js';
const mod = (a, b) => ((a % b) + b) % b, signs = by => (by < 0 ? '\u266d' : '\u266f').repeat(Math.abs(by)), LETTERS = 'CDEFGAB';

export const BAND = ['flute', 'oboe', 'clarinet', 'alto-saxophone', 'tenor-saxophone', 'trumpet', 'french-horn', 'trombone', 'euphonium', 'tuba', 'glockenspiel', 'snare-drum', 'bass-drum'];
/** The tune for everybody else: so many half steps from the tune of the trumpet, where it is easy for him. A piece can have a number of its own. If it is not a whole octave, the band goes along to his key, as it does for singers. */
const TUNE = {
  piccolo: 24, recorder: 21, 'tin-whistle': { all: 16, 'band-sakura': 23, 'band-hero': 21 }, ocarina: { all: 14, 'band-sakura': 16, 'band-hero': 16 }, 'baroque-flute': 12, 'alto-flute': 12, 'e-flat-clarinet': 12, 'cor-anglais': 0, 'bass-clarinet': -12, bassoon: -12, 'soprano-saxophone': 12, 'baritone-saxophone': -12,
  cornet: 0, flugelhorn: 0, mellophone: 0, 'tenor-horn': 0, 'baritone-horn': -12, 'bass-trombone': -12, sousaphone: -24, xylophone: 24, marimba: 12, vibraphone: 12,
  violin: 4, viola: 4, cello: -8, 'double-bass': -20, ukulele: { all: 2, 'band-sakura': 9, 'band-hero': 4 }, 'classical-guitar': { all: -3, 'band-sakura': -8 }, 'steel-string-guitar': { all: -3, 'band-sakura': -8 }, 'electric-guitar': { all: -3, 'band-sakura': -8 }, 'electric-bass': { all: -27, 'band-sakura': -20 }, mandolin: 4, banjo: { all: -3, 'band-sakura': -1 },
  'grand-piano': { all: 2, 'band-sakura': 4 }, 'upright-piano': { all: 2, 'band-sakura': 4 }, accordion: { all: 2, 'band-sakura': 4 }, melodica: { all: 2, 'band-sakura': 4 }, harmonica: { all: 14, 'band-sakura': 16 },
  soprano: { all: 4, 'band-sakura': 5 }, 'mezzo-soprano': 4, 'boy-soprano': 4, alto: { all: 2, 'band-sakura': 4 }, countertenor: { all: 2, 'band-sakura': 4 }, tenor: { all: -8, 'band-sakura': -7 }, baritone: { all: -10, 'band-sakura': -8 }, bass: { all: -10, 'band-sakura': -8 }, choir: 4,
  humming: { all: 2, 'band-sakura': 4 }, whistling: { all: 14, 'band-sakura': 16, 'band-hero': 16 },
};
/** Who can also play the part of a player of the band, and so many half steps away from him. */
const LIKE = {
  piccolo: ['flute', 12], recorder: ['flute', 12], 'baroque-flute': ['flute', 0], 'alto-flute': ['flute', 0], 'e-flat-clarinet': ['flute', 0], 'soprano-saxophone': ['trumpet', 0], 'cor-anglais': ['trumpet', 0], cornet: ['trumpet', 0], flugelhorn: ['trumpet', 0], mellophone: ['french-horn', 0], 'tenor-horn': ['french-horn', 0], 'baritone-horn': ['euphonium', 0], bassoon: ['trombone', 0], 'bass-clarinet': ['trombone', 0], 'baritone-saxophone': ['trombone', 0], 'bass-trombone': ['trombone', 0], cello: ['trombone', 0],
  sousaphone: ['tuba', 0], 'double-bass': ['tuba', 0], 'electric-bass': ['tuba', 0], violin: ['oboe', 0], viola: ['alto-saxophone', 0], xylophone: ['glockenspiel', -24], marimba: ['clarinet', 0], vibraphone: ['clarinet', 0], 'grand-piano': ['trumpet', 0], 'upright-piano': ['trumpet', 0], choir: ['clarinet', 0], accordion: ['clarinet', 0],
};
/**
 * Who has no instrument with him, and does not know if he is an alto or a tenor. He is no instrument of the library, so he borrows its page and the sound of “Hear it” from one (`like`): notes near the middle C, where most people hum, a man one octave lower. The ear takes each octave.
 * For the room he is a voice: no keys help him. playerOf() gives his entry, and that of everybody else.
 */
export const ALONE = { humming: { name: 'Hum or sing', like: 'alto' }, whistling: { name: 'Whistle', like: 'ocarina' } };
export const playerOf = (lib, id) => { const me = Object.hasOwn(ALONE, id) ? ALONE[id] : null, x = lib.get(me?.like ?? id); return me && x ? { ...x, id, ...me, section: 'voice' } : x; };
export const OTHERS = Object.keys(TUNE), canPlay = id => BAND.includes(id) || OTHERS.includes(id), hasPart = id => BAND.includes(id) || Object.hasOwn(LIKE, id);

/** What an address asks for: "clarinet-band-joy". A word that nobody knows is null. */
const LONG = [...BAND, ...OTHERS].sort((a, b) => b.length - a.length); // "bass-clarinet" before "bass"
export const asked = (arg, pieces) => { const who = LONG.find(id => arg === id || arg.startsWith(`${id}-`)) ?? null, rest = who ? arg.slice(who.length + 1) : arg; return { who, piece: pieces.find(p => p.id === rest)?.id ?? null }; };

/**
 * The part of a player. x: his entry, from playerOf(). own: his part in the band, and not the tune. Returns:
 * file: which file it stands in. voice: the player of the band in whose line it stands. move: so many half steps from there to what he plays. band: so many half steps goes the whole band. to: for readAs().
 */
export function partOf(x, piece, own) {
  const inside = BAND.includes(x.id), all = TUNE[x.id], [voice, move] = inside ? [x.id, 0] : own ? LIKE[x.id] : ['trumpet', all[piece] ?? all.all ?? all], shift = (x.written?.shift ?? 0) - move;
  return { file: own ? piece : `${piece}-tune`, voice, move, band: own || inside ? 0 : mod(move + 6, 12) - 6, to: x.written && { shift, steps: Math.round(shift * 7 / 12), clef: x.written.clefs[0] } };
}
/** The words for loud and soft. */
export const LOUD = /^(p{1,3}|m[pf]|f{1,3})$/; const words = row => row.bars.flatMap(b => b.els).flatMap(e => e.decoration || []).filter(d => LOUD.test(d));
/** What he reads: { row, notes, letters, first }. score, rows: of the file, from parse() and printed(). notes: his events, in the order of time, and breath: true where he may be late, because a comma or a rest stands before it. letters: the sign of a note -> its name, and nothing for a drum. first: { bar, letter, piano: how a piano calls it, if another letter }. */
export function pageOf(score, rows, part, x) {
  const voice = score.voices.find(v => v.id === part.voice), plain = rows[voice.row], seen = part.to ? readAs(plain, part.to) : plain, row = new Set(words(seen)).size > 1 ? seen : { ...seen, bars: seen.bars.map(b => ({ ...b, els: b.els.map(e => (e.decoration ? { ...e, decoration: e.decoration.filter(d => !LOUD.test(d)) } : e)) })) } /* one word like mf for a whole tune says nothing to a beginner */, commas = new Set(plain.bars.flatMap(b => b.els).filter(e => e.decoration?.includes('breath')).map(e => signOf(e.startChar))), notes = score.events.filter(e => e.voice === voice.index).sort((a, b) => a.start - b.start).map((e, i, l) => ({ ...e, breath: !!i && (commas.has(String(l[i - 1].sign)) || e.start - l[i - 1].start - l[i - 1].dur > SAME) })), by = new Map(notes.map(e => [String(e.sign), e])), letters = new Map();
  const spelled = (note, step) => LETTERS[mod(step, 7)] + signs(note - natural(step)), shift = x.written?.shift ?? 0, play = e => by.get(signOf(e.startChar)).note + part.move; let first = null;
  row.bars.forEach((b, k) => b.els.forEach(e => { if (!e.pitches) return; const step = e.pitches[0].pitch, letter = part.to ? spelled(play(e) - shift, step) : ''; if (letter) letters.set(signOf(e.startChar), letter); first ??= { bar: k + 1, letter, piano: letter && shift % 12 ? spelled(play(e), step + Math.round(shift * 7 / 12)) : '' }; }));
  return { row, notes, letters, first };
}

const SAME = .02, DRUM = /drum/, SOFT = .45, EVEN = .63, OPEN = .1; // seconds within which two notes begin together, how hard the band plays behind the part that one wants to hear, the force of mf, and the seconds after the last note
/**
 * One time line for all: a bar that the MetroGnome counts, and the music. band, score: the file of the band, and the one with the part. notes: from pageOf(). speed: 1 is the tempo of the file. hear: the part sounds too, and nobody counts. bars: [first, last], for who plays only these, and null for all.
 * From breath to breath, which is two bars, a player of the band rests when at least half of his notes are those of the part: else one hears the band, and thinks that it was oneself. Never only for single notes, because then he goes in and out of his own line. He rests too when he does not have a note, in a band that goes to another key. A drum of the same kind stays silent all the time.
 * Returns { events, strokes: the clicks of the count, beats: for the baton, from: when the music begins, until, at: from whole notes to seconds, tones: what the visitor should play, [{ t, d, midi, sign, breath }] }.
 */
export function program({ band, score, notes, part, x, lib, speed = 1, hear = false, bars = null }) {
  const all = follow(band), begin = bars ? all.find(b => b.bar === bars[0]).t : 0, end = bars ? all.findLast(b => b.bar === bars[1]).end : all.at(-1).end, c = countIn(all, begin, end, speed), within = e => e.start > begin - SAME && e.start < end - SAME, cut = hear ? c.lead : 0, at = t => c.at(t) - cut, beats = c.beats.filter(b => !hear || !b.count).map(b => ({ ...b, t: b.t - cut, end: b.end - cut })), drum = DRUM.test(x.id), own = part.file.endsWith('-tune') ? null : part.voice;
  const taken = new Map(); if (!drum) for (const e of notes) taken.set(e.note + part.move, [...(taken.get(e.note + part.move) || []), e.start]); const has = ({ id, note }) => { const r = part.band && lib.get(id)?.range; return !r || (note + part.band >= midi(r.low) && note + part.band <= midi(r.high)); };
  const breath = e => `${e.voice} ${(all[lastOf(all, e.start + SAME)].bar - 1) >> 1}`, by = new Map(); for (const e of band.events) { const k = breath(e), p = by.get(k) ?? { n: 0, same: 0, lacks: false }; by.set(k, p); p.n++; p.same += !!taken.get(e.note + part.band)?.some(t => Math.abs(t - e.start) < SAME); p.lacks ||= !DRUM.test(e.id) && !has(e); } const rests = e => { const p = by.get(breath(e)); return p.lacks || 2 * p.same >= p.n; };
  const others = band.events.filter(e => within(e) && e.id !== own && e.id !== (drum && x.id) && (DRUM.test(e.id) || !rests(e))).map(e => ({ id: e.id, note: DRUM.test(e.id) ? e.note : e.note + part.band, start: at(e.start), dur: e.dur / speed, force: hear ? e.force * SOFT : Math.sqrt(e.force * EVEN) /* half as much between soft and loud: who plays a loud instrument beside a phone must hear the soft places too */, voice: e.voice }));
  const played = notes.filter(within), mine = hear ? played.map(e => ({ id: x.like ?? x.id, note: e.note + part.move, start: at(e.start), dur: e.dur / speed, force: e.force, voice: band.voices.length })) : [];
  return { events: [...others, ...mine].sort((a, b) => a.start - b.start), strokes: beats.filter(b => b.count).map(b => ({ role: 'beat', start: b.t })), beats, from: c.lead - cut, until: at(end) + OPEN, at: w => at(score.at(w)), tones: played.map(e => ({ t: at(e.start), d: e.dur / speed, midi: e.note + part.move, sign: String(e.sign), breath: e.breath })) };
}

/** Which lines stand on the page while line i is played: a list with the number of a line, or null, for each of the `room` places. The page has two halves. While one of them is played, the other one shows already what comes next, so that the eye can go on and nothing moves under it. turned: the half that has just been played may go now. */
export function standing(n, room, i, turned = true) {
  if (n <= room) return Array.from({ length: room }, (_, k) => (k < n ? k : null)); const half = room / 2, c = Math.floor(i / half), next = c + 1 < n / half, other = !c || (turned && next) ? c + 1 : c - 1, halves = c % 2 ? [other, c] : [c, other];
  return halves.flatMap(q => Array.from({ length: half }, (_, k) => (q * half + k < n ? q * half + k : null)));
}
/** The place at second t. marks: [{ t, line }], all notes and rests in the order of time. n: how many lines there are, and `room` of them fit. linger: so many seconds stay the lines that are over. Returns { i: the index of the mark, heard: false before the first one, lines: as standing() gives them }. */
export function placeAt({ marks, n, room, linger }, t) {
  const E = 1e-3, i = Math.max(0, lastOf(marks, t + E)), part = m => Math.floor(m.line / (room / 2)), from = marks.find(m => part(m) === part(marks[i])).t; return { i, heard: t >= marks[0].t - E, lines: standing(n, room, marks[i].line, t - from >= linger - E) };
}
