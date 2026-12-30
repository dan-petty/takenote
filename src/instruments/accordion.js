// Piano accordion with 41 keys and 120 bass buttons. Measures in millimeters: the keyboard is 483 long, as on a common full size model; the other
// outside measures are read from photos of that model with the keyboard as the ruler. x: from the keys to the basses, y: up, z: to the front.
import * as T from 'three';
import { M, shade } from '../core/materials.js';
import { hz, isBlack, midi, pretty } from '../core/music.js';
import { block, copies, faces, frame, inside, rounded, shift, swing } from './build/free-reeds.js';
export const meta = {
  id: 'accordion', name: 'Accordion',
  caption: 'A piano accordion in its parts. Press a key: the bellows move, the key lifts its pallet, and a steel tongue swings.',
  view: {},
};
// The front looks a little to the right, so that the keys show from the usual side of the viewer.
const YAW = .4, face = ([x, y, z]) => [x * Math.cos(YAW) + z * Math.sin(YAW), y, z * Math.cos(YAW) - x * Math.sin(YAW)];
const mm = v => v / 1000, LOW = midi('F3'), HIGH = midi('A6'), BASS = midi('F2'), YC = 257.5, REST = 130, FOLDS = 17;
// Length of the reed plate for a note: [MIDI number, mm], from the size table of a reed maker (Harmonikas, Louny), the middle of each range.
const PLATE = [[28, 74], [36, 67.5], [40, 59], [49, 55], [55, 49], [62, 45], [66, 43.5], [71, 40], [77, 36.5], [81, 33], [86, 30], [91, 27], [96, 23.5], [101, 20.5], [105, 19]];
const plateOf = n => { const i = Math.max(1, PLATE.findIndex(([m]) => m >= n)), [a, p] = PLATE[i - 1], [b, q] = PLATE[i]; return Math.round(2 * (p + (q - p) * (n - a) / (b - a))) / 2; };
/** Half the height of the case at a distance x from the bellows: it grows wider towards the keys. */
const FLARE = [[-205, 257.5], [-157, 256.5], [-114, 254.5], [-71, 250], [-40, 242], [0, 236]];
const flare = x => { const i = Math.max(1, FLARE.findIndex(([a]) => a >= x)), [a, p] = FLARE[i - 1], [b, q] = FLARE[i], t = (x - a) / (b - a), g = j => { const [c, u] = FLARE[Math.max(0, j - 1)], [d, v] = FLARE[Math.min(FLARE.length - 1, j + 1)]; return (v - u) / (d - c) * (b - a); }, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p + (t3 - 2 * t2 + t) * g(i - 1) + (3 * t2 - 2 * t3) * q + (t3 - t2) * g(i); };
// The circle of fifths on the bass side, from the floor to the chin.
const FIFTHS = { 1: 4, 8: 5, 3: 6, 10: 7, 5: 8, 0: 9, 7: 10, 2: 11, 9: 12, 4: 13, 11: 14, 6: 15 };

/** The bellows as one shape that can bend. Each point knows its fold s, its place in the ring and a step dx along the axis. */
function bellows(k) {
  const ring = i => rounded(236 - i, 99 - i, Math.max(3, 11 - i / 2), 4, 30), N = ring(0).length, corner = j => j % (N / 4) < N / 4 - 1, sets = { paper: [], tape: [], metal: [] }, deep = 25, tape = 6;
  const strip = (set, a, b, pick = () => true) => { for (let j = 0; j < N; j++) if (pick(j)) { const n = (j + 1) % N, p = [a, a, b, b].map(([s, i, dx = 5 * (1 - 2 * s / FOLDS)], c) => [s, ...ring(i)[c % 2 ? n : j], dx]); set.push(p[0], p[1], p[2], p[2], p[1], p[3]); } };
  for (let f = 0; f < FOLDS; f++) for (const [v, r] of [[f, f + .5], [f + 1, f + .5]]) { const e = r + (v - r) * tape / deep, up = v < r, two = (s, a, b, q) => (up ? strip(s, a, b, q) : strip(s, b, a, q)); two(sets.paper, [v, deep], [e, tape]); two(sets.tape, [e, tape], [r, 0], j => !corner(j)); two(sets.metal, [e, tape], [r, 0], corner); }
  for (const [s, d] of [[0, 1], [FOLDS, -1]]) { const a = [s, 0, d < 0 ? -5 : 0], b = [s, 0, d < 0 ? 0 : 5], c = [s, 26, a[2]], e = [s, 26, b[2]]; strip(sets.tape, a, b); strip(sets.tape, b, e); strip(sets.tape, c, a); strip(sets.tape, e, c); }
  const node = k.group(), list = [[sets.paper, shade(M.ivory, -.1)], [sets.tape, M.black], [sets.metal, M.nickel]].map(([pts, hint]) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pts.length * 3), 3)); node.add(k.mesh(g, hint)); return { g, pts: Float32Array.from(pts.flat()) }; });
  /** turn: the angle between the two ends, cy: the height of the point around which they turn. */
  const bend = (turn, cy) => { for (const { g, pts } of list) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const s = pts[4 * i], f = turn * s / FOLDS, r = mm(YC + pts[4 * i + 1]) - cy, dx = mm(pts[4 * i + 3]); p.setXYZ(i, dx * Math.cos(f) + r * Math.sin(f), cy - dx * Math.sin(f) + r * Math.cos(f), mm(pts[4 * i + 2])); } p.needsUpdate = true; g.computeVertexNormals(); g.boundingSphere = null; g.boundingBox = null; } };
  return { node, bend };
}

