// Harpsichord with two keyboards, after French instruments of the 18th century: 61 notes from F1 to F6, two sets of strings at normal pitch and one an octave higher.
// Case 2380 x 980 x 290 mm after a copy of Pascal Taskin, 1769 (William Horn). Height 930 mm with the stand and without the lid, as in the Victoria and Albert Museum. Measures in millimeters.
// x: across, bass at -x. y: up from the floor. z: the player sits at +z, the tail is at -z.
import { M, shade } from '../core/materials.js';
import { hz, midi } from '../core/music.js';
import { curve, ribbon, skin } from './build/shapes.js';
import { ease, keyboard, mm, ridge, row, table, thin, through, wires } from './build/old-keys.js';

export const meta = {
  id: 'harpsichord', name: 'Harpsichord',
  caption: 'A French harpsichord with two keyboards. Each key lifts thin wooden jacks, and each jack plucks one string.',
  view: {},
};
const low = midi('F1'), high = midi('F6');
// The strings of the Taskin of 1769 in Edinburgh: note, sounding length, and how far from the nut the quill plucks. Source: MIMO, record UEDIN 4315. It prints 51 mm for F3, a slip: the neighbors give 150.
// The record does not say which row it means. Here it is the back row, the only one for which the bridge in the treble has room on the soundboard.
const TASKIN = [['F1', 1765, 208], ['C2', 1681, 191], ['F2', 1443, 179], ['C3', 1178, 162], ['F3', 982, 150], ['C4', 711, 137], ['F4', 535, 127], ['C5', 357, 115], ['F5', 268, 107], ['C6', 186, 96], ['F6', 148, 91]].map(([n, ...v]) => [midi(n), ...v]), LENGTH = TASKIN.map(([n, l]) => [n, l]), PLUCK = TASKIN.map(([n, , p]) => [n, p]);
// The octave strings: their length as a share of the long ones, and the place of the quill as a share of their own length. Source: Fletcher and Beebe, Acoustics of the Harpsichord and Clavichord, Fig. 8.4, read by eye. The metals follow Fig. 8.5.
const SHORT = [['F1', .56, .075], ['C2', .527, .083], ['C3', .486, .11], ['C4', .478, .155], ['C5', .485, .27], ['C6', .48, .5], ['F6', .48, .58]].map(([n, ...v]) => [midi(n), ...v]), SHARE = SHORT.map(([n, l]) => [n, l]), PLUCK4 = SHORT.map(([n, , p]) => [n, p]);
const length = n => table(LENGTH, n, true), pluck = n => table(PLUCK, n), short = n => length(n) * table(SHARE, n);

const W = 490, FRONT = 1190, TAIL = -1190, FLOOR = 640, TOP = 930, DECK = 842, HIGH8 = DECK + 21, HIGH4 = DECK + 10; // half the width, the ends, the underside and the rim of the case, the soundboard, the strings
const ROWS = [670, 655, 640], EDGE = 680, BELLY = 628; // z of the three rows of jacks: upper keyboard, octave strings, lower keyboard. Then the two sides of the gap in which they stand
// Where each string rests: on the nut near the player and on the bridge on the soundboard. The strings of the octave stop run lower. Their last few are up to 9 mm longer than the table, so that the bridge stays on the soundboard.
const nut8 = n => ROWS[2] + pluck(n), bridge8 = n => nut8(n) - length(n), nut4 = n => ROWS[1] + short(n) * table(PLUCK4, n), bridge4 = n => Math.min(616, nut4(n) - short(n));

