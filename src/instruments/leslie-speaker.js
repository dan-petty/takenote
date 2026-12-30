// A cabinet with two turning mouths for the sound of an organ, after the types 122 and 147. Millimeters. The side that is open looks to the front here, because the works are there.
// Case 41 x 29 x 20.5 inches, bass speaker of 15 inches, driver, crossover at 800 Hz, rotors and motors: HammondWiki, Leslie Speaker. The other measures are read from photos of a 122 in a workshop.
import { M, shade } from '../core/materials.js';
import { hz } from '../core/music.js';
import { cord, mm, pivot, rod, spun } from './build/electromechanical.js';
import { across, disc, level, prism, round, slab as S } from './build/pianos.js';
import { skin } from './build/shapes.js';
const { sin, cos, PI, atan2, acos, sqrt, exp, max } = Math;
export const meta = {
  id: 'leslie-speaker', name: 'Leslie speaker',
  caption: 'A speaker that sends the sound of an organ around the room: a horn turns above, a drum turns below. Press a key and see them run up. The back is off, so that you can look in.',
  view: { az: .45, pol: 1.25 },
};

const W = 368, D = 260, BOARD = 19, IN = W - BOARD, FLOOR = 40, LOW = 385, HIGH = 845, LID = 1022, X = 108, MX = -178, MZ = 44, R = 205, MOUTH = 205, TILT = .25;
// Turns in a minute, slow and fast (HammondWiki, Leslie Rotation Speed; Wikipedia), and the seconds that a rotor needs to run up: the same numbers as in the sound of the page.
const SPLIT = 800, HORN = [50, 400, .35], DRUM = [40, 340, 1.6];
/** How far a rotor has turned t seconds after the key. It starts slow, and after .35 seconds the fast motor takes over. */
const turned = ([slow, fast, tau], t) => { const u = max(0, t - .35); return (slow * t + (fast - slow) * (u - tau * (1 - exp(-u / tau)))) / 60 * 2 * PI; };

/** A belt around wheels [x, z, radius, side] in a plane. side -1: the wheel presses on the belt from outside. */
function belt(wheels, y, r, hint) {
  const n = wheels.length, out = wheels.map(([x, z, a, s], i) => { const [u, w, b, q] = wheels[(i + 1) % n], dx = u - x, dz = w - z; return atan2(dz, dx) - acos((a * s - b * q) / Math.hypot(dx, dz)); });
  const pts = wheels.flatMap(([x, z, a, s], i) => { const from = out[(i + n - 1) % n]; let way = out[i] - from; while (way * s < 0) way += s * 2 * PI; while (way * s > 2 * PI) way -= s * 2 * PI; return Array.from({ length: 13 }, (_, j) => { const g = from + way * j / 12; return [x + s * a * cos(g), y, z + s * a * sin(g)]; }); });
  return cord([...pts, pts[0]], r, hint, 220, 6);
}

