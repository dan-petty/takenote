// Small models of the flutes, the recorders, the double reeds and the bagpipe, for the stage, the field and the range. Each stands upright on y = 0, with the mouth end on top and its front to +z.
// The measures are millimeters, from data/instruments/flutes-and-oboes.json. Each body type has one function that returns { make, hold }, so that the lips meet the same reed that is drawn.
import { T, mergeGeometries } from '../../core/kit.js';
import { M, shade } from '../../core/materials.js';
import { table } from '../build/doublereeds.js';
import { BODY } from '../build/player.js';
import { arc, pipe, skin } from '../build/shapes.js';

const mm = v => v / 1000, RAD = Math.PI / 180;
/** The rotation that turns the top of a model to `up` and its front to `front`. */
const basis = (up, front) => { const y = new T.Vector3(...up).normalize(), x = y.clone().cross(new T.Vector3(...front)).normalize(); return new T.Matrix4().makeBasis(x, y, x.clone().cross(y)); };
/** Puts a piece that stands on y = 0 at a point p (mm), with its top to `up`. */
const aim = (o, p, up, front = [0, 0, 1]) => { o.quaternion.setFromRotationMatrix(basis(up, front)); o.position.set(...p.map(mm)); return o; };
/** The hold from what one can see: tip: the point of the model that meets the lips, right and left: the middle of each hand, all in mm in the model; up and front: where the top and the front of the model look. */
function held(how, { tip, up, front, right, left, ...more }) {
  const m = basis(up, front), place = p => new T.Vector3(...p.map(mm)).applyMatrix4(m), at = new T.Vector3(...BODY[how].mouth).sub(place(tip));
  return { how, turn: new T.Euler().setFromRotationMatrix(m).toArray().slice(0, 3), at: at.toArray(), hands: [right, left].map(p => place(p).add(at).toArray()), ...more };
}
/** Moves a model over the middle of the floor, and its hold with it. by: [x, y, z] in mm. */
const moved = (by, { make, hold }) => ({ make: k => k.group(k.at(make(k), ...by.map(mm))), hold: { ...hold, at: new T.Vector3(...by.map(v => -mm(v))).applyEuler(new T.Euler(...hold.turn)).add(new T.Vector3(...hold.at)).toArray() } });
/** Straight down in front of the player. lean: 0 hangs down, 1 points forward. */
const down = lean => { const a = lean * Math.PI / 2; return { up: [0, Math.cos(a), -Math.sin(a)], front: [0, Math.sin(a), Math.cos(a)] }; };

/** A part from a lathe: pts [[height, diameter], ...] from the bottom to the top. */
const lathe = (k, pts, hint, sides = 14) => k.revolve([[0, mm(pts[0][0])], ...pts.map(([y, d]) => [mm(d / 2), mm(y)]), [0, mm(pts.at(-1)[0])]], { crease: .6 }, hint, sides);
/** The dark opening of a pipe, a little outside of its end so that both can be seen. */
const mouth = (k, y, d) => k.at(k.cyl(mm(d / 2), mm(d / 2), .0005, M.hollow, 12), 0, mm(y));
/** A round piece of the size 1 that looks to +z, without its back: 3 triangles for each of its sides. */
const stud = sides => mergeGeometries([new T.CylinderGeometry(.5, .5, 1, sides, 1, true).rotateX(Math.PI / 2).translate(0, 0, -.5), new T.CircleGeometry(.5, sides)]);
/** Round pieces on the surface of a pipe: holes, cups and posts. list: [[height, diameter, angle], ...], angle 0 is the front and 90 is +x. out: how far they stand out, deep: how long they are. */
const studs = (k, wide, list, hint, out = .5, deep = 3, sides = 10) => k.many(stud(sides), list.map(([y, d, a = 0]) => { const r = mm(wide(y) / 2 + out); return [Math.sin(a * RAD) * r, mm(y), Math.cos(a * RAD) * r, a * RAD, mm(d), mm(d), mm(deep)]; }), hint);
const holes = (k, wide, list) => studs(k, wide, list, M.hollow);
/** Rings around a pipe, all in one mesh: [[height, diameter, length], ...]. */
const rings = (k, list, hint, sides = 14) => k.many(k.cyl(.5, .5, 1, hint, sides), list.map(([y, d, l]) => [0, mm(y), 0, 0, mm(d), mm(l), mm(d)]), hint);
/** Keywork: cups [[height, diameter, angle]], rods [[from, to, angle]] with a post at each end, levers [[height, angle, height, angle, how far their end stands out]]. */
function keywork(k, wide, { cups, rods, levers = [], thin = 1.2, high = 4 }, hint = M.silver) {
  const on = (y, a, h) => { const r = mm(wide(y) / 2 + h); return [Math.sin(a * RAD) * r, mm(y), Math.cos(a * RAD) * r]; };
  return k.group(studs(k, wide, cups, hint, high, high - .6), k.weld(k.group(rods.map(([a, b, t]) => k.bar(on(a, t, high), on(b, t, high), mm(thin), hint, 5))), shade(hint, -.12)), studs(k, wide, rods.flatMap(([a, b, t]) => [[a, thin * 2.8, t], [b, thin * 2.8, t]]), hint, high + 1, high + 2, 5),
    levers.length && k.weld(k.group(levers.map(([a, s, b, t, end = high + 1]) => k.bar(on(a, s, high), on(b, t, end), mm(thin * 1.9), hint, 5))), hint));
}
/** A double reed on y = 0: a stem with thread and a flat fan of cane. */
const reed = (k, wide, long, stem) => k.group(k.cyl(mm(wide * .22), mm(wide * .2), mm(stem), M.felt, 6), k.at(k.extrude([[-.17, 0], [.17, 0], [.44, .5], [.5, 1], [-.5, 1], [-.44, .5]].map(([x, y]) => [mm(x * wide), mm(y * long)]), mm(wide * .22), M.cane), 0, mm(stem), 0));
/** A metal crook along points, with a reed on its end. */
function crook(k, pts, d, { wide, long, stem }, hint = M.silver) {
  const [a, b] = pts.slice(-2), dir = b.map((v, i) => v - a[i]); return k.group(k.tube(pts.map(p => p.map(mm)), mm(d / 2), hint, pts.length * 3, 6), aim(reed(k, wide, long, stem), b, dir, [0, 1, .01]));
}
/** The tip of a reed of this length at the end of a crook. */
const endOf = (pts, long) => { const [a, b] = pts.slice(-2), l = Math.hypot(...b.map((v, i) => v - a[i])); return b.map((v, i) => v + (v - a[i]) / l * long); };
/** A touch piece of brass with the shape of a fish tail, for the old oboes and basses. */
const fishtail = (k, y, z, s, hint = M.brass) => k.at(k.extrude([[-2, -34], [2, -34], [2.5, 12], [10, 24], [0, 19], [-10, 24], [-2.5, 12]].map(p => p.map(v => mm(v * s))), .002, hint), 0, mm(y), mm(z));

