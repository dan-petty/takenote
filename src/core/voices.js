// "Practice this part": the visitor takes the part of somebody in a piece of the Stage and the Score, on his own instrument. Here is who can take which part, in which octave and in which key, and what he reads. What sounds when is in band.js. No page and no clock, so that node can test it.
import { midi } from './music.js';
import { natural } from './score.js';
const mod = (a, b) => ((a % b) + b) % b, SAME = .02 /* seconds within which two notes begin together */, DRUM = /drum/, PIANO = /^(grand-piano|upright-piano|fortepiano)$/;
/** Is this voice for his own instrument? Each piano is the same for the one who plays it. */
const isHis = (x, { id }) => id === x.id || (PIANO.test(id) && PIANO.test(x.id));

/** The name of a voice in an address, and in `lead` of data/scores/index.json: "violin", and "violin-2" for the second one. */
export const voiceName = ({ voices }, n) => { const k = voices.slice(0, n).filter(v => v.id === voices[n].id).length; return `${voices[n].id}${k ? `-${k + 1}` : ''}`; };

/** What the large notes can show beside a note. A hairpin has its place where the letters stand, and words and names of chords have none. */
const MARKS = /^(p{1,3}|m[pf]|f{1,3}|staccato|accent|umarcato|tenuto|fermata|trill|breath|slide|bend|fall)$/, lines = new WeakMap();
const SEMI = { dblflat: -2, flat: -1, natural: 0, sharp: 1, dblsharp: 2 }, SIGN = Object.keys(SEMI), raised = key => new Map((key?.accidentals ?? []).map(({ note, acc }) => ['cdefgab'.indexOf(note.toLowerCase()), SEMI[acc]]));
/** The sharp or flat that a note needs in front of it, when the staff says `now` for its line: half steps. */
const signFor = (v, step, now = 0) => { const half = Math.round(v.note) - natural(step); return half === now ? null : SIGN[half + 2]; };
/**
 * One line for one player: of a chord its highest note, a trill is one note, a tied note goes on, and the small notes before a note are not there. Where a note of this line had its sharp or flat from another note of its bar, it gets one of its own: what stands there is what sounds.
 * Returns { notes, bars, chords }. notes: his events in the order of time. bars: the same as printed() gives them. chords: the voice has some.
 */
