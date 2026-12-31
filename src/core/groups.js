// The small groups of figures above the texts of "Ideas" and "Take part", in words. This file knows the words and no three.js, so that the tests can read the data. src/instruments/build/groups.js draws them.
// One line is one figure: "violin -.95 0 40 child" is a child with a violin, 95 cm to the left, turned by 40 degrees to the right. The numbers are x, z (to the front) and the turn; a 0 at the end can be left out.
// The first word is an instrument (somebody plays it), "=" and an instrument (nobody plays it), a pose, or a thing. Then come the size and the marks, in any order: "y.75" lifts a thing onto a table.
/** How tall a person is, beside a grown-up. */
export const SIZES = { teen: .86, child: .66, baby: .4 };
/** sit: on a stool, and with an instrument on a chair that nobody draws, as on the Stage. floor: on the ground. wheels: in a wheelchair. lie: on the back, with the head at the turn. phones: with headphones. light, dark: the tone of the cloth. bow: bent to the front. left: only the left hand plays. rest: both hands rest in the lap, before the instrument. */
export const MARKS = ['sit', 'stand', 'floor', 'wheels', 'lie', 'bow', 'phones', 'light', 'dark', 'left', 'rest'];
/** Where the hands of a standing person are: [right, left], in meters, and right is at the left of the picture. A person who sits has them as much lower as the shoulders. */
export const POSES = {
  stand: null, sing: [[-.2, 1.08, .3], [.2, 1.08, .3]], give: [[-.3, 1.15, .35], [.3, 1.15, .35]], lap: [[-.12, 1.06, .3], [.12, 1.06, .3]], clap: [[-.04, 1.22, .36], [.04, 1.22, .36]],
  point: [[-.42, 1.45, .32], [.22, .8, .05]], hand: [[-.36, 1.8, .15], [.22, .8, .05]], arms: [[-.42, 1.75, .12], [.42, 1.75, .12]], ear: [[-.16, 1.56, .03], [.22, .8, .05]], think: [[-.05, 1.36, .2], [.12, 1.06, .26]],
  walk: [[-.28, 1, .4], [.28, 1.1, -.3]], step: [[-.28, 1.1, -.3], [.28, 1, .4]], dance: [[-.3, 1.3, .3], [.4, 1.5, .25]], reach: [[-.2, .98, .42], [.24, .8, .08]],
  read: [[-.16, 1.1, .3], [.16, 1.1, .3]], write: [[-.12, 1.09, .42], [.18, 1.09, .4]], phone: [[-.06, 1.2, .34], [.22, .8, .05]], hold: [[-.14, 1.06, .24], [.18, 1.1, .22]], lead: [[-.34, 1.42, .32], [.34, 1.26, .34]], speak: [[-.05, 1.4, .2], [.34, 1.1, .3]], comb: [[-.1, 1.12, .42], [.14, 1.02, .4]],
  /* with an instrument of which the library has no model yet, as one plain shape: a lute with a long neck, a drone that stands upright, a fiddle with two strings, a lute with a square body, a drum with two heads on the lap, and a tube to blow */ pluck: [[-.14, 1.06, .28], [.38, 1.24, .24]], drone: [[-.2, 1.22, .24], [.06, 1.04, .26]], fiddle: [[-.32, 1.06, .28], [.13, 1.34, .2]], square: [[-.12, 1.08, .28], [.4, 1.2, .24]], lapdrum: [[-.33, 1.06, .24], [.33, 1.06, .24]], blow: [[-.04, 1.34, .27], [.04, 1.2, .35]],
};
/** What can stand beside the people. A table and a desk are 75 cm high. */
export const THINGS = ['chair', 'free', 'armchair', 'table', 'desk', 'low', 'bed', 'bench', 'mat', 'cushion', 'sheet', 'paper', 'book', 'books', 'shelf', 'screen', 'laptop', 'lamp', 'candle', 'door', 'curtain', 'wall', 'house', 'room', 'mic', 'music', 'speaker', 'board', 'mirror', 'horn', 'radio', 'case', 'bust', 'clock', 'box', 'cup', 'cake', 'pan', 'pot', 'pipe', 'plate', 'tree', 'bird', 'animal', 'ball', 'tower', 'fountain', 'sign', 'cards', 'qin', 'tabla', 'longlute', 'bells', 'drum', 'gongs', 'string', 'rack'];
/** One line as { word, own, x, z, turn, y, size, marks }. own: nobody plays this instrument. */
export function figure(line) {
  const [first = '', ...rest] = line.trim().split(/\s+/), place = [], more = []; for (const w of rest) (/^-?[\d.]+$/.test(w) && !more.length ? place : more).push(w);
  const [x = 0, z = 0, turn = 0] = place.map(Number), up = more.find(w => /^y[\d.]+$/.test(w)), size = more.find(w => w in SIZES);
  return { word: first.replace(/^=/, ''), own: first.startsWith('='), x, z, turn, y: up ? +up.slice(1) : 0, size: SIZES[size] ?? 1, marks: more.filter(w => w !== up && w !== size) };
}
/** The room of one group in meters: to each side, to the front and to the back. */
export const ROOM = { side: 1.5, front: .75, back: .75, most: 9 };
/** What is wrong with the lines of one group. inst(id): is there such an instrument? */
export function faults(lines, inst) {
  if (!lines?.length) return ['it has no group']; const out = lines.length > ROOM.most ? [`${lines.length} figures, and ${ROOM.most} have room`] : [];
  for (const l of lines) { const f = figure(l), known = !f.own && (f.word in POSES || THINGS.includes(f.word)); if (!known && !inst(f.word)) out.push(`${l}: no such word`); if (f.marks.some(m => !MARKS.includes(m))) out.push(`${l}: no such mark`); if (![f.x, f.z, f.turn].every(Number.isFinite) || Math.abs(f.x) > ROOM.side || f.z > ROOM.front || -f.z > ROOM.back) out.push(`${l}: outside of the room`); }
  return out;
}
