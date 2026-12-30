// The solid electric guitar and the electric bass from one plan. They differ in their outline, their measures and their bridge.
// The instrument lies on its back. x: across, the bass side is at -x; y: up; z: along. The strings leave the bridge at z = 0, the head is at -z.
// All measures in this file are millimeters. real() turns the finished parts into meters.
import * as T from 'three';
import { M } from '../../core/materials.js';
import { hz, pretty, stop } from '../../core/music.js';
import { arc, skin } from './shapes.js';

/** Millimeters to meters, for each mesh, each copy and each place in an object. */
export function real(o) {
  const done = new Set(), m = new T.Matrix4();
  o.traverse(c => {
    c.position.multiplyScalar(.001); if (c.geometry && !done.has(c.geometry)) { done.add(c.geometry); c.geometry.scale(.001, .001, .001); }
    if (c.isInstancedMesh) for (let i = 0; i < c.count; i++) { c.getMatrixAt(i, m); for (const e of [12, 13, 14]) m.elements[e] *= .001; c.setMatrixAt(i, m); }
  }); return o;
}
/** A smooth line through points [x, z], as points at equal steps. */
export const flow = (pts, step = 6, closed = false) => { const c = new T.CatmullRomCurve3(pts.map(([x, z]) => new T.Vector3(x, 0, z)), closed, 'centripetal'), n = Math.max(2, Math.ceil(c.getLength() / step)), q = c.getSpacedPoints(n).map(v => [v.x, v.z]); return closed ? q.slice(0, -1) : q; };
/** A bar with round ends, seen from above, as a closed line. turn: radians about y. */
export const oval = (long, wide, [x, z] = [0, 0], turn = 0, n = 10) => { const r = wide / 2, a = long / 2 - r, c = Math.cos(turn), s = Math.sin(turn); return [...arc([a, 0, 0], r, -Math.PI / 2, Math.PI / 2, n), ...arc([-a, 0, 0], r, Math.PI / 2, Math.PI * 1.5, n)].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]); };
/** A box with round corners, seen from above, as a closed line. */
export const round = (x0, x1, z0, z1, r) => [[x1 - r, z0 + r, -Math.PI / 2], [x1 - r, z1 - r, 0], [x0 + r, z1 - r, Math.PI / 2], [x0 + r, z0 + r, Math.PI]].flatMap(([x, z, a]) => arc([x, z, 0], r, a, a + Math.PI / 2, 6).map(([u, v]) => [u, v]));
/** Half of a button like a clover leaf: along the stem, and across. */
const CLOVER = [[-3, 0], [-1, 3.2], [4, 6.5], [7, 11.5], [9.5, 16.2], [14, 18], [18.5, 16.8], [21, 13.4], [21.8, 10.4], [25.4, 9.4], [28.4, 6], [29.6, 0]];
const area = p => p.reduce((s, [x, z], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * z; }, 0);

export function tools(k) {
  const { mesh, extrude, tube } = k;
  return {
    /** A flat outline [[x, z], ...] as a body from height y up to y + h. */
    flat(pts, y, h, hint, holes) { const m = extrude(pts, h, hint, holes); m.geometry.rotateX(Math.PI / 2).translate(0, y + h / 2, 0); return m; },
    /** Only the upper or the lower face of it. */
    face(pts, y, up, hint, holes = []) { const s = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z))); s.holes = holes.map(h => new T.Path(h.map(([x, z]) => new T.Vector2(x, -z)))); const g = new T.ShapeGeometry(s); if (!up) { const i = g.index.array; for (let t = 0; t < i.length; t += 3) [i[t], i[t + 1]] = [i[t + 1], i[t]]; g.attributes.normal.array.forEach((v, j, a) => { a[j] = -v; }); } return mesh(g.rotateX(-Math.PI / 2).translate(0, y, 0), hint); },
    /** The wall of a hole with this outline, between two heights. Its face looks into the hole. */
    wall(pts, a, b, hint) { const q = area(pts) < 0 ? pts : [...pts].reverse(); return skin([q.map(([x, z]) => [x, Math.max(a, b), z]), q.map(([x, z]) => [x, Math.min(a, b), z])], hint, { around: true, flip: true }); },
    /** A coil spring between two points on z. */
    spring(x, y, z0, z1, R, r, turns, hint, per = 11) { const n = Math.round(turns * per); return tube(Array.from({ length: n + 1 }, (_, i) => { const a = i / per * 2 * Math.PI; return [x + R * Math.cos(a), y + R * Math.sin(a), z0 + (z1 - z0) * i / n]; }), r, hint, n, 5); },
  };
}

