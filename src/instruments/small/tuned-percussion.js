// Small models of the tuned percussion. Units are meters. Each stands on y = 0 at its playing height and shows the side of the audience to +z.
// The player stands behind it, at -z, so the low notes on the player's left are at +x. The sizes are those of data/instruments/tuned-percussion.json.
import { M, shade } from '../../core/materials.js';
import { hz, isBlack, midi, pipeLength } from '../../core/music.js';
import { skin } from '../build/shapes.js';

const mix = (a, b, t) => a + (b - a) * t, row = (n, f) => Array.from({ length: n }, (_, i) => f(i)), PI = Math.PI;
/** Straight pieces [from, to, radius] in one mesh, such as a frame. Four sides are enough for a thing that is thin. */
const beams = (k, list, hint, sides = 4) => k.weld(k.group(list.map(([a, b, r]) => k.bar(a, b, r, {}, sides))), hint);
/** Two or four mallets from the hands to the points that they strike. */
const mallets = (k, hands, tips, r, head, stick = M.maple) => [beams(k, tips.map((t, i) => [hands[Math.floor(i * hands.length / tips.length)], t, .0045]), stick, 5), k.many(k.ball(1, {}, 8), tips.map(t => [...t, 0, r]), head)].map(m => (m.userData.held = true, m)); // smallOf() leaves them out when nobody plays
/** A tube without ends, hanging from y = 0, with radius 1 and length 1: for many(). */
const hang = (k, sides = 8) => new k.T.CylinderGeometry(1, 1, 1, sides, 1, true).translate(0, -.5, 0);
/** A round body from its half outline [[radius, y], ...], open at both ends. */
const lathe = (k, pts, sides, hint) => k.mesh(new k.T.LatheGeometry(pts.map(p => new k.T.Vector2(...p)), sides), hint);
const disc = (k, r, sides, hint) => k.mesh(new k.T.CircleGeometry(r, sides).rotateX(-PI / 2), hint);
/** An instrument on the floor and its player. x, z: the way from the middle of the player to the middle of the instrument. hands: points of the instrument, because the mallets begin there. turn: how far the instrument turns on the floor, PI when the player is on its front side. */
const on = (how, z, hands, make, { x = 0, turn = 0, ...more } = {}) => { const c = Math.cos(turn), s = Math.sin(turn); return { make: (k, more) => make(k, hands, more), hold: { how, turn: [0, turn, 0], at: [x, 0, z], hands: hands.map(([a, y, b]) => [c * a + s * b + x, y, c * b - s * a + z]), ...more } }; };

/** Pieces in two rows like piano keys, from the player's left to the right: [{ n, black, w, x }, ...]. w: the width for a note. A black key is over the gap between its neighbors. */
function keys(low, high, w, gap) {
  const all = row(high - low + 1, i => ({ n: low + i, black: isBlack(low + i), w: w(low + i, i / (high - low)) })), total = all.reduce((s, q) => s + (q.black ? 0 : q.w + gap), 0); let x = total / 2;
  for (const q of all) { q.x = q.black ? x : x - (q.w + gap) / 2; if (!q.black) x -= q.w + gap; } return { all, total };
}
/** The bars. long, wide: the lowest and the highest bar. y: the top of the near row, lift: how much higher the far row is. lap: how far the rows overlap. */
function bars(k, { low, high, long, wide, thick, gap, y, lift, lap, mat }) {
  const { all, total } = keys(low, high, (n, t) => mix(...wide, t), gap); for (const q of all) { q.l = mix(...long, ((q.n - low) / (high - low)) ** .85); q.y = y + (q.black ? lift : 0); q.z = (q.black ? 1 : -1) * (q.l - lap) / 2; }
  return { all, total, mesh: k.many(k.box(1, 1, 1), all.map(q => [q.x, q.y - thick, q.z, 0, q.w, thick, q.l]), mat) };
}
/** A table of bars with tubes below them, on a frame with wheels. tube: { mat, r: [low, high], arch: the false tubes make the front an arch }. */
function table(k, hands, { tube, frame = M.iron, pedal, tips, head, ball, ...o }) {
  const { all, total, mesh } = bars(k, o), { y, thick, lift, long, lap } = o, g = k.group(mesh), t = x => .5 - x / total, r = x => mix(...tube.r, t(x)), top = q => q.y - thick - .012;
  // A tube is a quarter of the wave of its bar. The lowest ones of a marimba would go through the floor: makers bend them, here they end above it.
  const real = q => Math.min(pipeLength(hz(q.n), 'closed') - .6 * r(q.x), top(q) - .1), near = all.filter(q => !q.black), far = all.filter(q => q.black), arch = x => tube.arch * (.62 + 1.5 * Math.max(0, t(x) - .45) ** 2);
  const front = tube.arch ? near.slice(1).map((q, i) => { const p = near[i], x = q.x + q.w / 2, b = far.find(f => f.n > p.n && f.n < q.n); return { x, y: top(b || { y: y + lift }), z: mix(far[0].z, far.at(-1).z, t(x)), l: Math.max(b ? real(b) : 0, Math.min(arch(x), y - .2), mix(real(p), real(q), .5) * .9) }; }) : far.map(q => ({ x: q.x, y: top(q), z: q.z, l: real(q) }));
  g.add(k.many(hang(k, 7), near.map(q => [q.x, top(q), q.z, 0, r(q.x), real(q), r(q.x)]), shade(tube.mat, -.12)), k.many(hang(k), front.map(q => [q.x, q.y, q.z, 0, r(q.x), q.l, r(q.x)]), tube.mat));
  // Rails under the bars at the two places where a bar rests, then the two ends of the frame.
  const X = total / 2 + .03, w = [long[0] - lap / 2 + .02, long[1] - lap / 2 + .02], rail = [[-1, 0], [1, lift]].flatMap(([s, up]) => [.2, .8].map(p => [[X, y - thick - .008 + up, s * w[0] * p], [-X, y - thick - .008 + up, s * w[1] * p], .008]));
  g.add(beams(k, [...rail, [[X, .2, 0], [-X, .2, 0], .018]], frame)); const ends = [];
  for (const [x, d] of [[X, w[0]], [-X, w[1]]]) for (const s of [-1, 1]) { ends.push(k.at(k.box(.03, y - .1, .05, {}), x, .06, s * d * .82), k.at(k.box(.03, .05, d, {}), x, .175, s * d / 2), k.at(k.box(.032, .06, d, {}), x, y - thick - .075 + (s > 0 ? lift : 0), s * d / 2)); }
  g.add(k.weld(k.group(ends), shade(frame, -.1)), k.many(k.cyl(.035, .035, .025, {}, 10).geometry.rotateZ(PI / 2).translate(.0125, 0, 0), [[X, w[0]], [-X, w[1]]].flatMap(([x, d]) => [-1, 1].map(s => [x, .035, s * d * .82])), M.rubber));
  if (pedal) g.add(k.at(k.box(.5, .02, .09, M.steel), 0, .05, -.2), beams(k, [[[0, .06, -.17], [0, y - .06, 0], .006]], M.steel), k.at(k.box(total * .96, .02, .035, M.felt), 0, y - thick - .03, 0), k.at(k.box(.07, .13, .16, M.plastic), X - .06, y - .19, .02));
  g.add(...mallets(k, hands, tips, ball, head)); return g;
}