/** The beak of a recorder or a whistle: the back is cut away in a slant up to a thin edge at the front. */
function beak(k, from, to, d, tip, hint) {
  const R = d / 2, rows = [0, .2, .5, .8, 1].map(t => Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 2 * Math.PI, r = R * (1 - .12 * t); return [mm(Math.sin(a) * r), mm(from + (to - from) * t), mm(Math.max(Math.cos(a) * r, -R + (2 * R - tip) * Math.sin(t * Math.PI / 2)))]; }));
  return skin(rows, hint, { around: true, ends: true, flip: true });
}
/** The window under the beak with its ramp. */
const ramp = (k, y, d, wide, hint) => k.group(k.at(k.box(mm(wide), mm(wide * .5), mm(d * .5), M.hollow), 0, mm(y), mm(d * .25 + .5)), k.at(k.box(mm(wide * .9), mm(wide * 1.1), mm(d * .5), shade(hint, -.2)), 0, mm(y - wide * 1.1), mm(d * .25 + .2)));

/** A carved vine that winds around a pipe between two heights, with small leaves. turns: how often it goes around. */
function vine(k, wide, from, to, turns, hint) {
  const n = turns * 9, at = (i, out) => { const t = i / n, y = from + (to - from) * t, a = t * turns * 2 * Math.PI, r = mm(wide(y) / 2 + out); return [Math.sin(a) * r, mm(y), Math.cos(a) * r]; };
  return k.group(k.tube(Array.from({ length: n + 1 }, (_, i) => at(i, .2)), .0009, hint, n, 4), studs(k, wide, Array.from({ length: n - 2 }, (_, i) => [from + (to - from) * (i + 1.5) / n + (i % 2 ? 4 : -4), i % 3 ? 3.4 : 4.6, (i + 1.5) / n * turns * 360]), hint, .5, 1.5, 5));
}
/** A recorder in three joints. All sizes have the shape of an alto of 511 mm. carved: the color of a vine that is cut into the ivory. */
function recorder({ long, wood, trim, lean = .5, carved }) {
  const s = long / 511, of = pts => pts.map(p => p.map(v => v * s)), foot = of([[0, 38], [8, 42], [16, 38], [26, 31], [60, 33], [88, 40]]), body = of([[104, 28], [220, 30], [345, 34]]), head = of([[372, 42], [386, 36], [452, 38]]), wide = table([...foot, ...body, ...head]);
  return {
    make: k => k.group(lathe(k, foot, wood), rings(k, of([[88, 46, 16]]), trim), lathe(k, body, wood), rings(k, of([[345, 50, 27]]), trim), lathe(k, head, wood), beak(k, 452 * s, long, 38 * s, 10 * s, trim === wood ? shade(wood, .06) : trim), ramp(k, 432 * s, 38 * s, 14 * s, wood), mouth(k, -.4, 20 * s),
      holes(k, wide, of([[320, 8], [290, 8.5], [258, 8], [212, 8.5], [180, 8.5], [152, 6]]).concat([[146 * s, 5 * s, 24], [66 * s, 6 * s, 18], [66 * s, 5 * s, -6]])), carved && vine(k, wide, 30 * s, 400 * s, 7, carved)),
    hold: held('stand', { tip: [0, long - 5, 15 * s], ...down(lean), right: [-14, 172 * s, -44], left: [14, 172 * s + Math.max(82, 128 * s), -44] }),
  };
}
/** The common whistle: a metal tube of one width with a mouthpiece of plastic. */
function whistle({ long, d }) {
  const wide = () => d, y = long - 76;
  return { make: k => k.group(lathe(k, [[0, d], [y + 2, d]], M.brass, 12), mouth(k, -.4, d - 2), lathe(k, [[y, d + 4], [y + 5, d + 5], [y + 40, d + 4]], M.paint, 12), beak(k, y + 40, long, d + 4, 6, M.paint), ramp(k, y + 32, d + 4, 9, M.paint), holes(k, wide, [198, 176, 155, 128, 108, 82].map(q => [q, 7]))), hold: held('stand', { tip: [0, long - 5, 6], ...down(.5), right: [-14, 96, -40], left: [14, 182, -40] }) };
}
/** The slide whistle: a tube without holes, and a rod with a loop that moves the piston. out: how far the rod is pulled out. */
function slideWhistle({ long, d, out }) {
  const R = 13, low = 2 * R + out, top = low + long, tube = () => d, y = top - 84, loop = [...arc([0, R, 0], R - 1.6, Math.PI / 2, -Math.PI * 1.36, 18)].map(([x, q]) => [x, q, 0]);
  return {
    make: k => k.group(k.tube([[0, low + 30, 0], [0, low - 20, 0], [0, low - out * .7, 0], ...loop].map(p => p.map(mm)), .002, M.steel, 40, 6), lathe(k, [[low + 8, d], [y + 2, d]], M.nickel), lathe(k, [[low, d * .5], [low + 1.5, d + 3], [low + 5, d + 6], [low + 11, d + 6], [low + 15, d + 1]], M.white), lathe(k, [[y, d + 3], [y + 4, d + 6], [y + 40, d + 5]], M.white), beak(k, y + 40, top, d + 5, 7, M.white), ramp(k, y + 30, d + 5, 12, M.white), rings(k, [[y + 1, d + 7, 4]], shade(M.white, -.15))),
    hold: held('stand', { tip: [0, top - 5, 7], ...down(.42), right: [0, R + 6, -16], left: [14, low + long * .45, -40] }),
  };
}
/** The bass recorder of the Renaissance, with a cap on its head and a wooden barrel over its key. */
function bassRecorder() {
  const body = [[0, 64], [40, 57], [130, 50], [360, 44], [600, 46], [740, 55], [806, 62]], wide = table(body), barrel = () => 72;
  return {
    make: k => k.group(lathe(k, body, M.boxwood), mouth(k, -.4, 40), lathe(k, [[806, 66], [832, 66], [840, 58]], M.boxwood), rings(k, [[1, 66, 9], [797, 65, 9]], M.brass), lathe(k, [[120, 64], [128, 72], [252, 72], [260, 64]], shade(M.boxwood, -.12)), rings(k, [[116, 70, 7], [256, 70, 7]], M.brass), studs(k, barrel, [162, 218].flatMap(y => [-75, -25, 25, 75].flatMap(a => [[y, 8, a], [y + 12, 5, a], [y - 12, 5, a], [y, 5, a + 18], [y, 5, a - 18]])), M.hollow, .4, 3, 7), fishtail(k, 300, 30, 1.5),
      ramp(k, 722, 54, 20, M.boxwood), holes(k, wide, [[600, 9], [555, 9], [510, 9], [430, 9], [388, 9], [346, 9]])),
    hold: held('sit', { tip: [0, 832, -33], ...down(.36), right: [-20, 385, -52], left: [20, 560, -52] }),
  };
}
/** Pipes in two rows. The tops make one line and the longest pipe is on the right side of the player. */
function panpipes({ long, short, wide }) {
  const n = 7, d = wide / n, row = (count, z, shift) => Array.from({ length: count }, (_, i) => [-wide / 2 + d * (i + .5 + shift), long - (long - short) * (i + shift) / (n - 1), z]), all = [...row(n, d * .44, 0), ...row(n - 1, -d * .44, .5)], cane = shade(M.cane, -.1);
  return {
    make: k => k.group(k.many(k.cyl(.5, .5, 1, cane, 12), all.map(([x, l, z]) => [mm(x), mm(long - l), mm(z), 0, mm(d * .94), mm(l), mm(d * .94)]), cane), k.many(k.cyl(.5, .5, 1, M.hollow, 12), all.map(([x, , z]) => [mm(x), mm(long), mm(z), 0, mm(d * .7), mm(.6), mm(d * .7)]), M.hollow),
      k.many(k.cyl(.5, .5, 1, cane, 12), all.map(([x, l, z]) => [mm(x), mm(long - l * .45), mm(z), 0, mm(d), mm(2.5), mm(d)]), shade(cane, -.25)), k.at(k.box(mm(wide + 5), .011, .003, cane), 0, mm(long - 48), mm(d * .94)), k.at(k.box(mm(wide + 5.4), .005, .003, M.felt), 0, mm(long - 45), mm(d * .94 + 1)), k.at(k.box(mm(wide - 2 * d), .011, .003, cane), 0, mm(long - 48), mm(-d * .94))),
    hold: held('stand', { tip: [0, long + 3, -6], up: [0, .97, -.24], front: [0, .24, .97], right: [-wide / 2 - 14, long - 78, -6], left: [wide / 2 + 14, long - 66, -6] }),
  };
}
/** Two thin pipes from one mouth, not joined: the reeds are side by side and do not cross. spread: the angle of each pipe to the middle. */
function aulos({ long, d, spread }) {
  const a = spread * RAD, body = [[0, d], [long - 92, d], [long - 88, d + 4], [long - 70, d + 9], [long - 52, d + 2], [long - 48, d + 2], [long - 30, d + 8], [long - 12, d + 1], [long, d + 3]], wide = table(body), top = [11.5, long * Math.cos(a) + d * .5 * Math.sin(a)];
  const one = (k, s, list) => { const g = k.group(lathe(k, body, M.pear, 12), mouth(k, -.4, d - 5), rings(k, [[1, d + 1.5, 8], [long - 98, d + 2, 7], [long - 51, d + 4, 5]], M.bronze), holes(k, wide, list.map(y => [y, 6.5])), k.at(reed(k, 10, 24, 12), 0, mm(long))); g.rotation.z = s * a; g.position.set(mm(s * (top[0] + long * Math.sin(a))), mm(d / 2 * Math.sin(a)), 0); return g; };
  return { make: k => k.group(one(k, 1, [70, 100, 130, 160, 195, 225, 255]), one(k, -1, [45, 72, 99, 126, 153, 180, 207, 234, 261])), hold: held('stand', { tip: [0, top[1] + 30, 0], ...down(.72), right: [-15 - Math.sin(a) * 235, 165, -42], left: [15 + Math.sin(a) * 215, 185, -42] }) };
}
/** The sweet potato, with the spout up and the holes to the front. The thin tail is on the right side of the player. */
function ocarina({ long, d }) {
  const half = table([[-.5, .1], [-.44, .3], [-.3, .52], [-.1, .8], [.08, .97], [.2, 1], [.33, .93], [.43, .7], [.48, .42], [.5, .1]]), R = d / 2, xs = [-.5, -.47, -.4, -.28, -.14, 0, .12, .24, .34, .42, .47, .5], clay = M.copper, wide = x => half(x / long) * d;
  const top = R + 58, dots = (k, list) => k.weld(k.group(list.map(([x, y, q]) => { const r = wide(x) / 2 - 2, z = Math.sqrt(r * r - y * y), slope = (wide(x - 3) - wide(x + 3)) / 12; return aim(k.cyl(mm(q / 2), mm(q / 2), .003, M.hollow, 10), [x, R + y, z], [slope * r, y, z], [0, z, -y]); })), M.hollow);
  return {
    make: k => k.group(k.weld(k.group(skin(xs.map(t => Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 2 * Math.PI, r = half(t) * R; return [mm(t * long), mm(R + Math.cos(a) * r), mm(Math.sin(a) * r)]; })), clay, { around: true, ends: true, flip: true }),
      skin([[R + 6, 50, 22], [R + 20, 33, 17], [R + 32, 22, 12], [R + 44, 17, 9], [top, 16, 7]].map(([y, w, h]) => Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 2 * Math.PI; return [mm(34 + Math.sin(a) * w), mm(y), mm(Math.cos(a) * h)]; })), clay, { around: true, ends: true, flip: true })), clay), k.at(k.box(.016, .0006, .004, M.hollow), .034, mm(top), 0), dots(k, [[76, 0, 9], [60, -15, 11], [38, -20, 11], [14, -15, 10], [-14, 3, 11], [-35, -3, 10], [-54, -5, 9], [-71, -3, 7]])),
    hold: held('stand', { tip: [34, top - 3, 0], up: [0, .45, -.9], front: [0, .9, .45], right: [-66, 12, -26], left: [92, 14, -26] }),
  };
}

