// Bars that lie like piano keys on a frame, from one plan: xylophone, marimba and vibraphone. The glockenspiel takes its bars, screws and mallets from here too.
// x: across, low notes at -x. y: up from the floor. z: the player stands at +z. All measures and all helpers are in millimeters; pile() turns them into meters.
import { ball, bar, box, cyl, extrude, group, mesh, T } from '../../core/kit.js';
import { M, shade } from '../../core/materials.js';
import { hz, isBlack, mode, pipeLength } from '../../core/music.js';
import { pipe } from './shapes.js';

const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
export const mm = v => v / 1000, soft = t => { const x = clamp(t); return x * x * (3 - 2 * x); };
/** A uniform bar that lies free rests at these places of its length: 22.4 percent from each end. */
export const NODE = .224;

// ---- pieces
/** An object at a place, turned about the upright axis first. */
export const put = (o, x = 0, y = 0, z = 0, ry = 0) => { const g = new T.Group(); g.add(o); g.position.set(x, y, z); g.rotation.y = ry; return g; };
export const rod = (a, b, r, sides = 10) => bar(a, b, r, {}, sides);
/** An upright board from [x, z] to [x, z], between two heights. */
export const board = ([x0, z0], [x1, z1], y0, y1, w) => put(box(Math.hypot(x1 - x0, z1 - z0), y1 - y0, w), (x0 + x1) / 2, y0, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0));
/** A thick plate whose outline [[z, y], ...] is seen from the side, from x0 to x1. round: the radius of its corners. */
export function profile(pts, x0, x1, round = 0) {
  const n = pts.length, toward = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.min(round, l / 2) / l; return [mix(p[0], q[0], t), mix(p[1], q[1], t)]; };
  const all = !round ? pts : pts.flatMap((p, i) => { const a = toward(p, pts[(i + n - 1) % n]), b = toward(p, pts[(i + 1) % n]); return [0, .3, .7, 1].map(t => [0, 1].map(k => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * p[k] + t * t * b[k])); });
  const m = extrude(all, x1 - x0); m.geometry.rotateY(-PI / 2).translate((x0 + x1) / 2, 0, 0); return m;
}
/** Many pieces in one mesh, so that a model stays light. Each piece keeps its own number, and the drawing puts a line around it. from: the first point of each piece. */
export function pile(pieces, hint) {
  const pos = [], nor = [], ids = [], idx = [], from = [], v = new T.Vector3(), N = new T.Matrix3();
  pieces.flat(Infinity).filter(Boolean).forEach((o, id) => {
    from.push(ids.length); o.updateMatrixWorld(true);
    o.traverse(m => {
      if (!m.isMesh) return; const { position: p, normal: q } = m.geometry.attributes, ix = m.geometry.index, at = ids.length; N.getNormalMatrix(m.matrixWorld);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); pos.push(mm(v.x), mm(v.y), mm(v.z)); v.fromBufferAttribute(q, i).applyMatrix3(N).normalize(); nor.push(v.x, v.y, v.z); ids.push(id); }
      for (let i = 0; i < (ix ? ix.count : p.count); i++) idx.push(at + (ix ? ix.getX(i) : i));
    });
  });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('aId', new T.Float32BufferAttribute(ids, 1)); g.setIndex(idx);
  return Object.assign(mesh(g, { ...hint, idSpan: from.length }), { from });
}

// ---- where the bars lie
/**
 * The bars from low to high: { n, black, x, w, h, L, z, y }. w, h, L: width, thickness and length. z: the middle. y: the upper face. side: 1 for the row of the player.
 * long, wide, thick: for the lowest and the highest bar. The length changes evenly along the frame, so that the cords run straight. length(n) replaces this rule; the middle of each bar stays on its line.
 * lap: [share of the length, mm], how far the back row reaches over the front row. still: where the lowest and the highest bar rest while they swing, as shares of the length.
 */
