import test from 'node:test';
import assert from 'node:assert/strict';
import { BAR, HEAD, head, hz, keyboard, midi, name, near, octaves, pipe, pipeLength, shifted, stretch, stop, wave, C_AIR, partial, mode } from './music.js'; import { lib } from '../../tools/data.mjs'; import { keys } from './tuning.js';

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

// ---- the keyboard below the drawing ----
const show = (low, high, middle, room = 3) => { const { first, keys, home } = keyboard([midi(low), midi(high), midi(middle)], room); return `${name(first)} to ${name(first + keys - 1)}, A on ${name(home)}`; };
const real = [...lib.values()].filter(x => x.range).map(({ id, range }) => { const a = midi(range.low), b = midi(range.high); return { id, range: [a, b, Math.round(a + .42 * (b - a))] }; });
/** Do the letters A to K have their keys on the screen, as far as there are notes? */
const within = ({ first, keys, home }, [a, b]) => Math.max(a, home) >= first && Math.min(b, home + 12) < first + keys;
test('three octaves where their keys are wide enough, two in a narrow window, one on a phone held upright', () => {
  // the rows of windows of 1440, 1000, 915, 768, 667, 486 and 360 pixels
  assert.deepEqual([860, 768, 683, 582, 557, 376, 250].map(octaves), [3, 3, 3, 3, 2, 1, 1]); for (let w = 390; w < 1000; w++) assert.ok(w / (7 * octaves(w) + 1) >= 24, `${w}: a finger needs 24 pixels`);
});
test('the keyboard opens at the usual notes, with the letters in the middle', () => {
  assert.equal(show('A0', 'C8', 'C4'), 'C2 to C5, A on C3', 'piano'); assert.equal(show('G3', 'A7', 'A4'), 'C3 to C6, A on C4', 'violin: the C below has only its upper part, but the open G is there'); assert.equal(show('E1', 'G4', 'G2'), 'C1 to C4, A on C2', 'double bass');
  assert.equal(show('Bb1', 'D5', 'Bb2'), 'C2 to C5, A on C2', 'bass clarinet: two notes are not worth an octave'); assert.equal(show('A0', 'C8', 'C4', 2), 'C3 to C5, A on C3'); assert.equal(show('A0', 'C8', 'C4', 1), 'C3 to C4, A on C3');
});
test('a range that fits is there as a whole, with no useless octave, and a short one has wider keys', () => {
  assert.equal(show('E3', 'Bb5', 'Bb4'), 'C3 to C6, A on C4', 'trumpet'); assert.equal(show('C4', 'C7', 'A4'), 'C4 to C7, A on C4', 'flute'); assert.equal(show('Bb3', 'G6', 'C5'), 'A3 to A6, A on C4', 'oboe: from C to C it does not fit');
  assert.equal(show('Bb3', 'F5', 'G4'), 'A3 to A5, A on C4', 'bugle'); assert.equal(show('C4', 'C6', 'G4'), 'C4 to C6, A on C4', 'soprano'); assert.equal(show('C5', 'C6', 'C5'), 'C5 to C7, A on C5', 'one octave alone would have keys like a toy'); assert.equal(show('C5', 'C6', 'C5', 1), 'C5 to C6, A on C5', 'but not on a phone');
  for (const { id, range } of real) for (const room of [2, 3]) { const [a, b] = range, { first, keys } = keyboard(range, room), on = c => c + 12 >= a && c <= b; if (b - a <= 12 * room - 1) assert.ok(first <= a && first + keys > b, `${id}: a note is missing`); if (keys > 25) for (let c = first; c < first + keys - 1; c += 12) assert.ok(on(c), `${id}: no note from ${name(c)} on`); }
});
test('a letter plays the same note on each width, and its key is on the screen', () => {
  for (const { id, range } of real) { const all = [1, 2, 3].map(room => keyboard(range, room)); assert.equal(new Set(all.map(k => k.home)).size, 1, id); for (const k of all) assert.ok(within(k, range), `${id}, ${k.keys} keys: ${name(k.home)}`); }
});
test('Z and X bring each note under the letters, and each key on the screen, and stop at the ends', () => {
  for (const { id, range } of real) for (const room of [1, 2, 3]) {
    const [a, b] = range, typed = new Set(), seen = new Set(), look = k => { for (let i = 0; i < 18; i++) typed.add(k.home + i); for (let i = 0; i < k.keys; i++) seen.add(k.first + i); assert.ok(within(k, range), `${id}, room for ${room}: ${name(k.home)}`); };
    for (const by of [-12, 12]) { let k = keyboard(range, room), steps = 0; for (look(k); ; steps++) { const to = shifted(k, range, by); if (to.first === k.first && to.home === k.home) break; assert.equal(to.home - k.home, by, `${id}: each step moves the letters by an octave`); k = to; look(k); } assert.ok(steps < 10); }
    for (let n = a; n <= b; n++) assert.ok(typed.has(n) && seen.has(n), `${id}, room for ${room}: ${name(n)}`);
  }
});
test('with a scale of its own the keyboard opens where most of its keys are', () => {
  for (const x of lib.values()) { const own = x.tones && [...keys(x).keys()].sort((a, b) => a - b); if (!own) continue; const at = c => own.filter(n => n >= c && n <= c + 12).length, { first } = keyboard([own[0], own.at(-1)], 1, own), most = Math.max(...Array.from({ length: 10 }, (_, i) => at(12 * i))); assert.ok(at(first) >= most, `${x.id}: ${at(first)} keys from ${name(first)} on, and ${most} elsewhere`); }
  assert.equal(keyboard([48, 96], 1).first, 60); assert.equal(keyboard([48, 96], 1, [48, 84, 86, 88, 91, 96]).first, 84, 'one low note, and a gap after it');
});
