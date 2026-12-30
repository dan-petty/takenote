// What the trumpets share: bent tubes that fit round a casing, the piston valve with its ports, the flare of a bell and the mouthpiece.
// Directions around a valve are angles in degrees: 0 is +x, 90 is +z, 180 is -x. Functions take meters if they do not say otherwise.
import { M, shade } from '../../core/materials.js';
import { T, mesh } from '../../core/kit.js';
import { frames, long, skin } from './shapes.js';

export const mm = v => v / 1000, deg = a => a * Math.PI / 180, lengthOf = long;
const minus = (a, b) => a.map((v, i) => v - b[i]), plus = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };

/** A path with straight runs and round corners, as a tube bender makes it. r: the radius of the corners. */
export function bent(pts, r, n = 10) {
  const out = [pts[0]], put = p => { if (Math.hypot(...minus(p, out.at(-1))) > 1e-6) out.push(p); };
  for (let i = 1; i < pts.length - 1; i++) {
    const u = unit(minus(pts[i], pts[i - 1])), v = unit(minus(pts[i + 1], pts[i])), turn = Math.acos(Math.min(1, Math.max(-1, dot(u, v)))); if (turn < 1e-3) { put(pts[i]); continue; }
    const from = plus(pts[i], u, -r * Math.tan(turn / 2)), side = unit(plus(v, u, -dot(u, v)));
    for (let j = 0; j <= n; j++) { const a = turn * j / n; put(plus(plus(from, u, r * Math.sin(a)), side, r * (1 - Math.cos(a)))); }
  } put(pts.at(-1)); return out;
}
/**
 * A tube along a path. radius: a number or index => radius. wall: with a thickness it is open and shows its inside.
 * from, to: { at: [x, z], R, a, inside } fits this end to a round wall with the axis at [x, z]: around a casing, or inside a piston.
 */
export function duct(path, radius, hint, { sides = 20, wall = 0, from, to, ends = !wall && !from && !to, inner = hint } = {}) {
  const r = typeof radius === 'function' ? radius : () => radius, half = path.length / 2;
  const fit = (p, e, thin) => { const c = Math.cos(deg(e.a)), s = Math.sin(deg(e.a)), x = p[0] - e.at[0], z = p[2] - e.at[1], across = z * c - x * s, need = Math.sqrt(Math.max(0, (e.inside && thin ? e.R - .0002 : e.R) ** 2 - across ** 2)), away = x * c + z * s, q = e.inside ? Math.min(away, need) : Math.max(away, need); return [e.at[0] + q * c - across * s, p[1], e.at[1] + q * s + across * c]; };
  const rows = thin => frames(path).map((f, i) => Array.from({ length: sides }, (_, j) => { const a = j / sides * 2 * Math.PI, q = Math.max(1e-5, r(i) - thin), c = Math.cos(a) * q, s = Math.sin(a) * q, p = [f.p.x + f.n.x * c + f.b.x * s, f.p.y + f.n.y * c + f.b.y * s, f.p.z + f.n.z * c + f.b.z * s], e = i < half ? from : to; return e ? fit(p, e, thin) : p; }));
  const out = rows(0); if (!wall) return skin(out, hint, { around: true, ends, flip: true });
  const inn = rows(wall), g = new T.Group(); g.add(skin(out, hint, { around: true, flip: true }), skin(inn, inner, { around: true }));
  if (!from) g.add(skin([inn[0], out[0]], hint, { around: true, flip: true })); if (!to) g.add(skin([out.at(-1), inn.at(-1)], hint, { around: true, flip: true })); return g;
}

