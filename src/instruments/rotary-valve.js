// One rotary valve of a horn, the second one, with its lever and its loop. Measures in millimeters.
// The valve: section drawing in the repair guide of a horn maker (engelbert-schmid-horns.com). The bore of 12 mm: a usual double horn. The loop: 163 mm, calculated for a half step on the B-flat side with 2.74 m of tube.
import { M, shade } from '../core/materials.js';
import { midi } from '../core/music.js';
import { drop, mouth, movement, pullwork, route, strap, through, tubing, valve } from './build/rotary.js';
import { smooth } from './build/shapes.js';

export const meta = {
  id: 'rotary-valve', name: 'The rotary valve',
  caption: 'One valve of a horn. A quarter turn sends the air through an extra loop, and the note goes down a half step.',
  view: { target: [0, .02, 0], height: .2 },
};
const mm = (...v) => v.map(x => x / 1000), TUBE = 274, LOOP = 16.3;
export default k => {
  const { group, at, bar, box, cyl, extrude, helix } = k, C = .0185, v = valve(k), up = o => at(o, 0, C, 0), out = .00655, L = v.leg, p = v.port, inner = .0061;
  // Knuckles: from the openings of the casing into the main tube along z and into the two legs of the loop.
  const knuckle = (x, z, end) => tubing(smooth([[x * p * .98, C, z * p * .98], [x * p * 1.24, C, z * p * 1.24], end[0] ? [x * p * 1.75, C, z * L * .985] : [x * L * .985, C, z * p * 1.75], end[0] ? [x * .019, C, z * L] : [x * L, C, z * .019]], 14), out, M.brass, { sides: 22 }), main = z => [[L, C, z * .019], [L, C, z * .064]], tip = -.0658, bow = .0095;
  const casing = group(up(v.casing), [1, -1].map(z => [knuckle(1, z, [0]), knuckle(-1, z, [1]), tubing(main(z), out, M.brass, { sides: 22, wall: .00055 }), bar([L, C, z * .0175], [L, C, z * .0215], out + .0008, M.nickel, 22), mouth([L, C, z * .0622], [L, C, z * .0645], out + .0007, .0013, M.nickel, 22), tubing([[-.0185, C, z * L], [-.0576, C, z * L]], out + .0006, M.nickel, { sides: 22, wall: .0011 }), bar([-.0175, C, z * L], [-.0195, C, z * L], out + .0011, M.nickel, 22), mouth([-.0554, C, z * L], [-.0578, C, z * L], out + .001, .0014, M.nickel, 22)]).flat());
  const slide = group(tubing(route([[-.024, C, -L], [tip - bow, C, -L, bow], [tip - bow, C, L, bow], [-.024, C, L]], 1, 14), inner, M.brass, { sides: 22, wall: .0004 }), tubing(route([[-.0586, C, -L], [tip - bow, C, -L, bow], [tip - bow, C, L, bow], [-.0586, C, L]], 1, 14), out + .0002, M.brass, { sides: 22 }), [1, -1].map(z => bar([-.0588, C, z * L], [-.0618, C, z * L], out + .001, M.nickel, 22)), at(cyl(.0012, .0012, L * 2 - .012, M.nickel, 12).rotateX(Math.PI / 2), -.0603, C, -L + .006));

  // The lever turns on a rod in front of the valve. Its long arm passes the hub, and the string joins them.
  const rod = [.029, -.0133], Y = C + rod[1], Z = -v.hub - .0024, finger = strap(k, route([[.034, .0063, 0], [.024, .0036, 0, .03], [0, 0, 0]], 1).map(([x, y]) => [x, y]), t => .0015 + .0017 * Math.min(1, t * 2.4), .0032, M.nickel);
  const pad = extrude(drop(.0017, .021, .0074), .0016, shade(M.nickel, .1)); pad.geometry.rotateX(Math.PI / 2).rotateZ(.26).translate(.032, .0061, 0);
  const fork = z => { const m = extrude([[-.005, -.0032], [.005, -.0032], [.0046, .001], ...Array.from({ length: 9 }, (_, i) => [.0046 * Math.cos(Math.PI * i / 8), .001 + .0046 * Math.sin(Math.PI * i / 8)]), [-.0046, .001]], .0018, M.nickel); return at(m, rod[0], Y, z); }, z0 = Z - .0135, z1 = Z + .0065;
  const bracket = group(fork(z0), fork(z1), at(box(.01, .0018, z1 - z0 + .0018, M.nickel), rod[0], Y - .005, (z0 + z1) / 2), at(box(rod[0] - .0135, .0018, .008, M.nickel), (rod[0] + .0105) / 2 - .0012, C - .0081, -.0035), at(box(.0018, C - .0081 - Y + .0045, .008, M.nickel), rod[0] - .0055, Y - .0045, -.0035), bar([rod[0], Y, z0 - .0022], [rod[0], Y, z1 + .0022], .0014, M.steel, 14), [z0 - .0024, z1 + .0008].map(z => at(cyl(.0024, .0024, .0016, M.brass, 16).rotateX(Math.PI / 2), rod[0], Y, z)));
  const wire = shade(M.steel, -.25), coil = helix(.0026, .00095, 7, .00042, wire); coil.geometry.rotateX(-Math.PI / 2).translate(rod[0], Y, Z - .0052); const leg = at(bar([0, -.0026, -.0052], [.014, -.0006, -.0002], .00042, wire, 6), rod[0], Y, Z), spring = group(coil, leg, bar([rod[0] + .0026, Y, Z - .0118], [rod[0] - .0044, Y - .0028, Z - .0118], .00042, wire, 6));
  const rotor = up(v.rotor), arm = up(v.arm), screw = up(v.screw), work = pullwork(k, v, rod, { more: [finger, pad, at(cyl(.0036, .0036, .009, M.nickel, 22).rotateX(Math.PI / 2), 0, 0, -.0045)], turning: [rotor, arm, screw], leg });

  const part = (name, note, node, explode, more) => ({ name, note, node, explode, ...more }), parts = [
    part('Casing', 'Four openings lead into it: two of the main tube, two of the loop.', casing, [0, 0, 0]),
    part('Rotor', 'A brass plug with two curved passages. It turns by a quarter.', rotor, mm(0, -52, 0)),
    part('Bearing plate', 'Carries the lower pin of the rotor and closes the casing.', up(v.plate), mm(0, -73, 0)),
    part('Cap', 'Screws on and keeps dirt out.', up(v.cap), mm(0, -84, 0)),
    part('Loop', 'The extra tube. Its bow slides out to tune it.', slide, mm(-46, 0, 0)),
    part('Bumpers', 'Two pieces of cork or rubber end the quarter turn without a click.', up(v.pads), mm(0, 13, 0)),
    part('Stop arm', 'Sits on the rotor. Its pin runs from one bumper to the other.', arm, mm(0, 31, 0)),
    part('String', 'Goes once round the hub and turns it as the arm of the lever passes by.', up(work.string), mm(0, 48, 0)),
    part('Stop screw', 'Holds the stop arm on the rotor.', screw, mm(0, 66, 0)),
    part('Lever', 'The finger pushes one end. The other end pulls the string.', up(work.lever), mm(34, 48, 0)),
    part('Lever support', 'Two posts and a steel rod. The lever turns on the rod.', bracket, mm(34, 0, 0)),
    part('Spring', 'Winds up when the finger pushes, and brings the lever back.', spring, mm(34, 18, 0)),
  ];

  // Second valve on the B-flat side: 8, 9 and 10 are the partials that are only a whole step apart, so that one valve is enough for each note between.
  const go = movement(1), DOWN = [true], UP = [false], pressed = note => (note & 1) === 1, partial = note => 8 + ((note + (note & 1)) - midi('Bb4')) / 2, [a, b, c, d] = [-1, 1, 3, 5].map(n => n * Math.PI / 4);
  const link = (x, z, to) => smooth([[x * p, C, z * p], [x * p * 1.24, C, z * p * 1.24], to[0] ? [x * p * 1.75, C, z * L * .985] : [x * L * .985, C, z * p * 1.75], to[0] ? [x * .019, C, z * L] : [x * L, C, z * .019]], 6).map(q => q.toArray()), enter = [[L, C, -.064], ...link(1, -1, [0]).reverse()], leave = [...link(1, 1, [0]), [L, C, .064]], cross = (f, t) => through(v, C, f, t);
  const short = [{ on: 'Casing', pts: enter }, { on: 'Rotor', pts: cross(a, b) }, { on: 'Casing', pts: leave }], loop = route([[-.045, C, -L], [tip - bow, C, -L, bow], [tip - bow, C, L, bow], [-.045, C, L]], 1), more = [{ on: 'Casing', pts: enter }, { on: 'Rotor', pts: cross(a, d - 2 * Math.PI) }, { on: 'Casing', pts: [...link(-1, -1, [1]), [-.045, C, -L]] }, { on: 'Loop', pts: loop }, { on: 'Casing', pts: [[-.045, C, L], ...link(-1, 1, [1]).reverse()] }, { on: 'Rotor', pts: cross(c, b) }, { on: 'Casing', pts: leave }], wave = list => list.map(w => ({ ...w, kind: 'open', k: 1, size: .0085 }));
  const play = {
    low: midi('A4'), high: midi('D5'), middle: midi('C5'),
    act(note, t = 0) { work.pull(go(note == null ? null : pressed(note) ? DOWN : UP, t)[0]); },
    wave: note => wave(pressed(note) ? more : short),
    say: note => (pressed(note) ? `Lever down: the rotor makes a quarter turn, and the tube grows from ${TUBE} to ${Math.round(TUBE + LOOP)} cm. This is partial ${partial(note)} of the longer tube.` : `Lever up: the air passes straight through. This is partial ${partial(note)} of a tube of ${TUBE} cm.`),
  };
  return Object.assign(k.assembly({ id: 'rotary-valve', name: meta.name, parts, dims: mm(171, 42, 129) }), { play });
};
