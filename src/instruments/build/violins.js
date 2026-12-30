// The bowed strings from one plan: violin, viola, cello, double bass and viola da gamba differ in their measures and in a few parts.
// The instrument lies on its back. x: across, y: up, z: along. The upper edge of the body is at z = 0, its lower end at +z, and the scroll at -z.
import { M, shade } from '../../core/materials.js';
import { hz, pretty, stop } from '../../core/music.js';
import { group, mesh, weld } from '../../core/kit.js';
import { curve, outline, pipe, plate, quarter, ribbon, skin, smooth, spot, widthOf } from './shapes.js';

const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** The value at x from a list of [x, value]. */
const table = (list, x) => { let i = 1; while (i < list.length - 1 && x > list[i][0]) i++; const [a, p] = list[i - 1], [b, q] = list[i]; return p + (q - p) * clamp((x - a) / (b - a)); };
const letter = n => pretty(n).replace(/-?\d/, '');

/**
 * One side of the body: the upper bout, the waist and the lower bout, as points [share of the width, share of the length]. In the waist 0 is the narrowest place and 1 the corner.
 * Traced from photos: the violin from backs of 1694 and 1893, the shoulders of the bass from one of the 18th century (all in the Metropolitan Museum of Art), the viol from the one in the Victoria and Albert Museum.
 * corners: where the upper bout ends, where the waist begins and ends, and where the lower bout begins. The end of a corner is cut square.
 */
const UPPER = [[0, 0], [.131, .0011], [.262, .0051], [.388, .0128], [.512, .0238], [.632, .0371], [.739, .0555], [.831, .078], [.904, .1042], [.958, .1329], [.991, .1635], [1, .1949], [.99, .2264], [.961, .2572], [.923, .2874], [.911, .3186], [.968, .3465]];
const WAIST = [[1, .357], [.779, .3572], [.559, .3581], [.345, .363], [.168, .3745], [.067, .392], [.019, .4114], [.001, .4312], [.002, .4511], [.016, .4709], [.046, .4906], [.089, .5101], [.143, .5293], [.228, .5477], [.369, .5628], [.561, .5724], [.779, .575], [.98, .5752]];
const LOWER = [[.888, .592], [.863, .6245], [.886, .6574], [.927, .6889], [.966, .7206], [.99, .7536], [.999, .7871], [.989, .8207], [.96, .8532], [.911, .8838], [.846, .9115], [.765, .9357], [.672, .9558], [.569, .9714], [.46, .9826], [.346, .9902], [.232, .9953], [.116, .9989], [0, 1]];
const OUTLINE = {
  violin: { upper: UPPER, waist: WAIST, lower: LOWER, corners: [.3465, .357, .5752, .592] },
  bass: { upper: [[.155, 0], [.207, .0267], [.305, .0467], [.411, .0646], [.518, .0821], [.624, .1001], [.724, .1197], [.814, .1414], [.89, .1655], [.95, .1919], [.988, .2201], [1, .2495], [.986, .2788], [.958, .3076], [.94, .3368], [.972, .365]], waist: WAIST, lower: LOWER, corners: [.365, .3745, .588, .603] },
  viol: { upper: [[.207, 0], [.334, .0147], [.454, .0318], [.569, .0505], [.678, .071], [.776, .094], [.858, .1197], [.923, .1478], [.968, .1777], [.993, .2086], [1, .2401], [.987, .2715], [.953, .302]], waist: [[1, .303], [.769, .3071], [.554, .3176], [.358, .3318], [.185, .3493], [.062, .3712], [.007, .3963], [.01, .4221], [.055, .4474], [.139, .4716], [.255, .494], [.406, .5139], [.593, .5295], [.801, .5415], [1, .5552]], lower: [[.928, .556], [.961, .5943], [.986, .6329], [.999, .672], [.999, .7111], [.986, .7502], [.958, .7887], [.914, .8262], [.852, .862], [.774, .8956], [.68, .9264], [.567, .9528], [.439, .9738], [.299, .9896], [.152, .9985], [0, 1]], corners: [.302, .303, .5552, .556] },
};
OUTLINE.cello = OUTLINE.violin;
/** The f-hole from its upper eye to its lower eye: [to the outside, along the body from the notches, width], as shares of its length. The first and the last width are the eyes. Traced from the cello of 1893 in the Metropolitan Museum of Art. */
const FHOLE = [[0, -.375, .098], [-.023, -.404, .065], [-.007, -.435, .049], [.023, -.463, .029], [.052, -.48, .015], [.078, -.489, .005], [.104, -.482, .016], [.127, -.469, .031], [.163, -.44, .046], [.197, -.388, .059], [.225, -.316, .062], [.239, -.238, .072], [.248, -.114, .08], [.252, 0, .081], [.257, .114, .077], [.269, .228, .072], [.288, .303, .065], [.316, .365, .055], [.347, .407, .046], [.381, .443, .031], [.41, .466, .016], [.44, .48, .005], [.469, .469, .016], [.502, .451, .036], [.529, .42, .062], [.541, .381, .098], [.534, .342, .143]];
/** The three pieces in meters, as points [half width, z]. z grows from point to point. */
function sideOf({ kind, body, upper, waist, lower }) {
  const L = body / 1000, a = upper / 2000, b = waist / 2000, c = lower / 2000, { corners: [z1, z2, z3, z4], ...o } = OUTLINE[kind], tipA = o.upper.at(-1)[0] * a, tipB = o.lower[0][0] * c;
  const move = (l, from, to) => { const p = l[0][1], q = l.at(-1)[1]; return l.map(([x, z]) => [x, from + (z - p) * (to - from) / (q - p)]); }, mid = o.waist.reduce((s, q) => (q[0] < s[0] ? q : s))[1];
  const run = (l, n) => { let last = -L; return smooth(l.map(([x, z]) => [x, z * L, 0]), n).map(q => [Math.max(0, q.x), last = Math.max(last + 4e-4 * L, q.y)]); };
  return [run(move(o.upper, 0, z1).map(([x, z]) => [x * a, z]), 40), run(move(o.waist.map(([x, z]) => [b + x * ((z < mid ? tipA : tipB) - b), z]), z2, z3), 34), run(move(o.lower, z4, 1).map(([x, z]) => [x * c, z]), 44)];
}
/** The same line, moved to the inside by d. */
const inset = (pts, d) => pts.map(([x, z], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [Math.max(0, x - d * (b[1] - a[1]) / l), z + d * (b[0] - a[0]) / l]; });

/** The same for the three pieces of a side, as a line of inlay: two of them end in a point inside each corner. */
function inlaid(pieces, d) {
  const q = pieces.map(l => inset(l, d));
  for (const i of [0, 1]) {
    const tip = [0, 1].map(k => (pieces[i].at(-1)[k] + pieces[i + 1][0][k]) / 2), a = q[i], b = q[i + 1];
    find: for (let m = a.length - 1; m > a.length - 14; m--) for (let n = 0; n < 13; n++) {
      const [p, r] = [a[m - 1], a[m]], [u, v] = [b[n], b[n + 1]], w = (r[0] - p[0]) * (v[1] - u[1]) - (r[1] - p[1]) * (v[0] - u[0]), s = ((u[0] - p[0]) * (v[1] - u[1]) - (u[1] - p[1]) * (v[0] - u[0])) / w, t = ((u[0] - p[0]) * (r[1] - p[1]) - (u[1] - p[1]) * (r[0] - p[0])) / w;
      if (s >= 0 && s <= 1 && t >= 0 && t <= 1) { const x = [p[0] + s * (r[0] - p[0]), p[1] + s * (r[1] - p[1])], end = [mix(x[0], tip[0], .25), mix(x[1], tip[1], .25)]; q[i] = [...a.slice(0, m), x, end]; q[i + 1] = [end, x, ...b.slice(n + 1)]; break find; }
    }
  }
  return q;
}

/** An arched plate. row: [half the width, z] from one end to the other, arch(z): half the width of the arch, beyond it the plate is level. high, low: the faces at (x, z), and at the edge itself when edge is true. */
function arched(row, arch, high, low, hint) {
  const cols = line(22, q => Math.sin((q - .5) * Math.PI)), face = y => row.map(([w, z]) => { const a = Math.min(w, arch(z)); return [[-w, y(-w, z, true), z], ...cols.map(c => [c * a, y(c * a, z, false), z]), [w, y(w, z, true), z]]; }), a = face(high), b = face(low), loop = f => [...f.map(r => r.at(-1)), ...[...f].reverse().map(r => r[0])];
  return group(skin(a, hint), skin(b, hint, { flip: true }), skin([loop(a), loop(b)], hint, { around: true }));
}

