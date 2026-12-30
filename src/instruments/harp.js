// Pedal harp: a concert harp with 47 strings and double action. Measures in millimeters.
// Sources: the Vienna Symphonic Library (47 strings, the longest about 1500 mm and the shortest about 70 mm, 36 degrees between string and soundboard, a hollow column of about 1830 mm),
// Wikipedia "Pedal harp" (55 cm wide at the bass end), the manual and the string chart of a French maker (names, disks with one pin for the top strings, gauges).
// The lengths between the longest and the shortest string, and the curves of neck and body, are read by eye from a maker's photo and from two drawings.
// The harp is drawn from its side. x: from the column to the player, y: up, z: to the side with the strings, which hang at z = 0. At the end it is turned, so that the column stands at +z.
import { M, shade } from '../core/materials.js';
import { hz, midi } from '../core/music.js';
import { lay, polish, soon, toMeters } from './build/crank-and-harp.js';
import { curve, pipe, plate, ribbon, skin, widthOf } from './build/shapes.js';

const COUNT = 47, LEAN = Math.tan(36 * Math.PI / 180), BASE = 190, KNEE = 1235, COLUMN = [-20, -14], MIDDLE = 390, LETTERS = 'CDEFGAB';
/** The length of the free string at each C from C1 to C7, and at G7. */
const LENGTHS = [[0, 1500], [7, 1300], [14, 1035], [21, 655], [28, 375], [35, 222], [42, 124], [46, 72]];
/** Common gauges from the top string down, in 1/100 mm: 9 of nylon, 26 of gut, 12 of wound wire. */
const GAUGES = [51, 53, 56, 58, 61, 64, 66, 69, 71, 70, 74, 78, 82, 86, 88, 90, 93, 96, 100, 105, 110, 115, 120, 124, 130, 140, 146, 159, 168, 177, 187, 197, 207, 218, 229, 160, 173, 182, 192, 200, 210, 220, 230, 245, 254, 270, 280], WIRES = 12;
/** Each note as a letter and a notch of its pedal: 0 flat, 1 natural, 2 sharp. */
const SPELL = [[0, 1], [0, 2], [1, 1], [2, 0], [2, 1], [3, 1], [3, 2], [4, 1], [5, 0], [5, 1], [6, 0], [6, 1]];
/** The seven pedals as the player sees them, from the left foot to the right foot. */
const PEDALS = ['D', 'C', 'B', 'E', 'F', 'G', 'A'];
const place = i => 66 + 17 * i - 3.8 / 90 * i * (i - 1), foot = i => 235 + (place(i) - 66) / LEAN, length = i => {
  const j = Math.max(0, Math.min(LENGTHS.length - 2, LENGTHS.findIndex(([n]) => n >= i) - 1)), [a, p] = LENGTHS[j], [b, q] = LENGTHS[j + 1], slope = m => { const [c, r] = LENGTHS[Math.max(0, m - 1)], [d, s] = LENGTHS[Math.min(LENGTHS.length - 1, m + 1)]; return (s - r) / (d - c); };
  const t = (i - a) / (b - a), d = b - a; return p * (1 + 2 * t) * (1 - t) ** 2 + slope(j) * d * t * (1 - t) ** 2 + q * t * t * (3 - 2 * t) + slope(j + 1) * d * t * t * (t - 1);
}, nut = i => foot(i) + length(i), pin = i => nut(i) + 48 - 18 * i / 46, stopAt = (i, notch) => length(i) * (1 - 2 ** (-notch / 12)), rho = i => .35 + GAUGES[COUNT - 1 - i] / 200; // 0.35 mm is added, so that a thin string can be seen
/** The lowest two strings and the highest one have no disks. The top eight pairs of disks have one pin only, because there is no room for two. */
const hasDisks = i => i > 1 && i < 46, single = i => i > 37, radius = i => (single(i) ? 3.5 : Math.min(10, .026 * length(i)));

export const meta = {
  id: 'harp', name: 'Pedal harp',
  caption: 'Seven pedals work a machine in the neck of this harp. Press a key or a letter: small disks turn and shorten the string.',
  view: { az: 1.05, pol: 1.12 }, // more from the side, where the strings stand apart
};

