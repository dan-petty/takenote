// Turntable with direct drive, after the Technics SL-1200MK2 of 1979, the second form of the player of 1972. Size, platter, arm and motor: Technics, SL-1200MK2 Service Manual. The places are measured on its top view (0.52 mm for each point) and the heights on its cross section.
// The front is at +z, the platter turns clockwise. Measures in millimeters.
import { M, shade } from '../core/materials.js';
import { T, at, bar, box, cyl, extrude, group, many, mesh, revolve, roundRect, slab, tube, turn, washer, weld } from '../core/kit.js';
import { PI, along as beam, block, boxes, chips, circle, clamp, copper, dice, ease, flat, glow, lay, loom, mix, part, pieces, rect, seq, trace } from './build/beats.js';

export const meta = {
  id: 'turntable', name: 'Turntable',
  caption: 'A record player that became an instrument. Hold a field or a letter: a hand (the colored dot) moves the record on its slippery mat while the motor runs on below. The colored line shows the sound: a faster record gives a higher tone.',
  view: {},
};
const SILVER = shade(M.steel, .02), CAST = shade(M.steel, -.14), DARK = shade(M.plastic, .04), RUBBER = shade(M.rubber, .1), CHROME = M.nickel, BROWN = shade(M.copper, .08), VINYL = shade(M.black, .05), IRON = shade(M.iron, .1), YOKE = shade(M.steel, -.08), BLACK = shade(M.black, .02);

// Heights: the foot stands on 0. The slipmat lies on the platter, and the record on the slipmat.
const X = p => (p - 886) * .5207, Z = p => (p - 509) * .5207, W = 453, D = 360, SPLIT = 48, TOP = 78, PLATE = 90, FELT = 91.8, DISC = 93.8, AXIS = 113;
const HUB = [X(793), Z(498)], PIVOT = [HUB[0] + 198.9, HUB[1] - 81.5]; // 215 mm from the spindle
const LONG = 230, OFFSET = -22 * PI / 180, START = 143; // from the pivot to the needle, the turn of the headshell, and the radius where the needle stands
const YAW = Math.atan2(HUB[0] - PIVOT[0], HUB[1] - PIVOT[1]) + Math.acos((215 ** 2 + LONG ** 2 - START ** 2) / (2 * 215 * LONG)), TIP = [PIVOT[0] + LONG * Math.sin(YAW), PIVOT[1] + LONG * Math.cos(YAW)];
const SLIDE = X(1258), KNOB = Z(648), STARTER = [X(509), Z(794)], TOWER = [X(494), Z(703)], LAMP = [X(942), Z(819)], POPPER = [X(968), Z(821)], ADAPTER = [X(524), Z(231)];

// The speed of the record while a pad is held, 1 is the speed of the motor. The sound of this page has the same movements.
const TURN = 2 * PI * (100 / 3) / 60, MOVES = [
  { n: 33, name: 'Play', v: t => Math.min(1, t / .7), motor: t => Math.min(1, t / .7), say: 'After 0.7 seconds the platter has its full speed of 33 1/3 turns in a minute. The needle comes down, and one hears the dust before the music.' },
  { n: 34, name: 'Stop', v: t => Math.max(0, 1 - t / .9), motor: t => Math.max(0, 1 - t / .9), say: 'The motor brakes. The record gets slower, and each tone slides down with it until all is still.' },
  { n: 29, name: 'Scratch forward', hand: true, v: t => (t < .16 ? 3.2 * Math.sin(t / .16 * PI) ** 1.3 : 0), say: 'The hand pushes the record up to 3.2 times as fast as the motor. There the sound is 20 half steps higher.' },
  { n: 30, name: 'Scratch back', hand: true, v: t => (t < .2 ? -2.6 * Math.sin(t / .2 * PI) ** 1.3 : 0), say: 'The hand pulls the record back, up to 2.6 times as fast as the motor. The sound runs backward.' },
  { n: 31, name: 'Baby scratch', hand: true, v: t => (t < .6 ? 2.7 * Math.sin(t / .3 * 2 * PI) : 0), say: 'Forward and back, two times in 0.6 seconds. At each turning point the record stands still for a moment, and so does the sound.' },
  { n: 32, name: 'Transformer', hand: true, v: t => (t < .64 ? 1.7 * Math.sin(t / 1.28 * 2 * PI) : 0), open: t => (t / .08) % 1 < .55, say: 'One slow push. Meanwhile the other hand opens and closes the sound at the mixer eight times.' },
];
const FINE = 200, SPAN = 2;
/** How far the record or the motor has come after t seconds, in seconds at the speed of the motor. */
const way = v => { const sum = new Float32Array(FINE * SPAN + 1); for (let i = 1; i < sum.length; i++) sum[i] = sum[i - 1] + v((i - .5) / FINE) / FINE; return t => { const q = Math.min(t, SPAN) * FINE, i = Math.min(sum.length - 2, Math.floor(q)); return mix(sum[i], sum[i + 1], q - i) + (t > SPAN ? (t - SPAN) * v(t) : 0); }; };
for (const m of MOVES) { m.record = way(m.v); m.platter = m.motor ? m.record : t => t; }