/** A body along +z. f(t) gives the cross-section as runs of points, clockwise as seen from +z. A run is smooth, and two runs meet in an edge. */
function loft(n, f, hint) {
  const rows = line(n, f), cap = (r, flip) => { const p = r.flat(), c = [0, 1, 2].map(k => p.reduce((s, q) => s + q[k], 0) / p.length); return skin([[...p, p[0]].map(() => c), [...p, p[0]]], {}, { flip }); };
  return weld(group(rows[0].map((_, r) => skin(rows.map(q => q[r]), {})), cap(rows[0], false), cap(rows[n], true)), hint);
}
/** A thin wall that follows a side of the body, on the right (s = 1) or on the left (s = -1). */
function wall(pts, d, thick, low, high, s, hint) {
  const out = inset(pts, d), inn = inset(pts, d + thick), P = ([x, z], y) => [s * x, y(z), z], f = s > 0, strip = (a, b, flip) => skin(a.map((_, i) => [a[i], b[i]]), {}, { flip }), ol = out.map(p => P(p, low)), oh = out.map(p => P(p, high)), il = inn.map(p => P(p, low)), ih = inn.map(p => P(p, high));
  return weld(group(strip(ol, oh, f), strip(il, ih, !f), strip(oh, ih, f), strip(ol, il, !f), strip([ol[0], il[0]], [oh[0], ih[0]], !f), strip([ol.at(-1), il.at(-1)], [oh.at(-1), ih.at(-1)], f)), hint);
}

/**
 * The head from the side. u: along the neck, away from the nut, v: up from the fingerboard, both as shares of the length of the head. back: from the chin to the scroll, front: from the nut to the scroll, chin: from its tip to the neck.
 * radii: how far the edge of the scroll is from its eye at each quarter of a turn, beginning at the back. pegs: from the lowest string to the highest, for the bass with the angle of the machine.
 * Traced from photos: a violin of 1694 (Metropolitan Museum of Art), the head on a cello of 1734 (Philharmonie de Paris), and a bass of today (Wikimedia Commons).
 */
const HEADS = {
  violin: { back: [[-.044, -.343], [.005, -.319], [.063, -.305], [.132, -.301], [.203, -.309], [.267, -.335], [.338, -.38], [.421, -.433], [.487, -.479], [.557, -.514], [.655, -.535], [.773, -.539]], front: [[0, -.058], [.079, -.061], [.159, -.063], [.26, -.071], [.333, -.09], [.408, -.13], [.48, -.18], [.533, -.232], [.58, -.286], [.633, -.338], [.69, -.364], [.773, -.352]], chin: [[-.049, -.304], [-.064, -.256], [-.094, -.22], [-.15, -.19]],
    eye: [.773, -.219], radii: [.32, .22, .17, .153, .133, .101, .093, .087, .065, .046, .043], turns: 2.4, pegs: [[.069, -.182], [.422, -.325], [.543, -.401], [.233, -.217]] },
  cello: { back: [[-.109, -.316], [-.048, -.306], [.034, -.289], [.107, -.281], [.164, -.292], [.225, -.317], [.329, -.379], [.435, -.446], [.547, -.5], [.646, -.525], [.784, -.529]], front: [[0, -.058], [.098, -.063], [.206, -.08], [.295, -.109], [.382, -.148], [.48, -.228], [.586, -.316], [.656, -.352], [.713, -.362], [.784, -.343]], chin: [[-.107, -.267], [-.119, -.206], [-.146, -.17], [-.19, -.147]],
    eye: [.784, -.216], radii: [.313, .2125, .168, .162, .1275, .097, .091, .095, .061, .036, .033], turns: 2.3, pegs: [[.075, -.188], [.457, -.353], [.59, -.424], [.239, -.222]] },
  bass: { back: [[-.109, -.319], [-.057, -.293], [-.003, -.278], [.052, -.269], [.117, -.271], [.176, -.282], [.238, -.31], [.311, -.353], [.385, -.403], [.503, -.486], [.578, -.52], [.655, -.541], [.737, -.546], [.814, -.536]], front: [[0, -.045], [.061, -.044], [.13, -.048], [.21, -.065], [.309, -.094], [.403, -.141], [.47, -.192], [.548, -.258], [.603, -.312], [.651, -.352], [.728, -.374], [.814, -.362]], chin: [[-.097, -.262], [-.095, -.221], [-.107, -.183], [-.151, -.143]],
    eye: [.814, -.231], radii: [.305, .182, .182, .182, .131, .1, .101, .094, .073, .05, .044], turns: 2.3, pegs: [[.15, -.158, .2], [.43, -.297, .55], [.548, -.385, .75], [.268, -.203, .35]] },
  viol: { back: [[-.08, -.215], [0, -.205], [.15, -.23], [.3, -.28], [.45, -.32], [.56, -.325], [.65, -.3]], front: [[0, -.04], [.14, -.042], [.28, -.08], [.4, -.13], [.5, -.165], [.58, -.17], [.65, -.2]], chin: [[-.085, -.18], [-.105, -.16], [-.15, -.145]], eye: [.65, -.2], pegs: [[.085, -.11], [.225, -.15], [.37, -.2], [.43, -.225], [.285, -.168], [.145, -.126]] },
};
/** The value at x in a list with equal steps, on a smooth curve through all of them. */
const between = (l, x) => { const i = Math.floor(x), f = x - i, [a, b, c, d] = [-1, 0, 1, 2].map(j => l[Math.min(l.length - 1, Math.abs(i + j))]); return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * b - a - 3 * c + d))); };
/** The pegbox: two cheeks, and a floor that is solid at the scroll and at the chin. w0, w1: its half width at both ends, low: the lowest line of the neck at the nut. */
function pegbox(k, H, kind, w0, w1, thick, low, hint, inlay) {
  const { back, front, chin, eye } = HEADS[kind], path = l => smooth(l.map(([u, v]) => [-u * H, v * H, 0]), 36).map(p => [p.x, p.y]), B = path(back), F = path(front), end = eye[0] * H, half = z => (z > 0 ? w0 * (1 - .62 * clamp(z / (.18 * H))) : mix(w0, w1, clamp(-z / end))), under = smooth([back[0], ...chin.filter(q => q[1] * H < low), [-.21, low * .97 / H]].map(([u, v]) => [-u * H, v * H, 0]), 14).map(p => [p.x, p.y]).slice(1), root = [.1 * H, low * .5];
  const lay = (pts, depth, shift) => { const m = k.extrude(pts, depth, hint), g = m.geometry.rotateY(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, shift(p.getX(i), p.getZ(i))); p.needsUpdate = true; g.computeVertexNormals(); return m; };
  const top = F.map(([a, b]) => [-a, b]), floor = B.map(([z, y]) => { const t = -z / end; return [z, Math.min(y + H * (t < .74 ? .05 : mix(.05, .25, clamp((t - .74) / .1))), table(top, -z) - H * .002)]; }).filter(([z]) => z < -.012 * H).reverse();
  const strips = inlay ? [1, -1].map(s => k.tube(F.map(([z, y]) => [s * (half(z) - thick * .5), y + .0002, z]), thick * .16, inlay, 40, 6)) : [];
  return [strips, ...[1, -1].map(s => lay([...F, ...[...B].reverse(), ...under, root], thick, (x, z) => s * (half(z) - thick / 2) + x)), lay([...B, ...floor, [-.012 * H, F[0][1] - .03 * H], root, ...[...under].reverse()], 1, (x, z) => Math.sign(x) * (half(z) - thick * .9))];
}
/** The scroll: a band that winds up and grows to both sides, so that each turn stands out from the one before. w0, eye: its half width at the pegbox and at the eye. */
function scroll(k, H, kind, w0, eye, hint) {
  const { eye: [u0, v0], radii, turns } = HEADS[kind], R = t => (t > turns ? radii.at(-1) : between(radii, t * 4)) * H, W = t => table([[0, w0], [.25, w0 * .88], [.5, w0 * .95], [.75, mix(w0, eye, .1)], [1, mix(w0, eye, .28)], [1.5, mix(w0, eye, .55)], [2, mix(w0, eye, .8)], [turns, eye * .95]], t), P = (t, r, x) => { const a = t * 2 * Math.PI; return [x, v0 * H - r * Math.cos(a), -u0 * H - r * Math.sin(a)]; };
  const at = f => line(110, q => f(q * turns)), cols = line(12, q => 2 * q - 1), band = skin(at(t => cols.map(c => P(t, R(t) - H * .018 * Math.sin(Math.PI * Math.abs(c)) ** 2 * clamp((1.3 - t) / .3), c * W(t)))), {});
  const cheek = s => skin(at(t => line(4, q => P(t, mix(R(t), R(t + 1), q), s * W(t) * (1 - .13 * Math.min(1, t * 3) * Math.sin(Math.PI * q / 2) ** 2)))), {}, { flip: s < 0 }), r = radii.at(-1) * H * 1.06, hub = pipe(line(12, q => [(2 * q - 1) * eye * 1.04, v0 * H, -u0 * H]), t => r * Math.min(1, .72 + 3 * Math.min(t, 1 - t)), hint, { sides: 24 });
  return group(band, cheek(1), cheek(-1), hub);
}

