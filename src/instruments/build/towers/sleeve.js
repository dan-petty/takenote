// The tower of the style sleeve: a birdhouse of the 1950s on four thin legs that stand apart, with the roof of a butterfly, and a stack of records as the floor on which he stands.
// The players see his door with its ladder and a window. The visitor sees the round hole of the birdhouse with its perch, and the washing between the legs.
import { M, shade, soft } from '../../../core/materials.js';
import { parts, row } from './parts.js';
export function sleeve(kit) {
  const { at, ball, box, cyl, extrude, group, turn } = kit, { door, eye, ladder, moss, taper, toadstool, whole } = parts(kit), LEG = M.lacquer, WHITE = M.white, ROOF = M.paint, behind = o => turn(o, 0, Math.PI, 0);
  // the legs: each stands a little differently
  const legs = [[1, 1, .325, .235], [-1, 1, .31, .25], [1, -1, .33, .24], [-1, -1, .335, .225]].flatMap(([sx, sz, x, z]) => [taper([sx * x, .012, sz * z], [sx * .12, .27, sz * .1], .013, .026, LEG), at(ball(.021, M.brass, 10), sx * x, .019, sz * z)]);
  // the house: it leans, and its upper edge is the valley of the roof
  const house = group(extrude([[.155, 0], [-.155, 0], [-.225, .5], [-.02, .44], [.235, .52]], .32, shade(M.wall, .27)), at(box(.345, .026, .4, ROOF), 0, -.026, 0), at(door(.15, .315, { frame: LEG, leaf: shade(ROOF, .2), knob: M.white, deep: .04, skew: .02 }), -.06, 0, .16), at(eye({ r: .044, wide: .016, frame: LEG }), .12, .3, .16), behind(group(at(eye({ r: .08, wide: .022, frame: LEG }), .005, .25, .16), taper([.01, .115, .15], [.01, .115, .25], .012, .012, LEG))));
  // the roof: two wings that are not equal; the lower one is on the side of his baton
  const wing = (x, y, w) => { const [a, b] = [[-.02, .715], [x, y]], l = Math.hypot(x + .02, y - .715), n = [(a[1] - b[1]) / l * .03 * Math.sign(x), Math.abs(x + .02) / l * .03], up = p => [p[0] + n[0], p[1] + n[1]]; return extrude([a, b, up(b), up(a)], w, ROOF); }, roof = [wing(.375, .885, .37), wing(-.355, .835, .4)];
  const stove = [taper([.31, .87, -.11], [.33, .985, -.115], .02, .02, LEG, 10), at(kit.revolve([[0, 0], [.04, 0], [0, .028]], {}, LEG, 12), .332, .988, -.115)]; // for gnomes like it warm
  // the floor: three records, and a small drum that carries them
  const record = (r, y, x, z) => at(cyl(r, r, .02, LEG, 40), x, y, z), label = (r, y, hint, seg) => at(cyl(r, r, .0012, hint, seg), 0, y, 0), floor = [at(cyl(.15, .15, .1, WHITE, 28), 0, .74, 0), record(.198, .84, -.012, -.008), record(.2, .864, .012, -.004), record(.205, .8876, 0, 0), label(.165, .9088, WHITE, 36)] /* its label is large, so that his dark coat and his boots stand before something light */;
  // the washing: a line from leg to leg with his trousers, a shirt and two socks that are not a pair
  const cloth = (pts, x, y, hint, a = 0) => at(turn(extrude(pts, .006, soft(hint, 'wool')), 0, .15, a), x, y, .19), sock = [[-.012, 0], [.012, 0], [.012, -.035], [.034, -.052], [.01, -.06], [-.012, -.05]], washing = behind(group(kit.tube([[-.23, .172, .172], [-.08, .147, .19], [.08, .145, .19], [.232, .172, .165]], .0035, LEG, 10, 4), cloth([[-.03, 0], [.03, 0], [.034, -.085], [.006, -.085], [0, -.03], [-.006, -.085], [-.034, -.085]], -.115, .155, ROOF, .04), cloth([[-.05, 0], [.05, 0], [.055, -.035], [.03, -.032], [.03, -.08], [-.03, -.08], [-.03, -.032], [-.055, -.035]], 0, .147, WHITE), cloth(sock, .09, .15, ROOF, -.05), cloth(sock.map(([x, y]) => [x, y * .85]), .15, .158, WHITE, .06)));
  return whole(legs, at(turn(house, 0, 0, -.055), 0, .28, 0), roof, stove, floor, washing, ladder({ a: [-.07, 0, .4], b: [-.045, .28, .225], n: 4, hint: LEG, w: .12 }), row(2, i => at(moss(.09 - .03 * i, .026, i), .29 - .05 * i, .003, -.25 - .05 * i)), at(toadstool(.12, .06, -.1), .3, .02, -.27), at(toadstool(.06, .036, .16), .37, .01, -.2));
}
