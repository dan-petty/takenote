// The finger guide of the room "Play along": a card for each note of the piece before the music, the line of the fingers under the notes while it plays, and the large picture beside the one long note. What the hands do, and its words, come from core/fingers.js, and the pictures from core/grips.js.
import { begins, say, sayAlso, usualWay } from '../../core/fingers.js';
import { LOOK, THUMB, grip, lies, needed, oneForAll, place, under } from '../../core/grips.js';
import { cite, el } from '../../core/notes.js';

/** What one must know to read the pictures and the signs of a kind of player. */
const KEY = {
  valves: 'The numbers are the valves that you press, and 0 is none.', slide: 'The number says how far out the slide is: 1 is near your mouth.', harmonica: 'The number is the hole. An arrow up is for breathing out, and an arrow down for breathing in.',
  piano: '1 is your thumb, and 5 is your little finger.', bars: 'R is your right hand, and L is your left hand.', drum: 'R is your right hand, and L is your left hand.',
}, FRETS = 'The number in a dot is your finger: 1 is the one beside the thumb. A ring is an open string. Under the notes the number is the fret, 0 is an open string, and the lowest line is the string at the left of the picture.', BOW = 'The number is your finger: 1 is the one beside the thumb, and a ring or a 0 is an open string. The small letter before it is the string. The soft lines are where many teachers stick a tape.';
/** The same for holes and keys: only what stands in the pictures of this piece. all: the fingerings of its notes. */
const holes = (row, all) => { const long = needed(row.tube, all).filter(p => p.form === 'long'); return ['A full dot is closed or pressed, and a ring is open.', all.some(f => f.half.length) && 'Half a dot: close only half of the hole.', long.length && (long.every(p => p.finger === THUMB) ? `The long shape${long.length > 1 ? 's are for your thumbs' : ' is for your thumb'}.` : 'The long shapes are for a thumb, or they are keys at the side.'), `The pictures show your fingers as you look down at them${lies(row) ? '. Under the notes each hand stands upright, with the first finger above' : ', with your left hand above'}.`].filter(Boolean).join(' '); };
/** A picture. label: its words, where no button says them. */
const picture = (className, svg, label) => el('div', { className, ...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' }), innerHTML: svg }), look = () => el('style', { textContent: LOOK }), late = (...kids) => el('p', { className: 'late' }, ...kids);

/** What core/stand.js draws under the notes: { letters, hands }. h: from handsOf(). A drum has no letters, so R and L stand in their place. */
export function beneath({ row, each }, letters) {
  const by = new Map(each.map(e => [e.sign, e.f])); if (row.kind === 'drum') return { letters: new Map(each.map(e => [e.sign, e.f?.hand ?? ''])) };
  const line = under(row, [...by.values()]); return { letters, hands: line && { look: LOOK, high: line.high, base: line.base, size: line.size && (notes => line.size(notes.filter(([sign]) => by.get(sign)).map(([sign, room, before]) => [by.get(sign), room, by.get(before) ?? null]))), draw: (sign, x, foot, room, before, size) => by.get(sign) && line.draw(by.get(sign), x, foot, room, by.get(before) ?? null, size) } };
}
/** The name of the box that switches this line on and off, or '' for who has none. */
export const boxOf = ({ row, each }) => { const what = { bars: 'Hands', drum: 'Hands', harmonica: 'Holes', slide: 'Places' }[row.kind] ?? 'Fingers'; return each.length && (row.kind === 'drum' || beneath({ row, each }).hands) ? `${what} under the notes` : ''; };

/** All notes of the piece from low to high, and how the hands make them. A touch sounds one: tone(note) plays a written note, and its words stand below. Who has no fingers gets a sentence. h: from handsOf(). sources: from data/fingers.json. */
export function guide(h, sources, tone) {
  const { row, notes, moves, words: special } = h, { kind } = row, tube = kind === 'tube', none = notes.filter(n => !n.f), have = notes.filter(n => n.f), called = n => { const same = have.filter(q => q.letter === n.letter); return same.length ? `${n.note < same[0].note ? 'the low' : n.note > same.at(-1).note ? 'the high' : 'one'} ${n.letter}` : n.letter; }, unknown = [...new Set(none.filter(n => !n.why).map(called))], all = have.map(n => n.f), map = oneForAll(row) && have.length && picture('whole', place(row, have)), usual = usualWay(h);
  const from = el('details', {}, el('summary', {}, 'Where this comes from'), late('Teachers and books differ in some of it, and no way is wrong. Look at: ', ...row.sources?.flatMap((id, i) => [i ? ', ' : '', cite(sources[id])]) ?? [], '.'));
  const key = [special, tube ? holes(row, all) : kind === 'strings' ? (row.frets ? FRETS : BOW) : /piano|bars/.test(kind) && !all.some(f => f.finger || f.fingers?.[0] || f.hand || f.hands) /* a piece of the stage has no fingers yet, and the picture has no numbers */ ? '' : KEY[kind], kind === 'slide' && all.some(f => f.valve) && 'T: your left thumb presses the valve.', moves && `Your hand moves in this piece, so the finger numbers stand only under the notes. An arrow there says that your hand goes to a new place. ${begins(h)}`, ...none.filter(n => n.why).map(n => `${n.letter} is ${n.why}. Skip it, the band plays on.`), unknown.length && `We do not know a sure fingering for ${unknown.join(', ').replace(/, ([^,]+)$/, ' and $1')} yet. Your book or your teacher knows one.`].filter(Boolean).join(' ');
  if (!notes.length) return el('div', { className: 'yours' }, late(row.words ?? key), usual && late(usual), row.sources && from);
  const words = el('p', { className: 'late', role: 'status' }, 'Touch a note to hear it.'), other = el('div', { className: 'others' }); let lit = [];
  const touch = n => {
    for (const e of lit) e.classList.remove('on'); lit = [cards[notes.indexOf(n)], map && map.querySelector(`[data-note="${n.note}"]`)].filter(Boolean); for (const e of lit) e.classList.add('on'); tone(n.note);
    words.textContent = [`${say(row, n)}.`, n.also.length && `Some play it like this: ${tube ? '' : `${n.also.map(v => sayAlso(row, v)).join(', or ')}.`}`].filter(Boolean).join(' '); other.replaceChildren(...(tube ? n.also.map(v => el('figure', {}, picture('', grip(row, v.f, { all: [...all, v.f], large: true }), sayAlso(row, v)), el('figcaption', { 'aria-hidden': 'true' }, v.when))) : []));
  };
  const cards = notes.map(n => el('button', { type: 'button', className: 'card', 'aria-label': say(row, n), onclick: () => touch(n) }, el('b', {}, n.letter), n.f && !oneForAll(row) && picture('', grip(row, n.f, { all, large: /valves|strings/.test(kind) || lies(row) /* with the numbers of the valves and the names of the strings */ }))));
  if (map) map.onclick = e => { const note = notes.find(n => String(n.note) === e.target.closest('.spot')?.dataset.note); if (note) touch(note); };
  return el('div', { className: `yours ${kind}${lies(row) ? ' lies' : ''}` }, look(), el('b', { className: 'name' }, 'Your notes'), map, el('div', { className: 'cards', role: 'group', 'aria-label': 'Your notes' }, ...cards), words, other, key && late(key), usual && late(usual), from);
}
/** The first note, large, for the place beside the ring of the microphone, or null. */
export function firstHand({ row, each: [first], notes }) {
  if (!first?.f || row.kind === 'drum') return null; const n = { ...notes.find(n => n.note === first.note), f: first.f };
  return el('div', { className: `first-hand ${row.kind}${lies(row) ? ' lies' : ''}` }, look(), picture('', oneForAll(row) ? place(row, [n]) : grip(row, n.f, { all: notes.map(n => n.f).filter(Boolean), large: row.kind !== 'slide' /* seven numbers in a row are too small here */ }), say(row, n)));
}
