// The recipes of the regional instruments of the world, in one piece. recipes.js gets them when one of these instruments is to sound.
import { makes } from './acoustic.js';
import { airMakes, worldAir } from './world-air.js';
import { worldRecorded1 } from './world-recorded-1.js';
import { strings1Makes, worldStrings1 } from './world-strings-1.js';
import { strings2Makes, worldStrings2 } from './world-strings-2.js';
import { worldStruck } from './world-struck.js';
export const world = { ...worldAir, ...worldRecorded1, ...worldStrings1, ...worldStrings2, ...worldStruck };
/** These play in the pieces of the page. So the mixer calculates them too, and on the tape they have what a violin has there: bound notes, slides and the room. */
Object.assign(makes, { fiddle: strings2Makes.fiddle, strung: strings1Makes.strung, airReeds: airMakes.airReeds });
