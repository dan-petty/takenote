// What the plucked instruments with frets share: boards from an outline, bowls of staves, necks, frets, strings, and the way to play them.
// The instrument lies on its back. x: across, with the low strings at -x, y: up, z: along. The body is at +z and the head at -z.
import { M } from '../../core/materials.js';
import { hz, stop } from '../../core/music.js';
import { skin, smooth, widthOf } from './shapes.js';

export const mm = v => v / 1000;
/** Measures [half width, length] in millimeters as a smooth side in meters. */
export const sideOf = (pts, n = 44) => smooth(pts.map(([x, z]) => [mm(x), 0, mm(z)]), n).map(p => [Math.max(0, p.x), p.z]);
/** The outline [[x, z], ...] of a board as a body of height h that stands on y. */
export function flat(k, pts, h, y, hint, holes = []) { const m = k.extrude(pts, h, hint, holes); m.geometry.rotateX(Math.PI / 2).translate(0, y + h / 2, 0); return m; }
/** A side moved inward by d. */
export const inset = (side, d) => { const w = widthOf(side), a = side[0][1], b = side.at(-1)[1]; return side.map(([x, z]) => [Math.max(0, x - d), Math.min(b - d, Math.max(a + d, z))]).filter(([x, z], i, s) => !i || i === s.length - 1 || x <= w(z)); };
/** The line at the distance d inside the edge of a top, from its side at the neck (z = a) around the end to the other side. */
export const edging = (side, d, a = 0) => { const q = side.filter(([, z]) => z >= a), p = [...q, ...q.slice(0, -1).reverse().map(([x, z]) => [-x, z])]; return p.map(([x, z], i) => { const [b, c] = p[Math.max(0, i - 1)], [e, f] = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(e - b, f - c); return [x - (f - c) / l * d, z + (e - b) / l * d]; }); };
/** How far fret n is from the nut on a string of length S. */
export const fretAt = (S, n) => stop(S, n);
/** A strip of rows over a round neck or a bowl. f(t, s): the point at t along it and at the share s around it. */
export const sheet = (f, n, s, hint, opt) => skin(Array.from({ length: n + 1 }, (_, i) => s.map(v => f(i / n, v))), hint, opt);

/** A string or a wire through points, as one piece. */
export const strand = (k, pts, r, hint, sides = 6) => k.weld(k.group(pts.slice(1).map((p, i) => k.bar(pts[i], p, r, {}, sides))), hint);
/** Metal frets on a flat board: [[z, half width, half of a gap in the middle, middle], ...]. y: the face of the board. */
export const wires = (k, list, y, hint = M.nickel, w = mm(2), h = mm(1)) => k.many(k.box(1, h, w), list.flatMap(([z, x, gap = 0, mid = 0]) => (gap ? [-1, 1].map(s => [s * (x + gap) / 2, y, z, 0, x - gap, 1, 1]) : [[mid, y, z, 0, 2 * x, 1, 1]])), hint);
/** A neck from rows: at(t) gives [half width, depth, height of its flat face, z, half width at the deepest point of a heel, middle, share of the heel in the shape from 0 to 1]. */
export const neck = (k, n, at, hint, m = 18) => skin(Array.from({ length: n + 1 }, (_, i) => { const [w, d, y, z, low = 0, mid = 0, heel = 1] = at(i / n); return Array.from({ length: m + 1 }, (_, j) => { const a = Math.PI * j / m, s = Math.max(0, Math.sin(a)), f = low ? heel * Math.min(1, s * 1.02) ** 1.5 : 0; return [mid + Math.cos(a) * w * (1 - f) + Math.sign(Math.cos(a)) * Math.min(low, Math.abs(Math.cos(a)) * low * 3) * f, y - d * s ** .85, z]; }); }), hint, { around: true, ends: true });

/**
 * A bowl of n staves, between planes that all meet in the line from the neck to the end. side: its outline from above. deep(z): how far down it goes. rim(z): the height of its edge. thick: of the wood.
 * The staves are almost flat, so the edges between them show. at(z, a, grow): the point at the angle a, from 0 at the edge on the right to PI on the left.
 */
