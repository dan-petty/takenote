// Small models of the plucked instruments, for the stage, the field and the range. Units are meters, the measures in the tables are millimeters.
// Each stands upright on y = 0 and shows its front to +z: the neck points up and the bass strings are at -x. A harp shows its side, with the player at +x.
import { T } from '../../core/kit.js';
import { M, shade } from '../../core/materials.js';
import { strap, turned } from '../build/crank-and-harp.js';
import { inset, mm, sideOf } from '../build/plucked.js';
import { outline, pipe, skin, widthOf } from '../build/shapes.js';

const LACE = shade(M.spruce, -.4), DARK = shade(M.rosewood, -.1), PI = Math.PI;
const all = p => p.map(mm), range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
/** All strings as one mesh, each with three sides. lines: [[point, point], ...]. */
const wires = (k, lines, r, hint = M.gut) => k.weld(k.group(lines.map(([a, b]) => pipe([a, b], r, hint, { sides: 3, ends: false }))), hint);
/** A flat disc that faces the viewer. */
const disc = (k, r, x, y, z, hint, seg = 20, h = .0006) => k.bar([x, y, z], [x, y, z + h], r, hint, seg);
/** A board from one side [[half width, y], ...] in millimeters, with its front at z = 0. */
const board = (k, side, thick, hint) => k.at(k.extrude(outline(side.map(all)), mm(thick), hint), 0, 0, -mm(thick) / 2);
/** n places across the width w, each twice when the strings lie in pairs. */
const spread = (n, w, pair = 0) => range(n, i => (i / (n - 1) - .5) * w).flatMap(x => (pair ? [x - pair / 2, x + pair / 2] : [x]));
/** A smooth curve through points in the plane. */
const bend = (path, n = 24) => new T.CatmullRomCurve3(path.map(([x, y]) => new T.Vector3(x, y, 0))).getPoints(n).map(p => [p.x, p.y]);
/** Pegs with a shaft and a flat grip. where: [[x, y, z, ry], ...] in millimeters. ry: 0 points to +x, PI to -x, PI / 2 to the back, -PI / 2 to the front. high: the grip, less than the step from peg to peg. */
const pegs = (k, where, hint = M.ebony, size = 1, high = .02) => k.many(k.weld(k.group(k.bar([-.004, 0, 0], [.026, 0, 0], .003, hint, 4), k.at(k.box(.018, high, .007, hint), .033, -high / 2, 0))), where.map(([x, y, z, ry]) => [mm(x), mm(y), mm(z), ry, size]), hint);
/** The ends of pegs or posts in the front of a head. */
const posts = (k, where, hint, r = .0035) => k.many(k.bar([0, 0, 0], [0, 0, .009], r, hint, 6), where.map(([x, y]) => [mm(x), mm(y), 0]), hint);
/** An open sound hole with a ring. */
const hole = (k, r, x, y, z) => [disc(k, mm(r) * 1.3, mm(x), mm(y), z, DARK, 24), disc(k, mm(r) * 1.14, mm(x), mm(y), z + .0006, M.spruce, 24), disc(k, mm(r), mm(x), mm(y), z + .0012, M.hollow, 24)];
/** Round holes in a board that does not face the viewer. ends: [[point on the board, point just above it], ...]. */
const holes = (k, ends, r) => k.weld(k.group(ends.map(([a, b]) => k.bar(a, b, r, M.hollow, 10))), M.hollow);
/** Roses of carved lace, all of one size. places: [[x, y], ...]. A small one has only a hole. */
const roses = (k, r, places, z) => {
  const dots = (q, up, hint, sides, list = places) => k.many(k.bar([0, 0, 0], [0, 0, .0006], mm(q), hint, sides), list.map(([x, y]) => [mm(x), mm(y), z + up]), hint), lace = places.flatMap(([x, y]) => [[x, y], ...range(6, i => [x + Math.sin(i * PI / 3) * .52 * r, y + Math.cos(i * PI / 3) * .52 * r])]);
  return [dots(r, 0, DARK, 16), dots(r * .86, .0006, LACE, 16), r < 25 ? dots(r * .4, .0012, M.hollow, 8) : dots(r * .2, .0012, M.hollow, 6, lace)];
};

/** A flat top, smooth sides and a flat back. side: [[half width, y], ...]. back: the z of the back, a number or a function of y. rim: a line of another wood along the edge. */
function box(k, side, front, back, wood, top, rim) {
  const line = outline(side), z = typeof back === 'function' ? back : () => back, flat = (s, f, hint, flip) => skin(s.map(([w, y]) => [[-w, y, f(y)], [w, y, f(y)]]), hint, { flip });
  return [skin([line.map(([x, y]) => [x, y, front]), line.map(([x, y]) => [x, y, z(y)])], wood, { around: true }), flat(side, () => front, rim || top, true), rim && flat(inset(side, .005), () => front + .0006, top, true), flat(side, z, wood, false)];
}
/** A flat top and a bowl of n flat ribs in two woods. deep: how far the bowl goes back at its widest place. blunt: the end with a flat board, 0 for the lower and -1 for the upper one. */
function bowl(k, side, front, deep, n, woods, top, blunt = -1) {
  const W = Math.max(...side.map(p => p[0])), at = ([w, y], a) => [w * Math.cos(a), y, front - deep * (w / W) ** 1.1 * Math.sin(a)], end = range(n + 1, i => at(side.at(blunt), i / n * PI)), rib = i => skin(side.map(p => [at(p, i / n * PI), at(p, (i + 1) / n * PI)]), woods[0], { flip: true });
  return [...woods.map((wood, q) => k.weld(k.group(range(n, i => i).filter(i => i % woods.length === q).map(rib)), wood)), skin(side.map(([w, y]) => [[-w, y, front], [w, y, front]]), top, { flip: true }), skin([end, end.map(() => [0, side.at(blunt)[1], front])], woods[1], { flip: blunt < 0 })];
}
/**
 * Neck, fingerboard, frets, bridge and strings. All of them know the place of the bridge (foot) and the length S of the strings.
 * joint: where the neck meets the body. wide: the neck at the nut and at the joint. deep: its thickness. lift: how high the board lies over the top. bar: the bridge [width, height, thickness].
 * gap: the width of all strings at the bridge. tail: where the strings end below the bridge, sink: how high over the top. lone: 1 if the lowest string has no partner. off: how far the strings lie to the side, at the bridge and at the nut. last: how far they go on behind the nut. dots: the frets with a pearl dot in front of them.
 */
