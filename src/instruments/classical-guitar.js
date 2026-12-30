// Classical guitar after Antonio de Torres. The outline, the sound hole, the bridge, the head and the places of the strings are measured on a photo of his guitar "La Leona" of 1856 (Wikimedia Commons), with the string length of 650 mm as the scale.
// The body is 458 mm long and 338 mm wide, a little smaller than most guitars of today. The depth, the braces inside and the thickness of the woods are estimated from descriptions of his work.
import { M, shade } from '../core/materials.js';
import { midi } from '../core/music.js';
import { flat, fretAt, hands, mm, neck, playing, sideOf, strand, wires } from './build/plucked.js';
import { arc, plate, ribbon, skin, widthOf } from './build/shapes.js';

export const meta = {
  id: 'classical-guitar', name: 'Classical guitar',
  caption: 'A guitar after the Spanish maker Antonio de Torres. Take off the top to see the fan of thin struts that carries it.',
};
const OPEN = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'].map(midi), S = 650, NUT = -326, L = 458, FRETS = 19, HOLE = [144, 45];
// Half width and place along the body.
const SIDE = [[0, 0], [28, .2], [48, 1.2], [64, 4], [87, 14.4], [101, 24.9], [111, 35.3], [118, 45.8], [123.3, 56.2], [126.6, 66.7], [128.4, 77.2], [129.2, 87.6], [128.5, 98], [126.6, 108.6], [124.3, 119], [121, 129.5], [117.7, 140], [115.1, 150.4], [112.9, 161], [111.8, 171.4], [112.5, 181.8], [115.1, 192.3], [119.4, 202.7], [124.6, 213.2], [130.5, 223.7], [136.6, 234], [142.6, 244.6], [148.2, 255], [153.1, 265.5], [157.5, 276], [161.2, 286.5], [164.2, 297], [166.5, 307.4], [168.2, 317.9], [169, 328], [169, 339], [168.2, 349], [166.8, 359.7], [164.3, 370], [160.7, 380.6], [156, 391], [150.1, 401.6], [142.3, 412], [132.1, 422.5], [118.4, 433], [99.7, 443.4], [72, 451.8], [40, 456.8], [0, L]];

