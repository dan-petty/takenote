// The marks of a score for a pitch that moves, see score.js: in words, and as the line on the body of a note. No imports, so that node can test it.

/** The marks, and what the page says about each one to who wants to read it. How far a note moves and how fast is the choice of the player. */
export const MEAN = {
  slide: ['Slide', 'The note begins a little lower and goes up to its pitch. Inside a slur it comes from the last note without a step.'],
  bend: ['Bend', 'The note goes down for a moment and comes back.'],
  fall: ['Fall', 'The note goes down at its end and gets softer.'],
};
/** The same for one note that the visitor chose: " It slides up to its pitch." bound: a slur comes from the last note. */
export const moves = (marks = [], bound = false) => marks.map(({ mark }) => ({ slide: bound ? ' It slides from the last note.' : ' It slides up to its pitch.', bend: ' It bends down and comes back.', fall: ' It falls at its end.' })[mark]).join('');
/** The marks that a piece has, in the order of MEAN. */
export const marksIn = events => Object.keys(MEAN).filter(mark => events.some(e => e.marks?.some(m => m.mark === mark)));

const ease = t => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, t)))) / 2, PARTS = 8;
/**
 * The line of the pitch along the body of a note: [[how far along, how far down]], down is 0 at the pitch of the note and 1 at the end of a mark. It is a sign, as in printed notes: each mark is equally large, and it stands where the pitch moves.
 * marks: of the note. long: its seconds. size: the length of its body. wide: the length of a mark, when the body has room. A slide inside a slur is not here: it is between two bodies.
 */
export function lineOf(marks, long, size, wide) {
  const has = name => marks.some(m => m.mark === name), w = Math.min(wide, .45 * size), out = has('slide') ? [] : [[0, 0]], add = (a, b, f) => { for (let i = 0; i <= PARTS; i++) out.push([a + (b - a) * i / PARTS, f(i / PARTS)]); };
  if (has('slide')) add(0, w, t => 1 - ease(t)); for (const { mark, at, long: part } of marks) if (mark === 'bend') { const from = Math.max(at / long * size, out.at(-1)[0]), room = Math.min((at + part) / long * size, has('fall') ? size - w : size) - from, v = Math.min(1.5 * w, .8 * room), a = from + Math.min(.3 * room, room - v); add(a, a + v, t => ease(2 * t) * ease(2 - 2 * t)); }
  if (has('fall')) add(size - w, size, t => 2 * ease(t / 2)); else out.push([size, 0]); return out;
}
