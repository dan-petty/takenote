// Small models of the electronic instruments, for the stage, the field and the range. Each stands upright on y = 0 and shows its front to +z.
// All measures in this file are millimeters. real() makes them meters at the end.
import { M, shade } from '../../core/materials.js';
import { frames, smooth } from '../build/shapes.js';

const RED = shade(M.felt, .05), ORANGE = shade(M.copper, .3), YELLOW = M.gold, GREEN = shade(M.screen, .45), BLUE = M.paint, WHITE = M.white, IVORY = M.ivory, BLACK = M.black, DARK = shade(M.black, .12), GREY = shade(M.grey, -.12), OFF = shade(M.white, -.1), OAK = shade(M.pear, .08), GLASS = M.screen, STEEL = M.steel;
const PI = Math.PI, seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)), grid = (m, n, f) => seq(m, i => seq(n, j => f(i, j)));
const real = (k, ...parts) => { const g = k.group(...parts); g.scale.setScalar(.001); return k.group(g); };

// Pieces of a panel. x: along it, y: up, z: out of it. A piece is a list of corners with their normals, and one() joins pieces into one mesh.
// A panel has hundreds of small things in many sizes. So they have only the faces that one can see, and all of one color are one mesh.
const quad = (a, b, c, d) => { const [u, w] = [b, d].map(q => q.map((v, i) => v - a[i])), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; return [a, b, c, a, c, d].map(p => [...p, ...n.map(v => v / l)]); };
/** A block without a back, around (x, y). d: how far it stands out. With d below 1 it is only a face, for lines and prints. */
const box = (x, y, w, h, d = .8, z = 0) => { const [a, b, c, e] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2], t = z + d, P = q => [[a, c, q], [b, c, q], [b, e, q], [a, e, q]], F = P(t), B = P(z); return [quad(...F), d < 1 ? [] : [0, 1, 2, 3].map(i => quad(B[i], B[(i + 1) % 4], F[(i + 1) % 4], F[i]))]; };
/** A round knob, or a round spot with d below 1. */
const knob = (x, y, r, d = .8, z = 0, n = 8) => { const A = seq(n, i => [Math.cos(i / n * 2 * PI), Math.sin(i / n * 2 * PI)]), at = (i, q) => [x + r * A[i % n][0], y + r * A[i % n][1], q], wall = (i, q) => [...at(i, q), ...A[i % n], 0], t = z + d; return [seq(n - 2, i => [at(0, t), at(i + 1, t), at(i + 2, t)].map(p => [...p, 0, 0, 1])), d < 1 ? [] : seq(n, i => [wall(i, z), wall(i + 1, z), wall(i + 1, t), wall(i, z), wall(i + 1, t), wall(i, t)])]; };
/** The lines around a field. */
const frame = (x, y, w, h, t = 2) => [box(x, y + h / 2, w, t), box(x, y - h / 2, w, t), box(x - w / 2, y, t, h), box(x + w / 2, y, t, h)];
/** A cord or a thin bent rod along points. */
const cord = (pts, r = 2.6, n = 8, sides = 3) => { const F = frames(smooth(pts, n)), ring = f => seq(sides + 1, j => { const a = j / sides * 2 * PI, q = [0, 1, 2].map(i => f.n.getComponent(i) * Math.cos(a) + f.b.getComponent(i) * Math.sin(a)); return [f.p.x + q[0] * r, f.p.y + q[1] * r, f.p.z + q[2] * r, ...q]; }), R = F.map(ring); return seq(n, i => seq(sides, j => [R[i][j], R[i + 1][j], R[i + 1][j + 1], R[i][j], R[i + 1][j + 1], R[i][j + 1]])); };
/** A patch cord from one socket to another. It hangs down in front of the panel, but not below its lower edge. */
const patch = ([x, y], [u, v], sag = 60, out = 38, r) => cord([[x, y, 0], [x + (u - x) * .08, y - sag * .15, out], [(x + u) / 2, Math.max(14, Math.min(y, v) - sag), out * 1.1], [u - (u - x) * .08, v - sag * .15, out], [u, v, 0]], r);
const one = (k, hint, ...pieces) => { const v = pieces.flat(Infinity), n = v.length / 6, p = new Float32Array(n * 3), q = new Float32Array(n * 3), g = new k.T.BufferGeometry(); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { p[i * 3 + j] = v[i * 6 + j]; q[i * 3 + j] = v[i * 6 + 3 + j]; } g.setAttribute('position', new k.T.BufferAttribute(p, 3)); g.setAttribute('normal', new k.T.BufferAttribute(q, 3)); return k.mesh(g, hint); };
/** A panel on the side view of a case, from its lower edge [z, y] to its upper edge. */
const deck = (k, [z, y], [v, u], ...m) => k.at(k.turn(k.group(...m), Math.atan2(u - y, z - v) - PI / 2), 0, y, z);
/** A case from its side view [[z, y], ...]. x: its middle. */
const rim = (k, hint, side, wide, x = 0) => k.at(k.turn(k.extrude(side, wide, hint), 0, -PI / 2), x, 0, 0);
/** Two side walls that stand a little over the case between them. */
const cheeks = (k, hint, side, wide, t) => k.weld(k.group([-1, 1].map(s => rim(k, {}, side, t, s * (wide - t) / 2))), hint);

const TOP = 700; // the top of a table. Keys on it are then 77 cm above the floor, and the arms of a seated player lie flat on them.
/** A plain table with thin legs. */
function desk(k, wide, deep, high = TOP, hint = M.lightGrey) { const x = wide / 2 - 30, z = deep / 2 - 30; return k.group(k.at(k.box(wide, 25, deep, hint), 0, high - 25, 0), k.weld(k.group([[-x, -z], [x, -z], [-x, z], [x, z]].map(([a, b]) => k.at(k.box(22, high - 25, 22, {}), a, 0, b))), GREY)); }
/** Things on a table. Their heights count from its top. */
const laid = (k, wide, deep, ...parts) => k.group(desk(k, wide, deep), k.at(k.group(...parts), 0, TOP, 0)), on = (k, ...all) => real(k, laid(k, ...all));
/** A folding stand for a keyboard: two crossed bars, two feet and two arms. */
function cross(k, wide, deep, high) { const x = wide / 2, z = deep / 2; return k.weld(k.group([-1, 1].flatMap(s => [k.bar([-s * x, 14, s * 20], [s * x, high - 14, s * 20], 14, {}, 6), k.bar([s * x, 14, -z - 60], [s * x, 14, z + 60], 14, {}, 6), k.bar([s * x, high - 14, -z], [s * x, high - 14, z], 14, {}, 6)])), GREY); }
/** Piano keys in the plane of a panel: y away from the player, z up. first: the pitch class of the first key. */
function keys(k, x, y, white, first = 0, { long = 140, ivory = WHITE, up = 14, deep = .62 } = {}) { const p = 23.6, X = i => x + (i - white / 2) * p, a = [0, 2, 4, 5, 7, 9, 11].indexOf(first), L = seq(white - 1, i => i + 1); return k.group(one(k, ivory, box(x, y + long / 2, white * p, long, up)), one(k, GREY, L.map(i => [box(X(i), y + long / 2, 1.8, long, .7, up), quad([X(i) - .9, y - .7, 0], [X(i) + .9, y - .7, 0], [X(i) + .9, y - .7, up], [X(i) - .9, y - .7, up])])), one(k, BLACK, L.map(i => ([2, 6].includes((a + i - 1) % 7) ? [] : box(X(i), y + long * (1 - deep / 2), 12.5, long * deep, 11, up))))); }

/**
 * A synthesizer with keys. front, hood, back: the height at the front edge, behind the keys and at the back. left: the width of the block at the left of the keys.
 * draw: (width, length) => the meshes on the panel behind the keys. side: the meshes on the left block.
 */
function synth(k, { wide, deep, front, hood, back, left, white, first = 0, lip = 18, cheek = 18, body, panel, ends = body, strip = 0, high = 5 }, draw, side = () => []) {
  const z = deep / 2, bed = front - 12, a = z - lip, b = a - 144, W = wide - 2 * cheek, x0 = -W / 2 + left, kw = white * 23.6, right = W - left - kw, L = Math.hypot(back - hood, z + b), over = [[z + 2, 0], [z + 2, front + high], [b, hood + high], [-z - 2, back + high], [-z - 2, 0]];
  const cut = t => [b + (-z - b) * t, hood + (back - hood) * t], from = cut(strip);
  return k.group(rim(k, body, [[z, 0], [z, front], [a, front], [a, bed], [b, bed], [b, hood], [-z, back], [-z, 0]], W), cheeks(k, ends, over, wide, cheek),
    k.at(k.box(left - 1, front + 8 - bed, 144, side === null ? body : panel), -W / 2 + left / 2, bed, (a + b) / 2), right > 2 && k.at(k.box(right - 1, front + 8 - bed, 144, body), W / 2 - right / 2, bed, (a + b) / 2),
    deck(k, [a, bed], [b, bed], keys(k, x0 + kw / 2, 0, white, first)), deck(k, [a, front + 8], [b, front + 8], ...(side?.(-W / 2 + left / 2, left) || [])), deck(k, from, [-z, back], one(k, panel, box(0, L * (1 - strip) / 2, W - 2, L * (1 - strip) - 2, 2)), k.at(k.group(...draw(W, L * (1 - strip))), 0, 0, 2)));
}
/** The two wheels at the left of the keys. */
const wheels = (k, hint, x, gap = 34) => [k.weld(k.group([-1, 1].map(s => k.at(k.turn(k.cyl(26, 26, 9, {}, 12), 0, 0, PI / 2), x + s * gap / 2 + 4.5, 72, 4))), hint), one(k, BLACK, [-1, 1].map(s => box(x + s * gap / 2, 72, 15, 66)))];
/** Knobs with a top in another color. */
const topped = (k, list, r = 9, d = 13, hint = BLACK, top = M.silver) => [one(k, hint, list.map(([x, y]) => knob(x, y, r, d))), one(k, top, list.map(([x, y]) => knob(x, y, r * .62, .6, d, 6)))];

/** A flat machine with a sloped top, such as a drum computer. draw: (width, length) => the meshes on its top. */
function machine(k, { wide, deep, front, back, body, panel = body, ends = body, cheek = 0, high = 4 }, draw) {
  const z = deep / 2, W = wide - 2 * cheek, L = Math.hypot(deep, back - front);
  return k.group(rim(k, body, [[z, 0], [z, front], [-z, back], [-z, 0]], W), cheek ? cheeks(k, ends, [[z + 3, 0], [z + 3, front + high], [-z - 3, back + high], [-z - 3, 0]], wide, cheek) : null, deck(k, [z, front], [-z, back], one(k, panel, box(0, L / 2, W - 6, L - 6, 1.5)), k.at(k.group(...draw(W, L)), 0, 0, 1.5)));
}
/** A flat screen on a foot. picture: the meshes on it, around (0, 0). */
const display = (k, wide, high, foot, body, ...picture) => k.group(k.at(k.box(wide, high, 18, body), 0, foot, 0), k.at(k.box(wide * .3, 6, 150, body), 0, 0, -10), k.at(k.box(wide * .2, foot + high * .4, 8, body), 0, 0, -30), k.at(k.group(one(k, BLACK, box(0, 0, wide - 20, high - 20)), k.at(k.group(...picture), 0, 0, .8)), 0, foot + high / 2, 9));
/** A monitor with a picture tube. */
const tube = (k, wide, high, deep, body, ...picture) => { const f = deep / 2; return k.group(k.at(k.box(wide, high, deep * .45, body), 0, 20, f - deep * .225), k.at(k.box(wide * .74, high * .74, deep * .55, shade(body, -.08)), 0, 20 + high * .1, -f + deep * .275), k.at(k.box(wide * .6, 20, deep * .6, DARK), 0, 0, 0), k.at(k.group(one(k, DARK, box(0, 0, wide * .84, high * .84)), k.at(k.group(...picture), 0, 0, 1)), 0, 20 + high / 2, f)); };
/** The keys of a typewriter as four rows of blocks. */
const letters = (x, y, wide, deep) => [0, 1, 2, 3].map(j => seq(j ? 10 : 3, i => (j ? box(x + (i - 4.5) * wide / 10, y + (j - 1.5) * deep / 4, wide / 10 - 3, deep / 4 - 3, 5) : box(x + [-.42, 0, .42][i] * wide, y - 1.5 * deep / 4, [.12, .58, .12][i] * wide, deep / 4 - 3, 5))));
/** A microphone on a floor stand. Its head is at a height, at z = reach. */
function microphone(k, high, reach) { return k.group(k.cyl(125, 120, 12, DARK, 16), k.weld(k.group(k.bar([0, 10, 0], [0, high - 120, 0], 9, {}, 6), k.bar([0, high - 124, 0], [0, high - 14, reach - 90], 7, {}, 6)), GREY), k.bar([0, high - 30, reach - 130], [0, high - 6, reach - 30], 15, DARK, 8), k.at(k.ball(26, STEEL, 10), 0, high, reach - 12)); }

