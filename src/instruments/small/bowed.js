// Small models of the bowed instruments, for the stage, the field and the range. Each stands upright on y = 0, shows its front to +z, and has its bow on the strings.
// They are built in millimeters, and toMeters() makes them small at the end. The measures are in data/instruments/bowed.json; what is not there is the usual size of the type.
import { T } from '../../core/kit.js';
import { M, shade } from '../../core/materials.js';
import { BODY } from '../build/player.js';
import { toMeters } from '../build/crank-and-harp.js';
import { arc, curve, pipe, quarter, skin, smooth } from '../build/shapes.js';

const line = (n, f) => Array.from({ length: n }, (_, i) => f(n > 1 ? i / (n - 1) : .5, i)), mix = (a, b, t) => a + (b - a) * t;
/** A smooth line through points of the plane, as n + 1 points. */
const soft = (pts, n = 12) => smooth(pts.map(([x, y]) => [x, y, 0]), n).map(p => [p.x, p.y]);

// The outlines: the right half from the lower end up, as runs of [half width, share of the length]. Two runs meet in a corner. a, b, c: half the width of the upper bout, the waist and the lower bout.
// The violins, the basses and the viols follow the curves of the full models in build/violins.js. As shares of the length: zU and zL are the widest places of the two bouts, zA and zB the upper and the lower corner.
const round = (w, h, power) => quarter(w, h, power, 7);
const top = (a, zU) => round(a, 1 - zU, 2.45).reverse().map(([x, y]) => [x, 1 - y]), sloped = (a, zU, ...by) => curve([a, zU], [by.map(([x, y]) => [a * x, y])], 9);
const violins = (zU, zA, zB, zL, shoulder) => (a, b, c) => [
  [...round(c, zL, 2.3), ...curve([c, zL], [[[c, zB - .09], [c * .83, zB - .034], [c * .9, zB]]], 7).slice(1)],
  curve([c * .888, zB + .007], [[[b * 1.2, zB + .028], [b, zB + .065], [b, mix(zA, zB, .54)]], [[b, zA - .054], [a * .73, zA - .014], [a * .933, zA - .007]]], 7),
  [...curve([a * .945, zA], [[[a * .845, mix(zU, zA, .66)], [a, mix(zU, zA, .45)], [a, zU]]], 6), ...shoulder(a, zU).slice(1)]];
const OUTLINES = {
  violin: violins(.79, .645, .41, .21, top),
  bass: violins(.72, .665, .445, .24, (a, zU) => sloped(a, zU, [.97, .9], [.17, .94], [.16, 1])),
  viol: (a, b, c) => [[...round(c, .3, 2.1), ...curve([c, .3], [[[c, .365], [c * .95, .41], [c * .875, .449]]], 5).slice(1)], curve([c * .863, .452], [[[b * 1.2, .472], [b, .525], [b, .575]], [[b, .629], [a * .8, .672], [a * .943, .681]]], 6), [[a * .955, .684], [a * .985, .71], ...sloped(a, .76, [.93, .89], [.42, .97], [.2, 1])]],
  guitar: (a, b, c) => [[...round(c, .25, 2.2), ...curve([c, .25], [[[c, .39], [b, .42], [b, .56]], [[b, .67], [a, .68], [a, .8]]], 8).slice(1), ...top(a, .8).slice(1)]],
  boat: (a, b, c) => [[...round(c, .16, 2.6), ...curve([c, .16], [[[c, .28], [b, .34], [b, .46]], [[b, .58], [a, .6], [a, .72]], [[a, .88], [a * .8, .97], [a * .5, 1]]], 7).slice(1)]],
  // The edge of a baryton has a corner only over the waist, and its lower end has two lobes.
  lobes: (a, b, c) => [curve([0, .035], [[[c * .08, -.01], [c * .55, -.012], [c * .8, .055]], [[c * .97, .1], [c, .17], [c, .23]], [[c, .38], [b, .41], [b, .55]], [[b, .6], [a * .8, .645], [a * 1.02, .655]]], 7), [[a * 1.01, .662], [a, .72], ...sloped(a, .74, [.98, .86], [.72, .93], [.44, 1])]],
  // The cloud of a viola d'amore: small bows sit side by side on the edge of a plain body.
  cloud(a, b, c) { const base = soft([[0, 0], [c * .5, .008], [c * .87, .065], [c, .2], [c * .93, .32], [mix(b, c, .55), .41], [b, .54], [a * .9, .66], [a, .78], [a * .8, .92], [a * .3, 1]], 36); return line(6, (_, j) => line(7, (t, i) => { const q = j * 6 + i, [x, y] = base[q], [p, r] = base[Math.max(0, q - 1)], [u, v] = base[Math.min(36, q + 1)], dx = u - p, dy = (v - r) * c * 3.3, l = Math.hypot(dx, dy), h = c * .09 * Math.sin(Math.PI * t) ** .8; return [x + h * dy / l, y - h * dx / l / c / 3.3]; })); },
};

