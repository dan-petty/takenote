// Tubular bells: a set of 18 tubes, C4 to F5. Measures in millimeters. The outside after the Vienna Academy of the Vienna Symphonic Library (stand 180 x 90 x 70 cm, longest tube 155 cm)
// and the CH-500 (tubes of 38.1 mm). The damper with three boards, the cable, the forks and the pedal after the drawings and photos in the Adams manual for Philharmonic Chimes.
import { hz, midi } from '../core/music.js';
import { M, shade } from '../core/materials.js';
import { pipe, skin, smooth } from './build/shapes.js';
import { mm, soon, swing } from './build/skins.js';
export const meta = { id: 'tubular-bells', name: 'Tubular bells', caption: 'Eighteen tubes and the frame that holds them. Press a key: the hammer hits the cap, and the tube bends. The bend is drawn much larger and slower than it is.', view: {} };

const LOW = midi('C4'), HIGH = midi('F5'), R = mm(19.05), WALL = mm(1.5), STEP = mm(66), ROW = mm(42.5), TOP = [mm(1622), mm(1790)], POST = mm(405);
// A bar or tube swings slower with the square of its length, so 17 semitones ask for 155 and 95 cm. The photos of two makers show the same. (The Vienna Academy prints 75 cm for the shortest.)
const long = note => 1.55 * 2 ** (-(note - LOW) / 24), sharp = note => [1, 3, 6, 8, 10].includes(note % 12);
/** Where a tube hangs: the white keys at equal steps in front, the black ones between them at the back. */
const place = note => { const at = n => Math.floor((n - LOW) / 12) * 7 + [0, .5, 1, 1.5, 2, 3, 3.5, 4, 4.5, 5, 5.5, 6][(n - LOW) % 12], b = sharp(note) ? 1 : 0; return { x: (at(note) - 5) * STEP, z: b ? -ROW : ROW, y: TOP[b], L: long(note), b }; };

// How the tube bends: the fourth way of a free bar, 1 at its ends. The ear takes its note from the fourth, fifth and sixth, whose pitches are as 81 to 121 to 169.
const B = 14.137165, S = (Math.cosh(B) - Math.cos(B)) / (Math.sinh(B) - Math.sin(B)), bend = x => (Math.cosh(B * x) + Math.cos(B * x) - S * (Math.sinh(B * x) + Math.sin(B * x))) / 2, STILL = .0734, wide = L => .02 * L; // how far the ends go: short tubes less, or they look like rubber

