// A console organ of 1955 with drawbars, after the type B-3. Measures in millimeters.
// Width 48 3/4 inches: theatreorgans.com, Hammond organ models list. Depth 29 and height 38 1/4 inches with a closed lid, pedalboard 43 1/4 inches at the toes, 31 3/4 at the heels and 32 1/2 deep:
// pages of owners (Graham English Wiki, organforum.com), known only from the excerpts of a web search, and they agree with the photos. Pedals, manuals, drawbars and the place of each wheel: fig. 4, 9, 12, 13, 14 and 24 of the A-100 service manual (theatreorgans.com).
// Case, lid, rack, blocks beside the keys, tablets, switches and motor are read from photos of four organs of this type (Wikimedia Commons) and scaled by the width of the keys.
import { M, shade } from '../core/materials.js';
import { midi, pretty } from '../core/music.js';
import { mm, pivot, rod, spring as coil, spun, wheelOf } from './build/electromechanical.js';
import { across, keyboard, level, prism, round, slab } from './build/pianos.js';
const { sin, cos, PI, min } = Math;
export const meta = {
  id: 'hammond-organ', name: 'Hammond organ',
  caption: 'An organ without pipes: 91 steel wheels make its tones, and the drawbars mix them. Press a key or a letter, and take the organ apart to see which wheels sound.',
  view: {},
};

const HALF = 596, IN = 552, WIDE = 619, FRONT = 345, FLOOR = 555, TOP = 950, KEY = 23.5, LOW = 770, HIGH = 848, STEP = 118, FACE = 312, SHIFT = 97, HINGE = -90, LEG = 566, LOWEST = midi('C2'), HIGHEST = midi('C7');
// The nine drawbars: the name of each, how many wheels it lies above the wheel with the number of the key, and its color. The names are lengths of organ pipes in feet.
const BARS = [['16', 0, 'b'], ['5 1/3', 19, 'b'], ['8', 12, 'w'], ['4', 24, 'w'], ['2 2/3', 31, 'k'], ['2', 36, 'w'], ['1 3/5', 40, 'k'], ['1 1/3', 43, 'k'], ['1', 48, 'w']];
const PITCH = 16.5, SETS = [[-320, [0, 0, 7, 6, 4, 0, 0, 0, 0]], [-150, [8, 8, 8, 0, 0, 0, 0, 0, 0]], [74, [0, 0, 6, 5, 0, 2, 0, 0, 0]], [243, [8, 3, 8, 0, 0, 0, 0, 0, 0]]], DRAWN = SETS[1][1];
/** The wheel that a drawbar takes for a key. Below wheel 13 and above wheel 91 it takes the one an octave higher or lower (electricdruid.net, Foldback). */
const wheelFor = (note, by) => { let w = note - LOWEST + 1 + by; if (w < 13) w += 12; while (w > 91) w -= 12; return w; };
// Where the wheels are: the generator has 24 cells in a row, two for each note name, from the running motor to the starter.
const CELLS = [5, 10, 3, 8, 1, 6, 11, 4, 9, 2, 7, 0], CELL = 32, RIGHT = 298, SHELF = 690, AXLE = SHELF + 58, GEN = -208, ROW = 34;
const placeOf = w => { const { teeth, pair } = wheelOf(w + 23), cell = 2 * CELLS.indexOf(pair) + ([8, 16, 128, 192].includes(teeth) ? 0 : 1); return [RIGHT - (cell + .5) * CELL + (teeth > 16 ? 8 : -8), AXLE, GEN + ([2, 8, 32, 128].includes(teeth) ? -ROW : ROW)]; };

