// Small models of the clarinets, the saxophones and the free reeds that a player blows. Units are meters, measures in the tables are in millimeters. Each stands upright on y = 0.
// A bent instrument lies in the plane z = 0 with the mouthpiece at -x and the bell at +x: its profile is what one knows it by. play() turns it to the player.
import { T, mergeGeometries } from '../../core/kit.js';
import { M, shade } from '../../core/materials.js';
import { BODY } from '../build/player.js';
import { arc, long, pipe, skin, smooth } from '../build/shapes.js';

const mm = v => v / 1000, RAD = Math.PI / 180, mix = (a, b, t) => a + (b - a) * t, P = ([x, y, z = 0]) => [mm(x), mm(y), mm(z)];
/** A value at a place from pairs [[place, value], ...] in rising order. */
const steps = pairs => x => { let i = 1; while (i < pairs.length - 1 && x > pairs[i][0]) i++; const [a, p] = pairs[i - 1], [b, q] = pairs[i]; return mix(p, q, Math.min(1, Math.max(0, (x - a) / (b - a)))); };
/** A tube along points in millimeters. r: pairs [share of the length, radius]. */
function hose(pts, r, hint, more) { const at = [0], R = steps(r); for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + long([pts[i - 1], pts[i]].map(P))); return pipe(pts.map(P), t => mm(R(at[Math.round(t * (pts.length - 1))] / at.at(-1))), hint, { sides: 12, ...more }); }
/** A smooth path through points in millimeters, as n + 1 points. */
const fine = (pts, n) => smooth(pts.map(([x, y]) => [x, y, 0]), n).map(p => p.toArray());
/** Parallel runs of a folded tube with half circles between them. runs: [x, from y, to y, how far the bend after it goes behind the other tubes, z]. */
const folded = (runs, n = 6) => runs.flatMap(([x, a, b, back = 0, z = 0], i) => { const next = runs[i + 1], line = [[x, a, z], [x, b, z]]; if (!next) return line; const c = (x + next[0]) / 2, q = (next[0] - x) / 2, s = Math.sign(b - a); return [...line, ...Array.from({ length: n - 1 }, (_, j) => { const w = (j + 1) / n * Math.PI; return [c - q * Math.cos(w), b + s * Math.abs(q) * Math.sin(w), mix(z, next[4] || 0, (j + 1) / n) - back * Math.sin(w)]; })]; });
/** Moves an object that hangs from 0 along -y, with its front to +z: its top to a point, its axis along a direction, its front to a side. */
function aim(o, at, along, front) { const y = new T.Vector3(...along).normalize().negate(), x = y.clone().cross(new T.Vector3(...front)).normalize(); o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, x.clone().cross(y))); o.position.set(...P(at)); return o; }

/** A mouthpiece with its tip at 0 and its slope to +z. L: its visible length, r: its radius at the lower end. The reed lies on the flat back. */
function mouthpiece(k, { L, r, wood = M.black, metal = M.silver, twine = false }) {
  const flat = -.72 * r, rows = [[0, .62, -.5], [.18, .8, .1], [.44, .96, 1], [.5, 1, 1], [1, 1.04, 1.1]].map(([u, w, top]) => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 2 * Math.PI; return P([Math.sin(a) * r * w, -u * L, Math.max(flat, Math.min(top * r, Math.cos(a) * r * w))]); }));
  const hoops = twine ? k.many(k.cyl(mm(r * 1.13), mm(r * 1.13), mm(2.2), {}, 10), [0, 1, 2, 3].map(i => [0, mm(-L * .8 + i * 4.2), 0]), M.leather) : k.weld(k.group(k.at(k.cyl(mm(r * 1.12), mm(r * 1.12), mm(L * .26), {}, 10), 0, mm(-L * .78), 0), ...[.6, .7].map(u => k.bar(P([-r * .75, -L * u, -r * 1.35]), P([r * .9, -L * u, -r * 1.35]), .0018, {}, 5))), metal);
  return k.group(skin(rows, wood, { around: true, ends: true }), k.at(k.box(mm(r * 1.16), mm(L * .84), mm(2.4), M.cane), 0, mm(-L * .85), mm(flat - 1.3)), hoops);
}

/** A flat round cup of radius 1 and height 1 that faces +z. No back: it always lies on a tube. */
const cup = (sides = 10) => mergeGeometries([new T.CylinderGeometry(.92, 1, 1, sides, 1, true).translate(0, .5, 0).rotateX(Math.PI / 2), new T.CircleGeometry(.92, sides).translate(0, 0, 1)].map(g => g.toNonIndexed()));
/**
 * Key work on an upright tube around x, z = 0. R: y => radius of the tube. A place is [y, angle]: 0 degrees is the front (+z), 90 is +x.
 * pads: [y, angle, radius], rings: finger holes with a ring, pearls: finger buttons, rods: [y, y, angle, height above the tube], levers: [y, angle, y, angle, thickness].
 */
function keys(k, R, metal, { pads = [], rings = [], pearls = [], rods = [], levers = [], x = 0, lift = 5 }) {
  const on = (y, a, h = 0) => P([x + (R(y) + h) * Math.sin(a * RAD), y, (R(y) + h) * Math.cos(a * RAD)]), disc = (y, a, r, from, to) => { const p = P([x + from * Math.sin(a * RAD), y, from * Math.cos(a * RAD)]); return [...p, a * RAD, mm(r), mm(r), mm(to - from)]; };
  const seat = (y, a, r, top = lift) => disc(y, a, r, Math.sqrt(Math.max(R(y) ** 2 * .3, R(y) ** 2 - (r * .85) ** 2)), R(y) + top), g = k.group();
  if (pads.length) g.add(k.many(cup(), pads.map(([y, a, r]) => seat(y, a, r)), metal)); if (pearls.length) g.add(k.many(cup(8), pearls.map(([y, a, r]) => disc(y, a, r, R(y) + lift - 1, R(y) + lift + 5)), M.pearl));
  if (rings.length) g.add(k.many(cup(), rings.map(([y, a, r]) => seat(y, a, r, 1.8)), metal), k.many(new T.CircleGeometry(1, 8), rings.map(([y, a, r]) => disc(y, a, r * .52, R(y) + 2.1, R(y) + 3.1)), M.hollow));
  if (rods.length) g.add(k.weld(k.group(rods.map(([a, b, w, h = lift, r = 1.9]) => k.bar(on(a, w, h), on(b, w, h), mm(r), {}, 5))), metal)); if (levers.length) g.add(k.weld(k.group(levers.map(([a, v, b, w, r = 2.6]) => k.bar(on(a, v, lift), on(b, w, lift + 2), mm(r), {}, 5))), metal)); return g;
}