export default k => {
  const { group, at, box, cyl, extrude, many, revolve, assembly, mergeGeometries, T } = k, slab = (x0, x1, y0, y1, z0, z1, hint) => at(box(mm(x1 - x0), mm(y1 - y0), mm(z1 - z0), hint), mm((x0 + x1) / 2), mm(y0), mm((z0 + z1) / 2));
  const flat = (pts, h, top, hint) => { const m = extrude(pts.map(p => p.map(mm)), mm(h), hint); m.geometry.rotateX(Math.PI / 2).translate(0, mm(top - h / 2), 0); return m; };

  // The case from above: a straight long side on the left, a short straight cheek on the right, the bent side, and a slanted tail.
  const bent = curve([W, 482], [[[372, 440], [262, 360], [205, 235]], [[130, 70], [-60, -380], [-262, -1118]]], 20);
  /** The bent side and the tail corner, moved inward by d. */
  const inner = d => {
    const p = bent.map(([x, z], i) => { const a = bent[Math.max(0, i - 1)], b = bent[Math.min(bent.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x + (b[1] - a[1]) / l * d, z - (b[0] - a[0]) / l * d]; }).filter(([x]) => x < W - d);
    const tail = x => -1118 + d * 1.05 + (TAIL + 1118) / (-W + 262) * (x + 262), last = p.findIndex(([x, z]) => z < tail(x)), side = last < 0 ? p : p.slice(0, last), [ax, az] = side.at(-2), [bx, bz] = side.at(-1), s = (bx - ax) / (bz - az), x = (bx + s * (tail(0) - bz)) / (1 - s * (tail(1) - tail(0)));
    return { side: [[W - d, side[0][1] + (W - d - side[0][0]) * .4], ...side, [x, tail(x)]], corner: [-W + d, tail(-W + d)], tail };
  };
  const wall = d => { const { side, corner } = inner(d); return [[W - d, FRONT], ...side, corner, [-W + d, FRONT]]; }, open = wall(0), lined = wall(13), ring = (d0, d1, h, top, hint) => flat([...wall(d0), ...wall(d1).reverse()], h, top, hint);
  /** A band on the wall: along the outline moved inward by d, from y0 to y1. */
  const band = (d, y0, y1, hint, flip) => { const p = wall(d), out = []; let run = []; for (let i = 0; i < p.length; i++) { run.push(p[i]); const a = p[i - 1], b = p[i], c = p[i + 1]; if (a && c) { const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]]; if ((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v) < .95) { out.push(run); run = [b]; } } } out.push(run); return group(out.map(r => skin([y1, y0].map(y => r.map(([x, z]) => [mm(x), mm(y), mm(z)])), hint, { flip }))); };
  const PAINT = M.paint, GOLD = M.gold, lid = inner(13), beam = z => { const p = lid.side; let i = 1; while (i < p.length - 1 && p[i][1] > z) i++; const [a, b] = [p[i - 1], p[i]]; return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); };
  const shell = group(flat([...open], 12, FLOOR + 12, shade(PAINT, .1)), ring(0, 13, TOP - FLOOR - 12.3, TOP, PAINT), band(13.6, DECK + 1, TOP - 1, shade(M.varnish, .05), true), band(-.6, TOP - 34, TOP - 22, GOLD), band(-.6, FLOOR + 22, FLOOR + 34, GOLD),
    slab(-W + 13.3, W - 13.3, 740, DECK - 4, 600, BELLY - .5, M.maple), slab(-W + 13.3, W - 13.3, FLOOR + 12.3, 716, 582, 600, M.maple), [250, -150, -560].map(z => slab(-W + 13.3, beam(z) - 6, FLOOR + 12.3, 712, z - 9, z + 9, M.maple)), ring(13.3, 34, 34, DECK - 4, M.maple),
    slab(-W + 13.3, W - 13.3, FLOOR + 12.3, 676, 1174, FRONT, PAINT), slab(-W + 13.3, W - 13.3, 676.3, 682, 1172, FRONT, GOLD));

  // The stand: a frame below the case and six turned legs.
  const leg = ([x, z]) => at(group(at(box(mm(62), mm(80), mm(62), PAINT), 0, mm(556), 0), at(box(mm(44), mm(3), mm(44), GOLD), 0, mm(553), 0), revolve([[0, 0], [15, 0], [19, 8], [19, 20], [12, 30], [13, 44], [26, 470], [29, 486], [22, 500], [22, 520], [31, 532], [31, 552], [0, 552]].map(p => p.map(mm)), {}, PAINT, 20), at(k.washer(mm(16.5), mm(10), mm(6), GOLD, 20), 0, mm(44), 0), at(k.washer(mm(30.5), mm(10), mm(7), GOLD, 20), 0, mm(484), 0)), mm(x), 0, mm(z));
  const stand = group(flat([...wall(20), ...wall(42).reverse()], 62, FLOOR - 10, shade(PAINT, -.06)), slab(-W + 20, W - 20, FLOOR - 72, FLOOR - 10, FRONT - 42, FRONT - 20, shade(PAINT, -.06)), ring(-7, 42, 9.4, FLOOR - .3, GOLD), slab(-W + 20, W - 20, FLOOR - 9.7, FLOOR - .3, FRONT - 42, FRONT + 7, GOLD), [[-W + 48, FRONT - 48], [W - 48, FRONT - 48], [W - 48, 545], [4, -110], [-W + 48, -1108], [-W + 48, 60]].map(leg));

  // The lid turns on the long wall at the left. Its front leaf, which covers the keys, is folded back on it. A stick holds both up.
  const SPLIT = 880, OPEN = .9, edge = d => wall(d).map(([x, z]) => [x, Math.min(z, SPLIT - Math.max(0, d))]), line = (d0, d1) => flat([...edge(d0), ...edge(d1).reverse()], .5, -.8, GOLD), top = (() => {
    const g = group(flat(edge(-7), 12, 12, PAINT), flat(edge(13), .7, -.1, shade(M.varnish, .05)), line(46, 52), slab(-W + 46, W - 46, -1.3, -.8, SPLIT - 52, SPLIT - 46, GOLD), slab(-W - 7, W + 7, 12.3, 24, SPLIT - FRONT + SPLIT - 7, SPLIT - .5, PAINT), [-900, -100, 700].map(z => slab(-W - 8, -W + 60, 12.3, 14, z - 16, z + 16, GOLD))), o = group(g); g.position.x = mm(W); o.position.set(mm(-W), mm(TOP + .5), 0); o.rotation.z = OPEN;
    return group(o, k.bar([W - 6.5, TOP + .5, 570].map(mm), [-W + 800 * Math.cos(OPEN), TOP + 800 * Math.sin(OPEN) - 5, 530].map(mm), mm(5.5), GOLD, 10));
  })();

  // Two keyboards like two steps. The long keys are black ebony, and the short ones carry white bone.
  const keys = { low, high, w: 22.6, sharp: 10.5, head: 37, hints: { natural: M.ebony, sharp: M.bone, wood: M.spruce }, short: { long: 88, high: 11 } };
  const down = keyboard(k, { ...keys, front: 1166, back: 1040, end: 612, y: 732, pin: 884 }), up = keyboard(k, { ...keys, front: 1034, back: 908, end: 663, y: 785, pin: 852 }), side = (z0, z1, y0, y1) => [-1, 1].map(s => group(slab(s < 0 ? -W + 14 : 410, s < 0 ? -410 : W - 14, y0, y1 - 3, z0, z1, shade(M.varnish, -.12)), slab(s < 0 ? -W + 14 : 409, s < 0 ? -409 : W - 14, y1 - 2.7, y1, z0, z1 + 1, M.varnish)));
  const felt = (z, y, h) => slab(-408, 408, y, y + h, z - 8, z + 8, M.felt), lower = group(down.node, slab(-408, 408, 700, 712.6, 872, 896, M.maple), slab(-408, 408, 655, 700, 866, 902, M.maple), slab(-408, 408, 655, 700, 1120, 1160, M.maple), felt(1140, 700.2, 3), slab(-408, 408, 655, 707, 604, 626, M.maple), felt(616, 707.2, 5), side(1036, 1172, 656, 744)), upper = group(up.node, slab(-408, 408, 748, 765.6, 840, 864, M.maple), slab(-408, 408, 748, 756, 1000, 1031, shade(M.varnish, -.12)), felt(1012, 756.2, 3), side(907, 1033, 748, 798));

  // Strings, nuts, bridges and pins. Each note has a place across the case, straight above the end of its key.
  const notes = down.list.map(({ n, tail }) => ({ n, x: tail })), over = (f, first = 26, last = 26) => through(notes.filter((_, i) => i % 4 === 0).map(({ n, x }) => [x, f(n)]), first, last);
  const A = -4.6, B = 4.6, C = -3.4, end = x => (x < lid.side.at(-1)[0] ? lid.tail(x) : (() => { let z = 480; while (z > TAIL && beam(z) > x) z -= 4; return z; })()), hitch = x => end(x) + 13;
  const run = (x, ...p) => p.slice(1).map(([z, y], i) => [[x, p[i][1], p[i][0]], [x, y, z]]), full = own => own.flatMap(({ n, x }) => [[A, 884], [B, 868]].flatMap(([d, pin]) => run(x + d, [pin, DECK + 9], [nut8(n), HIGH8], [bridge8(n), HIGH8], [hitch(x + d), DECK + 12]))), octave = own => own.flatMap(({ n, x }) => run(x + C, [nut4(n) + 11, DECK + 5], [nut4(n), HIGH4], [bridge4(n), HIGH4], [bridge4(n) - 24, DECK + 2]));
  /** Brass wire below a note, iron wire from there up. */
  const metals = (make, from) => group(wires(make(notes.filter(q => q.n < from)), .45, M.brass), wires(make(notes.filter(q => q.n >= from)), .45, M.steel));
  const plank = group(slab(-W + 14, W - 14, DECK - 48, DECK, EDGE, 892, M.spruce), ridge(over(nut8, 30, 30), 13, 4, DECK, HIGH8 - .6, M.pear), ridge(over(nut4, 24, 30), 9, 3, DECK, HIGH4 - .6, M.pear)), peg = (r, h) => cyl(mm(r), mm(r * 1.1), mm(h), {}, 6).geometry;
  const pegs = group(many(peg(2.5, 44), notes.flatMap(({ x }) => [[mm(x + A + 2.6), mm(DECK), mm(884)], [mm(x + B + 2.6), mm(DECK), mm(868)]]), thin(M.steel)), many(peg(2, 34), notes.map(({ n, x }) => [mm(x + C + 2), mm(DECK), mm(nut4(n) + 11)]), thin(M.steel)));

  // The soundboard with its painting and its rose.
  const deck = inner(13.3), board = flat([[W - 13.3, BELLY], ...deck.side, deck.corner, [-W + 13.3, BELLY]], 3.2, DECK, M.spruce), hy = () => mm(DECK), painted = [[-215, -190, 34, 1, -1], [-330, -560, 32, 0, -1], [-60, 130, 26, 2, -1], [105, 420, 22, 0, -1], [-350, 520, 30, 0, -1], [120, 560, 26, 2, -1], [-385, 40, 26, 1, 1], [-400, -420, 30, 2, 1], [-60, 480, 24, 1, 1], [-330, 200, 30, 2, 1]]; // x, z, size, color, and the side of the stem: the flowers stand in the fields between the bridges
  const petal = new T.CircleGeometry(1, 9).rotateX(-Math.PI / 2), tones = [M.felt, shade(M.paint, -.1), M.gold], turned = (x, z, r, a, q) => [mm(x + r * Math.cos(a)), mm(DECK + q), mm(z + r * Math.sin(a)), -a];
  const flowers = group(tones.map((hint, c) => many(petal, painted.filter(p => p[3] === c).flatMap(([x, z, r]) => Array.from({ length: 6 }, (_, i) => [...turned(x, z, r * .62, i * Math.PI / 3, .5), mm(r * .42), 1, mm(r * .3)])), hint)), many(petal, painted.map(([x, z, r]) => [mm(x), mm(DECK + .8), mm(z), 0, mm(r * .22)]), M.varnish),
    painted.map(([x, z, r, , s]) => ribbon([0, 1, 2, 3, 4, 5].map(j => { const t = j / 5; return [mm(x + s * r * (1 + 2.4 * t)), mm(z - r * (.4 + 1.8 * t * t))]; }), mm(1.8), hy, shade(M.paint, -.2))), many(petal, painted.flatMap(([x, z, r, , s]) => [.35, .6, .85, 1].map((t, j) => [mm(x + s * r * (1 + 2.4 * t)), mm(DECK + .5), mm(z - r * (.4 + 1.8 * t * t) + (j % 2 ? 6 : -6)), s * .8, mm(9), 1, mm(4)])), shade(M.paint, -.05)), ribbon(inner(42).side.map(p => p.map(mm)), mm(2.4), hy, M.paint), ribbon(inner(50).side.map(p => p.map(mm)), mm(1.2), hy, M.paint));
  const roseAt = [-205, 345], rose = at(group(many(new T.TorusGeometry(mm(13), mm(1.6), 6, 14).rotateX(Math.PI / 2), Array.from({ length: 6 }, (_, i) => turned(0, 0, 25, i * Math.PI / 3, 1 - DECK)), GOLD), k.ring(mm(44), mm(3), GOLD, 40), k.ring(mm(12), mm(1.8), GOLD, 20), at(cyl(mm(43), mm(43), mm(.6), M.hollow, 36), 0, mm(-.2), 0)), mm(roseAt[0]), mm(DECK + .5), mm(roseAt[1])), wreath = many(petal, Array.from({ length: 18 }, (_, i) => [...turned(...roseAt, 58, i * Math.PI / 9, .5), mm(4), 1, mm(9)]), shade(M.paint, -.05));
  const bridges = group(ridge(over(bridge8, 60, 34), 13, 5, DECK + .1, HIGH8 - .6, M.pear), ridge(over(bridge4, 40, 34), 9, 3.4, DECK + .1, HIGH4 - .6, M.pear)), rim = group(ring(13.4, 26, 12, DECK + 12, M.pear), many(peg(.9, 9), notes.flatMap(({ x }) => [A, B].map(d => [mm(x + d), mm(DECK + 8), mm(hitch(x + d))])), M.brass), many(peg(.8, 5), notes.map(({ n, x }) => [mm(x + C), mm(DECK), mm(bridge4(n) - 24)]), M.brass));

  // The jacks stand in three rows on the ends of the keys and go through slots in two layers of guides.
  const slot = new T.PlaneGeometry(mm(4.8), mm(13.6)).rotateX(-Math.PI / 2), strip = (z0, z1, zs, y) => group(slab(-W + 15, W - 15, y - 6, y, z0, z1, M.boxwood), many(slot, zs.flatMap(z => notes.map(({ x }) => [mm(x), mm(y + .4), mm(z)])), M.hollow));
  const registers = group(ROWS.map(z => strip(z - 7.3, z + 7.3, [z], DECK - .5))), guide = strip(BELLY + 1, EDGE - 1, ROWS, 806);
  const stand8 = 732.5 - 4, stand4 = 785.5 - 4, body = foot => { const h = HIGH8 + 9 - foot, m = extrude([[-6.2, 0], [6.2, 0], [6.2, h], [2.4, h], [2.4, h - 24], [-2.4, h - 24], [-2.4, h], [-6.2, h]].map(p => p.map(mm)), mm(3.8)); return m.geometry.rotateY(-Math.PI / 2); };
  const jack = (z, foot, s, drop = 0) => { const top = HIGH8 + 9 - drop, h = top - foot, tongue = mergeGeometries([new T.BoxGeometry(mm(2.6), mm(20), mm(4.3)).translate(0, mm(h - 11.5), 0), new T.BoxGeometry(mm(5.2), mm(.7), mm(1.8)).translate(mm(s * 3.9), mm(h - 10.4), 0)]), places = notes.map(({ x }) => [mm(x), mm(foot), mm(z)]); return [row(body(foot + drop), places, thin(M.pear)), row(tongue, places, thin(M.bone)), row(new T.BoxGeometry(mm(7), mm(9 - 1), mm(1.6)).translate(mm(s * 2.8), mm(top - foot - 4), mm(-4.4)), places, thin(M.felt))]; };
  const jacks = [jack(ROWS[0], stand4, 1), jack(ROWS[1], stand8, -1, 11), jack(ROWS[2], stand8, -1)];
  const rail = group(slab(-W + 14, W - 14, 886, 906, 624, 688, shade(M.varnish, -.05)), [[619, 623], [689, 693]].map(([a, b]) => slab(-W + 14, W - 14, 886.4, 910, a, b, GOLD)), slab(-W + 14, W - 14, 906.3, 909, 623.4, 688.6, M.varnish), slab(-W + 16, W - 16, 881.4, 885.7, 632, 680, M.felt), [-1, 1].map(s => slab(s < 0 ? -W + 14 : W - 34, s < 0 ? -W + 34 : W - 14, DECK + .3, 885.7, 626, 686, shade(M.varnish, -.12))));
  const knob = x => { const b = revolve([[0, 0], [4, 0], [4, 12], [9, 16], [11, 22], [8, 28], [0, 30]].map(p => p.map(mm)), {}, M.brass, 18); b.geometry.rotateX(Math.PI / 2); return at(b, mm(x), mm(868), mm(905)); };
  const name = group(slab(-W + 14, W - 14, 799, 912, 893, 905, shade(M.varnish, .05)), slab(-W + 14, W - 14, 912.3, 916, 890, 908, GOLD), slab(-W + 30, W - 30, 806, 809, 905.2, 905.8, GOLD), slab(-W + 30, W - 30, 901, 904, 905.2, 905.8, GOLD), [-440, -408, 440].map(knob));

  const part = (title, note, node, explode, more) => ({ name: title, note, node, explode, ...more });
  const parts = [
    part('Case', 'A light wooden box in the shape of a wing. It holds against the pull of the strings.', shell, [0, .24, 0]),
    part('Lid', 'Open, it sends the sound to the listeners. The leaf over the keys is folded back.', top, [[0, .3, 0], [-.85, .3, 0]]),
    part('Stand', 'Carries the case. It has nothing to do with the sound.', stand, [0, 0, 0]),
    part('Lower keyboard', 'Lifts two rows of jacks, and through the coupler a third one.', lower, [[0, .24, 0], [0, .24, .72]]),
    part('Upper keyboard', 'Lifts the front row of jacks. Alone it is the softer keyboard.', upper, [[0, .42, 0], [0, .42, .72]]),
    part('Nameboard', 'The front wall behind the keys. Its knobs slide the registers.', name, [[0, .6, 0], [0, .6, .72]]),
    part('Pin block', 'A thick block for the tuning pins. The strings rest on its two nuts.', plank, [[0, .7, 0], [0, .7, .5]]),
    part('Tuning pins', 'One for each string: 183 in all.', pegs, [[0, .82, 0], [0, .82, .5]]),
    part('Soundboard', 'Spruce, about 3 mm thick, with painted flowers. It makes the strings loud.', group(board, flowers, wreath, rim), [[0, .62, 0], [.3, .62, 0]]),
    part('Rose', 'An ornament of gilded metal in a round hole.', rose, [[0, .72, 0], [.3, .72, 0]]),
    part('Bridges', 'The high one carries the long strings, the low one the short strings.', bridges, [[0, .82, 0], [.3, .82, 0]]),
    part('Registers', 'Three strips with slots. Each one slides and turns its row of jacks on or off.', registers, [[0, 1, 0], [0, 1, .34]]),
    part('Lower guide', 'Keeps the feet of the jacks on their keys.', guide, [[0, .86, 0], [0, .86, .34]]),
    part('Jacks', 'Three rows of 61 thin slips of wood. Each one carries a quill and a damper.', group(jacks.flat()), [[0, 1.14, 0], [0, 1.14, .34]]),
    part('Rail over the jacks', 'The jack rail, a bar with soft cloth below. It stops the jacks on their way up.', rail, [[0, 1.32, 0], [0, 1.32, .34]]),
    part('Long strings', 'Two for each key, at normal pitch. Makers call them 8-foot strings.', metals(full, midi('C3')), [[0, 1.2, 0], [.3, 1.2, 0]]),
    part('Short strings', 'One for each key. They sound an octave higher and are called 4-foot strings.', metals(octave, midi('F#2')), [[0, 1.0, 0], [.3, 1.0, 0]]),
  ];
  const DIP = 7, back = n => { const { x } = notes[n - low]; return [[x + B, nut8(n)], [x + B, bridge8(n)]].map(([a, z]) => [mm(a), mm(HIGH8), mm(z)]); }; let last = null;
  const put = (n, e) => { const i = n - low, a = down.lift(ROWS[1], DIP * e), b = up.lift(ROWS[0], DIP * e); down.press(n, DIP * e); up.press(n, DIP * e); for (const m of jacks[0]) m.move(i, mm(b)); for (const m of [...jacks[1], ...jacks[2]]) m.move(i, mm(a)); };
  const play = {
    low, high, middle: midi('C4'),
    act(n, t = 0) { if (last != null && last !== n) put(last, 0); last = n; if (n != null) put(n, ease(0, .09, t)); },
    wave: n => [{ on: 'Long strings', kind: 'string', k: 1, pts: back(n), dir: [1, 0, 0], size: mm(Math.max(10, .04 * length(n))) }],
    say(n) { const L = length(n), cm = v => `${Math.round(v / 10)} cm`; return `This key has three strings. Two are ${L >= 1000 ? `${(L / 1000).toFixed(2)} m` : cm(L)} long and swing ${Math.round(hz(n))} times in a second. The third is about half as long and sounds an octave higher. The quill plucks a long string ${cm(pluck(n))} from its end near the player.`; },
  };
  return Object.assign(assembly({ id: meta.id, name: meta.name, parts, dims: [1.01, 1.72, 2.4] }), { play });
};
