// The recipes of the regional instruments of the world, in one piece. recipes.js gets them when one of these instruments is to sound.
import { worldAir } from './world-air.js';
import { worldRecorded1 } from './world-recorded-1.js';
import { worldStrings1 } from './world-strings-1.js';
import { worldStrings2 } from './world-strings-2.js';
import { worldStruck } from './world-struck.js';
export const world = { ...worldAir, ...worldRecorded1, ...worldStrings1, ...worldStrings2, ...worldStruck };
