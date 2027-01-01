// Bodies of the MetroGnome that change their shape while he moves: his hands, and the hat with its tip. Each is made of rings, rows of points, and is one mesh whose points go elsewhere from picture to picture. The arithmetic of vectors here needs no three.js, so node can test a hand or a hat alone.
export const row = (n, f) => Array.from({ length: n }, (_, i) => f(i)), sum = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
/** Where the cloth looks at each point of closed rings, which go around as his left is after his front. */
export const looks = rings => rings.map((r, i) => r.map((_, j) => { const n = r.length, [a, b] = [rings[Math.max(0, i - 1)], rings[Math.min(rings.length - 1, i + 1)]]; return unit(cross(sum(r[(j + 1) % n], r[(j + n - 1) % n], -1), sum(b[j], a[j], -1))); }));
/**
 * One mesh of some parts: { rows: [[[x, y, z], ...], ...], looks: the same with where the skin looks, hint: its material, id: its number for the drawing, around: the last point of a row joins the first }. More hints for the mesh in `more`.
 * Two parts with one id have no line between them but the fold of the skin. The mesh gets put(p, q): all numbers of its points and of where they look.
 */
export function body({ T, mesh }, parts, more = {}) {
  const g = new T.BufferGeometry(), flat = k => Float32Array.from(parts.flatMap(p => p[k].flat(2))), each = f => Float32Array.from(parts.flatMap(p => p.rows.flatMap(r => r.map(() => f(p))))), index = []; let at = 0;
  for (const { rows, around } of parts) { const n = rows[0].length; rows.forEach((_, i) => { if (i) for (let j = around ? 0 : 1; j < n; j++) { const a = at + i * n + j, b = at + i * n + (j + n - 1) % n; index.push(b - n, a - n, b, a - n, a, b); } }); at += rows.length * n; }
  for (const [name, a, size] of [['position', flat('rows'), 3], ['normal', flat('looks'), 3], ['aTone', each(p => p.hint.tone + 2 * (p.hint.accent ?? 0)), 1], ['aId', each(p => p.id), 1]]) g.setAttribute(name, new T.BufferAttribute(a, size)); g.setIndex(index); g.computeBoundingBox(); g.computeBoundingSphere();
  const { position: p, normal: q } = g.attributes; return Object.assign(mesh(g, { tone: 0, ...more }), { put() { p.needsUpdate = q.needsUpdate = true; }, p: p.array, q: q.array });
}
