// The person who plays: a plain wooden figure, so that an instrument has its true size beside a body. Units are meters, the figure looks to +z, and the floor is y = 0.
import { ball, bar, box, cyl, group, at, turn, T } from '../../core/kit.js';
import { skin } from './shapes.js';
/** Where the body is, for a person of 1.72 m on a chair of 0.46 m, and for the same person on both feet. Right is -x, because the figure looks at the viewer. */
export const BODY = {
  sit: { mouth: [0, 1.215, .135], chin: [0, 1.165, .1], shoulder: .185, shoulderY: 1.045, hip: .5, lap: [0, .6, .22], knee: [.13, .5, .42], foot: [.14, 0, .42], chair: .46 },
  stand: { mouth: [0, 1.555, .105], chin: [0, 1.505, .07], shoulder: .185, shoulderY: 1.385, hip: .84, lap: [0, .95, .12], knee: [.1, .48, .03], foot: [.11, 0, .03], chair: null },
};
const UPPER = .29, LOWER = .3; // arm and forearm with the hand
/** The clothes of the time, for a player on a stage. A choir, a jazz band and a pop group of today have others: see dressOf(). */
export const DRESS = ['doublet', 'coat', 'tails', 'suit'];
/** What the players of a year wear: a ruff and wide breeches, then a long coat and a wig, then tails. kind: the kind of the ensemble, because a dance band wears a suit. */
export const dressOf = (year, kind = '') => (/rock|electronic|studio/.test(kind) ? null : /jazz/.test(kind) ? 'suit' : year < 1640 ? 'doublet' : year < 1795 ? 'coat' : 'tails');
/** The elbow of an arm from the shoulder s to the hand h. out: where the elbow points. */
export function elbow(s, h, out) {
  const S = new T.Vector3(...s), H = new T.Vector3(...h), d = H.clone().sub(S), l = Math.min(d.length(), (UPPER + LOWER) * .999); d.normalize(); const a = (UPPER ** 2 - LOWER ** 2 + l * l) / (2 * l), q = Math.sqrt(Math.max(0, UPPER ** 2 - a * a)), o = new T.Vector3(...out); o.addScaledVector(d, -o.dot(d)).normalize();
  return S.addScaledVector(d, a).addScaledVector(o, q);
}
/**
 * A player. how: 'sit' or 'stand'. hands: [right hand, left hand], each [x, y, z]; without them the arms hang down or rest on the knees. turnHead: radians to the left.
 * elbows: where each elbow points. knees: how far each knee is from the middle, more for a player with a cello between them. dress: the clothes, one of DRESS. few: a figure with few triangles, for a choir of hundreds. Returns an object with one material for each surface, ready for paint().
 */
