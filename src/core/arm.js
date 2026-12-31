// The arms of the MetroGnome: armAt() for the right one, an upper arm, a forearm, and the baton that goes on from it, and reach() for the left one. No imports, so that node can test it. build/gnome.js draws it.
// After the rules of Karl W. Gehrkens, Essentials in Conducting (1919), chapter 3, https://www.gutenberg.org/ebooks/22392: the elbow stays well away from the body, the wrist is loose, the whole arm moves in the first beat, and mostly the forearm and the wrist in the others.
// Units are meters for a gnome of about one meter. He looks to +z, so his right side is -x.
/** From the shoulder to the elbow, from there to the hand, and from the hand to the point of the baton. */
export const SHOULDER = [-.13, .39, .03], UPPER = .18, FORE = .2, BATON = .46;
/** Where his left hand rests: on his hip. */
export const LEFT = [.21, .227, .086];
/** The outline around his body and his clothes from the floor to the neck, as [radius, height]. The arm must stay outside. */
export const BODY = [[0, 0], [.215, 0], [.232, .025], [.222, .1], [.185, .24], [.155, .36], [.118, .43], [.06, .46], [0, .46]];
/**
 * The joints for a place of core/beat.js: { elbow, hand, tip }, each [x, y, z]. The place is [x, y]: x to the right of the conductor, y up, and the first beat falls to y = 0.
 * It begins at the elbow, which hangs beside the body and moves little: it rises with the baton, and it comes forward when the baton goes out. The wrist holds the baton a little above the line of the forearm, and lets it fall near the beat.
 * Forearm and baton are one long line, so its length says how far in front of him the point is: far when the baton lies low, near when it stands up. There is nothing to choose in this sum, so no joint can jump or turn over.
 */
export function armAt([x, y]) {
  const lift = .67 + .4 * y, out = .35 + .4 * x - .2 * y, side = UPPER * Math.sin(lift), elbow = [SHOULDER[0] - side * Math.cos(out), SHOULDER[1] - UPPER * Math.cos(lift), SHOULDER[2] + side * Math.sin(out)];
  const bend = .08 + .2 * Math.tanh((y - .2) / .3), far = Math.sqrt(FORE ** 2 + BATON ** 2 + 2 * FORE * BATON * Math.cos(bend)); // from the elbow to the point
  const dx = -.67 - .23 * x + .02 * y - elbow[0], dy = .19 + .56 * y / (1 + .22 * y) - elbow[1], dz = Math.sqrt(far ** 2 - dx * dx - dy * dy), flat = Math.hypot(dx, dz);
  const dip = Math.asin(BATON * Math.sin(bend) / far), along = FORE * Math.cos(dip) / far, below = FORE * Math.sin(dip) / far, level = along + below * dy / flat; // the hand is a little below the straight line from the elbow to the point
  return { elbow, hand: [elbow[0] + dx * level, elbow[1] + dy * along - flat * below, elbow[2] + dz * level], tip: [elbow[0] + dx, elbow[1] + dy, elbow[2] + dz] };
}
/**
 * An arm whose hand goes to a place: { elbow, hand }. from: its shoulder. to: where the hand should be; it stops on the way to what is too far or too near for it. pole: the side to which the elbow points, here out, down and back for the left arm.
 */
export function reach(from, to, pole = [.8, -.55, -.5]) {
  const by = to.map((v, i) => v - from[i]), l = Math.hypot(...by) || 1e-6, n = by.map(v => v / l), d = Math.min(UPPER + FORE - 1e-4, Math.max(.07, l)), a = (UPPER ** 2 - FORE ** 2 + d * d) / (2 * d), h = Math.sqrt(UPPER ** 2 - a * a), dot = pole.reduce((s, v, i) => s + v * n[i], 0), side = pole.map((v, i) => v - dot * n[i]), k = h / Math.hypot(...side);
  return { elbow: from.map((v, i) => v + n[i] * a + side[i] * k), hand: from.map((v, i) => v + n[i] * d) };
}
