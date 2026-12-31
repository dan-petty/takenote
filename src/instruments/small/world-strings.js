// Small models of regional instruments of the world, see docs/MODELS.md: the other plucked strings, the bowed ones and three electric ones.
// They are built in millimeters, and toMeters() makes them small at the end. An upright one shows its front to +z. A long zither lies along x, as it is played: its right end is at -x, and the player sits behind it.
import { T } from '../../core/kit.js';
import { M, shade } from '../../core/materials.js';
import { toMeters, turned } from '../build/crank-and-harp.js';
import { pipe, skin, smooth, widthOf } from '../build/shapes.js';

const PI = Math.PI, range = (n, f) => Array.from({ length: n }, (_, i) => f(i)), mix = (a, b, t) => a + (b - a) * t, line = (n, f) => range(n, i => f(i / (n - 1), i));
/** All strings as one mesh, each with three sides. lines: [[point, point, ...], ...]. */
const wires = (k, lines, r, hint = M.gut) => k.weld(k.group(lines.map(l => pipe(l, r, hint, { sides: 3, ends: false }))), hint);
/** Straight bars as one mesh: [[point, point], ...]. */
const bars = (k, list, r, hint, sides = 5) => k.weld(k.group(list.map(([a, b]) => k.bar(a, b, r, hint, sides))), hint);
/** A peg on a line, from the wood to its grip, with a round head. */
const peg = (a, b, r, sides = 6) => turned(a, b, [[r * .45, 0], [r * .4, .55], [r, .7], [r, .88], [r * .5, 1]], {}, sides);
const pegs = (k, list, r, hint, sides) => k.weld(k.group(list.map(([a, b]) => peg(a, b, r, sides))), hint);
/** A flat round face that looks along the axis from p. */
const disc = (k, p, axis, r, h, hint, seg = 18) => k.bar(p, p.map((v, i) => v + axis[i] * h), r, hint, seg);
/** The materials that core/materials.js has no word for. */
const BAMBOO = shade(M.boxwood, .07), GOURD = shade(M.boxwood, -.12), DARK_HAIR = shade(M.hair, -.78), LIZARD = shade(M.skin, -.34);
/** The point at the share t of a line of points, by number. */
const mixed = (p, t) => { const f = t * (p.length - 1), i = Math.min(p.length - 2, Math.floor(f)); return p[i].map((v, j) => mix(v, p[i + 1][j], f - i)); };
/** What only the hands of a player hold: smallOf() leaves it out when nobody plays. */
const inHand = o => { o.userData.held = true; return o; };

/**
 * A bow: from the hand along the hair to the tip. touch: where the hair meets the string. along: the way from the hand to the tip. out: the side of the stick. long, share: the place of the string on it.
 * arch: how far the stick stands off in the middle, gap: at both ends. band: the hair, [half width, thickness].
 */
function bow({ touch, along, out, long, share = .5, arch = 14, gap = 12, r = 4, wood = M.walnut, hair = M.hair, band = [4, .8], grip = .06 }) {
  const u = new T.Vector3(...along).normalize(), n = new T.Vector3(...out).addScaledVector(u, -u.dot(new T.Vector3(...out))).normalize(), w = u.clone().cross(n), on = (t, up, side = 0) => new T.Vector3(...touch).addScaledVector(u, (t - share) * long).addScaledVector(n, up).addScaledVector(w, side).toArray(), up = t => gap + arch * Math.sin(PI * t);
  const ribbon = [[-1, .3], [1, .3], [1, 1 + band[1]], [-1, 1 + band[1]]], ends = [.03, .97];
  return { hand: on(grip, up(grip) * .6), draw: k => inHand(k.group(pipe(line(11, t => on(t, up(t))), t => r * (1.1 - .3 * t), wood, { sides: 5 }), skin(ends.map(t => ribbon.map(([s, h]) => on(t, h, s * band[0]))), hair, { around: true, ends: true }), k.weld(k.group(ends.map(t => k.bar(on(t, 0), on(t, up(t)), r * 1.1, {}, 5))), wood))) };
}

/** The figure holds an instrument. up: where its head points, looks: where its front looks, both in the room. here: a point of the instrument in millimeters, which comes to `there` in the room, in meters. hands: right and left, points on the instrument. */
function held(how, { up, looks, here = [0, 0, 0], there, hands, ...more }) {
  const V = p => new T.Vector3(...p), room = p => V(p).multiplyScalar(.001), y = V(up).normalize(), x = y.clone().cross(V(looks)).normalize(), turn = new T.Matrix4().makeBasis(x, y, x.clone().cross(y)), e = new T.Euler().setFromRotationMatrix(turn), at = V(there).sub(room(here).applyMatrix4(turn));
  return { how, turn: [e.x, e.y, e.z], at: at.toArray(), hands: hands.map(p => room(p).applyMatrix4(turn).add(at).toArray()), ...more };
}

// Bodies. rows: [y, half width, depth, ...] from the lower end up, and z is the height of the front.
/** The back of a hollowed body. power: 1 is a round one, and less is a box with round edges. */
const hull = (rows, z, hint, power = 1, n = 12, flip = false) => skin(rows.map(([y, w, d]) => line(n + 1, t => { const a = PI * t, c = Math.cos(a); return [-w * Math.sign(c) * Math.abs(c) ** power, y, z - d * Math.sin(a) ** power]; })), hint, { flip });
/** The front over it, flat or with an arch of the height rise. */
const lid = (rows, z, hint, rise = 0, n = rise ? 7 : 2) => skin(rows.map(([y, w]) => line(n, t => [mix(w, -w, t), y, z + rise * Math.min(1, w / 20) * (1 - (1 - 2 * t) ** 2)])), hint);
/** A flat end of a hull, at its first or its last row. */
const shut = ([y, w, d], z, hint, power = 1, up = 1) => { const ring = line(13, t => { const a = PI * t, c = Math.cos(a); return [-w * Math.sign(c) * Math.abs(c) ** power, y, z - d * Math.sin(a) ** power]; }); return skin([ring, ring.map(() => [0, y, z])], hint, { flip: up < 0 }); };
/** A round stick through points. */
const rod = (pts, r, hint, sides = 8) => pipe(pts, r, hint, { sides });
/** Flat faces with sharp edges between them, for folds and for a box with eight sides. */
const facets = m => { m.geometry = m.geometry.toNonIndexed(); m.geometry.computeVertexNormals(); return m; };
/** A small ring that faces the viewer, as a mesh to repeat. */
const hoop = (k, r, thick) => k.mesh(new T.TorusGeometry(r, thick, 3, 8));
/** A flat piece that stands up from the front, such as a bridge: outline [[x, height], ...]. */
const stands = (k, outline, thick, hint, y, z) => k.at(k.turn(k.extrude(outline, thick, hint), PI / 2, 0, 0), 0, y, z);
/** Dots on a flat front: small holes, or nails at an edge. */
const dots = (k, list, r, hint, h = 1, seg = 8) => k.many(k.bar([0, 0, 0], [0, 0, h], r, {}, seg), list, hint);

// The long zithers of Korea.
/** A box along x with an arched lid. rows: [x, half width, height of the edge, height of the floor, rise of the arch]. */
function plank(k, rows, top, wood) {
  const lid = rows.map(([x, w, y, , up]) => line(9, t => [x, y + up * (1 - (1 - 2 * t) ** 2), mix(w, -w, t)])), end = ([x, w, y, low, up]) => [...line(9, t => [x, y + up * (1 - (1 - 2 * t) ** 2), mix(w, -w, t)]), [x, low, -w], [x, low, w]], cap = (row, flip) => skin([end(row), end(row).map(() => [row[0], (row[2] + row[3]) / 2, 0])], {}, { around: true, flip });
  const under = rows.map(([x, w, y, low]) => [[x, y, -w], [x, low, -w], [x, low, -w], [x, low, w], [x, low, w], [x, y, w]]);
  return [skin(lid, top), k.weld(k.group(skin(under, {}), cap(rows[0], true), cap(rows.at(-1), false)), wood)];
}
/** The height of a lid over a point. */
const lidOf = rows => { const at = i => widthOf(rows.map(r => [r[i], r[0]])), [w, y, up] = [at(1), at(2), at(4)]; return (x, z) => y(x) + up(x) * (1 - (z / w(x)) ** 2); };
/** Bridges like the foot of a goose: a slim neck on two spread legs. where: [[x, y, z], ...]. */
const geese = (k, where, h, w, hint, deep = 13) => { const m = k.extrude([[w, 0], [w * .62, 0], [w * .16, h * .4], [-w * .16, h * .4], [-w * .62, 0], [-w, 0], [-w * .86, h * .2], [-w * .24, h * .62], [-w * .17, h], [w * .17, h], [w * .24, h * .62], [w * .86, h * .2]], deep); m.geometry.rotateY(PI / 2); return k.many(m, where, hint); };
/** A thin layer over a part of the lid: leather, or a plate of dark wood. */
const layer = (rows, x0, x1, share, hint, up = .8) => { const on = lidOf(rows), wide = widthOf(rows.map(r => [r[1], r[0]])); return skin(line(5, q => { const x = mix(x0, x1, q), w = wide(x) * share; return line(9, t => { const z = mix(w, -w, t); return [x, on(x, z) + up, z]; }); }), hint); };
/** The low ridge at the right end that all strings go over. */
const ridge = (rows, x, hint) => skin([[-5, 0], [-5, 14], [5, 14], [5, 0]].map(([a, up]) => { const on = lidOf(rows), w = widthOf(rows.map(r => [r[1], r[0]]))(x) * .95; return line(9, t => { const z = mix(w, -w, t); return [x + a, on(x, z) + up, z]; }); }), hint);
/** The thick cords at the left end: from each string to a knot like a flower. */
const cords = (k, ends, [x, y, z], R, hint, r = 6) => k.weld(k.group(pipe([...range(60, i => { const t = i / 60 * 4 * PI, q = R * (.64 + .36 * Math.cos(2.5 * t)); return [x + q * Math.cos(t) * .9, y + 9 + 8 * Math.sin(2.5 * t), z + q * Math.sin(t) * 1.25]; }), [x + R * .9, y + 9, z]], r, {}, { sides: 5, ends: false }), ends.map(p => k.bar(p, [x + R * .5, y, z + (p[2] - z) * .8], r * .7, {}, 4))), hint);
const toggles = (k, ends) => k.many(k.bar([-16, 0, 0], [16, 0, 0], 7, {}, 6), ends, M.cane);

function geomungo(k) {
  const L = 1620, rows = [[-810, 92, 48, 6, 8], [-796, 100, 54, 0, 14], [-690, 101, 58, 0, 18], [-600, 98, 60, 0, 20], [-566, 112, 60, 1, 21], [-540, 115, 60, 1, 22], [300, 115, 68, 14, 22], [700, 110, 72, 20, 20], [810, 106, 66, 26, 14]], lid = lidOf(rows), z = i => -75 + 30 * i, x = q => q * L - 810;
  const frets = [.156, .169, .183, .197, .213, .23, .25, .275, .3, .326, .352, .386, .424, .464, .512, .573].map((q, i) => [x(q), 7 + 57 * (i / 15) ** 1.5]), feet = [[430, 0], [340, 4], [486, 5]].map(([a, i]) => [a, lid(a, z(i)) - 2, z(i)]), ends = range(6, i => [560, lid(560, z(i)) + 9, z(i)]), [tall, high] = frets.at(-1);
  return toMeters(k.group(plank(k, rows, M.pear, M.walnut), layer(rows, -664, -566, 1, M.leather), ridge(rows, -652, M.ivory), layer(rows, -786, -690, .76, M.walnut),
    k.many(k.box(4, 1, 86, {}), frets.map(([a, h]) => [a, lid(a, 28) - 3, -15, 0, 1, h + 5, 1]), M.boxwood), geese(k, feet, 46, 24, M.varnish), k.many(k.box(60, 24, 16, {}), [[660, 0, -84], [660, 0, 84]], M.walnut),
    wires(k, range(6, i => { const foot = [1, 2, 3].includes(i) ? [tall, lid(tall, 28) + high + 3, z(i)] : feet[i ? i - 3 : 0].map((v, j) => v + (j === 1 ? 47 : 0)); return [[-652, lid(-652, 60) + 15, z(i)], foot, ends[i]]; }), 1.3, M.gut), toggles(k, ends), cords(k, ends, [715, 92, 0], 62, M.paint),
    inHand(k.weld(k.group(k.bar([-590, 168, -50], [-622, 86, 14], 4.5, {}, 5), k.bar([-590, 168, -50], [-578, 199, -74], 4.5, {}, 5)), M.cane))));
}