/** The front of a body as a flat face, cut out along its runs. */
function face(k, runs, z, hint) { const s = runs.flat(), m = k.mesh(new T.ShapeGeometry(new T.Shape([...s, ...s.filter(([x]) => x > .01).reverse().map(([x, y]) => [-x, y])].map(p => new T.Vector2(...p)))), hint); m.geometry.translate(0, 0, z); return m; }
/** The sides along the runs. Short pieces close the corners between two runs and the upper end. */
const wall = (runs, a, b) => [1, -1].flatMap(s => [...runs, ...runs.map((r, i) => [r.at(-1), runs[i + 1]?.[0] ?? [0, r.at(-1)[1]]]).filter(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1]) > .1)].map(r => skin(r.map(([x, y]) => [[s * x, y, a(y)], [s * x, y, b(y)]]), {}, { flip: s < 0 })));
/** A box with sides and a back, and a front plate that stands over by `edge`. back(y): where the back is, because the back of a viol bends to the neck. */
function box(k, runs, back, z, { wood, belly = M.spruce, edge = 0, plate = 4 }) {
  const all = runs.flat(), w = Math.max(...all.map(p => p[0])), lo = Math.min(...all.map(p => p[1])), h = (Math.max(...all.map(p => p[1])) - lo) / 2, wide = runs.map(r => r.map(([x, y]) => [x * (1 + edge / w), lo + (y - lo) * (1 + edge / h)])), low = () => z - plate;
  return [k.weld(k.group(wall(runs, back, low), skin(all.map(([x, y]) => [[-x, y, back(y)], [x, y, back(y)]]), {})), wood), k.weld(k.group(wall(wide, low, () => z), face(k, wide, z, {})), belly)];
}
/** A body like half a pear or a boat. rows: [y, half width, depth] from the lower end up. */
const bowl = (k, rows, z, wood, belly = M.spruce) => [skin((rows = smooth(rows, 24).map(p => p.toArray())).map(([y, w, d]) => line(9, t => [-w * Math.cos(Math.PI * t), y, z - d * Math.sin(Math.PI * t)])), wood), face(k, [[[0, rows[0][0]], ...rows.map(([y, w]) => [w, y])]], z, belly)];
/** A straight piece with four flat sides between two cross-sections [y, z, width, depth, x]. */
function beam(k, a, b, hint) { const m = k.box(1, 1, 1, hint), p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const [y, z, w, d, x = 0] = p.getY(i) > .5 ? b : a; p.setXYZ(i, x + p.getX(i) * w, y, z + p.getZ(i) * d); } m.geometry.computeVertexNormals(); return m; }
/** A flat dark band on the front: a sound hole. */
const cut = (pts, width, z) => skin(pts.map(([x, y], i) => { const [a, b] = pts[Math.max(0, i - 1)], [c, d] = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(c - a, d - b), h = width(i / (pts.length - 1)) / 2; return [-1, 1].map(s => [x + s * h * (d - b) / l, y - s * h * (c - a) / l, z]); }), {}, { flip: true });
// The sound holes on the right, in shares of their height, with the width of the band. The left ones mirror them.
const eyes = t => (t < .1 || t > .9 ? .13 : .035 + .06 * Math.sin(Math.PI * t) ** 2);
const HOLES = {
  f: [eyes, soft([[-.17, .35], [-.13, .46], [-.03, .48], [.03, .34], [0, 0], [-.03, -.34], [.03, -.48], [.13, -.46], [.17, -.35]].map(([x, y]) => [x - y * .24, y]), 18)],
  c: [eyes, arc([0, 0, 0], .5, .9, 2 * Math.PI - .9, 12).map(([x, y]) => [x * .55 + .1, y])],
  flame: [t => .02 + .13 * Math.sin(Math.PI * t), soft([[.02, -.5], [-.08, -.28], [.08, -.08], [-.07, .12], [.07, .3], [-.02, .5]], 14)],
  commas: [t => .03 + .1 * t * t, ...[1, -1].map(s => soft([[.14, .5], [.1, .32], [.01, .19], [-.12, .2]].map(([x, y]) => [x, s * y]), 7))],
};
const holes = (k, kind, x, y, h, z) => { const [w, ...runs] = HOLES[kind]; return k.weld(k.group(runs.flatMap(pts => [1, -1].map(s => cut(pts.map(([a, b]) => [s * (x + a * h), y + b * h]), t => w(t) * h, z + .6)))), M.hollow); };

/** Pegs that stand out to the sides. where: [x, y, z] of the foot; a foot on the left points to the left. kind: 'thin' has no head, and 'machine' is the cogwheel and the broad key of a bass. */
function pegs(k, where, long, hint = M.ebony, kind) {
  const r = long * .17, g = [k.bar([-r, 0, 0], [long - r, 0, 0], r * (kind === 'thin' ? .55 : .42), {}, 4)];
  if (kind === 'machine') g.push(k.turn(k.cyl(r * 1.5, r * 1.5, r * .5, {}, 9), 0, 0, -Math.PI / 2), k.at(k.box(long * .42, long * .5, r * .5, {}), long * .8, -long * .25, 0)); else if (!kind) g.push(k.at(k.turn(k.cyl(r, r, r * .6, {}, 6), Math.PI / 2, 0, 0), long - r, 0, -r * .3));
  return k.many(k.weld(k.group(g)), where.map(([x, y, z]) => [x, y, z, x < 0 ? Math.PI : 0]), hint);
}
/** Pegs that stand up from a flat head. */
function studs(k, where, long, hint = M.ebony) { const r = long * .2; return k.many(k.weld(k.group(k.bar([0, 0, 0], [0, 0, long], r * .5, {}, 4), k.at(k.box(r * 2, r * .8, r * 2, {}), 0, -r * .4, long))), where, hint); }