export function lineOf(score, rows, n) {
  const ready = lines.get(score) ?? []; lines.set(score, ready); if (ready[n]) return ready[n];
  const by = new Map(), ties = new Map(), notes = []; for (const e of score.events) if (e.voice === n && !e.grace) { by.set(e.sign, [...(by.get(e.sign) ?? []), e]); for (const t of e.ties ?? []) ties.set(t.sign, [...(ties.get(t.sign) ?? []), { ...e, start: t.at, long: e.start + e.long - t.at, dur: e.start + e.dur - t.at }]); }
  let held = null, chords = false; const bars = rows[score.voices[n].row].bars.map(b => { let key = raised(b.key); const signs = new Map() /* of this bar, in this line */; return { ...b, els: b.els.map(({ gracenotes, chord, lyric, ...e }) => {
    const decoration = e.decoration?.filter(d => MARKS.test(d)), el = decoration?.length ? { ...e, decoration } : (({ decoration, ...e }) => e)(e); if (e.el_type === 'key') key = raised(e); if (e.rest) held = null; if (!e.pitches) return el;
    const top = e.pitches.reduce((a, p) => (p.pitch > a.pitch ? p : a)), { endTie, startTie, ...plain } = top, all = k => e.pitches.flatMap(p => p[k] ?? []), goes = endTie && held?.pitch === top.pitch, pitch = { ...plain, ...(all('startSlur').length && { startSlur: all('startSlur') }), ...(all('endSlur').length && { endSlur: all('endSlur') }), ...(goes && { endTie }), ...(startTie && { startTie }) }; chords ||= e.pitches.length > 1; if (top.accidental) signs.set(top.pitch, SEMI[top.accidental]);
    if (!goes) { // a new note begins
      delete held?.startTie; const own = [by, ties].map(m => (m.get(e.startChar) ?? []).filter(v => v.step === top.pitch)).find(l => l.length) ?? by.get(e.startChar) ?? [], [v] = own, before = notes.at(-1); if (!v) return el; const sign = !score.voices[n].drums && signFor(v, top.pitch, signs.get(top.pitch) ?? key.get(mod(top.pitch, 7))); if (sign) { pitch.accidental = sign; signs.set(top.pitch, SEMI[sign]); }
      const start = Math.min(...(by.get(e.startChar) ?? own).map(v => v.start)), end = Math.max(...own.map(v => v.start + v.long)), sounds = Math.max(...own.map(v => v.start + v.dur)); if (before) { before.long = Math.min(before.long, start - before.start); before.dur = Math.min(before.dur, before.long); } notes.push({ ...v, sign: e.startChar, start, long: end - start, dur: sounds - start });
    }
    if (goes && decoration?.includes('breath')) notes.at(-1).comma = true; // it stands at the second part of a tied note, and the next note may be late
    held = startTie ? pitch : null; return { ...el, pitches: [pitch] };
  }) }; }); delete held?.startTie; return (ready[n] = { notes, bars, chords });
}
/** The same for one place of the piece, see placesOf(). A note that was held when the place begins is a new note there, so that nobody waits beside a note that stands on his page. */
function lineIn(score, rows, n, place) {
  const line = lineOf(score, rows, n); if (!place) return line; const notes = line.notes.filter(({ start }) => start > place.from - SAME && start < place.to - SAME), k = score.bars.findIndex(b => b.at === place.from), e = line.bars[k].els.find(e => e.duration), held = e?.pitches?.[0].endTie && line.notes.findLast(v => v.start < place.from - SAME); if (!held) return { ...line, notes };
  const gone = place.from - held.start, { endTie, ...plain } = e.pitches[0], sign = signFor(held, plain.pitch, raised(line.bars[k].key).get(mod(plain.pitch, 7))), pitch = { ...plain, ...(sign && { accidental: sign }) }, { grow, ...first } = held; return { ...line, notes: [{ ...first, sign: e.startChar, start: place.from, long: held.long - gone, dur: held.dur - gone }, ...notes], bars: line.bars.map((b, i) => (i === k ? { ...b, els: b.els.map(q => (q === e ? { ...e, pitches: [pitch] } : q)) } : b)) };
}
/** The rhythm of a line, for a drum: each note stands at the place of this drum, as in the files of data/band/. */
const STROKE = { 'snare-drum': { step: 7, note: 38 }, 'bass-drum': { step: 3, note: 36 } }, CLEF = { el_type: 'clef', type: 'perc', verticalPos: 0, clefPos: 6 }, NONE = { el_type: 'key', accidentals: [] };
/** What the visitor reads before it is moved for him: { row, notes, chords }. part: from partOfScore(). */
export function readsIn(score, rows, part, x) {
  const { notes, bars, chords } = lineIn(score, rows, part.n, part.place), row = { ...rows[score.voices[part.n].row], bars }; if (!part.rhythm) return { row, notes, chords };
  const { step, note } = STROKE[x.id], pitch = ({ startTie, endTie }) => ({ pitch: step, verticalPos: step, ...(startTie && { startTie }), ...(endTie && { endTie }) }), els = l => l.filter(e => !/^(clef|key)$/.test(e.el_type)).map(e => (e.pitches ? { ...e, pitches: e.pitches.map(pitch) } : e));
  return { row: { ...row, bars: bars.map(b => ({ ...b, clef: CLEF, key: NONE, els: els(b.els), signs: els(b.signs) })) }, notes: notes.map(e => ({ ...e, note })), chords: false };
}

