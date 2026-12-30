// The piston valve of a trumpet, cut open. It is the first valve, with the loop that lowers the pitch by a whole step. Measures in millimeters.
// Casing, holes and travel are measured on photos of B-flat trumpets, with the bell of 123 mm as the scale. The loop has the length that HyperPhysics (Georgia State University) gives.
import { M, shade } from '../core/materials.js';
import { HIGH, LOW, STEEL, STROKE, bent, deg, duct, fittings, lengthOf, mm, pierced, port, portLine, squeeze } from './build/trumpets.js';

export const meta = {
  id: 'piston-valve', name: 'The piston valve',
  caption: 'One valve of a trumpet, cut open. Press it: other holes meet the tubes, and the air must go through the loop.',
  view: {},
};
// Heights are above the middle of the two air tubes. The air comes from the right (-45 degrees) and leaves to the left (135). The loop starts at the back (225) and turns to the left.
const UP = 36, R = 8.5, BORE = 5.7, WALL = 9.8, IN = -45, OUT = 135, BACK = 225, LOOP = .179;
const STRAIGHT = [[IN, 0], [OUT, 0]], RISING = [[IN, STROKE], [BACK, HIGH + STROKE]], LEVEL = [[BACK, LOW + STROKE], [OUT, STROKE]];
const from = a => [Math.cos(deg(a)), Math.sin(deg(a))], left = from(OUT), back = from(BACK), spot = (l, b, y) => [mm(left[0] * l + back[0] * b), mm(y), mm(left[1] * l + back[1] * b)];
const line = ends => portLine(mm(R), ...ends.map(([a, h]) => [a, mm(h)])), DEEP = 24, KNEE = 9, FOOT = 34, GAP = 9;

/** The way through the loop, from the upper hole to the lower one. The legs are as long as the loop needs. */
const way = reach => bent([spot(0, R, HIGH), spot(0, DEEP, HIGH), spot(reach, DEEP, HIGH), spot(reach, DEEP, LOW), spot(0, DEEP, LOW), spot(0, R, LOW)], mm(GAP), 12);
const ports = lengthOf(line(RISING)) + lengthOf(line(LEVEL)) - lengthOf(line(STRAIGHT)), REACH = 60 + (LOOP - ports - lengthOf(way(60))) * 500;