// The heads. They begin at the nut and bend back. d: the plan of the instrument.
const BENT = -.22, deck = d => d.zn - d.w0 * .35;
function pegbox(k, d, long) { const z = deck(d), w = d.w0 * .92, t = d.w0 * .62; return [beam(k, [d.nut, z, w, t], [d.nut + long, z + BENT * long, w * .72, t * .9], d.wood), pegs(k, line(d.pegs ?? d.n, (q, i) => { const y = long * mix(.14, .9, q); return [(i % 2 ? 1 : -1) * w * .42, d.nut + y, z + BENT * y]; }), d.peg ?? d.head * .36, d.key, d.turner)]; }
const HEADS = {
  scroll(k, d) { const r = d.head * .19, long = d.head - r * 1.7, w = d.w0 * .8, drum = (q, v) => k.at(k.turn(k.cyl(q, q, v, {}, 14), 0, 0, Math.PI / 2), v / 2, d.nut + d.head - r, deck(d) + BENT * long + r * .15); return [...pegbox(k, d, long), k.weld(k.group(drum(r, w)), d.wood), k.weld(k.group(drum(r * .62, w * 1.4), drum(r * .3, w * 1.7)), shade(d.wood, -.08))]; },
  // A scroll that is cut through, so that one can look between its turns.
  open(k, d) { const r = d.head * .2, long = d.head - r * 1.7, w = d.w0 * .62, y = d.nut + d.head - r, z = deck(d) + BENT * long + r * .15, on = (o, v) => k.at(k.turn(o, 0, 0, Math.PI / 2), v / 2, y, z); return [...pegbox(k, d, long), k.weld(k.group(on(k.washer(r, r * .66, w, {}, 16), w)), d.wood), k.weld(k.group(on(k.cyl(r * .3, r * .3, w * 1.2, {}, 10), w * 1.2), k.at(k.box(w * .7, r * .9, r * .2, {}), 0, y - r * .95, z - r * .1)), shade(d.wood, -.08))]; },
  // The lion of a Hardanger fiddle: an arched neck with a mane, and a head that looks to the front with an open mouth.
  lion(k, d) {
    const long = d.head * .68, r = d.head * .1, y = d.nut + long, z = deck(d) + BENT * long, jaw = (w, l, t, up, tilt, hint) => k.at(k.turn(beam(k, [0, 0, w, t], [l, 0, w * .66, t * .6], hint), Math.PI / 2 - tilt, 0, 0), 0, y + up, z + r * .9), neck = smooth([[0, y - 8, z - 1], [0, y + r * 1.1, z - r * .5], [0, y + r * 2.2, z], [0, y + r * 2.3, z + r * 1.4]], 9);
    return [...pegbox(k, d, long), pipe(neck, t => r * (.8 + .55 * Math.sin(Math.PI * Math.min(1, t * 1.15))), d.wood, { sides: 9 }), k.many(k.ball(r * .42, {}, 6), [[-1, .5], [1, .5], [-1.15, 1.35], [1.15, 1.35], [-1, 2.2], [1, 2.2], [-.4, 3], [.4, 3]].map(([a, b]) => [a * r, y + b * r, z - r * .2]), M.gold), k.weld(k.group(jaw(r * 1.5, r * 1.9, r * 1.1, r * 2.65, .1, {}), jaw(r * 1.2, r * 1.5, r * .6, r * 1.45, -.35, {})), M.boxwood), jaw(r * .6, r * 1.9, r * .24, r * 1.95, -.12, M.felt)];
  },
  bust(k, d) { const r = d.head * .15, long = d.head - r * 2, y = d.nut + d.head - r * 1.15, z = deck(d) + BENT * long, oval = (w, h, t, hint) => { const o = k.ball(1, hint, 10); o.scale.set(w * r, h * r, t * r); return o; }; return [...pegbox(k, d, long + r * .4), k.at(oval(.8, 1.15, 1, M.boxwood), 0, y, z + r * .25), k.at(oval(.95, 1.05, .95, d.wood), 0, y + r * .1, z - r * .2)]; },
  // An arpeggione ends in a small dark shield with a star.
  shield(k, d) { const long = d.head * .66, h = d.head - long, star = line(12, (_, i) => { const a = i * Math.PI / 6, q = h * (i % 2 ? .12 : .3); return [q * Math.sin(a), h * .5 + q * Math.cos(a)]; }), crest = [[-.5, .94], [-.25, 1], [0, .93], [.25, 1], [.5, .94], [.5, .45], [.32, .08], [0, -.08], [-.32, .08], [-.5, .45]].map(([x, y]) => [x * h, y * h]), up = o => k.at(k.turn(o, BENT, 0, 0), 0, d.nut + long, deck(d) + BENT * long + d.w0 * .3), front = k.extrude(star, 1.5, M.ivory); front.geometry.translate(0, 0, 6); return [...pegbox(k, d, long), up(k.extrude(crest, 11, M.ebony)), up(front)]; },
  // The double pegbox of a baryton: open, with a wall in the middle, as wide as the neck, and with a carved player on its top. Its middle is the middle of the body and not that of the strings.
  double(k, d) {
    const x = -d.shift, long = d.head * .6, z = d.front - 1, y = d.nut + long, tilt = q => z + BENT * q, oval = (w, h, t, up, q = 0) => { const o = k.ball(1, {}, 8); o.scale.set(w, h, t); return k.at(o, x + q, y + up, tilt(long) - 18); };
    return [beam(k, [d.nut, z - 22, 138, 44, x], [y, tilt(long) - 20, 66, 40, x], d.wood), k.weld(k.group([-1, 1].map(s => beam(k, [d.nut + 14, tilt(14), 52, 2, x + s * 31], [y - 12, tilt(long - 12), 22, 2, x + s * 15], {}))), M.hollow), pegs(k, line(18, (q, i) => { const e = long * mix(.12, .9, q); return [x + (i % 2 ? 1 : -1) * mix(66, 34, e / long), d.nut + e, tilt(e) - 20]; }), d.peg, M.ebony, 'thin'),
      k.weld(k.group(beam(k, [y - 2, tilt(long) - 20, 72, 46, x], [y + 26, tilt(long) - 20, 46, 34, x], {}), oval(24, 38, 19, 55), oval(17, 20, 17, d.head - long - 20), oval(34, 11, 17, 32, 8), pipe(arc([x - 34, y + 66, tilt(long) - 12], 16, 2.6, 6.8, 5), 4.5, {}, { sides: 4 })), M.boxwood)];
  },
  leaf(k, d) { const h = d.head, w = d.leaf / 2, lean = -.12, z = d.zn - 9, o = soft([[0, 0], [w * .42, h * .06], [w * .95, h * .38], [w * .9, h * .62], [w * .42, h * .88], [0, h]], 14); return [k.at(k.turn(k.extrude([...o, ...o.slice(1, -1).reverse().map(([x, y]) => [-x, y])], 11, d.wood), lean, 0, 0), 0, d.nut - 2, z), studs(k, d.studs.map(([x, y]) => [x * w, d.nut + y * h, z + 5 + y * h * lean]), h * .2)]; },
  sickle(k, d) { const h = d.head, z = d.zn - d.w0 * .4, path = smooth([[0, -8, 0], [0, h * .35, -h * .05], [0, h * .75, -h * .28], [0, h * .93, -h * .62]], 8).map(p => [0, d.nut + p.y, z + p.z]); return [pipe(path, t => d.w0 * mix(.5, .3, t), d.wood, { sides: 6 }), k.at(k.ball(d.w0 * .42, d.wood, 8), ...path.at(-1)), pegs(k, [2, 4, 6].map((i, j) => [(j % 2 ? 1 : -1) * d.w0 * .38, path[i][1], path[i][2]]), h * .36, d.key)]; },
  plain: (k, d) => pegbox(k, d, d.head),
  flat: (k, d) => [beam(k, [d.nut, deck(d), d.w0, d.w0 * .6], [d.nut + d.head, deck(d) + BENT * d.head, d.w0 * 1.15, d.w0 * .5], d.wood)],
};

/** A bow that lies across the strings, with the frog on the side s. arch: how far the stick is from the hair in the middle: less than at the ends today, more on an old bow. */
function bow(k, d) {
  const { bow: L, side: s, arch = 11, thick: q = 1 } = d, X = t => s * L * (d.grip - t), old = arch > 20, wood = shade(M.varnish, -.14), Z = t => d.touch + q * (old ? mix(15, 3, t ** 3) + arch * Math.sin(Math.PI * t) : 19 - (19 - arch) * Math.sin(Math.PI * t)), piece = (a, b, w, z0, z1, hint) => k.at(k.box(Math.abs(X(b) - X(a)), w, z1 - z0, hint), (X(a) + X(b)) / 2, d.stroke - w / 2, (z0 + z1) / 2);
  return [pipe(line(9, t => [X(t), d.stroke, Z(t)]), t => q * mix(4.6, 3.2, t), wood, { sides: 5 }), piece(.05, .985, 9 * q, d.touch, d.touch + 1.6, M.hair), piece(.015, .015 + 46 * q / L, 12 * q, d.touch - 1, Z(.04), M.ebony), piece(1 - 9 / L, 1, 9 * q, d.touch - 1, Z(1) + 3 * q, old ? wood : M.ivory)];
}