export function staved(k, { side, n, deep, rim, thick }) {
  const half = widthOf(side), end = side.at(-1)[1], zs = side.map(q => q[1]), way = { flip: true };
  const at = (z, a, grow = 0) => { const w = half(z), r = w ? grow / w : 0; return [Math.cos(a) * w * (1 + r), rim(z) - Math.sin(a) * deep(z) * (1 + r), Math.min(z + (z > end * .97 ? grow : 0), end + grow)]; };
  const facet = (z, j, s, grow) => { const p = at(z, Math.PI * (j + s) / n, grow), a = at(z, Math.PI * j / n, grow), b = at(z, Math.PI * (j + 1) / n, grow); return p.map((v, i) => v * .45 + (a[i] + (b[i] - a[i]) * s) * .55); };
  const stave = (j, grow, hint, opt) => skin(zs.map(z => [0, .25, .5, .75, 1].map(s => facet(z, j, s, grow))), hint, opt), seam = (j, w, grow, hint, opt) => skin(side.map(([x, z]) => [-1, 0, 1].map(s => at(z, Math.PI * j / n + s * Math.min(w / 2 / Math.max(1e-6, x), .05), grow))), hint, opt), each = Array.from({ length: n }, (_, j) => j);
  const back = h => { for (let i = zs.length - 1; i > 0; i--) if (deep(zs[i - 1]) >= h) { const a = deep(zs[i - 1]), b = deep(zs[i]); return zs[i - 1] + (zs[i] - zs[i - 1]) * Math.min(1, (a - h) / (a - b || 1)); } return zs[0]; };
  // A line around the end of the bowl at the depth h(u), from z0 on one side (u = -1) to z0 on the other (u = 1).
  const level = (z0, h, grow) => Array.from({ length: 41 }, (_, i) => { const u = i / 20 - 1, d = h(u), z = z0 + (back(d) - z0) * Math.cos(u * Math.PI / 2) ** .75, w = half(z) * Math.sqrt(Math.max(0, 1 - (d / Math.max(d, deep(z), 1e-9)) ** 2)); return [Math.sign(u) * w * (1 + grow / Math.max(w, .02)), rim(z) - d, z + grow * Math.cos(u * Math.PI / 2)]; });
  return {
    at,
    /** The staves with lines of another wood between them, and the inside with strips over the seams. */
    shell: (wood, line, inner, strip, w = mm(9)) => k.group(each.map(j => stave(j, 0, wood(j))), each.slice(1).map(j => seam(j, mm(1.5), mm(.3), line)), k.weld(k.group(each.map(j => stave(j, -thick, {}, way))), inner), k.weld(k.group(each.slice(1).map(j => seam(j, w, -thick - mm(.35), {}, way))), strip), [1, -1].map(s => skin([0, -thick].map(g => zs.map(z => at(z, s > 0 ? 0 : Math.PI, g))), inner, { flip: s > 0 }))),
    /** The clasp: a band of wood over the end, where all the staves meet. h(u): how far down it goes. */
    clasp: (z0, h, grow, hint, rows = 6) => { const face = Array.from({ length: rows }, (_, i) => level(z0, u => h(u) * i / (rows - 1), grow)); return k.group(skin(face, hint, way), skin([face.at(-1), level(z0, h, 0)], hint, way), skin([level(z0, () => 0, 0), face[0]], hint, way)); },
  };
}

/** A finger that stops a string and one that plucks it, as two dots in one group. */
export function hands(k, r, tool) {
  const left = k.ball(r, M.sound, 16), right = tool || k.ball(r * .85, M.sound, 16), node = k.group(left, tool ? null : right); left.visible = false; if (!tool) right.visible = false;
  return { node, left, right, tool: !!tool };
}
/**
 * The way to play. open: the notes of the strings from low to high. S: the length of the string in millimeters. frets: how many. first(i): the fret where string i begins, 0 for most.
 * on(i, t): the point on string i, t from 0 at its nut to 1 at the bridge. mid(i, t): the same between the two strings of a pair, where the fingers work. h: hands(). call(i, by): the name of the string. size: of the wave. at: the place of the pluck.
 */
export function playing({ open, S, frets, first = () => 0, choose, on, mid = on, h, call, wood = () => '', size, at = .82, lift, strike, order = open.map((_, i) => i) }) {
  const len = i => S * 2 ** (-first(i) / 12), pick = note => { let i = order[0]; for (const j of order) if (note >= open[j]) i = j; i = choose?.(note) ?? i; return { i, by: note - open[i] }; }, from = (i, by) => stop(1, by), low = Math.min(...open), high = Math.max(...open) + frets;
  return {
    low, high,
    /** Moves the parts for a note. t: seconds since the note began. null puts all at rest. */
    act(note, t = 0) {
      h.left.visible = note != null && pick(note).by > 0; if (!h.tool) h.right.visible = note != null && t < .3; if (note == null) return void strike?.(null, 0);
      const { i, by } = pick(note); if (h.left.visible) { const a = from(i, by), b = from(i, by - 1), p = mid(i, a - Math.min((a - b) * .42, 10 / len(i))); h.left.position.set(p[0], p[1] + lift, p[2]); }
      if (strike) return void strike(i, t, mid(i, at)); const p = mid(i, at), go = Math.min(1, t / .16); h.right.position.set(p[0] - lift * 4 * go, p[1] + lift * (.6 + 3.4 * go), p[2]);
    },
    wave(note) { const { i, by } = pick(note); return [{ on: 'Strings', kind: 'string', k: 1, pts: [on(i, from(i, by)), on(i, 1)], dir: [1, 0, 0], size }]; },
    say(note) {
      const { i, by } = pick(note), L = len(i), f = Math.round(hz(note)), left = Math.round(L * 2 ** (-by / 12)); return by ? `${call(i, by)}, fret ${by + first(i)}: ${left} of the ${Math.round(L)} mm${wood(i)} can swing, ${f} times in a second.` : `${call(i, by)}, open: all ${Math.round(L)} mm${wood(i)} swing, ${f} times in a second.`;
    },
  };
}
