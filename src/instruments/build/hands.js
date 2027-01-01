// The hands of the MetroGnome: large, warm and worn, as a picture book draws the hands of somebody who works. Each has a thumb that one knows at once and four fingers of one thickness, side by side. A hand is one body: the quiet line between two fingers and beside the thumb is the fold of the skin there, so the arm goes into the hand without a line.
// grip(): his right one, closed around the staff, see staff.js. left(): the left one, which opens, points and closes while he leads. No three.js in here: both are lists of rings, each ring a list of points with the side to which the skin looks.
import { cross, mix, sum, unit } from './rings.js';
/** How far his fist is from his wrist: there the wood of his staff goes through it. */
export const GRIP = .028;
const SIDES = 8, SOFT = 2.8 /* a ring is no circle but a soft square, so the edge of a row of fingers is nearly straight */, WIDE = .0125, ROW = .0205 /* from one finger to the next */;
/** A ring around c. b, n: to the side and to the back of a finger, w and d: half of its width and of its depth there. t: where it goes, and tip: how round it ends here, from 0 to a right angle. */
const ring = (c, b, n, w, d, t = null, tip = 0, sides = SIDES) => Array.from({ length: sides }, (_, j) => { const a = -(j + .5) / sides * 2 * Math.PI /* as body() of rings.js wants it */, e = (Math.abs(Math.cos(a)) ** SOFT + Math.abs(Math.sin(a)) ** SOFT) ** (-1 / SOFT), x = e * Math.cos(a), y = e * Math.sin(a), q = Math.cos(tip), up = Math.sin(tip), out = unit(sum(b.map(v => v * Math.cos(a) / w), n, Math.sin(a) / d)); return [c.map((v, i) => v + q * (b[i] * x * w + n[i] * y * d) + (t ? t[i] * up * d : 0)), t ? sum(out.map(v => v * q), t, up) : out]; });
/** The two last rings of a round end, and how long half of a joint is. */
const TIP = [.75, Math.PI / 2], JOINT = .0062;
/** A finger from `from`, in the plane of u (along the hand) and v (to the palm). bends: how far each of its three joints is bent. long: its three bones. */
const finger = (from, u, v, bends, long, w = WIDE, d = WIDE) => {
  const b = cross(u, v), out = []; let c = from, a = 0; const to = k => sum(u.map(q => q * Math.cos(k)), v, Math.sin(k)), put = (tip = 0) => out.push(ring(c, b, sum(u.map(q => -q * Math.sin(a)), v, Math.cos(a)), w, d, to(a), tip)), go = (l, k = a) => { c = sum(c, to((a + k) / 2), l); a = k; };
  put(); bends.forEach((turn, i) => { for (let k = 0; k < 2; k++) { go(JOINT * (i ? 1 : .6), a + turn / 2); put(); } go(long[i] - 2 * JOINT); }); put(); for (const t of TIP) put(t); return out;
};
/** A thumb along three points, thick at its ball and round at its end. face: where its nail looks. */
const thumb = ([p, q, r], face, n = 5) => {
  const at = t => p.map((v, i) => (1 - t) ** 2 * v + 2 * t * (1 - t) * q[i] + t * t * r[i]), out = []; for (let i = 0; i <= n; i++) { const t = i / n, c = at(t), dir = unit(sum(at(t + .02), at(t - .02), -1)), b = unit(cross(dir, face)), k = cross(b, dir), w = [.0165, .0158, .0138, .0128, .0134, .0126][i]; out.push(ring(c, b, k, w, w * .88, dir, 0)); if (i === n) for (const tip of TIP) out.push(ring(c, b, k, w, w * .88, dir, tip)); } return out;
};
/** The body of the hand, from the wrist to the knuckles: [along, half width, half depth, to the palm]. */
const body = (rows, place) => rows.map(([y, w, d, z = 0, tip = 0]) => place(y, w, d, z, tip));

const LONG = [[.027, .019, .013], [.03, .0215, .0135], [.0285, .02, .0135], [.0235, .0165, .0125]], KNUCKLE = [.038, .0415, .0395, .034];
/** His left hand, palm to +z and fingers to +y, so its thumb is at -x. open: how far the fingers are open, and the same for the first finger and for the thumb. */
export const left = (open = 1, first = open, out = Math.max(open, -first)) => {
  const fingers = LONG.map((long, i) => { const c = 1 - (i ? open : Math.max(open, first)), x = (i - 1.5) * ROW, fan = (1.5 - i) * -.045 * (1 - c), u = [Math.sin(fan), Math.cos(fan), 0]; return finger([x, KNUCKLE[i] - .012, -.003], u, [0, 0, 1], [.12 + 1.35 * c, .2 + 1.5 * c, .14 + .85 * c], long); });
  const t = mix([-.03, .024, .03], [-.05, .012, .012], out), r = mix([-.004, .034, .047], [-.066, .044, .02], out);
  return [body([[-.022, .029, .028], [-.004, .034, .027, .002], [.014, .041, .025, .003], [.03, .0435, .021, .002], [.042, .041, .014, -.001], [.0445, .034, .008, -.001], [.045, .001, .001]], (y, w, d, z) => ring([0, y, z], [1, 0, 0], [0, 0, 1], w, d, [0, 1, 0], 0, 12)), ...fingers, thumb([[-.022, -.008, .008], t, r], [0, -.5, 1])];
};
/** His right hand around the staff. The wood goes along +y, GRIP away from his wrist at 0, and +z is away from his arm, so the thumb at +x points to the point of the staff. */
export const grip = () => {
  const around = (a, k, y) => [k * Math.sin(a), y, GRIP + k * Math.cos(a)], fingers = [-.0315, -.0105, .0105, .0315].map((y, i) => { const from = -2.7, to = [1.2, 1.35, 1.4, 1.3][i], n = 7, K = .026, out = []; for (let j = 0; j <= n; j++) { const a = from + (to - from) * j / n, c = around(a, K, y), dir = [Math.cos(a), 0, -Math.sin(a)], back = [Math.sin(a), 0, Math.cos(a)]; out.push(ring(c, [0, -1, 0], back, WIDE, .0125, dir, 0)); if (j === n) for (const t of TIP) out.push(ring(c, [0, -1, 0], back, WIDE, .0125, dir, t)); } return out; });
  return [body([[-.0475, .001, .001], [-.046, .02, .016], [-.04, .031, .026], [-.02, .037, .034], [.0, .037, .036], [.02, .037, .034], [.038, .032, .026], [.045, .022, .016], [.0465, .001, .001]], (y, w, d) => ring([-.002, y, .002], [1, 0, 0], [0, 0, 1], w, d, [0, 1, 0], 0, 12)), ...fingers, thumb([[.022, -.022, -.004], [.042, .014, .002], [.026, .064, .022]], [1, 0, 0])];
};