/** Twelve strings, and each has its own bridge. The left end spreads into two horns. After the court type in the National Gugak Museum. */
function gayageum(k) {
  const L = 1600, x = q => q * L - 800, rows = [[-800, 112, 40, 4, 12], [-770, 121, 52, 0, 20], [300, 112, 58, 10, 24], [640, 107, 62, 16, 22], [730, 104, 60, 20, 18]], lid = lidOf(rows), z = i => mix(-96, 96, i / 11), top = -652;
  const feet = [.24, .262, .295, .327, .372, .407, .441, .476, .541, .578, .616, .655].map((q, i) => [x(q), lid(x(q), z(i)) - 2, z(i)]), ends = range(12, i => [512 + i * 2.6, lid(520, z(i)) + 9, z(i)]);
  const horn = [[690, 60], [708, 112], [690, 138], [706, 150], [744, 148], [780, 126], [798, 88], [796, 54], [776, 26], [768, 0]], plan = [...horn, ...horn.slice(0, -1).reverse().map(([a, b]) => [a, -b])], horns = k.extrude(plan, 16, M.walnut); horns.geometry.rotateX(PI / 2).translate(0, 58, 0);
  return toMeters(k.group(plank(k, rows, M.pear, M.walnut), layer(rows, -798, -690, 1, M.walnut), ridge(rows, top, M.ivory), geese(k, feet, 52, 27, M.rosewood, 15), horns, k.many(k.box(60, 22, 16, {}), [[640, 0, -80], [640, 0, 80]], M.walnut),
    wires(k, range(12, i => [[top, lid(top, z(i)) + 15, z(i)], feet[i].map((v, j) => v + (j === 1 ? 53 : 0)), ends[i]]), 1.2, M.gut), toggles(k, ends), cords(k, ends, [690, 88, 0], 78, M.paint, 7)));
}
/** Seven thick strings on large bridges, a left end that bends down to the floor, a stand under the right end, and a bare stick as the bow. After the court type. */
const AJAENG = (() => { const tilt = -.13, lift = 191; return { tilt, lift, room: ([x, y, z]) => [x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt) + lift, z], stick: [[-505, 150, -330], [-478, 95, 0], [-420, -20, 640]] }; })();
function ajaeng(k) {
  const rows = [[-760, 116, 40, 0, 12], [-735, 125, 52, 0, 18], [480, 121, 52, 0, 20], [540, 119, 42, -10, 18], [750, 114, -38, -92, 12], [760, 110, -46, -92, 10]], lid = lidOf(rows), z = i => mix(-88, 88, i / 6), top = -612, feet = range(7, i => { const x = mix(-330, 150, i / 6); return [x, lid(x, z(i)) - 2, z(i)]; }), ends = range(7, i => [370, lid(370, z(i)) + 9, z(i)]);
  const box = k.group(plank(k, rows, M.pear, M.darkVarnish), layer(rows, -758, -650, 1, M.walnut), ridge(rows, top, M.ivory), geese(k, feet, 66, 34, M.rosewood, 18), wires(k, range(7, i => [[top, lid(top, z(i)) + 15, z(i)], feet[i].map((v, j) => v + (j === 1 ? 67 : 0)), ends[i]]), 2.2, M.gut), toggles(k, ends), cords(k, ends, [476, 70, 0], 62, M.felt, 7), inHand(rod(AJAENG.stick, t => 6 - 3 * t, M.boxwood, 6)));
  return toMeters(k.group(k.at(k.turn(box, 0, 0, AJAENG.tilt), 0, AJAENG.lift, 0), k.weld(k.group([-1, 1].flatMap(a => [-1, 1].map(b => k.at(k.box(30, 262, 30, {}), -590 + a * 84, 0, b * 98))), [-1, 1].map(b => k.at(k.box(196, 26, 24, {}), -590, 236, b * 98)), [-1, 1].map(a => k.bar([-590 + a * 84, 120, -98], [-590 - a * 84, 120, 98], 11, {}, 4))), M.darkVarnish)));
}
/** One string, a rod that bends it, and a small bell of gourd at the foot of the rod. The box lies on a low stand. */
function danBau(k) {
  const H = 560, rows = [[-550, 62, 88, 0, 9], [-540, 62.5, 92, 0, 11], [540, 47.5, 92, 0, 10], [550, 47, 88, 0, 8]], X = 482, wood = shade(M.rosewood, .06), up = smooth([[X, 80, 0], [X - 2, 170, 0], [X - 4, 270, 0], [X + 8, 350, 0], [X + 44, 402, 0]], 14);
  const cup = [[-18, 9], [-14, 24], [2, 33], [24, 30], [38, 17], [44, 8]], string = [[X - 4, 143, 0], [-452, 111, 0], [-468, 96, 0]], tip = [-150, 124, 6], hand = [-196, 158, -16];
  return toMeters(k.group(k.at(k.group(plank(k, rows, M.spruce, wood), layer(rows, -548, -508, 1, wood), layer(rows, 520, 548, 1, wood), rod(up, t => 6.4 - 3.4 * t, M.ebony), turned([X - 58, 143, 0], [X + 30, 143, 0], [[31, 0], [33, .1], [29, .4], [16, .75], [7, 1]], M.varnish, 14), disc(k, [X - 58.6, 143, 0], [1, 0, 0], 26, 1, M.hollow, 14), wires(k, [string], 1.1, M.steel),
    k.at(k.box(8, 12, 34, M.brass), -452, 99, 0), k.bar([-470, 48, 60], [-470, 48, 96], 5, M.brass, 6), k.at(k.box(8, 22, 16, M.brass), -470, 37, 96), inHand(k.bar(hand, tip, 2.2, M.boxwood, 5))), 0, H, 0),
    k.weld(k.group([[-400, 1], [400, -1]].flatMap(([x, s]) => [-1, 1].map(q => k.bar([x + s * 6, H - 4, q * 40], [x - s * 40, 0, q * 130], 11, {}, 6))), [-400, 400].map(x => k.at(k.box(34, 16, 130, {}), x, H - 16, 0)), k.at(k.box(800, 14, 18, {}), 0, H - 150, 0), [-416, 416].map(x => k.bar([x, H - 144, -66], [x, H - 144, 66], 8, {}, 5))), M.walnut)));
}

// Skins on wood, without frets.
/** A box from one log, a camel skin over its front, and a round stick for a neck. The lowest end of the stick comes out of a hole in the skin and holds the strings. */
function guembri(k) {
  const z = 60, rows = [[0, 58, 84], [5, 74, 100], [18, 86, 114], [44, 90, 120], [466, 90, 120], [480, 89, 118]], on = [[0, 60, 0], ...rows.slice(1)], low = (y, x = 0) => [x, y, z + 14], tie = [[-7, 868], [7, 838], [0, 676]], bridge = 128, neck = y => z - 8 + (y - 480) * .02;
  return toMeters(k.group(hull(rows, z, M.walnut, .55), shut(rows[0], z, M.walnut, .55, -1), shut(rows.at(-1), z, M.walnut, .55), lid(rows, z, M.skin, 7), hull(rows.map(([y, w]) => [y, w + 1.4, 26]), z, M.skin, .12, 6), // the skin folds over the edge
    dots(k, [-1, 1].flatMap(s => range(9, i => [s * 92.5, 50 + i * 50, z - 20, s > 0 ? PI / 2 : -PI / 2])), 4, M.leather, 2, 6), dots(k, [[0, 62, z + 6]], 25, M.hollow, 1.4, 16), rod([[0, 40, z + 4], [0, 78, z + 5]], 11, M.rosewood),
    rod([[0, 478, z - 9], [0, 700, neck(700)], [0, 900, neck(900)]], 14, M.rosewood, 10), k.at(k.box(74, 9, 10, M.boxwood), 0, bridge - 4, z + 5), wires(k, tie.map(([x, y], i) => [[(i - 1) * 6, 52, z + 15], [(i - 1) * 21, bridge, z + 16], [x, y, neck(y) + 16]]), 1.7, M.gut),
    k.many(k.cyl(17, 17, 26, {}, 10), tie.map(([, y]) => [0, y - 6, neck(y)]), M.leather), disc(k, [0, 916, neck(900) - 1], [0, 0, 1], 31, 2.5, M.iron, 20), k.many(hoop(k, 8, 1.6), range(9, i => { const a = (i - 4) * .52; return [Math.sin(a) * 33, 917 + Math.cos(a) * 33, neck(900)]; }), M.steel)));
}
/** The large lyre of prayer: a cube of wood in cattle skin, two arms, and ten pegs in one row. After the one in Berlin. */
function begena(k) {
  const z = 160, W = 172, xs = range(10, i => i - 4.5), top = 1014, za = 74, wood = M.leather, H = 1062, dark = shade(M.rosewood, .02), arm = s => { const m = k.box(1, 1, 1, {}), p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i); p.setXYZ(i, s * mix(128, 205, t) + p.getX(i) * 44, mix(330, H, t), za + p.getZ(i) * 40); } m.geometry.computeVertexNormals(); return m; };
  return toMeters(k.group(k.slab(2 * W, 344, 320, 22, wood, 3), k.at(k.slab(2 * W + 3, 12, 323, 22, dark, 3), 0, 326, 0), k.weld(k.group([-1, 1].map(arm)), dark), k.many(k.box(49, 14, 45, {}), [-1, 1].flatMap(s => [.12, .5, .88].map(t => [s * mix(128, 205, t), mix(330, H, t) - 7, za])), wood),
    turned([-300, top, za], [300, top, za], [[14, 0], [24, .02], [24, .06], [15, .09], [17, .2], [17, .8], [15, .91], [24, .94], [24, .98], [14, 1]], dark, 10), k.at(k.box(196, 46, 26, dark), 0, top - 23, za), pegs(k, xs.map(i => [[i * 18, top, za + 4], [i * 18.6, top + 16, za + 112]]), 7, M.pear, 5),
    k.at(k.box(150, 12, 22, M.boxwood), 0, 238, z + 14), k.weld(k.group([-60, 60].map(x => k.at(k.box(16, 90, 16, {}), x, 152, z + 9)), k.at(k.box(136, 12, 14, {}), 0, 176, z + 9)), M.boxwood), k.many(k.box(7, 14, 10, {}), xs.map(i => [i * 14.4, 246, z + 18]), M.skin),
    k.at(k.box(104, 16, 14, M.boxwood), 0, 74, z + 10), k.weld(k.group([-38, 38].map(x => k.bar([x, 78, z + 12], [x * .9, 0, z + 3], 5, {}, 4))), M.skin), wires(k, xs.map(i => [[i * 9.6, 82, z + 18], [i * 14.4, 252, z + 26], [i * 18, top + 6, za + 34]]), 1.2, M.gut)));
}
/** The low lyre of the Luo: a round bowl with a skin, two bare poles like a V, and eight strings to a crossbar. */
function nyatiti(k) {
  const z = 74, C = 172, R = 172, rows = line(13, t => { const a = PI * t, s = Math.sin(a); return [C - R * Math.cos(a), Math.max(.5, R * 1.02 * s), Math.max(.5, 205 * s ** .7)]; }), xs = range(8, i => i - 3.5), bar = 594, zb = z + 44;
  return toMeters(k.group(hull(rows, z, M.boxwood, .9, 14), lid(rows, z, M.skin, 5), hull(rows.map(([y, w, d]) => [y, w + 1.6, Math.min(d, 30)]), z, M.skin, .3, 8), k.weld(k.group([-1, 1].map(s => rod([[s * 70, 214, z - 16], [s * 96, 296, z + 8], [s * 196, 606, z + 34]], t => 13 - 2 * t, {}, 8))), M.boxwood), rod([[-245, bar, zb], [245, bar, zb]], 12, M.pear, 8),
    k.many(k.bar([-7, 0, 0], [7, 0, 0], 16, {}, 8), xs.map(i => [i * 36, bar, zb]), M.leather), k.at(k.box(118, 18, 26, M.cane), 0, 88, z + 4), k.many(k.ball(1, {}, 6), [[-46, 108, z + 18, 0, 15, 9, 11], [46, 108, z + 18, 0, 15, 9, 11]], M.ebony), rod([[-62, 20, z + 6], [62, 20, z + 6]], 6, M.pear, 6),
    wires(k, xs.map(i => [[i * 13, 20, z + 12], [i * 13, 100, z + 33], [i * 36, bar, zb + 14]]), 1, M.gut)));
}