/** Bars in the lower half of a flat case, on a stand that folds. */
function glock(k, hands, { deep, tips, ...o }) {
  const { total, mesh } = bars(k, o), X = total / 2 + .02, y = o.y - .045, w = deep / 2, legs = [-1, 1].flatMap(s => [-1, 1].map(q => [[s * X * .7 - q * .01, .01, q * w], [s * X * .7 - q * .01, y, -q * w], .012]));
  const tray = [k.box(2 * X, .015, deep, {}), ...[-1, 1].flatMap(s => [k.at(k.box(2 * X, .055, .012, {}), 0, 0, s * (w - .006)), k.at(k.box(.012, .055, deep, {}), s * (X - .006), 0, 0), k.at(k.box(.012, .012, .03, {}), s * .06, .022, w + .012)]), k.at(k.box(.15, .014, .012, {}), 0, .021, w + .03)]; // with the handle of a suitcase
  return k.group(mesh, k.at(k.weld(k.group(tray), M.plastic), 0, y, 0), beams(k, [.2, .8].flatMap(p => [-1, 1].map(s => [[X - .02, y + .024 + (s > 0 ? .008 : 0), s * o.long[0] * p], [.02 - X, y + .024 + (s > 0 ? .008 : 0), s * o.long[1] * p], .009])), M.felt), beams(k, [...legs, ...[-1, 1].flatMap(q => [[[-X * .85, .012, q * w], [X * .85, .012, q * w], .012], [[-X * .85, y - .01, q * w * .95], [X * .85, y - .01, q * w * .95], .01]])], M.steel, 6), ...mallets(k, hands, tips, .01, M.brass));
}

/** Kettledrums round the player, the largest on the player's left. sizes: the diameters. reach: from the middle of the player to the near rims. */
function timpani(k, hands, { sizes, high, reach, back, tips }) {
  let a = 0; const drums = sizes.map((d, i) => { const q = reach + d / 2; if (i) { const p = reach + sizes[i - 1] / 2, c = (sizes[i - 1] + d) / 2 + .07; a += Math.acos((p * p + q * q - c * c) / (2 * p * q)); } return { a, q, r: d / 2 }; }), put = (y, tall) => drums.map(({ a: b, q, r }) => [Math.sin(a / 2 - b) * q, y, Math.cos(a / 2 - b) * q - back, a / 2 - b, r, tall || r, r]);
  const spokes = (n, f) => row(n, i => f(Math.sin((i + .5) / n * 2 * PI), Math.cos((i + .5) / n * 2 * PI)));
  return k.group(
    k.many(lathe(k, [[.002, -1.02], [.36, -.95], [.68, -.75], [.89, -.45], [.98, -.18], [1, 0]], 18, {}), put(high - .02), M.copper), k.many(disc(k, 1, 20, {}), put(high), M.skin),
    k.many(new k.T.RingGeometry(1, 1.07, 20).rotateX(-PI / 2), put(high - .001), M.steel), k.many(lathe(k, [[1.07, -.045], [1.07, 0]], 20, {}), put(high - .001, 1), shade(M.steel, -.1)),
    k.many(beams(k, spokes(6, (s, c) => [[s * 1.1, -.15, c * 1.1], [s * 1.1, .015, c * 1.1], .022]), {}, 3), put(high, 1), M.nickel), k.many(beams(k, spokes(4, (s, c) => [[s * 1.07, high - .05, c * 1.07], [s * .8, .07, c * .8], .035]), {}), put(0, 1), M.iron),
    k.many(k.cyl(.86, .8, .07, {}, 14), put(0, 1), shade(M.iron, -.1)), k.many(k.box(.5, .03, .6).geometry.translate(0, .03, -1), put(0, 1), M.steel), ...mallets(k, hands, tips, .02, M.white));
}

