// The converter, tried on a score of three bars with two horns and a double bass. The file counts one bar more than the print, as that of Beethoven's Ninth does.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const note = (p, long, more = '') => `<note>${p === 'r' ? '<rest/>' : `<pitch><step>${p[0]}</step><octave>${p[1]}</octave></pitch>`}<duration>${long * 2}</duration>${/~/.test(more) ? '<tie type="start"/>' : ''}<voice>1</voice></note>`;
const sign = inner => `<direction><direction-type>${inner}</direction-type></direction>`, loud = s => sign(`<dynamics>${s}</dynamics>`), words = s => sign(`<words>${s}</words>`);
const part = (id, more, ...bars) => `<part id="${id}">${bars.map((b, i) => `<measure number="${i + 2}">${i ? '' : `<attributes><divisions>2</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time>${more}</attributes>`}${b}</measure>`).join('')}</part>`;
const IN_D = '<transpose><diatonic>-6</diatonic><chromatic>-10</chromatic></transpose>', SCORE = `<score-partwise>${part('H1', IN_D, loud('<p/>') + note('E5', 4), words('cresc.') + note('E5', 2) + note('F5', 2, '~'), loud('<other-dynamics>sempre </other-dynamics><p/>') + note('F5', 2) + note('E5', 1) + note('G5', 1))}${part('H2', IN_D, loud('<p/>') + note('C5', 4), words('cresc.') + note('C5', 2) + note('D5', 2, '~'), loud('<p/><other-dynamics>dolce</other-dynamics>') + note('D5', 2) + note('C5', 1) + note('r', 1))}${part('CB', '', loud('<sf/>') + note('C3', 4), note('C3', 2) + note('G3', 2), note('C3', 1) + note('r', 1) + note('C3', .5) + note('D3', .5) + note('E3', 1))}</score-partwise>`;
/** The text of each voice, bar by bar. Of a voice with "sung" it is the line of its words. */
function text(recipe, score = SCORE) {
  const run = `import sys, json; sys.dont_write_bytecode = True; sys.path.insert(0, ${JSON.stringify(here)}); import from_musicxml as t; from fractions import Fraction as F\nr, x = json.load(sys.stdin); root = t.changed(t.ET.fromstring(x), r)\ndef say(v):\n  s = []; b = t.voice_text(root, v, r, F(1, 4), 0, (4, 4), s); return t.words_of(s, v['sung']) if v.get('sung') else b\nprint(json.dumps({v['id']: say(v) for v in r['voices']}))`;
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
test('a drum without a pitch gets its letter on the staff of a drummer, and a part without one is an error with words', () => {
  const hit = '<note><unpitched/><duration>2</duration><voice>1</voice></note>', score = `<score-partwise>${part('Tg', '', hit + note('r', 3))}</score-partwise>`, one = voices => text({ bars: [2, 2], voices }, score);
  assert.deepEqual(one([{ part: 'Tg', id: 'Tg', drum: 'g' }]).Tg, ['g z3']); assert.throws(() => one([{ part: 'Tg', id: 'Tg' }]), /Tg: this part has no pitches/);
});
test('a length that print does not have is two rests or two tied notes, cut on the beat', () => {
  const score = `<score-partwise>${part('A', '', note('C4', 1.5) + note('r', 2.5), note('r', 2.5) + note('D4', 1.5), note('E4', 2.5) + note('r', 1.5))}</score-partwise>`;
  assert.deepEqual(text({ voices: [{ part: 'A', id: 'A' }] }, score).A, ['C3/2z/ z2', 'z2 z/ D3/2', 'E2- E/ z3/2']);
});
test('where the file writes a breath as a rest, the note goes on as in print, and only the marks of print stay', () => {
  const dot = n => n.replace('</note>', '<notations><articulations><staccato/></articulations></notations></note>'), score = `<score-partwise>${part('A', '', note('C4', 1, '~') + note('C4', .5) + note('r', .5) + dot(note('D4', 1.5)) + note('r', .5), dot(note('E4', 3.5)) + note('r', .5), note('E4', 1) + note('r', 1) + note('r', 2))}</score-partwise>`;
  assert.deepEqual(text({ breath: { '1/2': 'all' }, marks: { A: [2] }, voices: [{ part: 'A', id: 'A' }] }, score).A, ['C2 D2', '.E4', 'E z z2']); assert.equal(text({ breath: { '1/2': [2] }, voices: [{ part: 'A', id: 'A' }] }, score).A[1], '.E4');
});
test('the words come under the notes, from the file or from the recipe, which says how many there are', () => {
  const sung = (n, t, s) => n.replace('</note>', `<lyric><syllabic>${s}</syllabic><text>${t}</text></lyric></note>`), score = `<score-partwise>${part('S', '', sung(note('C4', 1), 'Hal', 'begin') + note('D4', 1) + sung(note('E4', 2), 'le', 'end'), note('r', 4), sung(note('F4', 4), 'jah', 'single'))}</score-partwise>`;
  const words = sung => text({ voices: [{ part: 'S', id: 'S', sung }] }, score).S;
  assert.equal(words(true), 'w:Hal-_ le |  | jah'); assert.equal(words('Hal- le- lu- | jah,~a'), 'w:Hal-le-lu- |  | jah,~a'); assert.throws(() => words('Hal- le- | jah'), /bar 1 of the excerpt has 3 notes and 2 syllables/); assert.throws(() => words('a b c'), /2 bars have notes, and 1 have words/);
});
test('a new tempo stands in the first voice, within its bar, and short notes get a finer count', () => {
  const { Hn, Cb } = text({ turns: [[2, 2, '1/4=40']], changes: [{ parts: ['CB'], bar: 3, notes: ['C3:1/8 D3:1/8 E3:1/4 F3:1/2 r:3'] }] }); assert.match(Hn[1], /^\S+ \[Q:1\/4=40\]/); assert.equal(Cb[2], 'C,/8D,/8E,/4F,/ z3'); assert.equal(Cb[1], 'C,2 G,2');
});
test('a bar for two hands can be written anew, each hand on its staff', () => {
  const on = (n, s) => n.replace('</note>', `<staff>${s}</staff></note>`), score = `<score-partwise>${part('P', '', on(note('C5', 4), 1) + '<backup><duration>8</duration></backup>' + on(note('C3', 4), 2), on(note('D5', 4), 1))}</score-partwise>`;
  assert.deepEqual(text({ changes: [{ parts: ['P'], bar: 1, staves: ['1', '2'], notes: ['E4+G4:1^ r:3', 'C3:1^ r:3'] }], voices: [{ part: 'P', id: 'R', staff: '1' }, { part: 'P', id: 'L', staff: '2' }] }, score), { R: ['!fermata![EG] z3', 'd4'], L: ['!fermata!C, z3', 'z4'] });
});
