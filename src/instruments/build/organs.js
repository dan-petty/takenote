// What the pipe organ and the two organ pipes share: the scale of a rank, the metal flue pipe with its lips, and boards that are cut open.
// Sizes: the usual scale, "Normalmensur": the pipe of the low C of an 8-foot stop is 155.5 mm wide, and 16 keys higher a pipe is half as wide (C. E. Pykett, Gottfried Silbermann's Fluework).
// The mouth takes a quarter of the way around and is a quarter as high as it is wide (Pykett, The physics of voicing organ flue pipes).
import * as T from 'three';
import { KIND, group, mesh } from '../../core/kit.js';
import { C_AIR, hz } from '../../core/music.js';
import { skin } from './shapes.js';
const { PI, cos, sin, min, max } = Math, MOUTH = PI / 4;

/** The inner width of a principal pipe in meters. by: so many keys narrower (or wider, below 0) than the usual scale. */
export const wide = (note, by = 0) => .1555 * 2 ** (-(note - 36 + by) / 16);
/** The length of an open pipe from the mouth to the top. The air swings a little beyond both ends, together 5/3 of the width: the rule of Cavaille-Coll (de.wikipedia.org, Orgelpfeife). */
export const tall = (note, d) => C_AIR / (2 * hz(note)) - d * 5 / 3;
/** The same for a pipe with a stopper: a quarter of the wave, and only the mouth adds to it. */
export const stopped = (note, d) => C_AIR / (4 * hz(note)) - d * 4 / 3;
/** How high the mouth is open, and how high the flat leaf above it is, as shares of the width of the pipe. */
export const CUT = PI / 16, LEAF = 1.35, UNDER = .8;

/**
 * The wall of a round metal pipe with its flat lips. The mouth looks along +x, and y = 0 is the upper face of the languid.
 * ys: the heights. radius(y). half: only the half behind z = 0. inside: a wall that one sees from within. lower: the foot, which ends in the lower lip.
 */
function wall(ys, radius, d, hint, { half, inside, cols, lower, cut = CUT }) {
  const c = cut * d, a = y => (y > c ? (y < c + LEAF * d ? MOUTH * (1 - ((y - c) / (LEAF * d)) ** 1.7) : 0) : y >= 0 ? MOUTH : -y < UNDER * d ? MOUTH * Math.sqrt(1 - (y / (UNDER * d)) ** 2) : 0);
  const round = ys.map(y => { const from = a(y), to = half ? PI : 2 * PI - from, r = radius(y); return Array.from({ length: cols + 1 }, (_, j) => { const t = from + (to - from) * j / cols; return [r * cos(t), y, -r * sin(t)]; }); });
  const flat = ys.filter(y => a(y) > 0 && (lower || y >= c)).map(y => { const t = a(y), r = radius(y), x = r * cos(t), w = r * sin(t); return (half ? [0, .5, 1] : [-1, -.4, .4, 1]).map(s => [x, y, -w * s]); });
  // Where the leaf ends in a point, the round wall closes.
  const top = ys.find(y => y >= c + LEAF * d), end = ys.findLast(y => y <= -UNDER * d); if (top != null && flat.length) flat.push(flat[0].map(() => [radius(top), top, 0])); if (top == null && end != null) flat.unshift(flat[0].map(() => [radius(end), end, 0]));
  // The columns of the round wall shift from row to row beside the leaf, so its normals come from the circle and not from the triangles.
  const curved = skin(round, hint, { flip: !inside }), n = curved.geometry.attributes.normal, p = curved.geometry.attributes.position; for (let i = 0; i < n.count; i++) { const l = Math.hypot(p.getX(i), p.getZ(i)) * (inside ? -1 : 1); n.setXYZ(i, p.getX(i) / l, 0, p.getZ(i) / l); }
  return [curved, ...(flat.length > 1 ? [skin(flat, hint, { flip: !inside })] : [])];
}
const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
/** The black face where the wall is cut, between two lines in the plane z = 0. */
const face = (a, b, hint) => skin([a, b].map(l => l.map(([x, y]) => [x, y, .0004])), { ...hint, kind: KIND.cut, tone: 0 });

