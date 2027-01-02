// The tower of the style copper: a column as it stands in a park of that time, with a statue on it. But gnomes live in this one, and its statue is alive. Its outline is the plainest of all seven, because this style has only thin lines.
// The visitor sees the door and its two steps, the players see the window with its shutters, and both see the ladder at its side.
import { M, shade, soft } from '../../../core/materials.js';
import { TOWER, parts, polar, row } from './parts.js';
const FLUTES = 12, FLOOR = TOWER.high, FOOT = .175, NECK = .66, DOOR = 205, girth = y => .192 - .036 * ((y - FOOT) / (NECK - FOOT)) ** 1.5, bend = y => .016 * Math.sin((y - FOOT) / (NECK - FOOT) * Math.PI) /* nothing that gnomes repair stays quite straight */;
export function copper(kit) {
  const { T, at, ball, box, extrude, group, revolve, turn } = kit, { door, onto, pane, ladder, place, skin, toadstool, whole } = parts(kit), STONE = M.wall, FIELD = M.lightGrey, FRAME = M.ivory;
  const square = (s, y, h, by, hint) => at(turn(box(2 * s, h, 2 * s, hint), 0, by, 0), 0, y, 0), foot = [square(.33, -.01, .08, .1, STONE), revolve([[0, .065], [.262, .065], [.27, .08], [.27, .105], [.25, .124], [.216, .134], [.206, .178], [0, .178]], { crease: .4 }, STONE, 36)];
  /** One flute of the shaft at a height: hollow, with a sharp edge at each side. */
  const strip = (k, y) => row(6, (_, f) => { const s = f - .5, [x, h, z] = polar((k + f) * 360 / FLUTES, girth(y) - .028 * (1 - 4 * s * s), y); return [x + bend(y), h, z]; });
  const shaft = kit.weld(group(row(FLUTES, k => skin(row(5, (_, f) => strip(k, FOOT + (NECK - FOOT) * f)), STONE))), { ...STONE, grain: [0, 1, 0] });
  // the capital: a ring, a bell, and eight leaves that curl over. One of them hangs lower.
  const bell = revolve([[0, .645], [.17, .645], [.186, .657], [.184, .675], [.162, .685], [.168, .77], [.19, .84], [.25, .885], [0, .885]], { crease: .3 }, STONE, 32), side = [[.164, .672], [.178, .74], [.212, .805], [.28, .856], [.345, .862], [.376, .822], [.36, .782]];
  const leaf = i => { const low = i === 5 ? .03 : 0; return turn(skin(side.map(([r, y], j) => row(5, (_, f) => { const s = f - .5, w = [.09, .125, .155, .175, .15, .1, .025][j]; return [s * w, y - low * (j / 6) ** 2 - .06 * s * s, r - .14 * s * s]; })), { ...shade(STONE, i % 2 ? -.06 : .03), grain: [0, 0, 1] }), 0, (i + .5) * Math.PI / 4 + .06 * Math.sin(i * 5), 0); };
  const slab = at(turn(turn(extrude(row(41, (_, f) => { const a = f * 2 * Math.PI, c = Math.cos(4 * a), r = .275 + (c > 0 ? .055 * c * c : .015 * c); return [r * Math.cos(a), r * Math.sin(a)]; }).slice(0, 40), .036, STONE), -Math.PI / 2), 0, .82, 0), 0, FLOOR - .018, 0);
  const steps = [onto(box(.27, .075, .13, STONE), DOOR, .36, 0, .012), onto(box(.2, .07, .1, shade(STONE, .08)), DOOR + 2, .285, .07, -.015)], bush = (r, deg, d) => { const o = ball(r, soft(M.felt, 'wool'), 12); return at(o, ...polar(deg, d, r * .9)); };
  return whole(foot, shaft, bell, row(8, leaf), slab, steps, onto(door(.155, .335, { tip: true, frame: FRAME, wall: FRAME, rim: .03, deep: .1 }), DOOR, .185, .13), onto(pane(.09, .18, { tip: true, frame: FIELD, wall: FIELD, bars: [2, 3], shutters: true, deep: .06 }), 6, .166, .36), turn(ladder({ a: [0, .005, .455], b: [0, .89, .325], w: .125, n: 8, r: .0115 }), 0, 1.72, 0), bush(.075, 318, .4), bush(.05, 296, .42), place(toadstool(.11, .06), 168, .41));
}
