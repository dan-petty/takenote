import test from 'node:test';
import assert from 'node:assert/strict';
import { clear, company, largest, most, nearest, paceOf, Passing, placeOf, spot, turned } from './passing.js';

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
  for (const h of [-40, -1e-9, 0, 1e-9]) assert.equal(largest({ ...view, w: 320, h, bleed: true, long: scale => 10 + 200 / scale }), null, `a page that is covered from top to bottom for a moment: ${h}`);
  const on = largest({ ...view, w: 486, h: 400, bleed: true }), off = largest({ ...view, w: 486, h: 400 }); assert.ok(corners(on, view)[1][0] >= 480, 'on a phone each track goes on to the side of the screen'); assert.ok(on.area >= off.area);
});

test('a limit keeps the drawing large, and a limit that is too large leaves no picture', () => {
  const room = { ...view, w: 486, h: 400, blocks: [{ l: 0, t: 0, r: 200, b: 130 }] }, free = largest(room), kept = largest({ ...room, least: free.scale * 1.1 }); assert.ok(kept.scale >= free.scale * 1.1 && kept.long < free.long, `${kept.scale}`);
  assert.equal(largest({ ...room, least: 400 }), null);
});

test('beside the names of a page he stands where he always stands, or else lower or smaller, and never on a name', () => {
  const him = { x: 16, y: 100, high: 80, least: 36, part: [0, .2, .9, .9], low: 600 }, at = ({ x, y, high }) => ({ l: x, r: x + .9 * high, t: y + .2 * high, b: y + .9 * high }), names = (from, gap, n = 30) => Array.from({ length: n }, (_, i) => ({ l: 40, r: 90, t: from + i * gap, b: from + i * gap + 14 }));
  assert.deepEqual(spot([], { ...him, edge: 4 }), { x: 16, y: 100, high: 80 }); assert.deepEqual(spot([{ l: 200, r: 300, t: 0, b: 600 }], him), { x: 16, y: 100, high: 80 }); assert.equal(spot(names(90, 20), him), null, 'no room between lines of text');
  for (const boxes of [names(100, 60), names(150, 20), names(90, 20, 9), names(112, 75), [...names(90, 20, 6), ...names(290, 20)]]) { const q = spot(boxes, him); assert.ok(q && q.high >= 36 && q.high <= 80 && clear([at(q)], boxes) && at(q).b <= 600, JSON.stringify(q)); }
  const { high, y } = spot(names(150, 20), him); assert.ok(high < 80 && Math.abs(y - 100) < 20, 'a little smaller is better than far away'); assert.ok(spot(names(90, 20, 9), him).y > 250); const wall = [{ l: 46, r: 90, t: 0, b: 600 }]; assert.equal(spot(wall, him), null); assert.equal(spot(wall, { ...him, edge: 4 }).x, 4, 'nearer to the edge of the page he has room');
});

test('a small thing finds the free place that is nearest, and none where there is none', () => {
  const size = [26, 36], page = { l: 4, t: 90, r: 320, b: 500 }, boxOf = ({ x, y }) => ({ l: x - 13, r: x + 13, t: y - 18, b: y + 18 }), names = Array.from({ length: 12 }, (_, i) => ({ l: 40, r: 100, t: 100 + i * 24, b: 116 + i * 24 })), at = { x: 80, y: 200 };
  assert.deepEqual(nearest([], size, at, page), at); for (const gap of [0, 4, -3]) { const q = nearest(names, size, at, page, gap), all = []; for (let y = 108; y <= 482; y++) for (let x = 17; x <= 307; x++) if (clear([boxOf({ x, y })], names, gap)) all.push(Math.hypot(x - at.x, y - at.y)); assert.ok(clear([boxOf(q)], names, gap)); assert.ok(Math.hypot(q.x - at.x, q.y - at.y) <= Math.min(...all) + 2, `${JSON.stringify(q)} and not ${Math.min(...all)}`); }
  assert.equal(nearest([{ l: 0, r: 400, t: 0, b: 600 }], size, at, page), null); assert.equal(nearest([], size, at, { ...page, b: 120 }), null, 'the page is too low');
});

test('the number stands beside the tower, and not even its edge is on a name. Without room there the tower comes closer, and then the number goes to the nearest free place', () => {
  const size = [26, 36], page = { l: 4, t: 90, r: 320, b: 500 }, box = (l, t, w, h) => ({ l, r: l + w, t, b: t + h }), own = box(16, 100, 60, 80), ways = [0, 8, 16].map(near => ({ near, tower: [box(80 - near, 110, 30, 70)], at: { x: 124 - near, y: 140 } })), put = boxes => { const q = company(ways, boxes, own, size, page, -3); return { ...q, its: q.at && box(q.at.x - 13, q.at.y - 18, 26, 36) }; };
  const free = put([]); assert.equal(free.near, 0); assert.deepEqual(free.at, ways[0].at);
  for (const into of [-1, 0, 1, 2, 3, 9, 17, 30]) { const name = box(137 - into, 130, 90, 14), { near, at, its } = put([name]); assert.ok(clear([its], [name]), `a name ${into} pixels under the number`); assert.equal(near, into <= 0 ? 0 : into <= 8 ? 8 : into <= 16 ? 16 : 0); if (into <= 16) assert.equal(at.y, 140); else assert.ok(clear([its], [own, ...ways[0].tower]) && at.y !== 140); }
  const wall = box(108, 0, 300, 600), shut = put([wall]); assert.deepEqual([shut.near, clear([shut.its], [wall, own])], [0, true], 'a tower may touch the empty corner of a box'); assert.deepEqual(company(ways, [box(0, 0, 400, 600)], own, size, page, -3), { near: null, at: null });
});

test('two boxes that only touch are clear of each other, and a gap keeps them apart', () => { const a = [{ l: 0, r: 10, t: 0, b: 10 }], b = [{ l: 50, r: 60, t: 0, b: 9 }, { l: 10, r: 20, t: 0, b: 10 }]; assert.ok(clear(a, b) && !clear(a, b, 2) && clear([{ l: 5, r: 14, t: 0, b: 9 }], b, -5) && !clear([{ l: 5, r: 14, t: 0, b: 9 }], b)); });
