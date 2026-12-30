// Renaissance lute with six courses in G, after a lute by Georg Gerle (Vienna, about 1560): string length 600 mm, 11 ribs, both from a maker who copies it (vanedwards.co.uk/renlute.htm).
// The outline, the bridge, the frets and the size of the rose are measured on his photo of the front, with the string length as the scale. The pattern of the rose is a design of its own. The strips between the ribs and the clasp follow his list of wood (vanedwards.co.uk/wood.htm).
// The number and the order of the bars are those of a lute from Padua of the early 1500s (lutesandguitars.co.uk/htm/cat02.htm). The depth of the bowl, the pegbox and the exact places of the bars are estimated.
import { M, shade } from '../core/materials.js';
import { midi } from '../core/music.js';
import { edging, flat, fretAt, hands, mm, playing, sheet, sideOf, staved, strand } from './build/plucked.js';
import { arc, pipe, ribbon, skin, widthOf } from './build/shapes.js';

export const meta = {
  id: 'lute', name: 'Lute',
  caption: 'A Renaissance lute in its parts. Press a key or a letter: the finger stops a pair of gut strings at a fret, and the string shows its wave.',
};
const OPEN = ['G2', 'C3', 'F3', 'A3', 'D4', 'G4'].map(midi), S = 600, NUT = -244, L = 433, RIBS = 11, ROSE = [174, 45], ROSE_NET = [10.4, .95, 3.1];
// Half width and place along the body.
const SIDE = [[36.5, 0], [45, 8.5], [52, 16.5], [64.5, 31], [75.5, 46], [85.5, 60.5], [94.5, 75], [102, 90], [109.5, 105], [116, 119.5], [121.7, 134], [127, 149], [131.8, 163.5], [135.5, 178], [139.2, 193], [142.6, 207.7], [145.6, 222.4], [148.2, 237], [150.2, 252], [151.5, 266.5], [152.6, 285], [153, 303], [152.4, 322], [150.8, 338], [147.5, 352], [142.5, 367], [135.5, 381], [126, 394], [113, 406.5], [95, 417.5], [72, 426], [45, 431], [20, 432.7], [0, L]];

// Half of the head of a peg, which has the shape of a heart: [along the peg, radius].
const HEART = [[0, 0], [0, 3], [5, 5], [10, 8.4], [14.5, 9], [18, 7], [19, 3.5], [17, 0]];

/**
 * Strapwork on a net of hexagons, squares and triangles with the side a. In each tile a band goes from the middle of each side to the middle of the next one, with a corner of its own.
 * Two bands cross at each side. A band goes over at its middle and under at both ends, so all of them are woven. R: the edge of the rose. angle: between a band and the side of the tile.
 */
function strapwork(a, angle, R, w, y, lift, hint) {
  const bands = new Map(), far = a * (1 + Math.sqrt(3)), go = ([x, z], r, t) => [x + r * Math.cos(t), z + r * Math.sin(t)], { PI, sin, tan, hypot } = Math;
  const tile = (n, c, turn) => { const near = a / 2 / tan(PI / n), corner = a / 2 / sin(PI / n) - a / 2 * sin(angle) / sin(angle + PI / 2 - PI / n), side = i => go(c, near, turn + 2 * PI * i / n); if (hypot(...c) - near < R) for (let i = 0; i < n; i++) { const m = side(i), id = m.map(v => Math.round(v * 1e5)).join(); if (!bands.has(id)) bands.set(id, { m, ways: [] }); bands.get(id).ways.push([go(c, corner, turn + (2 * i + 1) * PI / n), side(i + 1)]); } };
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const c = go(go([0, 0], far * i, 0), far * j, PI / 3); tile(6, c, 0); for (const t of [0, PI / 3, 2 * PI / 3]) tile(4, go(c, far / 2, t), t); for (const t of [PI / 6, PI / 2]) tile(3, go(c, far / Math.sqrt(3), t), t); }
  return [...bands.values()].filter(b => b.ways.length === 2).map(({ m, ways: [p, q] }) => {
    const line = [p[1], p[0], m, q[0], q[1]], cut = line.map((v, i) => { const [s, t] = [line[i - 1] ?? v, line[i + 1] ?? v], u = [v[0] - s[0], v[1] - s[1]], o = [t[0] - v[0], t[1] - v[1]], l = hypot(...u) || 1, k = hypot(...o) || 1, n = [-(u[1] / l + o[1] / k), u[0] / l + o[0] / k], e = i && i < 4 ? 2 / (n[0] ** 2 + n[1] ** 2) : 1; return [v, n.map(d => d * w / 2 * e)]; });
    const rows = cut.flatMap(([v, n], i) => (i < 4 ? [0, .34, .67] : [0]).map(t => { const [z, d] = t ? cut[i + 1] : [v, n], at = i + t; return [-1, 1].map(s => { const x = v[0] + (z[0] - v[0]) * t + s * (n[0] + (d[0] - n[0]) * t), h = v[1] + (z[1] - v[1]) * t + s * (n[1] + (d[1] - n[1]) * t), f = Math.min(1, R / hypot(x, h)); return [x * f, y - lift * Math.cos(at * PI / 2), h * f]; }); }));
    return skin(rows, hint);
  });
}