/** Nine racks in a wall of 6.1 m. Two paper punches stand out of it like typewriters: a sloped plate, two rows of keys and a wide roll of paper. */
function rca(k) {
  const n = 9, w = 6100 / n, X = i => (i - (n - 1) / 2) * w, scopes = [1, 3, 6], dials = [0, 5, 8], cords = [2, 4, 7], disc = (x, y, r, d) => knob(x, y, r, d, 11, 7);
  const wall = [one(k, GREY, seq(n, i => seq(5, j => (dials.includes(i) && (j === 2 || j === 3) ? [] : box(X(i), 250 + j * 330, w - 80, 310 - (i + j) % 3 * 50, 10))))), one(k, STEEL, seq(n + 1, i => box(Math.max(-3010, Math.min(3010, X(i) - w / 2)), 1960, 80, 110, 16))),
    one(k, BLACK, cords.map(i => grid(3, 2, (a, b) => knob(X(i) + (a - 1) * 150, 1240 + b * 200, 34, 32, 10, 6))), seq(n, i => [0, 1].map(j => box(X(i), 1830 - j * 60, w - 200, 14, .8, 11))), scopes.map(i => [box(X(i) + 95, 1440, 130, 90, 5, 18), knob(X(i) + 60, 1320, 24, 24, 16, 6), knob(X(i) + 135, 1320, 24, 24, 16, 6)]), dials.map(i => grid(4, 4, (a, b) => disc(X(i) + (a - 1.5) * 130, 860 + b * 150, 20, .9)))),
    one(k, OFF, scopes.map(i => box(X(i), 1390, w - 170, 300, 8, 10)), dials.map(i => grid(4, 4, (a, b) => disc(X(i) + (a - 1.5) * 130, 860 + b * 150, 52, .5))), scopes.map(i => seq(2, j => box(X(i) - 60, 420 + j * 230, 260, 150, 4, 10)))), one(k, GREEN, scopes.map(i => knob(X(i) - 110, 1400, 95, 6, 18, 16)))];
  const punch = x => [k.at(k.box(480, 70, 330, STEEL), x, 850, 165), rim(k, STEEL, [[14, 1330], [26, 1330], [106, 1010], [94, 1010]], 420, x), k.at(k.turn(k.cyl(22, 22, 520, BLACK, 6), 0, 0, PI / 2), x + 260, 966, 300), k.at(k.turn(k.cyl(58, 58, 420, WHITE, 12), 0, 0, PI / 2), x + 210, 966, 300), rim(k, WHITE, [[354, 966], [358, 966], [350, 560], [346, 560]], 420, x), deck(k, [225, 921], [90, 960], one(k, BLACK, grid(6, 2, (a, b) => box(x + (a - 2.5) * 66, 35 + b * 60, 50, 42, 16))))];
  return real(k, k.box(6100, 2100, 560, M.iron), k.at(k.group(...wall, ...punch(X(2)), ...punch(X(4)), one(k, BLACK, cords.map(i => [[-230, 40, 170], [-60, 210, 330], [130, -150, 110]].map(([a, b, sag]) => cord([[X(i) + a, 1960, 0], [X(i) + (a + b) / 2, 1960 - sag, 90], [X(i) + b, 1960, 0]], 11, 5))))), 0, 0, 280));
}

/** Rows of black modules in walnut cases, with a keyboard in front. */
function modular(k) {
  const units = [2, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1, 2], u = 1186 / units.reduce((a, b) => a + b), row = turn => { let x = -593; return units.map((_, i) => units[(i + turn) % units.length]).map(n => { x += n * u; return [x - n * u / 2, n]; }); };
  const rows = [[145, 0], [395, 5], [680, 11]].map(([y, t]) => [y, row(t)]), all = f => rows.map(([y, r]) => r.map(([x, n]) => f(x, y, n))), big = all((x, y, n) => (n > 1 ? [[x - 26, y + 60], [x + 26, y + 60], [x, y - 2]] : [])).flat(2);
  const front = k.group(one(k, BLACK, rows.map(([y]) => box(0, y, 1190, 236, 2))), one(k, STEEL, all((x, y, n) => box(x + n * u / 2, y, 4, 230, .8, 2)), all((x, y, n) => seq(n * 2, i => knob(x + (i - n + .5) * u / 2, y - 88, 9, .8, 2, 5)))),
    one(k, STEEL, all((x, y, n) => (n > 1 ? [] : knob(x, y + 45, 16, 18, 2, 5)))), one(k, STEEL, big.map(([x, y]) => knob(x, y, 21, 20, 2, 7))));
  const cords = (hint, list) => one(k, hint, list.map(([a, b, c, d, s]) => patch([a, b], [c, d], s, 80, 8))), cab = (h, y) => k.at(k.box(1240, h, 240, M.walnut), 0, y, -120);
  return real(k, desk(k, 1300, 720, 720, M.walnut), k.at(k.group(cab(530, 0), cab(275, 540), front, cords(GREY, [[-520, 57, -300, 310, 110], [260, 592, 520, 307, 120]]), cords(RED, [[-380, 592, -160, 310, 90], [40, 592, -60, 307, 90]]), cords(YELLOW, [[-60, 307, 330, 57, 90], [420, 592, 180, 307, 110]])), 0, 720, -95),
    k.at(synth(k, { wide: 930, deep: 300, front: 90, hood: 105, back: 110, left: 105, white: 29, first: 0, cheek: 14, body: M.walnut, panel: BLACK }, () => [], x => topped(k, [[x - 20, 100], [x + 20, 100], [x, 40]], 11, 14)), 0, 720, 195));
}

/** A walnut case like a desk with a high back: three rows of five modules, a sloped panel and touch plates. */
function buchla(k) {
  const [a, b, c, d] = [[288, 96], [-62, 186], [-68, 200], [-128, 770]], X = i => (i - 2) * 112, Y = j => 96 + j * 188, sock = (i, j, s) => [X(i) - 34 + s * 23, Y(j) + 74], cords = (hint, list) => one(k, hint, list.map(([p, q, sag]) => patch(sock(...p), sock(...q), sag, 60, 5.5)));
  const side = [[305, 0], [305, 118], [60, 196], [-20, 280], [-85, 787], [-305, 787], [-305, 0]];
  const up = [one(k, OFF, grid(5, 3, (i, j) => box(X(i), Y(j), 108, 180, 3))), one(k, BLACK, grid(5, 3, (i, j) => ((i + j) % 2 ? [[-24, 26], [24, 26], [0, -34]] : [[-24, 0], [24, -40]]).map(([x, y]) => knob(X(i) + x, Y(j) + y, (i * j) % 3 ? 13 : 17, 18, 3, 6))), grid(5, 3, (i, j) => seq(4, s => knob(...sock(i, j, s), 6, .8, 3, 4)))),
    cords(RED, [[[0, 2, 1], [1, 2, 3], 120], [[0, 1, 2], [2, 1, 1], 90], [[3, 2, 0], [4, 1, 1], 60]]), cords(YELLOW, [[[1, 1, 0], [0, 0, 2], 60], [[2, 2, 2], [3, 1, 2], 80], [[3, 1, 0], [1, 0, 1], 70], [[4, 2, 2], [4, 0, 1], 40]]), cords(BLUE, [[[2, 1, 3], [4, 1, 3], 130], [[1, 2, 0], [2, 0, 2], 50]]), cords(GREEN, [[[3, 0, 1], [0, 1, 0], 70], [[4, 0, 3], [2, 0, 0], 90]])];
  const low = [one(k, OFF, box(0, 180, 556, 350, 3)), one(k, DARK, box(-60, 62, 400, 90, 4)), one(k, STEEL, seq(10, i => box(-240 + i * 40, 62, 32, 78, 2, 4))), one(k, BLACK, grid(8, 3, (i, j) => knob(-238 + i * 50, 150 + j * 52, 12, 18, 3, 6)), grid(2, 4, (i, j) => knob(205 + i * 42, 60 + j * 62, 12, 18, 3, 6)))];
  return on(k, 760, 700, k.group(rim(k, M.walnut, [[305, 0], [305, 92], [288, 92], b, c, d, [-120, 787], [-305, 787], [-305, 0]], 566), cheeks(k, M.walnut, side, 610, 22), deck(k, a, b, ...low), deck(k, c, d, ...up)));
}

/** The panel folds up on a hinge and stands like the lid of a desk. */
function minimoog(k) {
  const honey = M.pear, knobs = [[-285, 118], [-302, 72], [-262, 72], ...grid(3, 3, (i, j) => [-202 + i * 44, 138 - j * 44]).flat(), ...seq(3, i => [-78, 142 - i * 40]), [8, 120], [8, 76], ...grid(3, 3, (i, j) => [106 + i * 40, 138 - j * 42]).flat(), [234, 138], [234, 54]], hinge = [-22, 114], tilt = 62 * PI / 180, H = 205;
  const lid = [k.at(k.box(690, H, 30, honey), 0, 0, -15), one(k, BLACK, box(0, H / 2 - 4, 656, H - 26, 2)), one(k, WHITE, [-228, -98, 66, 210].map(x => box(x, H / 2 - 4, 3, H - 40, .8, 2))), k.at(k.group(...topped(k, knobs, 14, 17)), 0, 0, 2), one(k, ORANGE, [[-246, 118], [-246, 60], ...[136, 116, 96].map(y => [76, y])].map(([x, y]) => box(x, y, 22, 13, 7, 2))), one(k, BLUE, [...[142, 122, 102, 82, 62].map(y => [-36, y]), [272, 136], [250, 96]].map(([x, y]) => box(x, y, 22, 13, 7, 2)))];
  return k.group(synth(k, { wide: 727, deep: 435, front: 74, hood: 98, back: 112, left: 74, white: 26, first: 5, body: honey, panel: honey, high: 3 }, () => [], x => [one(k, BLACK, box(x, 72, 66, 136, 1.5)), ...wheels(k, WHITE, x)]), k.at(k.turn(k.group(...lid), tilt - PI / 2), 0, hinge[1], hinge[0]), k.weld(k.group([-1, 1].map(s => k.bar([s * 300, 112, -190], [s * 300, 112 + H * .7, -40 - H * .42], 5, {}, 5))), STEEL));
}

