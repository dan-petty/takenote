// How well somebody plays in time: the count before a line of music, the judge of each tap, and the delay of a device. Times are seconds. No page and no clock, so that node can test it.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/**
 * The time line of a passage that a visitor plays: a bar of counting, and then the music from its first beat on. beats: from follow() in beat.js, for the whole score. from, to: the seconds of the passage in the score, which begins with a bar. speed: .5 is half as fast; the time line has the seconds of the visitor.
 * Returns { beats, lead, length, at }. beats: those of the count, with count: true, and those of the passage, from 0 on, for pose() and for the clicks. lead: how long he counts. at(t): from a second of the score to the time line.
 */
export function countIn(beats, from, to, speed = 1) {
  const E = 1e-3, own = beats.filter(b => b.t >= from - E && b.t < to - E).map(b => ({ ...b, usual: b.usual / speed })), first = own[0]; if (!first) return { beats: [], lead: 0, length: (to - from) / speed, at: t => (t - from) / speed };
  const bars = Math.max(1, Math.ceil(1.6 / (first.of * first.usual))) /* a short bar is not enough to find the tempo: he counts two or more */, n = bars * first.of, lead = n * first.usual, at = t => (t - from) / speed + lead;
  return { beats: [...Array.from({ length: n }, (_, i) => ({ ...first, k: i % first.of, bar: Math.floor(i / first.of) - bars, t: i * first.usual, end: (i + 1) * first.usual, count: true, held: false })), ...own.map(b => ({ ...b, t: at(b.t), end: at(b.end) }))], lead, length: at(to), at };
}

/** Who plays slowly needs more beats: a bar of 3/8 that a conductor beats as one becomes three. A beat that lasts more than SLOW seconds in the tempo of the visitor falls into two parts, or into three where three notes make a beat. beats: from follow(), and MOST is the most that a baton can show in a bar. A beat that cannot fall into more has `parts`: so many soft clicks belong to it. most: 1 keeps the beats of the meter, for a rhythm that teaches them. */
const SLOW = 1.05, MOST = 6;
export function finer(beats, speed = 1, most = MOST) {
  return beats.flatMap((b, i) => { const z = beats[i + 1], long = z && z.bar === b.bar ? z.w - b.w : i && beats[i - 1].bar === b.bar ? b.w - beats[i - 1].w : z ? z.w - b.w : i ? b.w - beats[i - 1].w : 0, n = Number.isInteger(+(long * 16 / 3).toFixed(4)) ? 3 : 2; if (b.usual / speed <= SLOW) return [b]; if (b.of * n > most) return [{ ...b, parts: b.usual / speed / n > SLOW ? 2 * n : n }]; const part = (b.end - b.t) / n; return Array.from({ length: n }, (_, k) => ({ ...b, t: b.t + k * part, end: b.t + (k + 1) * part, w: b.w + k * long / n, usual: b.usual / n, k: b.k * n + k, of: b.of * n })); });
}

/** How near a tap must come. beat: the seconds from click to click. room: the part of a beat that a tap may be beside its note and still be in time, see roomOf() in reader.js. A short note leaves less room: good is never more than a third of the way to the next note. Within reach a tap belongs to a note at all, and that is never more than .45 of the way, so that no tap has two notes, nor than a third of a beat, because there another note of a triplet could stand. */
export const windowsOf = (times, beat, room) => times.map((t, i) => { const gap = Math.min(t - (times[i - 1] ?? -Infinity), (times[i + 1] ?? Infinity) - t); return { reach: Math.min(.45 * gap, beat / 3), good: Math.min(room * beat, gap / 3) }; });
/**
 * What is usual for a visitor. Most people tap 20 to 100 ms before a click (Zanto and others, 2019), and nobody knows the delay of a phone exactly. Both move all taps alike, and that is no fault of the rhythm. So a line is judged around the offset that fits its taps best.
 * EARLY: before anybody has tapped. SURE: the offset of the lines before counts as so many taps. LIMIT: in seconds and in beats. Who plays half a beat late is still late.
 * JUMP: so far beside the lines before the taps can be that somebody has taken other headphones, which move them up to FAR. Then PART of the notes must fit there.
 */
const EARLY = -.04, SURE = 3, LIMIT = [.2, .2], JUMP = .1, FAR = .4, PART = .8, bell = x => Math.max(0, 1 - x * x);
/**
 * Judges taps while they come. notes: [{ t, note }] in the order of time; note is left out where only the rhythm counts. from: the offset of the line before, `own` of its result.
 * tap(t, note): Returns { i, by, how }: which note it was, how many seconds beside its time, and 'good', 'early', 'late', 'wrong' (another note: the visitor can still correct it), 'extra' (nothing stands there, and i is -1) or 'count' (he still counts, and a tap with him is free).
 * news(t): the notes that have another sign since the last call, as [{ i, how }], with 'missed' for those that are over at t. Each tap says more about what is usual, so an early sign can change. result(): see there.
 */