/** A round wall with round holes: the skin of a piston or of a casing. holes: [{ a, y, r }]. from, to: the part of the circle that is there, in degrees. */
export function pierced(R, low, high, holes, hint, { from = 0, to = 360, inward = false, steps = 72 } = {}) {
  const pos = [], nor = [], round = v => Math.round(v * 1e6) / 1e6, near = (a, b) => ((a - b + 540) % 360) - 180, cols = new Set([round(from), round(to)]); for (let i = 1; i < steps; i++) cols.add(round(from + (to - from) * i / steps));
  for (const h of holes) for (let j = 0; j <= 14; j++) { let a = h.a + Math.asin(h.r / R * Math.cos(Math.PI * j / 14)) * 180 / Math.PI; while (a < from) a += 360; while (a >= from + 360) a -= 360; if (a < to) cols.add(round(a)); }
  const list = [...cols].sort((a, b) => a - b), open = (h, a) => Math.sqrt(Math.max(0, h.r ** 2 - (R * Math.sin(deg(near(a, h.a)))) ** 2)), put = (a, y) => { const c = Math.cos(deg(a)), s = Math.sin(deg(a)), k = inward ? -1 : 1; pos.push(R * c, y, R * s); nor.push(k * c, 0, k * s); };
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1], b = list[i], mid = (a + b) / 2, here = holes.filter(h => Math.abs(near(mid, h.a)) < 90 && open(h, mid) > 0).sort((p, q) => p.y - q.y); let base = [low, low];
    for (const [ya, yb, next] of [...here.map(h => [h.y - open(h, a), h.y - open(h, b), [h.y + open(h, a), h.y + open(h, b)]]), [high, high]]) { const quad = [[a, base[0]], [b, base[1]], [b, yb], [a, ya]]; for (const q of inward ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) put(...quad[q]); base = next; }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return mesh(g, hint);
}

// The valve after Francois Perinet. Each of its three ports is a short tube through the piston. At rest the lowest pair of holes meets the air tubes
// of the casing. One stroke further down the pair above it meets them, and the two holes on the side of the loop meet the ends of the loop.
/** Travel of the piston, and the heights of the two ends of a loop above the air tubes, in millimeters. Photos of three trumpets give 15 to 16 for the travel and 20 between the two ends. */
export const STROKE = 16, HIGH = 17.5, LOW = -2.5;
/** The middle line of a port between two holes of a piston on the y axis. a, h: angle and height of each hole. It climbs near its lower hole: there it gets out of the way of the port beside it. */
export function portLine(R, [a, h], [b, g], n = 18) {
  const A = [Math.cos(deg(a)), Math.sin(deg(a))], B = [Math.cos(deg(b)), Math.sin(deg(b))];
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = 1 - t, u = s * s * (s + 1.5 * t) * R, v = t * t * (t + 1.5 * s) * R, c = Math.min(1, (h < g ? t : s) / .7); return [A[0] * u + B[0] * v, Math.min(h, g) + Math.abs(g - h) * c * c * (3 - 2 * c), A[1] * u + B[1] * v]; });
}
/** A port as a tube that ends flush with the skin of the piston. It starts with a round ring just outside, so it fills its hole. A straight one keeps its bore, and the others are narrower in the middle, because three of them share the room. */
export function port(R, ends, r, hint, more = {}, steps) {
  const rim = ([a, h]) => [Math.cos(deg(a)) * R * 1.1, h, Math.sin(deg(a)) * R * 1.1], fit = ([a]) => ({ at: [0, 0], R, a, inside: true }), line = [rim(ends[0]), ...portLine(R, ...ends, steps), rim(ends[1])], n = line.length - 3, waist = ends[0][1] === ends[1][1] && Math.cos(deg(ends[0][0] - ends[1][0])) < -.99 ? 0 : .22;
  return duct(line, i => r * (1 - waist * Math.sin(Math.PI * Math.min(1, Math.max(0, (i - 1) / n)))), hint, { sides: 24, from: fit(ends[0]), to: fit(ends[1]), ...more });
}

/** Radius of a bell at a distance from its rim, in millimeters. table: [[distance, radius], ...] from the rim backward. */
export const flare = table => d => { let i = 1; while (i < table.length - 1 && table[i][0] < d) i++; const [a, p] = table[i - 1], [b, q] = table[i], t = Math.min(1, Math.max(0, (d - a) / (b - a))), m = j => { const [x0, y0] = table[Math.max(0, j - 1)], [x1, y1] = table[Math.min(table.length - 1, j + 1)]; return (y1 - y0) / (x1 - x0); }, h = b - a; return p * (1 + 2 * t) * (1 - t) ** 2 + h * m(i - 1) * t * (1 - t) ** 2 + q * t * t * (3 - 2 * t) + h * m(i) * t * t * (t - 1); };

