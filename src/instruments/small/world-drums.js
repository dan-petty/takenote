// Small models of the drums, rattles and other struck instruments of the world, see docs/MODELS.md. Units are meters. The measures are those of data/instruments, and the shapes follow photographs of museums and players.
// A drum is built upright around y. lying() puts it on its side, with its top at the right hand of the player.
import { T, at, ball, bar, box, cyl, extrude, group, mesh, revolve, turn } from '../../core/kit.js';
import { M, shade } from '../../core/materials.js';
import { PI, V, around, band, blocks, disc, face, hoop, item, lacing, lathe, line, log, lying, one, open, polar, rod, sling, stick, tacks } from '../build/world-drums.js';
import { inHand } from '../build/player.js';
import { arc, pipe, skin, smooth, spot, widthOf } from '../build/shapes.js';

const LACE = shade(M.gut, -.12), ROPE = shade(M.gut, .06), CLAY = M.varnish, GOURD = { ...M.boxwood, tone: .58 }, HIDE = shade(M.skin, -.1), TAN = shade(M.gut, -.12), ORANGE = { ...M.varnish, tone: 1 }, LIZARD = { ...M.skin, tone: .42 };

/* Drums with a slit, and planks. No skin: the wood itself sounds. */

/** Two logs of 2 m hang from poles, and the player stands between them. The thick one is the deep one. */
function manguare(R, L) {
  const xs = [-1, -.99, -.955, -.9, -.8, -.68, 0, .68, .8, .9, .955, .99, 1], f = [.5, .66, .83, .95, 1, 1, 1, 1, 1, .95, .83, .66, .5], round = x => { const i = xs.indexOf(x); return f[i]; }, wood = shade(M.walnut, -.14), top = .9, m = M.pear;
  const slit = (z, r) => { const c = top - r, wall = (x, a) => [x, c + Math.cos(a) * r * round(x), z + Math.sin(a) * r * round(x)], hole = x => skin([-.05, .05].map(u => [-1.4, -.7, 0, .7, 1.4].map(v => { const a = v * .034 / r; return [x + u, c + Math.cos(a) * (r + .0015), z + Math.sin(a) * (r + .0015)]; })), M.hollow, { flip: true });
    return group(log(wall, xs, { slit: [-.68, .68], half: .017 / r, lips: [.035, .035], worn: M.walnut }, wood, 18), hole(-.7), hole(.7), one(ROPE, ...[-.84, .84].map(x => line([[x, 1.1, z], [x, top - r * .2, z - r - .012], ...arc([x, c, z], r + .012, PI * 1.15, PI * 1.85, 5, [0, 0, 1], [0, 1, 0]), [x, top - r * .2, z + r + .012], [x, 1.1, z]], .011, ROPE, 4, false)))); };
  return group(slit(-.51, .23), slit(.47, .185), one(m, ...[-.84, .84].flatMap(x => [bar([x, 1.1, -.86], [x, 1.1, .82], .035, m, 7), ...[-.8, .76].map(z => rod([x, 0, z], [x, 1.16, z], .04, m, { to: .036, sides: 7 }))])),
    ...[[R, [R[0] - .1, top + .034, -.47]], [L, [L[0] - .1, top + .034, .43]]].map(([h, t]) => stick(h, t, { r: .011, head: .034, felt: M.rubber })));
}
/** A log with sloping ends and a low back. A lug stands out at each end: a simple head and a tail. */
function garamut(R, L) {
  const lift = .035, h = .455, d = .317, xs = [-.64, -.6, -.52, -.26, 0, .26, .52, .6, .64], m = shade(M.walnut, -.04), q = (v, e) => Math.sign(v) * Math.abs(v) ** e, wall = (x, a) => { const u = .5 + .5 * q(Math.cos(a), .8), k = 1 - .12 * Math.max(0, Math.abs(x) - .52) / .12; return [x * (1 + .13 * (u - .5)), lift + h * (u - .055 * (1 - (x / .64) ** 2) * u ** 3), q(Math.sin(a), .72) * d / 2 * k * (1 - .28 * u ** 3)]; };
  return group(log(wall, xs, { slit: [-.52, .52], half: .15, lips: [.022, .022], worn: { ...M.varnish, tone: .55 } }, m, 20),
    one(m, pipe([[.63, lift + .33, 0], [.7, lift + .37, 0], [.76, lift + .4, 0], [.79, lift + .395, 0], [.83, lift + .385, 0]], t => [.06, .043, .046, .03, .021][Math.round(t * 4)], m, { sides: 8 }), ...[-1, 1].map(s => at(ball(.012, m, 6), .755, lift + .437, s * .026)), pipe([[-.63, lift + .34, 0], [-.7, lift + .37, 0], [-.77, lift + .39, 0], [-.82, lift + .43, 0]], t => .055 - .038 * t, m, { sides: 8 })), one(M.varnish, ...[-.36, .36].map(x => at(box(.07, .06, .26, M.varnish), x, 0, 0))),
    stick(R, [R[0] + .07, lift + .425, -.02], { r: .015, to: .017, back: .1, wood: M.pear }), stick(L, [L[0] - .05, lift + .5, -.03], { r: .015, to: .017, back: .1, wood: M.pear }));
}
/** A short log on two crossed pairs of legs. The lip near the player is the thick one, with the high tone. */
function lokole(R, L) {
  const c = .7, hy = .1205, hz = .105, xs = [-.339, -.33, -.225, 0, .225, .33, .339], wall = (x, a) => { const k = Math.abs(x) > .335 ? .94 : 1; return [x, c + Math.cos(a) * hy * k, Math.sin(a) * hz * k]; }, m = { ...M.varnish, tone: .32 }, leg = M.pear, ringed = x => skin([-.006, .006].map(u => Array.from({ length: 19 }, (_, j) => { const a = .28 + j / 18 * 2 * (PI - .28); return [x + u, c + Math.cos(a) * (hy + .0012), Math.sin(a) * (hz + .0012)]; })), M.boxwood, { flip: true });
  return group(log(wall, xs, { slit: [-.225, .225], half: .19, lips: [.045, .022], worn: shade(m, .12) }, m, 18), one(M.boxwood, ringed(-.285), ringed(-.262), ringed(.285), ringed(.262)), one(shade(m, .3), ...[-1, 1].flatMap(s => [[0, .46], [.6, .74]].map(([p, q]) => skin([p, q].map(k => Array.from({ length: 15 }, (_, j) => { const a = j / 7 * PI; return [s * .3405, c - .004 + Math.cos(a) * hy * k, Math.sin(a) * hz * k]; })), m, { flip: s < 0 })))), one(leg, ...[-.2, .2].flatMap(x => [-1, 1].map(s => rod([x + s * .014, .008, -s * .24], [x + s * .014, .74, s * .155], .017, leg))), bar([-.24, .4, .015], [.24, .4, .015], .012, leg)),
    ...[[R, [-.1, c + .14, -.05]], [L, [.1, c + .14, .06]]].map(([h, t]) => stick(h, t, { r: .008, head: .024, felt: M.rubber })));
}
/** One plank on two baskets that stand upside down, with dry corn leaves between them. The sticks fall with their ends, and those of the second player lie on the wood. */
function txalaparta(R, L) {
  const top = .8, x0 = .6, straw = M.cane, basket = { ...M.cane, tone: .6 }, side = [[.27, 0], [.265, .06], [.235, .32], [.2, .62], [.19, .66]], r = widthOf(side), post = (h, low) => stick([h[0], low + .275, h[2]], [h[0], low, h[2]], { r: .018, to: .023, back: .275, wood: M.boxwood, sides: 9 });
  const tuft = s => one(straw, ...around(26, (a, i) => { const q = .13 + .05 * (i * 7 % 5) / 4, w = .028, e = .05 * ((i * 3) % 4 - 2), end = polar(q + .11, a, .655 + e), mid = polar(q, a, .72); return at(skin([polar(.05, a, .7), mid, end].map(p => [-1, 1].map(k => [p[0] + Math.cos(a) * w * k * .5, p[1], p[2] - Math.sin(a) * w * k * .5])), straw), s * x0, 0, 0); }), at(cyl(.17, .13, .08, straw, 10), s * x0, .66, 0));
  return group(at(box(2, .06, .2, M.pear), 0, top - .06, 0), ...[-1, 1].map(s => at(lathe(side, basket, 20), s * x0, 0, 0)), one(shade(basket, -.28), ...[-1, 1].flatMap(s => [.02, .16, .3, .44, .58].map(y => at(hoop(r(y) + .002, .008, y, basket, { seg: 20, sides: 3 }), s * x0, 0, 0)))), tuft(-1), tuft(1),
    one(M.boxwood, ...[[.42, .1], [.58, -.12]].map(([x, a]) => at(turn(rod([0, 0, -.275], [0, 0, .275], .018, M.boxwood, { to: .023, sides: 9 }), 0, a, 0), x, top + .022, .02))), post(R, top), post(L, top + .12));
}

