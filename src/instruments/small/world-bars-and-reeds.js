// Small models of regional instruments of the world, see docs/MODELS.md: bars, stones, gongs and bells in rows, thumb pianos, bows with a gourd, and reeds that a player blows. Units are meters.
// A row of bars stands between the player, at -z, and the audience, at +z, so the low notes on the player's left are at +x. The sizes are those of the data.
import { T } from '../../core/kit.js';
import { M, shade } from '../../core/materials.js';
import { BODY } from '../build/player.js';
import { arc, pipe, skin, smooth } from '../build/shapes.js';

const PI = Math.PI, mix = (a, b, t) => a + (b - a) * t, row = (n, f) => Array.from({ length: n }, (_, i) => f(i)), both = f => [-1, 1].flatMap(s => f(s));
/** Straight pieces [from, to, radius] in one mesh. Four sides are enough for a thing that is thin. */
const beams = (k, list, hint, sides = 4) => k.weld(k.group(list.map(([a, b, r]) => k.bar(a, b, r, {}, sides))), hint);
/** Boxes [w, h, d, x, y, z] in one mesh. y is the lower face. */
const boxes = (k, list, hint) => k.weld(k.group(list.map(([w, h, d, x = 0, y = 0, z = 0]) => k.at(k.box(w, h, d, {}), x, y, z))), hint);
/** A plank on its edge between two points of the floor plan [x, z]. */
const plank = (k, [x0, z0], [x1, z1], y0, y1, w) => k.at(k.turn(k.box(Math.hypot(x1 - x0, z1 - z0), y1 - y0, w, {}), 0, -Math.atan2(z1 - z0, x1 - x0)), (x0 + x1) / 2, y0, (z0 + z1) / 2);
/** A round body from its half outline [[radius, y], ...]. Both faces of a wall are drawn, so a bowl needs only one. */
const lathe = (k, pts, sides, hint) => k.mesh(new k.T.LatheGeometry(pts.map(p => new k.T.Vector2(...p)), sides), hint);
/** A flat disc of radius 1 that looks up, or to +z. */
const disc = (k, sides = 8, front = false) => { const g = new k.T.CircleGeometry(1, sides); return front ? g : g.rotateX(-PI / 2); };
/** One dark opening of the radius r that looks up. */
const patch = (k, sides, r) => k.mesh(disc(k, sides).scale(r, 1, r), M.hollow);
/** Many copies of one shape that may lie at a slant: [[x, y, z], [rx, ry, rz], [sx, sy, sz]]. */
const set = (k, g, list, hint) => { const m = new k.T.InstancedMesh(g.isMesh ? g.geometry : g, null, list.length), o = new k.T.Object3D(); list.forEach(([p, r = [0, 0, 0], s = [1, 1, 1]], i) => { o.position.set(...p); o.rotation.set(...r); o.scale.set(...s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; Object.assign(m.userData, { eachId: true, ...hint }); return m; };
/** A bar of width, height and length 1 along z with a rounded top, on y = 0. ends: how wide it is at its two ends. */
const loaf = (ends = 1, round = .4) => skin((ends === 1 ? [-.5, .5] : [-.5, -.22, .22, .5]).map(z => [[-.5, 0], [-.5, 1 - round], [-.24, 1], [.24, 1], [.5, 1 - round], [.5, 0]].map(([x, y]) => [x * (Math.abs(z) === .5 ? ends : 1), y, z])), {}, { around: true, ends: true });
/** Bars side by side, the longest at +x. long, wide: the first and the last one. t runs from 0 to 1. */
function rank(n, long, wide, gap) { const all = n * (wide[0] + wide[1]) / 2 + (n - 1) * gap; let x = all / 2; return row(n, i => { const t = i / (n - 1), w = mix(...wide, t), q = { x: x - w / 2, w, l: mix(...long, t), t, i }; x -= w + gap; return q; }); }
/** Two sticks from the hands to the points that they strike. Each reaches a little behind the hand. head: [radius, length] of a thick end around the stick, or a radius alone for a ball. smallOf() leaves them out when nobody plays. */
function sticks(k, hands, tips, { r = .004, wood = M.maple, head, mat = M.rubber, back = .04 }) {
  const list = tips.map((t, i) => { const h = hands[i], l = Math.hypot(...t.map((v, j) => v - h[j])), d = t.map((v, j) => (v - h[j]) / l); return { t, d, h: h.map((v, j) => v - d[j] * back) }; }), out = [beams(k, list.map(({ h, t }) => [h, t, r]), wood, 5)];
  if (Array.isArray(head)) out.push(beams(k, list.map(({ t, d }) => [t.map((v, j) => v - d[j] * head[1] / 2), t.map((v, j) => v + d[j] * head[1] / 2), head[0]]), mat, 10)); else if (head) out.push(k.many(k.ball(1, {}, 8), tips.map(t => [...t, 0, head]), mat));
  for (const m of out) m.userData.held = true; return out;
}
/** An instrument on the floor and its player. z: the way from the middle of the player to the middle of the instrument. hands: points of the instrument, because the sticks begin there. */
const on = (how, z, hands, make, { x = 0, ...more } = {}) => ({ make: k => make(k, hands), hold: { how, at: [x, 0, z], hands: hands.map(([a, y, b]) => [a + x, y, b + z]), ...more } });
/** Where a stick lands: the top of bar i, at z. */
const hit = (bars, i, y, z = 0) => [bars[i].x, y, z];

/** The xylophone of West Africa on a low frame of tied sticks: a gourd below each bar, in two rows, each with a film on a hole. */
function balafon(k, hands) {
  const bars = rank(18, [.43, .24], [.045, .036], .006), X = .415, y = .197, edge = (s, x) => s * mix(.095, .165, (x + X) / (2 * X)), wood = shade(M.walnut, -.06), gourds = bars.map(q => { const s = q.i % 2 ? 1 : -1, r = mix(.066, .027, q.t); return { x: q.x, y: y - .008 - r * 1.02, z: s * mix(.088, .05, q.t), s, r }; });
  const film = (r, out) => gourds.map(q => [q.x, q.y - q.r * .1, q.z + q.s * (q.r + out), q.s < 0 ? PI : 0, q.r * r]);
  return k.group(k.many(loaf(1, .3), bars.map(q => [q.x, y, 0, 0, q.w, .023, q.l]), shade(M.rosewood, .2)), k.many(lathe(k, [[.001, -1], [.66, -.78], [1, -.1], [.8, .6], [.45, 1]], 7, {}), gourds.map(q => [q.x, q.y, q.z, 0, q.r]), M.pear),
    k.many(disc(k, 7, true), film(.34, .001), M.hollow), k.many(disc(k, 7, true), film(.21, .003), M.skin),
    beams(k, [...both(s => [[y - .008, .009], [.012, .01]].map(([h, r]) => [[X + .017, h, edge(s, X)], [-X - .017, h, edge(s, -X)], r])), ...both(e => [...both(s => [[[e * X, 0, edge(s, e * X)], [e * X, .222, edge(s, e * X) * 1.04], .013]]), [[e * X, y - .02, edge(-1, e * X)], [e * X, y - .02, edge(1, e * X)], .009]])], wood, 6),
    ...both(e => [pipe(smooth([[e * X, .02, edge(-1, e * X)], [e * (X - .02), .05, 0], [e * X, .02, edge(1, e * X)]], 6), .01, wood, { sides: 5 })]), k.many(k.cyl(.017, .017, .03, {}, 6), both(e => both(s => [.01, y - .035].map(h => [e * X, h, edge(s, e * X)]))), M.leather), // hide ties the corners
    beams(k, both(s => [[[X, y + .0225, edge(s, X)], [-X, y + .0225, edge(s, -X)], .003]]), M.gut), ...sticks(k, hands, [hit(bars, 11, .235, .02), hit(bars, 5, .235, -.03)], { r: .006, wood: M.walnut, head: .016 }));
}

/** The mbila of the Chopi: pairs of bars between notched slats, shells below a long board, and the rail that keeps it away from the player. */
function timbila(k, hands) {
  const bars = rank(10, [.46, .4], [.083, .056], .02), X = .435, y = .25, slats = [X, ...[1, 3, 5, 7].map(i => (bars[i].x - bars[i].w / 2 + bars[i + 1].x + bars[i + 1].w / 2) / 2), -X], r = q => mix(.071, .042, q.t), cheek = q => r(q) * .96;
  const foot = k.turn(k.extrude([[-.1, y - .01], [-.105, .17], [-.05, .14], [-.045, .07], [-.075, 0], [.075, 0], [.045, .07], [.05, .14], [.105, .17], [.1, y - .01]], .02, {}, [new k.T.Path().absellipse(0, .1, .022, .022, 0, 2 * PI)]), 0, PI / 2);
  return k.group(k.many(loaf(.76, .22), bars.map(q => [q.x, y, 0, 0, q.w, .02, q.l]), shade(M.rosewood, .06)),
    k.many(k.box(1, 1, 1), slats.map((x, i) => [x, y - .01, i % 5 ? 0 : -.02, 0, .011, .036, i % 5 ? .46 : .5]), M.maple), k.many(new k.T.PlaneGeometry(.0112, .014).rotateX(-PI / 2), slats.flatMap(x => row(9, i => [x, y + .0265, -.2 + i * .05])), shade(M.walnut, -.2)), // the notches along the edge
    boxes(k, [[2 * X, .018, .13, 0, y - .034, 0]], M.walnut), k.weld(k.group(both(s => [k.at(foot.clone(), s * (X - .012), 0, 0)])), shade(M.walnut, .1)),
    k.many(lathe(k, [[.001, -2], [.7, -1.7], [1, -1], [.68, -.28], [.4, 0]], 8, {}), bars.map(q => [q.x, y - .032, 0, 0, r(q)]), M.leather), k.many(new k.T.CylinderGeometry(.5, .56, .14, 8, 1, true).translate(0, -.06, 0), bars.map(q => [q.x, y - .032, 0, 0, r(q)]), M.black),
    k.many(disc(k, 7, true), bars.map(q => [q.x, y - .032 - r(q), cheek(q) + .003, 0, .017]), M.black), k.many(disc(k, 7, true), bars.map(q => [q.x, y - .032 - r(q), cheek(q) + .005, 0, .011]), M.skin),
    beams(k, both(s => [[[X + .01, y + .02, s * .15], [-X - .01, y + .02, s * .145], .0055]]), M.gut), pipe(smooth([[X, y, .1], [X, y, -.1], [X - .01, y, -.32], [X - .1, y, -.41], [0, y, -.425], [.1 - X, y, -.41], [.01 - X, y, -.32], [-X, y, -.1], [-X, y, .1]], 22), .011, M.maple, { sides: 5 }),
    ...sticks(k, hands, [hit(bars, 6, .29, 0), hit(bars, 3, .29, -.04)], { r: .006, wood: M.maple, head: .021 }));
}

/** The gourd marimba of Guatemala: long gourds with their necks up, a buzzing skin low on each, and an arc of wood around the player. */
function tecomates(k, hands) {
  const bars = rank(24, [.36, .16], [.07, .038], .006), X = .74, y = .46, edge = (s, x) => s * mix(.055, .125, (x + X) / (2 * X)), long = q => mix(.36, .11, q.t ** .8), r = q => mix(.049, .024, q.t), z = q => (q.i % 2 ? 1 : -1) * r(q) * .35, low = q => y - .014 - long(q) * .74;
  return k.group(k.many(k.box(1, 1, 1), bars.map(q => [q.x, y, 0, 0, q.w, .02, q.l]), shade(M.varnish, -.08)), k.many(lathe(k, [[.001, -1], [.72, -.95], [1, -.78], [.8, -.34], [.42, 0]], 7, {}), bars.map(q => [q.x, y - .014, z(q), 0, r(q), long(q), r(q)]), M.pear),
    k.many(disc(k, 5, true), bars.map(q => [q.x, low(q), z(q) + r(q) + .001, 0, .015]), M.black), k.many(disc(k, 4, true), bars.map(q => [q.x, low(q), z(q) + r(q) + .003, 0, .01]), M.skin),
    k.weld(k.group(both(s => [plank(k, [X, edge(s, X)], [-X, edge(s, -X)], y - .05, y - .008, .014)]), both(s => [k.at(k.box(.02, .06, s > 0 ? .3 : .16, {}), s * X, y - .055, 0)])), M.walnut),
    k.many(new k.T.CylinderGeometry(.004, .004, .032, 3, 1, true), bars.slice(1).flatMap((q, i) => both(s => [[(bars[i].x - bars[i].w / 2 + q.x + q.w / 2) / 2, y + .008, edge(s, q.x)]])), M.maple),
    pipe(smooth([[X, y - .03, .1], [X + .005, y - .03, -.12], [X - .08, y - .03, -.36], [X - .33, y - .03, -.58], [0, y - .03, -.65], [.33 - X, y - .03, -.58], [.08 - X, y - .03, -.36], [-X - .005, y - .03, -.12], [-X, y - .03, .08]], 18), .016, shade(M.maple, -.2), { sides: 4 }),
    beams(k, [[[.02, 0, .17], [.02, y - .02, .1], .015]], M.walnut, 6), ...sticks(k, hands, [hit(bars, 14, .494, 0), hit(bars, 7, .494, -.03)], { r: .0045, head: .014 }));
}

/** Eight gongs with their knobs up on two cords over a rack whose ends rise like the bow of a boat. */
function kulintang(k, hands) {
  const top = .5, at = row(8, i => [.79 - i * .2257, top, 0, 0, mix(.202, .1875, i / 7) / 2]), half = [[.78, top - .16], [.9, top - .125], [.98, top + .02], [1.01, top + .15], [.94, top + .05], [.86, top - .01]], dark = shade(M.walnut, -.1);
  const board = k.extrude([...half, ...half.slice().reverse().map(([x, y]) => [-x, y])], .022, {});
  return k.group(k.many(lathe(k, [[.9, 0], [1, .64], [.94, .74], [.33, .77], [.3, .89], [.17, 1], [.001, 1.04]], 14, {}), at, M.bronze), k.weld(k.group(both(s => [k.at(board.clone(), 0, 0, s * .12)])), shade(M.varnish, -.05)),
    boxes(k, both(s => [.025, .145].map(d => [1.66, .014, .004, 0, top - d - .01, s * .133])), M.gold), k.many(k.box(.05, .05, .004).geometry.translate(0, -.025, 0).rotateZ(PI / 4), row(9, i => both(s => [[-.74 + i * .185, top - .086, s * .133]])).flat(), M.paint),
    boxes(k, both(s => [[.05, top - .15, .2, s * .74, 0, 0], [.09, .03, .34, s * .74, 0, 0], [.03, .1, .22, s * .86, top - .13, 0]]), dark), beams(k, both(s => [[[.88, top - .003, s * .065], [-.88, top - .003, s * .065], .004]]), M.gut), ...sticks(k, hands, [[at[5][0], .612, .02], [at[2][0], .614, .02]], { r: .009 }));
}

/** Two rows of bronze pots on cords in a low bed: flat ones near the player, arched ones of the higher octave behind them. */
function bonang(k, hands) {
  const long = 1.092, deep = .533, h = .254, d = row(5, i => mix(.222, .187, i / 4)), gap = (long - .05 - d.reduce((a, b) => a + b)) / 5; let x = long / 2 - .025; const at = d.map(v => { x -= gap / 2 + v / 2; const q = x; x -= gap / 2 + v / 2; return [q, v / 2]; }), bed = h - .04, put = s => at.map(([a, r]) => [a, bed, s * .128, 0, r * (s > 0 ? .94 : 1)]);
  const wall = [[.84, 0], [1, .5]], knob = y => [[.34, y], [.33, y + .1], [.22, y + .24], [.001, y + .3]], dark = shade(M.rosewood, .08), X = long / 2 - .012, Z = deep / 2 - .012;
  return k.group(k.many(lathe(k, [...wall, [.84, .7], ...knob(.76)], 14, {}), put(-1), M.bronze), k.many(lathe(k, [...wall, [.94, .7], ...knob(1.05)], 14, {}), put(1), M.bronze),
    boxes(k, [...both(s => [[long, .11, .024, 0, h - .115, s * Z], [.024, .11, deep - .02, s * X, h - .115, 0], ...both(e => [[.07, h - .1, .07, s * (X - .03), 0, e * (Z - .03)]])]), [long - .04, .05, .02, 0, h - .1, 0], ...at.slice(1).map(([a, r]) => [.016, .04, deep - .04, a + r + gap / 2, h - .1, 0])], dark),
    boxes(k, both(s => [[long - .16, .05, .005, 0, h - .09, s * (Z + .0125)], [.005, .05, deep - .16, s * (X + .0125), h - .09, 0]]), M.gold),
    beams(k, both(s => [.06, -.06].map(q => [[X, bed + .002, s * .128 + q], [-X, bed + .002, s * .128 + q], .004])), M.paint),
    ...[[M.varnish, .011, 0, 1], [M.felt, .018, .36, 1.04]].map(([m, r, a, b]) => { const s = beams(k, hands.map((q, i) => { const t = [[at[3][0], .385, .19], [at[1][0], .352, -.08]][i], l = f => q.map((v, j) => mix(v, t[j], f)); return [l(a - .06 * (a === 0)), l(b), r]; }), m, 8); s.userData.held = true; return s; }));
}

/** Seven thick bronze bars over one hollowed block of wood with scrolls at its ends. The left hand stops a bar while the mallet falls on the next one. */
function saron(k, hands) {
  const bars = rank(7, [.24, .2], [.069, .056], .008), y = .172, half = [[.3, 0], [.315, .012], [.3, .032], [.265, .045], [.285, .085], [.33, .1], ...arc([.381, .134, 0], .035, -PI * .55, PI * .62, 8).map(p => [p[0], p[1]]), [.345, .176], [.27, .182], [.262, .16]], [hx, hy, hz] = hands[0], tx = bars[4].x;
  const mallet = [k.bar([hx, hy, hz - .05], [tx, .262, 0], .008, M.maple, 6), k.at(k.turn(lathe(k, [[.001, 0], [.019, 0], [.026, .04], [.019, .08], [.001, .08]], 10, M.maple), .16), tx, .2, 0)]; for (const m of mallet) m.traverse(o => { o.userData.held = true; });
  return k.group(k.extrude([...half, ...half.slice().reverse().map(([a, b]) => [-a, b])], .2, shade(M.rosewood, .12)), k.many(loaf(.84, .5), bars.map(q => [q.x, y, 0, 0, q.w, mix(.022, .027, q.t), q.l]), M.gold),
    boxes(k, both(s => [[.5, .012, .016, 0, .16, s * .085]]), M.felt), k.many(k.cyl(.003, .003, .05, {}, 5), bars.flatMap(q => both(s => [[q.x, .16, s * q.l * .39]])), M.iron), boxes(k, both(s => [[.46, .045, .006, 0, .095, s * .1]]), M.gold), k.many(disc(k, 10, true), both(s => both(e => [[e * .381, .134, s * .1008, 0, .02]])), M.gold), boxes(k, [[.68, .012, .25, 0, 0, 0]], shade(M.rosewood, 0)), ...mallet);
}

/** Thin bars that hang on two cords over a row of tubes, in a narrow upright case. */
function gender(k, hands) {
  const n = 14, bars = rank(n, [.21, .155], [.05, .042], .018), X = .505, y = q => .505 + .018 * (1 - (2 * q.t - 1) ** 2), wood = shade(M.rosewood, .16), mid = bars.slice(1).map((q, i) => [(bars[i].x - bars[i].w / 2 + q.x + q.w / 2) / 2, (y(q) + y(bars[i])) / 2]);
  return k.group(k.many(loaf(1, .5), bars.map(q => [q.x, y(q), 0, 0, q.w, .006, q.l]), M.gold), k.many(new k.T.CylinderGeometry(1, 1, 1, 10, 1, true).translate(0, .5, 0), bars.map(q => [q.x, .1, 0, 0, mix(.031, .026, q.t), .37, mix(.031, .026, q.t)]), M.paint),
    boxes(k, [...both(s => [[.05, .5, .17, s * X, .03, 0], [.075, .035, .2, s * X, 0, 0], [.96, .1, .016, 0, .05, s * .07], [.96, .035, .014, 0, .42, s * .062]])], wood), boxes(k, [...both(s => [[.84, .05, .005, 0, .075, s * .08], ...both(e => [[.005, .33, .1, e * (X + .0265), .1, 0]])])], M.gold),
    beams(k, both(s => [[[s * X, .545, -.115], [s * X, .545, .115], .016]]), shade(wood, .1), 8), beams(k, both(s => { const p = [[X, .53], ...bars.map(q => [q.x, y(q) + .0075]), [-X, .53]]; return p.slice(1).map((b, i) => [[...p[i], s * .05], [...b, s * .05], .0022]); }), M.felt, 3),
    k.many(k.box(.006, .055, .012), mid.flatMap(([a, b]) => both(s => [[a, b - .045, s * .05]])), M.bone),
    ...[[M.maple, .0065, 0, 1], [M.felt, .042, .955, 1.045], [M.maple, .031, .94, 1.06]].map(([m, r, a, b]) => { const s = beams(k, hands.map((q, i) => { const t = [[bars[9].x, .568, -.01], [bars[4].x, .57, -.03]][i], l = f => q.map((v, j) => mix(v, t[j], f)); return [l(a), l(b), r]; }), m, 12); s.userData.held = true; return s; }));
}

/** The Thai xylophone: a boat on one foot, and bars that hang in it like a smile. */
function ranatEk(k, hands) {
  const n = 22, X = .512, high = x => .335 + .13 * (x / X) ** 2, under = x => .115 + .235 * (x / X) ** 2 * (.75 + .25 * (x / X) ** 2), bars = row(n, i => { const t = i / (n - 1), x = mix(.47, -.47, t), a = Math.atan(.26 * x / X ** 2); return { x, y: high(x), a, t, w: .0432, l: mix(.38, .3, t), h: mix(.014, .02, t) }; });
  const hull = row(11, i => { const x = mix(-X, X, i / 10), w = mix(.125, .088, (x / X) ** 2), a = high(x) - .012, b = under(x); return [[-w, a], [-w * 1.02, mix(a, b, .5)], [-w * .72, mix(a, b, .92)], [0, b], [w * .72, mix(a, b, .92)], [w * 1.02, mix(a, b, .5)], [w, a]].map(([z, v]) => [x, v, z]); }), red = shade(M.varnish, -.12);
  const leaf = k.turn(k.extrude([[-.07, 0], [-.112, .05], [-.122, .13], [-.1, .2], [-.05, .235], [-.018, .26], [0, .3], [.018, .26], [.05, .235], [.1, .2], [.122, .13], [.112, .05], [.07, 0]], .02, {}), 0, PI / 2);
  return k.group(set(k, loaf(1, .45), bars.map(q => [[q.x, q.y, 0], [0, 0, q.a], [q.w, q.h, q.l]]), shade(M.rosewood, .08)), skin(hull, red), k.weld(k.group(both(s => [k.at(k.turn(leaf.clone(), 0, 0, -s * .3), s * (X + .003), .255, 0)])), shade(red, -.1)),
    beams(k, both(s => row(10, i => [i, i + 1].map(j => { const p = hull[j][s < 0 ? 0 : 6]; return [p[0], p[1] - .006, p[2] * 1.02]; }).concat(.0045))), M.ivory), boxes(k, [[.21, .03, .21], [.17, .03, .17, 0, .03], [.13, .035, .13, 0, .06], [.17, .03, .16, 0, .092]], shade(red, -.06)),
    beams(k, both(s => [...bars.slice(1).map((q, i) => { const p = bars[i]; return [[p.x, p.y + p.h, s * p.l * .28], [q.x, q.y + q.h, s * q.l * .28], .0022]; }), ...both(e => [[[e * .47, high(.47) + .016, s * .095], [e * .55, .468, s * .05], .003]])]), M.gut, 3),
    ...sticks(k, hands, [[bars[14].x, high(bars[14].x) + .034, 0], [bars[7].x, high(bars[7].x) + .034, -.01]], { r: .0035, wood: M.cane, head: [.019, .024], mat: M.white, back: .06 }));
}

/** Flat strips of the width w along paths that lie almost level: thin strings and threads that one sees from above. */
function strips(k, paths, w, hint) {
  const pos = [], idx = [], up = []; for (const p of paths) for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = [(b[2] - a[2]) / l * w / 2, -(b[0] - a[0]) / l * w / 2], q = pos.length / 3; for (const [v, e] of [[a, 1], [a, -1], [b, 1], [b, -1]]) { pos.push(v[0] + e * n[0], v[1], v[2] + e * n[1]); up.push(0, 1, 0); } idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  const g = new k.T.BufferGeometry(); g.setAttribute('position', new k.T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new k.T.Float32BufferAttribute(up, 3)); g.setIndex(idx); return k.mesh(g, hint);
}

/** The marimba of the Pacific coast: dark bars of palm wood, and tubes of giant cane whose lower ends make one slope. */
function chonta(k, hands) {
  const bars = rank(24, [.52, .25], [.067, .055], .0112), X = .887, y = .9, edge = (s, x) => s * mix(.09, .19, (x + X) / (2 * X)), long = q => mix(.66, .13, q.t ** .8), r = q => mix(.036, .021, q.t), tube = new k.T.CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, -.5, 0);
  return k.group(k.many(loaf(1, .5), bars.map(q => [q.x, y, 0, 0, q.w, .026, q.l]), shade(M.ebony, .12)), k.many(tube, bars.map(q => [q.x, y - .016, 0, 0, r(q), long(q), r(q)]), shade(M.cane, -.1)), k.many(disc(k), bars.map(q => [q.x, y - .02 - long(q) * .97, 0, 0, r(q)]), M.hollow),
    k.many(tube, bars.flatMap(q => (q.i < 9 ? [.55, .82] : [.7]).map(f => [q.x, y - .016 - long(q) * f, 0, 0, r(q) * 1.07, .009, r(q) * 1.07])), shade(M.cane, -.45)), // the knots of the cane
    k.weld(k.group(both(s => [plank(k, [X, edge(s, X)], [-X, edge(s, -X)], y - .1, y - .012, .02)]), both(s => [k.at(k.box(.026, .13, .1 + 2 * edge(1, s * X), {}), s * X, y - .1, 0)])), M.rosewood),
    beams(k, both(e => [...both(s => [[[e * (X - .02), 0, edge(s, e * X) * 1.25], [e * (X - .02), y - .04, edge(s, e * X)], .022]]), [[e * (X - .02), .16, edge(-1, e * X) * 1.2], [e * (X - .02), .16, edge(1, e * X) * 1.2], .015]]), shade(M.walnut, .1), 6),
    strips(k, both(s => [bars.map(q => [q.x, y + .0265, s * q.l * .3])]), .008, M.gut), ...sticks(k, hands, [hit(bars, 14, y + .04, 0), hit(bars, 6, y + .04, -.03)], { r: .007, wood: M.walnut, head: [.019, .036] }));
}

/** The bass box: a player sits on it and plucks the steel tongues at its front. It is a large one, as in Veracruz, with the lowest tongue in the middle. */
function marimbula(k) {
  const w = .9, h = .46, d = .3, f = d / 2, n = 11, y = .265, x = i => (i - 5) * .031, t = i => 1 - Math.abs(i - 5) / 5, tongue = k.box(1, 1, .0016).geometry;
  return k.group(k.at(k.box(w, h - .02, d, M.maple), 0, .02, 0), boxes(k, both(s => [[.06, .02, d - .03, s * .36, 0, 0]]), M.walnut), boxes(k, [[w + .008, .018, d + .008, 0, h - .018, 0], ...both(s => both(e => [[.022, h - .038, .022, s * (w / 2 - .008), .02, e * (f - .008)]]))], shade(M.maple, -.22)),
    k.at(k.turn(k.cyl(.07, .07, .003, M.hollow, 20), PI / 2), 0, y + .095, f + .0005), k.at(k.mesh(new k.T.RingGeometry(.07, .079, 20), shade(M.maple, -.3)), 0, y + .095, f + .003),
    set(k, tongue, row(n, i => [[x(i), y - .02, f + .02], [-.17, 0, 0], [mix(.017, .024, t(i)), mix(.085, .165, t(i)), 1]]).map(([p, r, q]) => [p, [.17, 0, 0], q]), shade(M.iron, .12)), set(k, tongue, row(n, i => { const l = mix(.03, .07, t(i)); return [[x(i), y - .02 - l, f + .02], [0, 0, 0], [mix(.017, .024, t(i)), l + .002, 1]]; }), shade(M.iron, .05)),
    beams(k, [-.03, .03].map(v => [[-.19, y + v - .01, f + .008], [.19, y + v - .01, f + .008], .008]), M.walnut, 6), k.at(k.box(.4, .026, .01, M.steel), 0, y - .023, f + .021), k.many(k.cyl(.006, .006, .012, {}, 6).geometry.rotateX(PI / 2), row(6, i => [-.1395 - .031 + i * .062 + .0155, y - .01, f + .03]), M.iron));
}

/** Two shells of steel with a dome and a ring of ovals. The pattern is a general one and no copy of the Hang. */
function handpan(k) {
  const R = .25, cap = .112, S = (R * R + cap * cap) / (2 * cap), mid = cap - .003, at = (px, pz, up = 0) => [px, mid + cap - S + Math.sqrt(S * S - px * px - pz * pz) + up, pz], steel = shade(M.copper, -.06);
  // rings: [part of the size, height over the shell]. The rim goes down into the shell, so that no gap shows from the side.
  const oval = (a, q, l, w, rings, size) => skin(rings.map(([f, up]) => row(14, j => { const t = j / 14 * 2 * PI, u = q + f * l * size * Math.cos(t), v = f * w * size * Math.sin(t); return at(u * Math.sin(a) + v * Math.cos(a), u * Math.cos(a) - v * Math.sin(a), up); })), {}, { around: true }), shell = (s, to) => row(6, i => { const r = mix(to, R, i / 5); return [r, mid + s * (cap - S + Math.sqrt(S * S - r * r))]; });
  const fields = [[PI, 1], ...row(7, i => [PI + (i % 2 ? 1 : -1) * (Math.floor(i / 2) + 1) * .785, 1 - .045 * i])];
  return k.group(lathe(k, shell(1, .001), 32, steel), lathe(k, [[.047, .03], ...shell(-1, .05)], 28, shade(steel, -.12)), k.at(k.washer(R + .01, R - .004, .009, M.brass, 32), 0, mid - .0045, 0),
    k.weld(k.group(fields.map(([a, q]) => oval(a, .158, .074, .054, [[.002, .0032], [.55, .0032], [.95, .003], [1, -.0015]], q))), shade(steel, .13)), k.weld(k.group(fields.map(([a, q]) => oval(a, .158, .033, .022, [[.002, .0046], [.9, .0044], [1, .002]], q))), shade(steel, -.08)),
    k.at(lathe(k, [[.001, .017], [.03, .011], [.044, 0], [.052, -.006]], 18, shade(steel, .1)), 0, mid + cap - .001, 0), k.at(lathe(k, [[.001, .001], [.014, .004], [.018, 0]], 12, shade(steel, -.1)), 0, mid + cap + .0155, 0));
}

/** Rods of glass that wet fingers stroke, upright steel rods behind them on one heavy bar, two folded metal leaves and white cones in place of a loudspeaker. */
function cristal(k) {
  const n = 40, W = 1.12, y = .8, x = i => (i / (n - 1) - .5) * -W, high = i => .16 + .3 * Math.exp(-i / 9) + .07 * Math.sin(i / n * PI), z = -.26, dark = M.iron;
  const leaf = s => { const g = skin(row(9, i => { const t = i / 8, w = .37 * Math.sin(PI * Math.min(1, .1 + .9 * t) ** 1.5) ** .75 + .004; return [-1, -.5, 0, .5, 1].map(u => [u * w * 1.05 + s * .16 * t * t, .18 + 1.4 * t, .16 * (1 - Math.abs(u)) * Math.sin(PI * (.15 + .7 * t))]); }), M.silver); return k.at(k.turn(g, 0, -s * .5, 0), s * .56, 0, .14); };
  return k.group(k.many(k.cyl(.004, .004, .229, {}, 5).geometry.rotateX(PI / 2).translate(0, 0, -.229), row(n, i => [x(i), y, z + .012]), M.pearl), k.many(new k.T.CylinderGeometry(.004, .004, 1, 4, 1, true).translate(0, .5, 0), row(n, i => [x(i), y - .06, z + .015, 0, 1, .06 + high(i), 1]), M.steel), k.many(k.box(.014, .022, .014), row(n, i => [x(i), y + high(i) * (.72 + .2 * (i % 2)), z + .015]), dark),
    k.at(k.box(W + .1, .055, .06, shade(dark, -.05)), 0, y - .1, z + .02), leaf(-1), leaf(1),
    k.many(k.turn(lathe(k, [[.02, 0], [.07, .06], [.165, .17]], 18, {}), 0).children[0].geometry.rotateX(PI / 2), [[-.18, .56, z + .1], [.18, .56, z + .1]], M.white), k.many(k.cyl(.02, .02, .04, {}, 8).geometry.rotateX(PI / 2), [[-.18, .56, z + .11], [.18, .56, z + .11]], dark),
    beams(k, both(s => [[[s * .5, y - .08, z + .02], [s * .62, .009, z - .16], .014], [[s * .5, y - .08, z + .02], [s * .62, .009, .3], .014], [[s * .56, .4, z - .07], [s * .56, .4, .13], .009], [[s * .56, .42, .1], [s * .56, 1.1, .16], .012]]).concat([[[-.56, .4, .1], [.56, .4, .1], .01], ...both(s => [[[s * .18, .56, z + .1], [s * .18, y - .08, z + .02], .01]])]), dark, 6),
    beams(k, row(9, i => [[W / 2 + .04, y - .08, z + .02], [W / 2 + .3 + .03 * Math.sin(i * 2), y - .3 + i * .05, z - .06 + .05 * Math.cos(i * 1.7)], .0018]), M.steel, 3), // thin wires that hum along
    k.at(lathe(k, [[.05, 0], [.075, .045], [.08, .05]], 14, M.pearl), -W / 2 - .1, y - .045, z), k.at(k.cyl(.069, .069, .001, shade(M.paint, .3), 14), -W / 2 - .1, y - .012, z), k.at(k.box(.2, .012, .16, dark), -W / 2 - .1, y - .058, z));
}

/** A half circle of china bowls with water, the largest on the player's left. */
function jalTarang(k, hands) {
  const n = 16, R = .64, d = row(n, i => .229 * (.051 / .229) ** (i / (n - 1))), all = d.reduce((a, b) => a + b) + (n - 1) * .014; let s = all / 2; const at = d.map(v => { const a = (s - v / 2) / R; s -= v + .014; return { d: v, x: R * Math.sin(a), z: R * Math.cos(a) - .3 }; }), end = all / 2 / R + .05;
  const tip = (i, f) => { const { x, z, d: v } = at[i], q = R - v * f; return [x * q / R, v * .5 + .006, (z + .3) * q / R - .3]; };
  return k.group(k.many(lathe(k, [[.2, 0], [.19, .05], [.33, .1], [.45, .28], [.5, .47]], 14, {}), at.map(q => [q.x, .006, q.z, 0, q.d]), M.white),
    k.many(disc(k, 14), at.map((q, i) => { const f = [.41, .3, .38, .28, .34, .3][i % 6]; return [q.x, .006 + q.d * f, q.z, 0, q.d * mix(.445, .482, (f - .28) / .13)]; }), shade(M.paint, .25)),
    k.at(k.mesh(new k.T.RingGeometry(R - .15, R + .15, 28, 1, PI / 2 - end, 2 * end).rotateX(PI / 2), shade(M.felt, -.05)), 0, .002, -.3), ...sticks(k, hands, [tip(9, .42), tip(3, .42)], { r: .0035, wood: M.cane, back: .05 }));
}

/** The box of the Persian santur on a low table. The long side and the player are at -z, the pins and the low notes at -x. Each course of four strings runs over one bridge, by turns on the right and on the left. */
function santur(k, hands) {
  const near = .905, far = .348, deep = .272, thick = .064, y = .64, top = y + thick, half = z => mix(near, far, z / deep + .5) / 2, z = i => mix(-deep / 2 + .018, deep / 2 - .016, i / 17), right = v => -half(v) + mix(.15, .09, v / deep + .5), left = v => half(v) - mix(.3, .12, v / deep + .5), foot = lathe(k, [[.009, 0], [.005, .006], [.004, .012], [.009, .021]], 6, {});
  const course = (i, s) => row(4, j => { const v = z(i) + (j - 1.5) * .0021, over = s < 0 ? right(v) : left(v); return [[-half(v) + .022, top + .006, v], [over, top + .0245, v], [half(v) - .014, top + .006, v]]; }), cut = (inset, h, hint) => k.turn(k.extrude([[-half(-deep / 2) + inset * 1.6, -deep / 2 + inset], [half(-deep / 2) - inset * 1.6, -deep / 2 + inset], [half(deep / 2) - inset * .8, deep / 2 - inset], [-half(deep / 2) + inset * .8, deep / 2 - inset]], h, hint), PI / 2);
  const odd = row(9, i => 2 * i), even = row(9, i => 2 * i + 1), hammer = i => { const [a, t] = [hands[i], [[-.16, top + .034, -.02], [.1, top + .034, .01]][i]], v = f => a.map((q, j) => mix(q, t[j], f)); return [[v(-.15), v(.78), .003], [v(.78), v(.9).map((q, j) => q - (j === 1 ? .012 : 0)), .003], [v(.9).map((q, j) => q - (j === 1 ? .012 : 0)), t.map((q, j) => q - (j === 1 ? .006 : 0)), .0035]]; }, sticksOf = beams(k, [...hammer(0), ...hammer(1)], M.boxwood, 5); sticksOf.userData.held = true;
  return k.group(k.at(cut(0, thick, M.walnut), 0, y + thick / 2, 0), k.at(cut(.012, .003, shade(M.walnut, .14)), 0, top + .0008, 0), strips(k, odd.flatMap(i => course(i, -1)), .0009, M.brass), strips(k, even.flatMap(i => course(i, 1)), .0009, M.steel),
    k.many(foot, [...odd.map(i => [right(z(i)), top + .002, z(i)]), ...even.map(i => [left(z(i)), top + .002, z(i)])], M.ebony), k.many(k.mesh(k.mergeGeometries(row(6, i => new k.T.CircleGeometry(.0075, 6).rotateX(-PI / 2).translate(.016 * Math.sin(i * PI / 3), 0, .016 * Math.cos(i * PI / 3))))), [[-.12, top + .0032, -.055], [.1, top + .0032, .035]], M.hollow), // two flowers of small holes
    k.many(new k.T.CylinderGeometry(.0026, .0026, .017, 4, 1).translate(0, .0085, 0), row(18, i => row(4, j => { const v = z(i) + (j - 1.5) * .0021; return [-half(v) + .006 + j * .0055, top, v]; })).flat(), M.steel),
    k.at(k.box(1.06, .03, .4, shade(M.maple, -.1)), 0, y - .03, 0), beams(k, both(s => both(e => [[[s * .48, 0, e * .16], [s * .48, y - .03, e * .16], .024]])), shade(M.maple, -.2)), sticksOf);
}

/** The bells of the Marquis Yi of Zeng: 65 in three rows on two sides of a room, 13 of them great ones below, with a round one among them. Bronze men carry the beams. */
function bianzhong(k, hands) {
  const X = 3.56, z0 = -1.55, end = z0 + 2.92, low = 1.36, mid = 2.14, slant = .3, dark = shade(M.bronze, -.12), line = (sizes, from, to, f, wide = .5) => { const s = Math.sign(to - from), gap = (Math.abs(to - from) - sizes.reduce((a, h) => a + h * wide, 0)) / (sizes.length - 1); let x = from; return sizes.map(h => { const q = f(x + s * h * wide / 2, h); x += s * (h * wide + gap); return q; }); }, fall = (n, a, b) => row(n, i => mix(a, b, i / (n - 1)));
  // A bell from below is an almond, and its lower edge is an arch between two points. Width and height 1, the mouth at y = 0.
  const shell = (n, stem) => { const g = [skin([[1, 0], [.78, 1]].map(([w, y]) => row(n, i => { const a = i / n * 2 * PI, c = Math.cos(a); return [w * c / 2, y || .15 * (1 - c * c), w * .36 * Math.sin(a)]; })), {}, { around: true }), k.at(k.mesh(new k.T.ShapeGeometry(new k.T.Shape(row(n, i => new k.T.Vector2(.39 * Math.cos(i / n * 2 * PI), .28 * Math.sin(i / n * 2 * PI))))).rotateX(-PI / 2)), 0, 1, 0)]; if (stem) g.push(k.at(k.mesh(new k.T.CylinderGeometry(.09, .13, .46, stem, 1, true)), 0, 1.22, 0)); return k.weld(k.group(g)); };
  // The order of the sizes as in the museum: the great bells grow from the corner to both ends, and the round bell hangs between four and five of them.
  // [x, z, turn, whole height, y of its top]: the bells of the short side look to +x.
  const put = ([a, z, turn, h, y], stem = 1.45) => { const b = h / stem, t = slant * (stem > 1 ? 1 : .3); return [[a + Math.sin(turn) * .16, y - h * Math.cos(t), z + Math.cos(turn) * .16], [0, turn, 0], [b * .72, b, b * .72], t]; }, lay = (g, list, hint, stem) => { const m = set(k, g, list.map(q => put(q, stem)), hint), o = new k.T.Object3D(), tip = new k.T.Matrix4(); list.forEach((q, i) => { const [pos, , size, t] = put(q, stem); o.position.set(...pos); o.rotation.set(0, q[2], 0); o.scale.set(1, 1, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix.multiply(tip.makeRotationX(-t)).scale(new k.T.Vector3(...size))); }); return m; };
  const round = 1.21, side = (y, h0) => (z, h) => [-X, z, PI / 2, h, y + h0 * h], back = (y, h0) => (x, h) => [x, z0, 0, h, y + h0 * h], long = line([1.3, 1.25, 1.2, 1.15, round, 1.1, 1.04, 1, .96, .92], X - .22, .55 - X, back(low, .16)), great = [...line([1.534, 1.45, 1.36], end - .2, z0 + .5, side(low, .16)), ...long.filter(q => q[3] !== round)], [bo] = long.find(q => q[3] === round);
  const middle = [...line(fall(10, .4, .56), end - .15, z0 + .3, side(mid, 0)), ...line([...fall(11, .72, .43), ...fall(12, .6, .35)], X - .16, .32 - X, back(mid, 0))], small = [...line(fall(6, .24, .28), end - .5, z0 + 1.12, side(2.6, 0), .7), ...line(fall(6, .28, .22), -.65, 1.05 - X, back(2.6, 0), .7), ...line(fall(7, .3, .204), X - .62, .75, back(2.6, 0), .7)];
  const studs = shell(8, 0), points = row(9, i => { const y = .52 + (i % 3) * .17, x = (Math.floor(i / 3) - 1) * .27, w = mix(1, .78, y); return k.at(k.mesh(new k.T.ConeGeometry(.055, .13, 3, 1, true).rotateX(PI / 2)), x * w, y, .36 * w * Math.sqrt(1 - (2 * x) ** 2) + .045); }); studs.geometry = k.weld(k.group(points)).geometry;
  const man = lathe(k, [[.2, 0], [.115, .36], [.18, .7], [.06, .8], [.09, .92], [.001, 1]], 5, {}), beam = (y, h, d) => [[2 * X + .1, h, d, 0, y, z0], [d, h, 2.97, -X, y, z0 + 1.46]], cap = (y, h) => [[.18, h + .03, .19, X + .02, y - .015, z0], [.19, h + .03, .18, -X, y - .015, end - .02], [.24, h + .03, .24, -X, y - .015, z0]];
  return k.group(lay(shell(8, 4), great, dark), lay(studs, great, shade(dark, .1)), lay(shell(6, 3), middle, M.bronze), lay(shell(6, 0), small, M.bronze, 1), k.at(k.cyl(.3, .27, .72, dark, 10), bo, .5, z0 + .17), k.at(k.cyl(.05, .05, .2, M.bronze, 5), bo, 1.22, z0 + .17),
    boxes(k, [...beam(low, .19, .13), ...beam(mid - .02, .17, .12), [2.9, .1, .08, -X + 2.2, 2.58, z0], [2.9, .1, .08, X - 1.8, 2.58, z0], [.08, .1, 1.75, -X, 2.58, z0 + 1.75], ...[-X + .9, -X + 3.4, .55, X - .5].map(x => [.06, .4, .06, x, 2.2, z0]), ...[1, 2.5].map(z => [.06, .4, .06, -X, 2.2, z0 + z])], M.lacquer),
    k.weld(k.group([[low + .06, .07, .069], [mid + .035, .06, .064]].flatMap(([y, h, d]) => [k.at(k.mesh(new k.T.PlaneGeometry(2 * X - .5, h)), .1, y, z0 + d), k.at(k.mesh(new k.T.PlaneGeometry(2.45, h).rotateY(PI / 2)), -X + d, y, z0 + 1.5)])), M.felt), boxes(k, [...cap(low, .19), ...cap(mid - .02, .17)], M.gold),
    k.many(man, [[X - .05, 0, z0, 0, 1.15, low, 1.15], [-X, 0, z0, 0, 1.15, low, 1.15], [-X, 0, end - .05, PI / 2, 1.15, low, 1.15], ...[[X - .05, z0], [-X, z0], [-X, end - .05]].map(([x, z]) => [x, low + .19, z, 0, .7, mid - low - .2, .7])], shade(M.bronze, .04)),
    ...sticks(k, hands, [[hands[0][0] - .08, 1.72, z0 - .02], [hands[1][0] + .1, 1.72, z0 - .02]], { r: .009, wood: M.walnut, head: [.022, .06], mat: M.walnut }));
}

/** Stones in the shape of an L in two rows on a painted frame, on the backs of two white geese, with birds on top. The thickness makes the note: the lower row grows to the left of the player, the upper row to the right. */
function pyeongyeong(k, hands) {
  const X = .76, rows = [.79, 1.15], red = shade(M.felt, .02), stone = k.extrude([[0, 0], [.167, -.186], [.1, -.246], [-.025, -.107], [-.151, -.158], [-.185, -.075]].reverse(), 1, {}).geometry.rotateY(PI / 2), at = rows.flatMap((y, r) => row(8, i => [(3.5 - i) * .178, y - .055, 0, 0, mix(.025, .06, (r * 8 + (r ? i : 7 - i)) / 15), 1, 1]));
  const head = k.extrude([[0, 0], [.1, .015], [.19, -.03], [.255, -.045], [.21, .02], [.18, .06], [.21, .1], [.13, .1], [.08, .13], [0, .11]], .06, {}), goose = lathe(k, [[.001, 0], [.1, .02], [.125, .09], [.08, .16], [.001, .185]], 10, {}), bird = k.weld(k.group(lathe(k, [[.03, 0], [.012, .02], [.028, .06], [.014, .1], [.018, .115], [.001, .13]], 6, {}), k.at(k.extrude([[-.014, .07], [.014, .07], [.032, .24], [0, .265], [-.032, .24]], .008, {}), 0, 0, -.03), k.extrude([[-.012, .05], [-.085, .12], [-.03, .09], [.03, .09], [.085, .12], [.012, .05]], .008, {})));
  return k.group(k.many(stone, at, shade(M.lightGrey, .02)), k.many(k.cyl(.016, .016, .075, {}, 5), at.map(q => [q[0], q[1] - .015, 0]), red), k.weld(k.group(beams(k, at.map(q => [[q[0] - .012, q[1] + .05, .022], [q[0] - .03, q[1] - .06, .03], .005]), {}, 4)), red),
    boxes(k, [...both(s => [[.05, 1.03, .05, s * X, .33, 0]]), ...rows.map(y => [2 * X, .045, .035, 0, y, 0]), [2 * X + .1, .03, .05, 0, 1.24, 0], [2 * X + .1, .03, .05, 0, 1.36, 0]], shade(M.varnish, -.12)), boxes(k, [[2 * X, .09, .02, 0, 1.27, 0]], M.paint), boxes(k, row(3, i => [.36, .035, .026, (i - 1) * .48, 1.297, 0]), M.ivory),
    k.at(k.extrude([[-X - .06, 0], [X + .06, 0], [X, .075], [X - .14, .125], [.14 - X, .125], [-X, .075]], .07, shade(M.paint, .16)), 0, 1.39, 0), boxes(k, row(5, i => [.07, .126, .074, (i - 2) * .15, 1.39, 0]), M.gold),
    k.weld(k.group(both(s => { const h = k.mesh(head.geometry); h.scale.x = s; return [k.at(k.group(h), s * (X + .03), 1.39, 0)]; })), shade(M.varnish, .06)), k.many(bird, row(5, i => [(i - 2) * .27, 1.514, 0]), shade(M.paint, .06)),
    beams(k, both(s => [[[s * (X + .255), 1.35, 0], [s * (X + .255), .62, 0], .003]]), red), k.many(k.mesh(new k.T.CylinderGeometry(.007, .025, .06, 5, 1, true)), both(s => row(7, i => [s * (X + .255), 1.27 - i * .095, 0])), shade(M.walnut, .1)),
    boxes(k, both(s => [[.22, .03, .4, s * X, 0, 0], [.17, .1, .34, s * X, .03, 0], [.21, .025, .39, s * X, .13, 0]]), shade(M.varnish, -.1)), k.many(goose, both(s => [[s * X, .155, -.01, 0, 1, 1, 1.45]]), M.white), k.weld(k.group(both(s => [k.at(k.ball(.052, {}, 10), s * X, .3, .135), k.bar([s * X, .25, .1], [s * X, .3, .135], .045, {}, 8)])), M.white), k.many(new k.T.ConeGeometry(.024, .06, 6).rotateX(PI / 2), both(s => [[s * X, .292, .205]]), M.felt),
    ...(() => { const h = hands[0], t = [at[3][0] - .03, .665, -.17], g = [k.bar([h[0], h[1], h[2] - .05], t, .0055, M.maple, 5), k.at(k.turn(k.at(k.cyl(.007, .014, .075, M.black, 8), 0, -.0375, 0), 0, 0, PI / 2), ...t)]; for (const o of g) o.traverse(m => { m.userData.held = true; }); return g; })());
}

/** The big mbira of the Shona, upright with the free ends of its keys down: two rows on the left, one on the right, the longest near the middle, and a hole for the little finger. */
function mbira(k) {
  const w = .15, h = .25, f = .013, plate = f + .0005, tine = skin([[-.42, 0], [-.42, .55], [-.95, .93], [-.6, 1]].map(([a, t]) => [[a * .0062, -t, 0], [-a * .0062, -t, 0]]), {}), key = (x, y, l, lean, lift, wide = 1) => [[x, y, f + lift], [-.055, 0, lean], [wide, l, 1]], hole = new k.T.Path().absellipse(w / 2 - .024, .044, .0115, .0115, 0, 2 * PI);
  const lowRow = row(7, i => key(-.066 + i * .0108, .238, mix(.155, .19, i / 6), -.085 + i * .0245, .009, 1.1)), upRow = row(6, i => key(-.0605 + i * .0108, .243, mix(.116, .144, i / 5), -.085 + i * .0275, .014, 1)), rightRow = row(9, i => key(.0125 + i * .006, .241, mix(.142, .096, i / 8), .004 + i * .03, .01, .72));
  return k.group(k.extrude([[-w / 2, .006], [.006 - w / 2, 0], [w / 2 - .006, 0], [w / 2, .006], [w / 2, h - .006], [w / 2 - .006, h], [.006 - w / 2, h], [-w / 2, h - .006]], 2 * f, shade(M.varnish, -.12), [hole]), k.at(k.box(w - .0005, .068, .006, shade(M.varnish, -.18)), 0, h - .07, f - .001), // the lower part is thinner
    set(k, tine, lowRow, shade(M.steel, -.2)), set(k, tine, upRow, shade(M.steel, -.34)), set(k, tine, rightRow, shade(M.steel, -.28)), beams(k, [[[-w / 2 - .006, h - .037, f + .021], [w / 2 + .006, h - .037, f + .021], .0032]], M.iron, 8), k.at(k.box(w + .004, .005, .012, M.iron), 0, h - .058, f + .001), k.many(new k.T.TorusGeometry(.0065, .0013, 4, 8).rotateY(PI / 2), row(5, i => [-.06 + i * .029, h - .037, f + .017]), M.copper),
    k.at(k.box(.1, .043, .0014, M.silver), -.0235, .004, plate), k.many(k.cyl(.0115, .009, .005, {}, 12).geometry.rotateX(PI / 2), [-.056, -.0235, .009].map(x => [x, .0255, plate + .0012]), M.nickel));
}

/** Seven chipped stones across two rails on a trestle. The numbers only make each stone uneven, the same way each time. */
function danDa(k, hands) {
  const n = 7, y = .8, bars = rank(n, [1.005, .688], [.143, .112], .062), X = .82, edge = (s, x) => s * mix(.17, .25, (x + X) / (2 * X)), rough = (a, b, c) => { const v = Math.sin(a * 12.9 + b * 78.2 + c * 37.7) * 43758.5; return v - Math.floor(v) - .5; };
  const stones = bars.map(q => { const g = skin(row(7, j => { const t = j / 6 * 2 - 1, wide = q.w / 2 * (Math.abs(t) === 1 ? .62 : Math.abs(t) > .6 ? .92 : 1), thick = mix(.031, .056, t * t) / 2; return [[-1, -.1], [-.7, .9], [.05, 1.1], [.75, .85], [1, 0], [.6, -.95], [-.6, -1]].map(([a, b], c) => [q.x + a * wide * (1 + .36 * rough(q.i, j, c)), y + .052 + b * thick * (1 + .5 * rough(c, q.i, j)), t * q.l / 2 + .03 * rough(j, c, q.i)]); }), {}, { around: true, ends: true }); g.geometry = g.geometry.toNonIndexed(); g.geometry.computeVertexNormals(); return k.at(k.mesh(g.geometry, shade(M.grey, .14 - .06 * (q.i % 3))), 0, 0, 0); });
  return k.group(stones, beams(k, [...both(s => [[[X, y, edge(s, X)], [-X, y, edge(s, -X)], .024], ...both(e => [[[e * (X - .1), y, edge(s, e * X)], [e * (X - .02), .006, edge(s, e * X) * 1.7], .021]])]), ...both(e => [[[e * (X - .05), .3, edge(-1, e * X) * 1.55], [e * (X - .05), .3, edge(1, e * X) * 1.55], .015]]), [[X - .05, .3, 0], [.05 - X, .3, 0], .015]], shade(M.cane, -.2), 7),
    k.many(k.cyl(.027, .027, .1, {}, 7).geometry.rotateZ(PI / 2).translate(.05, 0, 0), bars.flatMap(q => both(s => [[q.x, y, edge(s, q.x)]])), M.gut), ...sticks(k, hands, [hit(bars, 4, y + .1, 0), hit(bars, 2, y + .1, -.04)], { r: .008, head: [.024, .06], mat: M.maple }));
}

/** Ten tubes of bamboo side by side that rise from their open mouths. The hands clap in front of a mouth, and nothing touches the tubes. */
function klongPut(k) {
  const long = [1.2, 1.06, .95, .85, .76, 1.13, 1, .89, .72, .6], up = .16, y = .86, z = -.5, tubes = long.map((l, i) => ({ l, r: .036 - i * .0011, x: (4.5 - i) * .083 })), on1 = (d, h = 0) => [y + d * Math.sin(up) + h * Math.cos(up), z + d * Math.cos(up) - h * Math.sin(up)], X = .5, pole = (d, h) => { const [a, b] = on1(d, h); return [[X, a, b], [-X, a, b], .014]; }, post = (e, d) => { const [, b] = on1(d); return [[e * .46, 0, b], [e * .46, on1(d)[0] + .1, b], .022]; };
  const pipeOf = new k.T.CylinderGeometry(1, 1, 1, 10, 1, true).translate(0, .5, 0).rotateX(PI / 2), put = (d, l, q, r = q.r) => { const [a, b] = on1(d); return [[q.x, a, b], [-up, 0, 0], [r, r, l]]; };
  return k.group(set(k, pipeOf, tubes.map(q => put(0, q.l, q)), shade(M.cane, -.14)), set(k, disc(k, 10, true), tubes.map(q => put(.02, 1, q, q.r * .99)), M.hollow), set(k, disc(k, 10, true), tubes.map(q => put(q.l - .003, 1, q, q.r * .99)), shade(M.cane, -.2)), set(k, pipeOf, tubes.flatMap(q => [.34, .74].map(f => put(q.l * f, .01, q, q.r + .0025))), shade(M.cane, -.5)),
    beams(k, [pole(.05, -.052), pole(.55, -.052), ...both(e => [post(e, .05), post(e, .55), [[e * .46, .3, on1(.05)[1]], [e * .46, .3, on1(.55)[1]], .013]]), [[-.46, .22, on1(.05)[1]], [.46, .22, on1(.05)[1]], .013], [[-.46, .22, on1(.55)[1]], [.46, .22, on1(.55)[1]], .013]], shade(M.cane, -.28), 7),
    set(k, pipeOf, tubes.flatMap(q => [.043, .543].map(d => put(d, .014, q, q.r + .002))), M.leather));
}

/** The ring of 21 tuned drums: a golden fence around the player, and the drums hang inside it with their skins up. */
function patWaing(k) {
  const n = 21, R = .673, top = .56, drums = row(n, i => { const t = i / (n - 1), a = mix(1, -1, t ** .86) * 2.86, d = mix(.216, .089, t ** .9), q = R - .045 - d / 2; return [Math.sin(a) * q, top, Math.cos(a) * q, a, d / 2, mix(.406, .203, t), d / 2]; }), gold = M.gold;
  return k.group(lathe(k, [[R - .03, .02], [R, .02], [R, .075], [R - .014, .085], [R - .014, .5], [R, .51], [R, .555], [R - .03, .555]], 32, gold), k.at(k.washer(R + .002, R - .04, .02, shade(M.varnish, -.1), 32), 0, 0, 0),
    k.many(k.box(.05, .41, .02), row(8, i => { const a = i * PI / 4 + PI / 8; return [Math.sin(a) * (R - .012), .09, Math.cos(a) * (R - .012), a]; }), shade(gold, -.12)), k.many(new k.T.CircleGeometry(1, 4), row(8, i => [[-.2, .295, .03], [0, .295, .05], [.2, .295, .03]].map(([u, y, r]) => { const a = i * PI / 4 + u; return [Math.sin(a) * (R - .003), y, Math.cos(a) * (R - .003), a, r]; })).flat(), M.paint), // plain diamonds for the colored glass
    k.many(new k.T.ConeGeometry(.018, .08, 4, 1, true).translate(0, .04, 0), row(36, i => { const a = i / 36 * 2 * PI; return [Math.sin(a) * (R - .015), .555, Math.cos(a) * (R - .015), a]; }), shade(M.felt, .02)),
    k.many(lathe(k, [[.6, -1], [.94, -.55], [1, -.06], [1.04, 0]], 9, {}), drums, shade(M.varnish, -.16)), k.many(disc(k, 9), drums.map(([x, y, z, a, r]) => [x, y + .001, z, a, r * 1.03]), M.skin), k.many(disc(k, 6), drums.map(([x, y, z, a, r]) => [x, y + .003, z, a, r * .45]), M.black));
}

/** Three tubes of bamboo that hang loose in a light frame. Each has a round foot with two teeth in a slot of the bottom rail, and an open tongue above. */
function angklung(k) {
  const tubes = [[-.085, .485, .02], [.018, .284, .0175], [.092, .169, .015]], posts = [[-.122, .512], [-.045, .47], [.052, .33], [.122, .235]], cane = M.cane, base = .022, half = new k.T.CylinderGeometry(1, 1, 1, 7, 1, true, PI / 2, PI).translate(0, .5, 0), full = new k.T.CylinderGeometry(1, 1, 1, 9, 1, true).translate(0, .5, 0), rails = [[-.13, .13, .2], [-.13, .062, .3], [-.13, -.035, .44]], tie = [...posts.map(([x]) => [x, base + .012]), ...rails.flatMap(([a, b, y]) => posts.filter(([x, h]) => x >= a && x <= b && h > y).map(([x]) => [x, y - .012]))];
  const foot = base + .021;
  return k.group(k.at(k.turn(k.at(k.cyl(base, base, .27, shade(cane, -.12), 10), 0, -.135, 0), 0, 0, PI / 2), 0, base, 0), k.many(k.box(1, .004, .012), tubes.map(([x, , r]) => [x, 2 * base - .002, 0, 0, r * 3.4]), M.hollow),
    k.many(full, tubes.map(([x, l, r]) => [x, foot + .008, 0, 0, r, l * .27, r]), cane), k.many(disc(k, 9), tubes.map(([x, l, r]) => [x, foot + .009, 0, 0, r]), shade(cane, -.3)), k.many(half, tubes.map(([x, l, r]) => [x, foot + .008 + l * .27, 0, 0, r, l * .73, r]), cane), k.many(k.box(.006, .016, .008), tubes.flatMap(([x, , r]) => both(s => [[x + s * r * .8, foot - .007, 0]])), shade(cane, -.2)),
    beams(k, posts.map(([x, h]) => [[x, base, -.024], [x, h, -.024], .0045]), shade(cane, -.2), 6), beams(k, rails.map(([a, b, y]) => [[a, y, -.0155], [b, y, -.0155], .004]), shade(cane, -.05), 6), k.many(k.cyl(.0075, .0075, .02, {}, 6), tie.map(([x, y]) => [x, y, -.021]), M.leather));
}

/** Where an instrument is in the hands of its player. turn: first. meet: a point of the instrument, and where it is then. hands: points of the instrument. */
function play(how, turn, [meet, to], hands, more) { const q = new T.Quaternion().setFromEuler(new T.Euler(...turn)), go = p => new T.Vector3(...p).applyQuaternion(q), at = new T.Vector3(...to).sub(go(meet)); return { how, turn, at: at.toArray(), hands: hands.map(p => go(p).add(at).toArray()), ...more }; }
/** The other way: a point beside the player as a point of the instrument, for a stick that begins in the hand. */
const own = ({ turn, at }) => p => new T.Vector3(...p).sub(new T.Vector3(...at)).applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...turn)).invert()).toArray();
/** The mouth, a little before the face. */
const lips = (how, out = .008) => { const [x, y, z] = BODY[how].mouth; return [x, y, z + out]; };
const held = list => { for (const o of list) o.traverse(m => { m.userData.held = true; }); return list; };