/** The hold of a flute, to the right side of the player. hole: the height of the mouth hole. The holes look up, so -x of the model is the side of the lips. */
const side = (hole, d, right, left) => held('sit', { tip: [-d * .55, hole, d * .4], up: [.95, .1, -.24], front: [0, .9, .43], right: [6, right, -d / 2 - 26], left: [-18, left, -d / 2 - 22], elbows: [[-.7, -1, -.1], [.4, -.3, .6]] });
/** The keys of the flutes of today. foot, top: the first and the last cup; d: their diameter. */
const FLUTE = [0, .055, .11, .18, .245, .305, .365, .425, .495, .555, .615, .675, .735, .795, .86, .92, .965], fluteKeys = (from, to, d) => ({ cups: FLUTE.map((t, i) => [from + (to - from) * t, i > 13 ? d * .65 : d * (i < 3 ? 1.04 : 1)]), rods: [[from - d * .5, from + (to - from) * .13, -62], [from + (to - from) * .16, from + (to - from) * .52, -62], [from + (to - from) * .54, to, -62], [from + (to - from) * .3, from + (to - from) * .85, 58]], levers: [[from + (to - from) * .5, 70, from + (to - from) * .44, 40], [from + (to - from) * .14, 74, from + (to - from) * .2, 40], [from + (to - from) * .33, 60, from + (to - from) * .33, 30], [from + (to - from) * .39, 60, from + (to - from) * .39, 30]], thin: Math.max(1, d * .085), high: d * .27 });
/** The lip plate: an oval shell over the front of the tube, with the mouth hole. turned: its angle from the front. */
function lipPlate(k, y, d, hint, turned = 0) { const o = k.ball(1, hint, 14); o.scale.set(mm(d * .72), mm(d * 1.25), mm(d * .5)); o.position.z = mm(d * .17); return k.at(k.turn(k.group(o, k.at(k.slab(mm(d * .56), .002, mm(d * .48), mm(d * .2), M.hollow, 3).rotateX(Math.PI / 2), 0, 0, mm(d * .67 - 1.4))), 0, turned * RAD, 0), 0, mm(y), 0); }
function flute({ long, d, hole, joints: [foot, head], cup, hands }) {
  const wide = () => d; return { make: k => k.group(lathe(k, [[0, d], [foot, d]], M.silver), mouth(k, -.4, d - 2), lathe(k, [[foot, d - .4], [head, d - .4]], M.silver), lathe(k, [[head, d], [long - 14, d], [long - 13, d + 1], [long - 3, d + 1], [long, d - 5]], M.silver), rings(k, [[1, d + 1.6, 4], [foot - 4, d + 2.2, 12], [head - 22, d + 2.6, 30]], shade(M.silver, -.08)), lipPlate(k, hole, d, M.silver), keywork(k, wide, fluteKeys(foot * .3, head - 34, cup))), hold: side(hole, d, ...hands) };
}
/** The small flute of wood, without a lip plate and without a foot joint. */
function piccolo({ long, hole }) {
  const body = [[0, 17], [170, 21]], head = [[178, 24], [long - 14, 24], [long - 3, 25], [long, 20]], wide = table([...body, ...head]), keys = fluteKeys(16, 160, 10);
  return { make: k => k.group(lathe(k, body, M.grenadilla), mouth(k, -.4, 11), lathe(k, head, M.grenadilla), rings(k, [[1, 18.5, 4], [164, 24.5, 15], [long - 16, 25, 3]], M.silver), holes(k, wide, [[hole, 11]]), keywork(k, wide, { ...keys, cups: keys.cups.filter((_, i) => i % 5 !== 1) })), hold: side(hole, 24, 52, 134) };
}
/** The flute of the baroque: a stick with thick rings of ivory and one key. */
function baroqueFlute({ long, hole }) {
  const foot = [[0, 25], [60, 26], [74, 30]], body = [[104, 23], [440, 27]], head = [[478, 29], [long - 32, 30]], wide = table([...foot, ...body, ...head]);
  return {
    make: k => k.group(lathe(k, foot, M.boxwood), mouth(k, -.4, 14), lathe(k, body, M.boxwood), lathe(k, head, M.boxwood), lathe(k, [[74, 32], [80, 37], [94, 37], [104, 27]], M.ivory), lathe(k, [[440, 31], [448, 38], [466, 38], [478, 32]], M.ivory), lathe(k, [[long - 32, 33], [long - 26, 35], [long - 12, 34], [long - 6, 26], [long, 14]], M.ivory), holes(k, wide, [[hole, 10], [382, 7.5], [346, 7.5], [310, 7.5], [242, 7.5], [206, 7.5], [170, 7]]),
      k.at(k.box(.013, .015, .003, M.silver), 0, .036, mm(14)), k.at(k.box(.005, .045, .0025, M.silver), 0, .05, mm(15.5))),
    hold: side(hole, 30, 206, 346),
  };
}
/** The flute of the Renaissance: one stick of one width, with a cork in its closed end and nothing else. down: from the mouth hole to each finger hole. */
function renaissanceFlute({ long, d, hole, below }) {
  const wide = () => d;
  return { make: k => k.group(lathe(k, [[0, d - 1.5], [1.5, d], [long - 1.5, d], [long, d - 1.5]], M.pear, 18), mouth(k, -.4, d - 5), k.at(k.cyl(mm(d / 2 - 2.6), mm(d / 2 - 2.6), .003, M.cork, 12), 0, mm(long - 2)), holes(k, wide, [[hole, 9], ...below.map(v => [hole - v, 6.5])])), hold: side(hole, d, hole - 380, hole - 268) };
}
/** The large flutes: the head turns back over the body, so that the arms reach the keys. gap: from one tube to the other. crown: the closed end. foot, body: where the joints are. crutch: the black rest for the left hand, on the bass only. */
function bentFlute({ long, d, gap, crown, hole, foot, body, keys, cup, crutch, hands }) {
  const R = gap / 2, top = long - R - d / 2, bend = [[-gap, crown + 12, 0], [-gap, top, 0], ...arc([-R, top, 0], R, Math.PI, 0, 10).slice(1), [0, body, 0]], joint = shade(M.silver, -.08);
  return {
    make: k => k.group(lathe(k, [[0, d], [body, d]], M.silver), mouth(k, -.4, d - 2), pipe(bend.map(p => p.map(mm)), mm(d / 2 - .4), M.silver, { sides: 14 }), k.at(lathe(k, [[crown, d - 6], [crown + 3, d + 1], [crown + 14, d + 1]], M.silver), mm(-gap), 0, 0), rings(k, [[1, d + 2, 5], [foot, d + 3, 12], [body - 16, d + 3, 32]], joint), k.at(k.group(lipPlate(k, hole, d * .85, M.silver, -78), rings(k, [[top - 14, d + 2, 14]], joint)), mm(-gap), 0, 0), keywork(k, () => d, fluteKeys(...keys, cup)),
      crutch && k.group(k.bar([mm(-gap + d / 2), mm(crown + 40), 0], [mm(-d / 2), mm(crown + 40), 0], .003, M.silver, 6), k.bar([0, mm(crutch), 0], [mm(d / 2 + 26), mm(crutch), .008], .004, M.silver, 6), pipe(arc([mm(d / 2 + 56), mm(crutch), .008], .03, Math.PI * .62, Math.PI * 1.38, 6), t => .004 + .004 * Math.sin(t * Math.PI), M.rubber, { sides: 6 }))),
    hold: held('sit', { tip: [-gap - d * .42, hole, -d * .3], up: [.96, .08, -.2], front: [0, .3, .95], right: [22, hands[0], -d / 2 - 24], left: [22, hands[1], -d / 2 - 24], elbows: [[-.7, -1, -.1], [.4, -.3, .6]] }),
  };
}

