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

/**
 * When the pitch of a note moves, in seconds after its start, for the sound and for the picture: { slide: where it has arrived, bends: [[it leaves, it is down, it turns back, it is there again], ...], fall: where it begins to go down }.
 * marks: of the note, or nothing. dur: its seconds. id: of the instrument. How fast a player does it is our own choice, because players and styles do it in many ways. A steel bar takes longer than a lip or a finger.
 */
export function timesOf(marks = [], dur, id) {
  return { slide: Math.min(/-steel$/.test(id) ? .2 : .12, .4 * dur), fall: Math.max(.4 * dur, dur - .25), bends: marks.filter(m => m.mark === 'bend').map(({ at, long }) => { const a = at + .25 * long, t = Math.min(.14, .2 * long); return [a, a + t, a + 1.3 * t, a + 3 * t]; }) };
}

const ease = t => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, t)))) / 2, PARTS = 8;
/**
 * The line of the pitch along the body of a note: [[how far along, how far down]], down is 0 at the pitch of the note and 1 at the end of a mark. It stands where timesOf() says that the pitch moves, and each mark is equally deep.
 * marks: of the note. long: its seconds. id: of the instrument. size: the length of its body. least: a mark that is shorter gets so long, when the body has room, or nobody would see it. A slide inside a slur is not here: it is between two bodies.
 */
export function lineOf(marks, long, size, least, id) {
  const has = name => marks.some(m => m.mark === name), { slide, fall, bends } = timesOf(marks, long, id), x = t => t / long * size, w = Math.min(least, .45 * size), a = has('slide') ? Math.max(w, x(slide)) : 0, b = has('fall') ? Math.min(size - w, x(fall)) : size, out = [], add = (from, to, f) => { for (let i = 0; i <= PARTS; i++) out.push([from + (to - from) * i / PARTS, f(i / PARTS)]); };
  if (has('slide')) add(0, a, t => 1 - ease(t)); else out.push([0, 0]);
  for (const [from, down, up, to] of bends) { const last = out.at(-1)[0], wide = Math.min(b - last, Math.max(1.5 * w, x(to - from))), k = wide / (to - from), mid = (down + up) / 2, at = Math.max(last, Math.min(b - wide, x(mid) - (mid - from) * k)); add(at, at + (down - from) * k, ease); add(at + (up - from) * k, at + wide, t => 1 - ease(t)); }
  if (has('fall')) add(b, size, t => 2 * ease(t / 2)); else out.push([size, 0]); return out;
}