/** A bow with one wire and a gourd on its outer side, at +x, with the opening away from the wood. long: the wire. sag: how far the wood bends away. g: the gourd as { y, r, deep, open }. pinch: how far a loop pulls the wire to the wood there. The wire is at x = -mid, so that the whole stands over the middle. */
function bow(k, { long, sag, r, wood, wire, g, pinch = 0, gourd, mid }) {
  const x = y => 4 * sag * y / long * (1 - y / long) - mid, stave = pipe(row(15, i => { const y = mix(.005, long, i / 14); return [x(y), y, 0]; }), t => r * (1 - .25 * t), wood, { sides: 7 }), out = x(g.y) + r, tilt = Math.atan(4 * sag / long * (1 - 2 * g.y / long)), body = k.at(k.turn(k.group(lathe(k, [[.001, 0], [.55, .06], [.92, .3], [1, .52], [.88, .8], [g.open / g.r, 1]].map(([a, b]) => [a * g.r, b * g.deep]), 16, gourd), k.at(patch(k, 16, g.open * .99), 0, g.deep * .985, 0)), 0, 0, -PI / 2 + tilt * .4), out, g.y, 0);
  return { x, out, stave, body, wire: beams(k, [[[-mid - r * .6, .012, 0], [pinch - mid, g.y, 0], .0014], [[pinch - mid, g.y, 0], [-mid - r * .5, long - .004, 0], .0014]], wire, 5) };
}
/** The berimbau: a loop of cord holds the gourd and pulls the wire to the wood. The right hand has the stick and the rattle, the left hand the coin. */
const BERIMBAU = play('stand', [0, PI / 2 + .25, 0], [[-.1, .23, .05], [.11, 1.06, .385]], [], { hands: [[-.16, 1.15, .4], [.1, 1.12, .335]] }), berimbau = k => {
  const L = 1.36, m = .1, b = bow(k, { long: L, mid: m, sag: .14, r: .0125, wood: M.boxwood, wire: M.steel, g: { y: .21, r: .073, deep: .125, open: .042 }, pinch: .035, gourd: M.varnish }), to = p => { const [x, y, z] = own(BERIMBAU)(p); return [x, y, z - .05]; }, h = to(BERIMBAU.hands[0]), tip = [-m, .42, 0], v = f => h.map((q, i) => mix(q, tip[i], f)), rattle = to([-.185, 1.07, .4]);
  return k.at(k.group(b.stave, b.body, b.wire, k.weld(k.group([.62, .67, .95, 1, 1.05].map(y => { const e = .004; return pipe([[b.x(y - e * 2), y - e * 2, 0], [b.x(y + e * 2), y + e * 2, 0]], .0128, {}, { sides: 7 }); })), M.felt), k.at(k.cyl(.0135, .0135, .007, M.leather, 10), -m, L - .004, 0), beams(k, [[[-m - .01, .004, 0], [-m - .008, .03, 0], .0045], ...row(4, i => [[b.x(.05 + i * .008) - .014, .05 + i * .008, 0], [b.x(.05 + i * .008) + .014, .052 + i * .008, 0], .0135])], M.gut, 6),
    k.weld(k.group(both(s => [k.tube([[b.out + .018, .21, 0], [b.x(.21), .214 + s * .004, s * .016], [.035 - m, .214 + s * .004, s * .006], [.03 - m, .214, 0]], .0025, {}, 10, 5)])), M.gut),
    ...held([k.bar(v(-.12), v(1.12), .0035, M.maple, 6), k.at(k.turn(k.cyl(.016, .016, .003, M.brass, 12), 0, 0, PI / 2), .016 - m, .345, .004), k.at(lathe(k, [[.001, 0], [.034, 0], [.036, .02], [.03, .055], [.014, .1], [.001, .106]], 12, M.cane), rattle[0], rattle[1] - .075, rattle[2]), k.at(k.turn(k.mesh(new k.T.TorusGeometry(.016, .003, 5, 10), M.cane), 0, .6, 0), rattle[0], rattle[1] + .04, rattle[2])])), 0, 0, .05); // the whole with the stick stands over the middle
};
/** The uhadi of the Xhosa: a large gourd near the lower end, a ring of cloth between it and the wood, and nothing between the wire and the wood. */
const UHADI = play('stand', [0, PI / 2 + .3, 0], [[-.13, .28, 0], [.12, 1.2, .43]], [], { hands: [[-.13, 1.02, .46], [.115, .985, .4]] }), uhadi = k => {
  const L = 1.25, m = .13, b = bow(k, { long: L, mid: m, sag: .12, r: .011, wood: M.varnish, wire: M.brass, g: { y: .28, r: .1, deep: .175, open: .052 }, gourd: M.pear }), to = own(UHADI), h = to(UHADI.hands[0]), tip = [-m, .2, 0], v = f => h.map((q, i) => mix(q, tip[i], f));
  return k.group(b.stave, k.at(b.body, b.body.position.x + .016, .28, 0), b.wire, k.at(k.turn(k.at(k.cyl(.026, .026, .022, M.hammer, 12), 0, -.002, 0), 0, 0, -PI / 2), b.out - .002, .28, 0), beams(k, [.02, L - .03].flatMap(y => row(3, i => [[b.x(y) - .011, y + i * .005, 0], [b.x(y) + .011, y + i * .005, 0], .0118])), M.brass, 6),
    k.weld(k.group(both(s => [k.tube([[b.out + .03, .28, s * .02], [b.x(.28), .28 + s * .01, s * .014], [b.x(.28) - .013, .28, 0]], .0025, {}, 8, 5)])), M.gut), ...held([k.bar(v(-.1), v(1.25), .0022, M.cane, 5)]));
};
/** The lesiba: a straight stick, a wire along it, and at the end near the mouth a flat leaf of quill in line with the wire. */
const lesiba = k => { const L = 1.17, r = .0095, q = L - .035; return k.group(k.cyl(r * .8, r, L, M.pear, 9), k.bar([0, .035, r * .95], [0, q - .05, r + .006], .0011, M.copper, 4), k.many(k.cyl(r * 1.08, r * 1.08, .0035, {}, 9), row(5, i => [0, .028 + i * .005, 0]), M.copper), k.many(k.cyl(r * 1.1, r * 1.1, .012, {}, 9), [.4, .78].map(y => [0, y, 0]), M.brass),
  skin([[0, .0016], [.012, .006], [.03, .0074], [.044, .0052], [.05, .002]].map(([d, w]) => [-1, 0, 1].map(e => [e * w, q - .05 + d, r + .006 - Math.abs(e) * .0008])), M.white), k.bar([0, q - .003, r * .4], [0, q + .004, r + .0085], .003, shade(M.pear, -.25), 5)); };

