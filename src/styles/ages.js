// Each instrument in the technique of its own time. A part, or any parent of it, carries userData.era = 1 to 7, see core/ages.js. The sheet under everything is the gray sweep of the photograph of today.
import { AGES } from '../core/ages.js';
import studio from './studio.js'; import { roles } from './lib.js';
const ages = Object.fromEntries((await Promise.all(AGES.filter(a => a.style !== studio.id).map(async a => [a.era, (await import(`./${a.style}.js`)).default]))));
const ink = '#0c444f', second = '#eea6b2', third = '#c3c9b6', quiet = '#c3d0d2';
export default {
  ...studio, id: 'ages', name: 'Of its time', note: 'Each instrument in the drawing technique of its own time', ages, roles: roles(ink, studio.roles.sound.color, '#a8405c', '#fbfbfa'),
  uniforms: { ...studio.uniforms, uInk: ink, uFirst: '#2b7f8e', uThird: third, uSecond: second },
  css: { ...studio.css, paper: '#dcdddc', ink, soft: '#3f5a5f', second, third, quiet, ...Object.fromEntries(Object.entries(ages).filter(([, s]) => s.scheme !== studio.scheme).map(([era, s]) => [`letters-${era}`, s.css.ink])) }, // names on a dark sheet
};
