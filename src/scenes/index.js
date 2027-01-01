// The scenes, in the order of the menu: first what one looks at and hears, then what one does, then what one reads. docs/SCENES.md tells more about this order. suits: the style in which a scene opens until the visitor picks one. look: the same for one page, by its address: the technique of the time that the page shows. far: its files are large, so nobody gets them ahead of time.
import { AGES, eraOf, eraOfPiece } from '../core/ages.js';
import { catalogue, modelOf } from '../instruments/index.js';
const of = era => AGES[era - 1]?.style;
/** The style sheet of a scene that index.html does not name. Nobody sees the scene without it. */
const sheets = {}, sheet = name => (sheets[name] ??= new Promise(r => document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(`${name}.css`, import.meta.url), onload: r, onerror: r }))));
export const scenes = [
  { id: 'stage', name: 'Stage', suits: 'copper', look: arg => { const year = +/(\d{4})$/.exec(arg)?.[1]; return year && of(eraOf(year)); }, load: () => import('./stage.js') },
  { id: 'score', name: 'Score', suits: 'chromo', look: arg => of(eraOfPiece(arg)), load: () => import('./score.js') },
  { id: 'range', name: 'Range', suits: 'sleeve', load: () => import('./range.js') },
  { id: 'world', name: 'World', suits: 'chromo', far: true, load: () => Promise.all([import('./world.js'), sheet('world')]).then(([m]) => m) },
  { id: 'field', name: 'Instruments', suits: 'ages', load: () => import('./field.js') },
  { id: 'workshop', name: 'Workshop', suits: 'copper', look: arg => of((modelOf(arg) || catalogue[0]).era), load: () => import('./workshop.js') },
  { id: 'practice', name: 'Practice', suits: 'chromo', load: () => import('./practice.js') },
  { id: 'sound', name: 'Sound', suits: 'chromo', look: arg => of(arg === 'circuit' ? 6 : 3), load: () => import('./sound.js') }, // Helmholtz explained the partials of a tone in 1863, so the scene looks like a book of his time. Only the circuit is younger
  { id: 'play', name: 'Learn', suits: 'poster', load: () => import('./play.js') },
  { id: 'join', name: 'Join in', suits: 'chromo', load: () => import('./join.js') },
  { id: 'ideas', name: 'Questions', suits: 'chromo', load: () => import('./ideas.js') },
];
