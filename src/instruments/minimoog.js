// Minimoog, model D of the early 1970s. Measures in millimeters. The case is 727 wide and 435 deep (Analogue Haven, after the maker). Its sides go from 128 at the panel down to 95 at the front,
// the white keys lie at 102 and the black ones at 112, on feet of 12 (an owner on the Moog forum). The slope of the panel (42 degrees), the depth of the metal box behind it, the bar of wood, the sockets, the prop and the front edge of the keys
// are measured in photos of the instrument of a museum (SMEM, Fribourg) with a camera fitted to the case. The places on the panel come from a photo straight from the front, the holes for tuning from a drawing in the manual of 1972, and the pieces on the boards from photos of the open instrument.
import { hz, midi } from '../core/music.js';
import { T, group } from '../core/kit.js';
import { M, shade, sounding } from '../core/materials.js';
import { RED, across, block, clamp, copies, eased, fan, jacks, keys, knobs, level, marks, mix, mm, oblong, pieces, pointer, presser, rockers, run, soft, ticks, trace, turned, voice, wire } from './build/synthesizers.js';

export const meta = {
  id: 'minimoog', name: 'Minimoog',
  caption: 'A whole synthesizer in one wooden case. Press a key: the lines above the panel show the wave of the oscillators, their sum, and what the filter and the amplifier make of it.',
  view: {},
};

const { sin, cos, PI } = Math, WIDE = 727, HALF = 344, HINGE = [126, -12], TILT = 42 * PI / 180, LOW = 41, HIGH = 84; // the lowest key sounds F2 when the range is 8 feet
const wood = shade(M.varnish, .06), dark = { ...M.black, tone: .1 }, sheet = shade(M.silver, -.1);
const X = px => px * .53125 - 340, Z = py => (py / 327 - 1) * 174, on = (...at) => at.map(([x, y, a]) => [X(x), Z(y), a]);
/** Puts pieces that are drawn on the flat panel at their place on the panel that stands up. */
const upright = (...c) => { const g = group(group(...c)); g.children[0].rotation.x = TILT; g.children[0].position.set(0, mm(HINGE[0]), mm(HINGE[1])); return g; };
const UP = d => [0, mm(d * sin(TILT)), mm(-d * cos(TILT))], OUT = d => [0, mm(d * cos(TILT)), mm(d * sin(TILT))], plus = (...v) => [0, 1, 2].map(i => v.reduce((s, q) => s + q[i], 0));

