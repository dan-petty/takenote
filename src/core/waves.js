// The drawing of what vibrates: a string between its rests, or the air along a tube. No imports from three, so that node can test it.
import { mode } from './music.js';
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
/** Points at equal steps along a path, each with its place x from 0 to 1. */
export function along(pts, n) {
  const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + len(pts[i], pts[i - 1])); const L = d.at(-1) || 1, out = [];
  for (let i = 0, j = 1; i <= n; i++) { const s = L * i / n; while (j < pts.length - 1 && d[j] < s) j++; const f = (s - d[j - 1]) / (d[j] - d[j - 1] || 1); out.push({ p: add(pts[j - 1], pts[j].map((v, k) => v - pts[j - 1][k]), f), x: i / n }); } return out;
}
/**
 * The lines of a wave. pieces: [{ pts, kind: 'string' | 'open' | 'closed', k, dir, size }], the pieces of one string or tube in their order, each already at its place in the drawing.
 * lengths: the length of each piece in the closed instrument, because a wave does not grow when the parts move apart.
 * phase: 0 to 1, one swing. Returns { moving: [polyline], rest: [polyline], still: [points that do not move] }.
 */
export function waveLines(pieces, phase, lengths = pieces.map(p => along(p.pts, 1) && p.pts.reduce((s, q, i) => (i ? s + len(q, p.pts[i - 1]) : 0), 0))) {
  if (!pieces.length) return { moving: [], rest: [], still: [] }; // a theremin: nothing in it swings that one can see
  const all = lengths.reduce((a, b) => a + b, 0) || 1, { kind, k, size } = pieces[0], swing = Math.cos(phase * 2 * Math.PI), moving = [], rest = [[], []], still = []; let from = 0, side = 0;
  const one = [], two = [];
  pieces.forEach((p, i) => {
    const share = lengths[i] / all, n = Math.max(2, Math.round(24 + 90 * share * Math.max(1, k / 2))), pts = along(p.pts, n);
    pts.forEach(({ p: q, x }, j) => {
      const at = from + x * share, a = mode(kind, k, at) * size, t = unit(add(pts[Math.min(n, j + 1)].p, pts[Math.max(0, j - 1)].p, -1)), dir = p.dir || unit(cross(t, Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0]));
      one.push(add(q, dir, a * swing)); if (kind !== 'string') two.push(add(q, dir, -a * swing)); rest[0].push(add(q, dir, a)); rest[1].push(add(q, dir, -a));
      const now = mode(kind, k, at), sign = Math.abs(now) < 1e-6 ? 0 : Math.sign(now); if (sign && side && sign !== side) still.push(q); if (sign) side = sign; // it changed its side: between the two it rests
    }); from += share;
  });
  moving.push(one); if (two.length) moving.push(two); return { moving, rest, still };
}
