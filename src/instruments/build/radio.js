// What the theremin and the ondes Martenot share: radio tubes and coils. Measures in millimeters, y is up.
import { M } from '../../core/materials.js';
import { group, many, revolve } from '../../core/kit.js';

export const turned = (pts, hint, seg = 28) => revolve(pts, {}, hint, seg);
/** A tube that stands on y = 0. Its glass is a ball on a neck, as before 1932, or a slim finger. The mirror at its top is the metal that keeps the vacuum clean. cap: with a contact on top. */
export function tube(r, h, { cap = false, slim = false } = {}) {
  const b = 32, neck = r * .72, y0 = h - r, glass = slim ? [[0, b], [r * .9, b], [r, b + 10], [r, h - r], [r * .8, h - r * .4], [r * .4, h - r * .08], [0, h]] : [[0, b], [neck, b], [neck, b + 8], [r * .82, y0 - r * .75], [r * .97, y0 - r * .3], ...Array.from({ length: 9 }, (_, i) => [r * Math.cos(i / 16 * Math.PI), y0 + r * Math.sin(i / 16 * Math.PI)])];
  const top = glass.filter(([, y]) => y > y0 + r * .3), base = turned([[0, 0], [17.5, 0], [17.5, b - 4], [16, b], [0, b]], M.black, 24);
  return group(base, turned(glass, { ...M.nickel, tone: .93 }, 24), cap ? turned([[0, h - 3], [7, h - 3], [7, h + 9], [0, h + 9]], M.brass, 18) : turned([[0, top[0][1]], ...top.map(([q, y]) => [q + .5, y + .3])], M.steel, 24));
}
/** The wire of a coil from y0 to y1. One line stands for many turns, because the real wire is as thin as a hair. */
export function wound(r, y0, y1, hint, step = 7) {
  const n = Math.round((y1 - y0) / step), h = (y1 - y0) / n; return many(turned([[0, 0], [r - 1, 0], [r, h * .3], [r, h * .7], [r - 1, h], [0, h]], {}, 28), Array.from({ length: n }, (_, i) => [0, y0 + i * h, 0]), hint);
}