/** Tubes that hang in a high frame. The hammer goes from the right hand to the cap of a tube. */
function chimes(k, hands, { low, high, long, r, step, wide, deep, tall }) {
  const X = wide / 2, [[hx, hy, hz]] = hands, cap = tall - .19, tubes = keys(low, high, () => step, 0).all.map(({ n, x, black }) => [x, tall - (black ? .06 : .2), black ? .07 : -.07, 0, r, mix(...long, ((n - low) / (high - low)) ** .8), r]);
  return k.group(k.many(hang(k, 10), tubes, M.silver), k.many(k.cyl(1, 1, 1, {}, 10), tubes.map(([a, y, z]) => [a, y, z, 0, r * 1.12, .03, r * 1.12]), shade(M.silver, -.2)), k.many(k.cyl(.003, .003, 1, {}, 3), tubes.map(([a, y, z]) => [a, y + .03, z, 0, 1, tall - (z > 0 ? 0 : .12) - y - .03, 1]), M.black),
    beams(k, [...[-X, X].flatMap(s => [[[s, .06, .07], [s, tall, .07], .016], [[s, .06, -.07], [s, tall - .12, -.07], .016], [[s, .06, -deep / 2], [s, .06, deep / 2], .022]]), [[-X, tall, .07], [X, tall, .07], .016], [[-X, tall - .12, -.07], [X, tall - .12, -.07], .016], [[-X, .12, 0], [X, .12, 0], .018]], M.iron),
    k.at(k.box(wide - .04, .05, .2, M.plastic), 0, tall - .36, 0), k.at(k.box(.3, .02, .12, M.steel), 0, .05, -.2), beams(k, [[[0, .06, -.16], [0, tall - .36, -.13], .006]], M.steel),
    k.many(k.ball(.032, {}, 8), [-1, 1].flatMap(s => [-1, 1].map(q => [s * X, .032, q * (deep / 2 - .02)])), M.rubber),
    beams(k, [[[hx, hy - .03, hz - .035], [hx, cap, -.14], .007]], M.maple, 6), beams(k, [[[hx, cap, -.185], [hx, cap, -.093], .021]], M.leather, 8));
}

/** Bells that lie on a table with their handles to the ringer, in two rows like piano keys. Two of them stand on their mouths, with their loops in the hands. held: the notes of these two. */
function handbells(k, hands, { low, high, wide, top, held }) {
  const size = n => mix(...wide, ((n - low) / (high - low)) ** .8), { all, total } = keys(low, high, size, .012), at = all.filter(q => !held.includes(q.n)).map(({ x, w, black }) => [x, top + w / 2, black ? .29 : .02, 0, w]), W = total + .08;
  const body = lathe(k, [[.5, 0], [.36, .2], [.31, .56], [.001, .78]], 10, M.bronze), strap = skin(row(7, i => { const a = i / 6 * PI; return [-1, 1].map(s => [Math.cos(a) * .24, .74 + Math.sin(a) * .75, s * .13]); }), M.black), mouth = disc(k, .37, 10, shade(M.bronze, -.34)), clapper = disc(k, .15, 6, M.black); mouth.geometry.translate(0, .2, 0); clapper.geometry.translate(0, .1, 0);
  const down = m => k.many(m.geometry.clone().rotateX(-PI / 2), at, m.userData), up = held.map((n, i) => { const b = k.group(...[body, strap].map(m => k.mesh(m.geometry, m.userData))); b.scale.setScalar(size(n)); return k.at(b, hands[i][0], top, hands[i][2]); });
  return k.group(...[body, mouth, clapper, strap].map(down), ...up, k.at(k.box(W, .07, .62, shade(M.felt, -.15)), 0, top - .07, .06), k.at(k.box(W + .01, .16, .64, shade(M.felt, .1)), 0, top - .24, .06), beams(k, [-1, 1].flatMap(s => [-.2, .32].map(q => [[s * W * .42, 0, q], [s * W * .42, top - .2, q], .018])), M.iron));
}

/** A bell in a frame of beams. The wheel for the rope is at its right end. d: the width of the mouth, h: the height without the crown. */
function churchBell(k, { d, h, foot }) {
  const r = d / 2, top = foot + h, out = [[1, 0], [.99, .05], [.88, .2], [.74, .4], [.64, .65], [.6, .84], [.52, .93], [.36, .985], [.001, 1]], X = r + .28, Z = r + .1, beam = top + .22, oak = M.walnut, wood = [];
  const dark = shade(M.bronze, -.16), bell = lathe(k, out.map(([a, b]) => [a * r, b * h]), 28, dark), inside = lathe(k, [[.9, 0], [.8, .15], [.55, .5], [.5, .85], [.001, .9]].map(([a, b]) => [a * r, b * h]), 20, shade(M.bronze, -.3)), lip = k.mesh(new k.T.RingGeometry(r * .9, r, 28).rotateX(PI / 2), M.bronze), band = y => { const i = out.findIndex(p => p[1] >= y), [a, b] = [out[i - 1], out[i]], q = (mix(a[0], b[0], (y - a[1]) / (b[1] - a[1])) + .012) * r; return k.at(k.cyl(q, q, .018, shade(M.bronze, -.3), 28), 0, y * h, 0); };
  for (const s of [-1, 1]) wood.push(k.at(k.box(.14, .14, 2 * Z + .1, {}), s * X, 0, 0), k.at(k.box(.14, .12, 2 * Z - .1, {}), s * X, beam - .19, 0), ...[-1, 1].flatMap(q => [k.bar([s * X, .1, q * (Z - .05)], [s * X, beam - .1, q * (Z - .2)], .085, {}, 4)]), k.bar([s * X, .1, -Z * .6], [s * X, beam - .15, Z * .5], .06, {}, 4));
  for (const q of [-1, 1]) wood.push(k.at(k.box(2 * X + .14, .12, .12, {}), 0, .01, q * (Z - .05)));
  return k.group(k.at(k.group(bell, inside, lip, ...[.13, .8, .72].map(band)), 0, foot, 0), k.weld(k.group(wood), oak), k.at(k.box(2 * X - .22, .2, .2, shade(oak, .12)), 0, beam - .1, 0), beams(k, [[[-X - .1, beam, 0], [X + .32, beam, 0], .03]], M.iron, 8),
    beams(k, [-1, 1].flatMap(s => [[[s * .12, top - .02, 0], [s * .08, beam - .08, 0], .03], [[0, top - .02, s * .12], [0, beam - .08, s * .08], .03]]), dark, 6),
    beams(k, [[[0, foot + h * .8, 0], [.02, foot - .03, 0], .022]], M.iron, 6), k.at(k.ball(.075, M.iron, 12), .02, foot - .03, 0),
    k.at(k.turn(k.washer(.62, .55, .05, shade(oak, .2), 28), 0, 0, -PI / 2), X + .2, beam, 0), beams(k, row(3, i => { const a = i / 3 * PI + .3, s = Math.sin(a) * .56, c = Math.cos(a) * .56; return [[X + .225, beam - s, -c], [X + .225, beam + s, c], .022]; }), shade(oak, .1)), beams(k, [[[X + .225, beam, .62], [X + .225, .1, .62], .012]], M.gut, 5));
}

