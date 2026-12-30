// One cell of the tone generator of a console organ: two tonewheels on one shaft, the gears that turn them, and the motor. Measures in millimeters.
// Wheel about 2 inches (50.8), magnet 4 inches long and 1/4 inch thick with a sharp tip, one wheel at each side of the bakelite gear with springs between them:
// theory of operation of the B-3, 5-3 to 5-13 (b3world.com), and the service manual of the A-100. The distance of the two shafts (34) is read from fig. 11 of that manual.
// The depth of the teeth and the spread of the wheels along the shaft are estimates after photos, a little larger so that one can see them.
import { M, shade, sounding } from '../core/materials.js';
import { midi } from '../core/music.js';
import { cog, cord, GEARS, HIGHEST, LOWEST, mm, off, pivot, rod, spring, spun, TURNS, wheelOf } from './build/electromechanical.js';
import { across, disc, prism, round, slab } from './build/pianos.js';
const { sin, cos, PI, atan2, min, max } = Math;
export const meta = {
  id: 'tonewheel', name: 'The tonewheel',
  caption: 'A toothed wheel, a magnet and a coil make one pure tone. Press a key or a letter: the wheels change to those of this note and turn in slow motion.',
  view: {},
};

const AXIS = [0, 42], TILT = .28, FAR = 34, DRIVE = [-FAR * cos(TILT), AXIS[1] + FAR * sin(TILT)], R = 25.4, OUT = 10.5, WALL = 21, POINTS = 768, TEETH = 4 * 108;
const DEPTH = { 0: 0, 2: 3.2, 4: 2.9, 8: 1.7, 16: 1, 32: .7, 64: .5, 128: .34, 192: .27 }; // from the top to the bottom of a tooth
const LIFT = .42, SIDE = 80, TIP = R + .5, LONG = 101.6, FROM = 88, SPAN = 104, LINE = 460;

