// node --test src/scenes/practice/tale.test.mjs   The score of the tale, played by the real metronome with a counted clock, and somebody who goes on.
import test from 'node:test'; import assert from 'node:assert/strict';
import { stroke } from '../../core/beat.js'; import { metronome } from '../../sound/metronome.js'; import { RATE, studio } from '../../../tools/studio.mjs';
import { BPM, SCENES, course, floor, kit, score } from './tale.js';
const LEAD = .25, BEAT = 60 / BPM, LAST = SCENES.length - 1, TUNE = SCENES.findIndex(s => s.tune), near = (a, b, d, why) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}: ${why}`), voiceless = '';
/** The sounds of the page by their length, so that one knows each of them on the card. Each has its stroke after LEAD, as the real files. */
const notes = {}, roles = [], recordings = { ready: async id => ({ files: { list: (notes[id] ??= [1, 2, 3, 4, 5].map(note => { const n = RATE + roles.push(`${id} ${note}`), data = new Float32Array(n); data[LEAD * RATE] = 1; return { note, buffer: { length: n, numberOfChannels: 1, getChannelData: () => data } }; })) } }) };
/** The tale on the card. visitor(m, way, bar): in each picture, with the beat that one hears. heard(): [{ role, at: beats since the start, scene, n }]. */
async function told(t, visitor, sec = 100, how) {
  const s = studio(t, how), way = course(), m = metronome(Object.assign(s.sound, recordings), { bpm: BPM, kit, play: 0, rest: 0, score: (bar, k) => { const at = way.at(bar); return score(at.scene, at.n, k); } }), seen = []; await m.start(); const zero = { t: null };
  await s.run(sec, () => { const b = m.now(); if (!b) return; if (!b.bar && !b.k) zero.t ??= b.t; visitor(m, way, b, s); const p = m.pose(); seen.push({ x: (m.time() - zero.t) / BEAT, y: p.at[1] }); });
  return { s, m, way, seen, heard: s.all.filter(v => v.off === undefined || v.off > v.from).map(v => { const x = (v.from - v.skip + LEAD - zero.t) / BEAT, bar = Math.floor(x / 4 + 1e-3); return { role: roles[v.buffer.n - RATE - 1], x, place: x - 4 * bar, skip: v.skip, ...way.at(bar) }; }) };
}
/** Nobody waits: he goes on as soon as the last bar of a scene has begun. */
const eager = (m, way, b) => { const at = way.at(b.bar); if (at.scene < LAST && at.n === SCENES[at.scene].bars.length - 1 && way.at(b.bar + 1).scene === at.scene) way.go(m.open); };

test('each sound has its place, to the sample: what stands on a number comes when the staff turns, and before the tune each place belongs to one sound', async t => {
  const { heard, seen } = await told(t, eager), taken = new Map(); assert.ok(heard.length > 120); assert.equal(heard.at(-1).scene, LAST);
  for (const { role, x, place, scene, skip } of heard) {
    near(2 * x, Math.round(2 * x), 2.1 / RATE / BEAT, `${role} is beside its place`); assert.equal(skip, 0, `${role} begins too late`); if (scene < TUNE) { const key = Math.round(2 * x) + /^saw-in-the-tale [1-4]/.test(role) /* it is strongest on its way, half a beat later */; assert.ok(!taken.has(key), `${role} and ${taken.get(key)} have one place`); taken.set(key, role); }
    if (Math.abs(x - Math.round(x)) < .01 && !/^saw/.test(role)) { const y = at => seen.reduce((a, b) => (Math.abs(b.x - at) < Math.abs(a.x - at) ? b : a)).y; assert.ok(y(x) <= y(x - .2) + 1e-6 && y(x) <= y(x + .2) + 1e-6, `${role} at ${place}: the staff is not at its lowest place`); }
  }
});
test('"Go on": the next scene comes with the next bar, and the tune ends first; no sound that has begun is cut, and none comes twice', async t => {
  let n = 0, presses = []; const { heard, way } = await told(t, (m, way, b, s) => { if (++n % 173 || way.at(b.bar).scene === LAST) return; const bar = way.at(m.open - 1), to = way.go(m.open); presses.push({ bar: b.bar, scene: bar.scene, n: bar.n, to }); m.change({}); }, 60, { slow: .05 });
  assert.ok(presses.length >= LAST); for (const p of presses) { const first = Array.from({ length: 40 }, (_, i) => i).find(i => way.at(i).scene >= p.to); assert.ok(first - p.bar <= (SCENES[p.scene].tune ? 1 + 4 : 2), `scene ${p.to + 1} begins ${first - p.bar} bars after the touch`); if (SCENES[p.scene].tune && p.n > 0) assert.equal((way.at(first).before.n - 1) % SCENES[p.scene].tune, 0, 'the tune is cut'); }
  const places = heard.map(h => `${h.role} ${(2 * h.x).toFixed(0)}`); assert.equal(new Set(places).size, places.length);
});
test('who stays hears the last bar again, softer and then nothing, while he beats on; the tune comes again as loud as it was', () => {
  const loud = (i, n) => Math.max(0, ...[0, 1, 2, 3].flatMap(k => score(i, n, k).clicks.map(c => c.gain)));
  SCENES.forEach(({ bars, tune }, i) => {
    const last = bars.length - 1, first = tune ? last - tune + 1 : last; if (!loud(i, first)) return; const again = Array.from({ length: 40 }, (_, j) => loud(i, last + 1 + j)); assert.equal(again.at(-1), 0); if (tune) return assert.ok(again.slice(0, 3 * tune).every((v, j) => v === loud(i, first + j % tune)));
    assert.ok(again[0] < loud(i, last)); again.reduce((a, b) => { assert.ok(b <= a); return b; }); assert.deepEqual([0, 1, 2, 3].map(k => score(i, 60, k).size), [0, 1, 2, 3].map(k => score(i, last, k).size));
  });
});
test('a plank lies where its sound is, and a gap is silent', () => {
  const NAMES = { KNOCK: 'hammer-in-the-tale 1', knock: 'hammer-in-the-tale 2', hish: 'saw-in-the-tale [12]', hush: 'saw-in-the-tale [34]', BOOM: 'saw-in-the-tale 5', TING: 'anvil-in-the-tale 1', ting: 'anvil-in-the-tale [23]' };
  SCENES.forEach((s, i) => { if (i === LAST) return; for (let n = 0; n < s.bars.length + 2; n++) { const sounds = [0, 1, 2, 3].flatMap(k => score(i, n, k).clicks.map(c => c.role)), lies = floor(i, n, 3.5).filter(Boolean); if (sounds.some(r => /^old-saw/.test(r)) || (s.tune && n)) { assert.equal(lies.length, 8); continue; } assert.equal(lies.length, sounds.length, `scene ${i + 1}, bar ${n + 1}: ${lies} for ${sounds}`); for (const name of new Set(lies)) assert.equal(lies.filter(l => l === name).length, sounds.filter(r => new RegExp(`^${NAMES[name]}$`).test(r)).length, `scene ${i + 1}, bar ${n + 1}: ${name}`); } });
  const end = SCENES[LAST].bars.length; assert.deepEqual(floor(LAST, end - 1, 3.5).filter(Boolean), ['knock'], 'the hill has the last word'); assert.deepEqual(floor(0, 0, 3.5).filter(Boolean), []); assert.equal(floor(0, 1, 0)[0], 'KNOCK'); assert.equal(floor(0, 2, 1.5)[4], voiceless); assert.equal(floor(0, 2, 2)[4], 'knock'); // it comes with its sound
});
test('words that wait come with what they say', () => {
  const first = (i, role) => { for (let n = 0; n < 9; n++) for (let k = 0; k < 4; k++) for (const c of score(i, n, k).clicks) if (role.test(c.role)) return 4 * n + k + c.at; }, waits = SCENES.map((s, i) => [i, s.says.filter(([, from]) => from !== undefined)]).filter(([, w]) => w.length); assert.equal(waits.length, 3);
  for (const [i, words] of waits) if (i === TUNE) { assert.deepEqual(words.slice(0, 4).map(([, from]) => from), [0, 1, 2, 3]); assert.equal(words[4][1], first(i, /^old-saw/)); } else if (i === LAST) { let n = SCENES[i].bars.length; while (![0, 1, 2, 3].some(k => score(i, n, k).clicks.length)) n--; assert.equal(words[0][1], 4 * (n + 1)); } else { assert.match(words[0][0], /hill knocked/); assert.equal(words[0][1], first(i, /^hammer-in-the-tale 2/)); }
});
test('two touches go on by two scenes, the last scene cannot be missed, and after it the tale is over', () => {
  const way = course(), at = bar => way.at(bar).scene; assert.equal(way.go(3), 1); assert.equal(way.go(3), 2); assert.deepEqual([at(2), at(3)], [0, 2]); assert.deepEqual(way.at(5), { scene: 2, n: 2, before: { scene: 0, n: 3 } });
  for (let i = 0; i < 20; i++) way.go(6); assert.equal(at(6), LAST); assert.equal(way.go(7), SCENES.length); const again = course(4); assert.deepEqual(again.at(0), { scene: 4, n: 0, before: null });
});
test('what he has not told yet is small in the air, and in the silence the staff stands still', () => {
  const wide = (i, n) => { const b = [0, 1, 2, 3].map(k => ({ k, of: 4, short: .4, ...score(i, n, k) })), all = b.flatMap((a, k) => Array.from({ length: 21 }, (_, f) => stroke(a, b[(k + 1) % 4], f / 20))); return [0, 1].map(d => Math.max(...all.map(p => p[d])) - Math.min(...all.map(p => p[d]))); };
  const [down, across, all] = [[0, 2], [1, 2], [3, 3]].map(([i, n]) => wide(i, n)); assert.ok(down[1] > .7 && down[0] < .5 * across[0]); assert.ok(Math.abs(across[0] - all[0]) < .1); for (const i of [5, 7]) assert.deepEqual(wide(i, SCENES[i].bars.length - 1), [0, 0]);
});
