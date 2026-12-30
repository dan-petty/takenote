// Free reeds: metal tongues that swing through a slot of their own size. For the accordion and the harmonica.
import * as T from 'three';
import { mesh } from '../../core/kit.js';

/** A frame in space as a matrix. x and z: directions of its axes, at right angles to each other. y follows from them. */
export const frame = (p, x, z) => { const X = new T.Vector3(...x).normalize(), Z = new T.Vector3(...z).normalize(); return new T.Matrix4().makeBasis(X, Z.clone().cross(X), Z).setPosition(...p); };
/** A frame m, moved by [x, y, z] in its own directions and stretched by [a, b, c]. */
export const inside = (m, [x, y, z], [a, b, c] = [1, 1, 1]) => m.clone().multiply(new T.Matrix4().makeTranslation(x, y, z)).multiply(new T.Matrix4().makeScale(a, b, c));
/** Many copies of one shape, each with its own matrix. */
export function copies(g, frames, hint) { const m = new T.InstancedMesh(g.isMesh ? g.geometry : g, null, frames.length); frames.forEach((f, i) => m.setMatrixAt(i, f)); m.frustumCulled = false; m.frames = frames; Object.assign(m.userData, { eachId: true, ...hint }); return m; }

const R = new T.Matrix4(), P = new T.Matrix4(), Q = new T.Matrix4(), O = new T.Matrix4();
/** Turns copy i around an axis of the model that goes through p, or puts it back to rest with angle 0. axis: a unit vector. Makes no objects. */
export function swing(m, i, angle, p, axis) { O.copy(m.frames[i]); if (angle) O.premultiply(P.makeTranslation(-p[0], -p[1], -p[2])).premultiply(R.makeRotationAxis(axis, angle)).premultiply(Q.makeTranslation(p[0], p[1], p[2])); m.setMatrixAt(i, O); m.instanceMatrix.needsUpdate = true; }
/** Moves copy i by d in the space of the model. */
export function shift(m, i, d) { O.copy(m.frames[i]).premultiply(P.makeTranslation(d[0], d[1], d[2])); m.setMatrixAt(i, O); m.instanceMatrix.needsUpdate = true; }

/** A box from its lowest corner a to its highest corner b, as geometry. */
export const block = (a, b) => new T.BoxGeometry(...a.map((v, i) => b[i] - v)).translate(...a.map((v, i) => (v + b[i]) / 2));
/** A closed ring of points with round corners: half width w, half height h. Each corner has n steps, and each side two more points at the distance `mark` from the corner. */
export function rounded(w, h, r, n = 5, mark = 0) {
  const out = [];
  for (let c = 0; c < 4; c++) { const [sx, sy] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][c], a0 = c * Math.PI / 2, m = mark ? (c % 2 ? [[sx * (w - mark), sy * h], [sx * w, sy * (h - mark)]] : [[sx * w, sy * (h - mark)], [sx * (w - mark), sy * h]]) : []; if (mark) out.push(m[0]); for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI / 2; out.push([sx * (w - r) + r * Math.cos(a), sy * (h - r) + r * Math.sin(a)]); } if (mark) out.push(m[1]); }
  return out;
}
/** Flat pieces from their corners, with a sharp edge between them. */
export function faces(list, hint) { const pos = []; for (const f of list) for (let i = 1; i < f.length - 1; i++) pos.push(...f[0], ...f[i], ...f[i + 1]); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return mesh(g, hint); }
