import test from 'node:test';
import assert from 'node:assert/strict';
import { BAR, HEAD, firstKey, head, hz, midi, name, near, pipe, pipeLength, stretch, stop, wave, C_AIR, partial, mode } from './music.js';

const close = (a, b, by) => assert.ok(Math.abs(a - b) <= by, `${a} is not within ${by} of ${b}`);

test('note names, numbers and frequencies belong together', () => {
  assert.equal(midi('C4'), 60); assert.equal(midi('A4'), 69); assert.equal(midi('Bb1'), 34); assert.equal(midi('F#3'), 54); assert.equal(midi('C-1'), 0);
  assert.ok(Number.isNaN(midi('H4'))); assert.ok(Number.isNaN(midi(null)));
  assert.equal(name(60), 'C4'); assert.equal(name(70), 'Bb4'); assert.equal(name(54), 'F#3');
  assert.equal(hz(69), 440); close(hz(midi('G3')), 196, .01); close(hz(midi('E2')), 82.41, .01);
  for (let n = 12; n < 120; n++) { assert.equal(midi(name(n)), n); assert.equal(near(hz(n)).note, n); close(near(hz(n)).cents, 0, 1e-6); }
  close(near(445).cents, 19.56, .01);
});

test('a finger shortens a string by the same share for each semitone', () => {
  close(stop(328, 12), 164, 1e-9); // an octave is half of the string
  close(stop(328, 7), 109, .2); // a fifth is close to one third
  close(stop(650, 1), 36.48, .01); // the first fret of a classical guitar
});

test('pipes: open at both ends, or closed at one', () => {
  close(C_AIR, 343.4, .5);
  close(wave(440), .78, .005); // the A of 440 Hz is about 78 cm long in air
  close(pipe({ length: .655, ends: 'open' }, 1), 262, 1.5); // a flute of 65.5 cm: about C4
  close(pipe({ length: .655, ends: 'closed' }, 1), 131, 1); // closed at one end: an octave lower
  close(pipe({ length: .655, ends: 'closed' }, 2) / pipe({ length: .655, ends: 'closed' }, 1), 3, 1e-9); // and then a twelfth, not an octave
  close(pipeLength(65.41, 'open'), 2.625, .02); // the C of an 8-foot organ pipe
});

test('a valve adds a share of the tube that is there', () => {
  close(stretch(1.48, 2), 1.48 * .12246, 1e-4); close(stretch(1.48, 1), .088, .0005); close(stretch(1.48, 3), .28, .001);
});

test('the shape of a standing wave has its rests where physics puts them', () => {
  for (const x of [0, 1]) close(mode('string', 1, x), 0, 1e-9); close(mode('string', 1, .5), 1, 1e-9); close(mode('string', 2, .5), 0, 1e-9);
  close(Math.abs(mode('open', 1, 0)), 1, 1e-9); close(mode('open', 1, .5), 0, 1e-9); // air moves most at an open end
  close(mode('closed', 1, 0), 0, 1e-9); close(Math.abs(mode('closed', 1, 1)), 1, 1e-9); close(mode('closed', 2, 2 / 3), 0, 1e-9);
});

test('the partial that an open tube must sound for a note', () => {
  assert.equal(partial(midi('Bb3'), midi('Bb2')), 2); assert.equal(partial(midi('F4'), midi('Bb2')), 3); assert.equal(partial(midi('Bb5'), midi('Bb2')), 8);
});

test('a free bar rests at 22.4 percent from each end, and its overtones are not in tune', () => {
  close(mode('bar', 1, 0), 1, 1e-6); close(mode('bar', 1, 1), 1, 1e-3); close(mode('bar', 1, .2242), 0, .002); close(mode('bar', 1, .7758), 0, .002); assert.ok(mode('bar', 1, .5) < -.5);
  close(mode('bar', 2, .5), 0, .002); close(BAR[1] / BAR[0], 2.756, .002); close(BAR[2] / BAR[0], 5.404, .002);
});

test('a drum head: still at its edge, with the known ratios of an ideal membrane', () => {
  for (const [m, n] of [[0, 1], [1, 1], [2, 1], [0, 2]]) close(head(m, n, 1, 0), 0, 1e-3); close(head(0, 1, 0, 0), 1, 1e-9); close(head(1, 1, .5, Math.PI / 2), 0, 1e-9);
  close(HEAD['1,1'] / HEAD['0,1'], 1.593, .001); close(HEAD['2,1'] / HEAD['0,1'], 2.136, .001); close(HEAD['0,2'] / HEAD['0,1'], 2.295, .001);
});

test('the keyboard opens where the letters A to K play', () => {
  const first = (low, high, middle, keys = 25) => name(firstKey([midi(low), midi(high), midi(middle)], keys));
  assert.equal(first('A0', 'C8', 'C4'), 'C3'); assert.equal(first('C4', 'C7', 'G4'), 'C4', 'a flute has nothing below its C'); assert.equal(first('G3', 'E7', 'A4'), 'C4', 'on a violin the C below has only its upper part'); assert.equal(first('C4', 'C7', 'G4', 13), 'C4'); assert.equal(first('Bb1', 'F2', 'C2'), 'C2', 'a small range'); assert.equal(first('D4', 'G6', 'D5'), 'C4', 'only the C is missing');
});
