// Viola da gamba, the bass viol, after an instrument made in Hamburg about 1700 that is now in the Victoria and Albert Museum. Measures in millimeters: its lengths and widths are read there, the rest is taken from its photos.
import { midi } from '../core/music.js';
import { violins } from './build/violins.js';
export const meta = {
  id: 'viola-da-gamba', name: 'Viola da gamba',
  caption: 'The viola da gamba in its parts. It has six strings and frets of gut, and the bow is held from below.',
  view: { target: [0, .2, .1], height: 1.2 },
};
export const plan = { kind: 'viol', body: 680, upper: 300, waist: 205, lower: 350, slope: 31, bend: [185, 34], ribs: 112, arch: 21, edge: 4.5, over: 1.2, stop: 360, string: 675, bridge: 80, feet: 98, spread: 77, round: 70, nut: 50, nutY: -12, board: 425, boardEnd: 75, boardThick: 5, clear: 6, neck: 24, head: 199, throat: 16, gauge: [1.05, .4], binding: true, frets: 7, stroke: 1.7, bow: 735, bowSize: 1.1, tuning: ['D2', 'G2', 'C3', 'E3', 'A3', 'D4'].map(midi), high: midi('D5'), middle: midi('D3') };
export default k => { const { parts, play, dims } = violins(k, plan); return Object.assign(k.assembly({ id: 'viola-da-gamba', name: meta.name, parts, dims }), { play }); };