/** Round plates on posts over a board, on one stand. */
function crotales(k, hands, { tips, low, high, wide, thick, y }) {
  const { all, total } = keys(low, high, (n, t) => mix(...wide, t), .006), at = all.map(({ x, w, black }) => [x, y + (black ? .02 : 0), black ? .125 : 0, 0, w / 2, 1, w / 2]), leg = a => [Math.sin(a) * .33, .008, Math.cos(a) * .33 + .06];
  return k.group(k.many(k.cyl(1, 1, thick, {}, 18), at, M.gold), k.many(k.cyl(.012, .012, .016, {}, 6), at.map(([a, b, c]) => [a, b + thick, c]), M.iron), k.many(k.cyl(.01, .01, 1, {}, 5), at.map(([a, b, c]) => [a, y - .04, c, 0, 1, b - y + .04, 1]), M.iron),
    k.at(k.weld(k.group(k.box(total, .025, .05, {}), k.at(k.box(total * .86, .025, .05, {}), 0, 0, .125), [-.4, 0, .4].map(q => k.at(k.box(.05, .02, .16, {}), q * total, .002, .06))), M.black), 0, y - .06, 0), k.at(k.box(.12, .02, .14, M.iron), 0, y - .08, .06), beams(k, [[[0, .3, .06], [0, y - .075, .06], .014], ...[0, 1, 2].map(i => [[0, .42, .06], leg(i * 2.094 + PI), .01])], M.steel, 6), ...mallets(k, hands, tips, .011, M.brass));
}

/** A flat box in the shape of a trapezoid with strings across. near: its long side, at -z. The strings of the near part are of copper. bridges: [x at the near side, x at the far side] as shares of half the width. saddles: a white block for each string on each bridge. */
function trapeze(k, { near, far, deep, thick, wood, top = M.spruce, rail = M.maple, courses, copper = 0, bridges, saddles, holes, pins = 1 }) {
  const half = z => mix(near, far, z / deep + .5) / 2, plate = (inset, h, hint) => { const d = deep / 2 - inset, w = z => half(z) - inset * 1.15; return k.turn(k.extrude([[-w(-d), -d], [w(-d), -d], [w(d), d], [-w(d), d]], h, hint), PI / 2); }, y = thick + .019, zn = .04 - deep / 2, zf = deep / 2 - .035, zs = row(courses, i => mix(zn + .01, zf - .01, i / (courses - 1))), line = (a, b) => [[a, thick + .01, zn], [b, thick + .01, zf]];
  const string = (list, hint) => list.length && k.many(new k.T.CylinderGeometry(.0013, .0013, 1, 3, 1, true).rotateZ(PI / 2), list.map(z => [0, y, z, 0, 2 * half(z) - .07, 1, 1]), hint), cut = Math.round(courses * copper);
  return k.group(k.at(plate(0, thick, wood), 0, thick / 2, 0), k.at(plate(.028, .004, top), 0, thick + .001, 0), ...holes.map(([x, z, r]) => k.at(disc(k, r, 14, shade(M.walnut, -.2)), x, thick + .0045, z)),
    string(zs.slice(0, cut), M.copper), string(zs.slice(cut), M.steel), beams(k, bridges.map(([a, b]) => [...line(a * half(zn), b * half(zf)), .011]), rail), beams(k, [-1, 1].map(s => [...line(s * (half(zn) - .037), s * (half(zf) - .037)), .009]), wood), // on the last two, the strings end
    saddles && k.many(k.box(.013, .014, .013), bridges.flatMap(([a, b]) => zs.map(z => [mix(a * half(zn), b * half(zf), (z - zn) / (zf - zn)), thick + .012, z])), M.ivory),
    k.many(k.cyl(.003, .003, .03, {}, 4), zs.flatMap((z, i) => row(pins, j => [-half(z) + .012 + j * .011, thick, z + (j - .5) * .004])), M.steel));
}
/** The concert cimbalom on its legs, with felt dampers and a pedal. */
function cimbalom(k, hands, { y, tips, ...o }) {
  const b = trapeze(k, o), { near, far, deep, thick } = o, leg = lathe(k, [[.02, 0], [.028, .03], [.022, .06], [.04, .35], [.03, .55], [.045, .6], [.045, 1]], 8, {}), feet = [[-near / 2 + .11, -deep / 2 + .07], [near / 2 - .11, -deep / 2 + .07], [-far / 2 + .06, deep / 2 - .07], [far / 2 - .06, deep / 2 - .07]], h = y - thick;
  return k.group(k.at(b, 0, h, 0), k.many(leg, feet.map(([x, z]) => [x, 0, z, 0, 1, h, 1]), o.wood), beams(k, [-1, 1].map(s => [[s * near * .36, y + .035, -deep * .42], [s * far * .36, y + .035, deep * .42], .014]), M.felt), beams(k, [[feet[0], feet[1]], [feet[2], feet[3]]].map(([a, c]) => [[a[0], .14, a[1]], [c[0], .14, c[1]], .018]), o.wood), k.at(k.box(.14, .02, .26, M.brass), 0, .07, -.16), beams(k, [-1, 1].map(s => [[s * .04, .09, -.05], [s * .04, h, -.05], .007]), M.brass),
    ...mallets(k, hands, tips, .013, M.white));
}
/** The box on a stand that folds, tilted to the player at +z. */
function dulcimer(k, hands, { y, tilt, tips, ...o }) {
  const X = .24, h = y - o.thick, up = .15 * Math.tan(tilt);
  return k.group(k.at(k.turn(trapeze(k, o), tilt, PI, 0), 0, h, 0), beams(k, [-1, 1].flatMap(s => [[[s * X, .006, .24], [s * X, h + up, -.15], .012], [[s * X, .006, -.24], [s * X, h - up, .15], .012]]).concat([[[-X, .25, .15], [X, .25, .15], .01], [[-X, .25, -.15], [X, .25, -.15], .01]]), M.walnut),
    ...mallets(k, hands, tips, .011, M.maple));
}