/** The body of a flue pipe from the languid to the top. d: outer width, l: length, t: thickness of the wall, half: cut open, cut: the height of the mouth as a share of d. */
export function body(d, l, hint, { half = false, t = .001, cols = 20, rows = 7, cut = CUT } = {}) {
  const c = cut * d, h = c + LEAF * d, ys = [0, c, ...steps(c, h, rows).slice(1), ...(half ? steps(h, l, 5).slice(1) : [l])], out = wall(ys, () => d / 2, d, hint, { half, cols, cut }), inn = wall(half ? ys : [h, l], () => d / 2 - t, d, hint, { half, inside: true, cols, cut });
  const rim = (r, q) => Array.from({ length: cols + 1 }, (_, j) => { const u = (half ? PI : 2 * PI) * j / cols; return [r * cos(u), q, -r * sin(u)]; }), g = group(out, inn, skin([rim(d / 2, l), rim(d / 2 - t, l)], hint, { flip: true })); if (!half) return g;
  const lip = y => { const u = min(1, max(0, (y - c) / (h - c))); return cos(MOUTH * (1 - u ** 1.7)); }, up = ys.filter(y => y >= c);
  g.add(face(up.map(y => [d / 2 * lip(y), y]), up.map(y => [(d / 2 - t) * lip(y), y]), hint), face(ys.map(y => [t - d / 2, y]), ys.map(y => [-d / 2, y]), hint)); return g;
}
/** The foot of a flue pipe: a cone that ends in the lower lip. f: its length, toe: the width at its lower end. */
export function foot(d, f, toe, hint, { half = false, t = .001, cols = 20, rows = 6 } = {}) {
  const ys = [...(half ? steps(-f, -UNDER * d, 3).slice(0, -1) : [-f]), ...steps(-UNDER * d, 0, rows)], r = y => toe / 2 + (d - toe) / 2 * (1 + y / f), out = wall(ys, r, d, hint, { half, cols, lower: true }); if (!half) return group(out);
  const lip = y => cos(-y < UNDER * d ? MOUTH * Math.sqrt(1 - (y / (UNDER * d)) ** 2) : 0);
  return group(out, wall(ys, y => r(y) - t, d, hint, { half, inside: true, cols, lower: true }), face(ys.map(y => [r(y) * lip(y), y]), ys.map(y => [(r(y) - t) * lip(y), y]), hint), face(ys.map(y => [t - r(y), y]), ys.map(y => [-r(y), y]), hint));
}

/** A board that is cut along z = 0, with half of each hole in the cut. x: [from, to], y: [low, high], deep: how far it goes back, holes: [[x, r], ...]. */
export function board([a, b], [low, high], deep, holes, hint) {
  const s = new T.Shape(); s.moveTo(a, 0); for (const [x, r] of holes) { s.lineTo(x - r, 0); s.absarc(x, 0, r, PI, 0, true); } s.lineTo(b, 0); s.lineTo(b, deep); s.lineTo(a, deep);
  const g = new T.ExtrudeGeometry(s, { depth: high - low, bevelEnabled: false, curveSegments: 14 }).rotateX(-PI / 2).translate(0, low, 0), cuts = [a, ...holes.flatMap(([x, r]) => [x - r, x + r]), b];
  return group(mesh(g, hint), Array.from({ length: cuts.length / 2 }, (_, i) => cutFace([cuts[2 * i], cuts[2 * i + 1]], [low, high], hint)));
}
/** A black cut face in the plane z = 0. */
export const cutFace = ([a, b], [low, high], hint) => face([[a, low], [b, low]], [[a, high], [b, high]], hint);