export default k => {
  const { group, at, turn, box, cyl, ball, bar, extrude, many } = k, side = sideOf(SIDE, 46), half = widthOf(side), end = mm(L), nut = mm(NUT), deep = z => half(z) * .955, yT = mm(148), thin = mm(1.7), wide = mm(1.6);

  // The bowl, and the clasp: a band of wood around the end, where all the ribs meet.
  const bowl = staved(k, { side, n: RIBS, deep, rim: () => yT - thin, thick: wide }), shell = bowl.shell(j => (j % 2 ? M.maple : shade(M.maple, .05)), M.ebony, shade(M.maple, -.06), M.skin), cap = bowl.clasp(mm(352), () => mm(24), mm(1.4), shade(M.maple, -.12));
  const block = (() => { const rows = [2, 12, 24, 36].map(v => mm(v)).map(z => { const g = -mm(2.2); return Array.from({ length: 21 }, (_, i) => bowl.at(z, Math.PI * i / 20, g)); }); return skin(rows, shade(M.spruce, -.08), { around: true, ends: true }); })();

  // The top with its rose. The edge has a thin strip of ebony, and the wooden frets 9 to 12 are glued on.
  const body = side.filter(([, z]) => z > mm(14)), board = [[mm(29), -mm(12)], [mm(38.5), mm(13)], ...body, ...[...body].reverse().slice(1).map(([x, z]) => [-x, z]), [-mm(38.5), mm(13)], [-mm(29), -mm(12)]], [rz, rr] = ROSE.map(mm), top = () => yT, disc = arc([0, 0, 0], 1, 0, 2 * Math.PI, 48).slice(0, -1);
  const rose = group(at(cyl(rr * 1.01, rr * 1.01, mm(.3), M.hollow), 0, yT - thin, rz), at(group(strapwork(mm(ROSE_NET[0]), ROSE_NET[1], rr, mm(ROSE_NET[2]), yT - mm(.55), mm(.45), M.spruce)), 0, 0, rz), ribbon(arc([0, rz, 0], rr, 0, 6.31, 64), mm(1.8), top, M.spruce), many(cyl(mm(1.1), mm(1.1), mm(.4), {}, 3), Array.from({ length: 48 }, (_, i) => [Math.cos(i * Math.PI / 24) * (rr + mm(3.6)), yT + mm(.1), rz + Math.sin(i * Math.PI / 24) * (rr + mm(3.6)), -i * Math.PI / 24 + Math.PI / 2]), { ...shade(M.spruce, -.3), eachId: false }));
  const fretZ = n => nut + mm(fretAt(S, n)), plate = group(flat(k, board, thin, yT - thin, M.spruce, [disc.map(([x, z]) => [x * rr, rz + z * rr])]), ribbon(edging(side, mm(1), mm(14)), mm(1.8), top, M.ebony), [[9, -13, 31], [10, 1, 42], [11, 9, 42], [12, 18, 42]].map(([n, a, b]) => at(box(mm(b - a), mm(1), mm(1.4), M.boxwood), mm((a + b) / 2), yT, fretZ(n))));
  // Five main bars: two above the rose, two between the rose and the bridge, one below the bridge. Four small ones carry the rose.
  const across = ([z, h, t, short = 1]) => at(box(2 * short * (half(mm(z)) - mm(4)), mm(h), mm(t), shade(M.spruce, .04)), 0, yT - thin - mm(h), mm(z)), bars = group([[62, 15, 5.5], [112, 17, 5.5], [146, 6, 4, .5], [165, 6, 4, .5], [184, 6, 4, .5], [203, 6, 4, .5], [246, 18, 5.5], [302, 17, 5.5], [392, 12, 5]].map(across));

  // Neck, fingerboard, frets of gut and nut.
  const wN = z => mm(26.8) + (mm(36.2) - mm(26.8)) * (z - nut) / -nut, dN = z => mm(24) + mm(12) * ((z - nut) / -nut) ** 1.6, low = yT - mm(2.6), around = (z, a, g = 0) => [Math.cos(a) * (wN(z) + g), low - Math.sin(a) * (dN(z) + g), z];
  const stripes = [0, .2, .27, .43, .57, .73, .8, 1], neck = group(stripes.slice(1).map((b, i) => { const a = stripes[i], n = Math.ceil((b - a) * 20); return sheet((t, s) => around(nut + (0 - nut) * t, Math.PI * s), 8, Array.from({ length: n + 1 }, (_, j) => a + (b - a) * j / n), i % 2 ? M.ebony : shade(M.maple, .02)); }), [nut, 0].map((z, i) => skin([Array.from({ length: 21 }, (_, j) => around(z, Math.PI * j / 20)), Array.from({ length: 21 }, () => [0, low, z])], M.maple, { flip: !!i })));
  const edge = side.filter(([, z]) => z < mm(14)), half_ = [[mm(26.8), nut], [mm(36.2), -mm(.1)], ...edge.slice(1), [mm(39), mm(20)], [mm(29.4), -mm(11.6)]], fingerboard = flat(k, [...half_, ...half_.map(([x, z]) => [-x, z]).reverse()], mm(2.6), low + mm(.05), M.ebony);
  const gut = n => { const z = fretZ(n), w = wN(z), pts = [...Array.from({ length: 9 }, (_, i) => [w * (i / 4 - 1), yT + mm(.55), z]), ...Array.from({ length: 21 }, (_, i) => around(z, Math.PI * i / 20, mm(.6)))]; pts.push(pts[0]); return pipe(pts, mm(.62), M.gut, { sides: 6, ends: false }); }, frets = group(Array.from({ length: 8 }, (_, i) => gut(i + 1)), many(ball(mm(1.7), {}, 8), Array.from({ length: 8 }, (_, i) => { const z = fretZ(i + 1); return [-wN(z) - mm(.8), low + mm(.4), z + mm(1)]; }), M.gut));
  const nutPart = at(box(mm(53), mm(6.4), mm(4.6), M.ivory), 0, yT - mm(5), nut - mm(2.4));

  // The pegbox goes down and a little back from the nut. b(x, u, v): x across, u along it, v into it from the open front.
  const tilt = .3, from = [0, yT - mm(3.2), nut - mm(4.8)], b = (x, u, v) => [x, from[1] - u * Math.cos(tilt) - v * Math.sin(tilt), from[2] - u * Math.sin(tilt) + v * Math.cos(tilt)], pl = mm(142), pw = u => mm(24.5 - 10 * u / pl), pd = u => mm(27 - 12 * u / pl), wood = shade(M.walnut, -.06);
  const loft = (u0, u1, f) => skin([u0, (u0 + u1) / 2, u1].map(u => f(u).map(([x, v]) => b(x, u, v))), wood, { around: true, ends: true }), wall = mm(5), pegbox = group([1, -1].map(s => loft(0, pl, u => { const q = [[s * pw(u), 0], [s * pw(u), pd(u)], [s * (pw(u) - wall), pd(u)], [s * (pw(u) - wall), 0]]; return s > 0 ? q : q.reverse(); })), loft(0, pl, u => [[pw(u) - wall, pd(u) - mm(3)], [pw(u) - wall, pd(u) - mm(.4)], [wall - pw(u), pd(u) - mm(.4)], [wall - pw(u), pd(u) - mm(3)]]), [[0, 15, mm(7)], [pl * 1000 - 9, pl * 1000, mm(.4)]].map(([p, q, v]) => loft(mm(p), mm(q), u => [[pw(u) - wall, v], [pw(u) - wall, pd(u) - mm(3)], [wall - pw(u), pd(u) - mm(3)], [wall - pw(u), v]])));
  const pegU = j => mm(21 + 10.8 * j), pegV = u => pd(u) * .46, peg = j => { const s = j % 2 ? -1 : 1, u = pegU(j), w = pw(u), [, y, z] = b(0, u, pegV(u)), head = extrude([...HEART, ...HEART.slice(1, -1).reverse().map(([x, r]) => [x, -r])].map(([x, r]) => [mm(x), mm(r)]), mm(4.6), M.pear); head.geometry.rotateX(j * 1.9).rotateY(s < 0 ? Math.PI : 0).translate(s * (w + mm(8)), y, z); return group(bar([-s * (w + mm(3.5)), y, z], [s * (w + mm(12)), y, z], mm(2.9), M.pear, 12), head); }, pegs = group(Array.from({ length: 11 }, (_, j) => peg(j)));

  // Strings: five pairs and one single string. The three low pairs have a thin second string, an octave higher.
  const zB = nut + mm(S), high = i => mm(1.6 - .3 * i / 5), rows = OPEN.flatMap((_, i) => (i === 5 ? [[i, 0, .42]] : i < 3 ? [[i, 1, [1.15, .95, .76][i]], [i, -1, [.62, .52, .46][i]]] : [[i, -1, .6 - .06 * (i - 3)], [i, 1, .6 - .06 * (i - 3)]])), place = (i, s, t) => [(i / 5 - .5) * mm(44 + 40 * t) + s * mm(1.8 + .8 * t), yT + high(i) + (mm(5.6) - high(i)) * t, nut + (zB - nut) * t];
  const tall = x => yT + mm(7.4) - x * .016, crest = x => tall(x) + mm(1), string = ([i, s, r], n) => { const j = rows.length - 1 - n, a = place(i, s, 0), c = place(i, s, 1), u = pegU(j), [, y, z] = b(0, u, pegV(u) - mm(3.4)), x = Math.max(-1, Math.min(1, a[0] / mm(24))) * (pw(u) - wall - mm(3)), q = mm(Math.max(.34, r * .62)), over = [a[0], a[1] - mm(.6), nut - mm(4.9)]; return group(strand(k, [c, a, over, [x, y, z]], q, M.gut), at(turn(cyl(mm(3.9), mm(3.9), mm(5), M.gut, 10), 0, 0, Math.PI / 2), x + mm(2.5), y - mm(3.3) * Math.sin(tilt), z + mm(3.3) * Math.cos(tilt)), pipe([[c[0], c[1], c[2]], [c[0], crest(c[0]), zB + mm(2.5)], [c[0], crest(c[0]), zB + mm(7.5)], [c[0] + mm(.8), yT + mm(4.6), zB + mm(9.8) - c[0] * .012]], q, M.gut, { sides: 6 })); }, strings = group(rows.map(string));
  // The bridge is thin at the ends, which rise to a point. It is higher and wider under the low strings. The strings go through holes in it.
  const ends = [[62, 1.5], [68, 3], [73, 1], [76, -6], [81, -5], [78.5, 5], [74, 10], [62, 10.5]], bridge = group(flat(k, [...ends, ...ends.map(([x, z]) => [-x, z]).reverse()].map(([x, z]) => [mm(x), zB + mm(z - .5)]), mm(4), yT, M.rosewood), skin([-62, 62].map(mm).map(x => [[yT, .5], [tall(x), .5], [tall(x), 9.5 - x * 12], [yT, 9.5 - x * 12]].map(([y, z]) => [x, y, zB + mm(z)])), M.rosewood, { around: true, ends: true }));

  const h = hands(k, mm(5)), up = mm(62), part = (name, note, node, explode, more) => ({ name, note, node, explode, ...more });
  const parts = [
    part('Top', 'Spruce, less than 2 mm thin. The bridge makes it swing, and it moves the air.', plate, [0, up * 3.4, 0]),
    part('Rose', 'The sound hole. It is cut into the wood of the top itself, so it does not come off.', rose, undefined, { on: 'Top' }),
    part('Bars', 'Strips of spruce under the top. They carry it, and they shape the sound.', bars, [0, up * 1.8, 0]),
    part('Bowl', `${RIBS} thin ribs, bent over heat and glued edge to edge, with lines of ebony between them.`, shell, [0, 0, 0]),
    part('End clasp', 'A band of wood that covers the place where all ribs meet.', cap, [0, 0, mm(80)]),
    part('Neck block', 'The ribs and the neck are fixed to this block inside the bowl.', block, [0, up * 1.25, -mm(10)]),
    part('Neck', 'Light wood with stripes of ebony. It carries the frets.', neck, [0, 0, -mm(80)]),
    part('Fingerboard', 'Ebony. It lies level with the top.', fingerboard, [0, up * 1.45, -mm(80)]),
    part('Frets', 'Loops of gut, tied around the neck. The player can move them.', frets, [0, up * 2.5, -mm(80)]),
    part('Nut', 'Spaces the strings. They hold it in place.', nutPart, [0, up * 3.2, -mm(110)]),
    part('Pegbox', 'It bends back, so the strings press down on the nut.', pegbox, [0, 0, -mm(150)]),
    part('Pegs', 'One wooden peg for each of the 11 strings. Friction alone holds them.', pegs, [0, 0, -mm(225)]),
    part('Bridge', 'Glued to the top. The strings are tied to it.', bridge, [0, up * 4.4, 0]),
    part('Strings', 'Gut: five pairs and one single string. A pair is called a course.', group(strings, h.node), [0, up * 5.4, 0]),
  ];
  const on = (i, t) => place(i, i === 5 ? 0 : i < 3 ? 1 : -1, t), nth = ['6th', '5th', '4th', '3rd', '2nd', '1st'], base = playing({ open: OPEN, S, frets: 12, on, mid: (i, t) => place(i, 0, t), h, wood: () => ' of gut', size: mm(17), lift: mm(4), call: i => `${nth[i]} course` });
  const play = { ...base, middle: midi('D4'), say: note => base.say(note) + (note < OPEN[3] ? ` Its partner sounds an octave higher.` : note < OPEN[5] ? ' Two equal strings sound together.' : '') };
  return Object.assign(k.assembly({ id: 'lute', name: meta.name, parts, dims: [mm(306), yT, end - nut] }), { play });
};