/** The places of a piece, as whole bars: [{ name, you, listen, bars: [first, last], from, to }], from and to in seconds. you: the name for who plays this voice. One that begins with an upbeat begins with the bar in which that stands. places: from the record of the piece. */
export function placesOf({ places = [] } = {}, { bars }) {
  return places.length < 2 ? [] : places.map(({ bar, up = 0, name, you, listen }, i) => { const first = Math.max(bars[0].n, up ? bar - 1 : bar), last = places[i + 1] ? places[i + 1].bar - 1 : bars.at(-1).n; return { name, ...(you && { you }), listen, bars: [first, last], from: bars.find(b => b.n === first).at, to: bars.find(b => b.n === last + 1)?.at ?? Infinity }; });
}

// ---- where a part lies well ----
const PLACES = { treble: 0, bass: -12, alto: -6, tenor: -8 } /* of each clef, in steps of the scale */, NEAR = [-8, 18] /* between them a note stands at most four lines above or below the staff */, SIGNS = 3 /* sharps or flats */;
/** What makes a part harder to read or to play. outside: each different note outside the easy notes of this player. far: each half step from there to the worst note. key: the whole band goes to another key, and 1 more for each half step. sign: each sharp or flat. clef: not the clef that he reads first. octave: each octave that the part moves. home: in the first two levels each octave between the tune and the one in which this player begins: a soprano begins in the middle of her voice, and not at its top. A person set these numbers, and the tests say what they give. */
const COST = { outside: 8, far: 2, key: 12, sign: 2, clef: 15, octave: 1, home: 12 };
/** A part to practice has so many notes, and so many different ones, and at most OUT of them lie outside the easy notes. */
const MANY = 8, KINDS = 4, OUT = 2;
/** Which key a part gets that moves by shift half steps, and how its player writes it: { steps, by }: see readAs() in printed.js, which needs one of its 15 keys. counts: the sharps, or below 0 the flats, of the keys in the piece. Returns the one with the fewest signs, or null. */
function keyFor(shift, counts) {
  let best = null; for (const steps of [0, 1, -1].map(d => Math.round(shift * 7 / 12) + d)) { const by = Array.from({ length: 15 }, (_, i) => i - 7).filter(q => mod(4 * q + steps, 7) === 0 && mod(7 * q + shift, 12) === 0).sort((a, b) => Math.abs(a) - Math.abs(b))[0]; if (by === undefined) continue; const signs = Math.max(...counts.map(c => Math.abs(c + by))); if (!best || signs < best.signs) best = { steps, signs }; }
  return best;
}
/**
 * How x takes voice n of a score, or null when he cannot. easy: of data/band/easy.json: the lowest and the highest note that his finger guide has, as he reads them, and for an instrument without all half steps the names of those that it has. place: one of placesOf(), or null for all of it.
 * His own part he plays as it stands. Each other one is moved to where it costs the least, see COST: first by octaves, and when this is not enough, the whole band goes along to another key. No note may be outside the range of his instrument. A drum plays the rhythm.
 * kinds: so many different notes must a part have. home: for a piece of the first two levels so many half steps from the score to the key in which this player begins: there he goes, and not to the key of the score. firm: and he stays in this octave, see COST.home.
 * Returns { n, voice, move: half steps from the score to what he plays, band: half steps that the whole band goes, to: for readAs(), own, rhythm, place, out: how many different notes lie outside the easy ones, good: is it a part to practice? }.
 */