/** The carved head of a viol: a woman with a braid around her hair. It grows out of the pegbox at (0, y, z) and looks up, away from the back. w0: half the width of the pegbox. */
function lady(k, H, w0, hint) {
  const h = .29 * H, bump = (x, c, s) => Math.exp(-(((x - c) / s) ** 2)), A = (n, near = 0) => line(n, q => { const t = q * n / (n + 1) * 2 * Math.PI; return t - near * Math.sin(t); }), row = (list, a) => [1, 2, 3, 4].map(c => table(list.map(l => [l[0], l[c]]), a));
  // Rows from the neck to the crown: [height, half the width, front, back, middle], as shares of the height of the face and hair.
  const body = [[-.52, w0 / h, .16, -.3], [-.36, .27, .17, -.27], [-.2, .2, .17, -.24], [-.07, .2, .18, -.27], [-.03, .215, .24, -.29], [.02, .235, .345, -.31], [.08, .275, .37, -.33], [.17, .315, .38, -.36], [.3, .345, .39, -.39], [.45, .36, .39, -.42], [.6, .36, .38, -.43], [.75, .335, .345, -.4], [.88, .26, .26, -.32], [.97, .13, .13, -.17], [1, .02, .02, -.03]].map(([a, x, f, b]) => [a, x, f, b, 0]);
  const width = a => { const e = .022, m = [-1, 0, 1].map(d => row(body, a + d * e)); return m[0].map((v, i) => (m[0][i] + 2 * m[1][i] + m[2][i]) / 4); }, face = (a, t) => { // t: 0 is the tip of the nose
    const d = Math.abs(t > Math.PI ? t - 2 * Math.PI : t); return .1 * bump(d, 0, .15) * (a < .37 ? bump(a, .37, .035) : bump(a, .37, .13)) + .022 * bump(d, 0, .3) * bump(a, .235, .028) + .02 * bump(d, 0, .26) * bump(a, .175, .025) + .03 * bump(d, 0, .32) * bump(a, .06, .05) - .035 * bump(d, .42, .2) * bump(a, .47, .05) + .014 * bump(d, .4, .35) * bump(a, .57, .03) + .012 * bump(d, .72, .25) * bump(a, .32, .09); };
  const P = (a, t, grow = 0) => { const [x, f, b] = width(a), c = (f + b) / 2, r = (f - b) / 2, g = 1 + grow; return [x * Math.sin(t) * g * h, (c + (r + (a > 0 ? face(a, t) : 0)) * Math.cos(t) * g) * h, -a * h]; };
  const flesh = skin(line(66, q => A(53, .72).map(t => P(mix(-.52, 1, q), t))), {}, { around: true, ends: true });
  // The hair lies as a cap over the head. Its edge runs from the forehead behind the ear to the neck, and soft waves go to the back.
  const edgeOf = t => { const d = Math.abs(t > Math.PI ? t - 2 * Math.PI : t); return d < 1.05 ? .76 - .06 * (d / 1.05) ** 2 : mix(.7, -.12, clamp((d - 1.05) / .75) ** .8); };
  const hair = skin(line(16, q => A(59).map(t => { const e = edgeOf(t), a = mix(e, .995, q); return P(a, t, (.03 + .05 * Math.sin(Math.PI * Math.min(.5, q * 3)) + .018 * Math.sin(t * 13 + a * 9)) * (q ? 1 : -.6)); })), {}, { around: true, ends: true });
  // Braids lie across the back of the head from ear to ear, and a lock falls on each side of the neck.
  const bead = k.ball(.062 * h, {}, 10), arc = (n, wide, y, up) => line(n - 1, q => { const t = mix(-1.32, 1.32, q); return [Math.sin(t) * wide * h, y(Math.cos(t)) * h, -up(Math.cos(t)) * h, t * .7, 1.15, .85, .95]; });
  const braid = k.many(bead, [...arc(14, .345, c => .02 + .168 * c, c => .8 + .13 * c), ...arc(12, .35, c => -.12 - .04 * c, c => .62 + .35 * c), ...arc(11, .33, c => -.24 - .13 * c, c => .5 + .28 * c)], hint);
  const lock = k.many(bead, [1, -1].flatMap(s => line(8, q => [s * mix(.375, .3, q) * h, (-.03 - .2 * q - .03 * Math.sin(q * 9)) * h, (.55 * q - .33) * h, s * .5, mix(1, 1.25, q), .8, 1.1])), shade(hint, -.06)), bun = k.ball(.17 * h, hint, 18); bun.geometry.scale(1.1, .8, 1).translate(0, -.45 * h, -.5 * h);
  const eyes = [1, -1].map(s => { const e = k.ball(.052 * h, hint, 12), q = P(.475, s * .4); e.geometry.scale(1.25, .7, .62).translate(q[0], q[1] - .012 * h, q[2]); return e; }), dark = shade(hint, -.4), lines = [k.tube([-.24, -.12, 0, .12, .24].map(t => P(.206, t, .004)), .009 * h, dark, 16, 5), ...[1, -1].map(s => k.tube([.16, .28, .42, .58, .7].map((t, i) => P(.55 + [0, .022, .032, .022, 0][i], s * t, .004)), .008 * h, dark, 16, 5))], pearls = k.many(k.ball(.036 * h, {}, 10), A(19).map(t => { const q = P(-.25, t, .06); return [q[0], q[1], q[2]]; }), M.ivory);
  const g = turn_(group(weld(flesh, hint), weld(hair, shade(hint, -.12)), braid, lock, bun, eyes, lines, pearls), -.12); g.position.set(0, -.232 * H, -.7 * H); return g;
}
/** Turns an object about the x axis. */
const turn_ = (o, a) => { o.rotation.x = a; return o; };

/** Half of a bridge as shares of the half width of its feet and of its height. up: curves from the foot to the top corner, legs: from the foot to the middle, heart: [y, r], eye: [x, y, r]. */
const BRIDGES = {
  violin: { up: [[[1, 0], [1, .055]], [[.98, .065], [.72, .125], [.58, .21], [.6, .32], [.82, .43], [1.02, .485]], [[1.06, .53], [1.04, .58]], [[.98, .6], [.85, .615], [.8, .69], [.86, .85]]], legs: [[.5, 0], [.43, .09], [.29, .19], [.12, .23], [0, .19]], heart: [.55, .08], eye: [.6, .505, .1] },
  cello: { up: [[[1, 0], [1, .045]], [[.98, .05], [.78, .09], [.7, .2], [.62, .34], [.66, .43], [.84, .495]], [[.9, .53], [.88, .565]], [[.82, .58], [.68, .6], [.62, .68], [.64, .88]]], legs: [[.6, 0], [.54, .07], [.44, .24], [.28, .37], [.12, .425], [0, .4]], heart: [.62, .065], eye: [.42, .51, .06] },
  viol: { up: [[[1, 0], [1, .06]], [[.98, .07], [.86, .13], [.8, .27], [.84, .4], [.98, .5]], [[1.02, .56], [.99, .61]], [[.93, .63], [.89, .69], [.94, .82]]], legs: [[.7, 0], [.65, .1], [.52, .29], [.32, .42], [.12, .47], [0, .44]], heart: [.68, .07], eye: [.52, .585, .085] },
};
BRIDGES.bass = BRIDGES.cello;
/** h: the height in the middle, w: half the width of the feet, crown(x): how much lower the edge is beside the middle, foot(x): the same for the belly. */
function bridgeOf(k, kind, h, w, thick, crown, foot) {
  const q = BRIDGES[kind], bent = l => (l.length < 3 ? l : smooth(l.map(p => [...p, 0]), l.length * 4).map(p => [p.x, p.y])).map(([x, y]) => [x * w, y * h]), half = q.up.flatMap(bent).slice(0, -1), top = q.up.at(-1).at(-1)[0] * w, legs = bent(q.legs), round = (x, y, rx, ry, a, b, n) => line(n, t => [x + rx * Math.cos(mix(a, b, t)), y + ry * Math.sin(mix(a, b, t))]), mirror = l => l.map(([x, y]) => [-x, y]).reverse();
  const edge = line(14, t => { const x = top * (1 - 2 * t); return [x, h + crown(x)]; }), [hy, hr] = q.heart, [ex, ey, er] = q.eye, heart = [...round(0, hy * h, hr * h * 1.5, hr * h, 0, Math.PI, 10), [0, (hy - hr * 2.1) * h]], eye = s => round(s * ex * w, ey * h, er * h, er * h, 0, 2 * Math.PI, 14).slice(0, -1);
  const m = k.extrude([...half, ...edge, ...mirror(half), ...legs.map(([x, y]) => [-x, y]), ...legs.slice(0, -1).reverse()], thick, M.maple, [heart, eye(1), eye(-1)]), p = m.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = clamp(p.getY(i) / h); p.setZ(i, p.getZ(i) * (1 - .62 * t)); p.setY(i, p.getY(i) + foot(p.getX(i)) * (1 - t) ** 2); } m.geometry.computeVertexNormals(); return m;
}