/* Gourds, clay and horn. */

/** Two gourds, one on the other, on a folded pad. */
function ipuHeke() {
  const y = .03, low = [[.07, 0], [.125, .014], [.163, .06], [.175, .125], [.168, .19], [.142, .25], [.1, .295], [.068, .318]], top = [[.062, .322], [.092, .345], [.116, .39], [.12, .43], [.108, .475], [.08, .52], [.057, .555], [.047, .58]], lift = side => side.map(([r, v]) => [r, v + y]);
  return group(at(box(.36, .015, .3, M.felt), 0, 0, 0), at(turn(box(.33, .015, .28, shade(M.felt, .22)), 0, .04, 0), 0, .015, 0), lathe(lift(low), GOURD, 26), revolve([...lift(top), [.043, .58 + y], [.05, .5 + y], [0, .49 + y], [0, .322 + y]], {}, shade(GOURD, .06), 24), at(disc(.05, M.hollow, 18), 0, .5 + y, 0),
    hoop(.068, .009, .32 + y, M.felt, { seg: 18 }), line(smooth([[.07, .325 + y, .01], [.1, .345 + y, .012], [.137, .335 + y, .01], [.142, .3 + y, 0], [.125, .285 + y, -.008], [.098, .305 + y, -.008], [.07, .318 + y, -.01]], 14), .005, M.felt, 5));
}
/** A clay pot with a round bottom, a sharp edge at the shoulder and a thick rim. */
const ghatam = () => { const side = [[.05, 0], [.11, .02], [.165, .065], [.203, .13], [.215, .2], [.208, .25], [.2, .262], [.17, .305], [.125, .345], [.094, .365], [.085, .385], [.086, .4], [.1, .41], [.104, .422], [.097, .434], [.08, .436], [.072, .42], [.072, .37]]; return group(revolve([[0, 0], ...side, [0, .36]], { crease: .8 }, CLAY, 32), at(disc(.0725, M.hollow, 20), 0, .376, 0), hoop(.2095, .0022, .254, shade(CLAY, -.18), { seg: 32, sides: 4 })); };
/** A jar with a second hole in its side. */
function udu() {
  const y = .014, r = .1555, side = [[.05, 0], [.1, .022], [.138, .07], [.1555, .14], [.15, .195], [.125, .243], [.086, .277], [.052, .294], [.036, .304], [.031, .325], [.032, .345], [.04, .354], [.04, .36], [.028, .363], [.021, .36]].map(([q, v]) => [q, v + y]), a = -.7, e = .36, c = .15, dir = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), V(dir)), on = (o, d) => { const g = group(o); g.quaternion.copy(q); return at(g, dir[0] * d, y + c + dir[1] * d, dir[2] * d); }, m = shade(CLAY, -.12);
  return group(lathe(side, m, 30), at(disc(.0215, M.hollow, 14), 0, .3602 + y, 0), on(hoop(.034, .0065, 0, shade(m, .1), { seg: 20 }), .1525), on(disc(.031, M.hollow, 20), .157), hoop(.085, .018, .018, M.cane, { seg: 26, sides: 6, bumps: 1 }));
}
/** Half a gourd floats upside down in a basin of water on a small table. */
function calabash(R) {
  const t = .44, w = t + .125, wood = M.varnish; return group(one(wood, at(box(.6, .03, .56, wood), 0, t - .03, 0), ...[-1, 1].flatMap(s => [-1, 1].map(u => rod([s * .27, 0, u * .25], [s * .25, t - .03, u * .23], .02, wood)))), revolve([[0, t], [.17, t], [.2, t + .012], [.262, t + .1], [.285, t + .143], [.306, t + .148], [.306, t + .153], [.28, t + .15], [.255, t + .1], [.2, t + .025], [0, t + .02]], {}, M.brass, 32), at(disc(.272, { ...M.paint, tone: .82 }, 32), 0, w, 0),
    lathe([[.1935, w - .01], [.1925, w + .012], [.182, w + .05], [.158, w + .088], [.122, w + .118], [.075, w + .139], [.028, w + .149]], { ...M.boxwood, tone: .66 }, 30), hoop(.1945, .004, w + .001, M.white, { seg: 30, sides: 3 }), rod([.31, t + .157, -.12], [.16, t + .157, -.29], .008, M.boxwood), stick(R, [-.05, w + .157, -.03], { r: .008, back: .07, wood: M.boxwood }));
}
/** A tub with water in it. A wrapped hoop holds the wet hide, and its edge hangs down like a skirt. */
function waterDrum(R) {
  const h = .105, r = .08, wave = i => Math.sin(i * 1.7) * .5 + Math.sin(i * .9 + 1) * .5, n = 40, edge = Array.from({ length: n }, (_, i) => i / n * 2 * PI); return group(lathe([[.066, 0], [.07, .004], [r, h - .004], [r, h]], { ...M.varnish, tone: .55 }, 26), at(disc(r + .001, TAN, 26), 0, h + .001, 0),
    skin([[r + .001, h + .001, 0], [r + .013, h - .02, 0], [r + .006, h - .038, .006], [r + .012, h - .058, .011]].map(([q, y, k]) => [...edge, 0].map((a, i) => polar(q + k * .55 * wave(i % n), a, y + k * wave(i % n + 2)))), shade(TAN, -.1)), hoop(r + .0085, .0075, h - .006, M.felt, { seg: 28, sides: 6, bumps: 1 }),
    inHand(line([[R[0] - .012, R[1] + .012, R[2] - .03], R, [R[0] * .25 + .01, h + .032, R[2] * .25 - .01], [.012, h + .021, 0], [.016, h + .008, .005]], .0055, M.maple, 7)));
}
/** A piece of cow horn between two lids. The handle goes through both, and a pin locks it. */
const hornRattle = () => { const y = .135, wood = M.boxwood; return group(lathe([[.014, 0], [.0165, .012], [.013, .026], [.0095, .036], [.0105, y], [.0105, .24], [.007, .2535]], wood, 12), lathe([[.033, y], [.0318, y + .02], [.0285, y + .06], [.0275, y + .095]], { ...M.bone, tone: .72 }, 20), skin([0, 1].map(t => Array.from({ length: 21 }, (_, i) => { const a = i / 20 * 2 * PI, v = t * (.03 + .013 * Math.sin(3 * a) + .012 * Math.sin(2 * a + 1) + .006 * Math.sin(7 * a)); return polar(.0334 - .06 * v, a, y + v); })), { ...M.bone, tone: .12 }, { flip: true }), one(M.pear, at(cyl(.0345, .034, .004, M.pear, 20), 0, y - .002, 0), at(cyl(.0286, .0282, .004, M.pear, 20), 0, y + .093, 0)), bar([-.016, .2445, 0], [.016, .2445, 0], .0022, M.pear, 5), line(smooth([[0, .01, .013], [.018, -.0, .02], [.03, .014, .024], [.018, .024, .02], [0, .018, .015]], 12), .0018, M.leather, 4)); };

