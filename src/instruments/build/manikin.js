// The jointed figure that artists use to study poses: turned pieces of one wood, with a round joint wherever a body bends. It has no face and no muscles, so that one sees only how a person sits, stands and moves.
// How the parts hang together and how far they turn is in src/core/figure.js. Units are meters, the figure is 1.72 m tall and looks to +z.
import { at, ball, group, T } from '../../core/kit.js';
import { M, shade } from '../../core/materials.js';
import { PARTS, places } from '../../core/figure.js';
import { skin, smooth } from './shapes.js';

const WOOD = M.boxwood, JOINT = shade(M.boxwood, -.2), DARK = shade(M.boxwood, -.34);
/** A piece from the lathe that was made flatter afterwards. outline: [height, half width, how far to the front]. flat: its depth against its width. */
const lathe = (outline, hint, flat = 1, sides = 22) => { const line = smooth(outline.map(([y, r, z = 0]) => [y, r, z]), 22); return skin(line.map(({ x: y, y: r, z }) => Array.from({ length: sides }, (_, i) => { const a = i / sides * 2 * Math.PI; return [Math.sin(a) * r, y, Math.cos(a) * r * flat + z]; })), hint, { around: true, ends: true, flip: line[0].x < line.at(-1).x }); };
const joint = (r, y = 0, x = 0) => at(ball(r, JOINT, 18), x, y, 0);
/** The front of the head is light and the back is dark: so one sees where an egg without a face looks. */
function head() {
  const [N, H] = [12, 16], egg = front => skin(Array.from({ length: N + 1 }, (_, i) => { const t = i / N * Math.PI, y = .081 - .109 * Math.cos(t), wide = Math.sin(t) * (1 - .14 * Math.cos(t) - .1 * Math.sin(t) ** 2) * 1.09, z = .02 + .016 * Math.cos(t); return Array.from({ length: H + 1 }, (_, k) => { const a = (front ? -.5 : .5) * Math.PI + k / H * Math.PI + (front ? .2 : -.2) * 2 * (.5 - k / H) * -1; return [Math.sin(a) * .076 * wide, y, z + Math.cos(a) * .094 * wide]; }); }), front ? WOOD : DARK, { flip: true });
  return group(egg(true), egg(false));
}
/** A shoe last: flat below, round above. */
const foot = () => skin(Array.from({ length: 15 }, (_, i) => { const t = i / 14, z = -.07 + .262 * t, end = Math.sqrt(1 - Math.abs(2 * t - 1) ** 3.2), w = (.034 + .013 * Math.sin(Math.PI * (t - .25) / 1.2)) * end + .001, h = (.022 + .048 * Math.exp(-(((t - .24) / .3) ** 2))) * (.35 + .65 * end); return Array.from({ length: 16 }, (_, k) => { const a = k / 16 * 2 * Math.PI, s = Math.sin(a); return [Math.cos(a) * w, -.075 + (s > 0 ? .006 + h * s : .006 * (1 + s)), z]; }); }), WOOD, { around: true, ends: true });
/** A flat piece of the hand: [height, half width]; it is thin from the palm to the back. */
const paddle = (outline, thin) => { const m = lathe(outline, WOOD, thin, 16); m.geometry.rotateY(Math.PI / 2); return m; };