/** The modern oboes. The touch pieces for the little fingers stand out at both sides: with them the outline is not that of a clarinet. body: [diameter at the bell, diameter at the top], bell: its shape from the bottom, crook: points from the top of the wood, or none. */
function oboe({ wood, long, bell, body: [low, high], reed: r, bent, hands, lean, peg }) {
  const b = bell.at(-1)[0], mid = b + (long - b) * .5, neck = long - (long - b) * .09, s = (low + high) / 48, lower = [[b, low], [mid, (low + high) / 2 + .5]], upper = [[mid, (low + high) / 2], [neck, high], [neck + 6 * s, high + 5], [neck + 15 * s, high + 1], [long - 14 * s, high + 7], [long - 5 * s, high + 5], [long, high - 4]], wide = table([...bell, ...lower.slice(1), ...upper]), at = t => b + (neck - b) * t;
  const tip = bent ? endOf(bent, r.long + r.stem - 5) : [0, long + r.stem + r.long - 5, 0], c = v => v * s;
  const cups = [[-.12, 15], [.06, 17], [.13, 17], [.2, 16], [.275, 13], [.34, 13], [.405, 13], [.455, 11], [.55, 12], [.605, 9], [.655, 13], [.72, 13], [.785, 12], [.84, 9], [.89, 8], [.24, 9, 52], [.31, 9, 55], [.44, 8, 55], [.62, 8, 52], [.7, 8, 55], [.95, 7, 40], [.5, 10, -50], [.8, 7, -50]].slice(peg ? 1 : 0).map(([t, d, a]) => [at(t), c(d), a]);
  return {
    make: k => k.group(peg && k.cyl(.004, .006, mm(peg), M.steel, 8), lathe(k, bell, wood), peg ? holes(k, wide, [0, 120, 240].map(a => [bell[3][0], 15, a])) : mouth(k, bell[0][0] - .4, bell[0][1] * .62), lathe(k, lower, wood), lathe(k, upper, wood), rings(k, [[b - 3, low + 2.4, c(7)], [mid - 4, (low + high) / 2 + 3, c(8)], [long - 3, high + 2, 4], ...(bent ? [] : [[1, bell[0][1] + 2, 3]])], M.silver),
      keywork(k, wide, { cups, rods: [[at(.02), at(.22), -64], [at(.24), at(.49), -64], [at(.53), at(.92), -64], [at(.03), at(.46), 70], [at(.54), at(.96), 70]],
        levers: [[at(.36), -64, at(.31), -95, c(15)], [at(.38), -64, at(.335), -100, c(16)], [at(.41), -64, at(.365), -95, c(13)], [at(.6), 70, at(.645), 95, c(16)], [at(.58), 70, at(.62), 100, c(17)], [at(.56), 70, at(.595), 95, c(14)], [at(.55), -64, at(.65), -92, c(10)]], thin: c(1.15), high: c(4) }),
      bent ? crook(k, bent, c(6), r) : k.at(k.group(k.cyl(.0035, .003, mm(r.stem * .5), M.cork, 8), reed(k, r.wide, r.long, r.stem)), 0, mm(long), 0)),
    hold: held('sit', { tip, ...down(lean), right: [-16, at(hands[0]), -low / 2 - 26], left: [16, at(hands[1]), -low / 2 - 26] }),
  };
}
/** The oboes of the baroque, in three joints with turned rings and three keys. bell: the lowest joint, up to 146 mm; the other two get longer with the instrument. */
function baroqueOboe({ long, bell, bent, reed: r }) {
  const up = y => 146 + (y - 146) * (long - 146) / 431, of = pts => pts.map(([y, ...more]) => [up(y), ...more]), mid = of([[146, 28], [300, 26], [322, 30], [328, 35], [342, 38], [350, 32]]), top = of([[350, 24], [500, 22], [516, 24], [530, 33], [541, 28], [547, 22], [553, 30], [559, 30], [563, 25], [577, 30]]), wide = table([...bell, ...mid, ...top]);
  return {
    make: k => k.group(lathe(k, bell, M.boxwood), mouth(k, -.4, bell[0][1] * .75), lathe(k, mid, M.boxwood), lathe(k, top, M.boxwood), bent ? crook(k, bent, 6, r, M.brass) : k.at(reed(k, r.wide, r.long, r.stem), 0, mm(long), 0), holes(k, wide, of([[478, 6], [446, 6], [416, 4, 14], [416, 4, -14], [296, 5, 12], [296, 5, -12], [262, 7], [230, 7]]).concat([[84, 7, 90], [84, 7, -90]])),
      k.at(k.group(fishtail(k, 0, 17, 1), k.at(k.box(.014, .016, .0025, M.brass), 0, -.054, .0215), ...[-1, 1].map(s => k.at(k.box(.0025, .016, .012, M.brass), s * .0155, .004, 0)), ...[-1, 1].map(s => k.bar([s * .0145, .019, .002], [s * .009, .056, .013], .0018, M.brass, 5))), 0, mm(up(176)), 0)),
    hold: held('sit', { tip: bent ? endOf(bent, r.long + r.stem - 5) : [0, long + r.stem + r.long - 6, 0], ...down(.42), right: [-14, up(262), -42], left: [14, up(440), -42] }),
  };
}
/** The hunting oboe: a leather tube in a quarter of a circle, with a bell of brass. */
function caccia({ long, bell }) {
  const hide = M.rosewood /* brown, as on those that are left */, from = 18, turn = 95, R = (long - 95) / (turn * RAD), n = 16, axis = Array.from({ length: n + 1 }, (_, i) => { const a = (from - turn * i / n) * RAD; return [R * Math.cos(from * RAD) * -1 + R * Math.cos(a), R * Math.sin(a) - R * Math.sin(from * RAD), 0]; }), end = (from - turn) * RAD, dir = [Math.sin(end), -Math.cos(end), 0], last = axis.at(-1), rim = last.map((v, i) => v + dir[i] * 95);
  const y0 = -(rim[1] - bell / 2 * Math.abs(dir[0])), x0 = -rim[0] / 2, move = p => [p[0] + x0, p[1] + y0, p[2]], tubeAt = axis.map(move), wide = t => 24 + 16 * t, up = [-Math.sin(from * RAD), Math.cos(from * RAD), 0], head = tubeAt[0], bent = [head, head.map((v, i) => v + up[i] * 26), [head[0] - 14, head[1] + 48, -14], [head[0] - 20, head[1] + 60, -36], [head[0] - 22, head[1] + 62, -52]], r = { wide: 9, long: 24, stem: 16 };
  const spot = (t, off) => { const a = (from - turn * t) * RAD, q = R + wide(t) / 2 * Math.cos(off * RAD) + .4; return aim(new T.Object3D(), move([-R * Math.cos(from * RAD) + q * Math.cos(a), q * Math.sin(a) - R * Math.sin(from * RAD), wide(t) / 2 * Math.sin(off * RAD)]), [Math.cos(a) * Math.cos(off * RAD), Math.sin(a) * Math.cos(off * RAD), Math.sin(off * RAD)], [-Math.sin(a), Math.cos(a), .01]); };
  const dot = (k, t, d, off, hint, h = 1) => { const o = spot(t, off); o.add(k.at(k.cyl(mm(d / 2), mm(d / 2), mm(h + 2), hint, 10), 0, -.002, 0)); return o; };
  return {
    make: k => k.group(pipe(tubeAt.map(p => p.map(mm)), t => mm(wide(t) / 2), hide, { sides: 8 }), aim(lathe(k, [[-6, 34], [0, 36], [14, 31], [22, 26]], hide), head, up), aim(k.group(lathe(k, [[0, bell], [4, bell], [12, 88], [30, 66], [58, 50], [92, 41], [96, 44], [108, 44]], M.brass, 18), mouth(k, -.4, bell - 8)), move(rim), dir.map(v => -v), [0, 0, 1]), k.weld(k.group([.17, .23, .29, .43, .49, .55].map(t => dot(k, t, 9, 44, M.hollow))), M.hollow), k.weld(k.group(dot(k, .7, 16, 40, M.brass, 3), dot(k, .8, 18, 40, M.brass, 3), dot(k, .62, 10, 40, M.brass, 3)), M.brass), crook(k, bent, 6, r, M.brass)),
    hold: held('sit', { tip: endOf(bent, r.long + r.stem - 5), up: [0, .9, -.42], front: [0, .42, .9], right: [tubeAt[9][0] - 10, tubeAt[9][1], -46], left: [tubeAt[4][0] + 20, tubeAt[4][1], -46] }),
  };
}

