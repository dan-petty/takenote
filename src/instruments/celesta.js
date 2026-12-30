// Celesta with 66 keys from C3 to F8 (as it sounds). Case after the photos of the 5 1/2 octave model Compact of Schiedmayer: 1260 x 1080 x 590 mm with its rails.
// Its plates lie in two levels, and neighbor notes alternate between them (Schiedmayer Celesta GmbH, All about the celesta). The real one has short extra levels for the highest notes, which are left out here.
// The action is measured in the moving picture of the maker, at .906 mm for each point of the picture. There only one level is drawn. The rods that pull at the lower level are concluded from the photos.
// x: across, bass at -x. y: up from the floor. z: the player sits at +z. Measures in millimeters.
import { M, shade } from '../core/materials.js';
import { hz, midi, pretty } from '../core/music.js';
import { pipe } from './build/shapes.js';
import { clamp, ease, keyboard, mm, row, table, thin, wires } from './build/old-keys.js';

export const meta = {
  id: 'celesta', name: 'Celesta',
  caption: 'It looks like a small piano, but it has no strings. Felt hammers fall on steel plates, and each plate lies over a wooden box.',
  view: {},
};
const low = midi('C3'), high = midi('F8'), OAK = shade(M.maple, -.06), PEAR = shade(M.varnish, .1), W = 572, IN = W - 22.3, TOP = 1062, BACK = -295, FRONT = 295, BODY = 62, KEY = 722; // half the width of the case and of the room in it, its upper edge, its depth, the front of its lower half, the top of the keys
// The longest plate is drawn 172 mm long. From C5 up the lengths fit a flat steel bar of 2.3 to 3.1 mm by the law of thin beams, f = 1.028 * thickness / length^2 * 5050 m/s. Lower plates would be too long that way, so makers mill parts of them thinner (patent US 7541530).
const LENGTH = [[48, 172], [60, 164], [72, 150], [84, 114], [96, 84], [108, 62], [113, 54]];
// The boxes are as deep as a quarter of the wave in the air, as far as the case has room.
const DEPTH = [[48, 390], [60, 300], [72, 160], [84, 80], [96, 42], [113, 28]];
// The action from the side: [z, y] from the hinge of the hammer at z = HINGE. The hammer turns by FALL until its felt meets the plate.
const HINGE = -30, MID = HINGE - 120, ROD = HINGE + 20, FALL = .427, LEVER = -235.2;

