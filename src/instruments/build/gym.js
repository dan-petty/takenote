// The things that belong to an exercise: a stool, a mat, an elastic band. They stand on the floor or go with the hands of the jointed figure. Units are meters.
import { at, bar, box, cyl, group, slab, T, washer } from '../../core/kit.js';
import { M, shade } from '../../core/materials.js';
import { SEAT } from '../../core/figure.js';

const V = (...p) => new T.Vector3(...p), BAND = shade(M.felt, .1), Y = V(0, 1, 0), PALM = [0, -.075, 0];
/** A piece that is one unit long and goes from one point to another one. wide, thick: a flat band; without thick it is round. */
const link = (wide, thick, hint = BAND) => { const m = thick ? box(wide, 1, thick, hint) : cyl(wide, wide, 1, hint, 10); return Object.assign(m, { from(a, b) { const d = b.clone().sub(a), l = d.length() || 1e-6; m.position.copy(a); m.quaternion.setFromUnitVectors(Y, d.multiplyScalar(1 / l)); m.scale.set(1, l, 1); } }); };
export const stool = () => group(at(cyl(.165, .17, .022, M.walnut), 0, SEAT - .032, 0), ...[45, 135, 225, 315].map(a => { const x = Math.sin(a * Math.PI / 180), z = Math.cos(a * Math.PI / 180); return bar([x * .17, 0, z * .17], [x * .11, SEAT - .03, z * .11], .014, M.walnut, 10); }));
/** It lifts the left foot of a guitar player. */
export const footstool = h => at(group(at(box(.2, .02, .28, M.walnut), 0, h - .02, 0), ...[-.11, .11].map(z => at(box(.18, h - .02, .02, M.walnut), 0, 0, z))), .135, 0, .47);
const glass = () => group(washer(.034, .031, .1, M.lightGrey, 24), cyl(.031, .031, .06, M.silver, 24));

/** Each thing: figure => { node, follow(): puts it where the hands are now }. big: the large hand beside the figure. */
const THINGS = {
  stool: () => ({ node: stool() }),
  mat: f => { const b = new T.Box3().setFromObject(f), c = b.getCenter(V()), [x, z] = [b.max.x - b.min.x, b.max.z - b.min.z], long = l => Math.min(2, l + .1); return { node: at(slab(x > z ? long(x) : .72, .012, x > z ? .72 : long(z), .03, shade(M.felt, .22)), c.x, -.012, c.z) }; },
  pillow: f => { const p = f.point('head', [0, .1, .1]); return { node: at(slab(.3, Math.max(.02, p.y + .012), .2, .05, M.hammer), p.x, 0, p.z) }; },
  band: f => { const two = [link(.03, .004), link(.03, .004)]; return { node: group(two), follow() { const [a, b] = ['left', 'right'].map(s => f.point(`${s}-hand`, [0, .012, 0])); for (const [i, m] of two.entries()) { const o = V(0, i ? .024 : -.03, i ? .012 : -.012); m.from(a.clone().add(o), b.clone().add(o)); } } }; }, // it runs around both wrists: one part over them and one under them
  tube: f => { const m = [link(.006), link(.006), link(.006)]; return { node: group(m), follow() { const [a, b] = ['left', 'right'].map(s => [f.point(`${s}-hand`, PALM), f.point(`${s}-foot`, [0, -.07, .03])]); m[0].from(...a); m[1].from(...b); m[2].from(a[1], b[1]); } }; },
  door: () => ({ node: at(group(box(.8, 1.95, .035, shade(M.maple, .1)), at(box(.03, .03, .05, M.brass), .31, 1.02, -.05), at(box(.12, .02, .02, M.brass), .26, 1.025, -.06)), -.29, 0, .98) }), // its handle is in front of the figure
  pull: f => { const two = [link(.026, .004), link(.026, .004)], knob = V(0, 1.035, .92); return { node: group(two), follow() { ['left', 'right'].forEach((s, i) => two[i].from(f.point(`${s}-hand`, PALM), knob)); } }; },
  'side table': f => { const p = f.point('right-forearm', [0, -.12, 0]), y = p.y - .036, legs = [[-.13, -.14], [.13, -.14], [-.13, .1], [.13, .1]]; return { node: at(group(at(box(.32, .02, .3, M.walnut), 0, y - .02, -.02), ...legs.map(([x, z]) => at(box(.024, y - .02, .024, M.walnut), x, 0, z))), p.x - .04, 0, p.z) }; },
  ring: (f, big) => { const m = big.band().map(() => link(.011, .005)); return { node: group(m), follow() { const p = big.band(); m.forEach((x, i) => x.from(p[i], p[(i + 1) % p.length])); } }; }, // around the four fingers of the large hand, and not around the thumb
  straw: f => { const m = link(.0035, 0, M.hammer), g = glass(); return { node: group(m, g), follow() { const lips = f.point('head', [0, .02, .098]), [r, l] = ['right', 'left'].map(s => f.point(`${s}-hand`, PALM)); m.from(lips, lips.clone().add(r.sub(lips).setLength(.2))); g.visible = l.y > lips.y - .35; g.position.set(l.x - .045, l.y - .05, l.z); } }; }, // the right hand holds it, and the left one the glass
  trainer: f => { const m = link(.017, 0, M.plastic), v = link(.024, 0, M.lightGrey); return { node: group(m, v), follow() { const lips = f.point('head', [0, .02, .098]), way = f.point('right-hand', [0, -.075, 0]).sub(lips).setLength(1), p = k => lips.clone().addScaledVector(way, k); m.from(lips, p(.05)); v.from(p(.05), p(.1)); } }; },
};
/** The things of an exercise by their names, for a figure that has its first pose already. follow() after each move. */
export function gym(names, figure, big) { figure.updateMatrixWorld(true); const all = names.map(n => THINGS[n](figure, big)), follow = () => { figure.updateMatrixWorld(true); for (const t of all) t.follow?.(); }; follow(); return { node: group(all.map(t => t.node)), follow }; }
