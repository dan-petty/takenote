// What an orchestra does when it rehearses: some of the players, and some segments of the piece. Here it gets its time line: which notes come, when the MetroGnome counts, and which place of the score belongs to a moment of it.
// The line has the seconds of the score, at the written tempo. Its first block stands at its own place, so for the whole piece the line and the score are the same. No page and no sound, so that node can test it.
import { follow, lastOf } from './beat.js';
import { countTo, finer, numbered } from './timing.js';

const E = .01, RISE = [.4, .6] /* seconds of the visitor in which his staff goes up before a count */, HEARD = .08 /* seconds of a held note that one still hears as a note, and of a rest that is none */, REST = 1.1 /* seconds of the visitor, at least, between two blocks before he counts: the last notes end, and all breathe */, SOFT = .9 /* and in so much, or in one beat, a string that rings by itself gets quiet */, EMPTY = 4 /* a longer rest of all who play is passed over after a change */;

/** The segments of a piece, in seconds: [{ name, listen, bar, to, at, end }]. bar and to: its first and its last bar. piece: its record in data/scores/index.json, where `places` says `bar`, and with `up` how many quarter notes sooner it begins. Each one ends where the next one begins, and a piece without segments gives []. */
export function segmentsOf(piece, { bars, at, length }) {
  const all = (piece?.places ?? []).map(({ bar, up = 0, name, listen }, i) => ({ name, listen, bar, at: i ? at(bars.find(b => b.n === bar).w - up / 4) : 0 }));
  return all.map((s, i) => ({ ...s, end: all[i + 1]?.at ?? length, to: all[i + 1] ? all[i + 1].bar - 1 : bars.at(-1).n }));
}
/** What one hears of an event in a block: { start, dur, held } in seconds of the score, or null. A note that began before the block sounds with the rest of its length when it is a held one, and a short one stays silent. */
export function within({ edge, to, who }, e) {
  const over = e.start + (e.dur || 0), held = e.start < edge - E; if ((who && !who.has(e.voice)) || e.start >= to - E || (held && over < edge + HEARD)) return null; const start = held ? edge : e.start; return { start, dur: !held && over <= to + E ? e.dur : Math.min(over, to) - start, held };
}
/** The second of the line at which a block is over. */
export const endOf = b => b.at + b.to - b.from;
/** The place of the score at second t of the line: { at, block, rests }. Between two blocks it stands at the end of the one, and then, when his staff goes up for the count, at the beginning of the next. rests: no music plays. */
export function placeOf(blocks, t) {
  const i = blocks.findLastIndex(b => b.at <= t + 1e-9), b = blocks[i], next = blocks[i + 1]; if (b && t < endOf(b)) return { at: b.from + t - b.at, block: i, rests: false };
  return next && (!b || t >= next.counts) ? { at: next.from, block: i + 1, rests: true } : { at: b?.to ?? 0, block: i, rests: true };
}
/** Does one hear some of this segment in these blocks? */
export const inside = (blocks, { at, end }) => blocks.some(b => b.edge < end - .05 && b.to > at + .05);
/** Where one hears some stretches of the music from second t on: there, at the beginning of the next stretch, or of the first one. Without a stretch there is nothing to hear, and no such second. events: the notes of those who play, in their order, and a note that is held into a stretch is one of them. Nobody waits for long: when all of them rest for more than 4 seconds, the music begins in the bar where one of them comes in, and when they do not play any more, where they played first. */
export function onward(blocks, t, events = [], bars = []) {
  const on = t => { const b = blocks.find(b => t < b.to - .05); return b ? Math.max(t, b.edge) : blocks[0]?.edge; }, own = events.filter(e => blocks.some(b => within(b, e)) /* or it is held into one of them */), at = on(t), next = own.find(e => e.start + e.long > at + .05), e = next ?? own[0];
  return !e || (next && e.start < at + 4) ? at : Math.max(blocks.find(b => e.start < b.to - .01).edge, bars.findLast(b => b.at <= e.start + .001)?.at ?? 0);
}
/** The beats for a segment that begins at `start` inside a beat, as an upbeat does. That beat can be a hold of the music before, or still have its tempo: then it gets the length and the tempo of the next one, so that he counts what comes. What is left of the old beats before it stays away: at a slow speed they fall into smaller ones, and he would count those. */
const upbeat = (beats, start) => { const i = lastOf(beats, start + E), q = beats[i], next = beats[i + 1], t = next && next.t - next.usual; return !next || start < q.t + E || t > start + E || Math.abs(t - q.t) < E ? beats : [...beats.slice(0, i).filter(b => b.t < t - E), { ...next, k: (next.k || next.of) - 1, bar: q.bar, w: q.w, t, end: next.t }, ...beats.slice(i + 1)]; };
/** Are these the same voices? null: everybody. */
export const alike = (a, b) => a === b || (!!a && !!b && a.size === b.size && [...a].every(v => b.has(v))), moved = (b, by) => (by ? { ...b, t: b.t + by, end: b.end + by } : b);

