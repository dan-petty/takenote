// Cymbals: a pair of plates for two hands, 19 inches, in a cradle with four hooks, and a hanging cymbal of 18 inches on a stand with a curved arm. Measures in millimeters.
// The player stands at -z and looks to the audience at +z, so the right hand is at -x.
import { M, shade } from '../core/materials.js';
import { at, bar, box, group, weld } from '../core/kit.js';
import { CAST, CHROME, PI, aim, clampAt, cymbal, drumstick, flexer, hammer, leanTo, mallet, mix, nod, real, rebound, stroke, tripod, unit, wingbolt } from './build/kit-and-metal.js';
import { arc, pipe, skin, smooth } from './build/shapes.js';

export const meta = {
  id: 'cymbals', name: 'Cymbals',
  caption: 'Two plates that strike each other, and one that hangs and takes a stick or soft mallets. Press a field: the bending of the metal is greatly enlarged.',
  view: {},
};
const YAW = -.12, HIDE = shade(M.leather, .06), away = (x, y, z) => [x * Math.cos(YAW) + z * Math.sin(YAW), y, z * Math.cos(YAW) - x * Math.sin(YAW)];

/** A flat strap of leather along a path in the plane of x and y. wide(t): its width along z. */
const strap = (pts, wide, thick, n) => { const P = smooth(pts.map(p => [...p, 0]), n); return skin(P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, u = -(b.y - a.y) / l * thick / 2, v = (b.x - a.x) / l * thick / 2, w = wide(i / n) / 2; return [[p.x + u, p.y + v, -w], [p.x + u, p.y + v, w], [p.x - u, p.y - v, w], [p.x - u, p.y - v, -w]]; }), HIDE, { around: true, ends: true }); };
/** The knot below the bell: a square knot with four short tails. deep: the thickness of the plate. */
const knot = (deep, size = 1) => group(weld(group([.4, 1.97, 3.54, 5.11].map(a => { const c = Math.cos(a), s = Math.sin(a), P = (r, y) => [c * r * size, -deep - y * size, s * r * size]; return pipe(smooth([P(3, 9), P(12, 13), P(24, 10), P(35, 15)], 8), t => (3.4 - 1.2 * t) * size, {}, { sides: 6 }); }), pipe(smooth([[-10, -deep - 7, -7], [0, -deep - 14, -3], [10, -deep - 7, 6]].map(p => p.map((v, i) => (i === 1 ? -deep + (v + deep) * size : v * size))), 8), 5.4 * size, {}, { sides: 7 }), pipe(smooth([[-9, -deep - 6, 8], [0, -deep - 11, 3], [9, -deep - 6, -8]].map(p => p.map((v, i) => (i === 1 ? -deep + (v + deep) * size : v * size))), 8), 5.4 * size, {}, { sides: 7 })), HIDE));

