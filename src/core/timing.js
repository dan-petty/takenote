// How well somebody plays in time: the count before a line of music, the judge of each tap, and the delay of a device. Times are seconds. No page and no clock, so that node can test it.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), median = list => { const s = [...list].sort((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };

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

/** How near a tap must come: reach, within which it belongs to a note at all, and never more than 45 percent of the way to the next note, so that no tap has two notes; good: it is in time. Both are choices of this page. ease: 1.3 for a beginner, 1 later. */
const REACH = .26, GOOD = .08;
export const windowsOf = (times, ease = 1) => times.map((t, i) => { const gap = Math.min(t - (times[i - 1] ?? -Infinity), (times[i + 1] ?? Infinity) - t), reach = Math.min(.45 * gap, REACH * ease); return { reach, good: Math.min(GOOD * ease, .6 * reach) }; });
/**
 * Judges taps while they come. notes: [{ t, note }] in the order of time; note is left out where only the rhythm counts.
 * tap(t, note): Returns { i, by, how }: which note it was, how many seconds after its time, and 'good', 'early', 'late', 'wrong' (another note: the visitor can still correct it) or 'extra' (nothing stands there, and i is -1).
 * over(t): which notes were left out until now. Each is told once. result(): see there.
 */
export function judge(notes, { ease = 1 } = {}) {
  const wide = windowsOf(notes.map(n => n.t), ease), got = notes.map(() => null); let extra = 0, slips = 0, told = 0;
  return {
    got,
    tap(t, note) {
      let i = -1; notes.forEach((n, k) => { const d = Math.abs(t - n.t); if (!got[k] && d <= wide[k].reach && (i < 0 || d < Math.abs(t - notes[i].t))) i = k; }); if (i < 0) { extra++; return { i, by: 0, how: 'extra' }; }
      const by = t - notes[i].t; if (note !== undefined && notes[i].note !== undefined && note !== notes[i].note) { slips++; return { i, by, how: 'wrong' }; } return (got[i] = { i, by, how: Math.abs(by) <= wide[i].good ? 'good' : by < 0 ? 'early' : 'late' });
    },
    over(t) { const out = []; while (told < notes.length && notes[told].t + wide[told].reach < t) { if (!got[told]) { got[told] = { i: told, by: 0, how: 'missed' }; out.push(told); } told++; } return out; },
    /** { of, good, near, missed, extra, slips, share, by }. near: early or late. share: 0 to 1; a note beside its time counts half. by: how late the taps usually are, or 0 when there are too few to tell. */
    result() { const n = h => got.filter(g => h.includes(g?.how)).length, hit = got.filter(g => g && g.how !== 'missed'), good = n(['good']), near = n(['early', 'late']); return { of: notes.length, good, near, missed: notes.length - good - near, extra, slips, share: clamp((good + near / 2) / Math.max(1, notes.length + extra + slips / 2), 0, 1), by: hit.length > 2 ? median(hit.map(g => g.by)) : 0 }; },
  };
}

/** The delay of a device and of its player, from taps to a steady click. taps: how many seconds after its click each tap came. Returns { by, ok }: the median forgives a slip, and ok is false when there are too few taps or when they do not agree. */
export function delayOf(taps) { if (taps.length < 6) return { by: 0, ok: false }; const by = median(taps); return { by, ok: median(taps.map(t => Math.abs(t - by))) < .045 }; }
/** How far a time is from the nearest of some times. */
export const offBy = (t, times) => times.reduce((a, b) => (Math.abs(t - b) < Math.abs(a) ? t - b : a), Infinity);
