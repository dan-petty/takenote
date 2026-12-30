// Ondes Martenot, the concert instrument of 1937 with seven octaves (Musée de la musique, Paris, E.991.8.4), and the palme loudspeaker that joined it about 1950. Measures in millimeters, y from the floor.
// Read: one octave is 150 long, on the keys and on the ribbon (technical memoir, ondes.net); the case of a sister of about 1930 is 1220 long and 240 high (E.982.9.1); the palme is 833 high, 436 wide, 115 deep.
// The rest is measured on the museum's photos, with the octaves as a ruler; one of them shows the open case with the circuit and the ribbon capacitor. The places of the key coils and of the springs are estimates.
import * as T from 'three';
import { M, shade } from '../core/materials.js';
import { hz, midi, pretty } from '../core/music.js';
import { clamp, ease, keyboard } from './build/old-keys.js';
import { tube, turned } from './build/radio.js';
import { curve, skin, smooth } from './build/shapes.js';
export const meta = {
  id: 'ondes-martenot', name: 'Ondes Martenot',
  caption: 'The right hand finds the note, on the keys or with a ring on a ribbon. The left hand makes the sound, with one soft key in a drawer.',
  view: { target: [.1, .5, 0], height: 1.6 },
};

const mm = v => v / 1000, LOW = midi('C1'), HIGH = midi('B7'), HALF = 525, STEP = 12.5, ringX = n => (n - LOW + .5) * STEP - HALF;
const CASE = 600, FLOOR = 610, LID = 765, FRONT = 158, BACK = -170;
// The loop of ribbon goes around the keyboard: its front run lies before the keys, its back run behind them. r: the guide wheels.
const LOOP = { y: 727, front: 122, back: -46, r: 15, end: 560 };
// The strings of the palme, from the middle outwards: pin, small bridge, both [x, y]. From a photo of the front.
const STRINGS = [[[22, 804], [19, 685]], [[63, 773], [51, 639]], [[105, 729], [87, 595]], [[139, 693], [112, 561]], [[170, 639], [134, 527]], [[190, 590], [156, 493]]], BRIDGE = 78, GAP = 6.6, FIRST = midi('A3');
const PALME = { at: [560, 0, -540], turn: .3 };

