// Guitar amplifier: a tube combo with one 12 inch speaker, an open back and spring reverb, as in the 1960s. Measures in millimeters.
// Sources: speaker 307 over all, voice coil 38 and air gap 8: Jensen C12N. Its parts in their order, 8 to 12 rings in the cone, coil about as long as the gap: Zollner, Physics of the Electric Guitar, 11.1. Preamp tube 56 by 20: Wikipedia, 12AX7.
// Cabinet: close to the 600 by 402 by 232 of a combo in the Metropolitan Museum (765797), a little higher for the panel at its front. The order of tubes and transformers is read from a photo of a chassis. The other measures are estimates.
import { M, shade } from '../core/materials.js';
import { hz, midi } from '../core/music.js';
import { real, tools } from './build/electric.js';
import { arc, skin } from './build/shapes.js';
export const meta = {
  id: 'guitar-amplifier', name: 'Guitar amplifier',
  caption: 'A combo: tubes, transformers and a speaker in one box. Press a key or a letter: the cone and the cloth move, much larger and slower than in life.',
  view: { target: [0, .24, 0], height: .75 },
};

const W = 610, H = 440, D = 240, WALL = 19, FEET = 10, IN = W / 2 - WALL, FLOOR = FEET + WALL, TOP = FEET + H, CY = 200, FACE = 83, UNDER = 366, SEG = 48, LEDGE = 364, LEAN = .16;