/** A straight clarinet. joints: the visible lengths of mouthpiece, barrel, upper joint, lower joint and bell. r: radius of the tube, rim: of the bell. more: key work of a longer lower joint. whole: the body is one piece and its keys are large for the tube, as on the small ones. */
function clarinet(k, { joints: [mouth, barrel, upper, lower, bell], r, rim, more = {}, whole = false }) {
  const wood = M.grenadilla, metal = M.silver, low = bell + lower, up = low + upper, top = up + barrel, g = k.group(), hoop = (y, q, h = 5) => k.at(k.cyl(mm(q), mm(q), mm(h), {}, 12), 0, mm(y - h / 2), 0), U = f => up - upper * f, L = f => low - (lower - (more.longer || 0)) * f, wide = r / 14 * (whole ? 1.12 : 1);
  g.add(aim(mouthpiece(k, { L: mouth, r: r * .92 }), [0, top + mouth], [0, -1, 0], [0, 0, 1]), k.revolve([[0, up], [r * 1.12, up], [r * 1.24, mix(up, top, .5)], [r * 1.06, top], [0, top]].map(P), {}, wood, 12), k.at(k.cyl(mm(r), mm(r * .97), mm(upper), wood, 12), 0, mm(low), 0), k.at(k.cyl(mm(r * 1.1), mm(r), mm(lower), whole ? wood : shade(wood, .04), 12), 0, mm(bell), 0));
  g.add(k.revolve([[0, bell * .5], [rim * .9, 1], [rim, 0], [rim, 4], [rim * .8, bell * .13], [rim * .58, bell * .32], [r * 1.32, bell * .62], [r * 1.2, bell], [0, bell]].map(P), { crease: .3 }, wood, 16), k.weld(k.group(hoop(top, r * 1.15), hoop(up + 2, r * 1.2), hoop(bell, r * 1.27, 6), !whole && hoop(low, r * 1.16, 8)), metal));
  g.add(keys(k, () => r * 1.04, metal, {
    lift: 4.5, rings: [[U(.42), 0], [U(.62), 0], [U(.78), 0], [L(.14), 0], [L(.27), 0], [L(.4), 0]].map(q => [...q, 7.4 * wide]),
    pads: [[U(.08), 25, 4.5], [U(.2), -20, 5], [U(.3), 35, 5], [U(.17), -75, 4.5], [U(.52), 62, 5], [U(.7), -62, 5], [U(.93), 20, 5.5], [L(.04), 40, 5.5], [L(.5), 55, 7], [L(.66), -45, 8.5], [L(.82), -40, 9], ...(more.pads || [])].map(([y, a, q]) => [y, a, q * wide]),
    rods: [[U(.1), U(.98), -78], [U(.16), U(.9), -100], [U(.36), U(.84), 45], [L(.02), L(.8), 78], [L(.06), L(.6), -62], ...(more.rods || [])],
    levers: [[U(.95), -80, L(.03), -62, 3], [L(.36), 95, L(.12), 70], [L(.4), 75, L(.14), 50], [L(.6), -25, L(.47), -48, 3], [L(.57), 5, L(.48), -20, 3], ...(more.levers || [])],
  })); return g;
}

/** The chalumeau: a pipe of boxwood in three joints, with two brass keys and no bell. */
function chalumeau(k, { L, mouth, r }) {
  const wood = M.boxwood, foot = L * .2, neck = L * .7, top = L - mouth, turned = (pts, hint = wood) => k.revolve(pts.map(P), { crease: .35 }, hint, 14), g = k.group(aim(mouthpiece(k, { L: mouth, r: r * .95, wood, twine: true }), [0, L], [0, -1, 0], [0, 0, 1]));
  g.add(turned([[0, neck], [r * 1.12, neck], [r * 1.38, neck + 5], [r * 1.42, neck + 24], [r * 1.1, neck + 31], [r, top - 9], [r * 1.18, top - 6], [r * 1.18, top], [0, top]]), turned([[0, foot], [r, foot], [r * .98, neck], [0, neck]], shade(wood, .06)), turned([[0, 1], [r * .8, 0], [r * 1.12, 0], [r * 1.18, 8], [r * .95, 20], [r * 1.12, 48], [r * 1.42, foot - 20], [r * 1.42, foot - 4], [r * 1.12, foot], [0, foot]]));
  g.add(k.many(new T.CircleGeometry(1, 10), [.64, .59, .54, .45, .4, .35, .24].map((f, i) => [0, mm(L * f), mm(r * (i === 6 ? 1.24 : 1) + .5), 0, .0042, .0042, 1]), M.hollow), k.weld(k.group([1, -1].map(s => k.group(k.at(k.box(.0085, .034, .0022, {}), 0, mm(neck + 3), mm(s * (r * 1.42 + 1.5))), k.at(k.box(.013, .013, .0022, {}), 0, mm(neck + 34), mm(s * (r * 1.42 + 1.5)))))), M.brass)); return g;
}

