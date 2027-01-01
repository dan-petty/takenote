// The arms of the MetroGnome: armAt() for the right one, an upper arm, a forearm, and the staff that goes on from it, grounded() for the same arm while the staff stands beside him, and reach() for the left one. No imports, so that node can test it. build/gnome.js draws it.
// After the rules of Karl W. Gehrkens, Essentials in Conducting (1919), chapter 3, https://www.gutenberg.org/ebooks/22392: the elbow stays well away from the body, the wrist is loose, the whole arm moves in the first beat, and mostly the forearm and the wrist in the others.
// Units are meters for a gnome of about one meter. He looks to +z, so his right side is -x.
/** From the shoulder to the elbow, from there to the hand, from the hand to the point of the staff that is his baton, and from the hand back to its lower end. From end to end the staff is about as long as he is tall without his hat, and most of it is in front of the hand, so that one sees the beat from far away. */
export const SHOULDER = [-.13, .39, .03], UPPER = .18, FORE = .2, BATON = .9, HEEL = .14;
/** So high over the ground the point of the staff is at each beat. */
const LOW = .12;
/** Where his left hand rests: on his hip. */
export const LEFT = [.21, .227, .086];
/** The outline around his body and his clothes from the floor to the neck, as [radius, height]. The arm must stay outside. */
export const BODY = [[0, 0], [.215, 0], [.232, .025], [.222, .1], [.185, .24], [.155, .36], [.118, .43], [.06, .46], [0, .46]];
/**
 * The joints for a place of core/beat.js: { elbow, hand, tip }, each [x, y, z]. The place is [x, y]: x to the right of the conductor, y up, and the first beat falls to y = 0. Only here a place gets its size in meters: when the point is where comes from beat.js, whatever the staff is.
 * It begins at the elbow, which hangs beside the body and moves little: it rises with the staff and when the staff goes far to a side, and it comes forward when the staff goes out. A long lever needs little from the arm: the forearm and the wrist turn it, and the hand goes only a fifth of the way of the point.
 * A fist holds a handle at an angle to the forearm. So the lower end of the staff has its place under the forearm, and near the beat the wrist lets the point fall.
 * lead: so far the wrist is ahead of the point, in radians, as swings() of acting.js says it: the hand goes up first while the staff still hangs behind it, and it is down first and the point falls last. Of the point itself this changes only how far in front of him it is, and that a little.
 * Forearm and staff have one length together, which says how far in front of him the point is: far when the staff lies low, near when it stands up. There is nothing to choose in this sum, so no joint can jump or turn over.
 */
export function armAt([x, y], lead = 0) {
  const lift = .76 + .36 * y + .2 * x * x, out = .25 + .2 * x - .15 * y, side = UPPER * Math.sin(lift), elbow = [SHOULDER[0] - side * Math.cos(out), SHOULDER[1] - UPPER * Math.cos(lift), SHOULDER[2] + side * Math.sin(out)];
  const bend = .47 + .15 * Math.tanh((y - .2) / .3) - lead, far = Math.sqrt(FORE ** 2 + BATON ** 2 + 2 * FORE * BATON * Math.cos(bend)); // from the elbow to the point
  const high = 1.15 * y / (y > 0 ? 1 + .47 * y : 1 - 20 * y); // a loud first beat goes not much higher than his hat, and below the beats there is only the way into the rest, just above the ground
  const dx = -.94 - .385 * x + .13 * y - elbow[0], dy = LOW + high - elbow[1], dz = Math.sqrt(far ** 2 - dx * dx - dy * dy), flat = Math.hypot(dx, dz);
  const dip = Math.asin(BATON * Math.sin(bend) / far), along = FORE * Math.cos(dip) / far, below = FORE * Math.sin(dip) / far, level = along + below * dy / flat; // the hand is a little below the straight line from the elbow to the point
  return { elbow, hand: [elbow[0] + dx * level, elbow[1] + dy * along - flat * below, elbow[2] + dz * level], tip: [elbow[0] + dx, elbow[1] + dy, elbow[2] + dz] };
}
const unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, toward = (a, b) => unit(b.map((v, i) => v - a[i])), /** From one direction to another, t from 0 to 1. */ arc = (a, b, t) => { const w = Math.acos(Math.min(1, Math.max(-1, a.reduce((s, v, i) => s + v * b[i], 0)))), k = Math.sin(w); return k < 1e-4 ? a : a.map((v, i) => (v * Math.sin((1 - t) * w) + b[i] * Math.sin(t * w)) / k); };
/** Where the staff stands while he waits, [x, z]: its foot beside his boot, or beside his hip when he sits on an edge. Which way it goes up from there, a little away from his hat, and how high his hand is on it. */
export const FOOT = [-.23, .127], SEAT = [-.27, -.005], UP = [-.07, 1, .03], HIGH = .3;
/**
 * The same arm while the staff stands on the ground at his side. was: what armAt() gave. by: 0 = exactly that, for the beat; 1 = it stands; between them he takes it up or puts it down. shoulder: where his shoulder is now, for his body moves and the staff does not. foot, ground: where it stands, and how high the ground is there.
 * Returns the three joints and `slide`: how far the hand has gone up along the wood.
 */
