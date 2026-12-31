// Small models of the drums and the effects, for the stage and the range. Units are meters. Each stands on y = 0 and shows its front to +z. The table at the end has the measures in millimeters.
// Sticks and beaters start in the hands of the player: item() gives the hands of the hold to the build function, as points of the model.
import { T, mesh, group, at, turn, box, cyl, ball, washer, revolve, extrude, bar, weld } from '../../core/kit.js';
import { M, shade } from '../../core/materials.js';
import { skin, pipe, arc, smooth, frames } from '../build/shapes.js';

const mm = v => v / 1000, PI = Math.PI, V = p => new T.Vector3(...p);
/** build(right hand, left hand, own): own turns a point beside the player into a point of the model. */
const item = (build, hold) => { const own = p => p && V(p).sub(V(hold.at)).applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...(hold.turn || [0, 0, 0]))).invert()).toArray(); return { make: () => build(own(hold.hands?.[0]), own(hold.hands?.[1]), own), hold }; };
/** Pieces of one material as one mesh. The stage paints plain meshes only, so equal pieces are welded and not instanced. */
const one = (m, ...parts) => weld(group(...parts), m);
/** n pieces around y: piece(x, z, angle). */
const around = (n, r, piece, from = 0) => Array.from({ length: n }, (_, i) => { const a = from + i / n * 2 * PI; return piece(Math.sin(a) * r, Math.cos(a) * r, a); });
const lathe = (outline, m, seg = 28) => revolve(outline, {}, m, seg);
const wall = (r, h, m, seg = 28) => mesh(new T.CylinderGeometry(r, r, h, seg, 1, true).translate(0, h / 2, 0), m);
const disc = (r, m, seg = 28) => mesh(new T.CircleGeometry(r, seg).rotateX(-PI / 2), m);
const facing = o => turn(o, PI / 2, 0, 0); // what looked up looks to the front
const line = (pts, r, m, sides = 5) => pipe(pts, r, m, { sides });
/** A flat strap of the width w. It lies on a body around the point c. */
const strap = (pts, w, c, m) => skin(frames(pts).map(({ p, t }) => { const side = t.clone().cross(p.clone().sub(V(c))).setLength(w / 2); return [1, -1].map(s => p.clone().addScaledVector(side, s).toArray()); }), m);
/** A path through points with round corners of the size r. */
const bent = (pts, r, n = 4) => pts.flatMap((p, i) => { if (!i || i === pts.length - 1) return [p]; const P = V(p), to = q => { const d = V(q).sub(P); return P.clone().addScaledVector(d, Math.min(.5, r / d.length())); }, a = to(pts[i - 1]), b = to(pts[i + 1]); return Array.from({ length: n + 1 }, (_, j) => a.clone().lerp(P, j / n).lerp(P.clone().lerp(b, j / n), j / n).toArray()); });

/** A drum stick or a beater from the hand to the tip. It ends a little behind the hand. */
function stick(hand, tip, { r = .007, wood = M.maple, head = .009, felt = wood, seg = 8 } = {}) {
  const end = V(hand).add(V(hand).sub(V(tip)).setLength(.04)).toArray(), rod = bar(end, tip, r, wood, 6), top = at(ball(head, felt, seg), ...tip); const o = felt === wood ? one(wood, rod, top) : group(rod, top); o.userData.held = true; return o; // smallOf() leaves it out when nobody plays
}
/** A drum on its lower head. plain: fewer faces, for the kit. */
function drum({ d, h, shell = M.varnish, rim = M.nickel, band = 24, screws = 8, seg = 28, plain = false }) {
  const R = mm(d) / 2, H = mm(h), b = mm(band), out = R + .012, l = plain ? H * .5 : Math.min(.05, H * .4), hoop = y => (plain ? at(y > 0 ? cyl(out, out, b, rim, seg) : wall(out, b, rim, seg), 0, y, 0) : at(washer(out, R - .004, b, rim, seg), 0, y, 0));
  return group(wall(R, H, shell, seg), one(rim, hoop(-.01), hoop(H + .01 - b), ...around(screws, R + .0105, (x, z, a) => group(!plain && bar([x * 1.02, 0, z * 1.02], [x * 1.02, H, z * 1.02], .0035, rim, 4), at(turn(box(.019, l, .02), 0, a, 0), x, (H - l) / 2, z)))), at(disc(R - .003, M.skin, seg), 0, H + (plain ? .0115 : .004), 0));
}
/** Three legs and a pole. y: the height of the top. foot: how far the legs reach. */
const tripod = (y, foot = .26, { r = .011, from = Math.min(.42, y * .6), m = M.nickel, turned = 0 } = {}) => one(m, bar([0, .1, 0], [0, y, 0], r * .8, m, 6), at(cyl(r * 1.6, r * 1.6, .05, m, 8), 0, from - .03, 0), ...around(3, foot, (x, z) => group(bar([0, from, 0], [x, .005, z], r * .7, m, 5), bar([0, .14, 0], [x * .55, from * .45, z * .55], r * .5, m, 4)), turned));
/** A stand that holds a drum in three arms, with the lower edge of the drum at y. */
const basket = (y, r, foot = .27) => group(tripod(y - .09, foot), one(M.nickel, ...around(3, r + .016, (x, z) => group(bar([0, y - .1, 0], [x, y - .02, z], .006, M.nickel, 5), bar([x, y - .02, z], [x, y + .035, z], .007, M.nickel, 5)), PI / 3)));
/** A cymbal: the dome is up, the edge is at y = 0. */
function cymbal(d, { seg = 32, m = M.brass, plain = false } = {}) {
  const R = mm(d) / 2, b = R * .25, H = R * .085, D = H + R * .1;
  if (plain) return lathe([[0, D], [b * .7, D * .92], [b, H], [R, 0], [0, H * .4]], m, seg);
  return group(lathe([[0, D], [b * .65, D * .93], [b, H], [R * .64, H * .42], [R * .64, H * .3], [b, H * .85], [b * .6, D * .8], [0, D * .85]], m, seg), lathe([[R * .64, H * .42], [R, 0], [R, -.0015], [R * .64, H * .3]], shade(m, -.07), seg));
}

