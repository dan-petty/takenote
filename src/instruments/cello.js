// Cello of full size. The body length, the stop and the string length are the usual ones of today, the widths are those of a Venetian cello of 1734. Measures in millimeters.
import { midi } from '../core/music.js';
import { violins } from './build/violins.js';
export const meta = {
  id: 'cello', name: 'Cello',
  caption: 'The cello in its parts. Its strings are twice as long as those of a violin, so the hand must travel far.',
  view: { target: [0, .2, .1], height: 1.25 },
};
export const plan = { kind: 'cello', body: 755, upper: 343, waist: 230, lower: 440, hole: [128, 99], ribs: 118, arch: 27, edge: 5, over: 4, stop: 408, string: 690, bridge: 92, feet: 90, spread: 47, round: 62, nut: 32, nutY: -40, board: 580, boardEnd: 64, clear: 7, neck: 23, head: 205, eye: 72, throat: 18, gauge: [.95, .45], bevel: true, tuners: 4, endpin: 260, pinWidth: 10, stroke: 1.6, bow: 720, bowSize: 1.2, tuning: ['C2', 'G2', 'D3', 'A3'].map(midi), high: midi('A5'), middle: midi('D3') };
export default k => { const { parts, play, dims } = violins(k, plan); return Object.assign(k.assembly({ id: 'cello', name: meta.name, parts, dims }), { play }); };
