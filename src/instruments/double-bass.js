// Double bass of orchestra size. The strings, the bow and the ribs are the usual ones of today, the body has the length and the widths of a French bass of the 18th century in the Metropolitan Museum of Art. Measures in millimeters.
import { midi } from '../core/music.js';
import { violins } from './build/violins.js';
export const meta = {
  id: 'double-bass', name: 'Double bass',
  caption: 'The double bass in its parts. Its shoulders slope, its flat back is bent, and gears hold the strings.',
  view: { target: [0, .3, .15], height: 1.95 },
};
export const plan = { kind: 'bass', body: 1125, upper: 530, waist: 357, lower: 658, hole: [214, 157], slope: 40, bend: [300, 62], ribs: 225, arch: 42, edge: 7, over: 6, stop: 600, string: 1050, bridge: 158, feet: 150, spread: 84, round: 92, nut: 44, nutY: -34, board: 865, boardEnd: 92, clear: 11, neck: 27, head: 292, eye: 104, throat: 27, gauge: [1.5, .75], bevel: true, machines: true, endpin: 210, pinWidth: 11, step: 175, stroke: 1.4, bow: 690, bowSize: 1.42, tuning: ['E1', 'A1', 'D2', 'G2'].map(midi), high: midi('G4'), middle: midi('G2') };
export default k => { const { parts, play, dims } = violins(k, plan); return Object.assign(k.assembly({ id: 'double-bass', name: meta.name, parts, dims }), { play }); };
