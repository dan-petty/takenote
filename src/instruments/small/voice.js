// Small models of the voices, for the stage, the field and the range. Units are meters. A voice has no body of its own, so each model is its singer, on the floor y = 0, with the face to +z.
// All are pieces of one set, as in a game of chess. A high voice is light, and a low voice is dark. The height, the foot and one ring tell the rest.
import { person } from '../build/player.js';

const white = { tone: .97 }, dark = { tone: .12 };
/** An open sheet of music in two hands. */
const sheet = k => k.at(k.turn(k.group(...[-1, 1].map(s => k.turn(k.at(k.box(.15, .23, .006, white), s * .075, 0, 0), 0, s * .22, 0))), -.75, 0, 0), 0, 1.06, .36), READS = [[-.16, 1.1, .3], [.16, 1.1, .3]];
/** high: the height. foot: the radius at the floor. tone: of the cloth. ring: [height, radius] of one ring around the body. hands: free hands, without them the singer has a sheet. how: a throat singer sits. more goes to person(). The Stage gives the sign of the time (dress). */
const singer = ({ high, tone, ring, hands, how = 'stand', held, ...more }) => ({ hold: { how: 'none' }, make: (k, { dress } = {}) => {
  const o = k.group(person(how, { cloth: tone, hands: hands || READS, ...more, dress: dress || more.dress }), !hands && sheet(k), held?.(k), ring && k.at(k.cyl(ring[1], ring[1], .035, tone > .5 ? dark : white, 28), 0, ring[0], 0)); o.scale.setScalar(high / 1.72); return k.group(o);
} });
/** A microphone in the right hand, at the mouth. */
const microphone = k => k.group(k.bar([-.05, 1.36, .21], [-.015, 1.51, .165], .014, dark, 8), k.at(k.ball(.03, { tone: .7 }, 10), -.01, 1.535, .16));
export default {
  soprano: singer({ high: 1.65, foot: .34, tone: .95 }),
  'mezzo-soprano': singer({ high: 1.68, foot: .32, tone: .78, ring: [1.07, .16], hands: [[-.44, 1.14, .32], [.42, 1.02, .24]] }),
  alto: singer({ high: 1.7, foot: .27, tone: .6, ring: [1.2, .165] }),
  countertenor: singer({ high: 1.76, foot: .22, tone: .88, ring: [1.07, .16], hands: [[-.46, 1.46, .3], [.46, 1.3, .3]] }),
  castrato: singer({ high: 1.9, foot: .32, tone: .82, dress: 'coat', hands: [[-.54, 1.4, .24], [.24, 1.0, .1]], elbows: [[-.4, -1, 0], [1, .1, -.5]] }),
  tenor: singer({ high: 1.75, foot: .2, tone: .42, dress: 'tails', hands: [[-.44, 1.12, .34], [.08, 1.27, .24]], elbows: [[-.4, -1, .1], [1, -.6, .1]] }),
  baritone: singer({ high: 1.8, foot: .22, tone: .3, dress: 'tails' }),
  'bass-baritone': singer({ high: 1.86, foot: .26, tone: .2, ring: [1.07, .16], hands: [[-.48, 1.16, .3], [.48, 1.16, .3]] }),
  bass: singer({ high: 1.88, foot: .3, tone: .1, dress: 'tails' }),
  'boy-soprano': singer({ high: 1.4, foot: .26, tone: .92, dress: 'doublet' }),
  choir: singer({ high: 1.7, tone: .32 }),
  'overtone-singing': singer({ high: 1.7, how: 'sit', foot: .34, tone: .5, ring: [.73, .165], hands: [[-.26, .5, .2], [.26, .5, .2]] }),
  beatboxing: singer({ high: 1.75, tone: .45, hands: [[-.045, 1.425, .19], [.4, 1.52, .26]], elbows: [[-1, -.7, 0], [.8, -1, .1]], held: microphone }),
};
