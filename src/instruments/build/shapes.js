// Shapes that many instruments share: lofts, plates with an arch, ribbons on a surface, bent tubes with a changing bore. Units are meters.
import * as T from 'three';
import { mesh } from '../../core/kit.js';

/** A mesh from a grid of points rows[i][j] = [x, y, z]. around: the last column joins the first one. ends: closes the first and the last row with a cap. */
export function skin(rows, hint, { around = false, ends = false, flip = false } = {}) {
  const n = rows.length, m = rows[0].length, pos = rows.flat(2), idx = [];
  const put = (a, b, c) => (flip ? idx.push(a, c, b) : idx.push(a, b, c));
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < (around ? m : m - 1); j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; put(a, c, b); put(b, c, d); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (around && !flip) { /* the seam has one row of points, so its normals are smooth already */ }
  if (!ends) return mesh(g, hint);
  // The caps have their own points: a sharp edge stays sharp.
  const cap = (row, back) => { const c = [0, 1, 2].map(k => row.reduce((s, p) => s + p[k], 0) / row.length), at = pos.length / 3, tri = []; pos.push(...c, ...row.flat()); for (let j = 0; j < row.length; j++) { const a = at + 1 + j, b = at + 1 + (j + 1) % row.length; tri.push(...(back ? [at, a, b] : [at, b, a])); } return tri; };
  const tri = [...cap(rows[0], !flip), ...cap(rows[n - 1], flip)], out = new T.BufferGeometry(); out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.setIndex([...idx, ...tri]); out.computeVertexNormals(); return mesh(out, hint);
}

/** Flat faces with sharp edges between them, for what is carved or folded. */
export const facets = m => { m.geometry = m.geometry.toNonIndexed(); m.geometry.computeVertexNormals(); return m; };
/** Straight rods as one mesh: [[from, to, radius], ...]. Four sides are enough for a thing that is thin. */
export const beams = (k, list, hint, sides = 4) => k.weld(k.group(list.map(([a, b, r]) => k.bar(a, b, r, {}, sides))), hint);

/** Points along a chain of cubic Bezier curves in the plane. from: [x, y]; each part: [c1, c2, to]. */
export function curve(from, parts, n = 12) {
  const out = [from]; let p = from;
  for (const [a, b, q] of parts) { for (let i = 1; i <= n; i++) { const t = i / n, s = 1 - t; out.push([0, 1].map(k => s * s * s * p[k] + 3 * s * s * t * a[k] + 3 * s * t * t * b[k] + t * t * t * q[k])); } p = q; }
  return out;
}
/** A quarter of an oval between two points on the axes, a little fuller than a circle. */
export const quarter = (w, h, power = 2.25, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * Math.PI / 2; return [w * Math.sin(t) ** (2 / power), h * (1 - Math.cos(t) ** (2 / power))]; });

/** The half width of a body at each place of its length, from the points [half width, length] of one side. */
export function widthOf(side) {
  return u => { if (u <= side[0][1]) return side[0][0]; for (let i = 1; i < side.length; i++) { const [a, p] = side[i - 1], [b, q] = side[i]; if (u <= q) return q - p < 1e-9 ? b : a + (b - a) * (u - p) / (q - p); } return side.at(-1)[0]; };
}
/** The outline of a body as a closed polygon [[x, z], ...] from one side. */
export const outline = side => [...side, ...side.slice(1, -1).reverse().map(([x, z]) => [-x, z])];

/**
 * A plate over a body. side: [[half width, z], ...] from one end to the other. height(z, s): the upper face, s from -1 to 1 across.
 * thick: the thickness at a place. The plate is closed: it has a lower face and an edge.
 */