/** What all bent instruments have: the neck with its cork, and the mouthpiece on it. neck: points from the body to the cork. tip: the place of the reed. */
function head(k, { neck, tip, mouth: [L, r], tube: [thin, wide], metal, key = true }) {
  const line = smooth(neck.map(P), neck.length * 2 + 1), end = neck.at(-1), d = [tip[0] - end[0], tip[1] - end[1]], l = Math.hypot(...d), n = [d[0] / l, d[1] / l], g = k.group(pipe(line, t => mm(mix(wide, thin, t)), metal, { sides: 8 }));
  g.add(k.bar(P(end), P([tip[0] - n[0] * L * .9, tip[1] - n[1] * L * .9]), mm(thin + 1.2), M.cork, 6), aim(mouthpiece(k, { L, r, metal }), tip, [-n[0], -n[1], 0], [-n[1], n[0], 0].map(v => (n[0] < 0 ? -v : v))));
  if (key) { const over = line.slice(2, 10).map((p, i) => { const t = line[i + 3].clone().sub(line[i + 1]).normalize(), h = mm(mix(wide, thin, i / 8) + (i % 7 ? 6 : 0)); return [p.x + t.y * h, p.y - t.x * h, 0]; }); g.add(k.tube(over, .0016, metal, 8, 3)); } return g;
}
/** A bell at the end of a tube. pts: from the seam to the rim, r: as in hose(). */
function bell(k, pts, r, metal) { const g = k.weld(hose(pts, r, {}, { wall: .0016 }), metal), [a, b] = [pts[0], pts[1]], dark = new T.Mesh(new T.CircleGeometry(mm(r[0][1] - 1), 12).rotateX(-Math.PI / 2)); Object.assign(dark.userData, M.hollow); return k.group(g, aim(dark, [mix(a[0], b[0], .3), mix(a[1], b[1], .3)], [a[0] - b[0], a[1] - b[1], 0], [0, 0, 1])); }

/**
 * A saxophone. top: the height of the body tube, r: its radius at the top and at the bow, gap: from the axis of the body to that of the bell, rim: [x, y, radius, lean in degrees] of the bell.
 * coil: the runs of the tube between the neck and the body of a large one. mid: the x that comes over the middle. foot: how high a large one stands on its rest, a peg or a stand.
 */
function saxophone(k, { top, r: [r0, r1], gap, rim: [rx, ry, rr, lean], coil, neck, tip, mouth, tube, mid, foot = 0, rest, guards = 3 }) {
  const metal = M.brass, shine = M.gold, base = gap / 2 + r1 * 1.12, R = y => mix(r1 * .96, r0, Math.max(0, (y - base) / (top - base))), Y = f => top * f, g = k.group();
  const seam = mix(base, ry, .3), end = [rx, ry, 0], before = [rx - Math.sin(lean * RAD) * rr * 1.1, ry - Math.cos(lean * RAD) * rr * 1.1, 0], rise = fine([[gap, seam], [gap + (before[0] - gap) * .3, mix(seam, before[1], .55)], before, end], 16).filter((_, i) => [0, 5, 9, 12, 14, 15, 16].includes(i));
  g.add(hose([[0, top], [0, mix(base, top, .5)], ...folded([[0, base + 5, base], [gap, base, seam]], coil ? 6 : 9)], [[0, r0], [.62, r1 * .96], [.8, r1 * 1.12], [1, r1 * 1.2]], metal, { ends: false }), bell(k, rise, [[0, r1 * 1.22], [.56, r1 * 1.4], [.75, mix(r1 * 1.4, rr, .16)], [.875, mix(r1 * 1.4, rr, .4)], [.94, mix(r1 * 1.4, rr, .64)], [1, rr]], metal));
  if (coil) g.add(hose(folded([...coil, [0, coil.at(-1)[2], top]], 5), [[0, tube[1]], [1, r0]], shade(metal, .05), { sides: 8 }));
  const start = neck[0]; g.add(head(k, { neck, tip, mouth, tube, metal: shine }), k.weld(k.group([[start, tube[1]], [[0, top], r0]].slice(0, coil ? 2 : 1).map(([[x, y], q]) => k.at(k.cyl(mm(q + 2.6), mm(q + 2.6), .014, {}, 10), mm(x), mm(y - 7), 0))), M.silver));
  const stack = [[.93, .7], [.875, .75], [.76, .82], [.7, .82], [.635, .82], [.57, .86], [.505, .86], [.43, .86], [.35, .88], [.27, .9]].filter(([f]) => Y(f) > base * .95), s = r1 / 27;
  g.add(keys(k, R, shine, {
    lift: 5 * s ** .4, pads: stack.map(([f, q]) => [Y(f), 56, R(Y(f)) * q]), pearls: [.74, .68, .615, .41, .33, .25].map(f => [Y(f), 86, 7.5]),
    rods: [[Y(.95), Y(.42), -28], [Y(.9), Y(.3), -52], [Y(.8), Y(.24), 14], [Y(.6), Y(.16), 104, 9]], levers: [[Y(.8), 100, Y(.7), 112, 4], [Y(.84), 80, Y(.74), 92, 4], [Y(.45), -72, Y(.4), -74, 4.5], [Y(.385), -72, Y(.335), -74, 4.5], [Y(.25), -40, Y(.2), -8, 6]],
  }));
  // The large cups on the bell and on the bow, each under a guard of wire.
  const plain = r1 * 1.17, big = [[gap - r1 * .12, mix(base, ry, .36), plain], [gap - r1 * .12, mix(base, ry, .06), plain], [gap * .52, r1 * 1.1, plain], [gap + (before[0] - gap) * .3, mix(base, ry, .64), r1 * 1.36]].slice(0, guards);
  g.add(k.many(cup(12), big.map(([x, y, q]) => [...P([x, y, q * .72]), 0, mm(r1 * .92), mm(r1 * .92), mm(q * .28 + 7)]), shine), k.weld(k.group(big.map(([x, y, q]) => k.tube(arc([mm(x), mm(y), 0], mm(r1 * 1.14), -.9, 2.3, 6).map(([a, b], i) => [a, b, mm(i % 6 ? q + 10 : q * .55)]), .0019, {}, 6, 3))), shade(metal, -.12)));
  g.add(k.at(k.mesh(new T.TorusGeometry(mm(gap * .2), .0022, 3, 10), shine), mm(gap * .5), mm(mix(base, ry, .7)), 0));
  if (rest === 'peg') g.add(k.weld(k.group(k.bar(P([gap * .5, -foot + 8]), P([gap * .5, 6]), .005, {}, 6), k.bar(P([gap * .5, -26]), P([gap * .5, 6]), .011, {}, 8)), M.steel), k.at(k.cyl(.012, .009, .02, M.rubber, 8), mm(gap * .5), mm(-foot), 0));
  if (rest === 'stand') g.add(k.weld(k.group([50, 180, 310].map(a => k.bar(P([gap * .5, 40 - foot]), P([gap * .5 + 270 * Math.cos(a * RAD), 7 - foot, 250 * Math.sin(a * RAD)]), .007, {}, 5)), k.bar(P([gap * .5, 40 - foot]), P([gap * .5, -14]), .011, {}, 8), [1, -1].map(q => k.tube([[0, -14, 0], [0, -7, r1 * .55 * q], [0, r1 * .2, r1 * .98 * q]].map(([, y, z]) => P([gap * .5, y, z])), .007, {}, 4, 4))), M.black));
  return k.at(g, mm(-mid), mm(foot), 0);
}

