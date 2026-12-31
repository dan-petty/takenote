// Pieces for the regional flutes, oboes, trumpets and horns of the world: turned pipes, open ends, holes, bands and reeds, and the hold that brings a mouthpiece to the lips. All measures are millimeters.
import { T, mergeGeometries } from '../../core/kit.js';
import { M, shade } from '../../core/materials.js';
import { BODY } from './player.js';
import { skin } from './shapes.js';

export const mm = v => v / 1000, RAD = Math.PI / 180;
/** The rotation that turns the top of a model to `up` and its front to `front`. */
export const basis = (up, front) => { const y = new T.Vector3(...up).normalize(), x = y.clone().cross(new T.Vector3(...front)).normalize(); return new T.Matrix4().makeBasis(x, y, x.clone().cross(y)); };
/** Puts a piece that stands on y = 0 at a point, with its top to `up`. */
export const aim = (o, p, up, front = [0, 0, 1]) => { o.quaternion.setFromRotationMatrix(basis(up, front)); o.position.set(...p.map(mm)); return o; };
/** Where the nose is, from the mouth, for the flutes that the nose blows: below the right nostril. */
export const NOSE = [-10, 28, 14];
/**
 * The hold from what one can see. tip: the point of the model that meets the lips; right and left: the middle of each hand, in the model; up and front: where the top and the front of the model look.
 * off: from the lips to the place of the tip. free: [right hand, left hand], a hand that is not at the instrument, from the mouth.
 */
export function held(how, { tip, up, front, right, left, off = [0, 0, 0], free = [], ...more }) {
  const m = basis(up, front), place = p => new T.Vector3(...p.map(mm)).applyMatrix4(m), lips = new T.Vector3(...BODY[how].mouth), at = lips.clone().add(new T.Vector3(...off.map(mm))).sub(place(tip));
  return { how, turn: new T.Euler().setFromRotationMatrix(m).toArray().slice(0, 3), at: at.toArray(), hands: [right, left].map((p, i) => (free[i] ? lips.clone().add(new T.Vector3(...free[i].map(mm))) : place(p).add(at)).toArray()), ...more };
}
/** Moves a model that is built in the place of the player over the middle of the floor. */
export const moved = (by, { make, hold }) => ({ make: k => k.group(k.at(make(k), ...by.map(mm))), hold: { ...hold, at: by.map(v => -mm(v)) } });
/** Straight down in front of the player. lean: 0 hangs down, 1 points forward, more points up. side: how far the lower end goes to the right side of the player. */
export const down = (lean, side = 0) => { const a = lean * Math.PI / 2; return { up: [side, Math.cos(a), -Math.sin(a)], front: [0, Math.sin(a), Math.cos(a)] }; };

/** The value at a height from a list [[height, value, ...], ...]. */
export const table = (pts, c = 1) => y => { if (y <= pts[0][0]) return pts[0][c]; for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i]; if (y <= q[0]) return q[0] - p[0] < 1e-9 ? q[c] : p[c] + (q[c] - p[c]) * (y - p[0]) / (q[0] - p[0]); } return pts.at(-1)[c]; };
/** A part from a lathe: pts [[height, diameter], ...] from the bottom to the top. deep: so far one sees into its lower end. wall: the thickness there. */
export function lathe(k, pts, hint, { sides = 14, deep = 0, wall = 2, crease = .6 } = {}) {
  const low = pts[0][0], wide = table(pts), inside = deep ? [[0, mm(low + deep)], ...pts.filter(([y]) => y > low && y < low + deep).map(([y]) => y).concat(low + deep, low).sort((a, b) => b - a).map(y => [mm(Math.max(1, wide(y) / 2 - wall)), mm(y)])] : [[0, mm(low)]];
  return k.revolve([...inside, ...pts.map(([y, d]) => [mm(d / 2), mm(y)]), [0, mm(pts.at(-1)[0])]], { crease }, hint, sides);
}
/** The dark opening of a pipe, a little outside of its end so that both can be seen. */
export const mouth = (k, y, d) => k.at(k.cyl(mm(d / 2), mm(d / 2), .0005, M.hollow, 12), 0, mm(y));
/** A round piece of the size 1 that looks to +z, without its back: 3 triangles for each of its sides. */
const stud = sides => mergeGeometries([new T.CylinderGeometry(.5, .5, 1, sides, 1, true).rotateX(Math.PI / 2).translate(0, 0, -.5), new T.CircleGeometry(.5, sides)]);
/** Round pieces on the surface of a pipe. list: [[height, width, angle, length along the pipe], ...], angle 0 is the front and 90 is +x. out: how far they stand out, deep: how long they are. */
export const studs = (k, wide, list, hint, out = .5, deep = 3, sides = 10) => k.many(stud(sides), list.map(([y, d, a = 0, l = d]) => { const r = mm(wide(y) / 2 + out); return [Math.sin(a * RAD) * r, mm(y), Math.cos(a * RAD) * r, a * RAD, mm(d), mm(l), mm(deep)]; }), hint);
export const holes = (k, wide, list) => studs(k, wide, list, M.hollow);
/** Rings around a pipe, all in one mesh: [[height, diameter, length], ...]. */
export const rings = (k, list, hint, sides = 14) => k.many(k.cyl(.5, .5, 1, hint, sides), list.map(([y, d, l]) => [0, mm(y), 0, 0, mm(d), mm(l), mm(d)]), hint);
/** The joints of a cane or a bamboo, at these heights. */
export const knots = (k, wide, list, hint, out = 2, long = 3) => rings(k, list.map(y => [y - long / 2, wide(y) + out, long]), hint);
/**
 * The open upper end of a tube, which shows its wall, from the height `from` to `to`. cut(angle, radius): how much of the rim is cut away there; the angle 0 is the front.
 * near: more angles near the front, in degrees, so that a cut has its corners.
 */
