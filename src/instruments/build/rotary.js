// What the horn, the tuba and the model of one rotary valve share: tubes with bends, the valve in all its pieces, and the levers. Units are meters.
import { M, shade } from '../../core/materials.js';
import { arc, pipe, skin, smooth } from './shapes.js';

/** A path with round bends. pts: [x, y, z, radius of the bend here]. The straight pieces get points as well, at most `step` apart, so that a cone stays smooth. */
export function route(pts, step = 1, turn = 9) {
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, out = [pts[0].slice(0, 3)];
  const to = q => { const p = out.at(-1), l = Math.hypot(...add(q, p, -1)), n = Math.ceil(l / step); for (let i = 1; i <= n; i++) if (l > 1e-7) out.push(add(p, add(q, p, -1), i / n)); };
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], a = unit(add(pts[i - 1], p, -1)), b = unit(add(pts[i + 1], p, -1)), half = Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) / 2, r = p[3] || 0; if (!r || half > 1.569) { to(p.slice(0, 3)); continue; }
    const mid = unit(add(a, b)), c = add(p, mid, r / Math.sin(half)), from = add(p, a, r / Math.tan(half)), u = unit(add(from, c, -1)), v = a.map(x => -x), sweep = Math.PI - 2 * half, n = Math.max(2, Math.ceil(turn * sweep / (Math.PI / 2))); to(from); out.push(...arc(c, r, 0, sweep, n, u, v).slice(1));
  }
  to(pts.at(-1).slice(0, 3)); return out;
}
/** The way along a path at each of its points. */
export const milesOf = pts => pts.reduce((s, p, i) => { s.push(i ? s[i - 1] + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]) : 0); return s; }, []);
/** A tube along a path. r: a radius, or a function of the way along the path in meters. */
export function tubing(pts, r, hint, more) { if (typeof r !== 'function') return pipe(pts, r, hint, { sides: 14, ...more }); const s = milesOf(pts), n = pts.length - 1; return pipe(pts, t => r(s[Math.round(t * n)], s[n]), hint, { sides: 14, ...more }); }
/** An open ring round a tube, for its end. */
export const mouth = (a, b, r, wall, hint, sides = 20) => pipe([a, b], r, hint, { sides, wall });
/** The dark openings at both ends of a closed tube: one sees them when its part stands alone. */
export const openings = (k, pts, r, end = r, sides = 12) => [[pts[0], pts[1], r], [pts.at(-1), pts.at(-2), end]].map(([a, b, w]) => { const p = new k.T.Vector3(...a), way = p.clone().sub(new k.T.Vector3(...b)).normalize(), o = k.mesh(new k.T.CircleGeometry(w, sides), M.hollow); o.quaternion.setFromUnitVectors(new k.T.Vector3(0, 0, 1), way); o.position.copy(p).addScaledVector(way, 2e-4); return o; });
/** A strap of metal: a path [[x, y], ...] with a thickness in its plane (a number, or a function of the place from 0 to 1) and a width along z. */
export function strap(k, pts, deep, width, hint) {
  const s0 = milesOf(pts.map(([x, y]) => [x, y, 0])), at = i => (typeof deep === 'function' ? deep(s0[i] / s0.at(-1)) : deep), side = s => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * s * at(i) / 2, p[1] + (b[0] - a[0]) / l * s * at(i) / 2]; });
  return k.extrude([...side(1), ...side(-1).reverse()], width, hint);
}
/** The outline that a string would have round two circles on a line: at the origin with radius a, and at [d, 0] with radius b. */
export function drop(a, d, b, n = 12) { const t = Math.acos((a - b) / d); return [...arc([0, 0, 0], a, t, 2 * Math.PI - t, n * 2), ...arc([d, 0, 0], b, -t, t, n)].map(([x, y]) => [x, y]); }
/** Stretches a rod of length 1 on y between two points, for a string that moves. */
export function spanner(k) { const up = new k.T.Vector3(0, 1, 0), d = new k.T.Vector3(); return (m, ax, ay, az, bx, by, bz) => { d.set(bx - ax, by - ay, bz - az); const l = d.length(); m.position.set(ax, ay, az); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(up, d.multiplyScalar(1 / l)); }; }
/** How far a valve has turned, 0 to 1, for each of n valves. go(goals, t): t seconds after the note began. It starts where the valves were. */
export function movement(n, time = .09) { const now = Array(n).fill(0), from = Array(n).fill(0); return (goals, t) => { for (let i = 0; i < n; i++) { if (!goals) { now[i] = from[i] = 0; continue; } if (t <= 0) from[i] = now[i]; const x = Math.min(1, t / time), e = x * x * (3 - 2 * x); now[i] = from[i] + ((goals[i] ? 1 : 0) - from[i]) * e; } return now; }; }