/** The places on an instrument from its measures: y goes up, z = 0 is the middle of the body, and S(y) is the height of the strings. */
function plan(s) {
  const d = { lift: 0, shift: 0, n: 4, side: -1, wood: M.varnish, grip: .4, over: .18, headed: 'scroll', ...s }, front = d.deep / 2, top = d.lift + d.body, nut = top + d.neck, bridge = nut - d.string, zb = front + d.high, zn = front + d.high * (d.set ?? .12), S = y => mix(zb, zn, (y - bridge) / d.string), [w0, w1] = d.board, stroke = bridge + d.string * (d.bowAt ?? .1);
  return { ...d, front, top, nut, bridge, zb, zn, S, w0, w1, stroke, crown: (d.crown ?? .16) * w1, end: bridge + d.string * d.over, touch: S(stroke) + 1.5 };
}
/** Neck, fingerboard, bridge, tailpiece, strings, head and bow: what all of them have. */
function fittings(k, d) {
  const { n, front, top, nut, bridge, S, w0, w1, end, crown, high, free = 0 } = d, gap = high * .08 + 1, thin = Math.max(.8, d.string * .0024), t = w0 * .2, half = w1 * .42, g = [];
  if (!d.solid) { const over = S(top) - t * 1.4, under = d.deep * ((d.fold ?? 0) + .06) - front; g.push(beam(k, [top - 12, S(top) - t * 2.4 - w0 * .3, w0 * 1.12, w0 * .75], [nut + 1, S(nut) - t * 1.6 - w0 * .2, w0 * .96, w0 * .55], d.wood), beam(k, [top - 4, (over + under) / 2, w0 * 1.1, over - under], [top + w0 * 1.1, S(top) - t * 2.4 - w0 * .25, w0 * 1.05, w0 * .7], d.wood)); }
  if (!d.bare) g.push(beam(k, [end, S(end) - gap - t / 2, w1, t], [nut, S(nut) - 1 - t / 2, w0, t], d.face ?? M.ebony), k.at(k.box(w0, w0 * .12, t * 1.5, M.ivory), 0, nut, S(nut) - t * .6));
  if (d.frets) g.push(k.many(k.box(1, w0 * .055, t * 2.6, {}), line(d.frets, (_, i) => { const y = bridge + d.string * 2 ** (-(i + 1) / 12); return [0, y, S(y) - 1 - t * 1.05, 0, mix(w1, w0, (y - end) / (nut - end)) * 1.05, 1, 1]; }), d.fret ?? M.gut));
  const w = Math.max(half * 1.25, high * .48), foot = w * .5, up = high * .98, rim = line(5, q => { const x = mix(half, -half, q) * 1.1; return [x, up - crown * (x / half) ** 2]; }); // the bridge stands on two feet
  g.push(k.at(k.turn(k.extrude([[foot, 0], [w, 0], [w * .9, up * .28], ...rim, [-w * .9, up * .28], [-w, 0], [-foot, 0], [-foot * .7, up * .3], [foot * .7, up * .3]], Math.max(2.5, high * .1), M.maple), Math.PI / 2, 0, 0), 0, bridge, front));
  const tail = d.lift + (d.tail ?? d.body * .035), rear = mix(tail, bridge, .62), zt = front + high * .55; g.push(beam(k, [tail, front + high * .16 + 2, w1 * .45, high * .12 + 2], [rear, zt, w1 * 1.02, high * .12 + 2], d.face ?? M.ebony));
  // The first strings of a lira or a vielle run free beside the neck.
  const X = (i, w) => (n > 1 ? mix(-w, w, i / (n - 1)) : 0), crest = i => [X(i, half), bridge, d.zb - crown * X(i, 1) ** 2];
  g.push(k.weld(k.group(line(n, (_, i) => [[X(i, half) * .9, rear, zt + high * .06], crest(i), ...(i < free ? [[-w0 * .5 - (free - i) * 6, nut + d.head * .3, S(nut)]] : [[X(i, w0 * .38), nut, d.zn], [X(i, w0 * .25), nut + d.head * .4, d.zn + BENT * d.head * .4 - 1]])]).flatMap(p => p.slice(1).map((q, j) => k.bar(p[j], q, thin, {}, 3)))), d.gut ? M.gut : M.steel));
  return [...g, ...HEADS[d.headed](k, d), ...bow(k, d).map(m => Object.assign(m, { userData: { ...m.userData, bow: true } }))];
}
/** The edge of the front of a plan, as runs. */
const edges = d => { const [a, b, c] = d.wide; return (OUTLINES[d.shape] ?? OUTLINES.violin)(a / 2, b / 2, c / 2).map(r => r.map(([x, y]) => [x, d.lift + y * d.body])); };
/** An instrument from its plan, in the hands of its player. shell: a body that is no flat box. more: what only this one has. hold: a function of the plan. */
function fiddle(s, hold) {
  const d = plan(s);
  return { hold: hold(d), make(k) {
    const g = k.group(k.at(k.group(fittings(k, d)), d.shift)); if (d.shell) g.add(...d.shell(k, d)); else {
      const b = d.wide[1], runs = edges(d), fold = d.top - d.body * .24, [kind, high, out, up] = d.hole ?? ['f', .2, .72, .12], h = d.body * high;
      g.add(...box(k, runs, y => -d.front + (d.fold ? Math.max(0, (y - fold) / (d.top - fold)) * d.deep * d.fold : 0), d.front, d), holes(k, kind, b / 2 * out, d.bridge + h * up, h, d.front));
    }
    if (d.pin) g.add(k.cyl(5, 5, d.pin + 10, M.steel, 6)); if (d.chin) { const o = k.ball(1, M.black, 12); o.scale.set(d.body * .11, d.body * .085, 9); g.add(k.at(o, -d.body * .16, d.body * .1, d.front + 8)); }
    if (d.more) g.add(...d.more(k, d)); return toMeters(g);
  } };
}