/** Straight pipes from their upper end down, in one plane. A cane with its knots: [top, bottom, radius], and the places of the knots. */
const cane = (k, [x0, y0, z0 = 0], [x1, y1, z1 = 0], r, hint, knots = [], dark = -.35) => { const a = [x0, y0, z0], b = [x1, y1, z1], at = f => a.map((v, i) => mix(v, b[i], f)), l = Math.hypot(x1 - x0, y1 - y0, z1 - z0), e = .0025 / l; return [k.bar(a, b, r, hint, 10), knots.length && k.weld(k.group(knots.map(f => k.bar(at(f - e), at(f + e), r * 1.09, {}, 10))), shade(hint, dark))]; };
/** Finger holes on the front of a straight pipe, as dark patches that lie on the round. w, h: half the size. */
const holes = (k, a, b, r, list, w, h = w) => { const s = Math.atan2(b[0] - a[0], a[1] - b[1]); return set(k, new k.T.CircleGeometry(1, 8), list.map(f => [[mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2] || 0, b[2] || 0, f) + r * Math.sqrt(1 - Math.min(.8, w / r) ** 2) + r * .13], [0, 0, s], [w, h, 1]]), M.hollow); };
/** The small reed of a cane pipe: a thin tube with a tongue that a slit cuts free, and dark wax on it. */
const reed = (k, a, b, r) => { const at = f => a.map((v, i) => mix(v, b[i], f)), z = r * .75, up = ([x, y, c]) => [x, y, c + z]; return [k.bar(a, b, r, M.cane, 8), k.bar(up(at(.18)), up(at(.78)), r * .45, shade(M.cane, -.12), 4), k.bar(up(at(.16)), up(at(.3)), r * .62, M.black, 6)]; };