function neck(k, { foot, S, joint, wide, deep = 22, front, neckWood, fingers = M.ebony, lift = 0, frets = 0, fret = M.steel, courses, pair, gap, r = .9, string = M.gut, bar, barWood = M.rosewood, tail, sink = 2, off = [0, 0], last = 20, dots, lone = 0 }) {
  const nut = mm(foot + S), [a, b] = wide.map(mm), at = y => a + (b - a) * (nut - y) / (nut - mm(joint)), y0 = Math.min(mm(joint), mm(foot + S * 2 ** (-frets / 12) - 8)), z = front + mm(lift);
  const rows = [[mm(joint) - .004, b, mm(deep) * 1.25], [nut, a, mm(deep)]].map(([y, w, d]) => range(7, i => [Math.cos(i / 6 * PI) * w / 2, y, front - .0002 - Math.sin(i / 6 * PI) * d]));
  const lay = z + .0052, high = front + mm(bar[2] + 2), xs = spread(courses, mm(gap), pair && .005).slice(lone).map(x => x + mm(off[0])), xn = spread(courses, a * .8, pair && .0036).slice(lone).map(x => x + mm(off[1]));
  return [skin(rows, neckWood, { around: true, ends: true, flip: true }), k.at(k.extrude([[-at(y0) / 2, y0], [at(y0) / 2, y0], [a / 2, nut], [-a / 2, nut]], .004 + mm(lift), fingers), 0, 0, z + .0015 - mm(lift) / 2),
    frets && k.many(k.box(1, .0018, .0014, fret), range(frets, i => mm(foot + S * 2 ** (-(i + 1) / 12))).map(y => [0, y, z + .0038, 0, at(y), 1, 1]), fret), k.at(k.box(a, .005, .009, M.bone), 0, nut, z + .001),
    dots && k.many(disc(k, .0032, 0, 0, z + .0036, M.pearl, 6), dots.flatMap(n => (n === 12 ? [-.012, .012] : [0]).map(x => [x, mm(foot + S * 2 ** ((.5 - n) / 12)), 0])), M.pearl),
    k.at(k.box(mm(bar[0]), mm(bar[1]), mm(bar[2]), barWood), 0, mm(foot - bar[1] / 2), front + mm(bar[2]) / 2 + .0002),
    wires(k, xs.flatMap((x, i) => [[[x, mm(foot), high], [xn[i], nut, lay]], [[xn[i], nut, lay], [xn[i] * 1.05, nut + mm(last), lay - .004]], ...(tail == null ? [] : [[[x, mm(foot), high], [x * .8, mm(tail), front + mm(sink)]]])]), mm(r), string)];
}
/** The heads. y = 0 is the nut and z = 0 the front of the neck. */
const heads = {
  /** Two slots with white rollers, and three buttons on each side. */
  slot: (k, { wood, L = 165 }) => { const y = i => L * (.34 + .24 * i), both = [0, 1, 2].flatMap(i => [[-1, y(i)], [1, y(i)]]); return [board(k, [[0, 0], [25, 0], [36, 26], [37, L - 6], [18, L], [0, L + 3]], 16, wood), ...[-1, 1].map(s => k.at(k.box(.014, mm(L * .7), .0012, M.hollow), s * .017, mm(L * .22), 0)), k.many(k.bar([-.0065, 0, 0], [.0065, 0, 0], .004, M.ivory, 5), both.map(([s, q]) => [s * .017, mm(q), .001]), M.ivory), pegs(k, both.map(([s, q]) => [s * 38, q, -8, s < 0 ? PI : 0]), M.ivory, .7)]; },
  /** A flat board with metal tuners at the edges. at: [[half width or its negative, y], ...]. */
  flat: (k, { wood, side, at, metal = M.steel, inner = 14 }) => [board(k, side, 14, wood), posts(k, at.map(([x, y]) => [x - Math.sign(x) * inner, y]), metal), pegs(k, at.map(([x, y]) => [x, y, -8, x < 0 ? PI : 0]), metal, .72)],
  /** A flat board with wooden pegs that come from the back, or from the front. */
  peg: (k, { wood, side, at, size = .9, way = 1 }) => [board(k, side, 14, wood), posts(k, at, M.ebony), pegs(k, at.map(([x, y]) => [x, y, way > 0 ? -14 : 0, way * PI / 2]), M.ebony, size)],
  /** An open box with pegs from both sides. */
  box: (k, { wood, L, a = 56, b = 40, n, size = .9, high }) => { const w = y => a / 2 + (b - a) / 2 * y / L; return [board(k, [[0, 0], [a / 2, 0], [b / 2, L], [0, L]], 24, wood), board(k, [[0, 10], [a / 2 - 7, 10], [b / 2 - 7, L - 12], [0, L - 12]], 1, M.hollow).translateZ(.001), pegs(k, range(n, i => { const s = i % 2 ? 1 : -1, y = 14 + (L - 30) * i / (n - 1); return [s * w(y), y, -12, s < 0 ? PI : 0]; }), M.ebony, size, high)]; },
};
const head = (k, kind, y, front, lean, o) => k.at(k.turn(k.group(heads[kind](k, o)), -lean, 0, 0), 0, mm(y) + .004, front);

const guitarSide = ({ body, upper, waist, lower, square = 0 }) => sideOf([[0, 0], [lower * .27, body * .012], [lower * .43, body * .085], [lower * .5, body * .23], [lower * .455, body * .39], [waist * .5, body * .58], [upper * .485, body * .74], [upper * (.5 + square * .02), body * (.85 + square * .02)], [upper * (.42 + square * .04), body * (.945 + square * .02)], [upper * .24, body * .99], [0, body]], 22);
/** The figure eight. kind, lean, headed: the head. more(z): what lies on the top, whose face is just below z. The rest goes to neck(). */
function guitar(k, { body, upper, waist, lower, square, depth, foot, S, wood, top = M.spruce, rim, neckWood = wood, kind, lean, headed, more, ...rest }) {
  const front = mm(depth) / 2; return k.group([...box(k, guitarSide({ body, upper, waist, lower, square }), front, -front, wood, top, rim), ...neck(k, { foot, S, joint: body, front, neckWood, ...rest }), head(k, kind, foot + S, front, lean, { wood: neckWood, ...headed }), ...more(front + .0008)]);
}
const pearSide = (body, width, joint) => sideOf([[0, 0], [width * .24, body * .018], [width * .41, body * .1], [width * .5, body * .28], [width * .47, body * .46], [width * .36, body * .67], [width * .21, body * .87], [joint / 2, body]], 20);
/** The pear with a bowl of ribs, or with a flat back when back is given. */
function pear(k, { body, width, depth, back, ribs, foot, S, wide, wood, woods, neckWood = wood, kind, lean, headed, more, ...rest }) {
  const front = mm(depth) / 2, side = pearSide(body, width, wide[1]);
  return k.group([...(back ? box(k, side, front, y => front - back(y), wood, M.spruce, DARK) : bowl(k, side, front, mm(depth), ribs, woods, M.spruce)), ...neck(k, { foot, S, joint: body, front, wide, neckWood, ...rest }), kind && head(k, kind, foot + S, front, lean, { wood: neckWood, ...headed }), ...more(front + .0008)]);
}
/** The long neck of the theorbo and the archlute: an open pegbox for the fingered strings, a slim beam to the bass side, and a small pegbox at the tip. long: the length of the open bass strings. rose: the height of the triple rose. */
function theorbo(k, { long = 1707, box: [L, a, b] = [235, 74, 52], rose = 402, ...o } = {}) {
  const q = { body: 650, width: 390, depth: 170, ribs: 13, woods: [M.maple, M.walnut], S: 933, foot: 110, wide: [75, 92], pair: 1, gap: 72, off: [48, 6], bar: [200, 14, 8], ...o }, front = mm(q.depth) / 2, nut = q.foot + q.S, tip = q.foot + long, x = -.03, bass = spread(8, .085).map(v => v - .035), far = spread(8, .036).map(v => v + x);
  return k.group(pear(k, { wood: M.ebony, deep: 26, frets: 8, fret: M.gut, courses: 6, r: .5, last: 60, more: z => roses(k, 26, [[0, rose], [-26, rose - 45], [26, rose - 45]], z), ...q }),
    head(k, 'box', nut, front, .06, { wood: M.ebony, L, a, b, n: 12, size: .9 }), k.at(k.box(.034, mm(tip - nut - L + 35), .022, M.ebony), x, mm(nut + L - 35), front - .016), k.at(k.group(head(k, 'box', tip, front, .12, { wood: M.ebony, L: 128, a: 46, b: 34, n: 8, size: .75 })), x, 0, 0),
    k.at(k.box(.048, .006, .016, M.bone), x, mm(tip), front), wires(k, bass.map((v, i) => [[v, mm(q.foot), front + .01], [far[i], mm(tip), front + .009]]), .0011));
}
/** The triangle of the balalaika: a flat top, a back of five flat boards and a flat base. */
function balalaika(k) {
  const front = .06, side = [[205, 0], [198, 16], [150, 88], [98, 170], [50, 248], [17, 315]].map(all), z = front + .0008;
  return k.group(bowl(k, side, front, .125, 5, [M.maple, M.pear], M.spruce, 0), neck(k, { foot: 72, S: 435, joint: 300, wide: [26, 34], deep: 18, front, neckWood: M.maple, lift: 3, frets: 19, courses: 3, gap: 34, bar: [58, 5, 9], barWood: M.maple, tail: 2, string: M.steel }),
    head(k, 'flat', 507, front, .12, { wood: M.maple, side: [[0, 0], [13, 0], [15, 40], [36, 78], [34, 118], [16, 142], [0, 176]], at: [[-36, 70], [-35, 108], [36, 88]] }),
    k.at(k.extrude([[14, 196], [22, 140], [66, 106], [120, 130], [66, 220], [28, 282], [14, 282]].map(all), .0006, M.rosewood), 0, 0, z), disc(k, .012, 0, .178, z, DARK, 12), disc(k, .009, 0, .178, z + .0006, M.hollow, 12));
}
/** The banjo: a drum with a skin, a hoop and hooks. The fifth peg sits at the side of the neck. */
function banjo(k) {
  const R = .14, y = .148, front = .035, hook = range(20, i => [Math.sin((i + .5) / 20 * 2 * PI) * (R + .005), y + Math.cos((i + .5) / 20 * 2 * PI) * (R + .005), front - .005]), five = 96 + 667 * 2 ** (-5 / 12);
  return k.group(disc(k, R - .003, 0, y, -front, M.maple, 28, .064), disc(k, R + .002, 0, y, front - .009, M.nickel, 28, .009), disc(k, R - .003, 0, y, front + .0002, M.skin, 28), k.many(k.bar([0, 0, 0], [0, 0, -.045], .003, M.nickel, 4), hook, M.nickel),
    neck(k, { foot: 96, S: 667, joint: 284, wide: [32, 44], deep: 24, front: front + .001, neckWood: M.walnut, lift: 2, frets: 22, courses: 4, gap: 36, off: [5, 0], bar: [62, 4, 14], barWood: M.maple, tail: 14, string: M.steel }), k.at(k.box(.03, .032, .006, M.nickel), 0, .004, front + .003),
    wires(k, [[[-.023, .096, front + .017], [-.018, mm(five), front + .009]], [[-.023, .096, front + .017], [-.014, .02, front + .004]]], .0009, M.steel), pegs(k, [[-18, five, 28, PI]], M.ivory, .8), head(k, 'flat', 763, front, .2, { wood: M.walnut, side: [[0, 0], [16, 0], [18, 28], [34, 52], [28, 92], [36, 132], [18, 150], [0, 142]], at: [[-32, 60], [32, 60], [-31, 108], [31, 108]], inner: 16 }));
}

