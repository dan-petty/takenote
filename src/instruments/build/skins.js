// The drums with a stretched skin: what timpani, snare drum, bass drum and congas share, and the kettledrum itself.
// A drum stands on y = 0 around the axis x = z = 0, and its player is at +z. Angles start at the player and go to the right hand of the viewer: x = sin, z = cos.
import { M, shade } from '../../core/materials.js';
import { head } from '../../core/music.js';
import { T, at, ball, bar, box, cyl, extrude, group, many, mesh, revolve, turn, washer, weld } from '../../core/kit.js';
import { arc, pipe, smooth } from './shapes.js';

export const mm = v => v / 1000, mix = (a, b, t) => a + (b - a) * t, clamp = v => Math.min(1, Math.max(0, v)), PI = Math.PI;
export const polar = (r, a, y = 0) => [Math.sin(a) * r, y, Math.cos(a) * r];
/** f(angle, i) for n equal steps around the drum. */
export const around = (n, f, shift = 0) => Array.from({ length: n }, (_, i) => f(shift + i / n * 2 * PI, i));
/** 0 at the start of a movement of so many seconds and 1 at its end. At t = 0 exactly it is 1, because a still picture shows that moment only. */
export const soon = (t, long) => (t === 0 ? 1 : (q => q * q * (3 - 2 * q))(clamp(t / long)));
/** How far a head or a stick is in its slow swing: 1.6 swings in a second, the same as the line of the wave. */
export const SWING = 1.6, swing = t => Math.cos(t * SWING * 2 * PI);

/**
 * A skin that can swing, at y = 0. modes: the shapes from music.js that it knows, such as ['1,1'], with the angle of their strongest line in dirs.
 * collar: rings outside the rim as [radius, y]; the last ones go down when the hoop pulls. move(pull, a, b, ...): the pull of the hoop and the height of each shape, in meters.
 */
export function skinHead(R, hint, { modes = ['0,1'], dirs = [], collar = [], rings = 12, seg = 48 } = {}) {
  const at = [], add = (r, a, y, q) => at.push([Math.sin(a) * r, y, Math.cos(a) * r, q, r / R, a]), idx = [], all = rings + collar.length; add(0, 0, 0, 0);
  for (let i = 1; i <= all; i++) for (let j = 0; j < seg; j++) { const out = collar[i - rings - 1]; add(out ? out[0] : R * i / rings, j / seg * 2 * PI, out ? out[1] : 0, out ? (i - rings) / collar.length : 0); }
  const no = (i, j) => (i ? 1 + (i - 1) * seg + j % seg : 0); for (let i = 0; i < all; i++) for (let j = 0; j < seg; j++) { if (i) idx.push(no(i, j), no(i + 1, j), no(i, j + 1)); idx.push(no(i, j + 1), no(i + 1, j), no(i + 1, j + 1)); }
  const g = new T.BufferGeometry(), pos = new T.Float32BufferAttribute(at.flatMap(p => p.slice(0, 3)), 3); g.setAttribute('position', pos); g.setIndex(idx); g.computeVertexNormals();
  const shapes = modes.map((m, q) => { const [d, c] = m.split(',').map(Number); return Float32Array.from(at, p => (p[4] <= 1 ? head(d, c, p[4], p[5] - (dirs[q] || 0)) : 0)); }), y0 = Float32Array.from(at, p => p[1]), pulls = Float32Array.from(at, p => p[3]);
  return { node: mesh(g, hint), move(pull, ...h) { for (let i = 0; i < y0.length; i++) { let y = y0[i] - pull * pulls[i]; for (let q = 0; q < h.length; q++) y += h[q] * shapes[q][i]; pos.setY(i, y); } pos.needsUpdate = true; g.computeVertexNormals(); } };
}
/** A stick with its tip at the origin. It goes away along +z. tip: 'felt' for a ball of felt, or 'wood' for an oval of wood. */
export function stick({ long, thick, tip, ball: d }) {
  const L = mm(long), r = mm(thick) / 2, q = mm(d) / 2, lay = (outline, hint, seg) => { const m = revolve(outline, { crease: .3 }, hint, seg); m.geometry.rotateX(PI / 2); return m; };
  if (tip === 'wood') return lay([[0, -q], [q * .45, -q * .8], [q * .62, -q * .2], [q * .56, q * .5], [q * .4, q * 1.05], [r * .5, q * 1.5], [r, q * 7], [r, L - r], [r * .7, L], [0, L]], M.maple, 14);
  return group(lay([[0, 0], [r * .7, 0], [r * .8, L * .4], [r * 1.15, L * .8], [r * 1.15, L - r], [r * .8, L], [0, L]], M.maple, 12), (() => { const b = ball(q, M.white, 24); b.geometry.scale(1, 1, .86); return b; })(), lay([[0, -q * .86 - mm(1.5)], [q * .3, -q * .86 - mm(1.5)], [q * .3, -q * .7], [0, -q * .7]], shade(M.maple, -.2), 14));
}