/** A drum in a stand with three arms. y: the height of its lower edge. lever: the strainer of the snares. tip: the heads of the sticks. */
const onStand = ({ y, lever = false, tip = {}, ...o }) => (R, L) => { const Y = mm(y), H = mm(o.h), r = mm(o.d) / 2, t = Y + H + .004 + (tip.head || .009); return group(at(drum(o), 0, Y, 0), basket(Y, r), lever && at(box(.03, .075, .022, M.steel), r + .01, Y + .035, .05), stick(R, [-.035, t, .01], tip), stick(L, [.035, t, .02], tip)); };
/** The rope goes up and down between the wooden hoops, and leather ears pull each pair of lines together. */
function field(R, L, own) {
  const r = .2, H = .4, y = .008, n = 10, rope = i => { const a = i / n * PI, b = (i + 1) / n * PI, q = r + .016; return bar([Math.sin(a) * q, i % 2 ? .03 : H - .01, Math.cos(a) * q], [Math.sin(b) * q, i % 2 ? H - .01 : .03, Math.cos(b) * q], .0035, M.gut, 4); };
  const hoop = v => at(washer(r + .014, r - .004, .042, M.varnish, 28), 0, v, 0), sling = smooth([[.115, .88, .61], [.09, 1.1, .34], [-.02, 1.3, .15], [-.09, 1.415, .06], [-.09, 1.41, -.03], [-.02, 1.3, -.13], [.09, 1.08, -.15], [.2, .96, .02], [.115, .88, .17]].map(own), 24);
  return group(at(wall(r, H, M.paint), 0, y, 0), one(M.varnish, hoop(0), hoop(H - .026)), at(disc(r - .005, M.skin), 0, H + .011, 0), one(M.gut, ...Array.from({ length: 2 * n }, (_, i) => rope(i))), one(M.leather, ...around(n, r + .018, (x, z, a) => at(turn(box(.026, .05, .008), 0, a, 0), x, .085, z), PI / n)), strap(sling, .05, own([0, 1.2, 0]), M.gut), stick(R, [-.03, H + .02, -.02]), stick(L, [.04, H + .02, 0]));
}
function bass(R, L) {
  const y = .98, q = .57, ringed = [PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4]; return group(at(facing(drum({ d: 900, h: 450, rim: M.darkVarnish, band: 45, screws: 12, seg: 36 })), 0, y, -.225), at(mesh(new T.TorusGeometry(q, .016, 6, 40), M.steel), 0, y, 0), one(M.leather, ...ringed.flatMap(a => [-.19, .19].map(z => bar([Math.cos(a) * q, y + Math.sin(a) * q, 0], [Math.cos(a) * .455, y + Math.sin(a) * .455, z], .009, M.leather, 4)))),
    one(M.steel, bar([-.5, .1, 0], [.5, .1, 0], .018, M.steel), ...[-1, 1].map(s => group(bar([s * .5, .1, 0], [s * .5, y - .28, 0], .018, M.steel), bar([s * .5, .1, -.32], [s * .5, .1, .32], .018, M.steel)))), one(M.black, ...[-1, 1].flatMap(s => [-.3, .3].map(z => at(turn(cyl(.045, .045, .03, M.black, 12), 0, 0, PI / 2), s * .5 + .015, .045, z)))), stick(R, [-.15, y + .02, .275], { r: .011, head: .038, felt: M.hair, seg: 12 }));
}
/** Wooden rings with gaps between them: a pair of loose discs hangs in each gap. */
function tambourine() {
  const r = .135, n = 8, back = washer(r, r - .008, .018, M.maple, 40), front = at(washer(r, r - .008, .016, M.maple, 40), 0, .039, 0);
  return at(facing(group(one(M.maple, back, front, ...around(n, r - .004, (x, z, a) => at(turn(box(.045, .022, .0075), 0, a, 0), x, .0175, z))), at(cyl(r - .001, r - .001, .002, M.skin, 40), 0, .0545, 0), one(M.steel, ...around(n, r + .004, (x, z) => group(at(cyl(.024, .024, .0025, M.steel, 14), x, .023, z), at(cyl(.024, .024, .0025, M.steel, 14), x, .031, z)), PI / n)))), 0, r + .0165, -.028);
}
/** The numbers count from the player on the stool. Then all moves, so that the middle is at the origin. */
function kit(R, L) {
  const [cx, cz] = [-.17, .55], here = ([x, y, z]) => [x + cx, y, z + cz], tub = (d, h, band = 20) => drum({ d, h, shell: M.paint, band, seg: 18, screws: 6, plain: true }), tilt = (o, x, y, z, a = 0, b = 0) => at(turn(o, a, 0, b), x, y, z), leg = (a, b, r = .008) => bar(a, b, r, M.nickel, 4), plate = (d, x, y, z, a, b) => tilt(cymbal(d, { seg: 18, plain: true }), x, y, z, a, b), legs = (x, z, y, q = .2) => group(leg([x, .1, z], [x, y, z]), ...around(3, q, (u, w) => leg([x, .3, z], [x + u, .008, z + w])));
  return at(group(at(facing(tub(560, 400, 40)), -.16, .298, .8), tilt(tub(305, 200), -.33, .7, 1.0, -.35), tilt(tub(330, 215), .05, .7, 1.0, -.35), at(tub(405, 380), -.6, .22, .42), at(tub(356, 140), .1, .54, .68), plate(360, .45, .85, .62, 0, 0), plate(360, .45, .825, .62, PI, 0), plate(510, -.8, 1.0, .85, -.08, -.14), plate(410, .66, 1.18, .82, -.08, .14),
    one(M.nickel, legs(.45, .62, .95), legs(-.8, .85, 1.05), legs(.66, .82, 1.22), legs(.1, .68, .53, .17), leg([-.14, .5, 1.02], [-.14, .85, 1.02], .012), leg([-.3, .8, 1.0], [.02, .8, 1.0]), ...around(3, .215, (x, z) => leg([-.6 + x, .008, .42 + z], [-.6 + x, .42, .42 + z]), PI / 6), leg([-.43, .3, 1.12], [-.55, .008, 1.2]), leg([.11, .3, 1.12], [.23, .008, 1.2]), leg([-.16, .05, .72], [-.16, .28, .78], .006), at(box(.08, .012, .25), -.14, 0, .48)),
    at(cyl(.17, .17, .055, M.black, 18), 0, .4, 0), one(M.nickel, leg([0, .1, 0], [0, .4, 0], .014), ...around(3, .2, (x, z) => leg([0, .25, 0], [x, .008, z]))), stick(here(R), [.07, .69, .66]), stick(here(L), [.14, .69, .68])), -cx, 0, -cz);
}
/** A barrel on three legs. */
function conga(d, x, z) {
  const lift = .16, m = M.varnish, r = mm(d) / 2, H = .76, y = u => lift + H * u, seg = 20; return at(group(lathe([[0, y(0)], [r * .8, y(0)], [r * 1.06, y(.3)], [r * 1.2, y(.56)], [r * 1.16, y(.76)], [r, y(1)], [0, y(1)]], m, seg), lathe([[0, y(1)], [r + .004, y(1) - .012], [r + .004, y(1) + .006], [0, y(1) + .012]], M.skin, seg), one(M.nickel, at(washer(r + .014, r + .002, .014, M.nickel, seg), 0, y(1) - .022, 0), ...around(5, 1, (u, w, a) => group(bar([u * (r + .014), y(1) - .015, w * (r + .014)], [u * (r * 1.16 + .012), y(.8), w * (r * 1.16 + .012)], .005, M.nickel, 4), at(turn(box(.04, .06, .016), 0, a, 0), u * r * 1.165, y(.72), w * r * 1.165)))),
    one(M.black, at(wall(r * .98 + .008, .022, M.black, seg), 0, y(.14), 0), ...around(3, 1, (u, w) => bar([u * r * .98, y(.15), w * r * .98], [u * r * 1.35, .003, w * r * 1.35], .009, M.black, 5), PI / 3))), x, 0, z);
}
const congas = () => group(conga(318, -.4, -.05), conga(298, 0, .03), conga(280, .39, -.05));
function bongos() {
  const tub = (d, x) => { const r = mm(d) / 2, H = .17, seg = 26; return at(group(lathe([[0, 0], [r * .84, 0], [r, H], [0, H]], M.varnish, seg), at(cyl(r - .002, r - .008, .012, M.skin, seg), 0, H - .003, 0), one(M.nickel, at(washer(r + .012, r, .016, M.nickel, seg), 0, H - .018, 0), at(washer(r * .84 + .01, r * .82, .012, M.nickel, seg), 0, 0, 0), ...around(4, 1, (u, w) => bar([u * (r + .01), H - .01, w * (r + .01)], [u * (r * .84 + .006), .005, w * (r * .84 + .006)], .005, M.nickel, 5), PI / 4))), x, 0, 0); };
  return group(tub(216, -.125), tub(184, .115), at(box(.05, .07, .07, M.walnut), .005, .06, 0));
}
function timbales(R, L) {
  const y = .78, tub = (d, x) => at(turn(drum({ d, h: 165, shell: M.brass, screws: 6 }), -.04, 0, 0), x, y, .02);
  return group(tub(381, -.205), tub(356, .195), tripod(y + .02, .32), one(M.nickel, bar([-.3, y, .03], [.3, y, .03], .012, M.nickel), bar([0, y, .1], [0, y + .38, .16], .008, M.nickel)), at(turn(turn(bell(.2, .13, .07, M.iron), 0, PI / 2, 0), 0, 0, PI / 2), .1, y + .4, .16), stick(R, [-.16, y + .19, -.02], { r: .005, head: .005 }), stick(L, [.17, y + .19, 0], { r: .005, head: .005 }));
}
/** A cowbell with the mouth down: a flat closed end, an oval mouth, and a seam on each narrow side. */
function bell(h, w, d, m = M.iron) {
  const loop = (y, a, b, e) => Array.from({ length: 18 }, (_, i) => { const t = i / 9 * PI, q = v => Math.sign(v) * Math.abs(v) ** e; return [q(Math.cos(t)) * a, y, q(Math.sin(t)) * b]; }), point = y => loop(y, 1e-4, 1e-4, 1), shell = rows => rows.slice(1).map((r, i) => skin([rows[i], r], m, { around: true }));
  const foot = loop(0, w / 2, d / 2, .6), head = loop(h, w * .29, d * .3, .4), lip = loop(0, w / 2 - .005, d / 2 - .005, .6), deep = loop(h * .8, w * .32, d * .32, .5);
  return group(one(m, ...shell([lip, foot, head, point(h)])), one(M.hollow, ...shell([point(h * .8), deep, lip])), one(shade(m, .2), ...[-1, 1].map(s => bar([s * w / 2, .002, 0], [s * w * .29, h, 0], .003, m, 4))));
}
function djembe() {
  const seg = 26, prof = [[.1, 0], [.098, .03], [.078, .1], [.068, .22], [.075, .29], [.118, .37], [.15, .46], [.165, .59]], on = v => { let i = 1; while (prof[i][1] < v) i++; const [a, b] = [prof[i - 1], prof[i]]; return a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]); }, p = (a, v) => [Math.sin(a) * (on(v) + .004), v, Math.cos(a) * (on(v) + .004)], n = 14, c = PI / n, hoop = (v, h, m) => at(washer(on(v) + .009, on(v) - .004, h, m, seg), 0, v, 0);
  return group(lathe([[0, 0], ...prof, [0, .59]], M.varnish, seg), lathe([[.164, .583], [.17, .585], [.17, .603], [.164, .609], [0, .61], [0, .6]], M.skin, seg), one(M.iron, hoop(.565, .011, M.iron), hoop(.28, .011, M.iron)), one(M.gut, ...Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI; return group(line([p(a, .565), p(a, .46), p(a, .37)], .004, M.gut, 3), line([p(a - c, .345), p(a, .37), p(a + c, .345), p(a, .315), p(a - c, .345)], .004, M.gut, 3)); })), one(M.walnut, hoop(.035, .008, M.walnut), hoop(.075, .008, M.walnut)));
}
function cajon() {
  const w = .286, h = .47, d = .298, y = .013, grain = (a, b) => line(arc([0, y + .03, d / 2 + .003], 1, 0, PI, 14, [a, 0, 0], [0, b, 0]), .0015, M.varnish, 3);
  return group(at(box(w, h, d - .004, M.maple), 0, y, -.002), at(box(w - .002, h - .002, .004, M.boxwood), 0, y + .001, d / 2), one(M.varnish, grain(.105, .42), grain(.066, .31), grain(.03, .18)), one(M.iron, ...[-1, 1].flatMap(s => [.02, .13, .24, .35, .45].map(v => at(facing(cyl(.004, .004, .002, M.iron, 6)), s * (w / 2 - .012), y + v, d / 2 + .002)))), at(turn(cyl(.055, .055, .002, M.hollow, 20), -PI / 2, 0, 0), 0, y + .3, -d / 2 - .001), one(M.black, ...[-1, 1].flatMap(s => [-1, 1].map(t => at(cyl(.014, .014, y, M.black, 8), s * .115, 0, t * .12)))));
}
/** The open back looks to the front, because only there one sees that it is a hoop with one skin. The player turns it. */
const frameDrum = ({ d, h, tacks = 28 }) => () => {
  const r = mm(d) / 2, b = mm(h), a = PI * .75; return at(turn(facing(group(washer(r, r - .009, b, M.varnish, 44), at(cyl(r + .001, r - .002, .003, shade(M.skin, -.14), 44), 0, b - .001, 0), at(disc(r - .016, M.skin, 44), 0, b + .0026, 0), one(M.brass, ...around(tacks, r + .001, (x, z) => at(ball(.0045, M.brass, 6), x, b - .012, z))), bar([Math.sin(a) * (r - .011), b * .45, Math.cos(a) * (r - .011)], [Math.sin(a) * (r + .0012), b * .45, Math.cos(a) * (r + .0012)], .014, M.hollow, 12))), 0, PI, 0), 0, r + .005, b / 2);
};
/** The plates stand in a V, as just before the crash: the hollow sides face each other, and each hand holds the leather loop outside. */
const pair = d => () => group(...[-1, 1].map(s => at(turn(group(cymbal(d), at(ball(.012, M.leather, 8), 0, .012, 0), at(mesh(new T.TorusGeometry(.03, .006, 4, 12), M.leather), 0, .074, 0)), 0, 0, -s * (PI / 2 + .4)), s * .14, mm(d) / 2 * Math.cos(.4), 0)));
const suspended = d => (R, L) => { const y = .95, q = mm(d) * .33; return group(tripod(y + .05, .28), at(cymbal(d), 0, y, 0), one(M.black, at(cyl(.016, .016, .01, M.black, 10), 0, y + .043, 0), at(ball(.01, M.black, 8), 0, y + .062, 0)), stick(R, [-q, y + .03, -.02], { r: .005, head: .018, felt: M.felt, seg: 10 }), stick(L, [q, y + .03, .02], { r: .005, head: .018, felt: M.felt, seg: 10 })); };
const hihat = d => R => {
  const y = .85; return group(tripod(y - .06, .26, { turned: PI }), bar([0, y - .1, 0], [0, y + .14, 0], .004, M.steel, 6), at(cymbal(d), 0, y + .03, 0), at(turn(cymbal(d), PI, 0, 0), 0, y, 0), one(M.black, at(cyl(.012, .012, .035, M.black, 8), 0, y + .063, 0), at(cyl(.018, .018, .008, M.black, 8), 0, y - .045, 0)), one(M.nickel, bar([0, .012, -.06], [0, .1, 0], .004, M.nickel, 4), at(turn(box(.085, .008, .27), -.12, 0, 0), 0, .022, -.19)), stick(R, [-.12, y + .047, 0]));
};
function triangle(R, L) {
  const s = .21, h = s * .866, up = [0, h + .006, 0]; return group(line(bent([[-s / 2 + .004, .02, 0], [0, h + .012, 0], [s / 2 + .004, .006, 0], [-s / 2 + .018, .006, 0]], .03, 5), .00625, M.steel, 8), one(M.gut, bar([-.006, h - .012, .007], L, .0012, M.gut, 4), bar([.006, h - .012, -.007], L, .0012, M.gut, 4)), at(box(.02, .035, .02, M.black), L[0], L[1] - .045, L[2]), stick(R, [-.056, .093, .01], { r: .004, wood: M.steel, head: .004 }));
}
const discs = (r, rows, seg) => rows.map(([a, ya, b, yb, m]) => lathe([[r * a, ya], [r * b, yb], [r * b, yb - .003], [r * a, ya - .003]], m, seg));
function tamtam(R) {
  const y = 1.0, r = .45, w = .6, top = 1.62, dark = shade(M.bronze, -.32); return group(at(facing(group(...discs(r, [[0, .012, .3, .012, dark], [.3, .012, .8, .009, M.brass], [.8, .009, .985, .003, dark]], 40), at(washer(r, r - .012, .03, dark, 40), 0, -.026, 0))), 0, y, 0), line(bent([[-w, .1, 0], [-w, top, 0], [w, top, 0], [w, .1, 0]], .14, 5), .017, M.steel, 8), one(M.steel, bar([-w, .12, 0], [w, .12, 0], .012, M.steel), ...[-w, w].map(x => bar([x, .1, -.3], [x, .1, .3], .017, M.steel))), one(M.black, ...[-w, w].flatMap(x => [-.28, .28].map(z => at(turn(cyl(.04, .04, .024, M.black, 12), 0, 0, PI / 2), x + .012, .04, z))), ...[-1, 1].map(s => bar([s * .16, y + .41, -.01], [s * .2, top, 0], .004, M.black, 4))), stick(R, [.14, y - .03, .07], { r: .013, head: .055, felt: M.felt, seg: 12 }));
}
function gong(R) {
  const y = .78, r = .3, w = .42, top = 1.2, m = M.walnut, dark = shade(M.bronze, -.22); return group(at(facing(group(lathe([[0, .045], [.035, .042], [.055, .025], [.06, .002], [.05, -.002], [0, -.002]], M.brass, 24), ...discs(r, [[.19, .004, .62, .012, M.bronze], [.62, .012, 1, 0, dark]], 36), lathe([[r, 0], [r * .92, -.1], [r * .9, -.1], [r * .98, -.004]], dark, 36))), 0, y, .05), extrude([[-w - .12, top + .08], [-w - .13, top + .04], [-w, top], [w, top], [w + .13, top + .04], [w + .12, top + .08], [w, top + .05], [-w, top + .05]], .06, m), one(m, ...[-w, w].map(x => group(at(box(.05, top - .04, .05), x, .04, 0), at(box(.07, .05, .5), x, 0, 0))), at(box(2 * w, .06, .03), 0, .2, 0)), one(M.gut, ...[-1, 1].map(s => bar([s * .1, y + .26, .02], [s * .12, top + .01, 0], .005, M.gut, 4))), stick(R, [0, y, .13], { r: .011, head: .034, felt: M.felt, seg: 12 }));
}
/** One pair for each hand: two hollow shells on a cord. */
function castanets() {
  const m = shade(M.rosewood, .14), half = s => at(turn(at(group(turn(lathe([[0, .005], [.02, .002], [.031, 0], [.035, .002], [.034, .007], [.022, .0135], [0, .016]], m, 18), 0, 0, -s * PI / 2), at(box(.009, .022, .03, m), s * .0055, .028, 0)), s * .002, -.045, 0), 0, 0, s * .36), 0, .08, 0);
  const two = x => at(turn(group(half(-1), half(1), line(smooth([[.004, .078, .014], [0, .1, .016], [0, .118, 0], [0, .1, -.016], [.004, .078, -.014]], 10), .0026, M.felt, 4)), 0, -.35, 0), x, -.005, 0); return group(two(-.085), two(.085));
}
function woodblock(R) {
  const w = .24, h = .085, d = .075, b = extrude([[-d / 2, 0], [d / 2, 0], [d / 2, h * .62], [-d * .3, h * .62], [-d * .3, h * .72], [d / 2, h * .72], [d / 2, h * .92], [d * .4, h], [-d * .4, h], [-d / 2, h * .92]], w, M.boxwood); return group(turn(b, 0, -PI / 2, 0), at(box(w - .03, h * .1, .004, M.hollow), 0, h * .62, -d * .3), stick(R, [.02, h + .015, 0], { r: .005, head: .016, felt: M.rosewood, seg: 10 }));
}
function temple(R, L) {
  const y = .95, sizes = [200, 175, 150, 130, 115], sum = sizes.reduce((s, v) => s + v + 12, -12), red = shade(M.felt, .12); let x = -mm(sum) / 2;
  const blocks = sizes.map(v => { const r = mm(v) / 2, on = (u, e, k = 1) => [Math.sin(u) * r, (Math.sin(e) * .76 * Math.cos(u) * k - .1 * u * u * Math.cos(e) ** 2) * r, Math.cos(e) * .95 * Math.cos(u) * r * k], rib = e => Array.from({ length: 9 }, (_, j) => (j / 8 - .5) * PI).map(u => on(u, e)); x += r;
    const lips = [.08, 2 * PI - .4], shell = skin(Array.from({ length: 13 }, (_, i) => rib(lips[0] + (lips[1] - lips[0]) * i / 12)), red, { flip: true }), dark = ball(1, M.hollow, 10); dark.scale.set(r * .84, r * .6, r * .8); // the shell goes around the axis from ear to ear and leaves a slit in front: narrow at the ears, wide in the middle, like a smile
    const b = at(group(shell, dark, one(M.gold, ...lips.map(e => line(rib(e), r * .035, M.gold, 3)))), x, y + r * .78, 0); x += r + .012; return b; });
  return group(...blocks, tripod(y, .32), bar([-.42, y, 0], [.42, y, 0], .013, M.nickel), stick(R, [-.11, y + .154, 0], { r: .005, head: .018, felt: M.rubber }), stick(L, [.065, y + .134, 0], { r: .005, head: .018, felt: M.rubber }));
}
const claves = () => { const rod = s => o => at(turn(o, 0, 0, s * .75), s * .072, .0065, s * -.0135), end = y => at(cyl(.0085, .0085, .001, M.pear, 14), 0, y, 0); return group(...[-1, 1].map(s => rod(s)(lathe([[0, 0], [.009, 0], [.0125, .004], [.0125, .206], [.009, .21], [0, .21]], s < 0 ? M.rosewood : M.varnish, 14))), one(M.pear, ...[-1, 1].map(s => rod(s)(group(end(-.0008), end(.2098)))))); };
function whip() { const L = .45, a = .24; return group(...[-1, 1].map(s => at(turn(group(at(box(.012, L, .075, M.maple), s * .008, 0, 0), at(line(bent([[s * .012, .2, 0], [s * .045, .22, 0], [s * .045, .31, 0], [s * .012, .33, 0]], .02, 3), .008, M.walnut, 6), 0, 0, 0)), 0, 0, -s * a), 0, .01, 0)), at(box(.04, .03, .055, M.brass), 0, 0, 0)); }
function ratchet() {
  const n = 10, y = .15, teeth = Array.from({ length: 2 * n }, (_, i) => { const a = i / n * PI, r = i % 2 ? .021 : .033; return [Math.cos(a) * r, Math.sin(a) * r]; }), m = M.maple; return at(group(lathe([[0, 0], [.014, 0], [.017, .05], [.012, .13], [0, .13]], M.walnut, 12), cyl(.008, .008, .235, M.walnut, 10), at(turn(extrude(teeth, .034, M.varnish), PI / 2, 0, 0), 0, y + .032, 0), one(m, at(box(.23, .011, .055), .08, y, 0), at(box(.23, .011, .055), .08, y + .053, 0), at(box(.03, .042, .055), .18, y + .011, 0)), at(box(.15, .034, .004, M.boxwood), .1, y + .015, .012)), -.06, 0, 0);
}
function wind(R) {
  const y = .7, r = .33, w = .3, n = 14, m = M.maple; return group(one(m, ...Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI; return at(turn(box(2 * w, .02, .035), -a, 0, 0), 0, y + Math.cos(a) * r, -Math.sin(a) * r); })), one(M.varnish, ...[-.27, .27].map(x => at(turn(washer(r - .005, r - .06, .02, m, 24), 0, 0, PI / 2), x + .01, y, 0)), ...[-.27, .27].flatMap(x => [0, PI / 2].map(a => bar([x, y - Math.cos(a) * r * .9, -Math.sin(a) * r * .9], [x, y + Math.cos(a) * r * .9, Math.sin(a) * r * .9], .014, m, 4)))), skin(Array.from({ length: 15 }, (_, i) => { const a = -.55 * PI + i / 14 * 1.1 * PI; return [-.21, .21].map(x => [x, y + Math.cos(a) * (r + .024), Math.sin(a) * (r + .024)]); }), M.gut),
    one(M.walnut, ...[-1, 1].map(s => group(...[-1, 1].map(t => bar([s * .37, .03, t * .3], [s * .37, y, 0], .022, m, 4)), at(box(.05, .04, .72), s * .37, 0, 0))), at(box(.74, .04, .04), 0, .1, -.24), at(box(.74, .04, .04), 0, .1, .24)), one(M.iron, bar([-.4, y, 0], [.45, y, 0], .012, M.iron), bar([.45, y, 0], [.45, R[1], R[2]], .01, M.iron), bar([.45, R[1], R[2]], [.57, R[1], R[2]], .013, M.iron)));
}
function thunder() {
  const w = .46, top = 2.3, low = .35, m = M.black, wave = (u, v) => (Math.sin(v * 10 + u * 1.5) * .055 + Math.sin(u * 5) * .015) * v; return group(skin(Array.from({ length: 21 }, (_, i) => { const v = i / 20, y = top - .1 - v * (top - .1 - low); return Array.from({ length: 7 }, (_, j) => [(j / 3 - 1) * w, y, wave(j / 6, v)]); }), M.steel), line(bent([[-.56, .02, 0], [-.56, top, 0], [.56, top, 0], [.56, .02, 0]], .06, 3), .017, m, 6), one(m, ...[-1, 1].map(s => bar([s * .56, .017, -.32], [s * .56, .017, .32], .017, m)), at(box(2 * w, .04, .014), 0, top - .13, 0), ...[-.3, .3].map(x => bar([x, top - .1, 0], [x, top, 0], .004, m, 4))));
}
/** It lies in the hand with the mouth away from the player, and the stick strikes the lip. */
const cowbell = R => { const h = .2; return group(at(turn(turn(group(at(bell(h, .14, .072, M.copper), 0, -h / 2, 0), one(M.steel, at(box(.028, .016, .02, M.steel), 0, h / 2, 0), bar([-.024, h / 2 + .008, 0], [.024, h / 2 + .008, 0], .004, M.steel, 5))), -PI / 2 - .072, 0, 0), 0, -.25, 0), .06, .0305, 0), stick(R, [.025, .076, .09], { r: .008, head: .01 })); };
function anvil(R) {
  const y = .52, m = M.iron, prof = [[-.15, 0], [-.13, .05], [-.06, .09], [-.055, .13], [-.12, .175], [-.12, .23], [-.08, .25], [.26, .25], [.26, .215], [.08, .16], [.06, .13], [.065, .09], [.14, .05], [.16, 0]]; return group(lathe([[0, 0], [.25, 0], [.225, .06], [.21, .3], [.215, y - .01], [.205, y], [0, y]], M.walnut, 18), at(cyl(.2, .2, .002, M.boxwood, 18), 0, y, 0), at(extrude(prof, .11, m), 0, y + .002, 0), pipe([[-.1, y + .205, 0], [-.16, y + .208, 0], [-.23, y + .22, 0], [-.29, y + .235, 0], [-.33, y + .245, 0]], t => .046 * (1 - t) ** .6 + .004, m, { sides: 12 }),
    stick(R, [.08, y + .285, .0], { r: .012, head: .012 }), at(turn(box(.035, .1, .035, M.steel), PI / 2, 0, 0), .08, y + .27, -.05));
}
function sleigh() {
  const m = M.nickel; return group(lathe([[0, 0], [.015, 0], [.019, .02], [.015, .05], [.018, .1], [.013, .14], [.014, .385], [0, .39]], M.walnut, 12), one(m, ...[0, 1, 2, 3, 4].flatMap(i => around(5, .031, (x, z) => at(ball(.0175, m, 8), x, .175 + i * .044, z), i * PI / 5))), at(mesh(new T.TorusGeometry(.012, .002, 4, 10), M.leather), 0, .4, 0));
}
const maracas = () => group(...[-1, 1].map(s => at(turn(group(lathe([[0, 0], [.01, 0], [.012, .02], [.009, .13], [0, .13]], M.maple, 10), lathe([[0, .115], [.016, .118], [.034, .14], [.043, .17], [.041, .2], [.026, .225], [0, .235]], M.varnish, 18), at(cyl(.038, .0417, .012, M.boxwood, 18), 0, .15, 0)), 0, 0, -s * .36), s * .095, .0035, 0)));
function guiro(R) {
  const thick = t => .012 + .043 * Math.sin(Math.min(1, t * 5.5) * PI / 2) * (t < .5 ? 1 : 1 - .86 * Math.sin((t - .5) * PI) ** 1.6), path = smooth([[-.2, 0, 0], [-.1, 0, 0], [0, 0, 0], [.1, .005, 0], [.17, .025, 0], [.215, .06, 0]], 20), grooves = Array.from({ length: 15 }, (_, i) => { const x = -.135 + i * .0145, r = thick((x + .2) / .42) + .0006; return line(arc([x, .001, 0], r, -.35, 2.2, 8, [0, 0, 1], [0, 1, 0]), .0022, M.walnut, 3); });
  return group(at(turn(group(pipe(path, thick, M.boxwood, { sides: 14 }), one(M.walnut, ...grooves)), 0, 0, .4), 0, .102, 0), stick(R, [-.03, .105, .06], { r: .003, wood: M.walnut, head: .003 }));
}
function cabasa() {
  const r = .064, bead = new T.OctahedronGeometry(.0072), cap = y => at(cyl(r + .011, r + .011, .008, M.walnut, 28), 0, y, 0); return group(lathe([[0, 0], [.013, 0], [.017, .05], [.012, .12], [0, .12]], M.walnut, 12), at(wall(r - .004, .08, M.steel, 24), 0, .125, 0), cap(.118), cap(.203), one(M.nickel, ...[0, 1, 2, 3, 4, 5].flatMap(i => around(26, r + .001, (x, z) => at(mesh(bead, M.nickel), x, .1325 + i * .0128, z), i % 2 * PI / 26))));
}
function vibraslap() {
  return group(line(bent([[-.13, .2, 0], [-.02, .004, 0], [.03, .004, 0], [.12, .15, 0]], .04, 4), .004, M.steel, 6), at(ball(.034, M.varnish, 16), -.14, .222, 0), at(turn(group(extrude([[-.032, 0], [.032, 0], [.05, .09], [-.05, .09]], .05, M.boxwood), at(box(.088, .004, .036, M.hollow), 0, .0875, 0), one(M.steel, ...[-.028, -.014, 0, .014, .028].map(x => at(ball(.006, M.steel, 6), x, .092, 0)))), 0, 0, -.55), .115, .143, 0));
}
function markTree(R) {
  const y = 1.32, n = 36, w = .6; return group(at(tripod(y + .02, .3, { m: M.black }), 0, 0, -.028), at(box(w + .05, .028, .035, M.walnut), 0, y, 0), one(M.brass, ...Array.from({ length: n }, (_, i) => { const x = (i / (n - 1) - .5) * w, l = .27 - i / (n - 1) * .18; return bar([x, y - .02, .01], [x, y - .02 - l, .01], .0052, M.brass, 5); })), one(M.gut, ...Array.from({ length: n }, (_, i) => bar([(i / (n - 1) - .5) * w, y, .01], [(i / (n - 1) - .5) * w, y - .02, .01], .001, M.gut, 3))));
}
/** The drum hangs on its side in a frame, and the cord runs from the middle of its skin to a hook. The hands rub it with a piece of leather. */
function lion(R, L) {
  const y = .95, w = .62, top = 1.3, H = .44, x = -.55, m = M.steel; return group(at(turn(drum({ d: 410, h: 440, shell: M.boxwood, screws: 6 }), 0, 0, -PI / 2), x, y, 0), line(bent([[-w, .04, 0], [-w, top, 0], [w, top, 0], [w, .04, 0]], .1, 4), .016, m, 8), one(m, bar([-w, .3, 0], [w, .3, 0], .011, m), ...[-w, w].map(u => bar([u, .017, -.28], [u, .017, .28], .016, m)), at(mesh(new T.TorusGeometry(.02, .006, 4, 10), m), w - .035, y, 0)),
    one(M.black, ...[.1, .34].flatMap(u => [at(turn(washer(.216, .21, .03, M.black, 28), 0, 0, -PI / 2), x + u, y, 0), at(box(.03, top - y - .2, .006, M.black), x + u + .015, y + .2, 0)])), at(turn(cyl(.024, .024, .004, M.brass, 12), 0, 0, -PI / 2), x + H + .0045, y, 0), line([[x + H, y, 0], [w - .05, y, 0]], .0055, M.leather, 5), bar([R[0] - .03, y, 0], [L[0] + .03, y, 0], .016, M.leather, 8));
}