const SHAPES = {
  hips: () => lathe([[-.05, .05], [-.044, .08], [-.02, .112], [.02, .134], [.058, .13], [.084, .1], [.092, .078]], WOOD, .78), waist: () => at(lathe([[-.012, .05], [.005, .083], [.055, .103], [.1, .088], [.118, .055]], JOINT, .78), 0, 0, 0),
  chest: () => lathe([[-.006, .07], [.006, .1], [.06, .122], [.15, .14], [.21, .142], [.255, .13], [.29, .1], [.318, .062], [.326, .046]], WOOD, .76), neck: () => lathe([[-.02, .046, 0], [.04, .041, .005], [.13, .043, .018]], JOINT), head,
  arm: () => group(joint(.052), lathe([[-.262, .028], [-.25, .036], [-.14, .043], [-.05, .039], [-.035, .03]], WOOD)), forearm: () => group(joint(.036), lathe([[-.232, .018], [-.222, .025], [-.1, .035], [-.035, .031], [-.024, .024]], WOOD)),
  hand: () => group(joint(.024), paddle([[-.106, .036], [-.1, .042], [-.06, .043], [-.022, .029], [-.014, .02]], .36)), fingers: () => paddle([[-.052, .034], [-.048, .038], [-.02, .04], [0, .037]], .33), tips: () => paddle([[-.048, .008], [-.044, .022], [-.026, .034], [0, .036]], .3), thumb: () => lathe([[-.064, .005], [-.058, .01], [-.03, .0135], [0, .012]], WOOD, 1, 12),
  thigh: () => group(joint(.067), lathe([[-.372, .036], [-.358, .049], [-.2, .061], [-.072, .063], [-.052, .054]], WOOD)), shin: () => group(joint(.05), lathe([[-.378, .02], [-.366, .031], [-.24, .042], [-.12, .049], [-.05, .043], [-.036, .034]], WOOD)), foot: () => group(joint(.034), foot()),
};
const made = {}; /* the shapes are turned once; each figure and each side of it uses them again */
const part = what => { made[what] ??= group(SHAPES[what]()); return made[what].clone(); };
/** The figure. set(state) puts all parts in their places, point(part, [x, y, z]) is a point on a part now. It makes no new shapes, so that it can move in each picture. */
export function manikin() {
  const parts = {}, g = new T.Group(); for (const name in PARTS) { parts[name] = part(PARTS[name].what); parts[name].name = name; g.add(parts[name]); }
  g.parts = parts; g.point = (name, p = [0, 0, 0]) => parts[name].localToWorld(new T.Vector3(...p));
  g.set = state => { const now = places(state), [belly, ribs] = state.breath; for (const n in now) { parts[n].position.fromArray(now[n].p); parts[n].quaternion.fromArray(now[n].q); } parts.waist.scale.set(1 + .05 * belly, 1, 1 + .2 * belly); parts.chest.scale.set(1 + .05 * ribs, 1, 1 + .1 * ribs); return g; }; return g;
}

/** A large hand of the same wood, a right one with the palm to -x and the thumb to the front, for exercises that are too small to see on the figure. set({ knuckles, middle, ends, spread, thumb }) in degrees. It stands on its forearm. */
export function hand() {
  const D = Math.PI / 180, g = group(lathe([[0, .052], [.012, .056], [.1, .038], [.17, .03]], WOOD, .8), at(ball(.034, JOINT, 18), 0, .19, 0), at(lathe([[0, .03], [.02, .044], [.12, .062], [.18, .064], [.196, .056]], WOOD, .4, 20), 0, .2, 0)); g.children[2].rotation.y = Math.PI / 2;
  const bone = (l, r) => group(joint(r * 1.04), lathe([[r * .75, r * .62], [r * 1.1, r * .86], [l * .6, r * .9], [l - r * .75, r * .76], [l - r * .6, r * .55]], WOOD, 1, 14)), fingers = [[.045, .1, .92], [.015, .106, 1], [-.015, .102, .94], [-.044, .094, .76]].map(([z, y, k], i) => { const chain = [.098, .062, .05].map((l, n) => { const b = bone(l * k, [.0165, .0148, .013][n]); if (n) b.position.y = [.098, .062][n - 1] * k; return b; }); chain[0].add(chain[1]); chain[1].add(chain[2]); chain[0].position.set(0, .3 + y, z); chain[0].rotation.order = 'XZY'; g.add(chain[0]); return { chain, side: [1.15, .3, -.55, -1.5][i] }; });
  const thumb = [bone(.082, .0185), bone(.062, .0165)]; thumb[0].add(at(thumb[1], 0, .082, 0)); thumb[0].position.set(-.012, .245, .05); thumb[0].rotation.order = 'XZY'; g.add(thumb[0]);
  g.band = () => { g.updateWorldMatrix(true, true); const at = (i, x, z = 0) => fingers[i].chain[1].localToWorld(new T.Vector3(x, 0, z)), r = .021; return [...[0, 1, 2, 3].map(i => at(i, r)), at(3, 0, -r), ...[3, 2, 1, 0].map(i => at(i, -r)), at(0, 0, r)]; }; // a rubber band around the middle joints, in the world
  g.set = ({ knuckles = 0, middle = 0, ends = 0, spread = 0, thumb: t = 0 }) => { for (const { chain, side } of fingers) { chain[0].rotation.set(side * spread * D, 0, knuckles * D); chain[1].rotation.z = middle * D; chain[2].rotation.z = ends * D; } thumb[0].rotation.set((38 + spread * 1.3 - t * .6) * D, 0, (12 + t * .5) * D); thumb[1].rotation.set(-t * 1.1 * D, 0, 0); /* in a fist it lies over the fingers */ return g; }; return g.set({});
}
