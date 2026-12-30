// Electric bass with a solid body and four strings, after the usual type with a split pickup since 1957. Measures in millimeters.
// Sources: scale 34 inches, 20 frets, four screws at the neck, split pickup: Wikipedia, Fender Precision Bass.
// The outlines of body and head are read from the drawing of a design patent of the 1950s and from a photo, and scaled to the string length. All other small measures are estimates.
import { M, shade } from '../core/materials.js';
import { midi } from '../core/music.js';
import { electrics, round } from './build/electric.js';
export const meta = {
  id: 'electric-bass', name: 'Electric bass',
  caption: 'Four long strings over a solid body. Press a key or a letter: a fret sets the length, and the string shows its wave.',
  view: { target: [0, .1, -.28], height: 1 },
};

const Z = -128, half = (x, z) => ({ at: [x, z], high: 5, poles: [-14.2, -4.7, 4.7, 14.2], ears: [-33.5, 33.5], color: M.black, box: d => round(x - 28.5 - d, x + 28.5 + d, z - 14 - d, z + 14 + d, 2) });
const plan = {
  scale: 864, frets: 20, tuning: ['E1', 'A1', 'D2', 'G2'].map(midi), middle: midi('E2'), wound: 4, gauge: [1.3, 1.05, .85, .65], setback: [6, 4, 2, 0], swing: 20, finger: 6.5,
  plate: 2, thick: 44.5, width: 328, tail: 82, headLong: 216, edge: 11, finish: M.varnish, wood: shade(M.maple, .06),
  arm: [-150, 96, 40, 6], belly: [-330, -60, 34, 6],
  outline: [
    [-32, -327], [-44, -328], [-58, -333], [-71, -344], [-81, -358], [-88, -374], [-92, -394], [-96, -412], [-104, -426], [-117, -432], [-129, -425], [-136.5, -407], [-140, -384], [-141, -358], [-140, -330], [-136, -300], [-130, -272], [-123, -243], [-119, -218], [-118.5, -198], [-122, -176], [-130, -148], [-141, -117], [-153, -86], [-163, -54], [-167, -24], [-165, 4], [-157, 25], [-143, 44], [-123, 60], [-95, 73], [-60, 80], [-18, 82],
    [30, 81.5], [70, 77], [101, 67], [128, 50], [147, 28], [157, 3], [161, -23], [158, -50], [149, -82], [136, -119], [124, -153], [116.5, -184], [115.5, -207], [119, -232], [124, -259], [127.5, -284], [126, -308], [118, -326], [107, -333], [96, -331], [88, -321], [82, -308], [74, -296], [62, -289], [46, -286], [32, -285]],
  pocket: { w: 32, z0: -267, z1: -284, z2: -327, z3: -338, deep: 16 },
  holes: [{ top: true, deep: 24, line: [[-52, -160], [48, -160], [58, -148], [66, -122], [90, -92], [112, -72], [128, -50], [135, -20], [130, 8], [118, 32], [104, 38], [98, 28], [102, 0], [98, -34], [84, -62], [66, -84], [50, -94], [-14, -94], [-14, -122], [-52, -122]].reverse(), inside: { deep: 38, line: [[98, -76], [112, -68], [126, -48], [132, -20], [127, 7], [116, 29], [106, 32], [106, 0], [102, -36], [90, -62]].reverse() } }],
  buttons: [[0, 82, -Math.PI / 2], [-119, -432, Math.PI * .54]],
  nut: 43, heel: 63, board: 5.5, boardOver: 10, radius: 184, over: 6, spreadNut: 34, spread: 57, neck: [22, 25], dot: 3.2, boardWood: M.rosewood, headDrop: 11.5, headThick: 15.5,
  head: [[-21.5, 3], [-21.6, 0], [-21.9, -4.8], [-26.1, -12.5], [-33.8, -18.2], [-43.4, -23.4], [-49.5, -28.8], [-52.6, -37.4], [-51.5, -49], [-42.5, -86.5], [-33.4, -124.2], [-24.3, -162], [-15.2, -199.7], [-8.8, -208.3], [0.8, -215], [14.2, -218], [27.6, -216.4], [38.2, -209.3], [45.3, -198.7], [48.4, -185.3], [46.8, -172.8], [41.1, -162.2], [33.4, -156], [28.6, -152.5], [26.9, -148], [27.8, -142.5], [32.4, -126.5], [38.2, -106.6], [43.4, -86.4], [46.8, -68.2], [48.2, -54.5], [47.6, -50.4], [41.1, -46], [33.4, -38.4], [26.7, -26], [22.8, -12.5], [21.6, -4.8], [21.5, 3]],
  posts: [[-26.1, -42.2], [-15.6, -86.8], [-5, -132.9], [6.1, -178.9]], lean: -.236, tuner: { open: true, post: 5.6, high: 17, gear: 10.5, reach: 46, stem: 2.6 }, tree: [[2.9, 14.9, -72, 2, 9]], neckPlate: [51, 64],
  guardThick: 2.3, guardColor: shade(M.rosewood, .12),
  guard: [
    [[-32, -313], [-39, -321], [-48, -324], [-54, -317], [-54, -296], [-52, -270], [-54, -240], [-62, -204], [-73, -166], [-78, -138], [-76, -112], [-67, -92], [-50, -83], [-20, -81], [20, -81], [56, -80], [76, -70], [88, -48], [93, -22], [92, 4], [85, 28], [78, 44], [84, 52], [100, 50], [119, 39], [137, 14], [147, -18], [146, -50], [136, -87], [120, -130], [108, -164], [103, -190], [104, -214], [110, -244], [115, -276], [115, -302], [108, -318], [98, -319], [92, -308], [85, -291], [74, -279], [58, -273], [32, -271]], [[32, -266.6], [-32, -266.6]]],
  guardScrews: [[-47, -316], [-47, -262], [-68, -164], [-68, -108], [-20, -87], [44, -86], [84, -62], [87, 38], [130, 12], [140, -34], [120, -112], [98, -168], [109, -268], [103, -312], [48, -266]],
  guardHoles: [[[-47.1, Z - 28.6], [11.1, Z - 28.6], [11.1, Z - .6], [47.1, Z - .6], [47.1, Z + 28.6], [-11.1, Z + 28.6], [-11.1, Z + .6], [-47.1, Z + .6]]],
  pickups: [half(-18, Z - 14.2), half(18, Z + 14.2)],
  controls: [{ kind: 'pot', at: [118, -52] }, { kind: 'pot', at: [121, -13] }], knob: { high: 10, color: M.nickel },
  wires: y => [
    [[[10, y - 17, -138], [40, y - 20, -140], [58, y - 20, -124], [72, y - 21, -104], [96, y - 22, -80], [112, y - 14, -66]], M.white], [[[40, y - 17, -106], [60, y - 21, -98], [82, y - 23, -80], [100, y - 24, -58], [108, y - 14, -44]], M.white], [[[12, y - 18, -134], [30, y - 21, -120], [36, y - 19, -112]], M.black],
    [[[118, y - 14, -40], [110, y - 24, -34], [112, y - 22, -28], [116, y - 14, -26]], shade(M.felt, .1)], [[[112, y - 14, -40], [104, y - 26, -20], [104, y - 26, 6], [108, y - 18, 20]], M.white], [[[126, y - 14, -2], [122, y - 26, 6], [114, y - 24, 14], [112, y - 18, 20]], M.black]],
  wireExtra: (k, y) => k.at(k.turn(k.cyl(8, 8, 3.6, M.varnish, 24), Math.PI / 2, 0, 0), 121, y - 26, -30),
  extra: (k, y) => k.group(k.at(k.turn(k.slab(64, 8, 9, 3, M.black), 0, -1.22, 0), 66, y, -212), k.many(k.cyl(3, 2.4, 1.4, {}, 12), [[57.4, y + 8, -235.5], [74.6, y + 8, -188.5]], M.nickel)),
  jack: (k, kit, y, over) => k.at(k.group(k.cyl(8, 8, 2.4, M.nickel, 6), k.washer(5.6, 3.3, 4.4, M.nickel, 24), k.at(k.cyl(3.4, 3.4, .5, M.hollow, 20), 0, 2.5, 0), k.at(k.cyl(6.2, 6.2, 16, M.black, 20), 0, -18.6, 0), k.at(k.box(22, 1, 7, M.brass), 5, -18, 0), k.at(k.box(1.6, 11, 6, M.brass), 14, -29, 0)), 112, over + .1, 24),
  bridge(k, { flat, spring }, { yTop, n, saddle }) {
    const { group, at, many, cyl, box, bar, weld, turn, revolve } = k, thick = 2, floor = yTop + .2 + thick, lip = 34, X = Array.from({ length: n }, (_, i) => saddle(i)[0]);
    const plate = weld(group(flat(round(-41, 41, -13, lip, 4), yTop + .2, thick, {}), at(box(82, 13, 2, {}), 0, yTop + .2, lip)), M.nickel);
    const bolts = many(revolve([[0, 0], [4.2, 0], [3.8, 1.4], [2, 2.6], [0, 2.8]], {}, {}, 14), [[-34, -7], [0, -7], [34, -7], [-19, 27], [19, 27]].map(([x, z]) => [x, floor, z]), shade(M.nickel, -.08));
    // A saddle is a threaded steel rod on two set screws. The long screw at the rear moves it.
    const seats = X.map((x, i) => { const [, ys, z] = saddle(i), y = ys - 5.4, rod = revolve([[0, -8.6], ...Array.from({ length: 13 }, (_, j) => [j % 2 ? 4.9 : 4.2, -8.6 + j * 17.2 / 12]), [0, 8.6]], { crease: .95 }, {}, 14); rod.geometry.rotateZ(Math.PI / 2).translate(x, y, z); return weld(group(rod, [-6, 6].map(d => at(cyl(1.7, 1.7, y + 5 - floor, {}, 8), x + d, floor, z)), bar([x, y, z + 3], [x, y, lip + 3], 1.4, {}, 8), at(turn(cyl(3, 2.6, 2, {}, 12), Math.PI / 2, 0, 0), x, y, lip + 1.2)), M.steel); });
    const coils = X.map((x, i) => spring(x, saddle(i)[1] - 5.4, saddle(i)[2] + 5, lip - 1.2, 2.9, .5, 7, M.steel, 9));
    return { plate: group(plate, bolts, seats, coils), end: (i, r, hint) => { const [x, ys, z] = saddle(i), y = floor + 3.4, side = x + 5; return group(bar([x, ys, z], [side, y, lip], r, hint, 6), bar([side, y, lip - 1], [side, y, lip + 5], r * 1.5, M.varnish, 8), at(turn(cyl(3, 3, 3, M.brass, 14), 0, 0, 0), side, y - 1.5, lip + 6.6)); } };
  },
  // A fingertip pulls the string from below, near the pickup.
  pluck(k, { saddle, nut, S }) {
    const tip = k.ball(7.5, M.sound, 16), node = k.group(tip), z = -176, mm = v => v / 1000; tip.geometry.scale(1, 1.5, 1.1); node.visible = false;
    const place = i => { const a = nut(i), b = saddle(i), t = (z + S) / (S + b[2]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
    return { node, move(i, t) { node.visible = i != null; if (i == null) return; const [x, y] = place(i), go = Math.min(1, t / .1), s = go * go * (3 - 2 * go); node.position.set(mm(x + 9 - 19 * s), mm(y + 6 + 10 * Math.max(0, go - .5)), mm(z)); } };
  },
  parts: q => [
    { name: 'Body', note: 'Solid wood with two horns. The long one balances the long neck.', node: q.wood, explode: [0, 40, 0] },
    { name: 'Neck', note: 'Maple, and longer than that of a guitar by a third.', node: q.neck, explode: [0, 40, -120] },
    { name: 'Truss rod', note: 'A steel rod that works against the pull of the thick strings.', node: q.rod, explode: [0, 115, -120] },
    { name: 'Fingerboard', note: '20 frets. They gave the instrument its exact pitch.', node: q.boardNode, explode: [0, 185, -120] },
    { name: 'Tuning machines', note: 'Large open gears with buttons like a clover leaf.', node: q.tuners, explode: [-120, 110, -150] },
    { name: 'Neck plate', note: 'Four long screws pull the neck into its pocket.', node: q.neckPlate, explode: [[0, -30, 0], [170, -30, 40]] },
    { name: 'Wiring', note: 'Joins the two coils and leads their current to the jack.', node: q.wiring, explode: [0, 85, 0] },
    { name: 'Pots', note: 'One sets the volume, the other takes away high tones.', node: q.pots, explode: [0, 140, 0] },
    { name: 'Output jack', note: 'The plug of the cable goes in here.', node: q.jack, explode: [0, 140, 0] },
    { name: 'Split pickup', note: 'Two short coils. One hears the strings E and A, the other D and G.', node: q.pickups, explode: [0, 150, 0] },
    { name: 'Pickguard', note: 'Holds the electric parts. The bar on it is a rest for the fingers.', node: q.guard, explode: [0, 290, 0] },
    { name: 'Knobs', note: 'Metal, with a rough edge for the fingers.', node: q.knobNode, explode: [0, 340, 0] },
    { name: 'Bridge', note: 'Four threaded rods carry the strings. It does not move.', node: q.rig.plate, explode: [0, 150, 70] },
    { name: 'Strings', note: 'E, A, D, G from low to high, an octave below a guitar.', node: (q.strings.add(q.pluck.node), q.strings), explode: [0, 380, 0] },
  ],
};
export default k => { const { parts, play, dims } = electrics(k, plan); return Object.assign(k.assembly({ id: meta.id, name: meta.name, parts, dims }), { play }); };