/** A soprano saxophone: one straight cone. */
function soprano(k, { L, mouth, r: [r0, r1], rim }) {
  const metal = M.brass, top = L - mouth[0] - 14, R = y => mix(r1, r0, y / top), Y = f => top * f, g = k.group();
  g.add(k.revolve([[0, 70], [r1 * .9, 45], [rim - 2, 1], [rim, 0], [rim, 3], [rim * .78, 14], [r1 * 1.12, 42], [r1, 75], [r0, top], [0, top]].map(P), { crease: .3 }, metal, 16), k.at(k.cyl(mm(r1 * .8), mm(r1 * .8), .001, M.hollow, 12), 0, .045, 0), k.at(k.cyl(mm(r0 + .6), mm(r0 + .2), .022, M.cork, 10), 0, mm(top), 0), k.at(k.cyl(mm(r0 + 3.4), mm(r0 + 3), .012, M.gold, 12), 0, mm(top - 70), 0), aim(mouthpiece(k, { L: mouth[0], r: mouth[1], metal: M.gold }), [0, L], [0, -1, 0], [0, 0, 1]));
  g.add(keys(k, R, M.gold, {
    lift: 4.5, pads: [[.8, 20], [.745, -25], [.69, 12], [.635, 12], [.58, 12], [.52, 12], [.46, 12], [.4, 12], [.335, 12], [.265, 14], [.19, 22], [.115, 30]].map(([f, a]) => [Y(f), a, R(Y(f)) * .86]), pearls: [.675, .62, .565, .385, .32, .25].map(f => [Y(f), -18, 6]),
    rods: [[Y(.86), Y(.44), -48], [Y(.8), Y(.3), -68], [Y(.62), Y(.1), 62], [Y(.42), Y(.16), 88]], levers: [[Y(.8), 80, Y(.71), 100, 3.4], [Y(.76), 65, Y(.68), 80, 3.4], [Y(.36), 100, Y(.27), 104, 4], [Y(.47), -88, Y(.4), -92, 4], [Y(.24), -50, Y(.18), -25, 5]],
  })); return g;
}

/** A low clarinet: a straight black tube with a neck and an upturned bell of silver. body: [lower end, upper end], bend: points of the bell from the lower end of the body, bore: its radii. peg: whether it stands on a spike. */
function lowClarinet(k, { body: [low, up], r, neck, tip, mouth, tube, bend, bore, seam, rows, mid, peg }) {
  const metal = M.silver, Y = f => mix(up, low, f), g = k.group(), line = fine(bend, 20), half = Math.round(20 * seam), rb = steps(bore), split = [half / 20, rb(half / 20)], hoop = (y, h) => k.at(k.cyl(mm(r + 2), mm(r + 2), mm(h), {}, 12), 0, mm(y), 0);
  g.add(k.at(k.cyl(mm(r), mm(r * .96), mm(up - Y(.5)), M.grenadilla, 12), 0, mm(Y(.5)), 0), k.at(k.cyl(mm(r * 1.04), mm(r), mm(Y(.5) - low), shade(M.grenadilla, .04), 12), 0, mm(low), 0), k.weld(k.group(hoop(up - 4, 14), hoop(Y(.5) - 5, 10), hoop(low - 6, 14)), metal));
  g.add(hose(line.slice(0, half + 1), [[0, bore[0][1]], ...bore.filter(b => b[0] > 0 && b[0] < split[0]).map(([t, q]) => [t / split[0], q]), [1, split[1]]], metal), bell(k, line.slice(half), [[0, split[1]], ...bore.filter(b => b[0] > split[0]).map(([t, q]) => [(t - split[0]) / (1 - split[0]), q])], shade(metal, .06)), head(k, { neck, tip, mouth, tube, metal, key: false }));
  g.add(keys(k, () => r, metal, { lift: 6, ...rows(Y) })); if (peg) g.add(k.weld(k.group(k.bar(P([-r - 5, 14]), P([-r - 5, low + 50]), .0045, {}, 6), k.bar(P([-r - 7, low + 20]), P([0, low + 20]), .006, {}, 6)), M.steel), k.at(k.ball(.016, M.rubber, 8), mm(-r - 5), .016, 0));
  return k.at(g, mm(-mid), 0, 0);
}

