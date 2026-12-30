// What the machines of the beat makers share: knobs, circuit boards with their pieces, printed fields, and the line that shows a sound.
// All measures are millimeters. real() turns a finished part into meters.
import { M, shade } from '../../core/materials.js';
import { T, at, ball, box, cyl, extrude, group, many, mesh, revolve, slab, tube, weld } from '../../core/kit.js';

export const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
/** A soft step from 0 to 1 over so many seconds. */
export const ease = (t, long) => { const q = clamp(t / long); return q * q * (3 - 2 * q); };
/** Numbers between 0 and 1 that are the same each time. */
export const dice = s => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };

/** Millimeters to meters, for each mesh, each copy and each place in an object. */
const done = new WeakSet(); // two parts can share a shape
function real(o) {
  const m = new T.Matrix4();
  o.traverse(c => {
    c.position.multiplyScalar(.001); if (c.geometry && !done.has(c.geometry)) { done.add(c.geometry); c.geometry.scale(.001, .001, .001); }
    if (c.isInstancedMesh) for (let i = 0; i < c.count; i++) { c.getMatrixAt(i, m); for (const e of [12, 13, 14]) m.elements[e] *= .001; c.setMatrixAt(i, m); }
  }); return o;
}
/** One part for kit.assembly(). The ways are in millimeters. */
export const part = (name, note, node, explode, more) => ({ name, note, node: real(node), explode: (Array.isArray(explode[0]) ? explode : [explode]).map(e => e.map(v => v / 1000)), ...more });

/** A box between two corners. */
export const block = ([x0, y0, z0], [x1, y1, z1], hint) => at(box(x1 - x0, y1 - y0, z1 - z0, hint), (x0 + x1) / 2, y0, (z0 + z1) / 2);
/** Boxes of one material: [[x, y, z, width, height, depth, turn], ...], y is the lower face. */
export const boxes = (list, hint) => many(box(1, 1, 1), list.map(([x, y, z, w, h, d, ry = 0]) => [x, y, z, ry, w, h, d]), hint);
/** Printed marks: a list as for boxes(), but only the upper faces, because there are hundreds of them. */
export const marks = (list, hint) => many(new T.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 1, 0), list.map(([x, y, z, w, h, d, ry = 0]) => [x, y, z, ry, w, h, d]), hint);
/** Flat fields that lie on a face at the height y: [[x0, x1, z0, z1, radius], ...]. */
export const fields = (list, y, hint, high = .5) => weld(group(list.map(([x0, x1, z0, z1, r = 0]) => at(r ? slab(x1 - x0, high, z1 - z0, r, {}, 3) : box(x1 - x0, high, z1 - z0), (x0 + x1) / 2, y, (z0 + z1) / 2))), hint);
/** An outline [[x, z], ...] as a body from y up to y + h, with holes. */
export const flat = (pts, y, h, hint, holes = []) => { const m = extrude(pts, h, hint, holes); m.geometry.rotateX(PI / 2).translate(0, y + h / 2, 0); return m; };
export const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export const circle = (x, z, r, n = 16) => seq(n, i => [x + r * Math.cos(i / n * 2 * PI), z + r * Math.sin(i / n * 2 * PI)]);
/** A block whose upper face is smaller than its foot, as a key cap. */
export function cap(w, d, h, inset, hint, r = 0) {
  const g = r ? slab(w, h, d, r, hint, 3) : box(w, h, d, hint), p = g.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > h / 2) p.setXYZ(i, p.getX(i) * (1 - 2 * inset / w), p.getY(i), p.getZ(i) * (1 - 2 * inset / d)); g.geometry.computeVertexNormals(); return g;
}

/** A solid with flat faces between two outlines with the same number of points [x, y, z]. */
export function between(a, b, hint) {
  const n = a.length, mid = r => [0, 1, 2].map(q => r.reduce((s, p) => s + p[q], 0) / n), [c, d] = [mid(a), mid(b)], tri = []; let v = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri.push([a[i], a[j], b[j]], [a[i], b[j], b[i]], [c, a[j], a[i]], [d, b[i], b[j]]); }
  for (const [p, q, r] of tri) v += p[0] * (q[1] * r[2] - q[2] * r[1]) - p[1] * (q[0] * r[2] - q[2] * r[0]) + p[2] * (q[0] * r[1] - q[1] * r[0]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(tri.flatMap(t => (v < 0 ? [t[0], t[2], t[1]] : t)).flat(), 3)); g.computeVertexNormals(); return mesh(g, hint);
}
/** A bent sheet, a rail or a wall along x: its section [[z, y], ...] from x0 to x1, with holes. */
export const along = (pts, x0, x1, hint, holes) => { const m = extrude(pts, x1 - x0, hint, holes); m.geometry.rotateY(-PI / 2).translate((x0 + x1) / 2, 0, 0); return m; };
/** The section of a sheet along a line [[z, y], ...], so thick on its left side. */
export const sheet = (line, thick) => [...line, ...line.map(([z, y], i) => { const [a, b] = line[Math.max(0, i - 1)], [c, d] = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(c - a, d - b); return [z - (d - b) / l * thick, y + (c - a) / l * thick]; }).reverse()];

