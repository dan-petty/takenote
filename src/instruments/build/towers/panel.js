// The tower of the style panel: what the big people threw out, gnomes have piled up and made into a home. Two loudspeaker boxes, the housing of a synthesizer as the roof, and its largest knob as the floor on which he stands.
// The players see his door in the lower box and a round window above it. The visitor sees the loudspeaker, a ladder up to a second door, and the front of the synthesizer. Nothing on it blinks.
import { M, shade } from '../../../core/materials.js';
import { parts } from './parts.js';
export function panel(kit) {
  const { at, box, cyl, extrude, group, many, revolve, slab, tube, turn } = kit, { disc, door, doorstone, eye, hoop, ladder, moss, toadstool, whole } = parts(kit), BASS = shade(M.paint, -.16), WOOD = M.spruce, RED = shade(M.red, -.15), behind = o => turn(o, 0, Math.PI, 0);
  // the lower box: his door in front, a loudspeaker behind
  const speaker = r => group(hoop(r, r * .82, .018, M.silver, 28), disc(r * .84, .01, M.lacquer, 28), at(turn(revolve([[0, 0], [r * .34, 0], [r * .22, .024], [0, .03]], { crease: .1 }, M.lightGrey, 16), Math.PI / 2, 0, 0), 0, 0, .008));
  const low = group(slab(.58, .33, .44, .025, BASS, 2), at(door(.17, .275, { frame: M.silver, rim: .022, deep: .04 }), .02, 0, .225), at(doorstone(.12), .02, 0, .24), behind(at(speaker(.125), -.13, .165, .22)));
  // the second box, turned a little: wood at its sides, a window in front, and behind it the small door to which the ladder leads
  const mid = group(slab(.35, .3, .3, .015, M.white, 2), [-1, 1].map(s => at(box(.03, .3, .32, WOOD), s * .188, 0, 0)), at(eye({ r: .072, wide: .022, frame: M.silver, tilt: -.1 }), -.02, .14, .15), behind(group(at(door(.125, .225, { frame: M.lacquer, deep: .036 }), .06, 0, .152), at(eye({ r: .042, wide: .015, frame: M.silver }), -.095, .15, .15))));
  // the synthesizer as a roof: its front falls toward the visitor
  const side = [[-.235, 0], [.22, 0], [.22, .06], [.15, .195], [-.235, .195]], cheek = s => at(turn(extrude([[-.25, -.012], [.235, -.012], [.235, .07], [.16, .212], [-.25, .212]], .028, WOOD), 0, -Math.PI / 2, 0), s * .262, 0, 0), knob = (x, r, hint, a) => at(turn(group(cyl(r, r * .85, .026, hint, 14), at(box(.006, .003, r, M.white), 0, .026, r * .4)), 0, a, 0), x, 0, 0);
  const synth = behind(group(turn(extrude(side, .5, M.plastic), 0, -Math.PI / 2, 0), cheek(-1), cheek(1), at(turn(group([-.19, -.115, -.04].map((x, i) => knob(x, .028, i === 1 ? M.white : RED, [.6, -.9, 2.4][i])), at(box(.18, .008, .115, M.lightGrey), .125, 0, 0), at(box(.155, .004, .09, M.screen), .125, .008, 0)), Math.atan2(.135, .07), 0, 0), 0, .1275, .185)));
  const cord = tube([[.17, .13, .235], [.173, .122, .27], [.19, 0, .278], [.2, -.12, .252], [.21, -.235, .212], [.215, -.31, .19]], .009, RED, 20, 6), jacks = [.03, .1, .17].map(x => at(hoop(.018, .009, .008, M.steel, 12), x, .13, .235)); // a cord goes from it down to the lower box, as it should
  // the floor: the knob of the loudness
  const ribs = many(box(.014, .066, .012, M.lacquer), Array.from({ length: 24 }, (_, i) => { const a = i * Math.PI / 12; return [.205 * Math.sin(a), .008, .205 * Math.cos(a), a]; }), { ...M.lacquer, eachId: false }), floor = group(cyl(.203, .197, .082, M.lacquer, 36), ribs, at(cyl(.187, .187, .004, M.steel, 36), 0, .082, 0));
  return whole(low, at(turn(mid, 0, .2, .02), .015, .33, .01), at(turn(group(synth, cord, jacks), 0, -.1, -.022), -.01, .625, .012), at(floor, 0, .824, 0), ladder({ a: [-.16, 0, -.4], b: [-.13, .35, -.235], n: 5, hint: WOOD, w: .12 }), at(moss(.085, .036, 0), .33, .004, -.21), at(moss(.07, .032, 1), .24, .332, -.16), at(moss(.07, .034, 1), -.32, .003, .17), at(toadstool(.12, .058, -.12), .33, .02, -.25), at(toadstool(.085, .042, .1), .23, .35, -.165));
}
