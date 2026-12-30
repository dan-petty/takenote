// Moog modular synthesizer of the late 1960s. Measures in millimeters. A unit of a module is 2 1/8 inches wide, a row is 8 3/4 inches high, a row of console panels 5 5/8 inches, and each cabinet is 22 units wide
// (the 900 series notebook of Zoë Blade). The keyboard case is 40 x 15 x 4 inches (catalog of 1967). The order of the modules and all places on them come from photos of a restored system of 1969, straight from the front, and the inside from photos of its modules (modularsynthesis.com).
import { hz, midi } from '../core/music.js';
import { T, group } from '../core/kit.js';
import { M, shade, sounding } from '../core/materials.js';
import { RED, across, block, clamp, copies, dials, eased, fan, keys, level, marks, mix, mm, oblong, pieces, pointer, presser, rockers, run, sockets, soft, ticks, trace, turned, voice, wire } from './build/synthesizers.js';

export const meta = {
  id: 'moog-modular', name: 'Moog modular synthesizer',
  caption: 'A wall of small electronic boxes. The cords make the sound: three oscillators go to a mixer, a filter and an amplifier. Press a key and see the wave after each step.',
  view: {},
};

const { sin, cos, PI } = Math, U = 53.98, WIDE = 22 * U, HALF = WIDE / 2, TALL = 222, LOW = 36, HIGH = 96;
const wood = shade(M.walnut, .26), dark = { ...M.black, tone: .1 }, metal = shade(M.silver, -.1), shell = shade(M.iron, -.14), BROWN = { ...M.rosewood, tone: .3 }, ORANGE = { ...M.boxwood, tone: .56 }, GREEN = shade(M.board, .2);
// The three rows: the height and the depth of the upper edge, and how far the row leans back in degrees. Each row is drawn flat: x to the right, z down from the upper edge, y out of the panel.
const UPPER = [636, -207, 0], MIDDLE = [356.4, -207, 15], CONSOLE = [142, -149.5, 50], rad = a => a * PI / 180;
const stand = ([y, z, lean], ...c) => { const g = group(group(...c)); g.children[0].rotation.x = rad(90 - lean); g.children[0].position.set(0, mm(y), mm(z)); return g; };
const place = ([y, z, lean], x, down, out = 0) => [x, y - down * cos(rad(lean)) + out * sin(rad(lean)), z + down * sin(rad(lean)) + out * cos(rad(lean))], pull = ([, , lean], d) => [0, mm(d * sin(rad(lean))), mm(d * cos(rad(lean)))];

