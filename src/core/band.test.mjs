// node --test src/core/band.test.mjs
import '../../tools/scores/cdn.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { lib } from '../../tools/data.mjs'; import { namesOf, short } from './advice.js'; import { perform } from '../sound/perform.js'; import { kindOf } from './marks.js'; import { handsOf } from './fingers.js'; import { under } from './grips.js'; import { midi } from './music.js'; import { printed, signOf } from './printed.js';
const { ALONE, BAND, OTHERS, asked, canPlay, hasPart, homeOf, pageOf, partOf, placeAt, playerOf, program, standing } = await import('./band.js'), { parse } = await import('./score.js'), { arranged } = await import('./stand.js'), { print } = await import('./board.js'), { engrave } = await import('./engraver.js');
const read = f => fs.readFileSync(new URL(`../../data/band/${f}`, import.meta.url), 'utf8'), pieces = JSON.parse(read('pieces.json')).pieces.filter(p => !p.lead) /* the others are small scores: core/voices.test.mjs and scenes/practice/pieces.test.mjs */, texts = new Map(), file = name => { if (!texts.has(name)) { const score = parse(read(`${name}.abc`), { lib }); texts.set(name, { score, rows: printed(score.tune) }); } return texts.get(name); };
const ALL = [...BAND, ...OTHERS], DRUMS = ['snare-drum', 'bass-drum'], ways = pieces.flatMap(({ id }) => ALL.flatMap(who => [false, ...(hasPart(who) ? [true] : [])].map(own => ({ who, id, own, why: `${who} ${id}${own ? ' own part' : ''}` }))));
/** All that the room knows about one choice. */
const chosen = ({ who, id, own }, more) => { const x = playerOf(lib, who), part = partOf(x, id, own), { score, rows } = file(part.file), band = file(id).score, page = pageOf(score, rows, part, x); return { x, part, score, band, page, notes: page.notes, ...(more && program({ band, score, notes: page.notes, part, x, lib, ...more })) }; };
/** Ways of which each one is different in this: many instruments read or hear the same. */
const each = key => { const seen = new Map(); for (const w of ways) { const k = JSON.stringify(key(partOf(playerOf(lib, w.who), w.id, w.own))); if (!seen.has(k)) seen.set(k, w); } return [...seen.values()]; };
const near = (a, b, why, d = 1e-6) => assert.ok(Math.abs(a - b) < d, `${why}: ${a} and not ${b}`);