export function layout({ low, high, long, wide, thick, gap, lap, top, lift = 0, length, still = [NODE, NODE] }) {
  const list = Array.from({ length: high - low + 1 }, (_, i) => ({ n: low + i, black: isBlack(low + i) })), front = list.filter(q => !q.black); let x = 0;
  front.forEach((q, i) => { q.w = mix(...wide, i / (front.length - 1)); q.x = x + q.w / 2; x += q.w + gap; }); const total = x - gap, first = front[0].x, last = front.at(-1).x - first;
  for (const q of front) q.x -= total / 2; const share = v => (v + total / 2 - first) / last;
  list.forEach((q, i) => { if (!q.black) return; const a = list[i - 1], b = list[i + 1]; q.x = (a.x + a.w / 2 + b.x - b.w / 2) / 2; q.w = mix(...wide, share(q.x)); });
  const L = v => mix(...long, share(v)), over = l => lap[0] * l + lap[1], edge = v => mix(still[0] * long[0], still[1] * long[1], share(v));
  for (const q of list) { q.side = q.black ? -1 : 1; q.L = length ? length(q.n) : L(q.x); q.d = length ? NODE * q.L : edge(q.x); q.h = mix(...thick, share(q.x)); q.y = top + (q.black ? lift : 0); q.z = q.side * (L(q.x) - over(L(q.x))) / 2; }
  /** z of a point of the bars at x: u from 0 at the inner end to 1 at the outer end. */
  const at = (side, u, v) => side * (L(v) * u - over(L(v)) / 2);
  /** z of the line of the still points at x, which is straight. end: 0 for the inner line, 1 for the outer one. */
  const hold = (side, end, v) => side * ((end ? L(v) - edge(v) : edge(v)) - over(L(v)) / 2);
  return { list, rows: [list.filter(q => !q.black), list.filter(q => q.black)], total, at, hold, share };
}