export function plate(side, height, thick, hint, across = 22) {
  const cols = Array.from({ length: across + 1 }, (_, j) => Math.sin((j / across - .5) * Math.PI)), top = [], low = [], t = typeof thick === 'function' ? thick : () => thick;
  for (const [w, z] of side) { top.push(cols.map(s => [s * w, height(z, s), z])); low.push(cols.map(s => [s * w, height(z, s) - t(z, s), z])); }
  const rim = [...top.map(r => r.at(-1)), ...[...top].reverse().map(r => r[0])], base = [...low.map(r => r.at(-1)), ...[...low].reverse().map(r => r[0])], g = new T.Group();
  g.add(skin(top, hint), skin(low, hint, { flip: true }), skin([rim, base], hint, { around: true })); return g;
}
/** A flat band on a surface: pts [[x, z], ...], width: a number or t => width for t from 0 to 1, y(x, z): the surface below it. For sound holes, inlays and purfling. */
export function ribbon(pts, width, y, hint, lift = .0004) {
  const w = typeof width === 'function' ? width : () => width, rows = pts.map(([x, z], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], h = w(i / (pts.length - 1)) / 2; return [-1, -.33, .33, 1].map(k => { const px = x + n[0] * h * k, pz = z + n[1] * h * k; return [px, y(px, pz) + lift, pz]; }); });
  return skin(rows, hint);
}
/** A round dot on a surface. */
export function spot(x, z, r, y, hint, lift = .0004) { return skin(Array.from({ length: 4 }, (_, i) => Array.from({ length: 20 }, (_, j) => { const a = j / 20 * 2 * Math.PI, q = r * Math.max(.02, i / 3), px = x + q * Math.cos(a), pz = z + q * Math.sin(a); return [px, y(px, pz) + lift, pz]; })), hint, { around: true, flip: true }); }

/** A frame that goes along a path without twist: for each point { p, t (forward), n, b }. */
export function frames(pts) {
  const P = pts.map(p => (p.isVector3 ? p : new T.Vector3(...p))), out = []; let n = null;
  for (let i = 0; i < P.length; i++) {
    const t = P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize();
    if (!n) n = Math.abs(t.y) < .9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0); n = n.clone().sub(t.clone().multiplyScalar(n.dot(t))).normalize(); out.push({ p: P[i], t, n, b: t.clone().cross(n) });
  } return out;
}
/** A smooth path through points, as n + 1 points at equal steps. */
export const smooth = (pts, n = pts.length * 10, tension = .5) => new T.CatmullRomCurve3(pts.map(p => (p.isVector3 ? p : new T.Vector3(...p))), false, 'catmullrom', tension).getSpacedPoints(n);
/** A pipe along a path. radius: a number or t => radius, t from 0 to 1 along it. bore: with a wall thickness the ends are open and show the inside. */
export function pipe(pts, radius, hint, { sides = 20, wall = 0, ends = !wall } = {}) {
  const F = frames(pts), r = typeof radius === 'function' ? radius : () => radius, last = F.length - 1, loop = (f, q) => Array.from({ length: sides }, (_, j) => { const a = j / sides * 2 * Math.PI, c = Math.cos(a) * q, s = Math.sin(a) * q; return [f.p.x + f.n.x * c + f.b.x * s, f.p.y + f.n.y * c + f.b.y * s, f.p.z + f.n.z * c + f.b.z * s]; }), out = F.map((f, i) => loop(f, r(i / last)));
  if (!wall) return skin(out, hint, { around: true, ends, flip: true });
  const inn = F.map((f, i) => loop(f, Math.max(1e-5, r(i / last) - wall))), g = new T.Group();
  g.add(skin(out, hint, { around: true, flip: true }), skin(inn, hint, { around: true }), skin([inn[0], out[0]], hint, { around: true, flip: true }), skin([out[last], inn[last]], hint, { around: true, flip: true })); return g;
}
/** Points on a circle or a part of it, in the plane of two axes. */
export const arc = (c, r, a, b, n = 16, u = [1, 0, 0], v = [0, 1, 0]) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return c.map((q, k) => q + r * (Math.cos(t) * u[k] + Math.sin(t) * v[k])); });
/** The length of a path. */
export const long = pts => pts.reduce((s, p, i) => (i ? s + Math.hypot(...[0, 1, 2].map(k => (p.isVector3 ? p.getComponent(k) - pts[i - 1].getComponent(k) : p[k] - pts[i - 1][k]))) : 0), 0);
