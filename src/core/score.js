// A score as text (ABC notation, https://abcnotation.com) becomes a list of notes in seconds, and a clock plays them.
// abcjs reads the text: only its parser, one file without a DOM and without drawings. No other imports, so that node can test it.
// jsDelivr makes the file when somebody asks for it, so it has no fixed checksum. The exact version in the address keeps it the same.
import tunebook from 'https://cdn.jsdelivr.net/npm/abcjs@6.7.3/src/api/abc_tunebook.js/+esm';

/** Quarter notes in a minute when the text has no line Q:. */
const PACE = 100;
/** How many times longer a note with a fermata lasts. The sign means "as long as you like". */
const HOLD = 3;
const MOST = 6000; // notes: more is not an excerpt, and the drawing would become slow
const NATURAL = [0, 2, 4, 5, 7, 9, 11], mod = (a, b) => ((a % b) + b) % b;

/** What a letter means on the staff of a drummer, as in printed drum music: the step, with a sharp or without. The numbers are those of General MIDI. */
const DRUM = { 1: [44], 3: [36], 4: [41], 5: [43], 6: [39], 7: [38, 37], 8: [45], 9: [47], 10: [51, 56], 11: [42, 46], 12: [49], 13: [54] };
const STRUCK = { 35: 'bass drum', 36: 'bass drum', 37: 'rim of the snare drum', 38: 'snare drum', 39: 'hand clap', 40: 'snare drum', 41: 'low tom', 42: 'closed hi-hat', 43: 'floor tom', 44: 'hi-hat with the foot', 45: 'tom', 46: 'open hi-hat', 47: 'high tom', 49: 'crash cymbal', 51: 'ride cymbal', 54: 'tambourine', 56: 'cowbell' };
/** The name of a drum by its number. */
export const drumName = note => STRUCK[note] || 'percussion';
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
/** What the lines V: of the text say: Map id -> { name, clef }, in their order. */
function named(abc) {
  const out = new Map(); for (const [, id, rest] of abc.matchAll(/^\[?V:\s*([^\s\]]+)([^\]\n]*)/gm)) { const v = out.get(id) || {}, get = k => new RegExp(`\\b(?:${k})\\s*=\\s*(?:"([^"]*)"|(\\S+))`).exec(rest), n = get('name|nm'), c = get('clef'); if (n) v.name = n[1] ?? n[2]; if (c) v.clef = c[1] ?? c[2]; out.set(id, v); } return out;
}
/**
 * One line for each piece of a voice. The parser puts the first lines of all voices side by side, then the second ones, and gives a line without a partner to the wrong player.
 * A line end becomes a space, so each letter keeps its place in the text.
 */
