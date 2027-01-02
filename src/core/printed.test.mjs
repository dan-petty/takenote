import '../../tools/scores/cdn.mjs';
import assert from 'node:assert/strict'; import fs from 'node:fs'; import test from 'node:test';
const { parse, natural, reading } = await import('./score.js'), { engrave, engraver } = await import('./engraver.js'), { brief, fitted, following, lights, lines, printed, readAs, runs, signOf, tall, wide } = await import('./printed.js');
const json = f => JSON.parse(fs.readFileSync(new URL(`../../data/${f}`, import.meta.url))), lib = new Map(fs.readdirSync(new URL('../../data/instruments', import.meta.url)).flatMap(f => json(`instruments/${f}`).items.map(x => [x.id, x])));
const fontsOf = s => Object.fromEntries(Object.entries(s.tune.formatting).filter(([k]) => /font$|^(percmap|graceSlurs|flatbeams)$/.test(k)));
const text = (body, more = '') => `X:1\nT:t\nM:4/4\nL:1/4\nQ:1/4=60\n${more}K:C\n${body}`, one = (s, rows = printed(s.tune)) => engrave({ rows, fonts: fontsOf(s), from: 0, names: null, number: null, width: 900 }), near = (a, b, d = .01) => assert.ok(Math.abs(a - b) < d, `${a} and not ${b}`);
/** Each sign of a drawing, and how many times it is there. */
const signs = page => page.svg.join('').match(/data-sign="[^"]*"/g)?.map(s => s.slice(11, -1)) || [];