export default k => {
  const { at, group, revolve, weld, KIND } = k, rise = o => at(o, 0, mm(UP), 0), lathe = (pts, hint, more = {}, seg = 56) => revolve(pts.map(([r, y]) => [mm(r), mm(y)]), { crease: .8, ...more }, hint, seg);
  const CUT = { open: deg(94) }, there = { from: 92, to: 358 }, hollow = shade(M.brass, -.3), holes = (r, list) => list.map(([a, h]) => ({ a, y: mm(h), r: mm(r) }));
  /** Several turned and pierced pieces as one body, and their cut faces as another. */
  const cutBody = (pieces, hint) => { const body = group(), cut = group(); for (const p of pieces) for (const m of p.isGroup ? [...p.children] : [p]) (m.userData.kind === KIND.cut ? cut : body).add(m); return group(weld(body, hint), weld(cut, { ...hint, kind: KIND.cut, tone: 0 })); };
  const faces = (r0, r1, y0, y1, hint) => { const [body, cut] = lathe([[r0, y0], [r1, y0], [r1, y1], [r0, y1]], hint, CUT).children; body.removeFromParent(); return cut; };

  // Casing: the holes of the air tubes and of the loop go through its wall.
  const wallHoles = [[IN, 0], [OUT, 0], [BACK, LOW], [BACK, HIGH]], casing = cutBody([
    lathe([[8.6, -33], [WALL, -33], [WALL, -9], [8.6, -9]], M.brass, CUT), pierced(mm(WALL), mm(-9), mm(26), holes(BORE, wallHoles), M.brass, there), pierced(mm(8.6), mm(-9), mm(26), holes(BORE, wallHoles), M.brass, { ...there, inward: true }), faces(8.6, WALL, -9, 26, M.brass),
    lathe([[8.6, 26], [WALL, 26], [WALL, 35.5], [10.6, 36], [10.6, 38], [10.2, 39], [10.9, 46], [11, 58], [10.7, 66], [10.2, 66.3], [10.2, 70], [9.8, 70], [9.8, 47], [8.6, 47]], M.brass, CUT)], M.brass);
  const tubeOf = (a, len) => { const [x, z] = from(a), p = d => [mm(x * d), 0, mm(z * d)]; return group(duct([p(R), p(R + 6), p(len)], mm(6.7), M.brass, { wall: mm(1), sides: 32, inner: hollow, from: { at: [0, 0], R: mm(WALL), a } }), duct([p(len - 4), p(len + .6)], mm(7.4), M.brass, { wall: mm(1.5), sides: 32 })); };
  const tubes = group(tubeOf(IN, 46), tubeOf(OUT, 46));

  // Loop: two bent tubes that stay on the casing, and a slide with sleeves around them.
  const leg = h => duct(bent([spot(0, R, h), spot(0, DEEP, h), spot(REACH - 14, DEEP, h)], mm(KNEE)), mm(6.4), STEEL, { wall: mm(.6), sides: 28, inner: hollow, from: { at: [0, 0], R: mm(WALL), a: BACK } }), knees = group([LOW, HIGH].map(h => [leg(h), duct([spot(FOOT - 14, DEEP, h), spot(FOOT - 9, DEEP, h)], mm(7.3), M.brass, { sides: 28 })]).flat());
  const bow = bent([spot(FOOT, DEEP, HIGH), spot(REACH, DEEP, HIGH), spot(REACH, DEEP, LOW), spot(FOOT, DEEP, LOW)], mm(GAP), 14), slide = group(duct(bow, mm(7), M.brass, { wall: mm(.5), sides: 28, inner: hollow }), [LOW, HIGH].flatMap(h => [duct([spot(FOOT - .4, DEEP, h), spot(FOOT + 4, DEEP, h)], mm(7.6), M.brass, { wall: mm(1), sides: 28 }), duct([spot(REACH - 14, DEEP, h), spot(REACH - 11.5, DEEP, h)], mm(7.4), M.brass, { wall: mm(1), sides: 28 })]), at(k.ball(mm(3), M.brass, 20), ...spot(REACH + 6.6, DEEP, (HIGH + LOW) / 2)));

  // Piston: a thin shell around three ports.
  const shellHoles = holes(BORE, [...STRAIGHT, ...RISING, ...LEVEL]), piston = group(
    cutBody([lathe([[7.9, -14.5], [R, -14.5], [R, -7], [7.9, -7]], M.nickel, CUT), pierced(mm(R), mm(-7), mm(41), shellHoles, M.nickel, there), pierced(mm(7.9), mm(-7), mm(41), shellHoles, M.nickel, { ...there, inward: true }), faces(7.9, R, -7, 41, M.nickel), lathe([[7.9, 41], [R, 41], [R, 47], [2.6, 47], [2.6, 45.4], [7.9, 45.4]], M.nickel, CUT)], M.nickel),
    lathe([[1.9, 47], [2.9, 47], [2.9, 93], [2.6, 93.5], [1.9, 93.5]], M.nickel));
  const tunnel = (ends, hint) => port(mm(R - .1), ends.map(([a, h]) => [a, mm(h)]), mm(BORE + .35), hint, { wall: mm(.5), sides: 28, inner: hollow }), straight = group(tunnel(STRAIGHT, M.brass)), pair = group(tunnel(RISING, M.copper), tunnel(LEVEL, M.copper));

  // What brings it back: guide, spring, felts, caps and button.
  const { button: knob, topCap: lid, foot: base, guide: rest, coil: wire, plateau: seat, felts: pads } = fittings(k, { seg: 56, grooves: 72 }), guide = rest(), coil = wire(), plateau = seat(), spring = group(coil, plateau), felts = group(pads()), topCap = lid(), button = knob(), foot = base();

  const side = (l, y) => [[0, mm(86), 0], spot(l, 0, 86), spot(l, 0, y)], COLUMN = -62; // up out of the casing, over to the right and down: all parts share one line. It ends not much lower, because the page measures the size of the drawing at the end of the way
  const parts = [
    { name: 'Button', note: 'The finger pushes here. The stem below it carries the push to the piston.', node: rise(button), explode: side(COLUMN, 58) },
    { name: 'Top cap', note: 'Screws on the casing and guides the stem.', node: rise(topCap), explode: side(COLUMN, 43) },
    { name: 'Felts', note: 'Soft rings that stop the piston at the top and at the bottom of its travel.', node: rise(felts), explode: side(COLUMN, 52) },
    { name: 'Spring', note: 'Lifts the piston as soon as the finger lets go.', node: rise(spring), explode: side(COLUMN, 20) },
    { name: 'Valve guide', note: 'Its tooth sits in a slot of the casing, so the piston cannot turn.', node: rise(guide), explode: side(COLUMN, 12) },
    { name: 'Piston', note: 'A thin metal tube with six holes. It slides in the casing with almost no gap.', node: rise(piston), explode: side(COLUMN, 2) },
    { name: 'Straight port', note: 'Valve up: the air goes straight on.', node: rise(straight), explode: side(COLUMN - 27, 2) },
    { name: 'Loop ports', note: 'Valve down: one sends the air into the loop, the other one brings it back.', node: rise(pair), explode: side(COLUMN - 27, 16) },
    { name: 'Casing', note: 'Holds the piston. Four tubes end in its wall.', node: rise(casing), explode: [0, 0, 0] },
    { name: 'Air tubes', note: 'The right one comes from the mouthpiece, the left one goes on to the bell.', node: rise(tubes), explode: [0, 0, 0] },
    { name: 'Loop', note: 'The extra tube. It lies idle until the valve goes down.', node: rise(knees), explode: [0, 0, 0] },
    { name: 'Valve slide', note: 'The end of the loop pulls out for tuning and to let water out.', node: rise(slide), explode: spot(28, 0, 0) },
    { name: 'Bottom cap', note: 'Closes the casing and keeps dust out. Its hole lets the air move with the piston.', node: rise(foot), explode: [0, -.026, 0] },
  ];

  const moving = [piston, straight, pair, felts, button, plateau], home = moving.map(m => m.position.y); let depth = 0, begin = 0, last = null;
  const set = d => { depth = d; moving.forEach((m, i) => { m.position.y = home[i] - mm(STROKE) * d; }); coil.scale.y = squeeze(d); };
  const lift = pts => pts.map(([x, y, z]) => [x, y + mm(UP), z]), piece = (on, pts, k, dir = [0, 1, 0]) => ({ on, kind: 'open', k, pts: lift(pts), dir, size: mm(7) }), inLine = ends => line(ends.map(([a, h]) => [a, h])), stub = a => [spot(-46 * Math.sign(a), 0, 0), spot(0, 0, 0)].map((p, i) => (i ? [mm(from(a)[0] * R), 0, mm(from(a)[1] * R)] : [mm(from(a)[0] * 46), 0, mm(from(a)[1] * 46)]));
  const down = ends => inLine(ends).map(([x, y, z]) => [x, y - mm(STROKE), z]), air = way(REACH), split = air.findIndex((p, i) => i > 13 && (p[0] * left[0] + p[2] * left[1]) >= mm(FOOT) - 1e-6), close = air.length - 1 - split;
  const PADS = { 70: 'Valve up', 68: 'Valve down' };
  return Object.assign(k.assembly({ id: meta.id, name: meta.name, parts, dims: [mm(150), mm(140), mm(60)] }), { play: {
    low: 68, high: 70, pads: Object.entries(PADS).map(([n, name]) => ({ note: +n, name })).reverse(),
    act(note, t = 0) { if (note !== last) { begin = depth; last = note; } if (note == null) return set(0); const goal = note === 68 ? 1 : 0, s = Math.min(1, Math.max(0, t / .09)); set(begin + (goal - begin) * s * s * (3 - 2 * s)); },
    wave(note) {
      if (note !== 68) return [piece('Air tubes', stub(IN), 2), piece('Straight port', inLine(STRAIGHT), 2), piece('Air tubes', stub(OUT).reverse(), 2)];
      return [piece('Air tubes', stub(IN), 4), piece('Loop ports', down(RISING), 4), piece('Loop', air.slice(0, split + 1), 4), piece('Valve slide', air.slice(split, close + 1), 4), piece('Loop', air.slice(close), 4), piece('Loop ports', down(LEVEL), 4), piece('Air tubes', stub(OUT).reverse(), 4)];
    },
    say: note => (note === 68 ? `The piston is down. Two ports lead the air through the loop: ${LOOP * 100} cm more tube, so the pitch falls by a whole step.` : 'The spring holds the piston up. The straight port joins the two air tubes, and the loop is closed.'),
  } });
};
