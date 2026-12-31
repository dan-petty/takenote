// What the small models of the regional plucked instruments share. All measures here are millimeters, and toMeters() makes the finished model small.
// An instrument stands upright: y goes up along the neck, the front looks to +z, and the low strings are at -x.
import * as T from 'three';
import { mesh } from '../../core/kit.js';
import { M } from '../../core/materials.js';
import { turned } from './crank-and-harp.js';
import { outline, pipe, skin, smooth, widthOf } from './shapes.js';

const PI = Math.PI;
export const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
/** n places across the width w, and all of them twice when pair is the gap in a pair. */
export const spread = (n, w, pair = 0) => range(n, i => (n > 1 ? i / (n - 1) - .5 : 0) * w).flatMap(x => (pair ? [x - pair / 2, x + pair / 2] : [x]));
/** One side of a body as a smooth line: [[half width, y, middle], ...] from the lower end. The middle is 0 for most. */
export const side = (pts, n = 18) => smooth(pts.map(([w, y, c = 0]) => [w, y, c]), n).map(p => [Math.max(0, p.x), p.y, p.z]);
/** A smooth curve through points in the plane, as [x, y]. */
export const bend = (pts, n = 16) => smooth(pts.map(([x, y]) => [x, y, 0]), n).map(p => [p.x, p.y]);

/** The back of a bowl behind its flat front. deep: [[depth, y], ...]. fat: below 1 the section is fuller than an oval, above 1 it is a keel. ribs: the woods of n flat strips, in turn. */
export function hull(k, s, front, deep, wood, { n = 10, fat = 1, ribs } = {}) {
  const D = widthOf(side(deep, 24)), at = ([w, y, c = 0], a) => [c + w * Math.cos(a), y, front - D(y) * Math.max(0, Math.sin(a)) ** fat];
  if (!ribs) return skin(s.map(p => range(n + 1, i => at(p, i / n * PI))), wood, { flip: true });
  return k.group(ribs.map((hint, q) => k.weld(k.group(range(n, i => i).filter(i => i % ribs.length === q).map(i => skin(s.map(p => [at(p, i / n * PI), at(p, (i + 1) / n * PI)]), hint, { flip: true }))), hint)));
}
/** A flat front, or a part of it between two heights. by: how far it stays inside the edge. */
export const face = (s, z, hint, by = 0, from = -1e9, to = 1e9) => { const a = s[0][1], b = s.at(-1)[1], w = widthOf(s); return skin(s.map(([, y, c = 0]) => { const q = Math.min(to, b - by, Math.max(from, a + by, y)), v = Math.max(0, w(q) - by); return [[c - v, q, z], [c + v, q, z]]; }), hint, { flip: true }); };
/** A thin top of wood or gourd that rises a little toward its middle line. */
export const belly = (s, z, rise, hint, n = 6) => { const W = Math.max(...s.map(p => p[0])), up = (w, u) => z + rise * (1 - u * u) * (w / W); return skin(s.map(([w, y, c = 0]) => range(n + 1, i => { const u = i / n * 2 - 1; return [c + w * u, y, up(w, u)]; })), hint, { flip: true }); };
/** A box with a flat front and a flat back. back(y): how far back it goes, or a number. rim: a line of another wood along the edge. */
export function chest(k, s, front, back, wood, top, rim) {
  const line = outline(s.map(([w, y]) => [w, y])), z = typeof back === 'function' ? back : () => back;
  return k.group(skin([line.map(([x, y]) => [x, y, front]), line.map(([x, y]) => [x, y, z(y)])], wood, { around: true }), skin(s.map(([w, y]) => [[-w, y, z(y)], [w, y, z(y)]]), wood), face(s, front, rim || top), rim && face(s, front + .7, top, 4));
}
/** The figure eight of a guitar. square: 0 for sloping shoulders. */
export const eight = (body, upper, waist, lower, n = 20) => side([[0, 0], [lower * .24, body * .013], [lower * .41, body * .075], [lower * .5, body * .23], [lower * .455, body * .39], [waist * .5, body * .58], [upper * .485, body * .74], [upper * .5, body * .85], [upper * .42, body * .945], [upper * .24, body * .99], [0, body]], n);

/** A neck with a flat face and a round back. rows: [y, width, depth, middle, front], front counts from z. */
export const beam = (z, rows, hint, n = 6) => skin(rows.map(([y, w, d, x = 0, f = 0]) => range(n + 1, i => [x + Math.cos(i / n * PI) * w / 2, y, z + f - Math.sin(i / n * PI) * d])), hint, { around: true, ends: true, flip: true });
/** A flat strip with the widths a and b at its ends, such as a fingerboard. Its face is at z + thick. */
export const strip = (k, y0, a, y1, b, z, thick, hint, x = 0) => k.at(k.extrude([[-a / 2, y0], [a / 2, y0], [b / 2, y1], [-b / 2, y1]], thick, hint), x, 0, z + thick / 2);
/** Where a finger stops a string of the length S for each of the steps. */
export const fretsAt = (foot, S, steps) => steps.map(n => foot + S * 2 ** (-n / 12));
/** Low ridges across a neck, for frets of metal and of gut. where: [[y, width], ...]. */
export const ridges = (k, where, z, hint = M.steel, high = 1.2, t = 1.6) => k.many(skin([[-t / 2, 0], [0, high], [t / 2, 0]].map(([y, h]) => [[-.5, y, h], [.5, y, h]]), hint, { flip: true }), where.map(([y, w, x = 0]) => [x, y, z, 0, w, 1, 1]), hint);
/** Strings as one mesh, each with three sides. lines: [[point, point, ...], ...]. */
export const strings = (k, lines, r, hint = M.gut) => k.weld(k.group(lines.flatMap(l => l.slice(1).map((p, i) => pipe([l[i], p], r, hint, { sides: 3, ends: false })))), hint);
/** A straight course over the bridge at foot and the nut: [y, z] each. xs, xn: the places at both. tail: [y, z, share of the width], where the strings end below the bridge. on(i): where string i goes behind the nut. */
export const course = ({ xs, xn, foot, nut, tail, on }) => xs.map((x, i) => [...(tail ? [[x * (tail[2] ?? 1), tail[0], tail[1]]] : []), [x, ...foot], [xn[i], ...nut], ...(on ? [on(i, xn[i])] : [])]);

