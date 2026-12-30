// Orchestra glockenspiel in its case, 2 1/2 octaves, F5 to C8 as it sounds. Measures in millimeters.
// Closed case 79 x 48 x 11 cm, bars 31 wide and 7.8 thick, after the maker's data of a YG-1210. One hole in each bar with felt below: Vienna Symphonic Library. The case with hinges, latches and two handles, the rails and the guide pins are drawn after photos of dealers.
// The lid is off, and the case stands on it, a little askew, as dealers show it.
// The bars are plain, so their length follows from the pitch: f = 1.028 * thickness / length^2 * 5050 m/s, the law of thin beams with the speed of sound in steel.
import { M, shade } from '../core/materials.js';
import { hz, midi, pretty } from '../core/music.js';
import { arc, pipe } from './build/shapes.js';
import { barRow, bendAt, between, board, layout, mallet, mm, pile, put, rod, soft, strikes } from './build/bars.js';

export const meta = {
  id: 'glockenspiel', name: 'Glockenspiel',
  caption: 'Two rows of steel bars in a flat case. Press a key or a letter: a hard mallet strikes, and the bar bends and rings.',
  view: {},
};
const low = midi('F5'), high = midi('C8'), H = 7.8, length = n => Math.sqrt(1.028 * mm(H) * 5050 / hz(n)) * 1000, PI = Math.PI, BLACK = shade(M.plastic, .03), LINING = shade(M.plastic, .14);
export default k => {
  const { group, box, cyl } = k, LID = 46, FEET = LID + 5, FLOOR = FEET + 8, WALL = 110, TOP = 112, LIFT = 12, { list, rows, total, at, hold } = layout({ low, high, long: [length(low), length(high)], length, wide: [31, 31], thick: [H, H], gap: 4.5, lap: [.14, 0], top: TOP, lift: LIFT });
  const X0 = -total / 2 - 40, X1 = total / 2 + 80, Z = 240, mid = (X0 + X1) / 2, wide = X1 - X0, by = new Map(list.map(q => [q.n, q]));

  // Four rails under the still points. The strip of felt on each is wide enough for all of them, because the still points lie on a slight curve.
  const from = -total / 2 - 8, to = total / 2 + 8, BED = TOP - H - 6, lines = [1, -1].flatMap(s => [0, 1].map(end => ({ a: [from, hold(s, end, from)], b: [to, hold(s, end, to)], up: s < 0 ? LIFT : 0 })));
  const rails = pile([...lines.map(({ a, b, up }) => board(a, b, FLOOR, BED + up, 12)), ...[from - 7, to + 7].map(x => { const z = at(1, .84, x); return board([x, -z], [x, z], FLOOR, BED - 8, 14); })], M.maple);
  const felt = pile(lines.map(({ a, b, up }) => board(a, b, BED + up, TOP - H + up, 15)), M.felt);
  const node = q => q.z + q.side * (q.L / 2 - q.d), bars = rows.map(l => { const { node: row, swing } = barRow(l, M.steel); row.add(pile(l.map(q => put(cyl(2.8, 2.8, .4, {}, 12), q.x, q.y, node(q))), M.hollow)); return { node: row, swing }; });
  const screws = group(pile(list.map(q => put(cyl(6.4, 6.4, 1.2, {}, 14), q.x, q.y + .2, node(q))), M.felt), pile(list.map(q => group(put(cyl(4.4, 3.6, 2.6, {}, 12), q.x, q.y + 1.4, node(q)), rod([q.x, q.y - 26, node(q)], [q.x, q.y + 1.5, node(q)], 1.6, 6))), M.brass));
  const pins = pile(rows.flatMap((l, i) => between(l).map(x => { const z = hold(i ? -1 : 1, 0, x), y = TOP + i * LIFT; return group(rod([x, y - 22, z], [x, y + 3, z], 1.5, 6), put(cyl(2.6, 2.6, 8, {}, 8), x, y - 7, z)); })), M.rubber);

  // The case. Tray and lid have the same rim: walls between y0 and y1, and a board from floor to floor + 8.
  const spots = [X0 + 130, X1 - 130], shell = (y0, y1, floor) => [put(box(wide, 8, 2 * Z), mid, floor, 0), ...[-1, 1].map(s => put(box(wide, y1 - y0, 10), mid, y0, s * (Z - 5))), ...[X0 + 5, X1 - 5].map(x => put(box(10, y1 - y0, 2 * Z - 20), x, y0, 0))], corners = (y0, y1) => [X0, X1].flatMap(x => [-1, 1].map(s => put(box(16, y1 - y0, 16), x + (x < 0 ? 7 : -7), y0, s * (Z - 7))));
  const tray = group(pile(shell(FLOOR, WALL, FEET), BLACK), pile([put(box(wide - 21, .8, 2 * Z - 21), mid, FLOOR + .1, 0)], LINING), pile(corners(FEET - .6, WALL + .6), M.steel), pile([X0 + 60, X1 - 60].flatMap(x => [-1, 1].map(s => put(cyl(9, 11, 5, {}, 14), x, LID, s * (Z - 60)))), M.rubber));
  // rim: the height at which tray and lid meet. up: 1 for the half on the tray, which reaches down from the rim, -1 for the half on the lid.
  const hinge = (rim, up) => pile(spots.concat(mid).flatMap(x => [rod([x - 26 * up, rim - up * 3.4, -Z - 3], [x, rim - up * 3.4, -Z - 3], 3.4, 10), put(box(50, 20, 2), x, up > 0 ? rim - 22 : rim + 2, -Z - 1)]), M.steel);
  const grip = y => { const arch = arc([mid, y, Z + 5], 40, 0, PI, 14, [1.35, 0, 0], [0, -.28, .62]); return group(pile([pipe(arch, 5, {}, { sides: 10 })], M.leather), pile([-1, 1].map(s => put(box(20, 22, 7), mid + s * 54, y - 10, Z + 3.5)), M.steel)); };
  const latches = pile(spots.flatMap(x => [put(box(46, 24, 3), x, WALL - 27, Z + 1.5), put(box(20, 15, 6), x, WALL - 20, Z + 4)]), M.steel);
  // Its own middle is the zero point, so that it can turn. When the case opens up, it lies straight.
  const lid = group(pile(shell(0, LID - 8, LID - 8), BLACK), pile(corners(-.3, LID + .6), M.steel), hinge(0, -1), pile(spots.map(x => put(box(40, 16, 3), x, 3, Z + 1.5)), M.steel), grip(24)), turned = group(lid); lid.position.x = -mm(mid); turned.position.x = mm(mid);
  const straight = t => { turned.rotation.y = -.05 * (1 - soft(t)); }; straight(0);

  const HEAD = { stick: 280, r: 9, hint: M.brass, thin: 2.6 }, hands = [-1, 1].map(s => ({ node: mallet(HEAD), pose: { x: s * 40, y: TOP + HEAD.r + .3, z: at(1, .3, 0), yaw: s * (1.3 - .1 * s), pitch: Math.asin((HEAD.r - HEAD.thin) / HEAD.stick) } })), strike = strikes(hands);
  const play = {
    low, high, middle: midi('C6'),
    act(note, t = 0) { const q = note == null ? null : by.get(note); for (const l of bars) l.swing(note, q ? bendAt(t, q.L * .02, 1) : 0); strike(q ? +(note - low > (high - low) / 2) : -1, q, t, HEAD.r, { high: 55, lean: .3 }); },
    wave(note) { const q = by.get(note), y = mm(q.y - H / 2); return [{ on: q.black ? 'Back bars' : 'Front bars', one: true, kind: 'bar', k: 1, pts: [[mm(q.x), y, mm(q.z - q.L / 2)], [mm(q.x), y, mm(q.z + q.L / 2)]], dir: [0, 1, 0], size: mm(q.L * .07) }]; },
    say: note => `The score shows ${pretty(note - 24)}, two octaves lower. The steel bar is ${Math.round(by.get(note).L)} mm long and swings ${Math.round(hz(note))} times in a second.`,
  };
  const parts = [
    { name: 'Front bars', note: 'They have the notes of the white piano keys. Only the length sets the pitch.', node: bars[0].node, explode: [0, .36, 0] },
    { name: 'Back bars', note: 'They have the notes of the black piano keys, and they lie a little higher.', node: bars[1].node, explode: [0, .39, -.12] },
    { name: 'Screws', note: 'One goes through each bar, at a place where the bar hardly moves. It does not press the bar down.', node: screws, explode: [0, .47, 0] },
    { name: 'Guide pins', note: 'They stand between the free ends of the bars and keep them in line.', node: pins, explode: [0, .19, 0] },
    { name: 'Felt strips', note: 'The bars rest on them, at the two places where a bar hardly moves.', node: felt, explode: [0, .13, 0] },
    { name: 'Rails', note: 'Four strips of wood carry the felt.', node: rails, explode: [0, .08, 0] },
    { name: 'Case', note: 'A flat wooden box. It protects the bars, and it is also the sound box.', node: tray },
    { name: 'Lid', note: 'It closes the case for the way to the concert. Here the case stands on it.', node: turned, bend: straight, explode: [0, -.13, .06] },
    { name: 'Hinges', note: 'They come apart, so that the lid can be taken off.', node: hinge(WALL, 1), explode: [0, .02, -.12] },
    { name: 'Latches', note: 'They keep the lid shut.', node: latches, explode: [0, 0, .1] },
    { name: 'Handle', note: 'The steel makes the small case heavy: about 16 kg.', node: grip(FEET + 28), explode: [0, -.02, .16] },
    { name: 'Mallets', note: 'Thin sticks with small, hard heads, here of brass.', node: group(hands.map(h => h.node)), aim: hands[0].node, explode: [0, .53, .2] },
  ];
  return Object.assign(k.assembly({ id: 'glockenspiel', name: meta.name, parts, dims: [mm(wide), mm(TOP + LIFT), mm(2 * Z)] }), { play });
};