export function judge(notes, { beat = 1, room = .12, from = EARLY } = {}) {
  const wide = windowsOf(notes.map(n => n.t), beat, room), most = Math.min(LIMIT[0], LIMIT[1] * beat), old = clamp(from, -most, most), taps = [], signs = notes.map(() => null), at = t => notes.findIndex((n, i) => Math.abs(t - n.t) <= wide[i].reach); let own = old, got = [], extra = 0, slips = 0;
  /** The offset with the most taps in time. A tap beside them has no say: one note at a wrong place must not move all others. */
  const usual = (from = -most, to = most, sure = SURE) => { let best = old, top = 0; for (let d = from; d <= to + 1e-9; d += .01) { let sum = sure * bell((d - old) / (room * beat)); for (const { t } of taps) { const i = at(t - d); if (i >= 0) sum += bell((t - d - notes[i].t) / wide[i].good); } if (sum > top) { top = sum; best = d; } } return best; };
  /** Where all taps would be right, when that is far from the lines before, or null. */
  const elsewhere = () => { const d = usual(old - FAR, old + FAR, 1); return Math.abs(d - old) > JUMP && notes.filter((n, i) => taps.some(({ t }) => Math.abs(t - d - n.t) <= wide[i].good)).length >= PART * notes.length ? d : null; };
  const place = ({ t, note }) => {
    const i = at(t - own); if (i < 0 && t - own < notes[0]?.t) return { i, by: 0, how: 'count' }; if (i < 0 || (got[i] && got[i].how !== 'wrong')) { extra++; return { i: -1, by: 0, how: 'extra' }; }
    const by = t - own - notes[i].t, wrong = note !== undefined && notes[i].note !== undefined && note !== notes[i].note; if (wrong) slips++; return (got[i] = { i, by, how: wrong ? 'wrong' : Math.abs(by) <= wide[i].good ? 'good' : by < 0 ? 'early' : 'late' });
  };
  return {
    tap(t, note) { taps.push({ t, note }); own = usual(); got = []; extra = slips = 0; return taps.map(place).at(-1); },
    news(t) { return notes.flatMap((n, i) => { const how = got[i]?.how ?? (n.t + own + wide[i].reach < t ? 'missed' : null); if (how === signs[i]) return []; signs[i] = how; return [{ i, how }]; }); },
    /**
     * { of, good, near, early, missed, extra, slips, share, own, far }. near: early or late. own: what is usual for the visitor, for the next line; a line with few of its notes does not teach it. far: where he taps now, when that is suddenly another place, or null.
     * share: 0 to 1. One note in seven may be a little early or late, and more of them count a third: who plays all of them beside the beat is not in time. In a rhythm a tap at another place makes another rhythm, and so do several taps too many, as from somebody who taps all the time. So .4 is the most for it: two right lines of four give a star, and one does not.
     */
    result() { const n = (...h) => got.filter(g => h.includes(g?.how)).length, of = notes.length, good = n('good'), early = n('early'), near = early + n('late'), missed = of - good - near, few = Math.max(1, Math.round(of / 7)), loose = Math.max(0, near - few), other = notes[0].note === undefined && extra > (missed ? 0 : few), share = clamp((good + near - loose * 2 / 3) / Math.max(1, of + extra + slips / 2), 0, 1); return { of, good, near, early, missed, extra, slips, share: other ? Math.min(.4, share) : share, own: good + near > .7 * of ? own : old, far: elsewhere() }; },
  };
}

/** So many taps must have come, this part of them counts, and they lie within so many seconds of each other. The hand of a child scatters by 80 ms, and who trembles by 100: both pass, the second one now and then only with another try. Of those who tap anywhere one in eleven passes; .1 lets one in seven through. */
const FEW = 5, COUNTS = .85, TOGETHER = .09;
/**
 * How late the taps of a visitor are who taps with a steady click. taps: their times in seconds, when the clicks come at 0, gap, 2 gap and so on. Nobody can say to which click a tap belongs when the headphones are very late, so the time goes around as on a clock with one hand, and the taps show a direction together.
 * Returns { by, ok }. by: from .2 seconds before a click on. ok: false when too few taps came or when they do not agree. The worst tap has no say: one slip is no fault.
 */
export function delayOf(taps, gap) {
  const turn = 2 * Math.PI / gap, sum = (l, f) => l.reduce((a, t) => a + f(t * turn), 0), middle = l => Math.atan2(sum(l, Math.sin), sum(l, Math.cos)) / turn, beside = (t, at) => t - at - gap * Math.round((t - at) / gap); if (taps.length < FEW) return { by: 0, ok: false };
  const first = middle(taps), best = [...taps].sort((a, b) => Math.abs(beside(a, first)) - Math.abs(beside(b, first))).slice(0, Math.ceil(COUNTS * taps.length)), at = middle(best); return { by: at < -LIMIT[0] ? at + gap : at, ok: Math.sqrt(best.reduce((a, t) => a + beside(t, at) ** 2, 0) / best.length) < TOGETHER };
}