/** The launeddas from the front: the long drone with a melody pipe tied to it goes to the player's left, the loose pipe to the right. */
function launeddas(k) {
  const H = .775, dir = (a, l) => [Math.sin(a) * l, H - Math.cos(a) * l, 0], put = (a, x, l) => { const [p, q] = dir(a, l); return [p + x, q, 0]; }, A = .1, B = -.3, tan = M.cane, tum = l => put(A, .004, l), man = l => { const [p, q] = put(A, -.0125, l); return [p, q, .006]; }, right = l => put(B, -.012, l), dark = M.black;
  const ties = (f, r, list) => list.map(([a, b]) => k.bar(f(a), f(b), r, {}, 10));
  return k.group(...reed(k, tum(0), tum(.06), .0048), ...reed(k, man(.003), man(.06), .004), ...reed(k, right(.003), right(.058), .0038), ...cane(k, tum(.056), tum(.33), .0088, shade(tan, -.04), [.45]), ...cane(k, tum(.33), tum(.6), .0099, tan, [.5]), ...cane(k, tum(.6), tum(.778), .0092, shade(tan, -.04), [.55]), ...cane(k, man(.055), man(.38), .006, shade(tan, .04), [.5]), ...cane(k, right(.054), right(.36), .0052, shade(tan, .04), [.52]),
    k.weld(k.group(ties(tum, .0108, [[.322, .345], [.594, .61]]), ties(man, .007, [[.052, .066]]), ties(right, .0063, [[.05, .066]]), ties(l => tum(l).map((v, i) => (v + man(l)[i]) / 2), .0142, [[.064, .1], [.35, .362]])), dark),
    holes(k, man(.055), man(.38), .006, [.34, .43, .52, .61], .0022, .0035), holes(k, right(.054), right(.36), .0052, [.32, .41, .5, .59], .002, .0034), holes(k, man(.055), man(.38), .006, [.84], .002, .017), holes(k, right(.054), right(.36), .0052, [.83], .0019, .016));
}

