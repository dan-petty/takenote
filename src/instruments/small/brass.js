// Small models of the brass instruments and their relatives. All measures here are millimeters, after data/instruments/brass.json, and the paths of the tubes after photos of museums and makers.
// The flat ones, from the trumpet to the trombone, lie along x with the bell to +x; +z is the right side of the player. The upright ones show the viewer the side that is away from the player.
import { M, shade } from '../../core/materials.js';
import { T } from '../../core/kit.js';
import { arc, pipe, smooth } from '../build/shapes.js';
import { bent } from '../build/trumpets.js';
import { through, turned } from '../build/bent-tubes.js';
import { BODY } from '../build/player.js';

const mm = v => v / 1000, plus = (a, b, s = 1) => a.map((v, i) => v + b[i] * s), unit = a => a.map(v => v / Math.hypot(...a)), rad = v => v * Math.PI / 180, STEEL = shade(M.nickel, -.08), CORD = M.felt;

/** A path with straight runs and round corners. A point is [x, y, z, radius of its corner]. steps: the points in a corner, few for the narrow slides. */
const wayIn = (steps, ...pts) => pts.flatMap((p, i) => (p[3] ? bent([pts[i - 1], p, pts[i + 1]].map(q => q.slice(0, 3)), p[3], steps).slice(1, -1) : [p])), way = (...pts) => wayIn(5, ...pts);
/** A tube along a path. bore: its radius, or pairs [place from 0 to 1 along the tube, radius]. ends: false leaves both ends open. */
function tube(pts, bore, hint = M.brass, sides = 8, ends = true) {
  const P = pts.map(p => p.map(mm)), d = [0]; for (let i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot(...plus(P[i], P[i - 1], -1)));
  const r = Array.isArray(bore) ? through(bore) : () => bore; return pipe(P, t => mm(r(d[Math.round(t * (P.length - 1))] / d.at(-1))), hint, { sides, ends });
}
/** The radius of a bell at a distance from its rim. */
const flare = ([length, neck, rim], power) => { const x0 = length / ((rim / neck) ** (1 / power) - 1); return s => rim * (1 + s / x0) ** -power; };
/** A bell with a dark inside, from a point in a direction: length, radius at its neck and at its rim. power: how late it opens; a small number gives a funnel, a large one a wide flower. */
function bell(from, dir, size, hint = M.brass, { power = .7, sides = 16, rows = 7 } = {}) {
  const D = unit(dir), away = Array.from({ length: rows + 1 }, (_, i) => size[0] * (1 - i / rows) ** 1.7), r = flare(size, power);
  const o = pipe(away.map(s => plus(from, D, size[0] - s).map(mm)), t => mm(r(away[Math.round(t * rows)])), hint, { sides, wall: mm(1.2) }), [, inside, , lip] = o.children; Object.assign(inside.userData, shade(hint, -.3)); Object.assign(lip.userData, shade(hint, .12)); return o;
}
/** The garland: a band of other metal around the rim of a bell that looks along x. at: the middle of the rim. */
const garland = ([x, y, z], size, power, wide, hint) => tube([1, .6, .3, 0].map(f => [x - f * wide, y, z]), [1, .6, .3, 0].map(f => [1 - f, flare(size, power)(f * wide) + 1.2]), hint, 16, false);
/** The dark opening at the end of a pipe of wood or horn. */
const hole = (k, path, r) => { const [a, b] = path.slice(-2); return k.bar(b.map(mm), plus(b, unit(plus(b, a, -1)), 1.5).map(mm), mm(r), M.hollow, 12); };
const points = (pts, n) => smooth(pts, n).map(p => p.toArray());
/** A mouthpiece from the lips into the instrument. size: [radius of the rim, radius of the shank, length]. */
const cup = (k, lips, dir, [R, r, l], hint = M.silver) => turned(k, [[0, 0], [R, 0], [R, R * .3], [R * .72, R * 1.3], [r, R * 1.9], [r, l], [0, l]].map(p => p.map(mm)), lips.map(mm), dir, hint, 10);
const SMALL = [13.5, 4.8, 60], LARGE = [19.5, 7.5, 62], FUNNEL = [11.5, 3.6, 62], DEEP = [23, 9, 62];
/** Equal cylinders that stand on their points. along z: they lie with the axis to the viewer. */
function cans(k, at, h, r, hint, { sides = 10, z = false } = {}) { const g = k.cyl(mm(r), mm(r), mm(h), hint, sides).geometry; return k.many(z ? g.translate(0, mm(-h / 2), 0).rotateX(Math.PI / 2) : g, at.map(p => p.slice(0, 3).map(mm)), hint); }
/** Thin rods between two points, as one mesh: stays, levers, rods of keys. */
const rods = (k, list, r = 2.5, hint = M.brass) => k.weld(k.group(list.map(([a, b]) => k.bar(a.map(mm), b.map(mm), mm(r), hint, 5))), hint);
/** Upright piston valves with their caps and buttons. at: [x, z] of each. */
function pistons(k, at, low, high, { r = 14, lift = 20, metal = M.brass } = {}) {
  const on = y => at.map(([x, z = 0]) => [x, y, z]);
  return [cans(k, on(low), high - low, r, metal, { sides: 12 }), cans(k, [...on(low - 4), ...on(high - 5)], 9, r + 1.8, STEEL), cans(k, on(high), lift, 2.6, STEEL, { sides: 5 }), cans(k, on(high + lift), 4, 8.5, M.pearl, { sides: 8 })];
}
/** Rotary valves with the axis to the viewer, and the flat levers that turn them. levers: [[from, to], ...], the finger plate is at the end. */
const rotors = (k, at, r, depth, levers = []) => [cans(k, at, depth, r, M.brass, { z: true }), cans(k, at, depth + 7, r * .62, STEEL, { sides: 8, z: true }), ...(levers.length ? [rods(k, levers, 2.5, STEEL), k.many(k.box(mm(13), mm(4), mm(30), STEEL), levers.map(l => l[1].map(mm)), STEEL)] : [])];
/** A slide: a narrow U of tube from a valve and back. a: where it leaves, far: how far it goes, off: from its first leg to the second one. */
const loop = (a, far, off, r = 6.2, hint = M.brass) => { const b = plus(a, far), q = Math.hypot(...off) / 2; return tube(wayIn(4, a, [...b, q], [...plus(b, off), q], plus(a, off)), r, hint, 6); };
/** A cord that hangs down and ends in a tassel. */
const tassel = (k, [x, y, z], l, hint = CORD) => k.weld(k.group(k.bar([x, y, z].map(mm), [x, y - l, z].map(mm), mm(2), hint, 4), k.at(k.cyl(mm(11), mm(5), mm(42), hint, 8), mm(x), mm(y - l - 40), mm(z))), hint);
const finger = (x, y, z) => tube(arc([x, y, z], 10, 0, 2 * Math.PI, 8), 1.8, STEEL, 4);

