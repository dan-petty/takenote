// What the hurdy-gurdy and the harp share. Both are built in millimeters, and toMeters() makes them small at the end.
import * as T from 'three';
import { frames, skin } from './shapes.js';

const mix = (a, b, t) => a + (b - a) * t, clamp = v => Math.min(1, Math.max(0, v)), hill = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));

/** Keeps the last answer of a function: many points in a row ask for the same place. */
export const again = f => { let last, answer; return v => { if (v !== last) { answer = f(v); last = v; } return answer; }; };
/** Turns an object that was built in millimeters into meters. */
export function toMeters(o) {
  const done = new Set(), k = .001;
  o.traverse(m => { m.position.multiplyScalar(k); if (!m.geometry) return; if (!done.has(m.geometry)) { done.add(m.geometry); m.geometry.scale(k, k, k); } if (m.isInstancedMesh) { m.boundingBox = m.boundingSphere = null; /* three.js keeps them, and who has measured the thing before would leave them in millimeters */ const a = m.instanceMatrix.array; for (let i = 0; i < a.length; i += 16) for (const j of [12, 13, 14]) a[i + j] *= k; } });
  return o;
}
/** A flat bar along a path in the plane, cut out of a plate: path [[x, y], ...], width: a number or t => width. */
export function strap(k, path, width, depth, hint) {
  const w = typeof width === 'function' ? width : () => width, n = path.length - 1, side = s => path.map(([x, y], i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), h = s * w(i / n) / 2; return [x - (b[1] - a[1]) / l * h, y + (b[0] - a[0]) / l * h]; });
  return k.extrude([...side(1), ...side(-1).reverse()], depth, hint);
}
/** A turned piece on a line from a to b. profile: [[radius, share of the length], ...]. */
export function turned(a, b, profile, hint, sides = 20) {
  const [f] = frames([a, b]), d = b.map((v, i) => v - a[i]), ring = ([r, t]) => Array.from({ length: sides }, (_, j) => { const q = j / sides * 2 * Math.PI, c = Math.cos(q) * r, s = Math.sin(q) * r; return [0, 1, 2].map(i => a[i] + d[i] * t + f.n.getComponent(i) * c + f.b.getComponent(i) * s); });
  return skin(profile.map(ring), hint, { around: true, ends: true, flip: true });
}
/** Lays an object on a sloping plane: its y axis goes along up, and its z axis along the plane. */
export function lay(node, origin, up, along) {
  const g = new T.Group(), y = new T.Vector3(...up), z = new T.Vector3(...along); g.add(node); g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z), y, z)); g.position.set(...origin); return g;
}
/** Gives a mesh the exact normals of a smooth surface. at(p): the normal at a point. Pieces of one surface then meet without a line. */
export function polish(m, at) { const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, v = new T.Vector3(); for (let i = 0; i < p.count; i++) n.setXYZ(i, ...at(v.fromBufferAttribute(p, i)).normalize()); return m; }
/** The carved head of a woman with a band around her hair. y goes up to the crown, z is the front, and the chin is at y = 0. h: from the chin to the crown. */
export function lady(k, h, wood, hair, band) {
  // Rows from the neck to the crown: [height, half the width, front, back], as shares of h.
  const ROWS = [[-.5, .2, .1, -.32], [-.28, .19, .11, -.31], [-.12, .185, .13, -.31], [-.05, .2, .24, -.32], [0, .22, .33, -.33], [.06, .245, .36, -.35], [.16, .285, .365, -.38], [.3, .325, .365, -.42], [.45, .34, .37, -.45], [.6, .345, .375, -.46], [.75, .325, .345, -.43], [.87, .26, .265, -.34], [.95, .16, .165, -.21], [1, .02, .02, -.03]];
  const row = a => { let i = 1; while (i < ROWS.length - 1 && a > ROWS[i][0]) i++; const p = ROWS[i - 1], q = ROWS[i], t = clamp((a - p[0]) / (q[0] - p[0])); return [1, 2, 3].map(c => mix(p[c], q[c], t)); }, soft = again(a => { const l = [-.05, -.025, 0, .025, .05].map(d => row(a + d)); return [0, 1, 2].map(c => l.reduce((s, r) => s + r[c], 0) / 5); });
  // The face, d: the angle from the tip of the nose: nose, nostrils, sockets, brows, cheeks, lips and chin.
  const nose = a => (a < .335 ? hill(a, .335, .026) : mix(1, .2, clamp((a - .335) / .17)) * (a > .52 ? hill(a, .52, .05) : 1)), face = (a, d) => .115 * hill(d, 0, .15) * nose(a) + .03 * hill(d, .2, .08) * hill(a, .33, .028) - .042 * hill(d, .45, .22) * hill(a, .485, .05) + .016 * hill(d, .4, .35) * hill(a, .575, .03) + .016 * hill(d, .75, .28) * hill(a, .36, .1) + .034 * hill(d, 0, .27) * hill(a, .232, .024) + .03 * hill(d, 0, .22) * hill(a, .18, .024) + .03 * hill(d, 0, .32) * hill(a, .06, .045);
  const P = (a, t, grow = 0) => { const [x, f, b] = soft(a), d = Math.abs(t > Math.PI ? t - 2 * Math.PI : t), c = (f + b) / 2, r = (f - b) / 2; return [(x + grow) * Math.sin(t) * h, a * h, (c + (r + grow + (a > -.02 ? face(a, d) : 0)) * Math.cos(t)) * h]; }, turns = n => Array.from({ length: n }, (_, i) => i / n * 2 * Math.PI), rows = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  const edge = t => { const d = Math.abs(t > Math.PI ? t - 2 * Math.PI : t); return d < .9 ? .76 - .08 * (d / .9) ** 2 : mix(.68, -.02, clamp((d - .9) / .8) ** .85); }, wave = (a, t) => .012 * Math.sin(t * 17 + a * 15);
  const curls = skin(rows(16, q => turns(84).map(t => { const a = mix(edge(t), 1, q); return P(a, t, q ? .035 + .03 * Math.sin(Math.PI * Math.min(.5, q * 3)) + wave(a, t) : 0); })), hair, { around: true, ends: true, flip: true }), ribbon = skin([[0, .055], [0, .1], [.055, .1], [.055, .055]].map(([up, grow]) => turns(48).map(t => P(.8 - .11 * (1 - Math.cos(t)) + up, t, grow))), band, { around: true, flip: true });
  const eye = s => { const e = k.ball(.05 * h, wood, 12), [x, y, z] = P(.482, s * .44); e.geometry.scale(1.35, .72, .6).rotateY(s * .3).translate(x, y, z - .006 * h); return e; }, mouth = k.tube([-.27, -.13, 0, .13, .27].map(t => P(.206, t, .002)), .008 * h, { ...wood, tone: wood.tone * .4 }, 16, 5);
  return k.group(skin(rows(60, q => turns(52).map(t => P(mix(-.5, 1, q), t))), wood, { around: true, ends: true, flip: true }), curls, ribbon, eye(1), eye(-1), mouth);
}
/** A quick start: 0 at t = 0 and 1 after d seconds. */
export const soon = (t, d) => { const x = Math.min(1, Math.max(0, t / d)); return x * x * (3 - 2 * x); };
