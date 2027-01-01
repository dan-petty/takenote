// Sounds that are calculated. A recipe starts a note and returns the function that ends it: end(when) gives the seconds until it is quiet.
// recipe(c, out, { note, hz, at, force, ...with }): c is the audio context, out the place for the sound, at the time of the start, force 0 to 1. The rest comes from data/sounds.json. See docs/SOUND.md.
import { acoustic } from './acoustic.js';
import { electric } from './electric.js';
import { moreElectronic } from './more-electronic.js';
import { moreKeysAndVoice } from './more-keys-and-voice.js';
import { morePercussion } from './more-percussion.js';
import { moreStruck } from './more-struck.js';
export const recipes = { ...acoustic, ...electric, ...moreElectronic, ...moreKeysAndVoice, ...morePercussion, ...moreStruck };
const near = new Set(Object.keys(recipes)); export const ofWorld = name => !!name && !near.has(name);
/** Those of the world are a third more, and most visitors never need them: they come when the first of them is to sound. name: of a recipe, or nothing. */
let world; export const there = async name => { if (name && !Object.hasOwn(recipes, name)) await (world ??= import('./world.js').then(m => { Object.assign(recipes, m.world); }, e => { world = null; /* the next note asks again */ throw e; })); };
