// Hurdy-gurdy: the French vielle à roue with a lute back and six strings.
// Overall 740 x 330 mm as the one in Cleveland, 1918.378. The places on its top are measured in the museum's photo from above. Its tangents stand
// where a string of 350 mm needs them; a Paris instrument of 1742 (V&A O131669) has the same proportion, 310 mm of string on 660 mm. The wheel has 170 mm, the upper end of the usual 140 to 170 mm. All measures here are millimeters.
// It lies on its back. x: across, with the keys at +x, y: up, z: along. The body begins at z = 0, the head is at -z and the crank at +z. The edge of the top is at y = EDGE.
import { M, shade } from '../core/materials.js';
import { hz, midi, stop } from '../core/music.js';
import { again, lady, lay, soon, strap, toMeters, turned } from './build/crank-and-harp.js';
import { curve, pipe, plate, ribbon, skin, smooth, spot, widthOf } from './build/shapes.js';

const EDGE = 124, LONG = 526, WHEEL = 340, R = 85, AXLE = EDGE - 10, BRIDGE = 368, STRING = 350, NUT = BRIDGE - STRING, SIDE = 410, OPEN = midi('G4'), KEYS = 24, PUSH = 7, MELODY = [-14, 8];
/** The height of the melody strings: from the nut up to the wheel and the bridge. */
const high = z => EDGE + 60 + (z - NUT) * .0484, isNatural = n => ![1, 3, 6, 8, 10].includes((OPEN + n) % 12), keyAt = n => NUT + stop(STRING, n);
export const meta = {
  id: 'hurdy-gurdy', name: 'Hurdy-gurdy',
  caption: 'A fiddle with a wheel for a bow. Press a key or a letter: the crank turns the wheel, and wooden tangents shorten the string.',
  view: {},
};

