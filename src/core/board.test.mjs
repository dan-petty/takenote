// node --test src/core/board.test.mjs
import '../../tools/scores/cdn.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { lib } from '../../tools/data.mjs'; import { printed, readAs } from './printed.js';
const R = await import('./reader.js'), { parse } = await import('./score.js'), { plan, print } = await import('./board.js'), { engrave } = await import('./engraver.js'), { phrases } = JSON.parse(fs.readFileSync(new URL('../../data/phrases.json', import.meta.url), 'utf8'));
const texts = new Map(), scoreOf = id => { if (!texts.has(id)) { const s = parse(fs.readFileSync(new URL(`../../data/scores/${id}.abc`, import.meta.url), 'utf8')); texts.set(id, Object.assign(s, { rows: printed(s.tune) })); } return texts.get(id); }, read = new Map(), paper = q => { if (q.piece) { const s = scoreOf(q.piece.piece); return print(s, readAs(s.rows[s.voices[q.piece.v].row], q.to), q.piece.k, q.piece.n); } const abc = R.abcOf(q); if (!read.has(abc)) read.set(abc, print(parse(abc))); return read.get(abc); };
const players = R.PLAYERS.map(id => R.playerOf(lib.get(id))), PHONE = [320, 181], WIDE = [510, 289], real = (one, [a, b], p) => engrave({ rows: [{ staff: 0, bars: one.row.bars.slice(a, b) }], fonts: one.fonts, from: a, names: null, number: null, letters: 8, width: p.wide });

test('all notes of each question have room on the board, also on a small phone, and they stay large enough to read', () => {
  const least = {}; for (const [n, player] of players.entries()) for (const clef of player.clefs) for (const step of R.COURSE) {
    const all = R.round(step, { player, clef, memory: R.memoryOf(null), now: 1e12, random: R.seeded(n + 1), phrases }).map(paper); for (const [W, H] of n < 4 ? [PHONE, WIDE] : [PHONE]) for (const list of step.music ? all.map(o => [o]) : [all]) {
      const p = plan(list.map(o => o.row), W, H), why = `${player.id} ${clef} ${step.id} ${W}`; assert.ok(Math.max(...p.split.map(s => s.length)) * p.high * p.k <= H + .5, `${why}: ${p.split.map(s => s.length)} lines of ${p.high * p.k} pixels`); if (W === 320) least[step.id] = Math.min(least[step.id] ?? 9, p.k); assert.ok(p.k >= (step.music ? .62 : .78), `${why}: size ${p.k}`);
      if (!n && W === 320) list.forEach((o, i) => p.split[i].forEach(l => { const page = real(o, l, p); assert.ok(page.width * p.k <= W * 1.06, `${why}: ${page.width * p.k} pixels wide`) /* show() takes the rest away */; assert.equal(page.svg.join('').includes('undefined'), false); }));
    }
  } if (process.env.SAY) console.log(least);
});
test('music from the middle of a piece shows its meter, and only its own bars', () => { const p = phrases.find(p => p.k > 0), s = scoreOf(p.piece), { row } = print(s, printed(s.tune)[s.voices[p.v].row], p.k, p.n); assert.equal(row.bars.length, p.n); assert.ok(row.bars[0].signs.some(e => e.el_type === 'meter')); });
