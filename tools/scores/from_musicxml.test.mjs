// The converter, tried on a score of three bars with two horns and a double bass. The file counts one bar more than the print, as that of Beethoven's Ninth does.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const note = (p, long, more = '') => `<note>${p === 'r' ? '<rest/>' : `<pitch><step>${p[0]}</step><octave>${p[1]}</octave></pitch>`}<duration>${long * 2}</duration>${/~/.test(more) ? '<tie type="start"/>' : ''}<voice>1</voice></note>`;
const sign = inner => `<direction><direction-type>${inner}</direction-type></direction>`, loud = s => sign(`<dynamics>${s}</dynamics>`), words = s => sign(`<words>${s}</words>`);
const part = (id, more, ...bars) => `<part id="${id}">${bars.map((b, i) => `<measure number="${i + 2}">${i ? '' : `<attributes><divisions>2</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time>${more}</attributes>`}${b}</measure>`).join('')}</part>`;
const IN_D = '<transpose><diatonic>-6</diatonic><chromatic>-10</chromatic></transpose>', SCORE = `<score-partwise>${part('H1', IN_D, loud('<p/>') + note('E5', 4), words('cresc.') + note('E5', 2) + note('F5', 2, '~'), loud('<other-dynamics>sempre </other-dynamics><p/>') + note('F5', 2) + note('E5', 1) + note('G5', 1))}${part('H2', IN_D, loud('<p/>') + note('C5', 4), words('cresc.') + note('C5', 2) + note('D5', 2, '~'), loud('<p/><other-dynamics>dolce</other-dynamics>') + note('D5', 2) + note('C5', 1) + note('r', 1))}${part('CB', '', loud('<sf/>') + note('C3', 4), note('C3', 2) + note('G3', 2), note('C3', 1) + note('r', 1) + note('C3', .5) + note('D3', .5) + note('E3', 1))}</score-partwise>`;
/** The text of each voice, bar by bar. */
function text(recipe, score = SCORE) {
  const run = `import sys, json; sys.dont_write_bytecode = True; sys.path.insert(0, ${JSON.stringify(here)}); import from_musicxml as t; from fractions import Fraction as F\nr, x = json.load(sys.stdin); root = t.changed(t.ET.fromstring(x), r); print(json.dumps({v['id']: t.voice_text(root, v, r, F(1, 4), 0, (4, 4)) for v in r['voices']}))`;
  return JSON.parse(execFileSync('python3', ['-I', '-c', run], { input: JSON.stringify([{ bars: [2, 4], first: 1, unit: '1/4', words: true, voices: [{ part: ['H1', 'H2'], id: 'Hn' }, { part: 'CB', id: 'Cb' }], ...recipe }, score]) }));
}
test('two players on one staff, "cresc." up to the next sign, "sempre p" and "p dolce" are p, and a horn in D sounds lower', () => {
  const { Hn, Cb } = text({}); assert.deepEqual(Hn, ['!p![D^F]4', '!<(![D^F]2 [EG]2-!<)!', '!p![EG]2 [D^F] A']); assert.deepEqual(Cb, ['!sfz!C,4', 'C,2 G,2', 'C, z C,/D,/ E,']);
});
test('a change counts its bars as in print, goes on over a bar line, and has slurs, dots and signs', () => {
  const { Cb } = text({ changes: [{ parts: ['CB'], bar: 1, without: ['sf'], signs: ['f'], notes: ['(C3:3 D3:1) | E3:1. (F3:1/2 G3:1/2 A3:2)'] }] }); assert.deepEqual(Cb, ['!f!(C,3 D,)', '.E, (F,/G,/ A,2)', 'C, z C,/D,/ E,']);
});
test('from a bar on a player can read in another key', () => {
  const { Cb } = text({ changes: [{ parts: ['CB'], bar: 2, reads: [-1, -2, -3], notes: ['F4:4'] }] }); assert.equal(Cb[1], 'D4');
});
test('an excerpt can end where the piece goes on: all hold the note that they begin there', () => {
  const { Hn, Cb } = text({ beats: [0, 3], close: [2, 1] }); assert.equal(Hn[2], '!p![EG]2 !fermata![D^F]'); assert.equal(Cb[2], 'C, z !fermata!C,');
});
test('strokes through the stem are repeated notes, a hold on a rest is there once, and a chord can end while one of its notes goes on', () => {
  const strokes = n => note('C4', 4).replace('</voice>', `</voice><type>whole</type><notations><ornaments><tremolo type="single">${n}</tremolo></ornaments></notations>`), hold = note('r', 4).replace('</note>', '<notations><fermata/></notations></note>'), score = `<score-partwise>${part('A', '', strokes(1), hold, note('C4', 4))}${part('B', '', strokes(3), hold, note('E4', 4))}</score-partwise>`;
  const { A, B, AB } = text({ voices: [{ part: 'A', id: 'A' }, { part: 'B', id: 'B' }, { part: ['A', 'B'], id: 'AB' }], changes: [{ parts: ['A'], bar: 3, notes: ['G3+B3+G4~:2 G4:2^'] }] }, score); assert.deepEqual(A, ['C/C/ C/C/ C/C/ C/C/', '!fermata!z4', '[G,B,G-]2 !fermata!G2']); assert.deepEqual([B[0], AB[1]], ['C4', '!fermata!z4']);
});
