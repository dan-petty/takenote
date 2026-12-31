// What the small models of the regional drums share: the hands of the player as points of the model, sticks, turned bodies, skins, logs with a slit, and the lacing from head to head. Units are meters.
import { T, at, ball, box, group, mesh, revolve, turn, weld } from '../../core/kit.js';
import { M } from '../../core/materials.js';
import { frames, pipe, skin, smooth } from './shapes.js';

export const PI = Math.PI, V = p => new T.Vector3(...p), polar = (r, a, y = 0) => [Math.sin(a) * r, y, Math.cos(a) * r];
/** A model with its hold. build(right hand, left hand, own): the hands of the hold as points of the model. own turns any point beside the player into one of the model. The outer group is for the scene, which sets its position. */
export const item = (build, hold) => { const own = p => p && V(p).sub(V(hold.at)).applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...(hold.turn || [0, 0, 0]))).invert()).toArray(); return { make: () => group(build(own(hold.hands?.[0]), own(hold.hands?.[1]), own)), hold }; };
/** Pieces of one material as one mesh. */
export const one = (m, ...parts) => weld(group(...parts), m);
/** What belongs to the player, such as a stick or a strap over the shoulder. smallOf() leaves it out when nobody plays. */
export const held = o => { o.userData.held = true; return o; };
/** n pieces around y: piece(angle, i). The angle 0 is the front. */
export const around = (n, piece, from = 0) => Array.from({ length: n }, (_, i) => piece(from + i / n * 2 * PI, i));
/** A turned body from [[radius, y], ...], from the foot to the top, closed at both ends. */
export const lathe = (side, m, seg = 24) => revolve([[0, side[0][1]], ...side, [0, side.at(-1)[1]]], {}, m, seg);
/** The same with an open foot: one looks into a dark hole that begins at the depth deep. */
export const open = (side, m, wall, deep, seg = 24) => { const [r, y] = side[0]; return group(revolve([...side, [0, side.at(-1)[1]], [0, y + deep], [r * .7, y + deep], [r - wall, y]], {}, m, seg), at(disc(r * .72, M.hollow, 14, true), 0, y + deep - .001, 0)); };
export const disc = (r, m, seg = 24, down = false) => mesh(new T.CircleGeometry(r, seg).rotateX(down ? PI / 2 : -PI / 2), m);
/** A round ring around y. bumps: that many knots, for a braid. */
export const hoop = (R, r, y, m, { seg = 24, sides = 5, bumps = 0 } = {}) => skin(Array.from({ length: seg }, (_, i) => { const a = i / seg * 2 * PI, q = bumps ? r * (i % 2 ? 1 : .72) : r; return Array.from({ length: sides }, (_, j) => { const b = j / sides * 2 * PI; return polar(R + Math.cos(b) * q, a, y + Math.sin(b) * q); }); }).flatMap((row, i, all) => (i === seg - 1 ? [row, all[0]] : [row])), m, { around: true });
/** A flat ring or a low wall: outer and inner radius, height. */
export const band = (R, r, h, y, m, seg = 24) => at(revolve([[r, 0], [R, 0], [R, h], [r, h]], {}, m, seg), 0, y, 0);
/** A rod that may get thinner from a to b. */
export const rod = (a, b, r, m, { to = r, sides = 6 } = {}) => { const A = V(a), d = V(b).sub(A), l = d.length(); return mesh(new T.CylinderGeometry(to, r, l, sides).translate(0, l / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())).translate(...a), m); };
/** A line along points. */
export const line = (pts, r, m, sides = 5, ends = true) => pipe(pts, r, m, { sides, ends });
/** What stood on y lies along x. Its top goes to the right hand of the player, which is -x. long: its length, r: its largest radius. */
export const lying = (o, long, r) => at(turn(o, 0, 0, PI / 2), long / 2, r, 0);

/** A drum stick from behind the hand to the tip. back: how far it goes behind the hand. */
export function stick(hand, tip, { r = .007, to = r, wood = M.maple, head = 0, felt = wood, back = .04, seg = 8, sides = 7 } = {}) {
  const end = V(hand).add(V(hand).sub(V(tip)).setLength(back)).toArray(), shaft = rod(end, tip, r, wood, { to, sides }); if (!head) return held(shaft);
  const top = at(ball(head, felt, seg), ...tip); return held(felt === wood ? one(wood, shaft, top) : group(shaft, top));
}
/** A flat strap along points of space. c: a point below it, so that it lies flat on what it goes around. */
const strap = (pts, w, c, m) => skin(frames(pts).map(({ p, t }) => { const side = t.clone().cross(p.clone().sub(V(c))).setLength(w / 2); return [1, -1].map(s => p.clone().addScaledVector(side, s).toArray()); }), m);
/** A strap over the shoulder: through points beside the player. */
export const sling = (own, pts, w, m, n = 24) => held(strap(smooth(pts.map(own), n), w, own([.02, 1.05, .03]), m));

