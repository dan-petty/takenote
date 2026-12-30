// Contrabass tuba in B-flat with four rotary valves. Measures in millimeters.
// Height 1059, bell 449 and bore 19.5 mm: data of the maker Melton Meinl Weston for the model 25. The outlines and the path of the front tubes follow a photo of a tuba of this kind (Yamaha musical instrument guide, structure of the tuba).
// Tube length of 5.40 m: the same guide. The valve loops are calculated from the sounding length of 5.89 m: 66, 32, 102 and 181 cm. How the tubes of loops 3 and 4 lie behind the body is estimated.
import { M, shade } from '../core/materials.js';
import { midi } from '../core/music.js';
import { skin } from './build/shapes.js';
import { band, bent, drop, knee as bend, linkwork, milesOf, movement, openings, route, strap, tubing, valve } from './build/rotary.js';

export const meta = {
  id: 'tuba', name: 'Tuba',
  caption: 'A tube of 5.4 meters that grows almost all the way. Four rotary valves make it up to 3.8 meters longer.',
  view: { target: [0, .5, 0], height: 1.3 },
};
// The plan: x to the right and y up as the audience sees the tuba, z toward the audience. The player sits behind it. X0 puts the middle of the whole instrument over 0.
const X0 = 60, m = pts => pts.map(([x, y, z]) => [(x + X0) / 1000, y / 1000, z / 1000]), rev = a => [...a].reverse();
const S = 19.5 / 12, P = 6.82 * S, Xv = 110, Yv = [400, 344.7, 289.3, 234], Zv = 67, RIM = 1057, CUT = 318;
const knee = (n, sx, sy, way) => bend(Xv, Yv[n], Zv, sx, sy, way, S);
const loop = (n, pts) => { const a = knee(n, -1, 1, 'x'), b = knee(n, -1, -1, 'x'); return m([...a, ...route([a.at(-1), ...pts, b.at(-1)], 60, 7).slice(1), ...rev(b).slice(1)]); };
const [u1, u2, u3, u4] = Yv.map(y => y + 9.5 * S), [d1, d2, d3, d4] = Yv.map(y => y - 9.5 * S);
const ring = (deg, r, y) => [-152 - r * Math.cos(deg * Math.PI / 180), y, r * Math.sin(deg * Math.PI / 180)];
/** The outer radius of the cone by the way back from the rim. The bell is read from the photo, the rest from the widths of the branches. */
const WIDE = [[0, 224.5], [3, 218], [8, 206], [16, 191], [28, 174], [42, 158], [60, 143.5], [80, 130.5], [105, 118.5], [130, 110.5], [162, 103], [198, 97], [234, 92.5], [270, 89], [306, 85.5], [342, 82], [400, 78], [460, 74.5], [530, 70.5], [600, 66.5], [680, 62.5], [RIM - CUT, 60], [844, 58], [1347, 46], [1654, 38.5], [1993, 29.5], [2300, 23.5], [2514, 20.5], [2813, 16.2], [2951, 14.6], [3300, 12.4], [3560, 11], [3800, 10.4]];
const wide = d => { let i = 1; while (i < WIDE.length - 1 && WIDE[i][0] < d) i++; const [a, p] = WIDE[i - 1], [b, q] = WIDE[i], f = Math.min(1, Math.max(0, (d - a) / (b - a))); return p + (q - p) * f; };
const cone = m(route([[90, 186, Zv], [132, 186, Zv, 33], [132, 120, 60, 33], [0, 120, 40, 30], [0, 180, 26, 60], [0, 256, 25, 40], [24, 326, 26, 40], [24, 490, 26, 17], [40, 490, -4, 17], [40, 318, -4, 20], [0, 318, 0, 20], [0, 556, 0, 44], [88, 556, 0, 44], [88, 145, 0, 68], [-48, 145, -20, 68], [-48, 628, -20, 108], [168, 628, 0, 108], [168, 53, 0, 160], [-152, 53, 0, 160], [-152, RIM, 0]], 60, 9));
export const tubes = {
  lead: m([...bent([[-246, 556, -26], ring(4, 82, 557), ring(35, 82, 557.5), ring(70, 82, 558), ring(105, 82, 558), ring(135, 82, 558), [-68, 558, 34], [-30, 559, 22], [2, 568, 23], [29, 592, 29], [55, 620, 37], [82, 635, 43], [106, 628, 52], [120.5, 604, 60], [125.4, 570, 66], [125.4, 530, Zv]], 60), ...rev(knee(0, 1, 1, 'y'))]),
  loops: [
    loop(0, [[27, u1, Zv, 18], [27, 612, Zv, 24], [-20, 612, 42, 24], [-20, d1, 42, 20], [30, d1, 52, 40], [50, d1, Zv, 20]]),
    loop(1, [[44, u2, Zv, 40], [14, u2, 45, 40], [-31, u2, 45, 15.4], [-31, d2, 45, 15.4], [14, d2, 45, 40], [44, d2, Zv, 40]]),
    loop(2, [[57, u3, Zv, 18], [57, u3, -59, 13.5], [57, 612, -59, 13.5], [30, 612, -59, 13.5], [30, d3, -59, 16], [30, d3, Zv, 18]]),
    loop(3, [[52, u4, Zv, 18], [52, 226, -59, 18], [-62, 226, -59, 22], [-62, 391, -59, 24], [-14, 391, -59, 24], [-14, 249, -59, 20], [28, 249, -59, 18], [28, 249, Zv, 18], [-20, 249, Zv, 20], [-20, 640, Zv, 26], [-72, 640, Zv, 26], [-72, d4, Zv, 28]]),
  ],
  main: m(route([[Xv + P, Yv[3] - P, Zv], [176, 168, Zv, 30], [176, 86, Zv, 42], [-72, 86, Zv, 50], [-72, 186, Zv, 50], [90, 186, Zv]], 60, 9)),
  cone,
};
const LONG = milesOf(cone).at(-1) * 1000;
export const radii = { lead: s => (7.4 + Math.min(1, s / .8) * 2.8) / 1000, cone: s => wide(LONG - s * 1000) / 1000 };

