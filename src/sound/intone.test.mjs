// node --test src/sound/intone.test.mjs   The parser of the scores comes from the network once, see tools/scores/cdn.mjs.
import '../../tools/scores/cdn.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { intone, reach } from './intone.js'; import { padded } from './sinc.js'; import { Pitched, Tape } from './tape.js'; const { parse } = await import('../core/score.js');
const near = (a, b, d, what = '') => assert.ok(Math.abs(a - b) <= d, `${what} ${a} is not ${b}`), json = f => JSON.parse(fs.readFileSync(new URL(`../../data/${f}`, import.meta.url), 'utf8'));
const chord = (list, id = 'violin', at = 0, dur = 2) => list.map((note, i) => ({ id, note, at, dur, voice: i })), cents = notes => { const m = intone(notes); return notes.map(n => m.get(n) ?? 0); };

test('a major and a minor chord become nearly pure, and the third moves, not the root and the fifth', () => {
  const [c, e, g] = cents(chord([60, 64, 67])); near(e - c, -13.7, 1.5); near(g - c, 2, 1.5); near(c, 0, 4); const [a, d, f] = cents(chord([57, 60, 64])); near(d - a, 15.6, 3); near(f - a, 2, 1.5); near(a, 0, 4);
});
test('the bass and the root carry the chord', () => { const [c, e] = cents(chord([60, 64])); near(e - c, -13.7, 2); assert.ok(-e > 1.5 * c, `${c} ${e}`); const [bass, root, fifth] = cents(chord([52, 60, 67])); near(bass, 0, 8); near(root, 0, 5); near(fifth - root, 2, 1); });
test('a small seventh is in the middle between 4:7 and 5:9, and a chord of equal steps stays', () => { const [g, b, d, f] = cents(chord([55, 59, 62, 65])); near(b - g, -13.7, 3); near(d - g, 2, 3); near(f - g, 0, 5); for (const x of cents(chord([59, 62, 65, 68]))) near(x, 0, 1); });
test('a piano keeps its pitch, and a violin tunes to it', () => {
  const [c, g, e] = cents([...chord([60, 67], 'grand-piano'), { id: 'violin', note: 76, at: 0, dur: 2, voice: 9 }]); assert.deepEqual([c, g], [0, 0]); near(e, -13.7, 3); near(cents([...chord([60, 64, 67], 'grand-piano'), { id: 'violin', note: 64, at: 0, dur: 2, voice: 9 }])[3], 0, 1.5);
  assert.ok(cents([...chord([60], 'harp', 0, 6), { id: 'harp', note: 64, at: 1, dur: .3, voice: 0 }, { id: 'violin', note: 64, at: 0, dur: 6, voice: 9 }])[2] < -8, 'a short note of the harp does not hold a long one');
});
test('two players on one note agree, also when one of them bends less, and octaves nearly', () => {
  const [, e, , same, high] = cents([...chord([60, 64, 67]), { id: 'oboe', note: 64, at: .01, dur: 1.5, voice: 7 }, { id: 'flute', note: 76, at: 0, dur: 2, voice: 8 }]); assert.equal(same, e); near(high, e, 1);
  const third = id => cents([...chord([36, 48, 60, 72], 'pipe-organ', 0, 8), { id: 'violin', note: 64, at: 0, dur: 8, voice: 8 }, { id, note: 64, at: 0, dur: 8, voice: 9 }]).slice(4); assert.deepEqual(third('oboe'), [-12, -12]); assert.ok(third('viola')[0] < -12);
  const [first, second] = cents([{ id: 'violin', note: 64, at: 0, dur: 1, voice: 0 }, { id: 'viola', note: 64, at: .5, dur: 5, voice: 1 }, ...chord([60], 'harp', 3)]); assert.equal(first, second); assert.ok(first < -5, 'the first one hears what comes while the second one still plays');
});
test('the pitch does not drift: C a d G C ten times', () => {
  const round = [[48, 64, 67, 72], [57, 64, 69, 72], [50, 65, 69, 74], [55, 62, 67, 71], [48, 64, 67, 72]], l = cents(Array.from({ length: 10 }, (_, k) => round.flatMap((c, i) => chord(c, 'choir', (k * 5 + i) * 1.5, 1.5))).flat()), mean = k => l.slice(k * 20, k * 20 + 20).reduce((s, x) => s + x, 0) / 20;
  for (let k = 0; k < 10; k++) near(mean(k), 0, 3); near(mean(8), mean(1), .3); assert.ok(l.every(x => Math.abs(x) <= 14));
});
test('a held note has one pitch, and the chords go to it', () => { const l = cents([{ id: 'violin', note: 76, at: 0, dur: 6, voice: 0 }, ...chord([60, 67], 'viola', 0), ...chord([57, 60], 'viola', 2), ...chord([56, 59], 'viola', 4)]); near(l[0] - l[1], -13.7, 5); near(l[0] - l[3], 2, 4); near(l[0] - l[4], -13.7, 5); near(l[0] - l[5], 13.7, 5); });
test('the same note again keeps its pitch in the next chord, and a melody its steps', () => {
  const top = (next, at) => { const l = cents([...chord([60, 67], 'harp'), ...chord([57, 60], 'harp', at), { id: 'violin', note: 64, at: 0, dur: 1.9, voice: 8 }, { id: 'violin', note: next, at, dur: 1.9, voice: 8 }]); return l[5] - l[4]; };
  assert.ok(top(64, 2) < .6 * top(64, 4), 'after a long rest it is a new note'); near(top(64, 2), 0, 6); const turn = (dur, l = cents([...chord([60, 65], 'pipe-organ', 0, 9), { id: 'violin', note: 64, at: 0, dur, voice: 8 }, { id: 'violin', note: 62, at: 4, dur: .3, voice: 8 }])) => l[3]; assert.ok(turn(4) < turn(2), 'a short note follows the one before it');
});
test('a roll is one long note for the others, and a note that is struck twice keeps its pitch', () => {
  const strokes = (id, note, dur = 3) => Array.from({ length: dur * 10 }, (_, i) => ({ id, note, at: i / 10, dur: .09, voice: 0 })), third = l => cents([...l, { id: 'violin', note: 76, at: 0, dur: 3, voice: 9 }]).at(-1); near(third(strokes('marimba', 48)), third([{ id: 'marimba', note: 48, at: 0, dur: 3, voice: 0 }]), .5); assert.ok(third(strokes('marimba', 48)) < -8);
  const drum = cents([...strokes('timpani', 47), ...chord([43, 55, 62, 67], 'cello', 0, 3)]); assert.ok(drum[0] < -5 && drum.slice(0, 30).every(c => c === drum[0]), 'the drum tunes too, and does not change in its roll'); const [a, b] = cents([{ id: 'violin', note: 64, at: 0, dur: .09, voice: 0 }, { id: 'violin', note: 64, at: .1, dur: .4, voice: 0 }, ...chord([60], 'harp', .1, .4)]); assert.equal(a, b); assert.ok(b < -3);
});
test('short notes, a line alone, quarter tones and drums stay as they are', () => {
  assert.deepEqual(cents(chord([60, 64, 67], 'violin', 0, .12)), [0, 0, 0]); const [, short] = cents(chord([60, 64], 'violin', 0, .25)), [, long] = cents(chord([60, 64])); assert.ok(short < 0 && short > long);
  assert.deepEqual(cents([60, 64, 67, 72].map((note, i) => ({ id: 'violin', note, at: i, dur: 1.02, voice: 0 }))), [0, 0, 0, 0]); assert.equal(cents(chord([60, 63.5]))[1], 0); assert.deepEqual(cents([...chord([36], 'tr-808'), ...chord([52])]), [0, 0]);
});
test('who can bend: no keys, no frets, no bars, no electronic ones', () => {
  for (const [id, most] of [['soprano', 20], ['cello', 20], ['trombone', 20], ['trumpet', 12], ['mellophone', 12], ['clarinet', 12], ['timpani', 12], ['pipe-organ', 0], ['harp', 0], ['viola-da-gamba', 0], ['classical-guitar', 0], ['vibraphone', 0], ['theremin', 0], ['clavioline', 0], ['bagpipe', 0], ['regal', 0]]) assert.equal(reach(id), most, id);
  for (const f of ['keyboards', 'plucked', 'tuned-percussion', 'electronic', 'drums-and-effects']) for (const { id } of json(`instruments/${f}.json`).items) if (id !== 'timpani') assert.equal(reach(id), 0, id);
});
test('in the scores of the site the intervals come nearer to pure ones, and a melody keeps its steps', () => {
  const PURE = { 3: 15.6, 4: -13.7, 5: -2, 7: 2, 8: 13.7, 9: -15.6 }; for (const id of ['come-again', 'emperor-quartet', 'vienna-1781', 'alphorn', 'beethoven-5']) {
    const notes = parse(fs.readFileSync(new URL(`../../data/scores/${id}.abc`, import.meta.url), 'utf8')).events.map(e => ({ id: e.id, note: e.note, at: e.start, dur: e.dur, voice: e.voice })), m = intone(notes), of = n => m.get(n) ?? 0; let was = 0, is = 0;
    for (const n of notes) assert.ok(Math.abs(of(n)) <= reach(n.id), `${id}: ${n.id}`); assert.deepEqual(intone(notes), m, 'the answer is always the same');
    for (const [i, a] of notes.entries()) for (let j = i + 1; j < notes.length && notes[j].at < a.at + a.dur - .4; j++) { const b = notes[j], [p, q] = a.note < b.note ? [a, b] : [b, a], pure = PURE[(q.note - p.note) % 12], t = Math.min(a.at + a.dur, b.at + b.dur) - b.at; if (pure === undefined || t < .4 || !(reach(a.id) && reach(b.id))) continue; was += t * pure ** 2; is += t * (pure - of(q) + of(p)) ** 2; }
    assert.ok(is < .3 * was, `${id}: ${Math.sqrt(is / was)}`); const last = new Map(); for (const n of notes) { const o = last.get(n.voice); if (o && n.at > o.at + .02) near(of(n), of(o), 20, `${id}, ${n.at}`); last.set(n.voice, n); }
  }
});
test('on the tape the beats of a third nearly go away', () => {
  // One tone with eight harmonics, in a loop of 100 waves of C4. Harmonic 5 of the C and harmonic 4 of the E beat at 1313 Hz: we count how often the strength there falls below its middle.
  const rate = 48000, loop = 18346, wave = padded(Float32Array.from({ length: 2 * loop }, (_, i) => { let y = 0; for (let k = 1; k < 9; k++) y += Math.sin(2 * Math.PI * 100 * k * i / loop) / k; return y / 8; }), [loop, 2 * loop]), N = 1200, SEC = 5;
  const beats = l => {
    const tape = new Tape(rate), w = 2 * Math.PI * 1313 / rate; for (const [i, c] of l.entries()) tape.add({ at: 0, sound: new Pitched(wave, 2 ** ((i ? 4 : 0) / 12 + c / 1200), [loop, 2 * loop]), gain: .3, rise: 480 }); const [y] = tape.next(rate * SEC);
    const a = Array.from({ length: SEC * rate / N }, (_, j) => { let p = 0, q = 0; for (let i = 0; i < N; i++) { const v = y[j * N + i] * (1 - Math.cos(2 * Math.PI * i / N)); p += v * Math.cos(w * i); q += v * Math.sin(w * i); } return Math.hypot(p, q); }).slice(2), mid = (Math.max(...a) + Math.min(...a)) / 2; return a.filter((v, i) => i && v < mid && a[i - 1] >= mid).length / SEC;
  }; const before = beats([0, 0]), after = beats(cents(chord([60, 64]))); near(before, 10.4, .6); assert.ok(after < 1.5, `${after} beats in a second`);
});
