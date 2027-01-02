// A score as text (ABC notation, https://abcnotation.com) becomes a list of notes in seconds, and a clock plays them.
// abcjs reads the text: only its parser, one file without a DOM and without drawings. The other imports are plain arithmetic, so that node can test it.
// jsDelivr makes the file when somebody asks for it, so it has no fixed checksum. The exact version in the address keeps it the same.
import { MEAN } from './bends.js';
import { harpFor } from './holes.js';
import tunebook from 'https://cdn.jsdelivr.net/npm/abcjs@6.7.3/src/api/abc_tunebook.js/+esm';

/** Quarter notes in a minute when the text has no line Q:. */
const PACE = 100;
/** How many times longer a note with a fermata lasts. The sign means "as long as you like". A note shorter than the beat waits as long as a beat would, because in a fast piece the hold would else be over at once. */
const HOLD = 3;
/** A sforzando: how much louder than the notes around it. The parser does the same for an accent, but it has nothing for this sign. */
const SFORZANDO = 1.5; const STRONG = /^(sfz|u?marcato)$/; // the parser knows only the accent >, and a march has the sign ^
/** What a player does with the pitch of a note: he comes from below, he bends it down and back, and he lets it fall at its end. How: see src/sound/lines.js. */
const MARKS = Object.keys(MEAN);
/** The volume of the first beat of a bar for each sign, as the parser has it. It gives a tied note only the first of its signs. */
const VOLUME = { pppp: 15, ppp: 30, pp: 45, p: 60, mp: 75, mf: 90, f: 105, ff: 120, fff: 127, ffff: 127 };
/** How much a note is louder at the top of a "cresc." that falls back to where it began: from p to mf. */
const SWELL = 30;
/** A dot over a note: so much of its length sounds. The parser takes a longer silence from it in a fast piece than in a slow one. Dots under a slur (portato) ask for notes that are separate and still nearly whole: there it is PORTATO. */
const DOT = .5, PORTATO = .75;
/** Seconds of each small note in a run that leads to the next beat. */
const QUICK = .06;
/** From dB to a factor for the force. The sound makes its loudness from the force to the power of 1.4, see src/sound. */
const byForce = dB => 10 ** (dB / 28);
const MOST = 8000; // notes: a whole piece for an orchestra has 6600 (the Mountain King), and more would make the drawing slow
const NATURAL = [0, 2, 4, 5, 7, 9, 11], mod = (a, b) => ((a % b) + b) % b;

/** What a letter means on the staff of a drummer, as in printed drum music: the step, with a sharp or without. The numbers are those of General MIDI. */
const DRUM = { 1: [44], 3: [36], 4: [41], 5: [43], 6: [39], 7: [38, 37], 8: [45], 9: [47], 10: [51, 56], 11: [42, 46], 12: [49], 13: [54] };
const STRUCK = { 35: 'bass drum', 36: 'bass drum', 37: 'rim of the snare drum', 38: 'snare drum', 39: 'hand clap', 40: 'snare drum', 41: 'low tom', 42: 'closed hi-hat', 43: 'floor tom', 44: 'hi-hat with the foot', 45: 'tom', 46: 'open hi-hat', 47: 'high tom', 49: 'crash cymbal', 51: 'ride cymbal', 54: 'tambourine', 56: 'cowbell' };
/** Some instruments have other strokes behind these numbers, see `pads` in data/sounds.json and the turntable in src/sound/electric.js. */
const STROKES = { turntable: { 36: 'needle on the record', 38: 'record pushed forward', 40: 'record pulled back', 42: 'transform scratch', 45: 'baby scratch', 46: 'the record stops' }, 'frame-drum': { 60: 'open stroke', 62: 'muted stroke' } };
/** The name of a drum by its number. id: the instrument. */
export const drumName = (note, id) => STROKES[id]?.[note] || STRUCK[note] || 'percussion';
/** The lowest line of the staff in each clef, counted in steps of the scale from the middle C. */
export const CLEFS = { treble: 2, bass: -10, alto: -4, tenor: -6, soprano: 0, perc: 2 };
/** The note of a step of the scale without sharps and flats. Step 0 is the middle C. */
export const natural = step => 60 + 12 * Math.floor(step / 7) + NATURAL[mod(step, 7)];
/** A note with the letter that the score uses: 61 can be a C sharp or a D flat. */
export function spell(note, step) { const by = Math.round(note) - natural(step); return `${'CDEFGAB'[mod(step, 7)]}${by > 0 ? '\u266f'.repeat(by) : '\u266d'.repeat(-by)}${Math.floor(step / 7) + 4}`; }