/** A bow on y = 0, where the hair touches the string, with the frog at -x. all: the whole length, size: the thickness of stick, frog and head against a violin bow. */
function bowOf(k, all, size, viol) {
  const { box, cyl, extrude, bar } = k, m = v => v / 1000 * size, knob = m(viol ? 16 : 12), L = all - knob, X = v => -all / 2 + knob + v, E = X(L), wood = shade(M.varnish, viol ? -.2 : -.12), g = group(), black = viol ? .07 : .078;
  // A modern stick bends to the hair, a viol bow bends away from it.
  const y = viol ? t => m(18) + m(15) * Math.sin(Math.PI * clamp(t * .94 + .03)) ** .9 - m(8.6) * t ** 3 : t => m(21) - m(14) * Math.sin(Math.PI * clamp(t) ** .85) + m(1) * t, r = t => m(viol ? 4.6 - 1.9 * t : 4.4 - 1.6 * t), end = 1 - m(viol ? 24 : 22) / L, yE = y(end), rE = r(end);
  g.add(pipe(line(34, q => [X(L * end * q), y(end * q), 0]), t => r(t * end), wood, { sides: 12 }));
  // The head: modern like the blade of an axe, on the old bow like the beak of a bird.
  if (viol) g.add(extrude([...curve([E - m(24.5), yE + rE], [[[E - m(13), yE + rE - m(.6)], [E - m(6), m(8)], [E, m(2.6)]]], 10), [E - m(.6), m(1)], [E - m(18), -m(.2)], ...curve([E - m(18.6), m(1.2)], [[[E - m(19.5), m(5)], [E - m(22), yE - rE - m(.5)], [E - m(36), y(1 - m(36) / L) - rE]]], 8), [E - m(24.5), yE - rE * .5]], rE * 2, wood));
  else g.add(extrude([[E - m(23), yE + rE], [E - m(17.5), yE + rE + m(.4)], ...curve([E - m(15.5), yE + rE - m(.4)], [[[E - m(11.5), m(17)], [E - m(9), m(5.6)], [E, m(4.8)]]], 10), [E - m(.4), m(3)], [E - m(24.2), m(.9)], ...curve([E - m(24.4), m(1)], [[[E - m(24.6), m(12)], [E - m(25), yE - rE - m(.4)], [E - m(37), y(1 - m(37) / L) - rE * .96]]], 10), [E - m(23), yE]], m(8.6), wood), extrude([[E + m(.6), m(4.8)], [E, m(1.9)], [E - m(24.4), -m(.6)], [E - m(24.4), m(.9)], [E - m(.4), m(3)]], m(9), M.ivory));
  // The frog: ebony with a hollow at the front, a silver ferrule and an eye of pearl. The frog of the viol bow is open on both sides. In front of it the stick is wrapped with leather and silver wire.
  const f0 = X(m(4)), F = v => f0 + m(v), roof = v => y((v + 4) * m(1) / L) - r(0) * .9;
  if (viol) g.add(extrude([[F(2), roof(2)], [F(2), roof(2) - m(1.6)], ...curve([F(5), roof(5) - m(2)], [[[F(13), roof(5) - m(2)], [F(12), m(4)], [F(1), m(6.4)]]], 8), [F(0), m(3)], [F(6), m(.8)], [F(52), m(1)], [F(46), m(2.6)], ...curve([F(40), m(3)], [[[F(29), m(3.4)], [F(29), roof(40) - m(2)], [F(42), roof(42) - m(1.8)]]], 8), [F(47), roof(47) - m(1.2)], [F(47), roof(47)]], m(9), M.ebony));
  else {
    g.add(extrude([[F(0), roof(0)], ...(size > 1.02 ? curve([F(0), m(7)], [[[F(0), m(3)], [F(2), m(1)], [F(6), m(1)]]], 6) : [[F(0), m(1)]]), [F(47), m(1)], [F(47), m(5.6)], ...curve([F(41), m(6)], [[[F(33), m(6.6)], [F(33), roof(38) - m(2.6)], [F(40), roof(40) - m(2)]]], 8), [F(48), roof(48) - m(1.4)], [F(48), roof(48)]], m(11), M.ebony), extrude([[F(37), m(6.6)], [F(37), -m(.5)], [F(47.4), -m(.5)], [F(47.4), m(6)]], m(11.8), M.silver));
    for (const s of [1, -1]) { const eye = cyl(m(3.2), m(3.2), m(.8), M.pearl, 18); eye.geometry.rotateX(s * Math.PI / 2).translate(F(18), m(9.5), s * m(5.3)); g.add(eye); }
  }
  const wrap = (a, b, more, hint) => g.add(pipe(line(5, q => { const t = mix(a, b, q); return [X(L * t), y(t), 0]; }), q => r(mix(a, b, q)) + m(more), hint, { sides: 12 })); if (!viol) { wrap(black, black + .034, .9, M.black); wrap(black + .034, black + .12, .5, M.silver); }
  const tail = X(0), turned = [.8, .8, .4, .78, .9, .78, .4, .5, .6, .5, .1]; g.add(viol ? pipe(line(20, q => [tail - q * knob, y(0), 0]), t => m(4.6) * between(turned, t * 10), M.ivory, { sides: 14 }) : bar([tail - knob, y(0), 0], [tail, y(0), 0], m(4.3), M.silver, 14));
  const a = F(viol ? 6 : 47), b = E - m(viol ? 17 : 20), hair = box(b - a, m(.9), m(10), M.hair); hair.position.set((a + b) / 2, 0, 0); g.add(hair); return g;
}

/** One friction peg. s: the side of its head, turned: how far the player has turned it. */
function peg(k, s, r, reach, inner, turned, wide) {
  const { bar, ball } = k, flat = ball(r * 2.6, M.ebony, 20); flat.geometry.scale(1.12, .3, wide).translate(s * (reach + r * 5.6), 0, 0);
  const o = group(bar([-s * inner, 0, 0], [s * reach, 0, 0], r, M.ebony, 12), bar([s * reach, 0, 0], [s * (reach + r * .9), 0, 0], r * 1.6, M.ebony, 14), bar([s * (reach + r * .9), 0, 0], [s * (reach + r * 3), 0, 0], r * .95, M.ebony, 12), flat, bar([s * (reach + r * 8.4), 0, 0], [s * (reach + r * 9), 0, 0], r * .5, M.ivory, 10)); o.rotation.x = turned; return o;
}
/** One machine of a double bass: a key behind the pegbox turns a worm, and the worm turns the wheel on the shaft that winds the string. x: the outer face of the cheek, turned: how far the key leans toward the neck. */
function machine(k, s, x, inner, turned) {
  const { extrude, bar, box, helix, at, slab } = k, R = .0148, teeth = 22, wz = .0205, wx = s * (x + .0085);
  const gear = extrude(line(teeth * 4 - 1, q => { const i = Math.round(q * (teeth * 4 - 1)), a = i / teeth / 4 * 2 * Math.PI, r = R + (i % 4 < 2 ? .0022 : 0); return [r * Math.cos(a), r * Math.sin(a)]; }), .005, M.brass, []); gear.geometry.rotateY(Math.PI / 2).translate(s * (x + .0062), 0, 0);
  const plate = slab(.043, .0024, .053, .009, shade(M.brass, -.14)); plate.geometry.rotateZ(Math.PI / 2).translate(s * (x + .0014) + .0012, -.001, .008);
  const coil = helix(.0042, .0034, 6, .0015, M.steel); coil.geometry.translate(wx, -.0105, wz);
  // The key has the shape of a leaf with two lobes, and one looks at its edge from the side of the head.
  const lobe = line(24, q => { const a = q * 2 * Math.PI; return [.0145 * Math.sin(a) * (1 + .12 * Math.cos(2 * a)), .0165 * (1 - Math.cos(a)) * (1 - .16 * Math.exp(-(((a - Math.PI) / .5) ** 2)))]; }).slice(0, -1), key = extrude(lobe.map(([a, b]) => [a, -b]), .0028, M.steel); key.geometry.rotateY(.5 * s).translate(wx, -.063, wz);
  const screws = [[.0175, -.0155], [.0175, .031], [-.0195, -.0155], [-.0195, .031]].map(([y, z]) => bar([s * (x + .002), y, z], [s * (x + .0036), y, z], .0024, M.brass, 10));
  const o = group(plate, gear, bar([-s * inner, 0, 0], [s * (x + .0115), 0, 0], .0052, M.brass, 16), bar([wx, .016, wz], [wx, -.066, wz], .0028, M.steel, 10), coil, at(box(.012, .0055, .0095, M.brass), wx, .0105, wz), at(box(.012, .0055, .0095, M.brass), wx, -.018, wz), bar([wx, -.041, wz], [wx, -.045, wz], .0042, M.steel, 12), screws, key); o.rotation.x = -turned; return o;
}