// ---- Trumpets and cornets with pistons. The lips are at 0, 0, 0 or a little beside it. ----

function trumpet(k) {
  return [cup(k, [0, 0, 16], [1, 0, 0], SMALL), tube(way([50, 0, 16], [425, 0, 16, 30], [425, -60, 16, 30], [285, -60, 6]), 6.4), tube(way([205, -60, -4], [88, -60, -16, 30], [88, 0, -16, 30], [236, 0, -16]), [[0, 6.4], [1, 8]]), bell([235, 0, -16], [1, 0, 0], [300, 8, 61.5]),
    ...pistons(k, [[215], [245], [275]], -98, 28), loop([287, -20, 0], [100, 0, 0], [0, -28, 0], 6.2, STEEL), loop([203, -20, 0], [-62, 0, 0], [0, -28, 0], 6.2, STEEL), loop([245, -20, 13], [0, 0, 42], [0, -28, 0]), finger(345, -5, 0), rods(k, [[[335, 0, 16], [335, 0, -16]], [[130, -60, -10], [130, 0, 16]]])];
}
function piccolo(k) {
  return [cup(k, [0, 0, 14], [1, 0, 0], SMALL, M.silver), tube(way([50, 0, 14], [230, 0, 14, 26], [230, -52, 14, 26], [205, -52, 6]), 6, M.silver), tube(way([108, -20, -8], [78, -20, -14, 19], [78, 18, -14, 19], [190, 18, -14]), [[0, 6], [1, 7.5]], M.silver), bell([190, 18, -14], [1, 0, 0], [210, 7.5, 50.5], M.silver),
    ...pistons(k, [[120], [146], [172], [198]], -95, 14, { r: 12.5, metal: M.silver }), loop([208, -34, 0], [98, 0, 0], [0, -30, 0], 6, STEEL), loop([110, -46, 0], [-42, 0, 0], [0, -26, 0], 6, STEEL), finger(245, -20, 0)];
}
function cornet(k) {
  return [cup(k, [0, 0, 14], [1, 0, 0], [12.5, 4.5, 50]), tube(way([42, 0, 14], [294, 0, 14, 50], [294, -102, 14, 50], [66, -102, 14, 28], [66, -45, 14, 28], [136, -45, 6]), [[0, 5.5], [.5, 6.6], [1, 6.6]]), tube(way([150, -44, -12], [122, -44, -14, 13], [122, -88, -16, 20], [14, -88, -16, 55], [14, 24, -16, 55], [150, 24, -16]), [[0, 6.6], [.6, 9], [1, 11]]), bell([150, 24, -16], [1, 0, 0], [225, 11, 62.5], M.brass, { rows: 6 }),
    ...pistons(k, [[146], [175], [204]], -88, 36), loop([215, -30, 0], [122, 0, 0], [0, -26, 0], 6.2, STEEL), loop([135, -4, 0], [-42, 0, 0], [0, -26, 0], 6.2, STEEL), loop([175, -20, 13], [0, 0, 36], [0, -26, 0]), finger(255, -16, 0)];
}
function flugelhorn(k) {
  return [cup(k, [0, 0, 0], [1, 0, 0], [13, 4.8, 58]), tube([[48, 0, 0], [190, 0, 0]], 6.4), tube(way([258, 0, 0], [424, 0, 0, 53], [424, -107, 0, 53], [82, -107, -6, 71], [82, 36, -34, 71], [200, 36, -34]), [[0, 6.6], [.35, 8], [.7, 12], [1, 18]]), bell([200, 36, -34], [1, 0, 0], [290, 18, 76]),
    ...pistons(k, [[200], [228], [256]], -70, 52, { r: 13 }), loop([190, -14, 16], [0, -66, 0], [20, 0, 0]), loop([246, -14, 16], [0, -112, 0], [24, 0, 0]), rods(k, [[[130, -107, -2], [130, 30, -30]]])];
}
function mellophone(k) {
  return [cup(k, [0, 0, 18], [1, 0, 0], SMALL), tube(way([50, 0, 18], [330, 0, 18, 38], [330, -76, 18, 38], [256, -76, 6]), 6.4), tube(way([180, -84, -8], [52, -84, -28, 56], [52, 30, -28, 56], [190, 30, -28]), [[0, 7], [.5, 13], [1, 22]]), bell([190, 30, -28], [1, 0, 0], [298, 22, 134], M.brass, { power: .85, sides: 20 }),
    ...pistons(k, [[190], [220], [250]], -108, 34, { r: 14 }), loop([262, -26, 0], [96, 0, 0], [0, -28, 0], 6.2, STEEL), loop([178, -26, 0], [-56, 0, 0], [0, -28, 0], 6.2, STEEL), loop([220, -26, 13], [0, 0, 40], [0, -28, 0]), finger(310, -10, 0)];
}
/** The German form: a wide flat loop with rotary valves in the middle. */
function bassTrumpet(k) {
  const at = [256, 294, 332, 370].map(x => [x, 0, 0]);
  return [cup(k, [0, 0, 0], [1, 0, 0], LARGE), tube([[54, 0, 0], [246, 0, 0]], 6.6), tube(way([380, 0, 0], [535, 0, 0, 46], [535, -92, 0, 46], [68, -92, -6, 70], [68, 48, -26, 70], [260, 48, -26]), [[0, 6.6], [.5, 8], [.8, 11], [1, 13]]), bell([260, 48, -26], [1, 0, 0], [420, 13, 98]),
    ...rotors(k, at, 17, 30, at.map(([x], i) => [[x, -8, 20], [x - 10, -72 - (i % 2) * 2, 26]])), loop([244, 14, 8], [-120, 0, 0], [0, -40, 0]), loop([382, 14, 10], [100, 0, 0], [0, -46, 0]), loop([318, -16, 6], [0, -42, 0], [30, 0, 0]), rods(k, [[[470, 0, 0], [470, 48, -26]], [[160, -92, -8], [160, 48, -26]]])];
}

