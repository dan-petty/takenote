// Double horn in F and B-flat with four rotary valves in one row, a full double horn. Measures in millimeters.
// The path of the tubes follows photos of a usual horn of this kind from the front and from the back (Yamaha musical instrument guide, structure of the horn).
// Bore 12 mm and bell 310 mm: data of the horn maker Gebr. Alexander for the model 103. Tube lengths of 370 and 274 cm: VSL Academy and Tonalics. The valve loops are calculated from them: 45, 22 and 70 cm on the F side, 34, 16 and 52 cm on the B-flat side.
import { M, shade } from '../core/materials.js';
import { midi } from '../core/music.js';
import { band, bent, drop, knee as bend, movement, openings, pullwork, route, strap, tubing, valve } from './build/rotary.js';

export const meta = {
  id: 'french-horn', name: 'French horn',
  caption: 'Two horns in one: 3.7 meters of tube in F and 2.7 meters in B-flat. The thumb changes between them, and three fingers add the loops.',
  view: { target: [0, .25, 0], height: .75 },
};
const TURN = 25; // degrees
const m = pts => pts.map(p => p.map((v, i) => (i < 4 ? v / 1000 : v)));
// The plan: x to the right and y up as one sees the horn from the side of the valve caps, z toward the viewer. 0, 0 is near the middle of the large ring.
const P = 6.82, L = 9.5, V = [-39, -6, 27, 61], Y = 55, Zf = 14, Zb = -3;
const knee = (n, sx, sy, way, z) => bend(V[n], Y, z, sx, sy, way);
const rev = a => [...a].reverse(), soft = (pts, n) => bent(pts, n).slice(1);
/** The loop of valve n on the floor z. steps: a soft line through points [x, y, how far it leans to the viewer]. Without steps: straight pieces with round bends [x, y, radius]. */
const loop = (n, z, pts, steps) => { const a = bent(knee(n, -1, -1, 'y', z), 8), b = bent(knee(n, 1, -1, 'y', z), 8); return m([...a, ...(steps ? bent(pts.map(([x, y, by]) => [x, y, z + by]), steps) : route([a.at(-1), ...pts.map(([x, y, r]) => [x, y, z, r]), b.at(-1)], 40, 7).slice(1, -1)), ...rev(b)]); };
const [x1, x2, x3] = V;
export const tubes = {
  lead: m(bent([[-205, 109, -20], [-126, 123, -20], [-76, 132, -20], [-23, 141.5, -20], [18, 141, -20], [47, 132, -21], [73, 114, -22], [90, 85, -23], [98, 47, -24], [98, 12, -26], [91, -18, -28], [76, -43, -30], [54, -57, -30], [34, -60, -30]], 64)),
  main: m([...route([[34, -60, -30], [-86, -60, -30, 28], [-86, -3.5, -30, 28], [51.5, -3.5, -30, 13], [51.5, -3.5, Zf, 13], [51.5, 37, Zf]], 60, 9), ...rev(bent(knee(3, -1, -1, 'y', Zf), 8)).slice(1)]),
  flat: m([...bent(knee(3, 1, -1, 'y', Zf), 8), ...soft([[70.5, 37, Zf], [70, 28, 10], [65, 19, -1], [55, 13, -12], [40, 11, -17]], 9), ...route([[40, 11, -17], [-86, 11, -17, 26], [-86, 64.5, Zb, 26], [-57, 64.5, Zb]], 60, 9).slice(1), ...rev(bent(knee(0, -1, 1, 'x', Zb), 8)).slice(1)]),
  far: m([...bent(knee(0, -1, 1, 'x', Zf), 8), ...soft([[-57, 64.5, Zf], [-75, 77, 13], [-96, 82, 12], [-117, 78, 11], [-133, 60, 10], [-143, 32, 10], [-148, 0, 10], [-146, -38, 10], [-135.5, -73, 10], [-116.5, -103, 10], [-89, -129, 10], [-51, -148, 10], [-10, -154, 10], [28, -147, 10], [50, -134, 7], [70, -118, -2], [83, -104, -13], [87, -91, -19], [77, -80, -20], [58, -77, -20], [44, -77, -20]], 74),
    ...route([[44, -77, -20], [-86, -77, -20, 27], [-86, -134, -20, 27], [44, -134, -20]], 60, 9).slice(1), ...soft([[44, -134, -20], [66, -130, -20], [88, -117, -20], [109, -88, -20], [119, -46, -20], [120, -3, -20], [113, 26, -17], [102, 40, -11], [91, 46, -5], [79, 45.5, Zb]], 36), ...rev(bent(knee(3, 1, -1, 'x', Zb), 8)).slice(1)]),
  body: m([...bent(knee(3, 1, 1, 'x', Zb), 8), ...soft([[79, 64.5, -3], [93, 67, -3], [108, 61, -4], [120, 45, -6], [129, 18, -7], [132, -17, -7], [127, -60, -6], [110, -98, -6], [80, -128, -6], [37, -150, -6], [-10, -157.5, -6], [-56.5, -149, -6], [-100, -125.5, -6], [-129.5, -90.5, -6], [-145.5, -47, -6], [-150, -6, -6], [-144, 35, -6], [-127, 73, -6], [-100, 105, -4], [-62, 131, -2], [-21.5, 143.5, 0], [19, 144.5, 0], [60, 133, 0], [98, 108, 0], [130, 76, 0], [150.5, 38, 0], [161, 0, 0], [162, -32, 0], [156.5, -70, 0], [144, -105, 0], [122.5, -140, 0], [103.2, -171, 0], [88.9, -196.5, 0]], 124)]),
  f: [loop(0, Zf, [[x1 - L, -44, 0], [-53, -56, 1], [-66, -62.5, 3], [-84, -65.5, 5], [-99, -75, 6], [-104, -92, 7], [-97, -109, 8], [-83, -119.5, 7], [-65, -120.5, 4], [-46, -110, 1], [-33.5, -91, 0], [x1 + L, -66, 0], [x1 + L, -44, 0]], 38), loop(1, Zf, [[x2 - L, -49, L], [x2 + L, -49, L]]), loop(2, Zf, [[x3 - L, -50, 0], [18.5, -70, 0], [28, -90, 1], [48, -107, 3], [76, -112.5, 6], [105, -102, 8], [127, -75, 8], [138, -35, 8], [134, -2, 9], [117, 19, 10], [91, 26, 10], [71, 14, 10], [64, -8, 9], [69.5, -31, 8], [84, -51, 6], [92.5, -72, 4], [86, -91, 3], [69, -98, 2], [51, -91, 0], [39, -72, 0], [x3 + L, -50, 0]], 64)],
  b: [loop(0, Zb, [[x1 - L, -44, 0], [-51, -56, 0], [-61, -67, 0], [-66, -80, 0], [-60, -94, 0], [-47, -98, 0], [-35, -90, 0], [x1 + L, -70, 0], [x1 + L, -44, 0]], 26), loop(1, Zb, [[x2 - L, -21, L], [x2 + L, -21, L]]), loop(2, Zb, [[x3 - L, -40, 0], [18.5, -62, 0], [28, -82, 0], [47, -95, 0], [71, -97, 0], [94, -83, 0], [106, -55, 0], [101, -28, 0], [84, -17, 0], [68, -23, 0], [64, -39, 0], [72, -56, 0], [73, -73, 0], [60, -82, 0], [46, -76, 0], [38, -60, 0], [x3 + L, -40, 0]], 54)],
};
/** The outer radius along two tubes that are cones, by the way from their start in meters. */
const steps = table => s => { let i = 1; while (i < table.length - 1 && table[i][0] < s) i++; const [a, p] = table[i - 1], [b, q] = table[i], f = Math.min(1, Math.max(0, (s - a) / (b - a))); return (p + (q - p) * f) / 1000; };
export const radii = { lead: steps([[0, 4.3], [.25, 5.2], [.5, 6.4]]), body: steps([[0, 6.6], [.28, 7], [.48, 7.8], [.78, 9.4], [.94, 11], [1.06, 13], [1.135, 15.6], [1.195, 19], [1.24, 24.7], [1.273, 32.5]]) };
// The flare of the bell: [distance from the rim, radius], read from the photo.
const FLARE = [[0, 154], [2.5, 150], [6.5, 142], [12, 128], [18, 115.5], [27, 101], [37, 88.5], [50, 75.5], [65, 63.5], [82, 53], [100, 45], [115, 39.5], [128, 35], [139, 32.8]];