export default k => {
  const { group, at, box, cyl, extrude, bar, many, weld, tube, turn, assembly, T } = k, slab = (x0, x1, y0, y1, z0, z1, hint) => at(box(mm(x1 - x0), mm(y1 - y0), mm(z1 - z0), hint), mm((x0 + x1) / 2), mm(y0), mm((z0 + z1) / 2));
  /** A flat piece whose outline is seen from the side, [[z, y], ...], from x0 to x1. */
  const side = (pts, x0, x1, hint, holes = []) => { const m = extrude(pts.map(p => p.map(mm)), mm(x1 - x0), hint, holes.map(h => h.map(p => p.map(mm)))); m.geometry.rotateY(-Math.PI / 2).translate(mm((x0 + x1) / 2), 0, 0); return m; }, frame = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  /** The wires of a grille in the window [u0, u1, v0, v1]. du, dv: the size of a diamond. to: from u and v to a point in space. */
  const grille = ([u0, u1, v0, v1], du, dv, to) => wires([1, -1].flatMap(s => { const m = dv / du, w = u1 - u0, h = v1 - v0, out = []; for (let c = (s > 0 ? -m * w : 0) + dv / 2; c < (s > 0 ? h : h + m * w); c += dv) { const [a, b] = [-c, h - c].map(v => clamp(v / m * s, 0, w)); if (Math.abs(a - b) > 1) out.push([a, b].map(u => to(u0 + u, v0 + c + s * m * u))); } return out; }), .9, M.brass);
  const keys = keyboard(k, { low, high, w: 23.5, sharp: 11, front: 272, back: 114, end: -18, head: 50, y: KEY, pin: 112, cover: 3, deep: 20, short: { long: 107, high: 11 }, hints: { natural: M.ivory, sharp: M.ebony, wood: M.spruce } });

  /** One level of the action: every second key. H: the height of its hinges. deepest: the room for its boxes. */
  function level(first, H, deepest) {
    const Z = v => mm(HINGE + v), P = pts => pts.map(p => p.map(mm)), shape = (pts, wide) => extrude(P(pts), mm(wide)).geometry.rotateY(-Math.PI / 2), across = (z0, z1, y0, y1, hint) => slab(-IN, IN, H + y0, H + y1, HINGE + z0, HINGE + z1, hint);
    const own = keys.list.filter((_, i) => i % 2 === first).map(q => { const L = table(LENGTH, q.n), wide = Math.min(14.2, L * .224 - 5); return { ...q, L, wide, pad: -120 - L / 2 + 1.2 + wide / 2, deep: Math.min(deepest, table(DEPTH, q.n, true)) }; }), each = f => own.map(q => [mm(q.x), ...f(q)]), hinges = each(() => [mm(H), Z(0)]);
    const boxes = group(many(box(1, 1, 1).geometry, each(q => [mm(H - 15 - q.deep), Z(-121.6), 0, mm(24.6), mm(q.deep), mm(192)]), M.maple), many(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), each(q => [mm(H - 14.6), Z(-120), 0, mm(17), 1, mm(q.L * .4)]), M.hollow));
    const rests = own.flatMap(q => [-1, 1].map(s => [mm(q.x), mm(H - 14.8), Z(-120 + s * q.L * .276)])), up = y => rests.map(([x, , z]) => [x, mm(H + y), z]), plates = group(many(box(1, 1, 1).geometry, each(q => [mm(H + .2), Z(-120), 0, mm(22), mm(3.2), mm(q.L)]), M.steel), many(cyl(mm(8), mm(3), mm(14.8), {}, 4).geometry, rests, M.spruce), many(cyl(mm(4.4), mm(4.4), mm(2.6), {}, 12).geometry, up(3.5), M.felt), many(cyl(mm(3), mm(2.6), mm(6), {}, 10).geometry, up(6.2), M.brass));
    // The hammer at rest: a butt that turns on the hinge, a bent wire, and a head of felt around a wooden core.
    const T0 = .5, felt = Array.from({ length: 20 }, (_, i) => { const a = i / 10 * Math.PI, u = 13.6 * Math.cos(a) * (1 - .14 * Math.sin(a)), v = 24.4 * Math.sin(a); return [-95.2 + u * Math.cos(T0) + v * Math.sin(T0), 73.9 - u * Math.sin(T0) + v * Math.cos(T0)]; });
    const parts = [row(shape([[-9, 43.4], [-18.4, 33.7], [-13.8, 17.7], [-6.9, 1.6], [0, -5], [8.7, -6], [20.5, -12.5], [23.5, -7], [13.4, 6], [20.7, 24.6], [13, 31]], 10), hinges, thin(PEAR)), row(shape(felt, 15), hinges, thin(M.white)), row(shape([[-103.9, 60.6], [-90, 93.4], [-82.2, 109.5], [-70.5, 102.6], [-78.5, 88.8], [-99.8, 58.6]], 15.8), hinges, thin(M.boxwood)), row(pipe([[-12, 36.5], [-40, 63.6], [-63.6, 86.5], [-77, 94.2]].map(([z, y]) => [0, mm(y), mm(z)]), mm(1.5), {}, { sides: 6 }).geometry, hinges, thin(M.brass))];
    const fork = weld(group([-7.4, 5.2].map(x => slab(x, x + 2.2, -9, 6, -5.8, 5, {})), slab(-7.4, 7.4, -31, -9, -5.8, 5, {}))).geometry, rail = [across(-25.2, -6, -92, -15, M.maple), many(fork, hinges, thin(PEAR))];
    // The rod from the key: it pushes at the upper level and pulls at the lower one. Both lift the short arm of the butt.
    const end = KEY - 3, rods = each(() => [0, mm(ROD)]), rod = (r, y0, y1, hint) => row(cyl(mm(r), mm(r), mm(y1 - y0), {}, 10).geometry.translate(0, mm(y0), 0), rods, thin(hint)), block = (y0, y1) => row(box(mm(9), mm(y1 - y0), mm(9)).geometry.translate(0, mm(y0), 0), rods, thin(PEAR));
    const lift = first ? [block(H, H + 18), rod(1.6, H + 18, end, M.iron), rod(4, end, end + 5, M.felt)] : [block(end + 45, H - 12.6), rod(2, end + 24, end + 45, M.iron), rod(5, end, end + 24, M.iron)];
    // The damper: a felt block at the far end of the plate, on a lever. A long wire from the butt tips this lever back.
    const pivot = each(() => [mm(H - 7.3), Z(LEVER)]), arm = (y0, y1, z0, z1, wide, hint) => row(slab(-wide / 2, wide / 2, y0, y1, z0, z1, {}).geometry.translate(0, mm(y0), mm((z0 + z1) / 2)), pivot, thin(hint)), pads = [[9.1, 14.8, PEAR], [3.5, 9, M.felt]].map(([y0, y1, hint]) => { const m = row(box(mm(14), mm(y1 - y0), 1).geometry, each(q => [mm(H + y0), Z(q.pad), 0, 1, 1, mm(q.wide)]), thin(hint)); m.from = y0 + 7.3; return m; });
    const levers = [arm(-3, 65.8, -3, 4, 9, PEAR), arm(50.7, 59.3, 4.1, 11.4, 9, M.felt), row(pipe([[3, 64], [4.4, 88], [1, 94]].map(([z, y]) => [0, mm(y), mm(z)]), mm(.9), {}, { sides: 6 }).geometry, pivot, thin(M.steel)), row(box(mm(2.2), mm(2.2), 1).geometry.translate(0, mm(24.6), .5), each(q => [mm(H - 7.3), Z(LEVER), 0, 1, 1, mm(q.pad - LEVER)]), thin(M.brass))], stems = row(cyl(mm(1.1), mm(1.1), mm(4), {}, 6).geometry, each(q => [mm(H + 14.6), Z(q.pad)]), thin(M.brass)); stems.from = 21.9; pads.push(stems);
    const pull = row(weld(group(pipe([[4.8, 20], [-194.4, 46.6], [-216.6, 47.7]].map(([z, y]) => [5.8, y, z].map(mm)), mm(1.2), {}, { sides: 6 }), at(turn(cyl(mm(4), mm(4), mm(7), {}, 10), Math.PI / 2, 0, 0), mm(3), mm(47.7), mm(-223.7)))).geometry, hinges, thin(M.brass));
    const bed = [across(-227.6, -217.8, -44, -15, M.maple), many(box(mm(13), mm(33), mm(12)).geometry, each(() => [mm(H - 44), Z(-234)]), PEAR), across(-224.8, -208, 72, 86, M.spruce), across(-229.4, -225, 70, 88, M.black)];
    /** e: how far the key is down, from 0 to 1. fall: how far the hammer has fallen. */
    const set = (i, e, fall) => {
      const a = FALL * fall, s = Math.sin(a), back = 4.8 * (Math.cos(a) - 1) - 20 * s, b = back / 55, tilt = Math.sin(b), rest = Math.cos(b) - 1, far = own[i].pad - LEVER;
      for (const m of parts) m.move(i, 0, 0, -a); for (const m of lift) m.move(i, mm(7.6 * e)); pull.move(i, 0, mm(back));
      for (const m of levers) m.move(i, 0, 0, b); for (const m of pads) m.move(i, mm(m.from * rest - far * tilt), mm(m.from * tilt + far * rest), b);
    };
    return { own, H, boxes, plates, hammers: group(parts, rail), lift: group(lift), dampers: group(levers, pads, pull, bed), set };
  }
  const upper = level(0, 940, 390), lower = level(1, 403, 276);

  // The case. FOOT and HEAD: the lower and the upper edge of the sloping front, [z, y].
  const FOOT = [118, 768], HEAD = [22, TOP], bend = (a, c, b, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [0, 1].map(j => a[j] * (1 - t) ** 2 + 2 * c[j] * t * (1 - t) + b[j] * t * t); }), edge = y => [FOOT[0] + 14 + (y - FOOT[1]) * (HEAD[0] - FOOT[0]) / (HEAD[1] - FOOT[1]), y];
  const outline = [[BACK + 11.3, 80], [BODY, 80], [BODY, 640], [FRONT - 4, 640], [FRONT, 644], ...bend([FRONT, 732], [FRONT, 752], [FRONT - 20, 752]), ...bend([edge(752)[0] + 46, 752], edge(752), edge(800)), edge(TOP), [BACK + 11.3, TOP]], windows = [[-236, -26, 800, 1010], [-236, 16, 230, 570]];
  const wheel = (x, z) => group([-1, 1].map(s => at(turn(cyl(mm(30), mm(30), mm(12), M.rubber, 24), 0, 0, Math.PI / 2), mm(x + s * 10 + 6), mm(30), mm(z - 12))), slab(x - 3.8, x + 3.8, 30, 66, z - 20, z + 8, M.iron), slab(x - 16, x + 16, 66.2, 79.8, z - 16, z + 16, M.iron));
  const cheek = s => { const X = (a, b) => (s < 0 ? [-b, -a] : [a, b]), hook = f => { const m = extrude([[W + .2, 0], [W + 58, 0], [W + 58, 46], [W + 53.2, 46], [W + 53.2, 5], [W + 5, 5], [W + 5, 46], [W + .2, 46]].map(([x, z]) => [mm(s * x), mm(f * z)]), mm(42), M.black); m.geometry.rotateX(Math.PI / 2).translate(0, mm(672), mm(-f * 283)); return m; };
    return group(side(outline, ...X(W - 22, W), OAK, windows.map(w => frame(...w))), windows.map(w => grille(w, 34, 20, (z, y) => [s * (W - 11), y, z])), slab(...X(W + 33, W + 53), 656, 688, -274, 274, shade(OAK, -.04)), hook(1), hook(-1), slab(...X(W - 78, W - 3), 80, 118, BODY + .3, 254, shade(OAK, -.12)), [-232, 214].map(z => wheel(s * (W - 41), z)), slab(...X(460, IN), 664.3, 734, 122.4, FRONT - 22.3, OAK)); };
  const shell = group(cheek(-1), cheek(1), slab(-IN, IN, 82, 104, BACK + 12, BODY - 20, shade(OAK, -.06)), slab(-W, W, 80, TOP, BACK, BACK + 11, shade(OAK, -.1)), slab(-IN, IN, 640, 664, 20, FRONT - 22.3, OAK), slab(-IN, IN, 641, 712, FRONT - 22, FRONT - 3, OAK), slab(-460, 460, 664.3, 697, 102, 122, M.maple), slab(-460, 460, 664.3, 684, 226, 250, M.maple), slab(-460, 460, 684.2, 688, 226, 250, M.felt), slab(-460, 460, 664.3, 696, 22, 40, M.felt));
  // A frame with a window, seen from the front, from z0 back to z0 - thick.
  const pane = (x, y0, y1, holes, z0, thick, hint) => { const m = extrude(frame(-x, x, y0, y1).map(p => p.map(mm)), mm(thick), hint, holes.map(h => frame(...h).map(p => p.map(mm)))); m.geometry.translate(0, 0, mm(z0 - thick / 2)); return m; };
  const wide = [-IN + 34, IN - 34, 240, 596], panel = group(pane(IN, 82, 638, [wide, [64, 116, 106, 134]], BODY - 1, 17, OAK), grille(wide, 30, 52, (x, y) => [x, y, BODY - 10]));
  // The sloping front, in its own plane: a grille above, and below it the lid of the keys, folded up on its brass hinge. A ledge on it holds the music.
  const slope = Math.hypot(HEAD[0] - FOOT[0], HEAD[1] - FOOT[1]), leaf = (x, v0, v1, w0, w1, hint) => slab(-x, x, v0, v1, w0, w1, hint), strip = [-IN + 48, IN - 48, 228, 280];
  const desk = group(at(turn(group(pane(IN, 0, slope - 1, [strip], 0, 14, OAK), grille(strip, 22, 34, (x, v) => [x, v, -7]), leaf(IN - 8, 1, 15.8, .2, 2.4, M.brass), at(turn(cyl(mm(2.6), mm(2.6), mm(2 * IN - 16), M.brass, 10), 0, 0, Math.PI / 2), mm(IN - 8), mm(8), mm(3)), leaf(IN - 6, 16, 196, .2, 14, shade(OAK, .05)), leaf(IN - 6, 196.2, 212, .2, 30, OAK), leaf(IN - 90, 40, 46, 14.2, 36, shade(OAK, -.08)), [-.66, 0, .66].map(t => slab(IN * t - 18, IN * t + 18, 46.2, 56, 14.2, 15.4, M.brass))), -Math.atan2(FOOT[0] - HEAD[0], HEAD[1] - FOOT[1]), 0, 0), 0, mm(FOOT[1]), mm(FOOT[0])), slab(-IN, IN, 738, 767, 109, 121.6, OAK), slab(-IN, IN, 735, 737.8, 109, 121.6, M.felt), slab(-IN, IN, TOP - 6, TOP - .4, HEAD[0] - 28, HEAD[0] - 14.4, M.felt));
  // The lid turns on hinges at the back. A thin rod holds it up.
  const OPEN = 1.13, lid = (() => { const g = group(slab(-W, W, 0, 16, 0, 336, OAK), [-.7, 0, .7].map(t => slab(W * t - 30, W * t + 30, 16.2, 17.6, 2, 26, M.brass))); g.rotation.x = -OPEN; const y = TOP + .4, far = 190; return group(at(g, 0, mm(y), mm(BACK)), bar([mm(W - 28), mm(y - 60), mm(BACK + 170)], [mm(W - 28), mm(y + far * Math.sin(OPEN) - 2), mm(BACK + far * Math.cos(OPEN) + 1)], mm(2.6), M.brass, 8)); })();
  // The pedal turns a long lever on the floor. At the back a flat stick goes up from it and carries the felt rails that tip all damper levers.
  const gap = (() => { const near = upper.own.map(q => q.tail).filter(x => x > 76); return (near[0] + near[1]) / 2; })(), pedal = group(tube([[90, 120, 34], [90, 120, 80], [90, 112, 112]].map(p => p.map(mm)), mm(7), M.brass, 16, 10), at(turn(k.slab(mm(40), mm(7), mm(74), mm(18), M.brass), .14, 0, 0), mm(90), mm(103), mm(132)), slab(78, 102, 107, 117, -276, 40, M.maple), slab(gap - 7, gap + 7, 107, 1024, -283.4, -278.8, M.maple), [upper, lower].map(l => slab(gap - 1.5, gap + 1.5, l.H + 74, l.H + 84, -278.6, -259.6, M.iron)));

  const part = (title, note, node, explode, more) => ({ name: title, note, node, explode, ...more });
  const parts = [
    part('Case', 'A cabinet on wheels. The grilles let the sound out.', shell, [0, 0, 0]),
    part('Lid', 'Opens the top so that more sound comes out.', lid, [0, .1, -.3]),
    part('Front panel', 'A wide grille in front of the lower level.', panel, [[0, 0, .5], [-1.2, 0, .5]]),
    part('Music desk', 'The lid of the keys, folded up. Its ledge carries the music.', desk, [[0, .3, 0], [0, .3, .6]]),
    part('Keys', 'As on a piano. Each key turns a lever and lets a hammer fall.', keys.node, [[0, .06, 0], [0, .06, .6]]),
    part('Push rods', 'They stand on the far ends of the keys and tip the hammers.', upper.lift, [[0, .66, 0], [0, .66, .6]]),
    part('Hammers', 'White felt on a wooden core. They strike the plates from above.', upper.hammers, [0, 1.18, 0]),
    part('Dampers', 'Felt blocks that lie on the plates and keep them quiet.', upper.dampers, [0, .82, 0]),
    part('Steel plates', 'They take the place of strings. Long plates sound low, and short plates sound high.', upper.plates, [0, .58, 0]),
    part('Resonators', 'A wooden box below each plate. The air in it makes the tone stronger.', upper.boxes, [0, .36, 0]),
    part('Lower level', 'The same again for every second key: boxes, plates, hammers and dampers.', group(lower.boxes, lower.plates, lower.hammers, lower.lift, lower.dampers), [[0, 0, .3], [0, -.2, .75]]),
    part('Pedal', 'Lifts all dampers through a long stick at the back, so that the notes ring on.', pedal, [[0, 0, .3], [.75, 0, .3]]),
  ];
  const wave = { on: 'Steel plates', one: true, kind: 'bar', k: 1, pts: [], dir: [0, 1, 0], size: 0 }; let last = null;
  const put = (n, e, fall) => { keys.press(n, 10 * e); const i = n - low; (i % 2 ? lower : upper).set(i >> 1, e, fall); };
  const play = {
    low, high, middle: midi('C5'),
    // The hammer falls on the plate and jumps back a little. Then it waits near the plate until the key goes up.
    act(n, t = 0) { if (last != null && last !== n) put(last, 0, 0); last = n; if (n != null) put(n, ease(0, .1, t), t < .1 ? ease(0, .1, t) : 1 - .1 * ease(.1, .18, t)); },
    wave(n) { const i = n - low, l = i % 2 ? lower : upper, q = l.own[i >> 1]; wave.on = i % 2 ? 'Lower level' : 'Steel plates'; wave.pts = [-1, 1].map(s => [mm(q.x), mm(l.H + 1.8), mm(MID + s * q.L / 2)]); wave.size = mm(9 + q.L * .06); return [wave]; },
    say: n => `The hammer falls on a steel plate of the ${(n - low) % 2 ? 'lower' : 'upper'} level. The plate swings ${Math.round(hz(n))} times in a second. In the score this note stands an octave lower, as ${pretty(n - 12)}.`,
  };
  return Object.assign(assembly({ id: meta.id, name: meta.name, parts, dims: [1.26, 1.37, .59] }), { play });
};