/** A tube in parallel runs, for the metal contrabass clarinet and the sarrusophone. list: the runs as in folded(). bore: the radii, up: the points of the bell, flare: its radii. rows: the keys on the run at x, where r is its radius: pairs [y, radius]. braces: [x, x, y]. peg: the upper end of the spike, foot: its length below y = 0 of the tables. */
function runs(k, { list, bore, up, flare, metal, rows, braces, peg, mid, foot, ...top }) {
  const g = k.group(hose(folded(list), bore, metal), bell(k, fine(up, 8), flare, shade(metal, .05)), top.mouth ? head(k, { ...top, metal, key: false }) : crook(k, top));
  for (const { x, r, ...more } of rows) g.add(keys(k, steps(r), shade(metal, .1), { x, lift: 6, ...more })); g.add(k.weld(k.group(braces.map(([a, b, y]) => k.bar(P([a, y]), P([b, y]), .005, {}, 6)), k.bar(P([peg[0], 10 - foot]), P(peg), .005, {}, 6)), M.steel), k.at(k.cyl(.012, .009, .02, M.rubber, 8), mm(peg[0]), mm(-foot), 0));
  return k.at(g, mm(-mid), mm(foot), 0);
}
/** A thin crook with a double reed. */
function crook(k, { neck, tip, tube: [thin, wide], reed: [L, w] }) {
  const end = neck.at(-1), line = smooth(neck.map(P), 14), a = [tip[0] - end[0], tip[1] - end[1], 0];
  return k.group(pipe(line, t => mm(mix(wide, thin, t)), M.silver, { sides: 8 }), aim(skin([[0, w / 2, .9], [.4, w * .42, 3], [.65, w * .27, 4.4], [1, 4.4, 4.4]].map(([u, x, z]) => Array.from({ length: 8 }, (_, i) => P([Math.sin(i / 4 * Math.PI) * x, -u * L, Math.cos(i / 4 * Math.PI) * z]))), M.cane, { around: true, ends: true }), tip, [-a[0], -a[1], 0], [a[1], -a[0], 0]), k.bar(P([end[0] + a[0] * .1, end[1] + a[1] * .1]), P(end), mm(thin + 1.4), M.brass, 6));
}

/** A harmonica with ten holes. Its holes look to +z. */
function harmonica(k, { L, wide, high }) {
  const cover = wide / 2 - 1, h = high * .29, shape = [[-cover, 0], [-cover + 1.5, h * .55], [-cover + 7, h * .95], [2, h], [cover - 3, h * .8], [cover, h * .5], [cover, 0]].map(P), sheet = s => k.turn(k.extrude(shape.map(([x, y]) => [x, y * s]), mm(L - 5), M.steel), 0, Math.PI / 2, 0), plate = y => k.at(k.box(mm(L), .0012, mm(wide), M.brass), 0, mm(y), 0), comb = high * .42 - 2.4;
  return k.group(k.at(sheet(-1), 0, mm(h), 0), plate(h), k.at(k.box(mm(L - 1.5), mm(comb), mm(wide - .8), M.pear), 0, mm(h + 1.2), 0), plate(h + 1.2 + comb), k.at(sheet(1), 0, mm(h + 2.4 + comb), 0), k.many(k.box(mm(L * .062), mm(comb * .82), .0008, {}), Array.from({ length: 10 }, (_, i) => [mm((i - 4.5) * L * .087), mm(h + 1.2 + comb * .09), mm(wide / 2 - .4)]), M.hollow));
}
/** A melodica. It stands on its long side, so that its keys look to +z. whites: the number of white keys from F. */
function melodica(k, { L, wide, deep, whites }) {
  const pitch = 19.4, from = -L / 2 + 26, key = wide * .74, x = i => mm(from + pitch * (i + .5)), round = (w, h, r) => { const c = [[w / 2 - r, h - r, 0], [r - w / 2, h - r, 1], [r - w / 2, r, 2], [w / 2 - r, r, 3]]; return c.flatMap(([a, b, q]) => [0, 1, 2, 3].map(i => P([a + r * Math.cos((q + i / 3) * Math.PI / 2), b + r * Math.sin((q + i / 3) * Math.PI / 2)]))); };
  return k.group(k.at(k.extrude(round(L, wide, 14), mm(deep * .6), M.plastic), 0, 0, mm(-deep * .2)), k.at(k.box(mm(L - 12), mm(wide - key - 12), mm(deep * .3), shade(M.plastic, .1)), 0, mm(key + 7), mm(deep * .24)), k.many(k.box(mm(pitch - .8), mm(key), mm(deep * .3), {}), Array.from({ length: whites }, (_, i) => [x(i), .006, mm(deep * .22)]), M.ivory), k.many(k.box(.0098, mm(key * .62), mm(deep * .24), {}), Array.from({ length: whites - 1 }, (_, i) => i).filter(i => i % 7 !== 3 && i % 7 !== 6).map(i => [x(i + .5), mm(6 + key * .37), mm(deep * .4)]), M.black),
    k.tube([[-.075, mm(wide * .5), mm(-deep * .5)], [-.06, mm(wide * .5), mm(-deep * .5 - 24)], [.06, mm(wide * .5), mm(-deep * .5 - 24)], [.075, mm(wide * .5), mm(-deep * .5)]], .005, M.leather, 10, 5), k.bar(P([-L / 2 + 2, wide * .8, -deep * .15]), P([-L / 2 - 46, wide * .8, -deep * .15]), .0085, M.white, 10), k.at(k.box(.03, .02, .009, M.white), mm(-L / 2 - 58), mm(wide * .8 - 10), mm(-deep * .15)));
}