/** The treble shawm: a wooden trumpet with a cup for the lips. */
function shawm({ long, bell }) {
  const b = long - 42, body = [[0, bell], [10, bell - 2], [28, 78], [62, 60], [120, 46], [200, 37], [320, 31], [b - 34, 27], [b - 26, 33], [b - 6, 33], [b, 27]], wide = table(body);
  return { make: k => k.group(lathe(k, body, M.boxwood, 18), mouth(k, -.4, bell - 12), rings(k, [[1, bell + 2, 9]], M.brass), lathe(k, [[b, 12], [b + 4, 13], [b + 12, 30], [b + 18, 34], [b + 20, 32]], M.pear), k.at(reed(k, 12, 17, 5), 0, mm(b + 20), 0), holes(k, wide, [[b - 78, 8], [b - 110, 8], [b - 142, 8], [b - 182, 8.5], [b - 214, 8.5], [b - 246, 8.5], [b - 284, 7, 20], [170, 8, 40], [128, 8, -40], [170, 8, -60]])), hold: held('stand', { tip: [0, long - 3, 0], ...down(.7), right: [-14, b - 214, -44], left: [14, b - 110, -42] }) };
}
/** The crumhorn: the letter J. The hook goes to +x, which looks away from the player. */
function crumhorn({ long, wide: w }) {
  const R = (w - 34) / 2, y = R + 18, cap = long - 112, path = [[-R, cap + 4, 0], [-R, cap - 160, 0], [-R, y + 120, 0], ...arc([0, y, 0], R, Math.PI, 2 * Math.PI, 14), [R + 2, y + 46, 0]], wood = M.pear, n = path.length - 1;
  return {
    make: k => k.group(pipe(path.map(p => p.map(mm)), t => mm(13.5 + 5.5 * Math.max(0, t * n - 3) / (n - 3)), wood, { sides: 12 }), k.at(k.group(mouth(k, y + 46.2, 30)), mm(R + 2), 0, 0), k.at(k.group(lathe(k, [[cap - 6, 36], [cap, 44], [cap + 8, 44], [cap + 14, 40], [cap + 82, 40], [cap + 88, 44], [cap + 94, 44], [cap + 102, 34], [long, 22]], shade(wood, -.12)), k.at(k.box(.012, .0006, .004, M.hollow), 0, mm(long), 0), rings(k, [[cap - 10, 37, 5]], M.brass), holes(k, () => 27, [0, 32, 64, 108, 140, 172, 206].map((v, i) => [cap - 62 - v, i > 5 ? 6 : 8, 58]))), mm(-R), 0, 0)),
    hold: held('stand', { tip: [-R, long - 3, 0], up: [0, .82, -.57], front: [-1, 0, 0], right: [-R - 36, cap - 220, 14], left: [-R - 36, cap - 100, -14] }),
  };
}
/** The dulcian: one oval post with two bores, a crook and a short bell. */
function dulcian({ long }) {
  const post = [[0, 52, 34], [500, 48, 31], [770, 45, 29], [782, 42, 26]], face = table(post.map(([y, , d]) => [y, d * 2])), wood = M.pear, oval = (y, w, d) => Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 2 * Math.PI; return [mm(Math.sin(a) * w), mm(y), mm(Math.cos(a) * d)]; }), bent = [[-22, 775, 0], [-22, 820, 0], [-34, 862, -10], [-66, 878, -34], [-104, 862, -62], [-140, 846, -90], [-168, 842, -110]], r = { wide: 14, long: 28, stem: 20 };
  const band = (y, w, d, h) => skin([oval(y, w + 1.5, d + 1.5), oval(y + h, w + 1.5, d + 1.5)], M.brass, { around: true, ends: true, flip: true }), guard = (k, y, h) => k.at(k.box(.036, mm(h), .012, shade(M.brass, -.06)), 0, mm(y), mm(face(y) / 2 - 1));
  return {
    make: k => k.group(skin(post.map(p => oval(...p)), wood, { around: true, ends: true, flip: true }), band(0, 52, 34, 14), band(742, 45, 29, 12), k.at(k.group(lathe(k, [[780, 44], [800, 40], [850, 46], [892, 62], [900, 68], [long, 66]], wood), mouth(k, long, 50)), .016, 0, 0), crook(k, bent, 8, r, M.brass), holes(k, face, [640, 604, 568, 440, 404, 368].map(y => [y, 9])), guard(k, 236, 58), guard(k, 118, 58), k.many(stud(7), [[118, 14], [236, 14]].flatMap(([from, step]) => [1, 2, 3].flatMap(i => [-11, 0, 11].map(x => [mm(x), mm(from + step * i + 1), mm(face(from) / 2 + 5.6), 0, .005, .005, .003]))), M.hollow), fishtail(k, 322, 37, 1.3)),
    hold: held('sit', { tip: endOf(bent, r.long + r.stem - 5), up: [.52, .86, .14], front: [-.4, .2, .85], right: [-20, 400, -58], left: [20, 610, -56] }),
  };
}
/** The rackett: nine channels in a small drum, so nothing shows but a can with holes and a cup with a reed. */
function rackett({ high, d }) {
  const wood = M.pear, wide = () => d, list = [[.8, 20], [.8, -48], [.66, -14], [.62, 60], [.5, 28], [.5, -58], [.38, -20], [.3, 52], [.24, 8], [.72, 130], [.55, 180], [.4, 220]];
  return { make: k => k.group(lathe(k, [[4, d], [high - 4, d]], wood, 24), ...[0, high - 4].map(y => lathe(k, [[y, d + 3], [y + 4, d + 3]], M.brass, 24)), lathe(k, [[high, 22], [high + 5, 18], [high + 10, 16], [high + 22, 27], [high + 34, 33], [high + 37, 31]], shade(wood, -.12)), k.at(reed(k, 15, 26, 10), 0, mm(high + 37), 0), holes(k, wide, list.map(([t, a]) => [high * t, 6.5, a])), studs(k, wide, [[high * .5, 6, 84], [high * .36, 6, -84], [high * .72, 6, -96]], M.brass, 7, 9)), hold: held('stand', { tip: [0, high + 70, 0], ...down(.3), right: [-d / 2 - 28, high * .42, -26], left: [d / 2 + 28, high * .5, -26] }) };
}