/** The pungi: the neck of the gourd at the lips, its round belly, and two cane pipes in wax. The pipe on the player's right has the holes. */
function pungi(k) {
  const bend = t => .012 * t * t, body = pipe([[0, .196], [0, .206], [0, .222], [0, .24], [0, .262], [0, .28], [0, .296], [.001, .312], [.002, .34], [.005, .38], [.009, .42], [.012, .445]].map(([x, y]) => [x, y, 0]), t => { const list = [[0, .012], [.05, .026], [.1, .038], [.18, .0465], [.27, .0475], [.35, .042], [.42, .03], [.48, .0195], [.58, .014], [.75, .0115], [.9, .0105], [1, .0095]]; let i = 1; while (i < list.length - 1 && t > list[i][0]) i++; const [a, b] = [list[i - 1], list[i]]; return mix(a[1], b[1], (t - a[0]) / (b[0] - a[0])); }, shade(M.varnish, .14), { sides: 16 });
  const hoop = (y, r, h = .006) => k.at(k.cyl(r, r, h, {}, 14), y > .31 ? bend((y - .31) / .135) : 0, y - h / 2, 0), R = -.0095, L = .0095;
  return k.group(body, k.weld(k.group(hoop(.318, .0195), hoop(.35, .0148), hoop(.385, .0132)), M.felt), k.weld(k.group(hoop(.33, .0172, .009), hoop(.437, .0125, .01)), M.gold), k.many(k.ball(.005, {}, 6), row(9, i => { const a = i / 9 * 2 * PI; return [Math.sin(a) * .0455, .252, Math.cos(a) * .0455]; }), M.ivory),
    k.at(lathe(k, [[.016, 0], [.022, .008], [.024, .022], [.001, .03]], 12, M.black), 0, .178, 0), ...cane(k, [R, .19, 0], [R, .004, 0], .0085, M.cane, [.52]), ...cane(k, [L, .19, 0], [L, 0, 0], .0085, shade(M.cane, -.1), [.45]), holes(k, [R, .19, 0], [R, .004, 0], .0085, row(7, i => .24 + i * .105), .0032), k.weld(k.group([.045, .16].map(y => k.at(k.slab(.037, .006, .02, .0095, {}, 3), 0, y, 0))), M.felt));
}