// ---- the bars
/** One bar from the side: an arch below its middle, cut to a share of the thickness. power: how square the arch is. hump: how much wood stays in the middle of the arch, as a share of its depth. */
function barShape({ L, w, h }, depth, { power = 1, wide = .27, hump = 0 } = {}) {
  const inner = depth ? [...(hump ? [0, .1, .2, .3, .4] : [0, .35]), .55, .7, .8, .88, .94, 1].map(v => v * wide) : [0, .13, .27], u = [...inner, (wide + .5) / 2, .5], all = [...u.slice(1).reverse().map(v => -v), ...u], pos = [], nor = [], idx = [];
  const rise = v => (hump && Math.abs(v) < .4 * wide ? 1 - hump * (.5 + .5 * Math.cos(PI * v / (.4 * wide))) : 1), under = v => -h * (1 - depth * rise(v) * Math.max(0, 1 - (Math.abs(v) / wide) ** power));
  all.forEach((v, i) => {
    const z = v * L, y = under(v), slope = (under(v + .004) - under(v - .004)) / (.008 * L), l = Math.hypot(1, slope), at = i * 8;
    for (const [x, b, n] of [[-w / 2, 0, [0, 1, 0]], [w / 2, 0, [0, 1, 0]], [-w / 2, y, [0, -1 / l, slope / l]], [w / 2, y, [0, -1 / l, slope / l]], [-w / 2, 0, [-1, 0, 0]], [-w / 2, y, [-1, 0, 0]], [w / 2, 0, [1, 0, 0]], [w / 2, y, [1, 0, 0]]]) { pos.push(x, b, z); nor.push(...n); }
    if (i) for (const [a, b] of [[0, 1], [3, 2], [5, 4], [6, 7]]) idx.push(at - 8 + a, at + a, at - 8 + b, at - 8 + b, at + a, at + b);
  });
  for (const s of [-1, 1]) { const at = pos.length / 3, v = s / 2; for (const [x, y] of [[-w / 2, 0], [w / 2, 0], [-w / 2, under(v)], [w / 2, under(v)]]) { pos.push(x, y, v * L); nor.push(0, 0, s); } idx.push(...(s > 0 ? [at, at + 2, at + 1, at + 1, at + 2, at + 3] : [at, at + 1, at + 2, at + 1, at + 3, at + 2])); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return mesh(g);
}
/**
 * One row of bars. depth(q): the share of the thickness that the arch takes away. hole: the radius of the hole for the cord.
 * swing(n, by): bends the bar of note n in its first way to swing, by so many mm at its ends. It does not move where the cord holds it, so the holes stay still. This bar has the color of sound.
 */
export function barRow(list, hint, { depth = () => 0, arch, hole = 0 } = {}) {
  const m = pile(list.map(q => put(barShape(q, depth(q), arch), q.x, q.y, q.z)), hint), P = m.geometry.attributes.position, rest = P.array.slice(), ends = [...m.from.slice(1), P.count], bend = new Float32Array(P.count); let now = -1;
  // The shape is that of a plain bar, with its still points moved to the holes.
  const place = (s, a) => (s < a ? s * NODE / a : NODE + (s - a) * (.5 - NODE) / (.5 - a));
  list.forEach((q, i) => { for (let v = m.from[i]; v < ends[i]; v++) { const s = (rest[3 * v + 2] * 1000 - q.z) / q.L; bend[v] = mode('bar', 1, place(Math.max(0, .5 - Math.abs(s)), q.d / q.L)); } });
  const set = (i, by) => { for (let v = m.from[i]; v < ends[i]; v++) P.array[3 * v + 1] = rest[3 * v + 1] + mm(by) * bend[v]; P.needsUpdate = true; };
  const holes = hole && pile(list.flatMap(q => [-1, 1].flatMap(e => [-1, 1].map(s => rod([q.x + s * (q.w / 2 - 2), q.y - q.h / 2, q.z + e * (q.L / 2 - q.d)], [q.x + s * (q.w / 2 + .4), q.y - q.h / 2, q.z + e * (q.L / 2 - q.d)], hole, 8)))), M.hollow);
  return { node: group(m, holes), swing(n, by) { const i = list.findIndex(q => q.n === n); if (now !== i) { if (now > -1) set(now, 0); m.userData.sound = i > -1 && list.map((_, j) => +(j === i)); } now = i; if (i > -1) set(i, by); } };
}
/** How deep the arch must be for the pitch. A plain bar sounds with 1.028 * thickness / length^2 * the speed of sound in it, the law of thin beams. The arch must take the rest away; factor: calculated for this shape of arch. */
const archFor = ({ speed, factor }) => q => clamp(factor * (1 - hz(q.n) / (1.028 * mm(q.h) / mm(q.L) ** 2 * speed)), 0, .85);

// ---- what holds them
/** The place of the posts of a row: between two neighbors, and at both sides of a wider gap. */
export const between = list => [list[0].x - list[0].w / 2 - 6, ...list.slice(1).flatMap((q, i) => { const p = list[i], a = p.x + p.w / 2, b = q.x - q.w / 2; return b - a < 24 ? [(a + b) / 2] : [a + 6, b - 6]; }), list.at(-1).x + list.at(-1).w / 2 + 6];
/** A post with a fork that carries the cord. */
const post = (x, z, y0, y1) => group(put(cyl(4.5, 4, y1 - y0 - 4, {}, 7), x, y0, z), ...[-1, 1].map(s => put(box(2.4, 11, 2), x, y1 - 5, z + s * 3.4)));
/** A spring that keeps a cord tight. */
const spring = (a, b, r) => { const n = 8 * 7; return group(pipe(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, c = i / 7 * 2 * PI; return [a[0] + r * Math.cos(c), a[1] + r * Math.sin(c), mix(a[2], b[2], t)]; }), 1.2, {}, { sides: 4 })); };