/** The bassoon: a boot with two pipes in it, the bell above all, and the crook to the lips. */
function bassoon({ high }) {
  const red = M.darkVarnish, boot = 420, x = 19, bent = [[-x, 890, 0], [-x, 925, 0], [-38, 958, -14], [-78, 962, -44], [-122, 926, -78], [-160, 884, -106], [-196, 868, -132], [-224, 866, -152]], r = { wide: 15.5, long: 28, stem: 24 }, oval = (y, w, d) => Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 2 * Math.PI; return [mm(Math.sin(a) * w), mm(y), mm(Math.cos(a) * d)]; }), block = (a, b, w, d, hint) => skin([oval(a, w, d), oval(b, w, d)], hint, { around: true, ends: true, flip: true });
  const long = [[boot, 38], [1005, 36]], wing = [[boot, 42], [640, 44], [860, 36], [900, 30]];
  return {
    make: k => k.group(block(44, boot - 16, 39, 27, red), block(0, 46, 40, 28, M.silver), block(boot - 18, boot, 41, 29, M.silver), k.at(lathe(k, wing, red), mm(-x), 0, 0), k.at(k.group(lathe(k, long, red), lathe(k, [[1020, 40], [1060, 42], [1130, 50], [1200, 48], [1290, 40], [high - 18, 41]], red), rings(k, [[1000, 43, 24]], M.silver), lathe(k, [[high - 20, 46], [high - 4, 48], [high, 44]], M.ivory), mouth(k, high, 34)), mm(x), 0, 0), crook(k, bent, 7, r),
      k.at(keywork(k, () => 54, { cups: [[96, 26], [170, 24], [236, 20], [300, 15], [344, 14], [382, 13], [130, 15, 50], [268, 13, 52]], rods: [[70, 330, 34], [180, 400, -38]], levers: [[210, -38, 180, -66], [236, -38, 212, -68]], thin: 1.7, high: 6 }), 0, 0, 0), k.at(keywork(k, () => 40, { cups: [[470, 24], [560, 24], [900, 24], [980, 18]], rods: [[440, 985, 40], [600, 960, -30]], levers: [[640, 40, 700, 70]], thin: 1.7, high: 6 }), mm(x), 0, 0), k.at(keywork(k, () => 43, { cups: [[620, 13], [660, 13], [705, 13], [770, 11], [820, 9]], rods: [[600, 840, -48]], thin: 1.4, high: 4.5 }), mm(-x), 0, 0), k.at(k.box(.012, .05, .034, M.black), -.046, .29, 0)),
    hold: held('sit', { tip: endOf(bent, r.long + r.stem - 6), up: [.5, .86, .2], front: [-.46, .27, .84], right: [-34, 300, -58], left: [-10, 655, -52] }),
  };
}
/** The contrabassoon: thick pipes side by side with bows at the ends, on a spike. The way of the air: crook, thin tube at the back of C, up C, down B, up A, over the large bow, down D to the bell. */
function contrabassoon({ high }) {
  const red = M.darkVarnish, A = -72, C = -23, B = 17, D = 73, low = 152, R = (D - A) / 2, top = high - R - 30, small = 1190, foot = 600, wood = (k, x, pts) => k.at(lathe(k, pts, red, 12), mm(x), 0, 0), bow = (pts, d, hint) => pipe(pts.map(p => p.map(mm)), typeof d === 'number' ? mm(d / 2) : d, hint, { sides: 10 }), out = 42 * RAD, bell = [[D, 716, 0], ...arc([D + 130, 640, 0], 130, Math.PI, Math.PI + out, 6)], r = { wide: 19, long: 32, stem: 24 };
  const bent = [[C, 1080, -30], [C, 1150, -32], [C + 2, 1212, -52], [C + 8, 1246, -104], [C + 14, 1256, -190], [C + 18, 1254, -290], [C + 19, 1248, -335]];
  return {
    make: k => k.group(k.at(k.cyl(.006, .006, .122, M.steel, 6), mm((A + B) / 2), 0, 0), wood(k, A, [[low, 54], [top, 60]]), wood(k, B, [[low, 48], [small, 38]]), wood(k, C, [[foot, 30], [small, 32]]), wood(k, D, [[700, 59], [top, 57]]),
      bow([[A, top - 2, 0], ...arc([(A + D) / 2, top, 0], R, Math.PI, 0, 10), [D, top - 2, 0]], 58, red), bow([[A, low + 2, 0], ...arc([(A + B) / 2, low, 0], (B - A) / 2, Math.PI, 2 * Math.PI, 7), [B, low + 2, 0]], 48, M.silver), bow([[C, small - 2, 0], ...arc([(B + C) / 2, small, 0], (B - C) / 2, Math.PI, 0, 5), [B, small - 2, 0]], 33, M.silver),
      bow(bell, t => mm(30 + 3 * t + 25 * t ** 4), M.silver), aim(mouth(k, 1.5, 104), bell.at(-1), [Math.sin(out), -Math.cos(out), 0]), bow([[C, foot + 2, 0], ...arc([C, foot, -15], 15, 0, -Math.PI, 4, [0, 0, 1]), [C, foot + 2, -30]], 20, M.silver), k.at(lathe(k, [[foot, 14], [1084, 14]], M.silver, 8), mm(C), 0, -.03), crook(k, bent, 9, r),
      k.many(k.cyl(.5, .5, 1, M.silver, 10), [[A, low, 60, 44], [B, low, 54, 44], [A, top - 46, 65, 46], [D, top - 46, 65, 46], [B, small - 32, 43, 32], [A, 660, 62, 38], [B, 660, 50, 38], [D, 694, 68, 16]].map(([x, y, d, l]) => [mm(x), mm(y), 0, 0, mm(d), mm(l), mm(d)]), M.silver),
      k.at(keywork(k, () => 57, { cups: [[250, 40], [430, 40], [900, 40]], rods: [[210, 640, 48], [720, 1090, 48]], thin: 2.2, high: 8 }), mm(A), 0, 0), k.at(keywork(k, () => 42, { cups: [[310, 32], [480, 28], [730, 19], [770, 19], [810, 19]], rods: [[270, 640, 30]], thin: 2, high: 8 }), mm(B), 0, 0), k.at(keywork(k, () => 57, { cups: [[1130, 38], [930, 38]], rods: [[840, 1180, -40]], thin: 2.2, high: 8 }), mm(D), 0, 0)),
    hold: held('sit', { tip: endOf(bent, r.long + r.stem - 6), up: [0, .99, -.1], front: [0, .1, .99], right: [A + 2, 780, -60], left: [D - 8, 930, -58] }),
  };
}

