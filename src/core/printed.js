// The printed page of a score as arithmetic: its bars, its lines, what a player reads, and which sign is lit when. No imports and no page, so that the worker and node can use it. sheet.js shows the result.

const whole = el => [el.currentTrackWholeNotes ?? []].flat(), mod = (a, b) => ((a % b) + b) % b;
/** The name of a sign: the number that parse() gives its note, and for one of the small notes before a note also which one. */
export const signOf = (at, grace) => (grace ? `${at}.${grace}` : `${at}`);

/** The written score, a list for each voice: [{ staff, bars: [{ w, els, clef, key, signs }] }]. tune: what parse() returns. All voices get the same bars. w: when a bar begins, in whole notes, once for each time that it is played. clef, key: what counts at its first note. signs: the clef, the key and the meter that are new there. */
export function printed(tune) {
  const rows = [], text = e => JSON.stringify({ ...e, el_type: 0, startChar: 0, endChar: 0 });
  for (const line of tune.lines) { let i = 0; (line.staff || []).forEach((staff, s) => staff.voices.forEach(els => {
    const r = (rows[i++] ??= { staff: s, bars: [], open: null });
    for (const sign of [...['clef', 'key', 'meter'].filter(k => staff[k]).map(k => ({ ...staff[k], el_type: k })), ...els]) {
      const kind = /^(clef|key|meter)$/.exec(sign.el_type)?.[0], e = kind === 'key' && r.clef?.type === 'perc' ? { ...sign, accidentals: [] } : sign; /* drums have no key */ if (kind && r[kind] && text(r[kind]) === text(e)) continue; // each line of the text names its clef and its key again
      const bar = (r.open ??= { w: [], els: [], signs: [], clef: r.clef, key: r.key }); if (kind) r[kind] = e; if (kind && !bar.w.length) { bar[kind] = e; bar.signs.push(e); continue; }
      bar.els.push(e); if (!bar.w.length && (bar.w = whole(e)).length) r.bars.push(bar); if (e.el_type === 'bar' && bar.w.length) r.open = null;
    }
  })); }
  const grid = rows.reduce((a, b) => (b.bars.length > a.length ? b.bars : a), []);
  const long = k => grid[k + 1]?.w[0] - grid[k]?.w[0], upbeat = long(0) < long(1) - 1e-3, own = e => (upbeat && e.rest ? { ...e, rest: { ...e.rest, upbeat } } : e); // a rest in an upbeat has its own length: the sign for a whole bar would be too long
  return rows.map(({ staff, bars }) => { const slot = bars.map(b => grid.findLastIndex(g => g.w[0] <= b.w[0] + 1e-3)); let last = bars[0]; return { staff, bars: grid.map((g, k) => { const mine = bars.filter((_, i) => slot[i] === k); last = mine[0] || last; return { w: g.w, els: mine.flatMap(b => (k ? b.els : b.els.map(own))), signs: mine[0]?.signs || [], clef: last?.clef, key: last?.key }; }) }; });
}