/** Three concert toms on one bar, open below, and a floor tom on its own legs. For the player the small one is on the left. */
function toms(R, L) {
  const y = .8, seg = 24, m = M.boxwood, tub = (d, h) => { const o = drum({ d, h, shell: m, band: 22, screws: 6, seg, plain: true }); o.add(at(turn(disc(mm(d) / 2 - .002, M.hollow, seg), PI, 0, 0), 0, .012, 0)); return o; };
  const rack = (d, h, x, b) => at(turn(tub(d, h), -.3, 0, b), x, y + .02, 0), c = [-.56, .13, -.02];
  return group(rack(254, 165, .5, -.05), rack(305, 203, .195, 0), rack(356, 254, -.155, .04), at(tub(406, 406), ...c), one(M.nickel, bar([-.26, y, 0], [.58, y, 0], .016, M.nickel), ...around(3, .216, (x, z) => bar([c[0] + x, .004, c[2] + z], [c[0] + x, .42, c[2] + z], .008, M.nickel, 5), PI / 3)), at(tripod(y, .3), .17, 0, 0), stick(R, [-.52, .56, -.03]), stick(L, [.2, 1.03, -.06]));
}
/** A short, wide drum on a tripod. The horn, where the air goes in, looks at the audience. The left hand has the grip on top, and the right hand turns the crank at the back. */
function siren(R, L) {
  const y = 1.0, r = .092, m = shade(M.felt, .22), on = o => at(facing(o), 0, y, 0), dark = M.hollow, back = -.09, n = 14, top = [L[0], L[1], back + .012];
  return group(tripod(y - r, .34, { m: M.black }), on(lathe([[0, back], [.074, back], [.09, back + .01], [r, back + .02], [r, .045], [.08, .055], [.084, .07], [.1, .085], [.122, .094], [.122, .1], [.096, .092], [.079, .076], [.075, .062], [0, .062]], m, 28)),
    one(dark, ...around(n, r + .0005, (u, w, a) => on(at(turn(box(.02, .066, .004, dark), 0, a, 0), u, -.045, w))), ...around(12, .043, (u, w, a) => at(turn(box(.007, .052, .003, dark), 0, 0, -a - .5), u, y + w - Math.cos(a + .5) * .026, .0625))), at(facing(cyl(.014, .014, .012, M.steel, 12)), 0, y, .06),
    one(m, bar([0, y + r - .02, back + .012], top, .013, m, 6)), bar(top, [L[0], L[1], .06], .015, M.black, 10), one(M.steel, bar([0, y, back - .025], [0, y, back + .01], .012, M.steel, 8), bar([0, y, back - .02], [R[0], R[1], back - .02], .009, M.steel, 6)), bar([R[0], R[1], back - .03], [R[0], R[1], back - .125], .015, M.black, 10), at(box(.07, .03, .06, M.black), 0, y - r - .015, -.015));
}
/** The moment of the stroke: the head lies on the pad, and the handle goes to both hands. */
function mahler(R, L) {
  const w = .84, h = .8, d = .8, z = .06, wood = M.maple, edge = M.varnish, rim = (a, b) => bar(a, b, .016, edge, 4), X = w / 2 - .008, Z = d / 2 - .008, up = [h - .012, .014], c = [0, h + .03 + .118, z], to = V(L).add(V(L).sub(V(c)).setLength(.12)).toArray(), dir = V(R).add(V(L)).multiplyScalar(.5).sub(V(c)).normalize(), head = turn(lathe([[0, -.15], [.108, -.15], [.116, -.138], [.122, 0], [.116, .138], [.108, .15], [0, .15]], M.boxwood, 20), 0, 0, 0), ring = v => at(washer(.126, .112, .02, M.iron, 20), 0, v, 0);
  const tip = o => { o.quaternion.setFromUnitVectors(V([0, 1, 0]), V([0, dir.z, -dir.y]).normalize().multiplyScalar(-1)); return o; };
  return group(at(box(w - .012, h - .004, d - .012, wood), 0, .002, z), one(edge, ...up.flatMap(y => [rim([-X, y, z - Z], [X, y, z - Z]), rim([-X, y, z + Z], [X, y, z + Z]), rim([-X, y, z - Z], [-X, y, z + Z]), rim([X, y, z - Z], [X, y, z + Z])]), ...[-X, X].flatMap(x => [-Z, Z].map(q => rim([x, .01, z + q], [x, h - .008, z + q])))), at(facing(cyl(.135, .135, .004, M.hollow, 28)), 0, .42, z + d / 2 - .007), at(facing(washer(.15, .134, .008, edge, 28)), 0, .42, z + d / 2 - .007), at(box(.42, .03, .42, shade(M.felt, -.1)), 0, h, z),
    at(tip(group(head, one(M.iron, ring(-.115), ring(.095)))), ...c), bar(V(c).addScaledVector(dir, -.15).toArray(), to, .02, M.varnish, 10));
}
/** From the top: a star in a small half moon, the hat with bells, the large half moon with bells and two horsetails, a ball. */
function crescent() {
  const m = M.brass, bells = M.gold, dot = (x, y, z, r = .02) => at(ball(r, bells, 6), x, y, z), moon = (r, w, deep) => { const a = PI * .06, n = 22, out = Array.from({ length: n + 1 }, (_, i) => { const t = PI - a + (PI + 2 * a) * i / n; return [Math.cos(t) * r, Math.sin(t) * r]; }), inn = Array.from({ length: n + 1 }, (_, i) => { const t = 2 * PI + a - (PI + 2 * a) * i / n; return [Math.cos(t) * r * w, Math.sin(t) * r * w + r * deep]; }); return extrude([...out, ...inn], .012, m); };
  const star = extrude(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 2 * PI, r = i % 2 ? .018 : .043; return [Math.sin(a) * r, Math.cos(a) * r]; }), .008, bells), big = .37, yc = 1.6, tail = (s, c) => at(lathe([[0, -.5], [.014, -.48], [.036, -.4], [.05, -.29], [.045, -.17], [.024, -.05], [.013, -.012], [0, 0]], c, 10), s * (big - .008), yc - .02, .004), low = s => PI * 1.5 + s, hang = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].map(i => low(i * .235));
  return group(lathe([[0, 0], [.016, .002], [.02, .02], [.015, .05], [.015, 1.94], [0, 1.95]], M.darkVarnish, 10), at(moon(.095, .82, .3), 0, 2.02, 0), at(star, 0, 2.06, 0), lathe([[0, 1.95], [.02, 1.94], [.035, 1.9], [.08, 1.85], [.25, 1.75], [.256, 1.738], [.08, 1.79], [0, 1.8]], m, 24), at(moon(big, .82, .26), 0, yc, 0), one(m, at(ball(.055, m, 12), 0, 1.16, 0), at(ball(.03, m, 10), 0, 1.93, 0), at(cyl(.026, .026, .06, m, 10), 0, 1.24, 0)),
    one(bells, ...around(14, .245, (x, z) => dot(x, 1.708, z)), ...hang.map(a => dot(Math.cos(a) * (big + .012), yc + Math.sin(a) * (big + .012) - .012, .004)), ...hang.slice(1, -1).map(a => dot(Math.cos(a) * big * .86, yc + Math.sin(a) * big * .8 + .06, .016, .015)), ...around(8, .07, (x, z) => dot(x, 1.13, z, .015))), tail(-1, shade(M.felt, .1)), tail(1, M.hair));
}
/** The keys look to the front, so the player sits at the front and the holds turn the machine. */
function typewriter() {
  const y = .66, b = M.lacquer, w = .3, key = [0, 1, 2, 3].flatMap(r => Array.from({ length: 10 }, (_, i) => [(i - 4.5) * .0255 + (r % 2 ? .006 : -.006), y + .058 + r * .017, .142 - r * .021])), roll = (r, l, m, x = 0) => at(turn(cyl(r, r, l, m, 16), 0, 0, PI / 2), x + l / 2, y + .205, -.045);
  return group(at(box(.52, .024, .42, M.varnish), 0, y - .024, 0), one(M.varnish, ...[-1, 1].flatMap(s => [-1, 1].map(t => bar([s * .24, 0, t * .19], [s * .225, y - .02, t * .175], .014, M.varnish, 6)))), one(b, at(box(w, .03, .31, b), 0, y, 0), ...[-1, 1].map(s => at(turn(extrude([[-.15, .02], [.13, .02], [.13, .045], [.045, .17], [-.15, .17]].map(([a, c]) => [-a, c]), .016, b), 0, PI / 2, 0), s * (w / 2 - .008), y, 0)), at(box(w, .02, .09, b), 0, y + .15, -.1), at(box(w - .03, .11, .012, b), 0, y + .03, -.14)),
    at(box(w - .04, .06, .15, M.hollow), 0, y + .03, -.02), one(M.white, ...key.map(([x, v, z]) => at(cyl(.0095, .0095, .006, M.white, 8), x, v, z))), one(M.steel, ...key.map(([x, v, z]) => bar([x, v, z], [x, y + .035, z - .012], .0018, M.steel, 3)), at(box(.17, .008, .016, M.steel), 0, y + .04, .165), ...Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - .5) * 2.3; return bar([Math.sin(a) * .03, y + .1, .032 - Math.cos(a) * .01], [Math.sin(a) * .085, y + .115 - Math.abs(a) * .004, .02 - Math.cos(a) * .052 + .03], .0022, M.steel, 3); }), bar([-.2, y + .205, -.045], [-.235, y + .235, .04], .005, M.steel, 5), at(box(.4, .012, .02, M.steel), 0, y + .172, -.075)),
    roll(.022, .37, M.rubber), one(b, roll(.017, .022, b, -.2), roll(.017, .022, b, .2)), skin(Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [-.095, .095].map(x => [x, y + .2 + t * .2, -.07 - .045 * t * t]); }), M.white), at(lathe([[0, .034], [.016, .031], [.029, .018], [.033, .004], [.036, .004], [.036, 0], [0, 0]], M.nickel, 16), .215, y, .1), at(ball(.005, M.nickel, 6), .215, y + .037, .1));
}
/** The pipe is at the mouth in the left hand, the long drum hangs from the left arm, and the right hand has the only stick. */
function piper(R, L, own) {
  const r = .165, H = .66, n = 8, q = r + .012, rope = i => { const a = i / n * PI, b = (i + 1) / n * PI; return bar([Math.sin(a) * q, i % 2 ? .035 : H - .03, Math.cos(a) * q], [Math.sin(b) * q, i % 2 ? H - .03 : .035, Math.cos(b) * q], .003, M.gut, 3); }, hoop = v => at(washer(r + .012, r - .004, .032, M.varnish, 24), 0, v, 0), a = own([0, 1.552, .122]), b = own([.1, 1.315, .31]), P = V(a), D = V(b).sub(P), along = t => P.clone().addScaledVector(D, t), arm = own([.142, 1.303, .27]);
  const side = V([1, 0, 0]).cross(D.clone().normalize()).normalize(), hole = t => { const c = along(t); return bar(c.toArray(), c.clone().addScaledVector(side, -.0128).toArray(), .0042, M.hollow, 6); }, loop = smooth([[-r - .006, H - .05, 0], [-r * .75, H + .12, 0], [arm[0] - .035, arm[1] + .035, arm[2]], [arm[0], arm[1] + .052, arm[2]], [arm[0] + .035, arm[1] + .035, arm[2]], [r * .75, H + .12, 0], [r + .006, H - .05, 0]], 22);
  return group(at(wall(r, H, M.walnut, 24), 0, .006, 0), one(M.varnish, hoop(0), hoop(H - .024)), at(disc(r - .002, M.skin, 24), 0, H + .003, 0), one(M.gut, ...Array.from({ length: 2 * n }, (_, i) => rope(i)), bar([0, H + .006, -r], [0, H + .006, r], .002, M.gut, 3)), strap(loop, .028, [arm[0], arm[1] - .1, arm[2]], M.leather),
    pipe([a, along(.06).toArray(), along(.08).toArray(), along(.94).toArray(), along(.95).toArray(), b], t => (t < .05 ? .009 : t > .93 ? .0145 : .0115), M.boxwood, { sides: 12 }), one(M.hollow, hole(.14), hole(.74), hole(.84)), stick(R, [-.04, H + .016, .03], { r: .0055, head: .009, wood: M.boxwood }));
}