// Tubes and boards of the islands and the lakes.
/** A tube of bamboo with strings all around it. Each string has two bridges, and they climb around the tube like stairs. The longest string is in the middle. */
function valiha(k) {
  const R = 28.5, H = 980, n = 21, at = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r], strings = range(n, i => { const j = i - (n - 1) / 2, q = Math.abs(j) / ((n - 1) / 2); return { a: j * .255, lo: 136 + 150 * q + (j > 0 ? 7 : 0), hi: 852 - 250 * q - (j > 0 ? 12 : 0) }; }), knot = y => [[R, y - 14], [R + 4, y - 3], [R + 4, y + 3], [R, y + 14]];
  const profile = [[R - 1, 0], [R + 1, 6], ...knot(62), ...knot(500), ...knot(926), [R + 1, 974], [R - 1, 980]], rim = [[70, 24], [894, 24]];
  return toMeters(k.group(turned([0, 0, 0], [0, H, 0], profile.map(([r, y]) => [r, y / H]), BAMBOO, 18), disc(k, [0, H - .5, 0], [0, 1, 0], R - 6, 1.2, M.hollow), k.weld(k.group(rim.map(([y, h]) => k.at(k.cyl(R + 3.4, R + 3.4, h, {}, 18), 0, y, 0))), M.felt),
    k.many(k.box(8, 16, 13, {}), strings.flatMap(({ a, lo, hi }) => [lo, hi].map(y => [...at(a, R + 5, y - 8), a])), M.varnish), wires(k, strings.map(({ a, lo, hi }) => [at(a, R + 2, 84), at(a, R + 12.6, lo), at(a, R + 12.6, hi), at(a, R + 2, 906)]), .8, M.steel), k.at(k.box(8, 540, 5, M.hollow), 0, 220, -R - 1)));
}
/** One board with a rim like a tray. One long cord goes back and forth through the notches of the two broad ends. */
function inanga(k) {
  const X = 575, Y = 150, D = 30, side = [[0, -Y + 12], [300, -Y + 6], [470, -Y], [545, -Y + 14], [X, -Y + 60], [X, Y - 60], [545, Y - 14], [470, Y], [300, Y - 6], [0, Y - 12]], loop = smooth([...side, ...side.slice(1, -1).reverse().map(([x, y]) => [-x, y]), side[0]].map(([x, y]) => [x, y, 0]), 56).map(p => [p.x, p.y + Y]), y = i => Y - 91 + i * 26, wide = x => mix(13, 66, Math.max(0, Math.min(1, (Math.abs(x) - 440) / 90)));
  const into = ([x, v]) => { const w = wide(x), s = Math.abs(x) > 440 ? 1 - w / X : 1 - 13 / X; return [x * s, Y + (v - Y) * (1 - 13 / Y)]; }, rim = [p => [...p, -D], p => [...p, D], p => [...into(p), D], p => [...into(p), -D + 12]], face = skin([loop.map(p => [...p, -D]), loop.map(() => [0, Y, -D])], {}), inner = skin([loop.map(p => [...into(p), -D + 12]), loop.map(() => [0, Y, -D + 9])], M.pear, { flip: true });
  const star = line(8, t => { const a = t * 1.75 * PI, r = Math.round(t * 7) % 2 ? 5 : 17; return [r * Math.sin(a), r * Math.cos(a)]; });
  return toMeters(k.group(k.weld(k.group(face, skin(loop.flatMap(p => [rim.map(f => f(p))]), {})), M.varnish), inner, k.many(k.extrude(star, 1, {}), [[-150, Y + 22, -D + 13], [170, Y - 20, -D + 13]], M.hollow), k.many(k.box(40, 10, 1.4, {}), [-1, 1].flatMap(s => range(8, i => [s * 552, y(i) - 5, D])), M.hollow),
    wires(k, range(8, i => [[-572, y(i), D + 1], [-512, y(i), D + 3], [512, y(i), D + 3], [572, y(i), D + 1]]), 1.6, M.gut), pegs(k, [[[-540, y(7) + 32, D - 8], [-540, y(7) + 32, D + 34]]], 7, M.walnut)));
}

/** A stick with one string. Half a gourd on its back sits on the chest, and the lower end is a small carved head on a tube of brass. */
function kseDiev(k) {
  const g = 640;
  return toMeters(k.group(turned([0, 225, 0], [0, 866, 0], [[10, 0], [13, .1], [12, .9], [13, 1]], M.rosewood, 10), turned([0, 864, 0], [0, 880, 0], [[13, 0], [11, .5], [4, 1]], M.bone, 8), k.at(k.cyl(8, 8, 104, M.brass, 10), 0, 128, 0), rod(smooth([[0, 134, 0], [0, 84, 0], [0, 38, 9], [0, 9, 32], [0, 12, 60], [0, 40, 80]], 12), t => 7.5 - 3 * t, M.ebony, 6), turned([0, 34, 75], [0, 74, 92], [[4, 0], [10, .35], [6, .7], [1, 1]], M.ebony, 6),
    turned([0, g, -12], [0, g, -124], [[15, 0], [20, .1], [20, .2], [15, .24]], M.walnut, 12), turned([0, g, -36], [0, g, -122], [[16, 0], [48, .1], [74, .32], [87, .65], [90, 1], [86, 1], [68, .4], [20, .14]], GOURD, 20), k.at(k.cyl(17, 17, 9, M.leather, 10), 0, g - 4, 3), pegs(k, [[[-20, 836, 0], [84, 836, 0]]], 9, M.walnut), wires(k, [[[0, 46, 84], [0, g, 19], [0, 834, 14]]], 1.1, M.brass)));
}
/** A slim boat with a tall bow, and a curtain of red cords. After two harps of the 1800s in the Metropolitan Museum of Art. */
function saungGauk(k) {
  const hold = [[-394, 164, 152, 5], [-376, 188, 116, 32], [-332, 206, 74, 58], [-275, 213, 44, 74], [-180, 177, 18, 83], [-60, 134, 3, 84], [60, 118, 0, 84], [160, 134, 14, 77], [240, 168, 52, 60], [300, 204, 112, 36], [344, 240, 186, 11]], X = hold.map(r => r[0]), top = widthOf(hold.map(r => [r[1], r[0]])), wide = widthOf(hold.map(r => [r[3], r[0]]));
  const side = (a, b, out, hint, n) => skin(hold.map(([x, y, low, w]) => line(n, t => { const q = PI * mix(a, b, t); return [x, y - (y - low + out) * Math.sin(q) ** .8, -(w + out) * Math.cos(q)]; })), hint), deck = (a, b, hint, up) => skin(line(8, q => { const x = mix(a, b, q), w = wide(x) - 1; return line(5, t => [x, top(x) + up + 4 * (1 - (1 - 2 * t) ** 2), mix(w, -w, t)]); }), hint);
  const neck = smooth([[214, 146, 0], [262, 198, 0], [304, 268, 0], [338, 372, 0], [368, 470, 0], [366, 562, 0], [322, 636, 0], [250, 670, 0], [176, 666, 0], [118, 652, 0]], 30), at = q => { const f = q * 30, i = Math.min(29, Math.floor(f)); return neck[i].clone().lerp(neck[i + 1], f - i).toArray(); }, on = range(16, i => at(.125 + .0145 * i)), coil = k.cyl(21, 21, 9, {}, 8); coil.geometry.translate(0, -4.5, 0).rotateZ(-.36);
  const falls = on.map(([x, y], i) => { const s = i % 2 ? 1 : -1, low = 26 + (i * 53) % 100; return [[x + 6, y, s * 16], [x + 30, y - 40, s * 24], [x + 34 - i * .6, low + 34, s * (12 + i % 4 * 9)]]; });
  return toMeters(k.group(side(0, 1, 0, M.lacquer, 11), side(.005, .1, 1.2, M.gold, 2), side(.9, .995, 1.2, M.gold, 2), deck(-392, -262, M.gold, 1), deck(-262, 262, shade(M.felt, -.08), .6), k.weld(k.group([[-190, 48], [-190, -48], [150, 44], [150, -44]].map(([x, z]) => k.at(k.cyl(8, 8, 3, {}, 10), x, top(x) + 1.4, z))), M.hollow),
    rod(range(8, i => { const x = mix(-246, 170, i / 7); return [x, top(x) + 9, 0]; }), 5, M.varnish, 6), pipe(neck, t => 17 - 6 * t, M.darkVarnish, { sides: 10 }), k.extrude([[140, 668], [104, 678], [64, 690], [40, 686], [60, 664], [84, 642], [112, 636], [138, 641]], 26, M.gold), k.many(coil, on, M.felt), wires(k, on.map((p, i) => { const x = mix(150, -236, i / 15); return [[x, top(x) + 13, 0], [p[0] - 8, p[1] - 2, 0]]; }), 1.1, M.gut), wires(k, falls, 2.6, M.felt), k.many(k.cyl(8, 3, 34, {}, 6), falls.map(f => [f[2][0], f[2][1] - 32, f[2][2]]), M.felt)));
}
/** A tube of bamboo before one large palm leaf, which is folded like a shell. After a sesando of 56 x 61 x 31 cm in the Metropolitan Museum of Art. */
function sasando(k) {
  const W = widthOf([[8, 0], [60, 18], [150, 72], [235, 132], [288, 186], [305, 244], [290, 300], [225, 370], [140, 440], [60, 505], [10, 556]]), D = widthOf([[8, 0], [90, 18], [200, 66], [272, 120], [300, 170], [290, 225], [245, 305], [170, 395], [90, 480], [30, 535], [10, 556]]), n = 26;
  const leaf = skin([0, 24, 70, 126, 178, 232, 290, 360, 440, 510, 556].map(y => range(n + 1, i => { const q = PI * mix(-.53, .53, i / n), f = i % 2 ? 1 : .9; return [W(y) * f * Math.sin(q), y, 12 - (D(y) + 10) * f * Math.cos(q)]; })), M.cane, { flip: true }), R = 34, at = (q, r, y) => [Math.sin(q) * r, y, Math.cos(q) * r], strings = range(16, i => ({ q: -PI * .84 + i * PI * .112, y: 96 + i * 21 }));
  return toMeters(k.group(facets(leaf), turned([0, 14, 0], [0, 470, 0], [[R, 0], [R + 1, .5], [R, 1]], BAMBOO, 18), turned([0, 0, 0], [0, 20, 0], [[26, 0], [R + 3, .3], [R + 3, 1]], M.walnut, 16), turned([0, 468, 0], [0, 548, 0], [[R + 2, 0], [R + 3, .3], [22, .55], [14, .75], [17, .9], [9, 1]], M.walnut, 16), rod([[-16, 542, -8], [0, 556, 0], [16, 542, -8]], 5, M.cane, 5),
    k.weld(k.group(strings.map(({ q }) => k.bar(at(q, R, 482), at(q, R + 24, 486), 2.6, {}, 4))), M.steel), k.many(k.box(5, 15, 12, {}), strings.map(({ q, y }) => [...at(q, R + 5, y - 7), q]), M.rosewood), wires(k, strings.map(({ q, y }) => [at(q, R + 2, 24), at(q, R + 12, y), at(q, R + 4, 478)]), .8, M.steel)));
}
/** A boat from one log, open at the back. The frets are small sticks in wax, and they stand under the first string only. */
function sape(k) {
  const z = 62, rows = [[0, 90, 62], [24, 94, 88], [300, 104, 110], [600, 114, 120], [800, 120, 120], [910, 113, 100], [990, 88, 70], [1050, 50, 42], [1100, 27, 29], [1190, 22, 24], [1220, 31, 24], [1296, 27, 22], [1314, 18, 18]], wood = M.pear, y = i => 980 - i * 38, turn = [[1230, -1], [1248, 1], [1268, -1], [1286, 1]];
  return toMeters(k.group(hull(rows, z, wood, .55), shut(rows[0], z, wood, .55, -1), lid(rows, z, shade(wood, .16)), skin([[66, .8], [90, .92], [300, .95], [600, .95], [800, .9], [872, .66], [900, .3]].map(([h, q]) => { const [w, d] = [1, 2].map(c => widthOf(rows.map(r => [r[c], r[0]]))(h)); return line(7, t => { const a = PI * mix(.5 - .34 * q, .5 + .34 * q, t), c = Math.cos(a); return [-w * Math.sign(c) * Math.abs(c) ** .55, h, z - d * Math.sin(a) ** .55 - 1.2]; }); }), shade(wood, -.34)),
    lid([[2, 90], [24, 93], [96, 95]], z + .8, M.rosewood), k.at(k.box(196, 7, 1.6, M.rosewood), 0, 112, z), rod(smooth([[0, 1304, z - 12], [0, 1326, z - 6], [0, 1328, z + 16]], 6), t => 13 - 5 * t, wood, 6), k.many(k.weld(k.group(k.box(34, 6, 13, {}), k.at(k.box(24, 13, 6, {}), 0, -3, 0))), range(13, i => [20, y(i), z + 5]), M.ebony), k.at(k.box(78, 9, 13, M.rosewood), 0, 184, z + 6),
    pegs(k, turn.map(([h, s]) => [[s * 14, h, z - 11], [s * 118, h, z - 11]]), 11, M.walnut), wires(k, range(4, i => { const x = -27 + 18 * i, [h, s] = turn[i < 2 ? i * 2 : 7 - i * 2]; return [[x, 150, z + 3], [x, 190, z + 15], [x * .45, 1192, z + 7], [s * 9, h, z + 2]]; }), 1.5, M.steel)));
}