export default k => {
  const { group, at, turn, bar, box, cyl, extrude, revolve, washer, many, weld, tube } = k, PI = Math.PI, dark = shade(M.iron, -.14), notes = Array.from({ length: HIGH - LOW + 1 }, (_, i) => LOW + i), where = notes.map(place), round = (r, n = 20) => Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * 2 * PI), r * Math.sin(i / n * 2 * PI)]);

  // Each tube can bend, so it has its own mesh with rings all along. The cap is a plug with a round edge and a hole.
  const RINGS = 28, plug = revolve([[mm(6.5), -mm(18)], [R - WALL - mm(.2), -mm(18)], [R - WALL - mm(.2), 0], [R, 0], [mm(21), mm(1)], [mm(22), mm(3)], [mm(22), mm(6)], [mm(20.6), mm(8.4)], [mm(18), mm(9.4)], [mm(6.5), mm(8.4)]], { crease: .4 }, shade(M.brass, .1), 24).geometry;
  const tubes = where.map(({ x, y, z, L, b }, i) => {
    const ring = (r, v) => round(r).map(([a, b]) => [a, -v, b]), wall = skin(Array.from({ length: RINGS + 1 }, (_, i) => ring(R, L * i / RINGS)), M.brass, { around: true }), end = weld(group(skin([ring(R, L), ring(R - WALL, L)], {}, { around: true }), skin([0, 30, 60, 90].map(v => ring(R - WALL, L - mm(v))), {}, { around: true })), shade(M.brass, -.25)), cap = k.mesh(plug, shade(M.brass, .1));
    const node = at(group(wall, end), x, y, z), skins = [wall, end].map(m => { const p = m.geometry.attributes.position, rest = Float32Array.from(p.array); return { p, rest, way: Float32Array.from({ length: p.count }, (_, i) => bend(-rest[i * 3 + 1] / L)) }; }), slope = (bend(.01) - 1) / (.01 * L); cap.position.set(x, y, z); let was = 0;
    return { node, cap, set(h) { if (h === was) return; was = h; for (const { p, rest, way } of skins) { for (let i = 0; i < p.count; i++) p.setZ(i, rest[i * 3 + 2] + h * way[i]); p.needsUpdate = true; } wall.geometry.computeVertexNormals(); cap.position.z = z + h; cap.rotation.x = -h * slope; follow(cables.children[i], h * bend(HOLE / L), z, b); } };
  }), rowOf = b => where.flatMap((w, i) => (w.b === b ? [tubes[i]] : []));

  // The rack: two rails with a pair of forks for each tube. A steel cable runs from the pin on the rail over the forks and through the tube.
  const SIDE = mm(27), HOLE = mm(24), rail = b => TOP[b] - mm(20), railZ = b => (b ? -ROW : ROW) - mm(43), slot = b => Array.from({ length: b ? 9 : 11 }, (_, i) => (i - 5 + b / 2) * STEP), forks = [0, 1].flatMap(b => slot(b).flatMap(x => [-1, 1].map(s => bar([x + s * SIDE, rail(b), railZ(b)], [x + s * SIDE, rail(b), railZ(b) + mm(42)], mm(3), {}, 8))));
  const arm = s => pipe(smooth([[s * POST, mm(1560), 0], [s * POST, mm(1618), mm(4)], [s * (POST + mm(9)), mm(1675), mm(2)], [s * (POST + mm(9)), mm(1728), -mm(34)], [s * POST, rail(1), railZ(1)]], 22, .5), t => mm(17 - 5 * Math.sin(PI * t)), {}, { sides: 14 }), knob = (s, b) => { const c = cyl(mm(19), mm(19), mm(30), {}, 20); c.geometry.rotateZ(PI / 2); return at(c, s * (POST - mm(15)) + mm(15), rail(b), railZ(b)); };
  const rack = group(weld(group([0, 1].map(b => at(box(2 * POST, mm(24), mm(8), {}), 0, rail(b) - mm(12), railZ(b))), [-1, 1].flatMap(s => [arm(s), knob(s, 1), at(cyl(mm(21), mm(21), mm(62), {}, 20), s * POST, mm(1552), 0)])), dark), weld(group(forks), M.steel));
  const cable = ({ x, y, z, b }) => { const v = y - HOLE, f = z + mm(-1), r = rail(b) + mm(3.4), p = railZ(b) + mm(6); return weld(group([[[x, r, p], [x - SIDE, r, f - mm(6)], [x - SIDE + mm(1), r - mm(2), z], [x - R - mm(1), v, z]], [[x, r, p], [x + SIDE, r, f - mm(6)], [x + SIDE - mm(1), r - mm(2), z], [x + R + mm(1), v, z]]].map(q => pipe(smooth(q, 9, .3), mm(1.1), {}, { sides: 5 })), bar([x - R - mm(1), v, z], [x + R + mm(1), v, z], mm(1.1), {}, 5)), M.white); };
  const cables = group(where.map(cable));
  /** The cable goes with the tube: it stays at the pin and gets longer or shorter toward the tube. */
  function follow(o, h, z, b) { const pin = railZ(b) + mm(6), q = 1 + h / (z - pin); o.scale.z = q; o.position.z = pin * (1 - q); }

  // The damper: three boards with a ring of felt in each hole. The one in the middle slides and presses the tubes against the felt of the other two.
  const LONG = mm(368), DEEP = mm(100), OPEN = mm(28), LEVEL = [mm(938), mm(998), mm(1058)], SLIDE = mm(5.5), holes = [0, 1].flatMap(b => slot(b).map(x => [x, b ? -ROW : ROW]));
  const board = (y, inner) => { const e = inner ? mm(8) : 0, m = extrude([[-LONG, -DEEP + e], [LONG, -DEEP + e], [LONG, DEEP - e], [-LONG, DEEP - e]], mm(9), dark, holes.map(([x, z]) => round(OPEN, 16).map(([a, b]) => [a + x, b - z]))); m.geometry.rotateX(-PI / 2); return at(group(m, many(washer(OPEN + mm(.4), mm(23), mm(13), {}, 16).geometry.translate(0, -mm(6.5), 0), holes.map(([x, z]) => [x, 0, z]), M.felt)), 0, y, 0); };
  const cheek = s => { const m = extrude([[-DEEP, -mm(56)], [-DEEP * .8, -mm(80)], [DEEP * .8, -mm(80)], [DEEP, -mm(56)], [DEEP, mm(56)], [DEEP * .8, mm(80)], [-DEEP * .8, mm(80)], [-DEEP, mm(56)]], mm(12), dark); m.geometry.rotateY(PI / 2); const lug = cyl(mm(26), mm(26), mm(134), dark, 20), screw = group(bar([0, 0, 0], [s * mm(34), 0, 0], mm(4), M.steel, 8), at(turn(cyl(mm(12), mm(12), mm(12), M.plastic, 12), 0, 0, PI / 2), s * mm(36) + mm(6), 0, 0)); return group(at(m, s * (LONG + mm(6)), LEVEL[1], 0), at(lug, s * POST, LEVEL[1] - mm(67), 0), at(screw, s * (POST + mm(20)), LEVEL[1] + mm(34), 0)); };
  const still = group(board(LEVEL[0]), board(LEVEL[2]), cheek(1), cheek(-1), [-1, 1].map(s => at(box(2 * LONG, mm(12), mm(4), M.steel), 0, LEVEL[1] - mm(66), s * (DEEP - mm(4))))), slider = board(LEVEL[1], true), lock = group(cyl(mm(4), mm(4), mm(22), M.steel, 10), at(cyl(mm(8), mm(8), mm(16), M.nickel, 16), 0, mm(18), 0)); still.add(at(lock, -LONG + mm(20), LEVEL[2] + mm(4.5), DEEP - mm(18)));

  // The posts, the feet with their wheels, and the pedal, a long lever on the cross rod.
  const posts = group([-1, 1].map(s => at(cyl(mm(14), mm(14), mm(1560 - 196), M.nickel, 20), s * POST, mm(196), 0)));
  const ROD = mm(122), foot = s => { const P = (z, y) => [s * POST, mm(y), mm(z)], q = [[-292, 128], [-215, 158], [-110, 182], [0, 190], [110, 182], [215, 158], [292, 128]]; return group(pipe(smooth(q.map(v => P(...v)), 30), mm(16), {}, { sides: 12 }), pipe(smooth([P(-190, 166), P(-150, 262), P(-108, 352), P(-48, 398), P(0, 404), P(48, 398), P(108, 352), P(150, 262), P(190, 166)], 36), mm(11), {}, { sides: 12 }), at(cyl(mm(24), mm(24), mm(46), {}, 20), s * POST, mm(382), 0), at(cyl(mm(26), mm(23), mm(106), {}, 20), s * POST, mm(100), 0), [-1, 1].map(e => at(cyl(mm(17), mm(21), mm(62), {}, 16), s * POST, mm(104), e * mm(300)))); };
  const caster = (s, e) => { const w = cyl(mm(38), mm(38), mm(24), M.rubber, 28), hub = cyl(mm(17), mm(17), mm(29), M.steel, 20); for (const [q, h] of [[w, 24], [hub, 29]]) q.geometry.translate(0, -mm(h) / 2, 0).rotateZ(PI / 2); const o = mm(16); return at(turn(group(at(w, 0, mm(38), o), at(hub, 0, mm(38), o), [-1, 1].map(q => { const m = extrude([[-mm(16), mm(104)], [mm(18), mm(104)], [o + mm(12), mm(36)], [o - mm(2), mm(28)], [o - mm(12), mm(38)]], mm(3), dark); m.geometry.rotateY(-PI / 2); return at(m, q * mm(16), 0, 0); }), at(cyl(mm(18), mm(18), mm(8), dark, 16), 0, mm(97), 0)), 0, s * .35 + (e < 0 ? PI : 0), 0), s * POST, 0, e * mm(300)); };
  const base = group([-1, 1].map(s => weld(foot(s), dark)), bar([-POST, ROD, 0], [POST, ROD, 0], mm(9), M.nickel, 16), [-1, 1].flatMap(s => [-1, 1].map(e => caster(s, e))));
  const PX = mm(262), DIP = .2, lever = group(turn(at(cyl(mm(17), mm(17), mm(34), dark, 18), 0, -mm(17), 0), 0, 0, PI / 2), extrude([[mm(6), mm(9)], [mm(90), mm(12)], [mm(270), mm(6)], [mm(270), -mm(3)], [mm(90), -mm(7)], [mm(6), -mm(9)]], mm(14), dark)); lever.children[1].geometry.rotateY(-PI / 2);
  { const pad = cyl(mm(36), mm(34), mm(9), M.rubber, 24); pad.geometry.scale(.95, 1, 1.3); lever.add(at(pad, 0, -mm(4), mm(300))); } const pedal = at(group(lever), PX, ROD, 0), LEAN = .1; lever.rotation.x = LEAN;
  const GRIP = mm(72), rod = group(bar([0, 0, 0], [0, LEVEL[0] - mm(20) - ROD, 0], mm(4.5), M.steel, 10), at(box(mm(22), mm(26), mm(20), dark), 0, -mm(12), 0), at(turn(cyl(mm(9), mm(9), mm(26), dark, 12), 0, 0, PI / 2), mm(13), mm(330), 0), at(box(mm(18), mm(22), mm(30), dark), 0, LEVEL[0] - mm(42) - ROD, -mm(4))), pull = at(group(rod), PX, ROD, GRIP);
  const brace = group(bar([-POST + mm(30), mm(212), -mm(80)], [POST - mm(48), LEVEL[0] - mm(46), -mm(92)], mm(7), M.nickel, 12), bar([-POST + mm(20), mm(208), -mm(80)], [mm(20), mm(560), -mm(84)], mm(10), dark, 12), weld(group(bar([-POST, mm(206), 0], [-POST + mm(26), mm(212), -mm(80)], mm(8), {}, 10), bar([POST - mm(48), LEVEL[0] - mm(46), -mm(92)], [POST - mm(48), LEVEL[0] - mm(4), -mm(92)], mm(8), {}, 10)), dark));

  // The hammer: a head of rolled rawhide on a wooden handle. Its face meets the edge of the cap.
  const headR = mm(20), H = mm(110), head = revolve([[0, 0], [headR - mm(2), 0], [headR, mm(3)], [headR, H * .3], [headR - mm(1.5), H * .33], [headR - mm(1.5), H * .67], [headR, H * .7], [headR, H - mm(3)], [headR - mm(2), H], [0, H]], { crease: .8 }, shade(M.leather, .22), 28); head.geometry.rotateX(PI / 2);
  const handle = revolve([[0, 0], [mm(7), 0], [mm(7.4), mm(60)], [mm(8.6), mm(180)], [mm(9.4), mm(270)], [mm(7), mm(288)], [0, mm(290)]], { crease: .3 }, M.maple, 16); handle.geometry.rotateZ(-PI / 2 - .5).rotateY(-.5).translate(0, 0, H / 2); const hammer = group(head, handle), HOME = midi('B4');
  const aim = (note, far) => { const { x, y, z } = place(note); hammer.position.set(x + far * .15, y + mm(1) + far * .12, z + R + mm(3) + far * .8); hammer.rotation.set(-.12 - far * 1.6, 0, 0); }; aim(HOME, 0);

  const part = (n, note, node, explode, more) => ({ name: n, note, node, explode, ...more }), caps = b => group(rowOf(b).map(t => t.cap)), capNote = 'Rings of brass that close the tops. The hammer hits their edge.';
  const parts = [
    part('Front row', 'Eleven tubes for the white keys, from C to F.', group(rowOf(0).map(t => t.node)), [0, 0, 1.05]),
    part('Back row', 'Seven tubes for the black keys. They hang higher, so the hammer can reach them.', group(rowOf(1).map(t => t.node)), [0, 0, -.78]),
    part('Caps', capNote, caps(0), [0, .12, 0], { on: 'Front row' }), part('Caps of the back row', capNote, caps(1), [0, .12, 0], { on: 'Back row', n: 3, call: false }),
    part('Cables', 'A loop of steel cable goes through each tube and lies on two forks.', cables, [0, .16, 0], { on: 'Rack', n: 4 }),
    part('Rack', 'Two rails with a pair of forks for each tube.', rack, [0, .2, 0], { n: 5 }),
    part('Fixed boards', 'Two boards with felt in their holes. All the tubes hang through them.', still, [0, 0, 0], { n: 6 }),
    part('Damper board', 'It slides a little and presses all the tubes against the felt.', slider, [0, 0, .42], { n: 7 }),
    part('Pull rod', 'It carries the movement of the pedal up to the damper board.', pull, [.16, 0, .3], { n: 8 }),
    part('Pedal', 'Foot down: the felt lets go, and the tubes ring.', pedal, [.16, 0, .46], { n: 9 }),
    part('Posts', 'Two steel tubes that carry the rack and the damper.', posts, [0, 0, 0], { n: 10 }),
    part('Brace', 'A slanting bar that keeps the tall frame from swaying.', brace, [.1, 0, -.42], { n: 11 }),
    part('Base', 'Two cast feet with four wheels, joined by a rod.', base, [0, -.2, 0], { n: 12 }),
    part('Hammer', 'A head of rolled rawhide on a short handle.', hammer, [.1, .3, .3], { n: 13 }),
  ];

  const press = q => { slider.position.z = SLIDE * (1 - q); lever.rotation.x = LEAN + DIP * q; pull.position.y = ROD - GRIP * Math.sin(LEAN + DIP * q); }; press(0); let now = null;
  const play = {
    low: LOW, high: HIGH, middle: midi('G4'),
    act(note, t = 0) {
      if (note !== now && now != null) tubes[now - LOW].set(0); now = note; if (note == null) { press(0); aim(HOME, 0); return; }
      press(soon(t, .08)); const w = wide(long(note)); tubes[note - LOW].set(-w * swing(t)); aim(note, t ? soon(t, .28) * .16 : 0); if (!t) hammer.position.z -= w;
    },
    /** Between its first and its last still point the tube swings like a string with four loops. */
    wave(note) { const { x, y, z, L, b } = place(note); return [{ on: b ? 'Back row' : 'Front row', kind: 'string', k: 4, pts: [[x, y - STILL * L, z], [x, y - (1 - STILL) * L, z]], dir: [0, 0, 1], size: wide(L) * Math.SQRT1_2 }]; },
    say(note) { const f = hz(note), [a, b, c] = [2, 2 * 121 / 81, 2 * 169 / 81].map(q => Math.round(f * q)); return `A tube of ${Math.round(100 * long(note))} cm. Its main tones swing ${a}, ${b} and ${c} times in a second, close to 2 to 3 to 4. The ear adds the missing 1, a note of ${Math.round(f)} that the tube does not make.`; },
  };
  return Object.assign(k.assembly({ id: 'tubular-bells', name: meta.name, parts, dims: [.9, 1.8, .7] }), { play });
};