// ---- which instrument a voice is ----
// The names in the languages of printed scores, their short forms, and what people type.
const ALSO = {
  violin: 'violino, violini, violine, violinen, violon, vn, vl, vln, vni, fiddle, geige', viola: 'viole, bratsche, bratschen, alto viola, va, vla', cello: 'violoncello, violoncelli, violoncelle, violoncell, celli, vc, vlc', 'double-bass': 'contrabass, contrabasso, contrabassi, contrebasse, kontrabass, string bass, upright bass, bassi, cb, kb, db', 'viola-da-gamba': 'gamba, bass viol', lute: 'laute, liuto, luth',
  recorder: 'soprano recorder, descant recorder, blockflote', 'alto-recorder': 'treble recorder, flauto dolce, flute a bec, altblockflote', flute: 'flauto, flauti, flote, floten, fl', piccolo: 'flauto piccolo, piccolo flute, petite flute, kleine flote, picc', oboe: 'oboi, oboen, hautbois, ob', 'cor-anglais': 'english horn, corno inglese, englischhorn, englisch horn', clarinet: 'clarinetto, clarinetti, klarinette, klarinetten, clarinette, cl', 'e-flat-clarinet': 'clarinet in e flat, clarinet in eb, eb clarinet', 'bass-clarinet': 'clarinetto basso, bassklarinette, clarinette basse', bassoon: 'fagotto, fagotti, fagott, basson, bn, bsn, fg', contrabassoon: 'contrafagotto, kontrafagott, contrebasson, double bassoon',
  'soprano-saxophone': 'soprano sax', 'alto-saxophone': 'alto sax', 'tenor-saxophone': 'tenor sax, saxophone, sax', 'baritone-saxophone': 'baritone sax, bari sax',
  'french-horn': 'horn, corno, corni, cor, hn, ventilhorn', 'natural-horn': 'corno da caccia, waldhorn, hunting horn', trumpet: 'tromba, trombe, trompete, trompeten, trompette, tpt', 'natural-trumpet': 'clarino, baroque trumpet', cornet: 'cornet a pistons', cornett: 'cornetto, zink', trombone: 'tromboni, posaune, posaunen, tbn', 'bass-trombone': 'trombone basso, bassposaune', tuba: 'basstuba, bass tuba', ophicleide: 'oficleide, ophikleide',
  'grand-piano': 'piano, pianoforte, klavier, pf, pno', 'upright-piano': 'upright', harpsichord: 'cembalo, clavecin, continuo, basso continuo', 'pipe-organ': 'organ, orgel, organo, orgue', celesta: 'celeste', fortepiano: 'hammerklavier', harp: 'harfe, arpa, harpe', 'classical-guitar': 'guitar, gitarre, chitarra, guitare', 'steel-string-guitar': 'acoustic guitar', 'electric-guitar': 'lead guitar, rhythm guitar, e guitar', 'electric-bass': 'bass guitar, e bass', 'rhodes-piano': 'electric piano, rhodes', 'wurlitzer-piano': 'wurlitzer', 'hammond-organ': 'hammond',
  timpani: 'pauken, timbales d orchestre, kettledrums, kettle drums, timp', 'snare-drum': 'snare, side drum, kleine trommel, caisse claire, tambour', 'bass-drum': 'grosse trommel, grosse caisse, gran cassa', cymbals: 'cymbal, becken, piatti, cymbales', triangle: 'triangel, triangolo', 'drum-kit': 'drums, drum set, drumset, percussion, schlagzeug, batterie', glockenspiel: 'campanelli', 'tubular-bells': 'chimes', 'church-bell': 'bells, glocken, campane, cloches, church bells', xylophone: 'xylophon, silofono', vibraphone: 'vibes, vibraphon', 'tam-tam': 'tamtam',
  minimoog: 'synth, synth bass, synthesizer, moog', 'tb-303': '303, acid bass', 'tr-808': '808, drum machine', 'tr-909': '909', dx7: 'fm synthesizer', soprano: 'sopran', 'mezzo-soprano': 'mezzo', alto: 'altus, contralto', tenor: 'voice, singer, gesang, singstimme, canto', baritone: 'bariton', bass: 'bass voice, basso', choir: 'chor, coro, chorus',
};
/** General MIDI: what a line %%MIDI program asks for, if the name of the voice says nothing. */
const GM = { 0: 'grand-piano', 1: 'grand-piano', 4: 'rhodes-piano', 5: 'dx7', 6: 'harpsichord', 7: 'clavinet', 8: 'celesta', 9: 'glockenspiel', 11: 'vibraphone', 12: 'marimba', 13: 'xylophone', 14: 'tubular-bells', 15: 'hammered-dulcimer', 16: 'hammond-organ', 19: 'pipe-organ', 20: 'harmonium', 21: 'accordion', 22: 'harmonica', 23: 'bandoneon', 24: 'classical-guitar', 25: 'steel-string-guitar', 26: 'electric-guitar', 27: 'electric-guitar', 29: 'electric-guitar', 30: 'electric-guitar', 32: 'double-bass', 33: 'electric-bass', 34: 'electric-bass', 38: 'minimoog', 39: 'tb-303', 40: 'violin', 41: 'viola', 42: 'cello', 43: 'double-bass', 46: 'harp', 47: 'timpani', 48: 'violin', 52: 'choir', 53: 'choir', 56: 'trumpet', 57: 'trombone', 58: 'tuba', 60: 'french-horn', 64: 'soprano-saxophone', 65: 'alto-saxophone', 66: 'tenor-saxophone', 67: 'baritone-saxophone', 68: 'oboe', 69: 'cor-anglais', 70: 'bassoon', 71: 'clarinet', 72: 'piccolo', 73: 'flute', 74: 'recorder', 79: 'ocarina', 80: 'minimoog', 105: 'banjo', 109: 'bagpipe', 114: 'steelpan', 128: 'drum-kit' };
const SINGERS = ['soprano', 'mezzo-soprano', 'alto', 'tenor', 'baritone', 'choir'];
const BY = new Map([...Object.values(GM), 'violone', 'sackbut', 'theorbo', 'regal'].map(id => [id.replace(/-/g, ' '), id])); for (const [id, words] of Object.entries(ALSO)) for (const w of [id.replace(/-/g, ' '), ...words.split(', ')]) BY.set(w, id);
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\u266d/g, ' flat').replace(/\u266f/g, ' sharp').replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
/** The name without its number, its key, its hand and its rank: "Violin I", "2nd Horn in F" and "Piano, right hand" are a violin, a horn and a piano. */
const bare = s => ` ${plain(s).replace(/([a-z])(\d+)$/, '$1 $2')} `.replace(/ (in|en) (low |high )?([a-h]|as|es|do|re|mi|fa|sol|la|si)( ?(flat|sharp|b|basso|alto|bemol))? /g, ' ').replace(/ (right|left|upper|lower|r|l) (hand|h) /g, ' ').replace(/^ (bb|eb|ab|db|c|d|f|g|a) (?=\S)/, ' ').replace(/ (?=\S)(\d(st|nd|rd|th)?|i{1,3}|iv|v|vi|one|two|three|four|five|six|eight|first|second|third|fourth|solo|principal|principale|tutti|right|left|b flat|e flat)(?= )/g, ' ').replace(/ (\d|i{1,3}|iv|v) (?=\s*$)/, ' ').replace(/\s+/g, ' ').trim();
/** The hand of a keyboard player, from the name of the voice: 'right', 'left' or null. */
export const handOf = s => (/\b(right|r h|rh|upper)\b/.test((s = plain(s.replace(/[()]/g, ' ')))) ? 'right' : /\b(left|l h|lh|lower)\b/.test(s) ? 'left' : null);
/** The instrument of a voice by its name, or null. lib: the library of instruments (a Map), which knows all others and their names in other languages. */
export function instrumentOf(name, lib) {
  const all = s => [plain(s), bare(s)].flatMap(t => [t, t.replace(/s$/, ''), t.replace(/es$/, ''), t.replace(/s\b/g, '')]).filter(Boolean), head = name.split(',')[0], tries = [...new Set([...all(name), ...all(head)])];
  for (const s of tries) { if (BY.has(s)) return BY.get(s); const id = s.replace(/ /g, '-'); if (lib?.has(id)) return id; }
  if (lib) for (const x of lib.values()) { const known = [x.name, ...Object.values(x.also || {}).flat()].filter(Boolean).map(plain); if (tries.some(s => known.includes(s))) return x.id; }
  const inside = [...BY.keys()].filter(k => k.length > 3 && tries.some(s => ` ${s} `.includes(` ${k} `))).sort((p, q) => q.length - p.length)[0]; // "Old church organ" is an organ
  return inside ? BY.get(inside) : null;
}