/* Drums with one skin. */

/** An hourglass from one piece, with a handle like the ear of a cup, a small lizard skin with drops of wax, and an open end. */
function kundu() {
  const m = shade(M.walnut, -.08), side = [[.0925, 0], [.084, .05], [.063, .13], [.044, .22], [.0375, .3], [.041, .37], [.052, .46], [.063, .54], [.066, .59]], ring = (y, h, c) => { const r = widthOf(side); return mesh(new T.CylinderGeometry(r(y + h) + .0012, r(y) + .0012, h, 24, 1, true).translate(0, y + h / 2, 0), c); };
  return at(turn(turn(group(open(side, m, .007, .08), one(m, line(smooth([[.045, .215, 0], [.072, .225, 0], [.092, .26, 0], [.094, .3, 0], [.088, .34, 0], [.068, .37, 0], [.04, .375, 0]], 14), .009, m, 7)), ring(.03, .012, M.white), ring(.045, .01, M.felt), ring(.495, .01, M.white), ring(.508, .01, M.felt), ring(.55, .041, LIZARD), hoop(.067, .0045, .55, M.cane, { sides: 5 }), at(disc(.0672, LIZARD), 0, .5912, 0), one(M.black, ...[[0, 0], [.018, .006], [-.012, .016], [-.008, -.017]].map(([x, z]) => at(ball(.0065, M.black, 6), x, .592, z)))), 0, -.45, 0), 0, 0, PI / 2), .295, .0925, 0);
}
/** A hoop with a handle, like the mirror of a hand. The stick strikes the lower edge of the hoop, not the skin. */
function qilaat(R, L, own) {
  const y = .4, m = M.pear, n = 40, wall = (k, z) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 2 * PI; return [Math.sin(a) * (.262 + .014 * Math.cos(a) - k), y - Math.cos(a) * (.285 - k), z]; }), ring = (a, b) => skin([a, b], m, { flip: true }), s = own([-.09, .965, .365]), tip = own([.18, 1.072, .325]);
  return group(one(m, ring(wall(.009, -.015), wall(0, -.015)), ring(wall(0, -.015), wall(0, -.003)), ring(wall(0, .004), wall(0, .015)), ring(wall(0, .015), wall(.009, .015)), ring(wall(.009, .015), wall(.009, -.015))), skin([wall(.0005, -.003), wall(.0005, .004)], M.leather, { flip: true }), line(wall(-.0005, 0), .0022, M.gut, 4, false), skin([wall(.002, .0155), Array.from({ length: n + 1 }, () => [0, y, .0155])], shade(M.skin, .04), { flip: true }), skin([wall(-.0015, .008), wall(.005, .0165)], HIDE, { flip: true }),
    one(M.bone, rod([0, 0, 0], [0, .115, 0], .014, M.bone, { to: .011, sides: 8 }), at(box(.03, .02, .034, M.bone), 0, .1, 0)), inHand(aim(box(.022, .3, .009, M.bone), s, tip)));
}
/** A piece that stood on y goes from a through b. */
const aim = (o, a, b) => { const g = group(o); g.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), V(b).sub(V(a)).normalize()); return at(g, ...a); };
/** The skin is on the side of the listeners. In the open back hang chains of rings, all the way around. */
function daf() {
  const r = .2675, b = .06, link = (a, j) => { const q = r - .025, z = .042 - j * .0135, c = V([Math.sin(a) * (q - j * .0045), Math.cos(a) * (q - j * .0045), z]), u = V([Math.cos(a), -Math.sin(a), 0]), v = j % 2 ? V([Math.sin(a) * .5, Math.cos(a) * .5, .86]) : V([0, 0, 1]), hex = k => Array.from({ length: 7 }, (_, h) => c.clone().addScaledVector(u, Math.cos(h / 3 * PI) * k).addScaledVector(v, Math.sin(h / 3 * PI) * k).toArray()); return skin([hex(.0125), hex(.0085)], M.steel); };
  return at(group(turn(group(band(r, r - .012, b, 0, M.pear, 40), at(disc(r - .0005, M.skin, 40), 0, b + .0012, 0), at(disc(r - .013, shade(M.skin, -.05), 40, true), 0, b - .002, 0), tacks(36, .0055, r + .0015, b - .009, M.brass)), -PI / 2, 0, 0), at(one(M.steel, ...around(42, a => group(link(a, 0), link(a, 1), link(a, 2)))), 0, 0, -b + .003)), 0, r + .003, b / 2);
}
/** The brass goblet of the museum in New York, with its measures: a wide cup, a neck and a foot. */
const darbuka = () => { const side = [[.0745, 0], [.0825, .012], [.079, .032], [.06, .062], [.047, .1], [.0425, .148], [.045, .185], [.058, .222], [.083, .262], [.106, .298], [.1185, .33], [.12, .352], [.1155, .36], [.12, .368], [.12, .379], [.118, .382]], r = widthOf(side), ring = (y, h) => mesh(new T.CylinderGeometry(r(y + h) + .001, r(y) + .001, h, 28, 1, true).translate(0, y + h / 2, 0), shade(M.brass, -.2)); return group(open(side, M.brass, .006, .05, 28), at(disc(.1185, M.skin, 28), 0, .3829, 0), one(shade(M.brass, -.2), ring(.04, .008), ring(.185, .02), ring(.3, .008), ring(.335, .008))); };
/** It lies on its side, so that one sees the thin stick in the open drum: the hand rubs it with a wet cloth. */
function cuica(R, L, own) {
  const h = .24, r = .125, m = M.nickel; return group(at(turn(turn(group(revolve([[.118, 0], [r, h - .02], [r - .003, h - .02], [.115, 0]], {}, M.silver, 30), hoop(.1185, .003, .002, m, { seg: 26, sides: 4 }), at(disc(r + .001, M.skin, 28), 0, h + .001, 0), at(disc(r - .004, HIDE, 28, true), 0, h - .022, 0), band(r + .009, r - .001, .016, h - .014, m, 28), band(r + .007, r - .001, .01, h - .035, m, 28), one(m, ...around(8, a => group(bar(polar(r + .0125, a, h + .002), polar(r + .008, a, .05), .0028, m, 5), at(turn(box(.015, .026, .015, m), 0, a, 0), ...polar(r + .003, a, .05)), at(ball(.005, m, 6), ...polar(r + .0125, a, h + .002))), PI / 8)),
    one(M.boxwood, bar([0, h, 0], [0, .015, 0], .003, M.boxwood, 6), at(cyl(.011, .008, .005, M.boxwood, 10), 0, h + .001, 0)), one(m, ...[-1, 1].map(s => at(mesh(new T.TorusGeometry(.012, .0025, 4, 8), m), s * .05, h - .025, .135)))), -PI / 2, 0, 0), 0, .5, 0), .05, .1345, .09), sling(own, [[.17, 1.23, .31], [.14, 1.33, .15], [.1, 1.416, .03], [.1, 1.38, -.08], [.15, 1.22, -.125], [.215, 1.14, .02], [.2, 1.17, .27]], .025, M.black, 18));
}
/** Tall and slim, with a foot that opens again. The skin hangs over the edge, cords hold it, and seven pegs lean out. */
function sabar(R, L, own) {
  const side = [[.112, 0], [.105, .06], [.09, .16], [.083, .25], [.089, .34], [.112, .46], [.132, .56], [.139, .64], [.136, .72], [.126, .785]], on = widthOf(side), m = { ...M.varnish, tone: .4 }, n = 7, peg = .625, foot = a => polar(on(peg) + .034, a, peg + .012);
  return group(open(side, m, .014, .16), lathe([[.1405, .672], [.1385, .73], [.129, .786], [.12, .79]], M.skin, 26), hoop(.142, .006, .672, LACE, { bumps: 1, sides: 4 }), hoop(.1405, .0045, .655, LACE, { seg: 18, sides: 4 }), one(M.pear, ...around(n, a => rod(polar(on(peg) - .01, a, peg - .008), polar(.18, a, peg + .03), .012, M.pear, { to: .015, sides: 7 }))), one(LACE, ...around(n, a => group(...[-1, 1].map(s => line([foot(a), polar(.143, a + s * PI / n * .55, .69), polar(.137, a + s * PI / n, .752)], .0035, LACE, 3, false))))), one(LACE, ...[.24, .262].map(y => hoop(on(y) + .003, .004, y, LACE, { seg: 16, sides: 3 }))),
    sling(own, [[.13, 1.0, .3], [.12, 1.2, .16], [.1, 1.391, .07], [.1, 1.416, -.01], [.12, 1.336, -.1], [.17, 1.15, -.12], [.215, .98, -.02], [.2, .93, .2]], .045, M.paint), stick(R, [-.02, .803, -.01], { r: .0055, to: .004, wood: M.boxwood, back: .06 }));
}
/** Each is one log: a round belly, a narrow foot, a collar with pegs under its edge. Both lean toward the player on a rail. A stick is a seven, and its short part lies flat on the skin. */
function atumpan(R, L) {
  const tilt = .3, m = { ...M.walnut, tone: .26 }, u = [0, Math.cos(tilt), -Math.sin(tilt)], goblet = (s, x) => {
    const side = [[.082, 0], [.076, .02], [.076, .15], [.1, .165], [.17, .192], [.217, .235], [.238, .31], [.24, .575], [.232, .59], [.212, .592], [.19, .79]].map(([r, y]) => [r * s, y * s]), n = 7, root = a => polar(.236 * s, a, .655 * s), g = group(open(side, m, .012, .1, 20), lathe([[.194, .772], [.193, .806], [.186, .813]].map(([r, y]) => [r * s, y * s]), M.skin, 22), hoop(.2405 * s, .006, .455 * s, shade(m, -.12), { seg: 22, sides: 3 }), one(M.pear, ...around(n, a => rod(polar(.2 * s, a, .615 * s), polar(.262 * s, a, .69 * s), .014, M.pear, { to: .018, sides: 5 }), PI / n)), one(LACE, ...around(n, a => group(...[-1, 1].map(k => line([root(a), polar(.198 * s, a + k * PI / n * .62, .785 * s)], .003, LACE, 3, false))), PI / n)));
    return at(turn(g, -tilt, 0, 0), x, .085 * s * Math.sin(tilt), .21);
  }, spot = (s, x, h) => [x, u[1] * h * s + .085 * s * Math.sin(tilt), .21 + u[2] * h * s], hook = (h, x, s) => { const [tip, corner] = [-.045, .035].map(q => V(spot(s, x, .825)).add(V([0, u[1] * .009 - u[2] * q, u[2] * .009 + u[1] * q]))), c = V(h), back = c.clone().add(c.clone().sub(corner).setLength(.06)); return inHand(line([back.toArray(), corner.toArray(), tip.toArray()], .0085, M.boxwood, 7)); }, wood = M.varnish, z = -.155, top = .47;
  return group(goblet(1, -.27), goblet(.844, .25), one(wood, bar([-.56, top, z], [.52, top, z], .021, wood, 7), ...[-.55, .51].map(x => group(bar([x, 0, z - .02], [x, top + .06, z], .024, wood, 7), at(box(.05, .035, .46, wood), x, 0, .01))), bar([-.55, .1, z], [.51, .1, z], .015, wood, 6)), hook(R, -.27, 1), hook(L, .25, .844));
}
/** One tree trunk: a wide cylinder on a small foot. The hide keeps its hair, and a ring of wooden pegs holds it. */
function ingoma(R, L) {
  const m = { ...M.varnish, tone: .44 }, hair = { ...M.leather, tone: .3 }, h = .85; return group(lathe([[.1, 0], [.1, .015], [.108, .09], [.12, .125], [.19, .16], [.262, .205], [.308, .27], [.328, .36], [.336, .5], [.336, .76]], m, 30), lathe([[.348, .715], [.35, .8], [.343, h - .01], [.33, h - .004]], hair, 30), at(disc(.33, hair, 28), 0, h - .003, 0), at(disc(.2, M.skin, 22), 0, h, 0), one(M.pear, ...around(16, a => rod(polar(.33, a, .772), polar(.425, a, .762), .015, M.pear, { to: .013, sides: 7 }))),
    stick(R, [-.05, h + .014, -.05], { r: .0125, wood: M.boxwood, back: .06 }), stick(L, [L[0] - .1, L[1] + .3, L[2] - .16], { r: .0125, wood: M.boxwood, back: .06 }));
}

