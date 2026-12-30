// B-flat trumpet with three piston valves. Measures in millimeters, read from side views of two professional models with the bell of 123 mm as the scale.
// The drawn tube is 133 cm long without the loops; Robb Stewart measured 137.5 cm on a Bach 37, and the Philharmonia names 131 cm. Because of its bell it sounds like a plain tube of 148 cm.
// Added tube of each valve: HyperPhysics (Georgia State University), for these 148 cm.
import { M, shade } from '../core/materials.js';
import { midi } from '../core/music.js';
import { smooth } from './build/shapes.js';
import { HIGH, LOW, STEEL, STROKE, bent, duct, fittings, flare, lengthOf, mm, pierced, port, portLine, sleeve, squeeze, turned } from './build/trumpets.js';

export const meta = {
  id: 'trumpet', name: 'Trumpet',
  caption: 'Follow the air from the mouthpiece to the bell. Each valve that goes down sends it through one more loop.',
  view: {},
};
// x: toward the bell, with the second valve at 0. Heights are above the tubes between the valves. z: to the right hand of the player.
const UP = 36, R = 8.5, BORE = 5.6, WALL = 9.8, PIPE = 66, HORN = 70, FRONT = 17.5, REAR = -18.5, RIM = 302.7, TIP = -233.3, MIDDLE = (HIGH + LOW) / 2, ROD = LOW - 11.5;
const TUBE = 1480, VALVE = [{ x: -23.4, loop: 90, add: 179, steps: 2 }, { x: 0, loop: 90, add: 86, steps: 1 }, { x: 23.4, loop: 0, add: 278, steps: 3 }];
// The tone of each written fingering, from E3 up: tonalics.com and the fingering chart of Yamaha, which agree on each note. For each harmonic the valves from low to high.
const FINGERS = [[2, '123 13 23 12 1 2 0'], [3, '123 13 23 12 1 2 0'], [4, '23 12 1 2 0'], [5, '12 1 2 0'], [6, '1 2 0'], [8, '23 12 1 2 0']].flatMap(([k, v]) => v.split(' ').map(f => ({ k, down: [1, 2, 3].map(i => f.includes(i)) }))), LOWEST = midi('E3');
/** Loops together are too short, because each one fits the open tube only. With valves 1 and 3 the player moves the third slide out by half of what is missing: calculated from the lengths. */
const PUSH = ({ down }) => { const on = VALVE.filter((v, i) => down[i]), sum = key => on.reduce((a, v) => a + v[key], 0); return down[0] && down[2] ? (TUBE * 2 ** (sum('steps') / 12) - TUBE - sum('add')) / 2 : 0; };

