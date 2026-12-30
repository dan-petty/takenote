// Roland TR-808, 1980. Width, depth and height, the places of the boards and the pieces on them, and the frequencies and decay times of the voices: Roland, TR-808 Service Notes, 1981. The places of the controls are measured on photos taken straight from above and from the side.
// The front is at +z. Measures in millimeters.
import { M, shade } from '../core/materials.js';
import { at, box, cyl, group, many, revolve, slab, tube, turn, washer, weld } from '../core/kit.js';
import { PI, along, between, block, boxes, cap, chip, circle, clamp, copper, dice, ease, fields, flat, glow, knob, lay, loom, marks, mix, part, pieces, rect, seq, sheet, trace } from './build/beats.js';

export const meta = {
  id: 'tr-808', name: 'TR-808',
  caption: 'A drum machine without any recordings. Hold a field or a letter: the lamps run through the 16 steps of a bar, and the colored line shows how the circuit of this drum rings.',
  view: {},
};
const DARK = shade(M.iron, -.06), FIELD = shade(M.grey, .06), LABEL = shade(M.ivory, -.1), SHEET = shade(M.steel, -.16), CIRCUIT = M.board, COPPER = shade(M.board, .2), BROWN = M.leather, ORANGE = shade(M.copper, .24), BLACK = shade(M.plastic, .03), CHROME = M.nickel;
const STEPS = [shade(M.felt, .16), ORANGE, M.gold, M.white], SLOPE = 6.02 * PI / 180, TOP = 74.4;

// Places on the panel, from a photo of 1000 points with 0.612 mm for each point.
const X = p => (p - 500) * .612, Z = p => (p - 331) * .612, column = i => X(317 + 46.5 * i), key = i => X(304 + 30.93 * i), KEYS = Z(492), ROWS = [Z(187), Z(239.5), Z(290)], SWITCH = Z(308), PLATES = [Z(328.5), Z(288)], LINE = Z(372);
// Places on the main board (all but the last four voices) and on the board of the cymbals, from the drawings in the service notes. The boards hang below the panel.
const mainX = p => (p - 774) * .2963 - 112, mainZ = p => (p - 352) * .2963 - 88, BOARD = -26.6, STEPBOARD = -13;
// The small knobs: [column, row]. The upper row sets the level, the others the tone, the pitch or the decay.
const POTS = [...seq(12, i => [i, 0]), ...[1, 2, 3, 4, 5, 9].map(i => [i, 1]), ...[1, 2, 9, 10].map(i => [i, 2])], SLIDES = [3, 4, 5, 6, 7];
const BIG = [[X(184), Z(208), 8.7, 12.2, 14], [X(258), Z(209), 8.7, 12.2, 14], [X(260), Z(275), 8.7, 12.2, 14], [X(264), Z(362), 6.6, 0, 11], [X(821), Z(370), 8.7, 12.2, 14]], TEMPO = [X(192), Z(344)];