export default k => {
  const { T, many, box, cyl, slab: tile } = k, group = (...c) => k.group(...c.flat(3)), wood = shade(M.walnut, .15), dark = shade(M.walnut, .02), pale = M.maple, both = f => [-1, 1].map(f), S = (...a) => slab(...a);
  const strip = (pts, x0, x1, hint) => across(round(pts), x0, x1, hint), row = (g, list, hint) => many(g, list.map(([x, y, z, ...r]) => [mm(x), mm(y), mm(z), ...r]), hint);

  // The stand: four turned legs, boards near the floor, and a shelf behind for the pedal of the feet.
  const turnedLeg = (x, z) => { const l = [[0, 0], [15, 0], [19, 10], [20, 34], [25, 38], [25, 46], [20, 50], [20, 132], [25, 136], [25, 144], [17, 152], [18, 170], [23, 260], [28, 350], [31, 420], [30, 452], [22, 478], [21, 486], [28, 490], [28, 500], [22, 504], [22, 512], [31, 520], [33, FLOOR], [0, FLOOR]]; return group(spun([x, 0, z], 'y', l, wood, 20), S(x - 25, x + 25, 52, 130, z - 25, z + 25, wood)); };
  const foot = [[-283, 72], [-222, 72, 10], [-212, 22, 8], [-120, 22, 8], [-100, 72, 14], [283, 72], [283, 126], [-283, 126]];
  const legs = group(both(s => both(q => turnedLeg(s * LEG, q * 305))), both(s => strip(foot, s * LEG - 11, s * LEG + 11, wood)), S(-LEG + 12, LEG - 12, 112, 126, -318, -178, wood), S(-LEG + 12, LEG - 12, 40, 112, -192, -178, wood), both(s => rod([s * 52 - 113, 126, -240], [s * 52 - 113, SHELF - 12.4, -240], 9, M.black, 12)));

  // The case: two thick cheeks with a curve, blocks above the front legs, the board behind the knees, the rail in front, the back, and the shelf for the generator.
  const cheek = [[-FRONT, FLOOR], [FRONT, FLOOR], [FRONT, 864, 26], ...Array.from({ length: 9 }, (_, i) => [236 - 86 * sin(i / 8 * PI / 2), 864 + 86 - 86 * cos(i / 8 * PI / 2)]), [142, TOP], [-FRONT, TOP]];
  const caseOf = group(both(s => strip(cheek, s > 0 ? IN : -HALF, s > 0 ? HALF : -IN, wood)), both(s => S(s > 0 ? IN - 38 : -IN, s > 0 ? IN : 38 - IN, FLOOR, 693.6, 262, FRONT - .6, wood)), both(s => S(s > 0 ? IN - 42 : -HALF - 7, s > 0 ? HALF + 7 : 42 - IN, FLOOR + 1, FLOOR + 22, 256, FRONT + 7, dark)), both(s => S(s > 0 ? IN + 10 : -HALF - 7, s > 0 ? HALF + 7 : -IN - 10, FLOOR + 1, FLOOR + 22, -FRONT - 6, 255.6, dark)), S(-IN, IN, 694, 750, 319, FRONT - 3, wood), S(-IN, IN, FLOOR, 694, 150, 168, wood), S(-IN, IN, 676, 694, 168.4, 318, wood), S(-IN, IN, FLOOR, TOP, -FRONT, -FRONT + 12, dark), S(-IN, IN, SHELF - 12, SHELF, -FRONT + 12, -130, dark));
  // The front half of the lid lies on the back half of the top. The board that closes the keys from above stands up behind it, and its last piece hangs down at the back.
  const FOLD = 2 * HINGE - 142, brass = shade(M.brass, -.06), top = group(strip([[-352, TOP, 4], [HINGE, TOP], [HINGE, TOP + 20], [-352, TOP + 20, 4]], -WIDE, WIDE, wood), strip([[FOLD, TOP + 20.4, 4], [HINGE, TOP + 20.4], [HINGE, TOP + 40], [FOLD, TOP + 40, 4]], -WIDE, WIDE, wood), S(-IN + 6, IN - 6, TOP + 24, TOP + 112, FOLD - 17, FOLD - .4, wood), S(-IN + 6, IN - 6, TOP - 78, TOP + 112, -368, -353.4, wood), S(-IN + 12, IN - 12, TOP + 112.2, TOP + 114, -366, FOLD - 2, brass), S(-WIDE + 14, WIDE - 14, TOP + 6, TOP + 34, HINGE + .3, HINGE + 1.8, brass), S(-IN + 1, IN - 1, TOP - 24, TOP - .4, HINGE - 14, HINGE - 1, wood));
  // The rack for the music: a plate that leans back, straight above and a little wider at its foot.
  const LEAN = .6, side = Array.from({ length: 9 }, (_, i) => [355 + 32 * (1 - i / 8) ** 2.4, 250 * i / 8]), plate = prism([...side, ...side.map(([x, y]) => [-x, y]).reverse()], 0, 11, wood); plate.rotation.x = -LEAN; plate.position.set(0, mm(913.4), mm(-6));
  const onRack = z => 913 + (-6 - z) / Math.tan(LEAN), rack = group(plate, strip([[30, 900], [30, 913, 4], [-10, 913], [-10, 910.2]], -404, 404, wood), S(-380, 380, 913.2, 923, 14, 20, wood), both(s => rod([s * 250, TOP + 40.4, -122], [s * 250, onRack(-122) - 2, -122], 5, brass, 10)));

  // Two manuals. The twelve keys at the left end have the colors the other way round: they do not play, they choose a sound and stay down.
  const manual = y => { const front = FACE - (y === HIGH ? STEP : 0), set = { width: KEY, front, head: 50, long: 142, sharp: 90, tall: 11, pin: [y - 14, front - 330], back: front - 200, tail: [[front - 200, y - 3], [front - 200, y - 22]], top: y, wood: shade(M.steel, -.2) }, keys = keyboard({ ...set, low: LOWEST, high: HIGHEST, naturals: M.ivory, sharps: M.black }), choose = keyboard({ ...set, low: 36, high: 47, naturals: M.black, sharps: M.ivory }); keys.node.position.x = mm(SHIFT); choose.node.position.x = mm(SHIFT - 21.5 * KEY - 1); choose.set(47, mm(6.5) / mm(330)); return { front, keys, choose: choose.node, x: n => keys.x(n) + SHIFT }; };
  const ends = [[-IN + 2, SHIFT - 25 * KEY - 2], [SHIFT + 18 * KEY + 1, IN - 2]], bed = (y, f, under) => group(S(-IN + 2, IN - 2, y - 50, y - 33, f - 185, f - 6, M.black), ends.map(([a, b]) => S(a, b, y - 32.6, y + 3, f - 140, f - 2, wood)), under && [S(-IN + 2, IN - 2, y - 64, y - 29.4, f - 3.6, f - 1.6, M.black), S(-IN + 2, IN - 2, y - 79, y - 50.4, f - 34, f - 29, M.black)]), great = manual(LOW), swell = manual(HIGH);
  const lower = group(great.keys.node, bed(LOW, great.front, false)), upper = group(swell.keys.node, bed(HIGH, swell.front, true));
  // Behind the keys run nine bars of metal. Each key can press nine little springs against them.
  const CZ = -30, bars = Array.from({ length: 9 }, (_, i) => HIGH - 57 + i * 5.2), notes = Array.from({ length: 61 }, (_, i) => LOWEST + i), contact = group(S(-498, 526, HIGH - 68, HIGH - 60, CZ - 26, CZ + 18, M.black), S(-498, 526, HIGH - 59.6, HIGH - 8, CZ - 26, CZ - 20, M.black), bars.map(y => rod([-495, y, CZ], [523, y, CZ], 1.3, M.brass, 6)), row(box(mm(3), mm(1), mm(30), {}), notes.flatMap(n => bars.map(y => [swell.x(n), y - 2.6, CZ])), M.copper));

  // Behind the upper manual: a black step with tablets, the knob for the vibrato and 38 drawbars, and above it a board of wood with the two switches for the motors.
  const tab = (x, up) => { const m = k.box(mm(20), mm(6), mm(27), M.ivory), g = k.turn(m, .62 + up * .16); g.position.set(mm(x), mm(HIGH + 13), mm(39)); return g; }, SLOPE = .262, onBoard = (...c) => { const g = k.turn(group(...c), SLOPE); g.position.set(mm(452), mm(916.2), mm(-34)); return g; }, dial = group(spun([0, 0, 0], 'y', [[0, 0], [13, 0], [12, 14], [0, 14]], M.black, 24), S(-1.4, 1.4, 14.2, 15.4, -12, 0, M.ivory)), knobAt = k.turn(dial, .5); knobAt.position.set(mm(-394), mm(HIGH + 9), mm(38));
  const panel = group(strip([[53.6, HIGH + 1.5], [53.6, HIGH + 5.5], [30, HIGH + 10], [26, 890], [-6, 890], [-6, HIGH + 1.5]], -IN + 1, IN - 1, M.black), strip([[27, 890.4], [27, 899], [HINGE + 1, 930], [HINGE + 1, 921]], -IN + 1, IN - 1, wood), [-478, -450, -422].map((x, i) => tab(x, i % 2 ? 1 : -1)), [404, 432, 460, 488].map((x, i) => tab(x, i % 2 ? -1 : 1)), knobAt,
    onBoard(S(-42, 42, 0, 2.4, -27, 27, M.black), both(s => group(spun([s * 16, 2.6, -4], 'y', [[0, 0], [8, 0], [8, 3], [0, 3]], M.nickel, 14), rod([s * 16, 4, -4], [s * 16, 20, -9], 3.6, M.black, 10), both(q => spun([s * 36, 2.4, q * 21], 'y', [[0, 0], [3, 0], [2, 1.4], [0, 1.4]], M.nickel, 8))))));
  const TINT = { b: shade(M.rosewood, .04), w: M.ivory, k: M.black }, pulled = [...SETS.flatMap(([x, list]) => list.map((v, i) => [x + i * PITCH, v, BARS[i][2]])), [19.6, 5, 'b'], [36.1, 3, 'b']];
  const knob = strip([[-8, 0], [8, 0, 1.5], [8, 13, 5], [2, 16, 4], [-8, 14]], -6.2, 6.2, {}), drawbars = group(row(box(mm(7), mm(2.2), mm(150), {}), pulled.map(([x, v]) => [x, HIGH + 20, -44 + v * 7]), M.steel), ['b', 'w', 'k'].map(c => row(knob, pulled.filter(p => p[2] === c).map(([x, v]) => [x, HIGH + 13, 38 + v * 7]), TINT[c])));

  // The pedals fan out from the heel to the toes. The naturals are flat bars of maple, the sharps are stained dark and have a black nose.
  const pedals = Array.from({ length: 25 }, (_, n) => { const c = n % 12, nat = [0, .5, 1, 1.5, 2, 3, 3.5, 4, 4.5, 5, 5.5, 6][c] + 7 * Math.floor(n / 12) - 7; return { u: nat, black: [1, 3, 6, 8, 10].includes(c) }; }), HEEL = 625, TOE = -176, xAt = (u, z) => u * (69.4 - .0247 * (z - TOE)), stain = shade(M.walnut, .08);
  const stick = (u, z0, z1, w0, w1, y0, y1, hint) => level([[xAt(u, z0) - w0, z0], [xAt(u, z0) + w0, z0], [xAt(u, z1) + w1, z1], [xAt(u, z1) - w1, z1]], y0, y1, hint), NOSE = -72, nose = u => { const g = strip([[-60, 0], [60, 0], [60, 24, 8], [22, 44, 30], [-50, 48, 8], [-60, 40, 4]], -8.5, 8.5, M.black), a = -Math.atan((xAt(u, 0) - xAt(u, 100)) / 100); g.rotation.y = a; g.position.set(mm(xAt(u, NOSE)), mm(76.4), mm(NOSE)); return g; };
  const board = group(pedals.map(({ u, black }) => group(stick(u, TOE, HEEL, 11, 9.5, black ? 46 : 58, black ? 76 : 90, black ? stain : pale), black && nose(u))), S(-545, 545, 12, 44, -162, -138, pale), S(-545, 545, 91, 106, -160, -142, pale), both(s => S(s * 540 - 5, s * 540 + 5, 44, 91, -160, -142, pale)), strip([[506, 0], [650, 0], [650, 92, 8], [506, 104, 4]], -403, 403, wood), strip([[444, 122], [498, 122], [498, 142, 12], [444, 146, 16]], -352, 352, pale), both(s => strip([[450, 92], [570, 100], [570, 106, 6], [526, 116, 20], [494, 138, 8], [456, 138, 6]], s * 334 - 10, s * 334 + 10, M.black)));
  const swellPedal = pivot([64, 128, -236], group(S(-62, 62, 0, 14, -46, 60, dark), both(s => strip([[-30, 14.4], [30, 14.4], [10, 106, 8], [-14, 106, 8]], s * 40 - 3, s * 40 + 3, M.iron)), rod([36, 162, -54], [36, 437, -54], 2.5, M.steel, 8)), Object.assign(group(S(-52, 52, 0, 12, -128, 150, shade(M.iron, .1)), S(-47, 47, 12, 16, -122, 144, M.rubber), row(box(mm(88), mm(1.4), mm(5), {}), Array.from({ length: 13 }, (_, i) => [0, 16, -110 + i * 20]), M.iron))));
  swellPedal.children[1].rotation.x = .74; swellPedal.children[1].position.y = mm(112);

  // The generator: 48 short shafts with two wheels each, on both sides of the long drive shaft. Its magnets stick out on both sides.
  const wheels = Array.from({ length: 91 }, (_, i) => placeOf(i + 1)), LEFT = RIGHT - 24 * CELL, centers = Array.from({ length: 24 }, (_, i) => RIGHT - (i + .5) * CELL), lying = (r, h, seg) => { const g = cyl(mm(r), mm(r), mm(h), {}, seg); g.geometry.translate(0, -mm(h / 2), 0).rotateZ(PI / 2); return g; };
  const wall = prism([[-72, 0], [72, 0], [72, 92], [-72, 92]], -.8, .8, {}); wall.geometry.rotateY(PI / 2);
  const chassis = group(S(LEFT - 50, 536, SHELF, SHELF + 7, GEN - 82, GEN + 82, shade(M.steel, -.25)), row(wall, Array.from({ length: 25 }, (_, i) => [LEFT + i * CELL, SHELF + 8, GEN]), M.lightGrey), both(s => S(LEFT - 8, RIGHT + 8, SHELF + 7, SHELF + 34, GEN + s * 74 - 1, GEN + s * 74 + 1, shade(M.steel, -.15))));
  const stand = (r, l) => { const g = cyl(mm(r), mm(r), mm(l), {}, 9); g.geometry.translate(0, mm(30), 0).rotateX(PI / 2); return g; }, tilt = wheels.map(([x, y, z], i) => { const s = Math.sign(z - GEN), a = (i % 48 < 24 ? 1 : -1) * .3; return { x, y, z, s, a }; });
  const magnets = (() => { const make = (g, hint) => { const m = new T.InstancedMesh(g.geometry, null, 91), o = new T.Object3D(); tilt.forEach(({ x, y, z, s, a }, i) => { o.position.set(mm(x), mm(y), mm(z)); o.rotation.set(s > 0 ? -a : PI + a, 0, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; Object.assign(m.userData, { eachId: true, ...hint }); return m; }; return [make(stand(3, 60), shade(M.steel, -.15)), make(stand(8, 14), M.copper)]; })();
  const spin = group(row(lying(25.4, 2, 18), wheels, { ...M.varnish, tone: .74 }), row(lying(16, 3, 14), centers.flatMap(x => [[x, AXLE, GEN - ROW], [x, AXLE, GEN + ROW]]), shade(M.rosewood, -.1)), row(lying(18, 3.6, 16), centers.map(x => [x, AXLE + 9, GEN]), M.brass), [-ROW, ROW].map(z => rod([LEFT - 4, AXLE, GEN + z], [RIGHT + 4, AXLE, GEN + z], 2.4, M.steel, 8)), rod([LEFT - 16, AXLE + 9, GEN], [RIGHT + 8, AXLE + 9, GEN], 3.4, M.steel, 10)), generator = group(chassis, ...magnets);
  // The wheels that sound now: thin rings of color around them. At rest they hide in the shafts.
  const mark = row(lying(27.6, 3.4, 20), BARS.map((_, i) => wheels[i]), M.sound), mark2 = row(box(mm(6), mm(46), mm(8), {}), [[0, HIGH - 36, CZ]], M.sound); spin.add(mark); contact.add(mark2);
  const coilBox = tile(mm(21), mm(26), mm(46), mm(4), {}), filters = group(S(LEFT - 14, RIGHT + 14, SHELF + 106, SHELF + 110, GEN - 76, GEN + 76, M.lightGrey), row(coilBox, Array.from({ length: 48 }, (_, i) => [centers[i >> 1], SHELF + 110, GEN + (i % 2 ? 36 : -36), .5]), shade(M.iron, .25)), S(LEFT - 8, RIGHT + 8, SHELF + 110, SHELF + 116, GEN - 8, GEN + 8, M.black), row(cyl(mm(1.6), mm(1.6), mm(9), {}, 6), Array.from({ length: 96 }, (_, i) => [LEFT + 8 + (i >> 1) * 16, SHELF + 116, GEN + (i % 2 ? 4 : -4)]), M.brass));
  // From the generator to the end: a spring, two flywheels, the motor in its box, and the round scanner with its ring of terminals.
  const AY = AXLE + 9, spiral = (x0, x1, R) => { const m = coil([0, 0], x0, x1, R, 1.4, 7, M.steel, 10); m.geometry.rotateY(PI / 2).translate(0, mm(AY), mm(GEN)); return m; }, turned = (x0, x1, r, hint, seg = 32) => spun([0, AY, GEN], 'x', [[0, x0], [r - 2, x0], [r, x0 + 2], [r, x1 - 2], [r - 2, x1], [0, x1]], hint, seg), scanner = group(turned(482, 524, 56, shade(M.iron, .18), 40), turned(524.2, 530, 12, M.steel), row(lying(4.4, 7, 8), Array.from({ length: 16 }, (_, i) => { const a = (i + .5) / 16 * 2 * PI; return [478.4, AY + 47 * cos(a), GEN + 47 * sin(a)]; }), M.brass));
  const motor = group(rod([307, AY, GEN], [386, AY, GEN], 4, M.steel, 10), spiral(312, 340, 9), turned(340.4, 350, 11, M.steel, 20), [354, 366].map(x => turned(x, x + 7, 42, shade(M.steel, -.06), 36)), S(386, 474, AY - 36, AY + 36, GEN - 37, GEN + 37, M.lightGrey), both(s => S(386 + 44 - 16, 386 + 44 + 16, AY - 16, AY + 16, GEN + s * 44 - 7, GEN + s * 44 + 7, M.copper)), S(410, 446, AY + 36.4, AY + 52, GEN - 14, GEN + 14, shade(M.steel, -.1)), S(380, 526, SHELF + 7.4, AY - 36.4, GEN - 30, GEN + 30, shade(M.steel, -.2)), scanner);
  const SX = LEFT - 34, starter = group(S(SX - 15, SX + 15, AY - 34, AY + 34, GEN - 34, GEN + 34, shade(M.iron, .3)), both(s => group(S(SX - 24, SX + 24, AY - 30, AY - 6, GEN + s * 20 - 9, GEN + s * 20 + 9, M.copper))), turned(SX - 44, SX + 18, 4, M.steel, 10), both(s => S(SX + s * 20 - 2, SX + s * 20 + 2, AY - 9, AY + 9, GEN - 40, GEN + 40, M.brass)), S(SX - 18, SX + 18, SHELF + 7.4, AY - 34.4, GEN - 20, GEN + 20, M.lightGrey));
  const tube = (x, z, r, h) => group(spun([x, 0, z], 'y', [[0, 668], [r + 2, 668], [r + 2, 662], [0, 662]].map(([a, b]) => [a, b - 72]), M.black, 14), spun([x, 0, z], 'y', [[0, 596], [r, 596], [r, 596 + h - 8], [r * .5, 596 + h - 1], [0, 596 + h]], { ...M.white, tone: .9 }, 14));
  const amp = group(S(-190, 170, 566, 590, -300, -170, M.lightGrey), [[-160, -270], [-120, -270], [-80, -270], [-40, -270], [0, -270], [-160, -205], [-120, -205]].map(([x, z], i) => tube(x, z, i > 4 ? 14 : 10, i > 4 ? 62 : 48)), S(60, 130, 590, 646, -270, -205, M.black), S(68, 122, 646, 652, -262, -213, M.iron), S(-60, 10, 590, 634, -232, -186, shade(M.iron, .3)), both(s => S(s * 170 - 16, s * 170 - 6, 590, SHELF - 12, -240, -228, M.lightGrey))); amp.position.x = mm(180);

  const part = (name, note, node, explode, more) => ({ name, note, node, explode: (Array.isArray(explode[0]) ? explode : [explode]).map(e => e.map(mm)), ...more }), U = 330;
  const parts = [
    part('Legs', 'Turned walnut. The boards near the floor hold the pedals in place.', legs, [0, 0, 0]),
    part('Case', 'A desk of walnut. There is no loudspeaker in it.', caseOf, [0, U, 0]),
    part('Top and lid', 'The curved lid folds back when one plays.', top, [-250, U + 700, -100]),
    part('Music rack', 'Holds the sheet music.', rack, [-250, U + 880, -60]),
    part('Lower manual', '61 keys for the left hand. They cannot play louder or softer.', lower, [0, U + 40, 420]),
    part('Upper manual', '61 keys for the melody. Their front is flat, without a lip.', upper, [0, U + 180, 420]),
    part('Preset keys', 'They choose a stored sound. The last two hand over to the drawbars.', great.choose, [0, U + 40, 420], { n: 7 }),
    part('Preset keys', '', swell.choose, [0, U + 180, 420], { n: 7, call: false }),
    part('Busbars', 'Nine bars, one for each partial tone. A key presses nine springs against them.', contact, [0, U + 330, 330], { n: 8 }),
    part('Panel', 'Switches for the vibrato and the percussion, and at the right the two that start the motor.', panel, [0, U + 480, 330], { n: 9 }),
    part('Drawbars', 'Each one mixes a tone of its own into the sound. Farther out is louder.', drawbars, [0, U + 580, 390], { n: 10 }),
    part('Pedalboard', '25 bars of wood for the feet play the bass.', board, [0, 0, 560], { n: 11 }),
    part('Expression pedal', 'Makes everything louder or softer. The keys cannot do that.', swellPedal, [0, 0, 330], { n: 12 }),
    part('Generator', '91 magnets with coils listen to the wheels.', generator, [400, U, -800], { n: 13 }),
    part('Tonewheels', '91 toothed steel wheels turn all the time, one for each tone.', spin, [400, U + 150, -800], { n: 14 }),
    part('Filters', 'Small transformers that take away what is not a pure tone.', filters, [400, U + 310, -800], { n: 15 }),
    part('Motor and scanner', 'The motor turns all wheels. The disc at its end makes the vibrato.', motor, [530, U, -800], { n: 16 }),
    part('Starter', 'A second motor that brings the wheels up to speed.', starter, [270, U, -800], { n: 17 }),
    part('Preamplifier', 'Tubes make the weak currents stronger for the loudspeaker cabinet.', amp, [400, U - 250, -700], { n: 18 }),
  ];

  const O = new T.Object3D(), put = (m, i, x, y, z, on) => { O.position.set(mm(x), mm(y), mm(z)); O.scale.setScalar(on ? 1 : .01); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.instanceMatrix.needsUpdate = true; };
  let down = null;
  const play = {
    low: LOWEST, high: HIGHEST, middle: midi('C4'),
    act(note, t = 0) {
      if (down != null && down !== note) swell.keys.set(down, 0); down = note; const on = note != null; if (on) swell.keys.set(note, 9 / 330 * min(1, t / .04));
      BARS.forEach(([, by], i) => { const lit = on && DRAWN[i] > 0, [x, y, z] = wheels[(lit ? wheelFor(note, by) : 1) - 1]; put(mark, i, x, y, z, lit); }); put(mark2, 0, on ? swell.x(note) : 0, HIGH - 36, CZ, on);
    },
    say(note) {
      const on = BARS.map(([foot, by], i) => ({ foot, w: wheelFor(note, by), out: DRAWN[i] })).filter(b => b.out), name = b => `the ${b.foot} foot bar takes wheel ${b.w} (${pretty(b.w + 23)})`;
      return `The key closes nine switches, and three drawbars are out: ${on.slice(0, -1).map(name).join(', ')}, and ${name(on.at(-1))}. The other six bars are pushed in and stay silent.`;
    },
  };
  play.act(null); return Object.assign(k.assembly({ id: meta.id, name: meta.name, parts, dims: [1.24, 1.12, 1.01] }), { play });
};