const P = (x, y, z) => [mm(x), mm(y + UP), mm(z)], flat = z => [mm(PIPE + UP), mm(z)], line = (ends, dy = 0) => portLine(mm(R), ...ends.map(([a, h]) => [a, mm(h)])).map(([x, y, z]) => [x, y + mm(UP + dy), z]);
// The ports of each piston: at rest, into the loop and back. The third piston takes the air from the side and has its loop in front: only if the air goes in below and comes back above do its two ports pass each other.
const IN = [0, 0, 90], ports = i => { const [into, back] = i < 2 ? [HIGH, LOW] : [LOW, HIGH], a = VALVE[i].loop; return { rest: [[IN[i], 0], [180, 0]], into: [[IN[i], STROKE], [a, into + STROKE]], back: [[a, back + STROKE], [180, STROKE]] }; };
const shift = (pts, x) => pts.map(p => [p[0] + mm(x), p[1], p[2]]);
/** The way through a loop: out of the hole of the casing, along the legs, and back. reach: where the bend is. */
const TILT = .47, side = (d, y) => P(-Math.sin(TILT) * d, y, 13 + Math.cos(TILT) * d);
const way = [
  reach => bent([P(-23.4, HIGH, R), P(-23.4, HIGH, 16.5), P(reach, HIGH, 16.5), P(reach, LOW, 16.5), P(-23.4, LOW, 16.5), P(-23.4, LOW, R)], mm(8), 8),
  reach => bent([P(0, HIGH, R), side(0, HIGH), side(reach, HIGH), side(reach, LOW), side(0, LOW), P(0, LOW, R)], mm(8), 8),
  reach => bent([P(23.4 + R, LOW, 0), P(reach, LOW, 0), P(reach, HIGH, 0), P(23.4 + R, HIGH, 0)], mm(8), 8),
];
// The legs are as long as the added tube demands, so the bends stand where they stand on the photos.
const own = i => { const p = ports(i); return lengthOf(line(p.into)) + lengthOf(line(p.back)) - lengthOf(line(p.rest)); };
const REACH = VALVE.map(({ add }, i) => { const from = [-90, 20, 140][i], sign = i ? 1 : -1; return from + sign * (mm(add) - own(i) - lengthOf(way[i](from))) * 500; });
const BELL = flare([[0, 61.5], [1, 59.2], [2.5, 55.4], [4, 51.8], [7, 46], [11.5, 39.9], [16.5, 34.6], [21.5, 31], [26.5, 28], [36.4, 23.8], [46.4, 21], [61.4, 18.4], [81, 16.1], [105, 14.2], [150, 11.6], [200, 9.6], [260, 8], [320, 6.9], [380, 6.3], [420, 6.2]]);
const TAIL = bent([P(-23.4 - R, 0, 0), P(-155.5, 0, -3), P(-155.5, HORN, REAR), P(-90, HORN, REAR)], mm(34), 14), LAST = [0, .4, 1, 1.8, 2.5, 4, 5.5, 7, 9, 11.5, 14, 16.5, 19, 21.5, 26.5, 31, 36.4, 46.4, 61.4, 81, 105, 125, 150, 175, 200, 230, 260, 290, 320, 350, 375].reverse();
const LEAD = [P(TIP + 62, PIPE, FRONT), P(156, PIPE, FRONT)], CROOK = bent([P(156, PIPE, FRONT), P(193.3, PIPE, FRONT), P(193.3, 0, FRONT), P(156, 0, FRONT)], mm(25), 12), RETURN = bent([P(156, 0, FRONT), P(23.4, 0, FRONT), P(23.4, 0, R)], mm(8), 8);