// ---- Trumpets and horns without valves ----

function naturalTrumpet(k) {
  return [cup(k, [0, 0, 9], [1, 0, 0], [15, 4.8, 62]), tube(way([54, 0, 9], [650, 0, 9, 56], [650, -112, 0, 56], [96, -112, -4, 56], [96, 0, -10, 56], [430, 0, -10]), 6), bell([430, 0, -10], [1, 0, 0], [333, 7, 56.5]), k.at(k.ball(mm(15), M.gold, 10), mm(560), 0, mm(-10)),
    garland([763, 0, -10], [333, 7, 56.5], .7, 26, M.gold), tube([[190, 0, 0], [198, 0, 0], [282, 0, 0], [290, 0, 0]], [[0, 12], [.1, 20], [.9, 20], [1, 12]], CORD, 10), tassel(k, [215, -10, 16], 60), tassel(k, [245, -10, 16], 85), rods(k, [[[150, -112, -4], [150, 0, 0]], [[600, -112, 0], [600, 0, 9]]])];
}
function bugle(k) {
  return [cup(k, [0, 0, 12], [1, -.06, 0], SMALL), tube(way([48, -2, 12], [372, -30, 12, 36], [372, -104, 8, 36], [62, -104, -4, 52], [62, 2, -14, 52], [215, 2, -14]), [[0, 5.5], [.5, 8], [1, 14]], M.copper), bell([215, 2, -14], [1, 0, 0], [215, 14, 60], M.copper, { power: .8 }),
    garland([430, 2, -14], [215, 14, 60], .8, 24, M.brass), tube([[150, 0, -4], [156, 0, -4], [204, -1, -4], [210, -1, -4]], [[0, 14], [.1, 23], [.9, 23], [1, 14]], CORD, 10), tassel(k, [165, -14, 18], 78), tassel(k, [188, -14, 18], 100), tube([[52, -2, 12], [70, -4, 12]], 7.5)];
}
/** The keys lie on the open side of the loop, and their long levers cross it to one place for the fingers. */
function keyedTrumpet(k) {
  const keys = [[112, 0, 29], [282, 0, 31], [120, -66, 24], [268, -66, 24]], meet = [[176, 2, 40], [214, 2, 40], [186, -6, 40], [204, -6, 40]];
  return [cup(k, [0, 0, -20], [1, 0, 0], [15, 4.6, 60]), tube(way([50, 0, -20], [340, 0, -20, 33], [340, -66, -16, 33], [70, -66, -10, 33], [70, 0, -5, 33], [340, 0, -2, 33], [340, -66, 3, 33], [70, -66, 14, 33], [70, 0, 20, 33], [205, 0, 20]), [[0, 5.5], [.6, 6.5], [1, 9]]), bell([205, 0, 20], [1, 0, 0], [210, 9, 65.5]),
    cans(k, keys, 7, 13, STEEL, { z: true }), rods(k, keys.map((p, i) => [plus(p, [0, 0, 5]), meet[i]]), 3.2, STEEL), k.many(k.box(mm(9), mm(20), mm(4), STEEL), meet.map(p => p.map(mm)), STEEL), rods(k, [[[96, -66, -14], [96, 0, -20]], [[315, -66, -14], [315, 0, -20]]])];
}
function postHorn(k) {
  const c = [100, 26, 0], R = 66, z = i => 9 - 18 * i / 26, ring = arc(c, R, rad(241), rad(675), 26).map((p, i) => [p[0], p[1], z(i)]), out = ring.at(-1);
  return [cup(k, [-26, 14, 9], [.9, -.42, 0], [12, 3.6, 46]), tube([[12, -4, 9], ...ring], [[0, 4.5], [.6, 6.5], [1, 9]]), bell(out, [.71, .7, 0], [165, 9, 37], M.brass, { power: .6 }), tube(arc([...c.slice(0, 2), 0], R, rad(246), rad(304), 6), 15, CORD), tassel(k, [92, -52, 0], 52), tassel(k, [110, -52, 0], 76)];
}

/** The round horns: a hoop with a wide bell. The path runs from the lips down the left side and round to the bell at the right. */
const HOOP = 158, BELL = [.755, .656, 0], LIPS = [-170, 276, 100], INTO = unit([.2, -.88, -.43]), round = (r, a, b, z = 0) => arc([0, 0, z], r, rad(a), rad(b), Math.round(Math.abs(b - a) / 17));
function naturalHorn(k) {
  const crook = round(112, 180, 560, 20), over = [580, 600, 620, 640].map((a, i) => { const r = 112 + 46 * (i + 1) / 5; return [r * Math.cos(rad(a)), r * Math.sin(rad(a)), 20 - 4 * (i + 1)]; });
  return [cup(k, LIPS, INTO, FUNNEL), tube([plus(LIPS, INTO, 56), [-140, 130, 34], [-116, 50, 22], ...crook, ...over, ...round(HOOP, 660, 1031)], [[0, 4.5], [.1, 6], [.5, 7], [.85, 13], [1, 19]]), bell([104, -119, 0], BELL, [310, 19, 142], M.brass, { power: .85, sides: 20 }),
    tube(way([-80, -78, 18], [-40, -46, 9, 26], [-40, 66, 9, 40], [44, 66, 9, 40], [44, -46, 9, 26], [84, -74, 18]), 6.5, STEEL), rods(k, [[[-156, -10, 0], [-112, -10, 20]], [[156, 20, 0], [110, 20, 20]], [[-20, 156, 0], [-20, 110, 20]]])];
}
function frenchHorn(k) {
  const at = [[-62, -40], [-28, -18], [6, 4], [44, 30]].map(([x, y]) => [x, y, 8]);
  return [cup(k, LIPS, INTO, FUNNEL), tube(points([plus(LIPS, INTO, 56), [-164, 130, 34], [-176, 50, 22], [-166, -40, 20], [-118, -112, 22], [-34, -132, 20], [40, -96, 14], [70, -30, 10], [52, 26, 8]], 14), [[0, 4.5], [.4, 6.5], [1, 6.5]], M.brass, 6), tube(points([[56, 34, 2], [92, 66, 2], [70, 108, 2], ...round(128, 78, 214, 2), [-104, -106, 3], [-70, -138, 4]], 13), 7, M.brass, 6), tube(round(HOOP, 310, 671), [[0, 7], [.5, 10], [1, 19]]), bell([104, -119, 0], BELL, [320, 19, 150], M.brass, { power: .85, sides: 20, rows: 6 }),
    ...rotors(k, at, 18, 30, [0, 1, 2].map(i => [[at[i][0], at[i][1], 26], [-150 + i * 8, -88 + i * 24, 30]])), loop([-74, -20, 16], [-20, 118, 0], [26, 10, 0]), loop([-26, 4, 18], [-22, 124, 0], [28, 8, 0]), loop([18, 24, 16], [-18, 112, 0], [28, 6, 0]), loop([-56, -50, 14], [40, -66, 0], [30, 16, 0]), loop([-18, -28, 14], [44, -74, 0], [30, 16, 0])];
}