/** The hulusi: a gourd with its neck up, the long pipe with the holes in the middle, and a shorter drone on each side. */
function hulusi(k) {
  const top = .455, wood = M.pear, end = [-.0205, .0205], low = [top - .28, top - .125];
  return k.group(k.at(lathe(k, [[.001, 0], [.026, .004], [.044, .022], [.05, .045], [.046, .068], [.032, .09], [.0235, .104], [.026, .118], [.029, .134], [.025, .152], [.013, .166], [.001, .168]], 18, M.boxwood), 0, top - .012, 0), k.at(lathe(k, [[.011, 0], [.0095, .012], [.006, .05], [.0045, .056], [.001, .056]], 10, M.ivory), 0, top + .15, 0),
    ...cane(k, [0, top, 0], [0, 0, 0], .0125, wood, [.3, .62]), ...cane(k, [end[0], top, 0], [end[0], low[0], 0], .0085, shade(wood, -.12), [.45]), ...cane(k, [end[1], top, 0], [end[1], low[1], 0], .0085, shade(wood, -.12), [.55]), holes(k, [0, top, 0], [0, 0, 0], .0125, [.24, .33, .42, .54, .63, .72], .0042), k.weld(k.group(k.at(k.cyl(.0145, .0145, .014, {}, 12), 0, 0, 0), ...end.map((x, i) => k.at(k.cyl(.0098, .0098, .012, {}, 10), x, low[i] - .006, 0))), M.ivory), // the plugs
    k.weld(k.group([[top - .02, .064], [top - .105, .064], [top - .25, -.0445]].map(([y, w]) => k.at(k.slab(Math.abs(w), .011, .029, .0135, {}, 4), w < 0 ? -.01 : 0, y, 0))), shade(M.leather, -.2)), beams(k, [[[.0, .1, .013], [.012, .075, .018], .0012]], M.felt), k.at(k.ball(.0075, M.felt, 8), .013, .07, .018), k.at(lathe(k, [[.009, 0], [.0085, .045], [.002, .05]], 9, M.felt), .014, .012, .018));
}