// The modules. w: units. Knobs, large knobs, pointers, sockets and lines at [x from the middle, share of the height from the top].
const pair = (...ys) => ys.flatMap(y => [[-11, y], [11, y]]), four = (xs, y) => xs.map(x => [x, y]);
const KIND = {
  '901A': { w: 1, knobs: [[0, .205], [0, .41], [0, .61]], jacks: [...pair(.77), [0, .84]], lines: [[-25, .106, 25, .106], [-25, .51, 25, .51]], board: [BROWN, 'controller'] },
  '901B': { w: 1, knobs: [[0, .21], [0, .45]], jacks: pair(.65, .86), board: [BROWN, 'oscillator'] },
  901: { w: 3, knobs: [[-38, .175], [38, .175], [-38, .35], [38, .35], [-59, .52], [-20, .52], [19, .52], [57, .52]], jacks: [[-60, .69], [-60, .76], [-60, .83], ...four([-19, 7, 33, 58], .69), ...four([-19, 7, 33, 58], .83)] },
  '903A': { w: 1, jacks: [[-10, .59], [10, .59], [-10, .76], [10, .76]] },
  '904B': { w: 2, large: [[0, .27]], points: [[0, .53, 0]], jacks: [[-37, .72], [37, .72], ...four([-19, 0, 19], .8)] },
  '904C': { w: 2, large: [[-24, .51], [24, .51]], points: [[0, .26, 0]], jacks: [[-37, .71], [37, .71], ...four([-25, 6, 25], .8)] },
  '904A': { w: 2, large: [[0, .27]], knobs: [[-27, .53], [27, .53]], jacks: [[-37, .72], [37, .72], ...four([-19, 0, 19], .8)], board: [ORANGE, 'filter'] },
  902: { w: 1, knobs: [[0, .377]], flips: [[0, .195]], jacks: [...pair(.545, .65, .746), [0, .83]], lines: [[-25, .48, 25, .48], [-25, .695, 25, .695], [0, .48, 0, .695]], board: [GREEN, 'envelope'] },
  911: { w: 1, knobs: [[0, .16], [0, .356], [0, .547], [0, .71]], jacks: [[11, .83]], slots: [[-11, .83]], board: [GREEN, 'envelope'] },
  912: { w: 1, knobs: [[0, .22], [0, .46]], jacks: pair(.66, .82) },
  '911A': { w: 1, knobs: [[0, .19], [0, .7]], points: [[0, .51, -40]], slots: pair(.33, .84), lines: [[-25, .4, 25, .4], [-25, .58, 25, .58]] },
  907: { w: 4, knobs: [...four([-54, -18, 18, 54], .23), ...four([-54, -18, 18, 54], .54), [-86, .39], [86, .39]], jacks: [[-84, .75], [84, .75]] },
  905: { w: 2, knobs: [[0, .37]], jacks: [[-30, .75], [30, .75]], board: [BROWN, 'reverb', 62] },
  984: { w: 6, knobs: [.19, .36, .53, .7].flatMap(y => four([-133, -92, -50, -9, 42, 84, 136], y)), jacks: [...four([-133, -92, -50, -9, 42, 73, 105, 136], .87)] },
};
const middle = (kind, unit) => (unit + KIND[kind].w / 2) * U - HALF;
/** Where a socket is: the number of the module, its first unit, the row, and the number of the socket in the table. */
const socket = (kind, unit, row, i, out = 0) => { const [x, y] = KIND[kind].jacks[i]; return place(row, middle(kind, unit) + x, y * TALL, out); };