// Fingerings of the double horn from B1 to F5 by tonalics.com and the chart of Yamaha. T: the thumb valve, which gives the B-flat side.
const LOW = midi('B1'), FINGERS = '123 13 23 12 1 2 0 T23 T12 T1 T2 T 2 0 23 12 1 2 0 12 1 2 0 1 2 0 T23 T12 T1 T2 T T23 T12 T1 T2 T T2 T T23 T12 T1 T2 T'.split(' '), TUBE = { F: 370, B: 274 }, ADD = { F: [45, 22, 70], B: [34, 16, 52] }, DOWN = [2, 1, 3];

export default k => {
  const { group, at, bar, box, cyl, revolve, washer, extrude, many, T } = k, u = v => v / 1000, up = u(5.5), tube = u(6.6), yellow = M.brass, white = M.nickel, sleeve = u(7.2);
  // The horn stands as on a horn stand, which holds it by its bell: the opening looks down, and the large ring leans to one side. It is turned so that the usual view sees the ring almost from the front.
  const tilt = Math.atan2(256, 465), sin = Math.sin(tilt), cos = Math.cos(tilt), yaw = TURN * Math.PI / 180, sy = Math.sin(yaw), cy = Math.cos(yaw), foot = [21.9, -318.3].map(u), shift = [u(105) - (foot[0] * cos - foot[1] * sin), -(foot[0] * sin + foot[1] * cos)];
  const about = (x, y, z) => [x * cy + z * sy, y, z * cy - x * sy], lean = (x, y, z) => about(x * cos - y * sin, x * sin + y * cos, z), move = about(shift[0], shift[1], 0), pose = (...o) => { const g = group(...o); g.rotation.set(0, yaw, tilt, 'YXZ'); g.position.set(...move); return group(g); }, put = p => lean(...p).map((w, i) => w + move[i]), pull = (x, y, z = 0) => about(u(x), u(y), u(z)), face = about(0, 0, 1);
  const v = valve(k, { tiers: [u(-8.5), u(8.5)], cap: 14.2, sides: 22, fine: .5 }), basis = new T.Matrix4().makeBasis(new T.Vector3(0, 1, 0), new T.Vector3(0, 0, -1), new T.Vector3(-1, 0, 0)), stand = (n, ...o) => { const g = group(...o); g.quaternion.setFromRotationMatrix(basis); g.position.set(u(V[n]), u(Y), up); return g; }, four = [0, 1, 2, 3], twin = o => o.clone();
  const { lead, main, flat, far, body, f, b } = tubes, pipeOf = (pts, r = tube, hint = yellow, more) => tubing(pts, r, hint, { sides: 12, ...more }), ferrule = (pts, s, r = u(7.4), long = u(4)) => band(k, pts, s, long, r, white, 16), open = pts => openings(k, pts, u(6));

  // Tubes that do not move.
  const cut = (pts, y) => { const i = pts.findIndex(p => p[1] < u(y)), j = pts.length - 1 - [...pts].reverse().findIndex(p => p[1] < u(y)), on = (p, q) => { const e = (u(y) - p[1]) / (q[1] - p[1]); return p.map((w, n) => w + (q[n] - w) * e); }, a = on(pts[i - 1], pts[i]), z = on(pts[j + 1], pts[j]); return { legs: [[...pts.slice(0, i), a], [z, ...pts.slice(j + 1)]], bow: [a, ...pts.slice(i, j + 1), z] }; };
  const loops = [f, b].map((side, s) => side.map((pts, n) => cut(pts, (s ? [-14, -12, -14] : [-32, -38, -28])[n]))), links = [Zf, Zb].flatMap(z => [0, 1, 2].map(n => m([...bent(knee(n, 1, 1, 'x', z), 5).slice(0, -1), ...rev(bent(knee(n + 1, -1, 1, 'x', z), 5)).slice(1)])));
  const casings = group(four.map(n => stand(n, twin(v.casing), twin(v.pads))), links.map(p => pipeOf(p)), loops.flat().flatMap(l => l.legs.map((p, i) => group(pipeOf(p, tube, white), open(p)[1 - i], pipeOf(i ? [p[0], p[1]] : p.slice(-2), sleeve, white), ferrule(p, i ? .002 : -.002, u(7.9))))));
  const slides = (list, y) => group(list.map(l => group(pipeOf(l.bow), pipeOf([l.bow[0], [l.bow[0][0], l.bow[0][1] + u(y), l.bow[0][2]]], u(6), white, { wall: u(.4) }), pipeOf([l.bow.at(-1), [l.bow.at(-1)[0], l.bow.at(-1)[1] + u(y), l.bow.at(-1)[2]]], u(6), white, { wall: u(.4) }), [.0035, -.0035].map(s => ferrule(l.bow, s, u(7.8))))));
  const strut = (a, c, r = 1.6) => { const [p, q] = [a, c].map(w => w.map(u)); return group(bar(p, q, u(r), white, 10), [[p, q], [q, p]].map(([s, e]) => bar(s, s.map((w, i) => w + (e[i] - w) * .12), u(3.2), white, 12))); };
  const leg = (y, x, z, r = sleeve) => pipeOf(m([[x[0], y, z], [x[1], y, z]]), r, white);

  const flare = [...FLARE.map(([d, r]) => [r, d]), ...FLARE.map(([d, r]) => [r - .8, d]).reverse()].map(p => p.map(u)), bell = pose(); { const g = group(revolve(flare, { crease: .8 }, yellow, 56), at(k.ring(u(153.6), u(2.1), yellow, 56), 0, u(.6), 0), at(washer(u(36.4), u(32.6), u(6), white, 40), 0, u(132), 0)); g.rotation.z = -tilt; g.position.set(foot[0], foot[1], 0); bell.children[0].add(g); }
  const cup = [[4.2, 0], [4.9, 0], [5.4, 24], [7.6, 40], [10.6, 56], [12.6, 61.5], [12.9, 64], [11.6, 65.6], [9.4, 64.6], [8, 61], [4.6, 43], [2.3, 28], [3.1, 10]].map(p => p.map(u)), mouth = revolve(cup, { crease: .4 }, M.silver, 36), way = [lead[0], lead[1]].map(p => new T.Vector3(...p)), out = way[0].clone().sub(way[1]).normalize(); mouth.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), out); mouth.position.copy(way[0]).addScaledVector(out, -u(20));
  const wire = (pts, r = 1.9) => group(pipeOf(m(bent(pts, pts.length * 5)), u(r), white, { sides: 10 }), [pts[0], pts.at(-1)].map(p => at(k.ball(u(r * 1.7), white, 12), ...p.map(u)))), hook = wire([[40, 146, 5], [41, 151, 16], [42, 150, 28], [43, 141, 34], [44, 129, 32], [44, 124, 26]], 2.6);

  // Levers: three for the fingers on one rod, the one for the thumb on a second rod behind it.
  const rods = [[u(30), u(-20)], [u(34), u(-8.5)]], fingers = [-22, -1, 20], rotors = four.map(n => { const r = group(twin(v.rotor)); if (n === 3) r.children[0].rotation.y = Math.PI / 2; return r; }), arms = four.map(() => twin(v.arm)), screws = four.map(() => twin(v.screw)), Zl = -v.hub - v.u(2.4), sheet = (outline, x, y, z, slope) => { const p = extrude(outline, u(1.5), shade(white, .1)); p.geometry.rotateX(Math.PI / 2).rotateZ(slope).translate(x, y, z); return p; };
  const spring = (a, c) => many(new T.TorusGeometry(u(4.1), u(.5), 5, 14), Array.from({ length: 5 }, (_, i) => [0, 0, a + (c - a) * i / 4]), shade(M.steel, -.25));
  const touch = n => { const z = u(V[n] - (n < 3 ? fingers[n] : -50)) - Zl, lo = Math.min(z, 0) - u(3.5), hi = Math.max(z, 0) + u(3.5), hub = at(cyl(u(3.4), u(3.4), hi - lo, white, 18).rotateX(Math.PI / 2), 0, 0, lo); if (n < 3) { const s = at(strap(k, route([[u(30), u(4.6), 0], [u(20), u(2.2), 0, u(30)], [0, 0, 0]], 1).map(p => p.slice(0, 2)), q => u(1.4 + 1.6 * Math.min(1, q * 2)), u(3.4), white), 0, 0, z); return [hub, s, sheet(drop(u(1.8), u(24), u(6.6)), u(27), u(4.4), z, .19)]; }
    const s = at(strap(k, m([[34, 14, 0], [16, 5, 0], [0, 0, 0]]).map(p => p.slice(0, 2)), u(2.4), u(4), white), 0, 0, z); return [hub, s, sheet(drop(u(3), u(19), u(6)), u(11), u(4.4), z + u(.2), .46)]; };
  const works = four.map(n => pullwork(k, v, rods[n < 3 ? 0 : 1], { more: touch(n), turning: [rotors[n], arms[n], screws[n]] })), rod = (n, a, c, r) => bar([u(a), u(Y) + rods[n][0], up - rods[n][1]], [u(c), u(Y) + rods[n][0], up - rods[n][1]], u(r), M.steel, 12), post = (n, x) => bar([u(x), u(66), u(9)], [u(x), u(Y) + rods[n][0], up - rods[n][1]], u(1.8), white, 8);
  const rack = group(rod(0, -44, 47, 1.7), rod(1, -58, 77, 1.5), [-42, 9, 45].map(x => post(0, x)), [-56, 75].map(x => post(1, x)), at(box(u(134), u(2.4), u(5), white), u(9.5), u(70), u(9)), [-30, 5, 24].map((x, i) => at(k.turn(spring(u(-4), u(4)), 0, Math.PI / 2, 0), u([-29, 5, 25][i]), u(Y) + rods[0][0], up - rods[0][1])));

  const part = (name, note, node, explode, more) => ({ name, note, node, explode, ...more }), all = (...o) => pose(four.map(n => stand(n, ...o.map(w => w[n])))), parts = [
    part('Bell', 'Spreads the sound. The right hand of the player rests in it.', bell, [0, 0, 0]),
    part('Body', 'A cone of about 1.3 meters. It winds once round the horn and grows all the way to the bell.', pose(pipeOf(body, s => radii.body(s), yellow, { sides: 18 }), openings(k, body, u(6), u(31.8), 18), ferrule(body, .07), band(k, body, -.004, u(7), u(35.4), white, 40), ferrule(body, .52, u(9.6)), hook, wire([[60, -146, -5], [72, -140, -3], [84, -147, -1], [89, -158, 0]])), [0, u(120), 0]),
    part('Mouthpiece', 'A deep funnel. The lips swing on its rim.', pose(mouth), pull(-150, 140, -230)),
    part('Leadpipe', 'The narrow start of the tube. It gets wider from the first centimeter on.', pose(pipeOf(lead, s => radii.lead(s), white), open(lead)[1], ferrule(lead, .006, u(5.6), u(14)), wire([[-170, 114, -18], [-148, 113, -17], [-137, 100, -13], [-139, 84, -9], [-138, 70, -6]])), pull(-50, 150, -230)),
    part('Main slide', 'Tunes the whole horn. Both sides use it.', pose(pipeOf(main), open(main), leg(-60, [-58, 30], -30), leg(-3.5, [-58, 30], -30), strut([-49, -53, -30], [-49, -10.5, -30]), [.092, -.194].map(s => ferrule(main, s))), pull(15, -10, -400)),
    part('B-flat tube', 'A short way of 27 cm to the valves. The thumb opens it.', pose(pipeOf(flat), open(flat), leg(11, [-60, 30], -17)), pull(0, 20, -110)),
    part('F tube', 'The long way back from the valves: over a meter more. It follows the ring and then makes a fold.', pose(pipeOf(far), open(far), leg(-77, [-58, 30], -20), leg(-134, [-58, 30], -20), strut([-49, -84, -20], [-49, -127, -20])), pull(120, 60, -580)),
    part('Valve casings', 'Four valves in one row, each with two floors: F in front, B-flat behind.', pose(casings), pull(-150, 80, 180)),
    part('F slides', 'Loops for valves 1, 2 and 3 of the long side: 45, 22 and 70 cm.', pose(slides(loops[0], 22)), pull(-30, 10, 330)),
    part('B-flat slides', 'The same three loops for the short side: 34, 16 and 52 cm.', pose(slides(loops[1], 14)), pull(30, -30, 90)),
    part('Rotors', 'Each turns by a quarter. Two passages for each floor.', all(rotors), pull(-235, 90, 290)),
    part('Caps', 'Cover the bearings of the rotors.', all(four.map(() => group(twin(v.cap), twin(v.plate)))), pull(-305, 85, 380)),
    part('Stop arms', 'Limit the turn. A string pulls each of them.', all(arms, screws, works.map(w => w.string)), pull(-190, 130, -90)),
    part('Levers', 'Three for the fingers of the left hand and a long one for the thumb.', pose(rack, four.map(n => stand(n, works[n].lever))), pull(-250, 190, 120)),
  ];

  const side = c => (c.startsWith('T') ? 'B' : 'F'), what = note => { const c = FINGERS[note - LOW], s = side(c), down = [1, 2, 3].map(n => c.includes(n)), base = (s === 'B' ? 34 : 29) - DOWN.reduce((t, d, i) => t + (down[i] ? d : 0), 0); return { s, down, partial: Math.round(2 ** ((note - base) / 12)), cm: DOWN.reduce((t, _, i) => t + (down[i] ? ADD[s][i] : 0), 0) }; };
  const goals = FINGERS.map((_, i) => { const w = what(LOW + i); return [...w.down, w.s === 'B']; }), go = movement(4), P3 = m([[P, 6.3]])[0], hole = (n, sx, sy, z) => [u(V[n]) + sx * P3[0], u(Y) + sy * P3[0], u(z)], pass = (n, a, c, z) => { const p = hole(n, ...a, z), q = hole(n, ...c, z), x = a[0] === c[0] ? a[0] : 0, y = a[1] === c[1] ? a[1] : 0; return [p, [u(V[n]) + x * P3[1], u(Y) + y * P3[1], u(z)], q]; }, UL = [-1, 1], UR = [1, 1], DL = [-1, -1], DR = [1, -1];
  const cross = (n, from, to, z, pts, name) => (pts ? [['Rotors', pass(n, from, from[0] < 0 ? DL : DR, z)], [name, from[0] < 0 ? pts : rev(pts)], ['Rotors', pass(n, to[0] < 0 ? DL : DR, to, z)]] : [['Rotors', pass(n, from, to, z)]]);
  const wave = note => {
    const { s, down, partial } = what(note), way = [['Leadpipe', lead], ['Main slide', main]];
    if (s === 'F') way.push(['Rotors', pass(3, DL, UL, Zf)], ['Valve casings', rev(links[2])], ...cross(2, UR, UL, Zf, down[2] && f[2], 'F slides'), ['Valve casings', rev(links[1])], ...cross(1, UR, UL, Zf, down[1] && f[1], 'F slides'), ['Valve casings', rev(links[0])], ...cross(0, UR, UL, Zf, down[0] && f[0], 'F slides'), ['F tube', far], ['Rotors', pass(3, DR, UR, Zb)]);
    else way.push(['Rotors', pass(3, DL, DR, Zf)], ['B-flat tube', flat], ...cross(0, UL, UR, Zb, down[0] && b[0], 'B-flat slides'), ['Valve casings', links[3]], ...cross(1, UL, UR, Zb, down[1] && b[1], 'B-flat slides'), ['Valve casings', links[4]], ...cross(2, UL, UR, Zb, down[2] && b[2], 'B-flat slides'), ['Valve casings', links[5]], ['Rotors', pass(3, UL, UR, Zb)]);
    way.push(['Body', body], ['Bell', [body.at(-1), [...foot, 0]]]); return way.map(([on, pts]) => ({ on, kind: 'closed', k: partial, pts: pts.map(put), dir: face, size: .015 }));
  };
  const play = {
    low: LOW, high: LOW + FINGERS.length - 1, middle: midi('C4'),
    act(note, t = 0) { const q = go(note == null ? null : goals[note - LOW], t); for (let i = 0; i < 4; i++) works[i].pull(q[i]); },
    wave,
    say(note) { const { s, down, partial, cm } = what(note), n = [1, 2, 3].filter((_, i) => down[i]), list = n.length > 2 ? '1, 2 and 3' : n.join(' and '), name = s === 'B' ? 'B-flat' : 'F'; return `${s === 'B' ? `The thumb opens the B-flat side${n.length ? `, with valve${n.length > 1 ? 's' : ''} ${list}` : ''}` : n.length ? `F side, valve${n.length > 1 ? 's' : ''} ${list}` : 'F side, no valve'}: ${cm ? `the tube grows from ${TUBE[s]} to ${TUBE[s] + cm}` : `${TUBE[s]}`} cm${cm ? '' : ' of tube'}. This is partial ${partial}${n.length ? '' : ` of the horn in ${name}`}.`; },
  };
  return Object.assign(k.assembly({ id: 'french-horn', name: meta.name, parts, dims: [.57, .43, .34] }), { play });
};
