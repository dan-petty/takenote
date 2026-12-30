// Theremin, the RCA model AR-1264 of 1929, built from two makers. Measures in millimeters, y from the floor.
// Read: total height 1626, cabinet 1181 high, 483 wide (800 with the loop), 305 deep (RCA service notes). Floor to box 559, front panel 254, desk 368 along its slope, 83 deep at the top (measured by a restorer, thereminvox.com).
// The coils, the chassis and the power unit follow figures 1 to 3 and 6 of the service notes and figures 1 and 3 of the manual. Their sizes are scaled from these pictures.
import * as T from 'three';
import { M, shade } from '../core/materials.js';
import { hz, midi } from '../core/music.js';
import { tube, turned, wound } from './build/radio.js';
import { pipe, skin, smooth } from './build/shapes.js';
export const meta = {
  id: 'theremin', name: 'Theremin',
  caption: 'Nobody touches it. Press a key or a letter: one hand moves to the place of the note, and the other hand lets the sound out.',
  view: { target: [0, .8, 0], height: 1.75 },
};

const mm = v => v / 1000, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = u => { const v = clamp(u); return v * v * (3 - 2 * v); };
const W = 483, BACK = -152.5, FRONT = 152.5, STAND = 559, BOX = 634, TOP = 1181, LIP = BOX + 254, NECK = BACK + 83, ROD = [205, -112], ROD_TOP = 1626, LOOP = 1092, SHELF = 802, BEAT = 172000;

/**
 * How far the hand is from the rod. The hand adds 1 / ln(4 x / d) to the charge that the rod can hold (Skeldon and others, 1998; d: the rod, 11 mm thick), and the pitch follows this.
 * Two points are from the service notes: no tone with the arm drawn back to the shoulder, about 610 mm, and 1400 Hz at one inch.
 */
const pull = x => 1 / Math.log(4 * x / 11.1), FAR = pull(610), NEAR = pull(25.4), reach = f => 11.1 / 4 * Math.exp(1 / (FAR + (NEAR - FAR) * f / 1400));

