// Concert xylophone with 3 1/2 octaves, F4 to C8 as it sounds. Measures in millimeters.
// Outer size 138 x 75 x 80 to 95 cm, bars 40 wide and 23 thick after the maker's data of a YX-500R; bars 380 to 135 long after the Vienna Symphonic Library.
// The tubes are calculated: a quarter of the wave. The depth of the arches is calculated too (see archFor), with 4600 m/s for rosewood as an estimate.
// The maker calls the underside of a low xylophone bar wavy. The wave of this shape was found with a beam calculation: it gives a second tone 2.9 to 3.1 times as high as the first, and still points at 19.6 to 21.1 percent.
import { M, shade } from '../core/materials.js';
import { hz, midi, pretty } from '../core/music.js';
import { quarter, table } from './build/bars.js';

export const meta = {
  id: 'xylophone', name: 'Xylophone',
  caption: 'Wooden bars that lie like the keys of a piano. Press a key or a letter: a mallet strikes, the bar bends, and the air in the tube below swings along.',
  view: {},
};
const DARK = shade(M.walnut, -.08);
export default k => {
  const { part, tip, play, dims } = table({
    low: midi('F4'), high: midi('C8'), middle: midi('C6'), long: [380, 135], wide: [40, 40], thick: [23, 23], gap: 8.6, lap: [.16, 0], top: 870, lift: 32, bars: shade(M.rosewood, .18), still: [.196, .211], arch: { power: 10, wide: .29, hump: .4, speed: 4600, factor: .965 },
    room: [18, 22], rail: { high: 84, hint: DARK }, block: { high: 110, thick: 32, hint: DARK }, base: { high: 46, wide: 42, hint: shade(M.iron, -.12) }, iron: shade(M.iron, -.05), wheel: 46, stand: [205, 125], braces: [-1],
    tube: { r: [19, 15], gap: 16, hint: M.brass, foot: 200 }, head: { stick: 360, r: 14, hint: shade(M.plastic, .1), thin: 3.4 }, hands: 2, fade: 5,
    say: q => `The score shows ${pretty(q.n - 12)}, an octave lower. The ${Math.round(q.L)} mm bar swings ${Math.round(hz(q.n))} times in a second, and its tube holds a quarter of the wave in air: ${Math.round(quarter(q.n))} mm.`,
  });
  const parts = [
    { name: 'Front bars', note: 'They have the notes of the white piano keys. The underside of each bar is cut to its pitch.', node: part.bars[0], explode: [0, .34, .08] },
    { name: 'Back bars', note: 'They have the notes of the black piano keys, and they lie a little higher.', node: part.bars[1], explode: [0, .42, -.14] },
    { name: 'Lowest bar', note: 'Here it lies on its side and shows its cut. The cut lowers the pitch and puts the second tone in tune.', node: part.low, bend: tip, explode: [0, .06, .5] },
    { name: 'Cords', note: 'They run through the holes of all bars, at the two places where a bar hardly moves.', node: part.cords, explode: [0, .24, 0] },
    { name: 'Posts', note: 'They carry the cords and keep the bars apart.', node: part.posts, explode: [0, .14, 0] },
    { name: 'Rails', note: 'Four wooden rails carry the posts.', node: part.rails, explode: [0, .02, 0] },
    { name: 'End blocks', note: 'They join the four rails and rest on the legs.', node: part.blocks, explode: [0, -.08, 0] },
    { name: 'Front tubes', note: 'Each tube is open at the top and closed at the bottom. Its air swings with the bar above it.', node: part.tubes[0], explode: [0, -.5, .34] },
    { name: 'Back tubes', note: 'They do the same for the bars of the black keys.', node: part.tubes[1], explode: [0, -.54, -.06] },
    { name: 'Stoppers', note: 'They close the tubes at the bottom. Their place sets the note of the tube.', node: part.stops[0], on: 'Front tubes', explode: [0, -.07, 0], n: 10 },
    { name: 'Back stoppers', note: 'They close the tubes of the back row.', node: part.stops[1], on: 'Back tubes', explode: [0, -.07, 0], n: 10, call: false },
    { name: 'Stand', note: 'Two pairs of legs that slide, so that the height fits the player.', node: part.stand, explode: [0, -.44, 0], n: 11 },
    { name: 'Wheels', note: 'They bring the xylophone to its place on the stage.', node: part.wheels, on: 'Stand', explode: [0, -.08, 0], n: 12 },
    { name: 'Mallets', note: 'Thin sticks with small, hard heads.', node: part.mallets, aim: part.mallets.children[0], explode: [0, .56, .3], n: 13 },
  ];
  return Object.assign(k.assembly({ id: 'xylophone', name: meta.name, parts, dims }), { play });
};
