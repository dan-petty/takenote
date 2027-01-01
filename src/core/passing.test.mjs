import test from 'node:test';
import assert from 'node:assert/strict';
import { largest, most, paceOf, Passing, placeOf, turned } from './passing.js';

const row = (n, gap, long) => Array.from({ length: n }, (_, i) => ({ start: i * gap, long }));

test('a note is at the gate at its own second, and the notes keep their order and their distance', () => {
  const P = { gate: 4, pace: 2.5 }; assert.equal(placeOf(7, 7, P), P.gate); assert.ok(placeOf(8, 7, P) > P.gate && placeOf(6, 7, P) < P.gate);
  for (const now of [0, 3.3, 9]) assert.ok(Math.abs(placeOf(5, now, P) - placeOf(4, now, P) - P.pace) < 1e-9);
});

test('quick music gets more room for a second than calm music, inside the limits', () => {
  const quick = paceOf([[0, .1, .2, .3, .4]], 6, [20, 90]), calm = paceOf([[0, 1, 2, 3]], 6, [20, 90]); assert.ok(Math.abs(quick * .1 - 6) < 1e-9); assert.equal(calm, 20); assert.equal(paceOf([[0, .01001, .02002]], 6, [20, 90]), 90);
  assert.equal(paceOf([[1], []], 6, [20, 90]), 20); // one stroke has no distance
  assert.ok(paceOf([[0, 4, 4.05, 8, 12, 16]], 6, [1, 900]) < 100, 'one short ornament does not stretch the whole piece');
});

test('all notes of the window have a seat, and no seat has two notes', () => {
  const notes = [...row(400, .11, .3), { start: 0, long: 30 }, { start: 11, long: 9 }].sort((a, b) => a.start - b.start), p = new Passing(notes, most(notes, 6)); let t = -1;
  for (const step of [.02, .5, 3, -7, 12, .2, -30, 41, .7]) for (let k = 0; k < 6; k++) {
    t += step / 6; p.move(t, 1, 5); const want = notes.filter(n => n.start <= t + 5 && n.start + n.long >= t - 1); assert.deepEqual(new Set(p.seats.keys()), new Set(want), `at ${t}`);
    assert.equal(new Set(p.seats.values()).size, want.length); for (const [n, i] of p.seats) assert.equal(p.who[i], n); assert.equal(p.who.filter(Boolean).length, want.length);
  }
});

test('only the seats that change are new', () => {
  const notes = row(100, .5, .4), p = new Passing(notes, 40); p.move(10, 1, 5); assert.deepEqual(p.move(10, 1, 5), []); const was = [...p.who], fresh = new Set(p.move(10.5, 1, 5)); p.who.forEach((n, i) => assert.ok(fresh.has(i) || n === was[i])); assert.ok(fresh.size > 0 && fresh.size < 5);
});

test('a piece that is ten times as long needs the same number of seats and the same work', () => {
  const one = row(300, .1, .5), ten = row(3000, .1, .5); assert.equal(most(ten, 6), most(one, 6));
  let looked = 0; const p = new Passing(ten.map(n => ({ get start() { looked++; return n.start; }, long: n.long })), most(ten, 6)); p.move(250, 1, 5); looked = 0; p.move(250.1, 1, 5); assert.ok(looked < 400, `${looked} looks at the notes`);
});

test('without motion a page stands until the music leaves it, and the next one begins with a bar', () => {
  const bars = [0, 2, 4, 6, 8, 10].map(at => ({ at })); let page = 0; const seen = [];
  for (let t = 0; t < 12; t += .1) { page = turned(bars, page, t, 5); assert.ok(t >= page - .001 && t <= page + 5.001, `second ${t} is on the page of ${page}`); if (seen.at(-1) !== page) seen.push(page); }
  assert.deepEqual(seen, [0, 4, 8]); assert.equal(turned(bars, 8, 1, 5), 0); // back
  assert.equal(turned([{ at: 0 }, { at: 9 }], 0, 7, 5), 0 /* a bar that is longer than the page */);
});

const view = { az: .24, pol: Math.acos(1 / Math.sqrt(3)), back: -12, front: 10, foot: () => 11.5, music: 3, long: () => 60, things: k => [{ l: -4 * k, r: 0, t: -9 * k, b: 6 * k }] };
/** Where the corners of the tracks are in the room. */
const corners = (f, { az, pol, back, front }) => [[0, back], [f.long, back], [0, front], [f.long, front]].map(([x, z]) => [f.x + (x * Math.cos(az) - z * Math.sin(az)) * f.scale, f.y + (x * Math.sin(az) + z * Math.cos(az)) * Math.cos(pol) * f.scale]);

test('the largest picture stays in its room and leaves the blocks free', () => {
  for (const [w, h] of [[1030, 640], [486, 400], [360, 220]]) for (const blocks of [[], [{ l: 10, t: 0, r: 200, b: 90 }], [{ l: 10, t: 0, r: 160, b: 60 }, { l: 0, t: h - 40, r: 180, b: h }]]) {
    const f = largest({ ...view, w, h, blocks }); assert.ok(f, `${w} x ${h}`); for (const [x, y] of corners(f, view)) assert.ok(x > 0 && x < w && y > 0 && y < h, `${x} ${y} in ${w} x ${h}`);
    for (const b of view.things(f.scale)) for (const q of blocks) assert.ok(b.r + f.x <= q.l || b.l + f.x >= q.r || b.b + f.y <= q.t || b.t + f.y >= q.b, 'a thing stands on a block');
  }
});

test('a block makes the picture smaller and never larger, and a larger room never makes it smaller', () => {
  const area = o => largest({ ...view, w: 900, h: 600, ...o }).area, free = area({}); assert.ok(area({ blocks: [{ l: 0, t: 0, r: 380, b: 100 }] }) <= free); assert.ok(area({ w: 1100 }) >= free * .99 && area({ h: 700 }) >= free * .99);
});

test('no track is longer than it is of use, and where there is no room there is no picture', () => {
  assert.ok(largest({ ...view, w: 1400, h: 500, long: () => 20 }).long <= 20); assert.equal(largest({ ...view, w: 15, h: 15 }), null);
  const on = largest({ ...view, w: 486, h: 400, bleed: true }), off = largest({ ...view, w: 486, h: 400 }); assert.ok(corners(on, view)[1][0] >= 480, 'on a phone each track goes on to the side of the screen'); assert.ok(on.area >= off.area);
});

test('a limit keeps the drawing large, and a limit that is too large leaves no picture', () => {
  const room = { ...view, w: 486, h: 400, blocks: [{ l: 0, t: 0, r: 200, b: 130 }] }, free = largest(room), kept = largest({ ...room, least: free.scale * 1.1 }); assert.ok(kept.scale >= free.scale * 1.1 && kept.long < free.long, `${kept.scale}`);
  assert.equal(largest({ ...room, least: 400 }), null);
});