/**
 * p: measures in millimeters, see violin.js. kind: 'violin', 'cello', 'bass' or 'viol'. hole: the length of an f-hole and the distance between the upper eyes. Optional: slope: half the width of the shoulders at the neck, bevel: the fingerboard is flat under the lowest string, tuners: how many strings have a fine tuner,
 * bend: [where the flat back bends, how far it rises], round: the radius of the curve of the strings, nutY: the fingerboard at the nut above the edge of the top.
 * Returns the parts for kit.assembly() and the way to play it.
 */
export function violins(k, p) {
  const { at, turn, box, cyl, ball, extrude, bar, tube } = k, mm = v => v / 1000, big = p.body / 355, viol = p.kind === 'viol', bass = p.kind === 'bass', floor = p.kind !== 'violin';
  const L = mm(p.body), pieces = sideOf(p), side = pieces.flat(), half = widthOf(side), edge = mm(p.edge ?? 4 * big), H = mm(p.arch) - edge, ribs = mm(p.ribs), over = mm(p.over ?? 2.5 * big ** .5), wood = p.wood || M.varnish;
  // The arch follows the outline without its corners, and it never gets wider than the outline: the smallest width around a place, then the mean of these.
  const calm = line(110, t => { const q = .04 * Math.min(1, t / .16, (1 - t) / .16), least = v => Math.min(...line(8, u => half(clamp(v + (2 * u - 1) * q) * L))); return [t * L, line(8, u => least(t + (2 * u - 1) * q)).reduce((a, b) => a + b) / 9]; }), arch = z => table(calm, z) * .97, long = z => Math.max(0, 1 - Math.abs(2 * z / L - 1) ** 3.2) ** .8, swell = (x, z) => H * long(z) * (.5 + .5 * Math.cos(Math.PI * Math.min(1, Math.abs(x) / Math.max(1e-6, arch(z)))));
  // Heights: the lowest point of the back is y = 0. A flat back bends up to the neck.
  const flat = !!p.bend, zb = flat ? mm(p.bend[0]) : 0, lift = z => (flat && z < zb ? (1 - z / zb) * mm(p.bend[1]) : 0), under = flat ? z => lift(z) + edge : () => H + edge, yTop = under(L) + ribs, yEdge = yTop + edge, onTop = (x, z) => yEdge + swell(x, z);

  // Strings: from the nut over the bridge to the tailpiece.
  const S = mm(p.string), stopZ = mm(p.stop), n = p.tuning.length, bridgeH = mm(p.bridge), yBridge = onTop(0, stopZ) + bridgeH, yNut = yEdge + mm(p.nutY), nutZ = stopZ - Math.sqrt(S * S - (yBridge - yNut) ** 2), crown = x => -x * x / 2 / mm(p.round), across = i => i / (n - 1) - .5;
  const wNut = mm(p.nut), spread = mm(p.spread), gauge = i => mm(mix(p.gauge[0], p.gauge[1], i / (n - 1))), over_ = mm(.5 * big ** .5), nut = i => { const x = across(i) * wNut * .74; return [x, yNut + over_ + crown(x) + gauge(i), nutZ]; }, foot = i => { const x = across(i) * spread; return [x, yBridge + crown(x) + gauge(i), stopZ]; };
  const tailZ = stopZ + S / 6, tailY = mix(yBridge, yEdge, .36), tail = i => { const x = across(i) * spread * (viol ? .7 : .78); return [x, tailTop(x, tailZ) + ridge * 1.8 + gauge(i), tailZ + hollow(x)]; };

  // Top and back, ribs, and what is inside.
  const steps = pieces.flat().filter(([, z], i, a) => i && z - a[i - 1][1] > 1e-7), row = side[0][0] > 0 ? [side[0], ...steps] : steps, thin = rim => edge * (rim ? 1 : .72);
  const rim = (d, w, hint, y = onTop) => inlaid(pieces, d).flatMap((q, i) => [1, -1].map(s => ribbon(q.filter(([x], j) => i || p.slope || !j || x > 1e-4).map(([x, z]) => [s * x, z]), w, y, hint, .0004 * big ** .5))), purfling = rim(mm(4.4 * big ** .8), mm(1.2 * big ** .8), M.ebony);
  const hole = s => {
    // The f of the violin family stands beside the bridge, and the C of the viol opens to the outside.
    const spotAt = (x, z, r) => spot(s * x, stopZ + z, r, onTop, M.hollow), band = (pts, w) => ribbon(pts.map(([x, z]) => [s * x, stopZ + z]), w, onTop, M.hollow);
    if (viol) { const c = v => v / 56 * mm(p.waist) / 2, u = v => v / 355 * L; return [band(curve([c(42.5), u(-46)], [[[c(40), u(-43)], [c(39.3), u(-36)], [c(39.8), u(-22)]], [[c(40.6), u(-2)], [c(46), u(13)], [c(58), u(18)]]], 14), t => mm(5.2 * big) * (.4 + .6 * Math.sin(Math.PI * t))), spotAt(c(43.6), u(-45.4), mm(3 * big)), spotAt(c(59.6), u(16.6), mm(3.9 * big))]; }
    const [F, eyes] = p.hole.map(mm), f = smooth(FHOLE, 70), put = ([x, z]) => [eyes / 2 + x * F, z * F], notch = d => band([[.252 + d * .03, d * .024], [.252 + d * .058, d * .028]].map(put), t => .03 * F * (1 - .9 * t));
    return [band(f.map(q => put([q.x, q.y])), t => f[Math.round(t * 70)].z * F), ...[FHOLE[0], FHOLE.at(-1)].map(([x, z, d]) => spotAt(...put([x, z]), d * F / 2)), notch(1), notch(-1)];
  };
  const binding = d => (p.binding ? rim(mm(1.8), mm(3.4), M.ivory, d) : null), top = group(arched(row, arch, onTop, (x, z, rim) => onTop(x, z) - thin(rim), { ...M.spruce, tone: .74 }), purfling, binding(), weld(group(hole(1)), M.hollow), weld(group(hole(-1)), M.hollow));
  const r11 = mm(11 * big), button = extrude([[-r11, 0], ...line(14, t => [-r11 * Math.cos(Math.PI * t), r11 * Math.sin(Math.PI * t)])], edge, wood); button.geometry.rotateX(-Math.PI / 2).translate(0, under(0) - edge / 2, 0);
  const narrow = (z, d) => Math.min(half(z - d), half(z), half(z + d));
  const brace = (z, w, h) => { const b = narrow(z, w / 2) - over - mm(5 * big ** .5), m = box(b * 2, h, w, M.spruce); return at(turn(m, z < zb ? Math.atan(mm(p.bend[1]) / zb) : 0), 0, under(z) - (z < zb ? .0005 : 0), z); }, postZ = stopZ + mm(5 * big ** .8), beamH = mm(5 * big ** .8);
  const back = group(flat ? [plate(row.filter(([, z]) => z < zb).concat([[half(zb), zb]]), z => under(z), () => edge, wood, 8), plate([[half(zb), zb], ...row.filter(([, z]) => z > zb)], z => under(z), () => edge, wood, 8), brace(zb + mm(9 * big ** .7), mm(12 * big ** .7), beamH * .8), brace(postZ, mm(34 * big ** .6), beamH), brace(L * .8, mm(12 * big ** .7), beamH * .8)] : arched(row, arch, (x, z, rim) => H - swell(x, z) + thin(rim), (x, z) => H - swell(x, z), wood), viol ? null : button);
  // The ribs run inside the edge, and two of them meet in a line at each corner.
  const run = pieces.map(q => inset(q, over)), meet = [0, 1].map(i => { const a = run[i].at(-1), b = run[i + 1][0], e = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; run[i][run[i].length - 1] = run[i + 1][0] = e; return e; });
  const bouts = run.map((q, i) => (i === 2 ? [...q.slice(0, -1), [1e-4, L - over]] : q)), thick = mm(1.3 * big ** .8), lining = mm(6 * big ** .8), corner = [[meet[0], -1], [meet[1], 1]];
  // The end blocks fill the curve of the ribs. w: the largest width, d: the depth, e: 1 at the lower end, -1 at the neck.
  const block = (w, d, e) => { const line_ = inset(pieces[e > 0 ? 2 : 0], over + thick * 1.05), z0 = e > 0 ? L - d : d, q = line_.filter(([x, z]) => x <= w / 2 && (e > 0 ? z > z0 : z < z0 && z > over + thick)), pts = e > 0 ? q : [...q].reverse(), y = under(e > 0 ? L : 0) + .0003, x0 = pts[0][0], m = extrude([[x0, z0], ...pts, ...pts.map(([x, z]) => [-x, z]).reverse(), [-x0, z0]], yTop - y - .0006, M.spruce); m.geometry.rotateX(Math.PI / 2).translate(0, (yTop + y) / 2, 0); return m; };
  const studs = p.binding ? [1, -1].flatMap(s => corner.map(([q]) => { const [x, z] = q, y = under(z); return bar([s * x, y, z], [s * x, yTop, z], mm(1.6), M.ivory, 8); })) : [];
  const sides = group([1, -1].flatMap(s => bouts.flatMap(q => [wall(q, 0, thick, under, () => yTop, s, shade(wood, .06)), wall(q.slice(2, -2), thick, thick * 1.6, () => yTop - lining, () => yTop - .0002, s, M.spruce)])),
    [1, -1].flatMap(s => corner.map(([[, zc], e]) => { const q = mm(8.5 * big ** .9), z = zc + e * q, y = Math.max(under(z - q), under(z + q)); return at(cyl(q, q, yTop - y - .0008, M.spruce, 5), s * (narrow(z, q) - over - thick * 1.5 - q * .8), y + .0004, z); })), block(mm(48 * big ** .9), mm(16 * big ** .8), -1), block(mm(44 * big ** .9), mm(15 * big ** .8), 1), p.slope ? at(box(2 * (mm(p.slope) - over), yTop - under(0), thick, shade(wood, .06)), 0, under(0), over + thick / 2) : null, studs);
  const postX = spread * .42, postR = mm(3 * big ** .8), postY = under(postZ) + (flat ? beamH : -swell(postX, postZ) - edge * .28), post = at(cyl(postR, postR, onTop(postX, postZ) - edge * .72 - postY, M.spruce, 16), postX, postY, postZ);
  const barX = z => -postX * mix(.8, 1.15, z / L), beam = skin(line(24, t => { const z = mix(.12, .87, t) * L, x = barX(z), y = onTop(x, z) - edge * .73, h = mm(2.5 * big) + mm(8.5 * big ** .9) * Math.sin(Math.PI * t) ** .8, w = mm(2.7 * big ** .9); return [[x - w, y, z], [x + w, y, z], [x + w * .8, y - h, z], [x - w * .8, y - h, z]]; }), shade(M.spruce, .08), { around: true, ends: true });

  // Fingerboard, neck and head. The strings rise from the nut to the bridge, and the fingerboard stays just below them.
  const boardL = mm(p.board), boardEnd = nutZ + boardL, stringY = z => mix(yNut + over_, yBridge, (z - nutZ) / (stopZ - nutZ)), slant = (stringY(boardEnd) - mm(p.clear) - yNut) / boardL, tilt = Math.atan(slant), boardY = z => yNut + (z - nutZ) * slant, boardW = z => mix(wNut, mm(p.boardEnd), (z - nutZ) / boardL) / 2, onBoard = (x, z) => { const w = boardW(z), e = p.bevel ? -.4 * w : -1; return boardY(z) + (x < e ? mix(crown(-w), crown(e), (x + w) / (e + w)) : crown(x)); }, thickB = mm(p.boardThick ?? 4.4 * big ** .7);
  const board = loft(12, t => { const z = nutZ + boardL * t, w = boardW(z), y = onBoard(w, z), low = boardY(z) + crown(w) - thickB; return [...(p.bevel ? [[-1, -.4], [-.4, 1]] : [[-1, 1]]).map(([a, b]) => line(12, q => { const x = mix(a, b, q) * w; return [x, onBoard(x, z), z]; })), [[w, y, z], [w * .96, low, z]], [[w * .96, low, z], [-w * .96, low, z]], [[-w * .96, low, z], [-w, y, z]]]; }, p.boardWood || M.ebony);
  const frame = (hint, pts) => ribbon(pts, mm(2.2), onBoard, hint), lines = p.binding ? [1, -1].map(s => frame(M.ivory, line(20, t => { const z = mix(nutZ + mm(2), boardEnd - mm(2), t); return [s * (boardW(z) - mm(2.6)), z]; }))).concat(frame(M.ivory, line(12, t => [(2 * t - 1) * (boardW(boardEnd) - mm(2.6)), boardEnd - mm(2.6)]))) : [];
  const nutPart = at(box(wNut, mm(4 * big ** .8) + over_, mm(5 * big ** .7), p.binding ? M.ivory : M.ebony), 0, yNut + crown(wNut / 2) - mm(3 * big ** .8), nutZ - mm(2.6 * big ** .7));
  const HL = mm(p.head), deepN = mm(p.neck ?? 13 * big ** .75), heel = mm(24 * big ** .8), rest = mm(9 * big ** .8), neckLow = under(0) - (viol ? edge : 0), from = nutZ - mm(4.4 * big ** .7) - .02 * HL, neckAt = t => mix(.92, 1.08, t);
  const shaft = loft(30, t => { const z = t < .3 ? mix(from, -heel - rest, t / .3) : mix(-heel - rest, over + .001, (t - .3) / .7), w = Math.min(boardW(Math.max(nutZ, z)) * .965, p.slope ? Math.max(mm(p.slope) - over, 0) : 1), y = boardY(z) + crown(boardW(z)) - thickB, q = clamp((z + heel + rest) / heel), root = 1 - Math.sqrt(1 - q * q), deep = mix(deepN * neckAt(t), Math.max(deepN, y - neckLow), root); return [[[-w, y, z], [w, y, z]], line(16, a => [w * Math.cos(Math.PI * a) * (1 - .12 * root * Math.sin(Math.PI * a)), y - deep * Math.sin(Math.PI * a) ** mix(.8, .5, root), z])]; }, wood);
  const w0 = wNut / 2 + mm(.6 * big), w1 = mm(p.throat ?? 8.5 * big ** .9), cheek = mm(4.6 * big ** .8), O = [0, yNut, nutZ - mm(4.4 * big ** .7)], put = (x, uu, v) => { const c = Math.cos(tilt), s = Math.sin(tilt), a = uu * HL, b = v * HL; return [x, O[1] - a * s + b * c, O[2] - a * c - b * s]; }, lay = o => at(turn(o, -tilt), ...O);
  const [strips, ...box_] = pegbox(k, HL, p.kind, w0, w1, cheek, -thickB - deepN * .92, wood, p.binding && M.ivory), head = group(weld(group(shaft, lay(group(box_, viol ? null : scroll(k, HL, p.kind, w1, mm(p.eye) / 2, wood)))), wood), viol ? lay(group(strips, lady(k, HL, w1, wood))) : null);

  // Pegs: the lowest string goes to the peg next to the nut, on its own side, as on real instruments.
  const { pegs: spots, eye: [headEnd] } = HEADS[p.kind], sideAt = i => (i < n / 2 ? -1 : 1), wallAt = uu => mix(w0, w1, uu / headEnd), rp = mm(3.6 * big ** .75);
  const boxEnd = i => { const [uu, v] = spots[i]; return put(across(i) * w1 * .9, uu, v + rp * 1.3 / HL); };
  const pegs = group(p.tuning.map((_, i) => { const [uu, v, turned] = spots[i], s = sideAt(i), w = wallAt(uu), o = p.machines ? machine(k, s, w, w - cheek, turned) : peg(k, s, rp, w + mm(12 * big ** .7), w + mm(2.5 * big ** .7), [.5, -.45, .85, -.3, .7, -.8][i], viol ? .78 : 1); return lay(at(group(o, bar([boxEnd(i)[0] - rp * .7, 0, 0], [boxEnd(i)[0] + rp * .7, 0, 0], rp * 1.3, viol && i > 1 ? M.gut : M.nickel, 12)), 0, v * HL, -uu * HL)); }));

  // Bridge, tailpiece, and what holds the instrument.
  const wf = mm(p.feet) / 2, bridgeNode = at(bridgeOf(k, p.kind, bridgeH, wf, mm(4.2 * big ** .75), crown, x => onTop(x, stopZ) - onTop(0, stopZ) - .0003), 0, onTop(0, stopZ), stopZ);
  const a0 = tailZ - mm(7 * big ** .8), b0 = viol ? L + mm(26) : L - mm(7 * big), endY = yEdge + mm(viol ? 16 : 5 * big), tw = spread * (viol ? .43 : .6), shape = viol ? t => mix(1, .66, t) : t => table([[0, 1], [.05, .96], [.12, .85], [.2, .74], [.3, .63], [.4, .56], [.5, .51], [.6, .48], [.85, .47], [.94, .47], [.98, .42], [1, .32]], t), sheet = mm(viol ? 5 : 3.2 * big ** .8), ridge = viol ? 0 : mm(.95 * big ** .8), hollow = x => (viol ? 0 : mm(3.4 * big ** .8) * (1 - (x / tw) ** 2)), tailTop = (x, z) => { const t = (z - a0) / (b0 - a0), w = tw * shape(t); return mix(tailY, endY, t) + sheet * (viol ? .3 : .9) * (1 - (x / w) ** 2); };
  const plank = loft(26, t => { const z = mix(a0, b0, t), w = tw * shape(t), y = mix(tailY, endY, t), out = q => { const x = (2 * q - 1) * w; return [x, z + hollow(x) * (1 - t) ** 6]; }; return [line(8, q => { const [x, v] = out(q); return [x, tailTop(x, z), v]; }), [[w, y, z], [w * .9, y - sheet, z]], line(8, q => { const [x, v] = out(1 - q); return [x * .9, y - sheet, v]; }), [[-w * .9, y - sheet, z], [-w, y, z]]]; }, p.fitting || M.ebony);
  const ledge = viol ? null : tube(line(12, q => { const x = (2 * q - 1) * tw * shape((tailZ - a0) / (b0 - a0)); return [x, tailTop(x, tailZ) + ridge * .6, tailZ + hollow(x)]; }), ridge, M.ebony, 24, 8);
  const holeZ = x => tailZ + hollow(x) + mm(viol ? 4 : 6.5 * big ** .8), holes = p.tuning.map((_, i) => { const x = tail(i)[0], z = holeZ(x), r = mm((viol ? 2.4 : 2) * big ** .5); return spot(x, z, r, tailTop, M.steel, .0006); }), saddle = at(box(mm(30 * big ** .8), mm(4.5 * big) + edge * .5, mm(6 * big ** .8), M.ebony), 0, yEdge - edge * .5, L - mm(3.2 * big ** .8));
  // Small screws for the last bit of tuning, on the p.tuners highest strings.
  const tuners = p.tuning.slice(n - (p.tuners || 0)).map((_, i) => { const x = tail(n - p.tuners + i)[0], z = tailZ + mm(16.5 * big ** .8), y = tailTop(x, z), e = v => mm(v * big ** .8); return group(bar([x, y, z], [x, y + e(5), z], e(1.2), M.steel, 10), bar([x, y + e(5), z], [x, y + e(7.2), z], e(2.5), M.steel, 14)); });
  const midY = under(L) + ribs * .5, gr = mm(1.1 * big ** .7), gut = [5, 4].map(q => mm(q * big ** .8)), cord = viol ? null : tube([[-gut[0], endY - sheet, b0 - mm(4 * big)], [-gut[0], yEdge + mm(4.6 * big), L - mm(3 * big ** .8)], [-gut[1], yTop - mm(2 * big), L + mm(1.6 * big ** .8)], [-gut[1] * .6, midY - mm(4.6 * big ** .8), L + mm(3.5 * big ** .8)], [gut[1] * .6, midY - mm(4.6 * big ** .8), L + mm(3.5 * big ** .8)], [gut[1], yTop - mm(2 * big), L + mm(1.6 * big ** .8)], [gut[0], yEdge + mm(4.6 * big), L - mm(3 * big ** .8)], [gut[0], endY - sheet, b0 - mm(4 * big)]], gr, M.black, 48, 8);
  const edgeOf = z => tw * shape((z - a0) / (b0 - a0)) - mm(2.4), inlay = p.binding ? [1, -1].map(s => ribbon(line(16, t => { const z = mix(a0 + mm(2), b0 - mm(2), t); return [s * edgeOf(z), z]; }), mm(2), tailTop, M.ivory)).concat(ribbon(line(8, t => [(2 * t - 1) * edgeOf(a0), a0 + mm(2.4)]), mm(2), tailTop, M.ivory)) : [];
  const hook = viol ? (() => { const z = L + mm(6), w = mm(15); return group(at(box(w, endY + mm(9) - neckLow - mm(20), mm(11), M.ebony), 0, neckLow + mm(14), z), at(box(w + .0012, mm(2.5), mm(12.2), M.ivory), 0, endY + mm(6), z)); })() : null;
  const pin = viol ? hook : p.endpin ? (() => { const y = midY, q = mm(p.pinWidth), z1 = L + mm(p.endpin); return group(bar([0, y, L - over], [0, y, L + mm(9)], mm(bass ? 21 : 15), M.ebony, 28), bar([0, y, L + mm(9)], [0, y, L + mm(bass ? 40 : 30)], mm(bass ? 15 : 11), M.ebony, 28), bar([0, y, L + mm(bass ? 40 : 30)], [0, y, L + mm(bass ? 46 : 35)], mm(bass ? 16 : 12), M.steel, 28), bar([0, y, L - mm(40)], [0, y, z1], q / 2, M.steel, 16), bar([mm(8), y, L + mm(bass ? 28 : 21)], [mm(bass ? 30 : 23), y, L + mm(bass ? 28 : 21)], mm(3), M.steel, 10), bar([mm(bass ? 30 : 23), y, L + mm(bass ? 28 : 21)], [mm(bass ? 34 : 27), y, L + mm(bass ? 28 : 21)], mm(bass ? 9 : 7), M.steel, 16), bass ? bar([0, y, z1 - mm(4)], [0, y, z1 + mm(26)], mm(12), M.rubber, 18) : (() => { const c = cyl(q / 2, mm(.6), mm(18), M.steel, 16); c.geometry.rotateX(Math.PI / 2).translate(0, y, z1); return c; })()); })()
    : group(bar([0, midY, L - mm(5 * big)], [0, midY, L + mm(2.4 * big)], mm(3.6 * big), M.ebony, 20), bar([0, midY, L + mm(2.4 * big)], [0, midY, L + mm(7 * big)], mm(6 * big), M.ebony, 24));
  const chin = p.chin ? (() => {
    // A cup like a kidney on the side of the low string, held by a clamp at the end of the body.
    const cx = -mm(p.lower) * .285, cz = L - mm(40), y0 = yEdge + mm(8), at2 = (a, r) => [cx + mm(37) * r * Math.cos(a), cz + mm(29) * r * (Math.sin(a) + .16 * Math.cos(a) ** 2 - .1)], rows = line(8, r => line(35, q => { const a = q * 35 / 36 * 2 * Math.PI, [x, z] = at2(a, r); return [x, y0 + mm(9) * r ** 2.4 + mm(3) * r * Math.max(0, Math.sin(a)), z]; })), low = rows.map(r => r.map(([x, y, z]) => [x, y - mm(4), z]));
    const x0 = cx + mm(24), z0 = L - mm(3.2);
    return group(weld(group(skin(rows, {}, { around: true, flip: true }), skin(low, {}, { around: true }), skin([rows.at(-1), low.at(-1)], {}, { around: true, flip: true })), M.ebony), at(box(mm(34), mm(9), mm(27), M.ebony), x0, yEdge + mm(.6), z0 - mm(12)),
      [-10, 10].map(d => { const x = x0 + mm(d), z = z0 + mm(4 - (d < 0 ? 2.4 : 0)); return group(bar([x, H - mm(1), z], [x, yEdge + mm(3), z], mm(1.5), M.nickel, 8), bar([x, H + mm(9), z], [x, H + mm(20), z], mm(2.6), M.nickel, 10), at(box(mm(9), mm(2), mm(10), M.nickel), x, H - mm(3), z - mm(3.5)), at(box(mm(8), mm(5), mm(8), M.ebony), x, yEdge + mm(1.4), z)); }));
  })() : null;
  const strings = group(p.tuning.map((_, i) => { const r = gauge(i), hint = viol ? (i < 2 ? M.silver : M.gut) : i === n - 1 && !floor ? M.steel : M.nickel; return group(bar(nut(i), foot(i), r, hint, 6), bar(foot(i), tail(i), r, hint, 6), bar(tail(i), [tail(i)[0], tailTop(tail(i)[0], holeZ(tail(i)[0])), holeZ(tail(i)[0])], r, hint, 6), bar(nut(i), boxEnd(i), r, hint, 6)); }));

  // Gut frets, two turns each, tied around the neck: the distance of each semitone from the nut.
  const fretZ = i => nutZ + stop(S, i) * (stopZ - nutZ) / S, frets = p.frets ? group(line(p.frets - 1, t => { const i = Math.round(t * (p.frets - 1)) + 1; return [-1, 1].map(d => { const z = fretZ(i) + d * mm(.75), w = boardW(z), g = mm(.65), y = boardY(z) + crown(w) - thickB, deep = deepN * neckAt(.3 * (z - from) / (-heel - rest - from)); return tube([...line(8, q => { const x = (1 - 2 * q) * w; return [x, onBoard(x, z) + g, z]; }), [-w - g, y, z], ...line(8, q => [-(w * .965 + g) * Math.cos(Math.PI * q), y - (deep + g) * Math.sin(Math.PI * q) ** .8, z]).slice(1, -1), [w + g, y, z], [w - g, onBoard(w, z) + g, z]], g, M.gut, 44, 5); }); }).flat()) : null;

  // The bow crosses the strings halfway between the fingerboard and the bridge. The bow hand is on the side of the high string for a violin on the shoulder, and on the side of the low string for a cello between the knees.
  const bowZ = mix(stopZ, boardEnd, .5), level = i => { const t = (bowZ - nutZ) / (stopZ - nutZ); return [mix(nut(i)[0], foot(i)[0], t), mix(nut(i)[1], foot(i)[1], t) + gauge(i)]; }, bowNode = group(turn(bowOf(k, mm(p.bow), p.bowSize ?? 1, viol), 0, floor ? 0 : Math.PI, 0)), middle = (n - 1) >> 1, hairUp = mm(.1), bowAt = [0, Math.max(level(middle)[1], level(middle + 1)[1]) + hairUp, bowZ];
  /** The angle at which the bow touches this string alone. */
  const chord = (i, j) => { const a = level(i), b = level(j); return Math.atan2(b[1] - a[1], b[0] - a[0]); }, lean = i => (i === 0 ? 1.6 * chord(0, 1) - .6 * chord(0, 2) : i === n - 1 ? 1.6 * chord(n - 2, n - 1) - .6 * chord(n - 3, n - 1) : chord(i - 1, i + 1));

  const dot = ball(mm(4.2 * big ** .7), M.sound, 16), finger = group(dot); finger.visible = false;
  const up = mm(p.step ?? 62 * big ** .75), out = mm(70) * big ** .6, part = (name, note, node, explode, more) => ({ name, note, node, explode, ...more });
  const parts = [
    part('Top plate', viol ? 'Thin spruce with two C-holes. It moves the air.' : 'Thin spruce with two f-holes. It moves the air.', top, [0, up * 3.1, 0]),
    part('Bass bar', 'A strip of spruce that is glued under the bass side of the top.', beam, [[0, up * 1.95, 0], [mm(p.lower * .82), up * 1.95, 0]]),
    part('Sound post', 'A loose spruce stick that stands between top and back.', post, [[0, up * 1.75, 0], [mm(p.lower * 1.05), up * 1.3, 0]]),
    part('Ribs', 'Thin bent maple with blocks in the corners.', sides, [0, up * .8, 0]),
    part('Back', flat ? 'A flat plate of maple. It bends toward the neck, and bars across it keep it flat.' : 'Maple. It gives the body its strength and swings with the top.', back, [0, 0, 0]),
    part(viol ? 'Neck and head' : 'Neck and scroll', viol ? 'Maple. The carved head has no work to do.' : 'Maple. The scroll has no work to do.', head, [0, up * .8, -out]),
    part('Fingerboard', viol ? 'It lies under the strings, and the frets go around it.' : 'Ebony, because the fingers and strings wear it down.', group(board, lines, nutPart), [0, up * 2.2, -out]),
    ...(frets ? [part('Frets', 'Seven loops of gut, tied around the neck. One can move them to tune a note.', frets, [0, up * 3.2, -out])] : []),
    part(p.machines ? 'Tuning machines' : 'Pegs', p.machines ? 'Worm gears hold the thick strings.' : 'Tapered pegs hold by friction alone.', pegs, [0, up * 2.3, -out]),
    part('Bridge', 'Stands only by the pressure of the strings. It rocks and drives the top.', bridgeNode, [0, up * 4.1, 0]),
    part('Tailpiece', 'Holds the lower ends of the strings.', group(plank, ledge, holes, tuners, inlay, cord, viol ? null : saddle), [0, up * 4.1, mm(40) * big]),
    viol ? part('Hook bar', 'A small post at the end of the body. The tailpiece hooks over it.', pin, [0, up * .8, mm(90) * big ** .5]) : p.endpin ? part('Endpin', 'Carries the instrument on the floor.', pin, [0, up * .8, mm(90) * big ** .5]) : part('End button', 'Holds the loop of the tailpiece.', pin, [0, up * .8, mm(60)]),
    ...(chin ? [part('Chin rest', 'Keeps the chin off the wood.', chin, [-mm(70), up * 3.4, mm(30)])] : []),
    part('Strings', `${p.tuning.map(letter).join(', ')} from low to high.`, group(strings, finger), [0, up * 5, 0]),
    part('Bow', 'Horsehair with rosin grips the string and lets it go, once in every swing.', bowNode, [0, up * 5.9, 0], { at: bowAt }),
  ];

  /** The string and the place on it for a note: the highest string that can sound it. */
  const pick = note => { let i = 0; for (let j = 0; j < n; j++) if (note >= p.tuning[j]) i = j; const by = note - p.tuning[i]; return { i, by, from: stop(1, by) }; }, on = (i, t) => { const a = nut(i), b = foot(i); return a.map((v, c) => mix(v, b[c], t)); }, tied = by => p.frets && by && by <= p.frets;
  const play = {
    low: p.tuning[0], high: p.high, middle: p.middle, bends: true, speed: .55,
    /** Moves the parts for a note. t: seconds since the note began. null puts all at rest. */
    act(note, t = 0) {
      if (note == null) { finger.visible = false; bowNode.position.set(0, 0, 0); bowNode.rotation.set(0, 0, 0); return; }
      const { i, by, from } = pick(note), a = lean(i), q = level(i), swing = (.16 + .27 * Math.abs(Math.sin(t * p.stroke))) * mm(p.bow) /* only to the right: the text of the page is at the left */; finger.visible = by > 0;
      // On a viol the finger presses just behind the fret, and the fret ends the string.
      if (by > 0) { const v = on(i, tied(by) ? from - .3 * (from - stop(1, by - 1)) : from); finger.position.set(v[0], v[1] + mm(2.2) * big ** .5, v[2]); }
      bowNode.rotation.z = a; bowNode.position.set(q[0] + swing * Math.cos(a), q[1] + hairUp - bowAt[1] + swing * Math.sin(a), 0);
    },
    /** The part of the string that sounds, as a wave: { on, kind, k, pts, dir }. */
    wave(note) { const { i, from } = pick(note); return [{ on: 'Strings', kind: 'string', k: 1, pts: [on(i, from), on(i, 1)], dir: [1, 0, 0], size: mm(14) * big ** .6 }]; },
    say(note) { const { i, by, from } = pick(note), s = `${n > 4 ? `${pretty(p.tuning[i])}` : letter(p.tuning[i])} string`, times = `${Math.round(hz(note))} times in a second`, rest = Math.round((1 - from) * p.string); return !by ? `Open ${s}: all ${p.string} mm swing ${times}.` : tied(by) ? `${s}, fret ${by}. The fret ends the string ${Math.round(from * p.string)} mm from the nut, and ${rest} mm swing ${times}.` : `${s}. The finger stops it ${Math.round(from * p.string)} mm from the nut, and ${rest} mm swing ${times}.`; },
  };
  return { parts, play, dims: [mm(p.lower), yBridge, L - put(0, 1, 0)[2]] };
}