// ---- what the player reads ----
const NATURAL = [0, 2, 4, 5, 7, 9, 11], natural = step => 12 * Math.floor(step / 7) + NATURAL[mod(step, 7)], BY = { dblflat: -2, flat: -1, natural: 0, sharp: 1, dblsharp: 2 }, SIGN = ['dblflat', 'flat', 'natural', 'sharp', 'dblsharp'];
/** The clefs as abcjs knows them, and its signs of the key: the letter, and the place in the treble clef. */
const CLEF = { treble: [0, 4], bass: [-12, 8], alto: [-6, 6], tenor: [-8, 8] }, SHARPS = [['f', 10], ['c', 7], ['g', 11], ['d', 8], ['a', 5], ['e', 9], ['B', 6]], FLATS = [['B', 6], ['e', 9], ['A', 5], ['d', 8], ['G', 4], ['c', 7], ['F', 3]], LOWER = { bass: 2, alto: 1, tenor: 1 };
/** A voice as its player reads it. to: { shift, steps, clef }, see reading() in score.js. A key with more than seven signs, or a clef that moves the octave itself, leaves the voice as it is. */
export function readAs(row, to) {
  if (!to || row.bars.some(b => !CLEF[b.clef?.type])) return row; const { shift, steps, clef } = to, moved = Array.from({ length: 15 }, (_, i) => i - 7).filter(q => mod(4 * q + steps, 7) === 0 && mod(7 * q + shift, 12) === 0).sort((a, b) => Math.abs(a) - Math.abs(b))[0]; if (moved === undefined) return row;
  const [verticalPos, clefPos] = CLEF[clef] || CLEF.treble, sign = { el_type: 'clef', type: clef, verticalPos, clefPos }, count = k => (k?.accidentals || []).reduce((n, a) => n + (BY[a.acc] || 0), 0); if (row.bars.some(b => Math.abs(count(b.key) + moved) > 7)) return row;
  const key = k => { const n = count(k) + moved; return { ...k, el_type: 'key', accidentals: (n < 0 ? FLATS : SHARPS).slice(0, Math.abs(n)).map(([note, at]) => ({ acc: n < 0 ? 'flat' : 'sharp', note, verticalPos: at - (LOWER[clef] || 0) })) }; };
  const pitch = p => { const at = p.pitch - steps; return { ...p, pitch: at, verticalPos: at - verticalPos, ...(p.accidental in BY && { accidental: SIGN[natural(p.pitch) + BY[p.accidental] - shift - natural(at) + 2] }) }; };
  const one = e => (e.el_type === 'clef' ? null : e.el_type === 'key' ? key(e) : { ...e, ...(e.pitches && { pitches: e.pitches.map(pitch) }), ...(e.gracenotes && { gracenotes: e.gracenotes.map(pitch) }) }), all = list => list.map(one).filter(Boolean);
  return { ...row, bars: row.bars.map(b => ({ ...b, clef: sign, key: key(b.key), els: all(b.els), signs: all(b.signs) })) };
}

// ---- the lines of the page ----
const LOUD = /^(p{1,4}|f{1,4}|m[pf]|s?fz?|sfz|crescendo.|diminuendo.)$/;
/** The letters of the word that somebody sings on a note, with a space on each side. */
const said = e => Math.max(0, ...(e.lyric || []).map(l => (l.syllable ? l.syllable.length + l.divider.trim().length + 2 : 0)));
/** How wide a bar wants to be, in pixels of the engraver. Like the engraver it gives a note the root of its length, and a sharp, a flat and a long word their own room. */
export function wide(rows, k) {
  const at = new Map(); let end = 0, gaps = 0; for (const e of rows.flatMap(r => r.bars[k].els)) if (e.duration && !whole(e).length) gaps += 58 * Math.sqrt(e.duration); /* a space, y in ABC, has a length and no time */ else if (e.duration) { const w = +whole(e)[0].toFixed(4), more = ((e.pitches || []).some(p => p.accidental) ? 9 : 0) + (e.gracenotes?.length || 0) * 10 + Math.max(0, said(e) * 6.9 - Math.max(13, 58 * Math.sqrt(e.duration))); at.set(w, Math.max(at.get(w) || 0, more)); end = Math.max(end, w + e.duration); }
  const all = [...at].sort((a, b) => a[0] - b[0]); return 18 + gaps + all.reduce((n, [w, more], i) => n + more + Math.max(13, 58 * Math.sqrt(Math.max(0, (all[i + 1]?.[0] ?? end) - w))), 0);
}
/** How high the line from bar `from` to bar `to` becomes: [the top staff line, the lower edge], in pixels of the engraver. It follows the rules of the engraver, in steps of the scale from the line below the staff: what a clef, a stem, a mark such as pp and the words of a singer need, and how close two staves may stand. */
export function tall(rows, from, to) {
  const STEP = 3.875, APART = 7.2, CLEFS = { treble: [15.7, -1], alto: [13.6, 2], tenor: [13.6, 2] }, staves = new Map(); let y = 0, top = 0, last = null;
  for (const r of rows) { const [up, down] = CLEFS[r.bars[from].clef?.type] || [12.7, 1.8], s = staves.get(r.staff) || { up, down, loud: 0, words: 0 }; staves.set(r.staff, s);
    for (const e of r.bars.slice(from, to).flatMap(b => b.els)) { const marks = e.decoration || []; if (marks.some(d => LOUD.test(d))) s.loud = 7; if (said(e)) s.words = 5.2; if (!e.pitches) continue; const at = e.pitches.map(p => p.verticalPos), low = Math.min(...at), high = Math.max(...at), stem = low + high < 12; s.up = Math.max(s.up, high + (stem ? 7 : 6) + (marks.includes('fermata') ? 3.4 : 0)); s.down = Math.min(s.down, low - (stem ? 3 : 7)); } }
  for (const s of staves.values()) { if (last !== null) s.up = Math.max(s.up, 10 + APART - last); y += s.up * STEP; if (last === null) top = y - 10 * STEP; last = 2 - s.down + s.loud + s.words; y += (s.loud + s.words - s.down) * STEP; } return [top, y];
}
/**
 * How one engraved line stands in its place of the strip: { scale, y }. page: { width, top, high } in pixels of the engraver, and top is the first staff line. at: { wide, high, top, k } of the strip on the screen, and k is the usual size.
 * A line that came out wider or higher than planned gets smaller. Its first staff line stays where that of each other line is, for the next line can stand beside it. y: what is at the upper edge, in pixels of the engraver.
 */
