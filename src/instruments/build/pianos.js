// Shared by the pianos: solid pieces from an outline, parts that turn about a pin, and rows of keys. Outlines are in millimeters.
import { T, mesh } from '../../core/kit.js';

/** Rounds the corners of an outline: a point [x, y, r] gets an arc of radius r. */
export function round(pts) {
  return pts.flatMap(([x, y, r], i) => {
    if (!r) return [[x, y]]; const [a, b] = [pts.at(i - 1), pts[(i + 1) % pts.length]].map(p => { const l = Math.hypot(p[0] - x, p[1] - y); return [(p[0] - x) / l, (p[1] - y) / l, l]; });
    const half = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) / 2; if (half > 1.55) return [[x, y]]; const cut = Math.min(r / Math.tan(half), a[2] * .5, b[2] * .5), q = cut * Math.tan(half), m = Math.hypot(a[0] + b[0], a[1] + b[1]), c = [x + (a[0] + b[0]) / m * q / Math.sin(half), y + (a[1] + b[1]) / m * q / Math.sin(half)];
    const from = Math.atan2(y + a[1] * cut - c[1], x + a[0] * cut - c[0]); let by = Math.atan2(y + b[1] * cut - c[1], x + b[0] * cut - c[0]) - from; by -= Math.round(by / (2 * Math.PI)) * 2 * Math.PI; const n = Math.max(2, Math.ceil(Math.abs(by) / .3)); return Array.from({ length: n + 1 }, (_, j) => [c[0] + q * Math.cos(from + by * j / n), c[1] + q * Math.sin(from + by * j / n)]);
  });
}
/** Points of a circle for an outline or a hole. */
export const disc = (x, y, r, n = 20) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 2 * Math.PI), y + r * Math.sin(i / n * 2 * Math.PI)]);