export default k => {
  const { group, at, box, cyl, turn, many, slab, extrude } = k, real = (...o) => { const g = group(...o); g.scale.setScalar(.001); return g; };
  const wood = M.varnish, inside = shade(M.varnish, .14), block = (w, h, d, x, y, z, hint) => at(box(w, h, d, hint), x, y, z), knob = (r, h, hint) => turned([[0, 0], [r, 0], [r, h * .7], [r * .75, h], [0, h]], hint, 18), upright = o => turn(o, Math.PI / 2, 0, 0);

  // The case is a flat box without a top. A gap in its front takes the drawer.
  const DR = { x: -376, w: 214, low: 612, high: 688 }, front = extrude([[-CASE, FLOOR], [DR.x - DR.w / 2 - 2, FLOOR], [DR.x - DR.w / 2 - 2, DR.high + 2], [DR.x + DR.w / 2 + 2, DR.high + 2], [DR.x + DR.w / 2 + 2, FLOOR], [CASE, FLOOR], [CASE, 718], [-CASE, 718]], 16, wood);
  const cap = s => group(extrude([[-31, 0], [31, 0], [31, 74], [27, 80], [-27, 80], [-31, 74]], 138, M.black), block(54, 1.6, 130, 0, 80, 0, M.iron), at(knob(4, 13, M.felt), s * 6, 81.6, -30), at(turned([[0, 0], [4, 0], [3, 2], [0, 2.4]], M.brass, 14), s * 6, 81.6, 24));
  const body = group(block(2 * CASE, 10, FRONT - BACK - 28, 0, FLOOR, (FRONT + BACK) / 2, inside), at(front, 0, 0, FRONT - 8), block(2 * CASE, LID - FLOOR, 12, 0, FLOOR, BACK + 6, wood), [-1, 1].map(s => block(7, 104, 300, s * (CASE - 4), FLOOR + 10, -6, inside)), [-1, 1].map(s => at(cap(s), s * 562, 667, 58)));

  // One side board: a wide top that holds the case, a narrow waist and a broad foot on two toes.
  const half = curve([160, 776], [[[161, 720], [161, 660], [160, 606]], [[120, 590], [66, 520], [62, 420]], [[60, 330], [92, 190], [158, 84]], [[186, 44], [190, 2], [160, 0]], [[128, 0], [96, 46], [0, 48]]], 14);
  const cheek = s => { const m = extrude([...half, ...half.slice(0, -1).reverse().map(([z, y]) => [-z, y])], 22, wood); m.geometry.rotateY(-Math.PI / 2); return group(at(m, 0, 0, -6), [-112, 98].map(z => at(turn(slab(11, 5, 138, 4, M.brass), Math.PI / 2, 0, -Math.PI / 2 * s), s * 11, 694, z))); };
  const cheeks = [-1, 1].map(s => at(cheek(s), s * (CASE + 10.7), 0, 0));

  // The lid with its long hinge. The outer half of the cover is folded back and stands up behind the music.
  const lid = group(block(2 * CASE - 6, 14, 128, 0, LID, -98, wood), block(2 * CASE - 6, 11, 22, 0, LID, -20, wood), block(2 * HALF + 16, 24, 25, 0, LID - 25, -11.5, wood), block(2 * CASE - 8, 1.6, 21, 0, LID + 14, -46, M.brass), block(2 * CASE - 8, 1.6, 21, 0, LID + 11, -20.5, M.brass), at(turn(cyl(3.4, 3.4, 2 * CASE - 8, M.brass, 12), 0, 0, Math.PI / 2), CASE - 4, LID + 15, -33),
    many(turned([[0, 0], [2.8, 0], [2, 1], [0, 1.2]], {}, 10), [-46, -20.5].flatMap((z, i) => Array.from({ length: 27 }, (_, j) => [(j - 13) * 44, LID + (i ? 12.6 : 15.6), z])), M.bronze), block(2 * CASE - 50, 62, 11, 0, LID + 14, -156, wood), [-1, 1].map(s => block(38, 14, 2, s * (CASE - 58), LID + 52, -149.6, M.brass)));
  // The desk for the music: three flat bands of steel that share their feet.
  const band = (h, z) => skin(Array.from({ length: 49 }, (_, i) => { const a = (i / 48 - .5) * Math.PI, c = Math.cos(a), s = Math.sin(a), l = Math.hypot(s * h, c * 232), nx = s * h / l, ny = c * 232 / l; return [[-1, -7], [1, -7], [1, 7], [-1, 7]].map(([q, w]) => [232 * s + nx * q, 34 + h * c + ny * q, z + w * .8]); }), M.black, { around: true, ends: true, flip: true });
  const desk = at(group(band(163, 4), band(243, 0), band(337, -4), [-1, 1].map(s => group(at(slab(38, 2.5, 30, 3, M.brass), s * 232, 0, 0), block(15, 36, 24, s * 232, 2.5, 0, M.brass)))), 0, LID + 14.4, -86);

  // The keyboard lies on a frame that stands on four upright leaf springs, so the player can shake it sideways.
  const kb = keyboard(k, { low: LOW, high: HIGH, w: 150 / 7, sharp: 11, front: 104, back: 4, end: -23, head: 38, y: 738, pin: -16, cover: 3, deep: 13, short: { long: 62, high: 9 }, hints: { natural: M.ivory, sharp: M.black, wood: M.spruce } }), keys = group(kb.node);
  const rails = group(block(1040, 10, 14, 0, 700, 88, M.black), block(1040, 18, 16, 0, 700, -16, inside), block(1040, 3, 14, 0, 710, 88, M.felt), block(1052, 24, 3, 0, 706, 107, M.black), [-505, -170, 170, 505].map(x => block(26, 9, 92, x, 700.4, 36, inside)), many(cyl(1.4, 1.4, 14, {}, 8), kb.list.map(q => [q.x, 718, -16]), M.steel));
  const springs = [-505, 505].flatMap(x => [88, -14].map(z => { const s = at(group(block(1.6, 72, 18, 0, 0, 0, M.steel)), x, 629, z); s.foot = block(24, 9, 26, x, 620, z, M.brass); return s; })), frame = group(rails, springs, springs.map(s => s.foot));

  // Below the keys: as many small coils in a row as there are keys.
  const coils = group(block(1050, 5, 20, 0, 660, 36, M.black), many(cyl(5, 5, 2, {}, 10), Array.from({ length: 84 }, (_, i) => ringX(LOW + i)).flatMap(x => [[x, 665, 36], [x, 683, 36]]), M.cane), many(cyl(4.1, 4.1, 16, {}, 12), Array.from({ length: 84 }, (_, i) => [ringX(LOW + i), 667, 36]), M.copper));

  // The brass strip under the ring: a hollow for each white note, a small stud for each black one.
  const strip = group(block(1052, 8, 32, 0, 704, 124.4, shade(M.bronze, -.12)), [[[[0, 0], [3.3, 0], [3.3, .35], [0, .35]], M.black], [[[3.2, 0], [5.2, 0], [4.7, .8], [3.6, .8]], M.brass]].map(([o, hint]) => many(turned(o, {}, 14), kb.list.filter(q => !q.black).map(q => [ringX(q.n), 712, 122]), hint)), many(turned([[0, 0], [2, 0], [1.4, 1.6], [0, 2]], {}, 10), kb.list.filter(q => q.black).map(q => [ringX(q.n), 712, 122]), M.brass));

  // The ribbon is a loop over four small wheels in the corners.
  const { r, end, front: ZF, back: ZB } = LOOP, loop = q => [[1, 1, 0], [1, -1, 1], [-1, -1, 2], [-1, 1, 3]].flatMap(([x, z, i]) => Array.from({ length: 9 }, (_, j) => { const a = (i + j / 8) * Math.PI / 2; return [x * end + q * Math.sin(a), (z > 0 ? ZF - r : ZB + r) + q * Math.cos(a)]; })), out = loop(r + 1);
  const strap = skin([...loop(r), loop(r)[0]].map(([x, z], i) => { const [u, v] = out[i % out.length]; return [[x, -4.5, z], [u, -4.5, v], [u, 4.5, v], [x, 4.5, z]]; }), M.grey, { around: true }), spool = turned([[0, -7], [r + 3, -7], [r + 3, -5.6], [r - .5, -5], [r - .5, 5], [r + 3, 5.6], [r + 3, 7], [4, 7], [3, 9], [0, 9]], M.nickel, 28).geometry, wheels = [-1, 1].flatMap(s => [ZF - r, ZB + r].map(z => at(k.mesh(spool, M.nickel), s * end, 0, z))), ribbon = at(group(strap, wheels), 0, LOOP.y, 0);
  // The ring for the forefinger: two hoops that four bars join, on a small clamp that holds the ribbon. The finger comes from above and from the front.
  const hoop = y => turned([[10.4, y], [12.2, y], [12.2, y + 2.4], [10.4, y + 2.4]], M.silver, 30), ring = group(at(turn(group(hoop(-5), hoop(3.6), many(box(1.2, 6.4, 3.4, {}), [0, 1, 2, 3].map(i => { const a = (i + .5) * Math.PI / 2; return [11.4 * Math.sin(a), -2.7, 11.4 * Math.cos(a), a]; }), M.silver)), .75, 0, 0), 0, 730, 125), block(24, 10, 3, 0, 722, 124.6, M.brass));

  // The ribbon capacitor: the back run goes between two rows of soft metal teeth, one pair for each half tone. They are bent a little to tune the notes.
  const teeth = Array.from({ length: 84 }, (_, i) => ringX(LOW + i)), wobble = i => 1.6 * Math.sin(i * 2.4) * Math.sin(i * .7), comb = s => group(many(box(10.6, 30, .9, {}), teeth.map((x, i) => [x, -14, s * (4.6 + wobble(i + 40 * s) * .6)]), M.steel), block(1052, 9, 11, 0, -22, s * 9.5, M.black)), capacitor = at(group(comb(1), comb(-1), block(1072, 1.6, 36, 0, -24, 0, M.nickel), [-1, 1].map(s => block(1072, 14, 1.4, 0, -24, s * 17.6, M.nickel))), 0, LOOP.y, ZB);

  // The drawer for the left hand. It is open, as for playing.
  const OUT = 104, TOP = 670, dz = FRONT + OUT - 62, drawer = group(block(DR.w - 4, DR.high - DR.low, 15, 0, DR.low, FRONT + OUT - 7, wood), block(DR.w - 14, 8, 178, 0, DR.low + 2, dz - 42, inside), [-1, 1].map(s => block(8, 44.5, 178, s * (DR.w / 2 - 11), DR.low + 10, dz - 42, inside)), extrude([[-98, -64], [98, -64], [98, 50], [-98, 50]], 3, M.black, [[[49, -24], [67, -24], [67, 46], [49, 46]]])); { const p = drawer.children.at(-1); p.geometry.rotateX(Math.PI / 2); p.position.set(0, TOP - 1.5, dz - 8); }
  const switches = group([[-72, 40], [-36, 40], [0, 40], [-72, 18], [-36, 18], [0, 18]].map(([x, z]) => group(at(slab(33, 1.6, 19, 4, M.steel), x, TOP, dz - z), at(knob(4.4, 11, M.felt), x + 7, TOP + 1.6, dz - z), at(turned([[0, 0], [4, 0], [3, 2], [0, 2.4]], M.brass, 14), x - 8, TOP + 1.6, dz - z))), at(slab(84, 1.6, 22, 4, M.steel), -22, TOP, dz + 14), [-54, -33, -12, 9].map(x => group(at(knob(3.4, 10, M.felt), x, TOP + 1.6, dz + 19), at(turned([[0, 0], [3, 0], [2, 2], [0, 2]], M.brass, 12), x, TOP + 1.6, dz + 8))), at(slab(16, 1.6, 34, 4, M.steel), 82, TOP, dz - 22), at(knob(4.4, 12, M.ivory), 82, TOP + 1.6, dz - 16));
  // The intensity key on its leaf spring, and the bag of powder that it presses.
  const KX = 58, lever = group(at(slab(14, 11, 52, 3, M.cane), 0, 6, 0), block(9, 3, 66, 0, 2, -8, M.steel), at(cyl(3, 3, 22, M.brass, 12), 0, -19, 14)), press = group(at(turned([[0, 0], [2.4, 0], [2.4, 26], [0, 26]], M.steel, 10), 0, -24, -36), lever); press.position.set(KX, TOP, dz + 10);
  const pad = turned([[0, 0], [7, 0], [9.4, 2], [10, 5], [9.4, 8], [7, 10], [0, 10]], M.leather, 24), bag = at(pad, KX, TOP - 35, dz + 24), powder = group(bag, at(turned([[0, 0], [14, 0], [14, 3], [0, 3]], M.copper, 28), KX, TOP - 38.2, dz + 24), block(34, 3, 40, KX, TOP - 41.4, dz + 18, M.cane));

  // The circuit, in the order of the museum's photo. From the left: two closed boxes, two metal tubes with their transformers, the output tube that lies on its side, a flat box, two tubes with a mirror, and the power supply.
  const Z = -112, PAN = FLOOR + 44, tin = (w, h, d, x, y, hint, q = 5) => at(slab(w, h, d, q, hint), x, y, Z), metalTube = x => at(turned([[0, 0], [17, 0], [17, 9], [15, 12], [14, 62], [10, 67], [5, 68], [5, 75], [0, 76]], M.black, 24), x, PAN, Z - 14), iron = x => group(tin(44, 70, 40, x, PAN, M.black, 8), tin(30, 6, 48, x, PAN + 70, M.brass, 3));
  const lying = at(turn(group(turned([[0, 0], [21, 0], [21, 32], [0, 32]], M.black), turned([[0, 32], [18, 32], [20, 40], [26, 54], [27, 62], [27, 82], [25, 90], [18, 100], [16, 106], [15, 114], [10, 119], [0, 121]], { ...M.nickel, tone: .93 })), 0, 0, -Math.PI / 2), -138, PAN + 26, Z), ballTube = x => at(group(turned([[0, 0], [16, 0], [16, 30], [0, 30]], M.black, 20), at(k.ball(28, M.steel, 28), 0, 56, 0)), x, FLOOR + 40, Z);
  const circuit = group(tin(404, 32, 88, -339, FLOOR + 11, M.lightGrey), tin(90, 66, 74, -492, PAN, M.nickel), tin(98, 66, 74, -360, PAN, M.nickel), metalTube(-284), metalTube(-203), iron(-244), iron(-164), lying, tin(114, 62, 74, 66, FLOOR + 11, M.lightGrey), tin(126, 28, 88, 188, FLOOR + 11, M.lightGrey), ballTube(156), ballTube(222), tin(78, 104, 84, 298, FLOOR + 11, M.grey, 12), many(cyl(11, 11, 80, {}, 20), [[354, FLOOR + 11, Z + 18], [378, FLOOR + 11, Z + 18]], M.nickel), at(turned([[0, 0], [17, 0], [17, 9], [15, 12], [14, 62], [10, 67], [0, 68]], M.black, 24), 366, FLOOR + 11, Z - 18), tin(98, 122, 88, 438, FLOOR + 11, M.grey, 14));

  // The palme. Its body is a thin box with the shape of a leaf on a foot; each face carries twelve strings. The outline is read from two photos of the front, [x, y] of the right side.
  const place = o => { o.rotation.y = PALME.turn; return at(o, ...PALME.at); }, flow = (pts, n) => smooth(pts.map(([x, y]) => [x, y, 0]), n).map(p => [p.x, p.y]), both = p => [...p, ...p.slice(1).reverse().filter(([x]) => x > 1e-6).map(([x, y]) => [-x, y])];
  /** A closed outline that runs clockwise, d millimeters farther in. */
  const inset = (p, d) => p.map(([x, y], i) => { const a = p.at(i - 1), b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x + (b[1] - a[1]) / l * d, y - (b[0] - a[0]) / l * d]; });
  const leaf = flow([[0, 833], [31, 815], [72, 782], [107, 747], [140, 705], [168, 660], [192, 610], [208, 560], [217, 510], [218, 462], [211, 408], [198, 350], [181, 305], [163, 272], [143, 248], [112, 219], [72, 189], [42, 166], [23, 151]], 56), foot = flow([[168, 283], [166, 272], [150, 239], [136, 203], [126, 159], [121, 108], [118, 50], [115, 0]], 20);
  const hull = both([...leaf.filter(([, y]) => y > 285), ...foot]), face = both([...leaf, [0, 148]]), arch = both([...curve([0, 452], [[[24, 426], [44, 396], [43, 360]], [[42, 330], [36, 306], [26, 291]]], 10), [0, 291]]), line = (o, d, w) => extrude(inset(o, d), .8, M.rosewood, [inset(o, d + w)]);
  // The boards of the foot meet in the middle, below the point of the leaf.
  const wing = s => { const pts = [...foot, [.4, 0], [.4, 70], [3, 90], [8, 110], [17, 133], [24, 148], [43.5, 164.5], [73.5, 187], [113.5, 217.5], [144.5, 246.5], [163.5, 268]].map(([x, y]) => [x * s, y]); return at(extrude(s < 0 ? pts.reverse() : pts, 6, M.maple), 0, 0, 55.4); };
  const path = (i, s, side = 1) => { const [p, b] = STRINGS[i]; return [[p[0] * s, p[1], 62], [b[0] * s, b[1], 67.5], [(i + .5) * GAP * s, BRIDGE + 4, 69], [(i + .5) * GAP * s * .9, 11, 63]].map(([x, y, z]) => [x, y, z * side]); }, each = f => STRINGS.flatMap((_, i) => [-1, 1].flatMap(s => f(i, s))), strung = side => k.weld(group(each((i, s) => path(i, s, side).slice(1).map((q, j) => k.bar(path(i, s, side)[j], q, 1.1, {}, 6)))), M.steel);
  // A small clear bridge stands under each string, square to it.
  const saddles = z => k.weld(group(each((i, s) => { const [p, b] = path(i, s); return at(turn(at(box(20, 6, 9.6), 0, -3, 0), 0, 0, Math.atan2(b[0] - p[0], p[1] - b[1])), b[0], b[1], z); })), M.pearl), tails = z => block(80, 8, 9, 0, 6, z, M.black);
  const palmeBody = place(group(extrude(hull, 104, M.maple, [inset(hull, 6)]), at(extrude(hull, 5, M.spruce), 0, 0, -55), at(extrude(inset(hull, 6.5), 1, shade(M.walnut, -.12)), 0, 0, -51.8), wing(1), wing(-1), block(64, 90, 1, 0, 74, 50, M.hollow), strung(-1), saddles(-62.3), tails(62), tails(-62)));
  const palmeBoard = place(group(at(extrude(face, 5, M.spruce, [arch]), 0, 0, 55), at(line(face, 5, 1.8), 0, 0, 57.8), at(line(arch, -7, 1.8), 0, 0, 57.8), saddles(62.3)));
  // Each string has a pin at the edge and a small screw joint that tunes it.
  const joint = (i, s) => { const [p, b] = path(i, s), at = t => p.map((v, q) => v + (b[q] - v) * t); return k.bar(at(.3), at(.3 + 15 / Math.hypot(p[0] - b[0], p[1] - b[1])), 3, {}, 8); };
  const palmeStrings = place(group(strung(1), k.weld(group(each(joint)), M.brass), many(cyl(3.4, 3.4, 12, {}, 10).geometry.rotateX(Math.PI / 2), each((i, s) => [[STRINGS[i][0][0] * s, STRINGS[i][0][1], 58]]), M.black)));
  const rocker = at(group(upright(at(cyl(6, 6, 130, M.steel, 16), 0, -65, 0)), [-66, 66].map(z => block(86, 7, 5, 0, -3.5, z, M.black)), upright(at(cyl(20, 20, 26, M.copper, 32), 0, 14, 0))), 0, BRIDGE, 0), magnet = group(upright(at(k.washer(46, 21, 24, M.iron, 40), 0, -20, 0)), upright(at(k.washer(46, 9, 6, shade(M.iron, .14), 40), 0, -27, 0))); magnet.position.y = BRIDGE; const motor = place(group(rocker, magnet));
  const world = ([x, y, z]) => { const c = Math.cos(PALME.turn), s = Math.sin(PALME.turn); return [mm(x * c + z * s + PALME.at[0]), mm(y), mm(-x * s + z * c + PALME.at[2])]; };

  const HOME = ringX(midi('A4')), state = { note: null, from: HOME, x: HOME, low: LOW };
  /** The keyboard moves sideways by d millimeters, and its springs lean with it. */
  const sway = d => { keys.position.x = mm(d); rails.position.x = d; for (const s of springs) s.rotation.z = -d / 72; };
  const squeeze = d => { lever.position.y = -d; bag.scale.y = 1 - Math.max(0, d - 4) * .09; };
  const act = (note, t = 0) => {
    if (note !== state.note) { kb.press(state.low, 0); state.from = note == null ? HOME : state.x; state.note = note; }
    if (note == null) { state.x = HOME; ring.position.x = HOME; sway(0); squeeze(0); rocker.position.z = 0; return; }
    state.low = note; kb.press(note, 7 * ease(0, .06, t)); const goal = ringX(note), shake = ease(.35, .8, t) * Math.sin(2 * Math.PI * 5.5 * (t - .35)), loud = ease(.03, .2, t);
    state.x = state.from + (goal - state.from) * ease(0, .16, t); ring.position.x = state.x + shake * 3; sway(shake * 7); squeeze(loud * (6.4 + .9 * Math.sin(t * 1.6))); rocker.position.z = 1.5 * loud * Math.sin(2 * Math.PI * 7 * t);
  };
  act(null);
  // The string of the palme that answers best has the same name as the note. A high note makes it swing in parts.
  const answer = n => { const i = ((n - FIRST) % 12 + 12) % 12; return { i, note: FIRST + i, k: clamp(Math.round(2 ** ((n - FIRST - i) / 12)), 1, 16) }; };
  const wave = n => { const { i, k } = answer(n), s = i % 2 ? 1 : -1, [, a, b] = path(i >> 1, s); return [{ on: 'Palme strings', kind: 'string', k, pts: Array.from({ length: 25 }, (_, j) => world(a.map((v, q) => v + (b[q] - v) * j / 24))), dir: [Math.cos(PALME.turn), 0, -Math.sin(PALME.turn)], size: .026 / (1 + (k - 1) * .12) }]; };
  const say = n => { const f = Math.round(hz(n)); return `Press the key, or slide the ring to ${Math.round((n - LOW + .5) * STEP / 10)} cm from the left end. The two circuits then differ by ${f.toLocaleString('en-US')} swings in a second. In the palme, the string ${pretty(answer(n).note)} answers.`; };

  const aside = d => [260 + d * Math.sin(PALME.turn), 0, d * Math.cos(PALME.turn)], part = (name, note, node, explode, more = {}) => ({ name, note, node, explode: (Array.isArray(explode[0]) ? explode : [explode]).map(e => e.map(mm)), ...more }), parts = [
    part('Case', 'Holds the works. The two black blocks at its ends cover the wheels of the ribbon.', real(body), [0, 0, 0]),
    part('Side boards', 'The case hangs between them. They come off for a trip.', real(cheeks[1]), [150, 0, 0]),
    part('Lid', 'Closes over the keys. Open, it carries three bent bands for the music.', real(lid, desk), [0, 610, 0]),
    part('Keyboard', 'Sets the pitch. Shake it sideways and the note trembles.', group(keys), [0, 370, 0]),
    part('Key frame', 'Four upright springs let the whole keyboard move from side to side.', real(frame), [0, 255, 0]),
    part('Key coils', 'Each key takes another part of this row into the circuit.', real(coils), [0, 170, 0]),
    part('Marker strip', 'The finger feels where each note is: hollows and studs.', real(strip), [0, 50, 200]),
    part('Ring', 'The forefinger wears it and slides to any pitch.', real(ring), [0, 90, 250]),
    part('Ribbon', 'Moves with the ring. It has more and more copper threads toward one end.', real(ribbon), [0, 480, 0]),
    part('Ribbon capacitor', 'Two rows of soft metal teeth behind the keys. The copper between them sets the pitch.', real(capacitor), [0, 400, -110]),
    part('Drawer', 'The place of the left hand. Its red buttons choose the tone color and the loudspeaker.', real(at(group(drawer, switches), DR.x, 0, 0)), [0, 0, 260]),
    part('Intensity key', 'No sound without it. The deeper it goes, the louder the note.', real(at(press, DR.x + KX, TOP, dz + 10)), [40, 120, 290]),
    part('Powder bag', 'A leather bag with a powder that lets more current pass when it is pressed.', real(at(powder, DR.x, 0, 0)), [60, -90, 330]),
    part('Circuit', 'Tubes and transformers. Two circuits swing far above hearing, and their difference is the note.', real(circuit), [0, -400, 0]),
    part('Palme body', 'A loudspeaker made like a string instrument. Its back has strings too.', real(palmeBody), aside(-170)),
    part('Palme board', 'Thin wood that gives the sound of the strings to the air.', real(palmeBoard), aside(20)),
    part('Palme strings', 'Twelve strings, one for each half step. They ring on after the note.', real(palmeStrings), aside(210)),
    part('Palme motor', 'A coil in a magnet shakes the bridge, and the bridge shakes the strings.', real(motor), [580, 0, 0]),
    part('Left board', '', real(cheeks[0]), [-260, 0, 0], { n: 2, call: false }),
  ];
  return Object.assign(k.assembly({ id: 'ondes-martenot', name: meta.name, parts, dims: [1.32, 1.15, .96] }), { play: { low: LOW, high: HIGH, middle: midi('A4'), act, wave, say } });
};