export function fitted(page, { wide, high, top, k }) { const scale = Math.min(k, wide / page.width, (high - top) / (page.high - page.top)); return { scale, y: page.top - top / scale }; }
/** Lines of the page: [[first bar, bar after the last]], as few as the width allows, and all about equally full. */
export function lines(widths, room) {
  const fill = most => { const out = []; let sum = Infinity; widths.forEach((w, i) => { if (sum + w > most) { out.push([i, i + 1]); sum = w; } else { out.at(-1)[1] = i + 1; sum += w; } }); return out; }, few = fill(room).length;
  let low = Math.max(...widths), high = Math.max(low, room); for (let i = 0; i < 12; i++) { const mid = (low + high) / 2; if (fill(mid).length > few) low = mid; else high = mid; } return fill(high);
}
/** The lines in the order of the music: [{ line, turns }]. turns: [{ at, k, w }], when each bar k begins, in seconds and in whole notes. A repeat brings a line again. */
export function runs(turns, lines) {
  const out = []; for (const t of turns) { const line = lines.findIndex(([a, b]) => t.k >= a && t.k < b); if (out.at(-1)?.line === line) out.at(-1).turns.push(t); else out.push({ line, turns: [t] }); } return out;
}
/** The number of the line after line r of which one hears something, or Infinity. runs: from runs(). out: what is left out, [[from, to]] in seconds. */
export function following(runs, r, out, near = .01) {
  const all = runs.flatMap((q, i) => q.turns.map(t => ({ i, at: t.at }))), lost = s => out.some(([from, to]) => s > from - near && s < to - near); return all.find((t, k) => t.i > r && (!lost(t.at) || !lost((all[k + 1]?.at ?? t.at + 3 * near) - 2 * near)))?.i ?? Infinity;
}

// ---- the light ----
/** The same sign counts as one light when it sounds again within this time: the notes of a trill. */
const JOIN = .12;
/** Which sign is lit, and when: [{ on, off, sign }] in the order of time. A tied note goes on in its next sign, and the quick notes of a trill are one. */
export function lights(events) {
  const last = new Map(), out = [];
  for (const e of events) if (e.sign !== undefined) [{ at: e.start, sign: e.sign }, ...(e.ties || [])].forEach(({ at, sign }, i, all) => {
    const name = signOf(sign, e.grace), off = all[i + 1]?.at ?? e.start + e.dur, was = last.get(name); if (was && at <= was.off + JOIN && at >= was.on) was.off = Math.max(was.off, off); else { const l = { on: at, off, sign: name }; out.push(l); last.set(name, l); }
  });
  return out.sort((a, b) => a.on - b.on);
}
/** A name that is short enough for the edge of the page: "Natural horn 1 in D" is "Horn 1", and "Choir (soprano)" is "Soprano". */
export const brief = name => { const up = s => s.replace(/^./, c => c.toUpperCase()), s = up(name.replace(/^Choir \((.+)\)$/, '$1').replace(/^(?:Natural|Baroque|French|Grand|Upright|Solo|Pipe) (?=.)/, '').replace(/ in [A-G]( flat| sharp)?\b/, '')); return s.length < 16 ? s : /, [^)]+$/.test(s) ? up(s.split(', ').at(-1)) : s.replace(/ \(.*\)/, ''); };
