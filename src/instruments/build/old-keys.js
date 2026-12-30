// Keyboards, rows of equal pieces that move one by one, and tables: shared by the harpsichord, its jack, the clavichord and the celesta.
// Measures in millimeters go in, meters come out. The player sits at +z, so the bass is at -x.
import * as T from 'three';
import { isBlack } from '../../core/music.js';
import { group, many, mesh } from '../../core/kit.js';
import { skin, smooth } from './shapes.js';

export const mm = v => v / 1000;
/** For small things that stand close together: one thin outline and no shadow, so that they do not run into a dark spot. */
export const thin = hint => ({ ...hint, plain: true, cast: false });
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** From 0 to 1 while x goes from a to b, with a soft start and end. */
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** The value of a table [[x, y], ...] at x. log: the values change by equal shares, as string lengths do. */
export function table(rows, x, log = false) {
  let i = 1; while (i < rows.length - 1 && x > rows[i][0]) i++; const [a, p] = rows[i - 1], [b, q] = rows[i], t = (x - a) / (b - a);
  return log ? p * (q / p) ** t : p + (q - p) * t;
}

/** A row of equal pieces of one geometry. at: [[x, y, z, 0, sx, sy, sz], ...], as in many(). move(i, dy, dz, a) lifts one piece and turns it by the angle a about the x axis of its own zero. */
export function row(g, at, hint) {
  const m = many(g, at, hint), M = new T.Matrix4(), S = new T.Vector3();
  m.move = (i, dy, dz = 0, a = 0) => { const [x, y, z, , sx = 1, sy = sx, sz = sx] = at[i]; m.setMatrixAt(i, M.makeRotationX(a).scale(S.set(sx, sy, sz)).setPosition(x, y + dy, z + dz)); m.instanceMatrix.needsUpdate = true; };
  return m;
}