/** The sho: 17 thin pipes in a circle whose tops make two raised wings, in a small lacquer cup with its mouthpiece to the player. */
function sho(k) {
  const foot = .046, ring = .0265, tops = [.181, .2, .235, .285, .454, .44, .33, .25, .215], pipes = row(17, i => { const a = (i + .5) / 18 * 2 * PI, j = Math.min(i, 17 - i); return [Math.sin(a) * ring, foot - .006, Math.cos(a) * ring, a, 1, tops[j % 9], 1]; }), lacquer = M.lacquer, tan = shade(M.pear, -.08);
  return k.group(lathe(k, [[.001, 0], [.012, .003], [.026, .014], [.0345, .03], [.035, .044], [.033, .052], [.001, .053]], 18, lacquer), k.at(k.cyl(.0352, .0352, .0035, M.silver, 18), 0, .0405, 0), k.many(k.cyl(.0049, .0049, 1, {}, 7), pipes, tan), k.many(k.cyl(.0053, .0053, .003, {}, 7), pipes.flatMap(([x, y, z, , , h]) => [y + .115, y + h * .74, y + h - .004].filter(v => v < y + h).map(v => [x, v, z])), shade(tan, -.25)),
    k.at(k.washer(ring + .0072, ring + .0052, .009, M.silver, 20), 0, foot + .135, 0), k.many(new k.T.CircleGeometry(.0017, 6), pipes.map(([x, , z, a], i) => [x * 1.2, foot + .02 + (i % 2) * .004, z * 1.2, a]), M.hollow), k.at(k.box(.026, .021, .024, lacquer), 0, .017, -.043), k.at(k.box(.029, .024, .0035, M.silver), 0, .0155, -.0567), k.at(k.box(.016, .009, .0008, M.hollow), 0, .023, -.0588));
}

