// Tubes of wood or brass that bend in one plane: trombone, cornett and serpent. Shells that are cut along the plane of the bend, sleeves, things that lie on a tube, and turned pieces. Units are meters.
import { frames, skin } from './shapes.js';

/** A value at a place from pairs [[place, value], ...] in rising order, without a corner at the pairs and without a bump between them. */
export function through(pairs) {
  const n = pairs.length, d = pairs.slice(1).map(([x, y], i) => (y - pairs[i][1]) / (x - pairs[i][0])), m = pairs.map((_, i) => (!i ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])));
  return x => { if (x <= pairs[0][0]) return pairs[0][1]; if (x >= pairs[n - 1][0]) return pairs[n - 1][1]; let i = 1; while (pairs[i][0] < x) i++; const [a, p] = pairs[i - 1], [b, q] = pairs[i], h = b - a, t = (x - a) / h, s = 1 - t; return s * s * (1 + 2 * t) * p + t * t * (1 + 2 * s) * q + h * t * s * (s * m[i - 1] - t * m[i]); };
}

/** The middle line of a tube: length, at(s) with the frame at the distance s from its start, and cut(a, b) with the points between two places. The frame goes on straight past both ends. */
export function line(pts) {
  const F = frames(pts), d = [0]; for (let i = 1; i < F.length; i++) d.push(d[i - 1] + F[i].p.distanceTo(F[i - 1].p)); const L = d.at(-1);
  const at = s => { let i = 1; while (i < F.length - 1 && d[i] < s) i++; const a = F[i - 1], b = F[i], f = (s - d[i - 1]) / (d[i] - d[i - 1]), k = Math.min(1, Math.max(0, f)), mix = q => a[q].clone().lerp(b[q], k).normalize(); return { p: a.p.clone().lerp(b.p, f), t: mix('t'), n: mix('n'), b: mix('b') }; };
  const cut = (a, b, n = 40) => Array.from({ length: n + 1 }, (_, i) => at(a + (b - a) * i / n).p.toArray());
  return { length: L, at, cut };
}
/** The point on a tube: s along it, the angle around it (0: along n of the frame) and the distance from the middle. */
export const onTube = (l, s, a, r) => { const f = l.at(s), c = Math.cos(a) * r, q = Math.sin(a) * r; return [f.p.x + f.n.x * c + f.b.x * q, f.p.y + f.n.y * c + f.b.y * q, f.p.z + f.n.z * c + f.b.z * q]; };

/** A part of the wall of a round tube, cut along two angles, with its glue faces. outer, inner: s => radius. */
export function shell(k, l, [s0, s1], outer, inner, [a0, a1], hint, { rows = 60, across = 14, face = hint } = {}) {
  const S = Array.from({ length: rows + 1 }, (_, i) => s0 + (s1 - s0) * i / rows), A = Array.from({ length: across + 1 }, (_, j) => a0 + (a1 - a0) * j / across), grid = r => S.map(s => A.map(a => onTube(l, s, a, r(s)))), out = grid(outer), inn = grid(inner), side = j => S.map((_, i) => [inn[i][j], out[i][j]]);
  return k.group(skin(out, hint, { flip: true }), skin(inn, face), skin(side(0), face), skin(side(across), face, { flip: true }), skin([inn[0], out[0]], face), skin([inn[rows], out[rows]], face, { flip: true }));
}
/** A round disc or, with a hole, a ring that lies on a tube around the point (s, a). r: its radius, on: s => the radius of the tube. bulge: how far its middle stands out. */
export function patch(l, s, a, r, on, hint, { hole = .02, lift = .0004, bulge = 0, turns = 24, rows = 4 } = {}) {
  return skin(Array.from({ length: rows }, (_, i) => Array.from({ length: turns }, (_, j) => { const q = r * (hole + (1 - hole) * i / (rows - 1)), w = j / turns * 2 * Math.PI, u = s + q * Math.cos(w); return onTube(l, u, a + q * Math.sin(w) / on(u), on(u) + lift + bulge * (1 - (q / r) ** 2)); })), hint, { around: true, flip: true });
}

/** A turned piece from a closed outline [[radius, height], ...], with its foot at a point and its axis along a direction. */
export function turned(k, outline, from, along, hint, seg = 40) {
  const m = k.revolve(outline, {}, hint, seg), up = new k.T.Vector3(0, 1, 0); m.geometry.applyQuaternion(new k.T.Quaternion().setFromUnitVectors(up, new k.T.Vector3(...along).normalize())).translate(...from); return m;
}
/** How far something has come after t seconds when it takes `time` seconds: a soft start and a soft stop. */
export const ease = (t, time) => { const x = Math.min(1, Math.max(0, t / time)); return x * x * (3 - 2 * x); };