/** A knob with ribs around it. r: radius of the grip, skirt: radius of the wide foot, dot: the material of the line that points. */
export function knob({ r, h, skirt, ribs = 20, body = M.plastic, dot = M.felt, long = .62, foot = 3 }) {
  const wall = extrude(seq(ribs * 2, i => { const q = i % 2 ? r * .94 : r, a = i / ribs * PI; return [q * Math.cos(a), q * Math.sin(a)]; }), h - foot, body); wall.geometry.rotateX(-PI / 2).translate(0, foot + (h - foot) / 2, 0);
  const lid = at(cyl(r * .93, r * .86, h * .06, shade(body, .08), 24), 0, h, 0), base = skirt ? revolve([[0, 0], [skirt, 0], [skirt, foot * .35], [r * 1.06, foot], [0, foot]], { crease: .8 }, body, 36) : at(cyl(r * .9, r * .9, foot, body, 16), 0, 0, 0);
  return group(base, wall, lid, at(box(r * .16, .7, r * long, dot), 0, h * 1.06, -r * (.9 - long / 2)));
}

// ---- Circuit boards. A piece stands on y = 0.
const legs = (n, pitch, wide) => seq(n, i => [-1, 1].map(s => at(box(1.1, 3.6, .5), (i - (n - 1) / 2) * pitch, -.4, s * wide / 2))).flat();
/** A chip with two rows of pins, along x. */
export const chip = (pins, wide, hint = M.black, long = pins / 2 * 2.54) => group(at(box(long, 3.6, wide - 1.6, hint), 0, 1, 0), weld(group(legs(pins / 2, 2.54, wide)), M.nickel), at(cyl(1, 1, .3, shade(hint, .3), 10), -long / 2 + 2.6, 4.6, 0));
// A pin of a chip: only the two faces that one sees, because there are so many.
const PIN = new T.BufferGeometry(); PIN.setAttribute('position', new T.Float32BufferAttribute([[-.55, -.4, .4], [.55, -.4, .4], [.55, 3.2, .3], [-.55, -.4, .4], [.55, 3.2, .3], [-.55, 3.2, .3], [-.55, 3.2, .3], [.55, 3.2, .3], [.55, 3.2, -.9], [-.55, 3.2, .3], [.55, 3.2, -.9], [-.55, 3.2, -.9]].flat(), 3)); PIN.computeVertexNormals();
/** Many chips: [[x, z, pins, distance of the rows, turn], ...] at the height y. The first mesh holds the bodies. */
export const chips = (list, y, hint = M.black) => group(boxes(list.map(([x, z, pins, wide, a]) => [x, y + 1, z, pins / 2 * 2.54, 3.6, wide - 1.6, a]), hint), many(PIN.clone(), list.flatMap(([x, z, pins, wide, a = 0]) => seq(pins, i => { const l = ((i >> 1) - (pins / 2 - 1) / 2) * 2.54, w = (i % 2 - .5) * wide; return [x + l * Math.cos(a) + w * Math.sin(a), y, z - l * Math.sin(a) + w * Math.cos(a), a + (i % 2 ? 0 : PI)]; })), M.nickel));
const lying = (r, long, seg = 7) => { const g = cyl(r, r, long, {}, seg).geometry; g.translate(0, -long / 2, 0).rotateZ(PI / 2).translate(0, r + .5, 0); return g; };
/** The usual small pieces, each as [shape, material]. */
const PIECES = {
  resistor: [() => lying(1.25, 6.4), M.boxwood], diode: [() => lying(1, 4, 6), M.black], can: [() => weld(group(cyl(2.9, 2.9, 9.5, {}, 12))).geometry, shade(M.paint, -.32)], big: [() => cyl(5.2, 5.2, 16, {}, 16).geometry, shade(M.paint, -.32)],
  film: [() => at(box(7.4, 7, 2.6), 0, 0, 0).geometry, shade(M.screen, .32)], transistor: [() => extrude([[-2.3, -1.2], [2.3, -1.2], [2.3, .4], [1.2, 1.7], [-1.2, 1.7], [-2.3, .4]], 4.6, {}).geometry.rotateX(-PI / 2).translate(0, 4.6, 0), M.black], amp: [() => box(9.6, 3.4, 6.6).geometry.translate(0, .8, 0), M.black], trimmer: [() => cyl(3.6, 3.6, 4.2, {}, 12).geometry, M.ivory],
};
/** Pieces on a board: { resistor: [[x, z, turn], ...], can: ... } at the height y. */
export const pieces = (sets, y) => group(Object.entries(sets).filter(([, l]) => l.length).map(([n, l]) => many(PIECES[n][0](), l.map(([x, z, a = 0]) => [x, y, z, a]), PIECES[n][1])));
/**
 * Fills a field of a board with pieces in rows, as an engineer lays them out: one piece in each cell.
 * mixture: the names of the pieces, a name that stands there more often comes more often. free(x, z): is there room?
 */