export default k => {
  const { group, at, box, cyl, turn, many, washer } = k, real = o => { const g = group(o); g.scale.setScalar(.001); return g; };
  const wood = shade(M.walnut, .1), dark = shade(M.walnut, -.06), block = (w, h, d, x, y, z, hint) => at(box(w, h, d, hint), x, y, z);

  // The cabinet is one shell: up the back, over the top, down the desk, down the front. Its long edges are round.
  const corner = (p, c, q, r) => { const a = [p[0] - c[0], p[1] - c[1]], b = [q[0] - c[0], q[1] - c[1]], la = Math.hypot(...a), lb = Math.hypot(...b), A = [c[0] + a[0] / la * r, c[1] + a[1] / la * r], B = [c[0] + b[0] / lb * r, c[1] + b[1] / lb * r]; return Array.from({ length: 7 }, (_, i) => { const t = i / 6, s = 1 - t; return [0, 1].map(j => s * s * A[j] + 2 * s * t * c[j] + t * t * B[j]); }); };
  const path = [[BACK, BOX + 1], ...corner([BACK, BOX], [BACK, TOP], [NECK, TOP], 22), ...corner([BACK, TOP], [NECK, TOP], [FRONT, LIP], 20), ...corner([NECK, TOP], [FRONT, LIP], [FRONT, BOX], 7), [FRONT, BOX + 1]];
  const inward = path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
  const EDGE = 11, across = [...Array.from({ length: 6 }, (_, i) => i / 5 * Math.PI / 2).map(a => [-W / 2 + EDGE - EDGE * Math.cos(a), EDGE - EDGE * Math.sin(a)]), ...Array.from({ length: 6 }, (_, i) => (1 - i / 5) * Math.PI / 2).map(a => [W / 2 - EDGE + EDGE * Math.cos(a), EDGE - EDGE * Math.sin(a)])];
  const shell = (drop, x0 = 1) => path.map(([z, y], i) => across.map(([x, d]) => [x * x0, Math.max(BOX + 1, y + inward[i][1] * (d + drop)), z + inward[i][0] * (d + drop)]));
  const side = s => { const pts = path.map(([z, y], i) => [z + inward[i][0] * EDGE, Math.max(BOX + 1, y + inward[i][1] * EDGE)]), m = k.extrude(pts.map(([z, y]) => [-z, y]), 12, wood); m.geometry.rotateY(Math.PI / 2); return at(m, s * (W / 2 - 6), 0, 0); };
  const slope = Math.atan2(TOP - LIP, FRONT - NECK), ledge = turn(group(at(k.slab(W - 26, 9, 34, 5, dark), 0, 0, 13), at(k.slab(W - 26, 17, 7, 3, dark), 0, 0, 27)), Math.PI / 2 - slope, 0, 0);
  const tray = (y, w, d, h, r, hint) => at(k.slab(w, h, d, r, hint), 0, y, 0), cabinet = group(skin(shell(0).slice(6), wood), side(1), side(-1), tray(BOX, W - 22, 290, 10, 2, dark), at(ledge, 0, LIP + 12, FRONT - 8), tray(BOX - 7, W + 7, 312, 7, 12, dark), ...[-1, 1].map(s => block(10, 16, 270, s * (W / 2 - 17), SHELF - 17, -8, dark)));

  // The stand: an apron with four legs that get thinner on their inner sides.
  const leg = (sx, sz) => { const g = new T.BoxGeometry(44, BOX - 8, 44, 1, 1, 1).translate(0, (BOX - 8) / 2, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 1) p.setXYZ(i, sx * 9 + p.getX(i) * .52, 0, sz * 9 + p.getZ(i) * .52); g.computeVertexNormals(); return at(k.mesh(g, wood), sx * (W / 2 - 24), 0, sz * (FRONT - 24)); };
  const rail = (w, d, x, z) => block(w, BOX - 8 - STAND, d, x, STAND, z, wood), stand = group([-1, 1].flatMap(x => [-1, 1].map(z => leg(x, z))), rail(W - 92, 18, 0, FRONT - 15), rail(W - 92, 18, 0, BACK + 15), rail(18, 217, W / 2 - 15, 0), rail(18, 217, 15 - W / 2, 0));

  // Two doors close the back. They swing open while the instrument comes apart.
  const door = s => { const w = W / 2 - 13, g = group(block(w, TOP - BOX - 38, 11, -s * w / 2, 0, 0, wood), block(w - 34, TOP - BOX - 72, 2, -s * w / 2, 17, 7, dark), many(cyl(3.5, 3.5, 44, {}, 12), [[0, 60, -5], [0, 410, -5]], M.brass), at(turn(cyl(5, 7, 14, M.brass, 16), -Math.PI / 2, 0, 0), -s * (w - 18), 250, -5)); return at(g, s * (W / 2 - 13), BOX + 12, BACK + 5); }, doors = [door(1), door(-1)];

  const rod = group(at(turned([[0, 0], [5.6, 0], [5.6, 438], [4.6, 443], [0, 445]], M.nickel), 0, TOP, 0), at(turned([[0, 0], [17, 0], [17, 3], [10, 7], [9, 15], [5.6, 17], [0, 17]], M.nickel), 0, TOP - .6, 0)); rod.position.set(ROD[0], 0, ROD[1]);
  // Rod and loop were plated with nickel; the other fittings have the color of old bronze.
  // The loop: a straight leg at the back, and one that swings out to the front like a spoon.
  const zB = -122, zF = -66, x0 = -W / 2 + 4, bend = [[x0, LOOP, zB], [-300, LOOP, zB], [-400, LOOP, zB - 1], [-480, LOOP, zB - 2], [-535, LOOP, zB + 8], [-567, LOOP, zB + 34], [-580, LOOP, zB + 70], [-567, LOOP, zB + 108], [-530, LOOP, zB + 136], [-470, LOOP, zB + 146], [-410, LOOP, zB + 134], [-368, LOOP, zB + 104], [-338, LOOP, zB + 72], [-306, LOOP, zF + 1], [-280, LOOP, zF], [x0, LOOP, zF]];
  const loop = group(pipe(smooth(bend, 120), 5, M.nickel, { sides: 12 }), [zB, zF].map(z => at(turn(turned([[0, 0], [12, 0], [12, 3], [9, 6], [9, 14], [5, 17], [0, 17]], M.nickel), 0, 0, Math.PI / 2), -W / 2 + .4, LOOP, z)));

  // The controls. In the oval window: volume, a lamp, pitch. At the right: the two switches.
  const knob = (r, h, hint) => turn(turned([[0, 0], [r, 0], [r, h * .55], [r * .8, h], [0, h]], hint, 24), Math.PI / 2, 0, 0), stadium = (w, h) => { const o = [], r = h / 2; for (const s of [1, -1]) for (let i = 0; i <= 12; i++) { const a = (i / 12 - .5) * Math.PI; o.push([s * (w / 2 - r + r * Math.cos(a)), s * r * Math.sin(a)]); } return o; };
  const plate = k.extrude(stadium(134, 56), 6, M.bronze, [stadium(116, 40)]), panel = group(plate, at(k.extrude(stadium(117, 41), 1.4, M.hollow), 0, 0, -1), [-34, 34].map(x => at(knob(12, 20, M.black), x, 0, 0)), at(knob(6, 9, M.gold), 0, 0, 0), [-28, 28].map(x => at(turn(cyl(9, 9, 2, M.brass, 24), Math.PI / 2, 0, 0), x, -42, -1.6)), [[282, 34], [282, -92]].map(([x, y]) => group(at(turn(cyl(13, 13, 2.4, M.brass, 24), Math.PI / 2, 0, 0), x, y, -2), at(knob(7.5, 22, M.brass), x, y, 0)))); panel.position.set(-76, 826, FRONT + 2.6);

  // The chassis stands on a shelf. Seen from the player's side, the row of tubes is at the back.
  // From the right, as figure 6 of the service notes numbers them: 1 circuit of the hand, 2 mixer, 3 fixed circuit, 4 first amplifier, 5 the dimmer, 6 its circuit, 7 output. Behind the row stand the two sound transformers.
  const PAN = SHELF + 70, row = -34, seats = [3, 2, 1, 0, -1, -2, -3].map(i => i * 51), shelf = group(at(k.slab(446, 9, 268, 4, M.iron), 0, SHELF, -10), block(446, 26, 3, 0, SHELF - 17, -144, M.iron), at(k.slab(392, 5, 156, 6, shade(M.iron, .2)), 0, PAN - 5, 17), block(392, 26, 3, 0, PAN - 31, 93, shade(M.iron, .2)), block(392, 22, 3, 0, PAN - 27, -59.5, shade(M.iron, .2)), [-194.5, 194.5].map(x => block(3, 61, 152, x, SHELF + 9, 17, shade(M.iron, .12))), many(washer(20, 15.5, 2.5, {}, 28), seats.map(x => [x, PAN, row]), M.black));
  const trimmers = [99, 0, -50].map(x => group(block(30, 44, 6, x, SHELF + 14, -68, M.ivory), at(turn(cyl(4.5, 4.5, 3, M.brass, 14), -Math.PI / 2, 0, 0), x, SHELF + 44, -71))), chassis = group(shelf, trimmers);
  const seat = (i, ...o) => at(tube(...o), seats[i - 1], PAN + 1, row), transformer = x => group(at(k.slab(46, 52, 62, 9, M.black), x, PAN, 44), at(k.slab(56, 4, 70, 9, M.iron), x, PAN, 44));
  const oscillators = group(seat(1, 21.5, 106), seat(3, 21.5, 106)), mixer = group(seat(2, 21.5, 110, { cap: true }), pipe(smooth([[102, PAN + 115, row], [100, PAN + 128, row + 14], [92, PAN + 104, row + 38], [84, PAN + 48, row + 50], [82, PAN, row + 52]], 40), 2.2, M.black, { sides: 8 })), loudness = group(seat(6, 23.5, 108), seat(5, 14, 86, { slim: true })), sound = group(seat(4, 21.5, 106), seat(7, 23.5, 108), transformer(28), transformer(-124));
  // Each tall coil has a short black lead at its top: to the foot of the rod, and to the inner nut of the loop.
  const lead = pts => pipe(smooth(pts, 30), 2, M.black, { sides: 7 }), clips = r => many(box(4, 26, 14, {}), [[-r, 0, 0], [r, 0, 0]], M.brass);
  const pitchCoil = group(at(group(turned([[0, 0], [37, 0], [37, 318], [33, 318], [33, 306], [0, 306]], M.black, 40), wound(39, 34, 284, M.copper), clips(37)), 156, SHELF + 9, -104), lead([[186, SHELF + 319, -126], [196, SHELF + 336, -130], [204, SHELF + 346, -122], [ROD[0], TOP - 14, ROD[1]]]));
  const volumeCoil = group(at(group(turned([[0, 0], [40, 0], [40, 141], [36, 141], [36, 268], [32, 268], [32, 258], [0, 258]], M.black, 40), wound(38, 150, 246, M.copper), at(turned([[36, 0], [43, 0], [43, 6], [36, 6]], M.cane, 36), 0, 137, 0), clips(40)), -160, SHELF + 9, -104), lead([[-190, SHELF + 269, -126], [-206, SHELF + 296, -134], [-222, SHELF + 300, -130], [-230, LOOP, zB]]));
  const small = (x, r, h) => at(group(turned([[0, 0], [r, 0], [r, h], [0, h]], M.black, 28), wound(r + 2.4, 6, h - 6, M.copper)), x, PAN - 6 - h, -28), coils = group(small(128, 17, 46), small(43, 17, 46), small(-84, 17, 46));
  // The power unit from above, as in the manual: two filter boxes, the transformer, and the tube in the fourth corner, next to the doors. The strip at the side covers the terminals.
  const can = (w, h, d, x, z) => at(k.slab(w, h, d, 6, M.black), x, BOX + 20, z), power = group(at(k.slab(236, 10, 190, 4, M.iron), -61, BOX + 10, 22), can(94, 118, 73, 5, 79), can(104, 124, 74, -100, 79), can(94, 122, 73, 5, -10), at(tube(24, 108), -105, BOX + 20, -16), at(k.slab(16, 26, 150, 2, M.iron), -168, BOX + 20, 22), many(cyl(4, 4, 10, {}, 14).geometry.rotateX(-Math.PI / 2), [[-34, BOX + 15, -72], [-58, BOX + 15, -72]], M.brass));

  // The hands of the player, as far as the cuff. At the rod the tips of thumb and forefinger touch: Clara Rockmore found that this keeps the tone steady. An arm lies along z, its fingers point to -z. s: 1 for the right hand, whose thumb is at the left.
  const flesh = M.skin, finger = (from, bones, angles, r, s) => { let a = angles[0], p = from; const pts = [p]; bones.forEach((l, i) => { a = angles[i]; p = [p[0], p[1] + l * Math.sin(a), p[2] - l * Math.cos(a)]; pts.push(p); }); return pipe(smooth(pts.map(([x, y, z]) => [x * s, y, z]), 26, .4), t => r * (1 - .22 * t) * Math.sqrt(clamp((1.0005 - t) / .09)), flesh, { sides: 14 }); };
  const hand = (s, curl) => { const rows = [[62, 27, 20, 0], [40, 27, 20, 0], [18, 32, 19, 1], [-8, 40, 18, 2], [-32, 43, 16, 3], [-50, 41, 14, 3], [-60, 38, 11.5, 2], [-67, 31, 7, 0], [-70, 20, 3, -1]].map(([z, w, h, y]) => Array.from({ length: 24 }, (_, i) => { const a = i / 24 * 2 * Math.PI, c = Math.cos(a), q = Math.sin(a); return [s * w * Math.sign(c) * Math.abs(c) ** .8, y + h * Math.sign(q) * Math.abs(q) ** .85, z]; })), bones = [[43, 27, 21], [48, 30, 22], [45, 28, 22], [35, 21, 19]];
    const palm = skin(rows, flesh, { around: true, ends: true, flip: s < 0 }), fingers = [-29, -9.5, 10, 28.5].map((x, i) => finger([x, 1, [-46, -52, -49, -40][i]], bones[i], curl[i], [9.6, 10, 9.6, 8.4][i], s)), thumb = pipe(smooth([[-6, 1, 42], [-27, -7, 12], ...curl.thumb].map(([x, y, z]) => [x * s, y, z]), 30), t => (14 - 5 * t) * Math.sqrt(clamp((1.0005 - t) / .1)), flesh, { sides: 14 });
    const tubeZ = (r, z, l, wall, hint) => at(turn(washer(r, r - wall, l, hint, 32), Math.PI / 2, 0, 0), 0, 0, z); return group(palm, fingers, thumb, tubeZ(33, 46, 34, 3, M.white), tubeZ(41, 66, 74, 6, M.black), at(turn(cyl(36, 36, 2, M.black, 32), Math.PI / 2, 0, 0), 0, 0, 137)); };
  const PITCH_Y = 1395, closed = Object.assign([[-.5, -1.3, -1.9], [-.62, -1.6, -2.3], [-.68, -1.8, -2.6], [-.75, -1.9, -2.7]], { thumb: [[-44, -20, -20], [-47, -44, -52], [-35, -66, -76]] }), flat = Object.assign([[-.12, -.5, -.8], [-.05, -.42, -.75], [-.1, -.5, -.85], [-.2, -.65, -1]], { thumb: [[-40, -9, -14], [-46, -16, -44], [-34, -20, -72]] });
  const tip = -108, right = turn(hand(1, closed), .1, 0, -.35), left = turn(hand(-1, flat), .12, .1, 0);

  // The field: thin lines from the rod to the hand and from the loop to the hand. They get longer and shorter with the distance, and they are there only while a note sounds and the instrument is closed.
  const thread = (pts, r = 1.4) => pipe(smooth(pts, 18), r, M.sound, { sides: 5 }), fan = [[-122, 0], [-66, 0], [-10, 0], [50, 0], [118, 0], [-38, 1], [22, 1], [-38, -1], [22, -1]];
  const field = group(fan.map(([y, side]) => { const end = y * .2 - 20, pts = Array.from({ length: 9 }, (_, i) => { const u = i / 8, w = soft(u); return [side * 34 * Math.sin(Math.PI * u) + side * 13 * u, y + (end - y) * w + y * .28 * Math.sin(Math.PI * u), u]; }); const m = thread(pts.map(([x, y, u]) => [x, y, u * 300])); m.geometry.scale(1, 1, 1 / 300); return m; }));
  const under = group([[-510, -120], [-450, -124], [-568, -86], [-577, -40], [-545, 4], [-480, 23], [-416, 14]].map(([x, z]) => { const cx = -492, cz = -50, m = thread(Array.from({ length: 7 }, (_, i) => { const u = i / 6, w = soft(u); return [x + (cx + (x - cx) * .35 - x) * w, u * 100, z + (cz + (z - cz) * .45 - z) * w]; })); m.geometry.scale(1, .01, 1); return m; }));

  const REST = 330, SHUT = 76, OPEN = 254, lift = 26, state = { note: null, from: REST, d: REST }, set = (d, h) => { right.position.set(ROD[0] + 4, PITCH_Y, ROD[1] + d - tip); field.position.set(ROD[0], PITCH_Y, ROD[1] + 5); field.scale.set(1, 1, d + 15); left.position.set(-492, LOOP + h + lift, -tip - 60); under.position.y = LOOP + 5; under.scale.set(1, h + 9, 1); };
  let whole = true; const show = () => { field.visible = under.visible = whole && state.note != null; }; set(REST, SHUT);
  // The hand is quick. While the note lasts it trembles, as the manual asks: 5 to 6 times in a second. Its quarter of an inch is drawn twice as large. The left hand opens to ten inches above the loop, full loudness in the manual, and shuts at three.
  const act = (note, t = 0) => {
    if (note !== state.note) { state.from = note == null ? REST : state.d; state.note = note; show(); } if (note == null) { state.d = REST; return set(REST, SHUT); }
    const goal = reach(hz(note)), u = soft(t / .14); state.d = state.from + (goal - state.from) * u + (t > .35 ? Math.min(6, goal * .06) * soft((t - .35) / .5) * Math.sin(2 * Math.PI * 5.6 * (t - .35)) : 0); set(state.d, SHUT + (OPEN - SHUT) * soft((t - .06) / .14));
  };
  const say = note => { const f = Math.round(hz(note)), d = reach(f); return `The hand is about ${d < 100 ? Math.round(d) + ' mm' : Math.round(d / 10) + ' cm'} from the rod. One circuit swings about ${BEAT.toLocaleString('en-US')} times in a second. The hand makes the other one ${f.toLocaleString('en-US')} swings slower, and you hear this difference.`; };

  const part = (name, note, node, explode, more = {}) => ({ name, note, node: real(node), explode: (Array.isArray(explode[0]) ? explode : [explode]).map(e => e.map(mm)), ...more });
  const out = [0, -260, -1040], parts = [
    part('Cabinet', 'Holds everything. Its sloping front is a desk for the music.', cabinet, [0, 0, 0]),
    part('Stand', 'Brings the rod to the height of the shoulder.', stand, [0, -110, 0]),
    part('Rear doors', 'The only way in. A switch cuts the power when they open.', doors[0], [0, 0, -40], { bend: t => doors.forEach((d, i) => { d.rotation.y = (i ? 1 : -1) * 1.85 * soft(t * 1.6); }) }),
    part('Pitch rod', 'The closer the hand comes, the higher the note.', rod, [0, 130, 0]),
    part('Volume loop', 'A hand near it makes the sound soft. Close above it there is silence.', loop, [-150, 0, 0]),
    part('Controls', 'Two knobs set the pitch range and the loudness before you play.', panel, [-40, 60, 260]),
    part('Chassis', 'The metal shelf that carries the tubes and the coils.', chassis, out),
    part('Oscillator tubes', 'Two circuits far above hearing. The hand moves one of them, the other stands still.', oscillators, [60, 210, 0], { on: 'Chassis' }),
    part('Mixer tube', 'Mixes both circuits. What is left is their difference, the note.', mixer, [30, 370, 0], { on: 'Chassis' }),
    part('Volume tubes', 'The hand at the loop dims the small tube, and the sound gets softer.', loudness, [-60, 260, 0], { on: 'Chassis' }),
    part('Amplifier', 'Two tubes and two transformers make the weak note strong enough for a loudspeaker.', sound, [-90, 120, 90], { on: 'Chassis' }),
    part('Oscillator coils', 'A coil and a small capacitor set how fast each circuit swings.', coils, [0, -150, 90], { on: 'Chassis' }),
    part('Pitch coil', 'Very long and thin wire. It joins the rod to the first circuit.', pitchCoil, [330, 60, -60], { on: 'Chassis' }),
    part('Volume coil', 'Joins the loop to the circuit for the loudness.', volumeCoil, [-300, 90, 0], { on: 'Chassis' }),
    part('Power unit', 'Turns the current from the wall into the high voltage that tubes need.', power, [[0, 0, -1040], [0, -500, -1040]]),
    part('Pitch hand', 'It touches nothing. The air between hand and rod works as a capacitor.', right, [90, 0, 260]),
    part('Volume hand', 'It goes up to let the note out and comes down to end it.', left, [-150, 130, 120]),
    part('Field at the rod', '', field, [0, 0, 0], { n: 16, call: false, bend: t => { whole = t < .02; show(); } }),
    part('Field at the loop', '', under, [-150, 0, 0], { n: 17, call: false }),
    part('Second door', '', doors[1], [0, 0, -40], { n: 3, call: false }),
  ];
  return Object.assign(k.assembly({ id: 'theremin', name: meta.name, parts, dims: [.83, 1.63, .62] }), { play: { low: midi('B2'), high: midi('F6'), middle: midi('A4'), act, rings: () => ['Mixer tube', 'Amplifier'], say } });
};
