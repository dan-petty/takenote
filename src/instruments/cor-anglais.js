// English horn, a fifth below the oboe. Measures in millimeters along the wood, from the top (0) to the end of the bell (789).
// The places of the holes and keys and the outline were measured on a straight front view of a modern English horn (Howarth XL). Its length comes from a photo that shows an English horn beside an oboe, at the scale of that oboe (590 mm without its reed).
// Three fingers cannot reach their holes: L1f, L3f and R1f are the plates where they press.
import { oboes } from './build/doublereeds.js';
export const meta = { id: 'cor-anglais', name: 'English horn', caption: 'The oboe grown long, with a bent crook and a bell like a pear. The keys are those of the oboe, and each note sounds a fifth lower.', view: {} };
export const plan = {
  shift: -7, long: 789, from: 0, joints: [330, 683], tenons: [8.3, 10.9], spread: 1.3, wave: .028, lies: { mid: 345, high: 35.7, lean: -.0159 }, dims: [.89, .07, .06],
  outer: [[0, 6.1], [2, 6.5], [4, 8.9], [6, 10.8], [8, 12.2], [10, 13.2], [12.4, 13.7], [17, 13.6], [18.2, 12.9], [19.2, 11.6], [20.4, 10.9], [22, 10.9], [23.4, 11.9], [24.4, 11.9], [25.6, 11], [60, 11], [330, 13.3], [330.1, 13.8], [500, 14.6], [683, 15.4], [683.1, 15.7], [704, 15.7], [712, 16.6], [720, 18.4], [727, 21.4], [735, 24.7], [743, 27.5], [751, 29], [758, 29.2], [765, 28.3], [771, 26.5], [777, 24], [782, 21.5], [784, 20.7], [789, 20.6]],
  bore: [[0, 5.2], [19, 5.2], [19.2, 2.9], [330, 6.4], [683, 10.4], [702, 11], [725, 15.6], [742, 20], [757, 21.4], [772, 18.6], [782, 16], [789, 15.6]], bellRing: [[784.6, 20.4], [785, 21.4], [788.6, 21.6], [789.5, 20.4], [789.5, 15.8]],
  holes: { oct3: 28, oct2: 84, oct1: 117, tr1: 155, tr2: 169, L1: 180, L1f: 205, c5: 191.5, L2: 231, b4: 251, L3: 282, L3f: 261, g4: 315.5, R1: 357, R1f: 399, f4: 411.5, R2: 424, f: 441.5, R3: 457, eb: 510, c: 556, cis: 617, b: 662 },
  rods: { left: 15, low: 15.4, right: 16, octave: 12.8, big: 15.2 }, trill: 82, away: 52,
  reed: { tip: -55, scrape: -43, throat: -27, end: -19, foot: -11, wide: 8, waist: 5.2, gap: .6, thick: .5 }, crook: { straight: 20, bend: .52, round: 60, last: 6, foot: 19 },
  out: { reed: [-156, -28, 0], foot: [-108, 0, 0] },
  bellNote: 'Hollow like a pear, with a small mouth. It covers the tone of the lowest notes.', littleNote: 'G sharp, and a long lever that closes the last hole for the lowest note.',
};
export default k => { const { parts, play, dims } = oboes(k, plan); return Object.assign(k.assembly({ id: 'cor-anglais', name: meta.name, parts, dims }), { play }); };
