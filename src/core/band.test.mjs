// node --test src/core/band.test.mjs
import '../../tools/scores/cdn.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { lib } from '../../tools/data.mjs'; import { perform } from '../sound/perform.js'; import { midi } from './music.js'; import { printed, signOf } from './printed.js';
const { BAND, OTHERS, asked, canPlay, hasPart, pageOf, partOf, placeAt, program, standing } = await import('./band.js'), { parse } = await import('./score.js'), { arranged } = await import('./stand.js');
const read = f => fs.readFileSync(new URL(`../../data/band/${f}`, import.meta.url), 'utf8'), { pieces } = JSON.parse(read('pieces.json')), texts = new Map(), file = name => { if (!texts.has(name)) { const score = parse(read(`${name}.abc`), { lib }); texts.set(name, { score, rows: printed(score.tune) }); } return texts.get(name); };
const ALL = [...BAND, ...OTHERS], DRUMS = ['snare-drum', 'bass-drum'], ways = pieces.flatMap(({ id }) => ALL.flatMap(who => [false, ...(hasPart(who) ? [true] : [])].map(own => ({ who, id, own, why: `${who} ${id}${own ? ' own part' : ''}` }))));
/** All that the room knows about one choice. */
const chosen = ({ who, id, own }, more) => { const x = lib.get(who), part = partOf(x, id, own), { score, rows } = file(part.file), band = file(id).score, page = pageOf(score, rows, part, x); return { x, part, score, band, page, notes: page.notes, ...(more && program({ band, score, notes: page.notes, part, x, lib, ...more })) }; };
/** Ways of which each one is different in this: many instruments read or hear the same. */
const each = key => { const seen = new Map(); for (const w of ways) { const k = JSON.stringify(key(partOf(lib.get(w.who), w.id, w.own))); if (!seen.has(k)) seen.set(k, w); } return [...seen.values()]; };
const near = (a, b, why, d = 1e-6) => assert.ok(Math.abs(a - b) < d, `${why}: ${a} and not ${b}`);

test('an address names the instrument and the piece, and a word that nobody knows falls away', () => {
  for (const who of ALL) for (const { id } of pieces) assert.deepEqual(asked(`${who}-${id}`, pieces), { who, piece: id }); assert.deepEqual(asked('bass-clarinet', pieces), { who: 'bass-clarinet', piece: null }); assert.deepEqual(asked('band-hero', pieces), { who: null, piece: 'band-hero' });
  for (const arg of ['', 'kazoo-band-joy', 'clarinets', 'toString', 'clarinet-band-jo']) assert.equal(asked(arg, pieces).piece, null, arg); assert.ok(!canPlay('kazoo') && !canPlay('toString'));
});
test('each player reads notes that his instrument has, in the sound that the letters name', () => {
  const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  for (const way of ways) {
    const { x, part, page } = chosen(way), drum = DRUMS.includes(way.who); assert.ok(page.notes.length > 9, way.why); if (drum) { assert.equal(page.letters.size, 0); continue; }
    for (const e of page.notes) { const sounds = e.note + part.move, text = page.letters.get(String(e.sign)), written = NAMES[text[0]] + [...text.slice(1)].reduce((n, s) => n + (s === '\u266d' ? -1 : 1), 0); assert.equal(((sounds - x.written.shift - written) % 12 + 12) % 12, 0, `${way.why}: ${text}`); assert.ok(sounds >= midi(x.range.low) && sounds <= midi(x.range.high), `${way.why}: ${sounds} is not in its range`); }
    // The print shows the same: each note stands on the line of its letter, near the staff.
    for (const e of page.row.bars.flatMap(b => b.els)) if (e.pitches) { assert.equal('CDEFGAB'[(e.pitches[0].pitch % 7 + 7) % 7], page.letters.get(signOf(e.startChar))[0], way.why); assert.ok(e.pitches[0].verticalPos > -8 && e.pitches[0].verticalPos < 18, `${way.why}: too far from the staff`); }
  }
  const first = (who, id = 'band-joy') => chosen({ who, id, own: false }).page.first; assert.deepEqual(first('clarinet'), { bar: 1, letter: 'E', piano: 'D' }); assert.deepEqual(first('alto-saxophone'), { bar: 1, letter: 'B', piano: 'D' }); assert.deepEqual(first('flute'), { bar: 1, letter: 'D', piano: '' }); assert.equal(chosen({ who: 'flute', id: 'band-hero', own: true }).page.first.bar, 5);
});
test('the band plays what the visitor does not: no other instrument has his note in the same moment', () => {
  for (const way of each(p => [p.file, p.voice, p.move])) for (const hear of [false, true]) {
    const { events, notes, part, at, strokes, beats, from, band, x } = chosen(way, { speed: .75, hear }), mine = events.filter(e => e.voice === band.voices.length), others = events.filter(e => e.voice < band.voices.length), drum = DRUMS.includes(way.who), count = beats.filter(b => b.count);
    assert.equal(mine.length, hear ? notes.length : 0, way.why); assert.ok(others.length > 100, way.why); if (way.own && !part.move) assert.ok(!others.some(e => e.id === way.who), way.why);
    const key = e => `${e.start.toFixed(2)} ${e.note}`, taken = new Set(notes.map(e => key({ start: at(0) + e.start / .75, note: e.note + part.move }))); if (!drum) assert.ok(!others.some(e => !DRUMS.includes(e.id) && taken.has(key(e))), way.why);
    if (part.band) for (const e of others) if (!DRUMS.includes(e.id)) { const r = lib.get(e.id).range; assert.ok(e.note >= midi(r.low) && e.note <= midi(r.high), `${way.why}: ${e.id} ${e.note}`); }
    // The count is one bar with a click on each beat, and the music begins with the beat after it. Who only listens hears no clicks.
    assert.equal(strokes.length, count.length); assert.equal(strokes.length, hear ? 0 : beats.find(b => !b.count).of, way.why); const one = beats[0].usual; strokes.forEach((s, i) => near(s.start, i * one, way.why)); near(from, strokes.length * one, way.why); near(at(0), from, way.why); assert.ok(Math.min(...events.map(e => e.start)) >= from - 1e-6, way.why); assert.equal(x.id, way.who);
  }
});