const FLAT = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
/**
 * What the player reads: { key, shift, steps, clef }, or null when the player reads what sounds. shift: half steps from the written note to the one that sounds; steps: the same in steps of the scale.
 * x: the record of the instrument. The name of the voice comes first: a horn in E flat reads other notes than a horn in F.
 */
export function reading(voice, x) {
  const w = x?.written; if (!w || voice.drums) return null; let { key, shift } = w; const m = / (?:in|en) ([a-h])(?: (flat|sharp))?\b/.exec(` ${plain(voice.name)} `);
  if (m && !/^(violin|viola|cello)$/.test(x.id)) { const pc = mod(FLAT[m[1] === 'h' ? 'b' : m[1]] + (m[2] === 'flat' ? -1 : m[2] ? 1 : 0), 12); key = `${m[1].toUpperCase()}${m[2] === 'flat' ? 'b' : m[2] ? '#' : ''}`; shift = /horn/.test(x.id) ? -mod(-pc, 12) || -12 : pc > 6 ? pc - 12 : pc; if (/horn/.test(x.id) && pc === 10) shift = -14; } // a horn sounds below what it reads, in C a whole octave. A trumpet or a clarinet goes the short way
  const clef = w.clefs?.includes(voice.clef) || !w.clefs || voice.hand ? voice.clef : w.clefs[0]; return shift || clef !== voice.clef ? { key, shift, steps: Math.round(shift * 7 / 12), clef } : null;
}
const WAY = { 1: 'a half step', 2: 'a whole step', 3: 'a step and a half', 4: 'two steps', 5: 'a fourth', 7: 'a fifth', 8: 'a small sixth', 9: 'a sixth', 10: 'a seventh', 11: 'a large seventh', 12: 'an octave', 13: 'an octave and a half step', 14: 'an octave and a whole step', 24: 'two octaves', 26: 'two octaves and a whole step' };
/** The distance between two notes in words, without its direction. */
export const wayName = shift => WAY[Math.abs(shift)] || `${Math.abs(shift)} half steps`;

// ---- the text ----
/** What the lines V: of the text say: Map id -> { name, clef, loud, turns }, in their order. loud=-3: this voice plays 3 dB softer than its signs say, so that one hears the tune. loud="0 140:-3 164:0": that changes in bars 140 and 164, because the tune goes to another group; turns is then [[140, -3], [164, 0]]. */
function named(abc) {
  const out = new Map(); for (const [, id, rest] of abc.matchAll(/^\[?V:\s*([^\s\]]+)([^\]\n]*)/gm)) { const v = out.get(id) || {}, get = k => new RegExp(`\\b(?:${k})\\s*=\\s*(?:"([^"]*)"|(\\S+))`).exec(rest), n = get('name|nm'), c = get('clef'), [first, ...turns] = (get('loud')?.slice(1).find(Boolean) || '').split(' '), dB = t => Math.min(12, Math.max(-24, parseFloat(t) || 0)), l = dB(first); if (turns.length) v.turns = turns.map(t => t.split(':')).map(([n, t]) => [+n, dB(t)]); if (n) v.name = n[1] ?? n[2]; if (c) v.clef = c[1] ?? c[2]; if (l) v.loud = l; out.set(id, v); } return out;
}
/**
 * One line for each piece of a voice. The parser puts the first lines of all voices side by side, then the second ones, and gives a line without a partner to the wrong player.
 * A line end becomes a space, so each letter keeps its place in the text.
 */
