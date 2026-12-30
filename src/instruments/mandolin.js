// Neapolitan mandolin with a bowl back, as made in Naples and Rome from about 1850 on: string 330 mm (en.wikipedia.org/wiki/Mandolin), 17 frets and machine heads (en.wikipedia.org/wiki/History_of_the_mandolin).
// The outline is measured on the straight front photo of V&A O372413, and scaled to the size of V&A O372400 (290 x 180 mm). Hole, scratch plate, fingerboard and ten frets to the body follow the photo of V&A O58936 (Petroni, Rome 1865), and so does the clasp.
// The bridge (110 mm long, 5 to 10 mm high, with a brass rod), the tailpiece with four posts and the 23 mm between the tuners follow a repairer of old mandolins (mandolinluthier.com). The order of the bars and the strip behind them follow a study of old mandolins from Naples (luth.org/2021_0352100-143-woll-vin). The depth of the bowl, the bend of the top, the size of the bars and the blocks are estimated.
import { M, shade } from '../core/materials.js';
import { midi } from '../core/music.js';
import { edging, flat, fretAt, hands, mm, neck as neckOf, playing, sideOf, staved, strand, wires } from './build/plucked.js';
import { arc, ribbon, skin, widthOf } from './build/shapes.js';

export const meta = {
  id: 'mandolin', name: 'Mandolin',
  caption: 'A Neapolitan mandolin in its parts. Press a key or a letter: the finger stops a pair of steel strings, and the pick goes to and fro over both.',
};
const OPEN = ['G3', 'D4', 'A4', 'E5'].map(midi), S = 330, NUT = -145, L = 290, RIBS = 21, FRETS = 17, HOLE = [108, 27], RING = 39.5, FOLD = 192, BEND = .15;
// Half width and place along the body.
const SIDE = [[19.5, 0], [27, 6.5], [32, 13.6], [35.3, 20.4], [38.8, 27.2], [42.2, 34], [45.6, 40.7], [49, 47.5], [52.4, 54.3], [55.8, 61.1], [59.5, 67.9], [66, 81.5], [71.5, 95], [76.2, 108.6], [80.2, 122.2], [84.1, 135.8], [87.5, 149.4], [89.6, 163], [91.4, 176.5], [92.6, 190], [93, 203.7], [92.5, 217], [90, 231], [84.6, 244.4], [77, 258], [71.3, 264.8], [62.5, 271.6], [49.5, 278.8], [32, 285.5], [15, 289], [0, L]];
// Half of the scratch plate from the ring to its tip and on to the middle, and half of the head: [half width, along].
const WING = [[[35.5, 125.3], [43, 124.6], [52, 128.5], [60, 136.5], [66.5, 143]], [[66.5, 143], [58, 146], [52, 151], [48, 158.5], [41.5, 163], [35, 163.5], [30.5, 168], [24, 172], [17.5, 171], [13.5, 168.3], [8, 173], [0, 176]]];
const HEAD = [[14.6, 0], [15.4, 5], [20, 12], [22.6, 21], [22, 34], [20.6, 50], [21, 68], [23.2, 86], [25.2, 97], [24, 104], [18, 106.5], [13, 111], [7, 116], [0, 118]];