for (const { id } of json('scores/index.json').pieces) test(`${id}: each note that sounds finds its sign in the line that stands there`, () => {
  const s = parse(fs.readFileSync(new URL(`../../data/scores/${id}.abc`, import.meta.url), 'utf8'), { lib }), rows = printed(s.tune), n = rows[0].bars.length, turns = rows[0].bars.flatMap((b, k) => b.w.map(w => ({ at: s.at(w), k, w }))).sort((a, b) => a.at - b.at);
  const parts = rows.length > 9 ? [0, rows.length >> 1, rows.length - 1].map(i => [i]) /* an orchestra takes long: three of its players here, and the arithmetic of all of them */ : [rows.map((_, i) => i)];
  for (const r of rows) assert.equal(r.bars.length, n); for (const e of s.events) assert.ok(e.sign >= 0, 'a note without a place in the text');
  const written = new Set(rows.flatMap(r => r.bars.flatMap(b => b.els)).filter(e => e.pitches).flatMap(e => [signOf(e.startChar), ...(e.gracenotes || []).map((_, i) => signOf(e.startChar, i + 1))])), lit = lights(s.events); for (const l of lit) assert.ok(written.has(l.sign), `${l.sign} at ${l.on}`);
  for (const part of parts) {
    const mine = part.map(i => rows[i]), split = lines(Array.from({ length: n }, (_, k) => wide(mine, k)), 700), pages = split.map(([a, b]) => engrave({ rows: mine.map(r => ({ staff: r.staff, bars: r.bars.slice(a, b) })), fonts: fontsOf(s), from: a, names: null, number: a + 1, width: 800 })), has = pages.map(p => new Set(signs(p))), all = runs(turns, split), voices = s.voices.filter(v => part.includes(v.row)).map(v => v.index);
    for (const l of lights(s.events.filter(e => voices.includes(e.voice)))) { const { line, turns: t } = all.findLast(r => r.turns[0].at <= l.on + .02); assert.ok(has[line].has(l.sign), `${id}: no sign ${l.sign} at second ${l.on.toFixed(2)} in line ${line}`); const turn = t.findLast(x => x.at <= l.on + .02); assert.ok(pages[line].bars.some(([k, a, b]) => k === turn.k && b > a)); }
    for (const p of pages) { for (const [k, a, b] of p.bars) assert.ok(b - a > 8, `bar ${k} has no room`); assert.ok(p.width < 800 * 1.2, `a line is ${Math.round(p.width)} wide`); }
  }
});
test('the staff of a drum has no sharps and no flats at its beginning, and the others keep theirs', () => {
  const s = parse('X:1\nM:4/4\nL:1/4\nQ:1/4=60\nK:D\nV:1 name="Violin"\nV:2 name="Snare drum" clef=perc\n[V:1] DEFG | [K:F] ABcd |\n[V:2] cccc | [K:F] cccc |\n', { lib }), count = r => r.bars.map(b => b.key.accidentals.length); assert.deepEqual(printed(s.tune).map(count), [[2, 3], [0, 0]]);
});
test('a bar without notes shows a rest for the whole bar, but a rest in an upbeat has its own length', () => {
  const shapes = body => [...one(parse(text(body), { lib })).svg.join('').matchAll(/ d="M [\d.]+ [\d.]+([cl][^"]+)"/g)].map(m => m[1]), only = (a, b) => shapes(a).filter(d => !shapes(b).includes(d)), none = 'c4 | c4', [quarter] = only('z c3 | c4', none), [whole] = only('z4 | c4', none); assert.ok(quarter && whole && quarter !== whole);
  assert.deepEqual(only('z | c4 | z3 | c4', none), [quarter, whole]);
});
test('a tied note goes on in its next sign, and a rest or a new note ends it', () => {
  const s = parse(text('C4- | C2 D2 |')), l = lights(s.events), [a, b, c] = [...new Set(l.map(x => x.sign))]; assert.equal(l.length, 3); assert.deepEqual(l.map(x => x.sign), [a, b, c]); near(l[0].off, 4); near(l[1].on, 4); near(l[1].off, 6, .1); near(l[2].on, 6);
  assert.deepEqual(signs(one(s)), [a, b, c]);
});
test('a chord with one tied note lights the next chord for that note', () => {
  const s = parse(text('[CE-]2 [EG]2 |')), l = lights(s.events), last = l.filter(x => x.sign === l.at(-1).sign); assert.ok(l.at(-1).on >= 1.9); assert.equal(new Set(l.map(x => x.sign)).size, 2); assert.ok(last.length <= 2);
});
test('a trill is one light, and each small note has its own', () => {
  const t = lights(parse(text('Tc4 | d4 |')).events); assert.equal(t.length, 2); near(t[0].off, 4, .2); near(t[1].on, 4);
  const s = parse(text('{de}c2 g2 |')), g = lights(s.events), at = g.at(-2).sign; assert.deepEqual(g.slice(0, 3).map(x => x.sign), [`${at}.1`, `${at}.2`, at]); assert.deepEqual(new Set(signs(one(s))), new Set(g.map(x => x.sign)));
});
test('the same note again is a new light', () => { const l = lights(parse(text('C C C C |')).events); assert.equal(l.length, 4); for (let i = 1; i < 4; i++) assert.ok(l[i].on >= l[i - 1].off); });
test('a repeat brings its line again', () => {
  const s = parse(text('|: C4 | D4 :| E4 |')), rows = printed(s.tune), turns = rows[0].bars.flatMap((b, k) => b.w.map(w => ({ at: s.at(w), k, w }))).sort((a, b) => a.at - b.at); assert.deepEqual(turns.map(t => t.k), [0, 1, 0, 1, 2]); near(turns[2].at, 8);
  assert.deepEqual(runs(turns, [[0, 1], [1, 3]]).map(r => r.line), [0, 1, 0, 1]); assert.equal(runs(turns, [[0, 3]]).length, 1);
});
test('lines that stand side by side have their first staff line at one height, and each fits its place', () => {
  const at = { wide: 360, high: 64, top: 16, k: .5 }; for (const p of [{ width: 700, top: 40, high: 120 }, { width: 700, top: 70, high: 190 }, { width: 900, top: 25, high: 90 }]) { const { scale, y } = fitted(p, at), on = v => (v - y) * scale; assert.ok(Math.abs(on(p.top) - at.top) < 1e-9); assert.ok(on(p.high) <= at.high + 1e-9 && p.width * scale <= at.wide + 1e-9 && scale <= at.k); }
});
test('the lines hold all bars, none is too full, and none is nearly empty', () => {
  for (const [w, room] of [[[50, 60, 70, 80, 90, 40, 30], 200], [[300, 20, 20], 100], [Array(33).fill(60), 420], [[10], 5]]) {
    const out = lines(w, room); assert.deepEqual(out.flatMap(([a, b]) => Array.from({ length: b - a }, (_, i) => a + i)), w.map((_, i) => i)); for (const [a, b] of out) assert.ok(b - a === 1 || w.slice(a, b).reduce((x, y) => x + y) <= room);
  }
  const even = lines(Array(9).fill(100), 800); assert.deepEqual(even.map(([a, b]) => b - a), [5, 4]);
});
test('what the player reads sounds as before: each sign of the key and each sharp or flat', () => {
  const BY = { dblflat: -2, flat: -1, natural: 0, sharp: 1, dblsharp: 2 }, mod = (a, b) => ((a % b) + b) % b, sign = (key, step) => { const a = (key.accidentals || []).find(a => 'cdefgab'.indexOf(a.note.toLowerCase()) === mod(step, 7)); return a ? BY[a.acc] : 0; }; let seen = 0;
  for (const { id } of json('scores/index.json').pieces) {
    const s = parse(fs.readFileSync(new URL(`../../data/scores/${id}.abc`, import.meta.url), 'utf8'), { lib }), rows = printed(s.tune);
    for (const v of s.voices) { const to = reading(v, lib.get(v.id)), row = rows[v.row], out = readAs(row, to); if (out === row) continue; seen++;
      row.bars.forEach((b, k) => { const c = out.bars[k]; for (let step = 0; step < 7; step++) assert.equal(natural(step - to.steps) + sign(c.key, step - to.steps) + to.shift, natural(step) + sign(b.key, step), `${id}, ${v.name}, bar ${k}`);
        const was = b.els.filter(e => e.pitches).flatMap(e => e.pitches), is = c.els.filter(e => e.pitches).flatMap(e => e.pitches); assert.equal(is.length, was.length); was.forEach((p, i) => { assert.equal(is[i].accidental === undefined, p.accidental === undefined); if (p.accidental in BY) assert.equal(natural(is[i].pitch) + BY[is[i].accidental] + to.shift, natural(p.pitch) + BY[p.accidental]); }); });
    }
  }
  assert.ok(seen > 20);
});
test('a line is about as high as the page thinks before it is drawn', () => {
  for (const id of ['beethoven-5', 'vienna-1781', 'quoniam']) { const s = parse(fs.readFileSync(new URL(`../../data/scores/${id}.abc`, import.meta.url), 'utf8'), { lib }), rows = printed(s.tune).slice(0, 5), page = engrave({ rows: rows.map(r => ({ staff: r.staff, bars: r.bars.slice(0, 3) })), fonts: fontsOf(s), from: 0, names: null, number: null, width: 900 }), [top, high] = tall(rows, 0, 3); assert.ok(page.high / high > .75 && page.high / high < 1.15, `${id}: ${page.high} and not ${high}`); assert.ok(Math.abs(page.top - top) < 20); }
});
test('the words of the singers have their place: a line with them is about as wide and as high as the page thinks, and no word touches the next one', () => {
  const s = parse(fs.readFileSync(new URL('../../data/scores/hallelujah.abc', import.meta.url), 'utf8'), { lib }), choir = printed(s.tune).filter(r => r.bars.some(b => b.els.some(e => e.lyric))); assert.equal(choir.length, 4);
  for (const [a, b] of [[3, 8], [41, 47], [52, 58], [85, 92]]) {
    const page = engrave({ rows: choir.map(r => ({ staff: r.staff, bars: r.bars.slice(a, b) })), fonts: fontsOf(s), from: a, names: null, number: null, width: 200 }), plan = Array.from({ length: b - a }, (_, i) => wide(choir, a + i)).reduce((x, y) => x + y), [, high] = tall(choir, a, b); assert.ok(page.width / plan > .9 && page.width / plan < 1.1, `bar ${a + 1}: ${page.width} and not ${plan}`); assert.ok(page.high / high > .9 && page.high / high < 1.1, `bar ${a + 1}: ${page.high} and not ${high}`);
    assert.ok(page.svg.join('').includes('\u00a0Hal-\u00a0') || a === 41);
  }
});
test('the next line is the next one that one hears: what is left out is passed over', () => {
  const all = [[0, 1], [2, 3], [4, 5], [6, 7]].map(l => ({ turns: l.map(at => ({ at })) })), next = (r, ...out) => following(all, r, out); assert.equal(next(0), 1); assert.equal(next(3), Infinity); assert.equal(next(0, [2, 6]), 3); assert.equal(next(0, [2, 4], [4, 6]), 3, 'two places side by side'); assert.equal(next(0, [2, 99]), Infinity, 'nothing comes any more');
  assert.equal(next(0, [2, 3]), 1, 'a part of the line is enough'); assert.equal(next(0, [2, 5.5]), 2, 'a place begins with its upbeat in the middle of a bar'); assert.equal(next(0, [2, 5.999]), 3);
});
test('a name at the edge of the page is short', () => { for (const [a, b] of [['Natural horn 1 in D', 'Horn 1'], ['Grand piano, right hand', 'Right hand'], ['Choir (soprano)', 'Soprano'], ['Violin 1', 'Violin 1']]) assert.equal(brief(a), b); });
test('a fall, a bend and a slide are drawn: a small slur for a slide from below, and a line from head to head under a slur', () => {
  const ways = body => { const { svg } = one(parse(text(body))); return [...svg.join('').matchAll(/<path[^>]* d="([^"]*)"[^>]*stroke-width="1.3"|<path[^>]*stroke-width="1.3"[^>]*>|<path d="(M [^"]*)" fill="none"/g)].map(m => m[1] ?? m[2] ?? ''); }; assert.equal(ways('C D E F |').length, 0); assert.match(ways('C !fall!D E F |')[0], / c 5 0 8 4 9 11$/); assert.match(ways('C !bend!D E F |')[0], / c 2 7 /); assert.match(ways('(C !slide!D) E F |')[0], / L /); assert.equal(ways('!slide!C !fall!!bend!D (!slide!E !slide!F) |').length, 3);
  const ends = body => +/ L (\S+) /.exec(ways(body)[0])[1]; assert.ok(ends('(C !slide!_D) E F |') < ends('(C !slide!D) E F |') + 1, 'it ends before a flat'); const from = body => +/^M (\S+) /.exec(ways(body)[0])[1]; assert.ok(from('!fall!C3 D |') > from('!fall!C2 D2 |') + 4, 'a fall begins behind the dot');
  const size = body => one(parse(text(body))).svg.join('').length; assert.ok(size('!slide!C D E F |') > size('C D E F |') + 40, 'the small slur of the engraver');
});
test('the engraver answers each question, also one that it cannot read', () => {
  const said = [], ask = engraver(m => said.push(m)), s = parse(text('C D E F |')), warn = console.warn; console.warn = () => {}; try { ask({ n: 1, line: { rows: [{}] } }); } finally { console.warn = warn; } ask({ n: 2, line: { rows: printed(s.tune), fonts: fontsOf(s), from: 0, names: null, number: null, width: 500 } });
  assert.deepEqual(said.map(m => m.n), [1, 2]); assert.equal(said[0].page, null); assert.equal(signs(said[1].page).length, 4); assert.deepEqual(structuredClone(said[1].page), said[1].page);
});