/** A sound card whose clock runs only when the test says so. */
function studio(t) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] }); const ctx = { currentTime: 10, outputLatency: 0 }, played = [], sound = { delay: 0, wake: () => ctx, ready: async () => {}, play: (id, note, o) => { played.push({ id, note, when: ctx.currentTime + o.at }); return { stop() {} }; } }; t.mock.method(performance, 'now', () => ctx.currentTime * 1000);
  const rest = async () => { for (let i = 0; i < 60; i++) await Promise.resolve(); }; return { ctx, sound, played, rest, async tick(sec) { ctx.currentTime += sec; t.mock.timers.tick(sec * 1000); await rest(); } };
}
test('the place on the notes goes exactly with the sound, and the lines that come next are there before the eye needs them', async t => {
  const s = studio(t); for (const [who, id, room] of [['clarinet', 'band-joy', 4], ['tuba', 'band-hero', 2], ['recorder', 'band-morning', 6]]) {
    const { events, strokes, beats, until, at, page, band, score } = chosen({ who, id, own: false }, { speed: 1, hear: true }), per = 2, n = Math.ceil(page.row.bars.length / per), linger = beats[0].usual; let marks = [];
    page.row.bars.forEach((b, k) => b.els.forEach(e => { if (e.duration) marks.push({ t: at([e.currentTrackWholeNotes].flat()[0]), line: Math.floor(k / per), sign: e.pitches ? signOf(e.startChar) : null }); })); marks = marks.sort((a, b) => a.t - b.t); assert.ok(score && !strokes.length);
    s.played.length = 0; let over = false; const show = perform(events, s.sound, { lead: linger, until, end: () => { over = true; } }), seen = new Map(), slots = []; await s.rest(); let last = null, t0 = null;
    while (!over) { const t = show.time(true), p = placeAt({ marks, n, room, linger }, t), now = marks[p.i]; if (!show.waiting && t0 === null) t0 = s.ctx.currentTime - t; if (p.heard && now.sign && !seen.has(now.sign)) seen.set(now.sign, s.ctx.currentTime);
      // What one reads now stands there, and it stands there for at least two beats already, but for the first page. Nothing changes in the half that is played.
      assert.ok(p.lines.includes(now.line)); const half = l => Math.floor(p.lines.indexOf(l) / (room / 2)); if (last && p.lines.join() !== last.lines.join()) { const mine = half(now.line), part = l => l.slice(mine * room / 2, (mine + 1) * room / 2).join(); assert.equal(part(p.lines), part(last.lines)); } slots.push({ t, lines: p.lines }); last = p; await s.tick(1 / 60); }
    for (let l = 1; l < n; l++) { const starts = marks.find(m => m.line === l).t, from = slots.find(x => x.lines.includes(l)).t; assert.ok(from <= 0 || from <= starts - 2 * linger, `${who}: line ${l + 1} comes ${(starts - from).toFixed(2)} s before it begins`); }
    const mine = events.filter(e => e.voice === band.voices.length); assert.equal(seen.size, mine.length); for (const e of page.notes) { const want = t0 + at(0) + e.start, shown = seen.get(String(e.sign)); assert.ok(shown >= want - 1e-3 && shown < want + 1 / 60 + 1e-3, `${who} ${id}: ${shown - want}`); const heard = s.played.find(p => p.id === who && Math.abs(p.when - want) < 1e-3); assert.ok(heard, `${who} ${id}: no sound at ${e.start}`); }
  }
});
test('the page has two halves, and it never loses the line that is played', () => {
  assert.deepEqual(standing(3, 4, 2), [0, 1, 2, null]); assert.deepEqual(standing(8, 4, 1), [0, 1, 2, 3]); assert.deepEqual(standing(8, 4, 2, false), [0, 1, 2, 3]); assert.deepEqual(standing(8, 4, 2), [4, 5, 2, 3]); assert.deepEqual(standing(8, 4, 5), [4, 5, 6, 7]); assert.deepEqual(standing(8, 4, 7), [4, 5, 6, 7]); assert.deepEqual(standing(7, 4, 4), [4, 5, 6, null]);
});
test('from one arm away one can read the notes: they stay large, all lines fit, and two lines at least stand ahead', () => {
  const least = {}; for (const way of each(p => [p.file, p.voice, p.to])) for (const [name, W, H, size] of [['360x740', 336, 505, 1.2], ['486x825', 462, 590, 1.4], ['915x412', 703, 396, 1.45], ['1440x900', 1100, 870, 1.45]]) {
    const { page } = chosen(way), n = page.row.bars.length, p = arranged(page.row, W, H, page.letters.size > 0); least[name] = Math.min(least[name] ?? 9, p.k); assert.ok(p.k >= size, `${way.why} ${name}: ${p.k}`); assert.ok(p.rows * p.high * p.k <= H + .5 && p.rows * p.bars >= Math.min(n, 8), `${way.why} ${name}: ${p.rows} lines of ${p.bars} bars`); assert.ok(p.rows % 2 === 0 || p.rows * p.bars >= n);
  } if (process.env.SAY) console.log(least);
});