export default k => {
  const { many, box } = k, group = (...c) => k.group(...c.flat(3)), both = f => [-1, 1].map(f), wood = shade(M.walnut, .22), dark = shade(M.walnut, .1), pale = M.boxwood, tin = shade(M.steel, -.14);
  const slot = (a, b, y) => [...Array.from({ length: 9 }, (_, i) => [a + 13 - 13 * sin(i / 8 * PI), y + 13 * cos(i / 8 * PI)]), ...Array.from({ length: 9 }, (_, i) => [b - 13 + 13 * sin(i / 8 * PI), y - 13 * cos(i / 8 * PI)])];
  const UP = [950, 900], DOWN = [290, 236, 182, 128];

  // The case: walnut boards with slots, where the sound comes out.
  const front = prism([[-IN, 76], [IN, 76], [IN, LID - 1], [-IN, LID - 1]], -D, -D + BOARD, wood, [...UP.flatMap(y => [slot(-305, -8, y), slot(8, 305, y)]), ...DOWN.map(y => slot(-305, 305, y))]);
  const sides = group(both(s => group(across([[-D + 24, 76], [D - 24, 76], [D - 24, LID - 1], [-D + 24, LID - 1]], s > 0 ? IN : -W, s > 0 ? W : -IN, wood, [...UP, ...DOWN].map(y => slot(-196, 196, y))), both(q => S(s > 0 ? IN : -W, s > 0 ? W : -IN, 76, LID - 1, q > 0 ? D - 23.4 : -D, q > 0 ? D : -D + 23.4, dark)))));
  const crown = [[-D - 2, LID - 16], [D + 2, LID - 16], [D + 8, LID - 4, 4], [D + 8, LID + 4], [D + 14, LID + 10, 3], [D + 14, LID + 19, 4], [-D - 14, LID + 19, 4], [-D - 14, LID + 10, 3], [-D - 8, LID + 4], [-D - 8, LID - 4, 4]];
  const top = group(S(-W - 14, W + 14, LID, LID + 19, -D - 14, D + 14, wood), both(s => across(round(crown.filter(p => p[1] < LID + 5)), s > 0 ? W + .5 : -W - 8, s > 0 ? W + 8 : -W - .5, dark)), S(-W, W, LID - 16, LID - .5, -D - 8, -D - .5, dark), S(-IN + 1, IN - 1, LID - 22, LID - .5, D - 24, D - 4, wood));
  const base = group(S(-W + 4.4, W - 4.4, FLOOR - 19, FLOOR, -D + 4.4, D, pale), both(s => S(s > 0 ? W - 4 : -W - 10, s > 0 ? W + 10 : -W + 4, 0, 74, -D - 10, D, wood)), S(-W + 4, W - 4, 0, 74, -D - 10, -D + 4, wood), S(-W + 4.4, W - 4.4, 0, FLOOR - 19.4, D - 20, D - 1, wood));
  const shelf = (y, holes) => group(level([[-IN + .6, -D + BOARD + .6], [IN - .6, -D + BOARD + .6], [IN - .6, D - 6], [-IN + .6, D - 6]], y, y + BOARD, pale, holes));
  const upper = group(shelf(HIGH, [disc(X, 0, 19, 24), disc(MX, MZ, 13, 16)]), prism([[X - 120, HIGH - .5], [X + 120, HIGH - .5], [X + 20, HIGH - 128], [X - 20, HIGH - 128]], -D + BOARD + 1, -D + BOARD + 17, pale)), lower = shelf(LOW, [disc(X, 0, 168, 64), disc(MX, MZ, 13, 16)]);

  // The horn: black, with two mouths. Only one is open to the driver, the other keeps the balance.
  const bell = plug => {
    const at = i => 6 + (MOUTH - 6) * i / 14, r = s => 15 + 40 * ((s - 6) / (MOUTH - 6)) ** 2.1, outer = Array.from({ length: 15 }, (_, i) => [r(at(i)), at(i)]), deep = plug ? 9 : 4;
    const arm = group(spun([0, 0, 0], 'x', [[0, 6], ...outer, [57.5, MOUTH + 1], [57.5, MOUTH + 4], [53, MOUTH + 4], ...outer.slice(deep, 14).reverse().map(([q, s]) => [q - 3.5, s + 2]), [0, at(deep) + 2]], M.black, 40), spun([0, 0, 0], 'x', [[0, 193], [6, 197], [15, 208], [30, 218], [53, 225], [53, 228], [28, 222], [12, 213], [0, 206]], M.black, 40), [0, 1, 2].map(i => { const a = i / 3 * 2 * PI + PI / 2; return rod([MOUTH + 2, 55 * sin(a), 55 * cos(a)], [226, 50 * sin(a), 50 * cos(a)], 2, M.black, 8); }));
    arm.rotation.z = TILT; arm.position.y = mm(893); return arm;
  };
  // Hub and collar are round, so they stand still in the drawing, and the labels can point at them.
  const hub = pivot([X, 0, 0], spun([0, 0, 0], 'y', [[17, 866], [78, 866], [82, 868], [77, 874], [82, 880], [78, 883], [40, 884], [32, 890], [26, 900], [23, 912], [0, 914], [0, 904], [17, 900]], shade(M.black, .06), 44));
  const collar = pivot([X, 0, 0], spun([0, 0, 0], 'y', [[27, 876], [35, 876], [35, 908], [27, 908]], M.black, 36)), horn = pivot([X, 0, 0], bell(false)), other = bell(true), dummy = pivot([X, 0, 0], k.turn(other, 0, PI, 0));
  const driver = group(spun([X, 0, 0], 'y', [[0, 762], [56, 762], [64, 768], [64, 806], [58, 812], [46, 814], [46, 828], [64, 830], [64, HIGH - .5], [15, HIGH - .5], [15, 888], [11, 888], [11, 820], [0, 820]], shade(M.iron, .12), 40), [0, 1, 2, 3].map(i => { const a = (i + .5) * PI / 2; return spun([X + 55 * cos(a), 0, 55 * sin(a)], 'y', [[0, 823], [5, 823], [5, 829.6], [0, 829.6]], M.brass, 6); }), both(s => rod([X + s * 14, 786, 63], [X + s * 14, 786, 74], 3, M.brass, 8)));

  // Two motors sit on one shaft: a small one for slow, a big one for fast. Their pulley has three steps. reach: how much longer the shaft is than that of the horn motors.
  const motor = reach => { const eight = (r, y0, y1, hint) => level(Array.from({ length: 8 }, (_, i) => { const a = (i + .5) * PI / 4; return [r * cos(a), r * sin(a)]; }), y0, y1, hint), step = [[0, 172], [9, 172], [9, 177.6], [12, 178], [12, 185.6], [16, 186], [16, 194], [0, 194]].map(([q, y]) => [q, y + reach]);
    return group(eight(36, 6, 16, tin), S(-32, 32, 16.4, 34, -27, 27, M.iron), eight(36, 34.4, 44, tin), spun([0, 0, 0], 'y', [[0, 0], [4, 0], [4, 52], [27, 52.4], [27, 58], [0, 58]], M.rubber, 28), eight(47, 64, 76, tin), S(-42, 42, 76.4, 104, -36, 36, M.iron), eight(47, 104.4, 116, tin), S(-30, 30, 80, 101, 36.3, 44, M.copper), both(s => S(s * 48 - 5, s * 48 + 5, 90, 150, -12, 12, M.steel)), both(s => S(s * 60 - 16, s * 60 + 16, 144, 151, -14, 14, M.rubber)), rod([0, 116, 0], [0, 172 + reach, 0], 4, M.steel, 12), spun([0, 0, 0], 'y', step, M.brass, 24)); };
  const hornMotors = group(pivot([MX, HIGH - 152, MZ], motor(0)), S(MX - 88, MX - 78, HIGH - 168, HIGH - 1, -30, 118, pale), S(MX + 78, MX + 88, HIGH - 168, HIGH - 1, -30, 118, pale), S(MX - 88, MX + 88, HIGH - 178, HIGH - 168.4, -30, 118, pale));
  const down = motor(30); down.rotation.x = PI; const drumMotors = pivot([MX, LOW + BOARD + 152, MZ], down);
  const idler = [-62, 98, 17], hornBelt = group(belt([[X, 0, 80, 1], [...idler, -1], [MX, MZ, 14, 1]], 874, 2.6, M.leather), spun([idler[0], 0, idler[1]], 'y', [[4, 867], [17, 867], [15, 874], [17, 881], [4, 881]], M.nickel, 24), rod([idler[0], HIGH + BOARD, idler[1]], [idler[0], 886, idler[1]], 4, M.steel, 10), S(idler[0] - 14, idler[0] + 30, HIGH + BOARD + .2, HIGH + BOARD + 2, idler[1] - 10, idler[1] + 10, M.steel));
  const drumBelt = belt([[X, 0, 78, 1], [MX, MZ, 14, 1]], 344, 2.6, M.leather);

  // The coils keep high tones away from the bass speaker, the capacitors keep low tones away from the horn.
  const coil = (x, y) => [spun([x, y, 0], 'z', [[13, -222], [31, -222], [31, -219], [13, -219]], shade(M.cork, .1), 32), spun([x, y, 0], 'z', [[13, -218.6], [28, -218.6], [28, -200], [13, -200]], M.copper, 32), spun([x, y, 0], 'z', [[8, -199.6], [31, -199.6], [31, -197], [8, -197]], shade(M.cork, .1), 32)];
  const crossover = group(S(-92, 108, 604, 736, -D + BOARD + 1, -223, shade(pale, -.2)), coil(-46, 703), coil(-46, 637), both(s => group(rod([14, 670 + s * 26, -204], [84, 670 + s * 26, -204], 17, M.lightGrey, 24), both(q => rod([49 + q * 35, 670 + s * 26, -204], [49 + q * 48, 670 + s * 26, -204], 1.6, M.copper, 6))))); crossover.position.y = -mm(24);

  // The bass speaker lies on its face and blows down through the board.
  const flange = LOW + BOARD, cone = spun([X, 0, 0], 'y', [[162, flange - 3], [34, flange + 74], [34, flange + 78], [165, flange + .5]], shade(M.leather, .04), 48), cap = spun([X, 0, 0], 'y', [[0, flange + 52], [18, flange + 57], [34, flange + 73], [0, flange + 73]], M.black, 28);
  // The basket: a ring below, a collar above, and eight arms between that get wider at both ends.
  const ARM = [[166, 25, 96], [158, 31, 66], [146, 40, 50], [128, 53, 42], [108, 67, 36], [96, 75.5, 40], [88, 81, 58]], arm = i => skin(ARM.map(([r, y, w]) => [2, -2].flatMap(q => [-2, -1, 0, 1, 2].map(j => { const a = (i + .5) / 8 * 2 * PI + Math.sign(q) * j * w / 4 / r; return [X + (r + q * .6) * cos(a), flange + y + q, (r + q * .6) * sin(a)].map(mm); }))), M.iron, { around: true, ends: true });
  const moving = group(cone, cap), bass = group(spun([X, 0, 0], 'y', [[164, flange + .3], [190, flange + .3], [190, flange + 6], [181, flange + 11], [167, flange + 27], [163, flange + 24], [172, flange + 10], [164, flange + 6]], M.iron, 56), Array.from({ length: 8 }, (_, i) => arm(i)), spun([X, 0, 0], 'y', [[36, flange + 85], [84, flange + 80], [90, flange + 79], [90, flange + 83], [80, flange + 93], [36, flange + 93]], M.iron, 48), moving, spun([X, 0, 0], 'y', [[0, flange + 93.4], [76, flange + 93.4], [76, flange + 104], [66, flange + 104.4], [66, flange + 138], [60, flange + 146], [0, flange + 146]], shade(M.iron, .16), 40), Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 2 * PI; return spun([X + 183 * cos(a), 0, 183 * sin(a)], 'y', [[0, flange + 6], [5, flange + 6], [5, flange + 12], [0, flange + 12]], M.steel, 6); }));
  const bridge = group(S(X - 186, X + 186, LOW - 14, LOW - .6, -17, 17, tin), spun([X, 0, 0], 'y', [[6.5, LOW - 27], [17, LOW - 27], [17, LOW - 14.4], [6.5, LOW - 14.4]], M.bronze, 24));

  // The drum: open above, and a bent board leads the sound out through the gap in its wall.
  const GAP = 1.25, arc = (r, a, b, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const g = a + (b - a) * i / n; return [r * cos(g), r * sin(g)]; }), Y0 = 56, Y1 = 322, hide = shade(M.grey, -.12), wide = q => sqrt(max(0, 196 ** 2 - q * q));
  const scoop = skin(Array.from({ length: 25 }, (_, i) => { const a = i / 24 * PI / 2, x = -188 + 376 * (1 - cos(a)), y = Y1 - 13 - (Y1 - Y0 - 32.6) * sin(a), w = max(30, wide(x)), nx = -cos(a) * 7, ny = -sin(a) * 7; return [[x, y, -w], [x, y, w], [x + nx, y + ny, w], [x + nx, y + ny, -w]].map(p => p.map(mm)); }), pale, { around: true, ends: true });
  const drum = pivot([X, 0, 0], level(disc(0, 0, R, 72), Y0, Y0 + 12, hide), level(disc(0, 0, R, 72), Y1 - 12, Y1, hide, [disc(0, 0, 178, 64)]), level([...arc(R, GAP, 2 * PI - GAP), ...arc(R - 8, 2 * PI - GAP, GAP)], Y0 + 12.4, Y1 - 12.4, hide), scoop, rod([0, FLOOR, 0], [0, LOW - 16, 0], 6, M.steel, 16), spun([0, 0, 0], 'y', [[6, 336], [76, 336], [80, 338], [75, 344], [80, 350], [76, 352], [26, 352], [24, 356], [6, 356]], shade(M.black, .06), 44));

  // The amplifier stands on the floor. Its two big tubes give 40 watts.
  const AX = -252, tube = (x, z, r, h) => group(spun([x, 0, z], 'y', [[0, 103], [r * .95, 103], [r * .95, 118], [0, 118]], M.black, 24), spun([x, 0, z], 'y', [[0, 118.3], [r * .8, 118.3], [r, 124], [r, 103 + h - r], [r * .72, 103 + h - r * .3], [0, 103 + h]], shade(M.white, -.06), 24), spun([x, 0, z], 'y', [[r * 1.02, 126], [r * 1.02, 132], [0, 132], [0, 126]], tin, 24)), bellEnd = (x, z, w, h, d) => group(S(x - w, x + w, 103, 103 + h, z - d, z + d, M.iron), both(s => S(x - w + 5, x + w - 5, 108, 98 + h, z + s * (d + 7) - 6.8, z + s * (d + 7) + 6.8, M.black)));
  const amp = group(S(AX - 84, AX + 84, 48, 103, -212, 196, M.lightGrey), both(s => S(AX + s * 74 - 10, AX + s * 74 + 10, FLOOR, 48, -200, 184, M.rubber)), bellEnd(AX - 34, -148, 38, 86, 24), bellEnd(AX + 42, -148, 30, 70, 22), tube(AX - 40, -36, 26, 128), tube(AX + 34, -36, 26, 128), spun([AX - 44, 0, 60], 'y', [[0, 103], [19, 103], [19, 190], [0, 190]], M.steel, 24), tube(AX + 12, 62, 12, 58), tube(AX + 52, 62, 12, 58), tube(AX + 12, 118, 12, 58), many(box(mm(24), mm(9), mm(18), {}), both(s => both(q => [mm(AX - 46 + s * 18), mm(103), mm(132 + q * 14)])).flat(), M.black),
    spun([AX - 46, 76, 0], 'z', [[0, 196], [20, 196], [20, 201], [0, 201]], M.black, 24), spun([AX + 4, 76, 0], 'z', [[0, 196], [14, 196], [12, 212], [0, 212]], M.black, 20), spun([AX + 48, 76, 0], 'z', [[7, 196], [13, 196], [13, 203], [7, 203]], M.nickel, 20));

  const parts = [
    { name: 'Top', note: 'It keeps the horn inside.', node: top, explode: [0, .3, -.2] },
    { name: 'Front board', note: 'Its slots let the sound out.', node: front, explode: [0, 0, -.6] },
    { name: 'Sides', note: 'They have slots too.', node: sides, explode: [0, 0, -.2] },
    { name: 'Base', note: 'It carries the drum and the amplifier.', node: base, explode: [0, -.1, -.2] },
    { name: 'Upper shelf', note: 'The driver hangs below it.', node: upper, explode: [0, .13, 0] },
    { name: 'Lower shelf', note: 'It has a hole for the bass.', node: lower, explode: [0, 0, 0] },
    { name: 'Horn', note: 'This mouth sends out the high tones.', node: group(hub, horn), aim: hub, explode: [-.3, .55, .75] },
    { name: 'Dummy horn', note: 'It is closed and only keeps the balance.', node: group(collar, dummy), aim: collar, explode: [-.3, .72, .75] },
    { name: 'Horn belt', note: 'A small extra wheel keeps it tight.', node: hornBelt, explode: [-.3, .43, .75] },
    { name: 'Treble driver', note: 'It sends the high tones up into the horn.', node: driver, explode: [-.3, .33, .75] },
    { name: 'Horn motors', note: 'One slow and one fast.', node: hornMotors, explode: [-.52, .3, .75] },
    { name: 'Crossover', note: 'It splits the sound at 800 Hz.', node: crossover, explode: [-.4, .05, .85] },
    { name: 'Bass speaker', note: 'It is 38 cm wide and looks down.', node: bass, explode: [-.3, .19, .75] },
    { name: 'Bearing bar', note: 'It holds the shaft of the drum.', node: bridge, explode: [-.3, .1, .75] },
    { name: 'Drum motors', note: 'Also one slow and one fast.', node: drumMotors, explode: [-.55, .06, .75] },
    { name: 'Drum belt', note: 'It turns the pulley.', node: drumBelt, explode: [-.3, .02, .75] },
    { name: 'Drum', note: 'Its scoop throws the bass around.', node: drum, explode: [-.3, -.1, .75], turns: true },
    { name: 'Amplifier', note: 'It has tubes and gives 40 watts.', node: amp, explode: [-.6, -.1, .75] },
  ];

  const HORN0 = PI + .35, DRUM0 = -1.3; horn.rotation.y = dummy.rotation.y = HORN0; drum.rotation.y = DRUM0;
  const play = {
    low: 36, high: 96, middle: 60,
    act(note, t) {
      const a = note == null ? 0 : turned(HORN, t), b = note == null ? 0 : turned(DRUM, t);
      horn.rotation.y = dummy.rotation.y = HORN0 + a; drum.rotation.y = DRUM0 - b;
      moving.position.y = note != null ? mm(4) * sin(t * 2 * PI * 5) * Math.min(1, t * 4) : 0;
    },
    rings: note => (hz(note) < SPLIT ? ['Horn', 'Drum'] : ['Horn']),
    say(note) {
      const f = hz(note), n = Math.ceil(SPLIT / f);
      return `${f < SPLIT ? `The drum takes this tone, and the horn takes its overtones from number ${n}` : 'All of it goes up to the horn'}. At full speed the horn turns ${(HORN[1] / 60).toFixed(1)} times in a second and the drum ${(DRUM[1] / 60).toFixed(1)} times.`;
    },
  };
  return Object.assign(k.assembly({ id: 'leslie-speaker', name: meta.name, parts, dims: [mm(2 * W + 28), mm(LID + 19), mm(2 * D + 28)] }), { play });
};
