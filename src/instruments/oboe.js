// Oboe with the conservatoire system. Measures in millimeters along the wood, from the top (0) to the end of the bell (590).
// The places of the holes and keys and the outline were measured on a straight front view of a modern oboe (Howarth S40c) and set to a body of 590 mm: 64 cm with the reed. A second maker (Loree) puts the finger holes at the same places within 3 mm.
import { oboes } from './build/doublereeds.js';
export const meta = { id: 'oboe', name: 'Oboe', caption: 'A narrow cone of black wood with a small double reed. Play it: the keys move, and the air column shows its wave.', view: {} };
export const plan = {
  shift: 0, long: 590, from: 0, joints: [236, 467], tenons: [7.4, 9.6], spread: 1, wave: .024, lies: { mid: 270, high: 26.3, lean: -.0064 }, dims: [.65, .055, .05],
  outer: [[0, 5.1], [1.2, 5.6], [3, 6.9], [4.6, 8.9], [6.4, 11.2], [8.4, 12.4], [11, 12.9], [13.4, 12.8], [14.4, 11.6], [15.4, 10.4], [16.6, 10.3], [17.6, 11], [18.6, 10.9], [19.6, 10], [21, 9.9], [236, 11.2], [236.1, 11.7], [330, 12.6], [467, 13.6], [467.1, 13.9], [500, 14.1], [520, 14.8], [540, 16], [555, 17.1], [565, 18.1], [569.6, 18.7], [572.4, 20.2], [574, 22.6], [575.4, 24], [577.4, 24.3], [580, 23.7], [583, 22.5], [586, 20.4], [588.4, 17.8], [590, 16.4]],
  bore: [[0, 3.4], [21.8, 3.4], [22, 2.05], [236, 4.5], [467, 7.6], [480, 9.2], [530, 12.2], [560, 15.4], [574, 17.8], [581, 18.2], [586, 17], [590, 15.4]],
  holes: { oct3: 26.5, oct2: 82.5, oct1: 96, tr1: 114, tr2: 124.5, L1: 133, c5: 151, L2: 165, b4: 181.5, L3: 196.5, g4: 227, R1: 256.5, f4: 273, R2: 289.5, f: 306, R3: 318.5, eb: 356.5, c: 386.5, cis: 419.5, b: 454, bes: 491.5 },
  rods: { left: 13.8, low: 13.8, right: 16.2, octave: 12.3, big: 14.4 }, trill: 42, away: 0,
  reed: { tip: -51, scrape: -40, throat: -26, end: -20, foot: -7, wide: 7, waist: 4.8, gap: .55, thick: .45 },
  out: { reed: [-108, 0, 0], foot: [-70, 0, 0] },
  bellNote: 'Ends the cone. It shapes only the lowest notes.', littleNote: 'G sharp, and two long levers that close the last holes for low B and B flat.',
};
export default k => { const { parts, play, dims } = oboes(k, plan); return Object.assign(k.assembly({ id: 'oboe', name: meta.name, parts, dims }), { play }); };
