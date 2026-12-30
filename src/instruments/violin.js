// Violin, after the usual full size of today. Measures in millimeters.
import { midi } from '../core/music.js';
import { violins } from './build/violins.js';
export const meta = {
  id: 'violin', name: 'Violin',
  caption: 'The violin in its parts. Press a key or a letter: the bow moves, and the string shows its wave.',
  view: { target: [0, .1, .06], height: .62 },
};
export const plan = { kind: 'violin', body: 355, upper: 168, waist: 112, lower: 208, hole: [68, 43], ribs: 31, arch: 15.5, stop: 195, string: 328, bridge: 33, feet: 41, spread: 34, round: 42, nut: 24, nutY: -5, board: 270, boardEnd: 42, clear: 4.5, head: 106, eye: 42, gauge: [.42, .15], chin: true, tuners: 1, stroke: 2.2, bow: 745, tuning: ['G3', 'D4', 'A4', 'E5'].map(midi), high: midi('A7'), middle: midi('A4') };
export default k => { const { parts, play, dims } = violins(k, plan); return Object.assign(k.assembly({ id: 'violin', name: meta.name, parts, dims }), { play }); };
