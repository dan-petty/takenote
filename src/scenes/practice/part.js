// "Practice this part" in the room "Play along": a piece of the Stage and the Score on the instrument of the visitor. Which part he gets and what the page says about it are here. Where a part lies well is in core/voices.js, what sounds is in core/band.js, and the room itself is play.js.
import { BAND, OTHERS } from '../../core/band.js';
import { spoken } from '../../core/choice.js';
import { midi } from '../../core/music.js';
import { button, cite, el } from '../../core/notes.js';
import { wayName } from '../../core/score.js';
import { offered, placesOf, voiceName } from '../../core/voices.js';
import { titled } from './pieces.js';

/** Who has never chosen an instrument gets the one of the part: a violin for violin-2, and a French horn for a natural horn. Or nothing, when nobody in the room is like him. */
export const playerFor = (part = '') => { const all = [...BAND, ...OTHERS], id = part.replace(/-\d+$/, ''), kind = s => s.split('-').at(-1); return all.find(q => q === id) ?? all.find(q => kind(q) === kind(id)); };

const FIRST = 2 /* levels: their pieces stay in the key in which a player begins */, known = new WeakMap(); // score -> who -> what offered() says: a large score takes a phone half a second
/**
 * The part that x gets, or null when no part lies well for him. part: the name of the one that he wants, or ''. place: the number of the place that he wants, from 1, or 0.
 * home: the first note of his first scale, from homeOf() in band.js.
 * Returns { part: see partOfScore(), name: of its voice, tune: it is the voice that the piece is about, all: [[name, text]], all that he can take, places: [[number, text]], where his part lies well, and 0 is the whole piece, place: the number of the one that he gets, lost: the voice that he wanted, when it does not lie well, wide: the part lies well only in places, span: [first bar, last bar], or null for the whole piece, swell: the place where the page shows the pitch only, answers: [[first bar, last bar]], where he can play his own notes }.
 */
export function taken({ x, piece, score, rows, easy, part, place = 0, home = null }) {
  const offers = known.get(score) ?? new Map(), places = placesOf(piece, score); known.set(score, offers); if (!offers.has(x.id)) offers.set(x.id, offered(x, score, rows, { easy, lead: piece.lead, places, tune: !piece.stage, home: !piece.stage && !piece.solo && piece.level <= FIRST ? home : null })); const all = offers.get(x.id), nameOf = o => voiceName(score, o.n); if (!all.length) return null;
  const its = all.find(o => nameOf(o) === part), one = its ?? all[0], k = one.some[place - 1] ? place : one.whole ? 0 : one.some.findIndex(Boolean) + 1;
  const name = nameOf(one), tune = !piece.stage && !piece.solo && name === piece.lead;
  return { part: k ? one.some[k - 1] : one.whole, name, tune, answers: tune && piece.answers ? piece.answers : [], swell: places.find((_, i) => piece.places[i].swell) ?? null, place: k, span: k ? places[k - 1].bars : null, all: all.map(o => { const { name } = score.voices[o.n]; return [nameOf(o), !piece.stage && nameOf(o) === piece.lead ? `The tune (${name[0].toLowerCase()}${name.slice(1)})` : name]; }), places: [...(one.whole ? [[0, piece.whole ?? 'The whole piece']] : []), ...places.flatMap((p, i) => (one.some[i] ? [[i + 1, piece.solo ? p.name : `${p.you?.[name] ?? p.name}, ${barsOf(p.bars).toLowerCase()}`]] : []))], lost: its ? null : score.voices.find((_, i) => voiceName(score, i) === part) ?? null, wide: !one.whole };
}