export default k => {
  const { group, at, turn, box, cyl, ball, bar, extrude, many } = k, side = sideOf(SIDE, 46), half = widthOf(side), end = mm(L), nut = mm(NUT), fold = mm(FOLD), yT = mm(130), thin = mm(2.2), [hz, hr] = HOLE.map(mm), ring = mm(RING);
  const top = (x, z) => yT - Math.max(0, z - fold) * BEND, rim = z => top(0, z) - thin, mirror = pts => [...pts, ...pts.map(([x, z]) => [-x, z]).reverse()], circle = (r, n = 48, a = 0, b = 2 * Math.PI) => arc([0, hz, 0], r, a, b, n).map(([x, z]) => [x, z]);

  const bowl = staved(k, { side, n: RIBS, deep: z => half(z) * 1.35, rim, thick: mm(1.6) }), shell = bowl.shell(j => shade(M.rosewood, j % 2 ? .04 : .1), M.maple, shade(M.rosewood, .16), M.skin, mm(5));
  const cap = bowl.clasp(mm(214), u => mm(33 + 7 * Math.cos(u * Math.PI * 3) - 10 * u * u), mm(1.4), shade(M.rosewood, -.06), 8);
  const loft = (zs, low) => skin(zs.map(z => Array.from({ length: 21 }, (_, i) => { const [x, y, q] = bowl.at(mm(z), Math.PI * i / 20, -mm(2.2)); return [x, Math.max(y, rim(mm(z)) - mm(low)), q]; })), shade(M.spruce, -.08), { around: true, ends: true }), blocks = group(loft([2, 12, 22, 32], 80), loft([270, 276, 282, 286], 48));
  const across = ([z, h]) => at(box(2 * (half(mm(z)) - mm(4)), mm(h), mm(6), shade(M.spruce, .04)), 0, rim(mm(z)) - mm(h), mm(z)), bars = group([[71, 12], [146, 13], [167, 9]].map(across), skin([170, FOLD, 270].map(z => [[-8, 0], [8, 0], [8, 2.4], [-8, 2.4]].map(([x, d]) => [mm(x), rim(mm(z)) - mm(d), mm(z)])), shade(M.spruce, .04), { around: true, ends: true, flip: true }));

  // The top: two boards that meet in a bend behind the bridge. Around it and around the hole goes a band of ebony with pearl.
  const body = side.filter(([, z]) => z > 0), front = [side[0], ...body.filter(([, z]) => z < fold - mm(1)), [half(fold), fold]], back = [[half(fold), fold], ...body.filter(([, z]) => z > fold + mm(1))], tail = flat(k, mirror(back), thin, yT - thin, M.spruce), P = tail.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) - (P.getZ(i) - fold) * BEND); tail.geometry.computeVertexNormals();
  const line = (d, w, hint) => ribbon(edging(side, mm(d)), mm(w), top, hint), gems = (pts, step, y) => { const out = []; let left = step / 2; pts.slice(1).forEach(([x, z], i) => { const [a, b] = pts[i], l = Math.hypot(x - a, z - b); for (; left < l; left += step) out.push([a + (x - a) * left / l, y(b + (z - b) * left / l) + mm(.35), b + (z - b) * left / l, -Math.atan2(z - b, x - a), 1, 1, .62]); left -= l; }); return out; };
  const pearl = list => many(cyl(mm(1.5), mm(1.5), mm(.4), {}, 4), list, { ...M.pearl, eachId: false });
  const plate = group(flat(k, mirror(front), thin, yT - thin, M.spruce, [circle(hr, 48).slice(0, -1)]), tail, line(.7, 1.4, M.ivory), line(4, 5, M.ebony), pearl(gems(edging(side, mm(4), mm(8)), mm(4.6), z => top(0, z))));
  const band = (r, w, hint, lift) => ribbon(circle(r, 64, 0, 6.31), w, () => yT, hint, lift), rose = group(band((hr + ring) / 2, ring - hr - mm(.6), M.ebony), band(hr + mm(1.3), mm(1.2), M.ivory, mm(.6)), band(ring - mm(1), mm(1), M.ivory, mm(.6)), pearl(gems(circle((hr + ring) / 2, 64), mm(5), () => yT + mm(.2))));
  const wing = WING.map(p => sideOf(p, 22)).flat(), low = arc([0, hz, 0], ring + mm(.4), Math.asin((wing[0][1] - hz) / ring), Math.PI - Math.asin((wing[0][1] - hz) / ring), 24).map(([x, z]) => [x, z]), guard = group(flat(k, [...mirror(wing), ...low.slice(1, -1).reverse()], mm(.6), yT, shade(M.rosewood, -.12)), [1, -1].map(s => ribbon([...wing.filter(([x]) => x > mm(2)), [mm(1.8), mm(176)]].map(([x, z]) => [s * (x - mm(1.8)), z - mm(1.2) * (z > mm(146))]), mm(.8), () => yT + mm(.6), M.ivory)));

  // Neck and head. On the head x goes across, y up from its face and -z along it from the nut.
  const wB = z => mm(14.4) + mm(3.7) * (z - nut) / -nut, tilt = .21, start = nut - mm(4.6), lean = (...o) => at(turn(group(...o), -tilt, 0, 0), 0, yT, start), H = (x, u, v) => [x, yT - u * Math.sin(tilt) + v * Math.cos(tilt), start - u * Math.cos(tilt) - v * Math.sin(tilt)], face = yT + mm(3.6), wood = M.walnut;
  const crown = mirror(sideOf(HEAD, 40).map(([x, u]) => [x, -u])), neck = group(neckOf(k, 14, t => { const z = start + (0 - start) * t; return [wB(z) + mm(1.6) * t ** 9, mm(15 + 9 * t ** 2.2 + 4.8 * t ** 9), yT, z]; }, wood), lean(flat(k, crown, mm(13), -mm(13), wood), flat(k, crown, mm(1), 0, M.ebony), many(cyl(mm(3), mm(3), mm(.5), {}, 4), Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4) * mm(5), mm(1), -mm(56) + Math.sin(i * Math.PI / 4) * mm(5), -i * Math.PI / 4, 1, 1, .5]), { ...M.pearl, eachId: false })));
  const fretZ = n => nut + mm(fretAt(S, n)), last = hz - Math.sqrt(ring ** 2 - wB(mm(75)) ** 2), turnIn = Math.asin(wB(last) / ring), board = flat(k, [[-wB(nut), nut], [wB(nut), nut], ...circle(ring, 14, -Math.PI / 2 + turnIn, -Math.PI / 2 - turnIn), ], face - yT, yT, M.ebony), dots = pearl([[5], [7], [10], [12, 5], [12, -5]].map(([n, x = 0]) => [mm(x), face, (fretZ(n) + fretZ(n - 1)) / 2, 0, 1.5]));
  const fingerboard = group(board, dots), frets = wires(k, Array.from({ length: FRETS }, (_, i) => [fretZ(i + 1), wB(fretZ(i + 1))]), face, M.nickel, mm(1.5), mm(.9)), nutPart = at(box(mm(28.8), mm(4.8), mm(4.4), M.ivory), 0, yT, nut - mm(2.3));

  // Machine heads: two strips behind the head. A button turns a worm, the worm turns a wheel, and the wheel turns the post with the string.
  const POST = [22, 45, 68, 91], px = mm(12.5), lie = (x0, x1, r, u, hint, seg) => bar([x0, -mm(16.6), -mm(u)], [x1, -mm(16.6), -mm(u)], r, hint, seg), one = (s, u) => { const knob = ball(mm(8), M.ivory, 18); knob.geometry.scale(1, .5, .85); return [at(cyl(mm(2.6), mm(2.6), mm(26), M.nickel, 14), s * px, -mm(17), -mm(u)), at(cyl(mm(4.6), mm(4.6), mm(.9), M.brass, 18), s * px, mm(1), -mm(u)), at(cyl(mm(6.2), mm(6.2), mm(3), shade(M.brass, -.12), 16), s * px, -mm(18.1), -mm(u)), lie(s * mm(8), s * mm(17), mm(2.4), u + 8.2, M.nickel, 10), lie(s * mm(17), s * mm(33), mm(1.4), u + 8.2, M.nickel, 8), [6.6, 18.4].map(x => at(box(mm(1.6), mm(5), mm(5), M.brass), s * mm(x), -mm(19.2), -mm(u + 8.2))), at(knob, s * mm(38), -mm(16.6), -mm(u + 8.2))]; };
  const machines = lean([1, -1].flatMap(s => [at(box(mm(14), mm(1.2), mm(94), M.brass), s * px, -mm(14.3), -mm(59)), ...POST.flatMap(u => one(s, u).flat())]));

  // The end of the bowl at x and the depth h, for the tailpiece: a plate with four posts, and a strip of bone in the edge.
  const wall = (x, h) => { let a = mm(230), b = end; for (let i = 0; i < 24; i++) { const z = (a + b) / 2, d = half(z) * 1.35; if (d > h && half(z) * Math.sqrt(1 - (h / d) ** 2) > Math.abs(x)) a = z; else b = z; } return a; }, xs = Array.from({ length: 13 }, (_, i) => mm(i - 6) * 3.2), edge = rim(end), postX = i => mm((i - 1.5) * 9), hook = mm(11);
  const pin = i => { const z = wall(postX(i), hook) + mm(1.6); return group(bar([postX(i), edge - hook, z], [postX(i), edge - hook, z + mm(7)], mm(1.5), M.brass, 10), at(ball(mm(2.3), M.brass, 12), postX(i), edge - hook, z + mm(7))); }, plateRow = x => { const h = mm(25 - 7 * (x / mm(19.2)) ** 2 + 1.6 * Math.cos(x / mm(19.2) * Math.PI * 3)); return [[mm(2.5), 2.6], [h, 2.6], [h, 1.5], [mm(2.5), 1.5]].map(([d, g]) => [x, edge - d, wall(x, d) + mm(g)]); };
  const tailpiece = group(skin(xs.map(plateRow), M.brass, { around: true, ends: true }), OPEN.map((_, i) => pin(i)), skin(xs.map(x => { const z = wall(x, 0), y = top(0, z); return [[-1.5, 1], [1.4, 1], [1.4, -2.4], [-1.5, -2.4]].map(([a, b]) => [x, y + mm(b), z + mm(a)]); }), M.ivory, { around: true, ends: true }));

  // Four pairs of steel strings. The two low pairs are wound.
  const zB = nut + mm(S), high = yT + mm(9.2), gauge = [.48, .36, .28, .25], place = (i, s, t) => [(i / 3 - .5) * mm(20 + 17 * t) + s * mm(1.1 + .1 * t), face + mm(1.2) + (high - face - mm(1.2)) * t, nut + mm(S) * t], hintOf = i => (i < 2 ? M.silver : M.steel);
  const string = (i, s) => { const left = i < 2 ? -1 : 1, outer = s === left, u = mm(POST[(i === 0 || i === 3 ? 0 : 2) + (outer ? 0 : 1)]), a = place(i, s, 0), c = place(i, s, 1), r = mm(gauge[i]), x = postX(i) + s * mm(1.3), z = wall(x, 0); return group(strand(k, [H(left * (px - mm(2.8)), u, mm(6.4)), [a[0], a[1] - mm(.7), nut - mm(4.6)], a, c, [x, top(0, z) + mm(1.2) + r, z - mm(1.2)], [x, top(0, z) + mm(.8) + r, z + mm(1.6)], [x, edge - hook, z + mm(5.5)]], r, hintOf(i)), lean(at(cyl(mm(3.3), mm(3.3), mm(3.4), hintOf(i), 12), left * px, mm(4.8), -u))); }, strings = group(OPEN.flatMap((_, i) => [-1, 1].map(s => string(i, s))));
  const foot = [[55, 0], [55, 2.6], [51, 4.2], [40, 4.6], [31, 5.2], [25, 7.4], [21, 8], [0, 8]], bridge = group(at(extrude(mirror(foot.map(([x, y]) => [mm(x), mm(y)])).slice(0, -1), mm(6), M.ebony), 0, yT, zB), bar([-mm(21), yT + mm(8.1), zB], [mm(21), yT + mm(8.1), zB], mm(.8), M.brass, 10));

  // The pick stands on its tip and goes across a pair. At rest it lies on the top.
  const leaf = extrude(mirror([[0, 0], [2.4, 1.6], [6.5, 9], [10, 18], [11, 25], [8.5, 31], [4, 33.6]].map(([x, y]) => [mm(x), mm(y)])).slice(0, -1), mm(.9), shade(M.copper, .08)); leaf.geometry.rotateY(Math.PI / 2); const pick = group(leaf), h = hands(k, mm(4.2), pick), strike = (i, t, p) => { if (i == null) { pick.rotation.set(Math.atan(BEND), .5, -Math.PI / 2); return void pick.position.set(mm(38), top(0, mm(226)) + mm(.6), mm(226)); } const a = Math.cos(t * 2 * Math.PI * 6); pick.rotation.set(0, 0, 0); pick.position.set(p[0] - mm(4.4 * a), p[1] - mm(1.4 - 1.2 * a * a), p[2]); }; strike(null);

  const up = mm(55), part = (name, note, node, explode, more) => ({ name, note, node, explode, ...more });
  const parts = [
    part('Top', 'Spruce. It is bent behind the bridge, which helps it to carry the pull of the steel strings.', plate, [0, up * 3.3, 0]),
    part('Rosette', 'A ring of dark wood and pearl around the open sound hole.', rose, undefined, { on: 'Top' }),
    part('Scratch plate', 'It guards the soft top from the pick.', guard, undefined, { on: 'Top' }),
    part('Bars', 'Three strips of spruce across the top, on its inside, and a flat one along its middle.', bars, [0, up * 2.1, 0]),
    part('Bowl', `${RIBS} thin ribs of rosewood, bent and glued edge to edge.`, shell, [0, 0, 0]),
    part('End clasp', 'A band of wood over the end, where all ribs meet.', cap, [0, 0, mm(75)]),
    part('Blocks', 'One holds the neck, the other one holds the tailpiece.', blocks, [0, up * 1.15, 0]),
    part('Neck and head', 'The head leans back, so the strings press on the nut.', neck, [0, 0, -mm(75)]),
    part('Fingerboard', 'Ebony. It lies on the neck and on the top, and it ends at the sound hole.', fingerboard, [0, up * 1.5, -mm(75)]),
    part('Frets', `${FRETS} bars of metal. Ten of them are free of the body.`, frets, [0, up * 2.5, -mm(75)]),
    part('Nut', 'Its slots space the eight strings.', nutPart, [0, up * 3.2, -mm(100)]),
    part('Tuning machines', 'One worm and one wheel for each string. The posts go through the head.', machines, [0, 0, -mm(225)]),
    part('Bridge', 'It stands loose on the top. The strings press it down.', bridge, [0, up * 4.1, 0]),
    part('Tailpiece', 'Four posts hold the loops of the strings. The pull goes into the block behind it.', tailpiece, [0, 0, mm(130)]),
    part('Strings', 'Steel: four pairs, tuned like a violin. The low pairs are wound with wire.', group(strings, h.node), [0, up * 5.7, 0]),
    part('Pick', 'It strikes the two strings of a pair one after the other.', pick, [0, 0, 0], { on: 'Strings' }),
  ];
  const name = ['G', 'D', 'A', 'E'], base = playing({ open: OPEN, S, frets: FRETS, on: (i, t) => place(i, -1, t), mid: (i, t) => place(i, 0, t), h, strike, wood: () => ' of steel', size: mm(11), lift: mm(3.4), at: .74, call: i => `${name[i]} strings` });
  const play = { ...base, middle: midi('A4'), say: note => `${base.say(note)} The pick goes to and fro over the pair.` };
  return Object.assign(k.assembly({ id: 'mandolin', name: meta.name, parts, dims: [mm(186), yT, end - nut + mm(120)] }), { play });
};