// ---- Upright ones: saxhorns with the valves on top, the tuba, the oval of Wagner. The lips are behind them. ----

/** Tenor horn, baritone, euphonium. w: from the bell branch to the other branch, top: how high that one goes, caps: height of the valve caps, fat: radii at the neck of the bell, the bottom bow and the top bow. */
function saxhorn(k, { h, rim, w, top, caps, fat: [a, b, c], long, lips, metal = M.silver, four = false }) {
  const low = b + 1, B = w * .48, L = h * .5, x = -w, v = [-.78, -.6, -.42].map(f => [f * w - (w < 150 ? 8 : 0), 32]), T1 = c + 1, m = -w * .46;
  return [cup(k, lips, [-.3, -.05, 1], [21, 7.5, 58]), bell([0, h - L, 0], [0, 1, 0], [L, a, rim], metal, { power: .75, sides: 16 }), tube(way([0, h - L, 0], [0, low, 0, B], [x, low, 0, B], [x, top - T1, 0, w * .26], [m, top - T1, 0, w * .26], [m, h * .4, 0]), [[0, a], [.35, b], [.75, c], [1, c * .75]], metal, 10),
    ...pistons(k, v, caps - long, caps, { r: 14, lift: 24, metal }), tube(way([v[2][0] + 10, caps - 55, 26], [-w * .1, caps - 40, -a - 6, 24], [lips[0] - 26, lips[1] - 6, -a - 14, 26], plus(lips, unit([-.3, -.05, 1]), 50)), 7, metal, 6),
    loop([v[0][0] - 8, caps - 70, 40], [0, -h * .3, 0], [26, 0, 0], 6.8, metal), loop([v[2][0] - 8, caps - 70, 40], [0, -h * .2, 0], [26, 0, 0], 6.8, metal), tube(way([v[1][0] - 12, caps - long, 24], [v[1][0] - 12, low + b + 34, 14, 28], [-w * .24, low + b + 34, 14, 28], [-w * .24, caps - long + 44, 14, 16], [v[2][0], caps - long + 44, 26]), c * .72, metal, 6),
    ...(four ? [k.bar([x - 18, h * .43, 32].map(mm), [x + 70, h * .43, 32].map(mm), mm(15), metal, 12), k.bar([x - 38, h * .43, 32].map(mm), [x - 18, h * .43, 32].map(mm), mm(7), M.pearl, 8)] : [])];
}
function tuba(k) {
  const at = [-118, -73, -28, 17].map(x => [x, 430, 62]);
  return [cup(k, [8, 690, -120], [0, 0, 1], DEEP), bell([95, 590, 0], [0, 1, 0], [410, 70, 212], M.brass, { power: .75, sides: 18, rows: 6 }), tube(way([95, 590, 0], [95, 60, 0, 140], [-185, 60, 0, 140], [-185, 680, 0, 72], [-41, 680, 0, 72], [-41, 170, 0, 39], [-119, 170, 10, 39], [-119, 400, 40]), [[0, 70], [.3, 57], [.58, 38], [.8, 27], [1, 14]], M.brass, 10),
    tube(way([8, 690, -66], [8, 690, 62, 34], [17, 450, 62]), 8.5, M.brass, 6), ...rotors(k, at, 21, 38, at.map(([x, y, z]) => [[x, y + 14, z + 26], [x - 34, y + 92, z + 20]])), loop([-134, 412, 66], [0, -190, 0], [34, 0, 0], 9), loop([-78, 412, 70], [0, -120, 0], [34, 0, 0], 9), loop([-22, 412, 66], [0, -240, 0], [36, 0, 0], 9)];
}
function wagnerTuba(k) {
  const at = [-50, -18, 14, 46].map(x => [x, 262, 22]), oval = [[-28, 588, 0], [42, 480, 0], [94, 370, 0], [116, 250, 0], [98, 120, 0], [20, 24, 0], [-70, 40, 0], [-122, 150, 0], [-128, 270, 0], [-104, 370, 0], [-52, 424, 0], [8, 410, 0], [48, 340, 0], [68, 240, 0], [52, 130, 0], [4, 78, 0], [-52, 94, 0], [-84, 170, 0], [-84, 230, 6], [-56, 262, 16]];
  return [cup(k, [84, 566, -104], [-.1, -.15, 1], FUNNEL), bell([-28, 588, 0], [-.5, .87, 0], [160, 36, 115], M.brass, { power: .6, rows: 5 }), tube(points(oval, 48), [[0, 36], [.18, 26], [.4, 16], [.55, 11], [1, 7]], M.brass, 8),
    tube(points([[78, 557, -48], [74, 545, 10], [48, 508, 46], [22, 440, 40], [28, 350, 32], [44, 280, 26]], 12), 6, M.brass, 6), ...rotors(k, at, 14.5, 30, at.slice(0, 3).map(([x], i) => [[x, 268, 42], [142 + i * 2, 316 - i * 26, 38]])), loop([-58, 250, 24], [0, -128, 0], [24, 0, 0]), loop([-10, 250, 30], [0, -92, 0], [24, 0, 0]), loop([-34, 274, 26], [0, 112, 0], [24, 0, 0]), loop([26, 250, 24], [0, -108, 0], [24, 0, 0])];
}
/** The ring lies on the left shoulder and passes under the right arm. The measures are places beside a player who stands at 0, 0. The model alone is turned a little, so that one sees the ring open. */
const ASIDE = .5, aside = ([x, y, z]) => [x * Math.cos(ASIDE) + z * Math.sin(ASIDE), y, z * Math.cos(ASIDE) - x * Math.sin(ASIDE)];
function sousaphone(k) {
  const C = [-16, 1172, 0], E1 = [.6, .8, 0], E2 = [.448, -.336, .828], N = [.66, -.5, -.56], on = (a, r = 360, off = 0) => plus(plus(plus(C, E1, r * Math.cos(rad(a))), E2, r * Math.sin(rad(a))), N, off), ring = (a, b, r, off) => Array.from({ length: Math.round((a - b) / 20) + 1 }, (_, i, n = Math.round((a - b) / 20)) => on(a + (b - a) * i / n, r, off)), v = [-62, -26, 10].map(x => [x, 214]);
  const o = k.group(cup(k, [0, 1555, 105], [0, -.1, 1], DEEP), tube([...ring(500, 380, 300, -40), ...ring(350, 0, 360)], [[0, 11], [.3, 22], [.7, 42], [1, 54]], M.brass, 10), tube(points([on(0), on(-12), [138, 1570, -165], [104, 1730, -232], [74, 1900, -228], [66, 2020, -160], [66, 2036, -100]], 9), [[0, 54], [1, 64]], M.brass, 10, false), hole(k, [[66, 2036, -110], [66, 2036, -96]], 61), bell([66, 2036, -105], [0, 0, 1], [250, 64, 330], M.brass, { power: 1.15, sides: 22, rows: 6 }),
    tube(points([[0, 1549, 164], [6, 1530, 225], [28, 1430, 262], [50, 1250, 250], [48, 1110, 232], [16, 1080, 218]], 8), 8.5, M.brass, 6), ...pistons(k, v, 960, 1100, { r: 15 }), loop([-74, 1060, 232], [-96, 52, 20], [0, -36, 0], 8.5, STEEL), loop([22, 1030, 222], [120, 42, 34], [0, -36, 0], 8.5, STEEL));
  return [k.turn(o, 0, ASIDE, 0)];
}
/** The bell looks over the left shoulder, the valves are in a tall frame of tubes between the knees. */
function cimbasso(k) {
  const at = [0, 1, 2, 3, 4].map(i => [148, -216 - 45 * i, 0]);
  return [cup(k, [0, 0, 0], [1, -.05, 0], DEEP), tube(way([54, -3, 0], [78, -4, 0, 20], [78, -216, 0, 26], [140, -216, 0]), 8, M.brass, 6), ...rotors(k, at, 20, 42, at.map(([x, y]) => [[x, y, 26], [x + 44, y + 20, 62]])), tube(wayIn(4, [140, -396, 0], [78, -396, 0, 30], [78, -960, 0, 70], [220, -960, 0, 70], [220, -145, 0, 40], [-190, -145, -250, 38], [-190, -69, -255, 38], [-60, -69, -255]), [[0, 8.5], [.6, 10], [1, 14]]), bell([-62, -69, -255], [1, 0, 0], [420, 14, 135]),
    ...[[[146, -306, 12], [106, -306, 12, 12], [106, -826, 12, 14], [134, -826, 12, 14], [134, -396, 12]], [[158, -396, 0], [158, -700, 0, 15], [188, -700, 0, 15], [188, -351, 0, 12], [150, -351, 0]], [[150, -216, 0], [150, -128, 0, 17], [184, -128, 0, 17], [184, -261, 0, 12], [150, -261, 0]]].map(p => tube(wayIn(3, ...p), 7.5, STEEL, 6)), k.bar([149, -1215, 0].map(mm), [149, -962, 0].map(mm), mm(4), STEEL, 6), rods(k, [[[78, -470, 0], [220, -470, 0]], [[78, -880, 0], [220, -880, 0]], [[-70, -145, -178], [-70, -69, -255]]], 3)];
}

