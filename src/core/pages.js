// The text page of a drawing: instrument/violin/, model/violin/, ensemble/paris-1830/ and so on. tools/pages.mjs writes these pages when the site is made.
import { modelOf } from '../instruments/index.js'; import { readIdea } from './ideas.js';
export const REPO = 'https://github.com/dan-petty/takenote';
/** The folder of each scene that has text pages. A tour is no scene, but its door has the same form. */
export const FOLDER = { field: 'instrument', workshop: 'model', stage: 'ensemble', score: 'piece', world: 'region', tour: 'tour', play: 'how-to-play', ideas: 'question', join: 'way' };
/** Addresses that are a list or belong to the visitor, and not one thing with a page. On the map a region has a page, and so has the map as a whole, as region/all/: an instrument has its own one already. */
const NONE = { field: /^(year|period|section)-/, score: /^own$/, world: /^(?!all$|oceania$|.*-(africa|asia|europe|america|caribbean)$)/ /* the regions of world.js, which this file does not load: each page needs this file */ };
/** The page of a door, from the start of the site, or null. A part of a model leads to the page of the whole model, a step of a guide (violin.2) to the page of the whole guide, and one view (start.3) to the page of its question. */
export function pageOf(scene, arg = '') {
  const id = scene === 'workshop' ? modelOf(arg)?.id : scene === 'play' ? arg.split('.')[0] : scene === 'ideas' ? readIdea(arg).id : scene === 'world' ? arg || 'all' : arg;
  return FOLDER[scene] && /^[a-z0-9-]+$/.test(id || '') && !NONE[scene]?.test(id) ? `${FOLDER[scene]}/${id}/` : null;
}