/**
 * score: from parse(). segments: from segmentsOf(). who: a Set of indexes of voices, or null for everybody. where: indexes into the segments, or null for the whole piece. Neighbors are one block, and a segment in which none of them plays is passed over. from: the second of the score at which it begins: in a segment that is left out the next one begins, and after the last one the first. speed: as in perform(). count: the MetroGnome counts. goes: the music goes on already, so he does not count the first block. rise: seconds of the lift of his staff before a count, when it is not one beat. beats: from finer(), when they are there.
 * Between two blocks the last notes end, the room rings on, all breathe for at least one beat, and he counts the next block in with its tempo, see countTo().
 * was, soon: the visitor changes his choice while the music plays. `was` is the line until now, and before second `soon` of it nothing can change any more. When other players come, or when he takes out the segment that sounds, the bar goes on to its end, and then the new choice is counted in. Else the segment goes on to its end. In a rest or in a count only what comes is another one.
 * Returns { blocks, spans, events, strokes, beats, bars, passed, length, place(t), differs, coming }, all in seconds of the line. blocks: [{ start, from, edge, to, at, lead, counts, soft, who, bar, counted }]: start is the second of the score that was asked for. from and to are seconds of the score too, and the block begins at second `at` of the line. The notes begin at `edge`: a count ends on a beat, and that can be a little before an upbeat. lead: the seconds of the visitor that his count takes. counts: from here on he shows the next block. soft: the seconds in which its last notes get quiet, or 0 at the end of the piece. No blocks: nobody plays there. spans: the chosen places in which somebody plays, [{ at, to }] in seconds of the score, or null for the whole piece.
 * events: what one hears, as in the score, with start and dur of the line, and `of`: the event of the score. beats: for pose(). passed: the segments that are passed over. differs: until here the line is the old one. coming: { bar, at } of the first music that is another one now, when there is some: also of a block that keeps its place and its count, and gets other players.
 */