// ---- tubes
/** A quarter of the wave in air, in mm, and the tube that gives it. The air swings a little beyond the open end, by 0.6 of the radius, so the tube is shorter. */
export const quarter = n => pipeLength(hz(n), 'closed') * 1000;
const tubeOf = (n, r) => Math.max(8, quarter(n) - .6 * r);
/** A tube with an open top at y, down to y - long. */
const tube = (x, y, z, r, long, seg = 16) => {
  const g = f => { const m = mesh(f); m.position.set(x, y - long / 2, z); return m; }, inside = new T.CylinderGeometry(r - 1.6, r - 1.6, long, seg, 1, true); inside.index.array.reverse(); inside.attributes.normal.array.forEach((v, i, a) => { a[i] = -v; });
  return group(g(new T.CylinderGeometry(r, r, long, seg, 1, true)), g(inside), g(new T.RingGeometry(r - 1.6, r, seg).rotateX(-PI / 2).translate(0, long / 2, 0)));
};

// ---- the stand
const caster = (x, z, r, turned) => {
  const w = r * .5, out = v => put(v, x, 0, z, turned);
  return { rubber: out(group(rod([-w / 2, r, r * .45], [w / 2, r, r * .45], r, 24))), steel: [out(group(rod([-w / 2 - 1.5, r, r * .45], [w / 2 + 1.5, r, r * .45], r * .42, 12))), out(group(...[-1, 1].map(s => profile([[-r * .5, 2.18 * r], [r * .5, 2.18 * r], [r * .62, r * .9], [r * .3, r * .8]], s * (w / 2 + 3) - 1.5, s * (w / 2 + 3) + 1.5)), put(box(w + 9, 4, r), 0, 2.18 * r, 0), put(cyl(9, 9, 14, {}, 10), 0, 2.18 * r + 4, 0)))] };
};

// ---- mallets
/** A mallet that points to the player: the middle of its head is the zero point. head: { r, hint, yarn }. */
export function mallet({ stick, r, hint, yarn, wood = M.maple, thin = 3.6 }) {
  const g = group(pile([rod([0, 0, r * .6], [0, 0, stick - r], thin, 8)], wood), pile([put(ball(r, {}, 18), 0, 0, 0)], hint)); if (yarn) { g.children[1].geometry.scale(1, 1, .92); g.add(pile([-.42, 0, .42].map(v => { const o = mesh(new T.TorusGeometry(r * Math.cos(v) * 1.005, .8, 4, 24)); o.position.z = r * Math.sin(v) * .92; return o; }), shade(hint, -.22))); } return g;
}
/** Moves mallets: each rests at pose { x, y, z, yaw, pitch } and flies to the bar that it strikes. The head arrives after 0.04 s, jumps back and waits above the bar. */
export function strikes(list) {
  const poses = list.map(o => ({ ...o.pose })), place = (i, { x, y, z, yaw = 0, pitch = 0 }) => { const o = list[i].node; o.position.set(mm(x), mm(y), mm(z)); o.rotation.set(pitch, yaw, 0, 'YXZ'); }; poses.forEach((p, i) => place(i, p));
  const pose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }; return (i, q, t, r, { high = 80, yaw = 0, lean = .26 } = {}) => { poses.forEach((p, j) => j !== i && place(j, p)); if (i < 0) return; const up = t < HIT ? high * .7 * (1 - t / HIT) : high * soft((t - HIT) / .16); Object.assign(pose, { x: q.x, y: q.y + r + up, z: q.z + q.L * .06, yaw, pitch: -lean + up / 900 }); place(i, pose); };
}
const HIT = .04;
/** How far a struck bar bends at t: down in the middle first, then to and fro. fade: how fast it dies away. */
export const bendAt = (t, big, fade) => (t < HIT ? 0 : big * Math.sin((t - HIT) * 2 * PI * 5) * Math.exp(-(t - HIT) * fade));

// ---- the whole table
/**
 * plan: see layout(), and
 * arch { power, wide, speed, factor }, tube { r: [low, high], gap, hint, foot: the lowest place for a tube, show(share): the length that the back row shows }, room: [low, high] free space between the last bar and the end block,
 * rail { high, hint }, block { high, thick, hint }, base { high, wide, hint }, wheel, stand [half width low, high], braces, head: the mallet, hands: how many mallets, fade, words { bar, tube(q, info) }.
 */
