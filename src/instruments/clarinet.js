// Clarinet in B-flat, Boehm system with 17 keys and 6 rings. Measures in millimeters.
// Bore and tone holes: P. Dickens, Flute acoustics, thesis, University of New South Wales, listing B.6, a measured clarinet. Its zero lies 50 mm inside the mouthpiece.
// The outer shape and the places of rods and touches follow photographs of current models at the scale of these holes.
import { M, shade } from '../core/materials.js';
import { hz, midi, pretty, wave as waveOf } from '../core/music.js';
import { MOVES, boehm, firstOpen, keywork, mouthpiece, works } from './build/single-reeds.js';

export const meta = {
  id: 'clarinet', name: 'Clarinet',
  caption: 'The clarinet in its parts. Press a key or a letter: rings and pads move, and the air in the tube shows its wave.',
  view: { target: [0, .04, 0], height: .5 },
};
const TIP = -39, END = 627.8, TOP = 97.2, MID = 287, LOW = 512.7, UP = 13.7, DOWN = 14.2;
/** The tone holes from the reed to the bell: place, angle, radius of the opening, radius of the pad cup or height of the raised hole, and what moves them. */
const HOLES = [
  { u: 116, a: 180, q: 1.4, cup: 4.6, opens: MOVES.reg, vent: true }, { u: 126.9, a: -66, q: 2.4, cup: 4.9, opens: () => false }, { u: 153.4, a: 0, q: 2.8, cup: 5.3, opens: MOVES.a }, { u: 162.6, a: -34, q: 2.6, cup: 5, opens: MOVES.g },
  { u: 173.2, a: -100, q: 2.6, cup: 4.7, opens: () => false }, { u: 190.2, a: -132, q: 2.4, cup: 4.6, shuts: MOVES.thumb }, { u: 198.9, a: 180, q: 3.7, up: 2.4, finger: 'T' }, { u: 200.9, a: -108, q: 2.3, cup: 4.5, opens: () => false },
  { u: 212, a: 0, q: 2.6, up: 2.6, finger: '1' }, { u: 230.9, a: 0, q: 2.2, cup: 5, shuts: MOVES.two }, { u: 244.4, a: 0, q: 3.3, up: 2.6, finger: '2' }, { u: 246.9, a: -108, q: 2.6, cup: 4.7, opens: MOVES.s4 }, { u: 249.2, a: 98, q: 2.7, cup: 4.7, opens: () => false },
  { u: 267.9, a: 0, q: 3.7, up: .3, finger: '3' }, { u: 277.9, a: -106, q: 2.4, cup: 4.7, opens: MOVES.C },
  { u: 307.9, a: 0, q: 3.5, cup: 5.4, shuts: MOVES.low }, { u: 323.3, a: 0, q: 3.9, up: 2.2, finger: '4' }, { u: 328.4, a: -108, q: 3.8, cup: 5.6, opens: MOVES.B }, { u: 349.7, a: 0, q: 3.8, up: 2.2, finger: '5' }, { u: 372.4, a: 0, q: 4.7, up: 2.2, finger: '6' },
  { u: 404.6, a: 70, q: 5.3, cup: 7.4, opens: MOVES.G }, { u: 431.7, a: -62, q: 6, cup: 8.4, shuts: MOVES.F }, { u: 464.4, a: 52, q: 5.7, cup: 8.4, opens: MOVES.S }, { u: 502.4, a: -64, q: 5.4, cup: 8.4, shuts: MOVES.E },
];

