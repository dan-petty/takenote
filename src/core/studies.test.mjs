// node --test src/core/studies.test.mjs
import '../../tools/scores/cdn.mjs'; import test from 'node:test'; import assert from 'node:assert/strict';
import { json, lib, names } from '../../tools/data.mjs'; import { FILES } from './play.js'; import { printed } from './printed.js';
const { canPlay } = await import('./band.js'), { parse } = await import('./score.js'), { breathing, oneLine, textFor } = await import('./studies.js'), { lineOf } = await import('./voices.js'), studies = names('data/play').flatMap(f => json(`play/${f.slice(0, -5)}`).studies ?? []);

test('the button "Practice it" stands only where the parser finds one line of tones', () => {
  assert.ok(studies.length > 20); for (const s of studies) { const score = parse(textFor(s.abc, lib.get(s.for[0]).name), { lib }), at = new Map(); for (const e of score.events.filter(e => !e.grace)) at.set(e.start.toFixed(3), (at.get(e.start.toFixed(3)) ?? 0) + 1); assert.equal(oneLine(s.abc), score.voices.length === 1 && !score.voices[0].drums && Math.max(...at.values()) === 1, s.id); }
  for (const abc of ['K:C\nC[CE]G|', 'V:1\nV:2\nK:C\nC|', 'V:1 clef=perc\nK:C\nC|']) assert.ok(!oneLine(abc), abc); assert.ok(oneLine('K:C\n"Am"C [K:G] D [M:3/4] !f!E | % [CE]'));
});
test('the room finds each of these studies, whoever plays it', () => { const files = new Set(names('data/play').map(f => f.slice(0, -5)).filter(f => f !== 'body')); assert.deepEqual(new Set(FILES), files); });
test('a wind player gets a comma at least where his air ends, never under a slur, and no bar changes', () => {
  const AIR = 9.5, SLOW = 4 / 3, winds = studies.filter(s => oneLine(s.abc) && s.for.some(id => canPlay(id) && /winds|brass/.test(lib.get(id).section))); assert.ok(winds.length > 5);
  for (const s of winds) {
    const text = textFor(s.abc, lib.get(s.for[0]).name), score = parse(text, { lib }), more = breathing(text, score, printed(score.tune), SLOW), again = parse(more, { lib }), rows = printed(again.tune); assert.deepEqual(again.events.map(e => [e.start, e.note]), score.events.map(e => [e.start, e.note]), s.id);
    const { notes } = lineOf(again, rows, 0), commas = new Set(), under = new Set() /* notes after which a slur goes on */; let open = 0, sign, from = notes[0].start, free = false /* since his last breath there was a place for a comma */;
    for (const e of rows[0].bars.flatMap(b => b.els).filter(e => e.pitches)) { const [p] = e.pitches; if (!p.endTie) sign = e.startChar; open += (p.startSlur?.length ?? 0) - (p.endSlur?.length ?? 0); under[open > 0 ? 'add' : 'delete'](sign); if (e.decoration?.includes('breath')) { commas.add(sign); assert.ok(!open, `${s.id}: a comma under a slur`); } }
    notes.forEach((n, i) => { const end = n.start + n.long, next = notes[i + 1]; if (!next) return; /* the last one ends when the player likes */ assert.ok((end - from) * SLOW < AIR + .01 || !free, `${s.id}: ${(end - from) * SLOW} seconds`); if (n.comma || commas.has(n.sign) || next.start > end + .1) { from = next.start; free = false; } else free ||= !under.has(n.sign) && next.start - from > 1.5; });
  }
});