export default k => {
  const { group, at, box, cyl, ball, many, weld } = k, clamp = v => Math.min(1, Math.max(0, v)), side = sideOf(SIDE, 72), half = widthOf(side), end = mm(L), nut = mm(NUT), yT = mm(102), thin = mm(2.4), wide = mm(2.2), [hz, hr] = HOLE.map(mm), saddle = nut + mm(S), dark = M.rosewood, cedar = shade(M.pear, -.08);
  // Heights: the back is a little arched and rises toward the neck. y = 0 is its lowest point.
  const rim = z => mm(4 + 6 * (1 - z / end)), backY = (z, s) => rim(z) - mm(4) * (1 - s * s) * Math.sin(Math.PI * Math.min(1, Math.max(0, z / end))) ** .5, top = () => yT;
  const poly = d => { const q = side.map(([x, z]) => [Math.max(0, x - d), Math.min(end - d, Math.max(d, z))]); return [...q, ...q.slice(1, -1).reverse().map(([x, z]) => [-x, z])]; }, wall = (f, a, b, flip, hint) => skin([f.map(([x, z]) => [x, a(z), z]), f.map(([x, z]) => [x, b(z), z])], hint, { around: true, flip }), circle = (r, n = 48) => arc([0, 0, 0], 1, 0, 2 * Math.PI, n).slice(0, n).map(([x, z]) => [x * r, hz + z * r]);

  // Top, rosette and what is glued under the top.
  const line = (d, w, hint) => { const q = poly(mm(d)); return ribbon([...q, q[0]], mm(w), top, hint); };
  const board = group(flat(k, poly(0), thin, yT - thin, M.spruce, [circle(hr)]), line(1.2, 2.2, M.rosewood), line(3.4, .8, M.ebony));
  const ring = (r, w, hint, lift) => ribbon(arc([0, hz, 0], mm(r), 0, 2 * Math.PI, 72), mm(w), top, hint, mm(lift)), rosette = group(ring(50.8, 11.4, M.rosewood, .4), ring(45.9, 1.6, M.maple, .8), ring(48.4, .9, M.maple, .8), ring(53.2, .9, M.maple, .8), ring(55.7, 1, M.maple, .8), many(box(mm(2.1), mm(.5), mm(1.7)), Array.from({ length: 72 }, (_, i) => { const a = i * Math.PI / 36; return [Math.cos(a) * mm(50.8), yT + mm(.5), hz + Math.sin(a) * mm(50.8), -a]; }), { ...M.maple, eachId: false }));
  /** A strut under the top from a to b [x, z], flat above and round below, thin at both ends. */
  const strut = (a, b, w, h) => skin(Array.from({ length: 9 }, (_, i) => { const t = i / 8, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], q = h * Math.min(1, .3 + 6 * Math.min(t, 1 - t)); return [[1, 0], [1, .45], [.4, 1], [-.4, 1], [-1, .45], [-1, 0]].map(([u, v]) => [mm(x + n[0] * w / 2 * u), yT - thin - mm(q * v), mm(z + n[1] * w / 2 * u)]); }), shade(M.spruce, .06), { around: true, ends: true });
  // Seven struts spread from a point near the 12th fret. Two more close the fan at its lower end.
  const spread = [-3, -2, -1, 0, 1, 2, 3].map(i => { const a = i * .087, r0 = 208 + Math.abs(i) * 1.5, r1 = 432 - i * i * 4.4; return strut([Math.sin(a) * r0, Math.cos(a) * r0], [Math.sin(a) * r1, Math.cos(a) * r1], 7, 4.2); }), close = [1, -1].map(s => strut([s * 4, 443], [s * 112, 398], 7, 4)), fan = group(spread, close);
  const cross = ([z, h, w]) => { const x = half(mm(z)) - mm(3); return flat(k, [[-x, mm(z - w / 2)], [x, mm(z - w / 2)], [x, mm(z + w / 2)], [-x, mm(z + w / 2)]], mm(h), yT - thin - mm(h), shade(M.spruce, .02)); }, bars = group([[88, 16, 6.5], [199, 17, 6.5]].map(cross), [1, -1].map(s => at(box(mm(16), mm(3), mm(98), shade(M.spruce, .02)), s * mm(59), yT - thin - mm(3), mm(143.5))));

  // Sides with the small blocks that hold the top, the lining of the back and the end block.
  const under = z => yT - thin, low = z => rim(z) + mm(2.2), way = side.filter(([, z]) => z > mm(6) && z < end - mm(2)), step = []; { let d = 0; for (let i = 1; i < way.length; i++) { const [a, p] = way[i - 1], [b, q] = way[i], l = Math.hypot(b - a, q - p); while (d < l) { const t = d / l; step.push([a + (b - a) * t, p + (q - p) * t, Math.atan2(b - a, q - p)]); d += mm(12); } d -= l; } }
  const sides = group(wall(poly(0), under, low, false, dark), wall(poly(wide), under, low, true, shade(M.rosewood, .12)), skin([poly(0), poly(wide)].map(q => q.map(([x, z]) => [x, under(z), z])), dark, { around: true, flip: true }), skin([poly(0), poly(wide)].map(q => q.map(([x, z]) => [x, low(z), z])), dark, { around: true }),
    many(box(mm(4.5), mm(9), mm(9), {}), step.flatMap(([x, z, a]) => [1, -1].map(s => [s * (x - wide - mm(2) * Math.cos(a)), yT - thin - mm(9.2), z + mm(2) * Math.sin(a), s * a])), { ...M.maple, eachId: false }), wall(poly(mm(6)), z => low(z) + mm(12), low, true, M.maple), wall(poly(mm(6)), z => low(z) + mm(12), z => low(z) + mm(11.9), false, M.maple), skin([poly(wide), poly(mm(6))].map(q => q.map(([x, z]) => [x, low(z) + mm(12), z])), M.maple, { around: true, flip: true }), at(box(mm(66), yT - thin - rim(end) - mm(3), mm(15), M.maple), 0, rim(end) + mm(2.6), end - mm(10.5)), at(box(mm(8), yT - thin - low(end) - mm(.6), mm(.8), M.maple), 0, low(end) + mm(.3), end));
  const floor = plate(side, (z, s) => backY(z, s) + mm(2.2), mm(2.2), dark, 14), inner = (z, x) => backY(z, x / half(z)) + mm(2);
  // Three braces across the back, with their lower side cut to its arch, and a flat strip over the middle joint.
  const braces = [96, 205, 335].map(mm).map(z => { const x = half(z) - mm(5), low = Array.from({ length: 13 }, (_, i) => x * (i / 6 - 1)), high = inner(z, 0) + mm(13), foot = v => inner(z, v); return at(k.extrude([...low.map(v => [v, foot(v)]), [x, foot(x) + mm(4)], [x - mm(26), high], [mm(26) - x, high], [-x, foot(x) + mm(4)]], mm(7), shade(M.maple, -.04)), 0, 0, z); });
  const spine = skin(Array.from({ length: 25 }, (_, i) => mm(28 + (L - 46) * i / 24)).map(z => [[-11, 0], [-11, 1.4], [-6, 2], [6, 2], [11, 1.4], [11, 0]].map(([x, h]) => [mm(x), inner(z, mm(x)) + mm(h), z])), M.maple, { around: true, ends: true }), back = group(floor, braces, spine);

  // The neck. Its heel holds the sides in two slots, and its foot goes on inside the body.
  const face = yT + mm(.2), thick = mm(6.4), yB = face + thick, wB = z => mm(24.8) + mm(6.1) * (z - nut) / -nut, tall = face - rim(0) - mm(.6), deep = z => mm(15.5) + mm(3) * (z - nut) / -nut;
  // The heel: from 58 mm before the body its lower side bends down in a quarter of an oval, and it gets narrow there. low: half its width at the deepest point.
  const HEEL = mm(58), FOOT = mm(13), curve = [...Array.from({ length: 9 }, (_, i) => [nut + (-HEEL - nut) * i / 9, 0]), ...Array.from({ length: 17 }, (_, i) => { const a = i / 16 * Math.PI / 2; return [-HEEL + (HEEL - FOOT) * Math.sin(a), 1 - Math.cos(a)]; }), [-FOOT / 2, 1], [-mm(.1), 1]];
  const shaft = neck(k, curve.length - 1, t => { const [z, g] = curve[Math.round(t * (curve.length - 1))], u = clamp((z + HEEL) / HEEL); return [wB(z), deep(z) + g * (tall - deep(z)), face, z, g ? mm(3 + 9 * u * u) : 0, 0, Math.min(1, u * 1.6)]; }, cedar, 26);
  const foot = weld(group(at(box(mm(58), yT - rim(0) - mm(9), mm(20)), 0, rim(0) + mm(4), mm(12.6)), at(box(mm(52), mm(12), mm(42)), 0, rim(0) + mm(4), mm(30))), cedar);
  const tilt = .26, H = (x, u, v) => [x, yB - mm(1.5) - u * Math.sin(tilt) + v * Math.cos(tilt), nut - mm(5) - u * Math.cos(tilt) - v * Math.sin(tilt)], wide_ = u => (u < mm(34) ? mm(24.8) + u * 6.6 / 34 : mm(31.4) + (u - mm(34)) * 5.2 / 90); // u along the head from the nut, v up from its face
  const lobes = [...arc([31, 138, 0], 6.6, -.5, Math.PI * .86, 8).map(([x, u]) => [x, u]), ...arc([0, 132, 0], 24, .34, Math.PI - .34, 20).map(([x, u]) => [x, u + 1.5]), ...arc([-31, 138, 0], 6.6, Math.PI * .14, Math.PI + .5, 8).map(([x, u]) => [x, u])], headLine = [[-24.8, 0], [24.8, 0], [31.4, 34], [36.6, 124], [36.9, 134], ...lobes, [-36.9, 134], [-36.6, 124], [-31.4, 34]];
  const slot = s => [[s * 6.6, 27], [s * 21.4, 27], [s * 28.4, 122], ...arc([s * 21, 122, 0], 7.4, s > 0 ? 0 : Math.PI, s > 0 ? Math.PI : 0, 10).map(([x, u]) => [x, u]), [s * 13.6, 122]], slab = (h, v, hint) => { const m = k.extrude(headLine.map(([x, u]) => [mm(x), mm(u)]), h, hint, [slot(1), slot(-1)].map(q => q.map(([x, u]) => [mm(x), mm(u)]))); m.geometry.rotateX(-Math.PI / 2).translate(0, v - h / 2, 0).rotateX(-tilt).translate(...H(0, 0, 0)); return m; };
  // The end of the neck follows the slope of the head.
  const N = shaft.geometry.attributes.position; for (let i = 0; i < N.count; i++) if (N.getZ(i) < nut + mm(.5)) N.setZ(i, nut - mm(5.2) - (N.getY(i) - yB + mm(1.5)) * Math.tan(tilt)); shaft.geometry.computeVertexNormals();
  const cap = flat(k, [...Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI; return [mm(12.6) * Math.cos(a), -(FOOT + mm(1)) * Math.sin(a) ** .8]; })].reverse(), mm(2.4), rim(0) - mm(1.8), dark), headNode = group(slab(mm(18), -mm(2), cedar), slab(mm(2.2), mm(.2), M.rosewood)), arm = group(shaft, cap, foot, headNode);

  // Fingerboard: its end follows the sound hole.
  const last = hz - Math.sqrt(hr * hr - wB(mm(110)) ** 2), curveEnd = arc([0, hz, 0], hr, -Math.PI / 2 + Math.asin(wB(mm(110)) / hr), -Math.PI / 2 - Math.asin(wB(mm(110)) / hr), 14).map(([x, z]) => [x, z]), fretZ = n => nut + mm(fretAt(S, n)), fingerboard = flat(k, [[-wB(nut), nut], [wB(nut), nut], [wB(last), last], ...curveEnd.slice(1, -1), [-wB(last), last]], thick, face, M.ebony), gap = n => { const d = hz - fretZ(n); return d < hr ? Math.sqrt(hr * hr - d * d) + mm(.6) : 0; };
  const frets = wires(k, Array.from({ length: FRETS }, (_, i) => [fretZ(i + 1), wB(fretZ(i + 1)) - mm(.6), gap(i + 1)]), yB), nutPart = at(box(mm(49.6), mm(9), mm(4.6), M.bone), 0, yB - mm(6.6), nut - mm(2.3));

  // The bridge: two wings, a bone saddle and the block to which the strings are tied.
  const wing = s => skin([[42, 6.2], [48, 4.6], [90, 3.6], [95, 2.4]].map(([x, h]) => [[-9, 0], [-9, h * .55], [-6, h], [15, h], [19, h * .55], [19, 0]].map(([z, y]) => [s * mm(x), yT + mm(y), saddle + mm(z)])), dark, { around: true, ends: true, flip: s > 0 }), bridge = group(wing(1), wing(-1), at(box(mm(84), mm(6.4), mm(12), dark), 0, yT, saddle - mm(1.6)), at(box(mm(84), mm(3), mm(4), dark), 0, yT, saddle + mm(6)), at(box(mm(84), mm(8.6), mm(11.5), dark), 0, yT, saddle + mm(13.3)), [8.2, 18.4].map(z => at(box(mm(78), mm(1), mm(1.8), M.bone), 0, yT + mm(8.4), saddle + mm(z)))), saddlePart = at(box(mm(80), mm(10.6), mm(2.6), M.bone), 0, yT + mm(.6), saddle + mm(.2));

  // Machine heads: a plate on each side with three worms, wheels, rollers and buttons.
  const post = [42, 73.5, 105], roller = (s, u) => { const x = wide_(mm(u)), geo = (m, dx, du, dv, rot) => { m.geometry.applyMatrix4(new k.T.Matrix4().makeRotationX(-tilt)); const [, y, z] = H(0, mm(u + du), mm(dv)); m.position.set(s * dx, y, z); return m; }, lie = (r, l, hint, seg) => { const m = cyl(r, r, l, hint, seg); m.geometry.translate(0, -l / 2, 0).rotateZ(Math.PI / 2); return m; }, up = (r, l, hint, seg) => { const m = cyl(r, r, l, hint, seg); m.geometry.translate(0, -l / 2, 0); return m; };
    const button = ball(mm(8.5), M.ivory, 18); button.geometry.scale(.45, .72, 1); return group(geo(lie(mm(4.6), mm(15.5), M.bone, 16), x - mm(15.6), 0, -9), geo(lie(mm(2), mm(10), M.brass, 10), x - mm(3), 0, -9), geo(lie(mm(6), mm(3.2), shade(M.brass, -.12), 14), x + mm(3.4), 0, -9), geo(up(mm(2.6), mm(12), M.brass, 10), x + mm(3.6), -8.2, -10), geo(up(mm(1.5), mm(18), M.brass, 8), x + mm(3.6), -8.2, -22), geo(button, x + mm(3.6), -8.2, -34)); };
  const strip = s => skin([26, 117].map(u => [[.2, -15], [1.4, -15], [1.4, -3], [.2, -3]].map(([d, v]) => H(s * (wide_(mm(u)) + mm(d)), mm(u), mm(v)))), M.brass, { around: true, ends: true, flip: s < 0 }), machines = group([1, -1].flatMap(s => [strip(s), ...post.map(u => roller(s, u))]));

  // Strings: three of plain nylon, three of nylon silk with silver wire around it.
  const place = (i, t) => { const x = (i / 5 - .5) * mm(41.5 + 14.1 * t), a = yB + mm(1.3), b = yT + mm(11.4 - i * .18); return [x, a + (b - a) * t, nut + (saddle - nut) * t]; }, gauge = [.56, .48, .4, .52, .42, .36], strings = group(OPEN.map((_, i) => { const r = mm(gauge[i]), hint = i < 3 ? M.silver : M.gut, a = place(i, 0), b = place(i, 1), low = i < 3, u = mm(post[low ? i : 5 - i]), s = low ? -1 : 1, x = s * (wide_(u) - mm(20) + (low ? i : 5 - i) * mm(2.2)), p = H(x, u - mm(1), -mm(4.6)), coil = cyl(mm(5.4), mm(5.4), mm(4.5), hint, 12); coil.geometry.translate(0, -mm(2.25), 0).rotateZ(Math.PI / 2).translate(...H(x, u, -mm(9)));
    const z = d => saddle + mm(d), y = d => yT + mm(d); return group(strand(k, [[a[0], a[1], a[2] - mm(4)], a, b, [b[0], y(6), z(7)]], r, hint), strand(k, [[a[0], a[1], a[2] - mm(4)], H(a[0] + (x - a[0]) * mm(25) / u, mm(26), mm(1.4)), p], r, hint), coil, strand(k, [[b[0], y(5), z(19.4)], [b[0], y(9.6), z(19.6)], [b[0], y(10), z(8.2)], [b[0] + mm(1.6), y(6.4), z(6.6)], [b[0] + mm(3.2), y(10), z(8.4)], [b[0] + mm(5.6), y(9.8), z(19)]], r, hint)); }));

  const h = hands(k, mm(5.2)), up = mm(64), away = -mm(120), part = (name, note, node, explode, more) => ({ name, note, node, explode, ...more });
  const parts = [
    part('Top', 'Spruce, about 2.5 mm thin. Most of the sound comes from here.', board, [0, up * 4.3, 0]),
    part('Rosette', 'A ring of colored wood around the sound hole. It is let into the top.', rosette, undefined, { on: 'Top' }),
    part('Fan braces', 'Seven thin struts of spruce under the top. Two more close the fan.', fan, [[0, up * 3.1, 0], [mm(420), up * 3.1, 0]]),
    part('Cross bars', 'Two strong bars above and below the sound hole.', bars, [0, up * 2.1, 0]),
    part('Sides', 'Rosewood, bent over heat. Small glued blocks hold the top.', sides, [0, up * .85, 0]),
    part('Back', 'Rosewood with three braces and a strip along the middle joint.', back, [0, 0, 0]),
    part('Neck and head', 'Light cedar in one line from the head to the foot inside the body.', arm, [0, up * .85, away]),
    part('Fingerboard', 'Ebony, flat and wide. It ends at the edge of the sound hole.', fingerboard, [0, up * 3.1, away]),
    part('Frets', `${FRETS} metal bars. From one to the next the note rises by a half step.`, frets, [0, up * 4, away]),
    part('Nut', 'Bone with six slots. It ends the swinging part of the strings.', nutPart, [0, up * 2.5, away * 1.35]),
    part('Tuning machines', 'A worm turns a wheel, and the wheel turns the roller with the string.', machines, [0, up * .85, away * 2]),
    part('Bridge', 'Glued to the top. The strings are tied to its block.', bridge, [0, up * 5.3, 0]),
    part('Saddle', 'A loose strip of bone in a slot of the bridge.', saddlePart, [0, up * 6, 0]),
    part('Strings', 'Three of plain nylon, and three wound with thin metal wire.', group(strings, h.node), [0, up * 6.8, 0]),
  ];
  const name = ['Low E', 'A', 'D', 'G', 'B', 'High E'], play = { ...playing({ open: OPEN, S, frets: FRETS, on: place, h, size: mm(18), lift: mm(4.4), at: .8, call: i => `${name[i]} string` }), middle: midi('E3') };
  return Object.assign(k.assembly({ id: 'classical-guitar', name: meta.name, parts, dims: [mm(338), yB, end - nut + mm(160)] }), { play });
};