/** The stool under a violone, which is too large for the knees and too low for a standing player. */
const stool = (k, d) => [k.at(k.box(420, 30, 300, M.walnut), 0, d.lift - 31, 0), k.many(k.box(36, d.lift - 31, 36, {}), [[-170, 0, -110], [170, 0, -110], [-170, 0, 110], [170, 0, 110]], M.walnut)];
/** The machine of an octobass: seven levers at the shoulder, rods beside the neck, clamps over the fingerboard, a row of pedals and the block under the body. */
const machine = (k, d) => {
  const y = 1870, seven = line(7, (_, i) => i);
  return [k.box(460, d.lift + 4, 320, M.walnut), k.weld(k.group(seven.map(i => k.bar([-230, y - 40, i * 44 - 150], [-600, y, i * 44 - 150], 9, {}, 5))), M.iron), k.weld(k.group([0, 1, 2].map(i => k.bar([-105, y + 60, i * 34 - 20], [-85, d.nut - 60, d.zn - 50 + i * 24], 6, {}, 4)), k.bar([-330, y - 30, -10], [-105, y + 62, 0], 8, {}, 4)), M.iron),
    k.weld(k.group(seven.map(i => { const at = d.bridge + d.string * 2 ** (-(i + 1) / 12); return k.at(k.box(190, 16, 14, {}), -16, at, d.S(at) + 4); })), M.steel), k.many(k.box(40, 34, 170, {}), seven.map(i => [-820 + i * 52, 0, 60]), M.walnut)];
};
/** What makes a baryton: a neck like a flat box, twice as wide as the fingerboard, with a pierced ivory panel over the wire strings on the right hand's side. On the body the wires end on a long slanting bridge that runs under the bowed strings. */
const wires = (k, d) => {
  const z = d.front - 1, a = d.top - 8, b = d.nut, dot = k.cyl(6, 6, 1, {}, 6); dot.geometry.rotateX(Math.PI / 2);
  return [beam(k, [d.top - 30, z - 34, 146, 66], [b, z - 24, 138, 48], d.wood), beam(k, [a, z + 2, 92, 4, -26], [b, z + 2, 88, 4, -24], M.ivory), k.weld(cut(line(25, t => [-26 + 24 * Math.sin(t * 5 * Math.PI), mix(a + 14, b - 14, t)]), t => 5 + 5 * Math.abs(Math.cos(t * 5 * Math.PI)), z + 4.6), M.hollow), k.many(dot, line(10, (t, i) => [-26 + (i % 2 ? 26 : -26), mix(a + 20, b - 20, t), z + 4.4]), M.hollow),
    beam(k, [34, d.front + 6, 15, 12, -64], [430, d.front + 6, 15, 12, 34], M.maple), k.weld(k.group(line(5, t => k.bar([mix(-60, 22, t), mix(54, 385, t), d.front + 13], [mix(-62, 8, t), a, d.front + 7], 1.3, {}, 3))), M.brass)];
};
/** The key box of a nyckelharpa: a long frame under the strings, small upright pegs that shorten them, and three rows of keys like stairs on the side that hangs down. */
const keyed = (k, d) => {
  const a = d.bridge + 118, b = d.nut - 6, f = d.front, frame = shade(d.wood, .12);
  return [beam(k, [d.top - 30, f - 34, 74, 68], [d.nut + 2, f + 4, 60, 40], d.wood), k.at(k.box(70, b - a, 20, M.walnut), 0, a, f + 9), k.weld(k.group([-1, 1].map(s => k.at(k.box(8, b - a, 46, {}), s * 37, a, f + 22)), [a, b - 9].map(y => k.at(k.box(70, 9, 42, {}), 0, y, f + 20))), frame), k.many(k.box(5, 4, 28, {}), line(24, (_, i) => [(i % 2 - .5) * 27, mix(a + 18, b - 26, (i >> 1) / 11), f + 33]), M.maple),
    ...[13, 12, 12].map((n, j) => k.many(k.box(62 - 18 * j, 12, 9, {}), line(n, t => [40 + (62 - 18 * j) / 2, mix(a + 8, b - 24, t) + (j % 2) * 5, f + 6 + 13 * j]), shade(M.maple, .08 * j)))];
};
/** How high the surface of the fingerboard is. */
const surface = (d, y) => mix(d.S(d.end) - d.high * .08 - 1, d.S(d.nut) - 1, (y - d.end) / (d.nut - d.end));
/** A thin dark line inlaid along the edge of the front. in: how far from the edge. */
const purfled = (k, d, inside, width, hint) => { const pts = edges(d).flat(), top = d.lift + d.body, w = Math.max(...d.wide) / 2, q = pts.map(([x, y]) => [x - inside * Math.min(1, x / w * 3), mix(y, d.lift + d.body / 2, inside * 2 / d.body)]).filter(([, y]) => y < top - inside); return k.weld(k.group([1, -1].map(s => { const m = cut(q.map(([x, y]) => [s * x, y]), () => width, d.front + .5); if (s < 0) m.geometry.index.array.reverse(); return m; })), hint); };
/** A tenor viol after the old English ones: two inlaid lines along the edge and a carved rose in the front. */
const english = (k, d) => { const y = d.end - d.body * .085, r = d.body * .042, star = line(16, (_, i) => { const a = i * Math.PI / 8, q = r * (i % 2 ? .42 : .92); return [q * .85 * Math.sin(a), q * Math.cos(a)]; }), disc = (q, z, hint) => { const o = k.turn(k.cyl(q, q, 1.2, hint, 18), Math.PI / 2, 0, 0); o.scale.set(.85, 1, 1); return k.at(o, 0, y, z); }; return [purfled(k, d, 9, 2.2, M.walnut), purfled(k, d, 15, 2.2, M.walnut), disc(r * 1.12, d.front, M.boxwood), disc(r, d.front + .6, M.hollow), k.at(k.extrude(star, 1.2, M.boxwood), 0, y, d.front + 1.6)]; };
/** The dark border on the light fingerboard and tailpiece of an old Italian violin. */
const bordered = (k, d) => { const thick = (d.high * .12 + 2) / 2, tail = d.lift + d.body * .035, frame = (a, za, wa, b, zb, wb) => { const p = [[-wa, a, za], [wa, a, za], [wb, b, zb], [-wb, b, zb]]; return p.map((q, i) => k.bar(q, p[(i + 1) % 4], .9, {}, 4)); }, a = d.end + 3, b = d.nut - 4; return [k.weld(k.group(frame(a, surface(d, a) + .4, d.w1 * .4, b, surface(d, b) + .4, d.w0 * .37), frame(tail + 4, d.front + d.high * .18 + 2.4 + thick, d.w1 * .16, mix(tail, d.bridge, .62) - 4, d.front + d.high * .53 + thick + .4, d.w1 * .38)), M.ebony)]; };
/** What makes a Hardanger fiddle: ink flowers on the front, roses and diamonds of pearl in the black fingerboard and tailpiece, and four wires under the bowed strings that ring along. */
const hardanger = (k, d) => {
  const vine = (at, s, up, h) => [soft([[0, 0], [.34, .1], [.52, .36], [.34, .62], [.4, .86], [.7, .98]], 11), soft([[.5, .3], [.86, .26], [.98, .48], [.8, .6], [.68, .46]], 7), soft([[.35, .64], [.06, .6], [-.04, .8], [.14, .9], [.22, .78]], 7), soft([[.3, .08], [.62, -.02], [.76, .1], [.62, .18]], 5)].map(r => cut(r.map(([x, y]) => [s * (at[0] + x * h), at[1] + up * y * h]), t => 1.6 + 2.4 * Math.sin(Math.PI * t), d.front + .6)),
    ink = [1, -1].flatMap(s => [...vine([24, d.lift + d.body * .055], s, 1, 58), ...vine([24, d.top - d.body * .05], s, -1, 44)]), flip = m => { const g = m.geometry; g.computeVertexNormals(); const n = g.attributes.normal; if (n.getZ(0) < 0) { g.index.array.reverse(); g.computeVertexNormals(); } return m; },
    flat = (pts, x, y, z) => k.at(k.mesh(new T.ShapeGeometry(new T.Shape(pts.map(p => new T.Vector2(...p))))), x, y, z), star = (r, y, z) => flat(line(16, (_, i) => { const a = i * Math.PI / 8, q = r * (i % 2 ? .45 : 1); return [q * Math.sin(a), q * Math.cos(a)]; }), 0, y, z), gem = (w, h, x, y, z) => flat([[-w, 0], [0, -h], [w, 0], [0, h]], x, y, z), on = y => surface(d, y) + 1.1, at = t => mix(d.end + 12, d.nut - 12, t), tail = d.lift + d.body * .035, rear = mix(tail, d.bridge, .62), high = y => mix(d.front + d.high * .22 + 3, d.front + d.high * .61 + 2, (y - tail) / (rear - tail)) + 1.4;
  return [k.weld(k.group(ink.map(flip)), M.ebony), purfled(k, d, 5, 2.4, M.ebony), k.weld(k.group([.06, .5, .94].map(t => star(mix(13, 9, t), at(t), on(at(t)))), [.2, .33, .66, .8].flatMap(t => [-1, 1].map(s => gem(3.4, 9, s * mix(d.w1, d.w0, t) * .24, at(t), on(at(t))))), star(11, rear - 22, high(rear - 22)), gem(4, 11, 0, rear - 48, high(rear - 48))), M.pearl),
    k.weld(k.group(line(4, t => { const x = mix(-8, 8, t); return [k.bar([x, rear - 4, d.front + d.high * .42], [x, d.bridge, d.front + d.high * .56], .7, {}, 3), k.bar([x, d.bridge, d.front + d.high * .56], [x * .8, d.end + 30, d.front + d.high * .42], .7, {}, 3)]; }).flat()), M.steel)];
};
/** What is left of an electric violin: a bar, an arm in the shape of the edge that the hand looks for, the tuners behind the bridge and a rest for the shoulder. */
const bones = (k, d) => [beam(k, [0, 0, 50, 30], [150, 0, 44, 32], d.wood), beam(k, [150, 0, 44, 32], [368, 0, 34, 28], d.wood), beam(k, [340, 4, 27, 20], [d.nut + 2, d.zn - 14, 23, 15], d.wood), pipe(smooth([[10, 350, 0], [48, 350, 0], [80, 322, 0], [84, 282, 0], [72, 236, 0], [56, 200, 0], [56, 168, 0], [74, 140, 0], [58, 128, 0], [14, 130, 0]], 26), 5.5, d.wood, { sides: 6 }), pegs(k, [[-22, 62, 0], [22, 62, 0], [-22, 92, 0], [22, 92, 0]], 24, M.steel), pipe(smooth([[-78, 48, -30], [-40, 60, -44], [30, 64, -44], [84, 50, -28]], 8), 7, M.black, { sides: 5 })];