/** The Highland bagpipe, built in the place where the player holds it: all points are those of the figure. */
function bagpipe({ chanter, tenor, bass }) {
  const wood = M.ebony, bone = M.ivory, plaid = shade(M.paint, -.3), n = 12;
  // The bag: [x, y, z of its middle, half width, half height]. Its upper edge is narrow, because the arm lies on it.
  const bag = [[216, 1112, -274, 8, 20], [218, 1114, -254, 30, 66], [217, 1116, -180, 50, 100], [213, 1118, -70, 56, 112], [208, 1122, 40, 52, 108], [176, 1136, 132, 44, 86], [138, 1156, 212, 34, 58], [86, 1154, 260, 23, 30], [46, 1134, 290, 19, 21]];
  const edge = bag.map(([x, y, z, w, h]) => Array.from({ length: n }, (_, j) => { const a = j / n * 2 * Math.PI; return [mm(x + Math.cos(a) * w * (1 - .4 * Math.sin(a))), mm(y + Math.sin(a) * h), mm(z)]; })), mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  /** A point on the bag: s along it from the back, j around it (0 looks away from the player, 3 up), and out: how far above the cloth. */
  const cloth = (s, j, out = 1.2) => { const i = Math.min(bag.length - 2, Math.floor(s)), c = mix(bag[i], bag[i + 1], s - i).map(mm), row = q => mix(edge[i][q % n], edge[i + 1][q % n], s - i), f = Math.floor(j), p = mix(row(f), row(f + 1), j - f), d = [p[0] - c[0], p[1] - c[1]], l = Math.hypot(...d); return [p[0] + d[0] / l * mm(out), p[1] + d[1] / l * mm(out), p[2]]; };
  const hoop = (s, wide, hint, out) => skin([s, s + wide].map(q => Array.from({ length: n }, (_, j) => cloth(q, j, out))), hint, { around: true, flip: true }), strip = (j, wide, hint, out) => skin(Array.from({ length: 8 }, (_, i) => [cloth(i + (i ? 0 : .6), j, out), cloth(i + (i ? 0 : .6), j + wide, out)]), hint);
  /** One drone upright: thick pieces, thin only where they slide, with a ring of ivory at each joint and a wide cap at the tip. */
  const drone = (k, long, joints) => { const pts = [[0, 40], [62, 36], [66, 28]]; for (const e of joints) pts.push([e - 16, 33], [e, 33], [e + 2, 18], [e + 40, 18], [e + 42, 32], [e + 60, 26]); pts.push([long - 74, 27], [long - 60, 40], [long - 18, 44], [long, 36]); return k.group(lathe(k, pts, wood, 8), rings(k, [[60, 45, 9], ...joints.flatMap(e => [[e - 14, 48, 13], [e + 41, 43, 9]]), [long - 58, 46, 8], [long - 4, 40, 6]], bone, 8)); };
  const drones = [[bass, [320, 610], [162, 1180, 88], [.08, .98, -.1]], [tenor, [262], [166, 1186, 130], [.24, .96, -.07]], [tenor, [262], [164, 1186, 172], [.42, .9, -.02]]], tie = ([, , p, d], q) => { const l = Math.hypot(...d); return p.map((v, i) => v + d[i] / l * q); };
  const cord = [tie(drones[0], 400), mix(tie(drones[0], 350), tie(drones[1], 350), .5), tie(drones[1], 388), mix(tie(drones[1], 340), tie(drones[2], 340), .5), tie(drones[2], 388), tie(drones[2], 330).map((v, i) => v + [46, -20, 10][i]), tie(drones[2], 250).map((v, i) => v + [86, -20, 10][i])], end = cord.at(-1).map(mm);
  return {
    make: k => k.group(skin(edge, M.felt, { around: true, ends: true, flip: true }), ...[1.3, 2.3, 3.3, 4.3, 5.3].map(s => hoop(s, .28, plaid)), ...[1, 11, 9.6].map(j => strip(j, .55, plaid, 1.6)), k.many(new T.CylinderGeometry(0, .5, 1, 3, 1, true).rotateX(Math.PI), Array.from({ length: 26 }, (_, i) => { const p = cloth(.9 + i * .22, 9, 0); return [p[0], p[1] - .012, p[2], 0, .02, .034, .02]; }), M.gold),
      ...drones.map(([l, j, p, d]) => aim(drone(k, l, j), p, d)), k.tube(cord.map(p => p.map(mm)), .0045, M.gold, 15, 4), k.at(k.cyl(.014, .006, .07, M.gold, 6), end[0], end[1] - .066, end[2]),
      aim(k.group(lathe(k, [[0, 38], [66, 34], [70, 25], [270, 22], [312, 16]], wood, 10), rings(k, [[62, 44, 9]], bone, 10), lathe(k, [[310, 22], [322, 16], [404, 11]], bone, 8)), [122, 1190, 216], [-122, 365, -94]),
      aim(k.group(lathe(k, [[8, 46], [18, 42], [60, 28], [330, 20], [345, 26], [350, 34], [chanter, 34]], wood, 10), rings(k, [[0, 62, 9], [340, 40, 10]], bone, 10), studs(k, table([[60, 28], [330, 20]]), [300, 272, 244, 216, 180, 152, 124, 96].map(y => [y, 8]), M.ivory, .5, 3, 5)), [24, 700, 350], [26, 432, -58])),
    hold: { how: 'stand', turn: [0, 0, 0], at: [0, 0, 0], hands: [[.005, .93, .3], [.06, 1.02, .285]], elbows: [[-1, -.5, .1], [1, .1, -.2]] },
  };
}

