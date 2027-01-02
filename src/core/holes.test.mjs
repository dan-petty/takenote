// node --test src/core/holes.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { breathe, deep, harpFor, holeOf, under } from './holes.js'; import { midi } from './music.js';
const on = (note, low) => { const h = holeOf(midi(note), low); return h && `${h.hole} ${h.blow ? 'blow' : 'draw'}${h.bend ? ` ${h.bend}` : ''}`; };
test('a harmonica in D has the notes of the blues in A, and the lower third is the third hole, bent', () => {
  const D = harpFor(9); assert.equal(D, midi('D4')); assert.deepEqual(['E4', 'A4', 'G4', 'C5', 'C#5', 'D5', 'E5', 'Eb5', 'G5', 'B5'].map(n => on(n, D)), ['1 draw', '2 draw', '2 draw 2', '3 draw 1', '3 draw', '4 blow', '4 draw', '4 draw 1', '5 draw', '6 draw']); assert.equal(on('F5', D), null, 'between two holes');
});
test('the harmonicas go from G to F sharp', () => { assert.deepEqual([2, 9, 7, 4, 0, 1].map(harpFor), ['G3', 'D4', 'C4', 'A3', 'F4', 'F#4'].map(midi)); });
test('how far a hole bends, and what lies below it', () => { assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map(deep), [1, 2, 3, 1, 0, 1, 0]); assert.deepEqual(under(4, 62), ['C#5', 'A4', 'E4'].map(midi)); });
test('the fingerings of the page for the harmonica in C say the same', () => { const { notes } = JSON.parse(fs.readFileSync(new URL('../../data/fingers.json', import.meta.url), 'utf8')).players.harmonica; for (const [n, text] of Object.entries(notes)) assert.equal(on(n, 60), text, n); });
test('a hole in words, and the words of the page for a bent note are right', () => {
  assert.equal(breathe({ hole: 4, blow: true }), 'hole 4, breathe out'); assert.equal(breathe(holeOf(69, 60)), 'hole 3, breathe in and bend the note two half steps down');
  const { why } = JSON.parse(fs.readFileSync(new URL('../../data/fingers.json', import.meta.url), 'utf8')).players.harmonica, bent = Object.entries(why).filter(([, text]) => /bend/.test(text)); assert.equal(bent.length, 4);
  for (const [n, text] of bent) assert.ok(text.endsWith(`: ${breathe(holeOf(midi(n), 60))}`), n);
});