/** Round flat dots that look to the front. */
export const dots = (k, r, places, z, hint, seg = 10) => k.many(new T.CircleGeometry(r, seg), places.map(([x, y]) => [x, y, z]), hint);
export const dot = (k, r, x, y, z, hint, seg = 18) => mesh(new T.CircleGeometry(r, seg).translate(x, y, z), hint);
/** A sound hole with rings around it. rings: [[radius, hint], ...] from the outside. */
export const hole = (k, x, y, z, rings) => k.group(rings.map(([r, hint], i) => dot(k, r, x, y, z + .5 * i, hint, 20)));
/** Parts of flat rings on a front, for curls and lines of shell. where: [[x, y], ...], a: the angle where they begin, long: how far they go. */
export const arcs = (k, r, wide, a, long, where, z, hint, seg = 10) => k.many(new T.RingGeometry(r - wide / 2, r + wide / 2, seg, 1, a, long), where.map(([x, y]) => [x, y, z]), hint);
/** One flat shape many times on a front. */
export const flats = (k, shape, places, z, hint) => k.many(new T.ShapeGeometry(new T.Shape(shape.map(p => new T.Vector2(...p)))), places.map(([x, y, s = 1]) => [x, y, z, 0, s, Math.abs(s), 1]), hint);

/** Pegs of one kind. shape: [[radius, x], ...] from the wood outwards. where: [[x, y, z, ry], ...]. ry: 0 points to +x, PI to -x, PI / 2 to the back, -PI / 2 to the front. */
export const pegs = (k, shape, where, hint = M.ebony, sides = 6) => { const L = shape.at(-1)[1]; return k.many(turned([0, 0, 0], [L, 0, 0], shape.map(([r, x]) => [r, x / L]), hint, sides), where, hint); };
/** Pegs with a flat grip, or the buttons of a tuning machine. */
export const grips = (k, [long, wide, high, thick = 6], where, hint, r = 3) => k.many(k.weld(k.group(pipe([[0, 0, 0], [long, 0, 0]], r, hint, { sides: 4 }), k.at(k.box(wide, high, thick, hint), long + wide / 2, -high / 2, 0))), where, hint);
export const LEFT = PI, BACK = PI / 2, FRONT = -PI / 2;
/** Small round heads of nails or beads: [[x, y, z], ...]. */
export const studs = (k, r, where, hint) => k.many(new T.OctahedronGeometry(r), where, hint);
/** Round knobs on a shaft: their radius and how far they stand out. */
export const knobs = (k, r, long, where, hint, sides = 7) => pegs(k, [[r * .36, 0], [r * .3, long * .5], [r * .9, long * .62], [r, long * .82], [r * .55, long]], where, hint, sides);
/** A head behind the nut. Its parts begin at y = 0 on the plane z = 0, and it leans back by lean. */
export const head = (k, y, z, lean, ...parts) => k.at(k.turn(k.group(parts.flat()), -lean, 0, 0), 0, y, z);
/** A flat board from one side [[half width, y], ...], with its front at z. */
export const board = (k, s, thick, hint, z = 0) => k.at(k.extrude(outline(s.map(([w, y]) => [w, y])), thick, hint), 0, 0, z - thick / 2);

/** Turns an instrument that was built upright into the position in which it lies, over the middle of the floor. */
export function lying(node, turn) { const g = new T.Group(); g.add(node); node.rotation.set(...turn); const b = new T.Box3().setFromObject(g, true), c = b.getCenter(new T.Vector3()); node.position.set(-c.x, -b.min.y, -c.z); return g; }

/**
 * Lays the instrument into the hands. own: a point of the instrument in millimeters. room: the place in meters where it lies. right, left: the hands on the instrument, in its own space. A hand that is null hangs down.
 * So each hand stays on its string when the instrument moves.
 */
export function held(how, turn, own, room, right, left, more) {
  const e = new T.Euler(...turn), go = p => new T.Vector3(...p).multiplyScalar(.001).applyEuler(e), at = new T.Vector3(...room).sub(go(own));
  return { how, turn, at: at.toArray(), hands: [right, left].map(p => p && go(p).add(at).toArray()), ...more };
}
/** The neck points to the left hand and up by so many degrees. back: how far the front looks up. yaw: how far the neck goes to the front. */
export const neckUp = (degrees, back = -.08, yaw = 0) => [back, yaw, -(90 - degrees) * PI / 180];