/** Millimeters of a valve with a bore of 12 mm, read from the section drawing of a horn maker (engelbert-schmid-horns.com, repair guide). A valve with another bore has the same proportions. */
const V = { rotor: 9.65, casing: 10.9, high: 8.55, wall: 10.7, spindle: 3, bearing: 3.6, leg: 9.5, hub: 3.7 };
/**
 * One rotary valve. Its axis is y, the stop arm is on top. The main tube passes on the side of +x, the loop leaves on the side of -x.
 * At rest the passages of the rotor lie at +x and -x. After a quarter turn they lie at +z and -z, and each joins the main tube to one leg of the loop.
 * bore: in meters. tiers: the heights of the passages; a double horn has two. Returns the nodes of the pieces, each on the same origin, and the measures that a lever needs.
 */
export function valve(k, { bore = .012, tiers = [0], cap = 13.2, sides = 40, fine = 1, skin: shell = M.nickel } = {}) {
  const { group, cyl, revolve, weld, at, extrude, box } = k, s = bore / .012 / 1000, u = v => v * s, b = bore / 2, R = u(V.rotor), lo = tiers[0], hi = tiers.at(-1), ring = (pts, hint, seg = sides) => revolve(pts.map(([r, y]) => [Math.max(0, r), y]), { crease: .8 }, hint, seg);
  // The rotor. The passage is an arc of a large circle: through the middle of the two openings, and past the axis with a thin web between.
  const near = b + u(.25), q = R * Math.SQRT1_2, sag = q - near, A = (q * q + sag * sag) / (2 * sag), D = A + near, reach = dy => A + Math.sqrt(Math.max(0, b * b - dy * dy)), edge = dy => Math.acos((R * R + D * D - reach(dy) ** 2) / (2 * R * D)), open = dy => Math.acos((reach(dy) ** 2 + D * D - R * R) / (2 * reach(dy) * D));
  const rows = Array.from({ length: Math.round(12 * fine) + 1 }, (_, i) => -b * Math.cos(Math.PI * i / Math.round(12 * fine))), cols = Math.round(20 * fine), arcs = Math.round(10 * fine) + 1, dots = Math.round(10 * fine) + 8, on = (r, a, y) => [r * Math.cos(a), y, r * Math.sin(a)], web = tiers.flatMap(y0 => [0, Math.PI].flatMap(face => [
    skin(rows.map(dy => { const e = open(dy), r = reach(dy), side = face ? -1 : 1; return Array.from({ length: cols + 1 }, (_, j) => { const a = e * (2 * j / cols - 1); return [side * (D - r * Math.cos(a)), y0 + dy, side * r * Math.sin(a)]; }); }), {}),
    skin(rows.map(dy => { const e = edge(dy); return Array.from({ length: arcs + 1 }, (_, j) => on(R, face + e + (Math.PI - 2 * e) * j / arcs, y0 + dy)); }), {}),
  ]));
  const H = u(V.high), end = (y, d) => ring([[0, y + d * b], [R, y + d * b], [R, y + d * H], [u(8.6), y + d * H], [u(8.6), y + d * u(7)], [u(4.1), y + d * u(7)], [u(4.1), y + d * u(8)], [u(3.1), y + d * u(8)], [u(d > 0 ? 2.45 : 2.7), y + d * u(d > 0 ? 21.5 : 15.6)], [0, y + d * u(d > 0 ? 21.5 : 15.6)]], {});
  const rotor = weld(group(web, end(hi, 1), end(lo, -1), tiers.slice(1).map((y, i) => ring([[0, tiers[i] + b], [R, tiers[i] + b], [R, y - b], [0, y - b]], {}))), M.gold);
  // The casing with the fixed bearing on top, and what closes it below.
  const y0 = lo - u(V.wall), y1 = hi + u(V.wall), Ro = u(V.casing), Ri = R + u(.05), holes = tiers.flatMap(y => [1, 3, 5, 7].map(n => skin(Array.from({ length: 3 }, (_, i) => Array.from({ length: dots }, (_, j) => { const a = j / dots * 2 * Math.PI, r = b * .97 * Math.max(.02, i / 2); return on(Ri - u(.12), n * Math.PI / 4 + Math.atan2(r * Math.cos(a), Math.sqrt(Math.max(1e-12, R * R - (r * Math.cos(a)) ** 2))), y + r * Math.sin(a)); })), {}, { around: true, flip: true })));
  const casing = group(ring([[Ri, y0], [u(10.4), y0], [u(10.4), y0 + u(2.6)], [Ro, y0 + u(2.6)], [Ro, y1], [Ri, y1]], shell), ring([[u(V.spindle), y1 - u(1.9)], [Ri, y1 - u(1.9)], [Ri, y1 + u(.7)], [u(8.9), y1 + u(.7)], [u(8.9), y1 - u(.5)], [u(V.bearing + .6), y1 - u(.5)], [u(V.bearing), y1 + u(3.9)], [u(V.spindle), y1 + u(3.9)]], M.bronze), weld(group(holes), M.hollow));
  const plate = ring([[u(2.8), y0 + u(1.9)], [Ri, y0 + u(1.9)], [Ri, y0], [Ro, y0], [Ro, y0 - u(.9)], [u(V.bearing + .5), y0 - u(.9)], [u(V.bearing), y0 - u(4.6)], [u(2.8), y0 - u(4.6)]], M.bronze);
  const cr = u(cap), lid = group(ring([[u(10.45), y0 + u(2.4)], [cr, y0 + u(2.4)], [cr, y0 - u(4.6)], [cr - u(1.4), y0 - u(5.9)], [0, y0 - u(5.9)], [0, y0 - u(4.9)], [u(10.45), y0 - u(4.9)]], shade(shell, .08), sides + 8), ring([[0, y0 - u(5.7)], [u(4.4), y0 - u(5.7)], [u(3.8), y0 - u(7.4)], [0, y0 - u(7.4)]], shell, 24));
  // The stop arm: a hub for the string, and a wing whose pin runs between two bumpers. At rest it points to +x+z.
  const h0 = y1 + u(4.3), h1 = h0 + u(7.2), far = u(7.2), wing = extrude(drop(u(V.hub), far, u(2.3)), u(3.2), M.steel); wing.geometry.rotateX(Math.PI / 2).translate(0, h0 + u(1.6), 0).rotateY(-Math.PI / 4);
  const seat = a => [far * Math.cos(a), far * Math.sin(a)], pin = at(cyl(u(1.45), u(1.45), h0 - y1 + u(.4), shade(M.steel, -.1), 16), seat(Math.PI / 4)[0], y1 - u(.3), seat(Math.PI / 4)[1]), head = at(cyl(u(1.7), u(1.7), u(.9), M.brass, 16), seat(Math.PI / 4)[0], h0 + u(3.3), seat(Math.PI / 4)[1]);
  const arm = group(at(cyl(u(V.hub), u(V.hub), h1 - h0, M.steel, 28), 0, h0, 0), wing, pin, head), slot = at(box(u(7.4), u(.3), u(1), M.hollow), 0, h1 + u(1.2), 0), screw = group(at(cyl(u(4.2), u(4.2), u(1.3), shade(M.steel, .08), 28), 0, h1, 0), at(cyl(u(1.2), u(1.2), u(9), M.steel, 12), 0, h1 - u(9), 0), slot);
  const away = 2 * Math.asin((1.45 + 1.95) / 2 / 7.2), pads = group([Math.PI / 4 - away, Math.PI * 3 / 4 + away].map(a => at(cyl(u(1.95), u(1.95), u(3.4), M.cork, 18), seat(a)[0], y1 - u(.4), seat(a)[1])));
  return { rotor, casing, plate, cap: lid, arm, screw, pads, u, R: Ro, leg: u(V.leg), port: q, near, hub: u(V.hub), string: h0 + u(4.6), top: h1 + u(1.5), low: y0 - u(7.4), wingTop: h0 + u(3.4) };
}
/** The way of the air through a valve, in the frame of the valve and at height y: through the rotor from one opening to the next one. turned: after the quarter turn. */
export function through(v, y, from, to) { const m = (from + to) / 2, c = [Math.cos(m) * v.near, y, Math.sin(m) * v.near], e = a => [Math.cos(a) * v.port * Math.SQRT2, y, Math.sin(a) * v.port * Math.SQRT2]; return [e(from), c, e(to)]; }
/**
 * The lever of a valve and its string, in the frame of the valve. The lever turns on a rod that is parallel to z, at [x, y] in front of the valve. Its arm passes the hub, and pulls the string round it.
 * more: the pieces that the finger touches, on the same pivot. Returns the lever, the string, and pull(q), which moves both and the pieces `turning`, for q from 0 to 1.
 */