// The bowed ones. Each bow lies on its string.
const APACHE_BOW = bow({ touch: [0, 175, 40], along: [-1, 0, 0], out: [0, 0, 1], long: 350, share: .55, arch: 48, gap: 5, r: 4.5, wood: M.pear, hair: DARK_HAIR });
/** A light tube of agave with one string of black horsehair, and a large peg that goes through it. */
function apacheFiddle(k) {
  const side = [[25, 0], [33, 14], [35, 50], [31, 104], [26, 170], [25, 250], [26, 330], [30, 388], [28, 400]], r = widthOf(side), band = (a, b, hint) => turned([0, a, 0], [0, b, 0], [[r(a) + .7, 0], [r((a + b) / 2) + .7, .5], [r(b) + .7, 1]], hint, 16), eye = (y, h) => k.at(k.extrude([[-h * .5, 0], [0, -h], [h * .5, 0], [0, h]], 2, {}), 0, y, r(y));
  return toMeters(k.group(turned([0, 0, 0], [0, 400, 0], side.map(([q, y]) => [q, y / 400]), shade(M.boxwood, .02), 16), band(22, 34, M.black), band(34, 56, M.felt), band(56, 68, M.gold), band(68, 74, M.black), band(362, 370, M.black), band(370, 384, M.gold), band(384, 392, M.felt), k.weld(k.group(eye(128, 13), eye(222, 13), eye(270, 9)), M.hollow),
    pegs(k, [[[-44, 316, 0], [98, 316, 0]]], 11, M.pear, 8), k.at(k.box(16, 5, 9, M.maple), 0, 82, r(84)), wires(k, [[[0, 6, 28], [0, 84, r(84) + 9], [0, 316, r(316) + 2]]], 1.7, M.black), APACHE_BOW.draw(k)));
}
const GADULKA_BOW = bow({ touch: [0, 190, 72], along: [1, -.04, 0], out: [0, 0, 1], long: 560, share: .5, arch: 30, gap: 9, r: 4, wood: M.walnut });
/** Half a pear with two holes like a D, a thick bare neck, a flat head, three bowed strings and ten that ring along. */
function gadulka(k) {
  const z = 38, rows = [[13, 14, 10], [26, 40, 34], [58, 68, 60], [112, 82, 75], [168, 85, 77], [226, 78, 73], [286, 60, 62], [336, 42, 50], [384, 28, 41], [430, 23, 36], [474, 22, 30]], wood = M.varnish, d = s => k.at(k.extrude([[15, -22], [15, 22], [32, 22], [45, 14], [50, 0], [45, -14], [32, -22]].map(([x, y]) => [s * x, y]), 1.6, {}), 0, 126, z + 6.4), head = [[17, 446], [36, 476], [40, 508], [26, 588], [14, 600]], pins = range(10, i => [(i % 2 ? 1 : -1) * mix(26, 14, i / 9), 486 + i * 10.4]);
  return toMeters(k.group(hull(rows, z, wood), lid(rows.slice(0, 9), z, M.spruce, 8), lid(rows.slice(8), z, shade(wood, -.1), 5), k.extrude([...head, ...head.slice().reverse().map(([x, y]) => [-x, y])], 22, shade(wood, -.1)).translateZ(z - 6), k.at(k.cyl(8, 10, 24, M.boxwood, 10), 0, 0, z - 6), k.weld(k.group(d(1), d(-1)), M.hollow), k.extrude([[-9, 20], [9, 20], [18, 72], [-18, 72]], 4, M.steel).translateZ(z + 15),
    stands(k, [[-24, -8], [24, -11], [21, 6], [0, 9], [-21, 6]], 6, M.maple, 126, z + 18), pegs(k, [[-15, 498], [15, 510], [0, 552]].map(([x, y]) => [[x, y, z - 14], [x, y, z - 62]]), 10, M.ebony, 7), dots(k, [[-15, 498, z + 5], [15, 510, z + 5], [0, 552, z + 5]], 4.5, M.ebony, 9), dots(k, pins.map(p => [...p, z + 5]), 3, M.bone, 9, 6),
    wires(k, [[-13, 0], [0, 2], [13, 1]].map(([x, i]) => [[x * .8, 72, z + 17], [x, 126, z + 27], [[-15, 0, 15][i ? (i === 2 ? 1 : 2) : 0], [498, 552, 510][i ? (i === 2 ? 1 : 2) : 0], z + 11]]), 1.1, M.steel), wires(k, pins.map(([x, y], i) => [[mix(-15, 15, i / 9), 72, z + 15], [mix(-20, 20, i / 9), 126, z + 20], [x, y, z + 11]]), .6, M.steel), GADULKA_BOW.draw(k)));
}
const GUSLE_BOW = bow({ touch: [0, 205, 66], along: [1, -.06, 0], out: [0, 0, 1], long: 497, share: .5, arch: 92, gap: 8, r: 6, wood: M.walnut, hair: DARK_HAIR, band: [5, 1] });
/** A bowl with a skin that pins hold at the edge, a long bare neck, and a goat with great horns as the head. One flat string of horsehair runs high over the neck to one peg. */
function gusle(k) {
  const z = 46, rows = [[2, 6, 12], [10, 30, 32], [44, 74, 64], [98, 102, 84], [144, 105, 88], [204, 90, 84], [256, 58, 66], [296, 27, 46], [322, 17, 36]], wood = M.varnish, edge = widthOf(rows.map(r => [r[1], r[0]])), pin = [22, 44, 68, 94, 122, 150, 178, 206, 232, 256, 278], horn = s => rod(smooth([[s * 9, 792, 10], [s * 13, 836, -4], [s * 18, 848, -42], [s * 22, 822, -76], [s * 24, 778, -84], [s * 24, 744, -66]], 14), t => 10.5 - 7.5 * t, {}, 6);
  return toMeters(k.group(hull(rows, z, wood), lid(rows.slice(0, 8), z, M.skin, 5), lid(rows.slice(7), z, wood, 4), hull(rows.slice(0, 8).map(([y, w, d]) => [y, w + 1.2, Math.min(d, 13)]), z, M.skin, .3, 6), k.many(k.bar([0, 0, 0], [9, 0, 0], 3, {}, 5), [1, -1].flatMap(s => pin.map(y => [s * (edge(y) - 1), y, z - 9, s > 0 ? 0 : PI])), M.boxwood), dots(k, [[-34, 190, z + 4.6], [34, 190, z + 4.6], [0, 226, z + 5]], 4, M.hollow),
    rod(smooth([[0, 290, 18], [0, 480, 12], [0, 660, 6], [0, 716, -4], [0, 760, 0], [0, 782, 14]], 16), t => 17 - 3 * t, wood, 10), turned([0, 788, 4], [0, 758, 82], [[14, 0], [19, .25], [15, .55], [9, .85], [5, 1]], wood, 10), k.weld(k.group(horn(1), horn(-1)), shade(wood, -.16)), k.weld(k.group([-1, 1].map(s => k.bar([s * 12, 784, 14], [s * 34, 778, 4], 5, {}, 4))), wood), pegs(k, [[[16, 664, 4], [-84, 658, -12]]], 13, shade(wood, -.16), 8),
    stands(k, [[-34, 0], [-26, 0], [0, 17], [26, 0], [34, 0], [4, 24], [-4, 24]], 6, M.maple, 78, z + 4), wires(k, [[[0, 6, z + 3], [0, 78, z + 28], [0, 664, 27]]], 2.6, DARK_HAIR), GUSLE_BOW.draw(k)));
}
const DAX_BOW = bow({ touch: [-205, 698, 17], along: [.1, -1, 0], out: [0, 0, 1], long: 700, share: .36, arch: -8, gap: 20, r: 4.5, wood: M.varnish, band: [5, 1] });
/** A strip of hard wood in a clamp on three legs, and the rounded block that slides on it. The points of the strip at the right are free. */
function daxophone(k) {
  const y = 694, foot = [[-70, 0, 210], [290, 0, 170], [116, 0, -170]], tongue = [[84, 15], [-40, 14], [-110, 10], [-160, 11], [-198, 17], [-226, 14], [-246, 4]], dax = [[-75, 14], [-62, 5], [0, 0], [62, 5], [75, 14], [70, 33], [42, 45], [0, 50], [-42, 45], [-70, 33]], strip = k.extrude([...tongue, ...tongue.slice().reverse().map(([x, w]) => [x, -w])], 5, M.varnish); strip.geometry.rotateX(PI / 2).translate(0, y + 2.5, 0);
  const hump = widthOf(dax.slice(5).map(([x, h]) => [h, x]).reverse());
  return toMeters(k.group(k.many(k.box(56, 12, 84, {}), foot, M.walnut), k.weld(k.group([[30, 566, 10], [176, 566, 10], [106, 566, -12]].map((p, i) => k.bar(p, foot[i].map((v, j) => (j === 1 ? 10 : v)), 9, {}, 8))), M.steel), k.at(k.box(200, 104, 46, M.rosewood), 100, 560, 0), k.at(k.box(200, 30, 47, M.maple), 100, 664, 0), k.at(k.box(66, 30, 48, M.walnut), 52, y + 5, 0), k.at(k.cyl(6, 6, 34, M.steel, 8), 52, y + 34, 0), k.at(k.cyl(17, 17, 14, M.black, 10), 52, y + 58, 0), disc(k, [168, 612, 23], [0, 0, 1], 9, 4, M.steel, 10),
    strip, k.at(k.box(46, 5.8, 9, M.hollow), -196, y - .4, 0), k.at(k.extrude(dax, 40, shade(M.rosewood, -.06)), -64, y + 5, 0), k.weld(k.group([-15, 15].map(x => disc(k, [-64 + x, y + 27, 20], [0, 0, 1], 9, .8, {}, 12))), M.hollow), k.many(k.box(3, 3, 41, {}), line(9, t => { const x = mix(-64, 64, t); return [-64 + x, y + 3.4 + hump(x), 0]; }), M.steel), DAX_BOW.draw(k)));
}
const STROH_BOW = bow({ touch: [-100, 208, 46], along: [-1, .03, 0], out: [0, 0, 1], long: 740, share: .5, arch: -8, gap: 19, r: 4, wood: M.varnish, band: [4.5, 1] });
/** The bones of a violin with a trumpet on them: the bridge stands on a lever that drives a round plate, and the horn throws the sound to the front. */
function strohViolin(k) {
  const wood = M.darkVarnish, path = smooth([[66, 172, -24], [80, 222, -27], [104, 292, -14], [146, 366, 18], [206, 432, 62], [286, 484, 116]], 18), xs = [-1.5, -.5, .5, 1.5], bend = (a, b, w0, w1, z0, z1, t, hint) => { const m = k.box(1, 1, 1, hint), p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const q = p.getY(i); p.setXYZ(i, p.getX(i) * mix(w0, w1, q), mix(a, b, q), mix(z0, z1, q) + p.getZ(i) * t); } m.geometry.computeVertexNormals(); return m; }, pegY = [522, 540, 558, 576], drum = (r, w) => k.bar([-w / 2, 599, -14], [w / 2, 599, -14], r, {}, 12);
  return toMeters(k.group(k.at(k.group(bend(0, 372, 46, 40, 0, 0, 34, wood), bend(366, 504, 32, 24, 6, 6, 20, wood), bend(500, 592, 22, 15, 4, -12, 18, wood), k.weld(k.group(drum(16.5, 15), drum(10, 26)), wood), bend(230, 500, 42, 25, 31, 19, 7, M.ebony), bend(28, 122, 18, 40, 24, 32, 6, M.ebony), k.at(k.box(25, 5, 8, M.ivory), 0, 499, 20), k.at(k.box(42, 4, 26, M.maple), 0, 170, 29),
    (o => (o.scale.set(40, 30, 9), k.at(o, -34, 46, 22)))(k.ball(1, M.black, 14)), bend(166, 178, 8, 8, 24, 24, 6, M.steel), turned([66, 172, -26], [66, 172, 12], [[44, 0], [49, .15], [49, .85], [42, 1]], M.nickel, 20), disc(k, [66, 172, 12], [0, 0, 1], 33, 1, shade(M.steel, -.3), 16), k.bar([14, 172, 20], [66, 172, 20], 3, M.steel, 5), pipe(path, t => 8 + 9 * t + 58 * Math.max(0, (t - .5) / .5) ** 2.4, M.silver, { sides: 18, ends: false }), pipe([path[16], path[17]], t => 8 + 4 * t, M.hollow, { sides: 10 }),
    pegs(k, pegY.map((y, i) => { const s = i % 2 ? 1 : -1; return [[s * 7, y, 0 - (y - 500) * .17], [s * 52, y, 0 - (y - 500) * .17]]; }), 7.5, M.ebony), wires(k, xs.map((x, i) => [[x * 9, 118, 36], [x * 11, 172, 48], [x * 5.4, 501, 25], [x * 3, pegY[i], 12 - (pegY[i] - 500) * .17]]), .9, M.steel)), -100, 0, 0), STROH_BOW.draw(k)));
}
const SARANGI_BOW = bow({ touch: [0, 168, 88], along: [1, -.05, 0], out: [0, 0, 1], long: 700, share: .5, arch: 24, gap: 12, r: 7, wood: M.ebony, band: [6, 1.2] });
/** A block with a pinched box under goat skin, a broad hollow neck, and a peg box with an arch. Three thick strings go over a carpet of thin ones. */
function sarangi(k) {
  const z = 55, wood = M.varnish, side = [[62, 0], [75, 18], [75, 96], [63, 158], [61, 196], [70, 238], [64, 252], [54, 440], [52, 462], [48, 640], [26, 648], [0, 650]], w = widthOf(side), whole = [...side, ...side.slice(0, -1).reverse().map(([x, y]) => [-x, y])], box = k.extrude(whole, 110, wood), skinned = side.slice(1, 7), small = range(24, i => [-w(262 + (i >> 1) * 15.4) + 2, 262 + (i >> 1) * 15.4, i % 2 ? 26 : -12, PI]), thin = range(12, i => mix(-26, 26, i / 11));
  const wrap = d => skinned.map(([x, y]) => [x + d, y]);
  return toMeters(k.group(box, k.extrude([...wrap(1.6), ...wrap(1.6).reverse().map(([x, y]) => [-x, y])], 84, M.skin).translateZ(15.4), ...[[50, 1.6, M.ivory], [44, 2.6, M.walnut]].map(([w, up, hint]) => k.extrude([[w, 254], [w - 7, 452], [7 - w, 452], [-w, 254]], up, hint).translateZ(z)), k.extrude([[34, 458], [34, 508], [22, 524], [9, 528], [0, 544], [-9, 528], [-22, 524], [-34, 508], [-34, 458]], 2, M.hollow).translateZ(z), k.at(k.box(76, 7, 9, M.ivory), 0, 448, z + 3), k.extrude([[42, 632], [36, 652], [12, 654], [0, 664], [-12, 654], [-36, 652], [-42, 632]], 8, M.ivory).translateZ(z - 2),
    k.at(k.box(156, 15, 3, M.leather), 0, 72, z + 13.4), stands(k, [[-24, 0], [-14, 0], [-10, 9], [10, 9], [14, 0], [24, 0], [17, 27], [0, 31], [-17, 27]], 9, M.ivory, 80, z + 15), k.many(peg([0, 0, 0], [46, 0, 0], 7, 4), small, M.rosewood), pegs(k, [[1, 488], [-1, 486], [1, 536], [-1, 534]].map(([s, y]) => [[s * 30, y, 6], [s * 98, y, 6]]), 19, M.rosewood, 8), pegs(k, range(11, i => { const x = (i % 4 - 1.5) * 19, y = 572 + (i >> 2) * 23; return [[x, y, z], [x, y, z + 30]]; }), 5, M.rosewood, 5),
    wires(k, thin.map((x, i) => [[x * .8, 6, z + 14], [x, 80, z + 28], [x * 1.3, 446 - (i % 6) * 26, z + 8]]), .7, M.brass), wires(k, [-12, 0, 12].map((x, i) => [[x, 4, z + 14], [x, 80, z + 46], [x * 1.2, 450, z + 16], [x * .7, 498 + i * 18, z - 6]]), 1.9, M.gut), SARANGI_BOW.draw(k)));
}
const GOJE_BOW = bow({ touch: [0, 300, 74], along: [1, .1, 0], out: [0, 0, 1], long: 330, share: .5, arch: 118, gap: 5, r: 5, wood: M.iron, hair: DARK_HAIR, band: [6, 1.2] });
/** Half a gourd under the skin of a lizard with a round hole near its edge, on a round stick. A thong ties the one string, and there is no peg. */
function goje(k) {
  const z = 54, c = 154, R = 125, rows = line(13, t => { const a = PI * t, s = Math.sin(a); return [c - R * Math.cos(a), Math.max(.5, R * s), Math.max(.5, 108 * s ** .75)]; }), scale = new T.CircleGeometry(4.4, 4), spots = range(64, i => { const q = i * 2.39996, r = 13.6 * Math.sqrt(i + .8); return [Math.sin(q) * r, c + Math.cos(q) * r]; }).filter(([x, y]) => Math.hypot(x - 58, y - 128) > 38 && Math.abs(x) > 7).map(([x, y]) => [x, y, z + 1.2 + 3 * (1 - (Math.hypot(x, y - c) / R) ** 2)]);
  return toMeters(k.group(hull(rows, z, GOURD, .95), lid(rows, z, LIZARD, 3), hull(rows.map(([y, w, d]) => [y, w + 1.4, Math.min(d, 16)]), z, LIZARD, .3, 6), k.many(k.mesh(scale), spots, shade(M.skin, -.62)), disc(k, [58, 128, z + 2.4], [0, 0, 1], 30, 1, M.hollow, 18), rod([[0, 0, z - 8], [0, 34, z - 8]], 10, M.pear), rod([[0, 274, z - 8], [0, 660, z - 14]], 12, M.pear, 10),
    k.weld(k.group([[-15, 186], [15, 186], [0, 214]].map(([x, y]) => k.bar([x, y, z + 3], [0, 196, z + 24], 3, {}, 5))), M.boxwood), wires(k, [[[0, 6, z + 4], [0, 196, z + 25], [0, 606, z + 2]]], 2.6, M.black), k.at(k.cyl(16, 16, 22, M.leather, 10), 0, 594, z - 13), k.at(k.cyl(13, 13, 14, M.leather, 10), 0, 14, z - 8), k.weld(k.group([[-26, 0], [-10, 14], [14, 10], [28, -4]].map(([x, d], i) => rod([[0, 606, z - 13], [x, 596, z - 4 + d], [x * 1.25, 530 - i % 2 * 24, z - 4 + d * .8]], t => 4.5 - 1.5 * t, {}, 4))), M.leather), GOJE_BOW.draw(k)));
}
const KAMAN_BOW = bow({ touch: [0, 432, 66], along: [1, 0, 0], out: [0, 0, 1], long: 640, share: .52, arch: 6, gap: 14, r: 4, wood: M.walnut, band: [5, 1.2] });
/** A round bowl with a skin in its front, on a long spike. The neck gets thicker toward the top and ends in a turned knob. After one of about 1880 in the Metropolitan Museum of Art. */
function kamancheh(k) {
  const c = 340, R = 76.5, z = 26, ribs = [...range(9, i => { const a = PI * (1 - i / 11); return [R * Math.sin(a), Math.cos(a) * 70 + 70]; }), [54, 122]], full = ribs.at(-1)[1], hard = M.walnut;
  return toMeters(k.group(turned([0, 0, z], [0, 270, z], [[3, 0], [5, .02], [5, .4], [8, .44], [5, .48], [5, .84], [10, .9], [10, 1]], M.steel, 8), turned([0, c, z - 100], [0, c, z - 100 + full], ribs.map(([r, h]) => [Math.max(1, r), h / full]), hard, 20), disc(k, [0, c, z + 22], [0, 0, 1], 55, 3, M.boxwood, 22), disc(k, [0, c, z + 25], [0, 0, 1], 49, 1, M.skin, 22),
    turned([0, 408, z], [0, 742, z], [[12, 0], [10.5, .08], [12, .4], [17, .92], [19, 1]], M.ebony, 12), k.at(k.box(38, 112, 32, hard), 0, 740, z - 2), k.at(k.box(17, 96, 1.6, M.hollow), 0, 748, z + 14.4), k.at(k.box(34, 5, 8, M.ivory), 0, 738, z + 18), turned([0, 850, z - 2], [0, 1029, z - 2], [[22, 0], [23, .06], [12, .16], [14, .24], [27, .42], [28, .52], [17, .7], [10, .78], [15, .86], [11, .95], [3, 1]], hard, 14), pegs(k, [[1, 768], [-1, 780], [1, 812], [-1, 824]].map(([s, y]) => [[s * 14, y, z - 2], [s * 76, y, z - 2]]), 13, hard, 8),
    stands(k, [[-26, 0], [-18, 0], [-9, 9], [9, 9], [18, 0], [26, 0], [15, 18], [-15, 18]], 5, M.boxwood, 356, z + 26), wires(k, range(4, i => { const x = i - 1.5; return [[x * 4, 262, z + 12], [x * 5, 284, z + 27], [x * 8.5, 356, z + 45], [x * 6.5, 741, z + 27], [x * 4, [768, 780, 812, 824][i], z + 6]]; }), .9, M.steel), KAMAN_BOW.draw(k)));
}
const PONTOS_BOW = bow({ touch: [0, 190, 40], along: [1, -.05, 0], out: [0, 0, 1], long: 500, share: .5, arch: 14, gap: 11, r: 4, wood: M.rosewood, band: [5, 1] });
/** A narrow boat with round shoulders, two long slots beside the strings, and a head like a flat drop with three pegs in front. */
function karadenizKemence(k) {
  const z = 18, rows = [[0, 20, 20], [7, 36, 28], [22, 43.5, 34], [56, 45, 37], [200, 39.5, 36], [340, 32.5, 34], [372, 29, 32], [390, 21, 28], [400, 13, 22], [440, 11, 17], [484, 12, 16]], wood = shade(M.varnish, -.06), drop = [[11, 480], [25, 498], [27, 516], [20, 540], [10, 555], [0, 560]], rise = 6, on = (x, y) => z + rise * (1 - (x / widthOf(rows.map(r => [r[1], r[0]]))(y)) ** 2), slot = s => skin([104, 120, 160, 200, 216].map((y, i) => [-1, 1].map(q => { const x = s * 21 + q * [.6, 2.2, 2.4, 2.2, .6][i]; return [x, y, on(x, y) + .6]; })), {}, { flip: true });
  return toMeters(k.group(hull(rows, z, wood, .4), shut(rows[0], z, wood, .4, -1), lid(rows.slice(0, 9), z, M.spruce, rise), lid(rows.slice(8), z, wood, 3), k.extrude([...drop, ...drop.slice(0, -1).reverse().map(([x, y]) => [-x, y])], 15, shade(wood, -.12)).translateZ(z - 5), k.extrude([[-6, 146], [6, 146], [9.5, 484], [-9.5, 484]], 5, M.ebony).translateZ(z + rise + 5), k.weld(k.group(slot(1), slot(-1)), M.hollow), dots(k, [[-32, 118], [32, 118], [-29, 244], [29, 244], [-26, 330], [26, 330]].map(([x, y]) => [x, y, on(x, y) + .2]), 2.4, M.hollow, .8, 6),
    stands(k, [[-15, 0], [15, 0], [12, 14], [-12, 14]], 4, M.maple, 138, on(0, 138)), k.extrude([[-5, 26], [5, 26], [11, 74], [-11, 74]], 4, M.ebony).translateZ(z + 11), pegs(k, [[-13, 504], [13, 510], [0, 536]].map(([x, y]) => [[x, y, z], [x, y, z + 40]]), 7.5, M.ebony, 6), wires(k, [-1, 0, 1].map(i => [[i * 7, 73, z + 14], [i * 9, 138, z + 21], [i * 5.5, 486, z + 12], [i * 13, 523 + (i ? -14 : 12) + i * 3, z + 7]]), 1, M.steel), PONTOS_BOW.draw(k)));
}
const QOBYZ_BOW = bow({ touch: [0, 214, 88], along: [1, -.05, 0], out: [0, 0, 1], long: 560, share: .5, arch: 72, gap: 8, r: 6, wood: M.walnut, band: [8, 1.6] });
/** One block of wood: a skin over the narrow lower half, an open bowl like a heart above it, and a neck that bends forward to a flat head. Two ropes of black hair stand far off the neck. */
function qylQobyz(k) {
  const z = 58, rows = [[0, 18, 26], [16, 29, 40], [70, 34, 54], [130, 41, 70], [196, 50, 92], [222, 66, 112], [252, 86, 128], [292, 91, 132], [330, 88, 126], [362, 70, 106], [380, 44, 78], [392, 20, 48]], wood = M.walnut, light = shade(M.pear, .06), bowl = rows.slice(4), rim = s => rod(smooth([[s * 50, 200, z], [s * 68, 222, z], [s * 87, 252, z], [s * 91, 292, z], [s * 86, 334, z], [s * 64, 366, z], [s * 36, 372, z], [s * 8, 346, z]], 16), 5, {}, 5), blade = [[17, 556], [31, 590], [34, 634], [18, 654], [0, 660]];
  return toMeters(k.group(hull(rows, z, wood), hull(bowl.map(([y, w, d]) => [y, w * .9, d * .9]), z + .5, shade(wood, -.2), 1, 12, true), k.weld(k.group(rim(1), rim(-1)), light), lid(rows.slice(0, 5), z, M.skin, 5), hull(rows.slice(0, 5).map(([y, w, d]) => [y, w + 1.2, 14]), z, M.skin, .3, 6), dots(k, [1, -1].flatMap(s => range(8, i => { const y = 14 + i * 25; return [s * (widthOf(rows.map(r => [r[1], r[0]]))(y) + .6), y, z - 7, s * PI / 2]; })), 2.4, M.iron, 1.6, 5),
    pipe(smooth([[0, 236, z - 46], [0, 300, z - 34], [0, 372, z - 18], [0, 440, z - 32], [0, 510, z - 30], [0, 562, z - 14], [0, 600, z + 2]], 20), t => 11 + 7 * Math.min(1, t * 1.7), wood, { sides: 10 }), k.at(k.turn(k.extrude([...blade, ...blade.slice(0, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x, y - 556]), 18, wood), .16, 0, 0), 0, 556, z - 8), pegs(k, [[[26, 604, z], [106, 604, z]], [[-26, 622, z + 4], [-106, 622, z + 4]]], 15, light, 8),
    stands(k, [[-26, 0], [-19, 0], [-8, 12], [8, 12], [19, 0], [26, 0], [12, 26], [-12, 26]], 7, M.boxwood, 112, z + 4), wires(k, [-1, 1].map(s => [[s * 3, 4, z + 6], [s * 9, 112, z + 30], [s * 10, 590, z + 18], [s * 12, s > 0 ? 604 : 622, z + 14]]), 2.8, M.black), QOBYZ_BOW.draw(k)));
}
const MORIN_BOW = bow({ touch: [0, 262, 74], along: [1, -.04, 0], out: [0, 0, 1], long: 813, share: .5, arch: 10, gap: 15, r: 5, wood: M.varnish, band: [6, 1.4] });
/** A box like a trapezoid with two holes, a long round neck, two pegs like ears, and the head of a horse. Its two strings are flat bundles of hair. */
function morinKhuur(k) {
  const z = 40, H = 306, wood = M.varnish, trap = d => [[-125 + d, d], [125 - d, d], [100 - d, H - d], [-100 + d, H - d]], hole = s => smooth([[s * 45, 218, 0], [s * 54, 226, 0], [s * 58, 212, 0], [s * 60, 176, 0], [s * 64, 138, 0], [s * 72, 128, 0], [s * 78, 138, 0]], 14).map(p => [p.x, p.y, z + 1.6]), neck = smooth([[0, 884, 0], [0, 950, -10], [0, 1024, -22], [0, 1086, -16], [0, 1122, 8]], 12);
  return toMeters(k.group(k.extrude(trap(0), 2 * z, wood), k.extrude(trap(10), 1.4, shade(M.varnish, .22)).translateZ(z + .7), k.weld(k.group([-1, 1].map(s => pipe(hole(s), t => 1.2 + 2.6 * Math.sin(PI * t), {}, { sides: 5 }))), M.hollow), turned([0, 300, 0], [0, 896, 0], [[16, 0], [14, .1], [14, .85], [17, 1]], M.darkVarnish, 10), pipe(neck, t => 19 - 3 * t, M.darkVarnish, { sides: 10 }),
    turned([0, 1130, -4], [0, 1062, 78], [[17, 0], [20, .2], [15, .5], [10.5, .75], [12, .9], [8, 1]], M.darkVarnish, 10), k.weld(k.group([-1, 1].map(s => turned([s * 9, 1122, 2], [s * 13, 1152, 4], [[6, 0], [5, .5], [.8, 1]], {}, 6))), M.darkVarnish), k.many(k.box(7, 26, 20, {}), range(7, i => { const p = neck[4 + i]; return [0, p.y - 12, p.z - 21 + i * .8]; }), M.black), pegs(k, [[[14, 906, -4], [128, 902, -4]], [[-14, 906, -4], [-128, 902, -4]]], 14, M.rosewood, 8),
    stands(k, [[-44, 0], [-34, 0], [-22, 13], [22, 13], [34, 0], [44, 0], [26, 27], [-26, 27]], 7, M.maple, 204, z + 1), k.at(k.box(30, 6, 17, M.maple), 0, 826, 20), k.extrude([[-8, 4], [8, 4], [14, 92], [0, 104], [-14, 92]], 5, M.rosewood).translateZ(z + 8), wires(k, [-1, 1].map(s => [[s * 7, 90, z + 10], [s * 17, 204, z + 30], [s * 9, 828, 31], [s * 12, 900, 15]]), 2.8, M.hair), MORIN_BOW.draw(k)));
}
const ERHU_BOW = bow({ touch: [0, 116, 48], along: [1, 0, 0], out: [0, .1, 1], long: 810, share: .52, arch: 20, gap: 14, r: 4, wood: M.boxwood, band: [4, 1.4] });
/** A round stick on a small box with eight sides, python skin on its front, and two pegs that point to the back. The hair of the bow runs between the two strings. */
function erhu(k) {
  const z = 46, c = 62, box = facets(turned([0, c, -86], [0, c, z], [[45, 0], [41, .3], [41, .62], [47, .9], [47, 1]], M.rosewood, 8)), net = new T.CircleGeometry(5.2, 4), scales = range(9, i => i - 4).flatMap(i => range(5, j => [(i + (j % 2) / 2) * 9.6, c + (j - 2) * 16.6])).filter(([x, y]) => Math.hypot(x, y - c) < 36).map(([x, y]) => [x, y, z + 1.2]);
  return toMeters(k.group(k.at(k.box(56, 15, 104, M.rosewood), 0, 0, -16), box, disc(k, [0, c, z], [0, 0, 1], 42, 1, LIZARD, 8), k.many(k.mesh(net), scales, shade(M.skin, -.74)), disc(k, [0, c, -86], [0, 0, -1], 34, 1, M.hollow, 8), bars(k, [-20, 0, 20].flatMap(d => [[[d, c - 30, -88], [d, c + 30, -88]], [[-30, c + d, -88], [30, c + d, -88]]]), 2, M.rosewood, 4),
    rod(smooth([[0, 100, 4], [0, 500, 4], [0, 762, 4], [0, 792, 2], [0, 806, -14]], 14), t => 8.6 - .6 * t, M.rosewood, 10), pegs(k, [726, 664].map(y => [[0, y, 16], [0, y, -118]]), 12, M.rosewood, 8), k.at(k.cyl(10.5, 10.5, 7, M.hair, 8), 0, 562, 4), wires(k, [[[0, 565, 12], [0, 565, 25]]], 1.6, M.hair), k.at(k.box(14, 6, 9, M.boxwood), 0, c + 2, z + 5),
    wires(k, [[-3.5, 726, 45], [3.5, 664, 53]].map(([x, y, q]) => [[x, 14, z - 6], [x, c + 5, z + 10], [x * .8, 565, 26], [x, y, 13]]), 1, M.steel), ERHU_BOW.draw(k)));
}
const IMZAD_BOW = bow({ touch: [0, 206, 82], along: [-1, 0, 0], out: [0, 0, 1], long: 245, share: .5, arch: 96, gap: 5, r: 5, wood: M.varnish, hair: DARK_HAIR, band: [5, 1.2] });
/** Half a wide gourd under goat skin with two holes near the neck, a thin stick through it, and one flat string that two small sticks lift. */
function imzad(k) {
  const z = 62, c = 176, R = 150, rows = line(15, t => { const a = PI * t, s = Math.sin(a); return [c - R * Math.cos(a), Math.max(.5, R * s), Math.max(.5, 134 * s ** .7)]; }), edge = range(24, i => i / 24 * 2 * PI), at = (a, r, h) => [Math.sin(a) * r, c + Math.cos(a) * r, h];
  return toMeters(k.group(hull(rows, z, GOURD, .95), lid(rows, z, M.skin, 4), hull(rows.map(([y, w, d]) => [y, w + 1.4, Math.min(d, 24)]), z, M.skin, .3, 6), wires(k, edge.map(a => [at(a, 147, z - 26), at(a + .13, 118, z - 92), at(a + .26, 147, z - 26)]), 1.6, M.leather), dots(k, [[-34, 254, z + 3.4], [34, 254, z + 3.4]], 15, M.hollow, 1, 14), rod([[0, 0, z - 4], [0, 32, z - 4]], 9, M.pear), rod([[0, 318, z - 4], [0, 660, z - 8]], t => 10 - 2 * t, M.pear, 8),
    k.weld(k.group([-1, 1].map(s => k.bar([s * 46, 112, z + 4], [s * -5, 154, z + 24], 3, {}, 5))), M.bone), wires(k, [[[0, 10, z + 6], [0, 152, z + 27], [0, 608, z + 4]]], 2.6, M.black), k.at(k.cyl(13, 13, 24, M.leather, 8), 0, 594, z - 7), k.at(k.cyl(13, 13, 12, M.leather, 8), 0, 6, z - 4), k.weld(k.group([[-20, 6], [6, 16], [24, 2]].map(([x, d]) => rod([[0, 650, z - 8], [x, 640, z - 2 + d], [x * 1.5, 560, z + d]], t => 3.6 - 1.6 * t, {}, 4))), M.felt), IMZAD_BOW.draw(k)));
}
const ENDINGIDI_BOW = bow({ touch: [0, 158, 66], along: [1, 0, 0], out: [0, 0, 1], long: 300, share: .5, arch: 104, gap: 4, r: 5, wood: M.pear, hair: M.cane, band: [5, 1.2] });
/** A cup of wood on its own long stick: skin in front, open at the back. One string goes from a long peg over a small bridge, and a tuft of goat hair crowns the top. */
function endingidi(k) {
  const z = 48, c = 75, top = z - 18, mop = [[2, 742], [22, 738], [38, 720], [46, 694], [50, 668]].map(([r, y], i) => range(16, j => { const a = j / 8 * PI, q = r * (j % 2 ? 1 : .76); return [Math.sin(a) * q, y - i * (j * 5 % 3) * 2.5, top + Math.cos(a) * q]; })), strands = range(7, i => { const a = i * .9, on = (r, y) => [Math.sin(a) * r, y, top + Math.cos(a) * r]; return [on(4, 742), on(34, 730), on(49, 696), on(55, 650 - i % 3 * 10)]; });
  return toMeters(k.group(turned([0, c, -102], [0, c, z], [[41, 0], [43, .1], [48, .85], [50, 1]], M.walnut, 18), disc(k, [0, c, -102], [0, 0, -1], 36, 1, M.hollow, 18), turned([0, c, z - 16], [0, c, z + 1.4], [[51, 0], [51.6, .8], [50, 1]], M.skin, 18), k.many(k.bar([0, 0, 0], [6, 0, 0], 2.4, {}, 5), [-1, 1].flatMap(s => [-32, -16, 0, 16, 32].map(d => [s * Math.sqrt(2600 - d * d), c + d, z - 10, s > 0 ? 0 : PI])), M.pear), k.at((o => (o.scale.set(9, 15, 15), o))(k.ball(1, M.rosewood, 8)), -49, c + 6, -18),
    rod([[0, 0, z - 18], [0, 700, z - 18]], 9, M.pear, 8), pegs(k, [[[0, 636, z + 58], [0, 636, z - 62]]], 9, M.pear, 7), k.at(k.cyl(5, 5, 14, M.boxwood, 6), 0, c - 7, z + 6), wires(k, [[[0, 6, z - 8], [0, c, z + 13], [0, 636, z + 44]]], 1.2, M.gut), skin(mop, M.hair, { around: true }), k.weld(k.group(strands.map(p => rod(p, t => 4.5 - 3 * t, {}, 4))), M.varnish), ENDINGIDI_BOW.draw(k)));
}
/** A bent stick with one wire, and a thin stick that rubs the wire. The mouth of the player is the only body that sounds. */
const RUB = [[-372, 236, 9], [158, 196, 9]];
function umrhubhe(k) {
  const x = y => 54 * Math.sin(PI * y / 660) - 34, string = [x(94), x(564)].map((v, i) => [v - 9, i ? 564 : 94, 0]), coil = y => k.at(k.cyl(9.6, 9.6, 17, {}, 10), x(y), y - 8, 0);
  return toMeters(k.group(rod(range(15, i => { const y = i / 14 * 660; return [x(y), y, 0]; }), t => 6.5 + 1.5 * Math.sin(PI * t), M.boxwood, 8), k.weld(k.group(coil(94), coil(564)), M.brass), wires(k, [string], 1, M.brass), k.weld(k.group([26, 40, 620, 634].map(y => k.at(k.cyl(7.7, 7.7, 3, {}, 8), x(y), y, 0))), M.walnut), inHand(rod(RUB, 2.6, M.pear, 5))));
}