/**
 * The lacing of a drum around y, as one mesh. n pairs of lines go up in zigzag from y0 to y1. on(y): how far from the axis they run.
 * slide: the height of the rings that pull the two lines of a pair together, so that each pair looks like a Y. straight: single lines without a zigzag.
 * at: more heights where a line may bend, such as those of the body, so that it does not go through it. w: the width of flat straps. cord: the radius of round cords, instead of w.
 */
export function lacing({ n, y0, y1, on, steps = 1, at: bends = [], slide, straight = false, w = .008, cord = 0, sides = 3, from = 0 }, m) {
  const half = PI / n, ys = Array.from({ length: steps + 1 }, (_, i) => y0 + (y1 - y0) * i / steps); for (const y of [...bends, slide]) if (y != null && ys.every(q => Math.abs(q - y) > .012)) ys.push(y);
  ys.sort((p, q) => (p - q) * (y1 - y0)); const start = slide ?? y0, near = slide == null ? 0 : .7 * (cord * 2 || w) / on(slide), open = y => near + (half - near) * Math.max(0, (y - start) / (y1 - start));
  const strand = (a, s) => { const pts = ys.map(y => polar(on(y), a + s * open(y), y)); return cord ? pipe(pts, cord, m, { sides, ends: false }) : skin(pts.map((p, i) => { const q = V(pts[Math.min(i + 1, pts.length - 1)]).sub(V(pts[Math.max(0, i - 1)])), side = q.cross(V([p[0], 0, p[2]])).setLength(w / 2 * Math.sign(y1 - y0)); return [1, -1].map(k => V(p).addScaledVector(side, k).toArray()); }), m); };
  return one(m, ...around(n, a => (straight ? strand(a, 0) : group(strand(a, 1), strand(a, -1))), from));
}
/** Small blocks around y, such as the sliders on the cords or the tacks of a skin. */
export const blocks = (n, [w, h, d], r, y, m, from = 0) => one(m, ...around(n, a => at(turn(box(w, h, d, m), 0, a, 0), ...polar(r, a, y - h / 2)), from));
/** Round tacks with a point to the outside. */
export const tacks = (n, size, r, y, m, from = 0) => one(m, ...around(n, a => at(turn(turn(mesh(new T.ConeGeometry(size, size * .6, 5, 1, true), m), PI / 2, 0, 0), 0, a, 0), ...polar(r, a, y)), from));
/** The skin of a head: a pale face, a rim of another tone, and a round patch of black paste. */
export const face = (r, y, { m = M.skin, rim, inner = .8, patch = 0, paste = M.black, off = [0, 0], down = false, seg = 24 } = {}) => { const s = down ? -1 : 1, layer = (q, i, c, [x, z] = [0, 0]) => at(disc(q, c, seg, down), x, y + s * i * .0007, z); return group(layer(r, 0, rim || m), rim && layer(r * inner, 1, m), patch && layer(patch, 2, paste, off)); };

/**
 * A log along x that is hollow through a slit on its top. wall(x, a): the point of its wall at the angle a from the top. xs: the places of its sections, with both ends of the slit.
 * slit: [from, to], half: half of the slit as an angle, lips: how thick the wood is at the edge to -z and to +z. worn: the material of the lips. Returns the wood, the lips and the dark inside.
 */
export function log(wall, xs, { slit: [from, to], half, lips: [near, far], worn }, m, seg = 16) {
  const rows = xs.map(x => Array.from({ length: seg + 1 }, (_, j) => wall(x, half + j / seg * 2 * (PI - half)))), plug = list => skin(list.map(x => [-half, 0, half].map(a => wall(x, a))), m, { flip: true }), inside = xs.filter(x => x >= from && x <= to), low = (x, s) => { const [a, b, c] = wall(x, s * half); return [a, b - (s < 0 ? near : far), c]; };
  const end = (x, flip) => { const ring = Array.from({ length: seg + 1 }, (_, j) => wall(x, j / seg * 2 * PI)), c = [0, 1, 2].map(k => ring.slice(1).reduce((s, p) => s + p[k], 0) / seg); return skin([ring, ring.map(() => c)], m, { flip }); };
  return group(one(m, skin(rows, m, { flip: true }), plug(xs.filter(x => x <= from)), plug(xs.filter(x => x >= to)), end(xs[0], false), end(xs.at(-1), true)),
    one(worn, ...[-1, 1].map(s => skin(inside.map(x => [wall(x, s * half), low(x, s)]), worn, { flip: s < 0 })), ...[from, to].map((x, i) => skin([[wall(x, -half), wall(x, half)], [low(x, -1), low(x, 1)]], worn, { flip: !i }))), skin(inside.map(x => [low(x, -1), low(x, 1)]), M.hollow));
}