/** A bowl with notes, hammered from the end of a drum, between the two arms of a stand. It tilts to the player at +z. */
function steelpan(k, hands, { d, skirt, deep, y, tilt, tips }) {
  const R = d / 2, ball = (R * R + deep * deep) / (2 * deep), full = Math.asin(R / ball), notes = [], put = (n, u, a0, long, wide) => row(n, i => { const a = a0 + i / n * 2 * PI, q = u * full, s = mix(1.1, .82, i / n), g = new k.T.CircleGeometry(1, 12).scale(wide * s, long * s, 1); g.rotateX(-PI / 2).translate(0, .007 * s, 0).translate(0, -ball, 0).rotateX(-q).rotateY(a).translate(0, ball - deep, 0); notes.push(k.mesh(g)); });
  put(12, .8, 0, .062, .054); put(11, .475, .2, .045, .042); put(5, .16, 0, .026, .028);
  const pan = k.group(lathe(k, row(8, i => { const q = i / 7 * full; return [Math.max(.001, Math.sin(q) * ball), ball - deep - Math.cos(q) * ball]; }), 30, shade(M.silver, -.12)), lathe(k, [[R, -skirt], [R, 0]], 30, M.silver), k.at(lathe(k, [[R - .003, 0], [R + .007, .004], [R + .007, -.012]], 30, shade(M.silver, -.3)), 0, .002, 0), k.weld(k.group(notes), M.silver));
  const X = R + .06; return k.group(k.at(k.turn(pan, tilt), 0, y, 0), beams(k, [[[-X, y + .06, 0], [-X, .42, 0], .013], [[X, y + .06, 0], [X, .42, 0], .013], [[-X, .42, 0], [X, .42, 0], .014], [[0, .42, 0], [0, .14, 0], .016], [[0, .16, 0], [-.3, .012, .26], .011], [[0, .16, 0], [.3, .012, .26], .011], [[0, .16, 0], [0, .012, -.36], .011]], M.steel, 6), beams(k, [-1, 1].map(s => [[s * X, y + .05, 0], [s * (R + .003), y - .015, 0], .004]), M.black),
    ...mallets(k, hands, tips, .011, M.rubber));
}

/** A saw with its blade up, bent to a soft S, and the bow at its smooth edge. */
function saw(k, { long, grip, wide }) {
  const w = wide[0] / 2, back = w - .01, at = t => Math.sin(t * PI * 2) * .035 * t ** .3 + t * .05, blade = (t, share) => [back - share * mix(...wide, t), grip + t * long, at(t)], [x, y, z] = blade(.52, 0);
  const tooth = new k.T.BufferGeometry().setFromPoints([[0, -.009, 0], [0, .009, 0], [-.011, -.004, 0]].map(p => new k.T.Vector3(...p))); tooth.computeVertexNormals();
  const hole = new k.T.Path().absellipse(-.002, .055, .017, .036, 0, 2 * PI);
  return k.group(skin(row(15, i => [blade(i / 14, 1), blade(i / 14, 0)]), M.steel), k.many(tooth, row(34, i => blade((i + .5) / 36, 1)), M.steel), k.bar([x + .02, y, z + .34], [x + .014, y + .02, z - .4], .0045, M.varnish, 6), k.at(k.box(.002, .012, .66, M.hair), x + .003, y - .002, z - .03), k.at(k.box(.022, .014, .04, M.ebony), x + .011, y - .006, z + .3), k.extrude([[-w + .02, 0], [w - .03, 0], [w - .012, .03], [w - .02, .08], [w, .125], [w - .03, .15], [-w + .005, .13], [-w + .02, .1], [-w + .008, .05]], .024, M.varnish, [hole]), k.many(k.cyl(.006, .006, .028, {}, 8).geometry.rotateX(PI / 2).translate(0, 0, -.014), [[-.03, .125, 0], [.005, .13, 0], [.035, .12, 0]], M.brass));
}