/* Drums with two heads. */

/** Thick hoops press two skins with hair on a hollow trunk. Leather loops pull the cords together, so the side shows a row of Y. */
function bombo(R, L, own) {
  const h = .46, r = .182, wood = M.boxwood, tight = 1.09, y1 = h - .025; return group(at(cyl(r, r, h - .03, wood, 28), 0, .015, 0), one(M.varnish, band(r + .021, r + .002, .052, 0, M.varnish, 30), band(r + .021, r + .002, .052, h - .052, M.varnish, 30)), one(M.hair, at(disc(r + .004, M.hair, 28), 0, h - .008, 0), at(cyl(r + .006, r + .006, .022, M.hair, 28), 0, h - .072, 0), at(cyl(r + .006, r + .006, .022, M.hair, 28), 0, .05, 0)),
    one({ ...M.leather, tone: .7 }, ...[[.07, 1.1, .06, .035], [.12, 3.6, .045, .05], [.13, 5.2, .03, .03]].map(([q, a, w, d]) => { const o = disc(1, M.leather, 9); o.scale.set(w, 1, d); return at(turn(o, 0, a, 0), ...polar(q, a, h - .0072)); })), lacing({ n: 7, y0: .03, y1, on: () => r + .0235, slide: .16, cord: .0042, steps: 1 }, ROPE), blocks(7, [.026, .034, .013], r + .0245, .16, M.leather),
    sling(own, [[.1, 1.0, .19], [.1, 1.22, .155], [.095, 1.397, .07], [.095, 1.424, -.01], [.12, 1.314, -.12], [.18, 1.05, -.12], [.27, .8, .06], [.27, .66, .17]], .045, M.leather), stick(R, [-.015, h + .024, -.02], { r: .009, head: .029, felt: M.hair }), stick(L, [r + .008, h + .012, .02], { r: .009, wood: M.maple }));
}
/** The largest of the three, for concerts: a wide head at the right hand, a small one at the left, and the waist near the small one. */
function bata() {
  const h = .8, side = [[.098, 0], [.09, .06], [.079, .14], [.075, .2], [.083, .29], [.104, .42], [.127, .56], [.147, .69], [.157, .78], [.158, .8]], on = widthOf(side), m = M.varnish, lift = y => on(y) + .004, wind = Array.from({ length: 67 }, (_, i) => polar(on(.075 + i * .0019) + .0055, i / 12 * 2 * PI, .075 + i * .0019));
  return lying(group(lathe(side, m, 26), ...[[.158, .784, 1], [.098, .016, -1]].flatMap(([r, y, s]) => [band(r + .007, r - .006, .02, y - .01, HIDE, 26), at(disc(r, M.skin, 26, s < 0), 0, s > 0 ? h + .0005 : -.0005, 0), hoop(r + .007, .0055, y - s * .012, ROPE, { bumps: 1, sides: 4 })]), lacing({ n: 10, y0: .14, y1: .77, on: lift, w: .008, at: side.map(p => p[1]) }, ROPE), lacing({ n: 10, y0: .02, y1: .14, on: lift, w: .008, at: [.06] }, ROPE), line(wind, .0048, ROPE, 3)), h, .17);
}
/** The small drum has eight pegs under its straps, the big one is a bowl of metal. Each has a black patch, and that of the big one is not in the middle. */
function tabla() {
  const kit = (side, m, r, { n, pegs, patch, off, foot }, x) => {
    const h = side.at(-1)[1], body = widthOf(side), on = y => Math.max(body(y) + .003, pegs ? body(.1) + .0225 - Math.abs(y - .1) * .9 : 0), y = .036; return at(group(at(group(lathe(side, m, 18), hoop(r + .003, .0065, h - .004, LACE, { seg: 24, sides: 4, bumps: 1 }), face(r, h + .0035, { rim: HIDE, patch, off }), hoop(foot, .006, .012, LACE, { seg: 14, sides: 3 }), lacing({ n, y0: .012, y1: h - .008, on, w: .0065, at: pegs ? [.055, .084, .116] : [.05, .085, .145, .19] }, LACE),
      pegs && one(M.boxwood, ...around(8, a => { const [px, , pz] = polar(body(.1) + .0075, a), t = polar(.024, a + PI / 2); return bar([px - t[0], .1, pz - t[2]], [px + t[0], .1, pz + t[2]], .0115, M.boxwood, 6); }))), 0, y, 0), lathe([[foot + .03, 0], [foot + .043, .012], [foot + .043, .026], [foot + .028, .04], [foot, .042]], M.paint, 18)), x, 0, 0); };
  return group(kit([[.066, 0], [.083, .035], [.0945, .085], [.095, .11], [.0905, .16], [.0825, .21], [.074, .25]], M.rosewood, .0745, { n: 12, pegs: true, patch: .035, off: [0, 0], foot: .072 }, -.135), kit([[.056, 0], [.09, .03], [.117, .085], [.129, .145], [.127, .19], [.116, .232], [.11, .25]], M.nickel, .111, { n: 15, patch: .04, off: [.014, .027], foot: .064 }, .135),
    group(rod([-.09, .009, .175], [.03, .009, .19], .0045, M.steel, { sides: 5 }), rod([-.094, .009, .148], [-.086, .009, .2], .009, M.steel, { sides: 6 })));
}
/** Straps cover the barrel like a corset. The small head at the right has a black patch, the large one at the left a lump of wheat paste. */
function mridangam() {
  const h = .61, side = [[.094, 0], [.112, .09], [.1265, .2], [.1275, .26], [.119, .36], [.1, .49], [.08, .61]], on = widthOf(side), rim = { ...M.leather, tone: .3 }; return lying(group(lathe(side, shade(M.varnish, .04), 26), hoop(.092, .0135, .004, rim, { seg: 28, bumps: 1 }), hoop(.08, .012, h - .004, rim, { seg: 28, bumps: 1 }), face(.082, h + .006, { rim: { ...M.boxwood, tone: .6 }, inner: .62, patch: .037 }), face(.094, -.006, { rim: HIDE, inner: .72, patch: .042, paste: M.lightGrey, down: true }), lacing({ n: 18, y0: .006, y1: h - .006, on: y => on(y) + .0045, w: .0085, at: side.map(p => p[1]) }, LACE), hoop(.1105, .0035, .07, LACE, { sides: 3 }), hoop(.099, .0035, .5, LACE, { sides: 3 })), h, .134);
}
/** Eighteen inches long, with a black patch on each head and small rings on the cords. A band goes around the back of the player. */
function madal(R, L, own) {
  const h = .457, side = [[.084, 0], [.096, .08], [.101, .17], [.099, .24], [.087, .35], [.066, .457]], on = widthOf(side), m = { ...M.walnut, tone: .22 }; return lying(group(lathe(side, m, 26), hoop(.082, .009, .003, LACE, { seg: 28, sides: 4, bumps: 1 }), hoop(.0645, .008, h - .003, LACE, { seg: 28, sides: 4, bumps: 1 }), face(.0655, h + .004, { patch: .034 }), face(.083, -.004, { patch: .047, down: true }), lacing({ n: 11, y0: .004, y1: h - .004, on: y => on(y) + .0035, slide: .13, w: .0055, at: side.map(p => p[1]) }, LACE),
    one(M.brass, ...around(11, a => at(turn(mesh(new T.TorusGeometry(.0095, .0022, 4, 8), M.brass), 0, a, 0), ...polar(on(.13) + .0055, a, .13))))), h, .105);
}
const madalBand = own => sling(own, [[-.215, .97, .24], [-.225, 1.0, .1], [-.16, 1.03, -.07], [0, 1.04, -.145], [.16, 1.03, -.07], [.225, 1.0, .1], [.215, .97, .24]], .03, M.felt);
/** A straight cylinder between two wide wooden rings that carry the skins, like a reel for rope. */
function chenda(R, L, own) {
  const h = .5, r = .108, ring = { ...M.walnut, tone: .16 }, out = .131; return group(at(cyl(r, r, h - .08, M.varnish, 24), 0, .04, 0), one(ring, band(out, r - .002, .055, 0, ring, 28), band(out, r - .002, .055, h - .055, ring, 28)), at(disc(r + .008, M.skin, 26), 0, h + .001, 0), at(disc(r + .008, M.skin, 20, true), 0, -.001, 0), lacing({ n: 12, y0: .004, y1: h - .004, on: () => out + .0045, slide: .15, cord: .0045, steps: 1 }, ROPE), blocks(12, [.026, .02, .016], out + .005, .15, ROPE, 0), one(ROPE, ...around(12, a => bar(polar(out - .016, a, h + .003), polar(out + .005, a, h - .004), .0045, ROPE, 4), PI / 12)),
    sling(own, [[.12, .945, .195], [.11, 1.05, .175], [.1, 1.22, .155], [.098, 1.393, .07], [.098, 1.42, -.01], [.12, 1.318, -.115], [.18, 1.12, -.11], [.235, 1.01, .02], [.262, .96, .16], [.268, .94, .3]], .055, M.white), ...[[R, [-.05, h + .006, -.02]], [L, [.04, h + .006, .02]]].map(([a, b]) => { const c = V(a).lerp(V(b), .5).add(V([0, .014, 0])), back = V(a).add(V(a).sub(V(b)).setLength(.03)); return inHand(pipe(smooth([back.toArray(), a, c.toArray(), b], 8), t => .0055 + .0035 * t, M.boxwood, { sides: 6 })); }));
}
/** Cords run from head to head around a narrow waist, and the arm presses them. Bells hang from the rim in front. */
function talking(R, L, own) {
  const h = .476, r = .1425, out = .137, waist = t => out - .046 * Math.sin(t * PI) ** 1.3, on = y => waist(Math.min(1, Math.max(0, (y - .03) / (h - .06)))), rim = M.leather, c = r + .0035, tip = V([-h / 2 - .004, c + .02, -.02]), bend = tip.clone().add(V([-.085, .006, 0])), hand = V(R), to = (a, b, t) => a.clone().lerp(b, t).toArray(); // the stick is a long handle, a corner and a short neck with a flat button
  return group(lying(group(lathe([[.115, .012], [.11, .06], [.07, .14], [.042, .2], [.042, .276], [.07, .336], [.11, .416], [.115, .464]], M.varnish, 16), ...[1, -1].flatMap(s => [at(disc(r - .004, M.skin, 28, s < 0), 0, s > 0 ? h : 0, 0), hoop(r - .005, .0075, s > 0 ? h - .006 : .006, rim, { seg: 26, sides: 5 })]), lacing({ n: 34, y0: .01, y1: h - .01, on, cord: .0024, steps: 5, straight: true }, LACE), hoop(on(h / 2) + .001, .005, h / 2, rim, { seg: 22, sides: 4 }),
    one(M.brass, ...around(9, a => rod(polar(r - .002, a, h - .012), polar(r, a, h - .04), .004, M.brass, { to: .0115, sides: 6 }), .2))), h, c), inHand(line([to(hand, bend, -.16), to(hand, bend, .5), to(hand, bend, .88), to(bend, tip, .12), to(bend, tip, .5), tip.toArray()], .0075, M.walnut, 7)), inHand(at(turn(cyl(.02, .017, .008, M.walnut, 12), 0, 0, PI / 2), tip.x + .004, tip.y, tip.z)),
    sling(own, [[.3, 1.135, .2], [.2, 1.295, .13], [.105, 1.411, .04], [.11, 1.4, -.05], [.2, 1.255, -.13], [.3, 1.135, -.17]], .055, M.felt, 18));
}
/** Two skins on iron rings, much wider than the lacquered body, and orange cords. The hand squeezes the cords. */
function kotsuzumi() {
  const h = .254, r = .1015, m = M.lacquer, side = [[.05, .008], [.0495, .035], [.043, .062], [.03, .084], [.021, .1], [.0185, .127], [.021, .154], [.03, .17], [.043, .192], [.0495, .219], [.05, .246]], on = y => .097 - .02 * Math.sin(y / h * PI); return group(lathe(side, m, 22), one(M.gold, ...[.05, .204].map(y => hoop(.0475, .0022, y, M.gold, { seg: 18, sides: 3 }))), one(m, band(r, r - .02, .008, 0, m, 26), band(r, r - .02, .008, h - .008, m, 26)), ...[1, -1].map(s => at(group(at(disc(r - .012, M.skin, 28, s < 0), 0, 0, 0), at(disc(.042, HIDE, 20, s < 0), 0, s * .0006, 0)), 0, s > 0 ? h + .0006 : -.0006, 0)),
    lacing({ n: 6, y0: .004, y1: h - .004, on, cord: .0045, steps: 4, sides: 5 }, ORANGE), one(ORANGE, ...around(6, a => at(ball(.0075, ORANGE, 6), ...polar(on(0) - .003, a, h + .001)), PI / 6), ...around(6, a => at(ball(.0075, ORANGE, 6), ...polar(on(0) - .003, a, .0075)))), hoop(.084, .0065, h / 2, ORANGE, { seg: 24, sides: 5 }), line(smooth([polar(.084, .3, h / 2), polar(.112, .35, h / 2 - .02), polar(.116, .3, h / 2 - .07), polar(.108, .12, h / 2 - .085), polar(.112, -.02, h / 2 - .06), polar(.108, .06, h / 2 - .015), polar(.084, .1, h / 2)], 14), .0045, ORANGE, 5));
}
/** A barrel from one trunk. The skin is nailed with two rows of black tacks, and the drum leans toward the player on two rails. */
function nagado(R, L) {
  const h = .58, tilt = .32, m = { ...M.varnish, tone: .42 }, side = [[.243, 0], [.262, .07], [.284, .16], [.297, .25], [.3, .29], [.297, .33], [.284, .42], [.262, .51], [.243, .58]], on = widthOf(side), low = [0, .3, .1], put = o => at(turn(o, -tilt, 0, 0), ...low), P = (v, q) => [low[1] + v * Math.cos(tilt) + q * Math.sin(tilt), low[2] - v * Math.sin(tilt) + q * Math.cos(tilt)], wood = M.pear, near = P(.13, -.3), front = P(.06, .283), hide = (a, b) => [0, 1, 2, 3].map(i => { const y = a + (b - a) * i / 3; return [on(y) + .004, y]; });
  const skins = s => { const [e, i] = s > 0 ? [h, h - .085] : [0, .085]; return group(lathe(s > 0 ? [...hide(i, e - .004), [.238, e + .004]] : [[.238, -.004], ...hide(.004, i)], M.skin, 28), one(M.black, ...[.02, .052].map((d, k) => tacks(s > 0 ? 44 : 28, .0125, on(e - s * d) + .0075, e - s * d, M.black, k * PI / 44)))); }, X = s => one(wood, bar([s * .33, .018, .34], [s * .33, near[0] + .05, near[1] - .02], .023, wood, 6), bar([s * .33, .018, -.33], [s * .33, front[0] + .05, front[1] + .02], .023, wood, 6));
  return group(put(group(lathe(side, m, 26), skins(1), skins(-1), one(M.iron, ...[-1, 1].map(s => group(at(turn(cyl(.036, .036, .006, M.iron, 12), 0, 0, PI / 2), s * .3 + .003, h / 2, 0), at(turn(mesh(new T.TorusGeometry(.036, .005, 5, 14), M.iron), 0, PI / 2, 0), s * .311, h / 2 - .036, 0)))))), X(-1), X(1), one(wood, bar([-.37, ...near], [.37, ...near], .02, wood, 7), bar([-.37, ...front], [.37, ...front], .02, wood, 7)),
    stick(R, [-.02, low[1] + h * Math.cos(tilt) + .035, low[2] - h * Math.sin(tilt) - .02], { r: .0125, wood: M.boxwood, back: .06 }), stick(L, [L[0] - .1, L[1] + .32, L[2] - .14], { r: .0125, wood: M.boxwood, back: .06 }));
}
/** Two wide skins on iron rings, a red brown hourglass between them, white cords and dark sliders. */
function janggu(R, L) {
  const h = .585, m = { ...M.rosewood, tone: .4 }, side = [[.1455, .004], [.144, .07], [.13, .14], [.095, .2], [.052, .24], [.041, .285], [.05, .33], [.09, .375], [.122, .44], [.135, .51], [.137, .581]], on = y => .226 - .004 * y / h - .012 * Math.sin(y / h * PI), head = (r, y, c, s) => group(at(disc(r - .004, c, 32, s < 0), 0, y + s * .006, 0), hoop(r - .004, .0065, y, shade(HIDE, -.15), { seg: 32, sides: 6 }));
  return group(lying(group(lathe(side, m, 26), head(.2325, 0, shade(M.gut, -.05), -1), head(.225, h, M.skin, 1), lacing({ n: 8, y0: .004, y1: h - .004, on, slide: .13, cord: .0036, steps: 2, sides: 4 }, M.white), blocks(8, [.034, .062, .01], on(.13) + .001, .14, { ...M.leather, tone: .25 })), h, .2325), inHand(aim(box(.011, .434, .0035, M.cane), [R[0] - .004, R[1] + .061, R[2] - .016], [-h / 2 - .0095, .12, .03])),
    ...(b => [inHand(line([[L[0] - .012, L[1] - .045, L[2] + .01], L, ...b.slice(0, 1), b[1]], .006, M.boxwood, 6)), inHand(at(ball(.024, M.boxwood, 10), ...b[1]))])([[h / 2 + .07, .3, .05], [h / 2 + .032, .25, .03]]));
}
/** A long barrel on a low stand, fattest near the large skin. Leather rings pull the laces together to a row of Y. */
function kendang() {
  const h = .72, side = [[.1485, 0], [.165, .12], [.181, .27], [.189, .42], [.19, .5], [.185, .61], [.174, .72]], on = widthOf(side), m = { ...M.varnish, tone: .46 }, wood = { ...M.varnish, tone: .32 }, c = .345, curl = (x, s) => pipe(smooth([[x, .03, -s * .165], [x, .02, -s * .13], [x, .06, -s * .07], [x, .115, .0], [x, .155, s * .07], [x, .205, s * .13], [x, .25, s * .168], [x, .275, s * .2], [x, .262, s * .216], [x, .247, s * .203]], 12), t => .02 - .007 * t, wood, { sides: 6 });
  return group(lying(group(lathe(side, m, 28), hoop(.1475, .0095, .003, HIDE, { seg: 26 }), hoop(.173, .0105, h - .003, HIDE, { seg: 26 }), face(.171, h + .003, { patch: .06, paste: HIDE }), face(.146, -.003, { patch: .045, paste: HIDE, down: true }), lacing({ n: 9, y0: .012, y1: h - .012, on: y => on(y) + .006, slide: .56, cord: .0042, at: [.165, .3, .43] }, ROPE), blocks(9, [.02, .016, .014], on(.56) + .006, .56, LACE)), h, c), one(wood, ...[-.2, .2].flatMap(x => [curl(x - .014, 1), curl(x + .014, -1)]), bar([-.23, .11, 0], [.23, .11, 0], .02, wood, 8)), one(M.gold, ...[-.2, .2].flatMap(x => [-1, 1].map(s => at(ball(.012, M.gold, 6), x + s * .034, .11, 0)))));
}