/** Two flat suitcases: the one that stands is full of sliders, the other one has the keys. */
function arp(k) {
  const W = 787, H = 457, blue = shade(BLUE, -.28), groups = [[-335, 2], [-262, 4], [-160, 5], [-45, 5], [70, 6], [190, 4], [285, 3]], slide = groups.flatMap(([x, n], g) => [[330, n], [250, Math.max(2, n - 1)]].flatMap(([y, m], r) => seq(m, i => [x + i * 19, y + ((g * 7 + i * 5 + r * 3) % 4) * 11 - 16, y])));
  const main = k.turn(k.group(k.at(k.box(W, H, 180, BLACK), 0, 0, -90), one(k, blue, box(0, H / 2, W - 36, H - 36, 3)), one(k, BLACK, slide.map(([x, , y]) => box(x, y, 5, 58, .8, 3)), [-300, 300].map(x => knob(x, 82, 52, .8, 3, 16))), one(k, WHITE, slide.map(([x, y]) => box(x, y, 12, 8, 9, 3)), groups.map(([x, n]) => box(x + (n - 1) * 9.5, 388, n * 19 + 6, 3, .8, 3)), [-228, 228].map(x => box(x, 82, 2, 120, .8, 3))), one(k, STEEL, seq(26, i => knob(-330 + i * 26.4, 178, 6, .8, 3, 4)), seq(12, i => knob(-190 + i * 34, 60, 6, .8, 3, 4)), [-1, 1].flatMap(s => [0, 1].map(t => box(s * (W / 2 - 16), t ? H - 16 : 16, 34, 34, 5)))),
    k.at(one(k, GREY, cord([[-70, 0, 0], [-60, 26, 0], [60, 26, 0], [70, 0, 0]], 8, 8, 4)), 0, H, -80), one(k, M.lightGrey, patch([-90, 178], [66, 178], 60, 50, 4), patch([40, 178], [200, 178], 80, 50, 4), patch([-250, 178], [-120, 60], 30, 40, 4))), -.12);
  const board = synth(k, { wide: W, deep: 380, front: 62, hood: 74, back: 76, left: 88, white: 29, cheek: 7, lip: 26, body: BLACK, panel: DARK, high: 1 }, () => [], x => [...topped(k, [[x, 110], [x - 20, 60]], 11, 12), one(k, WHITE, [0, 1, 2].map(i => box(x + 6 + i * 13, 50, 7, 22, 8)))]);
  return on(k, 960, 720, k.at(main, 0, 22, -130), k.at(board, 0, 0, 160), one(k, M.lightGrey, cord([[-385, 50, 110], [-450, 25, 60], [-460, 25, -80], [-400, 50, -180]], 9, 12, 5)));
}

/** An L of wood with two light panels: knobs above, a board with pins and a joystick below. */
function vcs(k) {
  const a = [196, 58], b = [-34, 132], c = [-40, 140], d = [-112, 436], X = [-170, -124, -82, -42, 18, 68, 118, 166], Y = [262, 192, 122, 52], line = (x, y, w, h) => box(x, y, w, h, .8, 2), pin = [[0, 2, RED], [3, 5, RED], [6, 6, RED], [2, 8, WHITE], [5, 1, WHITE], [7, 9, WHITE], [9, 4, GREEN], [8, 7, GREEN]];
  const knobs = Y.flatMap((y, j) => X.flatMap((x, i) => ((j === 3 ? i > 5 : !i) ? [] : [[x, y]]))), up = [one(k, OFF, box(0, 152, 398, 300, 2)), one(k, BLACK, Y.slice(0, 3).map(y => line(0, y - 35, 396, 3)), line(-12, 152, 3, 296), line(92, 52, 3, 68)), ...topped(k, knobs, 13, 18), one(k, M.silver, [0, 1, 2].map(j => knob(X[0], Y[j], 23, 16, 2, 14))), one(k, BLACK, [0, 1, 2].map(j => knob(X[0], Y[j], 14, 12, 18, 8))), one(k, WHITE, box(144, 52, 66, 46, 6, 2)), one(k, BLACK, box(144, 44, 50, 3, .8, 8), quad([143, 44, 9], [146, 44, 9], [160, 66, 9], [157, 66, 9]))];
  const low = [one(k, OFF, box(0, 121, 398, 238, 2)), one(k, BLACK, box(-92, 128, 160, 160, 3, 2)), one(k, WHITE, seq(9, i => [box(-92 + (i - 4) * 18, 128, 2, 150, .8, 5), box(-92, 128 + (i - 4) * 18, 150, 2, .8, 5)])), [RED, WHITE, GREEN].map(h => one(k, h, pin.filter(p => p[2] === h).map(([i, j]) => knob(-164 + i * 16, 60 + j * 14, 6, 20, 4, 6)))), one(k, BLACK, knob(84, 148, 32, 9, 2, 14), cord([[84, 148, 8], [92, 154, 60]], 5, 1, 6)), ...topped(k, [[30, 148], [140, 148], [30, 46], [76, 46], [122, 46], [168, 46], [66, 206]], 12, 17)];
  const wall = [[209, 0], [209, 68], [180, 80], [-10, 144], [-24, 160], [-94, 444], [-180, 444], [-209, 380], [-209, 0]];
  return on(k, 640, 560, k.group(rim(k, M.walnut, [[209, 0], [209, 58], a, b, c, d, [-180, 440], [-205, 378], [-205, 0]], 400), cheeks(k, M.walnut, wall, 438, 19), deck(k, a, b, ...low), deck(k, c, d, ...up)));
}

/** A black box full of small knobs, one for each band of the voice. It joins a voice with a synthesizer, so the player has a microphone and a small keyboard. */
function vocoder(k) {
  const unit = [k.box(475, 270, 235, BLACK), k.at(k.group(one(k, DARK, box(0, 135, 435, 232, 3)), one(k, WHITE, [frame(-6, 210, 236, 62, 1.6), frame(-6, 142, 236, 62, 1.6), frame(-6, 52, 236, 104, 1.6), box(-136, 135, 2, 226), box(-176, 135, 2, 226)].flat()), one(k, BLACK, grid(10, 5, (i, j) => knob(-108 + i * 22.6, 226 - j * 32, 8.5, 12, 3, 6)), [40, 74, 108, 142, 176, 210].map(y => knob(152, y, 11, 13, 3, 7))), one(k, WHITE, grid(10, 5, (i, j) => box(-108 + i * 22.6, 226 - j * 32 + 4, 2.4, 9, .8, 15))), one(k, RED, seq(20, i => box(-108 + i * 10.7, 76, 6, 6, 3, 3)), [226, 158, 98].map(y => box(126, y, 6, 6, 3, 3))), one(k, STEEL, grid(10, 2, (i, j) => knob(-108 + i * 22.6, 52 - j * 24, 7, 3, 3, 6)), seq(4, i => [knob(-196, 100 - i * 24, 7, 3, 3, 6), knob(-156, 100 - i * 24, 7, 3, 3, 6)]), [-1, 1].flatMap(s => [18, 252].map(y => box(s * 220, y, 35, 35, 5)))), one(k, GREEN, [-196, -164, -148].map(x => box(x, 200, 7, 70, 3, 3)))), 0, 0, 117.5)];
  // The player sits behind the box. The microphone reaches over his keys to his mouth.
  const mike = [k.cyl(62, 58, 14, BLACK, 14), k.weld(k.group(k.bar([0, 10, 0], [0, 400, 0], 6, {}, 6), k.bar([0, 396, 0], [0, 500, -290], 6, {}, 6)), GREY), k.bar([0, 495, -272], [0, 515, -366], 14, DARK, 8), k.at(k.ball(25, STEEL, 10), 0, 515, -384), one(k, BLACK, cord([[40, 6, 20], [90, 6, 130], [160, 6, 190], [170, 60, 180], [164, 78, 119]], 4, 9))];
  const board = [k.box(600, 48, 200, DARK), deck(k, [90, 44], [-50, 44], keys(k, 22, 0, 22)), deck(k, [90, 48], [-90, 48], one(k, STEEL, [50, 80, 110].map(y => box(-270, y, 22, 14, 6))))];
  return on(k, 1000, 620, k.at(k.group(...unit), 240, 0, 80), k.at(k.group(...mike), -130, 0, 0), k.at(k.turn(k.group(...board), 0, PI, 0), -130, 0, -195));
}