export function person(how = 'sit', { hands = [], turnHead = 0, tilt = 0, elbows = [[-.7, -1, -.2], [.7, -1, -.2]], cloth = .2, skin: tone = .8, chair = true, few = false, knees, dress } = {}) {
  const B = knees ? { ...BODY[how], knee: [knees, BODY[how].knee[1], BODY[how].knee[2] - knees * .25], foot: [knees * .95, 0, BODY[how].foot[2] - knees * .1] } : BODY[how], g = group(), wear = { tone: cloth }, bare = { tone }, up = B.shoulderY, low = B.hip, N = few ? 6 : 12, ring = (y, w, d, z = 0) => Array.from({ length: N }, (_, i) => { const a = i / N * 2 * Math.PI; return [Math.sin(a) * w, y, Math.cos(a) * d + z]; });
  g.add(skin([ring(low - .06, .15, .11), ring(low + .06, .165, .12), ring(low + (up - low) * .5, .15, .105, .005), ring(up - .1, .185, .115, .005), ring(up - .015, .17, .085), ring(up + .035, .07, .06, .005)], wear, { around: true, ends: true, flip: true }));
  g.add(at(cyl(.052, .048, .09, bare, 12), 0, up + .02, .005)); const head = turn(at(ball(1, bare, few ? 8 : 16), 0, 0, 0), tilt, turnHead, 0); head.scale.set(.076, .112, .096); g.add(at(head, 0, B.mouth[1] + .045, .035));
  const shin = dress === 'coat' || dress === 'doublet' ? { tone: .86 } : wear; if (dress && !few) g.add(clothes(dress, how, B, wear));
  for (const s of [-1, 1]) {
    const hip = [s * .085, low, .02], knee = [s * B.knee[0], B.knee[1], B.knee[2]], foot = [s * B.foot[0], .05, B.foot[2]]; g.add(...[bar(hip, knee, .062, wear, few ? 5 : 10), !few && at(ball(.06, wear, 10), ...knee), bar(knee, foot, .045, shin, few ? 5 : 10), at(box(.085, .06, .24, { tone: cloth * .5 }), foot[0], 0, foot[2] + .05)].filter(Boolean));
    const i = s < 0 ? 0 : 1, S = [s * B.shoulder, up - .03, 0], H = hands[i] || (how === 'sit' ? [s * .13, .56, .36] : [s * .24, low - .06, .05]), E = elbow(S, H, elbows[i]); g.add(few ? group() : group(at(ball(.052, wear, 10), ...S), at(ball(.04, wear, 8), ...E.toArray())), bar(S, E.toArray(), .042, wear, few ? 4 : 8), bar(E.toArray(), H, .032, wear, 8), at(ball(.04, bare, 10), ...H));
  }
  if (B.chair && chair) { const wood = { tone: .45 }; g.add(at(box(.4, .025, .4, wood), 0, B.chair - .05, 0), ...[[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]].map(([x, z]) => at(cyl(.012, .012, z < 0 ? .84 : B.chair - .05, wood, 6), x, 0, z)), at(box(.38, .12, .02, wood), 0, .7, -.18)); }
  return g;
}
/** What the clothes of a time add to the plain figure. The rest of the body shows the color of the cloth. */
function clothes(dress, how, B, wear) {
  const up = B.shoulderY, low = B.hip, sits = how === 'sit', white = { tone: .97 }, both = f => [-1, 1].map(f), hip = s => [s * .085, low, .02], knee = s => [s * B.knee[0], B.knee[1], B.knee[2]], along = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const oval = (r, hint, x, y, z, n = 12) => { const o = ball(1, hint, n); o.scale.set(...r); return at(o, x, y, z); };
  if (dress === 'doublet') return group(at(turn(cyl(.105, .115, .034, white, 18), .12, 0, 0), 0, up + .035, .012), cyl0(.2, .16, .09, wear, low + (sits ? .045 : -.02)), ...both(s => bar(along(hip(s), knee(s), sits ? .22 : .02), along(hip(s), knee(s), sits ? .7 : .55), sits ? .088 : .1, { tone: wear.tone * .72 }, 12)));
  if (dress === 'coat') return group( // a wig with a tail, a lace at the neck, and skirts that reach the knees
    oval([.09, .1, .1], white, 0, B.mouth[1] + .085, .005, 14), ...both(s => oval([.03, .055, .04], white, s * .082, B.mouth[1] + .02, .015, 8)), bar([0, B.mouth[1] + .06, -.09], [0, up - .12, -.13], .018, white, 6), at(box(.07, .13, .02, white), 0, up - .12, .098),
    ...(sits ? [...both(s => bar(along(hip(s), knee(s), .05), along(hip(s), knee(s), .82), .082, wear, 10)), at(box(.38, .42, .03, wear), 0, .1, -.215)] : [cyl0(.25, .165, .44, wear, low - .4)]));
  const front = (w, h, y) => at(turn(box(w, h, .012, white), sits ? .04 : .03, 0, 0), 0, y, .108), dark = { tone: Math.min(wear.tone, .2) };
  if (dress === 'suit') return group(front(.075, .17, up - .19), at(box(.022, .16, .01, dark), 0, up - .185, .118));
  return group(front(.12, .25, up - .28), at(box(.08, .026, .02, white), 0, up - .008, .088), ...both(s => (sits ? at(box(.1, .44, .015, wear), s * .075, .06, -.205) : at(turn(box(.12, .46, .015, wear), -.06, 0, s * -.05), s * .07, low - .4, -.12))));
}
/** A skirt: a wide ring below, a narrow one above. */
const cyl0 = (r0, r1, high, hint, y) => { const o = at(cyl(r0, r1, high, hint, 16), 0, y, .005); o.scale.z = .8; return o; };
/** A music stand with an open part. */
export function stand(high = 1.02) { const dark = { tone: .12 }; return group(cyl(.008, .008, high, dark, 6), ...[0, 1, 2].map(i => bar([0, .12, 0], [Math.sin(i * 2.094) * .22, 0, Math.cos(i * 2.094) * .22], .006, dark, 5)), at(turn(group(box(.46, .3, .006, { tone: .97 }), at(box(.47, .02, .04, dark), 0, -.01, .015)), -.42, 0, 0), 0, high, .02)); }