/* Metal, and the raft of stalks. */

/** A flat box of thin stalks in a frame of wood. Hard seeds run inside it. */
function kayamb() {
  const w = .5, d = .4, t = .03, e = .026, n = 40, step = (w - 2 * e) / n, wood = M.pear, stalks = s => Array.from({ length: n }, (_, i) => { const x = -w / 2 + e + (i + .5) * step; return skin([-1, 1].map(z => [0, 1, 2, 3].map(j => { const a = (j / 3 - .5) * PI; return [x + Math.sin(a) * step / 2, t / 2 + s * (.007 + Math.cos(a) * .0045), z * (d / 2 - e)]; })), M.cane, { flip: s < 0 }); });
  return at(turn(group(one(wood, ...[-1, 1].flatMap(s => [at(box(w, t, e, wood), 0, 0, s * (d - e) / 2), at(box(e, t, d - 2 * e, wood), s * (w - e) / 2, 0, 0)])), one(M.cane, ...stalks(1), ...stalks(-1)), one(M.leather, ...[-.085, .085].flatMap(z => [at(box(w - 2 * e, .0015, .016, M.leather), 0, t / 2 + .0117, z), at(box(w - 2 * e, .0015, .016, M.leather), 0, t / 2 - .0132, z)])), one(M.iron, ...[-1, 1].flatMap(s => [-1, -.33, .33, 1].flatMap(k => [at(cyl(.003, .003, .0012, M.iron, 6), s * (w - e) / 2, t, k * (d - e) / 2), at(cyl(.003, .003, .0012, M.iron, 6), k * (w - e) / 2 * .97, t, s * (d - e) / 2)])))), PI / 2 - .22, 0, 0), 0, .195, 0);
}
/** The great gong in its gate, with two snakes on the beam. Only the knob is bright. */
function gong(R) {
  const r = .4625, y = .79, w = .54, top = 1.351, wood = { ...M.varnish, tone: .3 }, dark = { ...M.walnut, tone: .16 }, back = -.165, snake = s => pipe(smooth([[s * .02, top + .035, 0], [s * .14, top + .075, 0], [s * .27, top + .04, 0], [s * .4, top + .075, 0], [s * .52, top + .05, 0], [s * .61, top + .075, 0], [s * .635, top + .15, 0], [s * .6, top + .21, 0], [s * .62, top + .245, 0], [s * .662, top + .235, 0]], 18), t => (t < .8 ? .014 + .02 * t : t < .92 ? .034 : .02), M.gold, { sides: 6 });
  const post = [[.05, 0], [.05, .05], [.03, .075], [.026, .3], [.038, .36], [.026, .42], [.026, .95], [.038, 1.01], [.026, 1.07], [.026, top - .08]];
  return group(at(turn(group(revolve([[0, .03], [.09, .029], [.27, .02], [.43, .004], [r, -.012], [r - .006, -.04], [.425, back], [.417, back], [.452, -.036], [.42, -.01], [0, .012]], {}, dark, 34), lathe([[.095, .026], [.092, .034], [.072, .038]], shade(dark, .1), 26), lathe([[.07, .03], [.068, .05], [.056, .072], [.034, .086], [.012, .0905]], M.gold, 20)), PI / 2, 0, 0), 0, y, .05), one(wood, ...[-w, w].flatMap(x => [at(lathe(post, wood, 9), x, .05, 0), at(box(.1, .055, .34, wood), x, 0, 0)]), at(box(2 * w + .25, .06, .055, wood), 0, top - .03, 0), at(box(2 * w, .04, .03, wood), 0, .14, 0)), snake(-1), snake(1),
    one(M.gold, ...[-1, 1].map(s => extrude([[.6, .19], [.565, .235], [.58, .24], [.57, .285], [.6, .262], [.612, .3], [.632, .26], [.645, .25], [.63, .2]].map(([x, v]) => [s * x, top + v]), .014, M.gold)), ...[-w, w].map(x => at(hoop(.031, .008, 0, M.gold, { seg: 12, sides: 4 }), x, .74, 0))), one(M.felt, ...[-1, 1].flatMap(s => [0, 1].map(k => bar([s * .2, y + .405, k * .1 - .05], [s * .2, top + .01, k * .07 - .035], .007, M.felt, 5)))), stick(R, [.01, y - .01, .187], { r: .014, head: .048, felt: shade(M.felt, .15), seg: 10, back: .03 }));
}
/** A pan of steel with a little water in it, a neck as its handle, and a crown of bronze rods that climb like a spiral stair. */
function waterphone(R) {
  const n = 36, r = .089, m = M.steel, turnAt = 1.9; return group(lathe([[.062, 0], [.078, .006], [r, .021], [.087, .026], [.055, .037], [.02, .05], [.0135, .058]], m, 30), hoop(r + .001, .0024, .0225, M.copper, { seg: 30, sides: 4 }), one(M.bronze, ...around(n, (a, i) => bar(polar(r + .001, a, .022), polar(r + .012, a, .082 + .115 * i / (n - 1)), .0017, M.bronze, 4), turnAt)), revolve([[.0125, .05], [.0125, .275], [.0105, .275], [.0105, .24], [0, .24], [0, .05]], {}, m, 14), at(disc(.0107, M.hollow, 10), 0, .2405, 0), at(cyl(.0145, .0145, .1, M.paint, 14), 0, .155, 0), line(smooth([[.012, .262, 0], [.045, .285, 0], [.055, .245, 0], [.035, .215, .01], [.014, .235, .004]], 10), .002, M.gut, 4),
    ...(([x, y, z]) => { const c = [x, y - .06, z]; return [inHand(line([c, [x - .037, y + .25, z], [x - .062, y + .5, z], [x - .067, y + .665, z]], .0042, M.varnish, 5)), inHand(bar([x + .014, y - .045, z], [x - .055, y + .66, z], .0035, M.hair, 4)), inHand(one(M.ebony, at(box(.024, .05, .012, M.ebony), x + .004, y - .06, z), at(box(.018, .022, .008, M.ebony), x - .06, y + .65, z)))]; })(R));
}