/** The hurdy-gurdy: a wheel under the arch in place of a bow, a box with keys, and a crank at the lower end. Only the part of the wheel over the front is there. */
function hurdyGurdy(k) {
  const z = 38, axle = z - 40, arch = (r, h, n = 9) => line(n, t => [r * Math.cos(Math.PI * t), h * Math.sin(Math.PI * t)]), wood = M.varnish, knob = (w, h, t, y, at, hint) => { const o = k.ball(1, hint, 10); o.scale.set(w, h, t); return k.at(o, 0, y, at); };
  return toMeters(k.group(bowl(k, [[62, 60, 30], [68, 82, 52], [95, 99, 70], [140, 105, 77], [200, 99, 75], [270, 79, 64], [340, 51, 48], [402, 28, 36]], z, wood), holes(k, 'c', 58, 104, 44, z),
    k.at(k.turn(k.extrude(line(13, t => { const a = mix(.45, Math.PI - .45, t); return [80 * Math.cos(a), 80 * Math.sin(a)]; }), 14, M.maple), Math.PI / 2, 0, 0), 0, 154, axle), k.at(k.turn(k.extrude([...arch(97, 62), ...arch(90, 55).reverse()], 26, M.ebony), Math.PI / 2, 0, 0), 0, 181, z), beam(k, [64, z + 8, 26, 10], [136, z + 38, 50, 8], M.ebony),
    k.at(k.box(52, 206, 42, wood), 0, 196, z + 20), k.at(k.box(60, 210, 6, M.ebony), 0, 194, z + 44), k.many(k.box(34, 12, 9, {}), line(11, t => [42, mix(206, 384, t), z + 12]), M.ivory), k.many(k.box(22, 9, 9, {}), line(9, t => [36, mix(215, 376, t), z + 25]), M.ebony),
    k.weld(k.group([-1, 1].flatMap(s => [0, 1].map(i => k.bar([s * (56 + 14 * i), 78, z + 6], [s * (56 + 12 * i), 112, z + 22], 1.3, {}, 3))), [-1, 1].flatMap(s => [0, 1].map(i => k.bar([s * (56 + 12 * i), 112, z + 22], [s * (22 + 9 * i), 408, z + 14], 1.3, {}, 3)))), M.gut), k.weld(k.group([-9, 9].map(x => k.bar([x, 128, z + 40], [x, 200, z + 41], 1.6, {}, 3))), M.gut), k.many(k.box(38, 8, 20, {}), [[-62, 108, z + 10], [62, 108, z + 10]], M.maple), k.at(k.box(54, 6, 38, M.maple), 0, 138, z + 19),
    beam(k, [398, z - 14, 62, 50], [494, z - 26, 44, 40], wood), studs(k, line(6, (_, i) => [i % 2 ? 13 : -13, 414 + 13 * i, z + 4 - i * 2]), 34), knob(20, 27, 20, 517, z - 14, M.boxwood), knob(23, 27, 22, 522, z - 26, wood),
    pipe(smooth([[0, 66, axle], [0, 50, axle], [-16, 44, axle], [-34, 49, axle], [-52, 42, axle]], 12), 4.5, M.iron, { sides: 6 }), k.at(k.cyl(7, 12, 42, M.ivory, 10), -52, 0, axle)));
}