function prophet(k) {
  const knobs = [[-397, 112], [-357, 112], [-226, 112], [-132, 112], [-52, 112], [-10, 112], [34, 112], [115, 112], [157, 112], [199, 112], [280, 112], [400, 112], [-237, 72], [-70, 72], [92, 72], [130, 72], [168, 72], [206, 72], [290, 72], [330, 72], [370, 72], [410, 72], [-414, 32], [-237, 32]];
  return synth(k, { wide: 949, deep: 415, front: 88, hood: 108, back: 151, left: 62, white: 36, body: M.walnut, panel: BLACK, strip: .3, high: 5 }, (w, l) => [k.at(k.group(...topped(k, knobs, 12, 15)), 0, 8, 0), one(k, WHITE, frame(-346, 80, 200, 124), frame(20, 80, 480, 124), frame(364, 80, 172, 124), seq(5, i => box(-380 + i * 22, 40, 13, 13, 7)), seq(3, i => box(-326 + i * 22, 78, 13, 13, 7)), seq(10, i => box(-20 + i * 24, 38, 13, 13, 7)), [310, 360, 410].map(x => box(x, 38, 13, 13, 7))), one(k, RED, box(-60, 38, 34, 14, 3), box(-104, 38, 13, 13, 7))], x => wheels(k, BLACK, x, 28));
}
function jupiter(k) {
  const bars = [[-352, 40], [-265, 126], [-150, 76], [-30, 150], [84, 60], [196, 158], [330, 72], [420, 84]], group = (hint, ...list) => one(k, hint, list.map(([x, n]) => seq(n, i => box(x + i * 17.4, 88, 14, 26, 7))));
  return synth(k, { wide: 1036, deep: 485, front: 84, hood: 98, back: 120, left: 134, white: 36, cheek: 14, body: DARK, panel: BLACK, ends: M.silver, high: 5 }, (w, l) => [one(k, ORANGE, bars.map(([x, b]) => box(x, 226, b, 14)), box(0, 126, w - 30, 3)), one(k, OFF, seq(26, i => (i % 9 === 4 ? [] : box(-330 + i * 31.5, 158 + (i * 5) % 7 * 7, 11, 9, 9)))), one(k, GREY, seq(18, i => box((i - 8.5) * 52, l - 30, 40, 8)), seq(26, i => (i % 9 === 4 ? [] : box(-330 + i * 31.5, 180, 3, 62)))), ...topped(k, [[-466, 180], [-425, 180], [-204, 180], [80, 180], [363, 180], [450, 180]], 12, 15),
    group(ORANGE, [-420, 4], [286, 4]), group(YELLOW, [-344, 4], [212, 4]), group(WHITE, [-272, 4], [70, 8]), group(GREEN, [-200, 2]), group(BLUE, [-160, 5], [380, 5]), group(RED, [-468, 1], [362, 1]), one(k, M.silver, frame(-6, 88, 112, 36, 4)), one(k, RED, box(-6, 88, 60, 14))], (x, w) => [one(k, WHITE, box(x + 26, 66, 40, 20, 26)), one(k, OFF, seq(4, i => box(x - 46 + i * 14, 58, 8, 9, 9)))]);
}
function dx7(k) {
  const brown = shade(M.walnut, -.24), row = (y, h = 15) => seq(16, i => box(62 + i * 25.4, y, 22, h, 1.2));
  return synth(k, { wide: 1018, deep: 329, front: 80, hood: 90, back: 99, left: 118, white: 36, cheek: 9, body: brown, panel: BLACK, high: 3 }, (w, l) => [one(k, GREY, box(0, l - 16, w, 3), box(0, 16, w, 2)), one(k, DARK, box(-446, 74, 46, 74, 2), box(-386, 74, 46, 74, 2)), one(k, M.silver, box(-446, 88, 26, 12, 9), box(-386, 60, 26, 12, 9)), one(k, GREEN, row(92), row(54), [0, 1].map(i => box(-330 + i * 26, 74, 22, 15, 1.2)), seq(3, i => box(-220 + i * 26, 92, 22, 15, 1.2))), one(k, RED, box(-246, 92, 22, 15, 1.2), box(-142, 92, 22, 15, 1.2)), one(k, BLUE, seq(4, i => box(-246 + i * 26, 54, 22, 15, 1.2))), one(k, OFF, box(-30, 74, 120, 40, 3)), one(k, GLASS, box(-30, 74, 100, 24, .8, 3))], x => wheels(k, BLACK, x, 42));
}
function m1(k) {
  return synth(k, { wide: 1058, deep: 356, front: 76, hood: 90, back: 101, left: 128, white: 36, cheek: 26, body: DARK, panel: BLACK, high: 9 }, (w, l) => [one(k, DARK, box(-60, 90, 300, 90, 5)), one(k, OFF, box(-60, 96, 190, 50, 2, 5)), one(k, GLASS, box(-60, 96, 172, 36, .8, 7)), one(k, STEEL, seq(8, i => box(-128 + i * 19.5, 57, 13, 7, 3, 5)), grid(5, 3, (i, j) => box(140 + i * 24, 58 + j * 24, 16, 11, 5)), grid(4, 2, (i, j) => box(-300 + i * 24, 66 + j * 26, 16, 11, 5))), one(k, GREY, box(-420, 96, 70, 4), box(-420, 70, 70, 4)), one(k, WHITE, box(-436, 96, 14, 14, 7), box(-410, 70, 14, 14, 7), box(400, 44, 120, 12))], x => [one(k, DARK, knob(x - 10, 88, 30, 3, 0, 14)), one(k, BLACK, cord([[x - 10, 88, 0], [x - 10, 90, 34]], 6, 1, 6), knob(x - 10, 90, 13, 8, 34, 8))]);
}
/** The keyboard of the first system on a stand, and beside it the computer with its disk drives and a green screen. */
function synclavier(k) {
  const wood = M.darkVarnish, lamps = grid(4, 4, (g, j) => seq(6, i => [-186 + g * 158 + i * 20, 36 + j * 34 + (j > 1 ? 22 : 0)])).flat(2);
  const board = synth(k, { wide: 928, deep: 420, front: 92, hood: 112, back: 168, left: 22, white: 36, body: wood, panel: BLACK, strip: .26, high: 6 }, (w, l) => [one(k, RED, lamps.map(([x, y]) => box(x, y, 10, 10, 5)), box(-318, l - 48, 50, 18)), one(k, M.silver, knob(-396, l * .5, 34, 24, 0, 18)), one(k, GREY, [0, 1, 2, 3].flatMap(g => [0, 1].map(j => box(-136 + g * 158, 96 + j * 90 - (j ? 14 : 0), 130, 2)))), one(k, OFF, box(-300, 38, 80, 7))], null);
  const tower = [k.box(480, 760, 560, shade(DARK, .1)), k.at(k.group(one(k, BLACK, box(0, 380, 440, 720, 3)), one(k, GREY, [610, 430].map(y => box(0, y, 400, 150, 8, 3)), seq(9, i => box(0, 60 + i * 32, 400, 12, 3, 3))), one(k, BLACK, [610, 430].map(y => box(-10, y + 12, 360, 14, .8, 11)), [610, 430].map(y => box(120, y - 30, 70, 34, 6, 11))), one(k, RED, [610, 430].map(y => box(-160, y - 40, 14, 10, 3, 11)))), 0, 0, 280)];
  return real(k, k.at(k.group(cross(k, 800, 300, 700), k.at(board, 0, 700, 0)), 270, 0, 60), k.at(k.group(...tower, k.at(tube(k, 360, 270, 300, OFF, one(k, GREEN, box(0, 0, 270, 196, .1)), one(k, DARK, seq(6, i => box(-20 + i % 3 * 12, 66 - i * 25, 200 - i % 3 * 40, 7)))), 0, 760, 60)), -470, 0, -40), one(k, BLACK, cord([[-170, 770, -140], [-196, 580, -200], [-202, 200, -210], [-232, 130, -200]], 7, 10)));
}
/** The music keyboard with its screen, its letters and a light pen on a table, the computer box on the floor below. */
function fairlight(k) {
  const cream = shade(M.ivory, -.12);
  const board = synth(k, { wide: 1230, deep: 440, front: 84, hood: 100, back: 100, left: 40, white: 43, first: 5, cheek: 20, lip: 20, body: cream, panel: cream, high: 1 }, () => [], null);
  const wave = seq(3, r => cord(seq(17, i => [(i - 8) * 14 + r * 5 - 10, -56 + r * 42 + Math.sin(i * .9 + r * .4) * 14 * Math.exp(-(((i - 8) / 5) ** 2)) * 1.6, 1]), 5, 12, 3));
  const screen = k.at(tube(k, 380, 280, 300, DARK, one(k, BLACK, box(0, 0, 300, 216, .1)), one(k, GREEN, wave, box(0, 88, 250, 5))), 300, 100, -70), pen = [cord([[500, 160, 80], [520, 120, 130], [400, 108, 120], [330, 108, 118]], 3.5, 8), cord([[330, 110, 118], [220, 110, 112]], 7, 1, 5)];
  // The letters behind the keys, and the number pad at their right end.
  const letter = o => k.at(k.group(o), -170, 100, -55), pad = o => deck(k, [345, 92], [205, 92], o), plates = k.weld(k.group(letter(rim(k, {}, [[85, 0], [85, 24], [-85, 48], [-85, 0]], 420)), pad(one(k, {}, box(533, 60, 100, 124, 2)))), DARK);
  const caps = k.weld(k.group(letter(deck(k, [85, 24], [-85, 48], one(k, {}, letters(-40, 86, 310, 140), grid(3, 4, (i, j) => box(145 + i * 24, 34 + j * 35, 20, 30, 5))))), pad(one(k, {}, grid(3, 4, (i, j) => box(505 + i * 28, 20 + j * 27, 22, 21, 6))))), WHITE);
  const tower = [k.weld(k.group(k.box(750, 345, 480, {}), k.at(one(k, {}, box(-120, 172, 420, 250, 3)), 0, 0, 243)), cream), k.at(one(k, DARK, box(0, 172, 700, 300, 3)), 0, 0, 240), k.at(k.group(one(k, BLACK, [170, 270].map(x => box(x, 172, 86, 270, 8))), one(k, STEEL, [170, 270].map(x => [box(x, 172, 10, 230, .8, 8), box(x + 24, 172, 16, 60, 10, 8)])), one(k, RED, seq(4, i => box(-260 + i * 40, 200, 14, 14, 4, 3)))), 0, 0, 243)];
  return real(k, laid(k, 1400, 780, k.at(board, 0, 0, 150), screen, plates, caps, one(k, BLACK, pen)), k.at(k.group(...tower), 180, 0, -150));
}