/** The frame of a harp, from the side. from, to: the lower and the upper end of the soundboard. wide, deep: the soundbox at both ends. arch: the neck as [x, y, width] from the pillar to the player.
 * strings: rows of strings. low: the first and the last place on the soundboard, from 0 to 1. high: the first and the last x at the neck. only: which strings of the row have this color.
 * hang: the z of a row at the neck. ribs: a back of so many flat ribs instead of a round one. rail: the width of the strip where the strings end. more({ level, on }): level(x) is the height of the neck, on(t, up, z) a point over the soundboard. */
function harp(k, { from, to, wide, deep, arch, thick, wood, boardWood = M.spruce, strings, hang = z => thick / 2 + 3 + z, ribs = 0, rail, r = 1, more }) {
  const l = Math.hypot(to[0] - from[0], to[1] - from[1]), n = [(to[1] - from[1]) / l, (from[0] - to[0]) / l], on = (t, up, z) => all([...[0, 1].map(i => from[i] + (to[i] - from[i]) * t - n[i] * up), z]), mix = ([a, b], t) => a + (b - a) * t;
  const ring = t => range((ribs || 8) + 1, i => { const a = i / (ribs || 8) * PI; return on(t, -(Math.sin(a) ** .8) * mix(deep, t), Math.cos(a) * mix(wide, t) / 2); }), strip = (w, up) => [0, 1].map(t => [-w(t), w(t)].map(z => on(t, up, z))), back = skin(ribs ? [ring(0), ring(1)] : [ring(0), ring(.5), ring(1)], wood, { around: true, ends: true, flip: true });
  if (ribs) { back.geometry = back.geometry.toNonIndexed(); back.geometry.computeVertexNormals(); } // flat ribs with an edge between them
  const level = widthOf(arch.map(([x, y]) => [y, x])), path = bend(arch), broad = widthOf(arch.map(([, , w], i) => [w, i / (arch.length - 1)])), line = ({ z = 0, count, low, high }, i) => { const t = i / (count - 1), q = mix(high, t); return [on(mix(low, t), 2, z), all([q, level(q), hang(z)])]; };
  return k.group(back, skin(strip(t => mix(wide, t) / 2 - 6, .8), boardWood, { flip: true }), rail && skin(strip(() => rail / 2, 1.6), shade(boardWood, -.45), { flip: true }), strap(k, path.map(all), t => mm(broad(t)), mm(thick), wood), ...strings.map(s => wires(k, range(s.count, i => i).filter(i => !s.only || s.only(i)).map(i => line(s, i)), mm(r), s.hint)), more({ level, on }));
}
function concertHarp(k) {
  const all47 = { count: 47, low: [.02, .97], high: [-352, 322] }, gold = M.gold, arch = [[-425, 1690, 90], [-330, 1690, 80], [-190, 1575, 66], [-40, 1475, 66], [110, 1465, 74], [240, 1500, 84], [330, 1470, 96], [372, 1290, 110]];
  return harp(k, { from: [-370, 190], to: [345, 1335], wide: [550, 110], deep: [190, 90], thick: 44, wood: M.varnish, arch, rail: 16, r: .9, strings: [{ ...all47, only: i => i % 7 && i % 7 !== 3 }, { ...all47, only: i => i % 7 === 0, hint: M.felt }, { ...all47, only: i => i % 7 === 3, hint: M.ebony }], more: ({ level }) => [
    turned([-.425, .16, 0], [-.425, 1.8, 0], [[.066, 0], [.066, .025], [.05, .035], [.058, .06], [.036, .095], [.032, .12], [.031, .83], [.045, .84], [.045, .855], [.033, .87], [.036, .9], [.052, .94], [.066, .97], [.066, 1]], gold, 14), k.at(k.slab(.5, .13, .5, .06, M.varnish, 3), -.24, .035, 0), k.at(k.slab(.54, .035, .54, .07, gold, 3), -.24, 0, 0),
    strap(k, bend(arch).slice(2, 23).map(all), .048, .05, M.brass), k.many(k.bar([0, 0, 0], [0, 0, .006], .007, M.steel, 6), range(24, i => -340 + i * 28.5).map(x => [mm(x), mm(level(x) - 14), .024]), M.steel),
    k.many(k.weld(k.group(k.bar([0, 0, 0], [.13, 0, 0], .007, M.brass, 5), k.at(k.box(.05, .012, .034, M.brass), .13, -.004, 0))), [.2, .14, .08, -.02, -.08, -.14, -.2].map(z => [-.01, .075, z]), M.brass)] });
}
function gothicHarp(k) {
  return harp(k, { from: [-70, 20], to: [168, 850], wide: [96, 50], deep: [60, 36], thick: 20, wood: M.pear, boardWood: shade(M.pear, .12), arch: [[-178, 1040, 6], [-150, 965, 44], [-80, 868, 42], [10, 812, 38], [100, 818, 38], [165, 862, 34], [205, 880, 8]], strings: [{ count: 26, low: [.07, .95], high: [-140, 142] }], r: .7, more: ({ level, on }) => [
    pipe(bend([[-52, 14], [-96, 70], [-140, 170], [-170, 330], [-182, 540], [-176, 760], [-160, 960]], 14).map(([x, y]) => [mm(x), mm(y), 0]), .014, M.pear, { sides: 8 }), holes(k, [.2, .4, .6].flatMap(t => [-1, 1].map(s => [on(t, .8, s * (28 - t * 12)), on(t, 1.6, s * (28 - t * 12))])), .006),
    k.weld(k.group(range(26, i => k.bar(on(.07 + .88 * i / 25, 0, 0), on(.07 + .88 * i / 25, 9, 0), .0036, M.walnut, 4))), M.walnut), k.at(k.box(.09, .024, .09, M.pear), -.055, 0, 0), k.many(k.bar([0, 0, -.006], [0, 0, .012], .0032, M.iron, 5), range(26, i => -140 + i * 11.3).map(x => [mm(x), mm(level(x)), .008]), M.iron)] });
}
/** The neck falls steeply to a low end over the box, which widens much toward the floor. The strings hang on the right of the player, and the pins look out on the left. */
function tripleHarp(k) {
  const row = (count, z, low, high) => ({ count, z, low, high }), arch = [[-305, 1845, 84], [-262, 1770, 80], [-205, 1610, 70], [-140, 1440, 62], [-60, 1315, 60], [40, 1245, 62], [130, 1245, 70], [205, 1235, 70], [240, 1175, 50]];
  return harp(k, { from: [-262, 88], to: [225, 1110], wide: [510, 130], deep: [190, 96], thick: 30, wood: M.walnut, ribs: 9, rail: 60, arch, hang: z => z / 3 - 24, strings: [row(34, -16, [.04, .95], [-262, 170]), row(29, 0, [.07, .9], [-240, 125]), row(25, 16, [.05, .85], [-250, 85])], r: .8, more: ({ level, on }) => [
    turned([-.3, .05, 0], [-.3, 1.8, 0], [[.05, 0], [.05, .03], [.028, .05], [.026, 1]], M.black, 10), turned([-.3, 1.79, 0], [-.3, 1.9, 0], [[.028, 0], [.045, .2], [.028, .4], [.046, .6], [.04, .85], [.015, 1]], M.gold, 10), k.at(k.box(.14, .1, .3, M.black), -.262, 0, 0), strap(k, bend(arch).slice(0, -1).map(all), t => .092 - .03 * t, .016, M.gold),
    turned([.225, 1.09, 0], [.24, 1.19, 0], [[.07, 0], [.07, .16], [.034, .3], [.03, .7], [.04, 1]], M.gold, 12), holes(k, [.16, .42, .68].flatMap(t => [-1, 1].map(s => [on(t, .8, s * (150 - t * 118)), on(t, 1.6, s * (150 - t * 118))])), .016),
    k.many(k.bar([0, 0, 0], [0, 0, .014], .0032, M.iron, 4), range(42, i => -258 + i * 10.6).map((x, i) => [mm(x), mm(level(x) + 17 * (i % 3 - 1)), .015]), M.iron)] });
}