/** The angle by which an arm must turn so that a rod keeps its length. h: the arm at rest, from its pivot. end: the far end of the rod, from the same pivot. long: the length of the rod. All in the plane of the arm. */
function follow(h, end, long) {
  const a = Math.hypot(...h), d = Math.hypot(...end), c = Math.acos(Math.min(1, Math.max(-1, (d * d + a * a - long * long) / (2 * a * d)))), to = Math.atan2(end[1], end[0]), from = Math.atan2(h[1], h[0]), near = v => Math.atan2(Math.sin(v), Math.cos(v)), p = near(to + c - from), q = near(to - c - from);
  return Math.abs(p) < Math.abs(q) ? p : q;
}
const UP = new T.Vector3(0, 1, 0), way = new T.Vector3(), O = new T.Object3D(); O.rotation.order = 'YXZ';
/** Puts a rod of length 1, which stands on its foot, between two points. */
const span = (o, x, y, z, x2, y2, z2) => { way.set(x2 - x, y2 - y, z2 - z); const long = way.length(); o.position.set(x, y, z); o.scale.y = long; o.quaternion.setFromUnitVectors(UP, way.multiplyScalar(1 / long)); };

/**
 * A pedal kettledrum with balanced action. d: the width of the bowl in mm. The section, the collar, the struts, the star of rods, the crank, the spring and the pedal follow the line drawings in the owner's manual
 * and in the guide "Balancing Act" of the Ludwig Drum Company; the height of 85 cm is that of the timpani of Adams. Measures in mm, y from the floor, z from the middle toward the player.
 * full: with the inside, for the drum that comes apart. Returns the pieces, and set(q, h): the pedal from 0 (heel down, lowest note) to 1 (toe down) and the height of the wave.
 */