/**
 * Reed blocks on a board at x = 0. They stand along +x. blocks: [{ z, pitch, w, rows: [front, back] }], a row is a list of { y, n: note, id }.
 * Returns the wood, the plates with their tongues, and where each tongue is: at.get(id) = { i, rivet, tip, out }.
 */
function reeds(k, blocks) {
  const wood = [], end = [], plate = [], slot = [], tongue = [], leather = [], rivet = [], at = new Map(), base = 5, half = 7.5;
  for (const { z, pitch, w, rows } of blocks) {
    const ys = rows[0].map(r => r.y), top = Math.max(...ys) + pitch / 2, low = Math.min(...ys) - pitch / 2, L = rows.map(r => r.map(q => plateOf(q.n))), high = ys.map((_, i) => Math.max(...L.map(l => l[i])));
    end.push(k.at(k.box(mm(base), mm(top - low + 16), mm(half * 2 + 3), {}), mm(base / 2), mm(YC + low - 8), mm(z)));
    const edge = ys.map((y, i) => [y, high[i], L[0][i], L[1]?.[i] ?? high[i]]), P = (x, y, q) => [mm(base + x), mm(YC + y), mm(z + q)], s = ys[0] > ys.at(-1) ? 1 : -1; edge.unshift([ys[0] + s * pitch / 2, ...edge[0].slice(1)]); edge.push([ys.at(-1) - s * pitch / 2, ...edge.at(-1).slice(1)]);
    const list = [], quad = (...p) => list.push(s > 0 ? p : p.reverse()), rail = 7;
    edge.slice(1).forEach((b, i) => { const a = edge[i]; quad(P(a[1] + rail, a[0], half), P(a[1] + rail, a[0], -half), P(b[1] + rail, b[0], -half), P(b[1] + rail, b[0], half)); quad(P(a[2], a[0], half), P(a[1] + rail, a[0], half), P(b[1] + rail, b[0], half), P(b[2], b[0], half)); quad(P(b[3], b[0], -half), P(b[1] + rail, b[0], -half), P(a[1] + rail, a[0], -half), P(a[3], a[0], -half)); quad(P(0, a[0], .8), P(a[1], a[0], .8), P(b[1], b[0], .8), P(0, b[0], .8)); quad(P(0, b[0], -.8), P(b[1], b[0], -.8), P(a[1], a[0], -.8), P(0, a[0], -.8)); });
    for (const [e, d] of [[edge[0], 1], [edge.at(-1), -1]]) { const p = [P(0, e[0], half), P(0, e[0], -half), P(e[1] + rail, e[0], -half), P(e[1] + rail, e[0], half)]; list.push(d * s > 0 ? p.reverse() : p); }
    wood.push(faces(list, {}));
    for (let i = 0; i <= ys.length; i++) { const e = edge[i], y = i && i < ys.length ? (ys[i - 1] + ys[i]) / 2 : edge[i ? edge.length - 1 : 0][0] - (i ? -s : s) * 1.25, h = high[Math.min(i, ys.length - 1)]; wood.push(k.mesh(block(P(0, y - 1.1, -half), P(h, y + 1.1, half)))); }
    rows.forEach((row, side) => row.forEach(({ y, id }, i) => {
      const f = side ? -1 : 1, l = L[side][i], o = frame(P(l + .6, y, f * half), [-1, 0, 0], [0, 0, f]), t = 2.4, c = (w - 1) / 16; plate.push(inside(o, [0, 0, 0], [mm(l), c, 1])); slot.push(inside(o, [0, 0, mm(t)], [mm(l), c, 1])); tongue.push(inside(o, [0, 0, mm(t)], [mm(l), c, 1])); leather.push(inside(o, [0, 0, mm(t)], [mm(l), c, 1])); rivet.push(inside(o, [mm(2.8), mm(3.4 * c), mm(t)]));
      const p = q => new T.Vector3(mm(q), mm(3.4 * c), mm(t + .4)).applyMatrix4(o).toArray(); at.set(id, { i: tongue.length - 1, rivet: p(2.8), tip: p(l * .94), in: new T.Vector3(mm(2.8), -mm(3.4 * c), mm(t + .3)).applyMatrix4(o).toArray(), out: f, l });
    }));
  }
  const two = (a, b) => k.weld(k.group(k.mesh(a), k.mesh(b))).geometry, q = (x0, y0, z0, x1, y1, z1) => block([x0, mm(y0), mm(z0)], [x1, mm(y1), mm(z1)]);
  const set = { plate: copies(q(0, -7.6, 0, 1, 7.6, 2.4), plate, M.nickel), slot: copies(two(q(.1, 1, 0, .96, 5.8, .1), q(.1, -5.8, 0, .96, -1, .1)), slot, M.hollow), tongue: copies(two(q(.04, .7, .25, .14, 6.1, .7), q(.14, 1.4, .25, .94, 5.4, .7)), tongue, shade(M.steel, -.42)), leather: copies(q(.03, -6.1, .2, .98, -.6, .75), leather, shade(M.leather, .22)), rivet: copies(k.cyl(mm(1.5), mm(1.2), mm(1.4), {}, 8).geometry.rotateX(Math.PI / 2), rivet, M.steel) };
  const inner = k.mesh(q(.1, -2, -.35, .94, 2, .1), shade(M.steel, -.42)); inner.visible = false; const hinge = k.group(inner), first = at.values().next().value; inner.geometry.translate(-.1, 0, 0); hinge.position.set(...first.in); inner.scale.x = mm(first.l);
  return { wood: k.group(k.weld(k.group(wood), M.spruce), k.weld(k.group(end), shade(M.walnut, .1))), plates: k.group(Object.values(set), hinge), set, at, inner, hinge };
}