function joined(abc) {
  if ((abc.match(/^V:/gm) || []).length < 2) return abc; const music = l => l.trim() && !/^([A-Za-z]:|%|\[V:)/.test(l), rows = abc.split('\n');
  return rows.reduce((out, l, i) => out + (i ? (music(l) && music(rows[i - 1]) && !/%|\\\s*$/.test(rows[i - 1]) ? ' ' : '\n') : '') + l, '');
}
/** Two of these marks are ours. abcjs gets !mark! in their place, which has as many letters, binds the beams and draws nothing. Then the note gets its own ones back, and engraver.js draws them. */
const OWN = /!(bend|fall)!/g;
const text = html => html.replace(/<[^>]*(?:>|$)/g, '') /* also a tag that was cut off */.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
/** A message of the parser in plain words. read: the text as the parser got it, with the same letters and fewer lines. Its HTML holds the text of the visitor, so only its numbers and its first words are used. */
export function explain(warning, abc, read = abc) {
  const [, line, col, what = ''] = /^Music Line:(\d+):(\d+):\s*([^:]*(?::[^:]*)?)/.exec(warning) || [], rows = read.split('\n'); if (!line) return text(warning).slice(0, 120);
  const place = rows.slice(0, +line - 1).reduce((n, r) => n + r.length + 1, 0) + +col - 1, at = `Line ${abc.slice(0, Math.max(0, place)).split('\n').length}`, sign = read[place] ?? '';
  if (/^Unknown character/.test(what)) return `${at}: the sign ${sign} has no meaning here, so I left it out.`;
  if (/^Unknown decoration/.test(what)) return `${at}: I do not know the mark !${text(what.split(':')[1] || '').trim()}!, so I left it out.`;
  if (/end the chord/.test(what)) return `${at}: a chord that begins with [ needs a ] at its end.`;
  if (/^TypeError/.test(what)) return `${at}: I cannot read this line.`; // the parser itself has failed
  return `${at}: ${text(what).trim().replace(/[.:]?$/, '.')}`;
}
/** The names of lengths, in whole notes. */
const LONG = [[1, 'whole note'], [1 / 2, 'half note'], [1 / 4, 'quarter note'], [1 / 8, 'eighth note'], [1 / 16, 'sixteenth note'], [1 / 32, '32nd note'], [1 / 64, '64th note']];
/** A length in words: "a dotted quarter note". */
export function lengthName(w) {
  for (const [k, dots] of [[1, ''], [1.5, 'dotted '], [1.75, 'double-dotted '], [2 / 3, ' of a triplet']]) { const f = LONG.find(([l]) => Math.abs(l * k - w) < w * .004); if (f) { const s = /^ /.test(dots) ? f[1] + dots : dots + f[1]; return `${/^[aeiou]/.test(s) ? 'an' : 'a'} ${s}`; } }
  const b = +(w * 4).toFixed(2); return `${b} beats of a quarter note`;
}

/**
 * Reads a score. Returns { events, voices, bars, length, beat, title, composer, warnings }. Times are seconds.
 * events: [{ voice, id, sound, note, step, start, dur, long, whole, force, pluck, grow, text: [from, to], sign, slur, marks, accent, harp }] in the order of time. note: the MIDI number that sounds, with a part of a semitone for quarter tones. step: its place in the scale, 0 is the middle C. dur: as long as it sounds; long: as long as it is written, and whole the same in whole notes. force: 0 to 1. grow: for a held note that gets louder or softer, [[seconds after its start, how many times its force]], in a line from point to point. text: its place in abc. slur: true when a slur binds it to the next note. apart: true when it has a dot, so it ends by itself before the next one begins, also in the mouth of a singer. pluck: true when a finger plucks a string that is usually bowed. marks: [{ mark: 'slide', 'bend' or 'fall', at, long }], with the seconds of the written note that has it: a tied note can have one in each of its parts. accent: it has this sign. breath: a comma stands behind it. sound: what it sounds like, when that is not the usual sound of its instrument: a harmonica whose name says that it is amplified. harp: the lowest note of the harmonica that plays it, see holes.js.
 *   sign: the place in the text where the parser saw its written note begin; the printed note has the same number, see sheet.js. ties: [{ at, sign }]: the other written notes of a tied one, and when it comes to each of them. grace: which of the small notes before a note it is, from 1.
 * voices: [{ index, row, id, name, known, hand, clef, drums, low, high, count }] from the top of the score to its end. row: its place among the staves, where a voice without a note counts too. known: false for a name that is no instrument; then a piano plays it.
 * bars: [{ at, n, w }]: when each bar begins, its number in the text, and its place in whole notes.
 * tune, at, clock: for the printed notes, see sheet.js, and for the beats, see beat.js. What abcjs has read, and from a place in whole notes to its seconds, with the holds and without them. unit(w): the note that the tempo counts there, in whole notes.
 * lib: the library of instruments. With it, more names are known, and a note that the instrument does not have gives a warning.
 */
export function parse(abc, { lib, hold = HOLD } = {}) {
  const marked = joined(abc), read = marked.replace(OWN, '!mark!'), stop = () => ({ events: [], voices: [], bars: [], length: 0, beat: 0, title: '', composer: '', warnings: ['This score is too long, or a number in it is too large.'] });
  // abcjs needs time and memory for each beat, each voice and each repeat. A short text such as M:4/0 or |1-9999 would stop the page, so the text is looked at before abcjs reads it.
  if (/^M:[^%\n]*(?:\d{4}|\/\s*0)|\[M:[^\]\n]*(?:\d{4}|\/\s*0)|^(?![A-Za-z]:|%)[^%"\n]*[|[][\d,-]*\d{3}|\[(?![A-Za-z]:)[^\]|"\n]{200}/m.test(read) || read.length > 40000 || (read.match(/&/g) || []).length > 200 || (read.match(/^V:|\[V:/gm) || []).length > 600) return stop();
  const all_ = tunebook.parseOnly(read), [first] = all_, news = first ? spread(first).flat().filter(el => el.el_type === 'tempo' && el.bpm && el.duration?.length) : []; // a new tempo within the music
  if (first && spread(first).some(v => v.reduce((sum, el) => sum + (el.duration > 0 ? el.duration : 0), 0) > MOST)) return stop(); // a long note, such as z999999999
  // abcjs mixes a new tempo into the lengths of the notes, and only in some voices. So it reads the text again without it, and the clock below counts for all.
  let plain = read; for (const { startChar: a, endChar: b } of news) plain = plain.slice(0, a) + (read[a] === '[' ? ' ' : '%') + ' '.repeat(b - a - 1) + plain.slice(b); const [tune] = news.length ? tunebook.parseOnly(plain) : [first]; if (tune) { bind(tune); for (const el of spread(tune).flat()) if (el.decoration?.includes('mark')) el.decoration = [...el.decoration.filter(d => d !== 'mark'), ...[...marked.slice(el.startChar, el.endChar).matchAll(OWN)].map(m => m[1])]; } const audio = tune?.setUpAudio({ chordsOff: true }), warnings = [...new Set((first?.warnings || []).map(w => explain(w, abc, read))), ...(all_.length > 1 ? [`This text holds ${all_.length} scores, each with its own line X:. I show the first one.`] : [])], tracks = (audio?.tracks || []).filter(t => t.some(c => c.cmd === 'note'));
  if (!tracks.length) return { events: [], voices: [], bars: [], length: 0, beat: 0, title: '', composer: '', warnings };
  const paced = /^\[?Q:/m.test(abc) || /\[Q:/.test(abc), sec = paced ? 60 / audio.tempo / tune.getBeatLength() : 60 / PACE / .25; if (!paced) warnings.push(`There is no line Q: with a tempo, so a quarter note lasts ${(60 / PACE).toFixed(1)} seconds. Try Q:1/4=80.`);
  if (!(sec > 0 && sec < Infinity)) return { events: [], voices: [], bars: [], length: 0, beat: 0, title: '', composer: '', warnings: ['The line M: or Q: is not complete. Try M:4/4 and Q:1/4=80.', ...warnings] }; // half of a line, such as M:3, gives notes without a length

  // The written notes, voice by voice: a line of the text holds a piece of each voice.
  const written = spread(tune), clefs = []; for (const line of tune.lines) { let i = 0; for (const staff of line.staff || []) for (const _ of staff.voices) clefs[i++] ??= staff.clef?.type; }
  const when = el => [el.currentTrackWholeNotes ?? []].flat(), holds = new Map(); for (const el of written.flat()) if (el.duration > 0 && el.decoration?.includes('fermata')) for (const t of when(el).map(t => +t.toFixed(5))) holds.set(t, [el.duration, !!el.pitches || !!holds.get(t)?.[1]]); // [how long it is written, whether it sounds]
  // steps: [from this place in whole notes, the seconds of a whole note, the note that the tempo counts]. A tempo begins with the next note or rest of the text.
  const sign = el => el.startChar + /^\s*/.exec(plain.slice(el.startChar, el.endChar))[0].length, all = news.length ? written.flat().filter(el => el.currentTrackWholeNotes !== undefined).sort((a, b) => a.startChar - b.startChar) : [];
  const whole = q => q.duration.reduce((a, b) => a + b), next = news.flatMap(q => { const el = all.find(el => sign(el) >= q.startChar); return el ? when(el).map(w => [w, 60 / q.bpm / whole(q), whole(q)]) : []; });
  const steps = [[0, sec, tune.metaText?.tempo?.duration ? whole(tune.metaText.tempo) : .25]]; for (const [w, s, p] of next.sort((a, b) => a[0] - b[0])) { if (w - steps.at(-1)[0] < 1e-4) steps[steps.length - 1].splice(1, 2, s, p); else if (Math.abs(steps.at(-1)[1] - s) > 1e-9) steps.push([w, s, p]); }
  const clock = w => steps.reduce((t, [from, s], i) => t + s * Math.min(Math.max(w - from, 0), (steps[i + 1]?.[0] ?? Infinity) - from), 0);
  const spans = [...holds].slice(0, 400) /* no music has more */.map(([s, [d, sounds]]) => [clock(s), clock(s + d) - clock(s), (hold - 1) * (clock(s + Math.max(d, sounds ? steps.findLast(([w]) => w < s + 1e-4)[2] : 0)) - clock(s))]), at = w => { const c = clock(w); return spans.reduce((t, [from, long, more]) => t + more * Math.min(1, Math.max(0, (c - from) / long)), c); }; // in a fermata the time stands still for all voices

  /** Where an element stands in the text, without the spaces around it. */
  const place = el => { const own = abc.slice(el.startChar, el.endChar), a = el.startChar + own.length - own.trimStart().length; return [a, Math.max(a, el.startChar + own.trimEnd().length)]; };
  const mapped = /^%%percmap/m.test(abc), defs = named(abc), own = [...defs.values()], full = (audio.tracks || []).length === own.length, events = [], voices = tracks.map((t, index) => {
    const k = audio.tracks.indexOf(t), name = (full && own[k].name) || t.find(c => c.cmd === 'text' && c.type === 'name')?.text || (full ? [...defs.keys()][k] : null), notes = t.filter(c => c.cmd === 'note'), clef = clefs[k] || 'treble', by = byForce((full && !own[k].turns && own[k].loud) || 0) /* one that changes comes below, when the bars are known */, swell = swells(written[k] || [], when), led = hairpins(written[k] || []), accent = accents(written[k] || [], when, tune.getMeterFraction()?.den || 4), signs = (written[k] || []).filter(el => el.pitches).flatMap(el => when(el).map(w => ({ w, el }))).sort((a, b) => a.w - b.w) /* the notes as they are written, in their time */; let s = 0, grace = 0; const plucked = pizzicato(written[k] || []), carried = portato(written[k] || []);
    const id = (name && instrumentOf(name, lib)) || (notes[0].instrument ? GM[notes[0].instrument] : null), drums = clef === 'perc' || notes[0].instrument === 128;
    for (const c of notes) {
      while (signs[s + 1]?.w <= c.start + 1e-4) s++; while (s && signs[s].w > c.start + 1e-4) s--; const el = signs[s]?.el; // also for the notes of an ornament, which the parser writes out without their place in the text
      grace = c.style === 'grace' ? grace + 1 : 0; let note = c.pitch + (c.cents || 0) / 100; const small = el?.gracenotes?.[grace - 1], order = small ? 0 : el?.midiPitches?.length === el?.pitches.length ? (el?.midiPitches || []).findIndex(m => m.pitch === c.pitch) : -1;
      const step = order >= 0 && drums ? el.pitches[order].pitch : stepOf(note, (small ? [small] : el?.pitches || []).map(p => p.pitch), order); // the letter of the text. A trill has notes that the text does not name
      if (drums && !mapped) { const [plain, sharp] = DRUM[step] || [38]; note = note > natural(step) && sharp ? sharp : plain; }
      const run = runs(el), late = !run ? 0 : grace ? run * c.duration : c.start - signs[s].w /* the parser puts small notes on the beat, and the main note after them */, quick = grace && late ? Math.min(QUICK, at(c.start + c.duration) - at(c.start)) : 0, start = late ? Math.max(0, at(signs[s].w) - (run - grace + 1) * quick) : at(c.start), lasts = c.duration + (grace ? 0 : late), long = quick || at(c.start + c.duration) - start, force = Math.min(1, Math.min(1, (c.volume + swell(c.start)) / 127 * (!grace && el?.decoration?.some(d => STRONG.test(d)) && !el.decoration.includes('accent') ? SFORZANDO : 1)) * by), ties = [], parts = c.style || !el ? [] : [{ at: 0, el }], grow = [[0, 1]], as = volume => Math.min(1, (volume - accent(c.start)) / 127 * by) / force; let tied = c.style ? null : el?.pitches.find(p => p.startTie && mod(p.pitch - step, 7) === 0), last = null; // as(): the gain that brings this note to a volume
      for (let i = s + 1; tied?.startTie && signs[i]; i++) { const { w, el } = signs[i], from = tied.pitch; tied = el.pitches.find(p => p.endTie && p.pitch === from); if (!tied) break; const t = at(w) - start, sign = el.decoration?.some(d => VOLUME[d]); last = led.get(el); ties.push({ at: at(w), sign: el.startChar }); parts.push({ at: t, el }); if (last.led) grow.push([t, as(last.now + (sign ? 0 : swell(w)))]); else if (sign) grow.push([t - .001 /* still before it */, grow.at(-1)[1]], [t + .08, as(last.now)]); else if (last.next !== null) grow.push([t, grow.at(-1)[1]]); }
      if (last && last.next !== null) grow.push([long, as(last.next + swell(c.start + c.duration))]); // the hairpin goes on, and so does the next note
      const marks = parts.flatMap(({ at, el }, i) => MARKS.filter(m => el.decoration?.includes(m)).map(mark => ({ mark, at, long: (parts[i + 1]?.at ?? long) - at })));
      const dot = !c.gap ? 0 : carried.has(el) ? PORTATO : c.gap > 0 ? DOT : 0;
      events.push({ voice: index, id: null, note, step, start, dur: Math.max(.03, dot ? dot * long : long - c.gap * sec), long, whole: lasts, force, ...(plucked.has(el) && { pluck: true }), ...(grow.length > 1 && { grow }), text: el ? place(el) : [0, 0], sign: el?.startChar, ...(grace && { grace }), ...(ties.length && { ties }), ...(c.gap < 0 && !dot && { slur: true }), ...(dot && { apart: true }), ...(marks.length && { marks }), ...(parts.at(-1)?.el.decoration?.includes('breath') && { breath: true }), ...(parts.some(({ el }) => el.decoration?.includes('accent')) && { accent: true }) }); // abcjs lets a note under a slur last a moment longer than its place
    }
    const all = events.filter(e => e.voice === index).map(e => e.note); return { index, row: k, id, name: name || `Voice ${index + 1}`, known: !!id, hand: handOf(name || ''), clef: CLEFS[clef] === undefined ? (/^bass/.test(clef) ? 'bass' : 'treble') : clef, drums, low: Math.min(...all), high: Math.max(...all), count: all.length };
  });
  for (const v of voices) { if (v.id === 'bass' && !voices.some(o => SINGERS.includes(o.id))) v.id = 'double-bass'; if (!v.known) { v.id = v.drums ? 'drum-kit' : 'grand-piano'; if (defs.size) warnings.push(`I know no instrument with the name ${v.name}, so ${v.drums ? 'a drum kit' : 'a piano'} plays it.`); } else if (lib?.get(v.id)?.tones) { warnings.push(`A staff cannot show the scale of this instrument: ${lib.get(v.id).name}. So a piano plays its notes.`); Object.assign(v, { id: 'grand-piano', known: false }); } }
  { const { root, acc } = tune.getKeySignature(), low = harpFor(natural(Math.max(0, 'CDEFGAB'.indexOf(root))) % 12 + ({ '#': 1, b: -1 }[acc] ?? 0)); for (const v of voices) if (v.id === 'harmonica' && /amplified/i.test(v.name)) Object.assign(v, { sound: 'blues-harmonica', harp: low }); }
  for (const e of events) { const { id, sound, harp } = voices[e.voice]; Object.assign(e, { id, ...(sound && { sound, harp }) }); } events.sort((a, b) => a.start - b.start || a.voice - b.voice || a.note - b.note);
  if (events.length > MOST) { warnings.push(`This is a long score. I show its first ${MOST} notes.`); events.length = MOST; }

  // A natural horn or trumpet has the notes of its tube, so another key moves its whole range. The top of a range depends on the player where lips, breath or a finger make the note, and many double basses have a fifth string. A key that is not there cannot sound.
  if (lib) for (const v of voices) { const x = lib.get(v.id), r = x?.range, to = s => { const m = /^([A-G])([#b]?)(-?\d)$/.exec(s ?? ''); return m ? natural('CDEFGAB'.indexOf(m[1]) + 7 * (+m[3] - 4)) + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) : NaN; }; if (!r || v.drums) continue; const name = n => spell(n, near(n)), move = /^natural-/.test(v.id) ? (reading(v, x)?.shift || 0) - x.written.shift : 0, a = to(r.low) + move, b = to(r.high) + move, under = v.id === 'double-bass' ? 5 : 0, over = /keyboards|percussion|electronic/.test(x.section) ? 0 : 5; if (v.low < a - under) warnings.push(`${name(v.low)} is too low for this instrument: ${x.name}. Its lowest note is ${name(a)}.`); if (v.high > b + over) warnings.push(`${name(v.high)} is too high for this instrument: ${x.name}. Its highest note is ${name(b)}.`); }
  const { bars, uneven } = measures(written, voices, at, abc, when); warnings.push(...uneven);
  for (const e of events) { const { loud = 0, turns } = (audio.tracks.length === own.length && own[voices[e.voice].row]) || {}, there = t => turns.findLast(([n]) => n <= bars.findLast(b => b.at < t + 1e-4)?.n)?.[1] ?? loud; if (!turns) continue; const { force } = e, at = (t, g) => Math.min(1, force * g * byForce(there(e.start + t))); e.force = at(0, 1); if (e.grow) e.grow = e.grow.map(([t, g]) => [t, at(t, g) / e.force]); }
  return { events, voices, bars, length: Math.max(...events.map(e => e.start + e.dur)), beat: tune.getBeatLength() * sec, title: tune.metaText?.title || '', composer: tune.metaText?.composer || '', warnings, tune, at, clock, unit: w => steps.findLast(([from]) => from <= w + 1e-4)[2] };
}
/**
 * p, then "cresc.", and at once p again, as Beethoven likes it. The parser goes from the sign before a hairpin to the sign after it, so there it would stay at p.
 * Returns a function: a place in whole notes -> what to add to the volume of a note.
 */
function swells(els, when) {
  const list = []; let now = VOLUME.f, open = null, last = null; els.forEach((el, i) => {
    if (el.pitches) last = el; const d = el.decoration || [], sign = d.find(q => VOLUME[q]), way = d.includes('crescendo(') ? 1 : d.includes('diminuendo(') ? -1 : 0; if (sign) now = VOLUME[sign]; if (way) { open = { way, now, el, i }; return; }
    if (!open || !d.some(q => /(crescendo|diminuendo)\)$/.test(q))) return; const past = open.i + els.slice(open.i + 1, i + 1).filter(q => q.el_type === 'note').length + 1, to = VOLUME[els.slice(past, past + 3).flatMap(q => q.decoration || []).find(q => VOLUME[q])]; // where the parser looks for the sign after it
    if ((to - open.now) * open.way <= 0) { const ends = when(last ?? el); /* a sign after the last note of a bar stands at the bar line */ when(open.el).forEach((from, j) => list.push([from, ends[j], open.way * SWELL + open.now - to])); } open = null;
  });
  return w => list.reduce((sum, [a, b, more]) => sum + (w > a - 1e-4 && w < b + 1e-4 && b > a ? more * (w - a) / (b - a) : 0), 0);
}
/**
 * How a hairpin leads from note to note, as the parser has it: by the same step with each written note or rest. It tells a held note only the volume of its beginning.
 * Returns a Map: a written note -> { now, led, next }. now: the volume of a first beat there. led: a hairpin leads to it. next: the volume at the end of this note, when the hairpin goes on, or null.
 */
function hairpins(els) {
  let now = VOLUME.f, by = 0, left = 0, sum = 0; const out = new Map(), nth = els.map(el => (sum += el.el_type === 'note')), ends = [0, 0], shut = (k, i) => { let e = ends[k]; if (e <= i) for (e = i + 1; e < els.length && !els[e].decoration?.includes(['diminuendo)', 'crescendo)'][k]); e++); return (ends[k] = e); }; // counted once, because a visitor can write a hairpin at each of 6000 notes
  els.forEach((el, i) => {
    const led = left > 0 && el.el_type === 'note', d = el.decoration || [], sign = d.find(q => VOLUME[q]), way = d.includes('crescendo(') ? 1 : d.includes('diminuendo(') ? -1 : 0; if (led) { now += by; left--; } if (sign) { now = VOLUME[sign]; left = 0; }
    if (way) { const n = nth[Math.min(shut(+(way > 0), i), els.length - 1)] - nth[i]; left = n || 1 /* it ends at the bar line of its only note: then it leads to the sign after that */; const to = VOLUME[els.slice(i + left + 1, i + left + 4).flatMap(q => (q.el_type === 'note' && q.decoration) || []).find(q => VOLUME[q])] ?? Math.min(127, Math.max(15, now + 50 * way)); by = n && Math.floor((to - now) / n); }
    if (el.pitches) out.set(el, { now, led, next: left ? now + by : null });
  }); return out;
}
/** How much softer than the first note of a bar the parser makes a note: on a beat by 10, and between two beats by 25. A held note that goes on after a new sign keeps this, so the same sign once more changes nothing. */
function accents(els, when, den) {
  const downs = []; let first = true; for (const el of els) { if (el.el_type === 'bar') first = true; else if (first && el.currentTrackWholeNotes !== undefined) { downs.push(...when(el)); first = false; } } downs.sort((a, b) => a - b);
  return w => { const p = (w - (downs.findLast(d => d < w + 1e-4) ?? 0)) * den; return p < 1e-3 ? 0 : Math.abs(p - Math.round(p)) < 1e-3 ? 10 : 25; };
}
/**
 * Corrects two things in what the parser has read. It looks for the end of a tie in a chord by its place in the chord, so [Bg-]2 g2 became two notes; here the note itself counts.
 * And it forgets the sign of a tied note for the rest of the bar: in =a4- | =a2 a2 the last note is an A too, and not an A flat, whatever the key says.
 */
function bind(tune) {
  for (const els of spread(tune)) {
    let open = new Set(), signs = new Map(); for (const el of els) {
      if (el.el_type === 'bar') signs = new Map(); if (el.el_type !== 'note') continue; const next = new Set();
      for (const p of el.pitches || []) { if (open.size) { if (open.has(p.pitch)) p.endTie = true; else delete p.endTie; } if (p.accidental) { if (p.endTie) signs.set(p.pitch, p.accidental); else signs.delete(p.pitch); } else if (signs.has(p.pitch) && !p.endTie) p.accidental = signs.get(p.pitch); if (p.startTie) next.add(p.pitch); }
      open = next;
    }
  }
}
/** How many small notes lead to a note in a run, step by step, as in {^ga^a}b, or 0. Three or more are a run: they come before the beat, and the note comes on it. One or two small notes and a broken chord begin on the beat. */
const runs = el => { const l = el?.gracenotes ?? []; return l.length > 2 && l.every((g, i) => !i || Math.abs(g.pitch - l[i - 1].pitch) < 2) ? l.length : 0; };
/** The written notes with a dot under a slur, as in (.d .e .f): nobody binds them, but they are longer than with a dot alone. Where only the last note under a slur has a dot, as in (d .e), this note is a short one. */
function portato(els) { const out = new Set(); let under = 0, dotted = false; for (const el of els) { if (!el.pitches) continue; const before = under, dot = !!el.decoration?.includes('staccato'); for (const p of [el /* a slur over chords stands here */, ...el.pitches]) under += (p.startSlur?.length ?? 0) - (p.endSlur?.length ?? 0); if (dot && (under > 0 || (before > 0 && dotted))) out.add(el); dotted = dot; } return out; }
/** The written notes that somebody plucks: from the word "pizz." over a note of bowed strings to the word "arco". */
function pizzicato(els) { const out = new Set(); let on = false; for (const el of els) { for (const { name } of el.chord || []) on = /^pizz/i.test(name) || (on && !/^arco/i.test(name)); if (on && el.pitches) out.add(el); } return out; }
/** What each voice has, from the first line to the last. */
function spread(tune) { const out = []; for (const line of tune.lines) { let i = 0; for (const staff of line.staff || []) for (const v of staff.voices) (out[i++] ??= []).push(...v); } return out; }
/** The usual step of a note: a sharp for F, C and G, a flat for B and E. */
function near(note) { const n = Math.round(note), k = mod(n, 12); return 7 * (Math.floor(n / 12) - 5) + [0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6][k]; }
/** The step of a note that sounds. steps: those of the letters in the text, k: the letter that belongs to this note, or -1 for a note of an ornament: that one is a neighbor of a letter. */
function stepOf(note, steps, k) {
  const off = s => Math.abs(natural(s) - note), best = (list, most) => list.filter(s => off(s) <= most).sort((a, b) => off(a) - off(b))[0];
  if (k >= 0) { const s = steps[k] + 7 * Math.round((note - natural(steps[k])) / 12); /* a clef with an 8 sounds in another octave */ return off(s) <= 2.5 ? s : near(note); }
  return best(steps.filter(s => natural(s) === note), 0) ?? best(steps.flatMap(s => [s + 1, s - 1]), 1) ?? best(steps, 1) ?? near(note);
}
/** The bars, and those that have too many or too few notes, in words. */
function measures(written, voices, at, abc, when) {
  const bars = new Map(), uneven = [], count = w => +(w * 4).toFixed(3), base = +(/^%%setbarnb\s+(\d+)/m.exec(abc)?.[1] ?? 1) - 1, top = /^M:\s*(C\|?|\d+\/\d+)/m.exec(abc)?.[1], usual = !top ? null : /^C/.test(top) ? 1 : top.split('/').reduce((a, b) => a / b); let shift = base;
  written.forEach((els, k) => {
    let n = 1, first = true, open = null, meter = null, many = false; const list = [], put = el => { for (const t of when(el)) if (!bars.has(+t.toFixed(4))) bars.set(+t.toFixed(4), n); };
    for (const el of els) {
      if (el.el_type === 'bar') { if (!first) n++; open = null; first = false; if (/repeat/.test(el.type) || el.startEnding || el.startRepeat) many = true; }
      else if (el.el_type === 'meter' || el.type === 'specified') meter = el.value?.[0] || null;
      else if (el.currentTrackWholeNotes !== undefined && !open) { open = el; first = false; put(el); list.push({ n, t: when(el)[0], el, meter }); }
    }
    if (many || !voices[k] || uneven.length > 2) return; // with a repeat a bar can come in two halves
    if (!/^%%setbarnb/m.test(abc) && usual && list.length > 1 && list[1].t - list[0].t < usual - .002) shift = base - 1; // an upbeat is bar 0
    list.slice(0, -1).forEach((b, i) => { const m = b.meter ? b.meter.num / b.meter.den : usual, has = list[i + 1].t - b.t; if (!m || uneven.length > 2 || Math.abs(has - m) < .002 || (i === 0 && has < m)) return; const line = abc.slice(0, b.el.startChar).split('\n').length; uneven.push(`Line ${line}: bar ${b.n + shift} of ${voices[k].name} has ${count(has)} quarter note${Math.abs(has - .25) < .002 ? '' : 's'}, and ${count(m)} fit into it.`); });
  });
  return { bars: [...bars].sort((a, b) => a[0] - b[0]).map(([w, n]) => ({ at: at(w), n: n + shift, w })), uneven };
}

// ---- the text in an address ----
// `pako:` and then the packed text. It sits behind the # of the address, and a browser does not send that part to the server.
const MARK = 'pako:'; export const LETTERS = 60000; /* more is no excerpt */
const through = (bytes, by) => new Blob([bytes]).stream().pipeThrough(by);
export const packed = arg => arg.startsWith(MARK);
export async function pack(abc) {
  const b = new Uint8Array(await new Response(through(abc, new CompressionStream('deflate'))).arrayBuffer());
  let s = ''; for (const x of b) s += String.fromCharCode(x); return MARK + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
/** Throws when the code is damaged or its text is too long. */
export async function unpack(arg) {
  const s = atob(arg.slice(MARK.length).replace(/-/g, '+').replace(/_/g, '/')), read = through(Uint8Array.from(s, c => c.charCodeAt(0)), new DecompressionStream('deflate')).getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await read.read(); if (done) break; n += value.length; if (n > LETTERS * 4) { read.cancel().catch(() => {}); throw new Error('too long'); } parts.push(value); } // a small code can hold a huge text: stop in time
  const abc = new TextDecoder('utf-8', { fatal: true }).decode(await new Blob(parts).arrayBuffer()); if (abc.length > LETTERS) throw new Error('too long'); return abc;
}