export function pullwork(k, v, rod, { more = [], turning = [], bend = 9, wide = 3.2, leg } = {}) {
  const { group, at, cyl } = k, { u } = v, S = v.string, h = S - rod[1], angle = v.hub * Math.PI / 2 * 1.08 / h, lift = rod[0] * angle, Z = -v.hub - u(2.4), y = h - lift / 2, tip = -rod[0] - u(16.5);
  const arm = strap(k, route([[0, 0, 0], [0, y, 0, u(bend)], [tip, y, 0]], 1).map(p => p.slice(0, 2)), u(3.2), u(wide), M.nickel), pivot = at(group(arm, more), rod[0], rod[1], Z), tie = [-rod[0] - u(13.5), -rod[0] + u(13.5)].map(x => [x, y]);
  const line = { ...M.gut, tone: .97 }, thin = u(.45), rs = v.hub + thin, zs = Z + u(1.5) + thin, wound = group(tubing(Array.from({ length: 33 }, (_, i) => { const a = -Math.PI / 2 - i / 32 * 2 * Math.PI; return [rs * Math.cos(a), S - u(1.1) + u(2.2) * i / 32, rs * Math.sin(a)]; }), thin, line, { sides: 6 })), span = [0, 1].map(() => cyl(thin, thin, 1, line, 6));
  const knots = at(group(tie.map(([x, yy]) => at(k.mesh(new k.T.TorusGeometry(u(2.4), thin, 6, 18).rotateY(Math.PI / 2), line), x, yy, 0)), at(k.ball(u(1.1), line, 10), tie[0][0] - u(.7), y - u(2.4), -u(.7)), at(cyl(u(1.7), u(1.7), u(1.1), M.brass, 14).rotateX(Math.PI / 2), tie[1][0] + u(.3), y, u(1.5))), rod[0], rod[1], Z), set = spanner(k), all = [...turning, wound], rest = all.map(o => o.rotation.y);
  const pull = q => {
    const a = -angle * q, c = Math.cos(a), s = Math.sin(a); pivot.rotation.z = knots.rotation.z = a; if (leg) leg.rotation.z = a; for (let i = 0; i < all.length; i++) all[i].rotation.y = rest[i] - Math.PI / 2 * q;
    for (let i = 0; i < 2; i++) { const ex = rod[0] + tie[i][0] * c - tie[i][1] * s, ey = rod[1] + tie[i][0] * s + tie[i][1] * c, side = S + (i ? 1 : -1) * u(1.1); if (i) set(span[1], 0, side, -rs, ex, ey, zs); else set(span[0], ex, ey, zs, 0, side, -rs); }
  };
  pull(0); return { lever: group(pivot), string: group(wound, span, knots), pull, z: Z, angle };
}
/**
 * The other way to move a valve: a rod with two ball joints. The lever turns on an axle that is parallel to z, at [x, y] in front of the valve. Its short arm ends at [x + foot[0], y + foot[1]] and pulls a crank on the hub of the valve.
 * more: the pieces that the finger touches, on the same pivot. Returns the lever, the rod, the crank, the place of the short arm along the axle, and pull(q) for q from 0 to 1.
 */
