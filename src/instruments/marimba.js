// Concert marimba with 5 octaves, C2 to C7. Measures in millimeters.
// Outer size 250 x 106 x 86 to 100 cm and a longest bar of about 580 mm after the Vienna Symphonic Library, bars 41 to 72 wide and 20 to 24 thick after the maker's data of a YM-5100A.
// The tubes are calculated: a quarter of the wave. The depth of the arches is calculated too (see archFor), with 4600 m/s for rosewood as an estimate; the same beam calculation puts the still points at 17.5 to 21.8 percent. The line of the front arch is drawn after photos.
import { M, shade } from '../core/materials.js';
import { hz, midi } from '../core/music.js';
import { quarter, table } from './build/bars.js';

export const meta = {
  id: 'marimba', name: 'Marimba',
  caption: 'Wide rosewood bars over long tubes. Press a key or a letter: a soft mallet strikes, the bar bends, and the air in its tube swings along.',
  view: {},
};
const PALE = shade(M.maple, -.04), cm = v => Math.round(v / 10);
export default k => {
  const { part, tip, play, dims } = table({
    low: midi('C2'), high: midi('C7'), middle: midi('C4'), long: [585, 190], wide: [74, 41], thick: [24, 20], gap: 9.5, lap: [.2, 0], top: 900, lift: 37, still: [.175, .218], bars: shade(M.rosewood, .12), arch: { power: 6, wide: .27, speed: 4600, factor: .93 }, hole: 3.6, cord: 2.6,
    room: [20, 20], rail: { high: 92, hint: PALE }, block: { high: 120, thick: 36, hint: PALE }, base: { high: 74, wide: 46, hint: PALE }, iron: shade(M.iron, -.12), wheel: 50, stand: [360, 150], braces: [-1, 1],
    // The arch of the back row: from the middle on the tubes grow again, but only for the eye.
    tube: { r: [36, 20], gap: 16, hint: M.brass, foot: 112, show: s => 235 + 370 * Math.max(0, (s - .5) / .5) ** 1.7 }, head: { stick: 385, r: 17, hint: M.felt, yarn: true, thin: 4 }, hands: 4, fade: 3.5,
    say: (q, t) => `The ${Math.round(q.L)} mm bar swings ${Math.round(hz(q.n))} times in a second. ${t.fold ? `A quarter of the wave in air is ${cm(quarter(q.n))} cm, more than the room below, so its tube is folded.` : t.show > t.long + 5 ? `Only the upper ${cm(t.long)} cm of its tube work, down to the stopper. The rest is for the eye.` : `Its tube holds a quarter of the wave in air: ${cm(quarter(q.n))} cm.`}`,
  });
  const parts = [
    { name: 'Front bars', note: 'They have the notes of the white piano keys. The low bars are long, wide and thin in the middle.', node: part.bars[0], explode: [0, .46, .1] },
    { name: 'Back bars', note: 'They have the notes of the black piano keys. They reach over the ends of the front bars.', node: part.bars[1], explode: [0, .56, -.2] },
    { name: 'Lowest bar', note: 'Here it lies on its side and shows its arch. Most of the wood in the middle is gone.', node: part.low, bend: tip, explode: [0, .02, .85] },
    { name: 'Cords', note: 'They run through the holes of all bars, at the two places where a bar hardly moves.', node: part.cords, explode: [0, .32, 0] },
    { name: 'Posts', note: 'They carry the cords and keep the bars apart.', node: part.posts, explode: [0, .18, 0] },
    { name: 'Rails', note: 'Four wooden rails carry the posts.', node: part.rails, explode: [0, -.04, 0] },
    { name: 'End blocks', note: 'They join the four rails and rest on the legs.', node: part.blocks, explode: [0, -.16, 0] },
    { name: 'Front tubes', note: 'Each tube is open at the top and closed at the bottom. Low notes need long tubes.', node: part.tubes[0], explode: [0, -.66, .5] },
    { name: 'Folded tubes', note: 'The lowest nine notes need more length than there is above the floor. Their tubes turn up again.', node: part.bent, explode: [0, -.52, .12] },
    { name: 'Back tubes', note: 'At the high end they are longer than their notes need, so that the row makes an arch.', node: part.tubes[1], explode: [0, -.62, -.1] },
    { name: 'False tubes', note: 'They fill the gaps where there is no bar. A lid closes them, so they make no sound.', node: part.fake, explode: [0, -.56, -.26] },
    { name: 'Stoppers', note: 'They close the tubes inside. Their place sets the note, whatever the tube looks like from outside.', node: part.stops[1], on: 'Back tubes', explode: [0, 0, .22] },
    { name: 'Folded stoppers', note: 'They close the folded tubes at the end that turns up.', node: part.caps, on: 'Folded tubes', explode: [0, .09, 0], n: 12, call: false },
    { name: 'Front stoppers', note: 'They close the tubes of the front row.', node: part.stops[0], on: 'Front tubes', explode: [0, -.08, 0], n: 12, call: false },
    { name: 'Stand', note: 'Two pairs of legs that slide, with one long bar between them.', node: part.stand, explode: [0, -.62, 0], n: 13 },
    { name: 'Wheels', note: 'They carry about 100 kg.', node: part.wheels, on: 'Stand', explode: [0, -.12, 0], n: 14 },
    { name: 'Mallets', note: 'Two for each hand. Yarn around a rubber ball makes the stroke soft.', node: part.mallets, aim: part.mallets.children[0], explode: [0, .76, .4], n: 15 },
  ];
  return Object.assign(k.assembly({ id: 'marimba', name: meta.name, parts, dims }), { play });
};