// The hands.
const V = p => new T.Vector3(...p), room = p => V(p.map(v => v / 1000));
/** The figure holds an instrument. up: where its head points, looks: where its front looks, both in the room. here: a point of the instrument in millimeters, which comes to `there` in the room. hands: points on the instrument. */
function held(how, { up, looks, here, there, hands, ...more }) {
  const y = V(up).normalize(), x = y.clone().cross(V(looks)).normalize(), turn = new T.Matrix4().makeBasis(x, y, x.clone().cross(y)), e = new T.Euler().setFromRotationMatrix(turn), at = V(there).sub(room(here).applyMatrix4(turn));
  return { how, turn: [e.x, e.y, e.z], at: at.toArray(), hands: hands.map(p => room(p).applyMatrix4(turn).add(at).toArray()), ...more };
}
const frog = d => [d.shift + d.side * d.bow * (d.grip - .04), d.stroke, d.touch + 14];
/** Between chin and left shoulder. The head points to the front left, and the side of the high strings hangs a little. */
const chin = how => d => { const s = Math.sin(.87), c = Math.cos(.87); return held(how, { up: [s, .06, c], looks: [-.26 * c, 1, .26 * s], here: [0, d.lift, d.front], there: [.045, BODY[how].chin[1] - .035, .07], hands: [frog(d), [6, d.nut - 30, d.zn - 45]], elbows: [[-1, -.7, .1], [.1, -1, .1]], turnHead: .5 }); };
/** Before the chest, lower than under the chin: so played the fiddlers of the Middle Ages. */
const breast = d => { const s = Math.sin(.8), c = Math.cos(.8); return held('stand', { up: [s, -.15, c], looks: [-.35 * c, 1, .35 * s], here: [0, 0, 0], there: [.07, BODY.stand.shoulderY - .01, .1], hands: [frog(d), [6, d.nut - d.neck / 2, d.zn - 45]], elbows: [[-1, -.7, .1], [.1, -1, .1]], turnHead: .35 }); };
/** Between the knees, with the neck beside the left ear. The knees are at the sides of the body. low: the height of the lower end over the floor. aside: how far the lower end is from the middle. lean: how far the head goes to the left. apart: from the side of the body to the middle of each knee. arm: where the left elbow points. */
const knees = (low = 0, { aside = .005, lean = .14, apart = .07, arm = [1, -.3, .1] } = {}) => d => held('sit', { knees: d.wide[2] / 2000 + apart, up: [lean, .89, -.45], looks: [0, .45, .89], here: [0, 0, -d.front], there: [aside - d.shift * .0004, low, .46 - d.deep * .00112 + (.5 - low) * .506], hands: [frog(d), [14 + d.shift * 1.5, d.nut - d.string * .1, d.zn - 22]], elbows: [[-1, -.2, .1], arm] });
/** On the lap, upright. */
const lap = d => held('sit', { up: [.13, .95, -.28], looks: [0, .28, .95], here: [0, 0, -d.front], there: [.03, .57, .31], hands: [frog(d), [10, d.nut - 25, d.zn - 30]], elbows: [[-1, -.4, .1], [1, -.6, .1]] });
/** The player stands beside a large instrument. up: a bass leans on him, one on a block stands straight. left: where his left hand is. */
const beside = (there, up, left) => d => held('stand', { up, looks: [-.35, -up[2], .92], here: [0, 0, -d.front], there, hands: [frog(d), left ?? [16, d.nut - d.string * .08, d.zn - 30]], elbows: [[-1, -.2, -.2], [1, -.1, -.1]] });
/** On a strap before the body, with the keys down. The bow goes up and down. */
const strap = d => held('stand', { up: [.92, .3, .24], looks: [-.1, .3, .95], here: [0, 300, -d.front], there: [.03, 1.12, .135], hands: [frog(d), [98, 470, d.front + 4]], elbows: [[-1, -.1, .1], [.7, -1, 0]] });

