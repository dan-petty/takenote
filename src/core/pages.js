// The text page of a drawing: instrument/violin/, model/violin/, ensemble/paris-1830/ and so on. tools/pages.mjs writes these pages when the site is made.
import { modelOf } from '../instruments/index.js';
export const REPO = 'https://github.com/dan-petty/takenote';
/** The folder of each scene that has text pages. A tour is no scene, but its door has the same form. */
export const FOLDER = { field: 'instrument', workshop: 'model', stage: 'ensemble', score: 'piece', tour: 'tour', play: 'how-to-play' };
/** Addresses that are a list or belong to the visitor, and not one thing with a page. */
const NONE = { field: /^(year|period|section)-/, score: /^own$/ };
/** The page of a door, from the start of the site, or null. A part of a model leads to the page of the whole model, and a step of a guide (violin.2) to the page of the whole guide. */
export function pageOf(scene, arg = '') {
  const id = scene === 'workshop' ? modelOf(arg)?.id : scene === 'play' ? arg.split('.')[0] : arg;
  return FOLDER[scene] && /^[a-z0-9-]+$/.test(id || '') && !NONE[scene]?.test(id) ? `${FOLDER[scene]}/${id}/` : null;
}