test('an address names the instrument and the piece, and a word that nobody knows falls away', () => {
  for (const who of ALL) for (const { id } of pieces) assert.deepEqual(asked(`${who}-${id}`, pieces), { who, piece: id }); assert.deepEqual(asked('bass-clarinet', pieces), { who: 'bass-clarinet', piece: null }); assert.deepEqual(asked('band-hero', pieces), { who: null, piece: 'band-hero' });
  for (const arg of ['', 'kazoo-band-joy', 'clarinets', 'toString', 'clarinet-band-jo']) assert.equal(asked(arg, pieces).piece, null, arg); assert.ok(!canPlay('kazoo') && !canPlay('toString'));
});
test('the first scale of a player begins on the note with which his tune for the first weeks begins, or lower: on a G for each saxophone, and below the break on the E flat clarinet', () => {
  const reads = who => homeOf(who) - playerOf(lib, who).written.shift, lower = ['tenor-saxophone', 'soprano-saxophone', 'baroque-flute', 'e-flat-clarinet']; for (const who of ALL.filter(w => !DRUMS.includes(w))) { const { part, notes } = chosen({ who, id: 'band-au-clair', own: false }), tune = notes[0].note + part.move; if (lower.includes(who)) assert.ok(homeOf(who) < tune && homeOf(who) > tune - 12, who); else assert.equal(homeOf(who), tune, who); }
  for (const who of ['alto-saxophone', 'baritone-saxophone', ...lower.slice(0, 3)]) assert.equal(reads(who), midi('G4'), who); assert.equal(reads('e-flat-clarinet'), reads('clarinet'));
});
test('who has no instrument can hum, sing or whistle: he borrows a page and a sound, and the piece has the same bars', () => {
  for (const who of Object.keys(ALONE)) for (const { id } of pieces) { const { x, page, events, score } = chosen({ who, id, own: false }, { hear: true }), mine = events.filter(e => e.voice === score.voices.length); assert.ok(x.name && x.section === 'voice' && canPlay(who) && !hasPart(who)); assert.equal(mine.length, page.notes.length); assert.ok(mine.every(e => e.id === x.like && lib.has(e.id)), 'a sound that the page has'); }
  assert.equal(playerOf(lib, 'clarinet'), lib.get('clarinet')); assert.equal(playerOf(lib, 'toString'), undefined);
});
test('the judge is strict only with who has keys, valves, holes or frets', () => { const of = id => kindOf(playerOf(lib, id)); for (const id of ['humming', 'tenor', 'choir']) assert.equal(of(id), 'voice', id); assert.equal(of('whistling'), 'whistle'); for (const id of ['violin', 'cello', 'trombone', 'bass-trombone']) assert.equal(of(id), 'made', id); for (const id of ['clarinet', 'trumpet', 'recorder', 'grand-piano', 'electric-bass', 'tenor-horn']) assert.equal(of(id), 'fixed', id); });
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
test('the judge gets each printed note at the second where it stands on the page, with the name that the page prints, and may be lenient after a comma or a rest', () => {
  for (const way of ways) {
    const { x, page, tones, at, beats } = chosen(way, { speed: .7 }), printed = new Map(page.row.bars.flatMap(b => b.els).filter(e => e.pitches).map(e => [signOf(e.startChar), at([e.currentTrackWholeNotes].flat()[0])])); assert.equal(tones.length, page.notes.length, way.why); for (const n of tones) near(n.t, printed.get(n.sign), `${way.why}: note ${n.sign}`, .002);
    if (!DRUMS.includes(way.who)) { const name = namesOf(tones, page.letters, -x.written.shift); for (const n of tones) assert.equal(short(name(n.midi)), page.letters.get(n.sign), `${way.why}: note ${n.sign}`); } const els = page.row.bars.flatMap(b => b.els).filter(e => e.duration), after = els.flatMap((e, i) => (i && e.pitches && (els[i - 1].rest || els[i - 1].decoration?.includes('breath')) ? [signOf(e.startChar)] : [])); assert.deepEqual(tones.filter(n => n.breath).map(n => n.sign), after.filter(s => s !== tones[0].sign), way.why); near(beats.find(b => !b.count).t, at(0), way.why);
  }
});
test('two bars alone are the same music: one bar of counting, and then these bars and nothing else', () => {
  for (const way of each(p => [p.file, p.voice, p.move])) {
    const all = chosen(way, { speed: .5 }), some = chosen(way, { speed: .5, bars: [5, 6] }), from = all.beats.find(b => b.bar === 5 && !b.count).t, to = all.beats.find(b => b.bar === 7 && !b.count).t, move = some.from - from, plain = (l, d = 0) => l.filter(e => (e.start ?? e.t) > from - .01 && (e.start ?? e.t) < to - .01).map(e => `${((e.start ?? e.t) + d).toFixed(3)} ${e.id} ${e.note ?? e.midi}`);
    assert.deepEqual(some.events.map(e => `${e.start.toFixed(3)} ${e.id} ${e.note}`), plain(all.events, move), way.why); assert.deepEqual(some.tones.map(e => `${e.t.toFixed(3)} ${undefined} ${e.midi}`), plain(all.tones, move), way.why); assert.equal(some.strokes.length, some.beats[0].of); near(some.until, to + move, way.why, .2); assert.deepEqual([...new Set(some.beats.filter(b => !b.count).map(b => b.bar))], [5, 6]);
  }
});
test('the band leaves the notes to the visitor: from breath to breath a player plays all of his line or rests, and nobody plays mostly the notes of the visitor', () => {
  for (const way of each(p => [p.file, p.voice, p.move])) for (const hear of [false, true]) {
    const { events, notes, part, at, strokes, beats, from, band, x } = chosen(way, { speed: .75, hear }), mine = events.filter(e => e.voice === band.voices.length), others = events.filter(e => e.voice < band.voices.length), drum = DRUMS.includes(way.who), count = beats.filter(b => b.count);
    assert.equal(mine.length, hear ? notes.length : 0, way.why); assert.ok(others.length > 100, way.why); if (way.own && !part.move) assert.ok(!others.some(e => e.id === way.who), way.why);
    const bar = at(band.bars[1].w) - at(0), key = (t, note) => `${Math.round(t * 50)} ${note}`, taken = new Set(drum ? [] : notes.flatMap(e => [-1, 0, 1].map(d => key(at(0) + e.start / .75 + d / 50, e.note + part.move)))), all = new Map(), rows = new Map(); const two = t => Math.floor((t - at(0) + .01) / (2 * bar));
    for (const e of band.events) { const k = `${e.voice} ${two(at(0) + e.start / .75)}`; all.set(k, (all.get(k) || 0) + 1); } for (const e of others) { const k = `${e.voice} ${two(e.start)}`; rows.set(k, [...(rows.get(k) || []), e]); }
    for (const [k, l] of rows) { assert.equal(l.length, all.get(k), `${way.why}: ${l[0].id} goes out in the middle of ${k}`); if (!DRUMS.includes(l[0].id)) assert.ok(l.filter(e => taken.has(key(e.start, e.note))).length < l.length / 2, `${way.why}: ${l[0].id} plays the part of the visitor in ${k}`); }
    for (let k = 0; k < band.bars.length; k++) assert.ok(events.some(e => e.start < at(0) + (k + 1) * bar - .01 && e.start + e.dur > at(0) + k * bar + .01), `${way.why}: nobody plays in bar ${k + 1}`);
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
test('with the fingers under the notes a small screen shows fewer bars and not smaller notes, and four bars stand there at least', () => {
  const facts = JSON.parse(fs.readFileSync(new URL('../../data/fingers.json', import.meta.url), 'utf8')), least = {}, seen = new Set(); for (const way of ways) {
    const c = chosen(way), { row, each } = handsOf(facts, { who: c.x, part: c.part, page: c.page }, way.id, way.own), line = row.kind && under(row, each.map(e => e.f)), key = [c.part.file, c.part.voice, c.part.to, line?.high].join(); if (!line || seen.has(key)) continue; seen.add(key); const print = c.page.row, n = print.bars.length;
    for (const [name, W, H] of [['360x640', 336, 405], ['360x740', 336, 505], ['486x825', 462, 590], ['915x412', 703, 396], ['1440x900', 1100, 870]]) { const p = arranged(print, W, H, true, 0, line.high); least[name] = Math.min(least[name] ?? 9, p.k); assert.ok(p.k >= 1.29, `${way.why} ${name}: a staff of ${p.k * 31} pixels, and 40 are 7 mm on a phone`); assert.ok(p.rows * p.high * p.k <= H + .5 && p.rows * p.bars >= Math.min(n, 4), `${way.why} ${name}: ${p.rows} lines of ${p.bars} bars`); }
  } if (process.env.SAY) console.log(least);
});
test('in a very small window the notes get the room of the fingers', () => {
  const { page } = chosen({ who: 'clarinet', id: 'band-hero', own: false }), at = (W, H, hands) => arranged(page.row, W, H, true, 0, hands), [small, bare] = [at(300, 180, 48), at(300, 180, 0)]; assert.equal(small.hands, 0); assert.deepEqual(small, bare); assert.equal(at(336, 505, 48).hands, 48);
});
test('no beam goes up to the rings below the line above', () => {
  const RING = 3.4 * .72 * 31 / 4 /* below the letters: the lower edge of a ring of core/aid.js, which is .72 spaces large and hangs 2.4 of them deep */; let least = 99;
  for (const way of each(p => [p.file, p.voice])) { const { page, score } = chosen(way), one = print(score, page.row), p = arranged(page.row, 336, 505, page.letters.size > 0, 23); for (let from = p.bars; from < one.row.bars.length; from += p.bars) {
    const bars = one.row.bars.slice(from, from + p.bars).map(b => ({ ...b, els: b.els.map(({ decoration, ...e }) => e) })); if (!bars.some(b => b.els.some(e => e.pitches && e.duration < .25))) continue; const s = engrave({ rows: [{ staff: 0, bars }], fonts: one.fonts, from, names: null, number: null, letters: 9, width: p.wide });
    for (const [, d] of s.svg.join('').matchAll(/ d="([^"]*)"/g)) if (/^M [\d.]+ [\d.-]+L/.test(d)) for (const [, y] of d.matchAll(/[ML] ?-?[\d.]+ (-?[\d.]+)/g)) least = Math.min(least, p.high - 31 - p.down - RING - (s.top - y)); } } assert.ok(least > 0 && least < 99, `${least}`);
});
test('a comma stands after its note and before the next sign, and no letter touches a stem or a beam', () => {
  let commas = 0, near = 99; for (const way of each(p => [p.file, p.voice])) {
    const { page, score } = chosen(way), letters = page.letters.size > 0, one = print(score, page.row), p = arranged(page.row, 336, 505, letters), bars = one.row.bars.map(b => ({ ...b, els: b.els.map(e => (e.decoration ? { ...e, decoration: e.decoration.filter(d => d === 'breath') } : e)) })), place = e => [e.currentTrackWholeNotes].flat()[0];
    for (let from = 0; from < bars.length; from += p.bars) {
      const mine = bars.slice(from, from + p.bars), els = mine.flatMap(b => b.els).filter(e => e.duration), breaths = els.filter(e => e.decoration?.length); if (!breaths.length && !els.some(e => e.pitches && e.duration < .25)) continue;
      const s = engrave({ rows: [{ staff: 0, bars: mine }], fonts: one.fonts, from, names: null, number: null, letters: 9, width: p.wide }), paths = [...s.svg.join('').matchAll(/ d="([^"]*)"/g)].map(m => m[1]), x = new Map(s.moments), signs = breaths.length ? paths.slice(-breaths.length).map(d => d.match(/^M (\S+) ([\d.-]+)/).slice(1).map(Number)) : [];
      breaths.forEach((e, i) => { const [at, y] = signs[i], own = x.get(place(e)), after = els[els.indexOf(e) + 1]; commas++; assert.ok(at > own + 8 && at + 4 < (after ? x.get(place(after)) : s.width) && y < s.top, `${way.why}: a comma at ${at}, ${y}, and its note at ${own}`); });
      if (letters) for (const d of paths) if (/^M [\d.]+ [\d.]+L/.test(d) || /z$/.test(d)) for (const [, , y] of d.matchAll(/[ML] ?(-?[\d.]+) (-?[\d.]+)/g)) near = Math.min(near, s.top + p.down - .74 * 14.7 + 31 - y);
    }
  } assert.ok(commas > 100 && near > 1, `${commas} commas, and ${near} pixels below the notes`);
});