export default k => {
  // ---- The pair. In its own frame the hole of a plate is at the origin, and the bell looks along +y to the hand.
  const D = 482, R = D / 2, plan = { d: D, bell: 124, rise: 24, bow: 22, thick: 1.8, seg: 72, rings: [.36, .48, .6, .71, .81, .9] }, DENTS = [[.42, 16], [.54, 22], [.655, 27], [.76, 32], [.855, 38]];
  // The cradle holds each plate at two places of its edge, HOOK to the left and to the right of its lowest point. There the edge is `sag` higher. LOW: the lowest point, OUT: how far it is from the middle, LEAN: the top leans in, against two small rests.
  const LOW = 612, OUT = 104, LEAN = -.19, HOOK = 104, sag = R - Math.sqrt(R * R - HOOK * HOOK), TURN = -.26, plate = s => {
    const c = cymbal(plan), body = group(c.node); hammer(c.bands, c, DENTS, 9);
    // The loop hangs down. Down is +x in the frame of the plate at +x, and -x in the other one.
    const loop = strap([[1, -4], [2, 6], [15, 28], [52, 52], [104, 62], [146, 56], [164, 41], [152, 27], [112, 23], [64, 17], [22, 9], [4, 5], [-1, -4]].map(([x, y]) => [s * x, y]), t => mix(8, 30, Math.sin(PI * t) ** .7), 2.8, 48), tie = knot(3);
    /** The three pieces move together, but they are three parts: each has its own frame. */
    const frames = [body, loop, tie].map(o => { const wobble = group(o), tilt = group(wobble), turned = group(tilt); return { o: turned, tilt, wobble }; }), y = -c.y(R);
    // x: from the middle of the pair to the hole, up: along the plate, turn: how far the pair is turned, so that one plate is over the other, yaw: how far it is turned on the floor.
    const set = (x, up, z, lean, spin, h, side = 0, turn = 0, a = 0, yaw = 0) => { const c = Math.cos(turn), q = Math.sin(turn), d = side + s * x * c - up * q; for (const f of frames) { f.o.position.set(d * Math.cos(yaw) + z * Math.sin(yaw), h + s * x * q + up * c, z * Math.cos(yaw) - d * Math.sin(yaw)); f.o.rotation.y = s * spin + yaw; f.tilt.rotation.z = turn - s * (PI / 2 + lean); leanTo(f.wobble, a, 1, .3); } };
    /** Where the hole is when the lowest point of the edge is so far from the middle. */
    const hole = (low, lean) => low + R * Math.sin(lean) + y * Math.cos(lean);
    return { s, c, frames, set, hole, bend: flexer([body], R), rest: () => set(hole(OUT, LEAN), 0, 0, LEAN, 0, LOW + R * Math.cos(LEAN) - y * Math.sin(LEAN), 0, 0, 0, TURN) };
  }, left = plate(1), right = plate(-1), high = left.c.high;
  // The cradle: a bar on a stand, and four arms that end in hooks with a coat of rubber.
  const TOP = LOW + 236, J = LOW + sag * Math.cos(LEAN) - 10, X = OUT + sag * Math.sin(LEAN), armAt = (sx, sz) => {
    const P = (x, y, z = HOOK) => [sx * x, y, sz * z], bend = 62, down = smooth([P(20, TOP + 2, 46), P(38, TOP + 6, 68), P(54, TOP, 90), P(bend, TOP - 22), P(mix(bend, X - 18, .5), mix(TOP - 22, J + 84, .5)), P(X - 18, J + 84)], 22, .4), hook = [P(X - 18, J + 84), ...arc([X, J + 18, 0], 18, PI, 2 * PI, 10).map(([x, y]) => P(x, y)), P(X + 24, J + 78)];
    return { steel: pipe(down, 5, {}, { sides: 8 }), rubber: group(pipe(smooth(hook, 22, .3), 8.2, {}, { sides: 9 }), bar(P(bend - 2, TOP - 26), P(bend + 13, TOP - 26), 8, {}, 12)) };
  }, arms = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(q => armAt(...q));
  const cradle = group(weld(group(arms.map(q => q.steel)), CHROME), weld(group(arms.map(q => q.rubber)), M.rubber), at(box(26, 12, 128, CHROME), 0, TOP - 5, 0), [-46, 46].map(z => group(at(box(42, 20, 26, CAST), 0, TOP - 8, z), wingbolt([0, TOP + 12, z], [0, 1, 0], .8))), bar([0, 84, 0], [0, 440, 0], 14.3, CHROME, 20), clampAt(414, 20, 1.2), bar([0, 430, 0], [0, TOP - 4, 0], 11, CHROME, 18), clampAt(TOP - 44, 16, 2.6, 26), tripod({ high: 300, low: 122, reach: 262, r: 14.3, turn: .5 })); cradle.rotation.y = TURN;

  // ---- The hanging cymbal: bell, bow and edge are one piece of bronze, but each has its own work.
  const C = [-640, 936, -40], hung = cymbal({ d: 457, bell: 112, rise: 21, bow: 20, thick: 1.2, seg: 72, rings: [.35, .47, .59, .7, .8, .89] }); hammer(hung.bands, hung, [[.41, 15], [.53, 21], [.645, 26], [.745, 31], [.845, 36]], 8.5);
  const hold = [hung.bell, hung.bow, hung.edge].map(o => at(group(o), ...C)), bendHung = flexer(hold.map(o => o.children[0]), 457 / 2);
  const A = [-.7071, .7071], P = (r, y) => [C[0] + A[0] * r, y, C[2] + A[1] * r], arm = pipe(smooth([P(0, 668), P(4, 706), P(60, 726), P(170, 744), P(258, 806), P(292, 912), P(262, 1032), P(160, 1112), P(60, 1134), P(-14, 1140)], 60), 6.4, shade(M.iron, .06), { sides: 12 });
  const hook = pipe(smooth([P(-6, 1146), P(-15, 1138), P(-12, 1126), P(2, 1120), P(15, 1106), P(8, 1088), P(-6, 1084), P(-15, 1096)], 34), 3.4, shade(M.iron, .06), { sides: 8 });
  const stand = group(at(group(tripod({ high: 330, low: 150, reach: 286, r: 14.3, turn: .2 }), bar([0, 95, 0], [0, 470, 0], 14.3, CHROME, 20), clampAt(446, 20, .9), bar([0, 460, 0], [0, 660, 0], 11, CHROME, 18), clampAt(646, 17, .9, 26)), C[0], 0, C[2]), arm, hook);
  const hanger = at(group(strap([[0, -3], [6, 30], [7, 90], [6, 140], [0, 158], [-6, 140], [-7, 90], [-6, 30], [0, -3]], () => 13, 2.4, 40), knot(2, .8)), ...C); hanger.rotation.y = -PI / 4;

  // ---- What strikes it: two mallets with heads of yarn, and one stick. They lie on the cymbal when nobody plays: a mallet on its head and its shaft, the stick on its middle.
  const mallets = [0, 1].map(() => group(mallet({ long: 384, thick: 9.6, d: 38, deep: 44, hint: M.felt }))), stick = group(drumstick()), base = C[1] - hung.high, UP = [0, 1, 0], over = (r, h) => C[1] + hung.y(r) + h;
  const lying = [[mallets[0], [-146, 84], [1, .02], 20], [mallets[1], [-128, 142], [1, -.1], 20], [stick, [-190, -118], [1, .06]]].map(([o, [x, z], d, h]) => { const l = Math.hypot(...d), along = -(x * d[0] + z * d[1]) / l, q = [x + d[0] / l * along, z + d[1] / l * along], y1 = over(Math.hypot(...q), 7.7), y0 = h ? over(Math.hypot(x, z), h) : y1; return { o, p: [C[0] + x, y0, C[2] + z], u: unit([d[0], (y1 - y0) / along * l, d[1]]) }; });
  const HAND = [-420, 1080, -560], face = r => [C[0], over(r, 0), C[2]], edge = stroke(HAND, [C[0], base + 1, C[2]], UP, [102, -204], -.2, 92, 7), roll = [-1, 1].map(s => stroke([C[0] + s * 250, 1040, -560], face(206), UP, [s * 184, -92], .2, 0, 20));
  // What does not play now leans on the tube of the stand, between the legs. [angle, from the axis to the tip, its height, from the axis to the butt]
  const wait = [[1.24, 34, 372, 146], [5.42, 34, 372, 146], [3.34, 19.5, 372, 180]].map(([a, r, y, d]) => ({ p: [C[0] + Math.sin(a) * r, y, C[2] + Math.cos(a) * r], u: unit([Math.sin(a) * (d - r), 4 - y, Math.cos(a) * (d - r)]) }));

  const act = (note, t = 0) => {
    left.rest(); right.rest(); for (const o of hold) o.rotation.set(0, 0, 0); hanger.rotation.set(0, -PI / 4, 0); for (const { o, p, u } of lying) aim(o, p, u, UP);
    const ring = note === 49 ? Math.exp(-t / 2.2) : 0, a = 9 * ring * Math.sin(t * 5.2 * PI), b = 4 * ring * Math.sin(t * 8.6 * PI); left.bend(a, b); right.bend(-a, b);
    if (note === 49) { // The right plate falls on the left one from above. The near edges meet first, a little beside each other. Then the hands pull the plates apart and turn the hollow sides to the listeners.
      const q = t <= 0 ? 0 : 1 - Math.exp(-t / .13), far = 1 - q, w = nod(t, .1, 1.5, 1.2), go = (o, k) => o.set(o.hole(2.4, .05 + .06 * q) + 185 * q, -14 * k * far, (k > 0 ? 16 : -8) * far, .05 + .06 * q, .62 * q, 1130 - k * 26 * q, 40 * q, -PI / 4 * far - .08 * q, w); go(left, 1); go(right, -1);
    }
    let lean = 0, big = 0; if (note === 57) { const up = rebound(t); for (let i = 0; i < 2; i++) aim(mallets[i], wait[i].p, wait[i].u, UP); aim(stick, edge.p, edge.u, UP, .5 * up, 60 * up); lean = nod(t, .3, 1.1, 1.8); big = Math.exp(-t / 2); }
    // The roll: the two mallets strike in turn at both sides, and the plate swings more and more.
    if (note === 59) { big = mix(.25, 1.25, Math.min(1, t / 2.6)); for (let i = 0; i < 2; i++) { const up = Math.abs(Math.sin((t * 5.5 + i / 2) * PI)); aim(mallets[i], roll[i].p, roll[i].u, UP, .16 * up * Math.min(1, .5 + big / 2), 5 * up); } aim(stick, wait[2].p, wait[2].u, UP); lean = .02 * Math.sin(t * 5.5 * PI); }
    for (const o of hold) leanTo(o, lean, note === 59 ? 1 : 96, note === 59 ? 0 : -192); bendHung(9 * big * Math.sin(t * 5 * PI), 4 * big * Math.sin(t * 9.4 * PI));
  };
  act(null);

  const turned = (x, y = 0) => [x * Math.cos(TURN), y, -x * Math.sin(TURN)], part = (name, note, explode, node, more) => ({ name, note, node: real(YAW, node), explode: away(...explode), ...more });
  const parts = [
    part('Left plate', 'The left hand holds it still, or nearly still.', turned(.38), left.frames[0].o),
    part('Right plate', 'The right hand lets it fall on the other plate with a glancing stroke.', turned(-.38), right.frames[0].o),
    part('Straps', 'Soft leather through the hole of the bell. The hand holds the strap and not the metal.', turned(.6), left.frames[1].o, { n: 3 }),
    part('Straps', '', turned(-.6), right.frames[1].o, { n: 3, call: false }),
    part('Knots', 'The four tails of the strap are tied inside the bell.', turned(-.16), right.frames[2].o, { n: 4 }),
    part('Knots', '', turned(.16), left.frames[2].o, { n: 4, call: false }),
    part('Cradle', 'Four hooks in rubber. The heavy plates stand in them on their edges until they are needed.', [0, 0, 0], cradle, { n: 5 }),
    part('Bell', 'The dome in the middle. It is the stiffest place and has the highest tone.', [-.6, .1, 0], hold[0], { n: 6 }),
    part('Bow', 'The wide, gently curved part. The marks come from the hammer, the rings from the lathe.', [-.6, .1, 0], hold[1], { n: 7 }),
    part('Edge', 'The thinnest place. It bends the most and starts the roar.', [-.6, .1, 0], hold[2], { n: 8 }),
    part('Hanging strap', 'The cymbal hangs on it like a bell, so nothing holds the metal still.', [-.6, .32, 0], hanger, { n: 9 }),
    part('Stand', 'A curved arm goes around the edge and holds the hook above the middle.', [-.6, 0, 0], stand, { n: 10 }),
    part('Soft mallets', 'Yarn around a core. Two of them roll at the edge, one on each side.', [-.6, .3, .3], group(mallets), { n: 11, aim: mallets[0] }),
    part('Stick', 'Hard wood gives a quick, bright stroke.', [-.5, .36, -.3], stick, { n: 12 }),
  ];
  const play = {
    low: 49, high: 59, middle: 57, pads: [{ note: 49, name: 'Clash of the pair' }, { note: 57, name: 'Hanging, with a stick' }, { note: 59, name: 'Hanging, roll with mallets' }], act, rings: note => (note === 49 ? ['Left plate', 'Right plate'] : ['Bell', 'Bow', 'Edge']),
    say: n => ({
      49: `Two plates of ${Math.round(D / 10)} cm meet. The right one falls on the left one, and the lower edges touch first, so no air is locked between them.`,
      57: 'The shaft of the stick strikes the edge. The rim bends in waves, and the bell stays almost still.',
      59: 'Two mallets strike in turn, one on each side. Each small push adds to the swing, so the sound swells like a breaking wave.',
    })[n],
  };
  return Object.assign(k.assembly({ id: 'cymbals', name: meta.name, parts, dims: [1.14, 1.15, .63] }), { play });
};
