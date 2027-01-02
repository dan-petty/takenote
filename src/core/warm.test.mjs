// node --test src/core/warm.test.mjs
import '../../tools/scores/cdn.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { lib } from '../../tools/data.mjs'; import { midi } from './music.js'; import { printed } from './printed.js'; import { TEMPO, warm } from './warm.js';
const { BAND, OTHERS, homeOf, playerOf } = await import('./band.js'), { parse } = await import('./score.js'), { players } = JSON.parse(fs.readFileSync(new URL('../../data/band/easy.json', import.meta.url), 'utf8')), ALL = [...BAND, ...OTHERS].filter(id => players[id]), AIR = 9.5 /* seconds of one breath, as in tools/check.mjs */;
const made = (id, level) => { const x = playerOf(lib, id), home = homeOf(id), { abc, places } = warm({ ...x, name: lib.get(x.like ?? id).name }, { home, level, easy: players[id] }), score = parse(abc, { lib }); return { x, home, abc, places, score, rows: printed(score.tune), notes: score.events.filter(e => !e.grace) }; };

test('each player gets five exercises at each level: the bars are full, each note is on his instrument, and one breath is enough', () => {
  for (const id of ALL) for (let level = 1; level < 5; level++) {
    const { x, places, score, rows, notes } = made(id, level), why = `${id}, level ${level}`; assert.deepEqual(score.warnings, [], why); assert.equal(places.length, 5); assert.ok(places.every(p => score.bars.some(b => b.n === p.bar) && p.listen), why); assert.ok(places.at(-1).swell && places.slice(0, -1).every(p => !p.swell), why);
    for (const b of rows[0].bars) assert.equal(b.els.reduce((n, e) => n + (e.duration || 0), 0), 1, why); for (const e of notes) assert.ok(e.note >= midi(x.range.low) && e.note <= midi(x.range.high), `${why}: ${e.note}`);
    if (!/winds|brass|voice/.test(x.section)) continue; let air = 0; for (const e of rows[0].bars.flatMap(b => b.els).filter(e => e.duration)) { air = e.rest ? 0 : air + e.duration * 240 / TEMPO.calm; assert.ok(air < AIR, `${why}: ${air} seconds`); if (e.decoration?.includes('breath')) air = 0; }
  }
});
test('the scale begins on the first note of his first key, or an octave away', () => {
  const first = (id, level = 1) => { const { notes, places, score } = made(id, level), { at } = score.bars.find(b => b.n === places[1].bar); return notes.find(e => e.start >= at - .01).note; };
  for (const [id, name] of Object.entries({ clarinet: 'Bb3', trombone: 'Bb2', violin: 'D4', tuba: 'Bb1' })) assert.equal(first(id), midi(name), id); for (const id of ALL) for (let level = 1; level < 5; level++) assert.equal(Math.abs(first(id, level) - homeOf(id)) % 12, 0, id);
});
test('a higher level goes higher, where the instrument has the notes', () => { const wide = level => { const l = made('violin', level).notes.map(e => e.note); return Math.max(...l) - Math.min(...l); }; assert.deepEqual([1, 2, 3, 4].map(wide), [7, 12, 19, 24]); });
