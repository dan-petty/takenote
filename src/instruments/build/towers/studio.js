// The tower of the style studio: the one of today, which his own crew has built of real wood, brass and stone. A cask on a ring of field stones, two beams across it, and on them the floor of eight planks from his tale; the odd one is the plank that Little Tor dropped into the gap.
// The players see the door with its step and a window. The visitor sees the wheel with which the gnomes pull a bucket up, a window with light, and the bell under the end of a beam.
import { M, shade } from '../../../core/materials.js';
import { TOWER, dice, parts, polar, row } from './parts.js';
export function studio(kit) {
  const { at, ball, bar, box, cyl, group, revolve, tube, turn } = kit, { disc, door, eye, hoop, moss, onto, place, skin, stone, taper, toadstool, whole } = parts(kit), OAK = M.maple, CASK = shade(M.felt, .135), PINE = M.spruce;
  // the cask: sixteen staves in worn green paint, two of them mended with bare oak, and hoops of brass
  const LOW = .15, HIGH = .8, girth = y => .235 + .06 * Math.sin(Math.PI * (y - LOW) / (HIGH - LOW)), N = 16, staves = Array.from({ length: N }, (_, i) => skin([0, .2, .4, .6, .8, 1].map(f => [0, .5, 1].map(g => polar(180 + (i + g) * 360 / N, girth(LOW + f * (HIGH - LOW)), LOW + f * (HIGH - LOW) + (f === 1 ? .012 * dice(i) : 0)))), i % 7 === 4 ? OAK : shade(CASK, .05 * dice(3 * i)), { flip: true }));
  const strap = y => { const h = .032; return revolve([[girth(y) - .01, y], [girth(y) + .007, y], [girth(y + h) + .007, y + h], [girth(y + h) - .01, y + h]], {}, M.brass, 32); }, cask = [staves, at(cyl(.225, .225, .01, OAK, 24), 0, HIGH - .02, 0), strap(.25), strap(.66)];
  // the ring of stones on which it stands
  const ring = Array.from({ length: 10 }, (_, i) => { const a = 194 + i * 36, w = .185 + .05 * dice(i); return onto(stone(w, .17 + .07 * dice(i + 20), .16, i, .52 + .24 * dice(i + 40)), a, .275, 0); });
  // two beams that cross on its rim, and a strut under each end
  const beam = (deg, l0, l1) => turn(at(box(.065, .068, l0 + l1, PINE), 0, .812, (l1 - l0) / 2), 0, deg * Math.PI / 180, 0), strut = deg => taper(polar(deg, .26, .64), polar(deg, .335, .825), .018, .018, PINE, 6), frame = [beam(135, .345, .39), beam(225, .35, .37), [45, 135, 225, 315].map(strut)];
  // the floor: eight planks
  const R = .245, floor = row(8, i => { const w = 2 * R / 8, x = R - (i + .5) * w, l = 2 * Math.sqrt(R * R - (Math.abs(x) - w * .2) ** 2) + .02 * dice(i + 5); return at(box(w - .003, .031, l, i === 5 ? shade(M.pear, .1) : shade(PINE, .05 * dice(i + 60))), x, TOWER.high - .031, .012 * (.5 - dice(i + 9))); });
  // the bell under one end of a beam, for the first and the last beat of the day
  const bell = place(group(revolve([[0, 0], [.052, 0], [.054, .008], [.036, .03], [.03, .066], [.018, .085], [0, .09]], { crease: .3 }, M.brass, 20), at(ball(.013, M.iron, 8), 0, -.008, 0), bar([0, .085, 0], [0, .15, 0], .006, M.iron)), 135, .356, .67);
  // the wheel: its rope goes round the cask to the other beam and carries a bucket
  const wheel = onto(group(hoop(.14, .116, .028, PINE, 28), at(hoop(.146, .139, .022, M.brass, 28), 0, 0, .003), [0, 1, 2, 3, 4, 5].map(i => turn(at(box(.017, .12, .014, PINE), 0, .01, .013), 0, 0, i * Math.PI / 3 + .2)), at(disc(.028, .055, M.brass, 14), 0, 0, -.006)), 228, .306, .45);
  const rope = tube([polar(226, .318, .585), polar(260, .325, .64), polar(292, .345, .75), polar(311, .335, .872), polar(316, .352, .872), polar(316, .361, .82), polar(316, .361, .6), polar(316, .361, .5)], .0055, M.gut, 30, 5), bucket = place(group(cyl(.043, .056, .095, CASK, 14), at(cyl(.053, .055, .012, M.brass, 14), 0, .062, 0), tube([[-.054, .09, 0], [-.035, .13, 0], [0, .147, 0], [.035, .13, 0], [.054, .09, 0]], .004, M.iron, 10, 4)), 316, .361, .355);
  return whole(cask, ring, frame, floor, bell, wheel, rope, bucket, onto(eye({ r: .062 }), 166, .287, .5), onto(eye({ r: .05, tilt: -.05 }), 34, .285, .5), onto(door(.18, .37, { frame: M.lightGrey, rim: .03, deep: .11, skew: .03 }), -4, .268, .15), at(stone(.32, .08, .17, 31, .62), 0, 0, .385), at(stone(.24, .08, .12, 32, .56), -.01, .075, .335),
    [[194, .345, 0, .08, .035], [110, .355, 0, .08, .03], [125, .29, .2, .075, .03], [265, .29, .2, .065, .028]].map(([a, r, y, w, h], i) => place(moss(w, h, i), a, r, y)), place(toadstool(.11, .056), 118, .39, .012), place(toadstool(.065, .036, -.2), 131, .4, .004));
}