export function grounded(was, by, shoulder = SHOULDER, foot = FOOT, ground = 0) {
  if (!by) return { ...was, slide: 0 }; const mix = (a, b) => a.map((v, i) => v + (b[i] - v) * by), up = unit(UP), rise = Math.max(HIGH, ground + HEEL + .05) - ground, slide = by * (rise / up[1] - HEEL - .004);
  const hand = mix(was.hand, [foot[0] + up[0] / up[1] * rise, ground + rise, foot[1] + up[2] / up[1] * rise]); hand[1] += .24 * by * (1 - by); // he lifts it a little, so its lower end comes down from above
  const way = unit(mix(unit(was.tip.map((v, i) => v - was.hand[i])), up)), bent = mix(was.elbow, reach(shoulder, hand, [-.75, -.5, -.6]).elbow), fore = unit(bent.map((v, i) => v - hand[i]));
  return { elbow: hand.map((v, i) => v + FORE * fore[i]), hand, tip: hand.map((v, i) => v + (BATON - slide) * way[i]), slide };
}
/** He holds the staff out to the visitor, the handle first: where his hand is, and where the point of the staff goes from there, up and outside of his arm to the back. It is aslant, so that the visitor sees how long it is. */
export const OFFER = { hand: [-.27, .44, .33], way: unit([-.45, .5, -.7]) };
/** On the way there its point goes up over his hand, so that its lower end goes down in front of him and not through his coat. */
const OVER = unit([-.3, .9, .3]), AWAY = [-.05, 0, .06];
/**
 * The staff turned round in his hand, after grounded(). flip: 0 = its point is in front. 1 = its thick end is, exactly where the point was, so he can strike with it as with a hammer. In the middle he holds it by its middle, out to the visitor. The hand goes along the wood, and its far end goes around him and not through him.
 * Returns the joints, slide, and `wood`: which way the point of the staff goes from his hand. His fist stays in front of his arm.
 */
export function swung(was, flip, shoulder = SHOULDER) {
  const front = toward(was.hand, was.tip); if (!flip) return { ...was, wood: front }; const back = front.map(v => -v), by = Math.sin(Math.PI * flip), free = Math.sin(2 * Math.PI * flip) ** 2, hand = was.hand.map((v, i) => v + (OFFER.hand[i] - v) * by + AWAY[i] * free), bent = reach(shoulder, hand, [-.75, -.5, -.6]).elbow.map((v, i) => was.elbow[i] + (v - was.elbow[i]) * by), fore = toward(hand, bent);
  const t = 2 * flip, wood = t < 1 ? arc(arc(front, OVER, t), arc(OVER, OFFER.way, t), t) : arc(OFFER.way, back, t - 1), fist = arc(front, OFFER.way.map(v => -v), by); return { elbow: hand.map((v, i) => v + FORE * fore[i]), hand, tip: hand.map((v, i) => v + BATON * fist[i]), wood, slide: was.slide + (BATON - HEEL) * flip * flip * (3 - 2 * flip) };
}
/**
 * An arm whose hand goes to a place: { elbow, hand }. from: its shoulder. to: where the hand should be; it stops on the way to what is too far or too near for it. pole: the side to which the elbow points, here out, down and back for the left arm.
 */
export function reach(from, to, pole = [.8, -.55, -.5]) {
  const by = to.map((v, i) => v - from[i]), l = Math.hypot(...by) || 1e-6, n = by.map(v => v / l), d = Math.min(UPPER + FORE - 1e-4, Math.max(.07, l)), a = (UPPER ** 2 - FORE ** 2 + d * d) / (2 * d), h = Math.sqrt(UPPER ** 2 - a * a), dot = pole.reduce((s, v, i) => s + v * n[i], 0), side = pole.map((v, i) => v - dot * n[i]), k = h / Math.hypot(...side);
  return { elbow: from.map((v, i) => v + n[i] * a + side[i] * k), hand: from.map((v, i) => v + n[i] * d) };
}