/** The pieces on the board of an open module: x goes from the front edge to the back, z from the top down. From photos of the module from the side. */
const BOARD = {
  oscillator: { resistor: [...run(6, [38, 23], [90, 23], 90), ...run(4, [49, 118], [68, 118], 90), ...run(4, [49, 137], [80, 137], 90), ...run(5, [49, 160], [73, 160], 90), ...run(6, [49, 186], [89, 186], 90), [76, 72], [76, 86], [60, 100], [84, 92]], can: [[37, 65, 90], [38, 97, 90], [22, 126, 90], [40, 147, 90], [66, 7]], film: [[56, 30, 90], [52, 86], [39, 175, 90]], transistor: [[31, 48], [49, 50], [64, 50], [95, 60], [95, 104], [90, 130], [30, 186]], trimmer: [[23, 25]] },
  filter: { resistor: [[32, 14], [32, 19], [32, 24], [30, 50], [40, 62], [27, 66], [42, 74], [46, 83], [59, 90], [59, 96], [59, 121], [31, 153], [71, 186], [75, 193], [71, 20, 90], [68, 34, 90], [76, 37, 90], [83, 39, 90], [89, 44, 90], [14, 73, 90], [89, 120, 90], [85, 130, 90], [18, 166, 90], [18, 191, 90]], transistor: [[55, 17], [71, 32], [42, 34], [25, 75], [42, 77], [26, 104], [41, 104], [49, 78], [71, 120], [30, 148], [42, 148]], can: [[14, 132, 90], [85, 97, 90], [82, 171], [27, 167, 90], [38, 167, 90]], film: [[16, 49, 90], [66, 7]], trimmer: [[77, 72], [32, 126]] },
  controller: { resistor: [...run(5, [30, 30], [30, 60]), ...run(4, [62, 40], [62, 64]), ...run(5, [48, 120], [84, 120], 90), [90, 90, 90], [96, 90, 90]], transistor: run(4, [46, 84], [76, 84]), can: [[84, 40, 90], [30, 160]], film: [[70, 150]], trimmer: [[30, 92]] },
  envelope: { resistor: [[46, 16], [30, 25], [45, 29], [61, 30], [90, 40], [90, 46], [72, 51], [43, 49], [28, 56], [52, 62], [46, 67], [87, 58], [22, 77], [42, 91], [42, 96], [42, 101], [67, 78], [67, 83], [67, 95], [35, 108], [35, 113], [67, 110], [74, 115], [47, 120], [45, 129], [68, 126]], transistor: [[55, 7], [77, 24], [50, 51], [51, 73], [83, 78], [28, 120], [26, 130], [83, 120], [51, 83]], film: [[23, 101], [72, 94]], can: [[86, 17]], trimmer: [] },
  reverb: { resistor: [[86, 113], [82, 121], [84, 128], [86, 135], [82, 158], [83, 164], [83, 179], [83, 184], [69, 122, 90], [59, 171, 90], [48, 172, 90], [83, 190]], transistor: [[62, 158], [100, 143]], film: [[63, 138, 90], [43, 175, 90]], can: [[82, 150], [91, 90, 90], [58, 166, 90]], trimmer: [] },
};
/** The black box behind a panel. With a board, its right side is open. deep: how far the board lies inside. */
function chassis(x0, x1, board) {
  const frame = (a, b) => [[a, -4 - b], [215 - a, -4 - b], [215 - a, -160 + b], [a, -160 + b]].map(([z, y]) => [z, y]); if (!board) return group(across([[12, -4], [213, -4], [213, -160], [12, -160]], x0, x1, shell), block(1.8, 16, 90, BROWN, (x0 + x1) / 2, -175, 72));
  const [color, list, deep = 26] = board, own = group(level(oblong(0, 116, 0, 196), -1.8, 0, color), level(oblong(114, 132, 14, 104), -1.8, 0, shade(color, -.06)), copies(block(12, .4, 2.6, {}), run(17, [125, 19], [125, 99]).map(([x, z]) => [x, 0, z]), M.copper), pieces(BOARD[list]), wire([[4, 3, 12], [6, 4, 60], [4, 3, 130], [12, 5, 190], [60, 4, 193], [104, 4, 186], [108, 4, 110]], 2, M.lightGrey, 26, 4)); own.rotation.z = -PI / 2; own.position.set(mm(x1 - deep), mm(-43), mm(14));
  return group(across([[12, -4], [213, -4], [213, -160], [12, -160]], x0, x1, shell, [frame(14, 2)]), block(1.6, 154, 199, shell, x0 + 1, -159, 112.5), own);
}
/** Modules of one row: [[kind, first unit, open?], ...]. Black panels in front of plates of aluminum, whose edges show as white lines. */
function rack(row, list) {
  const spread = (key, turn) => list.flatMap(([kind, unit]) => (KIND[kind][key] || []).map(([x, y, a = turn?.(x, y)]) => [middle(kind, unit) + x, y * TALL, a])), knob = spread('knobs', (x, y) => ((x * 7 + y * 990) % 200) - 100), large = spread('large', x => -30 + x), edge = kind => KIND[kind].w * U / 2;
  const lines = list.flatMap(([kind, unit]) => (KIND[kind].lines || []).map(([a, b, c, d]) => { const x = middle(kind, unit); return a === c ? oblong(x + a - .6, x + a + .6, b * TALL, d * TALL) : oblong(x + a, x + c, b * TALL - .6, b * TALL + .6); }));
  return stand(row, list.map(([kind, unit]) => { const x = middle(kind, unit), e = edge(kind); return group(level(oblong(x - e + 2.4, x + e - 2.4, 0, TALL), -2, 0, dark), level(oblong(x - e + .2, x + e - .2, 0, TALL), -4, -.3, metal)); }), lines.map(l => level(l, .05, .5, M.white)),
    dials(knob), large.length ? dials(large, { r: 15, h: 17 }) : null, spread('points').map(([x, z, a]) => pointer(x, z, a, 13).node), spread('flips').length ? rockers(spread('flips').map(([x, z]) => [x, z, 90]), M.black, [22, 11]) : null, sockets(spread('jacks')), spread('slots').length ? copies(turned([[8, 0], [8, 1.6], [0, 1.6]], {}, 12), spread('slots').map(([x, z]) => [x, 0, z]), shade(M.black, .12)) : null, spread('slots').length ? copies(block(1.5, .4, 6, {}, 0, 1.7, 0), spread('slots').flatMap(([x, z]) => [[x - 2.6, 0, z], [x + 2.6, 0, z]]), M.white) : null,
    marks([...knob.flatMap(([x, z]) => ticks(x, z, 14, fan(11))), ...large.flatMap(([x, z]) => ticks(x, z, 19, fan(11), 3.4))]), copies(new T.CircleGeometry(mm(2.8), 6).rotateX(-PI / 2).translate(0, mm(.5), 0), list.flatMap(([kind, unit]) => { const x = middle(kind, unit), e = Math.min(edge(kind) - 12, 60); return [[-e, 6], [e, 6], [-e, 216], [e, 216]].map(([a, z]) => [x + a, 0, z]); }), M.steel),
    list.flatMap(([kind, unit, open]) => { const x = middle(kind, unit), e = edge(kind); return kind === '907' ? [chassis(x - e + 5, x - e + 54), chassis(x + e - 54, x + e - 5)] : [chassis(x - e + 5, x + e - 5, open && KIND[kind].board)]; }));
}

