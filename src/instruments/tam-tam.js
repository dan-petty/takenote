// Tam-tam: a bronze disc of 40 inches, the size of the recorded one, in a round stand for this size, and its heavy beater. Measures in millimeters.
// The front face looks along +z to the listeners. The player stands in front of it at the right side, +x.
import { M, shade } from '../core/materials.js';
import { at, bar, box, cyl, extrude, group, revolve, weld } from '../core/kit.js';
import { CAST, PI, aim, flexer, hammer, line, mix, nod, real, rebound, turned, unit, wingbolt } from './build/kit-and-metal.js';
import { pipe, skin, smooth } from './build/shapes.js';

export const meta = {
  id: 'tam-tam', name: 'Tam-tam',
  caption: 'A large bronze disc without a clear note. Press a field and watch: first slow waves, then many small ones. The bending is greatly enlarged.',
  view: {},
};
// The face turns a little toward the usual view, so that the bronze shines and does not lie in its own dark side.
const YAW = .36, STEEL = shade(M.iron, -.06), OXIDE = shade(M.iron, -.04), SHINE = M.brass, away = (x, y, z) => [x * Math.cos(YAW) + z * Math.sin(YAW), y, z * Math.cos(YAW) - x * Math.sin(YAW)];
const R = 508, SEG = 96, DEEP = 40, MID = 1200, RING = 600, TUBE = 17, CENTER = MID - 10, FRONT = 38; // DEEP: the turned rim, MID: the middle of the frame, FRONT: the face stands before the frame, so that the rim hangs under the tube
/** A tube with bends: the way through the points, where each corner is cut off at the distance cut and made round. */
const bent = (pts, cut) => pts.flatMap((p, i) => { if (!i || i === pts.length - 1) return [p]; const [a, b] = [pts[i - 1], pts[i + 1]].map(q => { const l = Math.hypot(...q.map((v, j) => v - p[j])); return p.map((v, j) => mix(v, q[j], cut / l)); }); return line(10, t => p.map((v, j) => mix(mix(a[j], v, t), mix(v, b[j], t), t))); });