/** The groove in large, 400 times: 56 thousandths of a millimeter wide, 28 deep, with walls that lean by 45 degrees, and 125 from one turn to the next. show(s): moves it along by s waves. */
function groove() {
  const S = .4, wide = 28 * S, next = 125 * S, half = 62, long = 124, N = 44, base = -30, cross = [[-half, 0, null], ...[-1, 0, 1].flatMap(i => [[i * next - wide, 0, i], [i * next, -wide, i], [i * next + wide, 0, i]]), [half, 0, null]].filter(([x]) => Math.abs(x) <= half);
  const pos = [], home = [], index = [], quad = (a, b) => { const o = pos.length / 3; for (let j = 0; j <= N; j++) for (const [x, y, g] of [a, b]) { const z = (j / N - .5) * long; pos.push(x, y, z); home.push([x, z, g]); } for (let j = 0; j < N; j++) { const q = o + 2 * j; index.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } };
  cross.slice(1).forEach((b, i) => quad(cross[i], b)); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals();
  // The front and the rear end follow the wave too.
  const ends = [1, -1].map(s => { const e = new T.BufferGeometry(), p = [], h = [], ix = []; cross.forEach(([x, y, i]) => { p.push(x, y, s * long / 2, x, base, s * long / 2); h.push([x, s * long / 2, i], [x, s * long / 2, i]); }); for (let i = 0; i < cross.length - 1; i++) { const q = 2 * i; ix.push(...(s > 0 ? [q, q + 1, q + 2, q + 2, q + 1, q + 3] : [q, q + 2, q + 1, q + 2, q + 3, q + 1])); } e.setAttribute('position', new T.Float32BufferAttribute(p, 3)); e.setIndex(ix); e.computeVertexNormals(); return { e, h }; });
  const shift = (z, i, s) => i === null ? 0 : i ? 3 * Math.sin(2 * PI * (z / (i > 0 ? 46 : 31) + s * (i > 0 ? 1.3 : 2)) + i) : 4.6 * Math.sin(2 * PI * (z / 62 + s));
  const set = (geo, list, s) => { const p = geo.attributes.position; list.forEach(([x, z, i], j) => p.setX(j, (x + shift(z, i, s)) * .001)); p.needsUpdate = true; };
  const sides = [-1, 1].map(s => at(box(.4, -base, long, VINYL), s * half, base, 0)), r = 18 * S, tip = group(at(revolve([...seq(9, i => { const a = -PI / 2 + i / 8 * PI * .36; return [Math.max(0, r * Math.cos(a)), r * Math.sin(a)]; }), [r * .905 + 15, 38], [0, 38]], { crease: 1.2 }, shade(M.pearl, 0), 28), 0, 0, 0)), rest = -wide + r * Math.SQRT2;
  const node = group(mesh(g, shade(VINYL, .12)), ends.map(({ e }) => mesh(e, shade(VINYL, .24))), sides, tip); tip.position.y = rest;
  return { node, show(s) { set(g, home, s); g.computeVertexNormals(); for (const { e, h } of ends) set(e, h, s); tip.position.x = shift(0, 0, s) * .001; } };
}