function linndrum(k) {
  const lift = shade(M.black, .24), field = [[-235, 140, 34, 106], [-122, 140, 186, 106], [-10, 140, 32, 106], [-140, 48, 223, 74], [-10, 48, 32, 74], [113, 169, 206, 50], [236, 169, 32, 50], [131, 76, 242, 130]], X = i => 24 + i * 15.2;
  return machine(k, { wide: 559, deep: 295, front: 52, back: 105, body: BLACK, panel: shade(M.black, .04), ends: OAK, cheek: 20 }, (w, l) => [
    one(k, ORANGE, field.map(([x, y, a, b]) => frame(x, y, a, b, 5)), [233, 221].map(y => box(0, y, w - 14, 5)), box(-122, 227, 140, 22, 1.4), [[-122, 122], [131, 96]].map(([x, y]) => box(x, y, 150, 4))),
    one(k, lift, grid(8, 2, (i, j) => box(-235 + i * 25.6, 32 + j * 31, 20, 21, 9)), seq(7, i => box(-164 + i * 20.5, 104, 17, 20, 8)), seq(8, i => box(-201 + i * 22.6, 168, 17, 20, 8)), [168, 106].map(y => box(-235, y, 20, 20, 8)), [140, 104, 33].map(y => box(-10, y, 20, 20, 9)), seq(15, i => [box(X(i), 122 + (i * 5 % 7 - 3) * 3, 9, 9, 13), box(X(i), 40 + (i * 4 % 9) * 5, 10, 15, 13)])),
    one(k, RED, [134, 108].map(y => box(-198, y, 24, 14, 3)), seq(7, i => box(-164 + i * 20.5, 136, 6, 6, 2))), one(k, WHITE, seq(15, i => [box(X(i), 122 + (i * 5 % 7 - 3) * 3, 9, 2, .8, 13), box(X(i), 40 + (i * 4 % 9) * 5, 10, 2.4, .8, 13)])), one(k, GREY, seq(15, i => [box(X(i), 122, 2, 36), box(X(i), 58, 2, 78)])), ...topped(k, [...seq(7, i => [27 + i * 28.5, 167]), [236, 167], [-10, 172]], 9, 16, lift, WHITE)]);
}
/** The row of sixteen step keys in the four colors, and a column of knobs for each drum. */
function tr808(k) {
  const X = i => -112 + i * 28.6, step = (hint, from, ...more) => one(k, hint, seq(4, i => box(-141 + (from + i) * 21.8, 47, 18, 34, 9, 1.5)), more), low = [...[1, 2, 3, 4, 5, 9].map(i => [X(i), 220]), ...[1, 2, 9, 10].map(i => [X(i), 190])];
  return machine(k, { wide: 508, deep: 305, front: 62, back: 102, body: DARK, panel: shade(M.black, .16), ends: BLACK, cheek: 24 }, (w, l) => [one(k, M.silver, box(0, 62, w - 24, 104, 1.5), knob(-202, 156, 33, 1.4, 0, 18)), one(k, BLACK, grid(4, 3, (i, j) => box(-64 + i * 82, 78 + j * 11, 76, 5, .8, 1.5)), knob(-202, 156, 23, 20, 1.5, 12), [[-206, 244, 13], [-160, 240, 13], [-160, 206, 11], [-160, 160, 11], [214, 142, 12]].map(([x, y, r]) => knob(x, y, r, 14, 0, 8)), box(-204, 92, 40, 10, 5, 1.5), box(-164, 86, 8, 26, 5, 1.5)),
    step(RED, 0, seq(16, i => box(-141 + i * 21.8, 56, 5, 5, .9, 11))), step(ORANGE, 4, box(80, 128, 300, 3.5), box(150, l - 22, 84, 13), box(60, 137, 110, 9)), step(YELLOW, 8, box(-206, 44, 42, 26, 9, 1.5), box(222, 44, 24, 28, 9, 1.5)), step(WHITE, 12, box(-202, 172, 3, 14, .8, 22)),
    ...topped(k, seq(12, i => [X(i), 250]), 8, 14, BLACK, ORANGE), ...topped(k, low, 8, 14, BLACK, WHITE), one(k, IVORY, seq(12, i => box(X(i), 160, 26, 10)), seq(5, i => box(X(i + 3), 184, 26, 10))), one(k, OFF, seq(11, i => box(X(i) + 14.3, 213, 1.4, 104)), box(0, l - 40, w - 30, 1.6))]);
}
function tr909(k) {
  const X = i => -166 + i * 23.8, pair = [[-148, -128], [-104, -84], [-60, -40], [-18], [8, 28], [54, 76], [118], [140, 160]], knobs = [...pair.flat().map(x => [x, 196]), ...pair.flatMap((p, i) => (i === 5 ? [] : p)).map(x => [x, 174]), [-180, 180]];
  return machine(k, { wide: 486, deep: 300, front: 58, back: 103, body: OFF, panel: WHITE, ends: shade(M.lightGrey, -.12), cheek: 12, high: 2 }, (w, l) => [one(k, DARK, box(12, 90, 404, 28), box(12, 30, 404, 7), box(0, 216, 400, 8), box(-156, 240, 100, 14), box(140, 240, 130, 7)), one(k, OFF, seq(3, i => box(12, 82 + i * 8, 396, 1.4, .8, 1)), seq(4, i => box(-94 + i * 95, 90, 1.6, 26, .8, 1))), one(k, M.lightGrey, seq(16, i => box(X(i), 54, 20, 28, 9)), grid(2, 3, (i, j) => box(-214 + i * 20, 40 + j * 20, 12, 10, 5)), seq(11, i => box(-30 + i * 17, 140, 11, 11, 5))), one(k, RED, box(-122, 136, 42, 16), seq(16, i => box(X(i), 64, 6, 4, .8, 9))), one(k, ORANGE, [[-138, 40], [-94, 44], [-50, 44], [18, 44], [66, 40], [140, 60]].map(([x, b]) => box(x, 217, b, 5, .8, 1)), box(6, 124, 60, 7), box(110, 124, 60, 7), box(-200, l - 26, 66, 12)), one(k, IVORY, box(-190, 136, 19, 18, 9), box(-166, 136, 19, 18, 9)), one(k, GREY, knobs.map(([x, y]) => knob(x, y, 8, 14, 0, 7)), knob(-78, 140, 14, 18, 0, 10), knob(182, 142, 14, 18, 0, 10)), one(k, WHITE, knobs.map(([x, y]) => box(x, y + 4, 2, 8, .8, 14)))]);
}
/** A small silver box with six small knobs along the back and flat keys in the order of a piano. */
function tb303(k) {
  const X = i => -68 + i * 17.4, sharp = [0, 1, 3, 4, 5];
  return machine(k, { wide: 300, deep: 146, front: 38, back: 54, body: M.silver, panel: shade(M.silver, .05) }, (w, l) => [one(k, BLACK, box(-2, 58, 156, 24, .8), box(100, 47, 52, 6), box(0, 14, w - 24, 2), box(-22, 126, 170, 1.5), box(85, 100, 60, 3)), one(k, WHITE, seq(8, i => box(X(i), 31, 14, 20, 6))), one(k, M.silver, sharp.map(i => box(X(i) + 8.7, 60, 13, 16, 7)), [82, 100, 118].map(x => box(x, 34, 13, 16, 6)), [[-124, 32], [-102, 32], [-124, 58], [-102, 58], [118, 62]].map(([x, y]) => box(x, y, 16, 12, 6))), one(k, RED, seq(8, i => box(X(i), 45, 4, 4, 2)), sharp.map(i => box(X(i) + 8.7, 72, 4, 4, 2, .8))),
    one(k, STEEL, seq(6, i => knob(-34 + i * 25, 122, 7.5, 13, 0, 8)), knob(-118, 118, 11, 14, 0, 10), knob(-84, 94, 11, 14, 0, 10), knob(-34, 94, 11, 14, 0, 10), knob(118, 94, 14, 16, 0, 12)), one(k, BLACK, seq(6, i => box(-34 + i * 25, 125, 1.8, 7, .8, 13)), [[-118, 122], [-84, 98], [-34, 98], [118, 99]].map(([x, y]) => box(x, y, 2.4, 11, .8, x > 0 ? 16 : 14)))]);
}
/** Eight faders above eight black keys, all on gray. Its true size is not known here: the measures come from the keys in a photo. */
function sp1200(k) {
  const X = i => -118 + i * 30, Y = i => 134 + (i * 3 % 5) * 9, small = [[-140, 260], [-140, 206], [-140, 118], [-140, 62], [-76, 306], [-16, 306], ...seq(8, i => [-100 + i * 26, 236]), ...grid(3, 4, (i, j) => (j || i === 1 ? [118 + i * 21, 126 + j * 22] : [])).flat().filter(p => p.length), ...seq(3, i => [118 + i * 21, 268])];
  return k.group(machine(k, { wide: 420, deep: 370, front: 62, back: 112, body: shade(M.grey, -.26), panel: shade(M.silver, -.42) }, (w, l) => [one(k, M.lightGrey, box(0, l - 20, w - 14, 28), box(0, 20, w - 14, 28)), one(k, WHITE, small.map(([x, y]) => box(x, y, 14, 12, 6)), seq(8, i => box(X(i), Y(i), 20, 2.6, .8, 14)), grid(1, 6, (_, j) => box(-13, 146 + j * 11, 236, 1.4))), one(k, BLUE, box(-30, 286, 270, 4), box(-20, 214, 290, 4), box(144, 104, 90, 4)),
    one(k, BLACK, seq(8, i => [box(X(i), 168, 5, 78), box(X(i), Y(i), 20, 16, 14), box(X(i), 72, 24, 24, 10)]), [118, 146].map(x => box(x, 72, 22, 22, 10)), [[46, 306, 13], [124, 236, 12], [160, 236, 12]].map(([x, y, r]) => knob(x, y, r, 18, 0, 9)), box(134, 306, 96, 34, 3)), one(k, GREEN, box(134, 306, 80, 18, .8, 3)), one(k, RED, box(14, 306, 16, 14, 7), box(174, 78, 16, 14, 7))]), k.at(one(k, BLACK, box(110, 34, 120, 14, 1)), 0, 0, 185));
}
/** Sixteen gray pads, a screen that stands up a little, and a black rest for the hands. */
function mpc(k) {
  return machine(k, { wide: 495, deep: 471, front: 74, back: 116, body: M.lightGrey, panel: OFF, ends: shade(M.lightGrey, -.2), cheek: 20, high: 4 }, (w, l) => [k.at(rim(k, BLACK, seq(8, i => [18 * Math.sin(i / 7 * PI), 34 * Math.cos(i / 7 * PI)]), w - 8), 0, 42, 0), one(k, GREY, box(-74, 196, 172, 166, 2)), one(k, shade(M.grey, .08), grid(4, 4, (i, j) => box(-134 + i * 40, 136 + j * 40, 34, 34, 9, 2))), one(k, BLUE, box(56, 228, 66, 96, 1.5)), one(k, IVORY, grid(3, 4, (i, j) => box(37 + i * 19, 196 + j * 21, 13, 9, 5, 1.5)), grid(5, 5, (i, j) => (j || i > 2 ? box(108 + i * 21, 178 + j * 21, 14, 9, 5) : [])), seq(5, i => box(107 + i * 22, 138, 20, 15, 6)), seq(3, i => box(35 + i * 22, 98, 19, 14, 6)), seq(3, i => box(151 + i * 22, 98, 20, 14, 6)), seq(4, i => box(-190, 276 - i * 20, 14, 10, 5))), one(k, RED, [107, 129].map(x => box(x, 98, 20, 14, 6))), one(k, BLACK, knob(56, 146, 17, 16, 0, 12), box(-190, 150, 7, 62)), one(k, GREY, knob(-160, 350, 18, 16, 0, 12), knob(0, 350, 8, 12, 0, 8), seq(12, i => box(32 + i * 14, 440, 9, 30))), one(k, IVORY, box(-190, 136, 18, 10, 10)),
    k.at(k.turn(k.group(k.at(k.box(180, 88, 30, BLACK), 0, 0, -13), one(k, GREEN, box(0, 48, 144, 48, .8, 2)), one(k, BLACK, seq(4, i => box(-8, 33 + i * 10, 112 - i * 14, 4, .8, 3)))), .3), 104, 322, 4)]);
}

/** A record player with a direct drive, a bent arm and a slider for the speed, and a small mixer beside it. A DJ plays on two of them: the second one, on its own table, is there only with the player. */
function turntable(k) {
  const P = [-36, 12], top = 74, arm = smooth([[168, 118, 40], [166, 60, 38], [160, 10, 38], [146, -28, 36], [152, -66, 34], [138, -100, 28]], 14).map(p => p.toArray());
  const deckTop = [one(k, M.silver, box(0, 0, 449, 356, 2)), one(k, BLACK, box(206, -48, 26, 128, 2, 2), knob(168, 118, 44, 8, 2, 18)), one(k, M.silver, box(206, -40, 20, 12, 12, 4), knob(168, 118, 26, 26, 10, 14), knob(-196, -118, 11, 20, 2, 10), box(-194, -154, 30, 28, 6, 2), knob(-196, 150, 14, 5, 2, 12)), one(k, RED, box(-190, -108, 6, 6, 3, 21)), one(k, STEEL, cord(arm, 6.5, 14, 5), cord([[168, 118, 40], [174, 152, 40]], 7, 1, 6)), k.at(k.turn(k.cyl(17, 17, 26, GREY, 10), .1), 175, 148, 40), one(k, WHITE, box(136, -108, 17, 32, 12, 22))];
  const platter = [k.cyl(166, 160, 22, STEEL, 36), one(k, BLACK, seq(36, i => { const a = (i + .5) / 36 * 2 * PI, c = Math.cos(a), s = Math.sin(a), at = (d, y) => [(c * 164.5) - s * d, y, (s * 164.5) + c * d]; return quad(at(4, 6), at(-4, 6), at(-4, 15), at(4, 15)); })), k.at(k.cyl(152, 152, 3, BLACK, 32), 0, 22, 0), k.at(k.cyl(50, 50, 1, ORANGE, 20), 0, 25, 0), k.at(k.cyl(3.5, 3.5, 12, STEEL, 6), 0, 25, 0)];
  const mixer = [k.box(230, 88, 340, BLACK), k.at(k.turn(k.group(one(k, DARK, box(0, 0, 222, 332, 2)), ...topped(k, grid(4, 3, (i, j) => [-78 + i * 52, 40 + j * 44]).flat(), 11, 15), one(k, OFF, [-46, 46].map(x => box(x, -62, 5, 90, .8, 2)), box(0, -140, 100, 5, .8, 2), [[-46, -82], [46, -40]].map(([x, y]) => box(x, y, 24, 14, 16, 2)), box(-24, -140, 14, 26, 16, 2)), one(k, GREEN, seq(6, i => [-8, 8].map(x => box(x, -96 + i * 13, 9, 7, .8, 2))))), -PI / 2), 0, 88, 0)];
  const plinth = [k.at(k.box(453, 40, 360, BLACK), 0, 20, 0), k.at(k.box(453, 14, 360, M.silver), 0, 60, 0), k.weld(k.group([[-180, -140], [180, -140], [-180, 140], [180, 140]].map(([x, z]) => k.at(k.cyl(26, 30, 20, {}, 10), x, 0, z))), GREY)];
  const deck = k.at(k.group(...plinth, k.at(k.turn(k.group(...deckTop), -PI / 2), 0, top, 0), k.at(k.group(...platter), P[0], top + 2, -P[1])), 135, 860, 0), second = k.group(k.at(desk(k, 480, 480, 860), -670, 0, 0), k.at(deck.clone(), -595, 860, 0)); second.userData.held = true;
  return real(k, desk(k, 860, 480, 860), deck, k.at(k.group(...mixer), -230, 860, 0), second);
}