/** A solid from an outline in the xy plane, from z = a to z = b. Its curved sides are smooth and its corners sharp. */
export function prism(outline, a, b, hint, holes = []) {
  const area = p => p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0), V = p => p.map(q => new T.Vector2(...q)), pos = [], nor = [], idx = [], put = (x, y, z, u, v, w) => { pos.push(x / 1000, y / 1000, z / 1000); nor.push(u, v, w); return pos.length / 3 - 1; };
  const loops = [outline, ...holes].map((p, i) => ((area(p) > 0) === !i ? p : [...p].reverse()).map(([x, y]) => [x, y]).filter(([x, y], j, all) => Math.hypot(x - all.at(j - 1)[0], y - all.at(j - 1)[1]) > 1e-6));
  for (const p of loops) {
    const n = p.length, N = p.map((q, i) => { const r = p[(i + 1) % n], l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [(r[1] - q[1]) / l, (q[0] - r[0]) / l]; }), soft = (u, v) => { if (u[0] * v[0] + u[1] * v[1] < .8) return u; const l = Math.hypot(u[0] + v[0], u[1] + v[1]); return [(u[0] + v[0]) / l, (u[1] + v[1]) / l]; };
    for (let i = 0; i < n; i++) { const q = p[i], r = p[(i + 1) % n], u = soft(N[i], N.at(i - 1)), v = soft(N[i], N[(i + 1) % n]), c = [put(...q, a, ...u, 0), put(...r, a, ...v, 0), put(...r, b, ...v, 0), put(...q, b, ...u, 0)]; idx.push(c[0], c[1], c[2], c[0], c[2], c[3]); }
  }
  const all = loops.flat(), tri = T.ShapeUtils.triangulateShape(V(loops[0]), loops.slice(1).map(V));
  for (const [z, s] of [[b, 1], [a, -1]]) { const at = pos.length / 3; for (const q of all) put(...q, z, 0, 0, s); for (const [i, j, l] of tri) { const [p, q, r] = [all[i], all[j], all[l]], up = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0; idx.push(at + i, ...(up === s > 0 ? [at + j, at + l] : [at + l, at + j])); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return mesh(g, hint);
}

/** Turns a point about the origin. */
export const turned = (a, [x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
/** Where a point p of a piece is when its pin moved from o to q and the piece turned by a. */
export const moved = (o, q, a, p) => { const [x, y] = turned(a, [p[0] - o[0], p[1] - o[1]]); return [q[0] + x, q[1] + y]; };
/** The same way back: which point of the piece is at p now. */
export const unmoved = (o, q, a, p) => { const [x, y] = turned(-a, [p[0] - q[0], p[1] - q[1]]); return [o[0] + x, o[1] + y]; };
/** Puts a node, drawn at rest, where its pin is now. */
export const pose = (node, o, q, a) => { const c = Math.cos(a), s = Math.sin(a); node.rotation.z = a; node.position.set((q[0] - o[0] * c + o[1] * s) / 1000, (q[1] - o[0] * s - o[1] * c) / 1000, 0); };
/** The angle between a and b at which f changes its sign. */
export const root = (f, a, b) => { const up = f(a) > 0; for (let i = 0; i < 28; i++) { const m = (a + b) / 2; if ((f(m) > 0) === up) a = m; else b = m; } return (a + b) / 2; };

// Speaking lengths of the strings of a concert grand in millimeters (mechanics table piano_strings_m: a forum list that quotes a research report;
// the maker confirms only the longest one, 2.01 m). The bass strings, A0 to E2, follow a curve that meets the three known ones within 1 percent.
const LENGTHS = [[41, 1837], [60, 657], [69, 404], [72, 344], [108, 49]];
/** About how long the swinging part of a string is on a concert grand. */
export const speaking = n => { if (n < 41) return 2010 - 1.77 * (n - 21) ** 2; let i = 1; while (i < LENGTHS.length - 1 && LENGTHS[i][0] < n) i++; const [a, p] = LENGTHS[i - 1], [b, q] = LENGTHS[i]; return p * (q / p) ** ((n - a) / (b - a)); };

/** A solid from an outline [[x, z], ...] seen from above, between two heights. */
export const level = (outline, y0, y1, hint, holes = []) => { const m = prism(outline.map(([x, z]) => [x, -z]), y0, y1, hint, holes.map(h => h.map(([x, z]) => [x, -z]))); m.geometry.rotateX(-Math.PI / 2); return m; };
/** A solid from an outline [[z, y], ...] seen from the side, from x0 to x1. */
export const across = (outline, x0, x1, hint, holes = []) => { const m = prism(outline.map(([z, y]) => [-z, y]), x0, x1, hint, holes.map(h => h.map(([z, y]) => [-z, y]))); m.geometry.rotateY(Math.PI / 2); return m; };
/** A box from x0 to x1, y0 to y1, and z0 to z1. */
export const slab = (x0, x1, y0, y1, z0, z1, hint) => level([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, hint);
/** A square post at x, z, from y0 to y1: v wide at its foot and w wide at its top. */
export function post(x, z, w, v, y0, y1, hint) {
  const g = new T.BoxGeometry(w / 1000, (y1 - y0) / 1000, w / 1000), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setXYZ(i, p.getX(i) * v / w, p.getY(i), p.getZ(i) * v / w);
  g.computeVertexNormals(); g.translate(x / 1000, (y0 + y1) / 2000, z / 1000); return mesh(g, hint);
}
/** The same path, d millimeters to its left. */
export const beside = (path, d) => path.map(([x, z], i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x + (b[1] - a[1]) / l * d, z - (b[0] - a[0]) / l * d]; });
/** A band along a path: its outline. */
export const band = (path, w) => [...beside(path, w / 2), ...beside(path, -w / 2).reverse()];
/** The part of a straight line that lies in an outline: its two ends, or null. p: a point of the line, d: its direction. */
export function chord(outline, p, d) {
  const at = []; outline.forEach((a, i) => { const b = outline[(i + 1) % outline.length], u = [b[0] - a[0], b[1] - a[1]], det = u[0] * d[1] - u[1] * d[0]; if (Math.abs(det) < 1e-9) return; const w = [p[0] - a[0], p[1] - a[1]], s = (w[0] * d[1] - w[1] * d[0]) / det; if (s >= 0 && s < 1) at.push((w[0] * u[1] - w[1] * u[0]) / det); });
  return at.length < 2 ? null : [Math.min(...at), Math.max(...at)].map(t => [p[0] + d[0] * t, p[1] + d[1] * t]);
}
/** All strings of a piano as one mesh. lines: for each string its points [x, y, z]. r: a radius, or a function of the number of the string. */
export function harp(lines, r, hint, sides = 4) {
  const pos = [], nor = [], idx = [], rad = typeof r === 'function' ? r : () => r;
  lines.forEach((pts, n) => pts.slice(1).forEach((b, i) => {
    const a = pts[i], d = b.map((v, c) => v - a[c]), l = Math.hypot(...d), t = d.map(v => v / l), u = [t[2], 0, -t[0]], m = Math.hypot(...u) || 1, p = u.map(v => v / m), q = [t[1] * p[2] - t[2] * p[1], t[2] * p[0] - t[0] * p[2], t[0] * p[1] - t[1] * p[0]], base = pos.length / 3;
    for (let j = 0; j <= sides; j++) { const s = (j + .5) / sides * 2 * Math.PI, w = p.map((v, c) => v * Math.cos(s) + q[c] * Math.sin(s)); for (const e of [a, b]) { pos.push(...e.map((v, c) => (v + w[c] * rad(n)) / 1000)); nor.push(...w); } if (j) { const k = base + 2 * j; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
  }));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return mesh(g, hint);
}

const O = new T.Object3D(); O.rotation.order = 'YXZ';
/** Many equal pieces that can move alone. places: where the pin of each one is, [x, y, z, turn about y], in millimeters; the piece is drawn around its pin. set(i, angle about x, millimeters up) moves one. */
export function row(piece, places, hint) {
  const m = new T.InstancedMesh(piece.geometry, null, places.length); m.frustumCulled = false; Object.assign(m.userData, { ...piece.userData, ...hint, eachId: true });
  m.set = (i, a = 0, lift = 0) => { const [x, y, z, s = 0] = places[i]; O.position.set(x / 1000, (y + lift) / 1000, z / 1000); O.rotation.set(a, s, 0); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.instanceMatrix.needsUpdate = true; };
  places.forEach((_, i) => m.set(i, piece.rest)); return m;
}

const BLACK = [1, 3, 6, 8, 10], WHITE = [0, 2, 4, 5, 7, 9, 11];
/**
 * A keyboard whose keys can move. low, high: its first and last note. width: of one white key. front: the front edge of the white keys. head: how long their wide part is.
 * long: the part of a white key that one sees. sharp: the length of a black one. tall: how high it stands. pin: [y, z] of the balance pins, top: the height of the white keys.
 * tail: the outline [[z, y], ...] of the hidden part of the stick, from its upper side around the far end to its lower side. bend(note): how far this part goes to the side, because the strings leave gaps for the frame.
 * Returns { node, x(note): the middle of a key in the action, set(note, angle) }.
 */
export function keyboard({ low, high, width, front, head, long, sharp, tall, pin, tail, bend = () => 0, top, naturals, sharps, wood }) {
  const count = n => { let c = 0; for (let i = low; i < n; i++) if (WHITE.includes(i % 12)) c++; return c; }, all = count(high + 1);
  const zero = -all * width / 2 - WHITE.indexOf(low % 12) * width - Math.floor(low / 12) * 7 * width; // where the C of octave 0 would begin
  const slot = n => { const c = n % 12, o = zero + Math.floor(n / 12) * 7 * width; return c < 5 ? [o + c * 3 * width / 5, o + (c + 1) * 3 * width / 5] : [o + 3 * width + (c - 5) * 4 * width / 7, o + 3 * width + (c - 4) * 4 * width / 7]; }, x = n => (slot(n)[0] + slot(n)[1]) / 2;
  const rows = new Map(), where = new Map(), add = (n, key, make) => { if (!rows.has(key)) rows.set(key, { piece: make(), places: [] }); const r = rows.get(key); where.set(n, [...(where.get(n) || []), [key, r.places.length]]); r.places.push([x(n), pin[0], pin[1]]); };
  const [py, pz] = pin, f = front - pz, gap = .45;
  for (let n = low; n <= high; n++) {
    const c = n % 12, mid = x(n), [a, b] = slot(n);
    if (BLACK.includes(c)) add(n, 'black', () => across([[f - head + 1, top - py - 3], [f - head - 1, top - py + tall - 2], [f - head - 5, top - py + tall], [f - head - sharp, top - py + tall], [f - head - sharp, top - py - 3]], -(b - a) / 2 + 1.7, (b - a) / 2 - 1.7, sharps));
    else {
      const w = WHITE.indexOf(c), l = zero + Math.floor(n / 12) * 7 * width + w * width - mid, cutL = n !== low && BLACK.includes((c + 11) % 12), cutR = n !== high && BLACK.includes((c + 1) % 12), L = l + gap, R = l + width - gap, tl = cutL ? a - mid + gap : L, tr = cutR ? b - mid - gap : R;
      add(n, `white ${c} ${cutL} ${cutR}`, () => level([[L, f], [R, f], [R, f - head], [tr, f - head], [tr, f - long], [tl, f - long], [tl, f - head], [L, f - head]], top - py - 20, top - py, naturals));
    }
    const w0 = BLACK.includes(c) ? f - head - 2 : f - 4; add(n, `${w0} ${bend(n)}`, () => { const m = across([[w0, top - py - 22], [w0, top - py - 4], [f - long, top - py - 4], [f - long, top - py], ...tail.map(([z, y]) => [z - pz, y - py])], -4.8, 4.8, wood), p = m.geometry.attributes.position; for (let i = 0; bend(n) && i < p.count; i++) p.setX(i, p.getX(i) + bend(n) / 1000 * Math.max(0, Math.min(1, (p.getZ(i) * 1000 - f + long) / (tail[0][0] - pz - f + long)))); return m; });
  }
  const node = new T.Group(), made = new Map([...rows].map(([key, r]) => { const m = row(r.piece, r.places); node.add(m); return [key, m]; }));
  return { node, x, set: (n, a) => { for (const [key, i] of where.get(n)) made.get(key).set(i, a); } };
}