export default k => {
  const { group, at, turn, cyl, box, bar, many, tube, weld, revolve, washer, slab, roundRect, mesh, T } = k, { spring } = tools(k);
  /** Something round about y, turned so that it looks to the front. */
  const front = (m, z = 0) => { m.traverse(c => c.geometry?.rotateX(Math.PI / 2).translate(0, CY, z)); return m; };
  const plate = (w, h, x, y, z, d, hint, r = 0, holes = [], smooth = 8) => { const s = roundRect(w, h, Math.max(r, .01)); s.holes = holes; return mesh(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: smooth }).translate(x, y, z), hint); }, circle = (x, y, r) => new T.Path().absarc(x, y, r, 0, 2 * Math.PI, true);

  // Cabinet. Above the grille its front leans back, so that a player who stands can read the knobs.
  const skinned = M.black, bend = (x, y, a) => arc([x, y, 0], 9, a, a + Math.PI / 2, 5).map(([u, v]) => [u, v]), out = W / 2 - 9, lining = plate(2 * IN - .4, H - 2 * WALL - .4, 0, FEET + H / 2, -D / 2 + 1, D - 42, M.spruce, .5, [roundRect(2 * IN - 3, H - 2 * WALL - 3, 1, new T.Path())]);
  const corner = [-1, 1].flatMap(sx => [-1, 1].map(sz => [sx, sz])).map(([sx, sz]) => group(at(box(26, 26, 1.4, {}), sx * (W / 2 - 13), TOP - 26, sz * (D / 2 + .3) - .7), at(box(26, 1.4, 26, {}), sx * (W / 2 - 13), TOP, sz * (D / 2 - 13)), at(box(1.4, 26, 26, {}), sx * (W / 2 + .6), TOP - 26, sz * (D / 2 - 13))));
  const slope = m => { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0 && p.getY(i) > LEDGE) p.setZ(i, p.getZ(i) - (p.getY(i) - LEDGE) * Math.tan(LEAN)); m.geometry.computeVertexNormals(); return m; };
  const shell = weld(group(k.extrude([[-IN, LEDGE], [-W / 2, LEDGE], ...bend(-out, FEET + 9, Math.PI), ...bend(out, FEET + 9, Math.PI * 1.5), [W / 2, LEDGE], [IN, LEDGE], [IN, FLOOR], [-IN, FLOOR]], D, {}), slope(k.extrude([[IN, LEDGE], [W / 2, LEDGE], ...bend(out, TOP - 9, 0), ...bend(-out, TOP - 9, Math.PI / 2), [-W / 2, LEDGE], [-IN, LEDGE], [-IN, TOP - WALL], [IN, TOP - WALL]], D, {}))), skinned);
  const strap = tube([[-108, TOP + 3, 0], [-92, TOP + 9, 0], [-60, TOP + 21, 0], [0, TOP + 26, 0], [60, TOP + 21, 0], [92, TOP + 9, 0], [108, TOP + 3, 0]], 6, M.rubber, 40, 10); strap.geometry.scale(1, 1, 2);
  const cabinet = group(shell, lining, slope(weld(group(corner), M.nickel)), strap, many(slab(44, 5, 26, 6, {}), [[-104, TOP, 0], [104, TOP, 0]], M.nickel), many(cyl(13, 15, FEET, {}, 20), [-1, 1].flatMap(a => [-1, 1].map(b => [a * 250, 0, b * 88])), M.rubber));

  // Front: the cloth on its frame, and the board that carries the speaker. The weave is only a few loose threads: in a small drawing a close one fills in and turns black. bulge() is how far a point of the cloth goes with the air.
  const high = 334, mid = FLOOR + high / 2, half = IN - 5, bulge = (x, y) => Math.max(0, 1 - (x * x + (y - CY) ** 2) / 135 ** 2) ** 2;
  const sheetOf = (z, flip) => skin(Array.from({ length: 21 }, (_, i) => Array.from({ length: 31 }, (_, j) => [(j / 15 - 1) * half, mid + (i / 10 - 1) * (high / 2 - 4), z])), M.lightGrey, { flip });
  const weave = (() => { const pos = [], idx = []; for (let r = 0; r < 11; r++) for (let c = 0; c < 10; c++) { const x = (c - 4.5 + (r % 2 ? .25 : -.25)) * 53, y = mid + (r - 5) * 28.5, n = pos.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pos.push(x + u * 11, y + v * 1.5, 103.1); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return mesh(g, shade(M.grey, -.08)); })();
  const cloth = [sheetOf(102.6), sheetOf(102, true), weave], grille = group(cloth, plate(2 * IN - 9, high - 7, 0, mid, 97, 5, M.maple, 3, [roundRect(2 * IN - 40, high - 38, 3, new T.Path())]), plate(2 * IN - 2, high, 0, mid, 102, 3.4, M.white, 3, [roundRect(2 * IN - 13, high - 11, 3, new T.Path())]));
  const bolts = Array.from({ length: 8 }, (_, i) => { const a = (i + .5) / 8 * 2 * Math.PI; return [147 * Math.cos(a), CY + 147 * Math.sin(a)]; }), baffle = group(plate(2 * IN - 2, high + 2.4, 0, mid + 1.2, FACE, 13, M.maple, 1, [circle(0, CY - mid - 1.2, 138)], 28), weld(group(bolts.map(([x, y]) => bar([x, y, FACE - 9], [x, y, FACE + 14.5], 2.4, {}, 10))), M.steel));

  // Speaker: the cone with its rings, the coil that is glued to it, the frame and the magnet.
  const rings = 10, N = 40, cone = t => [131 - 111.5 * t, -6 - 53 * t ** .74 + (t > .06 && t < .72 ? .9 * Math.sin((t - .06) / .66 * rings * 2 * Math.PI) : 0)], paper = shade(M.grey, -.18), cap = Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI / 2; return [30 * Math.cos(a), -47 + 9 * Math.sin(a)]; });
  const sheet = group(front(revolve([...Array.from({ length: N + 1 }, (_, i) => cone(i / N)), ...Array.from({ length: 13 }, (_, i) => { const [r, y] = cone(1 - i / 12); return [r, y - 2.4]; })], { crease: .55 }, paper, SEG), FACE), front(revolve([...cap, [0, -39.2], [29, -47.4]], {}, shade(paper, -.12), 36), FACE));
  // The folds at the edge stay fixed outside and move with the cone inside: they are stretched about the plane of the rim.
  const folds = front(revolve([[149, 0], [142, 0], ...Array.from({ length: 10 }, (_, i) => [141 - i, -.55 * (i + 1) + (i % 4 < 2 ? .9 : -.3)]), [131, -6], [131, -7], [142, -1], [149, -1]], { crease: .55 }, shade(paper, .06), SEG)); folds.position.z = FACE;
  const membrane = group(sheet, folds, front(revolve([[153, -3.6], [153, 0], [149, 0], [149, -3.6]], {}, M.cork, SEG), FACE));
  // The coil sits in a gap of 8 mm. The spider, a disk with waves, keeps it in the middle.
  const voice = group(front(washer(19.3, 18.7, 30, shade(M.cork, .1), 40), FACE - 88), front(revolve([[19.4, 0], ...Array.from({ length: 14 }, (_, i) => [20.1 - (i % 2) * .4, i * .75]), [19.4, 10]], { crease: .9 }, M.copper, 40), FACE - 87), front(revolve([...Array.from({ length: 19 }, (_, i) => [19.5 + i * 2, 1.3 * Math.sin(i * Math.PI / 2)]), ...Array.from({ length: 19 }, (_, i) => [55.5 - i * 2, 1.3 * Math.sin((18 - i) * Math.PI / 2) - .7])], { crease: .5 }, shade(M.cane, -.12), 36), FACE - 66));
  const spoke = i => { const a = (i + .5) / 8 * 2 * Math.PI, c = Math.cos(a), n = Math.sin(a); return skin([[147, -6.4, 36], [61, -71, 16]].map(([r, z, w]) => [[r, z + 1.6, w], [r, z + 1.6, -w], [r - 1.6, z - 2.4, -w], [r - 1.6, z - 2.4, w]].map(([q, y, v]) => [q * c - v / 2 * n, CY + q * n + v / 2 * c, FACE + y])), {}, { around: true, ends: true }); };
  const drilled = (R, r, d, z, holes) => { const s = new T.Shape().absarc(0, 0, R, 0, 2 * Math.PI, false); s.holes = [circle(0, 0, r), ...holes.map(([x, y]) => circle(x, y - CY, 3))]; return mesh(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 40 }).translate(0, CY, z), {}); };
  const basket = weld(group(drilled(153.5, 142, 2, FACE - 5.8, bolts), Array.from({ length: 8 }, (_, i) => spoke(i)), front(revolve([[62, 0], [62, 10], [59, 10], [59, 2], [24, 2], [24, 0]], {}, {}, SEG), FACE - 77)), shade(M.paint, .02)), lugs = group(at(box(34, 16, 2, M.boxwood), 0, CY + 72, FACE - 60), many(box(5, 9, 1, {}), [[-10, CY + 82, FACE - 59.6], [10, CY + 82, FACE - 59.6]], M.brass));
  const magnet = group(front(washer(55, 20.8, 8, M.steel, SEG), FACE - 85.2), front(washer(67, 28, 17, M.iron, SEG), FACE - 102.4), front(cyl(55, 55, 7, M.steel, SEG), FACE - 109.6), front(revolve([[0, 0], [18, 0], [18, 24.6], [6, 24.6], [6, 20], [0, 20]], {}, shade(M.steel, .08), 40), FACE - 102.5));

  // Chassis: a steel tray that hangs below the lid. Its open side looks up, so the circuit is on top and the tubes hang down.
  const CW = 2 * IN - 1, wall = 1.8, z0 = -88, z1 = 106, ch = 64, lean = LEAN, chassis = group(weld(group(at(box(CW, wall, z1 - z0, {}), 0, UNDER, (z0 + z1) / 2), at(box(CW, ch, wall, {}), 0, UNDER, z0), [-1, 1].map(s => at(box(wall, ch, z1 - z0, {}), s * CW / 2, UNDER, (z0 + z1) / 2)), at(turn(box(CW, ch, wall, {}), -lean, 0, 0), 0, UNDER, z1)), M.silver), at(slab(150, 38, 66, 8, shade(M.silver, -.07)), -130, UNDER - 38.2, 20), many(washer(14, 10, 5, {}, 24), [[-240, 0], [-196, 0], [-152, 0], [-86, 0], [-42, 0], [2, 0]].map(([x]) => [x, UNDER - 5.1, -62]), M.nickel), many(washer(19, 14, 7, {}, 24), [[108, UNDER - 7.1, -56], [156, UNDER - 7.1, -56]], M.black));
  // On its slanted front: two jacks and three knobs for the plain channel, two jacks and six knobs for the one with reverb, and a lamp.
  const place = (x, up, out) => [x, UNDER + up * Math.cos(lean) + out * Math.sin(lean), z1 + 1.2 - up * Math.sin(lean) + out * Math.cos(lean)], dials = [-196, -157, -118, -8, 31, 70, 109, 148, 187], sockets = [-266, -238, -78, -50].map(x => [x, 31]), faceplate = at(turn(box(CW, 62, 2, M.black), -lean, 0, 0), 0, UNDER + 2, z1 + 2);
  const knob = revolve([[0, 0], [14, 0], [14, 1.4], [11, 3], [9.6, 4.4], [9, 15], [8, 16], [0, 16]], {}, {}, 28), knobs = weld(group(dials.map(x => at(turn(group(knob.clone()), Math.PI / 2 - lean, 0, 0), ...place(x, 31, 3)))), shade(M.black, .1)), marks = weld(group(dials.map((x, i) => at(turn(at(box(1.4, .6, 8.5, {}), 0, 16, 0), Math.PI / 2 - lean, 0, 0), ...place(x, 34, 3)))), M.white);
  const panel = group(faceplate, knobs, marks, weld(group(sockets.map(([x, u]) => at(turn(washer(8, 3.4, 3, {}, 20), Math.PI / 2 - lean, 0, 0), ...place(x, u, 3)))), M.nickel), weld(group([[0, 5, CW - 12, 1.2], [0, 57, CW - 12, 1.2], [-98, 31, 1.2, 51]].map(([x, u, w, h]) => at(turn(at(box(w, h, .5, {}), 0, -h / 2, 0), -lean, 0, 0), ...place(x, u, 2.4)))), M.white), at(turn(group(washer(11, 8, 4, M.nickel, 24), cyl(8, 5, 8, shade(M.felt, .15), 8)), Math.PI / 2 - lean, 0, 0), ...place(258, 31, 3)));
  // Circuit: two fiber boards with resistors and capacitors, and the pots behind the panel.
  const row = (n, x0, x1, z) => Array.from({ length: n }, (_, i) => [x0 + (x1 - x0) * i / (n - 1), UNDER + 13, z]), lying = (r, l) => cyl(r, r, l, {}, 12).geometry.rotateX(Math.PI / 2).translate(0, 0, -l / 2), circuit = group(at(box(400, 2.4, 62, shade(M.cork, -.12)), -62, UNDER + 9, -14), many(lying(4.6, 26), row(12, -246, 118, -16).filter((_, i) => i % 3 !== 1), M.paint), many(lying(2.2, 14), row(21, -254, 126, -26).filter((_, i) => i % 2), M.boxwood), many(lying(6.8, 34), row(4, -214, 90, -14).map(([x, y, z]) => [x + 14, y + 1, z]), shade(M.brass, .1)), many(lying(12, 15), dials.map(x => [x, UNDER + 31, 66]), M.nickel), many(bar([0, 0, 0], [0, 0, 42], .9, {}, 6), dials.flatMap(x => [[x - 6, UNDER + 14, 16], [x + 6, UNDER + 14, 16]]), M.white), many(bar([0, 0, 0], [0, 0, 26], .9, {}, 6), [-240, -196, -152, -86, -42, 2, 102, 114].flatMap(x => [[x - 4, UNDER + 9, -66], [x + 4, UNDER + 9, -66]]), M.felt));

  // Tubes hang with their pins up. The glass is cut open to show the plate, which catches the electrons.
  const OPEN = 2.1, glass = shade(M.silver, .12), blown = pts => [...pts, ...[...pts].reverse().map(([r, y]) => [Math.max(0, r - .9), y + (r < 3 ? 1.2 : 0)])];
  const small = x => group(revolve(blown([[9, 0], [10, -3], [10, -43], [8, -48], [3, -51], [2, -55], [0, -56]]), { open: OPEN }, glass, 32), [-3.7, 3.7].map(d => at(box(5.6, 27, 9, shade(M.grey, -.12)), d, -36, 0)), [-38, -7].map(y => at(cyl(8.6, 8.6, .8, M.white, 20), 0, y, 0)), at(cyl(5, 5, 1, M.silver, 16), 0, -43, 0)).translateX(x).translateY(UNDER - .4).translateZ(-62);
  const large = x => group(at(cyl(16.4, 17, 23, M.black, 28), 0, -23, 0), revolve(blown([[15, -22], [18.4, -33], [18.4, -78], [15, -88], [7, -94], [0, -95]]), { open: OPEN }, glass, 36), at(box(25, 44, 11, shade(M.grey, -.2)), 0, -76, 0), many(box(1.6, 44, 17, {}), [[-12.6, -76, 0], [12.6, -76, 0]], shade(M.grey, -.1)), [-79, -31].map(y => at(cyl(15.6, 15.6, 1, M.white, 24), 0, y, 0)), at(cyl(9, 9, 1.4, M.silver, 20), 0, -85, 0)).translateX(x).translateY(UNDER - 1).translateZ(-56);
  const preamp = group([-240, -196, -152, -86, -42, 2].map(small)), power = group([108, 156].map(large));
  // A transformer: iron sheets, and a round cap over the windings on each side.
  const iron = (w, h, d, x, z) => { const y = UNDER - h; return group(many(box(w, h, d / 9 - .35, {}), Array.from({ length: 9 }, (_, i) => [x, y, z + (i - 4) * d / 9]), M.iron), [-1, 1].map(s => { const m = slab(w * .72, d * .34, h * .72, 9, shade(M.black, .06)); m.geometry.rotateX(s * Math.PI / 2).translate(x, y + h / 2, z + s * d / 2); return m; }), many(cyl(2.4, 2.4, d + 5, {}, 8).geometry.rotateX(Math.PI / 2).translate(0, 0, -d / 2 - 2.5), [-1, 1].flatMap(a => [-1, 1].map(b => [x + a * (w / 2 - 5), y + h / 2 + b * (h / 2 - 5), z])), M.steel)); };
  const mains = iron(92, 76, 48, 228, -14), output = iron(66, 56, 30, 54, -4), reach = [[46, UNDER - 40, -22], [36, UNDER - 74, -30], [14, CY + 96, FACE - 72], [10, CY + 88, FACE - 60]], cable = [0, 1].map(i => tube(reach.map(([x, y, z], j) => [j === 3 ? (i ? 10 : -10) : x + i * 5, y, z]), 1.3, i ? M.black : M.white, 40, 7)); output.add(...cable);

  // Reverb: a tray with two long springs between two small transducers.
  const RL = 425, RW = 111, RH = 33, RX = 20, RZ = -56, RY = FLOOR + 1, tank = group(weld(group(box(RL, 1.2, RW, {}), [-1, 1].map(s => group(at(box(RL, RH, 1.2, {}), 0, 0, s * RW / 2), at(box(1.2, RH, RW, {}), s * RL / 2, 0, 0)))), M.silver), weld(group(at(box(372, 1.2, 74, {}), 0, 7, 0), [-1, 1].map(s => at(box(372, 11, 1.2, {}), 0, 7, s * 37))), shade(M.steel, -.1)), many(box(16, 17, 44, {}), [[-172, 8.4, 0], [172, 8.4, 0]], M.iron), many(slab(9, 14, 20, 4, {}), [[-160, 9.6, 0], [160, 9.6, 0]], M.copper), many(bar([-3, 0, 0], [12, 0, 0], 5, {}, 14), [[-RL / 2 - 9, 17, 20], [RL / 2, 17, 20]], M.brass)); tank.position.set(RX, RY, RZ);
  const coils = [-15, 15].map(z => { const m = spring(0, 0, -154, 154, 3, .55, 62, M.steel, 9); m.geometry.rotateY(Math.PI / 2); const g = at(group(m), RX, RY + 18, RZ + z); return g; }), reverb = group(tank, coils);
  const rear = (h, y) => group(plate(2 * IN - 3, h, 0, y, -D / 2 + 1, 9, skinned, 2), many(front(cyl(4, 2.6, 1.6, {}, 12)).geometry.translate(0, -CY, 0).rotateY(Math.PI), [-1, 1].flatMap(a => [-1, 0, 1].map(b => [b * 268, y + a * (h / 2 - 10), -D / 2 + 1])), M.nickel)), backs = group(rear(168, FLOOR + 85.5), rear(64, TOP - WALL - 33.5));

  const part = (name, note, node, explode) => ({ name, note, node: real(node), explode: (Array.isArray(explode[0]) ? explode : [explode]).map(e => e.map(v => v / 1000)) });
  const parts = [
    part('Cabinet', 'Wood under black cloth. The back stays half open.', cabinet, [0, 0, 0]),
    part('Grille', 'Thin cloth that lets the sound pass and keeps fingers out.', grille, [0, 0, 590]),
    part('Baffle', 'The board that holds the speaker.', baffle, [0, 0, 460]),
    part('Cone', 'Stiff paper. It pushes the air.', membrane, [0, 0, 325]),
    part('Voice coil', 'Copper wire in the gap of the magnet. The current moves it, and it moves the cone.', voice, [0, 0, 250]),
    part('Speaker frame', 'Steel. It keeps cone, coil and magnet in line.', group(basket, lugs), [0, 0, 150]),
    part('Speaker magnet', 'A ring that sends its field across a narrow gap.', magnet, [0, 0, 90]),
    part('Chassis', 'A steel tray that hangs below the lid.', chassis, [0, 410, -300]),
    part('Control panel', 'Jacks for the guitar, then volume, tone and reverb.', panel, [0, 410, -170]),
    part('Circuit', 'Resistors and capacitors shape the tone between the tubes.', circuit, [0, 485, -300]),
    part('Preamp tubes', 'Make the weak voltage of the guitar large.', preamp, [0, 95, -300]),
    part('Power tubes', 'Give the current for the speaker.', power, [0, 95, -300]),
    part('Power transformer', 'Turns the voltage of the wall socket into several others.', mains, [0, 95, -300]),
    part('Output transformer', 'Turns high voltage and little current into the opposite, for the speaker.', output, [0, 95, -230]),
    part('Reverb springs', 'Two long springs. The sound runs along them and comes back late.', reverb, [[0, 0, -260], [440, 0, -260]]),
    part('Back panels', 'Cover the wires. The gap between them lets out heat and sound.', backs, [[0, 0, -340], [610, 0, -340]]),
  ];

  // At 1 watt and 200 hertz a cone like this moves 0.16 mm to each side, and four times less for each octave above: Zollner 11.1.
  const swing = f => .16 * (200 / f) ** 2;
  const sway = cloth.map(m => { const p = m.geometry.attributes.position, at = Array.from({ length: p.count }, (_, i) => p.getZ(i)); return { p, at, by: at.map((_, i) => .5 * bulge(p.getX(i) * 1000, p.getY(i) * 1000)) }; });
  const play = {
    rings: () => ['Cone'],
    low: midi('E2'), high: midi('C#6'), middle: midi('E3'),
    act(note, t = 0) {
      const f = note == null ? 0 : hz(note), slow = f ? 2.2 + 1.3 * Math.log2(f / 82) : 0, loud = f ? Math.min(1, t / .05) * (.35 + .65 * Math.exp(-t * .9)) : 0, z = loud * .007 * (82 / Math.max(82, f)) ** .45 * Math.sin(2 * Math.PI * slow * t + .6);
      sheet.position.z = z; voice.position.z = z; folds.scale.z = 1 - z / .006; for (const { p, at, by } of sway) { for (let i = 0; i < at.length; i++) p.setZ(i, at[i] + z * by[i]); p.needsUpdate = true; } coils.forEach((c, i) => { c.rotation.x = loud * 1.1 * Math.sin(2 * Math.PI * slow * t - .8 - i); });
    },
    say(note) { const f = hz(note), s = `The cone goes out and in ${Math.round(f)} times in a second.`; return f > 150 ? `${s} At 1 watt it moves only about ${swing(f) < .01 ? swing(f).toFixed(3) : swing(f).toFixed(2)} mm to each side.` : `${s} Below about 110 hertz its stiff rim holds it back, so the lowest notes come out weaker.`; },
  };
  return Object.assign(k.assembly({ id: meta.id, name: meta.name, parts, dims: [W / 1000, (TOP + 30) / 1000, D / 1000] }), { play });
};