/** The home computer of 1987: a wedge with keys, and a monitor with four columns of notes. */
function tracker(k) {
  const col = i => -96 + i * 64, line = j => 58 - j * 19, text = (i, j) => ((i * 5 + j * 3 + (i * j) % 4) % 3 ? [box(col(i) - 13, line(j), 20, 10), (i + j) % 2 ? box(col(i) + 13, line(j), 22, 10) : []] : box(col(i), line(j), 44, 3));
  const screen = tube(k, 350, 300, 360, shade(OFF, -.06), one(k, BLACK, box(0, 0, 276, 208, .1)), one(k, BLUE, box(0, 86, 268, 24)), one(k, GREEN, grid(4, 8, (i, j) => (j === 4 ? [] : text(i, j)))), one(k, YELLOW, box(0, line(4), 268, 16)), one(k, BLACK, seq(4, i => box(col(i), line(4), 44, 8, .8, .6))), one(k, WHITE, seq(3, i => box(col(i) + 32, -10, 2.4, 156, .5))));
  const side = [[165, 0], [165, 22], [20, 52], [-20, 62], [-165, 62], [-165, 0]], computer = [rim(k, OFF, side, 474), deck(k, [165, 22], [20, 52], one(k, GREY, box(-4, 74, 446, 136, .8)), one(k, OFF, letters(-60, 76, 300, 128), grid(4, 4, (i, j) => box(148 + i * 21, 28 + j * 32, 18, 27, 5)))), one(k, GREY, seq(9, i => [[-200 + i * 26, 62.8, -100], [-186 + i * 26, 62.8, -100], [-186 + i * 26, 62.8, -40], [-200 + i * 26, 62.8, -40]]).map(q => quad(...q.reverse()))), k.at(one(k, RED, box(0, 0, 18, 5, 2)), 190, 58, -18)];
  const mouse = [k.slab(62, 26, 100, 18, OFF, 3), k.at(one(k, GREY, box(0, 0, 52, 3)), 0, 20, 50), one(k, GREY, cord([[0, 14, -48], [10, 6, -120], [-60, 6, -190], [-110, 20, -150]], 3, 8))];
  return on(k, 940, 740, k.at(screen, -30, 0, -180), k.at(k.group(...computer), -50, 0, 190), k.at(k.group(...mouse), 310, 0, 210));
}

/** An open laptop. picture: the meshes on its screen, 300 x 190. */
const laptop = (k, body, ...picture) => k.group(k.box(340, 16, 230, body), k.at(k.turn(one(k, BLACK, letters(0, 0, 290, 96)), -PI / 2), 0, 16, -38), k.at(k.turn(k.group(k.at(k.box(340, 222, 8, body), 0, 0, -4), one(k, BLACK, box(0, 112, 320, 202)), k.at(k.group(...picture), 0, 112, 1)), -.3), 0, 14, -112));
function midiKeys(k) {
  const notes = (hint, t) => one(k, hint, seq(9, i => box(-110 + (i * 37 + t * 19) % 230, -60 + ((i * 5 + t * 3) % 9) * 15, 22 + (i * 7 % 4) * 9, 10)));
  const board = synth(k, { wide: 803, deep: 197, front: 56, hood: 65, back: 69, left: 106, white: 29, cheek: 5, lip: 7, body: WHITE, panel: WHITE, high: 1 }, () => [], x => [...wheels(k, DARK, x, 40), one(k, BLUE, grid(4, 2, (i, j) => box(x - 33 + i * 22, 112 + j * 14, 16, 9, 5)))]);
  return on(k, 960, 640, k.at(board, 0, 0, 165), k.at(laptop(k, M.silver, one(k, DARK, box(0, 0, 300, 186, .1)), one(k, GREY, seq(8, i => box(0, -68 + i * 19, 292, 1.4, .8, .5))), k.at(k.group(notes(GREEN, 0), notes(ORANGE, 1)), 0, 0, 1)), 40, 0, -130), one(k, BLACK, cord([[-250, 40, 32], [-260, 8, -20], [-200, 8, -90], [-128, 10, -110]], 3.5, 10)));
}

/** A silver frame with two rows of narrow modules, and thin cords in all colors. */
function eurorack(k) {
  const rows = [[61, 30, 41, 61, 30, 41, 51, 30, 41, 41], [41, 71, 30, 41, 51, 30, 61, 41, 30, 31]], H = 133.4, all = rows.flatMap((r, j) => { let x = -213; return r.map((w, i) => { x += w; return [x - w / 2, H * (1.5 - j) + 10, w, (i * 3 + j * 2) % 7]; }); });
  const panels = t => all.filter(m => (m[3] ? m[3] % 2 : 2) === t).map(([x, y, w]) => box(x, y, w - 2, 128, 2)), dial = ([x, y, w], i) => (w > 60 ? [[-w / 4, 36], [w / 4, 36], [-w / 4, 2], [w / 4, 2]] : w > 40 ? [[0, 36], [0, 0]] : [[0, 36], [0, 8]]).map(([a, b]) => [x + a, y + b, w > 40 && w < 60 && b > 0 ? 14 : 9]);
  const dials = all.flatMap(dial), holes = all.flatMap(([x, y, w]) => seq(Math.floor(w / 22), i => [x + (i - (Math.floor(w / 22) - 1) / 2) * 20, y - 44])), h = i => holes[i % holes.length], cords = (hint, list) => one(k, hint, list.map(([a, b, s]) => patch(h(a), h(b), s, 46, 5)));
  const face = k.group(one(k, M.silver, panels(0)), one(k, OFF, panels(1)), one(k, BLACK, panels(2)), one(k, BLACK, dials.filter((_, i) => i % 3).map(([x, y, r]) => knob(x, y, r, 14, 2, 6))), one(k, WHITE, dials.filter((_, i) => !(i % 3)).map(([x, y, r]) => knob(x, y, r, 14, 2, 6))), one(k, GREY, holes.map(([x, y]) => knob(x, y, 6, 3, 2, 5))), one(k, RED, seq(10, i => box(all[i * 2][0], all[i * 2][1] + 56, 6, 6, 3, 2))),
    cords(RED, [[1, 26, 40], [40, 60, 50], [12, 48, 30]]), cords(YELLOW, [[4, 17, 70], [22, 52, 30], [57, 66, 40]]), cords(GREEN, [[7, 33, 40], [29, 44, 60]]), cords(BLUE, [[10, 62, 30], [36, 50, 60], [15, 20, 50]]));
  return on(k, 700, 480, k.at(k.turn(k.group(k.at(k.box(456, 288, 150, shade(M.steel, -.15)), 0, 0, -70), one(k, DARK, box(0, 144, 430, 270, .8, 5)), k.at(face, 0, 0, 6), one(k, M.steel, [-1, 1].map(s => box(s * 221, 144, 14, 288, 16, 4)), [5, 283].map(y => box(0, y, 428, 10, 12, 4)))), -.2), 0, 29, 60), k.at(k.box(420, 28, 26, BLACK), 0, 0, 44));
}

/** The small one of the two usual sizes, with a cord on each side. */
function looper(k) {
  const side = [[64, 0], [64, 26], [-20, 44], [-24, 50], [-64, 56], [-64, 0]];
  return real(k, k.at(k.box(69, 3, 125, BLACK), 0, 0, 0), k.at(rim(k, RED, side, 73), 0, 2, 0), deck(k, [64, 28], [-20, 46], one(k, BLACK, box(0, 39, 63, 66, 4)), one(k, GREY, box(0, 39, 40, 8, .8, 4))), deck(k, [-24, 52], [-64, 58], one(k, BLACK, box(0, 20, 64, 36, .9)), one(k, BLUE, box(-12, 26, 32, 18, 1.5)), one(k, WHITE, box(-20, 26, 11, 12, .8, 1.5), box(-4, 29, 12, 4, .8, 1.5)), one(k, M.silver, knob(20, 25, 8, 9, 0, 12)), one(k, RED, knob(-22, 9, 3.4, 3, 0, 6)), one(k, GREEN, knob(-8, 9, 3.4, 3, 0, 6), knob(20, 9, 3.4, 3, 0, 6))), k.at(k.turn(k.cyl(7, 7, 10, BLACK, 10), PI / 2), 0, 16, 62),
    k.weld(k.group([-1, 1].flatMap(s => [-6, -34].map(z => k.at(k.turn(k.cyl(6, 6, 12, {}, 8), 0, 0, -s * PI / 2), s * 35, 32, z)))), STEEL), k.weld(k.group([-1, 1].map(s => k.at(k.turn(k.cyl(8.5, 7, 44, {}, 8), 0, 0, -s * PI / 2), s * 45, 32, -6))), DARK), one(k, BLACK, [-1, 1].map(s => cord([[s * 88, 32, -6], [s * 122, 16, -10], [s * 150, 4, -60], [s * 120, 4, -130], [s * 60, 4, -170]], 3.4, 12, 5))));
}
/** A straight body without holes: fixed keys in front, rollers behind, a mouthpiece at the top. */
function wind(k) {
  const back = [[-26, 0], [30, 0], [34, 20], [32, 180], [20, 230], [18, 560], [10, 610], [-6, 616], [-20, 600], [-24, 540], [-34, 200], [-34, 30]];
  return real(k, rim(k, DARK, back, 52), one(k, M.silver, box(0, 402, 30, 330, 2, 18)), one(k, WHITE, [540, 505, 470, 340, 305, 270].map(y => box(0, y, 26, 24, 7, 20))), one(k, STEEL, [[-15, 436, 8, 26], [15, 406, 8, 26], [-15, 376, 8, 26], [15, 246, 8, 22]].map(([x, y, w, h]) => box(x, y, w, h, 7, 20))), one(k, BLACK, box(0, 110, 36, 120, 3, 32), box(0, 560, 26, 8, 5, 19)), one(k, GREEN, box(0, 140, 26, 26, .8, 35)), one(k, RED, knob(-9, 86, 5, 4, 35, 8), knob(9, 86, 5, 4, 35, 8)),
    k.weld(k.group([0, 1, 2, 3].map(i => k.at(k.turn(k.cyl(9, 9, 24, {}, 8), 0, 0, PI / 2), 12, 540 - i * 24, -26))), STEEL), k.at(k.turn(k.group(k.cyl(13, 12, 24, BLACK, 10), k.at(k.cyl(10, 5, 40, GREY, 10), 0, 24, 0)), -.3), 0, 606, 0));
}
/** A long round ridge in a panel, from y = a to b: half an oval, with two flat ends. */
const ridge = (x, a, b, wide, high, z = 0, n = 4) => { const P = seq(n + 1, i => { const t = i / n * PI, c = Math.cos(t), v = Math.sin(t), l = Math.hypot(c / wide * 2, v / high); return [x + c * wide / 2, z + v * high, c / wide * 2 / l, v / high / l]; }), at = (p, y) => [p[0], y, p[1], p[2], 0, p[3]], end = (y, d) => seq(n - 1, i => [P[0], P[i + (d > 0 ? 2 : 1)], P[i + (d > 0 ? 1 : 2)]].map(p => [p[0], y, p[1], 0, d, 0])); return [seq(n, i => [at(P[i], a), at(P[i], b), at(P[i + 1], b), at(P[i], a), at(P[i + 1], b), at(P[i + 1], a)]), end(a, -1), end(b, 1)]; };
/** One soft sheet of rubber without gaps. Each white key is a low ridge in front, each black key a higher one behind it. */
function seaboard(k) {
  const W = 834, n = 29, p = 27.2, bed = 13, X = i => 12 + (i - (n - 1) / 2) * p, sharp = seq(n - 1, i => i).filter(i => ![2, 6].includes(i % 7)).map(i => X(i) + p / 2);
  const top = [one(k, shade(M.black, .1), box(12, 105, n * p + 4, 172, .6)), one(k, shade(M.black, .22), seq(n, i => ridge(X(i), 30, 112, 20, 5))), one(k, shade(M.black, .34), sharp.map(x => ridge(x, 118, 184, 15, 10))), one(k, WHITE, sharp.map(x => box(x, 151, 1.8, 50, .8, 9.6))), one(k, GREY, seq(3, i => box(-399, 55 + i * 50, 6, 38)), box(-399, 188, 14, 14))];
  return on(k, 1000, 480, k.slab(W, bed, 210, 14, BLACK, 3), k.at(k.turn(k.group(...top), -PI / 2), 0, bed, 105));
}
/** Eight rows of eight pads that light up, with a round key at the end of each row and column. */
function pads(k) {
  const tint = [RED, YELLOW, GREEN, BLUE, OFF], pick = (i, j) => { const d = Math.max(Math.abs(i - 3.5), Math.abs(j - 3.5)); return d < 1 ? 0 : d < 2 ? 1 : d < 3 ? 2 : (i + j) % 2 ? 3 : 4; }, X = i => -101 + i * 25.5;
  const face = [one(k, GREY, seq(8, i => [knob(X(i), 227, 7.5, 4), knob(X(8) - 1, 18 + i * 25.5, 7.5, 4)])), ...tint.map((hint, t) => one(k, hint, grid(8, 8, (i, j) => (pick(i, j) === t ? box(X(i), 18 + j * 25.5, 21.5, 21.5, 5) : []))))];
  return on(k, 560, 420, k.group(rim(k, BLACK, [[105, 0], [105, 6], [-88, 104], [-100, 88], [-60, 0]], 180), deck(k, [112, 4], [-102, 112], k.at(k.box(240, 240, 20, DARK), 0, 0, 6), k.at(k.group(...face), 0, 0, 16))), one(k, BLACK, cord([[60, 90, -96], [90, 30, -130], [160, 6, -150], [190, 4, -200]], 3, 8)));
}
/** The songs of today are blocks on a screen: one row for each track. */
function workstation(k) {
  const blocks = t => seq(9, j => seq(3, i => ((i + j) % 4 === t ? box(-150 + ((j * 53 + i * 131) % 330), 118 - j * 26, 60 + (i * 41 + j * 23) % 90, 20) : []))), speaker = x => k.at(k.group(k.box(180, 290, 220, BLACK), k.at(one(k, DARK, knob(0, 104, 66, 3, 0, 16), knob(0, 226, 28, 3, 0, 12)), 0, 0, 110), k.at(one(k, OFF, knob(0, 104, 22, 3, 3, 10), knob(0, 226, 9, 3, 3, 8)), 0, 0, 110)), x, 0, -120);
  const picture = k.group(one(k, DARK, box(0, 0, 612, 352, .1)), one(k, GREY, box(-250, -14, 108, 316, .8, .5), seq(8, j => box(56, 105 - j * 26, 496, 1.6, .8, .5))), one(k, OFF, box(0, 158, 600, 22, .8, .5), seq(9, j => box(-268, 118 - j * 26, 46, 8, .8, 1))), k.at(k.group(...[BLUE, ORANGE, GREEN, YELLOW].map((h, t) => one(k, h, blocks(t)))), 0, 0, .8), one(k, WHITE, box(70, -10, 4, 316, .8, 2.4))); picture.scale.set(.85, .87, 1);
  return on(k, 1200, 640, k.at(display(k, 547, 330, 131, M.silver, picture), 0, 0, -130), speaker(-440), speaker(440), k.at(k.box(430, 14, 120, M.silver), -40, 0, 220), k.at(k.turn(one(k, WHITE, letters(0, 0, 410, 104)), -PI / 2), -40, 14, 220), k.at(k.slab(60, 28, 104, 26, WHITE, 3), 260, 0, 220));
}
/** A singer at a microphone, and the window of the program on a computer. The dial shows how far the note is off. */
function autotune(k) {
  const ray = (a, r, q, w) => { const c = Math.sin(a), s = Math.cos(a); return quad([c * r - s * w, s * r + c * w, 0], [c * q - s * w, s * q + c * w, 0], [c * q + s * w, s * q - c * w, 0], [c * r + s * w, s * r - c * w, 0]); };
  const dial = k.at(k.group(one(k, GREY, knob(0, 0, 104, 2, 0, 24)), one(k, BLACK, knob(0, 0, 88, .8, 2, 24)), k.at(one(k, WHITE, seq(13, i => ray((i - 6) * .36, 66, 82, 2.4))), 0, 0, 3.4), k.at(one(k, RED, ray(.7, 0, 74, 3.4), knob(0, 0, 11, 5, 0, 10)), 0, 0, 4)), 0, 36, 1);
  const screen = display(k, 547, 330, 131, M.silver, one(k, GREY, box(0, 0, 519, 302)), one(k, DARK, box(0, 0, 500, 284, .8, .5)), dial, k.at(k.group(...topped(k, [[-190, 76], [-190, -6], [190, 76], [190, -6]], 24, 6)), 0, 0, 1), one(k, GREEN, box(0, 134, 480, 10, .8, 1)), k.at(k.group(one(k, WHITE, box(0, -108, 440, 44)), one(k, BLACK, seq(20, i => box(-209 + i * 22, -108, 2, 44, .8, .5)), seq(19, i => ([2, 6].includes(i % 7) ? [] : box(-187 + i * 22, -98, 11, 26, .8, .6))))), 0, 0, 1));
  return real(k, k.at(laid(k, 720, 460, k.at(screen, 0, 0, -60), k.at(k.box(400, 14, 110, WHITE), 0, 0, 140), k.at(k.turn(one(k, GREY, letters(0, 0, 380, 96)), -PI / 2), 0, 14, 140)), 300, 0, 0), k.at(k.turn(microphone(k, 1555, 232), 0, PI, 0), -400, 0, 272), one(k, BLACK, cord([[-400, 8, 300], [-300, 5, 330], [-160, 5, 200], [-60, 5, -100]], 5, 10)));
}