// Fingerings of a tuba in B-flat with four valves from C1 to F4 by tonalics.com. The lowest four ask for more valves than the sum of the steps, because the loops of a tuba are too short when many of them work together.
const LOW = midi('C1'), FINGERS = '1234 134 234 124 24 4 23 12 1 2 0 24 4 23 12 1 2 0 23 12 1 2 0 12 1 2 0 1 2 0 23 12 1 2 0 12 1 2 0 1 2 0'.split(' '), ADD = [66, 32, 102, 181], DOWN = [2, 1, 3, 5], NTH = ['First', 'Second', 'Third', 'Fourth'];
/** The part of a path between two places, in meters from its start. */
const piece = (pts, a, b) => { const s = milesOf(pts), on = d => { let i = 1; while (i < s.length - 1 && s[i] < d) i++; const f = (d - s[i - 1]) / (s[i] - s[i - 1]); return pts[i].map((v, j) => pts[i - 1][j] + (v - pts[i - 1][j]) * f); }; return [on(a), ...pts.filter((_, i) => s[i] > a + 1e-4 && s[i] < b - 1e-4), on(b)]; };

export default k => {
  const { group, at, bar, box, cyl, revolve, extrude, many, turn, T } = k, u = v => v / 1000, X = x => u(x + X0), dot = p => [X(p[0]), u(p[1]), u(p[2])], tube = u(10.4), yellow = M.brass, white = M.nickel;
  const v = valve(k, { bore: .0195, sides: 28, fine: .6 }), basis = new T.Matrix4().makeBasis(new T.Vector3(-1, 0, 0), new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0)), four = [0, 1, 2, 3], twin = o => o.clone();
  // The valves stand with the stop arms to the audience. Seen from a valve, x points to the finger plates and z up.
  const stand = (n, ...o) => { const g = group(...o); g.quaternion.setFromRotationMatrix(basis); g.position.set(X(Xv), u(Yv[n]), u(Zv)); return g; }, all = (...o) => group(four.map(n => stand(n, ...o.map(w => w[n]))));
  const { lead, loops, main, cone } = tubes, L = u(LONG), pipeOf = (pts, r = tube, hint = yellow, more) => tubing(pts, r, hint, { sides: 12, ...more }), ferrule = (pts, s, r = u(11.6), long = u(6)) => band(k, pts, s, long, r, white, 18), sleeve = (...pts) => pipeOf(m(pts), u(11.1), white);
  const strut = (a, c, r = 2) => { const [p, q] = [a, c].map(dot); return group(bar(p, q, u(r), white, 10), [[p, q], [q, p]].map(([s, e]) => bar(s, s.map((w, i) => w + (e[i] - w) * .14), u(4), white, 12))); };

  // The cone, cut at the two bands and in the smaller branch behind the bell.
  const cuts = [0, L - u(2190), L - u(1452), L - u(RIM - CUT), L];
  const branch = (i, more) => { const a = cuts[i], b = cuts[i + 1]; return tubing(piece(cone, a, b), s => radii.cone(a + s), yellow, { sides: 26, wall: u(.8), ...more }); }, hoop = (x, r) => tubing(m([[x, CUT - 21, 0], [x, CUT + 21, 0]]), u(r), white, { sides: 40, wall: u(1) });
  const bellLine = WIDE.filter(([d]) => d <= RIM - CUT), bell = revolve([...bellLine.map(([d, r]) => [r, RIM - d]), ...bellLine.map(([d, r]) => [r - .9, RIM - d]).reverse()].map(p => p.map(u)), { crease: .8 }, yellow, 64);
  // A plate of nickel silver guards the outside of the bottom bow.
  const guard = (a0, a1, n, half) => skin(Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180, r = wide(844 + 503 * (1 + a / Math.PI)) + 1.2, w = half * Math.sin(Math.PI * Math.min(1, Math.max(0, .06 + .88 * i / n))) ** .5; return Array.from({ length: 13 }, (_, j) => { const b = (j / 6 - 1) * w * Math.PI / 180, q = 160 + r * Math.cos(b); return dot([8 + q * Math.cos(a), 213 + q * Math.sin(a), r * Math.sin(b)]); }); }), white, { flip: true });

  // The mouthpiece sits on the end of the leadpipe.
  const cup = [[6.4, 0], [7.2, 0], [7.6, 18], [8.6, 40], [13.5, 50], [19, 60], [21, 70], [22, 76], [21.4, 79], [18.4, 79.6], [16.2, 77], [15.6, 68], [11.5, 57], [4.4, 46], [4.2, 38], [5.6, 6]].map(p => p.map(u)), mouth = revolve(cup, { crease: .5 }, M.silver, 40), way = [lead[0], lead[1]].map(p => new T.Vector3(...p)), out = way[0].clone().sub(way[1]).normalize(); mouth.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), out); mouth.position.copy(way[0]).addScaledVector(out, -u(16));

  const near = .036, ends = loops.map(p => milesOf(p).at(-1)), links = [0, 1, 2].map(n => m([...knee(n, 1, -1, 'y').slice(0, -1), ...rev(knee(n + 1, 1, 1, 'y')).slice(1)])), open = (pts, a = 9.6, b = a) => openings(k, pts, u(a), u(b)), stub = p => group(pipeOf(piece(p, 0, near - .005)), pipeOf(piece(p, near - .014, near), u(11.1), white), open(p)[1]);
  const casings = group(four.map(n => stand(n, twin(v.casing), twin(v.pads))), links.map(p => pipeOf(p)), loops.flatMap((p, i) => [stub(piece(p, 0, near)), stub(rev(piece(p, ends[i] - near, ends[i])))]));
  const slide = (n, ...more) => group(pipeOf(piece(loops[n], near, ends[n] - near)), open(piece(loops[n], near, ends[n] - near)), [near + .004, -near - .004].map(s => ferrule(loops[n], s)), more);

  // Finger plates on one axle, each with a short arm for its rod.
  const axle = [u(72), u(14)], plates = [366, 331, 297, 262], sheet = (outline, thick) => { const p = extrude(outline, thick, shade(white, .1)); p.geometry.rotateX(Math.PI / 2); return p; }, cz = -v.u(5.6) * Math.SQRT1_2;
  const touch = n => { const z = u(plates[n] - Yv[n]) - cz, lo = Math.min(z, 0) - u(4), hi = Math.max(z, 0) + u(4), plate = sheet(drop(u(2.4), u(44), u(10.8)), u(1.8)); plate.geometry.rotateZ(-.03).translate(u(17), u(25.6), z); return [at(cyl(u(4), u(4), hi - lo, white, 18).rotateX(Math.PI / 2), 0, 0, lo), at(strap(k, route([[0, 0, 0], [u(4), u(24.6), 0, u(9)], [u(26), u(24.2), 0]], 1).map(p => p.slice(0, 2)), u(2.2), u(5), white), 0, 0, z), plate]; };
  const rotors = four.map(() => twin(v.rotor)), arms = four.map(() => twin(v.arm)), screws = four.map(() => twin(v.screw)), works = four.map(n => linkwork(k, v, axle, { more: touch(n), foot: [u(8), u(37)], turning: [rotors[n], arms[n], screws[n]] }));
  const shaft = [Xv - 72, Zv + 14], spring = (a, c) => many(new T.TorusGeometry(u(4.4), u(.8), 5, 11).rotateX(Math.PI / 2), Array.from({ length: Math.round((c - a) / 2) + 1 }, (_, i) => [X(shaft[0]), u(a + 2 * i), u(shaft[1])]), shade(M.steel, -.3));
  const rack = group(bar(dot([shaft[0], 212, shaft[1]]), dot([shaft[0], 424, shaft[1]]), u(2.2), M.steel, 14), [[418, 1], [217, -1]].map(([y]) => at(box(u(9), u(12), u(8), white), X(shaft[0]), u(y), u(shaft[1] - .5))), [[269, 277], [305, 323], [345, 359], [400, 410]].map(([a, c]) => spring(a, c)), at(k.mesh(new T.TorusGeometry(u(14), u(1.7), 10, 36), white), X(-57), u(338), u(86)), strut([-44, 334, 85], [-26, 330, 74], 1.6));
  const key = group(bar(dot([110, 75, 68]), dot([110, 66, 68]), u(3.4), white, 14), bar(dot([110, 63.5, 68]), dot([110, 66, 68]), u(4.4), M.cork, 14), at(turn(box(u(52), u(1.6), u(6), white), 0, 0, .08), X(88), u(63), u(68)), at(cyl(u(1.6), u(1.6), u(10), M.steel, 10).rotateX(Math.PI / 2), X(84), u(66), u(63)));

  // The whole tuba is turned, so that the usual view sees the valves and the mouthpiece.
  const yaw = 28 * Math.PI / 180, sy = Math.sin(yaw), cy = Math.cos(yaw), turned = ([x, y, z]) => [x * cy + z * sy, y, z * cy - x * sy], part = (name, note, node, explode) => ({ name, note, node: turn(node, 0, yaw, 0), explode: explode.map(u) }), parts = [
    part('Bell', 'The last and widest 74 cm of the tube. It ends 45 cm wide.', group(at(bell, X(-152), 0, 0), at(k.ring(u(224), u(2.6), yellow, 64), X(-152), u(RIM), 0), hoop(-152, 61.6)), [0, 200, 0]),
    part('Bottom bow', 'The wide bend at the bottom. A plate of nickel silver guards its outside.', group(branch(2), guard(-172, -20, 26, 62)), [0, 0, 0]),
    part('Top bow', 'The tube comes up from the smaller branches and turns down here.', group(branch(1), hoop(168, 45)), [160, 140, -60]),
    part('Inner branches', 'Here the cone begins. Bend by bend it gets a little wider.', group(branch(0, { sides: 16, wall: 0 }), openings(k, piece(cone, 0, cuts[1]), radii.cone(0) - u(.8), radii.cone(cuts[1]) - u(1.2), 16)), [330, 100, -330]),
    part('Mouthpiece', 'A deep cup, as wide as the lips need for slow waves.', mouth, [-460, 360, 90]),
    part('Leadpipe', 'Brings the air round the bell to the first valve.', group(pipeOf(lead, s => radii.lead(s), white), open(lead)[1], ferrule(lead, .008, u(9.6), u(18)), ferrule(lead, -.05), strut([128, 490, 58], [147, 490, 32], 2.4)), [-370, 330, 180]),
    part('Valve casings', 'Four valves in one line, one under the other.', casings, [520, 0, 140]),
    part('Rotors', 'Each turns by a quarter and sends the air into its loop.', all(rotors), [520, 0, 40]),
    part('Caps', 'Close the valves on the side of the player.', all(four.map(() => group(twin(v.cap), twin(v.plate)))), [520, 0, -60]),
    part('Stop arms', 'Limit the turn. A rod with two ball joints pulls each of them.', all(arms, screws, works.map(w => w.crank), works.map(w => w.rod)), [520, 0, 250]),
    part('Levers', 'Four plates for the fingers of the right hand, and a ring for the thumb.', group(rack, four.map(n => stand(n, works[n].lever))), [520, 0, 370]),
    part('First slide', 'A loop of 66 cm: two half steps down.', slide(0, sleeve([27, 440, Zv], [27, 570, Zv]), sleeve([-20, 440, 42], [-20, 570, 42])), [-230, 200, 230]),
    part('Second slide', 'The shortest loop, 32 cm: one half step down.', slide(1), [-130, 40, 330]),
    part('Third slide', 'A loop of 1.02 meters: three half steps down.', slide(2, sleeve([57, 400, -59], [57, 590, -59]), sleeve([30, 400, -59], [30, 590, -59])), [250, 480, -330]),
    part('Fourth slide', 'The longest loop, 1.8 meters: five half steps down.', slide(3, sleeve([-20, 300, Zv], [-20, 600, Zv]), sleeve([-72, 300, Zv], [-72, 600, Zv]), strut([-24, 470, Zv], [-68, 470, Zv]), strut([-76, 400, 60], [-104, 400, 46], 2.4)), [-380, 60, 420]),
    part('Main slide', 'Tunes the whole tuba. Water runs out at the key below.', group(pipeOf(main), open(main), sleeve([120, 86, Zv], [-18, 86, Zv]), sleeve([84, 186, Zv], [-18, 186, Zv]), strut([40, 94, Zv], [40, 178, Zv]), ferrule(main, .03), strut([176, 112, 60], [158, 118, 44], 2.4), key), [60, 0, 420]),
  ];

  const what = note => { const down = [1, 2, 3, 4].map(n => FINGERS[note - LOW].includes(n)), base = 22 - DOWN.reduce((t, d, i) => t + (down[i] ? d : 0), 0); return { down, partial: Math.round(2 ** ((note - base) / 12)), cm: ADD.reduce((t, a, i) => t + (down[i] ? a : 0), 0) }; };
  const goals = FINGERS.map((_, i) => what(LOW + i).down), go = movement(4, .11), hole = (n, sx, sy) => dot([Xv + sx * P, Yv[n] + sy * P, Zv]), pass = (n, a, c) => [hole(n, ...a), dot([Xv + (a[0] === c[0] ? a[0] * 6.3 * S : 0), Yv[n] + (a[1] === c[1] ? a[1] * 6.3 * S : 0), Zv]), hole(n, ...c)], UR = [1, 1], DR = [1, -1], UL = [-1, 1], DL = [-1, -1], cones = ['Inner branches', 'Top bow', 'Bottom bow', 'Bell'].map((name, i) => [name, piece(cone, cuts[i], cuts[i + 1])]);
  const play = {
    low: LOW, high: LOW + FINGERS.length - 1, middle: midi('Bb2'),
    act(note, t = 0) { const q = go(note == null ? null : goals[note - LOW], t); for (let i = 0; i < 4; i++) works[i].pull(q[i]); },
    wave(note) {
      const { down, partial } = what(note), way = [['Leadpipe', lead]];
      for (const n of four) way.push(...(down[n] ? [['Rotors', pass(n, UR, UL)], [`${NTH[n]} slide`, loops[n]], ['Rotors', pass(n, DL, DR)]] : [['Rotors', pass(n, UR, DR)]]), ...(n < 3 ? [['Valve casings', links[n]]] : []));
      way.push(['Main slide', main], ...cones); return way.map(([on, pts]) => ({ on, kind: 'closed', k: partial, pts: pts.map(turned), dir: turned([0, 0, 1]), size: .02 }));
    },
    say(note) { const { down, partial, cm } = what(note), n = [1, 2, 3, 4].filter((_, i) => down[i]), list = n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` : n[0]; return n.length ? `Valve${n.length > 1 ? 's' : ''} ${list}: the tube grows from 5.4 to ${((540 + cm) / 100).toFixed(1)} meters. This is partial ${partial}.` : `No valve: 5.4 meters of tube. This is partial ${partial}.`; },
  };
  return Object.assign(k.assembly({ id: 'tuba', name: meta.name, parts, dims: [.56, 1.06, .45] }), { play });
};