// n: General MIDI, at: the column, other: the switch stands on the upper name, hz: the partials, fades: seconds until one tenth is left, sees: seconds that the red line shows, on: steps in the bar.
const VOICES = [
  { n: 36, name: 'Bass drum', at: 1, hz: [56], fades: .3, sees: .2, on: [0, 7, 10], say: 'The circuit swings 56 times in a second and fades in about 0.3 seconds.' }, { n: 38, name: 'Snare drum', at: 2, hz: [238, 476], fades: .06, sees: .04, on: [4, 12], hiss: .3, say: 'Two circuits ring at 238 and 476 hertz, and hiss stands for the wires.' },
  { n: 42, name: 'Closed hi-hat', at: 11, fades: .05, sees: .05, on: [0, 2, 4, 6, 8, 10, 12, 14], hiss: 1, say: 'Six buzzing tones that do not fit together, and only the high part passes. It fades in 0.05 seconds.' }, { n: 46, name: 'Open hi-hat', at: 10, fades: .45, sees: .45, on: [2, 6, 10, 14], hiss: 1, say: 'The same mix of buzzing tones as the closed hi-hat, but it takes 0.45 seconds to fade.' },
  { n: 39, name: 'Hand clap', at: 7, fades: .1, sees: .12, on: [4, 12], hiss: 1, claps: true, say: 'Hiss in three quick bursts, and then a tail: that sounds like many hands.' }, { n: 56, name: 'Cowbell', at: 8, hz: [540, 800], fades: .05, sees: .025, on: [0, 3, 6, 8, 11, 14], square: true, say: 'Two square tones of 540 and 800 hertz sound at the same time.' },
  { n: 37, name: 'Rim shot', at: 6, hz: [455, 1667], fades: .01, sees: .012, on: [0, 3, 6, 10, 12], say: 'Tones of 455 and 1667 hertz. After a hundredth of a second it is nearly over.' }, { n: 49, name: 'Cymbal', at: 9, fades: .8, sees: .8, on: [0], hiss: 1, say: 'Six buzzing tones pass three filters. Each part fades in its own time, the longest in about 0.8 seconds.' },
  { n: 41, name: 'Low tom', at: 3, hz: [90], fades: .2, sees: .12, on: [0, 3, 14], say: 'The circuit swings 90 times in a second. The small knob below its level sets the pitch.' }, { n: 47, name: 'Mid tom', at: 4, hz: [135], fades: .13, sees: .08, on: [2, 6, 12], say: 'The circuit swings 135 times in a second. The small knob below its level sets the pitch.' }, { n: 50, name: 'High tom', at: 5, hz: [185], fades: .1, sees: .06, on: [0, 4, 10], say: 'The circuit swings 185 times in a second. The small knob below its level sets the pitch.' },
  { n: 64, name: 'Low conga', at: 3, other: true, hz: [185], fades: .18, sees: .08, on: [0, 6, 8], say: 'The switch turns the low tom into a conga: the same circuit now swings 185 times in a second.' }, { n: 63, name: 'Mid conga', at: 4, other: true, hz: [280], fades: .1, sees: .05, on: [3, 7, 11], say: 'The switch turns the mid tom into a conga: the same circuit now swings 280 times in a second.' }, { n: 62, name: 'High conga', at: 5, other: true, hz: [400], fades: .08, sees: .04, on: [2, 5, 10, 13], say: 'The switch turns the high tom into a conga: the same circuit now swings 400 times in a second.' },
  { n: 75, name: 'Claves', at: 6, other: true, hz: [2500], fades: .025, sees: .02, on: [0, 3, 6, 10, 12], say: 'One pure tone of 2500 hertz that fades in 0.025 seconds.' }, { n: 70, name: 'Maracas', at: 7, other: true, fades: .03, sees: .035, on: seq(16, i => i), hiss: 1, say: 'A puff of hiss, only about 0.03 seconds long.' },
];
const LONG = 60 / 108 / 4, NOISE = seq(256, dice(80)).map(v => 2 * v - 1), noise = u => { const i = Math.floor(u) & 255, f = u - Math.floor(u); return mix(NOISE[i], NOISE[(i + 1) & 255], f); };
/** The sound of a voice, 0 to 1 along the red line. */
const curve = v => u => {
  const t = u * v.sees; if (v.claps) return 17 * noise(u * 150) * (t < .03 ? 1 - .85 * (t % .01) / .01 : 10 ** (-(t - .03) / v.fades));
  // The bass drum begins with half a swing at twice the speed.
  const first = v.n === 36 ? .5 / 112 : 0, tone = !v.hz ? 0 : t < first ? Math.sin(2 * PI * 112 * t) : v.hz.reduce((s, hz, i) => { const q = Math.sin(2 * PI * hz * (t - first) + (first ? PI : 0)); return s + (v.square ? Math.sign(q) * .5 : i ? q * .45 : q); }, 0);
  return 15 * 10 ** (-t / v.fades) * (tone + (v.hiss ? v.hiss * noise(u * 150) * (v.hz ? 1 : 1.15) : 0));
};

/** A side panel of black plastic. Its outlines are taken from a photo of the left side: [distance from the rear, height]. s: 1 for the right one. */
function side(s) {
  const face = [[6, 52], [16, 78], [25, 89.4], [297.3, 60.7], [304, 51], [305, 22], [305, 6], [37, 8.6], [0, 28], [0, 36]], low = [[0, 36], [4.6, 51], [305, 22.4], [305, 6], [37, 8.6], [0, 28]], crest = [[14, 34], [19, 43.6], [294, 17.4], [294, 7.5], [39, 10], [14, 21]];
  const FRONT = [[279, 7], [303, 7], [303, 52.5], [297, 60.8], [279, 62.6]]; // the front end reaches in and covers the corner of the panel
  const ring = (pts, x) => pts.map(([z, y]) => [s * x, y, z - 152.5]), inner = face.map(([z, y]) => [z + (152.5 - z) * .014, y - (y > 40 ? 2 : -1)]);
  return group(weld(group(between(ring(face, 231.2), ring(face, 245.6)), between(ring(face, 245.6), ring(inner, 248.4)), between(ring(FRONT, 222.5), ring(FRONT, 231.2))), BLACK), between(ring(low, 246.5), ring(crest, 254), shade(BLACK, .05)));
}