function joined(abc) {
  if ((abc.match(/^V:/gm) || []).length < 2) return abc; const music = l => l.trim() && !/^([A-Za-z]:|%|\[V:)/.test(l), rows = abc.split('\n');
  return rows.reduce((out, l, i) => out + (i ? (music(l) && music(rows[i - 1]) && !/%|\\\s*$/.test(rows[i - 1]) ? ' ' : '\n') : '') + l, '');
}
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
 * events: [{ voice, id, note, step, start, dur, long, whole, force, text: [from, to] }] in the order of time. note: the MIDI number that sounds, with a part of a semitone for quarter tones. step: its place in the scale, 0 is the middle C. dur: as long as it sounds; long: as long as it is written, and whole the same in whole notes. force: 0 to 1. text: its place in abc.
 * voices: [{ index, id, name, known, hand, clef, drums, low, high, count }] from the top of the score to its end. known: false for a name that is no instrument; then a piano plays it.
 * bars: [{ at, n }]: when each bar begins, and its number in the text.
 * lib: the library of instruments. With it, more names are known, and a note that the instrument does not have gives a warning.
 */
export function parse(abc, { lib, hold = HOLD } = {}) {
  const read = joined(abc), stop = () => ({ events: [], voices: [], bars: [], length: 0, beat: 0, title: '', composer: '', warnings: ['This score is too long, or a number in it is too large.'] });
  // abcjs needs time and memory for each beat, each voice and each repeat. A short text such as M:4/0 or |1-9999 would stop the page, so the text is looked at before abcjs reads it.
  if (/^M:[^%\n]*(?:\d{4}|\/\s*0)|\[M:[^\]\n]*(?:\d{4}|\/\s*0)|^(?![A-Za-z]:|%)[^%"\n]*[|[][\d,-]*\d{3}|\[(?![A-Za-z]:)[^\]|"\n]{200}/m.test(read) || read.length > 40000 || (read.match(/&/g) || []).length > 200 || (read.match(/^V:|\[V:/gm) || []).length > 600) return stop();
  const all_ = tunebook.parseOnly(read), [first] = all_, news = first ? spread(first).flat().filter(el => el.el_type === 'tempo' && el.bpm && el.duration?.length) : []; // a new tempo within the music
  if (first && spread(first).some(v => v.reduce((sum, el) => sum + (el.duration > 0 ? el.duration : 0), 0) > MOST)) return stop(); // a long note, such as z999999999
  // abcjs mixes a new tempo into the lengths of the notes, and only in some voices. So it reads the text again without it, and the clock below counts for all.
  let plain = read; for (const { startChar: a, endChar: b } of news) plain = plain.slice(0, a) + (read[a] === '[' ? ' ' : '%') + ' '.repeat(b - a - 1) + plain.slice(b); const [tune] = news.length ? tunebook.parseOnly(plain) : [first], audio = tune?.setUpAudio({ chordsOff: true }), warnings = [...new Set((first?.warnings || []).map(w => explain(w, abc, read))), ...(all_.length > 1 ? [`This text holds ${all_.length} scores, each with its own line X:. I show the first one.`] : [])], tracks = (audio?.tracks || []).filter(t => t.some(c => c.cmd === 'note'));
  if (!tracks.length) return { events: [], voices: [], bars: [], length: 0, beat: 0, title: '', composer: '', warnings };
  const paced = /^\[?Q:/m.test(abc) || /\[Q:/.test(abc), sec = paced ? 60 / audio.tempo / tune.getBeatLength() : 60 / PACE / .25; if (!paced) warnings.push(`There is no line Q: with a tempo, so a quarter note lasts ${(60 / PACE).toFixed(1)} seconds. Try Q:1/4=80.`);
  if (!(sec > 0 && sec < Infinity)) return { events: [], voices: [], bars: [], length: 0, beat: 0, title: '', composer: '', warnings: ['The line M: or Q: is not complete. Try M:4/4 and Q:1/4=80.', ...warnings] }; // half of a line, such as M:3, gives notes without a length

  // The written notes, voice by voice: a line of the text holds a piece of each voice.
  const written = spread(tune), clefs = []; for (const line of tune.lines) { let i = 0; for (const staff of line.staff || []) for (const _ of staff.voices) clefs[i++] ??= staff.clef?.type; }
  const when = el => [el.currentTrackWholeNotes ?? []].flat(), holds = new Map(); for (const el of written.flat()) if (el.decoration?.includes('fermata')) for (const t of when(el)) holds.set(+t.toFixed(5), el.duration);
  // steps: [from this place in whole notes, the seconds of a whole note]. A tempo begins with the next note or rest of the text.
  const sign = el => el.startChar + /^\s*/.exec(plain.slice(el.startChar, el.endChar))[0].length, all = news.length ? written.flat().filter(el => el.currentTrackWholeNotes !== undefined).sort((a, b) => a.startChar - b.startChar) : [];
  const next = news.flatMap(q => { const el = all.find(el => sign(el) >= q.startChar); return el ? when(el).map(w => [w, 60 / q.bpm / q.duration.reduce((a, b) => a + b)]) : []; });
  const steps = [[0, sec]]; for (const [w, s] of next.sort((a, b) => a[0] - b[0])) { if (w - steps.at(-1)[0] < 1e-4) steps[steps.length - 1][1] = s; else if (Math.abs(steps.at(-1)[1] - s) > 1e-9) steps.push([w, s]); }
  const clock = w => steps.reduce((t, [from, s], i) => t + s * Math.min(Math.max(w - from, 0), (steps[i + 1]?.[0] ?? Infinity) - from), 0), spans = [...holds].slice(0, 400) /* no music has more */, at = w => spans.reduce((t, [s, d]) => t + (hold - 1) * (clock(Math.min(Math.max(w, s), s + d)) - clock(s)), clock(w)); // in a fermata the time stands still for all voices

  const mapped = /^%%percmap/m.test(abc), defs = named(abc), own = [...defs.values()], full = (audio.tracks || []).length === own.length, events = [], voices = tracks.map((t, index) => {
    const k = audio.tracks.indexOf(t), name = (full && own[k].name) || t.find(c => c.cmd === 'text' && c.type === 'name')?.text || (full ? [...defs.keys()][k] : null), notes = t.filter(c => c.cmd === 'note'), clef = clefs[k] || 'treble', els = new Map(); let last = null;
    for (const el of written[k] || []) if (el.pitches) els.set(el.startChar, el);
    const id = (name && instrumentOf(name, lib)) || (notes[0].instrument ? GM[notes[0].instrument] : null), drums = clef === 'perc' || notes[0].instrument === 128;
    for (const c of notes) {
      const el = els.get(c.startChar); let note = c.pitch + (c.cents || 0) / 100; const order = el?.midiPitches?.length === el?.pitches.length ? (el?.midiPitches || []).findIndex(m => m.pitch === c.pitch) : -1;
      const step = order >= 0 && drums ? el.pitches[order].pitch : stepOf(note, (el?.pitches || []).map(p => p.pitch), order); // the letter of the text. A trill has notes that the text does not name
      if (drums && !mapped) { const [plain, sharp] = DRUM[step] || [38]; note = note > natural(step) && sharp ? sharp : plain; }
      const start = at(c.start), long = at(c.start + c.duration) - start, [p, q] = c.startChar >= 0 ? [c.startChar, c.endChar] : last || (n => [n.startChar, n.endChar])(notes.find(n => n.startChar >= 0) || { startChar: 0, endChar: 0 }), own = abc.slice(p, q), a = p + own.length - own.trimStart().length, end = Math.max(a, p + own.trimEnd().length); last = [p, q]; // the extra notes of an ornament have no place of their own
      events.push({ voice: index, id: null, note, step, start, dur: Math.max(.03, long - c.gap * sec), long, whole: c.duration, force: Math.min(1, c.volume / 127), text: [a, end] });
    }
    const all = events.filter(e => e.voice === index).map(e => e.note); return { index, id, name: name || `Voice ${index + 1}`, known: !!id, hand: handOf(name || ''), clef: CLEFS[clef] === undefined ? (/^bass/.test(clef) ? 'bass' : 'treble') : clef, drums, low: Math.min(...all), high: Math.max(...all), count: all.length };
  });
  for (const v of voices) { if (v.id === 'bass' && !voices.some(o => SINGERS.includes(o.id))) v.id = 'double-bass'; if (!v.known) { v.id = v.drums ? 'drum-kit' : 'grand-piano'; if (defs.size) warnings.push(`I know no instrument with the name ${v.name}, so ${v.drums ? 'a drum kit' : 'a piano'} plays it.`); } }
  for (const e of events) e.id = voices[e.voice].id; events.sort((a, b) => a.start - b.start || a.voice - b.voice || a.note - b.note);
  if (events.length > MOST) { warnings.push(`This is a long score. I show its first ${MOST} notes.`); events.length = MOST; }

  // The top of a range depends on the player where lips, breath or a finger make the note, and many double basses have a fifth string. A key that is not there cannot sound.
  if (lib) for (const v of voices) { const x = lib.get(v.id), r = x?.range, to = s => { const m = /^([A-G])([#b]?)(-?\d)$/.exec(s ?? ''); return m ? natural('CDEFGAB'.indexOf(m[1]) + 7 * (+m[3] - 4)) + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) : NaN; }; if (!r || v.drums) continue; const name = n => spell(n, near(n)), a = to(r.low), b = to(r.high), under = v.id === 'double-bass' ? 5 : 0, over = /keyboards|percussion|electronic/.test(x.section) ? 0 : 5; if (v.low < a - under) warnings.push(`${name(v.low)} is too low for this instrument: ${x.name}. Its lowest note is ${name(a)}.`); if (v.high > b + over) warnings.push(`${name(v.high)} is too high for this instrument: ${x.name}. Its highest note is ${name(b)}.`); }
  const { bars, uneven } = measures(written, voices, at, abc, when); warnings.push(...uneven);
  return { events, voices, bars, length: Math.max(...events.map(e => e.start + e.dur)), beat: tune.getBeatLength() * sec, title: tune.metaText?.title || '', composer: tune.metaText?.composer || '', warnings };
}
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
  return { bars: [...bars].sort((a, b) => a[0] - b[0]).map(([w, n]) => ({ at: at(w), n: n + shift })), uneven };
}

// ---- the clock ----
/**
 * Plays events: { id, note, start, dur, force }, times in seconds. The clock of the sound card says what time it is, so that the notes stay exact when the page is slow.
 * A note is handed to the player only shortly before its time, never more than a second ahead: so the music stops at once and does not fill the memory.
 * from: where to begin. speed: 2 is twice as fast. on(event), off(event): the visitor hears the note begin and end now. end(): the last note is over. hears(event): false for a note that is silent and still seen.
 * Returns { stop(), time(), going }. The recordings load first; until then time() stands at the start.
 */
export function perform(events, sound, { from = 0, speed = 1, on, off, end, hears = () => true, ahead = .5, step = 40, patience = 6000 } = {}) {
  const ctx = sound.wake(), list = events.filter(e => e.start + (e.dur || 0) > from + .02).sort((a, b) => a.start - b.start), last = Math.max(from, ...list.map(e => e.start + (e.dur || 0))), playing = new Set(), voices = new Set();
  let t0 = null, sent = 0, begun = 0, timer = null, over = false; const heard = () => ctx.currentTime - (ctx.outputLatency || 0), raw = clock => (t0 === null ? from : from + (clock - t0) * speed), at = clock => Math.max(from, raw(clock)); // wireless headphones are late: the drawing waits for them
  const beat = () => {
    if (over) return; const now = raw(ctx.currentTime), seen = at(heard());
    for (; sent < list.length && list[sent].start < now + Math.min(.95, ahead) * speed; sent++) { const e = list[sent], begins = Math.max(from, e.start), late = Math.max(0, Math.max(now, begins) - e.start), left = (e.dur ?? 0) - late; if (!hears(e) || (late > .05 && left < .08)) continue; const v = sound.play(e.id, e.note, { at: Math.max(0, begins - now) / speed, dur: e.dur == null ? null : left / speed, force: e.force }); voices.add(v); if (v && 'ended' in v) for (const o of voices) if (o.ended) voices.delete(o); }
    for (const e of playing) if (e.start + (e.dur || 0) <= seen) { playing.delete(e); off?.(e); }
    for (; begun < list.length && list[begun].start <= seen; begun++) { const e = list[begun]; if (e.start + (e.dur || 0) > seen || !e.dur) { playing.add(e); on?.(e); } }
    if (seen >= last) { halt(); end?.(); }
  };
  const halt = () => { over = true; clearInterval(timer); for (const e of playing) off?.(e); playing.clear(); };
  const all = Promise.allSettled([...new Set(list.map(e => e.id))].map(id => sound.ready?.(id))), wait = new Promise(r => { all.wait = setTimeout(r, patience); }); // a recording that does not come must not hold up the others
  Promise.race([all, wait]).then(() => { clearTimeout(all.wait); if (over) return; t0 = ctx.currentTime + .08; timer = setInterval(beat, step); beat(); });
  return { stop() { if (over) return; halt(); for (const v of voices) v?.stop?.(); sound.silence?.(); /* a note that was handed over with its length has no end before its time: only this ends a long one at once */ }, time: () => at(heard()), get going() { return !over; }, get waiting() { return !over && t0 === null; } };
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
