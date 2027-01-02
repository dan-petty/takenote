// What "Play along" says and shows when it listens: the sign of the open microphone, the one long note before the piece, and the page after it. The room itself is play.js, and what is heard comes from core/marks.js and core/advice.js.
import { SIGNS, lines, volume } from '../../core/advice.js';
import { KINDS, kindOf } from '../../core/marks.js';
import { fades, told, volumeOf } from '../../core/aid.js';
import { cite, el } from '../../core/notes.js';

/** A drum has no pitch, and the ear hears nothing else. */
export const canHear = x => !/drum/.test(x.id);
/** All that is true about the sound of the visitor, and no more. */
export const PROMISE = 'Nothing is saved or sent. The page forgets the sound within seconds.';
export const PICTURE = 'The dot is your sound: high is up, soft is small. Put it into the ring.';
/** Why the microphone is closed, for each word of Ears in sound/ears.js. The music goes on without it. */
export const OFF = {
  hidden: 'The microphone is off, because the page was hidden.', lost: 'The microphone is off. Another program took it, or somebody pulled it out.', quiet: 'The microphone is off, because nobody played for three minutes.',
  slow: 'The microphone is off. This device is too slow to listen while the band plays.', broke: 'The microphone is off. The part of the page that listens stopped.',
};
export const HELP = ['With \u201cListen to me\u201d the browser asks you for the microphone. Then the page hears which note you play, when it begins, how high and how loud it is. It shows a ring and a dot under your note, and a check mark when the note was right and in time. Near is right too.', `${PROMISE} A red sign stands on the page while the microphone is open. It closes when you leave this room, when the page is hidden, and when nobody plays for three minutes.`,
  'Headphones are best, because then the page hears only you. Headphones without a cable are a little late, and the page allows for that. Without headphones, put the loudspeaker away from you and the microphone near you.', 'The page hears one player at a time. It can be wrong: your ears and your teacher know more.'];

/** The long note: what stands over it. */
export const asks = (x, letter) => (x.section === 'voice' ? { title: 'Hold one long note', text: `Listen. Then ${{ humming: 'hum', whistling: 'whistle' }[x.id] ?? 'sing'} this note, and hold it. Any octave is right.` } : fades(x) ? { title: `Let your ${letter} ring`, text: 'Play it a few times, slowly.' } : { title: `Hold your ${letter}`, text: 'Long and easy.' });
const FAINT = 12 /* dB above the noise of the room: with less, the ear begins to lose a tone. The level alone says nothing, because each microphone has its own */, TUNED = 20, OTHER = 75 /* cents */, LOUD = .1 /* of the looks */;
/** How well the page hears somebody, or ''. result: of Long in core/aid.js. loud: the part of the looks in which the microphone was too loud. silent: nothing came for some seconds. want: the name of the note, and name(cents): the one that came. */
export function howWell(x, { result = null, loud = 0, silent = false, want = '', name = () => '' }) {
  if (silent) return 'The page hears nothing yet. Is the right microphone on? Go closer to it.'; if (!result) return ''; const { cents, over } = result, voice = x.section === 'voice';
  return loud > LOUD ? 'The page hears you. You are very loud for this microphone. Go a little farther away from it.' : over < FAINT ? 'The page hears you, but only a little. Go closer to the microphone, about one arm away.' : voice ? 'The page hears you well.' : Math.abs(cents) > OTHER ? `The page hears your ${name(cents)}. The ring asks for ${want}.` : Math.abs(cents) > TUNED ? `The page hears you well. Your ${want} is ${Math.abs(cents) > KINDS[kindOf(x)].wide ? '' : 'a little '}${cents < 0 ? 'low' : 'high'}. That is fine, because the page goes along with your tuning.` : 'The page hears you well.';
}

/** What the signs after the piece look like, in words. */
const LOOKS = { squeak: 'The zigzag is a squeak.', split: 'The zigzag is a start that cracked.', scratch: 'The zigzag is a scratch of the bow.', other: 'A letter in the ring is the note that the page heard.', octave: 'An 8 is the right note in another octave.', early: 'A dot left of its ring came early.', late: 'A dot right of its ring came late.', high: 'A dot above its ring was high.', low: 'A dot below its ring was low.', missed: 'An empty ring: the page heard no tone, or it is not sure.' }; LOOKS.unsure = LOOKS.missed;
/** kind: the sign that the words speak of. An empty ring always stands there, so it is always explained. */
export const legend = (signs, kind, all) => [...new Set([kind, ...signs.filter(s => all || /missed|unsure/.test(s))].filter(Boolean).map(s => LOOKS[s]))].join(' ');
/** For who answers with his own notes: a kind word, and no number. bars: [[first, last]]. heard: a tone came there. */
export const thanks = (bars, heard) => (!bars.length ? '' : heard ? 'The page heard your own answers. It gives no marks for them, because every answer is right. Thank you!' : `In ${bars.length > 1 ? 'bars' : 'bar'} ${bars.map(b => b[0]).join(', ').replace(/, (\d+)$/, ' and $1')} you can answer with your own notes. Every answer is right.`);
/** The words after the piece. r: of report(). notes: of Heard. own: of thanks(). Returns { good, rest, foot }: the heading, what stands below it, and what stands below the buttons. */
export function words(r, notes, x, { bar, name, own = '' }) {
  const blows = /^(winds|brass|voice)$/.test(x.section), more = [r.extra, r.heard && !r.thing /* one thing at a time */ && volume(volumeOf(notes), blows), r.heard && own].filter(Boolean).join(' '), kind = KINDS[kindOf(x)];
  return { good: el('h2', {}, r.good), rest: [r.thing && el('p', {}, `${r.thing} ${r.tip}`), more && el('p', {}, more)].filter(Boolean), foot: [r.heard && el('details', {}, el('summary', {}, 'All notes in words'), el('ul', {}, lines(r, { bar, name, tell: k => told(notes[k], { kind, sign: r.signs[k], words: SIGNS }) }).map(t => el('li', {}, t)))),
    el('p', { className: 'late' }, 'The page can be wrong. Your ears and your teacher know more.', r.from.length > 0 && [' The tip is from ', ...r.from.flatMap((f, i) => [i ? ' and ' : '', cite(f)]), '.'])].filter(Boolean) };
}
