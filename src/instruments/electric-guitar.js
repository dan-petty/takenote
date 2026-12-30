// Electric guitar with a solid body, after the usual three pickup type since 1954. Measures in millimeters.
// Sources: scale 648, six bridge saddles, 21 frets: Wikipedia, Fender Stratocaster. Magnets 4.8 wide, coil 12 wide: Zollner, Physics of the Electric Guitar, 5.1. Lever arms of the bridge 9 and 42: Zollner 7.10.3.1.
// The outlines are read from a photo and from the drawing of US patent 2,741,146, and scaled to the string length. The head: a line drawing in Wikimedia Commons (Fender headstock normal.svg), checked with photos. All other small measures are estimates.
import { M, shade } from '../core/materials.js';
import { midi } from '../core/music.js';
import { electrics, oval, round } from './build/electric.js';
import { arc, skin } from './build/shapes.js';
export const meta = {
  id: 'electric-guitar', name: 'Electric guitar',
  caption: 'A solid body, magnets and coils. Press a key or a letter: the pick strikes the string, and the string shows its wave.',
  view: { target: [0, .1, -.2], height: .8 },
};

// The block passes through this hole. The bridge covers it from above.
const HOLE = [[-37.5, -6], [-37.5, 20], [49, 20], [49, -6]];
const slots = [[[0, -162], 0], [[0, -98], 0], [[0, -41], -.19]], poles = [-26, -15.6, -5.2, 5.2, 15.6, 26];
const plan = {
  scale: 648, frets: 21, tuning: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'].map(midi), middle: midi('E3'), wound: 3, gauge: [.62, .54, .46, .4, .36, .32], setback: [4, 3, 2, 3, 2, .5], swing: 15, finger: 5,
  plate: 2, thick: 44.5, width: 326, tail: 144, headLong: 184, edge: 12, finish: M.paint, wood: shade(M.maple, .06),
  arm: [-105, 158, 40, 5], belly: [-215, 25, 34, 6],
  outline: [
    [-29, -238], [-42, -238], [-58, -244], [-72, -252], [-81, -264], [-84, -280], [-88, -297], [-95, -309], [-106, -311], [-117, -301], [-126, -283], [-132, -258], [-133, -236], [-130, -214], [-124, -187], [-117, -162], [-114, -140], [-114, -119], [-118, -99], [-127, -74], [-140, -45], [-151, -16], [-158, 10], [-160, 34], [-158, 55], [-151, 75], [-138, 96], [-118, 115], [-92, 130], [-60, 139], [-22, 143.5], [18, 144],
    [62, 142], [98, 135], [128, 121], [149, 103], [161, 81], [166, 57], [165, 31], [159, 3], [149, -24], [137, -52], [125, -79], [117, -104], [116, -126], [121, -147], [130, -173], [137, -199], [138.5, -222], [135, -241], [127, -254], [116, -257], [106, -251], [100, -239], [96, -226], [87, -211], [73, -200], [55, -194.5], [29, -193]],
  pocket: { w: 29, z0: -186, z1: -193, z2: -238, z3: -248, deep: 16 },
  holes: [
    { top: true, deep: 25, line: [[-45, -175], [45, -175], [58, -166], [64, -150], [66, -118], [84, -86], [104, -64], [122, -36], [134, -8], [138, 14], [134, 33], [122, 35], [108, 22], [92, 4], [70, -8], [45, -20], [-45, -37], [-45, -63], [45, -47], [54, -60], [54, -78], [45, -85], [-45, -85], [-45, -111], [45, -111], [53, -119], [53, -141], [45, -149], [-45, -149]].reverse(), inside: { deep: 39, line: [[70, -96], [92, -76], [118, -36], [131, -4], [134, 18], [130, 28], [122, 28], [108, 14], [90, -4], [62, -18], [60, -40], [62, -70]].reverse() } },
    { top: true, deep: 34, line: oval(67, 25, [94, 66], -Math.PI / 4) },
    { top: true, through: true, line: HOLE },
    { deep: 16.5, line: [[-32, -122], [-32, -8], [-39.5, -8], [-39.5, 21], [50.5, 21], [50.5, -8], [32, -8], [32, -122]], around: HOLE },
  ],
  buttons: [[4, 144, -Math.PI / 2], [-106, -311, Math.PI * .56]],
  nut: 42, heel: 56.5, board: 5, boardOver: 9.5, radius: 184, over: 4.4, spreadNut: 35, spread: 54, neck: [21, 23.5], dot: 3, boardWood: M.rosewood, headDrop: 10.5, headThick: 14.5,
  head: [[-21, 3], [-21.2, 0], [-21.6, -4.5], [-22.8, -8.6], [-25.1, -12.7], [-28, -16.8], [-31.1, -20.9], [-34.2, -25], [-36.2, -29.1], [-36.6, -31.8], [-35.6, -35.5], [-27.8, -58], [-19.6, -82.5], [-10.5, -108.5], [-1.5, -134.5], [5, -153.5], [8.9, -164.6], [12, -168.7], [18.2, -172], [24.6, -173.6], [31, -172.8], [39.9, -168.7], [44.5, -164.6], [47.6, -160.5], [50.6, -152.3], [51.1, -148.2], [50.6, -144.1], [47.9, -135.9], [43.9, -131.7], [37, -127.6], [32.5, -123.5], [31.5, -119.4], [31.9, -115.3], [34.2, -103], [37.5, -86.6], [40.6, -70.2], [42.3, -56], [42.8, -49], [42.4, -47.2], [40, -45.6], [34.2, -41.5], [29.8, -37.3], [26.5, -33.2], [24, -29.1], [22.3, -24.5], [21.3, -19], [21, -12], [21, 3]],
  posts: [[-23.5, -36], [-15.5, -59.3], [-7.6, -82.6], [0.4, -105.9], [8.3, -129.2], [16.3, -152.5]], lean: -.328, tuner: { post: 3, high: 12, reach: 26, stem: 1.7 }, tree: [[10.9, 18.3, -72, 4]], neckPlate: [51, 64],
  guardThick: 2.3, guardColor: M.white,
  guard: [
    [[-28.6, -205], [-39, -210], [-48, -211], [-52.5, -204], [-51, -188], [-48.5, -160], [-51, -132], [-59, -106], [-69, -82], [-75.5, -56], [-76, -33], [-71, -15], [-61, -6], [-44, -5]], [[-43.5, -20.5], [45, -20.5]],
    [[45, -16], [53, -13], [63, -6.5], [75, 1], [92, 12], [105, 27], [117, 42], [130, 48], [143, 45], [151, 34], [152, 18], [148, 0], [139, -26], [127, -53], [115, -81], [107.5, -105], [106.5, -127], [111, -149], [120, -175], [127, -200], [128.5, -222], [125, -238], [116, -246], [109, -240], [106, -226], [96, -205], [80, -190], [60, -184], [28.6, -183.5]], [[28.6, -183.5], [-28.6, -183.5]]],
  guardScrews: [[-46, -205], [-44, -147], [-69, -36], [-54, -12], [144, 38], [140, -6], [103, -100], [103, -138], [117, -236], [101, -198], [43, -179]],
  pickups: slots.map(([at, turn]) => ({ at, turn, long: 70, wide: 18, high: 4, poles, ears: [-39.5, 39.5], color: M.ivory, lift: [.4, .8, 1.6, 1.6, .2, .7] })),
  controls: [{ kind: 'pot', at: [54, -34] }, { kind: 'pot', at: [94, -9] }, { kind: 'pot', at: [131, 18] }, { kind: 'switch', at: [96, -62], turn: -Math.PI * .28 }], knob: { skirt: true, high: 9, color: M.white },
  // Each pickup has a white and a black wire. The switch picks the hot ones, the volume pot sends the rest to the jack.
  wires: y => [
    [[[41, y - 16, -160], [58, y - 19, -140], [60, y - 19, -100], [76, y - 20, -74]], M.white], [[[41, y - 16, -96], [56, y - 21, -98], [68, y - 21, -84], [82, y - 20, -68]], M.white], [[[41, y - 16, -34], [56, y - 21, -44], [70, y - 20, -54], [88, y - 20, -60]], M.white],
    [[[41, y - 17, -164], [62, y - 23, -148], [57, y - 23, -100], [58, y - 22, -60], [50, y - 14, -46]], M.black], [[[41, y - 17, -31], [48, y - 23, -30], [52, y - 14, -24]], M.black],
    [[[104, y - 20, -50], [92, y - 22, -38], [72, y - 22, -40], [60, y - 14, -48]], shade(M.felt, .1)], [[[106, y - 20, -46], [112, y - 22, -34], [100, y - 14, -24]], shade(M.felt, .1)], [[[110, y - 20, -44], [126, y - 22, -22], [134, y - 14, 4]], shade(M.felt, .1)],
    [[[54, y - 14, -20], [66, y - 24, -4], [80, y - 24, 14], [82, y - 25, 38], [88, y - 26, 56]], M.white], [[[60, y - 14, -22], [74, y - 26, -4], [90, y - 26, 18], [94, y - 27, 40], [98, y - 27, 58]], M.black]],
  wireExtra: (k, y) => k.at(k.turn(k.cyl(7.5, 7.5, 3.4, M.varnish, 24), Math.PI / 2, 0, 0), 112, y - 27, 4),
  // The slot of the switch, with a screw at each end.
  extra: (k, y) => k.at(k.turn(k.group(k.box(27, .35, 2.6, M.hollow), k.many(k.cyl(3, 2.4, 1.4, {}, 12), [[-20.5, 0, 0], [20.5, 0, 0]], M.nickel)), 0, -Math.PI * .28, 0), 96, y, -62),
  jack: (k, { flat }, y) => {
    // A dish like a boat: the plug goes in at a slant and stays inside the outline of the body.
    const [cx, cz] = [94, 66], turn = -Math.PI / 4, lens = (s, h) => oval(82, 31, [0, 0], 0, 12).map(([u, v]) => [u * s, h, v * (1 - .22 * (u / 41) ** 2) * s]), sunk = (s, h) => lens(s, h).map(([u, , v]) => [u, h - 6 * (.5 + u / 60), v]);
    const plate = skin([lens(1, .3), lens(1, 1.6), lens(.97, 2.3), lens(.8, 2.6), sunk(.74, 1), sunk(.68, -3), sunk(.5, -5), sunk(.03, -5.5)], M.nickel, { around: true }), tilt = -.2;
    const socket = k.at(k.turn(k.group(k.cyl(8, 8, 2.4, M.steel, 6), k.at(k.washer(5.6, 3.3, 3.6, M.brass, 24), 0, 2, 0), k.at(k.cyl(3.4, 3.4, .5, M.hollow, 20), 0, 2.5, 0), k.at(k.cyl(6.4, 6.4, 13, M.black, 20), 0, -15, 0), k.at(k.box(22, 1, 7, M.brass), 6, -16, 0), k.at(k.box(2, 12, 6, M.brass), 16, -27, 0)), 0, 0, tilt), 0, -8, 0), heads = k.many(k.cyl(2.8, 2.2, 1.4, {}, 12), [[-34, 2.5, 0], [34, 2.5, 0]], M.nickel);
    return k.at(k.turn(k.group(plate, socket, heads), 0, turn, 0), cx, y, cz);
  },
  bridge(k, { flat, spring }, { yTop, base, saddle, sEnd, H }) {
    const { group, at, many, cyl, box, bar, tube, extrude, weld, turn, revolve } = k, y = yTop + 2.2, thick = 2.6, floor = y + thick, X = i => sEnd(i), W = 10.3;
    // The plate rocks on six screws at its front edge. A lip at its rear holds the screws that set the length of each string.
    const plate = weld(group(flat([[-41, -18.5], [41, -18.5], [41, -12.5], [49, -9], [52.5, 0], [52.5, 17], [50, 25], [45, 28.5], [-41, 28.5]], y, thick, {}, [arc([43.5, 15, 0], 3.2, 0, 2 * Math.PI, 14).slice(0, -1).map(([a, b]) => [a, b])]), at(box(86, 9.5, 1.8, {}), 2, y, 28.6)), M.nickel);
    const bolts = many(revolve([[0, 0], [2.2, 0], [3.9, .4], [3.4, 2], [1.6, 2.9], [0, 3]], {}, {}, 14), Array.from({ length: 6 }, (_, i) => [(i - 2.5) * 11.2, floor, -14]), M.nickel), shanks = many(cyl(1.8, 1, 24, {}, 8), Array.from({ length: 6 }, (_, i) => [(i - 2.5) * 11.2, floor - 25, -14]), M.steel);
    // A saddle: a strip of steel that is bent up at the front, where the string breaks, and at the rear.
    const seats = Array.from({ length: 6 }, (_, i) => { const [x, ys, z] = saddle(i), h = ys - floor - .6, w = 1.5, f = z - .5, pts = [[f - 3, .4], [f - 3, h - 2], [f - 2, h - .5], [f, h], [f + 2, h - .5], [f + 3, h - 2], [f + 3, 1.8], [f + 14, 1.8], [f + 14, 6], [f + 15, 7], [f + 17.6, 7], [f + 17.6, 5.6], [f + 15.6, 5.6], [f + 15.6, .4], [f + 1.5, .4], [f + 1.5, h - 2.6], [f, h - 1.6], [f - 1.5, h - 2.6], [f - 1.5, .4]], s = extrude(pts.map(([a, b]) => [-a, b]), W, {}); s.geometry.rotateY(Math.PI / 2).translate(x, floor + .3, 0); const set = [-3.4, 3.4].map(d => at(cyl(1.3, 1.3, h - .6, {}, 10), x + d, floor + .3, f)); return weld(group(s, set, bar([x, floor + 4.6, z + 13], [x, floor + 4.6, 31.6], 1.1, {}, 8), at(turn(cyl(2.4, 2, 1.6, {}, 12), Math.PI / 2, 0, 0), x, floor + 4.6, 29.6)), shade(M.steel, i % 2 ? -.12 : .06)); });
    const coils = Array.from({ length: 6 }, (_, i) => spring(X(i), floor + 4.6, saddle(i)[2] + 15.6, 27.6, 2, .45, 6, M.steel, 8)), armY = floor + 5;
    const arm = group(tube([[43.5, y - 12, 15], [43.5, armY + 6, 15], [44, armY + 14, 12], [47, armY + 18, 0], [56, armY + 22, -50], [62, armY + 24, -88], [60, armY + 31, -116], [58, armY + 35, -128]], 2.4, M.steel, 60, 10), tube([[59.5, armY + 32, -119], [57.5, armY + 36, -132], [56, armY + 39, -145]], 3.6, M.white, 16, 12), at(k.ball(3.6, M.white, 12), 59.5, armY + 32, -119), at(k.ball(3.6, M.white, 12), 56, armY + 39, -145));
    // The block hangs from the plate through the body. The strings pull its top to the front, and the springs pull its foot.
    const low = base + 5.5, block = group((() => { const b = extrude([[-1, y - .2], [13.5, y - .2], [13.5, low], [2, low]].map(([a, b]) => [-a, b]), 82, M.steel); b.geometry.rotateY(Math.PI / 2).translate(6, 0, 0); return b; })(), many(cyl(1.9, 1.9, .5, {}, 10), Array.from({ length: 6 }, (_, i) => [X(i), low - .3, 8]), M.hollow));
    const sy = base + 9, springs = group([-22, 0, 22].map(x => group(spring(x, sy, -2, -82, 4.4, .75, 27, M.steel), tube([[x, sy + 4.4, -2], [x, sy + 2, 1], [x, sy, 6]], .75, M.steel, 10, 6), tube([[x, sy + 4.4, -82], [x, sy + 1, -86], [x, sy + 1, -91], [x, sy - 3, -92]], .75, M.steel, 12, 6)))), claw = weld(group(at(box(60, 9.5, 1.6, {}), 0, sy - 4.5, -94.5), at(box(60, 1.6, 7, {}), 0, sy + 3.4, -91.5), [-29, -11, 11, 29].map(x => at(box(5, 1.6, 6, {}), x > 0 ? x - 2.5 : x + 2.5, sy - 4.5, -91))), M.nickel), pull = weld(group([-18, 18].map(x => group(bar([x, sy, -92.6], [x, sy, -140], 1.7, {}, 10), at(turn(cyl(3.6, 3, 2.2, {}, 14), Math.PI / 2, 0, 0), x, sy, -93.6)))), M.nickel);
    const cover = group(flat(round(-48, 54, -126, 28, 9), base - 1.8, 1.7, M.white, Array.from({ length: 6 }, (_, i) => oval(15, 6.4, [X(i), 8], Math.PI / 2, 6))), many(cyl(2.8, 2.4, 1.1, {}, 12), [[-43.5, -120], [49.5, -120], [-43.5, -49], [49.5, -49], [-43.5, 23.5], [49.5, 23.5]].map(([x, z]) => [x, base - 2.4, z]), M.nickel));
    return { plate: group(plate, bolts, shanks, seats, coils), arm, block, springs: group(springs, claw, pull), cover, end: (i, r, hint) => { const [x, ys, z] = saddle(i); return group(bar([x, ys, z], [x, floor - 3, z + 9], r, hint, 6), bar([x, floor - 3, z + 9], [x, y - 22, 9], r, hint, 6)); } };
  },
  // A pick lies on the strings. For a note it stands up and goes across one string.
  pluck(k, { saddle, nut, S }) {
    const edge = [[0, -15], [6, -7], [11.5, 4], [12.5, 10], [8, 14], [0, 15], [-8, 14], [-12.5, 10], [-11.5, 4], [-6, -7]], m = k.extrude(smoothed(edge), 1, M.varnish), turnable = k.group(m), node = k.group(turnable), z = -128, height = i => { const a = nut(i), b = saddle(i), t = (z + S) / (S + b[2]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }, rest = [height(4)[0], height(3)[1] + 1.2, z];
    turnable.rotation.set(Math.PI / 2 - .05, 0, .5); node.position.set(...rest);
    const mm = v => v / 1000, home = rest.map(mm);
    return { node, move(i, t) {
      if (i == null) { node.position.set(...home); turnable.rotation.set(Math.PI / 2 - .05, 0, .5); return; }
      const [x, y] = height(i), go = Math.min(1, t / .09), side = 5 - 10 * go * go * (3 - 2 * go); turnable.rotation.set(0, Math.PI / 2, .12 * (1 - 2 * go)); node.position.set(mm(x - side), mm(y + 13.5 + 5 * Math.max(0, go - .6)), mm(z));
    } };
  },
  parts: q => [
    { name: 'Body', note: 'A solid board of alder. It is quiet: the strings do not have to move it.', node: q.wood, explode: [0, 60, 0] },
    { name: 'Neck', note: 'Maple. Four screws hold it, and no glue.', node: q.neck, explode: [0, 60, -120] },
    { name: 'Truss rod', note: 'A steel rod that works against the pull of the strings.', node: q.rod, explode: [0, 125, -120] },
    { name: 'Fingerboard', note: '21 frets. Each one makes the string 5.6 percent shorter than the last.', node: q.boardNode, explode: [0, 185, -120] },
    { name: 'Tuning machines', note: 'Six posts in a row, with a worm gear in each case.', node: q.tuners, explode: [-90, 125, -150] },
    { name: 'Neck plate', note: 'Four long screws pull the neck into its pocket.', node: q.neckPlate, explode: [[0, -15, 0], [150, -15, -20]] },
    { name: 'Wiring', note: 'Carries the current from the coils over switch and volume to the jack.', node: q.wiring, explode: [0, 105, 0] },
    { name: 'Pots and switch', note: 'The switch picks the pickups. The pots under the knobs set volume and tone.', node: q.pots, explode: [0, 155, 0] },
    { name: 'Pickups', note: 'Three coils around magnets. They feel the strings and not the air.', node: q.pickups, explode: [0, 165, 0] },
    { name: 'Pickguard', note: 'Holds all electric parts, so that they come off as one piece.', node: q.guard, explode: [0, 285, 0] },
    { name: 'Knobs', note: 'One for volume and two for tone.', node: q.knobNode, explode: [0, 325, 0] },
    { name: 'Output jack', note: 'The plug of the cable goes in here.', node: q.jack, explode: [30, 130, 30] },
    { name: 'Bridge', note: 'Six saddles on a plate that rocks. Each saddle sets one string.', node: q.rig.plate, explode: [0, 180, 60] },
    { name: 'Vibrato arm', note: 'Push it, and all strings get slack and sound lower.', node: q.rig.arm, explode: [0, 250, 70] },
    { name: 'Block', note: 'A steel weight under the bridge. The strings start in it.', node: q.rig.block, explode: [[0, 0, 0], [290, 0, -40]] },
    { name: 'Springs', note: 'Pull against the strings and bring the bridge back.', node: q.rig.springs, explode: [[0, -45, 0], [290, -45, -40]] },
    { name: 'Back cover', note: 'Closes the room of the springs.', node: q.rig.cover, explode: [[0, -100, 0], [290, -100, -40]] },
    { name: 'Strings', note: 'E, A, D, G, B, E from low to high. They must be of steel or nickel.', node: q.strings, explode: [0, 350, 0] },
    { name: 'Pick', call: false, n: 18, node: q.pluck.node, explode: [0, 390, 0] },
  ],
};
const smoothed = pts => { const n = pts.length; return pts.flatMap((p, i) => { const q = pts[(i + 1) % n], a = pts[(i + n - 1) % n], b = pts[(i + 2) % n]; return [0, .5].map(t => p.map((_, c) => .5 * (2 * p[c] + (q[c] - a[c]) * t + (2 * a[c] - 5 * p[c] + 4 * q[c] - b[c]) * t * t + (3 * p[c] - a[c] - 3 * q[c] + b[c]) * t ** 3))); }); };
export default k => { const { parts, play, dims } = electrics(k, plan); return Object.assign(k.assembly({ id: meta.id, name: meta.name, parts, dims }), { play }); };
