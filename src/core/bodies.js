// Which bodies of a part sound: of four strings one, of thirty pipes one. No imports from three, so that node can test it.
/** The bodies under a node, each with its points in the space of the model: a mesh, a copy of an instanced mesh, or a piece of a packed one. An entry has what eng.sounds() takes: a node, or { mesh, at, n }. */
export function bodies(node, model) {
  model.updateWorldMatrix(true, true); const inv = model.matrixWorld.clone().invert(), all = [];
  node.traverse(m => {
    if (!m.isMesh || m.isLinks) return; const { position: p, aId } = m.geometry.attributes, to = inv.clone().multiply(m.matrixWorld), each = m.isInstancedMesh && m.userData.eachId, own = to.clone();
    const point = ({ elements: e }, i) => { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; }, some = (k, f) => Array.from({ length: k }, (_, i) => f(i));
    if (m.isInstancedMesh) { const pts = i => { m.getMatrixAt(i, own); own.premultiply(to); return some(p.count, j => point(own, j)); }; if (each) all.push(...some(m.count, i => ({ what: { mesh: m, at: i, n: 1 }, pts: pts(i) }))); else all.push({ what: m, pts: some(m.count, pts).flat() }); return; }
    if (!aId || !(m.userData.idSpan > 1)) return void all.push({ what: m, pts: some(p.count, i => point(to, i)) }); const by = new Map(); for (let i = 0; i < p.count; i++) { const id = aId.getX(i); if (!by.has(id)) by.set(id, []); by.get(id).push(point(to, i)); } for (const [at, pts] of by) all.push({ what: { mesh: m, at, n: 1 }, pts });
  }); return all;
}
/** How far a point is from a line that goes on beyond both ends of a path. */
function off([x, y, z], path) {
  let least = Infinity; for (let j = 1; j < path.length; j++) {
    const [a, b, c] = path[j - 1], [p, q, r] = path[j], u = p - a, v = q - b, w = r - c; let t = ((x - a) * u + (y - b) * v + (z - c) * w) / (u * u + v * v + w * w || 1); if (j > 1) t = Math.max(0, t); if (j < path.length - 1) t = Math.min(1, t);
    least = Math.min(least, Math.hypot(x - a - t * u, y - b - t * v, z - c - t * w));
  } return least;
}
/** The string that lies on the wave, and its twin beside it on a lute. null: none does. all: bodies(), paths: the waves, in meters. */
export function strings(all, paths) {
  const far = all.map(b => paths.reduce((s, w) => b.pts.reduce((s, q) => Math.min(s, off(q, w)), s), Infinity)), first = Math.min(...far); return all.length < 2 || first > .004 ? null : all.filter((_, i) => far[i] < first + .003).map(b => b.what);
}
/** The one pipe, bar or reed in a row of many that holds the middle of the wave. A plate that carries the whole row is much larger and does not count. null: there is none. */
export function around(all, path) {
  const n = path.length >> 1, mid = path.length % 2 ? path[n] : path[n].map((v, k) => (v + path[n - 1][k]) / 2), hits = all.map(b => { const lo = [0, 1, 2].map(k => b.pts.reduce((s, q) => Math.min(s, q[k]), Infinity) - .001), hi = [0, 1, 2].map(k => b.pts.reduce((s, q) => Math.max(s, q[k]), -Infinity) + .001); return { what: b.what, in: mid.every((v, k) => v >= lo[k] && v <= hi[k]), size: hi.reduce((s, v, k) => s * (v - lo[k]), 1) }; }).filter(b => b.in);
  const least = Math.min(...hits.map(b => b.size)); return hits.length ? hits.filter(b => b.size < 3 * least).map(b => b.what) : null;
}