// ---- the ear ----
/** So many seconds the ear needs of a tone to know its pitch, and of one below C3: see docs/SOUND.md. */
const LONG = .12, DEEP = .15, C3 = 48, SOME = .1 /* of the notes: fewer short ones are not worth a word */;
const judged = tones => tones.filter(n => n.d > (n.midi < C3 ? DEEP : LONG) - 1e-3), within = (spans, t) => spans.some(([a, b]) => t > a - .02 && t < b - .02);
/** The seconds of these bars: [[from, to]]. show: of program(). bars: [[first, last]]. */
export const spansOf = ({ beats }, bars = []) => bars.map(([a, b]) => beats.filter(q => !q.count && q.bar >= a && q.bar <= b)).filter(l => l.length).map(l => [l[0].t, l.at(-1).t + l.at(-1).usual]);
/** The bar of a note that begins at second t. An upbeat belongs to the first bar, and one that is shorter than a beat has no beat of its own. */
export const barAt = ({ beats }, t) => Math.max(1, (beats.findLast(b => !b.count && b.t <= t + .02) ?? beats.find(b => !b.count)).bar);
/** The notes that the page can judge. own: the seconds in which he answers with his own notes. There is nothing to judge: every note is right. */
export const toJudge = ({ tones }, own = []) => judged(tones.filter(n => !within(own, n.t)));
/** Is this second in one of the spans? For a picture of the pitch only, and for the thanks. */
export const inside = spans => t => within(spans, t);
/**
 * The visitor plays the short notes too, and the ear hears them. Without them the picture and the judge would take their pitch for the one of the long note beside them, and a squeak would stand at the wrong note.
 * tones: all notes of the part. l: those that the page can judge. own: see toJudge(), and nothing that sounds there goes to the judge. Returns a function that takes an answer of the ear (see hearing() in sound/hearing.js) and gives what of it belongs to l.
 */
export function sifted(tones, l, own = []) {
  const place = new Map(l.map((n, i) => [n, i])), brief = tones.filter(n => !place.has(n)); if (!brief.length) return a => a;
  const same = (m, n) => Math.abs(((m - n.midi + 6) % 12 + 12) % 12 - 6) < .6, whose = ({ t, midi }) => { const near = tones.filter(n => Math.abs(n.t - t) < 1), named = midi === null ? [] : near.filter(n => same(midi, n)); return (named.length ? named : near).reduce((a, b) => (a && Math.abs(t - a.t) <= Math.abs(t - b.t) ? a : b), null); } /* the nearest one with this name */;
  return a => ({ ...a, events: a.events.filter(e => { const n = whose(e); return !within(own, e.t) && (!n || place.has(n)); }), looks: a.looks.map(k => (within(own, k.t) || brief.some(n => k.t >= n.t && k.t < n.t + n.d) ? { ...k, midi: null } : k)), problems: a.problems.map(p => ({ ...p, note: place.get(tones[p.note]) })).filter(p => p.note !== undefined) });
}
/** When the clicks of the count come, for the ear: it opens after the last one of them. Who plays alone hears softer clicks with the music too, and they do not belong to the count. */
export const counted = ({ strokes }) => strokes.filter(s => !s.gain).map(s => s.start);