/** An open ring of the size 1 on y = 0. */
const stub = sides => new T.CylinderGeometry(.5, .5, 1, sides, 1, true).translate(0, .5, 0);
/** A sheng of 17 pipes. The tops make two closed wings: one high point on each side. bowl: its height and the diameter at the top, ring: the radius on which the pipes stand, d: a pipe, tops: the five heights. */
function sheng(k, { bowl: [high, wide], ring, d, tops, band, mouth: [reach, broad] }) {
  const black = M.lacquer, order = [0, 1, 2, 3, 4, 3, 2, 1, 0], level = [...order, ...order.slice(1)], places = level.map((l, i) => { const a = (i - 8) * 20 * RAD; return [ring * Math.sin(a), ring * Math.cos(a), tops[l], a]; }), R = wide / 2, edge = ring + d / 2;
  const hoop = Array.from({ length: 25 }, (_, i) => { const a = i / 24 * 2 * Math.PI; return [Math.sin(a) * edge, band, Math.cos(a) * edge]; }), at = mm(high * .55);
  return k.group(k.revolve([[0, 4], [R * .57, 4], [R * .62, 9], [R * .8, high * .3], [R * .98, high * .66], [R, high * .86], [R * .93, high], [0, high]].map(([x, y]) => [mm(x), mm(y)]), { crease: .6 }, black, 20), k.cyl(mm(R * .66), mm(R * .62), mm(5), M.ivory, 16),
    k.many(k.cyl(.5, .5, 1, M.cane, 8), places.map(([x, z, t]) => [mm(x), mm(high - 2), mm(z), 0, mm(d), mm(t - high - 8), mm(d)]), M.cane), k.many(k.cyl(.5, .5, 1, M.ivory, 8), places.map(([x, z, t]) => [mm(x), mm(t - 10), mm(z), 0, mm(d + .8), mm(10), mm(d + .8)]), M.ivory), k.many(stub(8), places.flatMap(([x, z, t]) => [.38, .7].map(u => [mm(x), mm(high + (t - high) * u), mm(z), 0, mm(d + 1.2), mm(1.8), mm(d + 1.2)])), shade(M.cane, -.3)),
    k.many(new T.CircleGeometry(.5, 8), places.map(([x, z, , a], i) => [mm(x + Math.sin(a) * (d / 2 + .5)), mm(high + 14 + (i % 2) * 7), mm(z + Math.cos(a) * (d / 2 + .5)), a, mm(4), mm(4), 1]), M.hollow), k.tube(hoop.map(p => p.map(mm)), .0026, M.black, 24, 6),
    k.at(k.box(mm(broad), mm(broad * .8), mm(R * .5 + reach - 3), black), 0, at - mm(broad * .4), mm(R * .5 + (R * .5 + reach - 3) / 2)), k.at(k.box(mm(broad + 3), mm(broad * .8 + 3), .003, M.ivory), 0, at - mm(broad * .4 + 1.5), mm(R + reach - 1.5)), k.at(k.box(mm(broad * .6), mm(broad * .3), .0006, M.hollow), 0, at - mm(broad * .15), mm(R + reach + .2)));
}

/**
 * The hold of a wind instrument: its tip goes between the lips. tip: that point of the model in millimeters. pitch: how far the lower end comes forward, in degrees. side: true turns the profile of a bent one to the player. roll: how far the lower end goes to his left. order: which turn comes last, as in three.js.
 * hands: the places of the right and of the left hand on the model, in millimeters.
 */
function play(how, tip, { pitch = 0, side = false, yaw = side ? -90 : 0, roll = 0, order = 'ZXY' }, hands, more = {}) {
  const q = new T.Euler(-pitch * RAD, yaw * RAD, roll * RAD, order), to = p => new T.Vector3(...P(p)).applyEuler(q), at = new T.Vector3(...BODY[how].mouth).add(new T.Vector3(0, 0, -.014)).sub(to(tip));
  return { how, turn: q.clone().reorder('XYZ').toArray().slice(0, 3), at: at.toArray(), hands: hands.map(h => to(h).add(at).toArray()), ...more };
}
// A hand lies beside the tube, half its own width away, so that the forearm does not cut through it.
const straight = (make, L, how, pitch, [right, left]) => ({ make, hold: play(how, [0, L, -6], { pitch }, [[-51, right, 4], [51, left, 4]]) });
const bent = (build, s, how, turn, hands, more) => ({ make: k => build(k, s), hold: play(how, [s.tip[0] - s.mid, s.tip[1] + (s.foot || 0), 0], { side: true, ...turn }, hands.map(([x, y, z]) => [x - s.mid, y + (s.foot || 0), z]), more) });