export default k => {
  // ---- The disc. It is built lying down with its face up, like a cymbal, and then set upright.
  const y = r => -12 * (r / R) ** 2.2, face = (list, hint) => turned(list.map(r => [r, y(r)]), hint, true, SEG), back = (list, hint) => turned(list.map(r => [r, y(r) - 2]), shade(hint, -.05), false, SEG), disc = { y, R };
  const SPOT = 138, SCRAPED = 356, BEND = 494, BANDS = [SPOT, 156, 170, 196, 212, 236, 260, 272, 298, 314, 338, SCRAPED];
  const dark = [face([.05, 34, 70, 104, SPOT], OXIDE), face([SCRAPED, 402, 448, BEND], OXIDE)]; hammer(dark, disc, [[.06, 4], [.13, 8], [.205, 13], [.745, 38], [.81, 42], [.875, 45], [.935, 48]], 13, .8);
  const spot = group(dark[0], back([.05, 70, SPOT], OXIDE));
  const scraped = group(BANDS.slice(1).map((r, i) => face([BANDS[i], r], { ...shade(SHINE, [0, -.04, .03][i % 3]), plain: true })), back([SPOT, 210, 282, SCRAPED], SHINE));
  const outer = group(dark[1], back([SCRAPED, 425, BEND], OXIDE));
  const E = y(BEND), rim = turned([[BEND, E], [501, E - 2], [506, E - 7], [R, E - 14], [R, E - 27], [505, E - DEEP], [502.8, E - DEEP], [505.6, E - 27], [505.6, E - 15], [503, E - 9], [499, E - 5], [BEND, E - 2]], shade(OXIDE, -.04), true, SEG);
  // The inside moves most and the rim nearly stands still: first the whole middle, then two waves around, then eleven small ones.
  const zones = [spot, scraped, outer, rim].map(o => group(o)), bend = flexer(zones, R, [[0, 0, 0, .94], [2, 1, 0, .94], [11, 1.2, 2, .94]]);

  // ---- What it hangs on. SIDE: how far the two holes are from the middle, NAIL: the lowest point of the hooks, around which everything swings.
  const SIDE = 190, UNDER = MID + Math.sqrt(RING ** 2 - SIDE ** 2) - TUBE, NAIL = UNDER - 33, HOLE = CENTER + Math.sqrt(R ** 2 - SIDE ** 2), sides = f => group([-1, 1].map(s => f(s * SIDE)));
  const cords = sides(x => { const c = x / RING, P = (dy, z, dx = 0) => [x + dx, dy, z], loop = pipe(smooth([P(HOLE - 12, -1, -c * 6), P(HOLE + 4, -3), P(HOLE + 24, -6), P(NAIL - 9, -7), P(NAIL + 6.4, 0), P(NAIL - 9, 7), P(HOLE + 24, 6), P(HOLE + 4, 3), P(HOLE - 12, 1, -c * 6)], 48), 2.8, {}, { sides: 8 }); return weld(group(loop, pipe(smooth([P(HOLE - 12, -9), P(HOLE - 20, 0, 5), P(HOLE - 13, 9), P(HOLE - 24, 3, -5), P(HOLE - 40, 7, -3)], 24), 4.2, {}, { sides: 8 }), pipe(smooth([P(HOLE - 16, 6, 3), P(HOLE - 30, -4, 6), P(HOLE - 46, -8, 4)], 12), 2.8, {}, { sides: 8 })), shade(M.skin, -.12)); });
  // A rod that is rolled up like the tail of a pig, so that a cord cannot jump out.
  const hooks = sides(x => pipe([[x + 3, UNDER + 5, 0], ...line(40, t => { const a = PI / 2 + t * 1.08 * 2 * PI, r = mix(15, 6.5, t); return [x + Math.cos(a) * r, NAIL + 10.8 + Math.sin(a) * r, 0]; })], 3.4, STEEL, { sides: 10 }));

  // ---- The stand: a ring of tube with two sockets, a bent double leg in each of them, and four wheels.
  const LEGS = .54, on = (s, r, z = 0) => [s * Math.sin(LEGS) * r, MID - Math.cos(LEGS) * r, z], FOOT = [Math.tan(LEGS) * (MID - 150), 480];
  const ring = group(at(k.ring(RING, TUBE, STEEL, 120).rotateX(PI / 2), 0, MID, 0), [-1, 1].map(s => { const out = [s * Math.cos(LEGS), Math.sin(LEGS), 0]; return group(bar(on(s, RING), on(s, RING + 94), 15.5, STEEL, 20), wingbolt(on(s, RING + 70).map((v, i) => v + 15 * out[i]), out, 1)); }));
  const hook = pipe(smooth([[RING + 14, MID - 6, 0], [RING + 34, MID - 20, 0], [RING + 50, MID - 27, 0], [RING + 64, MID - 19, 0], [RING + 68, MID - 4, 0]], 24), 4, STEEL, { sides: 10 });
  const legs = group([-1, 1].map(s => { const down = z => [[s * FOOT[0], 150, z * FOOT[1]], [s * FOOT[0], 84, z * FOOT[1]]]; return group(pipe(bent([...down(1).reverse(), on(s, RING + 82), ...down(-1)], 60), 16.5, STEEL, { sides: 16 }), bar(on(s, RING + 50), on(s, RING + 112), 12, STEEL, 16)); }));
  const caster = (x, z, a, brake) => at(group(
    weld(group(at(cyl(17, 17, 20, {}, 20), 0, 72, 0), at(cyl(24, 24, 5, {}, 24), 0, 67, 0), [-1, 1].map(s => at(extrude([[33, 22], [12, 22], [-15, 68], [17, 68]], 3, {}).rotateY(PI / 2), s * 15, 0, 0)), bar([-19, 31, -22], [19, 31, -22], 4.5, {}, 10), brake ? at(box(22, 4, 36, {}), 0, 62, -38).rotateX(-.35) : []), CAST),
    at(revolve([[0, -11], [22, -11], [28, -10], [31, -7], [31, 7], [28, 10], [22, 11], [0, 11]], { crease: .3 }, M.rubber, 28).rotateZ(PI / 2), 0, 31, -22)), x, 0, z).rotateY(a);
  const wheels = group(caster(-FOOT[0], FOOT[1], .5, true), caster(FOOT[0], FOOT[1], 2.4, true), caster(-FOOT[0], -FOOT[1], -.4), caster(FOOT[0], -FOOT[1], .9));

  // ---- The beater. Its head has the middle at the origin, and the handle goes along +z, as aim() wants it. The head is nearly as long as it is wide, with round shoulders.
  const HEAD = [[3, -40], [9, -45], [20, -50], [35, -50], [48, -43], [57, -28], [60, -8], [60, 8], [57, 28], [48, 43], [35, 51], [21, 52], [11, 49]], END = 378, lay = o => { o.geometry.rotateX(PI / 2); return o; };
  // Short curls of fleece: each point stands a little higher or lower. The cover is pulled together at the tip, and there it has folds.
  const curl = (i, j) => { const h = Math.sin(i * 12.99 + j * 78.23) * 43758.5; return h - Math.floor(h) - .5; };
  const cover = skin(smooth(HEAD.map(([r, s]) => [r, s, 0]), 26).map((p, i) => line(47, t => { const a = t * 47 / 48 * 2 * PI, fold = p.y < -44 && i < 9 ? 1.6 * Math.cos(9 * a) : 0, d = 1.5 * curl(i, Math.round(t * 47)) * Math.min(1, p.x / 30), l = Math.hypot(p.x, p.y); return [Math.sin(a) * p.x * (1 + d / l), Math.cos(a) * p.x * (1 + d / l), p.y * (1 + d / l) + fold]; })), shade(M.hair, -.05), { around: true });
  const core = lay(revolve([[11, -34], [38, -34], [42, -30], [42, 30], [38, 34], [11, 34], [11, -34]], { crease: .3 }, shade(M.maple, -.16), 36));
  const handle = group(lay(revolve([[0, -33], [10.5, -33], [10.5, END - 20], [0, END - 20]], { crease: .3 }, M.plastic, 20)), lay(revolve([[0, END - 24], [13, END - 24], [13, END - 3], [10, END], [0, END]], { crease: .3 }, M.rubber, 20)), pipe(smooth([[0, 5, END - 6], [0, 9, END + 14], [0, 11, END + 38], [0, 0, END + 57], [0, -11, END + 38], [0, -9, END + 14], [0, -5, END - 6]], 30), 2, M.rubber, { sides: 7 }));
  const beater = [cover, core, handle].map(o => group(o));
  // The best place is about a hand from the middle. OFF: from the face to the middle of the head, because the head lies on the face with its side.
  const u = unit([.8, -.42, .3]), N = [0, 0, 1], AT = [78, -62], OFF = Math.max(...HEAD.map(([r, s]) => r * Math.sqrt(1 - u[2] ** 2) - s * u[2])), HIT = [AT[0], CENTER + AT[1], FRONT + y(Math.hypot(...AT)) + OFF], REST = [RING + 50, MID - 21 - END - 57, 0];

  const swing = [...zones.map(o => { o.rotation.x = PI / 2; o.position.set(0, CENTER - NAIL, FRONT); return group(o); }), group(at(group(cords), 0, -NAIL, 0))]; for (const o of swing) o.position.y = NAIL;
  const act = (note, t = 0) => {
    const big = note === 49 ? 1 : note === 57 ? .5 : 0, wave = (rate, late, rest) => big * (late ? 1 - Math.exp(-t / late) : 1) * Math.exp(-t / rest) * Math.sin(2 * PI * rate * t);
    for (const o of swing) o.rotation.x = big ? nod(t, .05 * big, .65, 4) : 0;
    // The slow wide wave is there at once, first away from the beater. The small quick ones grow out of it, and they stay longer.
    bend(-34 * wave(1.3, 0, 1.8), 62 * wave(2.2, .4, 3), 50 * wave(3.6, 1, 4.5));
    const up = rebound(t); for (const o of beater) big ? aim(o, HIT, u, N, .3 * up, 150 * up * (.4 + .6 * big)) : aim(o, REST, [0, 1, 0], N);
  };
  act(null);

  const part = (name, note, explode, node, more) => ({ name, note, node: real(YAW, node), explode: away(...explode), ...more });
  const parts = [
    part('Center', 'The dark skin of oxide stays on here. The best place for a stroke is near the middle, but not on it.', [0, 0, .78], swing[0]),
    part('Bright ring', 'Scraped and polished until the bronze shines, with fine round grooves.', [0, 0, .56], swing[1]),
    part('Dark ring', 'The oxide stays on here too. Many blows of the hammer have shaped it.', [0, 0, .34], swing[2]),
    part('Turned rim', 'The edge is bent back, about 4 cm deep. It moves the least, so the holes are here.', [0, 0, .12], swing[3]),
    part('Cords', 'Strong cord through two holes, with a knot behind each one.', [0, .16, .1], swing[4]),
    part('Hooks', 'Two rolled steel hooks under the top of the ring.', [0, .3, -.24], hooks),
    part('Frame', 'A ring of steel tube, wider than the disc, with a socket for each leg.', [0, 0, -.3], group(ring, hook)),
    part('Legs', 'Two bent tubes. Each one makes a foot in front and a foot behind.', [0, -.2, -.3], legs),
    part('Wheels', 'Four small wheels. Two of them have a brake.', [0, -.32, -.3], wheels),
    part('Beater head', 'A soft cover of felt and fleece, about 12 cm wide.', [.5, -.16, .1], beater[0]),
    part('Core', 'The firm block inside the head.', [.5, 0, .1], beater[1]),
    part('Handle', 'Short and strong, with a loop to hang it up.', [.5, .14, .1], beater[2]),
  ];
  const play = {
    low: 49, high: 57, middle: 49, pads: [{ note: 49, name: 'Loud stroke' }, { note: 57, name: 'Soft stroke' }], act, rings: () => ['Center', 'Bright ring', 'Dark ring', 'Turned rim'],
    say: n => ({
      49: 'The heavy beater pushes slow, wide waves into the disc. They break into many small, quick ones, so the sound still grows after the stroke.',
      57: 'A soft stroke wakes mostly the slow waves. The small ones stay weak, so the sound is dark and has little hiss.',
    })[n],
  };
  return Object.assign(k.assembly({ id: 'tam-tam', name: meta.name, parts, dims: [1.56, 1.82, 1.39] }), { play });
};