// ---- the words ----
/** "Bars 92 to 99". An upbeat belongs to the bar after it. */
export const barsOf = ([a, b]) => { const from = Math.max(1, a); return b > from ? `Bars ${from} ${b === from + 1 ? 'and' : 'to'} ${b}` : `Bar ${from}`; };
/** A voice in a sentence: "the second violin", "the left hand of the grand piano", "the sopranos of the choir". */
export const voiceIn = ({ name }) => { const [, high] = /^Choir \((\w+)\)$/.exec(name) ?? []; if (high) return `the ${high}${/s$/.test(high) ? 'es' : 's'} of the choir`; const [, who, side] = /^(.+?),? \(?(right|left) hand\)?$/.exec(name) ?? []; return side ? `the ${side} hand of ${spoken(who)}` : spoken(name); };
/** A player in a sentence: "for a tuba", "for an oboe", "when you whistle". */
export const forHim = x => { const name = spoken(x.name).replace(/^the | \(.*\)$/g, ''); return x.like ? `when you ${x.id === 'whistling' ? 'whistle' : 'hum or sing'}` : `for ${/^[aeio]|^u[^k]/i.test(name) && !/^eu/i.test(name) ? 'an' : 'a'} ${name}`; };
export const nobody = x => `This piece has no part ${x.like ? `${forHim(x).replace('when', 'that').replace('you', 'you can')}` : forHim(x)}. Choose another piece or another instrument.`;
const COUNT = ['', 'an octave', 'two octaves', 'three octaves', 'four octaves', 'five octaves', 'six octaves'], way = n => (n > 0 ? 'higher' : 'lower');
/** Why he does not see the part that he asked for, or nothing. */
export const instead = ({ who, lost }) => lost && `The part of ${voiceIn(lost)} does not lie well ${forHim(who)}. Here is another one.`;
/** What he needs to know before the first bar. c: what the room knows, see chosen() in play.js. alone: nobody else plays. solo: the piece has only his part. */
export function before({ who, part, score, page: { row, first, chords, notes: his }, hands, wide, from, last, notes, tune, solo }, alone) {
  const far = part.own && who.range && his.some(({ note }) => note < midi(who.range.low) || note > midi(who.range.high)) /* a part of an orchestra can ask for a string or a note that most players do not have */, voice = voiceIn(score.voices[part.n]), up = (part.move - part.band) / 12, drum = !first.letter, comma = row.bars.some(b => b.els.some(e => e.decoration?.includes('breath')));
  return [wide && `The whole part does not lie well ${forHim(who)}. Here are the bars that do.`, solo && !part.rhythm ? '' : part.rhythm ? `You play the rhythm of ${voice}.` : `You ${{ humming: 'hum', whistling: 'whistle' }[who.id] ?? (who.section === 'voice' ? 'sing' : 'play')} ${tune ? 'the tune' : `the part of ${voice}${part.own ? ', as it stands in the score' : up ? `, ${COUNT[Math.abs(up)]} ${way(up)}` : ''}`}.`, part.band && `${alone ? 'The music is' : 'The whole band plays'} in another key, ${wayName(part.band)} ${way(part.band)}, so that your part lies well.`,
    alone ? 'Nobody else plays, so the MetroGnome clicks softly.' : 'The others play with you.', far && !drum && 'Some notes lie outside the usual range of your instrument. You can play them in another octave.', chords && 'There are chords in this part, and you see only their highest notes.', /^(winds|brass|voice)$/.test(who.section) && (comma ? 'A comma above the notes is a good place to breathe.' : 'Breathe when you need to.'),
    !drum && !hands?.notes.length /* else the cards say it */ && `Your notes: ${notes.join(' ')}.`, `${barsOf([from, last])}.`, first.bar > Math.max(1, from) && `You rest first, and you begin in bar ${first.bar}.`, !drum && `The first note is ${first.letter}${first.piano ? `. A piano calls it ${first.piano}` : ''}.`].filter(Boolean).join(' ');
}
/** What the page can hear, when it listens. show: of program(). */
export function hearing(show, { from, last, answers = [] }) {
  const { doubled } = show, own = spansOf(show, answers), tones = show.tones.filter(n => !within(own, n.t)), short = tones.length - judged(tones).length, [[a, b] = []] = doubled, all = doubled.length === 1 && a <= Math.max(1, from) && b >= last;
  return [own.length && (tones.length ? 'It gives no marks for your own answers.' : 'Here you answer with your own notes. All of them are right, so the page does not listen.'), !tones.length ? '' : short === tones.length ? 'These notes are too fast for the page at this tempo, so it does not listen.' : short > SOME * tones.length && 'Some notes are too fast for the page. It listens to the long ones.',
    doubled.length && (all ? 'Use headphones here. Somebody in the band plays your notes.' : `Use headphones here. Somebody in the band plays your notes${doubled.length > 2 ? ' in some bars' : ` in ${doubled.map(d => barsOf(d).toLowerCase()).join(' and ')}`}.`)].filter(Boolean).join(' ');
}
/** About the music, for the end of the panel. */
export const aboutWork = (p, open) => [el('h3', {}, titled(p)), el('p', {}, `${p.own ? '' : `${p.composer}, ${p.year}. `}${p.bars}.`), el('p', {}, p.listen), el('p', {}, button('See the score', () => open({ scene: 'score', arg: p.id }), 'inline')), el('p', {}, 'The notes: ', p.url ? cite({ publisher: p.source, title: p.name, url: p.url }) : p.source, `. ${p.license}.`)];