/** The holds: the places in front of the figure of build/player.js. */
export default {
  'snare-drum': item(onStand({ d: 356, h: 140, y: 740, lever: true }), { how: 'stand', at: [0, 0, .5], hands: [[-.17, .92, .22], [.17, .92, .22]] }),
  'field-drum': item(field, { how: 'stand', at: [.23, .5, .39], turn: [0, 0, .28], hands: [[-.06, 1.0, .25], [.3, 1.05, .15]] }),
  'tenor-drum': item(onStand({ d: 430, h: 370, y: 500, shell: M.rosewood, band: 30, tip: { head: .02, felt: M.hair } }), { how: 'stand', at: [0, 0, .5], hands: [[-.18, .96, .24], [.18, .96, .24]] }),
  'bass-drum': item(bass, { how: 'stand', at: [.8, 0, .14], turn: [0, -.6, 0], hands: [[.19, 1.12, .38], [.53, 1.33, -.03]], elbows: [[-.7, -.7, 0], [.9, .4, 0]] }),
  tambourine: item(tambourine, { how: 'stand', at: [.28, 1.22, .3], hands: [[.1, 1.36, .345], [.36, 1.26, .28]] }),
  'drum-kit': item(kit, { how: 'sit', at: [-.17, 0, .55], hands: [[-.08, .74, .33], [.27, .74, .34]], bench: true }),
  congas: item(congas, { how: 'stand', at: [0, 0, .46], hands: [[-.09, .972, .4], [.1, .972, .4]] }),
  bongos: item(bongos, { how: 'sit', at: [0, .555, .42], hands: [[-.11, .77, .36], [.11, .77, .36]] }),
  timbales: item(timbales, { how: 'stand', at: [0, 0, .52], hands: [[-.18, 1.02, .22], [.18, 1.02, .22]] }),
  djembe: item(djembe, { how: 'sit', at: [0, .02, .55], turn: [.06, 0, 0], hands: [[-.09, .675, .465], [.09, .675, .465]] }),
  cajon: item(cajon, { how: 'sit', at: [0, 0, .045], hands: [[-.1, .49, .215], [.1, .49, .215]], bench: true }),
  'frame-drum': item(frameDrum({ d: 500, h: 64 }), { how: 'stand', at: [.14, 1.0, .34], turn: [0, PI, 0], hands: [[-.04, 1.2, .42], [.33, 1.07, .33]] }),
  cymbals: item(pair(460), { how: 'stand', at: [0, .98, .4], hands: [[-.22, 1.158, .4], [.22, 1.158, .4]], elbows: [[-1, -.6, -.2], [1, -.6, -.2]] }),
  'suspended-cymbal': item(suspended(460), { how: 'stand', at: [0, 0, .52], hands: [[-.2, 1.06, .24], [.2, 1.06, .26]] }),
  'hi-hat': item(hihat(356), { how: 'sit', at: [.15, 0, .7], hands: [[-.2, .97, .52]] }),
  triangle: item(triangle, { how: 'stand', at: [.5, 1.37, .17], hands: [[.24, 1.5, .31], [.5, 1.65, .15]], elbows: [[-.7, -.7, 0], [0, -.2, -1]] }),
  'tam-tam': item(tamtam, { how: 'stand', at: [-.88, 0, .06], turn: [0, .45, 0], hands: [[-.42, 1.1, .3]] }),
  gong: item(gong, { how: 'stand', at: [-.67, 0, .2], turn: [0, .4, 0], hands: [[-.34, 1.0, .42]], elbows: [[-.65, -.4, .65], [.7, -1, -.2]] }),
  castanets: item(castanets, { how: 'stand', at: [0, 1.795, .17], hands: [[-.09, 1.905, .14], [.09, 1.905, .14]], elbows: [[-1, 0, .1], [1, 0, .1]] }),
  woodblock: item(woodblock, { how: 'stand', at: [.08, 1.18, .4], hands: [[-.12, 1.36, .28], [.1, 1.15, .38]] }),
  'temple-blocks': item(temple, { how: 'stand', at: [0, 0, .5], hands: [[-.19, 1.2, .22], [.2, 1.17, .22]] }),
  claves: item(claves, { how: 'stand', at: [.16, 1.32, .42], hands: [[.08, 1.33, .42], [.24, 1.33, .42]] }),
  whip: item(whip, { how: 'stand', at: [.14, 1.02, .42], hands: [[.02, 1.27, .42], [.26, 1.27, .42]] }),
  ratchet: item(ratchet, { how: 'stand', at: [-.32, 1.45, .17], hands: [[-.38, 1.5, .17]] }),
  'wind-machine': item(wind, { how: 'stand', at: [-.85, 0, .25], hands: [[-.34, .9, .31]] }),
  'thunder-sheet': item(thunder, { how: 'stand', at: [.75, 0, -.2], hands: [null, [.31, 1.0, -.17]] }),
  cowbell: item(cowbell, { how: 'stand', at: [.18, 1.25, .36], hands: [[-.02, 1.42, .38], [.28, 1.23, .29]] }),
  anvil: item(anvil, { how: 'stand', at: [0, 0, .5], hands: [[-.12, .95, .3]] }),
  'sleigh-bells': item(sleigh, { how: 'stand', at: [-.35, 1.4, .17], hands: [[-.35, 1.45, .17]] }),
  maracas: item(maracas, { how: 'stand', at: [0, 1.22, .32], hands: [[-.115, 1.27, .32], [.115, 1.27, .32]] }),
  guiro: item(guiro, { how: 'stand', at: [.12, 1.05, .3], hands: [[-.06, 1.28, .47], [.2, 1.2, .24]] }),
  cabasa: item(cabasa, { how: 'stand', at: [.2, 1.2, .4], hands: [[.1, 1.365, .42], [.2, 1.24, .4]] }),
  vibraslap: item(vibraslap, { how: 'stand', at: [.42, 1.15, .3], hands: [[.23, 1.41, .33], [.42, 1.16, .3]], elbows: [[-.7, -.7, 0], [.7, -1, -.2]] }),
  'mark-tree': item(markTree, { how: 'stand', at: [0, 0, .46], hands: [[-.2, 1.2, .43]] }),
  'lions-roar': item(lion, { how: 'stand', at: [-.24, 0, .42], hands: [[-.09, .97, .4], [.1, .97, .4]] }),
  'tom-toms': item(toms, { how: 'stand', at: [0, 0, .5], hands: [[-.3, 1.0, .24], [.17, 1.2, .24]] }),
  siren: item(siren, { how: 'stand', at: [0, 0, .44], hands: [[-.105, .95, .27], [0, 1.16, .43]] }),
  'mahler-hammer': item(mahler, { how: 'stand', at: [0, 0, .88], hands: [[-.02, 1.1, .4], [.005, 1.15, .28]] }),
  'turkish-crescent': item(crescent, { how: 'stand', at: [-.06, .6, .3], hands: [[-.06, 1.34, .3], [-.06, 1.05, .3]], elbows: [[-1, -.6, .2], [1, -.6, .3]] }),
  typewriter: item(typewriter, { how: 'sit', at: [0, 0, .5], turn: [0, PI, 0], hands: [[-.07, .77, .345], [.07, .77, .345]] }),
  'pipe-and-tabor': item(piper, { how: 'stand', at: [.2, .4, .33], hands: [[-.03, 1.2, .43], [.09, 1.34, .3]], elbows: [[-1, -.6, .1], [1, -.5, .1]] }),
};