export default k => {
  const { group, mesh, at, turn, box, cyl, ball, bar, extrude, many, weld, revolve } = k, ids = Array.from({ length: COUNT }, (_, i) => i), color = i => (i % 7 === 0 ? M.varnish : i % 7 === 3 ? M.black : i < WIRES ? M.nickel : M.gut);

  // The body: half a cone. Each section is level, so it stands flat on the base and ends flat under the knee.
  const quick = f => { const v = Array.from({ length: 330 }, (_, i) => f(4 * i)); return y => { const i = Math.floor(y / 4); return v[i] + (v[i + 1] - v[i]) * (y / 4 - i); }; }, line = y => 78 + (y - 235) * LEAN, half = quick(widthOf(curve([150, BASE], [[[235, 205], [276, 260], [276, 330]], [[276, 520], [140, 900], [58, KNEE]]], 14))), deep = quick(widthOf(curve([232, BASE], [[[285, 205], [302, 250], [299, 305]], [[290, 490], [165, 905], [80, KNEE]]], 14)));
  const shell = (y, a, less = 0) => [line(y) + (deep(y) - less) * Math.cos(a), y, (half(y) - less) * Math.sin(a)], HOLES = [[365, 66, 30], [540, 64, 27], [710, 60, 24], [872, 56, 21], [1025, 50, 18]], WIDE = .34, TALL = 74;
  const side = (y0, y1, a, b, less, n, m) => Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => shell(y0 + (y1 - y0) * i / n, a + (b - a) * j / m, less))), oval = ([y, h, w], less, f = 0) => Array.from({ length: 40 }, (_, i) => { const t = i / 40 * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), q = Math.max(Math.abs(c), Math.abs(s)), o = w / deep(y), round = v => Math.sign(v) * Math.abs(v) ** .62; return shell(y + (h * round(s)) * (1 - f) + TALL * s / q * f, (o * round(c)) * (1 - f) + WIDE * c / q * f, less); });
  // The outer and the inner face are cut into pieces around the holes. All pieces get the normals of the whole shell, so that no line shows where they meet.
  const slopeOf = (f, y) => (f(y + 25) - f(y - 25)) / 50, faceAt = (less, sign) => v => { const a = Math.atan2(v.z / (half(v.y) - less), (v.x - line(v.y)) / (deep(v.y) - less)), D = deep(v.y) - less, H = half(v.y) - less, u = [-D * Math.sin(a), 0, H * Math.cos(a)], w = [LEAN + slopeOf(deep, v.y) * Math.cos(a), 1, slopeOf(half, v.y) * Math.sin(a)]; return v.set(-u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1]).multiplyScalar(-sign); };
  const skinOf = (less, m, flip) => polish(weld(group([[-Math.PI / 2, -WIDE], [WIDE, Math.PI / 2]].map(([a, b]) => skin(side(BASE + 6, KNEE, a, b, less, 36, 10), m, { flip })), HOLES.map(h => skin([0, .3, .65, 1].map(f => oval(h, less, f)), m, { around: true, flip: !flip })), [BASE + 6, ...HOLES.flatMap(([y]) => [y - TALL, y + TALL]), KNEE].reduce((all, y, i, a) => (i % 2 ? [...all, skin(side(a[i - 1], y, -WIDE, WIDE, less, 4, 8), m, { flip })] : all), [])), m), faceAt(less, flip ? 1 : -1));
  const bow = (y, less) => Array.from({ length: 25 }, (_, i) => { const [x, , z] = shell(y, -Math.PI / 2 + Math.PI * i / 24, less); return [x, -z]; }), level = (pts, y, h, m) => at(turn(extrude(pts, h, m), -Math.PI / 2, 0, 0), 0, y, 0), slice = (y, h, less, m) => level(bow(y, less), y, h, m), rib = y => level([...bow(y, 5), ...bow(y, 22).reverse()], y, 14, M.spruce);
  const body = group(skinOf(0, M.varnish, true), skinOf(5, M.maple, false), HOLES.map(h => skin([oval(h, 0), oval(h, 5)], M.maple, { around: true })), [1, -1].map(s => skin(Array.from({ length: 37 }, (_, i) => { const y = BASE + 6 + (KNEE - BASE - 6) * i / 36; return [shell(y, s * Math.PI / 2), shell(y, s * Math.PI / 2, 5)]; }), M.varnish, { flip: s > 0 })), slice(BASE + 3.2, 6, 0, M.darkVarnish), slice(KNEE - 4, 7, 5.4, M.maple), [450, 620, 785, 940].map(rib));

  // The soundboard lies on the open side of the body. In its own plane z goes up along the strings and y points to the column.
  const C = Math.cos(36 * Math.PI / 180), S = Math.sin(36 * Math.PI / 180), along = y => (y - BASE) / C, onSlope = node => lay(node, [line(BASE), BASE, 0], [-C, S, 0], [S, C, 0]), edge = Array.from({ length: 41 }, (_, i) => { const y = BASE + 1 + (KNEE - BASE - 1) * (i / 40) ** 1.4; return [half(y) + 2, along(y)]; }), face = 7.2;
  const band = (s, inset, w, m, lift) => ribbon(edge.map(([x, z], i) => { const [a, b] = edge[Math.max(0, i - 1)], [c, d] = edge[Math.min(edge.length - 1, i + 1)], l = Math.hypot(c - a, d - b); return [s * (x - inset * (d - b) / l), Math.max(edge[0][1] + w / 2, z + inset * (c - a) / l)]; }), w, () => face, m, lift), soundboard = onSlope(group(plate(edge, () => face, 7, M.spruce, 14), [1, -1].flatMap(s => [band(s, 10, 17, M.darkVarnish, .5), band(s, 21, 2, M.gold, .6)])));
  const strip = y => 13 - 5 * y, first = along(foot(0)) - 26, last = along(foot(46)) + 18, eyes = ids.map(i => [0, 0, along(foot(i))]), centerStrip = onSlope(group(plate([[strip(0), first], [strip(1), last]], () => 11.6, 4, M.rosewood, 2), at(many(cyl(3.4, 3.4, 1.4, {}, 8), eyes, M.ivory), 0, 11.3, 0)));

  // The column: hollow, with sixteen flutes, on a molded foot. The crown sits on top of it.
  const axis = node => at(node, COLUMN[0], 0, COLUMN[1]), FLUTES = 16, shaft = Array.from({ length: FLUTES }, (_, j) => skin([306, 318, 319, 321, 325, 331, 900, 1449, 1455, 1459, 1461, 1462, 1474].map((y, i) => Array.from({ length: 6 }, (_, q) => { const a = (j + q / 5) / FLUTES * 2 * Math.PI, end = Math.min(1, Math.max(0, Math.min(y - 318, 1462 - y) / 13)), r = 41 - 4 * (y - 306) / 1168 - 5 * Math.sqrt(1 - (1 - end) ** 2) * Math.sin(Math.PI * q / 5); return [r * Math.sin(a), y, r * Math.cos(a)]; })), M.gold, { flip: true }));
  const column = axis(group(weld(group(shaft), M.gold), revolve([[25, BASE + .4], [50, BASE + .4], [50, 204], [46, 212], [52, 224], [52, 236], [44, 246], [42, 278], [47, 288], [47, 298], [42, 306], [25, 306]], {}, shade(M.gold, -.1), 48), revolve([[25, 1474], [42, 1474], [47, 1482], [47, 1494], [43, 1502], [43, 1660], [48, 1668], [48, 1680], [25, 1680]], {}, shade(M.gold, -.1), 48), pipe([[0, 306, 0], [0, 900, 0], [0, 1474, 0]], 25, M.walnut, { sides: 24, wall: 1, ends: false })));
  const LEAVES = 12, bell = t => 45 + 6 * t + 30 * t ** 3, petal = (t, a, off) => (bell(t) + off) * (1 + .07 * t * Math.abs(Math.cos(a * LEAVES / 2))), rows = Array.from({ length: 13 }, (_, i) => i / 12), loop = (t, off) => Array.from({ length: 72 }, (_, j) => { const a = j / 72 * 2 * Math.PI, r = petal(t, a, off); return [r * Math.sin(a), 1692 + 160 * t + (t > .95 ? 13 * Math.abs(Math.cos(a * LEAVES / 2)) : 0), r * Math.cos(a)]; });
  const crown = axis(group(skin(rows.map(t => loop(t, 0)), M.gold, { around: true, flip: true }), skin([.8, .9, 1].map(t => loop(t, -5)), M.gold, { around: true }), skin([loop(1, 0), loop(1, -5)], M.gold, { around: true, flip: true }), revolve([[0, 1826], [62, 1826], [62, 1832], [30, 1840], [14, 1862], [10, 1874], [0, 1878]], {}, shade(M.gold, -.1), 40), revolve([[25, 1680.4], [47, 1680.4], [50, 1686], [47, 1692], [25, 1692]], {}, shade(M.gold, -.16), 48)));

  // The neck: a curved frame of wood. The machine works in its opening, between two plates of brass.
  const sharpAt = i => nut(i) - stopAt(i, 2), low = i => sharpAt(i) - radius(Math.min(45, i)) - 17 + 5 * i / 46, top = i => pin(i) + 27, run = (f, from = 0, to = 46) => ids.filter(i => i >= from && i <= to).map(i => [place(i), f(i)]), END = 781, neckLow = [[22, low(0) - 26], [34, low(0) - 8], [48, low(0) + 1], ...run(low, 1), [END, low(46) - 1]], neckTop = [[22, top(0) + 9], ...run(top), [END, top(46) + 5]];
  const DEEP = 32, NZ = -38, window = [...run(i => low(i) + 8, 1, 45), ...run(i => nut(i) + 3 - 5 * i / 46, 0, 45).reverse()], neck = at(extrude([...neckLow, ...neckTop.slice().reverse()], DEEP, M.darkVarnish, [window]), 0, 0, NZ);
  const plateOf = () => extrude([[30, low(0) + 4], ...run(i => low(i) + 3, 1), [END - 4, low(46) + 3], ...[...run(i => nut(i) + 14 - 3 * i / 46), [END - 4, nut(46) + 11]].reverse(), [30, nut(0) + 15]], 3, M.brass), screws = z => many(cyl(2.4, 2.4, 1.2, {}, 10).geometry.rotateX(Math.PI / 2), ids.filter(i => i % 4 === 0).flatMap(i => [[place(i) + 8, low(i) + 9, z], [place(i) + 8, nut(i) + 8 - 3 * i / 46, z]]), M.iron);
  const plates = group(at(plateOf(), 0, 0, NZ + 18), at(plateOf(), 0, 0, NZ - 18), screws(NZ + 19.4), screws(NZ - 20.6), many(cyl(1, 1, 6, {}, 6).geometry.rotateX(Math.PI / 2), ids.filter(hasDisks).flatMap(i => [1, 2].map(n => { const r = single(i) ? 1.7 : 3; return [place(i), nut(i) - stopAt(i, n), NZ - 25.4, 0, r, r, 1]; })), M.iron));

  // The knee turns the narrow neck into the round end of the body.
  const kneeRows = Array.from({ length: 13 }, (_, i) => { const f = i / 12, a = f * Math.PI / 2, e = f * f * (3 - 2 * f), near = 2 + (line(KNEE) - END - 2) * f, far = (top(46) + 5 - KNEE) * (1 - f) + (line(KNEE) + 80 - END) * f + 16 * Math.sin(Math.PI * f), p = .25 + .75 * e, w = DEEP / 2 + (58 - DEEP / 2) * e; return Array.from({ length: 33 }, (_, j) => { const b = -Math.PI / 2 + Math.PI * j / 32, r = near + (far - near) * Math.abs(Math.cos(b)) ** p; return [END + r * Math.sin(a), KNEE + 3 + r * Math.cos(a), NZ * (1 - e) + w * Math.sign(b) * Math.abs(Math.sin(b)) ** p]; }); });
  const knee = group(skin(kneeRows, M.darkVarnish, { around: true, ends: true, flip: true }), slice(KNEE + 1.2, 2.4, -2, M.brass));

  // Tuning pins, nuts, and two disks for each string. The upper disk makes it a half tone shorter, and the lower one another half tone.
  const key = weld(group(bar([0, 0, -78], [0, 0, 5], 3.2, M.steel, 10), at(box(6.6, 6.6, 14, M.steel), 0, -3.3, -84)), M.steel), pins = group(many(key, ids.map(i => [place(i) + 8, pin(i), 0]), M.steel)), nuts = group(many(weld(group(bar([0, 0, -18.4], [0, 0, 3], 1.7, M.brass, 6), bar([0, 0, 1.6], [0, 0, 4], 2.9, M.brass, 7), bar([0, 0, -18.4], [0, 0, -13], 3.4, M.brass, 7)), M.brass), ids.map(i => [place(i) + 1.7 + rho(i), nut(i), 0, 0, 1]), M.brass));
  const shapes = {}, disk = (i, notch) => {
    const r = radius(i), way = notch === 1 ? 1 : -1, w = r > 6 ? 1.3 : .8, reach = r - w - .3, touch = rho(i) + w, spike = (x, y) => bar([x, y, -16], [x, y, 4.4], w, M.brass, 5), one = single(i), m = notch === 1 ? M.brass : M.gold;
    const shape = shapes[`${r} ${notch}`] ??= weld(group(at(turn(cyl(r, r, 3, m, 16), Math.PI / 2, 0, 0), 0, 0, -18.4), bar([0, 0, -18], [0, 0, -13], r * .32, m, 8), one ? spike(0, reach) : [spike(reach, 0), spike(-reach, 0)]), m);
    const node = at(mesh(shape.geometry, m), place(i) - (one ? way * 3 : 0), nut(i) - stopAt(i, notch), 0);
    return { node, turn: way * (one ? Math.acos((3 - touch) / reach) - Math.PI / 2 : Math.acos(touch / reach)) };
  }, rowOf = notch => ids.map(i => (hasDisks(i) ? disk(i, notch) : null)), rowsOfDisks = [rowOf(1), rowOf(2)];

  // Between the plates seven chains of brass, one for each letter, turn the axles of its disks in all octaves.
  const chains = [...LETTERS].map((_, j) => { const z = NZ - 11 + j * 3.6, f = .25 + .1 * j; return group(pipe([[2, 1690 - 6 * j, z], [24, nut(0) - (nut(0) - low(0)) * f, z], ...ids.filter(i => i <= 38 + j).map(i => [place(i), nut(i) - (nut(i) - low(i)) * f, z])], 1.5, M.brass, { sides: 5 })); });
  const axle = weld(group(bar([0, 0, NZ - 16.4], [0, 0, NZ + 16.4], 1.8, M.nickel, 5), at(box(3, 11, 3, M.nickel), 0, -5.5, NZ)), M.nickel), linkage = group(chains, many(axle, ids.filter(hasDisks).flatMap(i => [1, 2].map(n => [place(i), nut(i) - stopAt(i, n), 0, 0, 1, Math.min(1, radius(i) / 9), 1])), M.nickel));

  // Strings: from the pin over the nut and through the strip and the soundboard. A knot around a small dowel holds each one inside the body.
  const stringOf = i => { const m = color(i), q = rho(i), x = place(i), b = foot(i); return [bar([x, b - 30, 0], [x, nut(i), 0], q, m, 6), bar([x, nut(i), 0], [x + 3.4, pin(i), 0], q, m, 6), at(turn(cyl(4.7, 4.7, 7, m, 12), Math.PI / 2, 0, 0), x + 8, pin(i), -5), bar([x - 7, b - 31, 0], [x + 7, b - 31, 0], 2.2, M.boxwood, 8)]; };
  const upper = group(ids.slice(WIRES).flatMap(stringOf)), bass = group(ids.slice(0, WIRES).flatMap(stringOf));

  // The base: eight of its walls look to the player, and seven of them have a slot with three steps.
  const at3 = t => [105 + 195 * Math.cos(t * Math.PI / 180), 200 * Math.sin(t * Math.PI / 180)], corners = [...Array.from({ length: 9 }, (_, i) => at3(-104 + 26 * i)), [-62, 172], [-110, 88], [-110, -88], [-62, -172]], floorOf = (f, y, h, m, holes) => at(turn(extrude(corners.map(([x, z]) => [100 + (x - 100) * f, -z * f]), h, m, holes), -Math.PI / 2, 0, 0), 0, y + h / 2, 0);
  const slotOf = n => ({ 0: 'A', 1: 'G', 2: 'F', 3: 'E', 4: 'B', 5: 'C', 6: 'D' })[n], step = [[-27, 158], [-9, 158], [-9, 128], [9, 128], [9, 98], [27, 98], [27, 68], [-9, 68], [-9, 104], [-27, 104]], NOTCH = [[-18, 151], [0, 121], [18, 91]], PIVOT = 85, ends = {};
  const walls = corners.map(([x, z], i) => { const [u, v] = corners[(i + 1) % corners.length], long = Math.hypot(u - x, v - z), n = [(v - z) / long, -(u - x) / long], yaw = Math.atan2(n[0], n[1]), mid = [(x + u) / 2 - n[0] * 4, (z + v) / 2 - n[1] * 4]; if (slotOf(i)) ends[slotOf(i)] = NOTCH.map(([a, y]) => [mid[0] + a * Math.cos(yaw), y, mid[1] - a * Math.sin(yaw)]); const w = long / 2 - .6; return at(turn(extrude([[-w, 41], [w, 41], [w, 173], [-w, 173]], 8, i % 2 ? M.darkVarnish : shade(M.darkVarnish, .05), slotOf(i) ? [step] : []), 0, yaw, 0), mid[0], 0, mid[1]); });
  const bore = Array.from({ length: 24 }, (_, i) => { const a = -i / 24 * 2 * Math.PI; return [COLUMN[0] + 24 * Math.cos(a), -COLUMN[1] + 24 * Math.sin(a)]; }), toe = (x, z) => at(revolve([[0, 0], [16, 0], [21, 8], [19, 17], [13, 21.6], [0, 21.6]], {}, M.gold, 24), x, 0, z), base = group(walls, floorOf(1.06, 22, 10, M.gold), floorOf(1.02, 32, 9, M.gold), floorOf(.93, 41.3, 1, M.hollow), floorOf(1.02, 173, 7, M.gold), floorOf(1.05, 180, 9.6, M.darkVarnish, [bore]), toe(-75, 120), toe(-75, -120), toe(230, 125), toe(230, -125));

  // Pedals and rods. A pedal turns on a pivot: when its end goes down to the next notch, its inner end pushes a rod up in the column.
  const levers = {}, rods = {};
  for (const [j, l] of PEDALS.entries()) {
    const a = j / 7 * 2 * Math.PI, bottom = [COLUMN[0] + 14 * Math.cos(a), COLUMN[1] + 14 * Math.sin(a)], [x, , z] = ends[l][1], far = Math.hypot(x - bottom[0], z - bottom[1]), q = bottom.map((v, i) => v + ([x, z][i] - v) * PIVOT / far), longer = l === 'D' || l === 'A' ? 22 : 0, out = { A: 74, G: 48 }[l] || 34;
    const poses = ends[l].map(([u, y, v]) => [Math.atan2(-(v - q[1]), u - q[0]), Math.atan2(y - 100, Math.hypot(u - q[0], v - q[1]))]), reach = far - PIVOT, node = at(group(at(box(PIVOT + reach + out, 10, 12, M.brass), (reach + out - PIVOT) / 2, -5, 0), at(box(58 + longer, 15, 27, M.rubber), reach + out + 28 + longer / 2, -6.5, 0), at(turn(cyl(7, 7, 22, M.iron, 16), Math.PI / 2, 0, 0), 0, 0, -11)), q[0], 100, q[1]);
    node.rotation.order = 'YZX'; levers[l] = { node, poses }; const lift = poses.map(p => -PIVOT * Math.tan(p[1]) / 1000);
    rods[l] = { node: group(bar([bottom[0], 112, bottom[1]], [bottom[0], 1676, bottom[1]], 2.6, M.steel, 10), at(ball(5, M.brass, 12), bottom[0], 112, bottom[1]), at(box(9, 16, 5, M.brass), bottom[0], 1668, bottom[1])), lift };
  }

  const part = (name, note, node, explode, more) => { const o = turn(node, 0, Math.PI / 2, 0); o.position.z = MIDDLE; const g = toMeters(group(o)); return { name, note, node: g, explode: (Array.isArray(explode[0]) ? explode : [explode]).map(([x, y, z]) => [z / 1000, y / 1000, -x / 1000]), ...more }; };
  const parts = [
    part('Body', 'Half a cone of thin wood, with five sound holes at the rear.', body, [760, -120, 0]),
    part('Soundboard', 'Spruce, thick for the bass and thin for the treble.', soundboard, [400, 0, 0]),
    part('Center strip', 'Hard wood with a row of eyelets. Each string goes through one of them.', centerStrip, [190, 20, 0]),
    part('Column', 'A hollow post. It keeps the neck from folding down.', column, [-420, 0, 0]),
    part('Crown', 'The carved top. Two screws hold it.', crown, [-420, 230, 0]),
    part('Rods', 'Seven thin rods of steel, one for each pedal. They run inside the column.', group(Object.values(rods).map(r => r.node)), [-640, 0, 0]),
    part('Base', 'A box with a slot for each pedal. Each slot has three steps.', base, [0, -240, 0]),
    part('Pedals', 'D, C and B for the left foot, E, F, G and A for the right foot.', group(Object.values(levers).map(p => p.node)), [[0, -240, 0], [420, -240, 0]]),
    part('Neck', 'Layers of hard wood, glued together. The machine works in its opening.', neck, [0, 640, -400]),
    part('Knee block', 'The bend where the neck meets the body.', knee, [760, 100, 0]),
    part('Linkage', 'Seven chains, one for each note name. Each chain reaches all octaves.', linkage, [0, 520, -190]),
    part('Neck plates', 'Two curved plates of brass that carry all the axles.', plates, [0, 380, 20]),
    part('Natural disks', 'The upper row. Each one shortens its string, and the note rises by a half step.', group(rowsOfDisks[0].map(d => d?.node)), [0, 290, 200]),
    part('Sharp disks', 'The lower row. They add one more half step.', group(rowsOfDisks[1].map(d => d?.node)), [0, 170, 300]),
    part('Nuts', 'Small studs of brass. The free string begins here.', nuts, [0, 480, 330]),
    part('Tuning pins', 'One for each string. They go through the neck, and the key fits on the far side.', pins, [0, 660, 330]),
    part('Upper strings', 'Thirty-five strings of nylon and gut. C is red and F is black.', upper, [0, 0, 0]),
    part('Bass strings', 'Twelve strings of wire with a winding.', bass, [-60, 0, 0]),
  ];

  const letterOf = note => SPELL[note % 12][0], notchOf = note => SPELL[note % 12][1], stringNo = note => (Math.floor(note / 12) - 2) * 7 + letterOf(note), SIGNS = ['flat', 'natural', 'sharp'], STEPS = ['top', 'middle', 'lowest'];
  /** Puts the pedal of a letter between its rest (f = 0) and a notch (f = 1). The rods, the chains and the disks follow it. */
  const set = (letter, notch, f) => {
    const l = LETTERS[letter], { node, poses } = levers[l], { node: rod, lift } = rods[l]; node.rotation.y = poses[0][0] + (poses[notch][0] - poses[0][0]) * f; node.rotation.z = poses[0][1] + (poses[notch][1] - poses[0][1]) * f; rod.position.y = (lift[notch] - lift[0]) * f; chains[letter].position.x = -.003 * notch * f;
    for (let n = 0; n < 2; n++) for (let i = letter; i < COUNT; i += 7) { const d = rowsOfDisks[n][i]; if (d) d.node.rotation.z = notch > n ? d.turn * f : 0; }
  };
  const play = {
    low: midi('C1'), high: midi('G7'), middle: midi('C4'),
    /** At rest all pedals are up, and the harp is in C flat major. A note moves its own pedal only. */
    act(note, t = 0) { for (let q = 0; q < 7; q++) set(q, 0, 0); if (note != null && hasDisks(stringNo(note))) set(letterOf(note), notchOf(note), soon(t, .14)); },
    wave(note) { const i = stringNo(note), notch = notchOf(note), x = (MIDDLE - place(i)) / 1000; return [{ on: i < WIRES ? 'Bass strings' : 'Upper strings', kind: 'string', k: 1, pts: [[0, (nut(i) - (hasDisks(i) ? stopAt(i, notch) : 0)) / 1000, x], [0, foot(i) / 1000, x]], dir: [0, 0, 1], size: .008 + .02 * length(i) / 1500 }]; },
    say(note) {
      const i = stringNo(note), notch = notchOf(note), l = LETTERS[letterOf(note)], all = Math.round(length(i)), f = Math.round(hz(note)); if (!hasDisks(i)) return `This string has no disk, so the player tunes it by hand, here to ${l}${notch === 2 ? ' sharp' : ''}. All ${all} mm of it swing ${f} times in a second.`;
      const start = `Pedal ${l} is in the ${STEPS[notch]} notch: ${l} ${SIGNS[notch]}.`; return notch ? `${start} ${notch === 1 ? 'One disk holds' : 'Two disks hold'} the string. ${Math.round(length(i) - stopAt(i, notch))} of ${all} mm swing ${f} times in a second.` : `${start} No disk touches the string. All ${all} mm swing ${f} times in a second.`;
    },
  };
  play.act(null); return Object.assign(k.assembly({ id: meta.id, name: meta.name, parts, dims: [.55, 1.87, 1.1] }), { play });
};