const FLARE = [[0, 43], [6, 45], [12, 42], [22, 36], [46, 31], [90, 27]], BULB = (d, open, h) => [[0, open], [3, open + 3], [h * .14, d * .86], [h * .3, d], [h * .48, d * .9], [h * .72, d * .62], [h, d * .44]];
export default {
  panpipes: panpipes({ long: 203, short: 114, wide: 152 }),
  aulos: aulos({ long: 403, d: 13.7, spread: 9 }),
  recorder: recorder({ long: 303, wood: M.pear, trim: M.pear }),
  'alto-recorder': recorder({ long: 511, wood: M.boxwood, trim: M.ivory, lean: .45 }),
  'bass-recorder': bassRecorder(),
  'sopranino-recorder': recorder({ long: 249, wood: M.ivory, trim: M.ivory, carved: shade(M.pear, -.1) }),
  'tin-whistle': whistle({ long: 300, d: 14 }),
  'slide-whistle': slideWhistle({ long: 318, d: 19, out: 120 }),
  ocarina: ocarina({ long: 196, d: 61 }),
  'renaissance-flute': renaissanceFlute({ long: 639, d: 22.5, hole: 535, below: [235, 272, 306, 355, 390, 427] }),
  'baroque-flute': baroqueFlute({ long: 705, hole: 622 }),
  flute: flute({ long: 670, d: 20.6, hole: 618, joints: [112, 462], cup: 16.5, hands: [225, 372] }),
  piccolo: piccolo({ long: 315, hole: 266 }),
  'alto-flute': bentFlute({ long: 683, d: 26, gap: 62, crown: 515, hole: 583, foot: 140, body: 572, keys: [42, 524], cup: 22, hands: [285, 440] }), // 860 along the tube
  'bass-flute': bentFlute({ long: 994, d: 34, gap: 92, crown: 585, hole: 652, foot: 150, body: 841, keys: [60, 781], cup: 29, crutch: 560, hands: [285, 505] }),
  shawm: shawm({ long: 610, bell: 97 }),
  crumhorn: crumhorn({ long: 730, wide: 305 }),
  dulcian: moved([50, 0, 30], dulcian({ long: 910 })),
  rackett: rackett({ high: 114, d: 58 }),
  'baroque-oboe': baroqueOboe({ long: 577, bell: [[0, 68], [7, 68], [13, 58], [32, 49], [64, 40], [112, 34], [118, 38], [132, 42], [142, 38], [146, 34]], reed: { wide: 11, long: 26, stem: 40 } }),
  oboe: oboe({ wood: M.grenadilla, long: 588, bell: FLARE, body: [27, 20], reed: { wide: 7, long: 22, stem: 40 }, hands: [.3, .74], lean: .42 }),
  'oboe-d-amore': baroqueOboe({ long: 630, bell: [[0, 36], [3, 40], [12, 46], [28, 50], [46, 49], [66, 42], [88, 32], [108, 29], [114, 35], [122, 38], [130, 34], [146, 32]], bent: [[0, 628, 0], [0, 652, 0], [0, 674, -7], [0, 690, -20]], reed: { wide: 10, long: 25, stem: 24 } }),
  'oboe-da-caccia': caccia({ long: 870, bell: 108 }),
  'cor-anglais': oboe({ wood: M.grenadilla, long: 870, bell: BULB(70, 34, 128), body: [32, 22], reed: { wide: 8.5, long: 25, stem: 24 }, bent: [[0, 868, 0], [0, 892, 0], [0, 914, -8], [0, 930, -28], [0, 938, -46]], hands: [.37, .74], lean: .3 }),
  'bass-oboe': oboe({ wood: M.grenadilla, long: 1085, bell: BULB(62, 32, 170), body: [30, 21], reed: { wide: 10, long: 27, stem: 22 }, bent: [[0, 1083, 0], [0, 1108, 2], [0, 1128, 14], [0, 1147, 32], [0, 1170, 41], [0, 1193, 33], [0, 1206, 10], [0, 1206, -20], [0, 1198, -46]], hands: [.5, .79], lean: .16 }),
  heckelphone: oboe({ wood: M.darkVarnish, long: 1200, peg: 45, bell: [[30, 30], [36, 60], [56, 98], [84, 110], [112, 98], [132, 62], [142, 48]], body: [47, 32], reed: { wide: 13, long: 28, stem: 22 }, bent: [[0, 1196, 0], [0, 1224, 0], [0, 1254, -12], [0, 1268, -42], [0, 1272, -70]], hands: [.58, .8], lean: .153 }),
  bassoon: moved([60, 0, 40], bassoon({ high: 1335 })),
  contrabassoon: moved([-14, 0, 110], contrabassoon({ high: 1350 })),
  bagpipe: moved([-130, -696, -70], bagpipe({ chanter: 442, tenor: 470, bass: 940 })),
};