export function kettledrum({ d, struts = 8, full = false }) {
  const r = d / 2, H = 850, deep = .76 * d, B = .29 * d, seg = full ? 72 : 48, iron = shade(M.iron, -.08), first = PI / struts, all = f => around(struts, f, first), lathe = (list, hint, n = seg, crease = .5) => revolve(list.map(([a, b]) => [mm(a), mm(b)]), { crease }, hint, n);
  // One piece at the player's side, and the same piece at each strut.
  const each = (...o) => { const { geometry } = weld(group(...o)); return all(a => turn(mesh(geometry), 0, a, 0)); };
  // A flat shape in the plane of the pedal: [z, y] in mm, wide along x.
  const flat = (list, wide, x = 0) => { const m = extrude(list.map(([a, b]) => [mm(a), mm(b)]), mm(wide), {}); m.geometry.rotateY(-PI / 2).translate(mm(x), 0, 0); return m; }, rod = (a, b, t, n = 8) => bar(a.map(mm), b.map(mm), mm(t), {}, n), unit = (t, hint, n = 8) => cyl(mm(t), mm(t), 1, hint, n);

  // The skin is 5 cm wider than the bowl, so it slopes down to its own hoop.
  const skin = skinHead(mm(r), M.skin, { modes: ['1,1'], collar: [[r + 3, -.9], [r + 13, -7], [r + 27, -18]].map(p => p.map(mm)), rings: 11, seg: full ? 64 : 48 }), flesh = washer(mm(r + 38), mm(r + 26), mm(12), M.steel, seg), headNode = at(group(skin.node, flesh), 0, mm(H), 0);
  const lug = each(at(box(mm(26), mm(27), mm(22), {}), 0, -mm(34), mm(r + 61.5))), hoop = at(group(lathe([[r + 27, -6.5], [r + 48, -6.5], [r + 51, -9.5], [r + 51, -33], [r + 46.5, -33], [r + 46.5, -11.5], [r + 27, -11.5]], M.steel, seg, .8), weld(group(lug), M.nickel)), 0, mm(H), 0);

  // The bowl is deep and round, and it hangs by its lip in the ring of the frame. In a closed drum a cone shuts it, deep enough for the swing of the skin.
  const wall = Array.from({ length: full ? 19 : 13 }, (_, i) => { const t = i / (full ? 18 : 12) * PI / 2; return [r * Math.cos(t) ** .84, -deep * Math.sin(t) ** .92]; }), inside = wall.map(([a, y]) => [Math.max(0, a - 2.2), y + (a / r < .9 ? 2.2 : 0)]).reverse(); inside[inside.length - 1] = [r - 1.2, -1.4];
  const bowl = at(group(lathe(full ? [...wall, ...inside] : [...wall, [r - 1.2, -1.4], [0, -.6 * deep]], M.copper, seg, .3), at(washer(mm(r + 9), mm(r - 1), mm(4), shade(M.copper, -.06), seg), 0, -mm(42), 0), at(lathe([[6, -5], [15, -5], [15, 3], [6, 3]], M.brass, 20), 0, -mm(deep), 0), full && at(cyl(mm(6.2), mm(6.2), mm(5.4), M.hollow, 16), 0, -mm(deep + 2.6), 0)), 0, mm(H - .8), 0);

  // The frame: a ring of steel around the bowl, and struts that are open toward the inside, so that a rod can run in each one.
  const outer = [[r + 13, H - 50], [r + 38, H - 52], [r + 62, H - 64], [r + 78, H - 88], [r + 84, H - 124], [r + 82, H - 170], [r + 12, 392], [r + 2, 358], [B + 32, 76]], inner = [[B + 8, 82], [r - 44, 360], [r - 35, 390], [r + 38, H - 176], [r + 38, H - 142], [r + 30, H - 124], [r + 13, H - 116]];
  const posts = each(full ? [...[-1, 1].map(s => flat([...outer, ...inner], 4, s * 16)), flat([...outer, ...outer.map(([z, y], i) => [z - 5, y - (i < 4 ? 5 : 1)]).reverse()], 30)] : flat([...outer, ...inner], 36), rod([-20, H - 84, r + 6], [20, H - 84, r + 6], 9, 12));
  const band = lathe([[r + 9.5, H - 40], [r + 13.5, H - 40], [r + 13.5, H - 112], [r + 9.5, H - 112]], M.nickel, seg, .8), frame = group(weld(group(posts), iron), band);

  // The cast foot hides the mechanism. A nose goes out under the pedal and stands on the floor, and two wheels are behind it.
  const PIVOT = [B + 172, 82], KNOB = [164, 224], lean = Math.atan2(68, 112), dome = [[20, 170], [60, 168], [.55 * B, 158], [.85 * B, 138], [B, 120], [B + 3, 114], [B + 3, 70]], under = full ? [[B - 5, 70], [B - 5, 110], [.84 * B, 128], [.55 * B, 149], [60, 159], [20, 161]] : [[B - 5, 70], [20, 161]];
  const nose = [[B - 24, 110], [B + 30, 98], [B + 140, 94], [B + 160, 102], [B + 184, 102], [B + 192, 78], [B + 206, 40], [B + 224, 26], [B + 226, 0], [B + 200, 0], [B + 184, 24], [B + 70, 44], [B - 24, 66]], tower = turn(cyl(mm(47), mm(29), mm(112), {}, 28), lean, 0, 0); tower.position.set(0, mm(KNOB[1] - 112 * Math.cos(lean)), mm(KNOB[0] - 112 * Math.sin(lean)));
  const caster = s => { const a = s * .79 * PI, p = q => polar(mm(B + q), a), [x, , z] = p(104), wheel = cyl(mm(33), mm(33), mm(22), {}, 24); wheel.geometry.translate(0, -mm(11), 0).rotateZ(PI / 2); return [pipe(smooth([[-14, 100], [40, 106], [78, 102], [99, 90], [104, 70]].map(([q, y]) => { const v = p(q); return [v[0], mm(y), v[2]]; }), 10), mm(14), {}, { sides: 10 }), turn(at(box(mm(32), mm(9), mm(34), {}), 0, mm(68), 0), 0, a, 0), ...[-1, 1].map(q => turn(at(box(mm(3.5), mm(44), mm(24), {}), q * mm(14.5), mm(27), 0), 0, a, 0)), turn(at(wheel, 0, mm(33), 0), 0, a, 0)].map((o, i) => { if (i) { o.position.x += x; o.position.z += z; } return o; }); }, left = caster(-1), right = caster(1);
  const base = group(weld(group(lathe([...dome, ...under], {}, seg, .6), tower, [-1, 1].map(s => [flat(nose, 8, s * 36), flat([[8, 160], [64, 154], [48, 96], [36, 90], [24, 96]], 6, s * 24)]).flat(), flat([[B - 20, 108], [B + 30, 96], [B + 128, 93], [B + 128, 86], [B + 30, 89], [B - 20, 98]], 66), flat([[B + 200, 0], [B + 226, 0], [B + 224, 26], [B + 206, 40], [B + 199, 30]], 66), each(at(box(mm(50), mm(46), mm(14), {}), 0, mm(72), mm(B + 5))), left.slice(0, 2), right.slice(0, 2)), iron), weld(group(left.slice(2, 4), right.slice(2, 4)), M.steel), weld(group(left[4], right[4]), shade(M.rubber, .14)));

  // The star: a hub on the pull rod in the middle, a rod to each strut, and a small rocker there that turns the pull around the bend.
  const HUB = 200, P = [r - 36, 366], J = [-2, -20], T_ARM = [30, 0], start = [18 - P[0], HUB - P[1]], LONG = Math.hypot(start[0] - J[0], start[1] - J[1]), CRANK = [36, 104], V = [-36, 9.5], G = [11, -45], S = [62, 8];
  const hub = weld(group(cyl(mm(26), mm(26), mm(15), {}, 24), at(cyl(mm(11), mm(11), mm(27), {}, 6), 0, -mm(6), 0), rod([0, CRANK[1] + V[1] - HUB + 6, 0], [0, 0, 0], 6.5, 12), [-1, 1].map(s => at(box(mm(4), mm(34), mm(16), {}), s * mm(9), mm(CRANK[1] + V[1] - HUB - 8), 0))), shade(M.steel, -.06)); hub.position.y = mm(HUB - 7);
  const one = unit(3.6, {}, 8).geometry.rotateX(PI / 2).scale(1, 1, mm(LONG)), arms = many(one, all(() => [0, 0, 0]), M.steel), tee = weld(group([-1, 1].map(s => flat([[-9, 7], [30, 8], [38, 0], [30, -8], [9, -8], [6, -24], [-10, -24], [-11, -8]], 4, s * 6)), rod([-13, 0, 0], [13, 0, 0], 5, 10), rod([-9, ...J.slice().reverse()], [9, ...J.slice().reverse()], 3.4, 8), rod([-9, 0, 30], [9, 0, 30], 3.4, 8))), rockers = many(tee, all(() => [0, 0, 0]), shade(M.steel, -.14)), spider = group(hub, arms, rockers);
  const cage = weld(group(each(rod([0, P[1], P[0] + 30], [0, H - 72, r + 60], 3.4), rod([0, H - 78, r + 61], [0, H + 1, r + 61], 5, 10), rod([0, H - 6, r + 61], [0, H - 2, r + 61], 9.5, 14), rod([0, H - 2, r + 61], [0, H + 10, r + 61], 6.6, 4))), M.nickel);

  // The pedal turns on an axle near its heel. Its lower arm pulls a rod, the rod pulls the crank, and the crank pulls the star down.
  const LOW = .645, HIGH = .12, ARM = [14, -42], sole = [[-150, -20], [-146, -31], [-126, -38], [-60, -37], [20, -29], [84, -32], [100, -30], [100, 30], [84, 32], [20, 29], [-60, 37], [-126, 38], [-146, 31], [-150, 20]], tread = extrude(sole.map(([z, x]) => [mm(x), mm(-z)]), mm(8), M.nickel); tread.geometry.rotateX(-PI / 2).translate(0, mm(26), 0);
  const ribs = weld(group(Array.from({ length: 9 }, (_, i) => at(box(mm(i > 5 ? 52 : 62), mm(3), mm(11), {}), 0, mm(29.5), mm(-130 + 26 * i))), at(turn(box(mm(60), mm(24), mm(6), {}), .5, 0, 0), 0, mm(29), mm(97))), M.rubber), under2 = weld(group([-1, 1].map(s => flat([[-96, 22], [86, 22], [22, -8], [22, -50], [6, -50], [-12, -10]], 6, s * 13)), rod([-46, 0, 0], [46, 0, 0], 8, 16), rod([-20, ARM[1], ARM[0]], [20, ARM[1], ARM[0]], 4, 8), rod([36, 16, -84], [52, 16, -84], 4.5, 10)), shade(iron, .22)), pedal = group(tread, ribs, under2); pedal.position.set(0, mm(PIVOT[1]), mm(PIVOT[0]));
  const crank = weld(group(flat([[-44, 9], [-38, 18], [-8, 13], [6, 14], [56, 17], [70, 8], [58, -2], [26, -10], [20, -44], [12, -53], [3, -46], [-2, -13], [-30, 2]], 14), rod([-30, 0, 0], [30, 0, 0], 7, 14), ...[V, G, S].map(([z, y]) => rod([-13, y, z], [13, y, z], 4.4, 10))), shade(M.steel, -.2)); crank.position.set(0, mm(CRANK[1]), mm(CRANK[0]));
  const pull = unit(5.5, M.steel, 12), linkage = group(crank, pull);

  // The spring sits in a case that hangs on the crank. A bolt from the knob holds its lower end, so the spring always pulls the crank toward high notes.
  const knob = weld(group(cyl(mm(17), mm(24), mm(9), {}, 24), at(cyl(mm(25), mm(21), mm(13), {}, 24), 0, mm(9), 0), around(6, a => at(cyl(mm(8), mm(7), mm(13), {}, 12), ...polar(mm(22), a, mm(9))))), M.nickel), shaft = group(weld(group(rod([0, 0, 0], [0, 100, 0], 5, 10), rod([0, 0, 0], [0, 8, 0], 17, 20)), shade(M.steel, -.1)), at(knob, 0, mm(94), 0));
  const TURNS = 6, coil = group(full && pipe(Array.from({ length: TURNS * 16 + 1 }, (_, i) => [Math.cos(i * PI / 8) * mm(14), i / TURNS / 16, Math.sin(i * PI / 8) * mm(14)]), mm(2.6), M.steel, { sides: 6 }));
  const sleeve = group(full && revolve([[4, 4], [23, 4], [23, 96], [7, 96], [7, 91], [19.5, 91], [19.5, 9], [4, 9]].map(p => p.map(mm)), { open: PI, start: PI / 2, crease: .8 }, shade(iron, .2), 40), full && weld(group([-1, 1].map(s => at(box(mm(4), mm(22), mm(14), {}), s * mm(9), -mm(12), 0))), shade(iron, .2))), spring = group(shaft, coil, sleeve);

  // The gauge hangs in front of the bowl, above the pedal. A thin rod from the pedal turns its pointer.
  const GAUGE = [r + 58, H - 206], TILT = -.36, SHORT = 34, plate = [...arc([0, 0, 0], mm(100), PI * .2, PI * .8, 18), ...arc([0, 0, 0], mm(78), PI * .8, PI * .2, 18)].map(p => [p[0], p[1]]), hand = weld(group(rod([0, 0, 0], [0, 92, 0], 2.6, 6), rod([0, 0, -8], [0, 0, 6], 8, 14), rod([0, 0, 0], [SHORT, 0, 0], 4, 6)), M.brass), face = group(extrude(plate, mm(4), iron), weld(group(Array.from({ length: 8 }, (_, i) => turn(at(box(mm(12), mm(15), mm(4), {}), 0, mm(81.5), mm(3)), 0, 0, mix(1, -1, i / 7) * .84))), M.white), weld(group(rod([0, 0, -8], [-56, 66, -5], 4.5), rod([0, 0, -8], [56, 66, -5], 4.5), rod([-52, 74, 0], [-52, 88, -34], 5), rod([52, 74, 0], [52, 88, -34], 5)), iron), at(hand, 0, 0, mm(8))); face.position.set(0, mm(GAUGE[1]), mm(GAUGE[0])); face.rotation.x = TILT;
  const link = unit(2.6, M.steel), gauge = group(face, link);

  // Everything follows the pedal: each rod keeps its length, and each arm turns as far as its rod asks.
  const rot = ([z, y], a) => [z * Math.cos(a) - y * Math.sin(a), z * Math.sin(a) + y * Math.cos(a)], toe = (v, a) => rot(v, -a), end = a => { const [z, y] = toe(ARM, a); return [PIVOT[0] + z - CRANK[0], PIVOT[1] + y - CRANK[1]]; }, e0 = end(LOW), LINK = Math.hypot(e0[0] - G[0], e0[1] - G[1]), yLow = PIVOT[1] + toe([-84, 16], LOW)[1], yHigh = PIVOT[1] + toe([-84, 16], HIGH)[1];
  const set = (q, h = 0) => {
    const a = mix(LOW, HIGH, q), e = end(a), c = follow(G, e, LINK), down = V[1] - rot(V, c)[1], turnBy = follow(J, [start[0], start[1] - down], LONG), u = -rot(T_ARM, turnBy)[1];
    pedal.rotation.x = a; crank.rotation.x = -c; const g = rot(G, c); span(pull, 0, mm(CRANK[1] + g[1]), mm(CRANK[0] + g[0]), 0, mm(CRANK[1] + e[1]), mm(CRANK[0] + e[0]));
    hub.position.y = mm(HUB - 7 - down); const j = rot(J, turnBy), slope = Math.atan2(P[1] + j[1] - HUB + down, P[0] + j[0] - 18);
    for (let i = 0; i < struts; i++) { const b = first + i / struts * 2 * PI, sn = Math.sin(b), cs = Math.cos(b); O.position.set(sn * mm(18), mm(HUB - down), cs * mm(18)); O.rotation.set(-slope, b, 0); O.updateMatrix(); arms.setMatrixAt(i, O.matrix); O.position.set(sn * mm(P[0]), mm(P[1]), cs * mm(P[0])); O.rotation.set(-turnBy, b, 0); O.updateMatrix(); rockers.setMatrixAt(i, O.matrix); } arms.instanceMatrix.needsUpdate = rockers.instanceMatrix.needsUpdate = true;
    cage.position.y = -mm(u); hoop.position.y = mm(H - u); skin.move(mm(u), h); flesh.position.y = -mm(30 + u);
    const s = rot(S, c), z = CRANK[0] + s[0], y = CRANK[1] + s[1], dz = KNOB[0] - z, dy = KNOB[1] - y, far = Math.hypot(dz, dy); spring.position.set(0, mm(y), mm(z)); spring.rotation.x = Math.atan2(dz, dy); shaft.position.y = mm(far - 94); coil.position.y = mm(far - 86); coil.scale.y = mm(91 - (far - 86));
    const [pz, py] = toe([-84, 16], a), k = mix(.66, -.66, (yLow - PIVOT[1] - py) / (yLow - yHigh)), x = SHORT * Math.cos(k), v = SHORT * Math.sin(k); hand.rotation.z = k; span(link, mm(48), mm(PIVOT[1] + py), mm(PIVOT[0] + pz), mm(x), mm(GAUGE[1] + v * Math.cos(TILT)), mm(GAUGE[0] + v * Math.sin(TILT)) + mm(8));
  };
  set(0); return { R: mm(r), H: mm(H), set, headNode, hoop, bowl, frame, base, spider, cage, pedal, linkage, spring, gauge };
}
