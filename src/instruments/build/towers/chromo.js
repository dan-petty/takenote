// The tower of the style chromo: the great toadstool of the picture books. The largest of its white spots lies on the crown, flat as a table, and that is where he stands: so the cap is under him and nothing of it is in front of him.
import { M, shade } from '../../../core/materials.js';
import { DOOR, IRON, TOWER, parts, polar, row } from './parts.js';
import { pipe, skin, smooth, widthOf } from '../shapes.js';
const RAD = Math.PI / 180;
/** The cap from its crown to its edge, as [radius, height], and the radius at a height. Its edge goes up and down a little, so it looks grown and not turned. */
const CAP = [[0, .895], [.15, .893], [.21, .876], [.265, .84], [.31, .79], [.342, .73], [.362, .665], [.37, .61], [.364, .575], [.345, .562]];
const cap = (deg, i) => { const k = Math.floor(i), f = i - k, a = CAP[k], b = CAP[Math.min(CAP.length - 1, k + 1)], r = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, t = i / 9, w = deg * RAD; return [r * (1 + .025 * t * Math.sin(3 * w + 1)), y + t * t * (.018 * Math.sin(2 * w + .6) + .01 * Math.sin(5 * w))]; };
const STEM = widthOf([[.185, 0], [.198, .05], [.182, .1], [.163, .17], [.15, .28], [.143, .42], [.15, .56], [.16, .6]]), bend = y => .02 * Math.sin(3.4 * y);
/** A wart on the cap: a flat lump that follows it. at: the angle, the place between crown and edge as in CAP, and its size. */
const spot = (deg, i, r) => { const at = (a, q) => { const u = q * Math.cos(a), v = q * Math.sin(a), i2 = Math.min(8.6, i + v / .062), [R] = cap(deg, i); return [deg + u / R / RAD, i2]; }; return skin([[1e-4, .017], [.6, .016], [.9, .009], [1, -.004]].map(([q, up]) => row(11, (_, f) => { const a = f * 2 * Math.PI, [d, i2] = at(a, r * q * (1 + .1 * Math.sin(3 * a + deg) + .07 * Math.sin(2 * a + i))), [R, y] = cap(d, i2); return polar(d, R + up, y + up * .7); }).slice(0, 10)), M.ivory, { around: true, flip: true }); };
export function chromo(kit) {
  const { at, cyl, extrude, group, turn } = kit, { door, doorstone, eye, onto, pane, place, toadstool, whole } = parts(kit), H = TOWER.high, white = M.ivory, green = M.felt, yellow = shade(M.cane, -.05), around = n => row(n + 1, i => i / n * 360).slice(0, n);
  const dome = skin(row(19, i => around(40).map(deg => { const [r, y] = cap(deg, i / 2); return polar(deg, Math.max(.001, r), y); })), M.red, { around: true, flip: true });
  const gills = skin([around(48).map(deg => { const [r, y] = cap(deg, 9); return polar(deg, r, y); }), around(48).map((deg, i) => polar(deg, .25, .585 - (i % 2) * .018)), around(48).map(deg => polar(deg, .13, .6))], shade(M.gut, -.02), { around: true, flip: true });
  const stem = skin([0, .03, .06, .1, .15, .22, .32, .42, .52, .6].map(y => around(24).map(deg => { const p = polar(deg, STEM(y) * (1 + .02 * Math.sin(3 * deg * RAD + 5 * y)), y); p[0] += bend(y); return p; })), M.wall, { around: true });
  const skirt = skin([[.148, .455, 0], [.175, .45, .2], [.21, .43, .6], [.23, .405, 1], [.222, .402, 1], [.15, .435, 0]].map(([r, y, k]) => around(48).map(deg => { const c = Math.abs(Math.sin(deg * RAD * 6)); return polar(deg, r + .012 * k * c, y - .024 * k * c); })), shade(M.wall, -.02), { around: true, flip: true });
  const crown = [skin([[1e-4, H], [.2, H], [.214, H - .005], [.221, H - .018], [.214, H - .04]].map(([r, y], i) => around(36).map(deg => polar(deg, r * (i ? 1 + .022 * Math.sin(deg * RAD * 3) + .016 * Math.sin(deg * RAD * 5 + 1) : 1), y))), white, { around: true, flip: true })];
  const spots = [[52, 4.4, .04], [80, 6.6, .045], [338, 7.1, .034], [312, 4.8, .046], [285, 6.9, .042], [262, 4.5, .036], [158, 6.4, .05], [118, 7.4, .034], [172, 4, .032], [240, 7.2, .04], [40, 7.4, .032]].map(q => spot(...q));
  // One of the spots in front is a window. Behind, he comes out of the cap to a small balcony
  const rail = row(7, (_, f) => (f - .5) * 1.9), floor = extrude([[-.09, 0], [.09, 0], ...row(9, (_, f) => [.09 * Math.cos(f * Math.PI), .038 * Math.sin(f * Math.PI)])], .016, M.spruce);
  const balcony = group(at(turn(floor, Math.PI / 2, 0, 0), 0, 0, .06), rail.map(a => at(cyl(.0055, .0055, .06, white, 6), .082 * Math.sin(a), 0, .062 + .034 * Math.cos(a))), pipe(row(9, (_, f) => { const a = (f - .5) * 2.2; return [.086 * Math.sin(a), .062, .062 + .036 * Math.cos(a)]; }), .008, white, { sides: 6 }));
  const dormer = group(at(extrude(hood(.12, .17, .03), .19, DOOR), 0, 0, -.05), at(pane(.12, .168, { frame: white, bars: [2, 3], deep: .04 }), 0, 0, .045), balcony);
  const pot = pipe(smooth([[0, 0, 0], [.004, .07, .004], [.03, .115, -.004], [.028, .175, 0]], 12), .024, M.copper, { sides: 10 }), chimney = group(pot, at(cyl(.031, .031, .012, IRON, 12), .028, .172, 0), at(cyl(.046, .004, .028, IRON, 12), .028, .19, 0));
  const mound = skin([[.02, .03], [.24, .03], [.33, .022], [.385, 0]].map(([r, y], i) => around(40).map(deg => polar(deg, r * (1 + (i > 1 ? .05 * Math.sin(deg * RAD * 4 + 1) + .035 * Math.sin(deg * RAD * 7) : 0)), y))), green, { around: true, flip: true });
  return whole(dome, gills, stem, skirt, crown, spots, onto(eye({ r: .05, wide: .02, frame: white, deep: .05 }), 9, .325, .71, 0, .36), onto(dormer, 206, .313, .65, .03), place(chimney, 135, .315, .765), onto(door(.15, .34, { wall: M.wall }), 0, .176, .02), at(doorstone(.085), 0, .012, .21), onto(pane(.085, .12, { bars: [2, 2], wall: M.wall }), 222, .155, .2, -.04), place(toadstool(.15, .085, .1, yellow), 263, .328, .01), place(toadstool(.09, .055, -.12, yellow), 289, .352, .01), mound);
}
/** The arched roof of a dormer: open below. */
const hood = (w, h, rim) => { const y = h - w / 2, half = r => row(13, (_, f) => [r * Math.cos(f * Math.PI), y + r * Math.sin(f * Math.PI)]); return [[w / 2 + rim, y - .03], ...half(w / 2 + rim), [-w / 2 - rim, y - .03], [-w / 2, y - .03], ...half(w / 2 + .012).reverse(), [w / 2, y - .03]]; };
