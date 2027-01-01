// Each instrument in the technique of its own time. A part, or any parent of it, carries userData.era = 1 to 7, see core/ages.js. The sheet under everything is the photograph of today, on a paper of old rose.
import { AGES } from '../core/ages.js';
import studio from './studio.js'; import { roles } from './lib.js';
const ages = Object.fromEntries((await Promise.all(AGES.filter(a => a.style !== studio.id).map(async a => [a.era, (await import(`./${a.style}.js`)).default]))));
const ink = '#0c444f', second = '#eea6b2';
export default {
  ...studio, id: 'ages', name: 'Of its time', note: 'Each instrument in the drawing technique of its own time', ages, roles: roles(ink, studio.roles.sound.color, '#a8405c', '#fbfbfa'),
  uniforms: { ...studio.uniforms, uTop: '#e6cfcc', uLow: '#f2e2df', uInk: ink },
  css: { ...studio.css, paper: '#ead7d4', ink, soft: '#3f5a5f', second, ...Object.fromEntries(Object.entries(ages).filter(([, s]) => s.scheme !== studio.scheme).map(([era, s]) => [`letters-${era}`, s.css.ink])) }, // names on a dark sheet
};
