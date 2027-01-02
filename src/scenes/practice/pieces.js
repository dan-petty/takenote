// The pieces of the room "Play along": those of data/band/ in four levels, those of the Stage and the Score, the warm-ups, and a study of "Learn". Which of them stand in the list, and the words for it. The room itself is play.js.
import { breathing, textFor } from '../../core/studies.js';
import { FILES, STEPS, fileOf } from '../../core/play.js';
import { button, cite, el } from '../../core/notes.js';
import { TEMPO, warm } from '../../core/warm.js';

/** The four levels, with the names of "Learn", and who belongs there. A level is no exam: these are hints. */
export const LEVELS = ['You know a few notes, or you look for your first ones.', 'You can play most of a scale, and you can count to four while you play.', 'You find most notes of your instrument, and you know some keys.', 'You have played for many years, and you still like to work on something.'].map((who, i) => ({ name: STEPS[i][1], who }));

// What the room asks of each piece. work: he takes a part of a score, and not one of the two files of a beginner band. stage: from data/scores/. solo: nobody else plays, and the text is made for him.
/** A piece of data/band/. With `lead` it is a small score, and the piece is about this voice. */
export const bandOf = p => (p.lead ? { ...p, work: true } : p);
/** A piece of the Stage. Its tempo is a part of the one in the score. */
export const workOf = p => ({ ...p, work: true, stage: true, tempo: { calm: .6, usual: 1 } });
export const warmOf = level => ({ id: `warm-up-${level}`, name: 'Warm-up', level, work: true, solo: 'warm', whole: 'All five', tempo: TEMPO });
/** A study of data/play/. refs: of its file. */
export const studyOf = (s, refs) => ({ ...s, id: `study-${s.id}`, study: s.id, step: STEPS.findIndex(([id]) => id === s.level) + 1, level: undefined, source: refs[s.ref], work: true, solo: 'study', tempo: { calm: .75, usual: 1 } });
/** The study that an address asks for, or null: "violin-study-spohr-13". It is in one of eight files, and the one of this instrument is the first guess. */
export async function studyIn(arg, lib, data) {
  const [, who, id] = /^(?:(.+)-)?study-([^.]+)/.exec(arg) ?? []; if (!id) return null; const x = lib.get(who);
  for (const f of new Set([x && fileOf(x), ...FILES].filter(Boolean))) { const file = await data(`play/${f}`).catch(() => null), s = file?.studies?.find(s => s.id === id); if (s) return studyOf(s, file.refs); }
  return null;
}
/** The text of a piece that is made for this player: { abc, places }. names(id): the name of an instrument in the library. home: from homeOf(). */
export const madeFor = (p, x, { home, easy, names }) => (p.solo === 'warm' ? warm({ ...x, name: names(x.like ?? x.id) }, { home, level: p.level, easy }) : { abc: textFor(p.abc, names(p.for.includes(x.id) ? x.id : p.for[0])) });
/** Who blows or sings gets commas for the breath in a study. */
export const airFor = (p, x, abc, score, rows) => (p.solo === 'study' && /^(winds|brass|voice)$/.test(x.section) ? breathing(abc, score, rows, 1 / p.tempo.calm) : abc);

/** The pieces that everybody sees, from easy to hard. A draft is not there: nobody has played it yet, and only its address opens it. The pieces of the Stage with a level stand behind the others of their level. */
export const listed = pieces => pieces.filter(p => p.level && !p.draft && !p.solo).sort((a, b) => a.level - b.level || !!a.stage - !!b.stage);
/** The groups of the list "Piece": [[name, [[id, text]]]]. p: the piece that is open, which always stands there. guest: the piece of the Stage or the study with which he came. It stays on top, so that he finds the way back to it. */
export function grouped(pieces, p, guest) {
  const all = listed(pieces.map(q => (q === p ? { ...q, draft: false } : q))), text = q => [q.id, titled(q)], top = q => q && !all.some(a => a.id === q.id);
  return [...(top(guest) ? [[guest.stage ? 'From the stage' : 'From \u201cLearn\u201d', [text(guest)]]] : []), ...(p.solo === 'warm' ? [['Before you play', [[p.id, 'Warm-up']]]] : []), ...LEVELS.map(({ name }, i) => [name, all.filter(q => q.level === i + 1).map(text)]).filter(([, l]) => l.length)];
}
/** Its name in the list. A piece of the Stage has it as above the score. */
export const titled = p => (!p.stage || p.own ? p.name : `${p.composer.split(' ').at(-1)}: ${p.name}`);
/** What comes after a piece of the list, or nothing. */
export const after = (pieces, p) => { const all = listed(pieces), i = all.findIndex(q => q.id === p.id); return i < 0 ? undefined : all[i + 1]; };

/** All levels to look at, with a line for each of them, also for one that has no piece here. pick(id): he wants this piece. stage: opens the Stage. */
export const levels = (pieces, pick, stage) => el('details', { className: 'for-whom' }, el('summary', {}, 'Which level is for you?'), ...LEVELS.flatMap(({ name, who }, i) => { const l = listed(pieces).filter(q => q.level === i + 1); return [el('h4', {}, name), el('p', {}, who), l.length ? el('ul', {}, l.map(q => el('li', {}, button(titled(q), () => pick(q.id), 'inline'), q.need ? `: ${q.need[0].toLowerCase()}${q.need.slice(1)}` : ''))) : el('p', { className: 'late' }, 'Here you choose a part of a piece on the Stage.')]; }),
  el('p', {}, 'These are only hints, so choose what you like. For a part of a piece on the Stage, go to ', button('the Stage', stage, 'inline'), ' or to the Score, choose one player, and then \u201cPractice this part\u201d.'));

/** About a warm-up or a study, for the end of the panel. places: of the warm-up. */
export const aboutSolo = (p, places, back) => (p.solo === 'warm' ? [el('h3', {}, 'Warm up first'), el('p', {}, 'Five short exercises in an easy key for your instrument. All of them together last about two minutes, and you can also choose one.'), el('ul', {}, places.map(({ name, listen }) => el('li', {}, el('b', {}, `${name}. `), listen))), el('p', {}, 'Nobody knows if a phone hears loud and soft as they are. So in the last one the page shows only if your notes are high or low.'), el('p', {}, 'Teachers begin in different ways, and some begin without an instrument. Yours may have a better plan for you.')]
  : [el('h3', {}, p.name), el('p', {}, p.how), el('p', {}, `${p.from} `, p.source && cite(p.source), '.'), el('p', {}, button('Back to \u201cLearn\u201d', back, 'line'))]);