export default k => {
  const { group, at, box, cyl, weld, extrude, mesh, bar } = k, Y = v => mm(YC + v), notes = Array.from({ length: HIGH - LOW + 1 }, (_, i) => LOW + i), white = notes.filter(n => !isBlack(n)), black = notes.filter(isBlack), body = shade(M.paint, -.17);
  const slope = Math.atan2(63, 125), d = [Math.cos(slope), 0, Math.sin(slope)], n = [-d[2], 0, d[0]], tip = [-200, -48], onKey = (s, up) => [mm(tip[0] + d[0] * s + n[0] * up), 0, mm(tip[1] + d[2] * s + n[2] * up)], pitch = 483 / 24;
  const keyY = m => { const i = white.indexOf(m); return i > -1 ? 241.5 - (i + .5) * pitch : 241.5 - (white.indexOf(m - 1) + 1) * pitch + { 1: 2, 3: -2, 6: 3, 8: 0, 10: -3 }[m % 12]; };

  // The case on the side of the keys. It is open towards the bellows.
  const xs = [-205, -190, -170, -150, -130, -110, -90, -75, -60, -45, -36], front = x => (x < -88 ? tip[1] + (x + 200) * Math.tan(slope) + 4 : x > -45 ? 100 : 12 + (x + 88) * 88 / 43), back = -100, wall = 8, cheek = s => {
    const row = (y, z) => xs.map(x => [mm(x), Y(s * (flare(x) - y)), mm(z(x))]), four = [row(0, () => back), row(0, front), row(wall, front), row(wall, () => back)], side = (a, b) => faces(a.slice(1).map((_, i) => { const q = [a[i], b[i], b[i + 1], a[i + 1]]; return s > 0 ? q : q.reverse(); })); return [side(four[0], four[1]), side(four[1], four[2]), side(four[2], four[3])];
  };
  const tube = (loop, inner, x0, x1, hint) => { const g = extrude(loop.map(([y, z]) => [mm(-z), Y(y)]), mm(x1 - x0), hint, [inner.map(([y, z]) => [mm(-z), Y(y)])]); g.geometry.rotateY(Math.PI / 2).translate(mm((x0 + x1) / 2), 0, 0); return g; };
  const plan = [...xs, 0].map(x => [mm(x), Y(flare(x))]), under = extrude([...plan, ...[...plan].reverse().map(([x, y]) => [x, 2 * Y(0) - y])], mm(6), {}); under.position.z = mm(-97);
  const rail = extrude([[-198, -100], [-203, -98.5], [-206, -94], [-206.5, -80], [-206, -52], [-203.5, -46.5], [-201, -46], [-200.5, -50]].map(([x, z]) => [mm(x), mm(z)]), mm(515), {}); rail.geometry.rotateX(Math.PI / 2).translate(0, Y(0), 0);
  const natural = i => 195.5 - 17 * i, sharp = i => 192 - 24 * i, board = -38, WZ = [62, 39], BZ = [16, -7]; // the holes of a natural key lie in front, those of a sharp key next to the keys
  const holes = WZ.flatMap(z => white.map((_, i) => [natural(i), z])).concat(BZ.flatMap(z => black.map((_, i) => [sharp(i), z])));
  const shell = weld(group(cheek(1), cheek(-1), tube(rounded(236, 100, 12, 5), rounded(229, 93, 6, 5), -36, 0), under, rail), body);
  const strapPin = s => group(bar([mm(-60), Y(s * 246), mm(-60)], [mm(-60), Y(s * 262), mm(-60)], mm(2), M.nickel, 8), bar([mm(-36), Y(s * 240), mm(-60)], [mm(-36), Y(s * 262), mm(-60)], mm(2), M.nickel, 8), bar([mm(-60), Y(s * 262), mm(-60)], [mm(-36), Y(s * 262), mm(-60)], mm(2), M.nickel, 8));
  const bed = weld(group(at(box(mm(5), mm(458), mm(104), {}), mm(board + 2.5), Y(-229), mm(35)), at(box(mm(4), mm(458), mm(78)), mm(board + 2), Y(-229), mm(-56))), shade(M.maple, -.04));
  const chest = group(shell, bed, copies(block([mm(-.3), mm(-5), mm(-6)], [mm(5.6), mm(5), mm(6)]), holes.map(([y, z]) => new T.Matrix4().setPosition(mm(board), Y(y), mm(z))), M.hollow), strapPin(1), strapPin(-1));

  // Keys, levers and pallets. All pieces of a key turn around one rod.
  const flat = (m, s, up) => frame([onKey(s, up)[0], Y(keyY(m)), onKey(s, up)[2]], d, n), cap = (() => { const w = mm(pitch / 2 - .45), r = mm(7), a = mm(141), p = []; for (let i = 0; i <= 5; i++) { const q = i / 5 * Math.PI / 2; p.push([r - r * Math.sin(q), w - r + r * Math.cos(q)]); } p.reverse(); return extrude([...p, [a, w], [a, -w], ...p.map(([x, y]) => [x, -y]).reverse()].reverse(), mm(4.5)).geometry; })();
  const ebony = (() => { const g = extrude([[mm(46), -mm(3)], [mm(48.5), mm(8.5)], [mm(51), mm(9.5)], [mm(141), mm(9.5)], [mm(141), -mm(3)]].reverse(), mm(11), {}).geometry; return g.rotateX(Math.PI / 2); })();
  const caps = copies(cap, white.map(m => flat(m, 0, -2.25)), M.ivory), blacks = copies(ebony, black.map(m => flat(m, 0, 0)), M.ebony), woods = copies(block([mm(6), mm(-8), mm(-17)], [mm(143), mm(8), mm(-4.6)]), notes.map(m => inside(flat(m, 0, 0), [isBlack(m) ? mm(43) : 0, 0, 0], isBlack(m) ? [.7, .62, 1] : [1, 1, 1])), M.maple);
  const pivot = onKey(90, -11), target = m => (isBlack(m) ? [sharp(black.indexOf(m)), 4.5] : [natural(white.indexOf(m)), 50.5]); // y and z of the pallet
  // The lever of a natural key bends sideways and passes over the pallets of the sharp keys.
  const arm = m => { const a = onKey(140, -9), y = keyY(m), [to, z] = target(m), q = isBlack(m) ? [[-53, to, 6.5]] : [[-59, y + (to - y) * .3, 10], [-59, to, 27]], p = [[a[0], Y(y), a[2]], ...[...q, [q[0][0], to, z]].map(([u, v, w]) => [mm(u), Y(v), mm(w)]), [mm(-46), Y(to), mm(z)]], w = weld(group(p.slice(1).map((e, i) => bar(p[i], e, mm(1.7), {}, 5)), bar([mm(-50.5), Y(to), mm(z)], [mm(-46), Y(to), mm(z)], mm(3.2), {}, 8)), shade(M.steel, .06)); w.geometry.translate(-pivot[0], 0, -pivot[2]); w.position.set(pivot[0], 0, pivot[2]); return w; };
  const arms = notes.map(arm), pads = notes.map(m => { const [y, z] = target(m); return new T.Matrix4().setPosition(mm(board), Y(y), mm(z)); }), pad = (w, h, x0, x1, l) => { const g = extrude([[-w, x0], [-w, (x0 + x1) / 2], [-h, x1], [h, x1], [w, (x0 + x1) / 2], [w, x0]].map(p => p.map(mm)), mm(l)).geometry; return g.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0, 1, 0), new T.Vector3(1, 0, 0), new T.Vector3(0, 0, -1))); };
  const woodPads = copies(pad(7.2, 4, -2.6, -9.6, 43), pads, M.maple), felt = copies(block([mm(-2.7), mm(-7.4), mm(-21.7)], [mm(-.35), mm(7.4), mm(21.7)]), pads, M.felt), axle = bar([pivot[0], Y(-240), pivot[2]], [pivot[0], Y(240), pivot[2]], mm(1.6), M.steel, 8);
  /** Presses a key: it turns around the rod, and the lever lifts the pallet off the board. */
  const AXIS = new T.Vector3(0, 1, 0), press = (m, a) => { const i = m - LOW; swing(isBlack(m) ? blacks : caps, (isBlack(m) ? black : white).indexOf(m), a, pivot, AXIS); swing(woods, i, a, pivot, AXIS); arms[i].rotation.y = a; swing(woodPads, i, a, pivot, AXIS); swing(felt, i, a, pivot, AXIS); };

  // Reeds. Each block carries two ranks, one on each face: naturals and sharps have their own blocks.
  const rank = (list, y, by, id) => list.map((m, i) => ({ y: y(i), n: m + by, id: `${id}${m}` })), treble = reeds(k, [[WZ[0], white, natural, 0, -12, 'M', 'L'], [WZ[1], white, natural, 0, 12, 'N', 'H'], [BZ[0], black, sharp, 0, -12, 'M', 'L'], [BZ[1], black, sharp, 0, 12, 'N', 'H']].map(([z, list, y, a, b, p, q]) => ({ z, pitch: y(0) - y(1), w: 16, rows: [rank(list, y, a, p), rank(list, y, b, q)] })));
  treble.wood.position.x = treble.plates.position.x = mm(-33);

  // The cover over the pallets, with the register switches.
  const slant = [[-86, 24], [-82, 37], [-78, 50], [-74, 63], [-70, 76]], bow = Array.from({ length: 9 }, (_, i) => { const a = i / 8, u = 1 - a; return [u * u * -70 + 2 * u * a * -61 + a * a * -38, u * u * 76 + 2 * u * a * 108 + a * a * 110]; }), profile = [...slant, ...bow.slice(1), [-30, 110], [-20, 110], [-6, 110]], normal = profile.map((_, i) => { const a = profile[Math.max(0, i - 1)], b = profile[Math.min(profile.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const off = by => profile.map(([x, z], i) => [mm(x + normal[i][0] * by), mm(z + normal[i][1] * by)]), stations = [[-240, -9], [-238.8, -5], [-236, -2], [-232, -.4], [-228, 0]], half = [...stations, ...stations.map(([y, i]) => [-y, i]).reverse()], sheet = (by, flip) => { const rows = half.map(([y, i]) => off(i + by).map(([x, z]) => [x, Y(y), z])), pos = rows.flat(2), idx = [], w = profile.length; for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j, q = flip ? [a, a + w, a + 1, a + 1, a + w, a + w + 1] : [a, a + 1, a + w, a + w, a + 1, a + w + 1]; idx.push(...q); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return mesh(g); };
  const lid = s => { const g = extrude([...off(-9), [mm(-6), mm(60)], [mm(-60), mm(30)]].map(([x, z]) => [x, z]), mm(2)); g.geometry.rotateX(Math.PI / 2).translate(0, Y(s * 239), 0); return g; };
  const slit = (y, w, a, b) => { const p = off(.5).slice(a, b + 1), rows = [-w / 2, w / 2].map(q => p.map(([x, z]) => [x, Y(y + q), z])); return faces(p.slice(1).map((_, i) => [rows[0][i], rows[0][i + 1], rows[1][i + 1], rows[1][i]])); };
  const slits = weld(group(Array.from({ length: 27 }, (_, i) => (i - 13) * 16.4).flatMap(y => [slit(y, 8, 3, 9), slit(y, 8, 10, 13)])), M.hollow), trim = [2.35, 13.6].map(i => { const a = off(1), j = Math.floor(i), f = i - j, p = [0, 1].map(c => a[j][c] + (a[j + 1][c] - a[j][c]) * f); return bar([p[0], Y(-222), p[1]], [p[0], Y(222), p[1]], mm(1.6), M.nickel, 8); });
  const cover = group(weld(group(sheet(0), sheet(-2.6, true), lid(1), lid(-1)), body), slits, trim);
  const sd = [slant[4][0] - slant[0][0], 0, slant[4][1] - slant[0][1]], sn = [-sd[2], 0, sd[0]], plinth = frame([mm(-85), Y(0), mm(27.3)], sd, sn), paddle = extrude(rounded(12, 8.6, 6.5, 5).map(p => p.map(mm)), mm(4.6));
  const seat = mesh(block([mm(-1), mm(-162), mm(.6)], [mm(24), mm(162), mm(4.5)]).applyMatrix4(plinth), M.black), switches = group(seat, copies(paddle, Array.from({ length: 11 }, (_, i) => inside(plinth, [mm(3), mm((i - 5) * 27), mm(7.2)])), M.ivory));

  // The bass side. It moves as one piece: pose() sets its groups. x starts at the bellows.
  const left = [], hold = (...c) => { const g = group(...c); left.push(g); return group(g); }, cut = [[38, 98], [80, 45]], cd = [42 / 67.6, 0, -53 / 67.6], cn = [53 / 67.6, 0, 42 / 67.6], len = 168;
  const prism = (pts, y0, y1) => { const g = extrude(pts.map(([x, z]) => [mm(x), mm(z)]), mm(y1 - y0)); g.geometry.rotateX(Math.PI / 2).translate(0, Y((y0 + y1) / 2), 0); return g; };
  const horn = s => { const R = 26, rows = Array.from({ length: 12 }, (_, i) => { const u = i / 11, y = len + 67 * u, q = Math.max(0, (u - .4) / .6), far = 80 - 36 * (1 - Math.sqrt(Math.max(0, 1 - q * q))); return [s * y, far]; }), loop = far => { const r = Math.min(R, far - 2), p = [[0, -98]]; for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; p.push([far - r + r * Math.cos(a), -98 + r + r * Math.sin(a)]); } for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; p.push([far - r + r * Math.cos(a), 98 - r + r * Math.sin(a)]); } p.push([0, 98]); return p; }; const m = loop(80).length, pos = rows.flatMap(([y, far]) => loop(far).flatMap(([x, z]) => [mm(x), Y(y), mm(z)])), idx = []; for (let i = 0; i < 11; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, q = [a, a + m, a + 1, a + 1, a + m, a + m + 1]; idx.push(...(s > 0 ? q : [q[0], q[2], q[1], q[3], q[5], q[4]])); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return [mesh(g), prism(loop(80), s > 0 ? len : -len - 2, s > 0 ? len + 2 : -len), prism(loop(44), s > 0 ? 233 : -235, s > 0 ? 235 : -233)]; };
  const bassCase = hold(weld(group(horn(1), horn(-1), prism([[0, 98], [38, 98], [34, 93], [0, 93]].reverse(), -len, len), prism([[0, -98], [54, -98], [67, -94.5], [76.5, -85], [80, -72], [75, -72], [72, -83], [64, -90.5], [54, -93], [0, -93]], -len, len)), body), at(box(mm(5), mm(460), mm(186), shade(M.maple, -.04)), mm(16.5), Y(-230), 0), copies(block([mm(-5.3), mm(-5.5), mm(-7)], [mm(.3), mm(5.5), mm(7)]), [[25, -60], [19, -30]].flatMap(([p, z]) => Array.from({ length: 12 }, (_, i) => new T.Matrix4().setPosition(mm(19), Y(p * (5.5 - i)), mm(z)))), M.hollow));
  const cover2 = hold(weld(group(at(box(mm(3), mm(2 * len - 2), mm(134), {}), mm(78.5), Y(-len + 1), mm(-24.5))), shade(body, .12)), copies(block([0, mm(-10), mm(-1.6)], [mm(.6), mm(10), mm(1.6)]), Array.from({ length: 44 }, (_, i) => new T.Matrix4().setPosition(mm(80), Y(-125 + (i % 11) * 25), mm(-78 + Math.floor(i / 11) * 7))), M.hollow));
  const strapPath = Array.from({ length: 25 }, (_, i) => { const u = i / 24 * 2 - 1; return [82 + 34 * (1 - u ** 4), u * 158]; }), strap = hold((() => { const list = [], a = strapPath; for (let i = 0; i < a.length - 1; i++) { const p = [a[i], a[i + 1]], q = (j, z, by) => [mm(p[j][0] + by), Y(p[j][1]), mm(z)], w = [2, -68]; list.push([q(0, w[0], 3), q(0, w[1], 3), q(1, w[1], 3), q(1, w[0], 3)], [q(0, w[0], 0), q(1, w[0], 0), q(1, w[1], 0), q(0, w[1], 0)], [q(0, w[0], 0), q(0, w[0], 3), q(1, w[0], 3), q(1, w[0], 0)], [q(0, w[1], 3), q(0, w[1], 0), q(1, w[1], 0), q(1, w[1], 3)]); } return faces(list, shade(M.leather, -.2)); })(), [1, -1].map(s => at(box(mm(6), mm(16), mm(78), M.nickel), mm(84), Y(s * 160 - 8), mm(-33))));
  const place = (row, col, up) => { const o = (row - 2.5) * 11.2, y = (col - 9.5) * 14.2 + (row - 2.5) * 7.1; return [mm(59 + cd[0] * o + cn[0] * up), Y(y), mm(71.5 + cd[2] * o + cn[2] * up)]; }, grid = Array.from({ length: 120 }, (_, i) => [Math.floor(i / 20), i % 20]);
  const knob = k.revolve([[0, 0], [mm(2.7), 0], [mm(2.7), mm(5.4)], [mm(4.8), mm(6.2)], [mm(4.4), mm(8.4)], [0, mm(9.2)]], {}, {}, 9).geometry.rotateX(Math.PI / 2), knobs = copies(knob, grid.map(([r, c]) => frame(place(r, c, 0), cd, cn)), M.ivory);
  const plate = mesh(block([mm(-33.8), mm(-len + .5), mm(-3)], [mm(33.8), mm(len - .5), 0]).applyMatrix4(frame([mm(59), Y(0), mm(71.5)], cd, cn)), shade(M.black, .1)), buttons = hold(plate, knobs);
  const tabs = hold(at(box(mm(20), mm(228), mm(3), M.black), mm(24), Y(-114), mm(100)), copies(block([mm(15), mm(-20), mm(101.4)], [mm(35), mm(20), mm(107)]), Array.from({ length: 5 }, (_, i) => new T.Matrix4().setPosition(0, Y((i - 2) * 45), 0)), M.ivory));
  // A button pushes its piston, the piston turns a shaft, and the lever of the shaft lifts two pads off the board: one for each reed block.
  const shaftAt = i => { const o = (i - 5.5) * 5.2; return [mm(59 + cd[0] * o - cn[0] * 27), 0, mm(71.5 + cd[2] * o - cn[2] * 27)]; }, tone = Array.from({ length: 12 }, (_, i) => 5.5 - i), shafts = tone.map((_, i) => { const [x, , z] = shaftAt(i); return bar([x, Y(-150), z], [x, Y(150), z], mm(1.7), {}, 6); });
  const pistons = copies(weld(group(bar([0, 0, mm(-4)], [0, 0, mm(-24)], mm(1.1), {}, 4), mesh(block([mm(-4), mm(-.6), mm(-22)], [mm(4), mm(.6), mm(-20)])))), grid.map(([r, c]) => frame(place(r, c, 0), cd, cn)), M.nickel);
  const bassArms = tone.map((c, i) => { const [x, , z] = shaftAt(i), p = [[x, Y(5 * c), z], [mm(37), Y(15 * c), mm(-10)], [mm(37), Y(25 * c), mm(-60)]], w = weld(group(bar(p[0], p[1], mm(1.6), {}, 5), bar(p[1], p[2], mm(1.6), {}, 5), bar([mm(37), Y(19 * c), mm(-30)], [mm(28), Y(19 * c), mm(-30)], mm(1.6), {}, 5), bar(p[2], [mm(28), Y(25 * c), mm(-60)], mm(1.6), {}, 5)), shade(M.steel, .06)); w.geometry.translate(-x, 0, -z); w.position.set(x, 0, z); return w; });
  const bassPads = [[25, -60, 10.5], [19, -30, 7.6]].map(([p, z, w]) => { const list = tone.map(c => new T.Matrix4().setPosition(mm(19), Y(p * c), mm(z))); return [copies(pad(w, w * .6, 2.6, 9.6, 24), list, M.maple), copies(block([mm(.35), mm(-w - .2), mm(-12.2)], [mm(2.7), mm(w + .2), mm(12.2)]), list, M.felt)]; });
  const machine = hold(weld(group(shafts), M.steel), pistons, bassArms, bassPads.flat(), [-1, 1].map(s => mesh(block([mm(-31), mm(-2), mm(-29)], [mm(31), mm(2), mm(-6)]).applyMatrix4(frame([mm(59), Y(s * 152), mm(71.5)], cd, cn)), M.iron)));
  // Bass reeds: four ranks of twelve notes. The lowest ones stand on the widest plates.
  const twelve = (p, by, id) => Array.from({ length: 12 }, (_, i) => ({ y: p * (5.5 - i), n: 28 + by + i, id: `${id}${i}` })), low = reeds(k, [{ z: 60, pitch: 25, w: 23.8, rows: [twelve(25, 12, 'B'), twelve(25, 0, 'A')] }, { z: 30, pitch: 19, w: 17.5, rows: [twelve(19, 24, 'C'), twelve(19, 36, 'D')] }]);
  const bassWood = hold(low.wood), bassPlates = hold(low.plates); for (const g of [low.wood, low.plates]) { g.rotation.y = Math.PI; g.position.x = mm(14); }

  const fold = bellows(k), pose = (gap, turn) => { const a = Math.max(1e-5, turn), cy = Y(-236) - gap / a, s = Math.sin(a), c = Math.cos(a); fold.bend(a, cy); for (const g of left) { g.position.set(-cy * s, cy - cy * c, 0); g.rotation.z = -a; } }; pose(mm(REST), 0);

  const part = (name, note, node, explode) => ({ name, note, node: k.turn(node, 0, YAW, 0), explode: face(explode) });
  const parts = [
    part('Keys', '41 keys, from low at the chin to high at the knee.', group(caps, blacks, woods, axle), [mm(-250), 0, 0]),
    part('Levers and pallets', 'Each key lifts one long pad off its holes in the board.', group(arms, woodPads, felt), [mm(-130), 0, 0]),
    part('Treble cover', 'A thin cover with slots. The sound comes out here.', cover, [mm(-150), 0, mm(230)]),
    part('Register switches', 'Each one opens another set of reeds.', switches, [mm(-190), 0, mm(330)]),
    part('Treble case', 'Holds the keys on one side and the reeds on the other.', chest, [0, 0, 0]),
    part('Treble reed blocks', 'Rows of small wooden rooms, one for each reed plate.', treble.wood, [mm(110), 0, 0]),
    part('Treble reeds', 'Steel tongues on metal plates, four rows for each key.', treble.plates, [mm(215), 0, 0]),
    part('Bellows', 'The lungs. They make the air move and the note loud or soft.', fold.node, [mm(330), 0, 0]),
    part('Bass reeds', 'The longest tongues stand on the widest plates.', bassPlates, [mm(420), 0, 0]),
    part('Bass reed blocks', 'Twelve rooms in each row, one for each note of the octave.', bassWood, [mm(520), 0, 0]),
    part('Bass case', 'The box for the left hand.', bassCase, [mm(570), 0, 0]),
    part('Bass machine', 'Pistons, shafts and pads. One chord button opens three notes.', machine, [mm(650), 0, mm(60)]),
    part('Bass buttons', '120 buttons in six rows, in the order of fifths.', buttons, [mm(730), 0, mm(120)]),
    part('Bass switches', 'Registers for the left hand.', tabs, [mm(560), 0, mm(190)]),
    part('Bass cover', 'A plate with sound holes at the end of the box.', cover2, [mm(690), 0, 0]),
    part('Hand strap', 'The left hand pulls and pushes here.', strap, [mm(780), 0, 0]),
  ];

  /** Shows a note of the left hand: its index, and the row of reeds with this very pitch. */
  const deep = n => ({ i: (n - 28) % 12, main: n < 52 ? 'B' : 'C' });
  const UP = new T.Vector3(0, 1, 0), rest = (set, id) => { const q = set.at.get(id); swing(set.set.tongue, q.i, 0, q.rivet, UP); swing(set.set.leather, q.i, 0, q.rivet, UP); set.inner.visible = false; };
  /** Pushes a bass button: its piston turns shaft i, and the pads of that note open. */
  const spots = tone.map((_, i) => shaftAt(i)), by = [0, 0, 0], push = (i, button, a) => { shift(knobs, button, by); shift(pistons, button, by); bassArms[i].rotation.y = a; for (const [wood, soft] of bassPads) { swing(wood, i, a, spots[i], UP); swing(soft, i, a, spots[i], UP); } };
  let was = null; const still = () => { if (was == null) return; if (was >= LOW) { press(was, 0); for (const r of ['M', 'N']) rest(treble, `${r}${was}`); } else { const { i } = deep(was); by.fill(0); push(i, 20 + FIFTHS[was % 12], 0); for (const r of ['B', 'C']) rest(low, `${r}${i}`); } was = null; };
  /** pull: the air goes into the bellows and swings the tongue on the inside. The leather in front of it opens. push: it swings the tongue that we see. main: the plate that also shows its inner tongue. */
  const sing = (set, id, t, pull, main) => { const q = set.at.get(id), a = .2 * Math.min(1, t / .12) * Math.cos(t * 1.6 * 2 * Math.PI) * q.out; swing(set.set.tongue, q.i, pull ? 0 : a, q.rivet, UP); swing(set.set.leather, q.i, pull ? .28 * q.out : 0, q.in, UP); if (!main) return; set.inner.visible = pull; set.hinge.position.set(...q.in); set.hinge.rotation.set(0, a, 0); set.inner.rotation.set(0, 0, q.out > 0 ? Math.PI : 0); set.inner.scale.set(mm(q.l), 1, 1); };
  const play = {
    low: BASS, high: HIGH, middle: midi('C5'),
    act(note, t = 0) {
      if (note !== was) still(); if (note == null) { pose(mm(REST), 0); return; } was = note;
      const w = t * 2 * Math.PI / 7, wide = -Math.sin(w), pull = Math.cos(w) < 0; pose(mm(REST + 55 * wide), .4 * Math.max(0, wide) ** 2); const down = Math.min(1, t / .07);
      // A sharp key is a shorter lever, so it turns more for the same way of the finger.
      if (note >= LOW) { press(note, (isBlack(note) ? -.085 : -.06) * down); sing(treble, `N${note}`, t, pull); sing(treble, `M${note}`, t, pull, true); } else { const { i, main } = deep(note); by[0] = -mm(3.5) * cn[0] * down; by[2] = -mm(3.5) * cn[2] * down; push(i, 20 + FIFTHS[note % 12], -.045 * down); for (const r of ['B', 'C']) sing(low, `${r}${i}`, t, pull, r === main); }
    },
    wave(note) { const hi = note >= LOW, { rivet, tip, out } = (hi ? treble : low).at.get(hi ? `M${note}` : `${deep(note).main}${deep(note).i}`), put = ([x, y, z]) => (hi ? [x - .033, y, z] : [mm(14 + REST) - x, y, -z]); return [{ on: hi ? 'Treble reeds' : 'Bass reeds', one: true, kind: 'closed', k: 1, pts: [face(put(rivet)), face(put(tip))], dir: face([0, 0, out]), size: mm(12) }]; },
    say(note) {
      if (note < LOW) return `The left hand presses the ${pretty(note).replace(/-?\d/, '')} button in the second row. It lifts two pads, and the note sounds in four octaves at once. The tongue with the wave swings ${Math.round(hz(note))} times in a second.`;
      return `The key lifts its pallet. On a reed plate of about ${plateOf(note)} mm, one steel tongue swings ${Math.round(hz(note))} times in a second when you pull, and its twin when you push.`;
    },
  };
  return Object.assign(k.assembly({ id: 'accordion', name: meta.name, parts, dims: [mm(425), mm(515), mm(215)] }), { play });
};