const SAX = {
  alto: { top: 572, r: [13, 27], gap: 94, rim: [140, 306, 61, 32], neck: [[0, 572], [1, 612], [-14, 645], [-52, 662], [-118, 676]], tip: [-208, 698], mouth: [86, 11.5], tube: [7, 12.5], mid: -10 },
  tenor: { top: 690, r: [14, 33], gap: 112, rim: [168, 388, 77, 32], neck: [[0, 690], [-2, 735], [-28, 768], [-70, 768], [-112, 744], [-148, 736], [-172, 740]], tip: [-262, 752], mouth: [92, 12.5], tube: [8, 14], mid: -15 },
  baritone: { top: 975, r: [16, 42], gap: 122, rim: [180, 768, 90, 28], coil: [[-44, 905, 862, 40], [46, 862, 985]], neck: [[-44, 905], [-46, 935], [-66, 962], [-104, 970], [-140, 966]], tip: [-250, 956], mouth: [104, 15], tube: [9.5, 14.5], mid: 0, foot: 297, rest: 'peg', guards: 4 },
  bass: { top: 1190, r: [20, 48], gap: 122, rim: [180, 786, 130, 24], coil: [[-100, 800, 790], [-54, 790, 1205]], neck: [[-100, 800], [-103, 845], [-122, 880], [-160, 900], [-214, 903]], tip: [-328, 903], mouth: [112, 17], tube: [11, 14], mid: -10, foot: 312, rest: 'stand', guards: 4 },
};
const LOW = {
  alto: { body: [92, 842], r: 17.5, neck: [[0, 842], [-1, 876], [-9, 902], [-22, 922]], tip: [-66, 992], mouth: [80, 13.5], tube: [12, 16.5], bend: [[0, 92], [0, 59], [11, 31], [34, 19], [57, 30], [70, 61], [78, 114], [88, 172], [106, 230]], bore: [[0, 17.5], [.35, 18.5], [.5, 21], [.65, 26], [.8, 32], [.9, 39], [.95, 44], [1, 51]], seam: .5, mid: 0,
    rows: Y => ({ pads: [[.07, 50, 8], [.13, 0, 8], [.2, 58, 9], [.265, 20, 12], [.335, 20, 12], [.405, 20, 12], [.47, 60, 9], [.56, 20, 13], [.63, 20, 13], [.7, 20, 13], [.79, 48, 15], [.87, 48, 15.5], [.95, 48, 16]].map(([f, a, q]) => [Y(f), a, q]), rods: [[Y(.04), Y(.5), -28], [Y(.1), Y(.44), -52], [Y(.52), Y(.96), -32], [Y(.54), Y(.84), 95], [Y(.08), Y(.46), 92]], levers: [[Y(.43), -72, Y(.5), -42, 3.5], [Y(.44), -48, Y(.51), -25, 3.5], [Y(.7), -38, Y(.76), -8, 4], [Y(.72), -60, Y(.78), -30, 4]] }) },
  basset: { body: [97, 905], r: 15.5, neck: [[0, 905], [-4, 938], [-20, 964], [-42, 988]], tip: [-96, 1068], mouth: [76, 13], tube: [9.5, 14], bend: [[0, 97], [0, 59], [10, 31], [30, 19], [52, 31], [64, 61], [72, 112], [84, 162], [102, 206]], bore: [[0, 16], [.35, 17], [.5, 20], [.65, 24], [.8, 29], [.9, 36], [.95, 42], [1, 52]], seam: .5, mid: 0,
    rows: Y => ({ pads: [[.05, 50, 7], [.12, 0, 7], [.2, 55, 8], [.27, 62, 8], [.34, 62, 8], [.42, 62, 9], [.5, 62, 9], [.57, 62, 9], [.64, 62, 10], [.73, 48, 12], [.81, 48, 12], [.89, 48, 13], [.965, 48, 13]].map(([f, a, q]) => [Y(f), a, q]), rods: [[Y(.04), Y(.5), -25], [Y(.1), Y(.44), -50], [Y(.48), Y(.95), -30], [Y(.5), Y(.8), 98]], levers: [[Y(.45), -70, Y(.53), -40, 3], [Y(.6), -30, Y(.67), -15, 4], [Y(.62), -55, Y(.68), -40, 4]] }) },
  bass: { body: [204, 1255], r: 19, neck: [[0, 1255], [-2, 1290], [-24, 1306], [-48, 1290], [-64, 1243], [-84, 1212], [-110, 1207], [-134, 1222]], tip: [-197, 1282], mouth: [80, 13.5], tube: [12, 16], bend: [[0, 204], [0, 159], [12, 124], [38, 109], [65, 124], [80, 159], [90, 224], [103, 294], [124, 350]], bore: [[0, 20], [.35, 21], [.5, 25], [.65, 30], [.8, 37], [.9, 46], [.95, 53], [1, 65]], seam: .5, mid: -10, peg: true,
    rows: Y => ({ pads: [[.03, 50, 9], [.075, 45, 9.5], [.13, 68, 10], [.18, 30, 10], [.24, 66, 9], [.3, 62, 10], [.36, 62, 12], [.43, 62, 12], [.49, 60, 13], [.55, 60, 13], [.64, 46, 17], [.7, 46, 17], [.765, 46, 17], [.83, 46, 17.5], [.89, 46, 17.5], [.955, 46, 18]].map(([f, a, q]) => [Y(f), a, q]), rods: [[Y(.02), Y(.44), -22], [Y(.05), Y(.4), -45], [Y(.18), Y(.56), 100], [Y(.5), Y(.98), -35], [Y(.56), Y(.93), 100]], levers: [[Y(.4), -75, Y(.47), -50, 3.5], [Y(.41), -50, Y(.48), -30, 3.5], [Y(.51), -40, Y(.57), 0, 4], [Y(.53), -60, Y(.59), -25, 4], [Y(.36), 105, Y(.44), 95, 3.5]] }) },
};
// Both after photos of old instruments. The mouthpiece of the contrabass clarinet comes out at half the height, and the bell opens above the head of the player.
const FOLDED = {
  contrabass: { list: [[12, 790, 1072, 0, 40], [90, 1072, 62], [0, 62, 1030]], bore: [[0, 16.5], [1, 17]], up: [[0, 1030], [1, 1085], [8, 1135], [20, 1178]], flare: [[0, 17], [.35, 19], [.65, 26], [.85, 36], [1, 48]], metal: M.silver, neck: [[12, 790, 40], [8, 742, 39], [-14, 704, 34], [-46, 690, 16], [-84, 712]], tip: [-166, 768], mouth: [90, 16], tube: [12, 16.5], peg: [-27, 135], braces: [[-27, 0, 125], [0, 90, 900], [0, 90, 640], [0, 90, 400], [0, 90, 160]], mid: -20, foot: 447,
    rows: [{ x: 90, r: [[0, 17], [1, 17]], pads: [1040, 985, 925, 865, 800, 735, 605, 535, 460, 340, 265, 190, 110].map((y, i) => [y, 25, 10.5 + i * .5]), rods: [[1060, 560, -30], [1000, 420, 75], [600, 90, -42]], levers: [[690, -40, 650, 10, 4], [675, -70, 630, -20, 4], [300, -50, 250, -10, 4], [285, -70, 235, -30, 4]] }, { x: 0, r: [[0, 17], [1, 17]], pads: [[925, 180, 17], [775, 180, 17], [560, 0, 17], [246, 0, 17]], rods: [[700, 100, 30]] }] },
  sarrusophone: { list: [[50, 850, 96], [90, 96, 934], [0, 934, 93], [135, 93, 520]], bore: [[0, 8], [.22, 10.5], [.49, 14], [.54, 16], [.79, 22], [.85, 25], [1, 29]], up: [[135, 520], [135, 800], [136, 1050], [137, 1245]], flare: [[0, 29], [.5, 34], [.75, 40], [.88, 49], [.95, 62], [1, 80]], metal: M.brass, neck: [[50, 850], [47, 888, -14], [26, 906, -32], [-4, 908, -37], [-50, 908, -20], [-86, 930], [-108, 978], [-132, 1018], [-158, 1032], [-182, 1030]], tip: [-262, 1021], tube: [3.5, 8], reed: [84, 22], peg: [67, 6], braces: [[0, 50, 780], [90, 135, 820], [0, 50, 260], [90, 135, 300]], mid: -10, foot: 194,
    rows: [{ x: 0, r: [[93, 23], [934, 16]], pads: [[669, -10, 17], [462, -10, 19], [319, -10, 20], ...[226, 206, 186, 166].map(y => [y, 30, 8])], rods: [[860, 330, 35], [640, 190, 60]] }, { x: 90, r: [[96, 13], [934, 15]], pads: [875, 755, 585, 470, 350, 230].map(y => [y, 0, 12.5]), rods: [[900, 150, -50]] }, { x: 135, r: [[93, 26], [520, 29], [800, 34]], pads: [[657, -15, 27], [370, -15, 27], [227, -15, 25], [110, -15, 25], ...[600, 580, 560, 540].map(y => [y, -48, 8])], rods: [[640, 130, 40]] }] },
};
export default {
  chalumeau: straight(k => chalumeau(k, { L: 500, mouth: 62, r: 14.5 }), 500, 'stand', 42, [195, 290]),
  clarinet: straight(k => clarinet(k, { joints: [75, 66, 205, 208, 106], r: 14, rim: 40 }), 660, 'sit', 38, [265, 420]),
  'e-flat-clarinet': straight(k => clarinet(k, { joints: [68, 43, 143, 145, 91], r: 12.4, rim: 35, whole: true }), 490, 'sit', 44, [190, 305]),
  'basset-clarinet': straight(k => clarinet(k, { joints: [75, 66, 225, 412, 112], r: 14.3, rim: 41, more: { longer: 180, pads: [291, 243, 195, 147].map(y => [y, 14, 11]), rods: [[345, 130, 66], [345, 225, 80], [400, 178, -66]], levers: [291, 243, 195, 147].map(y => [y, 66, y, 14, 2.2]) } }), 890, 'sit', 28, [420, 640]),
  'soprano-saxophone': straight(k => soprano(k, { L: 710, mouth: [72, 10.5], r: [6.5, 25], rim: 45 }), 710, 'stand', 50, [270, 430]),
  'alto-saxophone': bent(saxophone, SAX.alto, 'stand', { pitch: -8, roll: -10 }, [[4, 190, 61], [4, 400, -50]]),
  'tenor-saxophone': bent(saxophone, SAX.tenor, 'stand', { pitch: -8, roll: -14 }, [[4, 230, 65], [4, 480, -53]]),
  'baritone-saxophone': bent(saxophone, SAX.baritone, 'sit', { pitch: 6 }, [[0, 420, 71], [0, 720, -57]]),
  'bass-saxophone': bent(saxophone, SAX.bass, 'sit', {}, [[0, 440, 74], [0, 700, -65]]),
  'basset-horn': bent(lowClarinet, LOW.basset, 'sit', { pitch: 22 }, [[-4, 480, 53], [0, 680, -50]]),
  'alto-clarinet': bent(lowClarinet, LOW.alto, 'sit', { pitch: 24 }, [[0, 400, 52], [0, 640, -52]]),
  'bass-clarinet': bent(lowClarinet, LOW.bass, 'sit', { pitch: 13 }, [[0, 700, 53], [0, 940, -53]]),
  'contrabass-clarinet': bent(runs, FOLDED.contrabass, 'sit', {}, [[88, 230, 55], [92, 620, -51]]),
  sarrusophone: bent(runs, FOLDED.sarrusophone, 'sit', {}, [[0, 420, 53], [130, 640, -62]]),
  // The ends of the harmonica are in the hands, and the keys of the melodica look up and forward: so one sees both from the front.
  harmonica: { make: k => harmonica(k, { L: 100, wide: 27, high: 20 }), hold: play('stand', [0, 10, 34], { yaw: 180 }, [[78, -4, -8], [-78, -4, -8]], { elbows: [[-.3, -1, .15], [.3, -1, .15]] }) },
  sheng: { make: k => sheng(k, { bowl: [60, 72], ring: 28.5, d: 9, tops: [178, 232, 292, 354, 422], band: 150, mouth: [35, 20] }), hold: play('stand', [0, 33, 71], { yaw: 180, pitch: -6 }, [[56, 48, 4], [-56, 48, 4]], { elbows: [[-.5, -1, .1], [.5, -1, .1]] }) },
  melodica: { make: k => melodica(k, { L: 420, wide: 100, deep: 44, whites: 19 }), hold: play('stand', [-283, 80, -7], { yaw: -48.8, pitch: -13.3, roll: -86.2 }, [[50, 2, 50], [0, 46, -62]]) },
};