const both = (x, y, z) => [[-x, y, z], [x, y, z]];
/** The holds: the places in front of the figure of build/player.js. */
export default {
  manguare: item(manguare, { how: 'stand', at: [0, 0, 0], turn: [0, PI / 2, 0], hands: [[-.36, 1.13, .22], [.34, 1.13, .22]], elbows: [[-1, -.4, -.3], [1, -.4, -.3]] }),
  'bombo-leguero': item(bombo, { how: 'stand', at: [.27, .56, .375], turn: [0, 0, .45], hands: [[-.13, 1.13, .34], [.33, 1.16, .3]], elbows: [[-.7, -.7, -.2], [1, .1, -.1]] }),
  cuica: item(cuica, { how: 'stand', at: [.10, 1.0, .33], turn: [0, -2.71, 0], hands: [[.02, 1.13, .29], [.25, 1.13, .41]], elbows: [[-.7, -1, -.2], [1, .1, 0]] }),
  bata: item(bata, { how: 'sit', at: [0, .47, .33], hands: [[-.435, .71, .33], [.44, .67, .32]], elbows: [[-1, .1, -.2], [1, -.2, -.3]] }),
  'ipu-heke': item(ipuHeke, { how: 'floor', at: [0, 0, .46], hands: [[-.17, .27, .37], [.11, .36, .43]] }),
  kundu: item(kundu, { how: 'stand', at: [.02, .84, .3], turn: [0, 0, -.12], hands: [[-.32, .99, .3], [.02, 1.03, .3]] }),
  garamut: item(garamut, { how: 'sit', at: [0, 0, .46], hands: [[-.24, .74, .26], [.24, .78, .26]] }),
  'haudenosaunee-water-drum': item(waterDrum, { how: 'sit', at: [.09, .8, .33], turn: [-.12, 0, .12], hands: [[-.1, 1.0, .36], [.1, .765, .33]] }),
  'haudenosaunee-horn-rattle': item(hornRattle, { how: 'sit', at: [-.13, .72, .36], turn: [0, 0, -.5], hands: [[-.1, .77, .36], [.018, .842, .36]] }),
  qilaat: item(qilaat, { how: 'stand', at: [.28, .955, .32], hands: [[-.06, .98, .36], [.28, 1.0, .32]] }),
  txalaparta: item(txalaparta, { how: 'stand', at: [0, 0, .4], hands: [[-.17, 1.09, .37], [.17, 1.21, .37]] }),
  waterphone: item(waterphone, { how: 'stand', at: [.1, .92, .34], hands: [[-.02, 1.005, .345], [.1, 1.165, .34]] }),
  tabla: item(tabla, { how: 'floor', at: [0, 0, .44], hands: [[-.13, .325, .42], [.13, .325, .4]] }),
  mridangam: item(mridangam, { how: 'floor', at: [0, .11, .32], hands: [[-.35, .27, .31], [.35, .26, .31]] }),
  ghatam: item(ghatam, { how: 'floor', at: [0, .3, .578], turn: [-PI / 2, 0, 0], hands: [[-.2, .42, .28], [.236, .36, .36]] }),
  chenda: item(chenda, { how: 'stand', at: [.13, .46, .33], hands: [[-.05, 1.06, .3], [.27, 1.08, .3]] }),
  madal: item((R, L, own) => group(madal(R, L, own), madalBand(own)), { how: 'stand', at: [0, .87, .247], hands: [[-.27, .98, .247], [.27, .98, .247]] }),
  'talking-drum': item(talking, { how: 'stand', at: [.32, .86, .02], turn: [0, PI / 2, 0], hands: [[-.02, 1.03, .34], [.39, 1.14, .285]], elbows: [[-.7, -1, -.2], [1, .3, -.3]] }),
  sabar: item(sabar, { how: 'stand', at: [.06, .28, .42], turn: [-.14, 0, 0], hands: [[-.14, 1.2, .24], [.14, 1.11, .3]] }),
  udu: item(udu, { how: 'sit', at: [0, .5, .33], hands: [[-.155, .755, .51], [.05, .9, .3]] }),
  'calabash-water-drum': item(calabash, { how: 'sit', at: [0, 0, .54], hands: [[-.17, .82, .33], [.1, .722, .46]] }),
  atumpan: item(atumpan, { how: 'stand', at: [0, 0, .4], hands: [[-.28, 1.0, .22], [.27, .93, .22]] }),
  lokole: item(lokole, { how: 'stand', at: [0, 0, .42], hands: [[-.15, 1.06, .22], [.15, 1.06, .22]] }),
  daf: item(daf, { how: 'stand', at: [.17, .98, .33], turn: [0, PI, 0], hands: [[-.09, 1.18, .39], [.21, .952, .325]], elbows: [[-.7, -1, -.2], [.4, -1.2, -.5]] }),
  darbuka: item(darbuka, { how: 'sit', at: [.28, .7, -.02], turn: [PI / 2, 0, .5], hands: [[.045, .7, .345], [.12, .85, .325]], elbows: [[-.7, -1, -.2], [1, -.8, 0]] }),
  kotsuzumi: item(kotsuzumi, { how: 'floor', at: [-.235, .75, -.08], turn: [1.25, 0, 0], hands: [[-.24, .76, .24], [-.13, .76, .08]], elbows: [[-.7, -1, -.2], [.4, -.4, 1]] }),
  'nagado-daiko': item(nagado, { how: 'stand', at: [0, 0, .56], hands: [[-.17, 1.08, .28], [.3, 1.68, .16]], elbows: [[-.7, -1, -.2], [1, .2, .1]] }),
  janggu: item(janggu, { how: 'floor', at: [0, 0, .44], hands: [[-.36, .47, .36], [.4, .47, .36]], elbows: [[-1, -.9, -.5], [1, -.9, -.5]] }),
  kayamb: item(kayamb, { how: 'stand', at: [0, .93, .575], turn: [-1.22, 0, 0], hands: both(.262, 1.005, .385), elbows: [[-1, -.5, -.4], [1, -.5, -.4]] }),
  ingoma: item(ingoma, { how: 'stand', at: [0, 0, .62], hands: [[-.15, 1.07, .32], [.3, 1.68, .16]], elbows: [[-.7, -1, -.2], [1, .2, .1]] }),
  'gong-ageng': item(gong, { how: 'floor', at: [-.78, 0, -.1], turn: [0, .5, 0], hands: [[-.52, .67, .24]] }),
  kendang: item(kendang, { how: 'floor', at: [0, 0, .47], hands: [[-.4, .37, .42], [.4, .37, .42]], elbows: [[-1, -.8, -.4], [1, -.8, -.4]] }),
};