export default k => {
  const { group, many, cyl } = k, steel = M.steel, dark = shade(M.rosewood, -.12), lacquer = { ...M.varnish, tone: .72 };

  // The frame: a floor, a full wall behind, a wall in front that is cut away, and the outer wall that holds the magnets. The bearings are bronze.
  const seat = (z0, z1) => [[AXIS, 3], [DRIVE, 3]].map(([p, r]) => spun([...p, 0], 'z', [[r - .5, z0], [r + 2.6, z0], [r + 2.6, z1], [r - .5, z1]], M.bronze, 24)), up = p => [cos(LIFT) * p, AXIS[1] + sin(LIFT) * p];
  const post = ([x, y]) => [[x + 9, 14, 4], [x + 6.5, y - 4, 3], ...Array.from({ length: 11 }, (_, i) => [x + 6.5 * cos(i / 10 * PI), y + 6.5 * sin(i / 10 * PI)]), [x - 6.5, y - 4, 3], [x - 9, 14, 4]];
  const front = [[-50, 3], [SIDE, 3], [SIDE, 14], ...post(AXIS), ...post(DRIVE), [-50, 14]], back = [[-50, 3], [SIDE, 3], [SIDE, 66, 5], [-50, 66, 5]];
  const outer = across(round([[WALL + 1.5, 0], [WALL + 1.5, 56, 6], [1.5, 56, 3], [-3, 91, 6], [-WALL - 1.5, 91, 6], [-WALL - 1.5, 0]]), SIDE, SIDE + 1.6, M.lightGrey, [disc(OUT, AXIS[1], 3.3, 16), disc(-OUT, up(SIDE / cos(LIFT))[1], 3.7, 16)]);
  const frame = group(slab(-50, SIDE, 0, 3, -WALL - 1.5, WALL + 1.5, M.lightGrey), slab(-50, -12, 0, 3, WALL + 1.5, 68, M.lightGrey), prism(round(back), -WALL - 1.5, -WALL, M.lightGrey), prism(round(front), WALL, WALL + 1.5, M.lightGrey), outer, seat(-WALL - 4, -WALL + 1.2), seat(WALL - 1.2, WALL + 4));

  // The motor: an iron ring with two poles, a coil on each side, and a rotor with six poles.
  const [mx, my] = DRIVE, bore = Array.from({ length: 64 }, (_, i) => { const a = i / 64 * 2 * PI, side = Math.abs(cos(a)) > .86; return [mx + (side ? 17 : 13.6) * cos(a), my + (side ? 17 : 13.6) * sin(a)]; });
  const ringOf = [[mx - 25, my - 21], [mx + 25, my - 21], [mx + 25, my + 21], [mx - 25, my + 21]], winding = s => { const x = mx + s * 21; return spun([x, my, 57], 'y', [[3, -9.5], [8.6, -9.5], [9.2, -8], [9.2, 8], [8.6, 9.5], [3, 9.5]], M.copper, 24); };
  const motor = group(prism(ringOf, 50, 64, shade(M.iron, .12), [bore]), [1, -1].map(winding), many(cyl(mm(2.4), mm(2.4), mm(1.8), {}, 10).geometry.rotateX(PI / 2), [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [mm(mx + a * 21.5), mm(my + b * 17.5), mm(64)]), steel), slab(mx - 15, mx + 15, 3, my - 20.6, 51, 63, M.lightGrey));
  const star = Array.from({ length: 72 }, (_, i) => { const a = i / 72 * 2 * PI, c = Math.abs(((a * 6 / 2 / PI + .5) % 1) - .5) * 2; return [(c < .56 ? 12.8 : 8.6) * cos(a), (c < .56 ? 12.8 : 8.6) * sin(a)]; });

  // What turns: the shaft of the motor with its spring, the brass gear, the bakelite gear, and the two wheels on their own shaft.
  const shaft = pivot([...DRIVE, 0], rod([0, 0, -WALL - 6], [0, 0, 29], 2.4, steel), rod([0, 0, 41], [0, 0, 70], 2.4, steel), spun([0, 0, 0], 'z', [[2, 27], [4.6, 27], [4.6, 30], [2, 30]], steel), spun([0, 0, 0], 'z', [[2, 40], [4.6, 40], [4.6, 43], [2, 43]], steel), spring([0, 0], 29.5, 40.5, 4.4, .75, 7, shade(steel, -.12)), prism(star, 51, 63, shade(M.iron, .3)));
  const driver = cog(TEETH, 3, -2, 2, M.brass, shade(M.brass, -.08)), driven = cog(TEETH, 3, -1.6, 1.6, dark, dark), hub = (p, a, b, r, hint) => spun(p, 'z', [[2, a], [r, a], [r, b], [2, b]], hint, 24);
  const gearA = pivot([...DRIVE, 0], driver.node, hub([0, 0, 0], -5, 5, 5, M.brass)), gearB = pivot([...AXIS, 0], driven.node, hub([0, 0, 0], -2.4, 2.4, 6.4, dark));
  const wheel = z => { const w = cog(POINTS, 2, z - .9, z + .9, steel, lacquer), s = Math.sign(z); return { ...w, turn: pivot([...AXIS, 0], w.node, hub([0, 0, 0], z + (s > 0 ? .8 : -4), z + (s > 0 ? 4 : -.8), 4.4, steel)) }; }, first = wheel(OUT), second = wheel(-OUT);
  const axle = pivot([...AXIS, 0], rod([0, 0, -WALL - 6], [0, 0, WALL + 6], 2, steel)), coils = [1, -1].map(s => pivot([...AXIS, 0], spring([0, 0], s * 2, s * (OUT - 1.2), 7.4, .8, 5, shade(steel, -.1))));

  // A magnet is ground to an edge that lies along the teeth. x: the way from the shaft of the wheel. The second one leans, so a sleeve holds it in the wall.
  const bobbin = r => group(spun([0, 0, 0], 'x', [[3.2, 6], [r, 6], [r, 7.6], [3.2, 7.6]], dark, 24), spun([0, 0, 0], 'x', [[3.2, 7.6], ...Array.from({ length: 25 }, (_, i) => [r - 2 + (i % 2 ? .5 : 0), 7.6 + i * .58]), [3.2, 21.6]], M.copper, 24), spun([0, 0, 0], 'x', [[3.2, 21.6], [r, 21.6], [r, 23.2], [3.2, 23.2]], dark, 24));
  const magnetOf = () => group(prism([[0, 0], [5.5, -3.1], [5.5, 3.1]], -3.1, 3.1, shade(steel, -.2)), rod([5.4, 0, 0], [LONG, 0, 0], 3.175, shade(steel, -.2), 20)), screw = x => group(spun([x, 0, 0], 'x', [[3.1, 0], [6, 0], [6, 8], [3.1, 8]], M.brass, 20), rod([x + 4, 5, 0], [x + 4, 10, 0], 1.5, steel, 10), rod([x + 4, 9, 0], [x + 4, 11.5, 0], 2.6, steel, 12));
  const hold = SIDE + 1.6 - TIP, magnet = pivot([TIP, AXIS[1], OUT], magnetOf()), coil = pivot([TIP, AXIS[1], OUT], bobbin(9)), clamp = pivot([TIP, AXIS[1], OUT], screw(hold));
  const far = hold / cos(LIFT), other = group(magnetOf(), bobbin(8), spun([0, 0, 0], 'x', [[3.1, far - 3], [4.7, far - 3], [4.7, far + 8], [3.1, far + 8]], M.brass, 20), screw(far + 8), [-1.7, 1.7].map((z, i) => cord([[22.6, 5.4, z], [25, 5.6, z], [far + 8.2, 5.3, z]], .55, i ? M.white : M.black, 12, 6))); other.position.set(mm(up(TIP)[0]), mm(up(TIP)[1]), mm(-OUT)); other.rotation.z = LIFT;

  // Two wires bring the current to a terminal. The current itself is the line that runs away from it.
  const line = cord([[0, 0, 0], [SPAN / 2, 0, 0], [SPAN, 0, 0]], .8, M.grey, LINE, 6); line.geometry.translate(mm(FROM), mm(66), mm(OUT)); line.frustumCulled = false;
  const strip = group(slab(SIDE - 6, SIDE + 5, 56, 60, 4, 17, M.black), slab(SIDE - 3, SIDE + 3, 60, 71, 6, 15, M.black), rod([SIDE + 2.8, 66, OUT], [FROM, 66, OUT], 2.4, M.brass, 14), [7.6, 13.4].map((z, i) => cord([[TIP + 22.4, AXIS[1] + 6.4, z], [TIP + 27, AXIS[1] + 11, z], [SIDE - 14, 60 + i, z], [SIDE - 3, 65, z]], .7, i ? M.white : M.black, 30, 6))), current = group(line, rod([FROM + SPAN, 66, OUT], [FROM + SPAN + 1.6, 66, OUT], 1.6, M.brass));

  const part = (name, note, node, explode, more) => ({ name, note, node, explode: (Array.isArray(explode[0]) ? explode : [explode]).map(e => e.map(mm)), ...more }), H = 62;
  const parts = [
    part('Frame', 'Steel walls keep the magnetism of the next cell away. The front wall is cut away here.', frame, [0, 0, 0]),
    part('Motor', 'Runs in step with the power line: 20 turns in a second, all the time.', motor, [-14, 0, 62]),
    part('Drive shaft', 'Runs along the whole generator and carries 24 gears. A spring joins it to the motor.', shaft, [[0, 26, 0], [-52, 26, 0]], { turns: true }),
    part('Driving gear', 'Brass. There are twelve sizes, one for each note name.', gearA, [[0, 26, 0], [-52, 26, 0], [-52, H + 4, -14]], { turns: true }),
    part('Driven gear', 'Bakelite, an early plastic. Together with the brass gear it sets the speed of the wheels.', gearB, [0, H, 0], { turns: true }),
    part('Springs', 'Only they join the gear to the wheels, so the wheels turn smoothly.', coils[0], [[0, H, 0], [0, H, 24]], { n: 6 }),
    part('Springs', '', coils[1], [[0, H, 0], [0, H, -24]], { n: 6, call: false }),
    part('Tonewheel', 'Each tooth that passes the magnet makes one wave.', first.turn, [[0, H, 0], [0, H, 48]], { n: 7, turns: true }),
    part('Second wheel', 'It sits on the same shaft and makes another tone, up to four octaves away.', second.turn, [[0, H, 0], [0, H, -50]], { n: 8, turns: true }),
    part('Wheel shaft', 'Turns in two bearings of porous bronze that hold oil.', axle, [[0, H, 0], [0, H, 104]], { n: 9 }),
    part('Coil', 'When the magnetism in the rod changes, a weak current flows in this wire.', coil, [[14, 0, 0], [14, 0, 30]], { n: 10 }),
    part('Magnet', 'A steel rod with a sharp tip. It almost touches the wheel.', magnet, [84, 0, 0], { n: 11 }),
    part('Clamp', 'Holds the magnet at the right distance from the wheel.', clamp, [26, 0, 0], { n: 12 }),
    part('Second pickup', 'The magnet and the coil of the second wheel.', other, [66 * cos(LIFT), 66 * sin(LIFT), 0], { n: 13 }),
    part('Terminal', 'From here the current goes to the keys.', strip, [10, 34, 26], { n: 14 }),
    part('Current', 'The current as a line. More waves in the line mean a higher note.', current, [34, 34, 26], { n: 15 }),
  ];

  // Points of the edges. A wheel has round teeth, and its first tooth looks at the magnet.
  const rounded = (teeth, at) => { const a = DEPTH[teeth] / 2; return (i, q) => { const u = i / POINTS * 2 * PI, r = R - a + a * cos(teeth * (u - at)); q[0] = r * cos(u); q[1] = r * sin(u); }; };
  const toothed = (n, r, m, at) => (i, q) => { const t = min(n - 1, i >> 2), c = i >> 2 < n ? i & 3 : 3, u = at + (t + [-.27, -.13, .13, .27][c]) / n * 2 * PI, h = c === 1 || c === 2 ? r + m : r - 1.15 * m; q[0] = h * cos(u); q[1] = h * sin(u); };
  // The gears touch on the line between the two shafts: a tooth of one is in a gap of the other there.
  const toDrive = atan2(DRIVE[1] - AXIS[1], DRIVE[0] - AXIS[0]), gears = pair => { const [a, b] = GEARS[pair], m = FAR / (a + b); driver.shape(toothed(a, 2 * m * a / 2, m * .95, toDrive + PI + PI / a)); driven.shape(toothed(b, m * b, m * .95, toDrive)); };
  let set = null; const dress = w => { const id = w.teeth * 100 + w.pair; if (id === set) return; if (set == null || set % 100 !== w.pair) gears(w.pair); set = id; first.shape(rounded(w.teeth, 0)); second.shape(rounded(w.mate, LIFT)); const s = max(.78, 1.12 - .045 * Math.log2(w.teeth)); coil.scale.set(1, s, s); };
  const flat = line.geometry.attributes.position, y0 = Float32Array.from({ length: flat.count }, (_, i) => flat.getY(i)), along = Float32Array.from({ length: flat.count }, (_, i) => (flat.getX(i) - mm(FROM)) / mm(SPAN));
  /** Turns of the motor in one second of the drawing: slow enough that the eye can follow the teeth. */
  const pace = w => min(.2, 5 / w.teeth), waves = w => 1.5 * (w.teeth * w.drive / w.driven) ** .5; // the line has room for few waves only, so their number grows more slowly than the pitch
  const home = wheelOf(midi('A4'));
  const play = {
    low: LOWEST, high: HIGHEST, middle: midi('A4'),
    act(note, t = 0) {
      const w = note == null ? home : wheelOf(note), motorAt = note == null ? 0 : 2 * PI * pace(w) * t, wheelAt = motorAt * w.drive / w.driven, full = note == null ? 0 : min(1, t / .12); dress(w); sounding(line, note != null);
      shaft.rotation.z = gearA.rotation.z = -motorAt; for (const o of [gearB, first.turn, second.turn, axle, ...coils]) o.rotation.z = wheelAt;
      const n = waves(w), phase = w.teeth * wheelAt; for (let i = 0; i < flat.count; i++) { const u = along[i]; flat.setY(i, y0[i] + full * min(1, u * 14, (1 - u) * 14) * .0085 * sin(phase - 2 * PI * n * u)); } flat.needsUpdate = true;
    },
    say(note) { const w = wheelOf(note), c = off(note); return `${w.teeth} teeth. Gears with ${w.drive} and ${w.driven} teeth turn the wheel ${w.turns.toFixed(1)} times in a second, so ${w.f.toFixed(1)} teeth pass the magnet. ${Math.abs(c) < .05 ? `That is ${Math.abs(c) < .001 ? 'exactly' : 'as good as'} in tune.` : `That is ${Math.abs(c).toFixed(1)} hundredths of a half step too ${c > 0 ? 'high' : 'low'}.`} You see it ${Math.round(TURNS / pace(w))} times slower.`; },
  };
  play.act(null); return Object.assign(k.assembly({ id: meta.id, name: meta.name, parts, dims: [.26, .1, .1] }), { play });
};
