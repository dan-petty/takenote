// Concert vibraphone with 3 octaves, F3 to F6. Measures in millimeters.
// Outer size 143 x 82 x 81 to 89 cm, bars 39 to 57 wide and 13 thick, motor with 25 to 150 turns a minute after the maker's data and photos of a YV-2700; bars 350 to 180 long after the Vienna Symphonic Library.
// The tubes are calculated: a quarter of the wave. The depth of the arches is calculated too (see archFor), with 5050 m/s for aluminum; the same beam calculation puts the still points at 19.1 to 21.3 percent. The inside of the motor box is simplified.
import { M, shade } from '../core/materials.js';
import { hz, midi } from '../core/music.js';
import { arc, pipe, smooth } from './build/shapes.js';
import { board, mm, pile, profile, put, quarter, rod, soft, table } from './build/bars.js';

export const meta = {
  id: 'vibraphone', name: 'Vibraphone',
  caption: 'Aluminum bars with a pedal, and a motor that turns a disc in the mouth of each tube. Press a key or a letter: the pedal frees the bar, and its sound swells with the discs.',
  view: {},
};
const BLACK = shade(M.plastic, .05), TUBE = shade(M.nickel, -.08), TURNS = 2, REST = .62; // TURNS: of the discs in a second. REST: how far the discs are open when nobody plays
export default k => {
  const { group, box, cyl, extrude, helix } = k; let more; const plan = {
    low: midi('F3'), high: midi('F6'), middle: midi('F4'), long: [350, 180], wide: [57, 39], thick: [13, 13], gap: 9.6, lap: [0, -9], top: 850, still: [.191, .213], bars: M.silver, arch: { power: 4, wide: .27, speed: 5050, factor: .95 }, hole: 2.8, cord: 1.8, cordHint: M.black,
    room: [22, 82], rail: { high: 84, hint: BLACK }, block: { high: 110, thick: 32, hint: BLACK }, base: { high: 46, wide: 44, hint: BLACK }, iron: shade(M.iron, -.12), wheel: 50, stand: [215, 130], braces: [], upper: -52,
    tube: { r: [27.5, 21], gap: 27, hint: TUBE, foot: 200 }, head: { stick: 340, r: 15, hint: M.paint, yarn: true, thin: 3.8 }, hands: 2, fade: .9, more: (q, t) => more(q, t),
    say: q => `The ${Math.round(q.L)} mm bar swings ${Math.round(hz(q.n))} times in a second, and its tube holds a quarter of the wave in air: ${Math.round(quarter(q.n) / 10)} cm. The disc opens it ${2 * TURNS} times in a second, and the sound swells each time.`,
  }, { part, tip, play, dims, lay, radius, mouth, X1, long, RAIL } = table(plan), { at, hold } = lay, half = lay.total / 2;

  // Two shafts, one for each row. Each carries a disc for each tube and a pulley at the high end.
  const shaftY = mouth(1) - 4, WHEEL = 17, end = X1 - 30, shafts = [1, -1].map((s, i) => {
    const z = x => at(s, .5, x), yaw = -Math.atan2(z(1000) - z(0), 1000), stretch = 1 / Math.cos(yaw), own = lay.rows[i], flat = (r, h, x) => { const c = cyl(r, r, h, {}, 20); c.geometry.translate(0, -h / 2, 0); return put(c, x * stretch, 0, 0); };
    const spin = group(pile(own.map(q => flat(radius(q.x) - 2.8, 1.8, q.x)), shade(M.steel, .06)), pile([rod([(own[0].x - 40) * stretch, 0, 0], [(end + 8) * stretch, 0, 0], 3, 8)], M.iron), pile([[-6, WHEEL], [-2, WHEEL - 4], [2, WHEEL]].map(([x, r]) => rod([(end + x) * stretch, 0, 0], [(end + x + 4) * stretch, 0, 0], r, 20)), M.black));
    const node = group(spin); node.position.set(0, mm(shaftY), mm(z(0))); node.rotation.y = yaw; return { node, spin, z: z(end) };
  });

  // The motor box hangs below the high end. It drives two pulleys, one straight below each shaft. The control box sits where the player reaches it.
  const drive = 668, near = hold(1, 1, end) + 11, belts = shafts.map(({ z }) => { const R = WHEEL - 2.6, u = [0, 0, 1], v = [0, 1, 0], loop = [...arc([end, shaftY, z], R, 0, Math.PI, 8, u, v), ...arc([end, drive, z], R, Math.PI, 2 * Math.PI, 8, u, v)]; return pipe([...loop, loop[0]], 1.8, {}, { sides: 5, ends: false }); });
  const tilted = (w, h, d) => { const o = box(w, h, d); o.rotation.x = Math.atan2(44, 50); return o; }; // it lies on the sloping front of the control box
  const motor = group(
    pile([put(box(74, 62, 2 * shafts[0].z + 46), end - 52, drive - 31, 0), rod([end - 170, drive, 0], [end - 89, drive, 0], 29, 20), ...[-1, 1].map(s => put(box(20, 80, 4), end - 60, drive + 31, s * 44))], shade(M.iron, .1)),
    pile(shafts.flatMap(({ z }) => [rod([end - 16, drive, z], [end + 8, drive, z], 3, 8), ...[[-6, WHEEL], [-2, WHEEL - 4], [2, WHEEL]].map(([x, r]) => rod([end + x, drive, z], [end + x + 4, drive, z], r, 20))]), M.black),
    pile([profile([[near, 742], [near + 84, 742], [near + 84, 768], [near + 34, 812], [near, 812]], end - 168, end - 12)], shade(M.plastic, .1)),
    pile([[-34, 66, 5], [30, 20, 13], [56, 14, 13]].map(([x, w, d]) => put(tilted(w, 3, d), end - 90 + x, 790, near + 59)), M.steel), pile([put(tilted(8, 8, 18), end - 136, 790, near + 59)], M.white),
    pile([pipe(smooth([[end - 60, 744, near + 16], [end - 60, 716, near + 12], [end - 60, 696, near - 8], [end - 60, 688, shafts[0].z + 20]], 10), 3, {}, { sides: 6 })], M.black));

  // The damper: a felt strip on a beam between the rows. It lies below the inner ends of all bars, and a spring around the pull rod pushes it up. The spring stands on a plate between the two inner rails.
  const under = plan.top - plan.thick[0], PLATE = RAIL - plan.rail.high * .55, high = under - 29 - PLATE, plate = pile([put(box(34, 5, 2 * hold(1, 0, 0) + 16), 0, PLATE - 5, 0)], M.iron), spring = pile([helix(10, high / 5, 5, 1.5, {})], M.steel);
  const damper = group(spring, pile([board([-half - 4, 0], [half + 4, 0], under - 13, under, 34)], M.felt), pile([board([-half - 10, 0], [half + 10, 0], under - 29, under - 13, 26), rod([0, PLATE - 24, 0], [0, under - 29, 0], 4, 8)], M.iron));
  const HOOK = 96, UP = -.05, eye = long + HOOK * -UP, pull = group(pile([rod([0, PLATE - 18, 0], [0, 420, HOOK * .6], 4.5, 8), rod([0, 452, HOOK * .56], [0, eye, HOOK], 3.4, 8)], M.iron), pile([rod([-8, PLATE - 18, 0], [8, PLATE - 18, 0], 8, 12), put(box(17, 34, 17), 0, 420, HOOK * .58), rod([-30, 437, HOOK * .58], [8, 437, HOOK * .58], 3, 6), put(box(5, 26, 13), -30, 424, HOOK * .58), rod([-6, eye, HOOK], [6, eye, HOOK], 7, 12)], M.steel));
  const flat = (pts, h, hint, holes) => { const o = extrude(pts, h, {}, holes); o.geometry.rotateX(Math.PI / 2); return pile([o], hint); }, both = pts => [...pts, ...pts.map(([x, z]) => [-x, z]).reverse()];
  const pedal = group(flat(both([[24, 16], [40, 150], [175, 196], [186, 214], [180, 262], [90, 276]]), 12, BLACK, [both([[10, 40], [18, 150], [10, 176]])]), pile([rod([-34, 0, 0], [34, 0, 0], 21, 16), rod([-20, 0, HOOK], [20, 0, HOOK], 3, 8)], M.steel)); pedal.position.y = mm(long);
  more = (q, t) => { const e = q ? soft(.3 + t / .06) : 0; damper.position.y = pull.position.y = mm(-8 * e); spring.position.y = mm(PLATE + 8 * e); spring.scale.y = 1 - 8 * e / high; pedal.rotation.x = UP + e * 8 / HOOK; for (const s of shafts) s.spin.rotation.x = REST + (q ? t * TURNS * 2 * Math.PI : 0); }; more(null, 0);

  const parts = [
    { name: 'Front bars', note: 'They have the notes of the white piano keys. The metal is aluminum, so they ring for many seconds.', node: part.bars[0], explode: [0, .44, .1] },
    { name: 'Back bars', note: 'They have the notes of the black piano keys. Here they lie at the same height as the front bars.', node: part.bars[1], explode: [0, .52, -.16] },
    { name: 'Lowest bar', note: 'Here it lies on its side and shows its arch. The arch lowers the pitch and puts the second tone in tune.', node: part.low, bend: tip, explode: [0, .06, .52] },
    { name: 'Cords', note: 'They run through the holes of all bars, at the two places where a bar hardly moves.', node: part.cords, explode: [0, .3, 0] },
    { name: 'Posts', note: 'They carry the cords and keep the bars apart.', node: part.posts, explode: [0, .16, 0] },
    { name: 'Damper', note: 'A long strip of felt. It stops all bars at once until the pedal pulls it down.', node: damper, explode: [0, .22, .32] },
    { name: 'Frame', note: 'Four rails and two end blocks.', node: group(part.rails, part.blocks, plate), explode: [0, .02, 0] },
    { name: 'Front tubes', note: 'Each tube is open at the top and closed at the bottom. Its air swings with the bar above it.', node: part.tubes[0], explode: [0, -.52, .36] },
    { name: 'Back tubes', note: 'They do the same for the bars of the black keys.', node: part.tubes[1], explode: [0, -.4, -.06] },
    { name: 'Discs', note: 'One in the mouth of each tube. They turn with the shaft and open and close all tubes together.', node: shafts[0].node, on: 'Front tubes', explode: [0, .12, 0], n: 10 },
    { name: 'Back discs', note: 'They do the same in the back row.', node: shafts[1].node, on: 'Back tubes', explode: [0, .12, 0], n: 10, call: false },
    { name: 'Stoppers', note: 'They close the tubes at the bottom.', node: part.stops[0], on: 'Front tubes', explode: [0, -.07, 0], n: 11 },
    { name: 'Back stoppers', note: 'They close the tubes of the back row.', node: part.stops[1], on: 'Back tubes', explode: [0, -.07, 0], n: 11, call: false },
    { name: 'Motor', note: 'It turns the two shafts. The box on the side of the player sets the speed.', node: motor, explode: [.3, -.12, 0], n: 12 },
    { name: 'Belts', note: 'They join the motor to the shafts.', node: pile(belts, shade(M.boxwood, -.1)), on: 'Motor', explode: [.08, .08, 0], n: 13 },
    { name: 'Pull rod', note: 'It pulls the damper down when the foot presses the pedal.', node: pull, explode: [0, -.36, .16], n: 14 },
    { name: 'Pedal', note: 'Press it, and the notes ring. Let it go, and they stop.', node: pedal, explode: [0, -.44, .3], n: 15 },
    { name: 'Stand', note: 'Two pairs of legs that slide, with two long bars between them.', node: part.stand, explode: [0, -.44, 0], n: 16 },
    { name: 'Wheels', note: 'They bring the vibraphone to its place.', node: part.wheels, on: 'Stand', explode: [0, -.08, 0], n: 16, call: false },
    { name: 'Mallets', note: 'Rubber balls with cord or yarn around them.', node: part.mallets, aim: part.mallets.children[0], explode: [0, .64, .3], n: 17 },
  ];
  return Object.assign(k.assembly({ id: 'vibraphone', name: meta.name, parts, dims }), { play });
};