export function rim(from, to, d, bore, hint, cut = () => 0, near = []) {
  const A = [...near.flatMap(a => [a, -a]), ...[0, 30, 60, 90, 120, 150, 180, -30, -60, -90, -120, -150].filter(a => !near.length || a === 0 || Math.abs(a) > Math.max(...near) + 8)].sort((a, b) => a - b).map(a => a * RAD), row = (r, y) => A.map(a => [mm(Math.sin(a) * r), mm(y ?? to - cut(a, r)), mm(Math.cos(a) * r)]), R = d / 2, r = bore / 2, o = { around: true, flip: true };
  const g = new T.Group(); g.add(skin([row(R, from), row(R)], hint, o), skin([row(R), row(r)], shade(hint, .06), o), skin([row(r), row(r, from)], shade(hint, -.35), o), skin([row(r * .98, from + 2), row(.2, from + 2)], M.hollow, o)); return g;
}
/** Flat faces with sharp edges, for a piece that is carved and not turned. */
export const facet = m => { m.geometry = m.geometry.toNonIndexed(); m.geometry.computeVertexNormals(); return m; };
/** A piece with an oval section: rows [[height, width, depth, middle to the front], ...]. */
export const oval = (rows, hint, sides = 16, ends = true) => skin(rows.map(([y, w, d, z = 0]) => Array.from({ length: sides }, (_, i) => { const a = i / sides * 2 * Math.PI; return [mm(Math.sin(a) * w / 2), mm(y), mm(z + Math.cos(a) * d / 2)]; })), hint, { around: true, ends, flip: true });
/** A flat band around an outline [[x, z], ...], from one height to another. The outline goes from the front to +x. */
export const band = (loop, from, to, hint) => skin([from, to].map(y => loop.map(([x, z]) => [mm(x), mm(y), mm(z)])), hint, { around: true, flip: true });
/** A piece with four flat sides and beveled edges: rows [[height, width, depth, bevel], ...]. */
export const squared = (rows, hint) => facet(skin(rows.map(([y, w, d, b]) => [[-1, 1, 0], [-1, 1, 1], [1, 1, 1], [1, 1, 0], [1, -1, 0], [1, -1, 1], [-1, -1, 1], [-1, -1, 0]].map(([x, z, c]) => [mm(x * (w / 2 - (c ? b : 0))), mm(y), mm(z * (d / 2 - (c ? 0 : b)))])), hint, { around: true, ends: true, flip: true }));
/** A double reed on y = 0: a stem with thread and a flat fan of cane. */
export const reed = (k, wide, long, stem, hint = M.cane) => k.group(k.cyl(mm(wide * .22), mm(wide * .2), mm(stem), M.felt, 6), k.at(k.extrude([[-.17, 0], [.17, 0], [.44, .5], [.5, 1], [-.5, 1], [-.44, .5]].map(([x, y]) => [mm(x * wide), mm(y * long)]), mm(wide * .22), hint), 0, mm(stem), 0));
/** Bars between points, as one mesh: [[from, to], ...]. */
export const rods = (k, list, r, hint, sides = 5) => k.weld(k.group(list.map(([a, b]) => k.bar(a.map(mm), b.map(mm), mm(r), hint, sides))), hint);
