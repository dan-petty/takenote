// Great Highland bagpipe. Millimeters. Lengths and bores of the drones: typical values from the table of about 60 sets by Andrew Lenz (bagpipejourney.com).
// Chanter 359 long: a set in the Metropolitan Museum. Bag: a common size, 26 high and 71 cm along the back. Angles, outlines and the places of the finger
// holes are read from photos with the chanter as the ruler. The pipes lie in one plane that faces the viewer, as in a picture of the parts.
import * as T from 'three';
import { M, shade } from '../core/materials.js';
import { midi } from '../core/music.js';
import { bead as round, fingertips, hole, mm, steps, turned } from './build/flutes.js';
import { skin, smooth } from './build/shapes.js';
export const meta = {
  id: 'bagpipe', name: 'Bagpipe',
  caption: 'The Great Highland bagpipe. Three drones hold one note while the chanter plays nine. All four reeds sit inside, where no lip can touch them.',
  view: {},
};
const YAW = Math.PI / 4, LIFT = 291, face = ([u, v, z]) => [u * Math.cos(YAW) + z * Math.sin(YAW), v, z * Math.cos(YAW) - u * Math.sin(YAW)];
const WOOD = shade(M.grenadilla, .2), HEMP = shade(M.hair, -.2), HIDE = shade(M.leather, .16), IN = 55;
// Each pipe: the point [u, v] where it leaves the bag, its direction, and its turn around itself. Its stock begins 55 mm deeper.
const pipe = (edge, dir, roll = 0) => { const l = Math.hypot(...dir), d = dir.map(v => v / l), X = new T.Vector3(d[0], d[1], 0), side = new T.Vector3(-d[1], d[0], 0), Y = side.multiplyScalar(Math.cos(roll)).add(new T.Vector3(0, 0, Math.sin(roll))), m = new T.Matrix4().makeBasis(X, Y, X.clone().cross(Y)).setPosition(mm(edge[0] - d[0] * IN), mm(edge[1] - d[1] * IN), 0); return { d, m }; };
const PIPES = { chanter: pipe([-329, 126], [-36, -178], 2.1), blow: pipe([-212, 264], [-36, 142]), bass: pipe([-130, 250], [113, 359]), inner: pipe([-72, 236], [128, 184]), outer: pipe([-14, 228], [172, 146]) };
const TENOR = { stock: 140, bore: 4, body: 127, pin: 80, gap: 30, top: 206, chamber: 82, bush: 7.4 }, BASS = { stock: 178, bore: 4.4, body: 190, pin: 80, gap: 15, top: 295, chamber: 102, bush: 8, mid: 215 };
// The chanter: distances from its upper end. The hole of the thumb is at the back. A half open end lies in two side holes.
const HOLES = [['High A', 64, 3], ['High G', 86, 2.9], ['F', 112, 2.9], ['E', 139, 3.2], ['D', 170, 3.2], ['C', 194, 3.4], ['B', 227, 3.6], ['Low A', 267, 3.9]], VENT = 312, CHANTER = 359, SEAT = 93;
// Fingers from the thumb of the left hand to the little finger of the right one, 1: down. Chart: Andrew Lenz. The ratios to low A are the ones that Ewan Macpherson gives (The Pitch and Scale of the Great Highland Bagpipe).
const NOTES = [['G#4', 'Low G', '11111111', 7 / 8, 'All eight holes are closed.'], ['A#4', 'Low A', '11111110', 1, 'Only the little finger of the right hand is up.'], ['C5', 'B', '11111100', 9 / 8, 'The last two fingers of the right hand are up.'], ['D5', 'C', '11111001', 5 / 4, 'The middle and the ring finger of the right hand are up.'], ['D#5', 'D', '11110001', 4 / 3, 'Three fingers of the right hand are up.'], ['F5', 'E', '11101110', 3 / 2, 'The ring finger of the left hand is up, and the right little finger too.'], ['G5', 'F', '11001110', 5 / 3, 'Two fingers of the left hand are up, and the right little finger too.'], ['G#5', 'High G', '10001110', 7 / 4, 'Three fingers of the left hand are up, but the thumb stays down.'], ['A#5', 'High A', '00011110', 2, 'The thumb and two fingers of the left hand are up.']]
  .map(([n, name, shut, ratio, hand]) => ({ note: midi(n), name, shut: [...shut].map(Number), ratio, hand, end: shut.includes('0') ? HOLES[shut.indexOf('0')][1] : VENT }));