export default k => {
  const rnd = dice(808), slope = (...c) => at(turn(group(c.flat(4)), SLOPE, 0, 0), 0, TOP, 0); // from the flat panel to the slope of the box
  const screw = revolve([[0, 0], [3, 0], [2.6, 1.2], [0, 1.7]], {}, {}, 12), screws = (list, y) => many(screw, list.map(([x, z]) => [x, y, z]), CHROME);

  // The panel: a sheet that is bent down in front and behind, with a hole for each control. The prints lie on it.
  const holes = [...seq(16, i => rect(key(i) - 8, key(i) + 8, KEYS - 13.4, KEYS + 13.4)), rect(X(163), X(230), Z(475), Z(513)), rect(X(802), X(840), Z(476), Z(514)), ...POTS.map(([i, r]) => circle(column(i), ROWS[r], 5.6, 14)), ...[...BIG, TEMPO].map(([x, z]) => circle(x, z, 5, 12)), ...SLIDES.map(i => rect(column(i) - 3.2, column(i) + 3.2, SWITCH - 6.4, SWITCH + 6.4)), rect(X(163), X(193), Z(125), Z(146))];
  const hull = weld(group(slope(flat(rect(-230.4, 230.4, -132, 139), -1.4, 1.4, {}, holes)), along(sheet([[138.4, 59.8], [141.4, 58.2], [142.8, 55], [142.8, 7]], -1.4), -222.4, 222.4), along(sheet([[-146, 35], [-133.8, 86.4], [-131.4, 88.3]], -1.4), -230.4, 230.4)), DARK);
  const bar = (row, list) => list.map(([a, b]) => [X(a), X(b), Z(409.5 + 14 * row), Z(421.5 + 14 * row), 1.6]), grey = fields([...bar(0, [[292, 379], [384, 471], [477, 564], [569, 656], [662, 750], [755, 780]]), ...bar(1, [[292, 471], [477, 656], [662, 780]]), ...bar(2, [[292, 410], [415, 533], [538, 656], [662, 780]]), ...bar(3, [[292, 533], [538, 780]]),
    [X(148), X(243), Z(408), Z(462), 2], [X(148), X(243), Z(464.5), Z(474)], [X(148), X(162), Z(474), Z(514)], [X(231), X(243), Z(474), Z(514)], [X(148), X(656), Z(519.5), Z(536), 2], [X(148), X(243), Z(514), Z(519.7)], [X(788), X(851), Z(408), Z(462), 2], [X(788), X(851), Z(464.5), Z(475)], [X(788), X(801), Z(475), Z(515)], [X(841), X(851), Z(475), Z(515)], [X(662), X(851), Z(519.5), Z(536), 2], [X(788), X(851), Z(515), Z(519.7)]], 0, FIELD);
  // Four rows of notes tell which steps belong together.
  const notes = [seq(16, i => i), [0, 2, 4, 6, 8, 10, 12, 14], [0, 4, 8, 12], [0, 8]].flatMap((r, j) => r.map(i => [key(i), Z(418.4 + 14 * j)])), score = marks(notes.flatMap(([x, z]) => [[x, .5, z, 2.4, .4, 1.7, .4], [x + 1.05, .5, z - 2.6, .5, .4, 5.4]]), M.black);
  const v = (x, a, b) => [X(x), 0, (Z(a) + Z(b)) / 2, .9, .45, Z(b) - Z(a)], h = (z, a, b, w = .9) => [(X(a) + X(b)) / 2, 0, Z(z), X(b) - X(a), .45, w], rules = marks([v(293.7, 163, 400), ...seq(11, i => v(340.2 + 46.5 * i, 163, 322)), v(851.7, 163, 398), h(161.5, 148, 851.7, 1.4), h(403, 148, 851.7, 1.6), h(275.5, 148, 213.6, 1.2), v(213.6, 251, 275.5), h(251, 213.6, 290, 1.2)], M.lightGrey);
  const ticks = marks([...POTS.map(([i, r]) => [column(i), ROWS[r], 11, 7.2, 2.6]), ...BIG.slice(2).map(([x, z, , s]) => [x, z, 8, s || 8, 1.6])].flatMap(([x, z, n, r, long], j) => seq(n, i => { const a = (-150 + 300 * i / (n - 1)) * PI / 180, q = r + 1 + long / 2; return [x + q * Math.sin(a), 0, z - q * Math.cos(a), .7, .45, long, -a]; })), M.lightGrey);
  // Around the first two knobs: frames and lines for the modes in cream and orange, and one plate for each drum that the second knob can choose. From a photo with 0.1 mm for each point.
  const print = (hint, list) => marks(list.map(([a, b, c, d]) => [(a + b) * .05055 - 229.6, 0, (c + d) * .0491 - 106.6, Math.max(.7, (b - a) * .1011), .4, Math.max(.7, (d - c) * .0982)]), hint), frame = (a, b, c, d) => [[a, b, c, c], [a, b, d, d], [a, a, c, d], [b, b, c, d]];
  const modes = [print(LABEL, [...frame(193, 460, 63, 108), [128, 193, 85, 85], [460, 625, 85, 85], [128, 128, 85, 625], [128, 290, 625, 625], [158, 215, 305, 305], [158, 158, 305, 520], [158, 222, 520, 520], ...frame(222, 493, 498, 541)]), print(ORANGE, [...frame(631, 947, 105, 146), [570, 631, 125, 125], [570, 570, 125, 300], [515, 515, 335, 625], [385, 515, 625, 625]]), print(M.lightGrey, frame(395, 537, 132, 201)), marks([[6.2, 16.1], [14.7, 9.8], [17.9, 3.4], [17.9, -3.7], [14.9, -9.9], [6.2, -16.1]].flatMap(([x, z]) => [-1, 1].map(q => [BIG[1][0] - 1.2 + q * x, 0, BIG[1][1] + 1.6 + z, 7.2, .4, 4.3])), LABEL)];
  const arrow = (a, b, z, h, y, hint) => { const q = Math.sign(b - a) * h; return flat([[a, z - h / 2], [b - q * .9, z - h / 2], [b - q * .9, z - h * .72], [b, z], [b - q * .9, z + h * .72], [b - q * .9, z + h / 2], [a, z + h / 2]], y, .3, hint); }, arrows = [arrow(-155.6, -129, 82.8, 5.2, 0, FIELD), arrow(-186, -140, 119, 4.2, .5, DARK), arrow(212, 173, 119, 4.2, .5, DARK)];
  const orange = fields([[X(297), X(762), LINE - .5, LINE + .5]], 0, ORANGE), scale = group(at(washer(29.4, 22.8, .6, FIELD, 48), TEMPO[0], 0, TEMPO[1]), marks(seq(41, i => { const a = (-150 + 7.5 * i) * PI / 180; return [TEMPO[0] + 25 * Math.sin(a), .6, TEMPO[1] - 25 * Math.cos(a), .8, .4, i % 4 ? 1.4 : 3, -a]; }), M.black));
  // One name plate for each voice, and one for the accent. The plate of the voice that sounds turns red.
  const plate = (i, up) => at(slab(26.6, .7, 8.2, .8, LABEL, 3), column(i), 0, PLATES[up ? 1 : 0]), plates = VOICES.map(q => plate(q.at, q.other)), wave = trace([X(297), X(762)], 19, LINE);
  const power = group(at(box(17.6, 2.6, 12, M.black), X(178), -1, Z(135.5)), at(turn(box(16.4, 4, 10.6, shade(M.plastic, .1)), .16, 0, 0), X(178), -.4, Z(135.5)));
  const switches = group(boxes([[X(195), 0, Z(427), 20, .9, 6.2], [X(821), 0, Z(429), 20, .9, 6.2], [X(264), 0, Z(435), 6, .9, 19], [X(196), 0, Z(453), 21, .9, 5.4]], M.black), many(cyl(2.1, 1.7, 7.6, {}, 12), [[X(192), 0, Z(427)], [X(824), 0, Z(429)]], CHROME), many(cyl(1.5, 1.2, 1.5, {}, 10), [[X(184), .8, Z(453)], [X(208), .8, Z(453)], [X(265), 0, Z(482)], [X(265), 0, Z(506)]], STEPS[0]), at(box(4.4, 4, 5, BLACK), X(264), 0, Z(441)));
  const face = group(hull, slope(grey, score, rules, ticks, modes, arrows, orange, scale, plate(0), plates, power, switches, wave.node, screws([[135, 113], [251, 117], [501, 118], [792, 118], [865, 115], [134, 248], [866, 249], [264, 324], [500, 344], [739, 344], [865, 345], [207, 544], [500, 545], [792, 547]].map(([x, z]) => [X(x), Z(z)]), 0)), at(turn(screws([[-175, 0], [0, 0], [175, 0]], 0), PI / 2, 0, 0), 0, 24, 142.8));

  // Big knobs, and the caps of the two buttons.
  const selectors = slope(BIG.map(([x, z, r, skirt, high], i) => at(turn(knob({ r, h: high, skirt, ribs: 18 }), 0, [.3, .5, 1.1, .2, -.5][i], 0), x, .3, z)), at(cyl(4, 3.6, 6, STEPS[0], 16), X(183.5), 0, Z(256))), tempo = slope(at(turn(knob({ r: 14.8, h: 15.5, skirt: 21.6, ribs: 34, foot: 3.6 }), 0, -.25, 0), TEMPO[0], .3, TEMPO[1]));
  const button = (w, x, z) => at(group(at(box(w + 1.6, 5, 21.8, M.black), 0, -5.4, 0), cap(w, 20.6, 7, 1.6, M.gut), at(box(w - 6, .7, 14.6, shade(M.gold, .1)), 0, 7, 0)), x, 1, z), start = button(38.4, X(196.5), Z(494)), buttons = slope(start, button(20.6, X(821), Z(495)));

  // Step keys: a flat place for the lamp behind, and a hollow for the finger in front. The lamps get a glow while a bar runs.
  const one = along([[-12.2, -9], [-12.2, 4.4], [-11.6, 5], [-5.6, 5], [-5, 5.9], [1, 4.4], [7, 3.7], [12, 3.6], [12.2, 3.2], [12.2, -9]], -7, 7, {}), keys = STEPS.map((hint, q) => many(one, seq(4, i => [key(q * 4 + i), 0, KEYS]), hint)), lamps = seq(16, i => at(glow(4.2), key(i), 6.4, KEYS - 8.6));
  const stepKeys = slope(keys, many(cyl(1.7, 1.3, 1.4, {}, 10), seq(16, i => [key(i), 5, KEYS - 8.6]), shade(STEPS[0], -.2)), lamps);
  const stepBoard = slope(flat(rect(-138, 181.6, 74, 131.5), STEPBOARD - 1.6, 1.6, BROWN), boxes(seq(16, i => [key(i), STEPBOARD, KEYS, 14.6, 4, 17]), BLACK), boxes(seq(32, i => [key(i >> 1) + (i % 2 ? 2.6 : -2.6), STEPBOARD, KEYS - 11, 1, 3, 1]), CHROME), copper(seq(8, i => [[-126 + i * 2.6, 126], [-126 + i * 2.6, 121 - i * 1.5], [key(i * 2) - 4, 121 - i * 1.5], [key(i * 2) - 4, KEYS + 9]]), STEPBOARD, M.copper, .8), at(box(36, 5, 6, M.black), -116, STEPBOARD, 127), pieces({ diode: [[key(3) + 9.4, 121], [key(7) + 9.4, 121], [key(11) + 9.4, 121], [key(4) - 9, 121]] }, STEPBOARD), screws([[key(1) + 9, 113], [key(6) + 9, 113], [key(10) + 9, 113], [key(14) + 9, 113], [-133, 78], [176, 78]], STEPBOARD));

  // The main board. The pieces of its seven voices are a part of their own.
  const M1 = BOARD + 1.6, cpu = [mainX(1033), mainZ(955)], rams = [1300, 1346, 1392, 1437].map(p => [mainX(p), mainZ(982)]), pot = (x, z) => POTS.some(([i, r]) => Math.hypot(x - column(i), z - ROWS[r]) < 12.5), slide = (x, z) => SLIDES.some(i => Math.abs(x - column(i)) < 6.5 && Math.abs(z - SWITCH) < 12), VOICE = [-76, 46];
  const outline = [[592, 227], [1502, 227], [1502, 1070], [416, 1070], [416, 313], [592, 313]].map(([x, z]) => [mainX(x), mainZ(z)]), small = lay([mainX(470), mainX(730), mainZ(690), mainZ(960)], ['resistor', 'resistor', 'can', 'diode', null, 'transistor', null], rnd, { free: (x, z) => BIG.every(q => Math.hypot(x - q[0], z - q[1]) > 12) && Math.hypot(x - TEMPO[0], z - TEMPO[1]) > 13 && x < X(243) });
  lay([mainX(690), mainX(925), mainZ(870), mainZ(905)], ['transistor'], rnd, { cell: [6.6, 7], into: small }); lay([mainX(780), mainX(1480), mainZ(812), mainZ(862)], ['can', 'resistor', 'film', 'resistor', null], rnd, { into: small }); lay([mainX(690), mainX(730), mainZ(345), mainZ(650)], ['diode'], rnd, { cell: [6, 4.6], into: small }); lay([mainX(450), mainX(600), mainZ(470), mainZ(610)], ['resistor', 'can', 'film', 'amp', null], rnd, { cell: [10, 9], free: (x, z) => BIG.every(q => Math.hypot(x - q[0], z - q[1]) > 12) && Math.hypot(x - X(183.5), z - Z(256)) > 8, into: small });
  const bus = seq(9, i => [[cpu[0] - 24 + i * 6, cpu[1] - 9], [cpu[0] - 24 + i * 6, mainZ(880) - i * 1.7], [mainX(1290) + i * 5.2, mainZ(880) - i * 1.7], [mainX(1290) + i * 5.2, mainZ(935)]]), down = seq(8, i => [[mainX(705) + i * 3.7, mainZ(1028)], [mainX(705) + i * 3.7, mainZ(1000) - i * 1.6], [cpu[0] - 22 + i * 5, mainZ(1000) - i * 1.6], [cpu[0] - 22 + i * 5, cpu[1] + 9]]), feed = seq(7, i => [[column(1) - 10 + i * 1.8, 49 + i * 1.7], [mainX(1480) - i * 1.8, 49 + i * 1.7]]), left = seq(6, i => [[mainX(620) + i * 2.4, mainZ(330)], [mainX(620) + i * 2.4, mainZ(690)], [mainX(620) + i * 2.4 + 9, mainZ(720)], [mainX(620) + i * 2.4 + 9, mainZ(890)]]);
  const rotary = (x, z) => [at(cyl(13, 13, 3, M.boxwood, 20), x, M1 + 1.6, z), at(cyl(9.6, 9.6, 6, M.brass, 18), x, M1 + 4.6, z), at(cyl(3, 3, 15, CHROME, 12), x, M1 + 10, z)];
  const mainBoard = slope(flat(outline, BOARD, 1.6, CIRCUIT), copper([...bus, ...down, ...feed, ...left], M1, COPPER, .9), marks([...seq(8, i => [column(1) + (i - .5) * 28.458, M1, (VOICE[0] + VOICE[1]) / 2, .8, .2, VOICE[1] - VOICE[0]]), ...VOICE.map(z => [column(4), M1, z, 199.2, .2, .8])], COPPER), BIG.slice(0, 3).map(([x, z]) => rotary(x, z)), [TEMPO, BIG[3]].map(([x, z]) => group(at(cyl(8.4, 8.4, 9, CHROME, 18), x, M1, z), at(cyl(3, 3, 15, CHROME, 12), x, M1 + 9, z))), pieces(small, M1), [[1310, 903], [1412, 903]].map(([x, z]) => at(chip(16, 7.6), mainX(x), M1, mainZ(z))), at(box(38, 9, 22, BLACK), X(196.5), M1, Z(494)), at(box(9, 13, 22, shade(M.steel, -.2)), X(264), M1, Z(435)), at(box(15, 11, 9, shade(M.steel, -.1)), X(195), M1, Z(427)), at(box(32, 3.4, 5, M.ivory), mainX(755), M1, mainZ(1030)),
    along(sheet([[-126, BOARD - 1], [-126, M1 + 11], [-118, M1 + 11]], 1.2), mainX(592), 229, SHEET), along(sheet([[125.4, M1 + 6], [125.4, BOARD - 7], [118, BOARD - 7]], 1.2), mainX(416), 226, SHEET), loom([[mainX(600), M1 + 3, -116], [mainX(700), M1 + 5, -114], [40, M1 + 4, -115], [150, M1 + 5, -114], [214, M1 + 3, -112]], [STEPS[0], M.paint, M.gold, M.white, ORANGE]));
  const computer = slope(at(chip(42, 17.8), cpu[0], M1, cpu[1])), memory = slope(rams.map(([x, z]) => at(turn(chip(18, 7.6), 0, PI / 2, 0), x, M1, z)));

  // The voices: resistors, capacitors and transistors, and no memory for sounds anywhere. One field for each voice, as if cut out of the board.
  const CROWD = ['resistor', 'resistor', 'resistor', 'can', 'film', 'transistor', 'resistor', 'diode'], tile = (i, x0, x1, z0, z1, y = M1) => { const set = lay([x0 + 1, x1 - 1, z0 + 1, z1 - 12], CROWD, rnd, { free: (x, z) => !pot(x, z) && !slide(x, z) && !(Math.abs(x - column(i)) < 7 && Math.abs(z - 20) < 6) }); lay([x0 + 1, x1 - 1, z1 - 9, z1 - 1], ['resistor'], rnd, { cell: [3.6, 9], into: set }); set.resistor.forEach(q => { if (q[1] > z1 - 9) q[2] = PI / 2; }); (set.amp ??= []).push([column(i), 20, 0]); return pieces(set, y); };
  const rim = (x0, x1, z0, z1, y) => { const m = weld(boxes4(x0, x1, z0, z1, y), M.sound); m.visible = false; return m; }, boxes4 = (x0, x1, z0, z1, y) => group([[x0, x1, z0 - 1.6, z0], [x0, x1, z1, z1 + 1.6], [x0 - 1.6, x0, z0 - 1.6, z1 + 1.6], [x1, x1 + 1.6, z0 - 1.6, z1 + 1.6]].map(([a, b, c, d]) => block([a, y, c], [b, y + 6, d])));
  const own = i => [column(i) - 13.4, column(i) + 13.4], rims = {}, dot = glow(4.4), circuits = slope(seq(7, j => { const i = j + 1, [a, b] = own(i); rims[i] = rim(a - .2, b + .2, ...VOICE, M1); return [flat(rect(a, b, ...VOICE), M1 + .3, 1.2, shade(CIRCUIT, j % 2 ? .1 : .03)), tile(i, a, b, ...VOICE, M1 + 1.5), rims[i]]; }), dot);

  // The second board: cowbell, cymbal and hi-hats, and the last stage before the master volume.
  const V = [102.8, 226.5], right = lay([V[0] + 3, V[1] - 4, 50, 116], [...CROWD, 'amp', null, null], rnd, { free: (x, z) => Math.hypot(x - BIG[4][0], z - BIG[4][1]) > 13 && !(x > X(797) && Math.abs(z - Z(495)) < 15) && !(x > X(800) && Math.abs(z - Z(429)) < 8) }), VOICE2 = [-76, 48], jumper = glow(4.4);
  const cymbals = slope(flat([[V[0], -122], [213, -122], [213, -4], [V[1], -4], [V[1], 120], [V[0], 120]], BOARD, 1.6, shade(CIRCUIT, -.08)), [8, 9, 10, 11].map(i => { const a = Math.max(V[0] + .8, own(i)[0]), b = Math.min(212, own(i)[1]); rims[i] = rim(a, b, VOICE2[0], i === 11 ? -8 : VOICE2[1], M1); return [tile(i, a, b, VOICE2[0], i === 11 ? -8 : VOICE2[1]), rims[i]]; }), pieces(right, M1), at(box(20, 9, 20, BLACK), X(821), M1, Z(495)), at(cyl(8.4, 8.4, 9, CHROME, 18), BIG[4][0], M1, BIG[4][1]), at(cyl(3, 3, 15, CHROME, 12), BIG[4][0], M1 + 9, BIG[4][1]), copper(seq(5, i => [[V[0] + 6 + i * 2, 112], [V[0] + 6 + i * 2, 56 + i * 2], [212 - i * 2, 56 + i * 2]]), M1, COPPER, .9), jumper);

  // The small knobs stay on the boards when the panel comes off: a metal can with the resistance, a shaft, and a colored end that points.
  const spots = POTS.map(([i, r]) => [column(i), 0, ROWS[r]]), sliders = SLIDES.map(i => at(box(4.6, 6.4, 5.4, BLACK), column(i), -3, SWITCH + 3)), knobs = slope(many(cyl(8.6, 8.6, 7.4, {}, 16), spots.map(([x, , z]) => [x, M1 + 2, z]), shade(CHROME, -.18)), boxes(spots.map(([x, , z]) => [x, M1 + 1, z + 10.4, 13, 1.6, 6]), M.boxwood), many(cyl(5, 4.7, 26.5, {}, 16), spots.map(([x, , z]) => [x, M1 + 9.4, z]), M.black),
    [[ORANGE, POTS.filter(q => !q[1])], [M.white, POTS.filter(q => q[1])]].map(([hint, list]) => many(weld(group(cyl(3.3, 3.1, .9, {}, 14), at(box(1.4, 1, 3), 0, 0, -3.2))), list.map(([i, r], n) => [column(i), M1 + 35.9, ROWS[r], ((n * 7) % 5 - 2) * .35]), hint)), boxes(SLIDES.map(i => [column(i), M1, SWITCH, 8.4, 17, 21]), shade(M.steel, -.12)), boxes(SLIDES.map(i => [column(i), M1 + 17, SWITCH, 6, 5.4, 12.4]), M.black), sliders);

  // Below: the tray, the power supply, and three small batteries that keep the patterns.
  const feet = [[-196, -116], [196, -116], [-196, 84], [196, 84]], chassis = group(flat(rect(-231, 231, -146, 140), 10, 1, SHEET), block([-231, 9.2, -146.4], [231, 9.9, 140], DARK), block([-231, 11, -146.2], [231, 40, -145.4], DARK), // black outside, bare steel inside
     along(sheet([[139.8, 9.4], [139.8, 22]], 1.4), -222, 222, SHEET), along(sheet([[-146.4, 9.4], [-149, 34]], -1.4), -231, 231, DARK), [-175, 0, 175].map(x => at(turn(cyl(2.7, 2.7, 3, M.brass, 6), PI / 2, 0, 0), x, 24, 138.4)), [-175, 0, 175].map(x => at(box(9, 12, 1.4, SHEET), x, 20, 137)), many(cyl(9.4, 11.4, 9.4, {}, 20), feet.map(([x, z]) => [x, 0, z]), M.rubber), boxes([-1, 1].flatMap(s => [[s * 228, 11, -32.5, 5, 26, 225]]), BLACK));
  const P = [-48, 22, -21], supply = group(flat(rect(P[0] - 68, P[0] + 68, P[2] - 59, P[2] + 59), P[1], 1.6, BROWN), many(cyl(2, 2, 11, {}, 8), [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => [P[0] + x * 62, 11, P[2] + z * 53]), CHROME), at(group([-34, 0, 34].flatMap(x => [at(box(30, 15, 2, shade(M.silver, -.05)), x, 0, 0), at(box(10, 9, 4, M.black), x, 3, 3)])), P[0], P[1] + 1.6, P[2] - 53), pieces({ big: [[P[0] + 34, P[2] - 28], [P[0] + 34, P[2] - 12], [P[0] - 22, P[2] - 24]], can: [[P[0] + 4, P[2] - 24], [P[0] + 14, P[2] - 34], [P[0] - 6, P[2] - 34]], resistor: [[P[0] + 2, P[2] - 8, 1.57], [P[0] + 8, P[2] - 8, 1.57], [P[0] - 5, P[2] - 8, 1.57], [P[0] + 18, P[2] - 12]], diode: [[P[0] - 16, P[2]], [P[0] - 24, P[2]]] }, P[1] + 1.6), at(box(20, 14, 9, shade(STEPS[0], -.1)), P[0] - 46, P[1] + 1.6, P[2] - 18),
    seq(4, i => { const x = P[0] - 40 + [0, 28, 42, 56][i]; return group(at(turn(cyl(2.6, 2.6, 20, M.pearl, 10), PI / 2, 0, 0), x, P[1] + 6, P[2] + 16), boxes([[x, P[1] + 1.6, P[2] + 17, 7, 7, 4], [x, P[1] + 1.6, P[2] + 35, 7, 7, 4]], M.brass)); }), boxes([...seq(8, i => [P[0] - 64, P[1] + 1.6, P[2] - 40 + i * 11, 6, 5, 5]), ...seq(8, i => [P[0] + 64, P[1] + 1.6, P[2] - 40 + i * 11, 6, 5, 5])], CHROME));
  const TR = [-203, 11, -28], transformer = group(at(box(36, 30, 46, shade(M.boxwood, -.12)), TR[0], TR[1] + 4, TR[2]), at(box(22, 38, 32, M.gut), TR[0], TR[1], TR[2]), at(box(37, 34, 12, shade(M.steel, -.1)), TR[0], TR[1] + 2, TR[2]), at(box(46, 1.6, 20, shade(M.steel, -.1)), TR[0], TR[1], TR[2]), loom([[TR[0] + 14, 34, TR[2] - 12], [-170, 42, -52], [-140, 40, -44], [P[0] - 64, P[1] + 7, P[2] - 24]], [M.white, STEPS[0], M.gold]), loom([[TR[0] + 14, 30, TR[2] + 18], [-168, 30, 20], [-120, 26, 44], [P[0] - 64, P[1] + 7, P[2] + 28]], [STEPS[0], M.gold, M.black]));
  const cells = [], B = [128, 11, -49]; for (let i = 0; i < 3; i++) cells.push(at(turn(cyl(7.1, 7.1, 49, shade(M.paint, -.1), 20), 0, 0, PI / 2), B[0] + 23, B[1] + 9, B[2] - 16 + i * 16), at(turn(cyl(2.7, 2.7, 52, M.brass, 12), 0, 0, PI / 2), B[0] + 25, B[1] + 9, B[2] - 16 + i * 16));
  const batteries = group(block([B[0] - 33, 11, B[2] - 28], [B[0] + 33, 12.4, B[2] + 28], SHEET), boxes([[B[0] - 32, 11, B[2], 1.6, 18, 56], [B[0] + 32, 11, B[2], 1.6, 18, 56]], SHEET), cells, tube([[B[0] - 32, 15, B[2] + 24], [76, 14, -8], [56, 16, -6], [P[0] + 66, P[1] + 7, P[2] + 32]], .9, STEPS[0], 24, 5), tube([[B[0] - 32, 15, B[2] + 27], [74, 13, -3], [54, 15, -2], [P[0] + 66, P[1] + 5, P[2] + 35]], .9, M.black, 24, 5));
  // 18 jacks on the rear side: the mix, one for each voice, triggers and foot switches.
  const JACKS = [182, 212, 247, 277, 307, 338, 368, 398, 428, 459, 489, 519, 549, 582, 612, 642, 675, 705].map(p => (500 - p) * .624), LEAN = Math.atan2(12.2, 51.4), jack = weld(group(washer(5.9, 3.2, 3.4, {}, 14), washer(8, 5.8, 1.4, {}, 14))), back = turn(group(many(jack, JACKS.map(x => [x, 0, 0]), CHROME), many(cyl(3.2, 3.2, 1, {}, 12), JACKS.map(x => [x, 0, 0]), M.hollow), at(group(washer(8, 6.6, 3, CHROME, 24), cyl(6.7, 6.7, 1.4, M.black, 20)), -155, 0, 0), at(box(7, 1.6, 12, M.black), -180, 0, 0), boxes(JACKS.map(x => [x, -17, 0, 13, 15, 13]), BLACK), at(box(396, 1.6, 30, BROWN), 18, -19, 0)), -PI / 2 - LEAN, 0, 0), outputs = at(back, 0, 60, -141.6);

  const parts = [
    part('Panel', 'Sheet steel, bent down in front and behind. Each column of knobs belongs to one or two drums.', face, [[0, 120, 0], [0, 520, -260]]),
    part('Tempo knob', 'Turns the clock faster or slower, from a crawl to a rush.', tempo, [[0, 140, 0], [0, 595, -260]]),
    part('Selector knobs', 'They choose the mode, the drum that you write now, and the fills. The one at the right is the master volume.', selectors, [[0, 140, 0], [0, 595, -260]]),
    part('Start button', 'Starts and stops the pattern. The small one at the right calls the fill.', buttons, [[0, 140, 0], [0, 595, -260]]),
    part('Step keys', 'One key for each of the 16 steps. A lamp shows that the drum plays there.', stepKeys, [0, 125, 215]),
    part('Step board', 'Carries 16 switches and tells the computer which one is down.', stepBoard, [0, 60, 215]),
    part('Voice knobs', 'Level, tone, pitch and decay. Five switches change a drum into another one, such as a tom into a conga.', knobs, [0, 325, -110]),
    part('Voice circuits', 'Seven fields with resistors, capacitors and transistors: no recording is here. In the machine they sit on the main board.', circuits, [0, 262, -100]),
    part('Main board', 'Holds the computer and seven of the voices, and joins them all.', mainBoard, [0, 190, -100]),
    part('Computer chip', 'Counts the steps and sends a short pulse to each drum whose turn it is.', computer, [0, 222, -100]),
    part('Memory chips', 'They keep the patterns, not the sounds.', memory, [0, 222, -100]),
    part('Cymbal board', 'Cowbell, cymbal and hi-hats. They share six oscillators that buzz out of tune.', cymbals, [90, 190, -100]),
    part('Outputs', 'One jack for the mix, and one of its own for each drum.', outputs, [[0, 120, 0], [0, 430, -380]]),
    part('Power supply', 'Makes smooth voltages for the chips and the sound circuits.', supply, [0, 62, 0]),
    part('Transformer', 'Brings the voltage of the wall socket down.', transformer, [0, 62, 0]),
    part('Batteries', 'Three small cells feed the memory while the machine is off.', batteries, [0, 62, 0]),
    part('Chassis', 'A steel tray on rubber feet.', chassis, [0, 0, 0]),
    part('Side panels', 'Black plastic. The slope brings the panel toward the player.', side(-1), [-90, 0, 0]),
    part('Side panels', '', side(1), [90, 0, 0], { call: false }),
  ];
  parts.forEach((p, i) => { p.n = Math.min(i + 1, 18); });

  const find = new Map(VOICES.map((q, i) => [q.n, i])), from = [cpu[0], 9, cpu[1]], move = (o, a, b, t) => o.position.set(...a.map((q, i) => mix(q, b[i], t) * .001)); let shown = null;
  const play = {
    low: 36, high: 75, pads: VOICES.map(q => ({ note: q.n, name: q.name })),
    act(note, t = 0) {
      const v = VOICES[find.get(note)], i = v?.at;
      if (v !== shown) { shown = v; plates.forEach((p, j) => Object.assign(p.userData, v === VOICES[j] ? M.sound : LABEL)); for (const [n, r] of Object.entries(rims)) r.visible = +n === i; }
      const press = v ? ease(t, .05) * (1 - ease(t - .12, .1)) : 0; start.position.y = (1 - 3 * press) * .001; SLIDES.forEach((c, j) => { sliders[j].position.z = (SWITCH + 3 - (v?.other && c === i ? 6 * ease(t, .08) : 0)) * .001; });
      if (!v) { wave.show(null); for (const l of [...lamps, dot, jumper]) l.visible = false; return; }
      const now = v.on[0] + Math.floor(t / LONG), place = now % 16; let last = now; while (!v.on.includes(last % 16)) last--; const since = t - (last - v.on[0]) * LONG;
      lamps.forEach((l, j) => { const lit = v.on.includes(j), here = j === place; l.visible = lit || here; l.scale.setScalar(here ? lit ? 1.55 : .95 : .72); });
      const main = i < 8, go = ease(since, .1), to = [column(i), 9, main ? 20 : -20]; dot.visible = main; jumper.visible = !main; move(main ? dot : jumper, main ? [from[0], M1 + 6, from[2]] : [V[0], M1 + 6, 100], [to[0], M1 + 8, to[2]], go); wave.show(curve(v), clamp(since / .13));
    },
    say(note) { const v = VOICES[find.get(note)]; return `${v.say} The colored line shows the first ${v.sees} seconds.`; },
  };
  return Object.assign(k.assembly({ id: 'tr-808', name: meta.name, parts, dims: [.508, .11, .305] }), { play });
};