export function lay([x0, x1, z0, z1], mixture, rnd, { cell = [8.4, 7.4], free = () => true, into = {} } = {}) {
  const nx = Math.max(1, Math.round((x1 - x0) / cell[0])), nz = Math.max(1, Math.round((z1 - z0) / cell[1]));
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = mix(x0, x1, (i + .5) / nx) + (rnd() - .5) * 1.2, z = mix(z0, z1, (j + .5) / nz) + (rnd() - .5) * .8, n = mixture[Math.floor(rnd() * mixture.length)], turned = rnd() < .4; if (n && free(x, z)) (into[n] ??= []).push([x, z, turned ? PI / 2 : 0]);
  } return into;
}
/** Paths of copper: each a list of points [x, z]. */
export const copper = (paths, y, hint, wide = 1) => boxes(paths.flatMap(p => p.slice(1).map(([x, z], i) => { const [a, b] = p[i], l = Math.hypot(x - a, z - b); return [(x + a) / 2, y, (z + b) / 2, l + wide, .4, wide, -Math.atan2(z - b, x - a)]; })), hint);

/** Wires that lie side by side along a path. */
export const loom = (path, hints, gap = 1.9, r = .8) => group(hints.map((h, i) => tube(path.map(([x, y, z], j) => [x + (i - (hints.length - 1) / 2) * gap * (j % 2 ? .8 : 1), y + (i % 2) * gap * .4, z + (i - (hints.length - 1) / 2) * gap * .5]), r, h, path.length * 6, 5)));

/** A line that shows a sound as it goes on in time, from x0 to x1. show(f, upto): f(u) is the height for u from 0 to 1, upto: how much of it one sees. */
export function trace([x0, x1], height, z, n = 700, r = 1.05) {
  const m = tube([[x0, height, z], [(x0 + x1) / 2, height, z], [x1, height, z]], r, M.sound, n, 4), p = m.geometry.attributes.position, long = x1 - x0, rest = Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i)]); m.frustumCulled = false; m.visible = false;
  return { node: m, show(f, upto = 1) { // the geometry is in meters by now
    m.visible = !!f && upto > 0; if (!m.visible) return;
    rest.forEach(([x, y], i) => { const u = (x - x0) / long; p.setXY(i, (u <= upto ? x : x0 + long * upto) * .001, (y + (u <= upto ? f(clamp(u)) : 0)) * .001); }); p.needsUpdate = true;
  } };
}
/** Numbers of a recording as posts in a row from x0 to x1, up or down from the height. show(f): f(i) is the length of post i. */
export function posts([x0, x1], height, z, n) {
  const step = (x1 - x0) / n, m = weld(group(seq(n, i => at(box(step * .72, 1, step * .72), x0 + step * (i + .5), height, z))), M.sound), p = m.geometry.attributes.position, top = Array.from({ length: p.count }, (_, i) => p.getY(i) > height + .5), each = p.count / n; m.frustumCulled = false; m.visible = false;
  return { node: m, show(f) { // the geometry is in meters by now
    m.visible = !!f; if (!f) return;
    for (let i = 0; i < p.count; i++) { const v = f(Math.floor(i / each)); p.setY(i, (height + (top[i] ? Math.max(v, .5) : Math.min(v, -.5))) * .001); } p.needsUpdate = true;
  } };
}
/** A lamp that is on. */
export const glow = r => { const b = ball(r, M.sound, 12); b.geometry.scale(1, .8, 1); b.visible = false; return b; };