/** Five pads with six corners, and the box that makes their sound. The drummer sits behind them, so the painted faces look to him, and up as far as in photos. */
function simmons(k) {
  const six = (R, flat) => seq(6, i => { const a = (i + flat) * PI / 3; return [R * Math.cos(a), R * Math.sin(a)]; }), pad = (R, flat, x, y, z, rx, ry) => k.at(k.turn(k.turn(k.group(k.at(k.extrude(six(R, flat), 50, BLACK), 0, 0, -28), k.extrude(six(R * .93, flat), 8, RED)), rx), 0, ry), x, y, z);
  const legs = (x, z, high) => [k.bar([x, 260, z], [x, high, z], 13, {}, 6), ...[0, 1, 2].map(i => k.bar([x, 330, z], [x + Math.sin(i * 2.094 + .5) * 270, 12, z + Math.cos(i * 2.094 + .5) * 270], 10, {}, 5))];
  const box5 = k.group(k.at(k.box(445, 140, 298, BLACK), 0, 6, 0), k.at(k.group(one(k, M.silver, box(0, 76, 430, 124, 3)), one(k, BLACK, seq(6, i => box(-143 + i * 57, 76, 2, 116, .8, 3)), seq(7, i => seq(3, j => knob(-172 + i * 57 + (j % 2) * 22, 112 - j * 30, 7, 9, 3, 5))))), 0, 0, 149));
  return real(k, pad(280, .5, 0, 310, -130, -.12, 0), pad(181, 0, -210, 890, -170, -1.12, .12), pad(181, 0, 210, 890, -170, -1.12, -.12), pad(181, 0, 590, 800, 70, -1.05, -.7), pad(181, 0, -430, 640, 190, -1.25, .3), k.weld(k.group(legs(-350, -230, 850), legs(480, -130, 830), k.bar([-350, 840, -230], [-210, 850, -190], 11, {}, 5), k.bar([480, 820, -130], [210, 850, -190], 11, {}, 5), k.bar([480, 760, -130], [590, 765, 40], 11, {}, 5), legs(-430, 170, 606)), STEEL),
    one(k, STEEL, [-1, 1].map(s => cord([[s * 236, 350, -160], [s * 300, 356, -160], [s * 340, 250, -110], [s * 390, 12, 40]], 11, 9, 5))), k.at(k.turn(box5, 0, -.5, 0), 700, 0, 470), one(k, BLACK, cord([[600, 60, 300], [500, 24, 220], [330, 24, -120], [150, 200, -190]], 5, 10)),
    k.at(k.box(90, 28, 160, STEEL), 140, 0, -20), k.bar([140, 20, -84], [140, 260, -100], 7, STEEL, 5), k.at(k.box(40, 40, 24, OFF), 140, 240, -112), one(k, OAK, cord([[-400, 664, 170], [-330, 770, 420]], 7, 1, 5), cord([[216, 912, -140], [250, 975, 260]], 7, 1, 5)));
}

/** A studio machine on wheels. Two big reels lie on its sloped top, and the brown tape runs past the heads in front of them. */
function recorder(k) {
  const a = [292, 640], b = [-190, 748], L = Math.hypot(482, 108), Y = L - 143, R = 135, tape = shade(M.walnut, -.1), body = M.lightGrey;
  const arch = (x, y, r, s, z, from, to, n) => seq(n, i => { const p = (q, j) => { const w = from + (to - from) * j / n; return [x + q * Math.cos(w), y + q * Math.sin(w), z]; }; return quad(p(r, i), p(s, i), p(s, i + 1), p(r, i + 1)); });
  const reel = (x, turn) => [arch(x, Y, R - 15, R, 26, 0, 2 * PI, 26), knob(x, Y, 42, .8, 26, 14), [0, 1, 2].map(i => arch(x, Y, 38, R - 12, 26, turn + i * 2.094, turn + i * 2.094 + .72, 3)), knob(x, Y, 15, 16, 26, 8)];
  const path = [[-268, Y - 40], [-292, 190], [-286, 142], [-240, 122], [-120, 117], [0, 117], [120, 117], [240, 122], [286, 142], [292, 190], [268, Y - 40]].map(([x, y]) => [x, y, 18]);
  const top = [one(k, M.silver, box(0, L / 2, 676, L - 14, 3)), one(k, tape, knob(-165, Y, 118, 18, 6, 26), knob(165, Y, 92, 18, 6, 26), cord(path, 4.5, 30, 4)), one(k, STEEL, reel(-165, .4), reel(165, 1.3), knob(-284, 148, 17, 28, 3, 10), knob(284, 148, 17, 28, 3, 10)),
    one(k, BLACK, box(0, 166, 268, 62, 30, 3), knob(150, 96, 19, 26, 3, 12), box(-226, 44, 120, 34, 3, 3)), one(k, STEEL, [-72, 0, 72].map(x => box(x, 128, 46, 30, 34, 3))), one(k, WHITE, seq(4, i => box(-30 + i * 46, 44, 38, 30, 10, 3))), one(k, RED, box(154, 44, 38, 30, 10, 3)), ...topped(k, [[230, 44], [276, 44]], 14, 16)];
  const meters = [one(k, BLACK, box(0, 45, 676, 80, 2)), one(k, IVORY, [-1, 1].map(s => box(s * 150, 46, 128, 60, 3, 2))), one(k, RED, [-1, 1].map(s => cord([[s * 150, 20, 7], [s * 150 + 26, 70, 7]], 2.4, 1, 3))), one(k, STEEL, [-290, -254, 254, 290].map(x => knob(x, 45, 13, 14, 2, 8)))];
  const feet = [-1, 1].flatMap(s => [-1, 1].map(q => k.at(k.turn(k.cyl(38, 38, 30, {}, 12), 0, 0, PI / 2), s * 270 + 15, 38, q * 220)));
  return real(k, rim(k, body, [[300, 500], [300, 640], a, b, [-196, 840], [-300, 840], [-300, 500]], 700), k.at(k.box(640, 420, 520, GREY), 0, 82, 0), k.at(one(k, DARK, seq(5, i => box(0, 110 + i * 26, 520, 9, .8)), box(0, 330, 560, 6, .8)), 0, 82, 260), k.weld(k.group(feet), BLACK), deck(k, a, b, ...top), deck(k, b, [-196, 840], ...meters));
}