/** The great lyre: a box, two curved arms with scrolls, two posts and a round crossbar. */
function kithara(k) {
  const g = k.group(), wood = M.pear, half = (path, w, d, hint) => [-1, 1].map(s => strap(k, path.map(([x, y]) => [mm(x) * s, mm(y)]), typeof w === 'number' ? mm(w) : w, mm(d), hint)), curl = (x, y, r, s) => pipe(range(23, i => { const a = i / 22 * 3.4 * PI, q = mm(r) * (1 - i / 27); return [s * (mm(x) + Math.cos(a) * q), mm(y) + Math.sin(a) * q, 0]; }), .0042, M.boxwood, { sides: 4 });
  g.add(k.at(k.extrude([[-105, 0], [105, 0], [150, 225], [-150, 225]].map(all), .085, wood), 0, 0, 0), k.at(k.extrude([[-94, 10], [94, 10], [134, 215], [-134, 215]].map(all), .001, M.spruce), 0, 0, .0432));
  g.add(...half(bend([[124, 200], [160, 250], [187, 315], [187, 378], [160, 430], [138, 462], [132, 500]]), t => mm(42 - 16 * t), 40, wood), ...half([[132, 478], [132, 668]], 27, 28, wood), ...half([[112, 478], [152, 478]], 14, 34, M.boxwood), ...[-1, 1].flatMap(s => [curl(134, 304, 31, s), curl(142, 372, 25, s), curl(126, 422, 17, s)]));
  g.add(k.bar([-.19, .6, .018], [.19, .6, .018], .011, M.boxwood, 10), ...[-1, 1].map(s => k.bar([s * .19, .6, .018], [s * .205, .6, .018], .03, M.bronze, 14)), k.at(k.box(.15, .014, .016, wood), 0, .075, .052), k.at(k.box(.12, .034, .01, M.bronze), 0, .018, .048));
  const xs = spread(7, .11); return k.group(g, wires(k, xs.flatMap(x => [[[x * .9, .04, .054], [x, .085, .062]], [[x, .085, .062], [x * 1.25, .6, .031]]]), .0012), k.many(k.bar([-.006, 0, 0], [.006, 0, 0], .0145, M.leather, 6), xs.map(x => [x * 1.25, .6, .018]), M.leather));
}
/** The pig face: the long edge is on top, and the strings run from side to side. */
function psaltery(k) {
  const side = [[0, 0], [62, 0], [70, 40], [92, 100], [135, 170], [192, 228], [247, 262], [247, 337], [0, 337]].map(all), front = .035, w = widthOf(side.slice(1, -1)), ys = range(16, i => .03 + i * .0188), edge = s => side.slice(1, 7).map(([x, y]) => [s * (x - .026), y + .008, front + .004]);
  return k.group(box(k, side, front, -front, M.pear, M.spruce), roses(k, 34, [[0, 262]], front + .0006), roses(k, 20, [[0, 110]], front + .0006), wires(k, ys.flatMap(y => [-.0025, .0025].map(d => [[-(w(y) - .012), y + d, front + .007], [w(y) - .012, y + d, front + .007]])), .0008, M.brass),
    [-1, 1].map(s => k.tube(edge(s), .004, M.rosewood, 12, 4)), k.many(k.bar([0, 0, 0], [0, 0, .014], .0024, M.iron, 4), ys.flatMap(y => [-1, 1].map(s => [s * (w(y) - .012), y, front])), M.iron));
}
/** The concert zither, seen from above when it lies: the frets are below, on the side of the player, the pins at the left, and the round end at the right. After the zither of about 1890 in the Metropolitan Museum of Art. */
function zither(k) {
  const front = .0145, z = front + .0014, line = bend([[-345, 42], [-200, 40], [60, 40], [140, 14], [215, 0], [300, 28], [350, 105], [358, 200], [325, 290], [258, 345], [180, 362], [100, 335], [30, 288], [-60, 262], [-200, 250], [-320, 246], [-358, 214], [-338, 165], [-350, 105], [-345, 42]], 44).slice(0, -1).map(all);
  const inner = line.map(([x, y], i) => { const a = line.at(i - 1), b = line[(i + 1) % line.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - (b[1] - a[1]) / l * .005, y + (b[0] - a[0]) / l * .005]; }); // the light line along the edge stays free
  const pin = i => [mm(-296 - 24 * Math.sin(i / 26 * 2.6)), mm(118 + i * 4.6), z], open = range(27, i => [pin(i).with(2, .023), [.244, mm(112 + i * 6.6), .025]]), five = range(5, i => [[-.292, mm(57 + i * 8.5), .0245], [.244, mm(52 + i * 11), .025]]), red = i => i % 5 === 2, oval = (r, x, y, wide, hint, h) => { const m = disc(k, r, 0, 0, 0, hint, 24); m.scale.set(wide, 1, 1); return k.at(m, x, y, h); };
  const opening = (r, ...at) => [oval(r + .005, ...at, M.ivory, z), oval(r, ...at, M.hollow, z + .0006)], fan = range(5, i => { const a = PI * (.96 + .13 * i), c = Math.cos(a), s = Math.sin(a), go = q => [-.326 + c * q, .07 + s * q, .004]; return [k.bar(go(.01), go(.044), .002, M.steel, 4), k.at(k.ball(.0065, M.ivory, 6), ...go(.046))]; });
  return k.group(k.extrude(line, .029, M.rosewood), k.at(k.extrude(line, .0006, M.ivory), 0, 0, front + .0003), k.at(k.extrude(inner, .0008, shade(M.rosewood, .2)), 0, 0, front + .001), ...opening(.05, .07, .192, 1.4), ...opening(.03, .142, .302, 1.1), k.at(k.box(.415, .05, .006, M.ebony), -.0845, .05, z + .003), k.many(k.box(.0016, .05, .0012, M.brass), range(29, i => [-.292 + .5 * (1 - 2 ** (-(i + 1) / 12)), .05, z + .0064]), M.brass),
    k.many(disc(k, .0045, 0, 0, z + .0062, M.pearl, 6), [5, 7, 9, 12].map(n => [-.292 + .5 * (1 - 2 ** ((.5 - n) / 12)), .075, 0]), M.pearl), k.at(k.box(.022, .27, .009, M.ebony), .255, .045, z + .0045), k.at(k.extrude([[272, 60], [318, 120], [326, 190], [306, 262], [272, 306]].map(all), .003, M.ebony), 0, 0, z + .0015), k.at(k.box(.05, .062, .002, M.pearl), -.32, .046, z + .001), k.weld(k.group(fan.map(f => f[0])), M.steel), k.weld(k.group(fan.map(f => f[1])), M.ivory),
    k.many(k.bar([0, 0, 0], [0, 0, .012], .0024, M.steel, 5), range(27, pin), M.steel), wires(k, [...five, ...open.filter((_, i) => !red(i))], .0007, M.steel), wires(k, open.filter((_, i) => red(i)), .0008, M.felt), k.many(k.ball(.008, M.brass, 6), [[-.3, .07, -.018], [.2, .03, -.018], [.2, .32, -.018]], M.brass));
}