// ---- Trombones ----

/** A place on a trombone. x: along it, s: in the plane of the slide, b: in the plane of the bell part. At rest it lies turned about its length, so that one sees both tubes of the slide; UP turns it into the hands. */
const place = (x, s, b = 0) => [x, -.8 * s + .6 * b, -.6 * s - .8 * b], UP = .404;
/**
 * The slide goes to the front and is drawn out a little, as in the third position. slide: from the lips to its bow when it is pushed in, gap: between its tubes, back: from the lips to the bow behind the head,
 * w: between the two tubes of the bell part, front: from the lips to the rim. valves: rotary valves with their coils inside the bow behind the head. long: the bow goes round twice, and the coils lie under the bell.
 * old: stays of flat metal and a garland. weight: the counterweight in the bow. outer: the metal of the slide that moves.
 */
function trombone(k, { slide, gap, back, w, front, rim, neck = 10, r = 7.2, out = 110, valves = 0, long = false, old = false, weight = false, mouthpiece = LARGE, inner = STEEL, outer = STEEL }) {
  const at = place, X = slide + out, from = 78 + out, L = front * .95, size = [L, neck, rim], power = old ? .55 : .75, turnBack = (x0, x1, s, b0, b1) => tube(way(at(x0, s, b0), [...at(x1, s, b0), (b1 - b0) * .45], [...at(x1, s, b1), (b1 - b0) * .45], at(x0, s, b1)), r * .95, M.brass, 6);
  const coil = (o, i) => tube(way(at(-46, gap + o, 8), [...at(-back + 34 + i * 26, gap + o, 8), w * .32], [...at(-back + 34 + i * 26, gap + o, w - 22), w * .32], [...at(-70, gap + o, w - 22), w * .2], at(-70, gap + o, 26)), r * .95, M.brass, 6);
  return [cup(k, [0, 0, 0], [1, 0, 0], mouthpiece), tube(way(at(from, 0), [...at(X, 0), gap / 2], [...at(X, gap), gap / 2], at(from, gap)), r + .9, outer, 6), rods(k, [[at(48, 0), at(from + 8, 0)], [at(34, gap), at(from + 8, gap)]], r - .4, inner),
    tube(way(at(36, gap), [...at(-back, gap), w / 2], [...at(-back, gap, w), w / 2], at(front - L, gap, w)), [[0, r], [.6, r + 1.4], [1, neck]]), bell(at(front - L, gap, w), [1, 0, 0], size, M.brass, { power, sides: 18 }),
    old ? k.weld(k.group([44, from + 14].map(x => k.at(k.turn(k.box(mm(16), mm(gap), mm(2)), Math.atan2(.6, .8), 0, 0), ...at(x, gap).map(mm)))), STEEL) : rods(k, [[at(60, 0), at(60, gap)], [at(from + 14, 0), at(from + 14, gap)]], 4, STEEL), rods(k, [[at(-back * .3, gap), at(-back * .3, gap, w)], [at(-back * .8, gap), at(-back * .8, gap, w)]], 3, STEEL),
    ...(old ? [garland(at(front, gap, w), size, power, 26, M.gold)] : [k.bar(at(X, gap / 2).map(mm), at(X + 16, gap / 2).map(mm), mm(6), M.rubber, 6)]),
    ...(weight ? [k.bar(at(-back + 26, gap - 13, w / 2).map(mm), at(-back + 26, gap + 13, w / 2).map(mm), mm(17), shade(M.brass, .08), 14)] : []),
    ...Array.from({ length: valves }, (_, i) => k.bar(at(-40 - i * 46, gap - 17, i * 3).map(mm), at(-40 - i * 46, gap + 17, i * 3).map(mm), mm(18), STEEL, 14)),
    ...(long ? [turnBack(-96, -back + 26, gap, 26, w - 26), turnBack(-86, 236, gap + 9, 24, 62), turnBack(-40, 206, gap - 9, 42, 84)] : Array.from({ length: valves }, (_, i) => coil(i ? 15 : -15, i)))];
}