export function table(plan) {
  const o = { hole: 3.2, cord: 2, lift: 0, ...plan }, lay = layout(o), { list, rows, total, at, hold } = lay, [front, back] = rows, deep = archFor(o.arch), hThick = Math.max(...o.thick);
  const X0 = -total / 2 - o.room[0], X1 = total / 2 + o.room[1], RAIL = o.top - hThick - 12, part = {}, line = (side, end) => [X0, X1].map(x => [x, hold(side, end, x)]);
  // The lowest bar is a part of its own: when the instrument is apart it turns on its side and shows its arch.
  const rowsOf = [front.slice(1), back, [front[0]]].map(l => barRow(l, o.bars, { depth: deep, arch: o.arch, hole: o.hole })), a = front[0], c = [a.x, a.y - a.h / 2, a.z].map(mm); part.bars = rowsOf.map(r => r.node);
  part.bars[2].position.set(...c.map(v => -v)); part.low = group(part.bars[2]); part.low.position.set(...c); const tip = t => { part.low.rotation.z = soft(t * 1.4) * PI / 2; };

  // The cord of a row is one loop through all its bars. A spring at the low end keeps it tight.
  const cordY = q => q.y - q.h / 2, loops = [front, back].map((l, i) => {
    const s = i ? -1 : 1, a = l[0], b = l.at(-1), x0 = a.x - a.w / 2 - 14, x1 = b.x + b.w / 2 + 12, ya = cordY(a), yb = cordY(b), P = (x, end, y) => [x, y, hold(s, end, x)], inn = P(x0, 0, ya), out = P(x0, 1, ya), m = mix(inn[2], out[2], .5), half = Math.min(28, Math.abs(out[2] - inn[2]) * .22) * s;
    return { cord: [rod(inn, P(x1, 0, yb), o.cord, 6), rod(P(x1, 0, yb), P(x1, 1, yb), o.cord, 6), rod(P(x1, 1, yb), out, o.cord, 6), rod(out, [x0, ya, m + half], o.cord, 6), rod(inn, [x0, ya, m - half], o.cord, 6)], spring: spring([x0, ya, m - half], [x0, ya, m + half], 4.5) };
  });
  part.cords = group(pile(loops.flatMap(l => l.cord), o.cordHint || M.black), pile(loops.map(l => l.spring), M.steel));
  part.posts = pile([front, back].flatMap((l, i) => between(l).flatMap(x => [0, 1].map(end => { const q = l.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)); return post(x, hold(i ? -1 : 1, end, x), RAIL + (i && end ? o.lift : 0), cordY(q) + 2); }))), M.plastic);

  // Four rails run from one end block to the other, below the still points of the bars.
  part.rails = pile([[1, 0, 0, .55], [1, 1, 0, 1], [-1, 0, 0, .55], [-1, 1, o.lift, 1]].map(([s, end, up, k]) => { const [a, b] = line(s, end); return board(a, b, RAIL + up - o.rail.high * k, RAIL + up, k < 1 ? 16 : 20); }), o.rail.hint);
  const out = x => at(1, 1, x) + 14, blockLow = RAIL - o.rail.high - 6, face = x => { const w = out(x), y = o.top - 5, z = -hold(1, 0, x); return [[-w, blockLow], [w, blockLow], [w, y], [z + 4, y], [z - 26, y + o.lift], [-w, y + o.lift]].filter((p, i, all) => o.lift || i < 3 || i === 5); }, ends = [[X0 - o.block.thick, X0], [X1, X1 + o.block.thick]], mid = ends.map(([a, b]) => (a + b) / 2);
  part.blocks = pile(ends.map(([a, b], i) => profile(face(i ? X1 : X0), a, b, 12)), o.block.hint);

  // The tubes. A tube that is too long for the room below is folded: down, around a bend, and up again on the inner side.
  const radius = x => mix(...o.tube.r, clamp(lay.share(x))), mouth = side => o.top - hThick - o.tube.gap + (side < 0 ? o.lift : 0), straight = side => mouth(side) - o.tube.foot;
  const tubes = new Map(list.map(q => {
    const r = radius(q.x), long = tubeOf(q.n, r), y = mouth(q.side), t = { q, r, long, y, fold: long > straight(q.side) + 20 };
    if (!t.fold) { t.show = q.black && o.tube.show ? Math.max(long, o.tube.show(lay.share(q.x))) : long; t.path = [[q.x, y - long, q.z], [q.x, y, q.z]]; return [q.n, t]; }
    const R = r + 7, bend = PI * R, down = Math.min(straight(q.side) - R - r, long - bend - 40), up = long - bend - down, yb = y - down; t.turn = Array.from({ length: 11 }, (_, i) => [q.x, yb - R * Math.sin(i / 10 * PI), q.z - q.side * R * (1 - Math.cos(i / 10 * PI))]);
    t.path = [[q.x, yb + up, q.z - q.side * 2 * R], ...[...t.turn].reverse(), [q.x, y, q.z]]; t.show = long; return [q.n, t];
  })), all = [...tubes.values()], plain = all.filter(t => !t.fold), bent = all.filter(t => t.fold);
  const pipes = { ...o.tube.hint, grain: [0, 1, 0] } /* all pipes of a row are one body, and its long axis is that of the row */, strips = [1, -1].map(s => [-1, 1].map(e => { const p = x => [x, at(s, .5, x) + e * (radius(x) + 1.2)]; return board(p(X0), p(X1), mouth(s) - 30, mouth(s) - 8, 1.8); }));
  part.tubes = [1, -1].map((s, i) => group(pile(plain.filter(t => t.q.side === s).map(t => tube(t.q.x, t.y, t.q.z, t.r, t.show)), pipes), pile(strips[i], shade(o.tube.hint, -.12))));
  // The end that turns up is the closed one. The tube goes a little beyond its stopper, and a strap joins the short ends.
  const straps = [1, -1].map(s => bent.filter(t => t.q.side === s)).filter(l => l.length).map(l => { const [a, b] = [l[0], l.at(-1)].map(({ q, r, path }) => [q.x, path[0][2] - q.side * (r + 1.2)]), y = l[0].turn[0][1] + 12; return board(a, b, y, y + 24, 1.8); });
  part.bent = bent.length ? group(pile(bent.map(t => { const [x, y, z] = t.path[0]; return pipe([...t.path.slice(1)].reverse().concat([[x, y + 14, z]]), t.r, {}, { sides: 14, wall: 1.6 }); }), pipes), pile(straps, shade(o.tube.hint, -.12))) : null;
  part.caps = bent.length ? group(pile(bent.map(({ r, path: [[x, y, z]] }) => put(cyl(r - 1.8, r - 1.8, 5, {}, 16), x, y, z)), shade(o.tube.hint, -.2)), pile(bent.map(({ path: [[x, y, z]] }) => put(cyl(6, 6, 5, {}, 6), x, y + 5, z)), M.steel)) : null;
  part.stops = [1, -1].map(s => pile(plain.filter(t => t.q.side === s).map(t => put(cyl(t.r - 1.8, t.r - 1.8, 5, {}, 16), t.q.x, t.y - t.long, t.q.z)), shade(o.tube.hint, -.2)));
  // Between the groups of two and three black keys the back row has no bar. Makers fill the line with tubes that have a lid.
  part.fake = o.tube.show ? pile(front.slice(1).flatMap((q, i) => { const p = front[i]; if (q.n - p.n > 1) return []; const x = (p.x + p.w / 2 + q.x - q.w / 2) / 2, r = radius(x), y = mouth(-1), long = Math.min(straight(-1), Math.max(o.tube.show(lay.share(x)), tubeOf(p.n, r))); return [put(cyl(r, r, long, {}, 16), x, y - long, at(-1, .5, x))]; }), pipes) : null;

  // The stand: at each end a beam on two wheels and two legs that slide, then one long bar that joins the ends.
  const R = o.wheel, beam = 2.18 * R + 16, B = o.base, floor = beam + B.high, legs = mid.map((x, i) => ({ x, half: o.stand[i], foot: Math.max(o.stand[i], 235), top: blockLow })), joint = mix(floor, blockLow, .66), cross = joint - 46, iron = [], casters = [];
  for (const { x, half, foot, top } of legs) {
    iron.push(...[-1, 1].flatMap(s => [rod([x, floor - 1, s * half], [x, joint, s * half], 14, 14), rod([x, joint - 4, s * half], [x, joint + 24, s * half], 18.5, 14), rod([x, joint + 24, s * half], [x, top + 1, s * half], 10.5, 12), rod([x, joint + 10, s * half], [x, joint + 10, s * (half + 34)], 4, 6), put(box(5, 24, 14), x, joint - 2, s * (half + 38))]), rod([x, cross, -half + 10], [x, cross, half - 10], 11, 12));
    for (const s of [-1, 1]) casters.push(caster(x, s * (foot - 26), R, s * .5 + (x > 0 ? .9 : 2.4)));
  }
  const long = floor - B.high * .35; iron.push(rod([mid[0] + 12, long, 0], [mid[1] - 12, long, 0], 13, 12));
  for (const s of o.braces) { const x = s < 0 ? mid[0] : mid[1], x2 = x - s * (cross - long) * 1.05; iron.push(rod([x, cross, 0], [x2, long + 10, 0], 7.5, 8), put(box(26, 40, 34), x2, long - 18, 0)); }
  if (o.upper) iron.push(rod([mid[0], cross, o.upper], [mid[1], cross, o.upper], 11, 12));
  part.stand = group(pile(iron, o.iron || M.iron), pile(legs.map(({ x, foot }) => profile([[-foot, beam], [foot, beam], [foot, floor], [-foot, floor]], x - B.wide / 2, x + B.wide / 2, 7)), B.hint));
  part.wheels = group(pile(casters.map(c => c.rubber), M.rubber), pile(casters.flatMap(c => c.steel), M.steel));

  // The mallets lie on the front bars.
  const { r, stick } = o.head, n = o.hands, hands = Array.from({ length: n }, (_, i) => { const x = mix(-.2, .2, n > 1 ? i / (n - 1) : .5) * total, turn = i < n / 2 ? 1 : -1; return { node: mallet(o.head), pose: { x: x - turn * stick * .3, y: o.top + r + .3, z: at(1, .42, x), yaw: turn * (1.12 + .16 * (i % 2)), pitch: Math.asin((r - 3.6) / stick) } }; }), strike = strikes(hands);
  part.mallets = group(...hands.map(h => h.node));

  const by = new Map(list.map(q => [q.n, q])), low = o.low, span = o.high - o.low + 1;
  const act = (note, t = 0) => {
    const q = note == null ? null : by.get(note); for (const l of rowsOf) l.swing(note, q ? bendAt(t, q.L * .022, o.fade) : 0);
    strike(q ? Math.min(n - 1, Math.floor((note - low) / span * n)) : -1, q, t, r); o.more?.(q, t);
  };
  const names = ['Front tubes', 'Back tubes', 'Folded tubes'], home = t => (t.fold ? names[2] : names[t.q.black ? 1 : 0]);
  const wave = note => { const t = tubes.get(note); return [{ on: home(t), one: true, kind: 'closed', k: 1, pts: t.path.map(p => p.map(mm)), dir: [1, 0, 0], size: mm(t.r * 1.2) }]; };
  return { part, tip, lay, mouth, radius, X1, long, RAIL, play: { low: o.low, high: o.high, middle: o.middle, act, wave, say: note => o.say(by.get(note), tubes.get(note)) }, dims: [mm(X1 - X0 + 2 * o.block.thick), mm(o.top + o.lift), mm(2 * out(X0))] };
}