export function rehearse(score, { segments = [], who = null, where = null, from = 0, speed = 1, count = true, goes = false, rise = null, beats = finer(follow(score), speed, numbered), was = null, soon = 0 } = {}) {
  const { events, bars, length } = score, own = who ? events.filter(e => who.has(e.voice)) : events, plays = (a, z) => own.some(e => e.start < z - E && e.start + (e.dur || 0) > a + HEARD), list = where?.length && segments.length ? [...new Set(where)].sort((a, b) => a - b) : null, one = t => Math.min(2, (beats[Math.max(0, lastOf(beats, t))]?.usual ?? .6) / speed), soft = to => (to < length - E ? Math.min(SOFT, one(to - E)) * speed : 0);
  const passed = list?.filter(i => !plays(segments[i].at, segments[i].end)) ?? [], spans = list ? [] : [{ at: 0, to: length }]; for (const i of list ?? []) if (!passed.includes(i)) { const { at, end } = segments[i], last = spans.at(-1); if (last?.to === at) last.to = end; else spans.push({ at, to: end }); }
  const blocks = [], strokes = [], line = [], beat = (a, z, by, l = beats) => line.push(...l.filter(q => q.t >= a - 1e-3 && (q.t < z - 1e-3 || z > length - E)).map(q => moved(q, by))), keep = (n, t) => { blocks.push(...was.blocks.slice(0, n)); strokes.push(...was.strokes.filter(s => s.start < t - 1e-6)); line.push(...was.beats.filter(q => q.t < t - 1e-6)); }, same = { ...was, differs: Infinity, coming: null }; let differs = 0, coming = null, free = 0 /* from here on the line is empty */, wraps = true;
  if (was) {
    if (!spans.length) return same; const k = was.blocks.findLastIndex(b => b.at <= soon), b = was.blocks[k], next = was.blocks[k + 1];
    if (b && soon < endOf(b)) { // it sounds
      const now = b.from + soon - b.at, span = spans.find(s => s.at <= now + E && now < s.to), stays = span && alike(b.who, who), to = stays ? span.to : Math.min(b.to, bars.find(b => b.at >= now - 1e-6)?.at ?? length); if (span && !stays && to > length - E) return same; wraps = !stays && (!span || !plays(to, span.to)); from = to;
      keep(k, b.at); blocks.push({ ...b, to, soft: soft(to) }); beat(b.from, to, b.at - b.from); free = endOf(blocks[k]); differs = Math.min(free, endOf(b));
    } else if (!next) return same; else { // a rest or a count
      from = b ? b.to : was.asked; const span = spans.find(s => from < s.to - E) ?? spans[0], start = Math.max(span.at, from < span.to ? from : 0); if (Math.abs(start - next.start) < E && plays(start, Math.min(span.to, start + EMPTY * speed))) { keep(k + 1, next.at); blocks.push({ ...next, who, to: span.to, soft: soft(span.to) }); if (!alike(next.who, who)) coming = { bar: next.bar, at: next.at }; beat(next.from, span.to, next.at - next.from); differs = next.at; free = endOf(blocks[k + 1]); from = span.to; wraps = false; }
      else { keep(k + 1, soon); differs = soon; const over = b ? endOf(b) : -Infinity, heard = strokes.at(-1)?.start ?? -Infinity; free = Math.max(over, heard > over ? heard : over, b ? -Infinity : soon - REST * speed); }
    }
  }
  const old = blocks.length, asked = was?.asked ?? from, begin = spans.findIndex(s => from < s.to - 5 * E && ((!list && !was) || plays(Math.max(s.at, from), s.to))), rest = begin >= 0 ? spans.slice(begin) : wraps ? spans : []; if (begin < 0) from = 0;
  for (const s of rest) {
    const first = !was && !blocks.length, last = blocks.at(-1); let start = s === rest[0] ? Math.max(s.at, from) : s.at; if (was && s === rest[0] && !plays(start, start + EMPTY * speed)) start = Math.max(start, bars.findLast(b => b.at <= own.find(e => e.start >= start).start + E).at);
    const own_ = list ? upbeat(beats, start) : beats, c = count && !(first && goes) ? countTo(own_, start, speed, own) : null, lift = rise ?? Math.min(RISE[1], Math.max(RISE[0], c ? c.beats[0].usual / speed : 0)), place = c ? c.from : start, edge = list ? Math.max(s.at, place) : place, one_ = one(last ? last.to - E : start), breath = Math.max(c ? 1 : 2, Math.ceil(REST / one_ - 1e-6)) * one_ * speed, knock = first ? 0 : Math.max(free + breath, was && blocks.length === old ? soon : 0), at = first ? place : knock + (c ? c.lead * speed : 0), by = at - place;
    if (line.length) line.push({ ...line.pop(), end: c ? knock : at, held: true }); /* his staff stays up until he counts again */ if (c) { strokes.push(...c.strokes.map(q => ({ ...q, start: q.start + by }))); line.push(...c.beats.map(q => ({ ...moved(q, by), rise: lift * speed }))); } beat(place, s.to, by, own_);
    blocks.push({ start, from: place, edge, to: s.to, at, lead: c ? c.lead + lift : 0, counts: first ? at - (c ? c.lead + lift : 0) * speed : Math.max(free, knock - lift * speed), soft: soft(s.to), who, bar: segments.find(s => Math.abs(s.at - edge) < E)?.bar ?? bars.findLast(b => b.at <= edge + E)?.n ?? 1, counted: c ? { n: c.beats.length, one: c.beats[0].of < 2 ? 'bar' : 'beat' } : null }); free = endOf(blocks.at(-1)); if (was && blocks.length === old + 1) coming ??= { bar: blocks[old].bar, at };
  }
  if (was && JSON.stringify(blocks.map(b => [b.at, b.from, b.to])) === JSON.stringify(was.blocks.map(b => [b.at, b.from, b.to])) && blocks.every((b, i) => alike(b.who, was.blocks[i].who))) return same;
  return { asked, spans: list && spans, blocks, strokes, beats: line, passed, differs, coming, length: blocks.length ? endOf(blocks.at(-1)) : 0, place: t => placeOf(blocks, t), events: blocks.flatMap(b => events.flatMap(e => { const h = within(b, e); return h ? [{ ...e, ...h, start: h.start + b.at - b.from, of: e }] : []; })), bars: blocks.flatMap(b => bars.filter(q => q.at > b.from - E && q.at < b.to - E).map(q => ({ ...q, at: q.at + b.at - b.from }))) };
}