export default k => {
  const { at, ball, bar, box, cyl, group, revolve, tube, turn } = k, S = [0, 1, 2], dark = shade(M.brass, -.3), red = shade(M.brass, -.08), at3 = make => VALVE.map(({ x }, i) => at(make(i), mm(x), mm(UP), 0));
  const cuff = (x, w, r, y, z, hint = M.brass) => sleeve(k, x, w, r, [mm(y + UP), mm(z)], hint), run = (a, b, r, hint, more) => duct([a, b], mm(r), hint, { sides: 18, ...more }), wall = i => ({ at: [mm(VALVE[i].x), 0], R: mm(WALL) });

  // Mouthpiece, leadpipe and tuning slide.
  const mouth = turned(k, [[0, 11.6], [.6, 12.6], [2, 13.4], [9.6, 13.4], [11, 12.8], [11.4, 11], [13.5, 10.6], [17, 9.6], [20, 8.5], [22.5, 7.2], [24.3, 5.7], [26.5, 4.9], [29, 5], [30.6, 5.9], [32.2, 6.1], [33.6, 5.6], [35, 4.9], [37.5, 4.9], [39, 5.7], [44, 5.7], [62, 5.4], [87, 4.9]], [[0, 11.2], [1, 9.4], [2.6, 8.5], [7.5, 7.8], [11, 6], [13, 3.4], [15, 1.9], [18, 1.9], [50, 3.4], [87, 4.4]], P(TIP, PIPE, FRONT), M.silver, 44);
  const hook = tube(smooth([[62, PIPE + 6.4, 17.5], [52, PIPE + 7.5, 17.5], [41, PIPE + 11, 18], [37.5, PIPE + 19, 19], [41.5, PIPE + 27, 20], [50, PIPE + 30, 21]].map(p => P(...p)), 24), mm(1.7), M.nickel, 40, 10);
  const lead = group(cuff(TIP + 62, 44, 6.9, PIPE, FRONT), cuff(TIP + 62, 3, 7.5, PIPE, FRONT), duct([P(TIP + 105, PIPE, FRONT), P(-60, PIPE, FRONT), P(64, PIPE, FRONT)], i => mm(5.9 + i * .2), red, { sides: 18 }), run(P(62, PIPE, FRONT), P(156, PIPE, FRONT), 6.9, M.brass, { wall: mm(.6), inner: dark }), cuff(61, 5, 7.3, PIPE, FRONT), cuff(152.5, 3.5, 7.7, PIPE, FRONT), hook, at(ball(mm(2.2), M.nickel, 14), ...P(50, PIPE + 30, 21)));
  const strut = group(bar(P(163, 6, FRONT), P(163, PIPE - 6, FRONT), mm(1.9), M.nickel, 14), [[9.5, 4], [PIPE - 13.5, 4]].map(([y, h]) => at(cyl(mm(3), mm(3), mm(h), M.nickel, 18), ...P(163, y, FRONT))));
  const slide = group(run(P(84, PIPE, FRONT), P(157, PIPE, FRONT), 6.2, STEEL, { wall: mm(.4), inner: dark }), run(P(84, 0, FRONT), P(157, 0, FRONT), 6.2, STEEL, { wall: mm(.4), inner: dark }), duct(CROOK, mm(6.6), M.brass, { sides: 28 }), [PIPE, 0].map(y => cuff(156.4, 14, 7.1, y, FRONT)), strut);
  // The key sits on the lower corner of the bend: c is the middle of the corner, and off() goes out from it.
  const off = (a, d) => [168.3 + d * Math.cos(a), 25 - d * Math.sin(a)], stub = (d, h, r0, r1, hint) => { const [x, y] = off(1, d); return at(turn(cyl(mm(r0), mm(r1), mm(h), hint, 16), 0, 0, -Math.PI / 2 - 1), ...P(x, y, FRONT)); }, [px, py] = off(.62, 36);
  const key = group(stub(30, 5.2, 3.3, 2.7, M.brass), stub(35.2, 1.8, 3.4, 3.4, M.cork), stub(37, 1.2, 4, 3.2, M.nickel), at(turn(box(mm(7), mm(6), mm(6), M.brass), 0, 0, -Math.PI / 2 - .62), ...P(...off(.62, 30), FRONT)), bar(P(px, py, FRONT - 5), P(px, py, FRONT + 5), mm(1.5), M.brass, 12), tube(smooth([[...off(1, 38.4), FRONT], [...off(.8, 39), FRONT], [px + 1.6, py - 1.2, FRONT], [207, 13, FRONT], [210.5, 21, FRONT], [211.5, 30, FRONT]].map(p => P(...p)), 18), mm(1.6), M.nickel, 28, 8));

  // Valves: casings with all that is soldered to them.
  const casing = () => revolve([[8.6, -33], [WALL, -33], [WALL, 35.5], [10.6, 36], [10.6, 38], [10.2, 39], [10.9, 46], [11, 58], [10.7, 66], [10.2, 66.3], [10.2, 70], [9.8, 70], [9.8, 47], [8.6, 47]].map(([r, y]) => [mm(r), mm(y)]), { crease: .8 }, M.brass, 36);
  const knob = (x, y) => turned(k, [[-2.2, 2.6], [-1.3, 2.6], [-1, 1.4], [-.6, 2.5], [0, 2.9], [.6, 2.5], [1, 1.4], [1.3, 2.6], [2.2, 2.6]], [[-2.2, .2], [2.2, .2]], P(x, y, 0), M.brass, 20), legs = (path, n, r, hint, i, a, wide = 0) => duct(path.slice(0, n), mm(r), hint, { sides: 18, wall: wide, inner: dark, from: { ...wall(i), a } });
  const loops = REACH.map((r, i) => way[i](r)), back = i => [...loops[i]].reverse(), upTo = (path, x) => { const n = path.findIndex((p, j) => j && Math.abs(p[0]) >= Math.abs(mm(x)) - 1e-6 && Math.sign(p[0]) === Math.sign(x)); return [...path.slice(0, n), [mm(x), path[n - 1][1], path[n - 1][2]]]; };
  const short = path => { const n = path.findIndex(p => p[2] > mm(20)); return [...path.slice(0, n), path[n - 1].map((v, c) => v + (path[n][c] - path[n - 1][c]) * (mm(23) - path[n - 1][2]) / (path[n][2] - path[n - 1][2]))]; };
  // The rod under the third slide has two nuts at its end: they stop the slide before it falls off.
  const fixed = group([[loops[0], HIGH], [back(0), LOW]].map(([p, y]) => [legs(upTo(p, -36), 99, 6.9, M.brass, 0, 90), run(P(-35, y, 16.5), P(-78, y, 16.5), 6.2, STEEL, { wall: mm(.4), inner: dark })]).flat(), [loops[1], back(1)].map(p => { const q = short(p); return legs(q, q.length, 6.9, M.brass, 1, 90, mm(.6)); }), legs(upTo(back(2), 45), 99, 6.9, M.brass, 2, 0), run(P(44, HIGH, 0), P(104, HIGH, 0), 6.2, STEEL, { wall: mm(.4), inner: dark }), legs(upTo(loops[2], 116), 99, 6.9, M.brass, 2, 0, mm(.6)), cuff(113, 3, 7.6, LOW, 0), [HIGH, LOW].map(y => cuff(-38.6, 3, 7.4, y, 16.5)), cuff(44, 3, 7.4, HIGH, 0), at(box(mm(4), mm(5), mm(4), M.brass), ...P(108, ROD - 2, 0)), bar(P(105, ROD, 0), P(161, ROD, 0), mm(1), M.nickel, 8), [154.6, 158].map(x => at(turn(cyl(mm(2.6), mm(2.6), mm(2.6), M.nickel, 14), 0, 0, -Math.PI / 2), ...P(x, ROD, 0))));
  const joints = group([-11.7, 11.7].flatMap(x => [run(P(x - 2.6, 0, 0), P(x + 2.6, 0, 0), 6.4, M.brass), knob(x, 27), knob(x, -18)]), duct([...RETURN].reverse(), mm(6.9), M.brass, { sides: 18, wall: mm(.6), inner: dark, from: { ...wall(2), a: 90 } }), cuff(152.5, 3.5, 7.7, 0, FRONT));
  const casings = group(at3(casing), fixed, joints);

  // Pistons with their holes, and what moves with them.
  const piston = i => { const p = ports(i), ends = [p.rest, p.into, p.back], hole = ends.flat().map(([a, h]) => ({ a, y: mm(h), r: mm(BORE) })), disc = (y0, y1, r0) => revolve([[r0, y0], [R, y0], [R, y1], [r0, y1]].map(([r, y]) => [mm(r), mm(y)]), {}, M.nickel, 40); return group(pierced(mm(R), mm(-13.5), mm(46), hole, M.nickel, { steps: 40 }), disc(-14.5, -13.5, 7.6), disc(46, 47, 2.6), ends.map(e => port(mm(R - .1), e.map(([a, h]) => [a, mm(h)]), mm(BORE + .25), shade(M.copper, -.12), { sides: 16 }, 11)), revolve([[1.9, 47], [2.9, 47], [2.9, 93.5], [1.9, 93.5]].map(([r, y]) => [mm(r), mm(y)]), {}, M.nickel, 20)); };
  const fit = fittings(k, { seg: 26, grooves: 36 }), pistons = at3(piston), coils = VALVE.map(fit.coil), seats = VALVE.map(() => group(fit.plateau(), fit.felts()[0])), springs = at3(i => group(coils[i], seats[i], fit.guide())), buttons = at3(() => group(fit.button(), fit.felts()[1]));

  // The three valve slides.
  const wire = (pts, r = 1.3) => tube(smooth(pts.map(p => P(...p)), 30), mm(r), M.nickel, 48, 8), mid = (path, x) => { const s = Math.sign(x), a = path.findIndex((p, j) => j && p[0] * s >= mm(Math.abs(x)) - 1e-6), rest = path.slice(a), b = rest.findIndex(p => p[0] * s < mm(Math.abs(x)) - 1e-6); return [[mm(x), path[a][1], path[a][2]], ...rest.slice(0, b), [mm(x), rest[b - 1][1], rest[b - 1][2]]].filter((p, j, all) => !j || Math.hypot(...p.map((v, c) => v - all[j - 1][c])) > 1e-6); };
  const first = group(duct(mid(loops[0], -38.8), mm(6.9), M.brass, { sides: 18, wall: mm(.5), inner: dark }), [HIGH, LOW].map(y => cuff(-88, 3, 7.4, y, 16.5)), wire([[-59, 50, 17.5], [-58.6, 39, 17], [-55, 28.5, 16.5], [-47, 25.2, 16.5], [-39, 28.5, 16.5], [-35.4, 39, 17], [-35, 50, 17.5]], 1.5), at(ball(mm(2.6), M.brass, 16), ...P(REACH[0] - 7.4, MIDDLE, 16.5)));
  const bow = (() => { const p = loops[1], a = p.findIndex(q => q[2] > mm(20)), b = p.length - 1 - [...p].reverse().findIndex(q => q[2] > mm(20)), cut = (o, q) => o.map((v, c) => v + (q[c] - v) * (mm(15) - o[2]) / (q[2] - o[2])); return [cut(p[a - 1], p[a]), ...p.slice(a, b + 1), cut(p[b + 1], p[b])]; })(), second = group(duct(bow, i => mm(i < 1 || i > bow.length - 2 ? 6.2 : 6.7), M.brass, { sides: 18, wall: mm(.4), inner: dark }), [HIGH, LOW].map(y => duct([side(11.6, y), side(14, y)], mm(7.3), M.brass, { sides: 18 })), at(ball(mm(2.8), M.brass, 16), ...side(REACH[1] + 7.6, MIDDLE)));
  const third = group(duct(mid(loops[2], 116.6).slice(0, -1).concat([P(47.4, HIGH, 0)]), mm(6.9), M.brass, { sides: 18, wall: mm(.5), inner: dark }), run(P(62, LOW, 0), P(118, LOW, 0), 6.2, STEEL, { wall: mm(.4), inner: dark }), [HIGH, LOW].map(y => cuff(REACH[2] - 18, 3, 7.4, y, 0)), at(box(mm(3.6), mm(6), mm(4.4), M.brass), ...P(118.6, ROD - 2.2, 0)), at(turn(k.ring(mm(10.4), mm(1.5), M.nickel, 40), Math.PI / 2), ...P(67, HIGH + 18, 0)), at(turn(cyl(mm(3), mm(2.6), mm(5), M.brass, 14), 0, 0, -Math.PI / 2), ...P(REACH[2] + 5, 4, 0)), at(turn(cyl(mm(3.4), mm(3.4), mm(1.8), M.cork, 14), 0, 0, -Math.PI / 2), ...P(REACH[2] + 10, 4, 0)), at(box(mm(5), mm(4), mm(5), M.brass), ...P(REACH[2] + 8.6, 13, 0)), wire([[REACH[2] + 12.6, 2, 0], [REACH[2] + 12.8, 11, 0], [REACH[2] + 11.4, 19, 0], [REACH[2] + 12, 27, 0], [REACH[2] + 14, 34, 0]], 1.4));

  // Bell: from the first valve around the bow, then wider and wider to the rim.
  const top = LAST.map(d => P(RIM - d, HORN, REAR)), path = [...TAIL.slice(0, -1), ...top], radii = [...TAIL.slice(0, -1).map(() => 6.2), ...LAST.map(BELL)];
  // Two arched braces join the leadpipe and the bell. Each foot lies on its tube, a: how far it leans to the player's right.
  const foot = (x, y, z, r, a) => { const o = ball(mm(4.4), M.brass, 14); o.geometry.scale(1.3, .35, .8).rotateX(a); return at(o, ...P(x, y + r * Math.cos(a), z + r * Math.sin(a))); }, brace = (x0, r0, x1) => { const feet = [foot(x0, PIPE, FRONT, r0, -.4), foot(x1, HORN, REAR, BELL(RIM - x1) + .2, .9)], [a, b] = feet.map(o => o.position.toArray()); return group(feet, tube(smooth([a, [(a[0] * 3 + b[0]) / 4, a[1] + mm(4.5), a[2] * .75 + b[2] * .25], [(a[0] + b[0] * 3) / 4, b[1] + mm(4), a[2] * .25 + b[2] * .75], b], 18), mm(1.7), M.brass, 24, 8)); };
  const bell = group(duct(path, i => mm(radii[i]), M.brass, { sides: 36, from: { ...wall(0), a: 180 }, ends: false }), duct(path.slice(-24), i => mm(radii[path.length - 24 + i] - .5), shade(M.brass, -.14), { sides: 36, ends: false }), at(turn(k.ring(mm(61.4), mm(1), M.brass, 56), 0, 0, Math.PI / 2), ...P(RIM, HORN, REAR)), cuff(-103, 4, 6.9, HORN, REAR), brace(-120, 6, -80), brace(138, 6.9, 178));

  const part = (name, note, node, explode, more) => ({ name, note, node, explode: explode.map(v => (Array.isArray(v) ? v.map(mm) : mm(v))), ...more });
  const parts = [
    part('Mouthpiece', 'The lips buzz against its cup. It pulls out of the leadpipe.', mouth, [-60, 0, 0]),
    part('Leadpipe', 'The first straight tube. It grows a little wider along its way.', lead, [0, -16, 122]),
    part('Tuning slide', 'Pulled out, it makes the whole trumpet longer and lower.', slide, [[60, 0, 0], [60, -16, 122]]),
    part('Water key', 'Opens a small hole at the lowest place, so water can run out.', key, [30, -24, 0], { on: 'Tuning slide' }),
    part('Valve casings', 'Three cylinders in a row. Short tubes lead the air from one to the next.', casings, [0, 0, 0]),
    part('Pistons', 'Each one has six holes. Up they pass the air on, down they send it through a loop.', group(pistons), [0, 104, 0]),
    part('Springs', 'Push the pistons up again.', group(springs), [0, 124, 0]),
    part('Top caps', 'Screwed on the casings. The stems slide through them.', group(at3(fit.topCap)), [0, 142, 0]),
    part('Finger buttons', 'For the first three fingers of the right hand.', group(buttons), [0, 158, 0]),
    part('Bottom caps', 'Close the casings. A hole lets the air below the piston out.', group(at3(fit.foot)), [0, -34, 0]),
    part('First valve slide', 'Two half steps lower. The left thumb can move it in the saddle.', first, [-62, 0, 0]),
    part('Second valve slide', 'The shortest loop: one half step lower.', second, [-19, -4, 38]),
    part('Third valve slide', 'Three half steps lower. A finger in the ring pushes it out to tune low notes.', third, [84, 0, 0]),
    part('Bell', 'The air leaves the last valve here. The flare sends the sound forward.', bell, [66, 14, -124]),
  ];

  const depth = [0, 0, 0], begin = [0, 0, 0]; let last = null, out = 0, from = 0;
  const set = (i, d) => { depth[i] = d; const y = -mm(STROKE) * d; for (const o of [pistons[i], buttons[i]]) o.position.y = mm(UP) + y; seats[i].position.y = y; coils[i].scale.y = squeeze(d); }, push = v => { out = v; third.position.x = mm(v); };
  const tone = note => FINGERS[note - LOWEST], trips = new Map();
  /** The way of the air for a set of valves, in its order. */
  const trip = ({ down, k: n }) => {
    const id = `${down}${n}`; if (trips.has(id)) return trips.get(id); const list = [], add = (on, pts, dir = [0, 0, 1]) => list.push({ on, kind: 'closed', k: n, pts, dir, size: mm(8) });
    add('Mouthpiece', [P(TIP + 3, PIPE, FRONT), LEAD[0]]); add('Leadpipe', LEAD); add('Tuning slide', CROOK); add('Valve casings', RETURN);
    for (const i of [2, 1, 0]) {
      const p = ports(i), x = VALVE[i].x, move = (ends, dy) => shift(line(ends, dy), x);
      if (!down[i]) add('Pistons', move(p.rest, 0)); else {
        const all = i === 2 ? way[2](REACH[2] + PUSH({ down })) : loops[i], d = i === 1 ? [Math.cos(TILT), 0, Math.sin(TILT)] : [0, 0, 1], a = i === 1 ? all.findIndex(q => q[2] > mm(20)) : i ? all.findIndex(q => q[0] >= mm(50)) : all.findIndex(q => q[0] <= mm(-32)), b = all.length - 1 - (i === 1 ? [...all].reverse().findIndex(q => q[2] > mm(20)) : i ? [...all].reverse().findIndex(q => q[0] >= mm(50)) : [...all].reverse().findIndex(q => q[0] <= mm(-32)));
        add('Pistons', move(p.into, -STROKE)); add('Valve casings', all.slice(0, a + 1), d); add(['First', 'Second', 'Third'][i] + ' valve slide', all.slice(a, b + 1), d); add('Valve casings', all.slice(b), d); add('Pistons', move(p.back, -STROKE));
      }
      if (i) add('Valve casings', [P(x - R, 0, 0), P(VALVE[i - 1].x + R, 0, 0)]);
    }
    add('Bell', path); trips.set(id, list); return list;
  };
  const NTH = { 2: '2nd', 3: '3rd' }, play = {
    low: LOWEST, high: midi('Bb5'), middle: midi('Bb4'),
    act(note, t = 0) {
      if (note !== last) { S.forEach(i => { begin[i] = depth[i]; }); from = out; last = note; }
      if (note == null) { S.forEach(i => set(i, 0)); return push(0); }
      const f = tone(note), s = Math.min(1, Math.max(0, t / .08)), e = s * s * (3 - 2 * s), q = Math.min(1, Math.max(0, t / .18)); S.forEach(i => set(i, begin[i] + (f.down[i] - begin[i]) * e)); push(from + (PUSH(f) - from) * q * q * (3 - 2 * q));
    },
    wave: note => trip(tone(note)),
    say(note) {
      const f = tone(note), on = S.filter(i => f.down[i]), sum = on.reduce((a, i) => a + VALVE[i].add, 0) / 10, end = `The lips sound its ${NTH[f.k] || `${f.k}th`} partial.`, names = on.map(i => i + 1), list = names.length > 1 ? `Valves ${names.slice(0, -1).join(', ')} and ${names.at(-1)} add` : `Valve ${names[0]} adds`;
      return on.length ? `${list} ${sum} cm: the air column grows from 148 to ${Math.round(148 + sum)} cm. ${end}${PUSH(f) ? ` Together these loops are too short, so the third slide moves out ${(PUSH(f) / 10).toFixed(1)} cm.` : ''}` : `No valve: the air takes the short way, a column of 148 cm. ${end}`;
    },
  };
  return Object.assign(k.assembly({ id: meta.id, name: meta.name, parts, dims: [mm(540), mm(140), mm(124)] }), { play });
};