/** Glasses of many sizes with all rims at one height, in a case on a table. */
function glasses(k, { long, deep, high, rows, count, wide, y }) {
  const list = [], n = count / rows; for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const t = (i + j / rows) / n, d = mix(...wide, t); list.push([mix(long / 2 - .055, -long / 2 + .05, i / (n - 1)), y + high, mix(-deep / 2 + .065, deep / 2 - .065, j / (rows - 1)), 0, d]); }
  const cup = lathe(k, [[.04, -1.14], [.32, -1.02], [.49, -.72], [.49, -.4], [.41, 0]], 8, M.pearl), wall = .05, box = [k.box(long, .015, deep, {}), ...[-1, 1].flatMap(s => [k.at(k.box(long, wall, .014, {}), 0, 0, s * (deep / 2 - .007)), k.at(k.box(.014, wall, deep, {}), s * (long / 2 - .007), 0, 0)])];
  return k.group(k.many(cup, list, M.pearl), k.many(new k.T.CylinderGeometry(.0035, .0035, 1, 4, 1, true).translate(0, .5, 0), list.map(([a, b, c, , d]) => [a, y + .015, c, 0, 1, high - 1.1 * d - .015, 1]), M.pearl), k.at(k.weld(k.group(box), M.walnut), 0, y, 0), k.at(k.box(long - .03, .002, deep - .03, M.felt), 0, y + .015, 0), k.at(k.box(long + .2, .03, deep + .2, M.maple), 0, y - .03, 0), beams(k, [-1, 1].flatMap(s => [-1, 1].map(q => [[s * (long / 2 + .05), 0, q * (deep / 2 + .05)], [s * (long / 2 + .05), y - .03, q * (deep / 2 + .05)], .022])), M.maple));
}

/** A thumb piano, upright, with the free ends of the tongues down. */
function kalimba(k, { long, wide, deep, tongues }) {
  const [a, b] = wide.map(v => v / 2), f = deep / 2, n = tongues, bridge = long * .73, tines = row(n, i => { const j = i - (n - 1) / 2, x = j * .0056, end = long * .3 + Math.abs(j) * .0048; return k.weld(k.group([[[x, long * .83 - Math.abs(j) * .002, f + .009], [x, bridge, f + .008]], [[x, bridge, f + .008], [x, end, f + .015]]].map(([p, q]) => { const m = k.box(.004, Math.hypot(q[1] - p[1], q[2] - p[2]), .001, {}); m.rotation.x = Math.atan2(q[2] - p[2], q[1] - p[1]); m.position.set(...p); return m; })), {}); });
  return k.group(k.extrude([[-a, .006], [-a + .006, 0], [a - .006, 0], [a, .006], [b, long - .006], [b - .006, long], [-b + .006, long], [-b, long - .006]], deep, M.varnish), k.at(k.turn(disc(k, .0145, 18, M.hollow), PI / 2), 0, long * .16, f + .0006), k.weld(k.group(tines), M.steel), ...[[.68, .006, M.nickel], [.78, .006, M.nickel], [.73, .011, M.steel]].map(([y, h, m]) => k.at(k.box(n * .0056 + .008, .004, h, m), 0, long * y, f + h / 2)));
}

/** Heads without a shell on one rail. sizes: the diameters. */
function rotoToms(k, hands, { tips, sizes, bolt, y }) {
  const gap = .07; let x = (sizes.reduce((s, d) => s + d + gap, 0) - gap) / 2; const at = sizes.map(d => { const q = [x - d / 2, y, 0, 0, d / 2, 1, d / 2]; x -= d + gap; return q; }), X = at[0][0] + .06, E = at.at(-1)[0] - .06, rail = y - bolt + .01, mid = mix(X, E, .5);
  // The wheel below the head is what one knows them by: a rim, and spokes that bend down to the hub like a flat bowl.
  const wheel = k.weld(k.group(k.at(lathe(k, [[1.08, 0], [1.16, .012], [1.08, .02]], 20, {}), 0, -.044, 0), k.at(k.cyl(.17, .26, .035, {}, 8), 0, -.112, 0), row(5, i => k.turn(k.extrude([[.15, -.108], [.75, -.088], [1.1, -.042], [1.1, -.026], [.75, -.07], [.15, -.09]], .17, {}), 0, i * 1.2566))), {});
  return k.group(k.many(disc(k, 1, 20, {}), at, M.skin), k.many(lathe(k, [[1.03, -.018], [1.03, .003], [.98, .003]], 20, {}), at, M.steel), k.many(wheel, at, M.nickel), k.many(k.cyl(.004, .004, .046, {}, 4), at.flatMap(([a, b, c, , r]) => row(6, i => [a + Math.sin(i * 1.047) * (r * 1.06), b - .038, c + Math.cos(i * 1.047) * r * 1.06])), M.steel),
    k.many(k.cyl(.009, .009, bolt - .08, {}, 6), at.map(([a, b, c]) => [a, b - bolt - .02, c]), M.steel), beams(k, [[[X, rail, 0], [E, rail, 0], .013], [[mid, rail + .02, 0], [mid, .2, 0], .015], ...[0, 1, 2].map(i => [[mid, .45, 0], [mid + Math.sin(i * 2.094 + PI) * .34, .008, Math.cos(i * 2.094 + PI) * .34], .011])], M.silver, 6), k.many(k.box(.035, .045, .035, {}), [...at.map(([a]) => [a, rail - .022, 0]), [mid, .43, 0]], M.iron), beams(k, tips.map((t, i) => [hands[i], t, .007]), M.maple, 6));
}

/** A sheet of steel in a frame of wire with two wooden balls, upright with the grip down. */
function flexatone(k, { long, wide, grip }) {
  const top = grip + long + .03, w = wide / 2 + .012, side = s => [[s * .006, grip * .3, 0], [s * .008, grip, 0], [s * w * .55, grip + .035, 0], [s * w * .92, grip + .08, 0], [s * w, grip + .13, 0], [s * w, top - .03, 0], [s * (w - .004), top - .008, 0], [s * (w - .014), top, 0], [s * w * .5, top, 0], [0, top, 0]];
  return k.group(k.weld(k.group([-1, 1].map(s => k.tube(side(s), .0035, {}, 26, 6))), M.nickel), k.extrude([[-.012, grip + .012], [.012, grip + .012], [wide / 2, top], [-wide / 2, top]], .0012, M.steel), k.at(k.box(wide * .8, .014, .011, M.iron), 0, top - .008, 0), // the clamp holds the sheet and the springs
    k.at(k.cyl(.013, .016, grip, M.iron, 10), 0, 0, 0), beams(k, [-1, 1].map(s => [[0, top - .005, s * .003], [0, grip + long * .5, s * .024], .002]), M.steel), k.many(k.ball(.0115, {}, 12), [-1, 1].map(s => [0, grip + long * .48, s * .025]), M.maple));
}