// ---- Of wood, horn and bronze ----

/** Two bronze tubes in an S that also leaves its plane. The plate at the end looks to the front, high over the head. */
function lur(k) {
  const path = points([[0, 0, 0], [12, -70, 70], [60, -240, 230], [170, -360, 300], [300, -330, 230], [395, -180, 110], [436, 60, 10], [428, 280, -50], [372, 480, -70], [262, 640, -50], [170, 740, -6], [140, 780, 20]], 44), end = [128, 796, 34], r = through([[0, 8], [.3, 11], [1, 27]]);
  return [cup(k, [0, 0, -8], [.12, -.6, .8], [15, 8, 30], M.bronze), tube(path, [[0, 8], [.3, 11], [1, 27]], M.bronze), turned(k, [[0, 0], [128, 0], [132, 6], [128, 12], [40, 14], [34, 8], [0, 8]].map(p => p.map(mm)), end.map(mm), [0, 0, 1], shade(M.bronze, .1), 28), hole(k, [end, plus(end, [0, 0, 8])], 30), k.many(k.ball(mm(15), M.bronze, 8), arc(plus(end, [0, 0, 13]), 84, 0, 2 * Math.PI * 7 / 8, 7).map(p => p.map(mm)), M.bronze),
    ...[.3, .52, .76].map(t => { const i = Math.round(t * 44); return tube([path[i - 1], path[i]], r(t) + 3.5, shade(M.bronze, .14)); })];
}
function shofar(k) {
  const path = points([[0, 150, 0], [110, 86, 0], [215, 34, 0], [310, 34, 0], [385, 92, 0], [416, 190, 0], [410, 262, 0]], 26), flat = o => { o.geometry.scale(1, 1, .74); return o; };
  return [flat(tube(path, [[0, 9], [.3, 14], [.6, 25], [.85, 34], [1, 40]], shade(M.cane, -.3), 12)), flat(hole(k, path, 34)), flat(tube(path.slice(0, 5), [[0, 9.6], [1, 12.4]], shade(M.cane, -.05), 12))];
}
/** Eight flat faces under black leather: each face has its own normal. */
function cornett(k) {
  const path = points([[-70, 552, 0], [-20, 430, 0], [12, 290, 0], [6, 150, 0], [-52, 0, 0]], 16), leather = shade(M.black, .17), body = tube(path, [[0, 8.5], [1, 19]], leather); body.geometry = body.geometry.toNonIndexed(); body.geometry.computeVertexNormals();
  const holes = [398, 366, 334, 262, 230, 198].map(y => { const i = path.findIndex(p => p[1] < y), a = path[i - 1], b = path[i]; return [a[0] + (b[0] - a[0]) * (a[1] - y) / (a[1] - b[1]), y, 8.6 + 9.4 * (1 - y / 560)]; }), r = through([[0, 8.5], [1, 19]]);
  return [body, cans(k, holes, 5, 5.4, M.ivory, { z: true }), cans(k, holes, 7, 3.4, M.hollow, { z: true, sides: 8 }), cup(k, [-84, 584, 0], [.42, -.91, 0], [9, 4.5, 34], M.ivory), ...[[0, 1], [3, 4], [7, 8], [15, 16]].map(([a, b]) => tube(path.slice(a, b + 1).map((p, i, all) => (a && b < 16 ? plus(p, plus(all[0], all[1], -1).map(v => v * .28), i ? 1 : -1) : p)), r((a + b) / 32) + 2, M.silver)), hole(k, path, 16)];
}
function serpent(k) {
  const px = [[925, 67], [955, 67], [983, 72], [991, 85], [980, 99], [945, 103], [905, 104], [882, 111], [877, 124], [886, 138], [920, 143], [965, 143], [997, 149], [1006, 168], [994, 187], [950, 193], [905, 200], [872, 226], [860, 268], [876, 308], [920, 332], [965, 326], [998, 296], [1003, 262], [998, 236]], s = 2.65, P = ([x, y], z = 0) => [(x - 930) * s, (347 - y) * s, z], path = points(px.map(p => P(p)), 62);
  return [cup(k, [-118, 784, -190], [0, -.1, 1], [18, 7, 46], M.ivory), tube(points([[-118, 780, -150], [-118, 770, -90], [-110, 754, -30], [-68, 744, 0], P([925, 67])], 14), [[0, 7], [1, 13]]), tube(path, [[0, 19], [.35, 27], [.7, 40], [1, 50]], M.black, 10), tube(path.slice(-3), 53, M.brass, 14), hole(k, path, 45), tube([P([912, 67]), P([938, 67])], 21),
    ...[[[996, 150], [1006, 164], [1002, 179]], [[912, 199], [893, 208], [879, 220]]].map((three, i) => cans(k, three.map(p => P(p, 27 + i * 6)), 8, 7, M.ivory, { z: true, sides: 8 })), cans(k, [P([861, 256], 36), P([866, 290], 39), P([888, 316], 41)], 8, 17, M.brass, { z: true }), rods(k, [[P([930, 70]), P([930, 104])], [P([932, 104]), P([932, 143])], [P([934, 143]), P([934, 193])]], 3)];
}
function ophicleide(k) {
  const keys = [[115, 17], [205, 20], [295, 23], [390, 25], [485, 27], [585, 29], [690, 30]], bore = y => 25 + 25 * y / 760, curl = arc([104, 850, -10], 38, rad(180), rad(-270), 20).map((p, i) => [p[0], p[1], -20 + i]);
  return [cup(k, [236, 800, 0], [-.86, .3, 0], LARGE), bell([0, 758, 0], [0, 1, 0], [312, 50, 103.5], M.brass, { power: .6 }), tube(way([0, 758, 0], [0, 40, 0, 33], [66, 40, 0, 33], [66, 760, -10], ...curl, [150, 872, 0], [186, 822, 0]), [[0, 50], [.36, 27], [.44, 19], [.8, 9], [1, 6.5]], M.brass, 10),
    k.many(k.cyl(1, 1, 1, M.brass, 12).geometry.rotateX(Math.PI / 2), keys.map(([y, r]) => [0, mm(y), mm(bore(y) + 2), 0, mm(r), mm(r), mm(7)]), shade(M.brass, .1)), rods(k, [[[30, 110, 34], [30, 420, 46]], [[34, 330, 42], [34, 700, 54]], ...keys.map(([y], i) => [[0, y, bore(y) + 9], [i < 4 ? 30 : 34, y, bore(y) + 5]])], 2.6, STEEL), rods(k, [[[0, 330, 0], [66, 330, 0]], [[0, 700, 0], [66, 700, 0]]], 4)];
}
/** Three parts of spruce with a wrap of rattan. It lies on the floor; the player lifts the thin end. */
function alphorn(k) {
  const bend = arc([2850, 460, 0], 410, rad(-90), rad(-20), 9), pipeLine = [[0, 14, 0], [900, 21, 0], [1900, 34, 0], [2560, 46, 0], ...bend, [3282, 440, 0]], bore = [[0, 13], [.3, 23], [.75, 46], [.88, 66], [1, 108]], wrap = shade(M.cane, -.2), y = x => 14 + 33 * x / 2560, r = x => 13 + 35 * x / 2560, end = pipeLine.at(-1), out = unit(plus(end, pipeLine.at(-2), -1));
  return [cup(k, [-34, 14, 0], [1, 0, 0], [14, 8, 40], M.boxwood), tube(pipeLine, bore, M.spruce, 12), tube([plus(end, out, -14), plus(end, out, 3)], 114, M.boxwood, 16), k.bar(plus(end, out, 2).map(mm), plus(end, out, 5).map(mm), mm(98), M.hollow, 16), ...[1050, 2080].map(x => tube([[x - 45, y(x - 45), 0], [x + 45, y(x + 45), 0]], r(x) + 6, STEEL, 12)),
    k.turn(k.many(k.cyl(1, 1, 1, wrap, 10), [170, 460, 750, 1350, 1640, 2360, 2640].map(x => [mm(y(x)), mm(-x), 0, 0, mm(r(x) + 2.5), mm(34), mm(r(x) + 2.5)]), wrap), 0, 0, Math.PI / 2), k.at(k.box(mm(60), mm(26), mm(150), M.walnut), mm(3060), 0, 0)];
}