/** The lever harp: a pillar that bends outward like a bow, a low neck and no pedals. After an Irish harp of about 1800 in the Victoria and Albert Museum, with the 34 strings and the levers of today. */
function celticHarp(k) {
  const wood = M.varnish, row = { count: 34, low: [.05, .95], high: [-262, 288] }, arch = [[-310, 1332, 40], [-286, 1275, 74], [-222, 1172, 66], [-120, 1085, 60], [10, 1045, 58], [140, 1062, 62], [250, 1098, 68], [318, 1080, 80], [345, 975, 78]];
  return harp(k, { from: [-205, 84], to: [330, 1000], wide: [300, 104], deep: [150, 74], thick: 34, wood, ribs: 5, rail: 22, arch, r: .9, strings: [{ ...row, only: i => i % 7 && i % 7 !== 3 }, { ...row, only: i => i % 7 === 0, hint: M.felt }, { ...row, only: i => i % 7 === 3, hint: M.ebony }], more: ({ level }) => [
    pipe(bend([[-206, 62], [-250, 160], [-308, 330], [-352, 560], [-367, 800], [-354, 1030], [-326, 1190], [-300, 1292]], 18).map(([x, y]) => [mm(x), mm(y), 0]), t => .022 + .012 * Math.sin(PI * t) ** 2, wood, { sides: 10 }),
    k.many(k.weld(k.group(k.bar([0, 0, 0], [0, 0, .012], .0045, M.brass, 6), k.at(k.box(.006, .03, .005, M.brass), .004, -.006, .009))), range(34, i => -262 + i * 550 / 33).map(x => [mm(x), mm(level(x) - 14), .018]), M.brass),
    k.many(k.bar([0, 0, -.026], [0, 0, .024], .0034, M.steel, 5), range(34, i => -262 + i * 550 / 33).map(x => [mm(x) + .004, mm(level(x) + 14), 0]), M.steel), ...[-1, 1].map(s => k.at(k.box(.3, .062, .036, wood), -.17, 0, s * .1)), k.at(k.box(.05, .04, .2, wood), -.245, .02, 0)] });
}
/** A gourd with a wooden face, a broad hollow neck, arched frets over a second layer of strings, and pegs in front and at the bass side. The other side stays free for the hand. After a sitar of 1997 in the Metropolitan Museum of Art. */
function sitar(k) {
  const front = .13, foot = 112, S = 880, nut = foot + S, top = 1245, wood = M.varnish, z = front + .001, side = sideOf([[0, 0], [82, 12], [142, 62], [171, 150], [164, 228], [126, 294], [80, 344], [48, 392], [44, 430]], 24), leaf = M.ivory, fret = n => foot + S * 2 ** (-n / 12);
  const face = (s, up, hint) => skin(s.map(([w, y]) => [[-w, y, front + up], [w, y, front + up]]), hint, { flip: true }), rows = [[.418, .044, .07], [mm(top), .041, .056]].map(([y, w, d]) => range(9, i => [Math.cos(i / 8 * PI) * w, y, front - .0002 - Math.sin(i / 8 * PI) ** .7 * d]));
  const high = i => -31 + i * 6.4, play = range(7, i => [[mm(-21 + i * 7), mm(foot), z + .027], [mm(high(i)), mm(nut), z + .019]]), below = range(11, i => [[mm(-20 + i * 4), .15, z + .008], [mm(-34 + i * 2), mm(980 - i * 46), z + .002]]);
  return k.group(bowl(k, side, front, .26, 14, [shade(wood, -.12), shade(wood, -.08)], leaf), face(inset(side, .006), .0006, shade(wood, .1)), skin(rows, wood, { around: true, ends: true, flip: true }), k.at(k.box(.088, mm(top) - .322, .003, leaf), 0, .322, front + .0008), k.at(k.box(.078, mm(top) - .33, .003, shade(wood, -.14)), 0, .327, front + .0016),
    k.many(pipe(range(7, i => { const a = i / 6 * PI; return [Math.cos(a) * .043, 0, Math.sin(a) ** .6 * .0145]; }), .0026, M.brass, { sides: 4 }), [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 19, 21, 22, 23, 24].map(n => [0, mm(fret(n)), z + .001]), M.brass),
    k.at(k.box(.074, .034, .008, M.ivory), 0, mm(foot) - .017, z + .021), ...[-1, 1].map(s => k.at(k.box(.007, .026, .02, M.ivory), s * .028, mm(foot) - .013, z + .009)), k.at(k.box(.052, .012, .007, M.ivory), 0, .144, z + .004), k.at(k.box(.07, .008, .018, M.ivory), 0, mm(nut), z + .009),
    wires(k, [...play, ...play.map(([a], i) => [a, [mm(-9 + i * 3), .004, front]]), ...play.map(([, b], i) => [b, [mm(high(i) * .8), mm(1062 + i % 4 * 40), z + .006]])], .0008, M.steel), wires(k, below, .0005, M.brass), k.at(k.box(.03, .022, .012, M.ivory), 0, -.002, front - .006),
    k.at(k.ball(.084, shade(wood, -.1), 16), 0, 1.09, front - .12), k.many(k.weld(k.group(k.bar([-.01, 0, 0], [.03, 0, 0], .0055, M.rosewood, 6), k.at(k.ball(.0165, M.rosewood, 10), .042, 0, 0))), [[-16, 1096, front * 1000 - 4, -PI / 2], [16, 1150, front * 1000 - 4, -PI / 2], [-40, 1190, 108, PI], [-40, 1120, 108, PI], [-41, 1052, 108, PI], [-42, 800, 108, PI], [-42, 690, 108, PI]].map(([x, y, w, ry]) => [mm(x), mm(y), mm(w), ry]), M.rosewood),
    k.many(k.weld(k.group(k.bar([0, 0, 0], [.022, 0, 0], .003, M.rosewood, 5), k.at(k.ball(.0085, M.rosewood, 6), .027, 0, 0))), range(11, i => [-.041, mm(1000 - i * 46) - .02, .114, PI]), M.rosewood));
}
/** The carved top of an archtop guitar: rings that rise from the edge to the middle, dark outside and light as honey inside, as in a sunburst. high: the rise in meters. Returns the pieces and the height over any point. */
function arched(k, side, front, high, colors) {
  const mid = side.at(-1)[1] * .44, zones = [[1, .95, .88], [.88, .8, .7], [.7, .52, .32, .02]], up = t => high * (1 - t ** 2.6), ring = t => outline(side).map(([x, y]) => [x * t, mid + (y - mid) * t, front + up(t)]), width = widthOf(side);
  const share = (x, y) => { let a = .02, b = 1; for (let i = 0; i < 14; i++) { const t = (a + b) / 2, q = mid + (y - mid) / t; if (q > 0 && q < side.at(-1)[1] && Math.abs(x) / t < width(q)) b = t; else a = t; } return b; };
  return { over: (x, y) => up(share(x, y)), pieces: zones.map((z, i) => skin(z.map(ring), colors[i], { around: true })) };
}
function archtop(k) {
  const form = { body: 533, upper: 300, waist: 252, lower: 418 }, deep = 96, front = deep / 2000, foot = 253, S = 629, lift = 13, { over, pieces } = arched(k, guitarSide(form), front + .0006, .019, [M.darkVarnish, M.varnish, shade(M.boxwood, -.08)]);
  const on = (x, y, h = .001) => [mm(x), mm(y), front + .0006 + over(mm(x), mm(y)) + h], scroll = [[70, 338], [82, 344], [87, 330], [80, 306], [84, 262], [92, 236], [89, 216], [100, 210], [108, 222]];
  return guitar(k, { ...form, depth: deep, foot, S, wood: M.darkVarnish, top: M.darkVarnish, rim: M.ivory, wide: [43, 55], neckWood: M.varnish, lift, frets: 20, courses: 6, gap: 54, string: M.steel, bar: [104, 9, 36], barWood: M.ebony, tail: 112, sink: 28, kind: 'flat', lean: .22,
    headed: { wood: M.ebony, side: [[0, 0], [22, 0], [33, 24], [37, 90], [46, 160], [34, 182], [18, 172], [0, 184]], at: [-1, 1].flatMap(s => range(3, i => [s * (35 + 3 * i), 48 + 42 * i])), metal: M.brass }, more: z => [...pieces,
      ...[-1, 1].map(s => k.tube(scroll.map(([x, y]) => on(x * s, y)), .0052, M.hollow, 14, 4)), k.many(disc(k, .0085, 0, 0, 0, M.hollow, 8), [-1, 1].flatMap(s => [on(73 * s, 334), on(103 * s, 222)]), M.hollow),
      k.at(k.extrude([[-13, 0], [13, 0], [17, 60], [31, 108], [31, 118], [-31, 118], [-31, 108], [-17, 60]].map(all), .004, M.brass), 0, 0, front + .024), k.at(k.box(.026, .006, .03, M.brass), 0, 0, front + .011), k.at(k.extrude([[29, 470], [58, 452], [66, 372], [52, 290], [33, 282], [31, 400]].map(all), .003, M.ebony), 0, 0, front + .024),
      k.many(k.box(.028, .013, .0008, M.pearl), [3, 5, 7, 9, 12, 15].map(n => [0, mm(foot + S * 2 ** ((.5 - n) / 12)) - .0065, front + mm(lift) + .0037]), M.pearl), k.at(k.group(disc(k, .011, 0, mm(foot + S + 118), 0, M.pearl, 6)), 0, .004, front - .024)] });
}