/** The 13 bells of Stockhausen's Gruppen on a rack with two bars, the low ones at +x. wide: the width of the rim at F3 and at F4. Round bellies and no clappers: the herd bell has flat sides and a clapper. */
function almglocken(k, hands, { notes, wide, y, tips }) {
  const size = n => wide[0] * (wide[1] / wide[0]) ** ((n - notes[0]) / 12), set = [notes.filter((_, i) => i % 2 === 0), notes.filter((_, i) => i % 2)], bells = [], half = .7;
  set.forEach((line, r) => { const w = line.map(n => size(n) * 1.06 + .022), all = w.reduce((a, b) => a + b); let x = all / 2; line.forEach((n, i) => { bells.push([x - w[i] / 2, y[r], r ? .17 : -.05, 0, size(n) / 2]); x -= w[i]; }); });
  const loop = k.mesh(new k.T.TorusGeometry(.24, .07, 3, 6).translate(0, -.22, 0)), body = lathe(k, [[0, -.42], [.42, -.45], [.82, -.75], [1.03, -1.35], [.95, -1.94], [1, -2.1]], 12), dark = lathe(k, [[.97, -2.1], [0, -1.75]], 12), put = (g, m, thin = .74) => k.many(g, bells.map(([x, v, z, q, r]) => [x, v, z, q, r, r, r * thin]), m);
  const bar = (r, z) => [[-half, y[r] + .012, z], [half, y[r] + .012, z], .014];
  return k.group(put(body, M.copper), put(dark, M.hollow), put(loop, M.iron, 1), beams(k, [bar(0, -.05), bar(1, .17), ...[-half, half].flatMap(x => [[[x, .02, .1], [x, y[1] + .012, .17], .014], [[x, y[0] + .012, -.05], [x, y[0] + .012, .16], .012], [[x, .016, -.24], [x, .016, .34], .016]]), [[-half, .2, .11], [half, .2, .11], .011]], M.black, 6), ...mallets(k, hands, tips, .021, shade(M.paint, .1)));
}
/** One bent iron bar, a tongue between its arms, and a hook at the end for the finger. */
function jewsHarp(k, { long, wide }) {
  const r = wide / 2, t = .0024, a = .0045, neck = [[a, long], [a, long * .72], [a + .0012, long * .6]], ring = row(11, i => { const u = .62 - i / 10 * (PI + 1.24); return [Math.cos(u) * (r - t), r + Math.sin(u) * (r - t)]; }), side = [...neck, ...ring.slice(0, 6)], path = [...side, ...side.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
  const steel = (pts, w) => k.group(pts.slice(1).map((p, i) => k.bar([...pts[i]], [...p], w[i], {}, 6)));
  return k.group(k.tube(path.map(([x, y]) => [x, y, 0]), t, shade(M.iron, .08), 60, 6), k.weld(k.group(k.extrude([[-.0026, .0015], [.0026, .0015], [.0016, long * .7], [.0011, long + .003], [-.0011, long + .003], [-.0016, long * .7]], .0009, {}), steel([[0, long + .0025, 0], [0, long + .007, .0035], [0, long + .009, .009], [0, long + .0075, .0145], [0, long + .0045, .0155]], [.0011, .0011, .0011, .0013])), M.silver), k.at(k.box(.0085, .0075, .0062, M.brass), 0, 0, 0));
}

/** The keyboards with tubes, and the player behind them. */
const keyboard = (z, hands, o) => on('stand', z, hands, (k, h) => table(k, h, o));
export default {
  timpani: on('stand', .55, [[-.2, .96, -.22], [.2, .96, -.22]], (k, h, { dress } = {}) => timpani(k, h, { sizes: /doublet|coat/.test(dress) ? [.66, .6] /* a pair, as Bach and Handel had it */ : [.76, .69, .61, .52], high: .8, reach: .5, back: .55, tips: [[-.24, .82, .1], [.26, .82, .1]] })),
  xylophone: keyboard(.56, [[-.16, 1, -.28], [.16, 1, -.28]], { low: midi('F4'), high: midi('C8'), long: [.38, .135], wide: [.044, .036], thick: .022, gap: .008, y: .87, lift: .03, lap: .03, mat: shade(M.rosewood, .16), tube: { mat: M.silver, r: [.019, .015] }, ball: .013, head: M.plastic, tips: [[-.1, .885, -.02], [.09, .885, -.1]] }),
  marimba: keyboard(.72, [[-.24, 1.03, -.34], [.24, 1.03, -.34]], { low: midi('C2'), high: midi('C7'), long: [.62, .19], wide: [.078, .044], thick: .024, gap: .006, y: .9, lift: .035, lap: .06, mat: shade(M.rosewood, .12), tube: { mat: M.gold, r: [.034, .018], arch: .5 }, ball: .021, head: shade(M.paint, .15), tips: [[-.34, .921, -.08], [-.16, .956, 0], [.16, .921, -.1], [.36, .956, 0]] }),
  vibraphone: keyboard(.6, [[-.2, 1, -.3], [.2, 1, -.3]], { low: midi('F3'), high: midi('F6'), long: [.35, .18], wide: [.054, .042], thick: .012, gap: .008, y: .87, lift: 0, lap: -.02, mat: M.silver, tube: { mat: M.gold, r: [.027, .021], arch: .42 }, pedal: true, ball: .017, head: shade(M.felt, .1), tips: [[-.28, .885, -.03], [-.12, .885, -.06], [.12, .885, -.1], [.28, .885, -.03]] }),
  glockenspiel: on('stand', .5, [[-.14, 1, -.24], [.14, 1, -.24]], (k, h) => glock(k, h, { low: midi('G5'), high: midi('C8'), long: [.215, .115], wide: [.032, .03], thick: .008, gap: .009, y: .87, lift: .012, lap: -.006, mat: M.steel, deep: .46, tips: [[-.08, .884, -.03], [.08, .884, -.08]] })),
  'tubular-bells': on('stand', .39, [[.207, 1.44, -.34], [.45, 1.25, -.07]], (k, h) => chimes(k, h, { low: midi('C4'), high: midi('F5'), long: [1.55, .75], r: .019, step: .069, wide: .9, deep: .7, tall: 1.8 }), { x: -.44, turn: -.5 }), // the player stands at the low end and turns the frame, to see past it
  crotales: on('stand', .47, [[-.16, 1.05, -.2], [.16, 1.05, -.2]], (k, h) => crotales(k, h, { low: midi('C6'), high: midi('C7'), wide: [.133, .102], thick: .011, y: .92, tips: [[-.1, .94, .02], [.12, .94, -.02]] })),
  handbells: on('stand', .43, [[-.289, .95, -.04], [.241, .98, -.04]], (k, h) => handbells(k, h, { low: midi('G4'), high: midi('G6'), wide: [.165, .078], top: .82, held: [midi('A5'), midi('D5')] })),
  'church-bell': { make: k => churchBell(k, { d: 1.2, h: .96, foot: .4 }), hold: { how: 'none' } },
  cimbalom: on('sit', .68, [[-.2, .98, -.32], [.2, .98, -.32]], (k, h) => cimbalom(k, h, { near: 1.4, far: .95, deep: .705, thick: .15, y: .82, wood: M.walnut, rail: shade(M.walnut, -.2), courses: 18, copper: .4, bridges: [[-.34, -.5], [.05, .1], [.52, .62]], holes: [[-.36, -.14, .035], [.4, -.14, .035], [-.24, .16, .035], [.24, .16, .035]], pins: 2, tips: [[-.12, .853, -.08], [.14, .853, 0]] })),
  'hammered-dulcimer': on('stand', .42, [[.16, 1.02, .24], [-.16, 1.02, .24]], (k, h) => dulcimer(k, h, { near: 1.04, far: .46, deep: .43, thick: .1, y: .9, tilt: .16, wood: M.walnut, rail: shade(M.walnut, -.24), saddles: true, top: M.varnish, courses: 12, bridges: [[.16, .2], [-.62, -.6]], holes: [[-.22, -.06, .035], [.2, -.06, .035]], tips: [[.1, .927, .03], [-.12, .932, 0]] }), { turn: PI }),
  steelpan: on('stand', .5, [[.2, 1.04, .25], [-.16, 1.02, .32]], (k, h) => steelpan(k, h, { d: .595, skirt: .14, deep: .2, y: .98, tilt: .3, tips: [[.226, .903, .104], [-.13, .871, .196]] }), { turn: PI }),
  'musical-saw': { make: k => saw(k, { long: .57, grip: .14, wide: [.13, .025] }), hold: { how: 'sit', turn: [-2.569, -.994, -2.526], at: [0, .47, .291], hands: [[-.19, .99, .205], [.161, 1.165, .33]], elbows: [[-1, -.5, -.1], [1, -.6, 0]] } },
  'glass-harp': on('stand', .48, [[-.2, .955, -.05], [.2, .955, -.05]], (k, h) => glasses(k, { long: .98, deep: .37, high: .165, rows: 3, count: 30, wide: [.088, .05], y: .78 })),
  kalimba: { make: k => kalimba(k, { long: .178, wide: [.127, .105], deep: .033, tongues: 17 }), hold: { how: 'stand', turn: [1.3, PI, 0], at: [0, 1.12, .27], hands: [[-.08, 1.14, .34], [.08, 1.14, .34]], elbows: [[-.8, -1, -.3], [.8, -1, -.3]] } },
  'roto-toms': on('stand', .5, [[-.13, 1.05, -.25], [.17, 1.05, -.25]], (k, h) => rotoToms(k, h, { sizes: [.254, .203, .152], bolt: .178, y: .92, tips: [[-.07, .929, -.01], [.21, .929, -.01]] })),
  flexatone: { make: k => flexatone(k, { long: .2, wide: .1, grip: .1 }), hold: { how: 'stand', turn: [.15, 0, .3], at: [-.26, 1.2, .3], hands: [[-.27, 1.25, .3]] } },
  almglocken: on('stand', .56, [[-.2, 1.0, -.29], [.2, 1.0, -.29]], (k, h) => almglocken(k, h, { notes: ['F3', 'A3', 'C4', 'E4', 'G#4', 'B4', 'D#5', 'G5', 'A#5', 'D6', 'F#6', 'A6', 'C#7'].map(midi), wide: [.22, .16], y: [.94, 1.22], tips: [[-.12, .85, -.13], [.2, .85, -.15]] })),
  'jews-harp': { make: k => jewsHarp(k, { long: .064, wide: .0417 }), hold: { how: 'stand', turn: [0, 0, PI / 2], at: [.045, 1.553, .128], hands: [[-.06, 1.55, .165], [.092, 1.545, .15]], elbows: [[-1, -.5, .2], [1, -.8, .1]] } },
};