export default k => {
  // The lower cabinet: a console with two slopes. The upper one is a plain box that stands on it.
  const [cy, cz] = [CONSOLE[0] - 143 * cos(rad(50)), CONSOLE[1] + 143 * sin(rad(50))], ends = (line, ...at) => at.map(x => across(line, x - 9.5, x + 9.5, wood)), SIDE = HALF + 10;
  const rail = (row, tall) => stand(row, block(WIDE, 3, 9, metal, 0, -8, 4.5), block(WIDE, 3, 9, metal, 0, -8, tall - 4.5)), plugs = row => stand(row, copies(block(12, 14, 96, {}), Array.from({ length: 22 }, (_, i) => [(i + .28) * U - HALF, -188, 72]), M.ivory), block(WIDE, 4, 20, metal, 0, -192, 30), block(WIDE, 4, 20, metal, 0, -192, 112), wire([[-HALF + 10, -186, 150], [-200, -180, 156], [200, -184, 150], [HALF - 10, -180, 156]], 7, M.grey, 24, 6), wire([[-HALF + 10, -180, 166], [-180, -186, 170], [220, -182, 166], [HALF - 10, -186, 170]], 6, M.lightGrey, 24, 6));
  const lower = group(ends(eased([[-28, 12], [-28, 54], [CONSOLE[1] + 5, 150], [-198, 361], [-198, 380], [-430, 380], [-430, 12]], 2), -SIDE, SIDE), block(WIDE, 17, 226, wood, 0, 363, -315), block(WIDE, 14, 396, shade(wood, -.1), 0, 14, -232), block(WIDE, 348, 8, shade(wood, -.14), 0, 14, -424), across([[-29, 14], [-29, cy + 2], [-44, cy + 2], [-44, 14]], -HALF, HALF, wood), wire([[-HALF + 4, cy + 3, cz + 3], [HALF - 4, cy + 3, cz + 3]], 3, M.brass, 1), rail(MIDDLE, TALL), stand(CONSOLE, block(WIDE, 3, 9, metal, 0, -8, 4.5)), plugs(MIDDLE));
  const upper = group([-SIDE, SIDE].map(x => block(19, 272, 230, wood, x, 394, -315)), block(WIDE, 18, 230, wood, 0, 394, -315), block(WIDE, 29, 230, wood, 0, 637, -315), block(WIDE, 236, 8, shade(wood, -.14), 0, 412, -424), copies(turned([[0, 0], [13, 0], [15, 13], [0, 13]], {}, 14), [[-560, -230], [560, -230], [-560, -400], [560, -400]].map(([x, z]) => [x, 381, z]), M.rubber), rail(UPPER, TALL), plugs(UPPER), stand(UPPER, level(oblong(4 * U - HALF + 2.4, 6 * U - HALF - 2.4, 0, TALL), -2, 0, dark), level(oblong(4 * U - HALF, 6 * U - HALF, 0, TALL), -4, -.3, metal)));

  // The keyboard in its own case, with the control panel at the left.
  const board = keys({ low: LOW, high: HIGH, w: 23.6, x0: -363, front: 356, back: 206, head: 50, hinge: [70, 160], top: 84, sharp: { wide: 10.4, long: 92, tall: 11 }, hints: { white: M.ivory, black: M.ebony } }), press = presser(board, 10), cheek = [[380, 0], [380, 62], [366, 92], [232, 102], [-1, 102], [-1, 0]];
  const panel = group(level(oblong(-60, 60, -50, 50), -3, 0, dark), dials([[6, -24, 0], [42, -24, 0], [42, 22, -60]]), pointer(-36, -4, -20, 13).node, rockers([[4, 22, 90]], M.black, [22, 8]), marks([[6, -24], [42, -24], [42, 22]].flatMap(([x, z]) => ticks(x, z, 14, fan(11)))));
  panel.position.set(mm(-426), mm(95), mm(301)); panel.rotation.x = rad(4.3);
  const manual = group(board.node, ends(eased(cheek, 3), -498.5, 498.5), block(978, 12, 379, shade(wood, -.1), 0, 0, 189), block(978, 6, 204, wood, 0, 96, 101), block(978, 50, 12, wood, 0, 12, 372), across([[362, 12], [362, 88], [234, 97], [206, 97], [206, 12]], -489, -365, wood), block(852, 4, 10, M.felt, 62, 62, 350), block(978, 84, 8, shade(wood, -.1), 0, 12, 3), panel);

  // The console panels: three mixers with their switches, the sockets of the keyboard, the lines to the outside. The last two units hold the power supply.
  const mixer = [0, 4, 8].map(u => u * U - HALF), plate = (x0, x1) => [level(oblong(x0 + 2.4, x1 - 2.4, 0, 143), -2, 0, dark), level(oblong(x0 + .2, x1 - .2, 0, 143), -4, -.3, metal)], shift = (x, list) => list.map(([a, b, c]) => [x + a, b, c]), c2 = 12 * U - HALF, c4 = 16 * U - HALF, c8 = 20 * U - HALF;
  const INPUTS = [[76, 27], [114, 27], [153, 27], [192, 27]], GAINS = INPUTS.map(([x]) => [x, 57]), OUTPUTS = [[180, 91], [200, 91], [180, 115], [200, 115]], knob = [...mixer.flatMap((x, i) => shift(x, [...GAINS.map(([a, b], j) => [a, b, i === 0 && j < 3 ? 60 : -150]), [34, 101, -20], [152, 101, 30]])), [c4 + 31, 101, 0]], small = [11, 8], blue = shade(M.paint, .12);
  const PITCH = [[120, 29], [141, 29], [120, 69], [141, 69], [120, 110], [141, 110]], two = [[24, 62], [77, 62]].map(([x, z], i) => pointer(c2 + x, z, i ? -40 : 30, 13)), TRUNK = [[147, 30], [167, 30], [147, 49], [167, 49], [147, 89], [167, 89], [147, 107], [167, 107]];
  const flips = [...mixer, c4].flatMap(x => shift(x, [[15, 29, 0], [43, 29, 0], [15, 63, 180]])), console = stand(CONSOLE, mixer.flatMap(x => plate(x, x + 4 * U)), plate(c2, c2 + 4 * U), plate(c4, c4 + 4 * U), [...mixer, c4].map(x => level(oblong(x + 51, x + 52.2, 6, 136), .05, .5, M.white)),
    dials(knob), marks(knob.flatMap(([x, z]) => ticks(x, z, 14, fan(11)))), two.map(p => p.node), rockers(flips, RED, small), rockers([...mixer, c4].map(x => [x + 43, 63, 0]), blue, small), rockers([[c4 + 66, 31, 0], [c4 + 90, 31, 180], [c4 + 66, 74, 0], [c4 + 66, 113, 0]], M.ivory, small), rockers([[c4 + 92, 74, 0], [c4 + 92, 113, 180]], shade(M.board, .1), small), rockers(mixer.map(x => [x + 113, 102, 0]), M.black, [24, 11]),
    sockets([...mixer.flatMap(x => shift(x, [...INPUTS, ...OUTPUTS, [63, 90], [82, 90], [63, 115], [82, 115], [8, 102]])), ...shift(c2, [[13, 24], [35, 24], [67, 24], [88, 24], ...[13, 35, 67, 88].flatMap(x => [[x, 94], [x, 115]]), ...PITCH, ...PITCH.map(([x, z]) => [x + 54, z])]), ...shift(c4, [...TRUNK, [7, 101]])]));
  const supply = stand(CONSOLE, plate(c8, c8 + 2 * U), group(turned([[0, 0], [5, 0], [5, 2], [0, 5]], RED, 14)).translateX(mm(c8 + 31)).translateZ(mm(35)), rockers([[c8 + 68, 36, 0]], M.black, [27, 12]), copies(turned([[0, 0], [8.5, 0], [8.5, 3], [6, 9], [0, 9]], {}, 14), [26, 54, 84].map(x => [c8 + x, 0, 94]), M.lacquer),
    block(96, 2, 128, metal, c8 + 54, -58, 72), block(2, 54, 128, metal, c8 + 7, -58, 72), across([[40, -56], [100, -56], [100, -14], [40, -14]], c8 + 14, c8 + 44, M.iron), across([[48, -54], [92, -54], [92, -10], [48, -10]], c8 + 11, c8 + 47, M.copper), copies(turned([[0, 0], [13, 0], [13, 40], [11.5, 42], [0, 42]], {}, 18), [[c8 + 78, -56, 34], [c8 + 78, -56, 64]], M.paint), pieces({ transistor: [[c8 + 72, 92], [c8 + 88, 92]], resistor: [[c8 + 80, 104], [c8 + 80, 112], [c8 + 80, 120]] }).translateY(mm(-56)));

  // The reverberation unit: a metal channel with two long springs lies at a slant over the board and hangs in four small springs. In the real one the open side of the channel looks to the board.
  const coil = (x0, x1, y, z, r, turns, thick, sides) => wire(Array.from({ length: turns * 8 + 1 }, (_, i) => { const a = i / 4 * PI; return [mix(x0, x1, i / turns / 8), y + r * cos(a), z + r * sin(a)]; }), thick, M.steel, turns * 6, sides), cream = M.gut;
  const tank = group(level(oblong(-60, 60, -39, 39), 9, 10.4, metal), [-39, 39].map(z => block(120, 10, 1.4, metal, 0, .4, z)), level(oblong(-108, 108, -10, 10), 13, 14.4, cream), [-10, 10].map(z => block(216, 29, 1.4, cream, 0, 13, z)), [-1, 1].flatMap(e => [block(12, 26, 17, M.iron, e * 99, 15, 0), block(5, 9, 4, M.copper, e * 90, 33, -4.4), block(5, 9, 4, M.copper, e * 90, 33, 4.4)]), [-4.4, 4.4].map(z => coil(-88, 88, 39, z, 3, 22, .55, 3)),
    [-1, 1].flatMap(e => [-1, 1].map(q => { const g = coil(0, 22, 0, 0, 2.6, 4, .7, 3); g.rotation.y = -q * PI / 2; g.position.set(mm(e * 57), mm(17), mm(q * 10.5)); return g; })));
  const rx = middle('905', 14), hang = group(tank); tank.rotation.y = .99; hang.rotation.z = -PI / 2; hang.position.set(mm(rx - 13), mm(-83.4), mm(109.5));
  const reverb = group(rack(UPPER, [['905', 14, true]]), stand(UPPER, copies(turned([[0, -34], [15, -34], [15, -21], [13, -20], [13, -18], [15, -17], [15, -4], [0, -4]], {}, 18), [[rx, 0, .37 * TALL]], metal), hang));

  // The cords make a true connection: three oscillators to the first mixer, then the filter, the amplifier, and a line to the outside. Two envelopes open the filter and the amplifier, and the voltage of the keyboard also moves the filter.
  const front = y => (y < cy ? cz + 6 : y < CONSOLE[0] ? mix(cz, CONSOLE[1], (y - cy) / (CONSOLE[0] - cy)) : mix(CONSOLE[1], MIDDLE[1], (y - CONSOLE[0]) / (MIDDLE[0] - CONSOLE[0]))), nose = row => { const o = place(row, 0, 0); return place(row, 0, 0, 1).map((v, i) => v - o[i]); };
  const jack = (kind, unit, i) => [socket(kind, unit, MIDDLE, i, 3), nose(MIDDLE)], hole = (x, [a, b]) => [place(CONSOLE, x + a, b, 3), nose(CONSOLE)], go = (p, n, d) => [p[0], p[1] + n[1] * d, p[2] + n[2] * d];
  const CORDS = [[jack('901B', 1, 0), hole(mixer[0], INPUTS[0]), 34, 'red'], [jack('901B', 2, 2), hole(mixer[0], INPUTS[1]), 40, 'yellow'], [jack('901B', 3, 0), hole(mixer[0], INPUTS[2]), 26, 'orange'], [hole(mixer[0], OUTPUTS[1]), jack('904A', 16, 0), 110, 'red'], [jack('904A', 16, 1), jack('902', 18, 0), 120, 'yellow'], [jack('911', 20, 0), jack('904A', 16, 3), 104, 'orange'], [jack('911', 21, 0), jack('902', 18, 4), 128, 'red'], [jack('902', 18, 1), hole(c4, TRUNK[1]), 60, 'orange'], [hole(c2, PITCH[1]), jack('904A', 16, 2), 54, 'yellow']];
  const INK = { red: shade(RED, -.08), orange: { ...M.spruce, tone: .74 }, yellow: shade(M.gut, -.08) };
  const cords = group(CORDS.map(([[a, n], [b, q], sag, ink], i) => { const A = go(a, n, 40), B = go(b, q, 40), pts = [go(a, n, 30), A], far = Math.abs(a[0] - b[0]); for (let j = 1; j < 8; j++) { const u = j / 8, bow = 4 * u * (1 - u), over = mix(A[1], B[1], u) - sag * bow - 112, y = 112 + (over + Math.hypot(over, 26)) / 2; pts.push([mix(A[0], B[0], soft(u)), y, Math.max(mix(A[2], B[2], u) + (34 + far * .06) * bow ** .7, front(y) + 20 + 4 * i)]); } pts.push(B, go(b, q, 30)); return group(wire(pts, 3.3, INK[ink], 38), [[a, n], [b, q]].flatMap(([p, d]) => [k.bar(p.map(mm), go(p, d, 26).map(mm), mm(5.6), M.black, 10), k.bar(go(p, d, 26).map(mm), go(p, d, 36).map(mm), mm(3.8), M.rubber, 8)])); }));

  // The pictures of the wave float above the cabinet, in the order of the cords: three oscillators, their sum in the mixer, the sum after the filter, and the same after the amplifier.
  const SKY = [768, -425, 0], single = [-60, -34, -8].map(z => trace({ x0: -575, x1: -325, z, high: 9, width: 4, n: 260 })), [sum, after, last] = [-275, 25, 325].map(x => trace({ x0: x, x1: x + 250, z: -34, high: 34, width: 4.6, n: 280 })), waves = [...single, sum, after, last], show = v => { for (const w of waves) sounding(w.node, v); }; show(false); // a flat gray line while nothing sounds: so the labels leave the place free

  const part = (name, note, node, explode, more) => ({ name, note, node, explode, ...more }), up = [0, mm(230), 0], out = d => [up, [0, mm(230), mm(d)]], osc = rack(MIDDLE, [['901B', 1], ['901B', 2], ['901B', 3], ['901B', 5], ['901B', 6], ['901B', 7, true]]), low = rack(MIDDLE, [['904A', 16, true]]), amp = rack(MIDDLE, [['902', 18], ['902', 19]]), env = rack(MIDDLE, [['911', 20], ['911', 21, true]]);
  const parts = [
    part('Lower cabinet', 'Walnut boards hold the modules, and connectors at the back bring the power.', lower, [0, 0, 0]),
    part('Upper cabinet', 'A second box for more modules. Two units are still empty.', group(upper, stand(SKY, waves.map(w => w.node))), up, { aim: upper }),
    part('Oscillator controllers', 'Each one adds up the voltages and sets the pitch of three oscillators at once.', rack(MIDDLE, [['901A', 0, true], ['901A', 4, true]]), pull(MIDDLE, 570)),
    part('Oscillators', 'Each one makes four forms of wave at the same time, with one socket for each form.', osc, pull(MIDDLE, 440)),
    part('Single oscillator', 'It works without a controller. When it swings very slowly, it makes vibrato.', rack(MIDDLE, [['901', 8]]), pull(MIDDLE, 290)),
    part('Noise source', 'It hisses like wind, the start of drums and storms.', rack(MIDDLE, [['903A', 11]]), pull(MIDDLE, 290)),
    part('High pass filter', 'It takes away the low part. The coupler beside it joins two filters.', rack(MIDDLE, [['904B', 12], ['904C', 14]]), pull(MIDDLE, 290)),
    part('Low pass filter', 'It takes away the high part of the wave, and a voltage says from where.', low, pull(MIDDLE, 290)),
    part('Amplifiers', 'A voltage makes the sound louder or softer.', amp, pull(MIDDLE, 140)),
    part('Envelope generators', 'Four knobs draw how a note begins, falls, stays and ends.', env, pull(MIDDLE, 140)),
    part('Filter bank', 'Ten fixed bands shape the tone, as the body of a violin does.', rack(UPPER, [['907', 0]]), out(380)),
    part('Follower and delay', 'One follows the loudness of a sound from outside, and the other one lets a note wait.', rack(UPPER, [['912', 9], ['911A', 10]]), out(220)),
    part('Reverberation', 'The sound runs along two springs and comes back as an echo of a room.', reverb, out(220)),
    part('Matrix mixer', 'Four sounds go to four outputs, each as loud as you like.', rack(UPPER, [['984', 16]]), out(50)),
    part('Console panels', 'Mixers, and switches that bring the voltage of the keyboard to the modules.', console, [0, 0, mm(400)]),
    part('Power supply', 'It feeds all modules with a steady voltage.', supply, [0, 0, mm(400)]),
    part('Patch cords', 'They join the modules. Another path makes another sound.', cords, [0, mm(20), mm(560)]),
    part('Keyboard', '61 keys. It makes no sound: it sends a voltage and a signal to start.', manual, [0, 0, mm(500)]),
    part('More amplifiers', 'Three more of the same.', rack(UPPER, [['902', 6], ['902', 7], ['902', 8, true]]), out(330), { n: 9, call: false }),
    part('More envelopes', 'Three more of the same.', rack(UPPER, [['911', 11], ['911', 12], ['911', 13]]), out(220), { n: 10, call: false }),
  ];

  // The settings of the sound on this page: two sawtooth waves and one pulse, a little out of tune, and envelopes that open slowly like a brass player.
  const sound = voice({ waves: [{ cents: -4, size: .4 }, { cents: 0, size: .3, pulse: .35 }, { cents: 5, size: .4 }], cut: 420, follow: .55, back: .88, sweep: 3300 * .85, bright: { a: .07, d: .9, s: .45 }, loud: { a: .025, d: .6, s: .8 } });
  const play = {
    low: LOW, high: HIGH, middle: midi('C4'), bends: true,
    act(note, t = 0) {
      if (note == null) { press(null); show(false); for (const w of waves) w.flat(); return; }
      const f = hz(note), turns = 2 * Math.sqrt(f / 65.4), top = v => clamp(v, -1.2, 1.2), gain = sound.gain(t); press(note, t); show(true); sound.set(f, t); // two waves at the lowest key, eleven at the highest
      single.forEach((w, i) => w.draw(u => sound.one(i, u * turns))); sum.draw(u => sound.sum(u * turns)); after.draw(u => top(sound.out(u * turns))); last.draw(u => top(gain * sound.out(u * turns)));
    },
    say(note) { const f = hz(note), n = v => Math.round(v).toLocaleString('en-US'), v = (note - LOW) / 12; return `${note === LOW ? `Key 1 of 61 is the lowest and gives ${n(f)} Hz.` : `Key ${note - LOW + 1} of 61 sends ${v.toFixed(2)} volts more than the lowest key. Each volt doubles the pitch, so it is ${n(f)} Hz.`} The filter opens to ${n(Math.round(sound.cutoff(f, .07) / 10) * 10)} Hz.`; },
  };
  return Object.assign(k.assembly({ id: 'moog-modular', name: meta.name, parts, dims: [mm(WIDE + 39), mm(666), mm(810)] }), { play });
};