/**
 * Lays the instrument into the hands. rest: a point of the instrument and the place in the room where it lies. right, left: the hands on the instrument, in its own space.
 * All points of the instrument are in millimeters. So each hand stays on its string when the instrument moves.
 */
function held(how, turn, [own, room], right, left, more) {
  const e = new T.Euler(...turn), go = p => new T.Vector3(...all(p)).applyEuler(e), at = new T.Vector3(...room).sub(go(own)); return { how, turn, at: at.toArray(), hands: [right, left].map(p => go(p).add(at).toArray()), ...more };
}
const neckUp = (degrees, back = -.08, yaw = 0) => [back, yaw, -(90 - degrees) * PI / 180], onLap = [[-.4, 0, 1], [.6, -1, .1]];
const pegPairs = (n, x, y0, step) => range(n, i => [i % 2 ? x : -x, y0 + step * Math.floor(i / 2)]);
export default {
  lute: { make: k => pear(k, { body: 460, width: 300, depth: 170, ribs: 11, woods: [M.maple, M.pear], S: 660, foot: 78, wide: [62, 78], wood: M.pear, neckWood: M.walnut, frets: 8, fret: M.gut, courses: 11, pair: 1, r: .5, gap: 105, bar: [128, 12, 7], last: 3, kind: 'box', lean: 1.4, headed: { L: 200, a: 60, b: 40, n: 20, high: .011 }, more: z => roses(k, 46, [[0, 268]], z) }),
    hold: held('sit', neckUp(22), [[130, 230, -40], [-.11, .575, .2]], [10, 150, 125], [26, 690, 50], { elbows: onLap }) },
  theorbo: { make: k => theorbo(k), hold: held('sit', neckUp(38), [[170, 260, -40], [-.12, .6, .2]], [10, 200, 125], [26, 980, 50], { elbows: onLap }) },
  vihuela: { make: k => guitar(k, { body: 585, upper: 275, waist: 245, lower: 328, depth: 75, S: 798, foot: 137, wide: [48, 58], wood: M.pear, neckWood: M.walnut, frets: 10, fret: M.gut, courses: 6, pair: 1, r: .5, gap: 80, bar: [130, 16, 8], kind: 'peg', lean: .22, headed: { side: [[0, 0], [25, 0], [30, 20], [34, 178], [0, 182]], at: pegPairs(12, 17, 28, 26) }, more: z => [...roses(k, 42, [[0, 385]], z), ...roses(k, 17, [[-80, 490], [80, 490], [-88, 215], [88, 215]], z)] }),
    hold: held('sit', neckUp(20), [[122, 330, 0], [-.11, .57, .2]], [0, 230, 80], [26, 830, 0], { elbows: onLap }) },
  'baroque-guitar': { make: k => guitar(k, { body: 430, upper: 195, waist: 180, lower: 245, depth: 90, S: 640, foot: 72, wide: [46, 52], wood: M.rosewood, rim: M.ebony, frets: 9, fret: M.gut, courses: 5, pair: 1, r: .5, gap: 70, bar: [100, 12, 7], kind: 'peg', lean: .16, headed: { side: [[0, 0], [24, 0], [27, 16], [34, 160], [24, 172], [0, 184]], at: pegPairs(10, 17, 30, 27) }, more: z => [...roses(k, 40, [[0, 272]], z), ...[-1, 1].map(s => k.tube([[50, 72], [68, 66], [82, 78], [78, 92], [68, 86]].map(([x, y]) => [mm(x) * s, mm(y), z]), .003, M.ebony, 10, 4))] }),
    hold: held('sit', neckUp(20), [[90, 245, 0], [-.11, .57, .2]], [0, 150, 85], [26, 660, 0], { elbows: onLap }) },
  'classical-guitar': { make: k => guitar(k, { body: 480, upper: 275, waist: 235, lower: 365, depth: 102, S: 650, foot: 155, wide: [52, 62], wood: M.rosewood, neckWood: M.walnut, lift: 3, frets: 19, courses: 6, gap: 60, bar: [185, 28, 8], kind: 'slot', lean: .25, headed: {}, more: z => hole(k, 43, 0, 320, z) }),
    hold: held('sit', neckUp(40), [[118, 285, 0], [.115, .645, .2]], [0, 260, 90], [26, 740, 0], { elbows: onLap, foot: .13 }) },
  cittern: { make: k => pear(k, { body: 450, width: 300, depth: 64, back: y => .024 + .04 * y / .45, S: 620, foot: 120, wide: [38, 48], wood: M.pear, frets: 18, fret: M.brass, courses: 6, pair: 1, r: .5, gap: 60, string: M.brass, bar: [84, 6, 12], barWood: M.maple, tail: 4, kind: 'peg', lean: .3, headed: { side: [[0, 0], [20, 0], [23, 20], [18, 150], [10, 168], [14, 190], [0, 206]], at: pegPairs(12, 11, 24, 24), way: -1, size: .7 }, more: z => [...roses(k, 38, [[0, 272]], z), ...[-1, 1].map(s => disc(k, .014, s * .034, .448, -.03, M.pear, 10, .06)), k.at(k.box(.07, .012, .012, M.rosewood), 0, 0, z)] }),
    hold: held('sit', neckUp(24), [[135, 220, 0], [-.11, .575, .2]], [0, 180, 70], [26, 700, 0], { elbows: onLap }) },
  mandolin: { make: k => pear(k, { body: 275, width: 185, depth: 130, ribs: 11, woods: [M.rosewood, M.varnish], S: 325, foot: 85, wide: [30, 38], wood: M.varnish, neckWood: M.varnish, frets: 14, courses: 4, pair: 1, r: .5, gap: 38, bar: [70, 5, 8], tail: 0, string: M.steel, kind: 'flat', lean: .2, headed: { side: [[0, 0], [15, 0], [26, 22], [29, 135], [18, 160], [0, 170]], at: [-1, 1].flatMap(s => range(4, i => [s * 28, 38 + 28 * i])) }, more: z => [...hole(k, 22, 0, 168, z), k.at(k.extrude([[-34, 100], [34, 100], [46, 142], [26, 146], [-26, 146], [-46, 142]].map(all), .0006, M.rosewood), 0, 0, z)] }),
    hold: held('sit', neckUp(28), [[80, 110, -50], [-.04, .605, .17]], [-6, 122, 105], [26, 370, 40], { elbows: [[-1, 1, .3], [.6, -1, .1]] }) },
  harp: { make: concertHarp, hold: held('sit', [-.2, PI / 2, 0], [[30, 0, 0], [-.165, 0, .62]], [170, 1230, -38], [30, 1120, 42], { elbows: [[-1, -.3, 0], [1, -.4, .2]] }) },
  'gothic-harp': { make: gothicHarp, hold: held('sit', [-.1, PI / 2, 0], [[-20, 0, 0], [-.13, .565, .31]], [30, 520, -36], [0, 410, 36], { elbows: [[-1, -.6, 0], [.8, -1, 0]] }) },
  'triple-harp': { make: tripleHarp, hold: held('sit', [-.25, PI / 2, 0], [[-90, 4, 0], [.13, .012, .8]], [40, 920, -42], [90, 1010, 42], { elbows: [[-1, -.4, .2], [1, -.3, 0]] }) },
  kithara: { make: kithara, hold: held('stand', [0, -.25, .06], [[0, 0, 0], [.275, .95, .185]], [-20, 230, 90], [40, 400, -5], { elbows: [[-1, -.5, .2], [1, -.6, -.2]] }) },
  psaltery: { make: psaltery, hold: held('sit', [-.45, 0, 0], [[0, 0, -35], [0, .575, .27]], [-130, 210, 70], [130, 250, 70], { elbows: [[-1, 0, .4], [1, 0, .4]] }) },
  zither: { make: zither, hold: held('sit', [.32 - PI / 2, 0, PI], [[0, 40, -26], [0, .672, .13]], [130, 110, 45], [-150, 80, 40], { elbows: [[-1, -.3, 0], [1, -.3, 0]] }) },
  balalaika: { make: balalaika, hold: held('sit', neckUp(30), [[190, 0, 0], [-.12, .57, .2]], [0, 180, 80], [26, 480, 20], { elbows: onLap }) },
  banjo: { make: banjo, hold: held('sit', neckUp(25), [[130, 143, 0], [-.11, .58, .2]], [0, 150, 75], [26, 720, 10], { elbows: onLap }) },
  ukulele: { make: k => guitar(k, { body: 240, upper: 120, waist: 100, lower: 155, depth: 50, S: 344, foot: 66, wide: [35, 42], wood: M.varnish, top: shade(M.varnish, .12), neckWood: M.varnish, fingers: M.rosewood, frets: 14, dots: [5, 7, 10, 12], courses: 4, gap: 42, bar: [72, 18, 7], kind: 'peg', lean: .15, headed: { side: [[0, 0], [17, 0], [25, 22], [27, 92], [14, 100], [0, 96]], at: pegPairs(4, 14, 36, 34), size: .7 }, more: z => hole(k, 24, 0, 160, z) }),
    hold: held('stand', neckUp(18), [[0, 150, -25], [-.05, 1.13, .14]], [4, 222, 60], [22, 390, 0], { elbows: [[-1, .35, -.1], [1, -1, .1]] }) },
  'steel-string-guitar': { make: k => guitar(k, { body: 508, upper: 292, waist: 273, lower: 397, square: 1, depth: 124, S: 645, foot: 218, wide: [43, 56], wood: M.rosewood, rim: M.ivory, neckWood: M.walnut, lift: 3, frets: 20, courses: 6, gap: 54, string: M.steel, dots: [3, 5, 7, 9, 12, 15], bar: [155, 27, 8], kind: 'flat', lean: .25, headed: { side: [[0, 0], [22, 0], [35, 24], [38, 180], [0, 183]], at: [-1, 1].flatMap(s => range(3, i => [s * 36, 52 + 45 * i])) }, more: z => [...hole(k, 50, 0, 365, z), k.at(k.extrude([[44, 330], [66, 372], [84, 330], [92, 270], [72, 236], [48, 252], [34, 306]].map(all), .0006, M.ebony), 0, 0, z), k.many(disc(k, .0035, 0, 0, 0, M.ivory, 6, .004), spread(6, .054).map(x => [x, .209, z + .008]), M.ivory)] }),
    hold: held('sit', neckUp(16), [[137, 300, 0], [-.11, .57, .2]], [0, 300, 100], [26, 800, 0], { elbows: onLap }) },
  'resonator-guitar': { make: k => guitar(k, { body: 495, upper: 260, waist: 215, lower: 356, depth: 85, S: 655, foot: 200, wide: [45, 56], wood: M.nickel, top: M.silver, neckWood: M.varnish, lift: 3, frets: 19, courses: 6, gap: 54, string: M.steel, dots: [5, 7, 9, 12], bar: [70, 8, 14], barWood: M.maple, tail: 34, kind: 'slot', lean: .25, headed: {}, more: z => [disc(k, .135, 0, .2, z - .0006, shade(M.nickel, -.12), 28, .0034), disc(k, .06, 0, .2, z + .0028, M.nickel, 20, .004), k.at(k.box(.046, .036, .004, M.nickel), 0, 0, z + .001),
      skin([[-46, 2], [-40, 21], [-28, 25], [28, 25], [40, 21], [46, 2]].map(([x, up]) => [178, 214].map(y => [mm(x), mm(y), z + mm(up)])), M.nickel), // the handrest over the bridge
       k.many(disc(k, .011, 0, 0, 0, M.hollow, 6), range(12, i => [Math.sin((i + .5) * PI / 6) * .098, .2 + Math.cos((i + .5) * PI / 6) * .098, z + .003]), M.hollow), ...[-1, 1].map(s => k.tube([[70, 435], [84, 440], [82, 418], [88, 385], [86, 362], [100, 368]].map(([x, y]) => [mm(x) * s, mm(y), z - .001]), .0045, M.hollow, 10, 4))] }),
    hold: held('sit', neckUp(18), [[108, 290, 0], [-.12, .57, .2]], [0, 260, 90], [26, 810, 0], { elbows: onLap }) },
  'romantic-guitar': { make: k => guitar(k, { body: 440, upper: 227, waist: 164, lower: 297, depth: 80, S: 632, foot: 124, wide: [44, 53], wood: M.rosewood, rim: M.ebony, neckWood: M.ebony, frets: 18, fret: M.brass, courses: 6, gap: 58, bar: [92, 11, 7], barWood: M.ebony, kind: 'peg', lean: .2, headed: { side: [[0, 0], [17, 0], [21, 12], [32, 40], [29, 66], [20, 84], [25, 104], [33, 128], [26, 152], [0, 164]], at: pegPairs(6, 15, 36, 47) }, more: z => [disc(k, .056, 0, .306, z, M.ebony, 28), disc(k, .053, 0, .306, z + .0005, M.ivory, 28), disc(k, .05, 0, .306, z + .001, M.ebony, 28), disc(k, .047, 0, .306, z + .0015, M.spruce, 28), disc(k, .041, 0, .306, z + .002, M.hollow, 28),
      ...[-1, 1].map(s => k.tube([[44, 118], [58, 116], [70, 121], [76, 131], [70, 138], [64, 133]].map(([x, y]) => [mm(x) * s, mm(y), z + .001]), .0028, M.ebony, 12, 4)), k.many(disc(k, .003, 0, 0, 0, M.ivory, 6, .003), spread(6, .058).map(x => [x, .117, z + .007]), M.ivory)] }),
    hold: held('sit', neckUp(38), [[100, 260, 0], [.115, .645, .2]], [0, 190, 80], [26, 730, 0], { elbows: onLap, foot: .13 }) },
  archlute: { make: k => theorbo(k, { body: 590, width: 395, depth: 165, ribs: 17, woods: [M.varnish, M.maple], S: 670, foot: 100, wide: [66, 84], long: 1440, box: [205, 68, 48], rose: 372 }), hold: held('sit', neckUp(30), [[170, 240, -40], [-.12, .595, .2]], [10, 180, 125], [26, 700, 50], { elbows: onLap }) },
  'celtic-harp': { make: celticHarp, hold: held('sit', [-.2, PI / 2, 0], [[-90, 0, 0], [-.06, .015, .785]], [190, 850, -42], [110, 800, 42], { elbows: [[-1, -.4, 0], [1, -.4, .2]] }) },
  oud: { make: k => pear(k, { body: 500, width: 370, depth: 190, ribs: 15, woods: [M.rosewood, M.maple], S: 610, foot: 96, wide: [38, 56], wood: M.walnut, neckWood: M.walnut, courses: 6, pair: 1, lone: 1, r: .6, gap: 74, bar: [118, 14, 9], barWood: M.walnut, last: 4, kind: 'box', lean: .95, headed: { L: 215, a: 42, b: 26, n: 12, size: .95, high: .017 }, more: z => [disc(k, .053, 0, .302, z - .0004, M.pearl, 28), ...roses(k, 47, [[0, 302]], z), k.many(k.bar([0, 0, 0], [0, 0, .0006], .025, M.pearl, 16), [-1, 1].map(s => [s * .092, .2, z - .0004]), M.pearl), ...roses(k, 21, [[-92, 200], [92, 200]], z), k.at(k.extrude([[-30, 150], [0, 142], [30, 150], [37, 196], [24, 238], [0, 246], [-24, 238], [-37, 196]].map(all), .0006, M.rosewood), 0, 0, z)] }),
    hold: held('sit', neckUp(16), [[150, 230, -50], [-.12, .58, .2]], [0, 190, 125], [22, 660, 50], { elbows: [[-.1, .2, 1], onLap[1]] }) },
  sitar: { make: sitar, hold: held('sit', neckUp(40, -.1), [[150, 90, 0], [-.2, .53, .23]], [10, 330, 165], [40, 830, 130], { elbows: [[-.35, .4, .85], [.8, -1, .1]] }) },
  'twelve-string-guitar': { make: k => guitar(k, { body: 505, upper: 298, waist: 280, lower: 412, square: 1, depth: 118, S: 634, foot: 223, wide: [47, 60], wood: M.darkVarnish, rim: M.ebony, neckWood: M.darkVarnish, lift: 3, frets: 20, courses: 6, pair: 1, r: .6, gap: 54, string: M.steel, dots: [3, 5, 7, 9, 12, 15], bar: [168, 34, 8], kind: 'flat', lean: .22, headed: { side: [[0, 0], [24, 0], [37, 22], [41, 212], [0, 217]], at: [-1, 1].flatMap(s => range(6, i => [s * (37 + i * .7), 36 + 32 * i])) }, more: z => [...hole(k, 50, 0, 362, z), k.at(k.extrude([[44, 330], [66, 372], [88, 336], [98, 268], [76, 230], [48, 250], [34, 306]].map(all), .0006, M.rosewood), 0, 0, z), k.many(disc(k, .003, 0, 0, 0, M.ivory, 6, .004), spread(6, .054).flatMap(x => [[x, .212, z + .008], [x, .2, z + .008]]), M.ivory)] }),
    hold: held('sit', neckUp(16), [[140, 300, 0], [-.11, .57, .2]], [0, 300, 95], [26, 790, 0], { elbows: onLap }) },
  'archtop-guitar': { make: archtop, hold: held('sit', neckUp(26), [[140, 300, 0], [-.115, .585, .2]], [0, 330, 95], [26, 830, 10], { elbows: onLap }) },
};