// The electric ones.
/** A plank that is all fingerboard, for two hands that tap. Two groups of five strings, a black pickup, and ten tuners at a slim head. */
function chapmanStick(k) {
  const z = 15, foot = 62, S = 914, nut = foot + S, xs = range(10, i => (i < 5 ? -6.5 - 8 * i : 6.5 + 8 * (i - 5))), wood = M.varnish, tip = [[43, nut], [38, nut + 16], [21, 1108], [9, 1138], [0, 1140]], tuner = range(5, i => 1000 + i * 25), edge = widthOf(tip), at = n => foot + S * 2 ** (-n / 12), post = i => { const j = i % 5, s = i < 5 ? -1 : 1; return [s * (edge(tuner[4 - j]) - 9), tuner[4 - j]]; };
  return toMeters(k.group(k.box(92, nut, 2 * z, wood), k.extrude([...tip, ...tip.slice(0, -1).reverse().map(([x, y]) => [-x, y])], 20, shade(wood, -.14)).translateZ(-4), k.at(k.box(94, 24, 12, M.black), 0, nut - 14, z + 3), k.many(k.box(92, 2.4, 2, {}), range(25, i => [0, at(i + 1), z + 1]), M.steel), dots(k, [2, 7, 12, 17, 22].map(n => [0, (at(n) + at(n - 1)) / 2, z]), 5, M.pearl, .8, 8), k.extrude([[-58, 150], [-50, 138], [22, 118], [58, 128], [58, 214], [50, 226], [-22, 246], [-58, 236]], 16, M.black).translateZ(z + 1),
    k.weld(k.group([144, 168, 192].map(y => k.bar([56, y, z + 9], [70, y, z + 9], 6, {}, 8))), M.steel), k.at(k.box(88, 52, 11, M.black), 0, 12, z + 4), k.many(k.box(6.4, 30, 6, {}), xs.map(x => [x, 28, z + 11]), M.steel), wires(k, xs.map((x, i) => [[x, foot, z + 14], [x, nut - 4, z + 9], [...post(i), 12]]), .9, M.steel), k.many(k.bar([0, 0, 0], [0, 0, 13], 3.4, {}, 6), range(10, i => [...post(i), 5]), M.steel),
    k.many(k.weld(k.group(k.bar([0, 0, 0], [17, 0, 0], 2.4, {}, 5), k.at(k.box(13, 15, 6, {}), 21, -7.5, 0))), range(10, i => { const s = i < 5 ? -1 : 1; return [s * (edge(tuner[i % 5]) - 2), tuner[i % 5], -4, s > 0 ? 0 : PI]; }), M.steel), rod(smooth([[0, 236, -z], [0, 262, -z - 26], [0, 330, -z - 28]], 8), 4, M.steel, 6)));
}
/** A tongue of 100 mm that rises to its free end at the lower side, where it is broad. */
const tongue = k => { const m = k.box(8, 100, 1.8, {}), p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const t = 1 - p.getY(i) / 100; p.setX(i, p.getX(i) * (.7 + .45 * t)); p.setZ(i, p.getZ(i) + 15 * t * t); } m.geometry.computeVertexNormals(); return m.geometry; };
/** A box with iron tongues for the thumbs. The free ends point to the player, and a block with a magnet and copper wire at the far end takes the sound. */
function electricLikembe(k) {
  const z = 23, H = 216, wood = M.pear, n = 13, xs = range(n, i => (i - 6) * 10.2), low = i => 34 + Math.abs(i - 6) * 9 + (i % 2) * 12;
  return toMeters(k.group(k.extrude([[-66, 0], [66, 0], [78, H - 14], [-78, H - 14]], 2 * z, wood), k.at(k.box(150, 7, 9, M.walnut), 0, 164, z + 4), k.at(k.box(150, 7, 7, M.walnut), 0, 128, z + 3), rod([[-74, 147, z + 8], [74, 147, z + 8]], 3.4, M.steel, 6), bars(k, [-68, -34, 0, 34, 68].map(x => [[x - 5, 140, z], [x - 5, 154, z + 11]]), 1.6, M.copper, 4), k.many(k.mesh(tongue(k)), xs.map((x, i) => [x, low(i), z + 7, 0, 1, (178 - low(i)) / 100, 1]), M.steel),
    k.at(k.box(108, 26, 22, M.boxwood), 0, 190, z + 6), k.at(k.box(46, 18, 9, M.black), -18, 194, z + 20), k.at(k.turn(k.weld(k.group(range(5, i => k.at(k.ring(9, 1.8, {}, 10), 0, i * 4, 0))), M.copper), 0, 0, PI / 2), 40, 204, z + 22), k.at(k.box(14, 28, 24, shade(M.paint, .2)), -44, 189, z + 6.6), k.tube([[52, 200, 14], [60, 222, 8], [84, 226, 0], [104, 196, -6], [106, 120, -8], [112, 40, -8]], 3.4, M.black, 18, 6), turned([112, 44, -8], [113, 4, -8], [[7, 0], [7, .6], [3, .62], [3, .95], [1, 1]], M.nickel, 8)));
}
/** An eighth note with a round head and a small face. The black strip on the stem is one long switch, and the mouth opens when a hand squeezes the head. */
function otamatone(k) {
  const R = 33.5, body = [[1, 0], [15, .03], [25, .1], [31.5, .22], [R, .38], [31.5, .55], [25, .71], [15.5, .84], [10, .91], [9, 1]], top = 84, white = M.white, on = (x, y) => Math.sqrt(Math.max(0, widthOf(body.map(([r, t]) => [r, t * top]))(y) ** 2 - x * x));
  const tail = [[[-8, 236], [-8, 262], [-3, 270], [14, 267], [36, 262], [56, 248], [72, 240], [84, 242], [96, 252]], [[94, 240], [84, 229], [70, 225], [56, 230], [40, 243], [24, 250], [8, 249], [8, 236]]].flatMap(side => smooth(side.map(p => [...p, 0]), 12).map(p => [p.x, p.y])), eye = x => disc(k, [x, 40, on(x, 40) - 1.4], [x / R, 0, on(x, 40) / R], 3, 2, {}, 10);
  return toMeters(k.group(turned([0, 0, 0], [0, top, 0], body, white, 20), k.at(k.box(16, 164, 13, white), 0, 76, 0), k.extrude(tail, 13.6, white), k.at(k.box(8.4, 140, 1.4, M.black), 0, 92, 6.6), k.weld(k.group(eye(-17), eye(17)), M.black), k.tube(range(9, i => { const x = mix(-22, 22, i / 8), y = 31 + (x / 22) ** 2 * 2; return [x, y, on(x, y) + .2]; }), 1.1, M.black, 12, 4)));
}