export default k => {
  const { group, at, turn, weld, box } = k, mm = v => v / 1000, tilt = 38 * Math.PI / 180, Y = 38.2, X = 294, wood = M.grenadilla, silver = M.silver;
  /** The instrument lies on the table with its finger holes toward the viewer. */
  const lay = (...o) => at(turn(group(o), tilt, 0, 0), -mm(X), mm(Y), 0), world = u => [mm(u - X), mm(Y), 0];
  const w = works(k, u => (u < MID ? UP : DOWN)), { turned, hoop, lever, rod, post, axle, cup, pad, eye, seat, hole, dot, set } = w, keys = keywork(k), put = (part, o) => keys.put(part, { w, ...o });

  // Tubes. Each one is closed as a lathe would leave it: the bore, the sockets and the tenons with their cork.
  const cork = (u0, u1, q) => turned([[u0, q - .6], [u0 + .5, q], [u1 - .5, q], [u1, q - .6], [u1, q - 1], [u0, q - 1]], M.cork);
  const barrel = group(turned([[31.8, 11.1], [31.8, 14.4], [38.8, 14.4], [46, 15.5], [58, 16.3], [70, 16.6], [80, 16.2], [90.2, 14.8], [TOP, 14.8], [TOP, 11.1], [79.6, 11.1], [79.6, 7.5], [50, 7.5], [50, 11.1]], wood, 48), hoop(31.6, 38.6, 14, 15.2), hoop(90.4, 97, 14.4, 15.5));
  const tubes = { top: [[80, 7.4], [80, 10.4], [TOP, 10.4], [TOP, UP], [MID, UP], [MID, 11], [304.5, 11], [304.5, 7.3]], low: [[MID + .3, 11.6], [MID + .3, DOWN], [LOW, DOWN], [LOW, 12.4], [530, 12.4], [530, 10.8], [470, 7.6], [305, 7.25], [305, 11.6]] };
  const bell = group(turned([[513, 13], [519.8, 14.8], [535, 14.9], [550, 15.8], [564.8, 17.6], [580, 20.6], [593, 24.6], [605, 29.6], [615, 34.2], [620.5, 36.6], [625, 37.4], [627.6, 36.6], [END, 35], [626.5, 32.6], [619, 29.5], [607, 25], [592, 19.8], [575, 15.6], [555, 12.6], [530.4, 11], [530.4, 13]], wood, 56), hoop(512.8, 519.6, 13.4, 15.4), hoop(621, 625, 36.9, 38));
  const inJoint = (a, b) => HOLES.filter(o => o.u > a && o.u < b), drill = (a, b) => [weld(group(inJoint(a, b).map(o => seat(o.u, o.a, o.cup ? o.cup * .86 : o.q + 1.5, o.up ?? .25, wood))), shade(wood, .05)), weld(group(inJoint(a, b).map(o => hole(o.u, o.a, o.q, (o.up ?? .25) + .02))), M.hollow)];
  const fingers = HOLES.filter(o => o.finger).map(o => ({ id: o.finger, u: o.u, mark: dot(o.u, o.a, o.q + 2.4, (o.up ?? 0) + 1.6) }));
  const posts = list => weld(group(list.map(p => post(...p))), silver);
  const upper = group(turned(tubes.top, wood, 48), cork(82, 94, 11), cork(289, 302, 11.5), drill(TOP, MID), posts([[150, 160], [150, 200], [177, 26], [177, -26], [155, 48, 4.5], [184.5, 48, 4.5], [180, -75], [220, -75], [284, -75], [235, 62, 4.5], [257, 62, 4.5], [261, -47, 4.5], [284, -47, 4.5]]), posts([[161, -84], [196, -97], [222, -110], [264, -122]].flatMap(([u, a]) => [-9, 9].map(d => [u, a + d, 7, 1.5]))), fingers.filter(f => f.u < MID).map(f => f.mark));
  const lower = group(turned(tubes.low, wood, 48), cork(516, 527, 12.9), drill(MID, LOW), posts([[302, -72], [341, -72], [378, -72], [302, 33, 7], [425, 33, 7], [386.8, -2], [505, -2], [391, -14, 3.4, 1.8], [471.6, -14, 3.4, 1.8], [398, 13], [441, 13], [340.5, 46.5, 7.6, 1.6], [340.5, 63.5, 7.6, 1.6], [347.5, 64.5, 7.6, 1.6], [347.5, 81.5, 7.6, 1.6]]), fingers.filter(f => f.u > MID).map(f => f.mark));

  // Keys of the upper joint. The pads belong to the holes above.
  const pads = (part, ...us) => ({ padsIn: part, pads: us.map(u => HOLES.find(o => o.u === u)).map(o => pad(o.u, o.a, o.cup)) }), cap = u => { const o = HOLES.find(q => q.u === u); return cup(o.u, o.a, o.cup); }, TOPPADS = 'upper pads', LOWPADS = 'lower pads', along = (a, h = 5) => [w.P(100, a, h), w.P(500, a, h)];
  const line = (u0, u1, a, h = 5) => { const [p, q] = [w.P(u0, a, h), w.P(u1, a, h)]; return [p, q]; };
  put('Register key', { id: 'reg', when: MOVES.reg, axis: [w.P(150, 165, 5), w.P(150, 195, 5)], up: [116, 180], ...pads(TOPPADS, 116), tip: dot(184, 184, 4.4, 8), metal: [cap(116), axle(150, 180, 11), lever([[115, 180, 5, 1.4], [122, 180, 5.6, 3], [138, 180, 6, 3.4], [150, 180, 6.2, 5], [163, 181, 6, 3.4], [173, 183, 6, 5], [182, 184, 6.4, 9.4], [189.5, 184, 6, 8]])] });
  put('Throat keys', { id: 'a', when: MOVES.a, axis: [w.P(177, 20, 5.4), w.P(177, -20, 5.4)], up: [153.4, 0], ...pads(TOPPADS, 153.4), tip: dot(196, 0, 3.6, 7.6), metal: [cap(153.4), axle(177, 0, 11, 5.4), lever([[152, 0, 5, 1.4], [158, 0, 6, 2.6], [168, 0, 7.4, 2.8], [176, 0, 7.4, 3.4], [182, 0, 7, 5], [190, 0, 6.6, 9.8], [197, 0, 6.2, 10], [204.5, 0, 5.4, 6.4]])] });
  put('Throat keys', { id: 'g', when: MOVES.g, axis: line(156, 184, 48, 4.5), up: [162.6, -34], ...pads(TOPPADS, 162.6), tip: dot(200, 60, 3.8, 10), metal: [cap(162.6), rod(156.5, 183, 48, 4.5), lever([[166.5, 48, 4.6, 3.2], [166.6, 22, 4, 2.6, 1.6], [165.6, -6, 3.8, 2.6, 1.6], [163, -30, 5, 1.4]]), lever([[173, 48, 4.8, 3.6], [181, 55, 6.4, 3.8, 2, -8], [190, 61, 8, 7.2, 2, -26], [199, 63, 8.4, 9, 2, -32], [209, 63, 7.4, 7, 2, -34]])] });
  put('Upper rings', { when: MOVES.thumb, axis: line(180, 284, -75), up: [212, 0], lift: 1.7, open: true, ...pads(TOPPADS, 190.2), metal: [rod(182, 219, -75), eye(212, 0, 6.3, 4.6, 3.3), lever([[212, -75, 5, 3.4], [212, -48, 4.6, 2.6], [212, -19, 3.6, 3]]), cap(190.2), lever([[191, -75, 5, 3.2], [190.4, -100, 5.2, 2.6], [190.2, -128, 5, 1.4]]), eye(198.9, 180, 7.4, 5.6, 3.2), lever([[204, -75, 5, 3.2], [203, -106, 5.4, 2.6], [200, -140, 5, 2.6], [199, -158, 3.8, 3]])] });
  put('Upper rings', { when: MOVES.two, axis: line(180, 284, -75), up: [244.4, 0], lift: 1.7, open: true, ...pads(TOPPADS, 230.9), metal: [rod(221, 283, -75), eye(244.4, 0, 7.4, 5.4, 3.3), lever([[244.4, -75, 5, 3.4], [244.4, -48, 4.8, 2.6], [244.4, -22, 3.6, 3]]), cap(230.9), lever([[230.9, -75, 5, 3.2], [230.9, -40, 5.6, 2.6], [230.9, -3, 5, 1.6]]), lever([[280, -75, 5, 3.4], [287, -80, 7.4, 3.4], [297.6, -84, 8.4, 4.6, 1.6]])] });
  /** One of the four side keys: a long flat lever past the pads to its touch for the right index finger. */
  const side = (id, u, a, pivot, [ta, tu, th]) => { const o = HOLES.find(q => q.u === u); put('Side keys', { id, axis: [w.P(pivot, a - 12, 7), w.P(pivot, a + 12, 7)], up: [u, o.a], ...pads(TOPPADS, u), tip: dot(tu + 2, ta, 3.4, th + 3), metal: [cap(u), axle(pivot, a, 5, 7), lever([[u - 1, o.a, 5, 1.4], [u + 7, (o.a + a) / 2, 6.4, 2.8], [pivot, a, 7.6, 3.4], ...(pivot < 230 ? [[(pivot + 262) / 2, a, 8.6, 3.2]] : []), [264, a + 3, 9.4, 3.2], [tu - 7, ta - 2, th - 2.5, 3.6, 2, 14], [tu, ta, th, 7.4, 2, 40], [tu + 6, ta, th, 7, 2, 40]], { steps: 4 })] }); };
  side('s1', 126.9, -84, 161, [-72, 274, 17.5]); side('s2', 173.2, -97, 196, [-86, 283, 17.5]); side('s3', 200.9, -110, 222, [-100, 294, 13]); side('s4', 246.9, -122, 264, [-108, 303, 13]);
  put('Left hand keys', { id: 'e', axis: line(235, 257, 62, 4.5), up: [249.2, 98], ...pads(TOPPADS, 249.2), tip: dot(256, -4, 2.6, 7), metal: [cap(249.2), rod(236, 256, 62, 4.5), lever([[243, 62, 4.6, 3], [247, 80, 5.4, 2.6], [249, 94, 5, 1.4]]), lever([[251, 62, 4.8, 3], [253.6, 40, 5.6, 2.8], [255.6, 14, 5.4, 3], [256.4, -10, 4.8, 3], [256.8, -28, 4, 2.2]])] });
  put('Left hand keys', { id: 'C#', when: MOVES.C, axis: line(261, 284, -47, 4.5), up: [277.9, -106], ...pads(TOPPADS, 277.9), tip: dot(278, 38, 3.8, 11.4), metal: [cap(277.9), rod(262, 283, -47, 4.5), lever([[276, -47, 4.6, 3], [277.4, -76, 5.4, 2.6], [277.9, -102, 5, 1.4]]), lever([[269, -47, 4.8, 3.2], [276, -38, 5.6, 3], [281.6, -18, 6.4, 3], [282.6, 4, 7, 3.4], [281, 22, 8.2, 6, 2, -6], [278, 38, 9.4, 9.6, 2, -18], [275, 53, 9.8, 8, 2, -28]])] });

  // Keys of the lower joint. A finger on any of the three rings also shuts the pad above them.
  const arm = (u, a) => lever([[u, -72, 5, 3.4], [u, -48, 4.8, 2.6], [u, a, 3.2, 3]]);
  put('Lower rings', { when: MOVES.low, axis: line(302, 378, -72), up: [323.3, 0], lift: 1.7, open: true, ...pads(LOWPADS, 307.9), metal: [rod(303.5, 340, -72), rod(342.5, 376.5, -72), ...[[323.3, 7.8, 5.7], [349.7, 7.8, 5.7], [372.4, 8.4, 6.5]].flatMap(([u, ro, ri]) => [eye(u, 0, ro, ri, 2.9), arm(u, -23)]), lever([[306, -72, 5, 3.4], [300, -80, 5.8, 3.4], [292.6, -84, 6, 4.6, 1.6]]), cap(307.9), lever([[307.9, -72, 5, 3.2], [307.9, -40, 5.6, 2.6], [307.9, -3, 5, 1.6]])] });
  put('Lower rings', { id: 'B', when: MOVES.B, axis: line(302, 378, -72), up: [328.4, -108], ...pads(LOWPADS, 328.4), tip: dot(361, 4, 2.6, 7), metal: [cap(328.4), lever([[333, -72, 6.6, 3], [330.6, -86, 6.4, 2.6], [328.8, -104, 5, 1.4]]), lever([[359, -72, 6.6, 3], [360.4, -48, 6.4, 2.6], [361, -20, 5.6, 2.8], [361.2, 6, 4.8, 2.8], [361.2, 24, 4, 2]])] });
  // The two outer touches are E and F sharp, the two inner ones F and G sharp. E and F sharp carry a plate on the far side: a lever of the left hand lifts it. The foot of F lies above both plates, so F closes with them.
  put('Little finger keys', { id: 'F#', when: MOVES.S, axis: line(391, 472, -14, 3.4), up: [464.4, 52], ...pads(LOWPADS, 464.4), tip: dot(388, -66, 3.8, 16.6), metal: [cap(464.4), rod(392.4, 470.4, -14, 3.4, 1.5), lever([[388.2, -82, 15.8, 7.2, 2, 40], [388.6, -67, 15, 9.6, 2, 38], [390, -49, 13, 8, 2, 26], [393, -32, 10, 5, 2, 10], [399, -20, 6.4, 4.2], [406, -14.5, 4.2, 3.4]]), lever([[393.4, -14, 3.6, 3], [393.4, -2, 1.6, 3, 1.8], [393.4, 13, 4, 3], [393.4, 25, 9.8, 3], [393.4, 37, 10.8, 3.4], [393.4, 53, 10.8, 4.6]]), lever([[464, -14, 3.4, 3.4], [464.2, -2, 1.6, 3, 1.8], [464.4, 16, 2.4, 2.8, 1.8], [464.4, 34, 4.8, 2.6], [464.4, 49, 5, 1.6]])] });
  put('Little finger keys', { id: 'E', when: MOVES.E, axis: line(387, 505, -2), up: [502.4, -64], open: true, ...pads(LOWPADS, 502.4), tip: dot(401.4, -66, 3.8, 16.2), metal: [cap(502.4), rod(388.4, 503.4, -2), lever([[401.2, -82, 15.4, 7.4, 2, 40], [401.8, -67, 14.6, 10, 2, 38], [403.4, -49, 12.6, 8.4, 2, 26], [407, -31, 10, 5, 2, 10], [413, -16, 7.6, 4.4], [420, -7, 6.4, 3.8], [427, -3, 5.4, 3.4]]), lever([[390, -2, 5.4, 3], [390, 13, 7.8, 3], [390, 26, 10.6, 3], [390, 47, 10.6, 4.6]]), lever([[501, -2, 5.4, 3.4], [502, -30, 6, 2.8], [502.4, -60, 5, 1.6]])] });
  put('Little finger keys', { id: 'G#', when: MOVES.G, axis: line(398, 441, 13), up: [404.6, 70], ...pads(LOWPADS, 404.6), tip: dot(389.6, -22, 3.8, 16.4), metal: [cap(404.6), rod(399.6, 410.4, 13), lever([[388.4, -43, 14.6, 7, 2, 20], [389, -30, 15, 9.6, 2, 14], [390.2, -14, 14.6, 9.6, 2, 6], [393, -1, 12.8, 6.8], [397, 8.6, 9.8, 4.8], [402, 12.6, 6.8, 4], [407, 13, 5.4, 3.4]]), lever([[404, 13, 5.2, 3.2], [404.4, 24, 3.4, 2.8, 1.8], [404.6, 40, 2.6, 2.6, 1.8], [404.6, 56, 4.4, 2.4], [404.6, 67, 5, 1.6]])] });
  put('Little finger keys', { id: 'F', when: MOVES.F, axis: line(398, 441, 13), up: [431.7, -62], open: true, ...pads(LOWPADS, 431.7), tip: dot(401.6, -22, 3.8, 16), metal: [cap(431.7), rod(411.8, 439.6, 13), lever([[400.4, -43, 14.2, 7.4, 2, 20], [401, -30, 14.6, 10, 2, 14], [402.2, -14, 14.2, 10, 2, 6], [405.4, -1, 12.4, 7.2], [410.4, 8.6, 9.8, 5], [416.6, 12.4, 7, 4], [423, 13, 5.4, 3.4]]), lever([[430.6, 13, 5.4, 3.4], [431.2, -2, 8.2, 3], [431.7, -28, 7.4, 2.8], [431.7, -58, 5, 1.6]]), lever([[414, 13, 6, 3.2], [407, 19, 9.6, 3], [399, 23, 12.4, 3], [388.4, 24, 12.8, 3.4]]), lever([[420.4, 13, 5.8, 3], [420.4, 19, 7.8, 2.8], [420.4, 25, 8.8, 2.6]])] });
  // The left hand levers. Two are rockers: the touch goes down, and the far end lifts the plate of its key. The third one turns the long rod.
  const lean = (id, when, u, a, pts, tip) => put('Left hand levers', { id, when, axis: [w.P(u, a - 9, 7.6), w.P(u, a + 9, 7.6)], up: [u + 50, a], lift: 2.4, tip: dot(...tip), metal: [lever(pts), axle(u, a, 5.4, 7.6)] });
  lean('lE', MOVES.E, 340.5, 55, [[283, 44, 14.8, 7, 2, -26], [291, 44, 14.4, 9.6, 2, -26], [302, 47, 12.4, 6.8, 2, -14], [316, 53, 9.8, 3.8], [340.5, 55, 8, 3.4], [366, 51, 8.2, 3], [391.6, 46, 8.2, 3.4]], [291, 44, 3.8, 16.2]);
  lean('lF#', MOVES.S, 347.5, 73, [[289, 65, 17.4, 7, 2, -40], [297.4, 67, 17, 9.8, 2, -40], [309, 70, 13.6, 6.8, 2, -24], [322, 73, 10, 3.6], [347.5, 73, 8, 3.4], [372, 63, 8.2, 3], [395, 51, 8.2, 3.4]], [297.4, 67, 3.8, 18.8]);
  put('Left hand levers', { id: 'lF', when: keys => MOVES.F(keys) && !MOVES.E(keys) && !MOVES.S(keys), axis: line(302, 425, 33, 7), up: [420.4, 20], lift: 2.2, tip: dot(285, 68, 3.6, 14.4), metal: [rod(303.4, 423.6, 33, 7), lever([[309, 33, 7.2, 3.4], [304, 39, 9, 3.8], [297.6, 48, 10.6, 4.4], [291, 57, 11.6, 6.4, 2, -14], [285.4, 67, 12.8, 9, 2, -30], [282.4, 79, 13.4, 7, 2, -40]]), lever([[420.4, 33, 7, 3], [420.4, 26, 5.6, 2.8], [420.4, 18.6, 5.2, 2.4]])] });
  const rest = group(weld(group(set(box(mm(17), mm(2), mm(11)), 346, 180, -.4), lever([[340, 180, 1.4, 8], [346, 180, 4, 9.6], [350, 180, 8.4, 12], [351.4, 180, 14, 14, 2.4], [350, 180, 20, 13, 2.2], [346.6, 180, 23.6, 11, 2]])), silver));

  const mouth = mouthpiece(k, { L: 70.6, r0: 9.9, r1: 13.6, beak: 32, table: 11.2, drop: 2.4, reed: { L: 67.5, w: 13, t: 2.9, cut: 27 }, ligature: { from: 36, to: 60, wide: 6 }, body: M.black, end: group(turned([[70.6, 7.6], [70.6, 10.4], [88.8, 10.4], [88.8, 7.6]], M.black), turned([[73, 10], [73, 11], [86, 11], [86, 10]], M.cork)) });
  const head = o => at(group(o), mm(TIP), 0, 0), strip = group(mouth.reed); strip.position.set(mouth.pivot, 0, 0); mouth.reed.position.set(-mouth.pivot, 0, 0);

  const part = (name, note, node, explode, more) => ({ name, note, node: lay(node), explode, ...more }), { home } = keys;
  const parts = [
    part('Mouthpiece', 'Hard rubber. Its opening is closed by the reed.', head(mouth.piece), [-.17, 0, 0]),
    part('Reed', 'A thin strip of cane. It beats against the mouthpiece and lets the air in puffs.', head(strip), [-.13, 0, .075]),
    part('Ligature', 'A metal band with two screws. It holds the reed.', head(mouth.ligature), [-.17, .075, 0]),
    part('Barrel', 'A short joint. The player pulls it out a little to tune.', barrel, [-.095, 0, 0]),
    part('Upper joint', 'Grenadilla, played by the left hand. Its bore is a plain cylinder.', upper, [-.045, 0, 0]),
    part('Lower joint', 'Grenadilla, played by the right hand.', lower, [.03, 0, 0]),
    part('Bell', 'It helps only the lowest notes. All others leave through the holes.', bell, [.1, 0, 0]),
    part('Register key', 'Opens a hole of 3 mm. The tube jumps up a twelfth.', home('Register key'), [-.05, 0, .085]),
    part('Throat keys', 'Two keys for the left index finger: written A and G sharp.', home('Throat keys'), [-.045, .13, 0]),
    part('Upper rings', 'Rings under the fingers. They close a distant pad together with the hole.', home('Upper rings'), [-.045, .085, 0]),
    part('Side keys', 'Four long levers for the right index finger, mostly for trills.', home('Side keys'), [-.045, 0, .12]),
    part('Left hand keys', 'Two keys that lead from the left hand to holes on the far side.', home('Left hand keys'), [-.045, .13, 0]),
    part('Lower rings', 'Three rings and one pad on a single rod for the right hand.', home('Lower rings'), [.03, .085, 0]),
    part('Little finger keys', 'Four keys for the right little finger. They close or open the largest holes.', home('Little finger keys'), [.03, .13, 0]),
    part('Left hand levers', 'Three levers let the left little finger work the same low pads.', home('Left hand levers'), [.03, .17, 0]),
    part('Pads', 'Soft discs that seal the holes the fingers cannot reach.', home(TOPPADS), [-.045, .045, 0]),
    { ...part('Pads', 'Soft discs that seal the holes the fingers cannot reach.', home(LOWPADS), [.03, .045, 0]), call: false },
    part('Thumb rest', 'The right thumb carries the weight here.', rest, [.03, 0, .07]),
  ]; parts[16].n = 16; parts[17].n = 17;

  const JOINTS = [['Mouthpiece', TIP, 31.8], ['Barrel', 31.8, TOP], ['Upper joint', TOP, MID], ['Lower joint', MID, LOW], ['Bell', LOW, END]], ends = note => firstOpen(HOLES, boehm(note))?.u ?? END; let last = null, then = 0;
  const play = {
    low: midi('D3'), high: midi('F6'), middle: midi('F4'),
    act(note, t = 0) {
      const f = note == null ? null : boehm(note), fresh = note !== last || t < then; last = note; then = t;
      keys.move(f?.keys, f ? t : 1, fresh); for (const { id, mark } of fingers) mark.visible = !!f?.keys.has(id);
      strip.rotation.z = f ? .012 * Math.sin(t * 60) - .006 : 0;
    },
    wave(note) { const { partial } = boehm(note), end = ends(note); return JOINTS.filter(([, a]) => a < end).map(([on, a, b]) => ({ on, kind: 'closed', k: (partial + 1) / 2, pts: [world(a), world(Math.min(b, end))], dir: [0, .894, -.447], size: .019 })); },
    say(note) {
      const { keys, partial } = boehm(note), end = ends(note), long = Math.round(end - TIP), where = `The first open hole lies ${long} mm from the tip of the reed`;
      if (end === END && partial === 1) return `All holes are closed. The air swings along the whole tube of ${long} mm.`;
      if (partial === 1) return keys.has('reg') ? `${where}. It is the tiny register hole, which works as a tone hole here.` : `${where}. With the air just outside it, that makes a quarter of the wave of ${Math.round(waveOf(hz(note)) * 100)} cm.`;
      if (partial === 3) return `The register key is open. The tube of ${pretty(note - 19)} sounds its 3rd partial, a twelfth higher.`;
      return partial === 5 ? `The register key and the first hole are open. The tube of ${pretty(note - 28)} sounds its 5th partial.` : `The register key and the holes of two fingers are open. The tube of ${pretty(note - 34)} sounds close to its 7th partial.`;
    },
  };
  play.act(null, 0);
  return Object.assign(k.assembly({ id: 'clarinet', name: meta.name, parts, dims: [mm(END - TIP), mm(76), mm(80)] }), { play });
};