/** The arghul: a short pipe with six holes beside a long one without holes, which grows with extra pieces. Rings of waxed thread tie them. */
function arghul(k) {
  const H = .98, s = -.0098, l = .0098, tan = M.cane, tie = M.leather, band = (y, h, x = 0, w = .042) => (x ? k.at(k.cyl(.0112, .0112, h, {}, 10), x, y, 0) : k.at(k.slab(w, h, .0225, .011, {}, 4), 0, y, 0));
  return k.group(...reed(k, [s, H - .004, 0], [s, H - .066, 0], .0048), ...reed(k, [l, H, 0], [l, H - .066, 0], .0048), ...cane(k, [s, H - .06, 0], [s, H - .435, 0], .0092, tan, [.18, .86]), ...cane(k, [l, H - .06, 0], [l, H - .555, 0], .0095, shade(tan, -.05), [.3, .72]), ...cane(k, [l, H - .54, 0], [l, H - .78, 0], .0085, tan, [.55]), ...cane(k, [l, H - .77, 0], [l, 0, 0], .0094, shade(tan, -.05), [.6]),
    holes(k, [s, H - .06, 0], [s, H - .435, 0], .0092, row(6, i => .3 + i * .1), .0034), k.weld(k.group([.07, .085, .135, .335, .415].map(d => band(H - d, .009)), band(H - .555, .016, l), band(H - .785, .016, l), band(.004, .008, l)), tie), k.weld(k.group([[.55, .775], [.785, .93]].map(([a, b]) => k.tube([[l, H - a, .011], [l + .03, H - mix(a, b, .4), .016], [l + .022, H - mix(a, b, .75), .014], [l, H - b, .0105]], .0009, {}, 12, 4))), tie)); // loose threads keep the pieces together
}

/** The khaen from its broad side: two rows of eight pipes through a small round box of wood. The longest pair and the blow hole are at -x, which the player has at the mouth. */
function khaen(k) {
  const n = 8, d = .0136, y = .335, x = i => (i - 3.5) * d, top = i => (i ? mix(.985, .737, (i - 1) / 6) : 1.029), foot = i => i * .0035, pipes = row(n, i => both(s => [[x(i), foot(i), s * .0072, 0, 1, top(i) - foot(i), 1]])).flat(), tan = M.cane, strap = (at, h, a = 0) => k.at(k.slab((n - a) * d + .005, h, .0295, .008, {}, 3), a * d / 2, at, 0);
  return k.group(k.many(k.cyl(.0063, .0063, 1, {}, 7), pipes, tan), k.many(new k.T.CylinderGeometry(.0068, .0068, .003, 7, 1, true), pipes.flatMap(([a, b, c, , , h], i) => [.18, .57 + .02 * (i % 4), .86].map(f => [a, b + h * f, c])), shade(tan, -.3)),
    k.at(k.turn(k.at(lathe(k, [[.009, 0], [.0145, .002], [.0185, .012], [.0265, .035], [.03, .065], [.03, .115], [.024, .145], [.012, .158], [.009, .163], [.012, .17], [.009, .178], [.001, .179]], 14, M.varnish), 0, -.094, 0), 0, 0, -PI / 2), 0, y, 0), k.at(k.turn(patch(k, 12, .0085), 0, 0, PI / 2), -.0945, y, 0),
    k.weld(k.group(strap(y + .021, .014), strap(y - .035, .014)), M.black), k.weld(k.group(strap(.06, .009), strap(.16, .006), strap(.6, .008), strap(.74, .007, 1)), shade(M.gut, -.25)), k.many(new k.T.CircleGeometry(.0019, 6), both(s => row(n, i => [x(i), y + .055 + (i % 3) * .006, s * .0138, s < 0 ? PI : 0])), M.hollow));
}

export default {
  berimbau: { make: berimbau, hold: BERIMBAU },
  uhadi: { make: uhadi, hold: UHADI },
  lesiba: { make: lesiba, hold: play('stand', [-PI / 2 + .06, 0, .3], [[0, 1.11, .0155], lips('stand', .022)], [[-.03, 1.115, .02], [.03, 1.05, -.012]], { elbows: [[-1, -.5, .1], [1, -.5, .1]] }) },
  launeddas: { make: launeddas, hold: play('stand', [-.87, 0, 0], [[0, .765, 0], lips('stand')], [[-.085, .57, .025], [.025, .545, .028]], { elbows: [[-1, -.6, 0], [1, -.6, 0]] }) },
  pungi: { make: pungi, hold: play('floor', [-.7, 0, 0], [[.012, .44, 0], lips('floor')], [[-.034, .13, .012], [.034, .09, .012]], { elbows: [[-1, -.6, 0], [1, -.6, 0]] }) },
  hulusi: { make: hulusi, hold: play('stand', [-.3, 0, 0], [[0, .655, 0], lips('stand')], [[-.038, .16, .012], [.04, .31, .012]]) },
  sho: { make: sho, hold: play('floor', [.04, 0, 0], [[0, .027, -.057], lips('floor')], [[-.052, .035, .012], [.052, .035, .012]], { elbows: [[-1, -.35, .1], [1, -.35, .1]] }) },
  arghul: { make: arghul, hold: play('stand', [-.5, 0, 0], [[0, .965, 0], lips('stand')], [[-.03, .765, .012], [.036, .66, .012]], { elbows: [[-1, -.6, 0], [1, -.6, 0]] }) },
  khaen: { make: khaen, hold: play('stand', [.17, -PI / 2, 0], [[-.0945, .335, 0], lips('stand', .002)], [[.01, .335, -.052], [.01, .335, .052]], { elbows: [[-1, -.6, .1], [1, -.6, .1]] }) },
  bianzhong: on('stand', 2.1, [[-.75, 1.5, -1.88], [-.31, 1.5, -1.88]], bianzhong, { x: .53 }),
  pyeongyeong: on('sit', .46, [[-.13, .72, -.3], [.24, .62, -.36]], pyeongyeong),
  mbira: { make: mbira, hold: { how: 'sit', turn: [1.2, PI, 0], at: [0, .7, .2], hands: [[-.092, .735, .285], [.092, .735, .285]], elbows: [[-1, -.8, -.2], [1, -.8, -.2]] } },
  'dan-da': on('stand', .62, [[-.2, 1.05, -.28], [.2, 1.05, -.3]], danDa),
  'k-long-put': { make: klongPut, hold: { how: 'stand', at: [0, 0, .86], hands: [[-.045, .87, .25], [.045, .87, .25]], elbows: [[-1, -.2, -.3], [1, -.2, -.3]] } },
  'pat-waing': { make: patWaing, hold: { how: 'floor', hands: [[-.27, .6, .4], [.31, .6, .38]] } },
  angklung: { make: angklung, hold: { how: 'stand', at: [-.02, .93, .3], hands: [[-.165, .952, .3], [.03, 1.23, .285]] } },
  'marimba-de-chonta': on('stand', .46, [[-.2, 1.11, -.2], [.2, 1.11, -.22]], chonta),
  marimbula: { make: marimbula, hold: { how: 'sit', bench: true, hands: [[-.075, .47, .235], [.075, .47, .235]], elbows: [[-1, -.2, .1], [1, -.2, .1]] } },
  handpan: { make: handpan, hold: { how: 'floor', at: [0, .075, .41], hands: [[-.15, .297, .36], [.13, .31, .44]] } },
  'cristal-baschet': { make: cristal, hold: { how: 'sit', at: [0, 0, .74], hands: [[-.2, .84, .36], [.17, .84, .34]] } },
  'jal-tarang': on('floor', .3, [[-.23, .27, -.02], [.24, .29, -.02]], jalTarang),
  santur: on('sit', .37, [[-.17, .8, -.16], [.14, .8, -.18]], santur),
  balafon: on('floor', .52, [[-.17, .33, -.24], [.17, .33, -.24]], balafon),
  timbila: on('floor', .58, [[-.15, .4, -.3], [.17, .4, -.3]], timbila),
  'marimba-de-tecomates': on('sit', .43, [[-.19, .68, -.19], [.22, .68, -.19]], tecomates),
  kulintang: on('sit', .4, [[-.24, .7, -.17], [.24, .7, -.17]], kulintang),
  bonang: on('floor', .58, [[-.2, .39, -.22], [.2, .385, -.3]], bonang),
  saron: on('floor', .43, [[-.17, .33, -.12], [.13, .235, -.115]], saron),
  gender: on('floor', .42, [[-.17, .6, -.19], [.17, .6, -.19]], gender),
  'ranat-ek': on('floor', .47, [[-.21, .46, -.23], [.21, .46, -.23]], ranatEk),
};