export default {
  geomungo: { make: geomungo, hold: held('floor', { up: [.11, .98, .2], looks: [0, -.2, .98], here: [660, 0, 92], there: [1, .004, .45], hands: [[-588, 172, -54], [40, 120, -15]], elbows: [[-1, -.2, -.1], [1, -.3, .1]] }) },
  gayageum: { make: gayageum, hold: held('floor', { up: [.11, .98, .12], looks: [0, -.12, .98], here: [640, 0, 88], there: [1, .004, .46], hands: [[-600, 104, -10], [-60, 92, -50]], elbows: [[-1, -.2, -.1], [1, -.3, .1]] }) },
  ajaeng: { make: ajaeng, hold: held('floor', { up: [0, 1, 0], looks: [0, 0, 1], there: [.28, 0, .47], hands: [AJAENG.room(mixed(AJAENG.stick, .1)), AJAENG.room([-60, 82, -30])], elbows: [[-1, -.2, -.1], [1, -.3, .1]] }) },
  'dan-bau': { make: danBau, hold: held('sit', { up: [0, 1, 0], looks: [0, 0, 1], there: [-.18, 0, .33], hands: [[-200, 722, -22], [500, 890, -10]], elbows: [[-1, -.3, -.1], [1, -.4, .1]] }) },
  guembri: { make: guembri, hold: held('stand', { up: [.93, .36, .02], looks: [0, -.05, 1], here: [0, 240, -60], there: [-.13, .985, .14], hands: [[-6, 150, 95], [16, 780, 40]], elbows: [[-1, .2, .2], [1, -.8, .1]] }) },
  begena: { make: begena, hold: held('sit', { up: [0, 1, 0], looks: [.12, 0, 1], there: [.35, .46, .1], hands: [[-162, 560, 74], [10, 700, 60]], elbows: [[-1, -.5, .3], [1, -.3, -.6]] }) },
  nyatiti: { make: nyatiti, hold: held('floor', { up: [0, 1, 0], looks: [-.82, 0, .58], there: [.08, 0, .47], hands: [[-20, 400, 150], [30, 400, 60]], elbows: [[-1, -.4, 0], [1, -.4, 0]] }) },
  valiha: { make: valiha, hold: held('sit', { up: [.24, 1, .03], looks: [0, 0, 1], there: [-.07, .42, .25], hands: [[-46, 540, 10], [46, 600, 10]], elbows: [[-1, -.5, .2], [1, -.5, .2]] }) },
  inanga: { make: inanga, hold: held('sit', { up: [0, 1, -.12], looks: [0, .12, 1], here: [0, 0, -30], there: [.17, .57, .165], hands: [[-420, 90, 40], [-90, 190, 40]], elbows: [[-1, .2, .1], [1, .5, .3]] }) },
  'kse-diev': { make: kseDiev, hold: held('floor', { up: [.8, .6, 0], looks: [0, 0, 1], here: [0, 640, -122], there: [0, .46, .132], hands: [[0, 440, 26], [6, 726, 12]], elbows: [[-1, -.4, .1], [1, -.6, .1]] }) },
  'saung-gauk': { make: saungGauk, hold: held('floor', { up: [0, 1, 0], looks: [-.05, 0, 1], there: [.05, .17, .25], hands: [[0, 245, 16], [222, 290, -26]], elbows: [[-1, -.2, .3], [1, -.3, -.2]] }) },
  sasando: { make: sasando, hold: held('sit', { up: [0, 1, .04], looks: [.42, 0, -1], there: [0, .5, .24], hands: [[50, 330, 14], [-50, 290, 14]], elbows: [[-1, -.5, .1], [1, -.5, .1]] }) },
  sape: { make: sape, hold: held('sit', { up: [.95, .3, .04], looks: [0, .15, 1], here: [0, 470, -58], there: [-.08, .64, .155], hands: [[0, 330, 86], [66, 985, 50]], elbows: [[-1, .3, .2], [.6, -1, -.1]] }) },
  'apache-fiddle': { make: apacheFiddle, hold: held('sit', { up: [.5, -.16, 1], looks: [0, 1, .1], there: [.03, .93, .135], hands: [APACHE_BOW.hand, [-4, 340, -24]], elbows: [[-1, -.5, 0], [1, -.6, 0]] }) },
  gadulka: { make: gadulka, hold: held('stand', { up: [.12, 1, -.05], looks: [0, .05, 1], here: [0, 0, -40], there: [.05, .86, .15], hands: [GADULKA_BOW.hand, [24, 446, 40]], elbows: [[-1, -.5, 0], [1, -.6, .1]] }) },
  gusle: { make: gusle, hold: held('sit', { up: [.28, 1, -.06], looks: [0, .06, 1], here: [0, 60, -44], there: [0, .59, .165], hands: [GUSLE_BOW.hand, [16, 540, 16]], elbows: [[-1, -.5, 0], [1, -.6, .1]] }) },
  daxophone: { make: daxophone, hold: held('sit', { up: [0, 1, 0], looks: [0, 0, 1], there: [.06, 0, .42], hands: [DAX_BOW.hand, [-64, 752, -6]], elbows: [[-1, .1, 0], [1, -.4, 0]] }) },
  'stroh-violin': { make: strohViolin, hold: held('stand', { up: [.76, .06, .64], looks: [-.1, 1, 0], here: [-100, 0, 20], there: [.045, 1.47, .07], hands: [STROH_BOW.hand, [-94, 470, -14]], elbows: [[-1, -.7, .1], [.1, -1, .1]] }) },
  sarangi: { make: sarangi, hold: held('floor', { up: [.2, 1, -.1], looks: [0, .1, 1], here: [0, 0, -55], there: [.06, .2, .155], hands: [SARANGI_BOW.hand, [16, 404, 78]], elbows: [[-1, -.4, 0], [1, -.3, .1]] }) },
  goje: { make: goje, hold: held('sit', { up: [.62, 1, .06], looks: [0, -.04, 1], here: [0, 70, -50], there: [-.06, .62, .165], hands: [GOJE_BOW.hand, [14, 560, 40]], elbows: [[-1, -.3, 0], [1, -.6, .1]] }) },
  kamancheh: { make: kamancheh, hold: held('sit', { up: [.05, 1, -.02], looks: [0, 0, 1], there: [.16, .46, .24], hands: [KAMAN_BOW.hand, [10, 640, 6]], elbows: [[-1, -.5, 0], [1, -.6, .1]] }) },
  'karadeniz-kemence': { make: karadenizKemence, hold: held('stand', { up: [.1, 1, .06], looks: [0, -.06, 1], there: [.03, .98, .18], hands: [PONTOS_BOW.hand, [8, 440, -2]], elbows: [[-1, -.5, 0], [1, -.7, .1]] }) },
  'qyl-qobyz': { make: qylQobyz, hold: held('sit', { up: [.2, 1, -.1], looks: [0, .1, 1], here: [0, 60, -10], there: [.02, .55, .23], hands: [QOBYZ_BOW.hand, [22, 500, 60]], elbows: [[-1, -.5, 0], [1, -.6, .1]] }) },
  'morin-khuur': { make: morinKhuur, hold: held('sit', { up: [.34, 1, -.03], looks: [0, .03, 1], here: [0, 0, -40], there: [0, .5, .17], hands: [MORIN_BOW.hand, [16, 720, 22]], elbows: [[-1, -.5, 0], [1, -.5, .1]] }) },
  erhu: { make: erhu, hold: held('sit', { up: [.02, 1, 0], looks: [0, 0, 1], there: [.16, .53, .25], hands: [ERHU_BOW.hand, [6, 480, 12]], elbows: [[-1, -.5, 0], [1, -.6, .1]] }) },
  imzad: { make: imzad, hold: held('floor', { up: [.5, .18, .85], looks: [0, 1, -.15], here: [0, 176, -70], there: [-.02, .22, .3], hands: [IMZAD_BOW.hand, [-4, 540, 48]], elbows: [[-1, -.2, 0], [1, -.6, .1]] }) },
  endingidi: { make: endingidi, hold: held('sit', { up: [.28, .5, .8], looks: [-1, .1, .3], here: [0, 75, 0], there: [.16, .76, .2], hands: [ENDINGIDI_BOW.hand, [0, 440, 22]], elbows: [[-1, -.3, .1], [1, -.8, .1]] }) },
  umrhubhe: { make: umrhubhe, hold: held('stand', { up: [-.02, 1, -.26], looks: [0, .26, 1], here: [-26, 612, 0], there: [0, 1.555, .131], hands: [mixed(RUB, .05), [-22, 46, 2]], elbows: [[-1, -.5, 0], [1, -.6, .1]] }) },
  'chapman-stick': { make: chapmanStick, hold: held('stand', { up: [.62, 1, -.02], looks: [0, .04, 1], here: [0, 250, -42], there: [-.13, .93, .15], hands: [[-22, 520, 40], [24, 800, 38]], elbows: [[-1, -.5, .2], [1, -.6, .2]] }) },
  'electric-likembe': { make: electricLikembe, hold: held('stand', { up: [0, .45, 1], looks: [0, 1, -.45], there: [0, 1.06, .21], hands: [[74, 62, 8], [-74, 62, 8]], elbows: [[-1, -.5, 0], [1, -.5, 0]] }) },
  otamatone: { make: otamatone, hold: held('stand', { up: [.12, 1, .04], looks: [0, -.04, 1], here: [0, 33, 0], there: [-.03, 1.13, .3], hands: [[-36, 28, -10], [14, 170, 2]], elbows: [[-1, -.6, 0], [1, -.6, 0]] }) },
};
