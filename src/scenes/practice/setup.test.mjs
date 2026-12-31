import test from 'node:test'; import assert from 'node:assert/strict'; import { BETWEEN, FASTEST, METERS, SLOWEST, betweenOf, meterOf } from '../../core/beat.js'; import { roomOf } from '../practice.js'; import { START, setupOf, slug } from './setup.js';
test('each meter has its own address and comes back from it', () => { for (const m of METERS) { const s = setupOf(null, `96-${slug(m.id)}`); assert.equal(s.meter, m.id); assert.equal(s.bpm, 96); assert.match(slug(m.id), /^[a-z0-9.-]+$/); } });
test('what a visitor types in the address gives a metronome that runs', () => { for (const arg of ['', '0', '999', '96-9.9', 'fast', '96-', '-4.4', '12345']) { const s = setupOf(null, arg); assert.ok(s.bpm >= SLOWEST && s.bpm <= FASTEST, arg); assert.equal(meterOf(s.meter).id, s.meter); } });
test('an old or broken memory of the device does no harm', () => {
  assert.deepEqual(setupOf({ bpm: 'x', meter: 7, click: 'gong', strong: 1, goal: null, more: 1 }), setupOf(null)); assert.deepEqual(Object.keys(setupOf({ more: 1 })), Object.keys(START)); assert.equal(setupOf({ bpm: 1e9 }).bpm, FASTEST);
  for (const m of METERS) for (const b of BETWEEN) { const s = setupOf({ meter: m.id, between: b.id }); assert.equal(s.between, betweenOf(b.id, m).id); }
});
test('the address wins over the memory, and the rest of the memory stays', () => { const s = setupOf({ bpm: 60, meter: '3/4', click: 'soft' }, '132'); assert.deepEqual([s.bpm, s.meter, s.click], [132, '3/4', 'soft']); });
test('an address finds its room, and an unknown one the first room', () => { assert.deepEqual([roomOf('metrognome-96-3.4').rest, roomOf('metrognome').rest, roomOf('nothing-5').rest, roomOf().rest], ['96-3.4', '', '', '']); assert.equal(roomOf('metrognomes').room, roomOf('').room); });