/** The skin of the bag. Pairs of points on the back and on the belly from the neck to the tail, then half the thickness. */
const BAG = [[-348, 127, -303, 118, 21], [-350, 172, -297, 153, 25], [-330, 224, -279, 180, 32], [-293, 255, -245, 183, 44], [-246, 268, -205, 158, 56], [-190, 266, -178, 112, 68], [-130, 252, -148, 66, 77], [-66, 238, -98, 32, 83], [12, 229, -28, 12, 85], [90, 224, 52, 8, 80], [158, 224, 128, 28, 63], [204, 222, 188, 80, 38], [220, 206, 214, 140, 12]];

export default k => {
  const { group, at, mesh } = k, turn = (outer, bore, hint, seg = 20) => turned(k, outer, bore, hint, { seg }), ivory = (outer, bore) => turn(outer, bore, M.ivory, 30), bead = (x, w, r, h) => round(x, w, r, h, 4);
  /** Hemp thread around a tenon or a pin. */
  const thread = (x0, x1, r, hint = HEMP, pitch = 3.4) => turn(steps(x0, x1, Math.round((x1 - x0) / pitch) * 2).map((x, i) => [x, r + (i % 2 ? pitch / 6 : 0)]), r - .6, hint);
  const on = (p, x, ...nodes) => { const g = group(...nodes), out = group(g); g.position.x = mm(x); p.m.decompose(out.position, out.quaternion, out.scale); return out; };
  const place = (p, q) => { const v = new T.Vector3(...q.map(mm)).applyMatrix4(p.m); return face([v.x, v.y + mm(LIFT), v.z]); };

  // Turned details. comb: fine ridges, as pipe makers cut them for decoration.
  const comb = (x, n, r) => Array.from({ length: n }, (_, i) => [[x + i * 2.4, r], [x + i * 2.4 + 1.2, r + .9]]).flat().concat([[x + n * 2.4, r]]), ferrule = (x, r, l = 18, bore = r - 5) => turn([[x, r], [x + 1.4, r + .9], [x + 2.8, r + .2], [x + l - 2.8, r + .2], [x + l - 1.4, r + .9], [x + l, r]], bore, M.nickel);
  const mount = (x, r = 20) => ivory([[x, r * .62], [x + 1.4, r * .7], [x + 3, r * .9], [x + 5, r * .99], [x + 7, r], [x + 9, r * .94], [x + 10.4, r * .78], [x + 12, r * .7]], r * .3);
  /** The outline of a joint between x0 and x1 with radius r. */
  const shaft = (x0, x1, r) => [[x0, r * .9], ...bead(x0 + .5, 5, r * .92, 1.7), ...comb(x0 + 8, 4, r * .88), [x0 + 21, r * .86], [x0 + 26, r * .9], [(x0 + x1) / 2, r], [x1 - 26, r * .9], [x1 - 21, r * .86], ...comb(x1 - 18, 4, r * .88), ...bead(x1 - 6, 5, r * .92, 1.7), [x1, r * .9]];
  const stock = (L, r = 15.4) => group(turn([[0, r - 1.2], [1.5, r], [IN - 8, r], [IN - 7, r - 1.3], [IN + 5, r - 1.3], [IN + 6, r], ...comb(L - 32, 4, r - .3), [L - 21, r - .4], [L - 18, r - .4]], 10.2, WOOD), ferrule(L - 18, r - .3, 18, 10.2));
  /** The lower end of a joint, wound with hemp so that it sits tight in the stock. */
  const tenon = (bore, r = 9.4) => [turn([[0, r - .5], [22.5, r - .5]], bore, WOOD), thread(3, 20, r, HEMP)];
  const pin = (x, l, bore) => [turn([[x, 8.3], [x + l - 1, 8.3], [x + l, 7.6]], bore, WOOD), thread(x + l - 24, x + l - 6, 8.4, HEMP)];
  const lower = q => group(tenon(q.bore), turn(shaft(22, 10 + q.body, 13.6), q.bore, WOOD), mount(10 + q.body), pin(22 + q.body, q.pin, q.bore));
  const top = q => { const L = q.top, c = q.chamber; return group(ferrule(0, 15.3, 18, 9), turn([[18, 14.6], ...comb(20, 4, 14.4), [31, 14.4], [c - 14, 15], ...comb(c - 13, 4, 14.2), ...bead(c - 3, 5, 13, 1.5), [c + 4, 12.2], [c + 12, 11.6], [L - 56, 12.6], ...comb(L - 55, 4, 12), ...bead(L - 45, 5, 12, 2), [L - 39, 12.8], [L - 33, 15], [L - 26, 19.4], [L - 20, 22.4], [L - 13, 23.8], [L - 7, 23.6]], [[18, 9], [c, 9], [c + .5, 7], [L - 25, 7], [L - 24.5, 12.7], [L - 7, 12.7]], WOOD), ivory([[L - 7, 23.4], ...bead(L - 6.8, 5.6, 22.6, 1.4), [L - 1, 21.4], [L, 19.5]], q.bush)); };
  const middle = q => group(ferrule(0, 15.3, 18, 9), turn([[18, 14.6], ...comb(20, 4, 14.4), [31, 14.4], [92, 15], ...comb(93, 4, 14.2), ...bead(103, 5, 13, 1.5), [112, 12], [q.mid - 40, 12.8], ...comb(q.mid - 36, 5, 12), ...bead(q.mid - 20, 6, 12.4, 1.8), [q.mid - 12, 12.6]], [[18, 9], [102, 9], [102.5, 5.5], [q.mid - 12, 5.5]], WOOD), mount(q.mid - 12), pin(q.mid, q.pin, 5.5));

  /** A cane reed of a drone. Its tongue is cut from the wall and tied at one end. It points down into the stock. */
  function droneReed(L) {
    const body = turn([[-L, 0], [-L + .1, 3.4], [-L + 1.5, 4.3], [2, 4.3], [3, 3.6], [9, 3.4]], 0, M.cane, 24), tongue = mesh(new T.BoxGeometry(mm(L * .6), mm(1.1), mm(5)).translate(mm(-L * .3), 0, 0), shade(M.cane, -.16)), bed = mesh(new T.BoxGeometry(mm(L * .6 + 1), mm(.5), mm(5.8)).translate(mm(-L * .3), 0, 0), M.hollow);
    at(tongue, mm(-L * .25), mm(4.5), 0); at(bed, mm(-L * .25), mm(3.95), 0); return { tongue, node: group(body, bed, tongue, thread(-L * .3, -L * .3 + 7, 4.7, HEMP, 1.8), thread(0, 8, 4, HEMP, 2)) };
  }
  // The reed of the chanter: two blades of cane on a small tube of metal, with a lens between their lips. x points into the chanter.
  const mouthOf = x => .6 * Math.max(0, (-24 - x) / 19), width = x => 3.6 + 2.8 * Math.min(1, Math.max(0, (-24 - x) / 19)), thick = x => .35 + 2.6 * (1 - Math.min(1, Math.max(0, (-22 - x) / 21))) ** .8;
  const blade = s => { const m = skin(steps(-43, -20, 10).map(x => [...steps(-1, 1, 12).map(q => [x + 20, s * (.1 + (thick(x) + mouthOf(x)) * Math.sqrt(Math.max(0, 1 - q * q))), q * width(x)]), ...steps(1, -1, 8).slice(1, -1).map(q => [x + 20, s * (.05 + mouthOf(x) * Math.sqrt(1 - q * q)), q * width(x)])].map(p => p.map(mm))), M.cane, { around: true, ends: true, flip: s < 0 }); return at(m, mm(-20), 0, 0); };
  const blades = [blade(1), blade(-1)], chanterReed = group(blades, thread(-25, -7, 3.6, shade(M.black, .12), 1.8), turn([[-9, 2.6], [5, 2.1]], 1.5, M.brass, 20), thread(-6, 3, 2.9, HEMP, 1.8));

  // The chanter: a cone inside, and an outline that follows it.
  const outer = [[22.5, 11.5], ...bead(22.8, 5, 12.4, 1.6), [29, 13.8], [36, 14.4], [43, 12.6], [52, 10.2], [62, 9.3], [86, 8.9], [112, 9.1], [139, 9.6], [170, 10.2], [194, 10.7], [227, 11.4], [267, 12.4], [VENT, 13.5], [338, 14.2], [346, 15.4]], wall = x => { const i = Math.max(1, outer.findIndex(([a]) => a >= x)), [a, p] = outer[i - 1], [b, q] = outer[i]; return p + (q - p) * (x - a) / (b - a); };
  const tips = fingertips(k, HOLES.map(([, x], i) => ({ x, a: i ? 0 : Math.PI, R: wall(x), size: 7.6 })));
  const chanter = group(turn([[0, 8.9], [22.5, 8.9]], 2.2, WOOD), thread(3, 20, 9.4, HEMP), turn(outer, [[22.5, 2.4], [346, 10.4]], WOOD, 26), ivory([[346, 15.8], [348, 19], [350.5, 22], [354, 22.8], [357, 21.6], [CHANTER, 18.5]], 10.6), HOLES.map(([, x, r], i) => hole(x, i ? 0 : Math.PI, r, wall)), [1, -1].map(s => hole(VENT, s * Math.PI / 2, 4.6, wall)), tips.node);

  // Blowpipe, mouthpiece and the flap that lets the breath in, but not out.
  const blowpipe = group(tenon(5.5), turn([[22, 12.2], ...bead(22.5, 5, 12.4, 1.7), ...comb(29, 5, 12), [44, 11.6], [100, 11], [150, 10.4], ...comb(152, 5, 10.6), ...bead(165, 5, 11, 1.4), [171, 11.4]], 5.5, WOOD), mount(170, 16.5));
  const mouth = turn([[182, 9.4], ...bead(182.4, 5, 9.2, 1.2), [190, 8.6], [205, 7.4], [232, 6], [246, 5.4], [252, 5.6], [257, 6.6], [260, 6.4], [261, 5]], 3, M.ivory);
  const flap = k.at(mesh(new T.CylinderGeometry(mm(7.6), mm(7.6), mm(1.3), 28).rotateZ(Math.PI / 2).translate(0, mm(-7), 0), shade(M.leather, .1)), mm(-1.4), mm(7), 0), valve = group(flap, turn([[-.6, 9], [5.5, 9]], 5.6, M.nickel), at(mesh(new T.BoxGeometry(mm(8), mm(1.2), mm(7))), mm(2.6), mm(9.3), 0)); valve.children[2].userData = { ...shade(M.leather, .1) };

  // The bag, its seam along the belly, and the cuffs where the stocks are tied in.
  const line = i => smooth(BAG.map(r => [r[i], r[i + 1], r[4]]), 46), back = line(0), belly = line(2), sheet = skin(back.map((p, i) => { const q = belly[i], c = [(p.x + q.x) / 2, (p.y + q.y) / 2], h = [(p.x - q.x) / 2, (p.y - q.y) / 2], w = (p.z + q.z) / 2; return Array.from({ length: 36 }, (_, j) => { const a = j / 36 * 2 * Math.PI, e = v => Math.sign(v) * Math.abs(v) ** .92; return [c[0] + h[0] * e(Math.cos(a)), c[1] + h[1] * e(Math.cos(a)), w * e(Math.sin(a))].map(mm); }); }), HIDE, { around: true, ends: true });
  const flat = p => [mm(p.x), mm(p.y), 0], seam = k.tube([...belly.slice(6), ...back.slice(-2).reverse()].map(flat), mm(3), shade(HIDE, -.2), 90, 6);
  const cuff = (p, r) => on(p, 0, turn([[IN - 15, r + 5], [IN - 3, r + 1.6], [IN + 1, r + .8], [IN + 11, r + .8], [IN + 12, r]], r - 1.5, HIDE), thread(IN, IN + 7, r + 1.4, HEMP));
  const swell = group(sheet, seam), bag = group(swell, ['blow', 'bass', 'inner', 'outer'].map(n => cuff(PIPES[n], n === 'blow' ? 14.4 : 15.4)), on(PIPES.chanter, 0, turn([[IN - 5, 21.6], [IN + 1, 20.4], [IN + 5, 18], [IN + 14, 17.6], [IN + 15, 15.8]], 14, HIDE), thread(IN + 5, IN + 12, 18.3)));

  // The cord: from drone to drone, with a tassel at each end. Two strands turn around each other.
  const spot = (p, x, z = 0) => { const v = new T.Vector3(mm(x), 0, 0).applyMatrix4(p.m); return [v.x * 1000, v.y * 1000, z]; }, sagging = (a, b, sag) => steps(0, 1, 12).map(t => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t - (i === 1 ? sag * 4 * t * (1 - t) : 0)));
  const ties = [spot(PIPES.bass, 852, 17), spot(PIPES.inner, 455, 17), spot(PIPES.outer, 455, 17)], end = (p, long, lean) => [p, [p[0] + lean * .5, p[1] - long * .3, 24], [p[0] + lean * .9, p[1] - long * .7, 24], [p[0] + lean, p[1] - long, 24]], tails = [end(ties[0], 170, 34), end(ties[2], 190, 26)];
  const path = smooth([...tails[0].slice(1).reverse(), ...sagging(ties[0], ties[1], 70), ...sagging(ties[1], ties[2], 50).slice(1), ...tails[1].slice(1)], 230), strand = s => k.tube(path.map((p, i) => { const a = i * .9 + s * Math.PI; return [mm(p.x + 1.7 * Math.cos(a)), mm(p.y + 1.7 * Math.cos(a) * .5), mm(p.z + 1.9 * Math.sin(a))]; }), mm(2), M.felt, 230, 4);
  const tassel = ([u, v, z]) => { const skirt = skin([[0, 9], [-10, 12], [-60, 15.5], [-84, 17]].map(([y, r]) => Array.from({ length: 40 }, (_, i) => { const a = i / 40 * 2 * Math.PI, q = r * (i % 2 ? .86 : 1); return [q * Math.cos(a), y, q * Math.sin(a)].map(mm); })), M.felt, { around: true, ends: true, flip: true }), knot = k.ball(mm(12), M.felt, 16); at(knot, 0, mm(6), 0); const neck = k.ring(mm(9.4), mm(2.2), shade(M.felt, .2), 14); return at(group(skirt, knot, neck), mm(u), mm(v - 12), mm(z)); };
  const loops = [[PIPES.bass, 852], [PIPES.inner, 455], [PIPES.outer, 455]].map(([p, x]) => on(p, x, turn([...bead(-4, 4, 13.4, 3.4), ...bead(0, 4, 13.4, 3.4)], 12.4, M.felt))), cord = group(strand(0), strand(1), loops, tails.map(t => tassel(t.at(-1))));

  const part = (name, note, node, explode, more) => ({ name, note, node: k.turn(at(group(node), 0, mm(LIFT), 0), 0, YAW, 0), explode: face(explode.map(mm)), ...more }), along = (p, by) => [p.d[0] * by, p.d[1] * by, 0];
  const { chanter: C, blow: B, bass: D, inner: I, outer: O } = PIPES, bassX = BASS.stock + BASS.body + BASS.gap, tenorX = TENOR.stock + TENOR.body + TENOR.gap, dr = [[D, BASS, 92], [I, TENOR, 66], [O, TENOR, 66]].map(([p, q, l]) => ({ p, q, x: q.stock - 22, reed: droneReed(l) }));
  const trio = (name, note, make, by) => dr.map(({ p, ...r }, i) => part(i ? `${name} ${i + 1}` : name, i ? '' : note, on(p, ...make(r)), along(p, by), i ? { call: false, of: name } : {}));
  const parts = [
    part('Bag', 'Stores air, so that the sound never stops for a breath.', bag, [0, 0, 0]),
    part('Blowpipe stock', 'A tube tied into the bag. It holds the blowpipe.', on(B, 0, stock(100, 14.4)), along(B, 55)),
    part('Valve', 'A flap that lets breath in, but not out.', on(B, 78, valve), along(B, 110)),
    part('Blowpipe', 'The player fills the bag through it.', on(B, 78, blowpipe), along(B, 145)),
    part('Mouthpiece', 'The only place that the lips touch.', on(B, 78, mouth), along(B, 185)),
    part('Chanter stock', 'Holds the melody pipe and hides its reed.', on(C, 0, stock(115)), along(C, 75)),
    part('Chanter reed', 'Two blades of cane that beat against each other.', on(C, SEAT, chanterReed), along(C, 168)),
    part('Chanter', 'The melody pipe, with eight holes for nine notes.', on(C, SEAT, chanter), along(C, 215)),
    ...trio('Drone stocks', 'Three tubes that hold the drones in the bag.', ({ q }) => [0, stock(q.stock)], 80),
    ...trio('Drone reeds', 'Each has one tongue that beats on a tube of cane.', ({ x, reed }) => [x, reed.node], 200),
    ...trio('Lower joints', 'Each ends in a long pin. The next joint slides on it.', ({ q, x }) => [x, lower(q)], 240),
    part('Bass middle joint', 'Only the bass has it. It makes the pipe twice as long.', on(D, bassX, middle(BASS)), along(D, 305)),
    part('Bass top', 'Slides on its pin to tune the low drone.', on(D, bassX + BASS.mid + BASS.gap, top(BASS)), along(D, 372)),
    part('Tenor tops', 'Slide on their pins to tune the two short drones.', on(I, tenorX, top(TENOR)), along(I, 305)),
    part('Tenor tops 2', '', on(O, tenorX, top(TENOR)), along(O, 305), { call: false, of: 'Tenor tops' }),
    part('Drone cord', 'Keeps the drones at the right distance.', cord, [330, 300, 0]),
  ];
  let n = 0; parts.forEach(p => { p.n = p.of ? parts.find(q => q.name === p.of).n : ++n; });

  const BEAT = 1.6 * 2 * Math.PI, press = NOTES.map(q => q.shut), LOW_A = 475; // Hz, the middle of the usual range today, 470 to 480
  const play = {
    low: NOTES[0].note, high: NOTES.at(-1).note, middle: NOTES[1].note, pads: NOTES.map(({ note, name }) => ({ note, name })),
    act(note, t = 0) {
      const i = NOTES.findIndex(q => q.note === note), live = i > -1, breath = live ? Math.sin(t * 2 * Math.PI / 3.4) : 0; tips.press(live ? press[i] : null, t);
      swell.scale.z = live ? 1 - .05 * (1 - Math.cos(t * 2 * Math.PI / 3.4)) : 1; flap.rotation.z = breath < 0 ? .9 * breath : 0;
      for (const [j, b] of blades.entries()) b.rotation.z = live ? (j ? -1 : 1) * .014 * (1 - Math.cos(t * BEAT)) : 0;
      for (const [j, { reed }] of dr.entries()) reed.tongue.rotation.z = live ? -.05 * (1 + Math.cos(t * BEAT / (j ? 1 : 2) + j)) : 0;
    },
    wave(note) { const { end } = NOTES.find(q => q.note === note), q = { kind: 'closed', k: 1, dir: face([Math.cos(.2), -Math.sin(.2), 0]), size: mm(30) }; return [{ ...q, on: 'Chanter reed', pts: [place(C, [SEAT - 20, 0, 0]), place(C, [SEAT, 0, 0])] }, { ...q, on: 'Chanter', pts: [place(C, [SEAT, 0, 0]), place(C, [SEAT + end, 0, 0])] }]; },
    say(note) { const { hand, ratio, name } = NOTES.find(q => q.note === note); return `${hand} Pipers call it ${name.replace(/^[HL]/, c => c.toLowerCase())}, and you hear about ${Math.round(LOW_A * ratio)} Hz. The drones hold ${Math.round(LOW_A / 2)} and ${Math.round(LOW_A / 4)} Hz.`; },
  };
  return Object.assign(k.assembly({ id: 'bagpipe', name: meta.name, parts, dims: [mm(760), mm(1330), mm(500)] }), { play });
};
