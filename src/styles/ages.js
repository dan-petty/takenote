// Each instrument in the technique of its own time. A part, or any parent of it, carries userData.era = 1 to 7, see core/ages.js. The sheet under everything is the photograph of today.
import { AGES } from '../core/ages.js';
import studio from './studio.js';
const ages = Object.fromEntries((await Promise.all(AGES.filter(a => a.style !== studio.id).map(async a => [a.era, (await import(`./${a.style}.js`)).default]))));
export default {
  ...studio, id: 'ages', name: 'Of its time', note: 'Each instrument in the drawing technique of its own time', ages,
  css: { ...studio.css, ink: '#1b1c1e', ...Object.fromEntries(Object.entries(ages).filter(([, s]) => s.scheme !== studio.scheme).map(([era, s]) => [`letters-${era}`, s.css.ink])) }, // names on a dark sheet
};