const small = { deep: 38, high: 36, board: [24, 42], head: 105, bow: 740, side: 1, chin: true, edge: 3 }, large = { deep: 126, high: 92, board: [32, 62], head: 205, bow: 720, edge: 4, thick: 1.15, bowAt: .16 };
const viol = { shape: 'viol', fold: .35, hole: ['c', .15, .62, .1], n: 6, frets: 7, gut: true, arch: 28, over: .36, headed: 'bust', wood: shade(M.varnish, .08) }, old = { gut: true, arch: 34, side: 1, crown: .06, over: .45 };
export default {
  violin: fiddle({ ...small, body: 355, wide: [168, 112, 208], neck: 130, string: 328 }, chin('sit')),
  'violino-piccolo': fiddle({ ...small, chin: false, body: 268, wide: [124, 83, 154], deep: 30, high: 31, neck: 118, string: 270, board: [24, 37], head: 90, bow: 620, gut: true, arch: 24, face: shade(M.maple, .06), wood: shade(M.varnish, .1), more: bordered }, chin('stand')),
  viola: fiddle({ ...small, body: 410, wide: [190, 130, 236], deep: 45, high: 40, neck: 146, string: 380, head: 110, board: [26, 47], wood: M.darkVarnish }, chin('sit')),
  cello: fiddle({ ...large, lift: 190, pin: 190, body: 755, wide: [343, 230, 440], neck: 280, string: 690 }, knees()),
  'double-bass': fiddle({ ...large, shape: 'bass', lift: 170, pin: 170, body: 1150, wide: [508, 333, 658], deep: 230, high: 165, neck: 430, string: 1050, board: [43, 90], head: 260, bow: 690, thick: 1.4, grip: .6, bowAt: .165, key: M.brass, turner: 'machine', peg: 80, edge: 6, plate: 7 }, beside([.42, 0, .28], [-.04, .98, -.2])),
  octobass: fiddle({ ...large, shape: 'bass', lift: 110, body: 2060, wide: [870, 610, 1110], deep: 343, high: 270, neck: 890, string: 2070, n: 3, board: [75, 150], head: 420, bow: 760, thick: 2, grip: .7, bowAt: .07, edge: 10, plate: 12, wood: M.darkVarnish, belly: shade(M.varnish, .1), more: machine }, beside([.9, 0, -.1], [0, 1, 0], [-590, 1870, 30])),
  'viola-da-gamba': fiddle({ ...viol, body: 680, wide: [300, 210, 350], deep: 140, high: 85, neck: 300, string: 675, n: 7, board: [50, 75], head: 225, bow: 720 }, knees(.24, { apart: .085 })),
  'treble-viol': fiddle({ ...viol, body: 335, wide: [160, 112, 200], deep: 75, high: 46, neck: 125, string: 320, board: [38, 54], head: 150, bow: 640 }, lap),
  'tenor-viol': fiddle({ ...viol, headed: 'open', body: 538, wide: [260, 184, 317], deep: 113, high: 68, neck: 245, string: 557, board: [44, 64], head: 205, bow: 690, wood: shade(M.varnish, -.06), more: english }, knees(.33, { aside: -.01, lean: .16, apart: .062, arm: [1, -.7, .1] })),
  violone: fiddle({ ...viol, headed: 'scroll', lift: 220, body: 975, wide: [440, 300, 560], deep: 220, high: 135, neck: 415, string: 980, board: [66, 100], head: 300, bow: 680, thick: 1.3, over: .3, bowAt: .26, grip: .66, more: stool }, beside([.44, 0, .17], [0, 1, 0])),
  'viola-d-amore': fiddle({ ...small, chin: false, shape: 'cloud', hole: ['flame', .2, .8, .15], lift: 11, body: 415, wide: [205, 145, 252], deep: 54, high: 42, neck: 148, string: 395, n: 7, pegs: 14, board: [42, 58], head: 211, headed: 'bust', gut: true, arch: 24, peg: 44, edge: 0, wood: shade(M.varnish, .15), more: (k, d) => [k.at(k.turn(k.cyl(17, 17, 3, M.gold, 16), Math.PI / 2, 0, 0), 0, d.end - 20, d.front)] }, chin('sit')),
  baryton: fiddle({ ...viol, shape: 'lobes', hole: ['commas', .22, .72, .08], body: 700, wide: [335, 255, 400], deep: 140, high: 74, neck: 315, string: 650, shift: 34, over: .27, solid: true, board: [46, 74], headed: 'double', peg: 38, head: 315, bow: 720, wood: M.pear, more: wires }, knees(.24)),
  rebec: fiddle({ ...old, body: 300, neck: 160, string: 335, n: 3, solid: true, deep: 56, high: 24, board: [28, 36], head: 110, headed: 'sickle', bow: 560, wood: M.pear, tail: 12, shell: (k, d) => [...bowl(k, [[0, 12, 8], [5, 25, 18], [18, 38, 32], [50, 50, 46], [110, 56, 54], [190, 50, 48], [280, 34, 34], [370, 21, 24], [460, 15, 20]], d.front, d.wood), holes(k, 'c', 20, d.bridge + 24, 40, d.front)] }, breast),
  vielle: fiddle({ ...old, shape: 'guitar', hole: ['c', .18, .58, .1], body: 370, wide: [186, 160, 207], deep: 45, high: 24, neck: 125, string: 298, n: 5, free: 1, board: [32, 40], head: 110, headed: 'leaf', leaf: 92, studs: [[-.5, .35], [.5, .35], [0, .5], [-.45, .68], [.45, .68]], bow: 600, wood: M.boxwood }, breast),
  'lira-da-braccio': fiddle({ ...old, hole: ['c', .16, .58, .1], body: 500, wide: [215, 150, 260], deep: 60, high: 32, neck: 160, string: 440, n: 7, free: 2, board: [54, 64], head: 150, headed: 'leaf', leaf: 118, studs: [[-.5, .35], [.5, .35], [-.5, .6], [.5, .6], [0, .3], [0, .53], [0, .76]], bow: 700, edge: 3, wood: shade(M.varnish, .12) }, breast),
  'hurdy-gurdy': { make: hurdyGurdy, hold: held('sit', { up: [1, .1, .04], looks: [0, .62, .78], here: [0, 230, 0], there: [.02, .655, .255], hands: [[-52, 16, -2], [66, 290, 70]], elbows: [[-1, -.5, -.3], [1, .35, .1]] }) },
  arpeggione: fiddle({ ...large, shape: 'guitar', hole: ['c', .16, .62, .1], body: 640, wide: [300, 215, 370], deep: 100, neck: 310, string: 670, n: 6, frets: 24, fret: M.brass, board: [44, 66], head: 200, headed: 'shield', gut: true, edge: 2, wood: M.darkVarnish }, knees(.24)),
  'violoncello-piccolo': fiddle({ ...large, body: 708, wide: [322, 215, 412], deep: 118, neck: 262, string: 650, n: 5, board: [38, 72], head: 215, gut: true, arch: 24, wood: shade(M.varnish, .1) }, knees(.2)),
  nyckelharpa: fiddle({ ...old, shape: 'boat', hole: ['f', .2, .78, .05], body: 480, wide: [158, 164, 200], deep: 95, high: 62, neck: 130, string: 400, set: .85, solid: true, bare: true, board: [58, 62], head: 260, headed: 'plain', pegs: 16, peg: 42, bow: 520, wood: shade(M.varnish, .12), more: keyed }, strap),
  'hardanger-fiddle': fiddle({ ...small, chin: false, body: 356, wide: [166, 102, 202], deep: 36, high: 33, neck: 110, string: 291, board: [27, 43], crown: .08, head: 162, headed: 'lion', pegs: 8, peg: 34, bow: 720, gut: true, arch: 24, belly: shade(M.spruce, -.06), more: hardanger }, chin('sit')),
  'electric-violin': fiddle({ ...small, solid: true, body: 350, neck: 140, string: 330, deep: 34, head: 50, headed: 'flat', wood: M.paint, shell: bones }, chin('stand')),
};