export default k => {
  const { group, at, turn, box, cyl, ball, bar, extrude, revolve, tube, weld, washer } = k, mirror = pts => pts.map(([x, y]) => [-x, y]), across = m => { m.geometry.rotateY(-Math.PI / 2); return m; };

  // The body: a pear-shaped outline, a flat tail, and nine staves.
  const flank = curve([46, 0], [[[66, 30], [98, 95], [120, 158]], [[146, 238], [166, 330], [165, 398]], [[164, 452], [152, 486], [128, 505]]], 12), tail = curve([128, 505], [[[108, 520], [70, 526], [0, LONG]]], 12), rim = [...flank, ...tail.slice(1)], half = again(widthOf(rim)), deep = again(widthOf(curve([50, 0], [[[86, 60], [EDGE, 180], [EDGE, 330]], [[EDGE, 440], [92, 499], [38, 505]]], 20)));
  const shell = (t, a, less = 0) => { const z = 505 * t, w = half(z) - less, d = deep(z) - less, c = Math.cos(a), u = Math.sign(c) * Math.abs(c) ** .85, b = soon(z - 380, 125); return [w * u, EDGE - d * Math.sin(a) ** .9, z + (21 * b - less * t) * (1 - Math.abs(u) ** 3)]; };
  const STAVES = 9, rows = Array.from({ length: 33 }, (_, i) => 1 - (1 - i / 32) ** 1.25), staves = Array.from({ length: STAVES }, (_, j) => skin(rows.map(t => { const a = j / STAVES * Math.PI, b = (j + 1) / STAVES * Math.PI, p = shell(t, a), q = shell(t, b); return [0, .33, .67, 1].map(f => shell(t, a + (b - a) * f).map((v, i) => v * .55 + (p[i] + (q[i] - p[i]) * f) * .45)); }), j % 2 ? M.darkVarnish : M.maple));
  const lining = skin(rows.map(t => Array.from({ length: 19 }, (_, j) => shell(t, j / 18 * Math.PI, 3))), M.spruce, { flip: true }), front = extrude(Array.from({ length: 19 }, (_, j) => { const [x, y] = shell(0, j / 18 * Math.PI, 1); return [x, y - .4]; }), 40, M.varnish); front.geometry.translate(0, 0, 17);
  const end = [...rim.filter(([, z]) => z > 440), ...rim.filter(([, z]) => z > 440).reverse().slice(1).map(([x, z]) => [-x, z])], apron = skin(end.map(([x, z], i) => { const a = end[Math.max(0, i - 1)], b = end[Math.min(end.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l * 1.6, -(b[0] - a[0]) / l * 1.6], s = Math.abs(i / (end.length - 1) * 2 - 1), h = 40 - 22 * soon(s - .55, .4); return [[x + n[0], EDGE - .5, z + n[1]], [x + n[0], EDGE - h, z + n[1]]]; }), M.darkVarnish);
  // The end of the body at a place across, and the two small bars of bone there that hold the drones.
  const shore = x => { const i = tail.findIndex(p => p[0] <= x), [a, b] = tail[i - 1], [c, d] = tail[i]; return b + (d - b) * (a - x) / (a - c); }, hold = x => [x, EDGE - 13, shore(Math.abs(x)) + 3.4];
  const button = (a, b) => turned(a, b, [[4, 0], [4, .35], [9, .45], [10, .62], [6, .72], [7, .85], [4, 1]], M.ivory, 16), back = group(staves, lining, front, apron, at(box(290, 16, 14, M.spruce), 0, AXLE - 8, 303), at(box(70, 44, 16, M.spruce), 0, EDGE - 46, 504), [1, -1].map(s => bar(hold(s * 77), hold(s * 97), 2.6, M.ivory, 12)), button([128, EDGE - 36, 494], [140, EDGE - 38, 512]), button([-128, EDGE - 36, 494], [-140, EDGE - 38, 512]), button([0, EDGE - 32, -2], [0, EDGE - 38, -20]));

  // The top: nearly flat, with a striped edge, two sound holes and a slot for the wheel.
  const bulge = z => 8 * Math.sin(Math.PI * Math.min(1, Math.max(0, z / LONG))) ** .6, top = (z, s) => EDGE + 3.2 + bulge(z) * (1 - Math.abs(s) ** 2.2), onTop = (x, z) => top(z, Math.min(1, Math.abs(x) / Math.max(1, half(z)))), over = rim.map(([x, z]) => [x ? x + 1.6 : 0, z > 480 ? z + 1.6 * (z - 480) / 46 : z]);
  const inner = rim.filter(([x, z]) => z > 3 && x > 1).map(([x, z], i, a) => { const p = a[Math.max(0, i - 1)], q = a[Math.min(a.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [x - (q[1] - p[1]) / l * 5, 0, z + (q[0] - p[0]) / l * 5]; }), loop = smooth([...inner, ...inner.slice().reverse().map(([x, y, z]) => [-x, y, z])], 256).map(p => [p.x, p.z]);
  const stripes = [M.ebony, M.ivory].map((m, i) => weld(group(Array.from({ length: 32 }, (_, j) => ribbon(loop.slice((j * 2 + i) * 4, (j * 2 + i) * 4 + 5), 7.4, onTop, m, .5))), m)), hole = s => {
    // A C with a small point in the middle of its inner edge.
    const line = curve([s * 142, 452], [[[s * 134, 432], [s * 108, 434], [s * 99, 450]], [[s * 88, 462], [s * 80, 480], [s * 88, 496]]], 14), n = line.length - 1, inner = t => 1.6 + 3.4 * Math.sin(Math.PI * t) + 7 * Math.exp(-Math.abs(2 * t - 1) * 9);
    const middle = line.map(([x, z], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = s * (inner(i / n) - 2.4) / 2; return [x + (b[1] - a[1]) / l * e, z - (b[0] - a[0]) / l * e]; });
    return [ribbon(middle, t => inner(t) + 2.4, onTop, M.hollow, .5), spot(s * 141, 453, 5.5, onTop, M.hollow, .5), spot(s * 88, 495, 5.5, onTop, M.hollow, .5)];
  };
  const strip = (a, b, w, m, lift = .5) => ribbon(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }), w, onTop, m, lift), hook = turned([-96, onTop(-96, 296), 296], [-96, onTop(-96, 296) + 17, 296], [[5, 0], [3, .2], [5, .45], [3, .65], [4.5, .85], [2, 1]], M.ivory, 14);
  const soundboard = group(plate(over, top, 3, shade(M.spruce, -.06), 22), stripes, hole(1), hole(-1), strip([-88, WHEEL], [88, WHEEL], 19, M.hollow), strip([-110, SIDE], [-91, SIDE], 9, M.ivory, .9), hook);

  // The wheel on its axle. It turns about z, so its node stands at the axle.
  const grain = s => turn(group([-66, -49, -31, -12, 9, 27, 46, 63].map((o, i) => { const w = Math.sqrt(78 ** 2 - o * o); return ribbon(Array.from({ length: 9 }, (_, j) => { const u = j / 4 - 1; return [o + (3 + i % 3) * (1 - u * u), u * w]; }), 1.1, () => 5.6, M.walnut, .4); })), s > 0 ? 0 : Math.PI, 0, 0);
  const disc = turn(group(at(cyl(R - 4.5, R - 4.5, 11, M.pear, 72), 0, -5.5, 0), at(washer(R, R - 5, 14, M.boxwood, 90), 0, -7, 0), grain(1), grain(-1), at(cyl(13, 13, 20, M.iron, 24), 0, -10, 0)), Math.PI / 2, 0, 0), wheel = group(disc, bar([0, 0, -42], [0, 0, LONG - WHEEL + 4], 4.5, M.steel, 16));
  const arm = curve([0, 0], [[[-10, -20], [-26, -22], [-38, -6]], [[-48, 8], [-62, 12], [-75, -4]]], 14), crank = group(turned([0, 0, 1], [0, 0, 15], [[12, 0], [12, .25], [9, .35], [9, 1]], M.iron), at(strap(k, arm, t => 13 - 4 * t, 4.5, M.iron), 0, 0, 9), turned([-75, -4, 4], [-75, -4, 16], [[7, 0], [7, 1]], M.iron), turned([-75, -4, 16], [-75, -4, 62], [[9, 0], [7, .12], [7.5, .3], [9, .48], [14, .66], [16, .8], [14, .92], [8, .985], [2, 1]], M.ivory, 28));

  // The cover of the wheel: a bent strip of wood on two feet.
  const hoop = (a, w, h) => [w * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .9, EDGE + 7 + h * Math.sin(a) ** .85], band = (w, h, a, b, m, flip) => skin(Array.from({ length: 37 }, (_, i) => { const [x, y] = hoop(i / 36 * Math.PI, w, h); return [[x, y, WHEEL + a], [x, y, WHEEL + b]]; }), m, { flip }), lip = z => skin(Array.from({ length: 37 }, (_, i) => [hoop(i / 36 * Math.PI, 118, 86), hoop(i / 36 * Math.PI, 115.5, 83.5)].map(([x, y]) => [x, y, WHEEL + z])), M.ebony, { flip: z > 0 });
  const guard = group(band(118, 86, -25, 25, M.ebony), band(115.5, 83.5, -25, 25, M.walnut, true), lip(-25), lip(25), band(118.5, 86.5, -21, -19.5, M.ivory), band(118.5, 86.5, 19.5, 21, M.ivory), [1, -1].flatMap(s => [at(box(20, 6, 56, M.ivory), s * 119, onTop(120, WHEEL) - .5, WHEEL), at(box(13, 6, 51, M.ivory), s * 119, onTop(120, WHEEL) + 5.5, WHEEL)]));

  // The box for the keys, with the nut. The stems of the keys cross both of its long walls.
  const wide = n => (n < 14 ? 7.5 : 5), upper = n => high(keyAt(n)) - (isNatural(n) ? 27 : 16), list = Array.from({ length: KEYS }, (_, i) => i + 1), lidY = z => high(z) + 9;
  const wall = s => at(across(extrude([[-20, lidY(-20)], [301, lidY(301)], ...Array.from({ length: 11 }, (_, i) => { const z = 301 - 30 * i; return [z, onTop(28, z) + .2]; }), [-2, EDGE + 3.4]], 4, M.pear, list.map(n => { const a = keyAt(n) - wide(n) / 2 - .5, b = a + wide(n) + 1, y = upper(n); return [[a, y - 8.6], [b, y - 8.6], [b, y + .6], [a, y + .6]]; }))), s * 28, 0, 0);
  const wedge = s => { const pts = [[30, 5], [30, 40], [40, 34], [54, 30.4], [63, 30.2], [68, 27.8], [73, 28], [77, 31], [78, 23], [60, 9], [44, 5]].map(([x, y]) => [x, EDGE + y]); return at(extrude(s > 0 ? pts : mirror(pts), 8, M.varnish), 0, 0, -3); };
  const keybox = group(wall(1), wall(-1), at(box(52, high(299) - 10 - onTop(0, 299), 4, M.pear), 0, onTop(0, 299), 299), at(box(52, high(NUT) - .5 - onTop(0, NUT), 5, M.varnish), 0, onTop(0, NUT), NUT), wedge(1), wedge(-1));
  const onLid = (x, z) => lidY(z) + 5 + 3 * (1 - (x / 33) ** 2), cover = Array.from({ length: 9 }, (_, i) => -21 + 324 * i / 8), oval = (z, a, b) => { const m = spot(0, 0, 1, () => 0, M.pearl, 0); m.geometry.scale(a, 1, b); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), onLid(p.getX(i), z + p.getZ(i)) + .4, z + p.getZ(i)); return m; };
  const petals = (z, r) => Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 2 * Math.PI; return spot(r * Math.cos(a), z + r * Math.sin(a), r * .42, onLid, M.pearl, .4); });
  const lid = group(skin(cover.map(z => [...Array.from({ length: 13 }, (_, i) => { const x = 33 - 66 * i / 12; return [x, onLid(x, z), z]; }), [-33, lidY(z) + .3, z], [33, lidY(z) + .3, z]]), M.ebony, { around: true, ends: true }), [-1, 1].map(s => ribbon(cover.map(z => [s * 28.5, z]), 1.3, onLid, M.ivory, .4)), oval(140, 12, 21), petals(12, 9), petals(72, 6), petals(208, 6), petals(268, 9));

  // Keys: ebony for the natural notes, bone for the others. Each has a stem, a head, and two tangents of wood.
  const natural = list.filter(isNatural), raised = list.filter(n => !isNatural(n)), span = n => { const own = isNatural(n) ? natural : raised, i = own.indexOf(n), z = keyAt(n), most = isNatural(n) ? 10 : 11.5, a = i ? Math.max(z - most, (z + keyAt(own[i - 1])) / 2) : z - most, b = i < own.length - 1 ? Math.min(z + most, (z + keyAt(own[i + 1])) / 2) : z + 9; return [a + .4, b - .4]; };
  const key = n => { const z = keyAt(n), y = upper(n), [a, b] = span(n), w = wide(n); return isNatural(n) ? group(at(box(73, 8, w, M.ebony), 1.5, y - 8, z), at(box(18, 10, b - a, shade(M.ebony, .05)), 47.5, y - 9.4, (a + b) / 2)) : group(at(box(76, 8, w, M.bone), 3, y - 8, z), at(box(6, 10, b - a, M.bone), 44, y - 9, (a + b) / 2)); };
  const flags = n => { const z = keyAt(n), y = upper(n), h = high(z) + 4.5 - y; return group(MELODY.map(x => at(box(3, h, Math.min(5.5, wide(n)), M.maple), x + PUSH + 2, y, z))); }, keys = list.map(key), tangents = list.map(flags);

  // The pegbox falls in a curve to a carved head that looks up. The pegs go through its board, and it is open below.
  const slope = curve([-20, 68], [[[-38, 57], [-56, 38], [-65, 14]], [[-73, -5], [-80, -19], [-84, -31]]], 9), under = curve([-83, -36], [[[-66, -45], [-39, -41], [-24, -28]], [[-15, -20], [-10, -15], [-3, -14]]], 6), inside = z => 23 + 8 * Math.min(0, (z + 20) / 64), boardAt = t => { const x = t * (slope.length - 1), i = Math.min(slope.length - 2, Math.floor(x)), f = x - i, a = slope[i], b = slope[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { p: [a[0] + (b[0] - a[0]) * f, EDGE + a[1] + (b[1] - a[1]) * f], n: [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] }; };
  const cheek = s => { const m = across(extrude([...slope, ...under, [-3, 3.4]].map(([z, y]) => [z, EDGE + y]), 5, M.varnish)), p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + s * (inside(p.getZ(i)) + 2.5)); return m; };
  const plank = skin(Array.from({ length: 19 }, (_, i) => { const { p: [z, y], n } = boardAt(i / 18 * .9), w = inside(z); return [[-w, 2.5], [w, 2.5], [w, 7.5], [-w, 7.5]].map(([x, d]) => [x, y - n[1] * d, z - n[0] * d]); }), shade(M.varnish, .12), { around: true, ends: true });
  const pegbox = group(cheek(1), cheek(-1), plank, lay(lady(k, 64, M.boxwood, M.darkVarnish, M.ivory), [0, EDGE - 11, -82], [0, -.2, -.98], [0, .98, -.2]));
  // A peg: a thick round head with an eye of bone on each side and a button on its rim.
  const peg = () => { const disk = revolve([[0, -4], [8.8, -4], [11, -2.4], [11, 2.4], [8.8, 4], [0, 4]], {}, M.rosewood, 28); disk.geometry.rotateZ(Math.PI / 2).translate(0, 25, 0); return group(turned([0, -40, 0], [0, 16, 0], [[2.6, 0], [4.4, 1]], M.rosewood, 12), disk, bar([-4.4, 25, 0], [4.4, 25, 0], 4, M.bone, 16), at(ball(2.4, M.ivory, 10), 0, 36.6, 0)); };
  const pegs = group([.1, .33, .57].flatMap((t, i) => [1, -1].map(s => { const [z, y] = boardAt(t).p; return lay(turn(peg(), 0, s * [.5, -.35, .9][i], 0), [s * (inside(z) - 10.5), y, z], [0, .8, -.6], [0, .6, .8]); })));

  // Bridges. The chien, the dog, stands loose: its tail sits in a slot, the trompette presses on it, and its foot can beat on the plate of bone.
  const base = onTop(0, BRIDGE) - .4, crest = high(BRIDGE) - .5, flankOf = [[30, base], [30, base + 5], [26, base + 12], [21, base + 18], [25, base + 25], [21, base + 31], [18.5, base + 42], [23, base + 48], [20, crest - 6], [23, crest - 3], [23, crest]], bridge = at(extrude([...flankOf, ...mirror(flankOf).reverse()], 8, M.varnish, [[[0, base + 44], [-4, base + 34], [-11, base + 24], [-12, base + 17], [-7, base + 12], [-3, base + 15], [0, base + 20], [3, base + 15], [7, base + 12], [12, base + 17], [11, base + 24], [4, base + 34]]]), 0, 0, BRIDGE);
  const horn = [[34, 7], [43, 14], [46, 30], [44, 44], [48, 47], [54, 44], [60, 36], [68, 32.6], [79, 32.2], [84, 36], [89, 34], [87, 28], [78, 26.5], [68, 24.4]].map(([x, y]) => [x, EDGE + y]), two = [[66, 20.6], [74, 20], [84, 20], [89, 23], [94, 20], [92, 15], [82, 13], [74, 11], [72, 7]].map(([x, y]) => [x, EDGE + y]), slot = [[62, 21], [62, 16.4], [54, 16.4], [54, 10], [62, 10], [62, 7]].map(([x, y]) => [x, EDGE + y]);
  const drones = group(at(extrude([...horn, ...two], 7, M.varnish), 0, 0, SIDE), at(extrude(mirror([...horn, ...slot]), 7, M.varnish), 0, 0, SIDE)), ground = onTop(-100, SIDE) - EDGE + 1, PIVOT = [-57, EDGE + 13, SIDE];
  const dog = extrude([[54.4, 10.6], [54.4, 15.8], [62, 16], [70, 18.4], [77, 20.2], [84, 20], [88, 24.5], [92, 25], [97, 21], [102, 15], [107, ground + 4], [107, ground], [97, ground], [94, 12.4], [87, 13.6], [76, 12.4], [66, 10.6]].map(([x, y]) => [-x - PIVOT[0], EDGE + y - PIVOT[1]]), 6, M.boxwood);

  // The tailpiece is a sloping board. The peg in it pulls a thread at the trompette.
  const boardY = z => EDGE + 74 - (z - 377) * .455, w2 = z => 25 - (z - 377) * .065, onBoard = (x, z) => boardY(z) + 2.4 * (1 - (x / w2(z)) ** 2), zs = Array.from({ length: 9 }, (_, i) => 377 + 146 * i / 8), tailpiece = group(skin(zs.map(z => [...Array.from({ length: 11 }, (_, i) => { const x = w2(z) * (1 - i / 5); return [x, onBoard(x, z), z]; }), [-w2(z), boardY(z) - 6, z], [w2(z), boardY(z) - 6, z]]), M.ebony, { around: true, ends: true }), [-1, 1].map(s => ribbon(zs.map(z => [s * (w2(z) - 4), z]), 1.2, onBoard, M.ivory, .4)), at(box(32, 9, 5, M.ivory), 0, EDGE + 2, LONG + 1), MELODY.map(x => turned([x, boardY(388) - 14, 388], [x, boardY(388) - 4, 388], [[3, 0], [3, 1]], M.rosewood, 10)));
  const PEG = 452, knob = ball(11.5, M.rosewood, 20), grip = [-83.4, EDGE + 18.6, 428]; knob.geometry.scale(1, 1, .45).rotateY(.5); const tirant = group(turned([0, boardY(PEG) - 16, PEG], [0, boardY(PEG) + 14, PEG], [[3.4, 0], [4.4, 1]], M.rosewood, 14), at(knob, 0, boardY(PEG) + 21, PEG), tube([[4, boardY(PEG) - 12, PEG], [0, boardY(PEG) - 12, PEG + 4.4], [-4.4, boardY(PEG) - 12, PEG], [-40, EDGE + 21, 441], grip], .5, M.gut, 40, 6));

  // Strings: a thread of cotton lies between each string and the wheel.
  const rosin = (a, r) => [Math.sin(a) * (R + r), AXLE + Math.cos(a) * (R + r), WHEEL], cotton = p => bar([p[0], p[1], WHEEL - 9], [p[0], p[1], WHEEL + 9], 1.7, M.white, 8), path = (pts, r, hint) => group(pts.slice(1).map((p, i) => bar(pts[i], p, r, hint, 7)));
  const melody = group(MELODY.flatMap(x => [path([[x * .9, EDGE + 26, -44], [x, EDGE + 47, -14], [x, high(NUT), NUT], [x, high(WHEEL), WHEEL], [x, high(BRIDGE), BRIDGE], [x, boardY(388) - 10, 388]], .5, M.gut), cotton([x, high(WHEEL)])]));
  const drone = (s, a, r, [nx, ny], [bx, by], back) => { const w = rosin(s * a, r), e = bx + 8, z = shore(e), m = r > .8 ? M.nickel : M.gut; return [path([[s * (inside(back) + 4), EDGE - 9 + (back + 46) * .3, back], [s * nx, EDGE + ny + r, -3], w, [s * bx, EDGE + by + r, SIDE], [s * e, EDGE + 4 + r, z + .8], [s * e, EDGE + 2.8, z + 1.9 + r], [s * e, EDGE - 10, z + 3.6]], r, m), bar(hold(s * (e - 1.7)), hold(s * (e + 1.7)), 3 + r, m, 12), bar([s * e, EDGE - 15, z + 5.4], [s * (e + 2.5), EDGE - 23, z + 4.4], r, m), cotton(w)]; };
  const hum = group([drone(-1, 1.047, .8, [59, 30.3], [76, 32.3], -62), drone(-1, 1.22, .7, [70, 27.9], [81, 20.2], -46), drone(1, 1.047, 1, [59, 30.3], [76, 32.3], -62), drone(1, 1.22, 1.25, [70, 27.9], [81, 20], -46)].flat());

  const part = (name, note, node, explode, more) => { toMeters(node); return { name, note, node, explode: (Array.isArray(explode[0]) ? explode : [explode]).map(e => e.map(v => v / 1000)), ...more, ...(more?.at && { at: more.at.map(v => v / 1000) }) }; };
  const parts = [
    part('Lute back', 'Nine thin staves, bent and glued like the back of a lute.', back, [0, 0, 0]),
    part('Soundboard', 'A thin board. The bridges stand on it, and it makes the sound loud.', soundboard, [0, 110, 0]),
    part('Wheel', 'A wooden disk with rosin on its rim. It is a bow without an end.', wheel, [[0, 215, 0], [-70, 215, -10]], { at: [0, AXLE, WHEEL], turns: true }),
    part('Crank', 'The right hand turns it.', crank, [0, 0, 90], { at: [0, AXLE, LONG], aim: crank.children[0] /* its hub: the grip goes around */ }),
    part('Wheel cover', 'Keeps sleeves and hands off the rosin.', guard, [0, 395, 30]),
    part('Keybox', 'Holds the keys in two rows of slots, and the nut at its far end.', keybox, [0, 225, -40]),
    part('Lid', 'Keeps the tangents in their place and out of the dust.', lid, [0, 400, -40]),
    part('Keys', 'Ebony for the natural notes, bone for the sharps. They fall back by their own weight.', group(keys), [[0, 225, -40], [140, 225, -40]]),
    part('Tangents', 'Two small wooden flags on each key. They stop the two melody strings.', group(tangents), [0, 310, -40]),
    part('Pegbox and head', 'Six pegs, and a carved head for show.', pegbox, [0, 150, -120]),
    part('Pegs', 'One for each string. They hold by friction.', pegs, [0, 225, -150]),
    part('Main bridge', 'Carries the melody strings and stands behind the wheel.', bridge, [0, 190, 100]),
    part('Drone bridges', 'Two low bridges with arms, one on each side.', drones, [0, 165, 80]),
    part('Buzzing bridge', 'The French call it the dog. It stands loose and rattles when the crank gets a jerk.', dog, [-60, 200, 120], { at: PIVOT }),
    part('Tailpiece', 'Holds the melody strings.', tailpiece, [0, 260, 170]),
    part('Tirant', 'A peg with a thread. It pulls at the trompette and sets how easily the dog buzzes.', tirant, [0, 330, 190]),
    part('Melody strings', 'Two strings in unison on G. They run through the keybox.', melody, [0, 500, 0]),
    part('Drone strings', 'Four strings that hold their note, two on each side. The highest one is the trompette.', hum, [0, 470, 0]),
  ];

  /** Turns the crank by an angle, clockwise for someone who looks at the handle. */
  const spin = a => { wheel.rotation.z = crank.rotation.z = -a; }; let start = 0, now = 0, last = 0;
  const play = {
    low: OPEN, high: OPEN + KEYS, middle: midi('G5'),
    /** The crank turns about once in a second, with two jerks in each turn. At each jerk the dog lifts its foot and rattles. When the next note begins, the crank goes on from its place, as a hand does. */
    act(note, t = 0) {
      const n = note == null ? 0 : note - OPEN, x = -PUSH / 1000 * soon(t, .06); for (let i = 0; i < KEYS; i++) keys[i].position.x = tangents[i].position.x = i + 1 === n ? x : 0;
      if (note == null) { spin(start = now = last = 0); dog.rotation.z = 0; return; }
      if (t < last) start = now; last = t; const a = now = start + 2 * Math.PI * .95 * t; spin(a - .3 * Math.sin(2 * a)); dog.rotation.z = -.05 * Math.max(0, -Math.cos(2 * a)) ** 2 * Math.abs(Math.sin(t * 70));
    },
    wave(note) { const z = keyAt(note - OPEN), p = q => [MELODY[1] / 1000, high(q) / 1000, q / 1000]; return [{ on: 'Melody strings', kind: 'string', k: 1, pts: [p(z), p(BRIDGE)], dir: [1, 0, 0], size: .011 }]; },
    say(note) { const n = note - OPEN, f = Math.round(hz(note)); return n ? `Key ${n} of ${KEYS}. Its two tangents leave ${Math.round(STRING - stop(STRING, n))} of ${STRING} mm of string, and they swing ${f} times in a second.` : `No key is down. The whole string of ${STRING} mm swings ${f} times in a second.`; },
  };
  return Object.assign(k.assembly({ id: meta.id, name: meta.name, parts, dims: [.33, .215, .74] }), { play });
};
