// The tower of the style poster: a lighthouse of the 1920s whose lamp is the MetroGnome himself. A slide winds once around it, as at a fair, and ends beside his own door.
// The players see round windows that go down with the slide. The visitor sees his door under a rising sun, and where the slide ends.
import { M, shade } from '../../../core/materials.js';
import { DOOR as BLUE, LIGHT, TOWER, parts, polar, row } from './parts.js';
const FLOOR = TOWER.high, DOOR = 200, girth = y => .182 + .085 * (1 - Math.min(1, (y - .09) / .72)) ** 1.35;
/** Hands have built it: between the ground and the floor it stands a little out of line. */
const lean = y => .032 * Math.sin(Math.PI * Math.min(1, y / .86));
export function poster(kit) {
  const { at, box, cyl, extrude, group, mesh, revolve, turn, weld } = kit, { disc, hoop, onto, place, skin, toadstool } = parts(kit), CREAM = M.white, RED = M.varnish, plate = (R, y, h, hint) => revolve([[0, y], [R, y], [R, y + h], [0, y + h]], {}, hint, 48);
  // ---- two steps at the foot, a plain tower, and steps again under the floor ----
  const body = revolve([[0, .09], ...[.09, .19, .3, .42, .55, .68, .8].map(y => [girth(y), y]), [0, .8]], {}, CREAM, 48), base = [plate(.405, 0, .045, BLUE), plate(.3, .045, .045, CREAM)], head = [plate(.215, .775, .035, RED), plate(.25, .81, .035, CREAM), plate(.252, FLOOR - .01, .01, M.spruce)];
  // ---- a low wall behind him, also in steps. It is open to the players and where the slide begins. ----
  const low = (a, b, h) => { const n = Math.round((b - a) / 8), arc = (r, y) => row(n + 1, (_, f) => polar(a + (b - a) * f, r, y)), [o, p, q, s] = [arc(.285, FLOOR), arc(.285, FLOOR + h), arc(.254, FLOOR + h), arc(.254, FLOOR)], end = i => skin([[o[i], p[i]], [s[i], q[i]]], RED, { flip: !i }); return group(skin([o, p], RED), skin([p, q], RED), skin([q, s], RED), end(0), end(n)); };
  const gallery = [revolve([[0, .845], [.285, .845], [.285, FLOOR], [.252, FLOOR], [.252, .89], [0, .89]], {}, RED, 48), low(70, 106, .035), low(106, 214, .07), low(214, 244, .035)];
  // ---- the slide: from the edge of the floor inward to the tower, once around it, and out again at the foot ----
  const n = 72, run = row(n + 1, (_, t) => { const y = Math.max(.07, .885 - .84 * t ** 1.04), off = Math.max(0, 1 - t / .3), out = Math.max(0, t - .8) / .2; return [276 - 372 * t, y, Math.max(girth(Math.max(.09, y)) - .012, .285 * off ** .7) + .085 * out ** 1.6]; });
  const WIDE = .105, IN = WIDE - .016, line = (r, up) => run.map(([d, y, q]) => polar(d, q + r, y + up)), face = (a, b, hint) => skin([line(...a), line(...b)], hint, { flip: true }), chute = [weld(group(face([WIDE, -.024], [WIDE, .04]), face([WIDE, .04], [IN, .04]), face([IN, .04], [IN, 0]), face([0, -.024], [WIDE, -.024])), RED), face([IN, 0], [0, 0], M.spruce)];
  // ---- his door under a rising sun, and round windows. No hinges: this style has only large shapes. ----
  const arch = (w, h) => [[-w, 0], [w, 0], ...row(9, (_, f) => [w * Math.cos(f * Math.PI), h - w + w * Math.sin(f * Math.PI)])], sun = extrude([[-.19, -.012], [.19, -.012], ...row(11, (i, f) => { const r = i % 2 ? .125 : .19, a = (i + .5) / 11 * Math.PI; return [r * Math.cos(a), r * Math.sin(a)]; })], .05, shade(M.spruce, -.1));
  const door = onto(group(extrude(arch(.078, .305), .06, RED, [arch(.056, .277)]), at(extrude(arch(.058, .279), .012, M.black), 0, 0, .004), at(extrude(arch(.05, .268), .016, BLUE), 0, 0, .02), at(disc(.012, .006, CREAM, 12), .032, .125, .026), at(turn(sun, -.06), 0, .2, -.03)), DOOR, .256, .09), stoop = onto(box(.2, .07, .13, CREAM), DOOR, .395, 0);
  const ports = [[48, .66], [328, .4], [246, .5], [8, .53, LIGHT]].map(([deg, y, glass = M.black]) => onto(group(hoop(.054, .036, .03, RED, 28), disc(.037, .024, glass, 24)), deg, girth(y) - .012, y)); // one of them has light: somebody is at home
  // One painted mesh without lines between its parts, because this style has no outlines: the inks alone make the borders, also when he is small.
  const g = kit.paint(group(base, body, head, gallery, chute, door, stoop, ports, place(toadstool(.13, .066, .14), 166, .355, .04))), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + lean(p.getY(i)));
  return mesh(g, { tone: 0 });
}
