// The staff of the MetroGnome: old juniper, as long as he is tall without his hat. For a hundred years it was the handle of his hammer. Where his hand held it, the wood is dark and smooth. Where the iron sat, no sun has turned it gray: that part he has cut slim, down to new wood, and its point says the beat. Between them it is as it grew: dead silver wood that turns around itself, two knots at which it bends, a broken twig, and one strip of living bark. Since it stopped hammering a small vine grows on it.
// It lies along +y: his hand is at 0, the point at BATON, the lower end at -HEEL. A place on it is a height and a turn: 0 is above while he leads, .25 looks to who stands in front of him, .5 is below. No library and no chance: it is the same staff each time.
import { mergeGeometries, mesh } from '../../core/kit.js';
import { M, shade } from '../../core/materials.js';
import { BATON, HEEL } from '../../core/arm.js';
import { pipe, skin, widthOf } from './shapes.js';
const TAU = 2 * Math.PI, WOOD = { tone: .66, accent: 0 }, WORN = { tone: .36, accent: 0 }, NEW = M.spruce, BARK = shade(M.leather, .02), LEAF = shade(M.board, .1);
/** How far his fist is from his wrist: there the wood goes through it. */
export const GRIP = .028;
/** The middle of the wood, [height, below, to the front]: straight where he holds it, then one large bend up to the first knot and one down to the second, and the rest runs out to the point. */
const LINE = [[-HEEL, .052, .004], [-.112, .046, .003], [-.07, .036, -.002], [-.03, .03, 0], [0, GRIP, 0], [.05, .026, 0], [.1, .027, 0], [.16, .029, .002], [.2, .02, .012], [.235, -.008, .022], [.27, -.027, .018], [.305, -.022, 0], [.345, .002, -.022], [.39, .03, -.03], [.435, .049, -.018], [.475, .052, .006], [.51, .038, .02], [.555, .01, .018], [.61, -.007, .004], [.66, -.008, -.004], [.72, -.004, -.002], [.8, -.001, 0], [BATON, 0, 0]];
/** Its half width: a swell at the lower end, so that it does not slip out of a hand, and two knots. */
const THICK = [[.012, -HEEL], [.0235, -.135], [.0295, -.124], [.0295, -.112], [.022, -.09], [.0172, -.065], [.0162, -.02], [.0165, .06], [.0175, .12], [.0205, .19], [.03, .238], [.0345, .264], [.0275, .292], [.0195, .335], [.0165, .385], [.0185, .43], [.027, .472], [.0235, .502], [.016, .55], [.0138, .62], [.0125, .69], [.0112, .74], [.0088, .8], [.0055, BATON]];
/** From here to the point he has cut it. */
const CUT = .71;
/** How often the grain has gone round at a height. */
const grain = y => .1 + 1.55 * Math.max(0, y - .1) ** .9;

/** A soft line through places of different distance: [height, a, b] to height => [a, b]. */
const along = list => y => { let i = list.findIndex(p => p[0] >= y); if (i < 1) i = i ? list.length - 1 : 1; const [p, q] = [list[i - 1], list[i]], a = list[i - 2] ?? p, b = list[i + 1] ?? q, h = q[0] - p[0], t = Math.min(1, Math.max(0, (y - p[0]) / h)); return [1, 2].map(k => { const m = (q[k] - a[k]) / (q[0] - a[0]) * h, n = (b[k] - p[k]) / (b[0] - p[0]) * h; return p[k] + t * (m + t * (3 * (q[k] - p[k]) - 2 * m - n + t * (2 * (p[k] - q[k]) + m + n))); }); };
const heart = along(LINE), half = widthOf(THICK), row = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => f(a + (b - a) * i / n, i / n)), hump = (y, at, wide) => Math.exp(-(((y - at) / wide) ** 2));
/** A dark line looks down, away from the light of each style: a woodcut and a copperplate cut light strokes into a black that is lit. */
const facing = (m, x, y, z) => { const n = m.geometry.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, x, y, z); return m; }, dull = m => facing(m, 0, 0, 1);
/** The point takes the light as if all of it looked up and ahead, from whatever side one sees it: it must be clear at each moment of a beat. */
const lit = m => { const n = m.geometry.attributes.normal; for (let i = 0; i < n.count; i++) { const v = [n.getX(i) * .4 + .3, n.getY(i) * .4 + .7, n.getZ(i) * .4 - .35], l = Math.hypot(...v); n.setXYZ(i, ...v.map(q => q / l)); } return m; };