/** Where the face of the figure is at the height of the mouth. There a mouthpiece touches it, and does not sink into it. */
const FACE = .123;
/** The hold: the mouthpiece meets the mouth. turn: first about the long axis x, then up or down, then about the upright axis. lips, hands: points of the model. */
function held(at, { how = 'sit', turn = [0, 0, 0], lips, hands = [], ...more }) {
  const e = new T.Euler(...turn, 'YZX').reorder('XYZ'), to = p => new T.Vector3(...plus(p, at).map(mm)).applyEuler(e), o = new T.Vector3(0, BODY[how].mouth[1], FACE).sub(to(lips));
  return { how, turn: [e.x, e.y, e.z], at: o.toArray(), hands: hands.map(h => h && to(h).add(o).toArray()), ...more };
}
/** at: how the model moves, so that it stands on the floor over the middle. */
const item = (make, at, hold) => ({ make: k => k.group(k.at(k.group(make(k)), ...at.map(mm))), hold: held(at, hold) });
/** The flat ones point to the front, and a little down. roll: about their own axis. FLAT: with the front of the model up, as one holds the ones with levers. */
const ahead = (down, roll = 0) => [roll, -Math.PI / 2, -down], FLAT = -1.15;

/** The bell looks back over the right thigh with the right hand in it. The left hand is at the levers, or at the hoop. */
const HORN = { turn: [.433, 2.72, -.975], lips: LIPS, hands: [[326, 60, 0], [-150, -60, 10]], elbows: [[-1, -.4, -.3], [.8, -1, .1]] };

