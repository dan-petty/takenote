// Left and right. In a room each ear hears each player, and a sound in one ear only is tiring. So nobody sits farther out than SIDE, and all who play together are as strong on the left as on the right. No browser code, so that node can test it.

/** The farthest seat: 0 is the middle, and 1 would be all in one ear. Here the near ear gets three quarters of the power and the other one a quarter, so 4.8 dB less. */
export const SIDE = 1 / 3;
/** How loud each ear gets a sound from this place, [left, right], beside one from the middle. Both powers together are always the same. */
export const ears = pan => [Math.cos, Math.sin].map(f => Math.SQRT2 * f((pan + 1) * Math.PI / 4));
/** What the right ear gets more than the left one, as a part of the power: -.5 to .5 between the farthest seats. And the seat for it. */
const lean = pan => Math.sin(Math.PI / 2 * pan), seat = by => Math.asin(by) * 2 / Math.PI;

/**
 * The balance of all who play together. list: [{ pan, spread, sum }], for each note or for each player. Only what one hears belongs in it, so those who play are in balance, and not a band that is silent. sum: its power over all of its time. spread: how far the players of a part sit from its middle.
 * Returns { mid, less } for seated(). All seats move by the same part of the power, so that both sides get the same. When somebody then sits beyond SIDE, all come nearer to the middle together. So the order stays as on the stage, who is much louder than the others sits nearest to the middle, and one player alone sits in it.
 */
export function balance(list) {
  const all = list.reduce((a, n) => a + n.sum, 0), mid = all ? list.reduce((a, n) => a + n.sum * lean(n.pan), 0) / all : 0;
  return { mid, less: lean(SIDE) / list.reduce((top, { pan, spread = 0 }) => Math.max(top, lean(pan + spread) - mid, mid - lean(pan - spread)), lean(SIDE)) };
}
/** The seat in this balance of somebody who sits here on the stage: { pan, spread }. Who comes in when nobody may move any more, and has no part in the balance, still sits no farther out than SIDE. */
export function seated({ pan, spread = 0 }, { mid, less }) { const [a, own, b] = [pan - spread, pan, pan + spread].map(p => Math.max(-SIDE, Math.min(SIDE, seat(less * (lean(p) - mid))))); return { pan: own, spread: Math.min(own - a, b - own) }; }