/** His right hand around it, closed as one closes a hand around a handle: the back of the hand at the wrist, four fingers that go around the wood from outside, and the thumb on it, toward the point. */
export const fist = hint => {
  const palm = row(0, Math.PI, 7, a => Array.from({ length: 10 }, (_, j) => [.044 * Math.max(.02, Math.sin(a)) * Math.sin(j / 10 * TAU), -.044 * Math.cos(a), .002 + .046 * Math.max(.02, Math.sin(a)) * Math.cos(j / 10 * TAU)])), KNUCKLES = [[-.042, .016], [-.037, .031], [-.028, .0345], [-.0205, .0315], [-.018, .0315], [-.0095, .0355], [-.001, .0325], [.0015, .0325], [.01, .036], [.018, .033], [.0205, .033], [.0285, .035], [.0365, .031], [.041, .016]];
  return [skin(palm, hint, { around: true, flip: true }), skin(KNUCKLES.map(([y, r]) => row(-2.6, 1.5, 7, (a, f) => { const k = r - (f === 1 ? .012 : 0); return [k * Math.sin(a), y + .004 * Math.cos(a), GRIP + k * Math.cos(a)]; })), hint, { flip: true }), pipe([[.02, -.02, -.006], [.034, .004, .002], [.034, .034, .01], [.026, .058, .016], [.021, .07, .019]], t => [.012, .0165, .0155, .0135, .006][Math.round(4 * t)], hint, { sides: 6 })];
};
/**
 * Its parts: { near, far }, two lists of meshes. near has all that grows on it. far is the same staff for a small picture, in the same place and with the same point, as his face has a simpler drawing too: there the bends, the dark strip on the gray wood, one group of leaves and the new wood of the point carry it alone, and nothing else stands off the wood.
 */