export default {
  lur: item(lur, [-221, 380, -109], { how: 'stand', lips: [0, 0, -16], hands: [[60, -240, 230], [395, -180, 110]] }),
  shofar: item(shofar, [-224, -6, 0], { how: 'stand', turn: ahead(-.5), lips: [0, 150, 0], hands: [[215, 34, 0]] }),
  cornett: item(cornett, [31, 8, 0], { how: 'stand', turn: [-.95, 0, 0], lips: [-84, 584, 0], hands: [[2, 230, 20], [-8, 366, 20]] }),
  serpent: item(serpent, [-10, 7, 70], { how: 'stand', lips: [-118, 784, -190], hands: [[-98, 368, 40], [196, 474, 34]] }),
  ophicleide: item(ophicleide, [-69, -15, 0], { turn: [-.07, 1.12, .12], lips: [236, 800, 0], hands: [[34, 330, 50], [34, 600, 50]] }),
  'natural-trumpet': item(naturalTrumpet, [-382, 135, 10], { how: 'stand', turn: ahead(0), lips: [0, 0, 9], hands: [[240, -50, 0]] }),
  trumpet: item(trumpet, [-268, 102, 8], { turn: ahead(.12), lips: [0, 0, 16], hands: [[245, 50, 14], [245, -60, -30]] }),
  'piccolo-trumpet': item(piccolo, [-200, 99, 14], { turn: ahead(.12), lips: [0, 0, 14], hands: [[160, 40, 14], [160, -60, -26]] }),
  'bass-trumpet': item(bassTrumpet, [-340, 101, 26], { turn: ahead(.12, FLAT), lips: [0, 0, 0], hands: [[310, -78, 40], [230, 48, -40]] }),
  cornet: item(cornet, [-187, 109, 12], { turn: ahead(.12), lips: [0, 0, 14], hands: [[175, 60, 14], [175, -50, -30]] }),
  flugelhorn: item(flugelhorn, [-245, 132, 34], { how: 'stand', turn: ahead(.12), lips: [0, 0, 0], hands: [[228, 76, 14], [228, -40, -30]] }),
  bugle: item(bugle, [-215, 154, 14], { how: 'stand', turn: ahead(-.05), lips: [0, 0, 12], hands: [[190, -90, 0]] }),
  'keyed-trumpet': item(keyedTrumpet, [-207, 79, -20], { how: 'stand', turn: ahead(.12, FLAT), lips: [0, 0, -20], hands: [[250, -70, 0], [196, 4, 54]] }),
  'post-horn': item(postHorn, [-130, 168, 9], { how: 'stand', turn: ahead(-.15), lips: [-26, 14, 9], hands: [[100, -40, 9]] }),
  'natural-horn': item(naturalHorn, [-125, 174, 0], HORN),
  'french-horn': item(frenchHorn, [-131, 174, 0], HORN),
  'wagner-tuba': item(wagnerTuba, [27, -1, 0], { turn: [0, .15, .12], lips: [84, 566, -104], hands: [[-125, 200, 10], [138, 286, 30]] }),
  mellophone: item(mellophone, [-244, 112, 28], { how: 'stand', turn: ahead(.05), lips: [0, 0, 18], hands: [[220, 54, 14], [220, -60, -30]] }),
  alphorn: item(alphorn, [-1678, 7, 0], { how: 'stand', turn: ahead(.49), lips: [-34, 14, 0], hands: [[330, 20, 0]] }),
  sackbut: item(k => trombone(k, { slide: 775, gap: 72, back: 330, w: 92, front: 300, rim: 53, neck: 7.5, r: 6, old: true, inner: M.brass, outer: M.brass }), [-277, 65, 76], { how: 'stand', turn: ahead(.12, UP), lips: [0, 0, 0], hands: [place(200, 36), place(46, 40)] }),
  'alto-trombone': item(k => trombone(k, { slide: 545, gap: 72, back: 245, w: 88, front: 270, rim: 91, r: 6.2, out: 90 }), [-199, 96, 92], { turn: ahead(.12, UP), lips: [0, 0, 0], hands: [place(182, 36), place(54, 40)] }),
  trombone: item(k => trombone(k, { slide: 800, gap: 84, back: 345, w: 118, front: 330, rim: 110, weight: true, outer: M.brass }), [-286, 106, 117], { turn: ahead(.12, UP), lips: [0, 0, 0], hands: [place(202, 42), place(54, 46)] }),
  'bass-trombone': item(k => trombone(k, { slide: 815, gap: 92, back: 360, w: 132, front: 330, rim: 120.5, neck: 12, r: 7.8, valves: 2 }), [-286, 115, 130], { turn: ahead(.12, UP), lips: [0, 0, 0], hands: [place(202, 46), place(54, 50)] }),
  'contrabass-trombone': item(k => trombone(k, { slide: 935, gap: 100, back: 460, w: 168, front: 330, rim: 127, neck: 14, r: 8.8, out: 60, valves: 2, long: true, mouthpiece: DEEP }), [-271, 106, 148], { turn: ahead(.12, UP), lips: [0, 0, 0], hands: [place(152, 50), place(44, 54)] }),
  cimbasso: item(cimbasso, [-78, 1215, 155], { turn: ahead(0), lips: [0, 0, 0], hands: [[190, -290, 84], [220, -450, -16]] }),
  'tenor-horn': item(k => saxhorn(k, { h: 521, rim: 105, w: 138, top: 330, caps: 338, long: 120, fat: [28, 19, 12], lips: [100, 330, -105] }), [17, -1, 3], { turn: [0, .2, .5], lips: [100, 330, -105], hands: [[-82, 378, 32], [-60, 60, 20]] }),
  'baritone-horn': item(k => saxhorn(k, { h: 592, rim: 105.5, w: 172, top: 486, caps: 392, long: 135, fat: [25, 18, 11.5], lips: [100, 400, -108] }), [35, 0, 4], { turn: [0, .2, .5], lips: [100, 400, -108], hands: [[-102, 432, 32], [-80, 90, 20]] }),
  euphonium: item(k => saxhorn(k, { h: 664, rim: 150, w: 214, top: 570, caps: 455, long: 165, fat: [43, 33, 18], lips: [105, 455, -125], four: true }), [51, 1, 0], { turn: [0, .2, .45], lips: [105, 455, -125], hands: [[-128, 492, 32], [-200, 230, 30]] }),
  tuba: item(tuba, [-35, -3, 0], { turn: [0, 0, -.36], lips: [8, 690, -120], hands: [[-104, 526, 100], [150, 420, 50]], elbows: [[-1, -.1, .9], [.7, -1, -.2]] }),
  sousaphone: item(sousaphone, [3, -819, -11], { how: 'stand', turn: [0, -ASIDE, 0], lips: aside([0, 1555, 105]), hands: [[-26, 1136, 218], [150, 1180, 290]].map(aside) }),
};
