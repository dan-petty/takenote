// Sounds that are calculated. A recipe starts a note and returns the function that ends it: end(when) gives the seconds until it is quiet.
// recipe(c, out, { note, hz, at, force, ...with }): c is the audio context, out the place for the sound, at the time of the start, force 0 to 1. The rest comes from data/sounds.json. See docs/SOUND.md.
import { acoustic } from './acoustic.js';
import { electric } from './electric.js';
import { moreElectronic } from './more-electronic.js';
import { moreKeysAndVoice } from './more-keys-and-voice.js';
import { morePercussion } from './more-percussion.js';
import { moreStruck } from './more-struck.js';
import { worldAir } from './world-air.js';
import { worldRecorded1 } from './world-recorded-1.js';
import { worldStrings1 } from './world-strings-1.js';
import { worldStrings2 } from './world-strings-2.js';
import { worldStruck } from './world-struck.js';
export const recipes = { ...acoustic, ...electric, ...moreElectronic, ...moreKeysAndVoice, ...morePercussion, ...moreStruck, ...worldAir, ...worldRecorded1, ...worldStrings1, ...worldStrings2, ...worldStruck };