/** Many straight wires in one mesh. list: [[a, b], ...], points in millimeters. r: the radius. */
export function wires(list, r, hint) {
  const pos = [], nor = [], idx = [], A = new T.Vector3(), B = new T.Vector3(), t = new T.Vector3(), n = new T.Vector3(), b = new T.Vector3(), up = new T.Vector3(0, 1, 0), q = new T.Vector3();
  for (const [from, to] of list) {
    A.fromArray(from); B.fromArray(to); t.subVectors(B, A).normalize(); b.crossVectors(t, up).normalize(); n.crossVectors(b, t); const at = pos.length / 3;
    for (const p of [A, B]) for (let i = 0; i < 4; i++) { q.set(0, 0, 0).addScaledVector(n, [1, 0, -1, 0][i]).addScaledVector(b, [0, 1, 0, -1][i]); pos.push(mm(p.x + q.x * r), mm(p.y + q.y * r), mm(p.z + q.z * r)); nor.push(q.x, q.y, q.z); }
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; idx.push(at + i, at + 4 + i, at + j, at + j, at + 4 + i, at + 4 + j); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return mesh(g, thin(hint));
}

/** A strip that stands on a path, such as a bridge. pts: [[x, z], ...], base and top: how wide it is, from y0 to y1. */
export const ridge = (pts, base, top, y0, y1, hint) => skin(pts.map(([x, z], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; return [[-base, y0], [-top, y1], [top, y1], [base, y0]].map(([s, y]) => [mm(x + nx * s / 2), mm(y), mm(z + nz * s / 2)]); }), hint, { around: true, ends: true });
/** A smooth curve in the plane through points [[x, z], ...], as n + 1 points, made longer at both ends. */
export function through(pts, first = 0, last = 0, n = 40) {
  const out = (q, r, l) => { const e = l / Math.hypot(q[0] - r[0], q[1] - r[1]); return [q[0] + (q[0] - r[0]) * e, q[1] + (q[1] - r[1]) * e]; };
  return smooth([...(first ? [out(pts[0], pts[1], first)] : []), ...pts, ...(last ? [out(pts.at(-1), pts.at(-2), last)] : [])].map(([x, z]) => [x, 0, z]), n).map(v => [v.x, v.z]);
}

/** Where the keys of a keyboard are. w: the width of a natural key. The space behind the short keys is shared in equal parts, as makers do. Returns for each note { n, black, x, tail, left, right, cutL, cutR } in millimeters, with the middle of the keyboard at 0. */
export function plan({ low, high, w, sharp }) {
  const OCT = [0, 2, 4, 5, 7, 9, 11], natural = n => Math.floor(n / 12) * 7 + OCT.indexOf(n % 12), mid = n => { const o = Math.floor(n / 12) * 7, s = n % 12; return (o + (s < 5 ? .6 * (s + .5) : 3 + 4 / 7 * (s - 4.5))) * w; };
  const a = natural(low), b = natural(high) + 1, shift = (a + b) / 2 * w;
  return Array.from({ length: high - low + 1 }, (_, i) => {
    const n = low + i, black = isBlack(n), tail = mid(n) - shift; if (black) return { n, black, x: tail, tail, left: tail - sharp / 2, right: tail + sharp / 2 };
    const left = natural(n) * w - shift, right = left + w, L = n > low && isBlack(n - 1) ? mid(n - 1) - shift + sharp / 2 + .9 : left + .4, R = n < high && isBlack(n + 1) ? mid(n + 1) - shift - sharp / 2 - .9 : right - .4;
    return { n, black, x: (left + right) / 2, tail: (L + R) / 2, left: left + .4, right: right - .4, cutL: L, cutR: R };
  });
}

/** The outline of a natural key seen from above, [[x, z], ...]: a wide head and a tail between the short keys. */
export const naturalShape = (q, front, head, back) => [[q.left - q.x, front], [q.right - q.x, front], [q.right - q.x, front - head], [q.cutR - q.x, front - head], [q.cutR - q.x, back], [q.cutL - q.x, back], [q.cutL - q.x, front - head], [q.left - q.x, front - head]].map(([x, z]) => [mm(x), mm(z)]);

/**
 * A keyboard whose keys turn on their balance pins.
 * front, back: z of the front and of the back end of the covers; end: the far end of the levers; head: the length of the wide part of a natural; y: the top of the naturals; pin: z of the balance pins
 * cover: how thick the cover is; deep: how thick the wood; short: { long, high } of the short keys; M: { natural, sharp, wood }
 * Returns { node, list, press(n, dip) }: dip is how far the front goes down, in millimeters.
 */
export function keyboard(k, { low, high, w, sharp, front, back, end, head, y, pin, cover = 3, deep = 16, short, hints }) {
  const wood = { ...hints.wood, eachId: false }, list = plan({ low, high, w, sharp }), shapes = new Map(), node = group(), of = new Map(), flat = (pts, h, top) => { const m = k.extrude(pts, mm(h)); m.geometry.rotateX(Math.PI / 2).translate(0, mm(top - h / 2), 0); return m.geometry; };
  const add = (key, make, q) => { const s = shapes.get(key) || shapes.set(key, { make, at: [] }).get(key); s.at.push(q); };
  for (const q of list) {
    const c = q.black ? null : [q.cutL - q.x, q.cutR - q.x].map(v => v.toFixed(2)).join();
    if (q.black) {
      const h = short.high, z1 = back + short.long, s = sharp / 2, side = [[z1, y - 1], [z1 - 2.5, y + h], [back, y + h], [back, y - 1]];
      add('sharp', () => { const m = k.extrude(side.map(([z, v]) => [mm(z), mm(v)]), mm(sharp - 1.4)); return m.geometry.rotateY(-Math.PI / 2); }, q); hints.sharp && (shapes.get('sharp').hint = hints.sharp);
      add('leverB', () => new T.BoxGeometry(mm(2 * s - 1.6), mm(deep), mm(z1 - end)).translate(0, mm(y - cover - deep / 2), mm((z1 + end) / 2)), q); shapes.get('leverB').hint = wood;
    } else {
      add(`cover${c}`, () => flat(naturalShape(q, front, head, back), cover, y), q); shapes.get(`cover${c}`).hint = hints.natural;
      add(`wood${c}`, () => { const p = naturalShape({ ...q, left: q.left + .5, right: q.right - .5, cutL: q.cutL + .5, cutR: q.cutR - .5 }, front - 1.2, head, back); p[4][1] = p[5][1] = mm(end); return flat(p, deep, y - cover - .05); }, q); shapes.get(`wood${c}`).hint = wood;
    }
  }
  for (const { make, at, hint } of shapes.values()) { const m = many(make(), at.map(q => [mm(q.x), 0, 0]), hint); node.add(m); at.forEach((q, i) => of.set(q.n, [...(of.get(q.n) || []), [m, i, mm(q.x)]])); }
  const M = new T.Matrix4(), py = mm(y - cover - deep), pz = mm(pin);
  /** The angle of a key whose front goes down by dip millimeters. */
  const angle = dip => Math.asin(dip / (front - pin));
  const press = (n, dip) => { const a = angle(dip), c = Math.cos(a), s = Math.sin(a); for (const [m, i, x] of of.get(n) || []) { M.makeRotationX(a).setPosition(x, py - (py * c - pz * s), pz - (py * s + pz * c)); m.setMatrixAt(i, M); m.instanceMatrix.needsUpdate = true; } };
  return { node, list, press, at: n => list[n - low], lift: (z, dip) => (pin - z) * Math.tan(angle(dip)) };
}
