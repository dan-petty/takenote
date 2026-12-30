// Viola after one that August Gemünder made in New York in 1893, now in the Metropolitan Museum of Art: body, widths, depth, strings and fingerboard are read there. Measures in millimeters.
import { midi } from '../core/music.js';
import { violins } from './build/violins.js';
export const meta = {
  id: 'viola', name: 'Viola',
  caption: 'The viola in its parts. It sounds a fifth below the violin, but its body is only a little larger.',
  view: { target: [0, .1, .06], height: .7 },
};
export const plan = { kind: 'violin', body: 401, upper: 193, waist: 125, lower: 240, hole: [78, 55], ribs: 40, arch: 18, edge: 4.3, stop: 216, string: 369, bridge: 38, feet: 47, spread: 37, round: 45, nut: 25, nutY: -7, board: 294, boardEnd: 46, clear: 5.5, head: 117, eye: 46, gauge: [.55, .2], chin: true, tuners: 1, stroke: 1.9, bow: 740, bowSize: 1.07, tuning: ['C3', 'G3', 'D4', 'A4'].map(midi), high: midi('A6'), middle: midi('D4') };
export default k => { const { parts, play, dims } = violins(k, plan); return Object.assign(k.assembly({ id: 'viola', name: meta.name, parts, dims }), { play }); };