/** The body: a slab with round edges, a slope for the arm and one for the belly, a notch for the neck, and holes. */
function body(k, p) {
  const { group, weld } = k, { face, wall } = tools(k), { thick: H, pocket: P } = p, side = flow(p.outline, 5), notch = [[P.w, P.z1], [P.w, P.z0], [-P.w, P.z0], [-P.w, P.z2]], line = [...side, ...notch], sign = area(line) > 0 ? 1 : -1, N = line.length;
  const near = side.map((_, i) => Math.min(1, Math.min(i, side.length - 1 - i) * 5 / 14)), bump = (v, a, b) => (v <= a || v >= b ? 0 : .5 - .5 * Math.cos(2 * Math.PI * (v - a) / (b - a)));
  const normal = i => { const [a, b] = line[(i + N - 1) % N], [c, d] = line[(i + 1) % N], l = Math.hypot(c - a, d - b) || 1; return [-(d - b) / l * sign, (c - a) / l * sign]; };
  // How far each point moves in, and how far down: a quarter of a circle at the edge, a long flat curve where the arm lies and where the belly is.
  const ring = (i, slope, t) => { const s = near[i] || 0, [x, z] = line[i], w = x < 0 ? bump(z, slope[0], slope[1]) : 0, a = s * (p.edge + w * slope[2]), d = s * (p.edge + w * slope[3]), [u, v] = normal(i), q = t * Math.PI / 2; return [x + u * a * (1 - Math.cos(q)), d * (1 - Math.sin(q)), z + v * a * (1 - Math.cos(q))]; };
  const steps = [1, .82, .62, .4, .2, 0], low = steps.map(t => line.map((_, i) => { const [x, d, z] = ring(i, p.belly, t); return [x, d, z]; })), high = [...steps].reverse().map(t => line.map((_, i) => { const [x, d, z] = ring(i, p.arm, t); return [x, H - d, z]; })), xz = r => r.map(([x, , z]) => [x, z]);
  // A hole from above can end in a room that is cut from below. Then only the room opens the back.
  const room = h => p.holes.find(q => q.around === h.line), top = p.holes.filter(h => h.top), under = p.holes.filter(h => !h.top || (h.through && !room(h))), bed = H - P.deep, block = [[-P.w, P.z0 + .5], [-P.w, P.z3], [P.w, P.z3], [P.w, P.z0 + .5]];
  const skinned = weld(group(skin([...low, ...high], {}, { around: true, flip: sign < 0 }), face(xz(high.at(-1)), H, true, {}, top.map(h => h.line)), face(xz(low[0]), 0, false, {}, under.map(h => h.line)), skin([bed, 0].map(y => block.map(([x, z]) => [x, y, z])), {}, { around: true, flip: true }), face(block, .02, false, {})), p.finish);
  const inner = weld(group(face(block, bed, true, {}), p.holes.map(h => (h.top ? [wall(h.line, H, h.through ? room(h)?.deep ?? 0 : H - h.deep, {}), h.through ? null : face(h.line, H - h.deep, true, {}, h.inside ? [h.inside.line] : []), h.inside ? [wall(h.inside.line, H - h.deep, H - h.inside.deep, {}), face(h.inside.line, H - h.inside.deep, true, {})] : null] : [wall(h.line, h.deep, 0, {}), face(h.line, h.deep, false, {}, h.around ? [h.around] : [])])).flat(3)), p.wood);
  return group(skinned, inner);
}