export function linkwork(k, v, axle, { more = [], turning = [], foot, crank: c = v.u(5.6) } = {}) {
  const { group, at, cyl, ball, extrude, turn } = k, { u } = v, y = v.top + u(1.6), z = -c * Math.SQRT1_2, [fx, fy] = foot, bx0 = axle[0] + fx, by0 = axle[1] + fy, long2 = (bx0 - z) ** 2 + (by0 - y) ** 2, plate = extrude(drop(u(V.hub), c, u(1.7)), u(1.7), M.steel); plate.geometry.rotateX(Math.PI / 2).translate(0, v.top - u(2.6), 0);
  const crank = group(turn(group(plate, at(cyl(u(1), u(1), y - v.top + u(3), M.steel, 12), c, v.top - u(3), 0), at(ball(u(1.9), M.steel, 12), c, y, 0)), 0, -5 * Math.PI / 4, 0)), tip = Math.hypot(fx, fy), arm = extrude(drop(u(1.9), tip, u(1.3)), u(1.5), M.nickel); arm.geometry.translate(0, 0, -u(.75)).rotateZ(Math.atan2(fy, fx));
  const pivot = at(group(arm, at(ball(u(1.9), M.steel, 12), fx, fy, 0), more), axle[0], axle[1], z), rod = cyl(u(1), u(1), 1, M.steel, 10), cups = [0, 1].map(() => at(cyl(u(1.5), u(1.5), u(7), M.nickel, 12), 0, 0, 0)), set = spanner(k), all = [...turning, crank], rest = all.map(o => o.rotation.y); let angle = 0;
  const pull = q => {
    const a = (1.25 + q / 2) * Math.PI, ax = c * Math.cos(a), az = c * Math.sin(a), want = long2 - (az - z) ** 2; let bx = 0, by = 0;
    for (let i = 0; i < 6; i++) { const cs = Math.cos(angle), sn = Math.sin(angle); bx = axle[0] + fx * cs + fy * sn; by = axle[1] - fx * sn + fy * cs; angle -= ((bx - ax) ** 2 + (by - y) ** 2 - want) / (2 * ((bx - ax) * (fy * cs - fx * sn) - (by - y) * (fx * cs + fy * sn))); }
    pivot.rotation.z = -angle; for (let i = 0; i < all.length; i++) all[i].rotation.y = rest[i] - Math.PI / 2 * q;
    set(rod, ax, y, az, bx, by, z); for (let i = 0; i < 2; i++) { cups[i].quaternion.copy(rod.quaternion); cups[i].position.copy(rod.position); } cups[1].position.set(bx, by, z).addScaledVector(axis.set(bx - ax, by - y, z - az).normalize(), -u(7));
  }, axis = new k.T.Vector3();
  pull(0); return { lever: group(pivot), rod: group(rod, cups), crank, pull, z, angle: () => angle };
}
/** From an opening of a valve into the tube beside it, in millimeters. x, y: the axis of the valve. sx and sy: the side. way: 'x' or 'y', where the tube goes. s: the size, 1 for a bore of 12 mm. */
export function knee(x, y, z, sx, sy, way, s = 1) { const P = 6.82 * s, L = 9.5 * s; return [[P, P], [P * 1.24, P * 1.24], ...(way === 'x' ? [[P * 1.75, L * .985], [18 * s, L]] : [[L * .985, P * 1.75], [L, 18 * s]])].map(([a, b]) => [x + sx * a, y + sy * b, z]); }
/** A band round a tube at a place along its path. s: meters from its start, or from its end if it is negative. */
export function band(k, pts, s, long, r, hint, sides = 20) { const m = milesOf(pts), L = m.at(-1), w = s < 0 ? L + s : s, i = Math.max(1, m.findIndex(v => v >= w)), f = (w - m[i - 1]) / (m[i] - m[i - 1] || 1), a = pts[i - 1], b = pts[i], c = a.map((v, j) => v + (b[j] - v) * f), l = Math.hypot(...b.map((v, j) => v - a[j])), t = b.map((v, j) => (v - a[j]) / l); return k.bar(c.map((v, j) => v - t[j] * long / 2), c.map((v, j) => v + t[j] * long / 2), r, hint, sides); }
/** The points of a path as plain numbers, smooth through the points that it gets. */
export const bent = (pts, n) => smooth(pts, n).map(p => p.toArray());