export default k => {
  // The case: two sides, a front board with a step, a low back, and a black board below. A metal plate props the panel up.
  const side = [[217, 24], [217, 95], [-4, 128], [-217, 128], [-217, 24]], feet = [[-330, 190], [330, 190], [-330, -190], [330, -190]].map(([x, z]) => [x, 0, z]), prop = level([[-38, 0], [38, 0], [38, 112], [27, 124], [-27, 124], [-38, 112]], 0, 2, sheet); prop.rotation.x = -.3; prop.position.set(0, mm(27), mm(-195));
  const box = group([-1, 1].map(s => across(eased(side, 3), s * 363.5, s * 344.5, wood)), across([[210, 24], [210, 74], [205, 78], [184, 78], [184, 70], [191, 70], [191, 24]], -344.4, 344.4, wood), block(706, 12, 416, dark, 0, 12.4, 0), block(688, 71, 14, shade(wood, -.06), 0, 24.4, -205), copies(turned([[0, 0], [9, 0], [10, 12.4], [0, 12.4]], {}, 16), feet, M.rubber), prop);

  // 44 keys from F to C. They turn on a hinge below the wooden strip.
  const hints = { white: M.ivory, black: M.ebony, arm: M.steel }, board = keys({ low: LOW, high: HIGH, w: 23.4, x0: -HALF + 79, front: 192, back: 34, head: 50, deep: 14, hinge: [90, -5], top: 102, sharp: { wide: 10.4, long: 92, tall: 10, drop: 4 }, hints }), press = presser(board, 9);
  const frame = group(board.node, block(612, 3, 24, M.iron, 39, 70, 158), block(612, 6, 10, M.felt, 39, 73, 158), block(612, 14, 10, sheet, 39, 80, -5), block(612, 3, 30, sheet, 39, 71, 12));
  const wires = Array.from({ length: 44 }, (_, i) => board.x(LOW + i)), contacts = group(block(606, 4, 78, shade(M.boxwood, -.3), 39, 44, 55), copies(k.box(mm(5), mm(5), mm(9), {}), wires.map(x => [x, 48, 36]), M.ivory), copies(k.box(mm(1.3), mm(1.3), mm(52), {}), wires.flatMap(x => [[x - 1.6, 52, 66], [x + 1.6, 52, 66]]), M.gold), [64, 75, 86].map(z => group(k.bar([mm(-262), mm(58), mm(z)], [mm(340), mm(58), mm(z)], mm(1.4), M.gold, 8), copies(k.box(mm(3), mm(10), mm(3), {}), [-262, -112, 38, 188, 340].map(x => [x, 48, z]), M.black))), pieces({ resistor: wires.slice(1).map((x, i) => [(x + wires[i]) / 2, 23]) }).translateY(mm(48)));

  // The controller for the left hand: two wheels, two switches and two sockets on a black plate.
  const wheel = (x, notch) => { const R = 33, n = 72, rim = Array.from({ length: n * 2 }, (_, i) => { const a = i / n * PI, near = notch && Math.abs(a - PI / 2) < .05, r = near ? R - 3 : R - (i % 4 < 2 ? 0 : .9); return [r * cos(a), r * sin(a)]; }), g = group(across(rim, x - 5, x + 5, M.ivory), across(Array.from({ length: 20 }, (_, i) => [6 * cos(i * PI / 10), 6 * sin(i * PI / 10)]), x - 12, x + 12, M.steel)); g.position.set(0, mm(89), mm(145)); return g; };
  const plate = (x0, x1, z0, z1, y0, y1, hint, holes) => level(eased(oblong(x0, x1, z0, z1), 1.5), y0, y1, hint, holes), W0 = -HALF + 2, W1 = -HALF + 76, pitch = wheel(-318, true), mod = wheel(-288);
  const left = group(plate(W0, W1, 50, 201, 104, 107, dark, [oblong(-325, -311, 111, 179), oblong(-295, -281, 111, 179)]), block(74, 29.4, 6, wood, (W0 + W1) / 2, 78.4, 204.4), block(54, 30, 78, M.lacquer, (W0 + W1) / 2, 62, 143), pitch, mod,
    group(jacks([[-331, 73], [-331, 95]], 5), rockers([[-300, 80, 90], [-300, 101, -90]], M.ivory, [17, 8]), copies(turned([[0, 0], [2.2, 0], [1.6, 1.1], [0, 1.4]], {}, 10), [[-337, 110], [-337, 192], [-274, 192], [-274, 106], [-303, 187], [-303, 115]].map(([x, z]) => [x, 0, z]), M.steel)).translateY(mm(107)));
  // The strip slopes down to the player. The hinge of the panel runs along its back edge, and a small black plate sits at the right.
  const strip = group(across([[HINGE[1] + 2, 111], [HINGE[1] + 2, 126], [57, 118], [61, 115], [61, 109], [57, 108]], -344, 344, wood), copies(new T.CylinderGeometry(mm(2.4), mm(2.4), mm(27), 8).rotateZ(PI / 2), Array.from({ length: 24 }, (_, i) => [(i - 11.5) * 28.6, 125.6, HINGE[1] + .5]), M.steel), (() => { const g = group(level(eased(oblong(-41, 41, -15, 15), 2.5), 0, 1.6, dark)); g.rotation.x = .115; g.position.set(mm(262), mm(122.1), mm(24)); return g; })());

  // The front: a black plate with white lines and marks. It carries the frame that holds the boards.
  const line = (x0, y0, x1, y1, w = 1) => (x0 === x1 ? oblong(X(x0) - w / 2, X(x0) + w / 2, Z(y0), Z(y1)) : oblong(X(x0), X(x1), Z(y0) - w / 2, Z(y0) + w / 2)), lines = [line(184, 4, 184, 322), line(463, 4, 463, 322), line(786, 4, 786, 322), line(1062, 4, 1062, 322), line(1217, 4, 1217, 322), line(786, 184, 1062, 184), ...[69, 155, 240].map(y => line(531, y, 561, y)), line(608, 112, 640, 112), line(608, 198, 640, 198)];
  const ROUND = { controllers: [[97, 103, 0], [45, 188, -90], [131, 191, -60]], fine: [[334, 155, 4], [334, 235, -6]], mixer: [[499, 66, 10], [499, 147, 0], [499, 234, -20], [667, 106, -150], [667, 192, -150]], modifiers: [[857, 64, -40], [937, 64, -30], [1022, 64, 40], [857, 147, -120], [937, 147, -30], [1022, 147, -80], [857, 235, -130], [937, 235, 0], [1022, 235, 70]], output: [[1104, 64, 0], [1104, 235, -60]] };
  const RANGE = [[250, 63], [250, 148], [250, 232]], SHAPE = [[420, 62, -18], [420, 148, -18], [420, 233, 54]], STEPS = [-90, -54, -18, 18, 54, 90]; // the ranges LO, 32, 16, 8, 4 and 2 feet; the forms: triangle, mixed, sawtooth, square, wide and narrow pulse
  const face = group(plate(-340, 340, -182, 0, -2, 0, dark), lines.map(l => level(l, .05, .4, M.white)),
    marks([...['controllers', 'mixer', 'modifiers', 'output'].flatMap(g => ROUND[g].flatMap(([x, y]) => ticks(X(x), Z(y), 15, fan(11)))), ...ROUND.fine.flatMap(([x, y]) => ticks(X(x), Z(y), 20, fan(15))), ...[...RANGE, ...SHAPE].flatMap(([x, y]) => ticks(X(x), Z(y), 17.5, STEPS, 4))]),
    [-1, 1].map(s => across(eased([[-184, 0], [-184, -86], [-3, -86], [-3, 0]], 3), s * 340.2, s * 342.6, sheet)), block(680, 2, 24, sheet, 0, -84, -16), block(680, 80, 2, sheet, 0, -84, -5),
    across([[-204, 6], [-176, 6], [-176, .4], [-187, .4], [-187, -15], [-204, -15]], -343.4, 343.4, wood), [-1, 1].map(s => across([[-204, 6], [-176, 6], [-176, -15], [-204, -15]], s * 343.4, s * 350, wood)), copies(turned([[0, 6], [2.6, 6], [2, 7.4], [0, 7.8]], {}, 12), [-306, -102, 102, 306].map(x => [x, 0, -188]), M.steel),
    [[-330, -84], [-60, 178]].flatMap(([a, b]) => [-31, -57].map(y => block(b - a - 20, 9, 9, M.ivory, (a + b) / 2, y - 4.5, -13))));
  const range = RANGE.map(([x, y]) => pointer(X(x), Z(y), 18)), form = SHAPE.map(([x, y, a]) => pointer(X(x), Z(y), a)), blue = shade(M.paint, .1), knob = list => knobs(on(...list));
  const controllers = group(knob(ROUND.controllers), rockers(on([184, 112, -90]), RED), rockers(on([199, 242, 180]), RED)), bank = group(range.map(p => p.node), form.map(p => p.node), knobs(on(...ROUND.fine), { r: 16, h: 17 }));
  const mixer = group(knob(ROUND.mixer), rockers(on([585, 69, 90], [585, 112, -90], [585, 155, 90], [585, 198, -90], [585, 240, 90], [727, 197, 0]), blue), group(turned([[0, 0], [5.4, 0], [5.4, 2.2], [4, 3], [0, 3]], M.black, 18), turned([[0, 2.6], [3, 2.6], [2.2, 4.8], [0, 5.4]], RED, 14)).translateX(mm(X(726))).translateZ(mm(Z(111))));
  const modifiers = group(knob(ROUND.modifiers), rockers(on([784, 69, -90], [784, 107, -90], [784, 148, 90]), RED)), output = group(knob(ROUND.output), rockers(on([1175, 67, 90], [1105, 153, -90]), blue), jacks(on([1175, 237]), 6.6), rockers(on([1245, 239, 0]), M.black, [22, 7]), group(turned([[0, 0], [4.4, 0], [4.4, 1.6], [3.4, 4], [0, 5]], RED, 16)).translateX(mm(X(1245))).translateZ(mm(Z(176))));

  // The boards stand in sockets behind the panel. Their pieces look to the back. When a board has come out, it turns and shows them.
  /** Pieces from a photo: s: millimeters for each point of the picture, [a, b]: its middle. */
  const card = (x, y, w, h, list, trims = []) => { const g = group(level([...eased(oblong(-w / 2, w / 2, -h / 2, h / 2), 1.5)], -1.6, 0, M.board), copies(k.box(mm(1.6), mm(.3), mm(7), {}), run(Math.floor(w / 4), [-w / 2 + 6, h / 2 - 4], [w / 2 - 6, h / 2 - 4]).map(([a, b]) => [a, 0, b]), M.gold), pieces(list), trims); g.position.set(mm(x), mm(y), mm(-18 - h / 2)); const turn = t => { g.rotation.z = PI * (1 - soft((t - .3) / .35)); }; turn(0); return { node: g, turn }; };
  const from = (s, a, b) => (n, p, q, turn = 0) => run(n, [(p[0] - a) * s, (p[1] - b) * s], [(q[0] - a) * s, (q[1] - b) * s], turn), all = (s, a, b, list) => list.map(([x, y, t = 0]) => [(x - a) * s, (y - b) * s, t]);
  const o = from(.218, 550, 285), O = l => all(.218, 550, 285, l), c = from(.23, 565, 312), C = l => all(.23, 565, 312, l);
  const oscillators = card(-207, -57, 246, 128, {
    resistor: [...o(7, [22, 95], [22, 420]), ...o(16, [110, 55], [110, 440]), ...o(17, [190, 55], [190, 515]), ...o(17, [272, 55], [272, 505]), ...o(17, [355, 50], [355, 535]), ...o(17, [458, 50], [458, 500]), ...o(4, [508, 165], [508, 455], 90), ...o(2, [528, 170], [528, 245], 90), ...o(3, [672, 200], [672, 330], 90), ...o(3, [830, 100], [830, 350], 90), ...o(5, [745, 280], [745, 440]), ...o(16, [1078, 48], [1078, 460])],
    transistor: O([[155, 90], [120, 170], [72, 190], [150, 240], [80, 325], [130, 318], [98, 465], [270, 105], [272, 145], [240, 155], [283, 250], [250, 308], [284, 312], [288, 398], [262, 452], [360, 155], [360, 300], [368, 432], [508, 112], [463, 145], [412, 172], [512, 302], [406, 312], [524, 428], [628, 495]]),
    chip: O([[632, 130], [612, 388]]), small: O([[616, 248], [616, 306], [585, 476], [676, 476], [901, 95], [896, 235], [892, 327], [868, 455]]), can: O([[397, 105, 90], [405, 248, 90], [410, 386, 90]]), trimmer: O([[766, 92], [766, 205], [770, 336], [778, 492], [1000, 90], [990, 200], [986, 333]]), film: O([[476, 495, 90], [848, 105, 90], [854, 225, 90], [842, 350, 90]]) },
    [wire([[-52, 1, -48], [-52, 3, -30], [-52, 1, -21]], .7, M.felt, 12), wire([[-52, 1, -14], [-52, 3, 0], [-52, 1, 10]], .7, M.felt, 12), wire([[-16, 1, 7], [-6, 2.6, 7], [4, 1, 7]], .7, M.paint, 12), wire([[-14, 1, 23], [-4, 2.6, 23], [6, 1, 23]], .7, M.paint, 12)]);
  const contour = card(-207, -31, 246, 128, {
    resistor: [...c(9, [92, 236], [92, 440]), ...c(12, [252, 160], [540, 160], 90), ...c(12, [262, 388], [520, 388], 90), ...c(2, [190, 185], [218, 215], 90), ...c(3, [655, 170], [655, 215]), ...c(4, [562, 265], [562, 332]), ...c(2, [655, 355], [655, 390]), ...c(4, [905, 130], [905, 270]), ...c(5, [1000, 140], [1000, 345]), ...c(3, [880, 420], [880, 485]), ...c(2, [745, 545], [715, 565]), ...c(2, [486, 470], [508, 470], 90)],
    transistor: C([[172, 112], [68, 200], [218, 138], [340, 158], [388, 135], [426, 158], [468, 160], [230, 390], [348, 396], [380, 396], [432, 396], [472, 402], [85, 442], [208, 482], [644, 442], [675, 436], [655, 128], [908, 145], [908, 188], [970, 170], [1022, 270], [918, 334]]), can: C([[668, 253], [674, 322]]), film: C([[103, 155], [890, 306], [1022, 362], [96, 494], [160, 365, 90], [1042, 545]]) });
  // The ladder of the filter: four rungs, each with a pair of transistors and a capacitor, and a fifth pair that drives them.
  const rung = i => -58 + i * 27, filter = card(59, -57, 222, 128, {
    resistor: [...[0, 1, 2, 3].flatMap(i => [[rung(i) - 8, 38, 90]]), [52, 38, 90], [-68, 38, 90], ...run(3, [14, -18], [27, -18], 90), ...run(2, [58, -18], [66, -18], 90), [0, 12], [-14, -38], ...run(6, [-100, -52], [-100, 4]), ...run(8, [92, -54], [92, 44]), ...run(5, [74, -54], [74, -34]), ...run(4, [-78, -8], [-78, 12]), ...run(4, [36, -54], [54, -54], 90)],
    transistor: [...[0, 1, 2, 3].flatMap(i => [[rung(i) + 9, 33], [rung(i) + 9, 44]]), [-80, 33], [-80, 44], ...run(4, [42, -30], [42, 0]), [-60, -44], [-50, -48], [100, -10], [100, 14], [80, 22]], rung: [0, 1, 2, 3].map(i => [rung(i), 38, 90]), film: [[32, 16], [52, -18, 90], [78, 4, 90]], can: [[-94, 20, 90], [8, -52], [100, 54]], trimmer: [[-50, -14], [-24, -28], [-90, 42], [12, -36]] });
  const power = card(69, -31, 210, 128, {
    resistor: [...run(12, [-58, -48], [-58, 48]), ...run(4, [-34, -52], [-34, -30]), ...run(9, [-8, -58], [-8, 18]), ...run(10, [18, -52], [18, 20]), ...run(4, [42, -50], [42, -30]), ...run(8, [92, -20], [92, 48]), ...run(3, [66, -44], [66, -28])], transistor: [[-40, -56], [-54, -38], [-8, -48], [-8, -24], [-8, 4], [12, 18], [18, 4], [66, 6], [66, 14], [96, -10], [100, 18], [66, -38]],
    can: [[2, 36], [-2, 50], [-2, 62], [18, -60], [-10, -36], [18, -22], [42, 28], [56, 54], [56, 62]], film: [[-32, 6], [0, -10], [-30, 58], [20, -34], [44, -56], [70, 20], [70, 36]], trimmer: [[-34, -18], [-30, 40], [76, -20]] },
    [-31, 31].map(z => group(block(44, 1.6, 58, shade(M.brass, -.14), -84, 3, z), block(1.6, 26, 58, shade(M.brass, -.06), -106, 3, z))));
  const core = (x, y, z) => { const g = group(across([[-27, -23], [27, -23], [27, 23], [-27, 23]], -11, 11, M.iron), [-1, 1].map(s => level(eased(oblong(s > 0 ? 11 : -25, s > 0 ? 25 : -11, -19, 19), 6), -17, 17, M.black)), block(24, 2, 78, M.iron, 0, -25, 0)); g.rotation.y = .55; g.position.set(mm(x), mm(y), mm(z)); return g; };
  const supply = group(core(266, -36, -108), level(oblong(196, 334, -62, -14), -70, -68, M.board), [[226, 11], [254, 11], [282, 11]].map(([x, r]) => { const m = k.cyl(mm(r), mm(r), mm(38), M.black, 20); m.geometry.rotateX(PI / 2).translate(mm(x), mm(-57), mm(-58)); return group(m, k.at(k.turn(k.cyl(mm(r * .8), mm(r * .8), mm(1), M.silver, 18), PI / 2), mm(x), mm(-57), mm(-20.6))); }), wire([[286, -30, -90], [312, -40, -70], [316, -60, -40]], 1.6, M.felt, 16), wire([[246, -30, -84], [228, -44, -76], [212, -66, -40]], 1.6, M.gut, 16));
  // The upper end of the metal box, seen from behind: control voltages, the sound in and out, three fuses, and power for other devices. When it has come out, it turns and shows its sockets.
  const ends = group(level(oblong(-339, 339, -14, 14), -1.4, 0, sheet), jacks([-301, -278, -254, 0, 23, 46].map(x => [x, 0]), 6.8), copies(turned([[0, 0], [8.4, 0], [8.4, 1.6], [0, 2]], {}, 20), [[-328, 0, 0]], M.black), copies(turned([[0, 0], [8, 0], [8, 3], [6.4, 9], [0, 9]], {}, 16), [[123, 0, 0], [168, 0, 0]], M.black), copies(turned([[0, 0], [8, 0], [8, 3], [6.4, 9], [0, 9]], {}, 16), [[213, 0, 0]], RED), copies(k.box(mm(24), mm(4), mm(16), {}), [[276, 0, 0], [308, 0, 0]], M.black)), way = group(ends); ends.position.set(0, mm(-28), mm(-184)); const face_ = t => { ends.rotation.x = -PI / 2 * (1 - soft((t - .3) / .35)); }; face_(0);
  // A bent sheet. Rubber rings line the holes for the screwdriver.
  const HOLES = [[-294, -138], [-240, -138], [-294, -106], [-240, -106], [-294, -72], [-240, -72], [-240, -42], [53, -79], [0, -49], [190, -52]];
  const cover = group(across([[-185.6, -43], [-185.6, -84], [-182, -87.6], [-16, -87.6], [-16, -86.2], [-181.4, -86.2], [-184.2, -83.4], [-184.2, -43]], -343, 343, sheet), copies(turned([[2.2, 0], [5, 0], [5, 2.6], [4, 3.6], [2.2, 3.6]], {}, 14), HOLES.flatMap(([x, z]) => [[x, -91.2, z], [x, -86.2, z]]), M.grey), copies(turned([[0, 0], [2.2, 0], [2.2, 3.7], [0, 3.7]], {}, 12), HOLES.flatMap(([x, z]) => [[x, -91.3, z], [x, -86.1, z]]), M.hollow), copies(turned([[0, 0], [3, 0], [2.2, 1.6], [0, 2]], {}, 12), [-326, -163, 0, 163, 326].map(x => [x, -86.2, -23]), M.steel));

  // The pictures of the wave float above the panel, and each one belongs to the board that makes it. Three oscillators, their sum, and the sum after the filter and the amplifier.
  const single = [-308, -281, -254].map(z => trace({ x0: -330, x1: -130, z, high: 9, width: 2.6 })), sum = trace({ x0: -96, x1: 104, z: -281, high: 30, width: 3 }), out = trace({ x0: 138, x1: 338, z: -281, high: 30, width: 3 }), waves = [...single, sum, out], show = v => { for (const w of waves) sounding(w.node, v); }; show(false); // a flat gray line while nothing sounds: so the labels leave the place free

  const part = (name, note, node, explode, more) => ({ name, note, node, explode, ...more }), high = [0, mm(210), mm(70)], parts = [
    part('Case', 'Wood, with room for the panel when it lies down.', box, [0, 0, 0]),
    part('Key contacts', 'Each key presses gold springs on two rails, and a chain of 43 resistors turns its place into a voltage.', contacts, [0, mm(70), mm(120)]),
    part('Keyboard', '44 keys, and one note at a time.', frame, [0, mm(200), mm(130)]),
    part('Wheels', 'For the left hand: one bends the pitch, the other one adds vibrato.', left, [mm(-110), mm(200), mm(130)]),
    part('Hinge strip', 'It covers the ends of the keys, and the panel turns on it.', strip, [0, mm(215), mm(40)]),
    part('Front panel', 'It stands up for playing and lies flat in the case for travel.', upright(face), high),
    part('Controllers', 'They set the tuning, the slide between notes, and what the second wheel does.', upright(controllers), OUT(26), { on: 'Front panel' }),
    part('Oscillator bank', 'Three rows for three oscillators: the octave, the fine tuning and the form of the wave.', upright(bank), OUT(26), { on: 'Front panel' }),
    part('Mixer', 'How much of each source goes on to the filter.', upright(mixer), OUT(26), { on: 'Front panel' }),
    part('Modifiers', 'The top row sets the filter. The rows below draw how each note opens and closes.', upright(modifiers), OUT(26), { on: 'Front panel' }),
    part('Output', 'The volume, a tuning tone, and a socket for headphones.', upright(output), OUT(26), { on: 'Front panel' }),
    part('Contour board', 'Two circuits draw the rise and fall of each note.', upright(contour.node), plus(high, UP(170)), { bend: contour.turn }),
    part('Oscillator board', 'Here three buzzing waves begin.', upright(oscillators.node, single.map(w => w.node)), plus(high, UP(310)), { bend: oscillators.turn, aim: oscillators.node }),
    part('Power supply board', 'It keeps the voltage steady and also makes the noise.', upright(power.node), plus(high, UP(170)), { bend: power.turn }),
    part('Filter board', 'The filter cuts the high part of the wave, and the amplifier follows it.', upright(filter.node, sum.node, out.node), plus(high, UP(310)), { bend: filter.turn, aim: filter.node }),
    part('Transformer', 'It turns the power of the wall socket into a low voltage.', upright(supply), plus(high, UP(170), [mm(60), 0, 0])),
    part('Sockets', 'Cables lead out to an amplifier, and in from pedals and other machines.', upright(way), plus(high, UP(300)), { bend: face_, aim: ends }),
    part('Back cover', 'A bent metal sheet. The small holes let a screwdriver through to tune.', upright(cover), plus(high, UP(85), OUT(-330))),
  ];

  // A drawing with a true scale of time shows less than one wave of the lowest note and 20 of the highest, so the number of waves grows with the root of the pitch.
  // What the drawn sound does: the settings of our own synthesis, the same as in the sound of this page. Two sawtooth waves and a pulse, a little out of tune, then the filter with four equal steps.
  const FEET = note => (note < LOW ? 16 : 8), keyOf = note => (note < LOW ? note + 12 : note), sound = voice({ waves: [{ cents: -5, size: .55 }, { cents: 0, size: .5 }, { cents: 6, size: .4, pulse: .22 }], cut: 330, follow: .5, back: 1.8, sweep: 4200 * .85, bright: { a: .003, d: .45, s: .22 }, loud: { a: .004, d: .7, s: .75 } });
  const play = {
    low: midi('F1'), high: midi('C6'), middle: midi('F3'), bends: true, speed: .9,
    act(note, t = 0) {
      if (note == null) { press(null); show(false); for (const w of waves) w.flat(); for (const p of range) p.set(18); return; }
      const f = hz(note), turns = 2 * Math.sqrt(f / 43.65); press(keyOf(note), t); show(true); for (const p of range) p.set(mix(18, FEET(note) === 16 ? -18 : 18, soft(t / .12)));
      sound.set(f, t); single.forEach((w, i) => w.draw(u => sound.one(i, u * turns))); sum.draw(u => sound.sum(u * turns)); const gain = .85 * sound.gain(t); out.draw(u => clamp(gain * sound.out(u * turns), -1.2, 1.2));
    },
    say(note) { const f = hz(note), n = v => Math.round(v).toLocaleString('en-US'); return `Key ${keyOf(note) - LOW + 1} of 44, range knob at ${FEET(note)} feet. Each wave repeats ${n(f)} times in a second. The filter opens to ${n(Math.round(sound.cutoff(f, .003) / 10) * 10)} Hz and closes to ${n(Math.round(sound.cutoff(f, 9) / 10) * 10)} Hz.`; },
  };
  return Object.assign(k.assembly({ id: 'minimoog', name: meta.name, parts, dims: [mm(WIDE), mm(268), mm(435)] }), { play });
};