/** p: the plan, see electric-guitar.js. Returns the parts for kit.assembly() and the way to play it. */
export function electrics(k, p) {
  const { group, at, turn, box, cyl, ball, bar, tube, revolve, many, weld, extrude } = k, kit = tools(k), { flat } = kit;
  const S = p.scale, n = p.tuning.length, base = p.plate, H = p.thick, yTop = base + H, across = i => i / (n - 1) - .5;
  const heel = -p.pocket.z0, yBoard = yTop + p.boardOver, R = p.radius, drop = x => R - Math.sqrt(R * R - x * x), half = z => (p.nut + (p.heel - p.nut) * (z + S) / (S - heel)) / 2, fret = f => -S * 2 ** (-f / 12);
  const yNut = yBoard + 1.7, ySaddle = yBoard + p.over, sNut = i => across(i) * p.spreadNut, sEnd = i => across(i) * p.spread, saddle = i => [sEnd(i), ySaddle - drop(sEnd(i)), p.setback[i]], nut = i => [sNut(i), yNut - drop(sNut(i)), -S];
  const screws = (list, y, r, hint = M.nickel) => many(revolve([[0, 0], [r, 0], [r * .92, r * .35], [r * .5, r * .6], [0, r * .66]], {}, {}, 12), list.map(([x, z]) => [x, y, z]), hint);

  // Body.
  const wood = body(k, p); wood.position.y = base;
  const button = ([x, z], a) => { const b = revolve([[0, -2], [4, -2], [4, 2], [3, 4], [3, 9], [6.5, 12], [6.5, 14], [0, 15]], {}, M.nickel, 18); b.geometry.rotateZ(-Math.PI / 2).rotateY(a).translate(x, base + H / 2, z); return b; };
  wood.add(at(group(p.buttons.map(([x, z, a]) => button([x, z], a))), 0, -base, 0));

  // Neck: a square heel, a round shaft, and the head with the tuners on one side. Behind the nut the round shaft turns into the flat head and follows its outline.
  const rim = side => z => { let i = 1; while (i < side.length - 1 && z < side[i][1]) i++; const [a, u] = side[i - 1], [b, v] = side[i]; return Math.abs(a + (b - a) * (z - u) / (v - u)); }, bass = rim(p.head), treble = rim([...p.head].reverse()), FLAT = -24;
  const board = p.board, yWood = yBoard - board, yFace = yBoard - p.headDrop, headY = yFace - p.headThick, smooth = t => t * t * (3 - 2 * t), clamp = t => Math.min(1, Math.max(0, t)), zs = [-heel, -heel - 20, p.pocket.z3, p.pocket.z3 - 6, p.pocket.z3 - 13, p.pocket.z3 - 21, p.pocket.z3 - 32, ...Array.from({ length: 9 }, (_, i) => p.pocket.z3 - 32 + (-S + 20 - p.pocket.z3 + 32) * (i + 1) / 9), -S + 6, ...[0, -3, -6, -9, -12, -16, -20, FLAT].map(z => z - S)];
  const shaft = skin(zs.map(z => {
    const w = half(Math.max(z, -S)), t = smooth(clamp((p.pocket.z3 - z) / 32)), past = clamp((-S - z) / 22), [wl, wr] = z < -S ? [bass(z + S), treble(z + S)] : [w, w], up = yWood - (yWood - yFace) * smooth(past), full = p.pocket.deep + p.boardOver, lean = p.neck[0] + (p.neck[1] - p.neck[0]) * clamp((z + S) / (S - heel)), low = yBoard - (full + (lean - full) * t), e = .12 + .78 * t * (1 - smooth(past)) - .09 * smooth(past);
    const bottom = low + (headY - low) * smooth(past); return [...Array.from({ length: 21 }, (_, j) => { const a = Math.PI * j / 20, c = Math.cos(a); return [(c < 0 ? -wl : wr) * Math.abs(c) ** e, up - (up - bottom) * (j % 20 ? Math.sin(a) ** e : 0), z]; }), [-wl * .5, up, z], [0, up, z], [wr * .5, up, z]];
  }), {}, { around: true, ends: true, flip: true });
  const headLine = [[-bass(FLAT), FLAT], ...flow(p.head, 4).filter(([, z]) => z < FLAT - .5), [treble(FLAT), FLAT]].map(([x, z]) => [x, z - S]), channel = flat([[-3, -heel - .6], [3, -heel - .6], [3, -S + 14], [-3, -S + 14]], yWood - .1, .45, M.hollow), neck = group(weld(group(shaft, flat(headLine, headY, p.headThick, {})), M.maple), channel);
  // Fingerboard: a slab with a round upper face, frets, dots and the nut.
  const boardEnd = -heel + 1, boardNode = group(skin([-S + 3, ...Array.from({ length: 6 }, (_, i) => -S + 3 + (boardEnd + S - 3) * (i + 1) / 6)].map(z => { const w = half(z); return [...Array.from({ length: 13 }, (_, j) => { const x = (j / 6 - 1) * w; return [x, yBoard - drop(x), z]; }), [w, yWood, z], [-w, yWood, z]]; }), p.boardWood, { around: true, ends: true }));
  const wire = z => { const w = half(z) - .4; return skin(Array.from({ length: 9 }, (_, j) => { const x = (j / 4 - 1) * w, y = yBoard - drop(x); return [[x, y - .2, z - 1.3], [x, y + .8, z - .8], [x, y + 1.15, z], [x, y + .8, z + .8], [x, y - .2, z + 1.3]]; }), {}, { flip: true }); };
  boardNode.add(weld(group(Array.from({ length: p.frets }, (_, i) => wire(fret(i + 1)))), M.nickel));
  const dot = (x, f) => { const z = (fret(f) + fret(f - 1)) / 2; return at(cyl(p.dot, p.dot, .5, {}, 18), x, yBoard - drop(Math.abs(x) + p.dot) + .15, z); };
  boardNode.add(weld(group([3, 5, 7, 9, 15, 17, 19, 21].filter(f => f <= p.frets).map(f => dot(0, f)), dot(-half(fret(12)) * .52, 12), dot(half(fret(12)) * .52, 12)), M.pearl));
  boardNode.add(skin([-S - 1.8, -S + 1.8].map(z => { const w = p.nut / 2; return [...Array.from({ length: 9 }, (_, j) => { const x = (j / 4 - 1) * w; return [x, yBoard - drop(x) + 1.6, z]; }), [w, yWood + .2, z], [-w, yWood + .2, z]]; }), M.bone, { around: true, ends: true }));
  // Truss rod: it lies in a curved channel, deepest in the middle of the neck.
  const rodZ = [-heel + 3, -S + 18], rod = group(bar([0, yWood - 7, rodZ[0]], [0, yWood - 7, rodZ[0] - 14], 4, M.brass, 16), tube(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [0, yWood - 7 - 4.5 * Math.sin(Math.PI * t), rodZ[0] - 12 + (rodZ[1] - rodZ[0] + 12) * t]; }), 2.4, M.steel, 40, 10), at(box(9, 9, 5, M.steel), 0, yWood - 11, rodZ[1]));

  // Tuning machines: a post on the face, a gear box or an open gear on the back, a button at the side. The stems stand square to the edge of the head.
  const posts = p.posts.map(([x, z]) => [x, yFace, z - S, p.lean]), t = p.tuner, gear = z => revolve([[t.post, 0], [t.gear, 0], [t.gear, 3], [t.post, 3]], {}, {}, 20);
  const machine = weld(group(
    revolve([[0, 0], [t.post * 1.9, 0], [t.post * 1.9, 1], [t.post * 1.25, 2.4], [t.post, 2.4], [t.post, t.high * .4], [t.post * .82, t.high * .62], [t.post, t.high * .84], [t.post, t.high], [0, t.high]], {}, {}, 18),
    t.open ? group(at(box(t.gear * 1.7, 1.6, t.gear * 4.4, {}), -t.gear * .15, -p.headThick - 1.7, 0), at(gear(), 0, -p.headThick - 6, 0), bar([-t.gear * .95, -p.headThick - 4.6, -t.gear * .85], [-t.gear * .95, -p.headThick - 4.6, t.gear * .85], 3, {}, 12), at(box(4, 7, 3, {}), -t.gear * .95, -p.headThick - 7.6, t.gear * .85), at(box(4, 7, 3, {}), -t.gear * .95, -p.headThick - 7.6, -t.gear * .85)) : at(k.slab(15, 9, 24, 4, {}), -1, -p.headThick - 9, 0),
    bar([t.open ? -t.gear * .95 : -8, -p.headThick - 4.6, 0], [-t.reach + 6, -p.headThick - 4.6, 0], t.stem, {}, 10),
    t.open ? flat(flow([...CLOVER, ...CLOVER.slice(1, -1).reverse().map(([u, v]) => [u, -v])].map(([u, v]) => [6 - t.reach - u, v]), 2, true), -p.headThick - 6, 2.8, {}) : (() => { const b = ball(1, {}, 16); b.geometry.scale(8, 4, 8.6).translate(-t.reach, -p.headThick - 4.6, 0); return b; })(),
  )), tuners = group(many(machine, posts, M.nickel)), tree = p.tree.map(([a, b, z, , round]) => { const x = (a + b) / 2; return group(at(cyl(2, 2, 7, M.nickel, 12), x, yFace, z - S), at(round ? revolve([[0, 0], [round, 0], [round, 1.6], [round * .5, 2.6], [0, 2.6]], {}, M.nickel, 28) : box(Math.abs(b - a) + 5, 1.4, 5, M.nickel), x, yFace + 6.6, z - S)); }); tuners.add(...tree);
  const neckPlate = (() => { const z = (p.pocket.z0 + p.pocket.z3) / 2, w = p.neckPlate[0] / 2, l = p.neckPlate[1] / 2, spots = [[-w + 6.5, z - l + 6.5], [w - 6.5, z - l + 6.5], [-w + 6.5, z + l - 6.5], [w - 6.5, z + l - 6.5]], heads = many(cyl(4.3, 3.6, 1.4, {}, 16), spots.map(([x, q]) => [x, base - 2.9, q]), M.nickel); return group(at(k.slab(p.neckPlate[0], 1.5, p.neckPlate[1], 6, M.nickel), 0, base - 1.5, z), heads, many(revolve([[0, 0], [2.1, 0], [2.1, 34], [0, 42]], {}, {}, 10), spots.map(([x, q]) => [x, base, q]), M.steel)); })();

  // Pickguard and what hangs on it.
  const guardLine = p.guard.flatMap(s => (s.length > 2 ? flow(s, 5) : s)).filter(([x, z], i, a) => !i || Math.hypot(x - a[i - 1][0], z - a[i - 1][1]) > .05), knobs = p.controls.filter(c => c.kind === 'pot'), slit = p.controls.find(c => c.kind === 'switch'), yGuard = yTop + .3, over = yGuard + p.guardThick;
  const guard = group(flat(guardLine, yGuard, p.guardThick, p.guardColor, p.guardHoles ?? p.pickups.map(q => oval(q.long + 1, q.wide + 1, q.at, q.turn))), screws(p.guardScrews, over, 3), p.extra?.(k, over) || null);
  const pickup = q => {
    const [x, z] = q.at, c = Math.cos(q.turn || 0), s = Math.sin(q.turn || 0), put = (u, v) => [x + u * c + v * s, z - u * s + v * c], out = q.box ? q.box(0) : oval(q.long, q.wide, q.at, q.turn), top = over + q.high, foot = q.box ? q.box(1.5) : oval(q.long + 14, q.wide + 3, q.at, q.turn);
    return group(flat(out, top - 16.5, 16.5, q.color), many(cyl(2.4, 2.4, 2, {}, 16), q.poles.map((u, i) => [...put(u, 0).toSpliced(1, 0, top - 1.3 + (q.lift?.[i] ?? .3))]), M.steel), flat(foot, top - 19, 2.4, M.black), weld(group(q.ears.map(u => { const [a, b] = put(u, 0); return group(q.box ? at(cyl(5, 5, 2, {}, 16), a, over, b) : null, at(cyl(3, 2.4, 1.6, {}, 12), a, over + (q.box ? 2 : 0), b), at(cyl(1.4, 1.4, 17, {}, 8), a, over - 17, b)); })), M.nickel));
  };
  const pickups = group(p.pickups.map(pickup));
  const pots = group(knobs.map(({ at: [x, z] }) => group(at(cyl(12, 12, 8.5, M.nickel, 28), x, yGuard - 11.5, z), at(cyl(12.6, 12.6, 1.2, M.boxwood, 28), x, yGuard - 3, z), at(cyl(3, 3, p.knob.high + 1, M.brass, 14), x, yGuard - 1.8, z), many(box(2.4, 1, 7, {}), [-6, 0, 6].map(d => [x + d, yGuard - 3, z - 14]), M.brass))));
  if (slit) { const [x, z] = slit.at, sw = group(at(box(46, 1.4, 11, M.nickel), 0, -1.6, 0), at(box(38, 22, 1.6, M.boxwood), 0, -23.5, -3.6), at(box(26, 15, 6, M.steel), 0, -17, 0), bar([-3, -8, 0], [-9, 12, 0], 1.4, M.nickel, 8)); pots.add(at(turn(sw, 0, slit.turn, 0), x, yGuard, z)); }
  const cap = p.knob, knob = revolve(cap.skirt ? [[0, 0], [12.6, 0], [12.9, 1], [11.6, 3], [9.4, 5], [8.6, 12.6], [7.6, 13.6], [0, 13.6]] : [[0, 0], [9.6, 0], [9.6, 14.6], [8.6, 15.8], [0, 15.8]], {}, {}, 28), ribs = Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 2 * Math.PI, r = cap.skirt ? 9 : 9.7; return at(turn(box(.9, cap.skirt ? 7 : 12, .9, {}), 0, -a, 0), r * Math.cos(a), cap.skirt ? 5 : 1.6, r * Math.sin(a)); });
  const knobNode = group(many(weld(group(knob, ribs)), knobs.map(({ at: [x, z] }) => [x, over + .6, z]), cap.color)); if (slit) { const tip = ball(1, M.white, 16), c = Math.cos(slit.turn), s = Math.sin(slit.turn); tip.geometry.scale(4, 8.5, 3).translate(slit.at[0] - 9 * c, yGuard + 14, slit.at[1] + 9 * s); knobNode.add(tip); }
  const wiring = group(p.wires(yTop).map(([pts, hint, r = .9]) => tube(pts, r, hint, pts.length * 7, 7)), p.wireExtra(k, yTop)), jack = p.jack(k, kit, yTop, over);

  // Bridge, strings and what plucks them.
  const rig = p.bridge(k, kit, { yTop, base, n, saddle, sEnd, H });
  const string = i => { const a = nut(i), b = saddle(i), r = p.gauge[i], [x, , z] = posts[i], y = yFace + t.high * (.62 - .03 * i), held = tree.length && p.tree.find(q => q[2] && i >= q[3]), hint = i < p.wound ? M.nickel : M.steel, bend = held ? [[a[0] + (x - a[0]) * (held[2] / (z + S)), yFace + 5.6, held[2] - S]] : [], way = [a, ...bend, [x + t.post, y, z]]; return group(bar(a, b, r, hint, 6), way.slice(1).map((q, j) => bar(way[j], q, r, hint, 6)), at(k.ring(t.post + r, r, hint, 18), x, y, z), rig.end(i, r, hint)); };
  const dotted = ball(p.finger, M.sound, 16), finger = group(dotted); finger.visible = false;
  const strings = group(p.tuning.map((_, i) => string(i)), finger), pluck = p.pluck(k, { saddle, nut, S, over });

  const parts = p.parts({ wood, neck, boardNode, rod, tuners, neckPlate, guard, pickups, pots, knobNode, wiring, jack, rig, strings, pluck }), mm = v => v / 1000;
  for (const q of parts) { real(q.node); if (q.explode) q.explode = (Array.isArray(q.explode[0]) ? q.explode : [q.explode]).map(e => e.map(mm)); }

  /** The string and the fret for a note: the highest string that can sound it. */
  const pick = note => { let i = 0; for (let j = 0; j < n; j++) if (note >= p.tuning[j]) i = j; return { i, by: note - p.tuning[i] }; };
  const on = (i, share) => { const a = nut(i), b = saddle(i); return a.map((v, c) => mm(v + (b[c] - v) * share)); };
  const high = p.tuning[n - 1] + p.frets;
  const play = {
    low: p.tuning[0], high, middle: p.middle, bends: true,
    act(note, t = 0) {
      const q = note == null ? null : pick(note); finger.visible = !!q?.by; pluck.move(q?.i ?? null, t);
      // The fingertip presses just behind the fret.
      if (q?.by) finger.position.set(...on(q.i, (stop(1, q.by) * .55 + stop(1, q.by - 1) * .45)).map((v, c) => v + (c === 1 ? mm(p.finger * .55) : 0)));
    },
    wave(note) { const { i, by } = pick(note); return [{ on: 'Strings', kind: 'string', k: 1, pts: [on(i, stop(1, by)), on(i, 1)], dir: [1, 0, 0], size: mm(p.swing) }]; },
    say(note) { const { i, by } = pick(note), letter = pretty(p.tuning[i]).replace(/-?\d/, ''), twice = p.tuning.filter(q => (q - p.tuning[i]) % 12 === 0).length > 1, s = `${twice ? (i ? 'High ' : 'Low ') : ''}${letter} string`, f = Math.round(hz(note)); return by ? `${s}, fret ${by}. The fret cuts the string from ${S} to ${Math.round(S * 2 ** (-by / 12))} mm. It swings ${f} times in a second, and so does the current in the coils.` : `${s}, open: all ${S} mm swing ${f} times in a second, and so does the current in the coils.`; },
  };
  return { parts, play, dims: [mm(p.width), mm(ySaddle + 4), mm(S + p.tail + p.headLong)] };
}
