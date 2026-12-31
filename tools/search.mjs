// Writes data/search.json: the names that the search box finds, with their addresses: node tools/search.mjs   (a test fails when the file is old)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { AGES } from '../src/core/ages.js'; import { SECTIONS } from '../src/core/library.js'; import { FAMILIES } from '../src/core/ranges.js'; import { guide, verb } from '../src/core/play.js'; import { plain } from '../src/core/search.js'; import { ensembles, json, lib, models, names, others, pieces, read, root, there, tours } from './data.mjs';
/** Short names that people type and that no data file has. */
export const ALSO = {
  'field:violin': ['Geige'], 'field:alto': ['Alto'], 'field:double-bass': ['Bassgeige', 'Double base'], 'field:grand-piano': ['Piano', 'Pianoforte', 'Klavier', 'Fl\u00fcgel'], 'field:pipe-organ': ['Organ', 'Church organ', 'Orgel'], 'field:drum-kit': ['Drums', 'Drum set'], 'field:alto-saxophone': ['Saxophone', 'Sax'], 'field:french-horn': ['Horn'], 'field:classical-guitar': ['Guitar', 'Guitarra'], 'field:flute': ['Flauta'], 'field:harmonica': ['Mouth organ', 'Blues harp'], 'field:church-bell': ['Bell', 'Glocke', 'Campana', 'Cloche'], 'field:soprano': ['Singer', 'Voice of a woman'], 'field:tenor': ['Singer', 'Voice of a man'], 'field:minimoog': ['Synthesizer', 'Synth'],
  'field:tr-909': ['909'], 'field:tb-303': ['303', 'Acid bass'], 'field:turntable': ['Record player', 'DJ'], 'field:auto-tune': ['Autotune'], 'stage:bronx-1973': ['Hip hop'], 'stage:new-york-1982': ['Hip hop', 'Rap'],
};
/** The families of the scene Range, by the words for all of their instruments. */
const FAMILY = { voice: ['Voices', 'Singers'], electronic: ['Electric instruments', 'Electronic instruments'], brass: ['Brass', 'Brass instruments'], percussion: ['Percussion', 'Percussion instruments'], keyboards: ['Keyboards', 'Keyboard instruments'], winds: ['Woodwinds', 'Wind instruments', 'Winds'], strings: ['Strings', 'String instruments', 'Stringed instruments'] };
/** The pages of the scene Sound: the name for the search, more words, and the short name. The names of the page itself stand beside its drawings, in src/scenes/sound.js. */
export const TOPICS = {
  string: ['How a string sounds', 'standing wave, harmonics, overtones, pluck, bow', 'String'], 'open-pipe': ['How an open pipe sounds', 'air column, flute, organ pipe, standing wave', 'Open pipe'], 'closed-pipe': ['How a stopped pipe sounds', 'air column, clarinet, organ pipe, odd harmonics', 'Stopped pipe'], cone: ['How a cone sounds', 'conical bore, oboe, saxophone, cylinder', 'Cone'],
  bar: ['How a wooden bar sounds', 'marimba, xylophone, resonator, tuning', 'Bar'], skin: ['How a drum skin sounds', 'membrane, drum head, timpani, modes', 'Drum skin'], reed: ['How a reed sounds', 'clarinet, oboe, breath, mouthpiece', 'Reed'], lips: ['How lips on a tube sound', 'brass, trumpet, horn, natural harmonics, buzz', 'Lips'],
  voice: ['How the voice sounds', 'vowel, formant, singing, throat', 'Voice'], circuit: ['How a circuit sounds', 'synthesizer, oscillator, filter, waveform, sawtooth, square wave', 'Circuit'],
};
/** The addresses of the scene Sound that are there now. */
export const topics = () => (there('src/scenes/sound.js') ? [...read('src/scenes/sound.js').matchAll(/\bTOPICS(?:\.(\w+)|\['([\w-]+)'\])\s*=(?!=)/g)].map(m => m[1] || m[2]) : []);
/** The pages of the scene How to play that are about no instrument. */
const PLAY = { 'warm-up': ['Warm up before you play', 'warm-up, movement, cool down'], exercises: ['Exercises for players', 'posture, strength, stretching, neck, shoulder, back, hand, wrist, breath'], rest: ['Playing time and rest', 'practice, pause, break, pain, injury, signs, children, chair, sitting'], hearing: ['Hearing: how loud is safe', 'decibel, dBA, earplugs, ears, noise, tinnitus'] };
/** The instruments with a guide of their own: one that is played like another one does not need a second line. */
const guides = () => names('data/play').filter(f => f !== 'body.json').flatMap(f => { const file = json(`play/${f.slice(0, -5)}`); return Object.keys(file.items).filter(id => lib.has(id) && !file.items[id].as).map(id => [lib.get(id), guide(id, file)]); });
/** [arg, name, more words, other names, inner names] without the empty ones at the end. */
const row = (arg, name, more = '', also = [], inner = []) => { const r = [arg, name, more, also, inner]; while (r.length > 2 && !r.at(-1).length) r.pop(); return r; };
/** "Ludwig van Beethoven" is also "Beethoven". */
const person = by => (by ? [by, by.split(' ').at(-1)] : []), section = Object.fromEntries(SECTIONS), first = s => s.split(/(?<=[.!?]) /)[0];
/** Names that say something new: "Violine" and "violino" stay, "violin" beside "Violin" goes. */
const fresh = (name, list) => { const seen = new Set([plain(name)]); return list.filter(n => !seen.has(plain(n)) && seen.add(plain(n))); };
export function lists() {
  const known = new Set(topics());
  return [
    { name: 'Instrument', scene: 'field', inner: 'To hear', items: [...lib.values()].map(x => row(x.id, x.name, `${section[x.section]}. ${first(x.what)}`, fresh(x.name, [...others(x), ...(ALSO[`field:${x.id}`] || [])]), [...new Set(x.hear.map(h => `${h.work}, ${h.by}`))])) },
    { name: 'Model', scene: 'workshop', inner: 'Part', part: true, items: models.map(m => row(m.id, m.name, 'take apart, exploded view', [], Object.keys(m.parts))) },
    { name: 'Piece', scene: 'score', items: pieces.map(p => row(p.id, p.name, p.voices.map(v => v.name).join(', '), person(p.by))) },
    { name: 'Ensemble', scene: 'stage', items: ensembles.items.map(e => row(e.id, e.name, [e.kind, e.piece && `${e.piece.work}, ${e.piece.by}`].filter(Boolean).join(', '), fresh(e.name, [e.short, ...(ALSO[`stage:${e.id}`] || [])].filter(Boolean)))) },
    { name: 'Tour', scene: 'tour', items: tours.map(t => row(t.id, t.name, t.what)) },
    { name: 'Sound', scene: 'sound', items: Object.entries(TOPICS).filter(([id]) => known.has(id)).map(([id, [name, more, short]]) => row(id, name, more, [short])) },
    ...(there('data/play/body.json') ? [{ name: 'How to play', scene: 'play', items: [...Object.entries(PLAY).map(([id, [name, more]]) => row(id, name, more)), ...guides().map(([x, g]) => row(x.id, `How to ${verb(x)}: ${x.name}`, ['posture, technique, practice', ...g.technique.map(t => t.name)].join(', ')))] }, { name: 'Exercise', scene: 'play', items: json('play/body').exercises.map(e => row(`exercises.${e.id}`, e.name, `${e.part}, ${e.kind}`)) }] : []),
    { name: 'Period', scene: 'field', items: AGES.map((a, i) => row(`period-${a.era}`, a.name, `${a.years}${i ? AGES[i + 1] ? '' : ', the newest instruments' : ', the oldest instruments'}`)) },
    { name: 'Practice', scene: 'practice', items: [row('metrognome', 'MetroGnome: a metronome that you can see', 'tempo, beat, click, meter, baton, tap the tempo, practice, count', ['Metronome', 'Conductor']), row('conduct', 'Conduct: the players follow your hand', 'conductor, baton, beat, downbeat, upbeat, cue, fermata, hold, dynamics, tempo, rubato, orchestra, game', ['Conducting', 'Dirigent', 'Dirigieren']), row('read', 'Read music: a game that teaches notes', 'sight-reading, note names, staff, clef, rhythm, interval, chord, key signature, learn', ['Sight-reading', 'Note reading', 'Solf\u00e8ge'])] },
    { name: 'Page', scene: 'range', items: [row('', 'Range: the lowest and the highest note', 'compass, pitch, great keyboard, size and pitch'), ...FAMILIES.map(([id, name]) => row(id, `Range: ${name.toLowerCase()}`, 'compass, pitch', FAMILY[id]))] },
  ].filter(k => k.items.length);
}
export const text = kinds => `{"kinds":[\n${kinds.map(({ items, ...k }) => `${JSON.stringify(k).slice(0, -1)},"items":[\n${items.map(i => JSON.stringify(i)).join(',\n')}\n]}`).join(',\n')}\n]}\n`;
if (process.argv[1] === fileURLToPath(import.meta.url)) { const l = lists(), t = text(l); fs.writeFileSync(path.join(root, 'data/search.json'), t); console.log(`${l.map(k => `${k.items.length} ${k.name}`).join(', ')}. ${Math.round(t.length / 1000)} KB`); }
