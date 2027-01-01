// node --test src/core/grips.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { TUBES, grip, place, sign, under } from './grips.js';
const eq = assert.equal, count = (text, look) => [...text.matchAll(new RegExp(`<(circle|rect) class="${look}"`, 'g'))].length, box = text => text.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number), size = text => +text.match(/^<g[^>]*><text[^>]*font-size="([\d.]+)"/)[1];
const tube = name => ({ kind: 'tube', tube: name }), down = (...down) => ({ down, half: [] }), trumpet = { kind: 'valves', valves: 3 }, trombone = { kind: 'slide', places: 7 }, violin = { kind: 'strings', strings: ['G', 'D', 'A', 'E'] }, ukulele = { kind: 'strings', strings: ['G', 'C', 'E', 'A'], frets: true }, banjo = { kind: 'strings', strings: ['G', 'D', 'G', 'B', 'D'], frets: true, short: [0, 5] }, piano = { kind: 'piano', hand: 'R' };

test('a pressed hole is filled, an open one is a ring, and a half open one is not like either', () => {
  const two = grip(tube('recorder'), down('1', '2')); eq(count(two, 'down'), 2); eq(count(two, 'open'), TUBES.recorder.always.split(' ').length - 2);
  const [open, half, shut] = [down(), { down: [], half: ['T'] }, down('T')].map(f => grip(tube('recorder'), f)); eq(new Set([open, half, shut]).size, 3, 'the thumb of a high note'); eq(count(half, 'down'), 0);
});
test('a key that one note of the piece needs stands in the pictures of all its notes, so that the form stays', () => {
  const low = down('T'), high = down('T', 'R', '1', 'F'), [a, b] = [low, high].map(f => grip(tube('clarinet'), f, { all: [low, high] })); assert.deepEqual(box(a), box(b)); assert.ok(count(a, 'open') > count(grip(tube('clarinet'), low), 'open')); assert.ok(box(grip(tube('clarinet'), low))[3] < box(a)[3], 'and who does not need it gets a larger picture');
});
test('no key lies on another one', () => {
  const ball = { round: 4.5, small: 3 }, size = (p, lies) => (ball[p.form] ? [2 * ball[p.form], 2 * ball[p.form]] : lies || !p.x ? [9, 6] : [6, 9.5]) /* a long one in the middle, and below a hand, lies across */;
  const apart = (p, q, lies) => (ball[p.form] && ball[q.form] ? Math.hypot(p.x - q.x, p.y - q.y) >= ball[p.form] + ball[q.form] : [p.x - q.x, p.y - q.y].some((d, k) => Math.abs(d) >= (size(p, lies)[k] + size(q, lies)[k]) / 2 - 1e-9));
  for (const [name, { parts, lies }] of Object.entries(TUBES)) { const all = Object.entries(parts); all.forEach(([a, p], i) => all.slice(i + 1).forEach(([b, q]) => assert.ok(apart(p, q, lies), `${name}: ${a} and ${b}`))); }
});
test('valves and the places of a slide stand from the player outwards', () => {
  const v = grip(trumpet, down(1, 3)); eq(count(v, 'down'), 2); eq(count(v, 'open'), 1); const at = n => +grip(trombone, { at: n }).match(/<circle class="down" cx="([\d.]+)"/)[1]; assert.ok([2, 3, 4, 5, 6, 7].every(n => at(n) > at(n - 1)));
  assert.notEqual(grip(trombone, { at: 1, valve: true }), grip(trombone, { at: 1, valve: false }, { all: [{ at: 1, valve: true }] }));
});
test('a finger lies between two frets, and without frets at its place, and an open string is a ring', () => {
  const y = (row, at) => +grip(row, { on: 1, at, finger: 1 }).match(/<circle class="down" cx="[\d.]+" cy="([\d.]+)"/)[1]; eq(y(ukulele, 2) - y(ukulele, 1), y(violin, 2) - y(violin, 1)); eq(y(violin, 1), 2 * y(ukulele, 1)); const open = grip(violin, { on: 1, at: 0, finger: 0 }); eq(count(open, 'down'), 0); eq(count(open, 'open his'), 1);
});
test('the short string of a banjo begins at its peg', () => { const y = on => +grip(banjo, { on, at: 0, finger: 0 }).match(/<circle class="open his"[^>]*cy="([-\d.]+)"/)[1]; assert.ok(y(0) > y(4)); });
test('an ocarina lies in the hands when it is large, and below a note both hands stand upright: the same holes', () => {
  const f = down('L1', 'L2', 'L4', 'R3', 'TL', 'TR'), [small, large] = [false, true].map(large => grip(tube('ocarina'), f, { large })); for (const look of ['down', 'open']) eq(count(small, look), count(large, look)); const [, , w, h] = box(large), [, , a, b] = box(small); assert.ok(w > h && a < b);
});
test('one picture has all keys, and each note of the piece is there to be touched', () => {
  const notes = [60, 62, 66].map((note, i) => ({ note, letter: 'CDF'[i], f: { finger: i + 1 } })), all = place(piano, notes), none = place(piano, notes.map(n => ({ ...n, f: {} }))); assert.deepEqual([...all.matchAll(/data-note="(\d+)"/g)].map(m => +m[1]).sort(), [60, 62, 66]); eq(count(all, 'down'), 2, 'a finger on each white key'); eq(count(none, 'down'), 0);
  const breath = blow => place({ kind: 'harmonica', holes: 10 }, [{ note: 72, letter: 'C', f: { hole: 4, blow } }]); assert.notEqual(breath(true), breath(false));
  assert.match(all, /<g class="keys">/, 'white and black in the dark styles too'); assert.doesNotMatch(place({ kind: 'bars' }, notes), /class="keys"/, 'bars are no keys');
});
test('the sign under a note is the one of the books', () => {
  const says = (row, f) => sign(row, f).join(''); eq(says(trumpet, down(1, 3)), '13'); eq(says(trumpet, down()), '0'); eq(says(trombone, { at: 1, valve: true }), 'T1'); eq(says(violin, { on: 1, at: 5, finger: 3 }), 'D3'); eq(says(piano, { finger: 1, move: true }), '\u21921'); eq(says({ kind: 'harmonica' }, { hole: 4, blow: false }), '4\u2193'); eq(says({ kind: 'drum' }, { hand: 'L' }), 'L');
});
test('the letter of a string stands there only where the string is a new one', () => { const line = under(violin, [{ on: 1, at: 0, finger: 0 }]), draw = (on, before) => line.draw({ on, at: 2, finger: 1 }, 0, 0, 99, before); assert.match(draw(1, null), />D</); assert.doesNotMatch(draw(1, { on: 1 }), />D</); assert.match(draw(2, { on: 1 }), />A</); });
test('two numbers in neighbor notes never touch, and a picture goes into the room that it gets', () => {
  const f = down(1, 2, 3), line = under(trumpet, [f]); for (const room of [8, 12, 16, 24]) assert.ok(3 * .6 * size(line.draw(f, 0, 0, room, null)) < room); const g = down('T'), tubes = under(tube('recorder'), [g]), wide = room => +tubes.draw(g, 0, 0, room, null).match(/width="([\d.]+)"/)[1]; assert.ok(wide(9) <= 9 && wide(99) > 9);
});
test('the numbers of a line have one size, that of the closest notes, and a smaller one is never between larger ones', () => {
  const line = under(trumpet, [down(1, 2), down()]), notes = [[down(), 99, null], [down(1, 2), 14, down()], [down(), 99, down(1, 2)]], one = +line.size(notes).toFixed(2); eq(one, size(line.draw(down(1, 2), 0, 0, 14, null))); assert.ok(one < size(line.draw(down(), 0, 0, 99, null))); for (const [f, room, before] of notes) eq(size(line.draw(f, 0, 0, room, before, one)), one);
});
test('a drum has no line: its hands stand in the place of the letters', () => { eq(under({ kind: 'drum' }, [{ hand: 'R' }]), null); eq(under(trumpet, [null]), null); eq(under(piano, [{}, {}]), null, 'and keys without fingers have none too'); });
