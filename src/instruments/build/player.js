// The person who plays: one turned piece with a round head, like a piece of a board game. So an instrument has its true size beside a body, and it stays what one looks at. Units are meters, the figure looks to +z, and the floor is y = 0.
import { ball, bar, box, cyl, group, at, turn, T } from '../../core/kit.js';
import { M } from '../../core/materials.js';
import { pipe, skin, smooth } from './shapes.js';
const body = (up, hand) => ({ mouth: [0, up + .17, .125], shoulder: .185, shoulderY: up, hand });
/** Where the body is, for a person of 1.72 m on both feet, for the same person on a chair (a lower piece, and nobody draws the chair), and on the floor or a mat with crossed legs. Right is -x, because the figure looks at the viewer. */
export const BODY = { sit: body(1.045, [.2, .6, .09]), stand: body(1.385, [.22, .8, .05]), floor: body(.62, [.2, .2, .2]) };
const UPPER = .29, LOWER = .3, HEAD = .112, SEAT = .46; // arm, forearm with the hand, the radius of the head, and the height of a bench
/** The one sign of its time that a player on a stage has: a ruff, a wide coat with a collar, or only a collar. A pop group of today has none. kind: the kind of the ensemble, because a dance band wears a suit. */
export const dressOf = (year, kind = '') => (/rock|electronic|studio/.test(kind) ? null : /jazz/.test(kind) ? 'suit' : year < 1640 ? 'doublet' : year < 1795 ? 'coat' : 'tails');
/** What a cloth is made of, by its tone: dark ones have the first color of a style, then comes the second one, then the quiet third one, and a light one is only white. */
export const wearOf = tone => ({ ...(tone < .3 ? M.paint : tone < .48 ? M.leather : tone < .75 && M.linen), tone });
/** The elbow of an arm from the shoulder s to the hand h. out: where the elbow points. */
export function elbow(s, h, out) {
  const S = new T.Vector3(...s), H = new T.Vector3(...h), d = H.clone().sub(S), l = Math.min(d.length(), (UPPER + LOWER) * .999); d.normalize(); const a = (UPPER ** 2 - LOWER ** 2 + l * l) / (2 * l), q = Math.sqrt(Math.max(0, UPPER ** 2 - a * a)), o = new T.Vector3(...out); o.addScaledVector(d, -o.dot(d)).normalize();
  return S.addScaledVector(d, a).addScaledVector(o, q);
}
/** The part below the waist of who sits on the floor: crossed legs, as [height, radius]. */
const CROSSED = [[0, .27], [.02, .3], [.06, .315], [.1, .3], [.14, .24], [.19, .165], [.24, .145]];
/** The outline of a body from the floor to the neck, which ends in the head, as [height, radius]. up: the height of the shoulders. from: where the body begins. wide: the radius of its foot. legs: another outline for the part below the waist. */
const profile = (up, from, wide, legs) => { const waist = Math.max(from + .1, up - .32), foot = from ? .16 : wide; return [...(legs || [[from, foot - .01], [from + .02, foot], [waist, .145]]), [up - .1, .145], ...[1, 2, 3, 4, 5, 6].map(i => { const a = i / 12 * Math.PI; return [up - .1 + .14 * Math.sin(a), .045 + .1 * Math.cos(a)]; }), [up + .13, .045]]; };
/**
 * A player. how: 'sit', 'stand' or 'floor' (with crossed legs). hands: [right hand, left hand], each [x, y, z]; without them the arms hang down. elbows: where each elbow points.
 * bench: true when the player sits on a bench of the instrument, so that the body does not go through it. dress: the sign of the time, from dressOf(). foot: the radius at the floor. Returns an object with one material for each surface, ready for paint().
 */
export function person(how = 'sit', { hands = [], elbows = [[-.7, -1, -.2], [.7, -1, -.2]], cloth = .2, skin: tone = .8, bench = false, dress, foot = dress === 'coat' ? .245 : .2 } = {}) {
  const B = BODY[how], up = B.shoulderY, wear = wearOf(cloth), bare = { tone }, white = { tone: .97 }, disc = (r, high) => at(cyl(r, r, high, white, 20), 0, up + .035, .005);
  const trunk = skin(profile(up, bench ? SEAT : 0, foot, how === 'floor' && CROSSED).map(([y, r]) => Array.from({ length: 24 }, (_, i) => { const a = i / 12 * Math.PI; return [Math.sin(a) * r, y, Math.cos(a) * r * .88]; })), wear, { around: true, ends: true, flip: true });
  const arms = [-1, 1].map((s, i) => { const H = hands[i] || [s * B.hand[0], B.hand[1], B.hand[2]], E = elbow([s * B.shoulder, up - .03, 0], H, elbows[i]); return [pipe(smooth([[s * .12, up - .06, 0], E, H], 10), t => .04 - .013 * t, wear, { sides: 8 }), at(ball(.036, bare, 10), ...H)]; });
  return group(trunk, at(ball(HEAD, bare, 20), 0, B.mouth[1] + .05, .025), dress === 'doublet' ? disc(.135, .028) : dress ? disc(.07, .03) : null, ...arms.flat());
}
/**
 * The hold of a small model from what one can see: its point `here` comes to `there` beside the player. turn: its rotation, or up and front: where its head and its front look. hands: [right, left], points on the instrument, so that each hand stays on its string when the instrument moves; without a point the hand hangs down.
 * unit: how many meters a unit of the model has. more: the elbows and the bench, as person() knows them.
 */
export function holding(how, { turn, up, front, here = [0, 0, 0], there, hands, unit = .001, ...more }) {
  const V = p => new T.Vector3(...p), e = new T.Euler(); if (turn) e.set(...turn); else { const y = V(up).normalize(), x = y.clone().cross(V(front)).normalize(); e.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, x.clone().cross(y))); }
  const go = p => V(p).multiplyScalar(unit).applyEuler(e), at = V(there).sub(go(here)); return { how, turn: [e.x, e.y, e.z], at: at.toArray(), hands: hands.map(p => p && go(p).add(at).toArray()), ...more };
}
/** The other way: a point beside the player as a point of the model in meters, for a stick that begins in the hand. */
export const beside = ({ turn = [0, 0, 0], at }) => p => p && new T.Vector3(...p).sub(new T.Vector3(...at)).applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...turn)).invert()).toArray();
/** Marks what belongs to the hands, such as a stick or a bow: smallOf() leaves it out when nobody plays. */
export const inHand = o => { o.userData.held = true; return o; };
/** A music stand with an open part. */
export function stand(high = 1.02) { const dark = { tone: .12 }; return group(cyl(.008, .008, high, dark, 6), ...[0, 1, 2].map(i => bar([0, .12, 0], [Math.sin(i * 2.094) * .22, 0, Math.cos(i * 2.094) * .22], .006, dark, 5)), at(turn(group(box(.46, .3, .006, { tone: .97 }), at(box(.47, .02, .04, dark), 0, -.01, .015)), -.42, 0, 0), 0, high, .02)); }