/** A turned piece along x. outline: [[x, radius], ...] in millimeters, from left to right; inside: the same for its bore. at: [x, y, z] in meters. */
export function turned(k, outline, inside, at, hint, seg = 40) {
  const o = k.revolve([...outline.map(([x, r]) => [mm(r), mm(x)]), ...[...inside].reverse().map(([x, r]) => [mm(r), mm(x)])], { crease: .7 }, hint, seg); o.geometry.rotateZ(-Math.PI / 2).translate(...at); return o;
}
/** A sleeve or a ring around a tube that runs along x, from x to x + w. Millimeters, at: [y, z] in meters. */
export const sleeve = (k, x, w, r, [y, z], hint, bead = .5) => turned(k, [[0, r - bead], [bead, r], [w - bead, r], [w, r - bead]], [[0, r * .8], [w, r * .8]], [mm(x), y, z], hint, 28);
export const STEEL = shade(M.nickel, -.06);
/** A ring with fine grooves on its edge, as on the caps of a valve. r: outer radius, bore: inner radius, from y up to y + h. n: the number of grooves. Millimeters. */
export function knurled(k, r, y, h, n, hint, bore) {
  const rim = Array.from({ length: n * 2 }, (_, i) => { const a = i / n * Math.PI, q = mm(i % 2 ? r : r - .35); return [q * Math.cos(a), q * Math.sin(a)]; }), hole = Array.from({ length: 36 }, (_, i) => { const a = i / 18 * Math.PI; return [mm(bore) * Math.cos(a), mm(bore) * Math.sin(a)]; });
  const m = k.extrude(rim, mm(h), hint, [hole]); m.geometry.rotateX(Math.PI / 2).translate(0, mm(y + h / 2), 0); return m;
}

/** What closes a valve and brings the piston back, at its heights above the air tubes in millimeters. foot: the bottom cap. The plateau and the felts move with the stem, and the guide stays on its step in the casing. */
export function fittings(k, { seg = 40, grooves = 60, wall = 9.9 } = {}) {
  const lathe = (pts, hint, n = seg) => k.revolve(pts.map(([r, y]) => [mm(r), mm(y)]), { crease: .8 }, hint, n);
  return {
    button: () => k.group(lathe([[0, 95], [6.5, 95], [8.2, 97], [8.5, 99], [8.2, 101], [7.4, 102], [6.9, 101.6], [0, 101.6]], M.brass), lathe([[0, 101.6], [6.8, 101.6], [6, 102.3], [0, 102.6]], M.pearl), lathe([[0, 81], [1.7, 81], [1.7, 95], [0, 95]], M.brass, 16)),
    topCap: () => k.group(knurled(k, 12, 68, 6, grooves, M.brass, 10.3), lathe([[10.3, 65.5], [11.7, 65.5], [11.7, 68], [10.3, 68]], M.brass), lathe([[3.6, 76.1], [10.3, 74], [11.7, 74], [11.7, 77], [10.8, 78.4], [9.8, 78.4], [9, 77.5], [3.6, 77.5]], M.brass)),
    foot: () => k.group(knurled(k, 10.9, -35, 5, grooves, M.brass, wall), lathe([[3, -36], [9.6, -36], [10.4, -35], [10.4, -33.4], [3, -33.4]], M.brass), lathe([[wall, -30], [10.5, -30], [10.3, -28.8], [wall, -28.8]], M.brass)),
    guide: () => k.group(lathe([[3.3, 47.2], [9.5, 47.2], [9.5, 48.6], [3.3, 48.6]], M.brass), k.at(k.box(mm(3), mm(1.4), mm(3), M.brass), mm(-6), mm(47.2), mm(-6))),
    coil: () => k.at(k.tube(Array.from({ length: 53 }, (_, i) => [mm(6.1) * Math.cos(i * Math.PI / 4), mm(3.6) * i / 8, mm(6.1) * Math.sin(i * Math.PI / 4)]), mm(.55), M.steel, seg * 3, 6), 0, mm(49.2), 0),
    plateau: () => lathe([[3, 73.2], [7.4, 73.2], [7.4, 74.4], [3, 74.4]], M.brass),
    felts: () => [lathe([[3, 74.4], [7.2, 74.4], [7.2, 76], [3, 76]], M.felt), lathe([[2.2, 93.5], [6.6, 93.5], [6.6, 95], [2.2, 95]], M.felt)],
  };
}
/** The length of the spring under a piston that is down by a share d of its travel, as a scale. */
export const squeeze = d => 1 - d * STROKE / 24;
