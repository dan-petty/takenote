// The text page of a drawing: instrument/violin/, model/violin/, ensemble/paris-1830/ and so on. tools/pages.mjs writes these pages when the site is made.
import { modelOf } from '../instruments/index.js';
import { regionOf } from './world.js';
export const REPO = 'https://github.com/dan-petty/takenote';
/** The folder of each scene that has text pages. A tour is no scene, but its door has the same form. */
export const FOLDER = { field: 'instrument', workshop: 'model', stage: 'ensemble', score: 'piece', world: 'region', tour: 'tour' };
/** Addresses that are a list or belong to the visitor, and not one thing with a page. On the map only a region has a page: an instrument has its own one already. */
const NONE = { field: /^(year|period|section)-/, score: /^own$/ };
/** The page of a door, from the start of the site, or null. A part of a model leads to the page of the whole model. */
export function pageOf(scene, arg = '') {
  const id = scene === 'workshop' ? modelOf(arg)?.id : arg;
  return FOLDER[scene] && /^[a-z0-9-]+$/.test(id || '') && !NONE[scene]?.test(id) && (scene !== 'world' || regionOf(id)) ? `${FOLDER[scene]}/${id}/` : null;
}
/** The form that reports a wrong fact, with the address of the drawing filled in. Only plain names go into it: the address of a visitor's own score holds its text, so that stays out. */
export function mistake(home, { scene, style, arg = '' }) {
  const at = [scene, style, /^[a-z0-9-]+$/.test(arg) && arg].filter(Boolean).join('-');
  return `${REPO}/issues/new?${new URLSearchParams({ template: 'wrong-fact.yml', page: scene ? `${home}#${at}` : home })}`;
}