export default k => {
  const rnd = dice(1200), put = ([x, z], y, ...c) => at(group(...c), x, y, z), upright = (r, list, h, hint, seg = 16) => many(cyl(r, r, h, {}, seg), list, hint);
  const clear = (x, z, r) => { const q = Math.hypot(x - HUB[0], z - HUB[1]); return q < r ? [HUB[0] + (x - HUB[0]) * r / q, HUB[1] + (z - HUB[1]) * r / q] : [x, z]; }; // the arm base gives way to the platter
  const milled = (r, h, n, hint, holes = []) => { const m = extrude(seq(n * 2, i => { const q = i % 2 ? r * .965 : r, a = i / n * PI; return [q * Math.cos(a), q * Math.sin(a)]; }), h, hint, holes); m.geometry.rotateX(-PI / 2).translate(0, h / 2, 0); return m; };
  const outline = (w, d, r) => roundRect(w, d, r).getPoints(4).map(p => [p.x, p.y]);

  // The cabinet: a cast aluminum shell with a deep well for the motor. Below it a heavy base of rubber.
  const buttons = [X(584), X(631)], well = revolve([[22, 39], [141, 40], [153, 60], [162, 62], [171, 68], [171, 77.6], [168.5, 77.6], [168.5, 71], [160, 69.6], [158, 64], [150, 63], [139, 43], [22, 42]], { crease: .4 }, CAST, 96);
  const lid = flat(outline(W, D, 6), TOP - 3, 3, SILVER, [circle(...HUB, 168.5, 96), circle(...PIVOT, 50, 48).map(([x, z]) => clear(x, z, 171)), rect(STARTER[0] - 23.4, STARTER[0] + 23.4, STARTER[1] - 17.6, STARTER[1] + 17.6), rect(buttons[0] - 12.8, buttons[1] + 12.8, Z(819) - 4.8, Z(819) + 4.8), circle(...TOWER, 13, 32), circle(...ADAPTER, 20.4, 36), rect(SLIDE - 17.4, SLIDE + 9.8, Z(530), Z(770)), circle(...LAMP, 5.6), circle(...POPPER, 4.4)]);
  const wave = trace([-205, 205], TOP + 46, -172, 700, 1.2), cabinet = group(lid, flat(outline(W, D, 6), SPLIT, TOP - 3 - SPLIT, SILVER, [outline(W - 6, D - 6, 4)]), put(HUB, 0, well), put(ADAPTER, TOP - 7, cyl(20.4, 20.4, 1, CAST, 36), at(washer(19, 3.7, 7.4, CHROME, 40), 0, 1, 0)), boxes([[X(620), 56, -D / 2 - 3.6, 54, 17, 7], [X(1156), 56, -D / 2 - 3.6, 54, 17, 7]], DARK), put([(LAMP[0] + POPPER[0]) / 2, LAMP[1] + .3], TOP, slab(29, .7, 15, 7.4, CHROME)), wave.node);
  const foot = group(milled(26, 15, 54, RUBBER), at(cyl(25, 25, 1.4, CHROME, 40), 0, 15, 0), at(cyl(20, 20, 7.6, shade(RUBBER, .08), 28), 0, 16.4, 0)), corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [a * (W / 2 - 30), b * (D / 2 - 30)]);
  const rib = seq(10, i => { const a = i / 10 * 2 * PI + .3; return [HUB[0] + 96 * Math.cos(a), 27, HUB[1] + 96 * Math.sin(a), 142, 7, 3.4, -a]; }), base = group(flat(outline(W, D, 6), 24, 3, RUBBER), flat(outline(W, D, 6), 27, SPLIT - 27.4, shade(RUBBER, .05), [outline(W - 20, D - 20, 4)]), put(HUB, 27, weld(group(washer(171, 166, 13, {}, 72), washer(27, 21, 9, {}, 36)), shade(RUBBER, .05))), put(PIVOT, 27, washer(58, 54, 13, shade(RUBBER, .05), 48)), boxes(rib, shade(RUBBER, .05)), corners.map(p => put(p, 0, ...foot.clone().children)));

  // The motor. The coils stand still around the bearing. The magnet hangs below the platter and runs around them.
  const coil = seq(12, i => i / 12 * 2 * PI + PI / 12), ringed = (r, y, w, h, d) => coil.map(a => [r * Math.cos(a), y, r * Math.sin(a), w, h, d, -a]);
  const phases = seq(3, q => boxes(ringed(42.6, 56.4, 10.4, 15.2, 15.4).filter((_, i) => i % 3 === q), M.copper)), coils = put(HUB, 0, revolve([[30, 50], [54, 50], [67, 57], [67, 58.4], [53, 51.4], [30, 51.4]], { crease: .5 }, CHROME, 56), at(washer(37, 27, 10, shade(M.grey, .1), 48), 0, 59, 0), phases, boxes(coil.flatMap(a => [-1.6, 1.6].map(q => [(42.6 + q) * Math.cos(a), 56, (42.6 + q) * Math.sin(a), 1.5, 16, 16.2, -a])), shade(M.copper, .14)), boxes(ringed(49.6, 57, 2.6, 14, 21.6), shade(M.board, .1)), washer(26, 14, 1.4, M.ivory, 36).translateY(53), boxes(seq(6, i => { const a = (i >> 1) / 3 * 2 * PI + (i % 2 ? .2 : -.2); return [22 * Math.cos(a), 54.4, 22 * Math.sin(a), 5, 8, 5.4, -a]; }), M.copper), upright(1.8, seq(3, i => { const a = i / 3 * 2 * PI + .6; return [32 * Math.cos(a), 69, 32 * Math.sin(a)]; }), .8, CHROME, 10));
  const spindle = put(HUB, 0, revolve([[0, 36], [13, 36], [15, 39], [15, 48], [12, 50], [10, 62], [5.4, 65], [5.4, 82], [3.6, 84], [3.6, 101], [2.6, 104], [0, 104.8]], { crease: .5 }, CHROME, 28)), magnet = put(HUB, 0, washer(61, 53.4, 17, IRON, 72).translateY(62), washer(64, 61, 19, YOKE, 72).translateY(61), boxes(seq(3, i => { const a = i / 3 * 2 * PI + .5; return [50 * Math.cos(a), 78, 50 * Math.sin(a), 24, 2.4, 15, -a]; }), YOKE), upright(2.6, seq(3, i => { const a = i / 3 * 2 * PI + .5; return [44 * Math.cos(a), 80.4, 44 * Math.sin(a)]; }), 1.2, CHROME, 12));

  // The platter: between two silver lips a black band with four rows of raised dots. Each row stands still in the red light at its own speed, and the row for the right speed has the largest dots.
  const slope = f => [mix(150, 163.3, f), mix(PLATE - .2, 80.8, f)], dot = new T.BufferGeometry(), dots = [[170, .14, 1], [174, .37, 1.35], [180, .62, 1.85], [186, .87, 1.25]].flatMap(([n, f, size]) => { const [r, y] = slope(f); return seq(n, i => { const a = i / n * 2 * PI; return [r * Math.cos(a) + .25 * Math.cos(a), y + .35, r * Math.sin(a) + .25 * Math.sin(a), -a, size]; }); });
  { const p = [], e = [.828, -.56]; for (let i = 0; i < 8; i++) for (const a of [null, i + 1, i]) { const [u, w] = a === null ? [0, 0] : [Math.cos(a * PI / 4), Math.sin(a * PI / 4)]; p.push(u * e[0], u * e[1], -w); } dot.setAttribute('position', new T.Float32BufferAttribute(p, 3)); dot.computeVertexNormals(); }
  const spin = () => { const g = group(); g.position.set(HUB[0], 0, HUB[1]); return g; }, platter = spin(), felt = spin(), record = spin();
  platter.add(flat(circle(0, 0, 146, 96), PLATE - 4, 4, SILVER, [circle(0, 0, 5.6, 20), circle(-66, 0, 9, 24), circle(66, 0, 9, 24)]), revolve([[143, 80], [166, 76.6], [166, 80.4], [163.4, 81], [163.1, 80], [149.9, PLATE - 1], [149.6, PLATE], [146, PLATE], [146, 86], [143, 86]], { crease: .4 }, SILVER, 120), revolve([slope(0), slope(1), [162.9, 79.9], [149.8, PLATE - 1.4]], { crease: .3 }, BLACK, 120), many(dot, dots, M.silver), revolve([[5.6, 66], [14, 66], [20, 80], [26, 86], [5.6, 86]], {}, CAST, 36));
  felt.add(flat(circle(0, 0, 147.6, 90), PLATE + .1, 1.6, shade(M.felt, -.1), [circle(0, 0, 3.8, 14)]), washer(128, 122, .3, M.white, 90).translateY(FELT - .1), washer(62, 59, .3, M.white, 60).translateY(FELT - .1), boxes(seq(8, i => { const a = i / 8 * 2 * PI; return [92 * Math.cos(a), FELT - .1, 92 * Math.sin(a), 52, .3, 7, -a]; }), M.white));

  // The record. Its fine groove is drawn as rings. The strip of tape shows the hand where a sound begins, as DJs do it.
  const rings = [[145, 122], [119.5, 98], [95.5, 72]].flatMap(([a, b]) => { const n = Math.round((a - b) / 4.2); return [[a, DISC], ...seq(n, i => [[a - (i + .5) * (a - b) / n, DISC - .5], [a - (i + 1) * (a - b) / n, DISC]]).flat()]; });
  const half = seq(17, i => [48.6 * Math.cos(i / 16 * PI), 48.6 * Math.sin(i / 16 * PI)]), mark = glow(6.5);
  record.add(revolve([[3.7, FELT + .1], [150.4, FELT + .1], [150.9, 92.8], [150, DISC], ...rings, [51, DISC], [51, DISC + .3], [3.7, DISC + .3]], { crease: .3 }, VINYL, 96), at(washer(49.6, 3.7, .5, M.boxwood, 60), 0, DISC + .3, 0), flat(half, DISC + .8, .4, shade(M.copper, .05), []), at(washer(6.4, 3.7, .5, M.white, 24), 0, DISC + 1.2, 0), at(box(5.4, .4, 88, M.white), 0, DISC + .2, -101), at(mark, -104, DISC + 5, 26));

  // Electronics: a board around the motor, and in the corner the transformer.
  const boardAt = [[-53, 34], [-53, 102], [88, 102], [111, 80], [111, -62], [92, -82], [44, -82], [14, -56], [-20, -40]].map(([x, z]) => [x + HUB[0], z + HUB[1]]), [hx, hz] = HUB, onBoard = (x, z) => Math.hypot(x - hx, z - hz) > 72 && !(Math.abs(x - hx - 14) < 20 && Math.abs(z - hz - 78) < 18) && !(x - hx > 66 && z - hz > 52), set = lay([hx - 50, hx + 86, hz + 58, hz + 100], ['resistor', 'can', 'resistor', 'film', 'diode', 'transistor', null], rnd, { cell: [9.4, 8.4], free: onBoard });
  lay([hx + 66, hx + 108, hz - 76, hz + 46], ['resistor', 'can', 'resistor', 'film', null, null], rnd, { cell: [10, 9], free: (x, z) => onBoard(x, z) && x - hx < 90, into: set });
  const board = group(flat(boardAt, 45, 1.6, BROWN, [circle(hx, hz, 24, 36)]), chips([[hx + 98, hz + 20, 24, 15.2, PI / 2], [hx + 98, hz - 26, 24, 10, PI / 2], [hx + 66, hz - 66, 14, 7.6]], 46.6), pieces(set, 46.6), at(box(26, 13, 24, SILVER), hx + 14, 46.6, hz + 78), boxes(seq(5, i => [hx + 4 + i * 5, 59.6, hz + 78, 1.4, 4, 24]), SILVER), copper(seq(5, i => [[hx - 48, hz + 58 + i * 2], [hx + 60 + i * 3, hz + 58 + i * 2], [hx + 84 + i * 2, hz + 40]]), 46.6, shade(M.copper, -.14), .9), upright(2.6, [[hx - 48, 42, hz + 97], [hx + 84, 42, hz + 97], [hx + 104, 42, hz - 56]], 3, CHROME, 8), boxes([[hx + 88, 46.6, hz + 66, 6, 9, 20], [hx - 30, 46.6, hz + 97, 22, 9, 6]], M.ivory));
  const transformer = group(at(turn(group(at(box(66, 1.6, 58, CHROME), 0, 45, 0), at(box(50, 25, 42, IRON), 0, 48, 0), boxes(seq(9, i => [0, 73, -18 + i * 4.5, 50, .5, .8]), M.iron), at(box(30, 20, 56, M.boxwood), 0, 50.4, 0), upright(4, [[-28, 42, -24], [28, 42, -24], [-28, 42, 24], [28, 42, 24]], 3, RUBBER, 12)), 0, -.62, 0), hx - 80, 0, hz - 58), flat([[-108, 28], [-60, 40], [-60, 96], [-84, 88], [-112, 56]].map(([x, z]) => [x + hx, z + hz]), 45, 1.6, BROWN), at(cyl(7, 7, 13, shade(M.paint, -.3), 20), hx - 72, 46.6, hz + 76), at(turn(cyl(2.6, 2.6, 20, M.pearl, 12), 0, 0, PI / 2), hx - 74, 52, hz + 52), pieces({ film: [[hx - 94, hz + 50]], resistor: [[hx - 92, hz + 62], [hx - 90, hz + 68]] }, 46.6), loom([[hx - 88, 52, hz - 30], [hx - 104, 58, hz - 4], [hx - 104, 54, hz + 20], [hx - 98, 48, hz + 36]], [M.gold, M.white, M.paint, M.felt]));

  // Controls at the front and the slider for the speed.
  const press = at(box(41.4, 6, 30, SILVER), STARTER[0], TOP - 3.4, STARTER[1]), strobe = glow(4), facing = Math.atan2(HUB[1] - TOWER[1], HUB[0] - TOWER[0]), beside = r => [TOWER[0] + r * Math.cos(facing), TOWER[1] + r * Math.sin(facing)];
  const controls = group(press, at(box(46.6, 12.6, 35, DARK), STARTER[0], TOP - 13, STARTER[1]), boxes(buttons.map(x => [x, TOP - 3, Z(819), 22, 4.4, 6.6]), SILVER), boxes([[(buttons[0] + buttons[1]) / 2, TOP - 13, Z(819), buttons[1] - buttons[0] + 25.4, 12.6, 9.4]], DARK), boxes([[buttons[0] + 6.4, TOP + 1.4, Z(819), 5, .5, 1.6]], shade(M.felt, .1)), boxes([[buttons[1] + 6.4, TOP + 1.4, Z(819), 5, .5, 1.6]], M.black),
    put(TOWER, TOP - 14, cyl(12.6, 12.6, 14, DARK, 28), at(cyl(13, 13, 12.6, SILVER, 40), 0, 14, 0), at(revolve([[0, 0], [13.6, 0], [13.6, 5.4], [12.4, 6.6], [0, 6.6]], { crease: .3 }, DARK, 40), 0, 26.8, 0), boxes([[-6, 33.4, 5, 7, .5, 1.6, -.7]], M.white)), at(turn(box(2, 7, 9, shade(M.felt, .1)), 0, -facing, 0), beside(12.7)[0], TOP + 3.4, beside(12.7)[1]), at(strobe, beside(14.6)[0], TOP + 7, beside(14.6)[1]),
    put(LAMP, TOP - 20, cyl(5.2, 5.2, 39, CHROME, 20), at(cyl(5.2, 4.2, 1.4, SILVER, 20), 0, 39, 0)), at(box(4.4, 5, 1.6, M.white), LAMP[0] - 1, TOP + 12, LAMP[1] - 4.4), put(POPPER, TOP - 8, cyl(4, 3.7, 11, SILVER, 18)));
  // The scale lies level with the cabinet. The slot and its knob lie in a trough beside it.
  const slider = group(block([SLIDE - 17.2, TOP - 6, Z(530) + .3], [SLIDE - 7.4, TOP - .4, Z(770) - .3], shade(SILVER, .1)), block([SLIDE - 7.4, TOP - 6, Z(530) + .3], [SLIDE + 9.6, TOP - 4.4, Z(770) - .3], shade(SILVER, .06)), block([SLIDE - 1.5, TOP - 4.4, Z(545)], [SLIDE + 1.5, TOP - 3.9, Z(755)], M.hollow), boxes(seq(17, i => [SLIDE - (i % 2 ? 9.4 : 10.2), TOP - .4, mix(Z(556), Z(740), i / 16), i % 2 ? 2 : 3.6, .4, .8]), DARK), boxes([[SLIDE - 14, TOP - .4, KNOB, 4.4, .5, 2.6]], shade(M.board, .25)), block([SLIDE - 6, TOP - 14, Z(536)], [SLIDE + 6, TOP - 6, Z(764)], SILVER), block([SLIDE - 18, TOP - 17.4, Z(528)], [SLIDE + 10, TOP - 16, Z(772)], BROWN), boxes([[SLIDE - 13, TOP - 16, Z(600), 8, 7, 9], [SLIDE - 13, TOP - 16, Z(700), 6, 5, 6]], M.ivory), at(box(2, 5, 5, CHROME), SLIDE, TOP - 5, KNOB), at(beam([[-6.6, 0], [-6.6, 8], [-5, 9.4], [-2.4, 7], [2.4, 7], [5, 9.4], [6.6, 8], [6.6, 0]], SLIDE - 6.6, SLIDE + 8.8, SILVER), 0, TOP - 3, KNOB));

  // The base of the arm. Its ring turns on a thread and lifts the arm for tall cartridges.
  const rounded = (w, h, r) => roundRect(w, h, r).getPoints(5).map(p => [p.x, p.y]), bend = (x, y, r, a, b, n = 6) => seq(n + 1, i => { const q = mix(a, b, i / n) * PI; return [x + r * Math.cos(q), y + r * Math.sin(q)]; });
  const [px, pz] = PIVOT, by = (x, z, y, ...c) => at(group(...c), px + x, y, pz + z), arc = [...seq(9, i => 1.75 + i * .2).map(a => [31 * Math.cos(a), 31 * Math.sin(a)]), ...seq(9, i => 3.35 - i * .2).map(a => [26 * Math.cos(a), 26 * Math.sin(a)])];
  const armBase = group(flat(circle(px, pz, 61, 72).map(([x, z]) => clear(x, z, 169.6)), TOP + .2, 3.4, DARK, [circle(px, pz, 45, 48)]), by(0, 0, 58, washer(47.6, 41, 22, shade(DARK, .06), 48)), by(0, 0, TOP + 3, milled(43.6, 6.4, 72, DARK, [circle(0, 0, 38, 40)])), boxes(seq(13, i => { const a = .5 + i * .16; return [px + 41 * Math.cos(a), TOP + 9.4, pz + 41 * Math.sin(a), i % 2 ? 2 : 3.6, .4, .7, -a]; }), M.white), by(0, 0, TOP + 1, cyl(37.6, 36.6, 11.4, SILVER, 56)), by(0, 0, TOP + 12.4, washer(17, 11, 5, SILVER, 36), cyl(4, 4, 8, CHROME, 16)),
    at(turn(group(extrude([[-35, 0], ...bend(-20, 36, 11, 1, .5), [0, 47], [0, 40.6], ...bend(-19.6, 36.6, 4, .5, 1, 3), [-25, 0]], 13, SILVER), at(cyl(6.5, 6.5, 6.4, SILVER, 24), 0, 40.8, 0), at(cyl(4.4, 4.4, 1.6, CHROME, 18), 0, 47.2, 0), at(cyl(2, 2, 5, CHROME, 10), 0, 36, 0)), 0, -.72, 0), px, TOP + 12.4, pz), flat([[10, -15], [38, -11], ...bend(45.6, .5, 13, -.42, .5, 12), [22, 16], [8, 18]].map(([x, z]) => [px + x, pz + z]), TOP + 9.6, 4.6, SILVER), by(45.6, .5, TOP + 14.2, cyl(12.8, 12.8, .8, CHROME, 32), at(milled(11.6, 6.4, 36, DARK), 0, .8, 0), at(cyl(5, 5, .7, SILVER, 20), 0, 7.2, 0)),
    flat(arc.map(([x, z]) => [x + px, z + pz]), AXIS - 9.4, 3, DARK), by(-24, 17, TOP + 12.4, cyl(3.4, 3.4, 10.4, SILVER, 14)), by(21, 21, TOP + 12.4, cyl(5.4, 5.4, 7, SILVER, 20)), bar([px + 21, TOP + 17, pz + 21], [px + 34, TOP + 18, pz + 45], 1.6, CHROME, 10), bar([px + 33, TOP + 18, pz + 43], [px + 42, TOP + 18.6, pz + 60], 3, DARK, 12), by(3, 40, TOP + 9, cyl(5, 5, 9, SILVER, 18), at(cyl(3.2, 3.2, 9, DARK, 14), 0, 9, 0), at(extrude([...bend(0, 0, 9, .72, 2.2, 16), ...bend(0, 0, 6, 2.2, .72, 16)], 5.4, DARK), 0, AXIS - TOP - 9, 0), at(box(3, 13, 5.4, DARK), -8, AXIS - TOP - 6, 0)));

  // The parts of the arm move together: each of them hangs in the pivot. Along z it is the way to the needle.
  const swing = [], hung = (...c) => { const lift = group(...c), g = at(group(lift), px, AXIS, pz); g.rotation.y = YAW; swing.push(lift); return g; }, shell = (...c) => at(turn(group(...c), 0, OFFSET, 0), 0, 0, LONG), along = (z, ...c) => at(turn(group(...c), PI / 2, 0, 0), 0, 0, z);
  // The bend, measured on the top view: the sleeve and the weight point 5 degrees outward, the tube bends out by 20 degrees and then back to the headshell.
  const AIM = .09, aimed = (...c) => turn(group(...c), 0, AIM, 0), line = [[2.2, 25], [3.4, 38], [6.6, 50], [11.6, 66], [18.6, 86], [25.8, 106], [31.4, 122], [34, 133], [34, 143], [31.6, 153], [26.9, 165], [21.4, 178]].map(([x, z]) => [x, 0, z]), hoop = turn(extrude(rounded(40, 34, 8), 8, SILVER, [rounded(27, 23, 5)]), 0, OFFSET, 0);
  const tonearm = hung(tube(line, 4.8, CHROME, 90, 14), aimed(along(-34, revolve([[0, 0], [6, 0], [7.6, 12], [9.4, 22], [9.4, 46], [7.4, 56], [6, 63], [0, 63]], { crease: .3 }, SILVER, 28)), along(-74, cyl(5, 5, 44, CHROME, 18))), hoop, turn(group(bar([-19.4, 0, 0], [19.4, 0, 0], 4.2, SILVER, 14), bar([-21, 0, 0], [21, 0, 0], 2.4, CHROME, 10)), 0, OFFSET, 0), shell(along(-61, milled(7.4, 12, 28, SILVER)), along(-49, washer(6, 4.2, 1.6, SILVER, 20))));
  // Its front is a ring with the scale in grams, on a slope that the player sees.
  const tick = weld(group(at(turn(box(4.4, .5, .7), 0, 0, -.72), 13, 29.9, 0))), counterweight = hung(aimed(along(-70, milled(16.2, 7, 56, DARK), at(cyl(15.8, 15.8, 14, SILVER, 44), 0, 7, 0), revolve([[0, 21], [16.4, 21], [16.4, 26.8], [10.4, 32], [0, 32]], { crease: .5 }, DARK, 44), many(tick, seq(20, i => [0, 0, 0, i / 20 * 2 * PI]), M.white), at(cyl(11, 11, .8, SILVER, 28), 0, -.8, 0))));
  const face = [[-5.4, -46], [5.4, -46], [5.9, -18], [8.8, -12], [8.8, 5.4], [-8.8, 5.4], [-8.8, -12], [-5.9, -18]], headshell = hung(shell(flat(face, -3.2, 2.8, shade(DARK, .1), [circle(0, -39, 3.3, 14), circle(0, -30.4, 3.3, 14), circle(0, -21.8, 3.3, 14), rect(-7.6, -5.1, -9, 3), rect(5.1, 7.6, -9, 3)]), boxes([[-8, -5.6, -3.3, 1.4, 2.6, 17.4], [8, -5.6, -3.3, 1.4, 2.6, 17.4]], shade(DARK, .1)), along(-54, cyl(4, 4, 9, SILVER, 16)), tube([[8.4, -3.4, -10], [14, -4.6, -9.4], [23, -4.2, -8], [32, .4, -6.6]], 1.3, shade(DARK, .1), 18, 8), many(cyl(2, 2, 1.6, {}, 12), [[-6.35, -.4, -3], [6.35, -.4, -3]], CHROME)));
  const cartridge = hung(shell(block([-8.4, -14.6, -21], [8.4, -5.8, .6], shade(M.black, .06)), block([-6.6, -5.8, -17], [6.6, -3.4, -1], shade(M.black, .16)), at(extrude([[-3, -9], [8.6, -9], [9.4, -12.4], [5, -15.6], [-3, -15.6]], 12.6, M.ivory).rotateY(-PI / 2), 0, 0, 0), bar([0, -15, -6.4], [0, -18.6, .2], .55, CHROME, 8), at(cyl(.25, .8, 1.4, M.pearl, 8), 0, -19.2, 0), loom([[0, -9.6, -21], [0, -10.4, -27], [0, -5.4, -33], [0, -2.6, -45]], [M.white, M.paint, M.felt, shade(M.board, .2)], 2.6, .55), boxes(seq(4, i => [-3.9 + 2.6 * i, -10.4, -22.6, .9, .9, 4]), M.gold)));
  const large = groove(), zoom = group(large.node), needle = group(zoom);

  const parts = [
    part('Record', 'One long groove holds the sound. The strip of tape shows the hand where a sound begins.', record, [-215, 455, -80], { turns: true }),
    part('Slipmat', 'A thin disk of felt. The record slides on it while the platter turns.', felt, [-160, 404, -60], { turns: true }),
    part('Platter', 'Heavy cast aluminum. The dots on its edge show if the speed is right.', platter, [-105, 354, -40], { turns: true }),
    part('Magnet ring', 'It is fixed below the platter. So the platter is the turning part of the motor.', magnet, [0, 292, 0]),
    part('Coils', 'Twelve coils that stand still. Current runs through them in turn and pulls the magnet around.', coils, [0, 230, 0]),
    part('Spindle', 'The axle. The platter sits on it without a belt or a wheel between.', spindle, [0, 140, 0]),
    part('Drive board', 'Compares the speed of the platter with a quartz crystal and corrects it.', board, [0, 140, 0]),
    part('Transformer', 'Brings the voltage of the wall socket down for the motor and the lamps.', transformer, [-240, 170, 90]),
    part('Cabinet', 'A stiff shell of cast aluminum that carries motor and arm.', cabinet, [0, 95, 0]),
    part('Rubber base', 'A heavy block on four soft feet. It keeps steps and loud basses away from the needle.', base, [0, 0, 0]),
    part('Tonearm', 'A tube bent like an S. It turns in the finest bearings and lets the groove lead it.', tonearm, [185, 385, -85]),
    part('Counterweight', 'Balances the arm. A small turn sets how hard the needle presses.', counterweight, [203, 385, -115]),
    part('Arm base', 'Holds the bearings, the lever that lifts the arm, and the ring that sets its height.', armBase, [40, 150, 0]),
    part('Headshell', 'Carries the cartridge at the right angle to the groove.', headshell, [163, 385, -45]),
    part('Cartridge', 'Turns the shaking of the needle into a small current.', cartridge, [163, 335, -45]),
    part('Needle in large', 'The diamond in the groove, 400 times larger. It follows each turn of the wall.', needle, [330, -40, -20], { at: [TIP[0] / 1000, (AXIS - 10) / 1000, TIP[1] / 1000], bend: t => { zoom.visible = t > .02; zoom.scale.setScalar(Math.max(.01, t)); } }),
    part('Pitch slider', 'Makes the platter up to 8 percent faster or slower.', slider, [40, 140, 20]),
    part('Buttons', 'Start and stop, two speeds, the switch with the red lamp for the dots, and a light for the needle.', controls, [0, 150, 40]),
  ];

  const NOISE = seq(256, dice(7)).map(v => 2 * v - 1), find = new Map(MOVES.map(m => [m.n, m])); let now = null;
  /** The sound along the red line: the needle hears speed, so a slow record gives long and flat waves. */
  const sound = u => { const t = u * .7; if (now.n === 33) { const i = Math.floor(u * 230) & 255; return 1.6 * NOISE[i] + (NOISE[(i * 7) & 255] > .93 ? 11 * NOISE[(i + 9) & 255] : 0) + (t < .06 ? 17 * Math.sin(t * 440) * Math.exp(-t / .02) : 0); } return now.open && !now.open(t) ? 0 : 8 * Math.min(2.6, Math.abs(now.v(t))) * Math.sin(2 * PI * 30 * now.record(t)); };
  large.show(0);
  const play = {
    low: 29, high: 34, pads: MOVES.map(m => ({ note: m.n, name: m.name })),
    act(note, t = 0) {
      now = find.get(note) ?? null; const on = !!now, turned = on ? now.record(t) : 0;
      record.rotation.y = felt.rotation.y = -TURN * turned; platter.rotation.y = on ? -TURN * now.platter(t) : 0; large.show(-2.4 * turned);
      const pulls = on && (now.motor?.(t) ?? 1) > 0 ? Math.floor(now.platter(t) * 9) % 3 : -1; phases.forEach((q, i) => Object.assign(q.userData, i === pulls ? M.sound : M.copper)); // slower than in the motor
      mark.visible = !!now?.hand; strobe.visible = on; press.position.y = (TOP - 3.4 - (now?.motor ? 2 * ease(t, .05) * (1 - ease(t - .16, .1)) : 0)) * .001;
      const up = now?.n === 33 ? 10 * ease(t, .06) * (1 - ease(t - .1, .16)) : 0; for (const s of swing) s.rotation.x = -up / LONG; wave.show(on ? sound : null, clamp(t / .7));
    },
    say(note) { return find.get(note).say; },
  };
  return Object.assign(k.assembly({ id: 'turntable', name: meta.name, parts, dims: [W / 1000, .162, D / 1000] }), { play });
};
