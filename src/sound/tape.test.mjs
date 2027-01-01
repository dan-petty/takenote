// node --test src/sound/tape.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { mixer } from './mixer.js'; import { padded } from './sinc.js'; import { Pitched, Tape } from './tape.js'; import { sorted } from './ahead.js'; import { stringsOf } from './answer.js';
const RATE = 48000, near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`), sine = (hz, n, rate = RATE) => Float32Array.from({ length: n }, (_, i) => Math.sin(2 * Math.PI * hz * i / rate)), rms = a => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length), db = v => 20 * Math.log10(v);
/** What is left of a when the best sine of this frequency is taken away, in dB below it. */
const wrong = (a, hz) => { let ss = 0, sc = 0, cc = 0, ys = 0, yc = 0; a.forEach((v, i) => { const s = Math.sin(2 * Math.PI * hz * i / RATE), c = Math.cos(2 * Math.PI * hz * i / RATE); ss += s * s; sc += s * c; cc += c * c; ys += v * s; yc += v * c; }); const D = ss * cc - sc * sc, A = (ys * cc - yc * sc) / D, B = (yc * ss - ys * sc) / D; return db(rms(a.map((v, i) => v - A * Math.sin(2 * Math.PI * hz * i / RATE) - B * Math.cos(2 * Math.PI * hz * i / RATE))) / rms(a)); };
const put = (data, step = 1, loop = null) => new Pitched(padded(data, loop), step, loop), one = (o, n = RATE) => { const t = new Tape(RATE); t.add({ at: 0, ...o }); return t.next(n)[0]; }, flat = (n, v = 1) => new Float32Array(n).fill(v);
/** The highest second difference: a corner or a step in the wave shows here. */
const corner = a => { let m = 0; for (let i = 2; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - 2 * a[i - 1] + a[i - 2])); return m; };

test('at its own pitch a recording comes out as it is', () => { const d = sine(440, RATE).map(v => v / 2); assert.deepEqual(one({ sound: put(d) }, RATE - 1), d.slice(0, RATE - 1)); });
test('at another pitch the error is 80 dB below the tone, up to 12 kHz', () => { for (const half of [-4, -1, .3, 2, 4]) for (const hz of [200, 3500, 7000, 12000]) { const s = put(sine(hz / (Math.round(2 ** (half / 12) * 2048) / 2048), 30000).map(v => v / 2), 2 ** (half / 12)), e = wrong(one({ sound: s }, 23000).slice(1000, 21000), hz); assert.ok(e < -80, `${half} half steps at ${hz} Hz: ${e}`); } });
test('what goes above the highest tone does not come back as another tone that one can hear', () => assert.ok(db(rms(one({ sound: put(sine(22000, RATE), 1.5), gain: .5 }, 20000).slice(1000, 19000)) * 2 * Math.SQRT2) < -38));
test('a loop has no seam', () => { const d = sine(480, 4000).map(v => v / 2), step = Math.round(1.02 * 2048) / 2048; const a = one({ sound: put(d, step, [1000, 3000]) }); assert.ok(rms(a.slice(40000)) > .3); assert.ok(corner(a) < 1.02 * corner(d) * step ** 2); });
test('a held note begins and ends without a corner, and a stroke at once', () => {
  const t = new Tape(RATE); t.add({ at: 100, sound: put(flat(RATE)), rise: 960, end: 10100, fall: 4800, gain: .5 }); const [a] = t.next(RATE / 2); assert.equal(a[100], 0); near(a[100 + 480], .5 * Math.SQRT1_2, .002); near(a[1100], .5, 1e-6); near(a[10099], .5, 1e-6); near(a[10100 + 2400], .25, .002); assert.equal(a[14901], 0); assert.equal(t.voices.length, 0); assert.ok(corner(a) < 1e-5);
  assert.equal(one({ sound: put(flat(RATE, .5)) }, 9)[0], .5);
});
test('two notes that bind keep their strength, and the slide ends on the note', () => {
  const t = new Tape(RATE), noise = k => { let a = k; return Float32Array.from({ length: RATE }, () => ((a = (a * 16807) % 2147483647) / 2147483647 - .5) * .5); }; t.add({ at: 0, sound: put(noise(3)), end: 20000, fall: 2400, bound: true }); t.add({ at: 20000, sound: put(noise(7)), rise: 2400 }); const [a] = t.next(40000), usual = rms(a.slice(0, 18000)); for (let i = 19000; i < 24000; i += 1200) near(db(rms(a.slice(i, i + 1200)) / usual), 0, .8);
  const s = one({ sound: put(sine(1000, RATE).map(v => v / 2)), from: 4000, slide: { n: 2640, by: -.02 } }, 20000); assert.ok(wrong(s.slice(2700, 12700), 1000) < -80); const ups = []; for (let i = 1; i < 2640; i++) if (s[i - 1] < 0 && s[i] >= 0) ups.push(i - s[i] / (s[i] - s[i - 1])); near(RATE / (ups[1] - ups[0]), 980, 4); near(RATE / (ups.at(-1) - ups.at(-2)), 1000, 2); assert.ok(corner(s) < 1.02 * corner(sine(1000, RATE)) / 2);
});
test('the lowpass keeps what is low and takes what is high, like the filter of the browser', () => { const power = (hz, tone) => rms(one({ sound: put(sine(hz, RATE).map(v => v / 2)), tone }).slice(4800, 43200)) / Math.SQRT1_2 * 2; near(power(200, 5000), 1, .01); near(power(5000, 5000), 10 ** .05, .01); assert.ok(power(16000, 5000) < .08); near(power(10000, 30000), 1, .001); });
test('a held note gets softer and louder from point to point, without a step, and the note after it does not', () => {
  const s = one({ sound: put(flat(20000, .5)), grow: [[1000, 1], [5000, .4], [9000, .8]] }, 12000), x = i => s[i] / s[500]; near(x(3000), .7, .01); near(x(5000), .4, .02); near(x(7000), .6, .01); near(x(11000), .8, .01); let step = 0; for (let i = 101; i < 12000; i++) step = Math.max(step, Math.abs(x(i) - x(i - 1))); assert.ok(step < 3e-4, `${step}`);
  assert.deepEqual(one({ sound: put(flat(20000, .5)), grow: null }, 3000), one({ sound: put(flat(20000, .5)) }, 3000));
});
test('left and right share the power of a note, and in the middle each side has the note as it is', () => { for (const pan of [-1, -.4, 0, .7]) { const t = new Tape(RATE); t.add({ at: 0, sound: put(flat(5000, .5)), pan }); const [l, r] = t.next(100); near(l[50] ** 2 + r[50] ** 2, .5, 1e-6); assert.equal(Math.sign(Math.round(1e6 * (r[50] - l[50]))), Math.sign(pan)); if (!pan) near(l[50], .5, 1e-6); } });
test('pieces of any size make the same tape, with a room and with the limiter', () => {
  const mix = sizes => { const t = new Tape(RATE, { room: 'hall', gain: 2 }), out = [[], []]; for (let k = 0; k < 40; k++) { const loop = k % 3 ? null : [2000, 8000]; t.add({ at: k * 977 + .4, sound: put(sine(200 + k * 31, 9000), .8 + k / 50, loop), gain: .2, end: k * 977 + 12000, fall: 700, tone: 3000 + k * 300, rise: k % 2 ? 300 : 0, wet: .5, pan: k / 20 - 1, swell: .2 }); } for (const n of sizes) t.next(n).forEach((x, i) => out[i].push(...x)); return out; };
  const whole = mix([60000]); assert.ok(rms(whole[0]) > .05); assert.ok(Math.max(...whole[0], ...whole[1]) < .88); assert.deepEqual(mix(Array(60).fill(1000)), whole); assert.deepEqual(mix([1, 7, 992, 30000, 29000]), whole);
});

const S = Object.assign({}, ...['sounds', 'sounds-world'].map(f => JSON.parse(fs.readFileSync(new URL(`../../data/${f}.json`, import.meta.url), 'utf8')).items)), ids = Object.keys(S), about = new Map(ids.map(id => [id, S[id].files ? { ...S[id], files: Object.assign({ ...S[id].files }, { list: Object.keys(S[id].files).map(n => ({ note: +n, cents: 0, loop: S[id].loops?.[n], buffer: { getChannelData: () => new Float32Array(9) } })) }) } : S[id]]));
const sort = l => sorted(l.map(e => ({ force: .5, dur: 1, voice: 0, ...e })), about, RATE);
test('a page that asks for slow ends gets them also from a bow and a breath', () => {
  const soft = new Map([...about].map(([id, s]) => [id, { ...s, release: .9, soft: true }])), end = (id, about) => sorted([{ id, note: 60, at: 0, dur: 3, force: .5, voice: 0 }], about, RATE).notes[0].fall / RATE; for (const id of ['violin', 'french-horn', 'grand-piano']) { assert.ok(end(id, soft) > 1, id); assert.ok(end(id, about) < .5, id); }
});
test('only what the mixer cannot make stays for the player, and what is silent counts for the loudness', () => {
  const { rest, notes, used, others } = sort([{ id: 'violin', note: 60, at: 0 }, { id: 'violin', note: 60, at: 1, mute: true }, { id: 'minimoog', note: 60, at: 0 }, { id: 'nobody', note: 60, at: 0 }]); assert.equal(notes.length, 1); assert.deepEqual(rest.map(e => e.id), ['minimoog']); assert.ok(used.size > 0); assert.deepEqual(others.map(o => o.mute), [false, true]);
  for (const id of ids) if (sort([{ id, note: 60, at: 0 }]).rest.length) assert.ok(!S[id].files, id);
});
test('a soft note of a synthesizer counts less for the loudness of a piece than a strong one, as with the instruments that the mixer plays', () => {
  const power = (id, force) => sort([{ id, note: 60, at: 0, force, mute: id === 'violin' }]).others[0].power; near(power('minimoog', .4) / power('minimoog', .8), power('violin', .4) / power('violin', .8), 1e-9);
});
test('a slur binds two notes, a chord, a drum or a pause does not', () => {
  const two = (a, b) => sort([{ id: 'violin', note: 60, at: 0, ...a }, { id: 'violin', note: 62, at: 1, ...b }]).notes, [a, b] = two({ slur: true }, {}); assert.ok(a.bound); assert.ok(b.at < RATE && b.at > RATE * .96); near(a.end, b.at, 1); near(a.fall, b.rise, 1e-9); assert.ok(a.fall >= .03 * RATE && a.fall <= .07 * RATE); assert.ok(b.slide.by < 0);
  for (const [x, y] of [[{ slur: true, dur: .9 }, {}], [{ slur: true }, { note: 60 }], [{ slur: true, id: 'grand-piano' }, { id: 'grand-piano' }]]) { const [p, q] = two(x, y); assert.ok(!p.bound && q.at === RATE, JSON.stringify([x, y])); } const { notes } = sort([{ id: 'violin', note: 60, at: 0, slur: true }, { id: 'violin', note: 62, at: 1 }, { id: 'violin', note: 65, at: 1 }]); assert.ok(notes.every(n => !n.bound));
});
test('a drum that is struck again leaves its old sound', () => { const id = 'timpani', { notes: [a, b] } = sort([{ id, note: 45, at: 0 }, { id, note: 45, at: 1 }]); assert.equal(a.end, b.at); assert.equal(b.end, Infinity); });

/** Mixes a list with the true recordings replaced by tones with overtones: each file has other phases. */
const play = (list, more = {}) => { const { notes, used, others } = sort(list), out = [[], []], take = mixer(m => { m.out.forEach((x, i) => out[i].push(...x)); play.gain = m.gain; }), samples = [...used].map(([key, f], k) => { const n = 3 * RATE, d = new Float32Array(n); for (let h = 1; h < 9; h++) for (let i = 0; i < n; i++) d[i] += .1 / h * Math.sin(2 * Math.PI * h * 440 * 2 ** ((f.note - 69) / 12) * i / RATE + h * h * (k + 1)); return { key, data: padded(d), loop: f.loop && [RATE, 2 * RATE] }; }); take({ turn: 1, rate: RATE, room: null, notes, others, keys: [...used.keys()], samples, ...more }); for (let n = more.long ?? 2 * RATE; n > 0; n -= RATE) take({ next: Math.min(n, RATE) }); return out; };
test('no two of the same notes are equal, and the same piece is always the same', () => {
  const list = [0, .5, 1, 1.5].map(at => ({ id: 'violin', note: 64, at, dur: .4 })), [a] = play(list), cut = k => a.slice(k * RATE / 2 + 2400, k * RATE / 2 + 16800), like = (x, y) => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * y[i]; return s / x.length / rms(x) / rms(y); };
  for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) assert.ok(like(cut(i), cut(j)) < .98, `${i} and ${j}: ${like(cut(i), cut(j))}`); assert.deepEqual(play(list)[0], a);
});
test('a section is as loud as one player, and wider', () => { const loud = players => { const o = play([{ id: 'violin', note: 64, at: 0, dur: 2, place: { pan: 0, far: 0, players, spread: .3 } }]); return [db(Math.hypot(rms(o[0].slice(9600)), rms(o[1].slice(9600))) / play.gain), rms(o[0].map((v, i) => v - o[1][i])) / rms(o[0])]; }, [one, narrow] = loud(1), [many, wide] = loud(14); near(many, one, 1.5); assert.ok(narrow < 1e-6 && wide > .1); });
test('the mixer answers with calculated notes and recordings, and says when the tape is over', () => {
  const out = [], take = mixer(m => out.push(m)), [id] = Object.entries(S).find(([, s]) => s.recipe === 'plucked' && !s.with?.hum), { notes, used } = sort([{ id, note: 60, at: 0, dur: .5 }, { id: 'violin', note: 60, at: 1, dur: .5 }]); take({ turn: 7, rate: RATE, room: null, keys: [...used.keys()], samples: [...used.keys()].map(key => ({ key, data: padded(sine(220, 2 * RATE).map(v => v / 4)), loop: [RATE / 2, RATE] })), notes });
  for (let i = 0; i < 40 && !out.at(-1)?.over; i++) take({ next: 12000 }); assert.ok(out.at(-1).over); assert.ok(out.every(m => m.turn === 7 && m.out.length === 2 && m.out[1].length === 12000)); assert.ok(rms(out[0].out[0]) > .001, 'the string'); assert.ok(rms(out[5].out[0]) > .001, 'the violin'); assert.equal(rms(out.at(-1).out[0].slice(9000)), 0);
});
test('the notes of a large piece come in parts, and those of a piece that never began do not count', () => {
  const [id] = Object.entries(S).find(([, s]) => s.recipe === 'plucked' && !s.with?.hum), { notes } = sort([60, 64, 67, 72].map((note, i) => ({ id, note, at: i / 8, dur: .3 }))), mix = (n, ...parts) => { let out; const take = mixer(m => { out = m.out[0]; }); for (const m of parts) take(m); take({ turn: 2, rate: RATE, room: null, keys: [], samples: [], notes: notes.slice(n) }); take({ next: RATE }); return out; };
  const whole = mix(0), parts = mix(3, { turn: 1, some: notes }, { turn: 2, some: notes.slice(0, 2) }, { turn: 2, some: notes.slice(2, 3) }); assert.ok(rms(whole) > .001); assert.ok(parts.every((v, i) => v === whole[i]));
});
test('no recording begins with a step, and the sides of a synthesizer keep the silence before them', () => {
  const rate = 48000, tone = Float32Array.from({ length: rate }, (_, i) => .5 * Math.cos(i * .02)), late = Float32Array.from({ length: rate }, (_, i) => (i < 1440 ? 0 : .5 * Math.sin((i - 1440) * .02))), note = more => ({ at: 9600, end: Infinity, dur: 1, held: false, pan: 0, far: 0, spread: 0, players: 1, rise: 0, fall: 1, enter: 0, swell: 0, first: 0, turn: 0, gain: 1, tone: 0, sounds: [{ key: 'x', step: 1 }], ...more });
  const mix = (data, more) => { let out = null; const take = mixer(m => { out = m.out[0]; }); take({ turn: 1, rate, room: null, notes: [note(more)], others: [], samples: [{ key: 'x', data: padded(data), loop: null }], keys: ['x'] }); take({ next: 24000 }); return out; }, first = x => x.findIndex(v => Math.abs(v) > 1e-4), steps = x => Math.max(...x.slice(1).map((v, i) => Math.abs(v - x[i])));
  const x = mix(tone); assert.ok(steps(x) < .04 * Math.max(...x), `${steps(x)}`); assert.ok(Math.abs(first(mix(late, { exact: true })) - 11040) < 8); assert.ok(first(mix(late)) < 9700, 'a recording comes earlier, so that its stroke is on the beat');
});
test('each note has the pitch of a piano, and two sounds of it are a little apart', () => {
  const cents = (id, chord, place) => sort(chord.map((note, voice) => ({ id, note, at: 0, voice, place }))).notes.map(n => n.sounds.map(({ key, step }) => 100 * key.match(/(\d+)\.\w+$/)[1] + about.get(id).files.list.find(f => about.get(id).files[f.note] === key).cents + 1200 * Math.log2(step) - 100 * n.note));
  for (const id of ['violin', 'trombone', 'choir', 'grand-piano']) for (const players of [1, 14]) for (const l of cents(id, [48, 55, 64, 72], { pan: 0, far: 0, players, spread: 0 })) l.forEach((c, i) => near(c, [2.5, -3.5][i], 1e-6, id)); near(cents('violin', [64])[0][0], 0, 1e-6);
});
test('no player moves a note in time: living or not, each voice begins at the same sample', t => {
  const begins = (id, dur) => { const l = [], { add } = Tape.prototype; t.mock.method(Tape.prototype, 'add', function (o) { l.push([o.at, o.end - dur * RATE, !!o.life]); add.call(this, o); }); play([60, 64, 67].flatMap((note, voice) => [0, 1.5].map(at => ({ id, note, at, dur, voice, place: { pan: 0, far: 0, players: 14, spread: .3 } })))); t.mock.restoreAll(); return l; };
  const lives = begins('viola', 1.2), still = begins('viola', .9), organ = begins('pipe-organ', 1.2); assert.equal(lives.length, 24); const live = l => l.filter(v => v[2]).length; assert.deepEqual([lives, still, organ].map(live), [12, 0, 0], 'two of the four players that stand for a section live'); const times = l => l.map(([at, end]) => [at, Math.round(end)]); assert.deepEqual(times(lives), times(still));
  const list = [60, 64, 67].flatMap((note, voice) => [.1, 1.503].map(at => ({ id: 'soprano', note, at, dur: 1.2, voice }))), { notes } = sort(list); for (const e of list) assert.ok(notes.some(n => n.note === e.note && n.at === Math.round(e.at * RATE) && n.end === (e.at + e.dur) * RATE));
});
test('a held note changes on the tape, and an organ stays as it is', () => {
  const range = id => { const [a] = play([{ id, note: 60, at: 0, dur: 9 }], { long: 9 * RATE }), l = []; for (let k = 1; k < 8; k += .05) l.push(rms(a.slice(k * RATE, k * RATE + 2400))); return db(Math.max(...l) / Math.min(...l)); }; const [cello, organ] = ['cello', 'pipe-organ'].map(range); assert.ok(cello > 2.5, `the bow turns: ${cello} dB`); assert.ok(organ < .6, `${organ} dB`);
});
test('free strings ring on after the tune, they hear the flute and not their own lute, and without them each sample stays the same', () => {
  const list = [{ id: 'lute', note: 62, at: 0, dur: .2, force: .1, voice: 1 }, { id: 'renaissance-flute', note: 69, at: .5, dur: 1.5, force: .6, voice: 0 }], { notes, others } = sorted(list, about, RATE), play = (strings, size) => { const out = [], mix = mixer(m => out.push(...m.out[0])); mix({ turn: 1, rate: RATE, room: null, notes: notes.map(n => ({ ...n })), others, samples: [], keys: [], strings }); for (let i = 0; i < 4 * RATE; i += size) mix({ next: size }); return Float32Array.from(out); };
  const strings = stringsOf(list, about, RATE), a = play(null, 24000), b = play(strings, 24000), d = a.map((v, i) => b[i] - v), late = x => rms(x.slice(2.6 * RATE, 3 * RATE)); assert.deepEqual(play(null, 24000), a); assert.deepEqual(play(strings, 6000), b); const beside = db(rms(d.slice(RATE, 2 * RATE)) / rms(a.slice(RATE, 2 * RATE))); assert.ok(beside > -36 && beside < -15, beside); assert.ok(late(b) > 3 * late(a), `${late(b)} ${late(a)}`); assert.ok(rms(a.slice(0, .45 * RATE)) > .001); assert.ok(d.slice(0, .45 * RATE).every(v => !v), 'a lute alone');
});
test('what the free strings do not hear, such as a click, sounds all the same, also in a piece without strings', () => {
  const heard = [], free = { hear: l => heard.push(Math.max(...l)), play() {} }, tape = free => { const t = new Tape(RATE, { free }); t.add({ at: 0, sound: put(flat(9600, .2)), own: true }); t.add({ at: 4800, sound: put(flat(4800, .1)) }); return t.next(9600)[0]; }, a = tape(free);
  assert.deepEqual(tape(null), a); near(a[1000], .2, 1e-6); near(a[9000], .3, 1e-6); assert.equal(heard[4], 0); near(Math.max(...heard), .1, 1e-6);
});
test('a piece can begin with the same string twice', () => { const [a] = play([{ id: 'harp', note: 60, at: 0 }, { id: 'harp', note: 60, at: 0 }]); assert.ok(a.every(Number.isFinite)); assert.ok(rms(a) > .001); });
/** How alike two sounds are: 1 is the same wave. */
const like = (x, y) => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * y[i]; return s / x.length / rms(x) / rms(y); };
test('a note that lives begins like one that does not: at the same place of the recording, and with its slide', () => {
  const start = (dur, players) => play([{ id: 'cello', note: 60, at: 0, slur: true, voice: 0 }, { id: 'cello', note: 62, at: 1, dur, voice: 0 }].map(e => ({ ...e, place: { pan: 0, far: 0, players, spread: .3 } })))[0].slice(1.02 * RATE, 1.1 * RATE);
  for (const players of [1, 14]) { const v = like(start(1.2, players), start(.95, players)); assert.ok(v > .99, `${players} players: ${v}`); }
});
test('players who begin together change each in their own way, also the notes of one chord', t => {
  const cents = [], { add } = Tape.prototype; t.mock.method(Tape.prototype, 'add', function (o) { cents.push(o.life.curve(1.5).cents); add.call(this, o); }); play([['violin', 62, 0], ['viola', 62, 1], ['cello', 48, 2], ['cello', 55, 2], ['violin', 71, 3]].map(([id, note, voice]) => ({ id, note, at: 0, dur: 2, voice }))); t.mock.restoreAll(); assert.equal(new Set(cents).size, 5, `${cents}`);
});
test('a free string has its pitch at the rate of every sound card', () => { for (const rate of [44100, 48000]) {
  let x; const mix = mixer(m => { x = m.out[0]; }), n = 2 * rate; mix({ turn: 1, rate, room: null, notes: [{ at: 0, end: Infinity, dur: 0, held: false, pan: 0, far: 0, spread: 0, players: 1, rise: 0, fall: 1, enter: 0, swell: 0, first: 0, turn: 0, gain: 1, tone: 0, sounds: [{ key: 'x', step: 1 }] }], others: [], samples: [{ key: 'x', data: padded(sine(440, rate / 5, rate)), loop: null }], keys: ['x'], strings: [{ id: 'lute', made: 'wire', pan: 0, far: 0, strings: [{ note: 69, free: true, turns: [] }] }] }); mix({ next: n });
  let ups = 0, first = 0, last = 0; for (let i = rate / 2; i < n; i++) if (x[i - 1] < 0 && x[i] >= 0) { last = i - x[i] / (x[i] - x[i - 1]); if (!ups++) first = last; } near((ups - 1) * rate / (last - first), 440, .3);
} });