/** Twelve columns of three knobs, and a lamp that walks along them. It gives no tone. It tells a synthesizer the next one. */
function steps(k) {
  const a = [84, 8], b = [58, 246], X = i => -206 + i * 27.6, Y = [176, 138, 100], tune = [3, 6, 5, 8, 3, 7, 5, 9, 4, 6, 2, 7], turn = (i, j) => (j ? (i * 5 + j * 3) % 9 : tune[i]) / 9 * 4.6 + 2.44;
  const hand = (x, y, r, w, z) => { const c = -Math.sin(w), s = Math.cos(w), p = (u, v) => [x + c * u - s * v, y + s * u + c * v, z]; return quad(p(0, -2.2), p(r, -2.2), p(r, 2.2), p(0, 2.2)); }, dots = grid(12, 3, (i, j) => [X(i), Y[j], -turn(i, j)]).flat(), more = [[158, 176], [200, 176], [158, 132], [200, 132]];
  const face = [one(k, BLACK, box(0, 119, 466, 232, 2)), one(k, M.silver, dots.map(([x, y]) => knob(x, y, 11.5, 15, 2, 8))), one(k, OFF, more.map(([x, y]) => knob(x, y, 16, 16, 2, 9))), one(k, BLACK, dots.map(([x, y, w]) => hand(x, y, 11.5, w, 17.5)), more.map(([x, y], i) => hand(x, y, 16, i * 1.3 - 2, 18.6))), one(k, WHITE, [157, 119, 80].map(y => box(-54, y, 336, 1.6, .8, 2)), box(134, 119, 2, 216, .8, 2)),
    one(k, shade(M.felt, -.15), seq(12, i => (i === 4 ? [] : knob(X(i), 208, 6, 5, 2, 6)))), one(k, shade(M.felt, .3), knob(X(4), 208, 12, 10, 2, 10)), one(k, STEEL, seq(16, i => [56, 28].map(y => knob(-206 + i * 27.6, y, 7.5, 4, 2, 7)))), one(k, BLACK, seq(16, i => [56, 28].map(y => knob(-206 + i * 27.6, y, 4, .6, 6, 5)))), one(k, OFF, [158, 200].map(x => box(x, 92, 24, 16, 8, 2))),
    one(k, RED, patch([X(1), 56], [X(8), 28], 40, 52, 4)), one(k, YELLOW, patch([X(4), 28], [X(12), 56], 30, 44, 4)), one(k, BLUE, cord([[X(14), 28, 0], [X(14) + 8, 16, 50], [X(14) + 70, 6, 50], [X(14) + 110, 10, -60], [X(14) + 100, 30, -298], [X(14) + 100, -150, -314]], 4, 14))];
  return on(k, 620, 420, rim(k, DARK, [[84, 0], a, b, [-84, 246], [-84, 0]], 467), cheeks(k, M.walnut, [[88, 0], [88, 8], [62, 252], [-88, 252], [-88, 0]], 499, 16), deck(k, a, b, ...face));
}

/** A black giant on chrome legs, with walnut ends: a ribbon above the keys, buttons in bright colors, and levers with a color for each job. */
function cs80(k) {
  const color = { g: GREEN, r: RED, w: WHITE, n: GREY, y: YELLOW, o: OFF }, row = 'wwongrgrnoowwgrgrnyo'.split(''), x0 = -312, bright = [GREEN, YELLOW, ORANGE, RED, WHITE, BLUE], low = 661;
  const main = synth(k, { wide: 1205, deep: 702, front: 170, hood: 188, back: 304, left: 160, white: 36, body: BLACK, panel: BLACK, ends: M.walnut, strip: .14, high: 4 }, (w, l) => {
    const X = i => x0 + 14 + i * (w / 2 - 20 - x0) / 20, levers = [262, 122].flatMap((y, j) => row.map((c, i) => [X(i), y, c, ((i * 7 + j * 4) % 6 - 2.5) * 11])), cap = c => one(k, color[c], levers.filter(q => q[2] === c).map(([x, y, , up]) => box(x, y + up, 21, 17, 22)));
    const f = -w / 2 + 122, tiny = grid(4, 9, (m, i) => [f - 78 + m * 52 + (i % 3) * 13, 250 + Math.floor(i / 3) * 40, (m * 3 + i * 5) % 4 * 5 - 8]).flat();
    return [one(k, STEEL, box(0, -38, w - 150, 34, 3)), one(k, DARK, box(0, -38, w - 164, 24, 1, 3)), one(k, GREY, levers.map(([x, y]) => box(x, y, 5, 92, .8)), box(x0 - 14, l / 2 + 30, 3, l - 90), box((x0 + w / 2) / 2, 192, w / 2 - x0 - 20, 3), box(0, l - 34, w - 30, 3)), ...Object.keys(color).map(cap),
      ...bright.map((h, n) => one(k, h, seq(28, i => (Math.floor(i / 2.4) % 6 === n ? box(-w / 2 + 60 + i * 38, 26, 32, 26, 9) : [])))),
      one(k, GREY, box(f, 288, 222, 144, 3)), one(k, BLACK, tiny.map(([x, y]) => box(x, y, 2.5, 30, .8, 3))), one(k, WHITE, tiny.map(([x, y, up]) => box(x, y + up, 8, 6, 6, 3))), one(k, DARK, box(f, 366, 226, 7, 120)), ...topped(k, seq(4, i => [f - 78 + i * 52, 150]), 15, 16), one(k, OFF, seq(4, i => box(f - 78 + i * 52, 96, 30, 14, 8)))];
  }, x => topped(k, [[x - 34, 90], [x + 26, 90]], 15, 14));
  const X = 530, Z = 285, foot = (s, q) => [s * (X + 34), 10, q * (Z + 50)], head = (s, q) => [s * X, low + 6, q * Z], half = (s, q) => foot(s, q).map((v, i) => v * .72 + head(s, q)[i] * .28);
  return real(k, k.at(main, 0, low, 0), k.weld(k.group([-1, 1].flatMap(s => [-1, 1].map(q => k.bar(foot(s, q), head(s, q), 17, {}, 8))), [-1, 1].map(s => k.bar(half(s, -1), half(s, 1), 11, {}, 6)), k.bar(half(-1, -1), half(1, -1), 11, {}, 6)), M.silver), k.weld(k.group([-1, 1].flatMap(s => [-1, 1].map(q => k.at(k.cyl(24, 26, 12, {}, 8), ...foot(s, q).map((v, i) => (i === 1 ? 0 : v)))))), BLACK));
}

/** The elbows point outward, so that the forearms pass over the front edge of a case. */
const WIDE = [[-1, -.35, -.2], [1, -.35, -.2]];
/** A machine that stands high, or has a screen, would show its back. So it stands at the right of its player and turns its front to the viewer. The player is at (x, z) of the machine, and so are the hands. For two hands it turns more: then the low keys lie in front of him, and the left hand reaches them without a way through the body. */
const aside = (x, z, right, left, how = 'sit') => { const a = left ? 1.7 : 1, S = Math.sin(a), C = Math.cos(a), out = ([u, y, v]) => [(u - x) * C + (v - z) * S, y, (v - z) * C - (u - x) * S]; return { how, turn: [0, a, 0], at: out([0, 0, 0]), hands: [out(right), left && out(left)], elbows: [[-.3, -.6, -1], left ? [.4, -.1, 1] : [.8, -.7, -.5]], turnHead: -.8, tilt: .15 }; };
/** A flat machine looks to its player, and the viewer sees its top from behind. z: how far away its middle is. y: the hands above the table. reach: their distance from the body. */
const table = (z, y, reach, wide = .2, more = {}) => ({ how: 'sit', turn: [0, PI, 0], at: [0, 0, z], hands: [[-wide, TOP / 1000 + y, reach], [wide, TOP / 1000 + y, reach]], elbows: WIDE, tilt: .25, ...more }), up = (z, y, reach, wide = .22) => table(z, y - TOP / 1000, reach, wide, { how: 'stand' });
export default {
  'rca-synthesizer': { make: rca, hold: aside(.35, .87, [.1, 1.01, .44], null, 'stand') },
  'moog-modular': { make: modular, hold: aside(.3, .56, [0, 1.14, 0], null, 'stand') },
  'buchla-box': { make: buchla, hold: aside(.28, .64, [.05, .86, .23]) },
  minimoog: { make: k => on(k, 900, 460, minimoog(k)), hold: aside(.18, .43, [.13, .826, .15], [-.08, .826, .18]) },
  'arp-2600': { make: arp, hold: aside(.18, .57, [.13, .82, .29], [-.08, .82, .32]) },
  vcs3: { make: vcs, hold: aside(.28, .6, [0, .87, .06]) },
  vocoder: { make: vocoder, hold: { how: 'sit', turn: [0, 0, 0], at: [.13, 0, .55], hands: [[-.13, .8, .36], [.13, .8, .36]], elbows: WIDE } },
  'prophet-5': { make: k => on(k, 1060, 520, prophet(k)), hold: table(.5, .138, .4, .24) },
  'jupiter-8': { make: k => real(k, cross(k, 760, 420, 860), k.at(jupiter(k), 0, 860, 0)), hold: up(.46, .985, .34) },
  'fairlight-cmi': { make: fairlight, hold: aside(.2, .59, [.15, .83, .31], [-.06, .83, .34]) },
  synclavier: { make: synclavier, hold: aside(.5, .49, [.45, .845, .2], [.24, .845, .24]) },
  linndrum: { make: k => on(k, 760, 480, linndrum(k)), hold: table(.49, .11, .4, .16) },
  'tr-808': { make: k => on(k, 700, 460, tr808(k)), hold: table(.48, .12, .38, .14) },
  'tr-909': { make: k => on(k, 700, 460, tr909(k)), hold: table(.48, .115, .38, .14) },
  'tb-303': { make: k => on(k, 520, 340, tb303(k)), hold: table(.42, .09, .4, .08) },
  dx7: { make: k => real(k, cross(k, 760, 280, 860), k.at(dx7(k), 0, 860, 0)), hold: up(.42, .98, .34) },
  'simmons-drums': { make: simmons, hold: { ...table(.66, 0, 0), hands: [[-.25, .975, .4], [.33, .77, .24]], elbows: [[-1, -.6, 0], [1, -.6, 0]] } },
  'sp-1200': { make: k => on(k, 600, 500, sp1200(k)), hold: table(.5, .125, .42, .1) },
  mpc60: { make: k => on(k, 680, 580, mpc(k)), hold: table(.54, .14, .46, .1) },
  'korg-m1': { make: k => real(k, cross(k, 760, 300, 860), k.at(m1(k), 0, 860, 0)), hold: up(.43, .98, .34) },
  turntable: { make: turntable, hold: { ...up(.42, 1, .36, .3), at: [-.23, 0, .42] } },
  tracker: { make: tracker, hold: aside(.16, .57, [.11, .785, .31], [-.09, .77, .34]) },
  'midi-keyboard': { make: midiKeys, hold: table(.57, .105, .4) },
  eurorack: { make: eurorack, hold: aside(.26, .56, [.06, .93, .09]) },
  'loop-pedal': { make: looper, hold: { how: 'stand', turn: [0, PI, 0], at: [-.11, 0, .28], tilt: .45 } },
  'wind-controller': { make: wind, hold: { how: 'stand', turn: [-.6, 0, 0], at: [0, 1.0, .5], hands: [[-.03, 1.2, .4], [.03, 1.38, .28]], elbows: [[-1, -.6, 0], [1, -.6, 0]] } },
  seaboard: { make: seaboard, hold: table(.49, .063, .42) },
  'grid-controller': { make: pads, hold: table(.46, .112, .42, .1) },
  'audio-workstation': { make: workstation, hold: aside(.3, .52, [.258, .757, .24], [.07, .757, .27]) },
  'auto-tune': { make: autotune, hold: { how: 'stand', turn: [0, 0, 0], at: [.4, 0, .1], hands: [[-.02, 1.22, .36], null], elbows: [[-1, -.7, 0], [.7, -1, -.2]] } },
  'tape-recorder': { make: recorder, hold: aside(.2, .6, [.14, .8, .1], [-.1, .77, .19], 'stand') },
  'sequencer': { make: steps, hold: aside(.2, .5, [.1, .87, .1]) },
  'cs-80': { make: cs80, hold: table(.66, .165, .4, .24) },
};
