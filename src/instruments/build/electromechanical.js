// Shared by the tonewheel, the organ, the turning speaker and the electric piano: pieces in millimeters, wheels with teeth that can change, and the table of the tone generator.
import { T, bar, group, mesh, revolve, tube } from '../../core/kit.js';
import { hz } from '../../core/music.js';

export const mm = v => v / 1000, pt = p => p.map(mm);
/** A round rod between two points. */
export const rod = (a, b, r, hint, sides = 14) => bar(pt(a), pt(b), mm(r), hint, sides);
/** A round tube or wire along points. */
export const cord = (pts, r, hint, seg, sides = 8) => tube(pts.map(pt), mm(r), hint, seg, sides);
/** A turned piece on an axis through p. line: closed outline [[radius, place along the axis], ...]. */
export function spun(p, axis, line, hint, seg = 32) {
  const m = revolve(line.map(pt), {}, hint, seg); if (axis === 'x') m.geometry.rotateZ(-Math.PI / 2); if (axis === 'z') m.geometry.rotateX(Math.PI / 2); m.geometry.translate(...pt(p)); return m;
}
/** A coil spring around an axis along z through [x, y]. */
export const spring = ([x, y], z0, z1, R, r, turns, hint, per = 12) => { const n = Math.round(turns * per); return cord(Array.from({ length: n + 1 }, (_, i) => { const a = i / per * 2 * Math.PI; return [x + R * Math.cos(a), y + R * Math.sin(a), z0 + (z1 - z0) * i / n]; }), r, hint, n, 6); };
/** Puts pieces that are drawn around their axis in a group that turns about this axis. */
export const pivot = (p, ...pieces) => { const g = group(...pieces); g.position.set(...pt(p)); return g; };

/**
 * A disc with an edge of n points that can change while the page runs, so that one wheel can take the teeth of each other one. It lies around the z axis from z = a to z = b.
 * shape(f): f(i) puts the place of point i into the list that it gets, [x, y] in millimeters, counter-clockwise. Points in one place are allowed.
 */
export function cog(n, bore, a, b, face, edge) {
  const make = (count, idx, hint) => { const g = new T.BufferGeometry(); for (const k of ['position', 'normal']) g.setAttribute(k, new T.BufferAttribute(new Float32Array(count * 3), 3)); g.setIndex(idx); const m = mesh(g, hint); m.frustumCulled = false; return m; };
  const sides = [], flat = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n, q = 4 * i; sides.push(q, q + 1, q + 2, q, q + 2, q + 3); flat.push(2 * i, 2 * i + 1, 2 * j + 1, 2 * i, 2 * j + 1, 2 * j); const w = 2 * n; flat.push(w + 2 * i, w + 2 * j + 1, w + 2 * i + 1, w + 2 * i, w + 2 * j, w + 2 * j + 1); }
  const rim = make(4 * n, sides, edge), disc = make(4 * n, flat, face), P = new Float64Array(2 * n), N = new Float64Array(2 * n), q = [0, 0], za = mm(a), zb = mm(b);
  const shape = f => {
    for (let i = 0; i < n; i++) { f(i, q); P[2 * i] = mm(q[0]); P[2 * i + 1] = mm(q[1]); }
    for (let i = 0, u = 1, v = 0; i < 2 * n; i++) { const c = i % n, d = (c + 1) % n, x = P[2 * d] - P[2 * c], y = P[2 * d + 1] - P[2 * c + 1], l = Math.hypot(x, y); if (l > 1e-8) { u = y / l; v = -x / l; } N[2 * c] = u; N[2 * c + 1] = v; }
    const rp = rim.geometry.attributes.position, rn = rim.geometry.attributes.normal, dp = disc.geometry.attributes.position, dn = disc.geometry.attributes.normal;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, h = (i + n - 1) % n;
      for (const [s, o] of ENDS) { let u = N[2 * i], v = N[2 * i + 1]; const w = s ? j : h; if (u * N[2 * w] + v * N[2 * w + 1] > .8) { u += N[2 * w]; v += N[2 * w + 1]; const l = Math.hypot(u, v); u /= l; v /= l; } const e = s ? j : i; for (const c of o) { rp.setXYZ(4 * i + c, P[2 * e], P[2 * e + 1], c === 0 || c === 1 ? za : zb); rn.setXYZ(4 * i + c, u, v, 0); } }
      const l = Math.hypot(P[2 * i], P[2 * i + 1]), k = mm(bore) / l; for (const [w, z, s] of [[0, zb, 1], [2 * n, za, -1]]) { dp.setXYZ(w + 2 * i, P[2 * i] * k, P[2 * i + 1] * k, z); dp.setXYZ(w + 2 * i + 1, P[2 * i], P[2 * i + 1], z); dn.setXYZ(w + 2 * i, 0, 0, s); dn.setXYZ(w + 2 * i + 1, 0, 0, s); }
    }
    for (const x of [rp, rn, dp, dn]) x.needsUpdate = true;
  };
  return { node: group(rim, disc), shape };
}
const ENDS = [[0, [0, 3]], [1, [1, 2]]];

// The generator of the console organ: the motor turns its shaft 20 times in a second, and twelve pairs of gears make the twelve notes of an octave.
// Teeth of the driving and of the driven gear for C to B: electricdruid.net, Technical aspects of the Hammond Organ (mechanics table "hammond").
export const TURNS = 20, GEARS = [[85, 104], [71, 82], [67, 73], [105, 108], [103, 100], [84, 77], [74, 64], [98, 80], [96, 74], [88, 64], [67, 46], [108, 70]];
export const LOWEST = 24, HIGHEST = 114; // wheel 1 sounds C1, and wheel 91 sounds F#8
/** The wheel that sounds a note: its number from 1 to 91, its teeth, its gears and its frequency. mate: the teeth of the other wheel on the same shaft, 0 for a blank one. */
export function wheelOf(note) {
  const i = note - LOWEST, top = i >= 84, pair = top ? i - 79 : i % 12, teeth = top ? 192 : 2 << Math.floor(i / 12), [drive, driven] = GEARS[pair];
  // The wheels sit in pairs on their shafts: 2 with 32 teeth, 4 with 64, 8 with 128, and 16 with 192 or with a blank wheel (b3world.com, theory of operation, 5-5).
  const mate = top ? 16 : teeth === 16 ? (pair >= 5 ? 192 : 0) : teeth < 16 ? teeth * 16 : teeth / 16;
  return { number: i + 1, pair, teeth, mate, drive, driven, turns: TURNS * drive / driven, f: TURNS * teeth * drive / driven };
}
/** How many cents a wheel is off the usual pitch of its note. */
export const off = note => 1200 * Math.log2(wheelOf(note).f / hz(note));