export function juniper() {
  const build = far => {
    const wide = y => half(y) * (far ? 1 + .22 * Math.min(1, Math.max(0, (y - .05) / .1)) + .5 * Math.max(0, y - .6) : 1);
    /** A point around the wood. off: how far above it. The stem is not round: two long ribs turn with the grain, but not where his hand has worn it and not where he has cut it. */
    const on = (y, turn, off = 0) => { const [z, x] = heart(y), a = TAU * turn, rib = Math.max(0, Math.min(1, (y - .09) / .09, (CUT - y) / .08)), r = wide(y) * (1 + rib * (.17 * Math.cos(2 * (a - TAU * grain(y))) + .07 * Math.cos(3 * a + 11 * y))) + off; return [x + r * Math.sin(a), y, z - r * Math.cos(a)]; };
    const body = (ys, n, hint, ends, slant = () => 0) => skin(ys.map((y, i) => Array.from({ length: n }, (_, j) => on(y + slant(i, j / n), j / n))), hint, { around: true, ends });
    const knife = (i, t) => .034 * Math.sin(TAU * t + 1) + .007 * Math.sin(3 * TAU * t), edge = (i, t) => .01 * Math.sin(2 * TAU * t);
    const n = far ? 7 : 8, rows = [.1, .14, .175, .205, .23, .25, .27, .29, .315, .345, .38, .42, .45, .475, .498, .525, .56, .605, .645, CUT], wood = [
      body([-HEEL, -.134, -.124, -.112, -.09, -.065, -.02, .05, .1], n, WORN, true, (i, t) => (i === 8 ? edge(i, t) : 0)), body(rows, n, WOOD, false, (i, t) => (i ? (i === 19 ? knife(i, t) : 0) : edge(i, t))), lit(body([CUT, .76, .83, BATON], far ? 6 : 7, NEW, true, (i, t) => (i ? 0 : knife(i, t)))),
    ];
    // The strip of living bark winds along the grain. Between the knots it has let go of the wood, and one sees through.
    const turn = y => grain(y) + .26, loose = y => .02 * hump(y, .375, .05), strip = y => { const [z, x] = heart(y), t = turn(y), a = TAU * t, by = wide(y) * 1.02 + loose(y), w = (far ? .0145 : .0125) * Math.min(1, 9 * (y - .1) + .25, 5 * (CUT - .01 - y) + .06), c = Math.cos(a), s = Math.sin(a); return Array.from({ length: 4 }, (_, j) => { const q = TAU * j / 4, u = w * Math.sin(q), v = .0062 * Math.cos(q) + .0005; return [x + (by + v) * s + u * c, y, z - (by + v) * c + u * s]; }); };
    const bark = skin(row(.115, CUT - .01, far ? 18 : 24, strip), BARK, { around: true, ends: true });
    // The broken twig at the first knot.
    const a = on(.262, .56, -.012), b = on(.285, .55, .026), c = on(.3, .55, .046), stump = pipe([a, b, c], t => .0135 - .004 * t, WOOD, { sides: 5 }), spur = pipe([on(.47, .42, -.01), on(.478, .4, .012), on(.482, .4, .022)], t => .0115 - .004 * t, WOOD, { sides: 5 });
    // The vine: a thin stem that goes round the other way, leaves in two groups, and one curl.
    const vineTurn = y => 1.08 - 3.4 * (y - .2), vine = y => on(y, vineTurn(y), .0045 + .01 * hump(Math.cos(TAU * (vineTurn(y) - turn(y))), 1, .35)), stem = pipe(row(.205, .585, far ? 14 : 21, vine), t => (far ? .0062 : .0054) * (1 - .45 * t), LEAF, { sides: 3 });
    /** A leaf from a place, l long, folded a little along its middle: one half looks up into the light, and the other half away from it. It has two faces, so that both sides do so. lean: where it points, 0 is up and more is to the point of the staff. tilt: to the front. */
    const leaf = ([x, y, z], l, lean, tilt) => mesh(mergeGeometries([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([face, side]) => {
      const q = Math.cos(tilt), d = [Math.sin(tilt), Math.sin(lean) * q, -Math.cos(lean) * q], w = [0, Math.cos(lean), Math.sin(lean)], put = (k, s, h) => [x + l * (k * d[0] + h) + .001 * face, y + l * (k * d[1] + s * w[1]), z + l * (k * d[2] + s * w[2])];
      return facing(skin([[0, 0, 0], [.1, .25, .05], [.3, .41, .09], [.62, .29, .07], [1.04, 0, -.05]].map(([k, s, h]) => [put(k, side * s, h), put(k + .05, 0, 0)]), LEAF, { flip: face * side > 0 }), ...(side > 0 ? [.6 * face, .4, -.6] : [.25 * face, -.75, -.35])).geometry;
    })), LEAF);
    const big = far ? 1.35 : 1, first = vine(.235), leaves = [[first, .07 * big, -.95, .3], [first, .088 * big, .25, .05], [first, .07 * big, 1.3, -.5]].map(l => leaf(...l)); if (far) return [...wood, bark, stump, stem, ...leaves];
    const second = vine(.5); leaves.push(leaf(second, .054, -.6, .2), leaf(second, .064, .6, -.1));
    const end = vine(.585), curl = pipe(row(0, 1, 11, k => { const q = -1.9 + 6.6 * k, r = .031 - .022 * k, s = Math.min(1, 3.5 * k); return [end[0] + .012 * k, end[1] + s * (.04 + r * Math.cos(q)), end[2] - s * (.04 + r * Math.sin(q))]; }), t => .0048 - .0018 * t, LEAF, { sides: 3 });
    /** A point on the flat faces of the wood itself, and a hair above them. */
    const over = (y, turn) => { const i = Math.min(rows.length - 2, rows.findLastIndex(q => q <= y)), f = (y - rows[i]) / (rows[i + 1] - rows[i]), c = n * (turn - Math.floor(turn)), j = Math.floor(c), [a, b] = [rows[i], rows[i + 1]].map(q => { const [u, v] = [j, j + 1].map(k => on(q, k / n)); return u.map((p, k) => p + (v[k] - p) * (c - j)); }), p = a.map((q, k) => q + (b[k] - q) * f), [z, x] = heart(y), l = Math.hypot(p[0] - x, p[2] - z); return [p[0] + .0016 * (p[0] - x) / l, p[1], p[2] + .0016 * (p[2] - z) / l]; };
    /** A furrow of the dry wood: a dark line, thin at both ends, that turns with the grain and bends around a knot. Each is long: a round spot on a knot beside a twig would look like the head of a bird. */
    const furrow = (from, to, t, w) => dull(skin(row(from, to, 7, (y, f) => { const h = w * Math.sin(Math.PI * (.04 + .92 * f)) / wide(y) / TAU; return [-h, h].map(d => over(y, grain(y) + t + d)); }), M.hollow));
    return [...wood, bark, stump, spur, stem, ...leaves, curl, ...[[.15, .34, 0, .0024], [.15, .26, .6, .002], [.215, .31, .36, .0024], [.28, .46, .5, .0026], [.34, .53, 0, .0024], [.44, .52, .78, .0022], [.5, .67, .55, .0022], [.55, .69, 0, .0018]].map(f => furrow(...f))];
  };
  return { near: build(false), far: build(true) };
}