export function partOfScore(x, score, rows, n, easy, place = null, { kinds = KINDS, home = null, firm = false } = {}) {
  const voice = score.voices[n], own = isHis(x, voice), { notes } = lineIn(score, rows, n, place), part = { n, voice: voice.id, move: 0, band: 0, to: null, own, rhythm: false, place, out: 0, good: own ? notes.length > 0 : notes.length >= MANY }; if (!notes.length) return null;
  if (DRUM.test(x.id)) return own || !voice.drums ? { ...part, rhythm: !own } : null; if (voice.drums || !x.range || !x.written) return null;
  const { shift = 0, clefs } = x.written; if (own) return { ...part, to: { shift, steps: Math.round(shift * 7 / 12), clef: clefs.includes(voice.clef) ? voice.clef : clefs[0] } };
  const all = [...new Map(notes.map(e => [e.note, e])).values()], low = Math.min(...all.map(e => e.note)), high = Math.max(...all.map(e => e.note)), [a, b] = [x.range.low, x.range.high].map(midi), [from, to] = easy.slice(0, 2).map(midi), only = easy[2]?.split(' ').map(s => mod(midi(`${s}4`), 12)), counts = [...new Set(rows[voice.row].bars.filter(b => !place || (score.at(b.w[0]) > place.from - SAME && score.at(b.w[0]) < place.to - SAME)).map(b => (b.key?.accidentals ?? []).reduce((k, s) => k + SEMI[s.acc], 0)))]; let best = null;
  for (let move = a - low; move <= b - high; move++) {
    const key = keyFor(shift - move, counts); if (!key || key.signs > SIGNS) continue; const at = all.map(e => e.step - key.steps), clef = clefs.find(c => c in PLACES && at.every(s => s - PLACES[c] > NEAR[0] && s - PLACES[c] < NEAR[1])); if (!clef) continue;
    const band = mod(move + 6, 12) - 6, read = all.map(e => e.note + move - shift), out = read.filter(m => m < from || m > to || (only && !only.includes(mod(m, 12)))).length, far = Math.max(0, from - Math.min(...read)) + Math.max(0, Math.max(...read) - to), away = home === null ? band : mod(move - home + 6, 12) - 6, octaves = Math.abs(move - (home ?? 0)) / 12;
    const cost = COST.outside * out + COST.far * far + (away ? COST.key + Math.abs(away) : 0) + COST.sign * key.signs + (firm ? COST.home * Math.round(octaves) : COST.octave * octaves) + (clef === clefs[0] ? 0 : COST.clef); if (!best || cost < best.cost - 1e-9) best = { cost, move, band, out, to: { shift: shift - move, steps: key.steps, clef } };
  }
  if (!best) return null; const { cost, ...how } = best; return { ...part, ...how, good: part.good && all.length >= kinds && best.out <= OUT };
}
/** B flat below the middle C: there begins the first scale of a trumpet, and the tunes for the first two levels begin near it. tonicOf: the first note of the major scale of this row, as near to it as it can be. */
export const HOME = 58;
const tonicOf = ({ bars: [b] }) => HOME + mod(7 * (b.key?.accidentals ?? []).reduce((k, s) => k + SEMI[s.acc], 0) - HOME + 6, 12) - 6;
/**
 * The parts that the page offers to x: [{ n, whole, some }]. His own one comes first, then the tune, then the others as they stand in the score. whole: all of it as a part, or null when it does not lie well. some: for each of the places a part or null. Of a part that lies well as a whole each place has the same notes, so that one can practice it there.
 * lead: the voice with the tune, see voiceName(). tune: this piece is for practice, and it is about its tune: then the tune comes first, also before his own instrument, and it may have three notes. home: the first note of his first scale, from homeOf() in band.js, for a piece of the first two levels.
 */
export function offered(x, score, rows, { easy, lead, places = [], tune = false, home = null }) {
  const has = n => voiceName(score, n) === lead, to = n => { if (home === null) return null; const by = home - tonicOf(rows[score.voices[n].row]); return has(n) ? by : mod(by + 6, 12) - 6; } /* another voice has another octave */, how = score.voices.map((_, n) => ({ home: to(n), ...(tune && has(n) && { kinds: 1, firm: home !== null }) }));
  const good = (n, place) => { const p = partOfScore(x, score, rows, n, easy, place, how[n]); return p?.good ? p : null; }, rank = ({ n }) => (tune && has(n) ? -1 : isHis(x, score.voices[n]) ? 0 : has(n) ? 1 : 2);
  return score.voices.flatMap((_, n) => { const whole = good(n), some = places.map(place => (whole ? partOfScore(x, score, rows, n, easy, place, how[n]) && { ...whole, place } : good(n, place))); return whole || some.some(Boolean) ? [{ n, whole, some }] : []; }).sort((a, b) => rank(a) - rank(b));
}
