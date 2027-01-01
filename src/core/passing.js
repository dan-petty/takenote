// Music that passes: the tracks of the score stand still, and the notes go by from the right to the left, through a gate. Where a note is at a moment, which notes are drawn, how thin they get, and how large the drawing is in its room. Plain arithmetic, tested in Node.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** The place of second t on a track while second `now` is at the gate. pace: units of the drawing for each second. */
export const placeOf = (t, now, { gate, pace }) => gate + (t - now) * pace;

/** The pixels for a second of music: quick notes stay apart, and calm music needs no more room for that. starts: a list for each voice with the moments of its notes, in order. apart: the least distance of quick notes, [least, most]: the limits, in pixels. */
export function paceOf(starts, apart, [least, most]) {
  const gaps = starts.flatMap(l => l.slice(1).map((t, i) => t - l[i])).filter(d => d > .01).sort((a, b) => a - b); return gaps.length ? clamp(apart / gaps[gaps.length >> 2], least, most) : least;
}

/** The notes near the window, each with a seat: its place in the buffers of the graphics card. notes: in the order of their beginnings, { start, long }. room: the number of seats. A long piece needs no more seats and no more work than a short one. */
export class Passing {
  constructor(notes, room) { this.notes = notes; this.longest = Math.max(0, ...notes.map(n => n.long)); this.who = Array(room).fill(null); this.free = Array.from({ length: room }, (_, i) => room - 1 - i); this.seats = new Map(); }
  /** The seconds before and after `now` that are in the window. Returns the seats that have changed. */
  move(now, before, after) {
    const { notes, who, seats, free } = this, from = now - before, to = now + after, fresh = []; for (const [n, i] of seats) if (n.start > to || n.start + n.long < from) { seats.delete(n); who[i] = null; free.push(i); fresh.push(i); }
    let a = 0, b = notes.length; while (a < b) { const m = (a + b) >> 1; if (notes[m].start < from - this.longest) a = m + 1; else b = m; }
    for (; a < notes.length && notes[a].start <= to; a++) { const n = notes[a]; if (n.start + n.long < from || seats.has(n) || !free.length) continue; const i = free.pop(); seats.set(n, i); who[i] = n; fresh.push(i); }
    return fresh;
  }
}
/** The largest number of notes that are in a window of so many seconds at the same time. */
export function most(notes, seconds) { const ends = notes.map(n => n.start + n.long).sort((a, b) => a - b); let k = 0, top = 0; notes.forEach((n, i) => { while (ends[k] < n.start - seconds) k++; top = Math.max(top, i + 1 - k); }); return top; }

/** Without motion the music goes on in pages. page: the second at which this page begins, t: now, span: the seconds on a page. A bar that does not fit is the first one of the next page. */
export function turned(bars, page, t, span) { const i = Math.max(0, bars.findLastIndex(b => b.at <= t + .001)), { at } = bars[i], end = bars[i + 1]?.at ?? t; return t < page - .001 || t > page + span || (at > page + .001 && end > page + span) ? at : page; }

/**
 * The largest picture of the tracks in a room of w x h pixels, for a viewer at the angles az and pol. x runs along the tracks, z to the viewer.
 * back, front: the depth of all tracks. foot(scale): the last line in front that must be seen. music: where the notes begin. long(scale): the longest track that is of use.
 * things(scale): the boxes of all that stands before and on the tracks, { l, t, r, b } in pixels from the place of the origin. blocks: boxes in the room that must stay free. bleed: the tracks go on beyond the right side of the room.
 * worth(scale): 0 to 1, what the picture is worth at this scale, because small things are hard to read. least: no picture has a smaller scale.
 * Returns { scale, long, x, y }: the pixels of a unit, the length of the tracks, and the place of the origin in the room; null if there is no room.
 */
export function largest({ w, h, az, pol, back, front, foot, music, long, things, blocks = [], bleed = false, worth = () => 1, least = 0, pad = 8, gap = 6 }) {
  const c = Math.cos(az), s = Math.sin(az), p = Math.cos(pol), side = (bleed ? front : back) * s / c, half = bleed ? (front - back) * s / c / 2 : 0; let best = null;
  const at = (scale, boxes, part) => {
    const low = Math.min(...boxes.map(b => b.t)), first = Math.min(...boxes.map(b => b.l)), use = long(scale); let x = pad - first;
    for (let turn = 0; turn < 8; turn++) {
      const all = (w - (bleed ? 0 : pad) - x) / (scale * c) + side, len = Math.min(all, use), high = scale * (len * s + foot(scale) * c) * p - low, free = h - 2 * pad - high; if (len <= music || free < 0) return null;
      const y = pad - low + free * part; let more = 0; for (const b of boxes) for (const q of blocks) if (b.l + x < q.r + gap && b.r + x > q.l - gap && b.t + y < q.b + gap && b.b + y > q.t - gap) more = Math.max(more, q.r + gap - b.l - x);
      if (more < .01) return { scale, long: len, x: x + (all - len) * scale * c / 2, y, area: scale * scale * (Math.min(len, all - half) - music) * worth(scale) }; x += more;
    } return null;
  }, look = (from, to, n) => { to = Math.max(to, least); for (let i = 0; i <= n; i++) { const scale = from * (to / from) ** (i / n), boxes = things(scale); for (const part of [.5, .75, 1, .25, 0]) { const f = at(scale, boxes, part); if (f && (!best || f.area > best.area * 1.002)) best = f; } } };
  const top = h / ((front - back) * c * p); look(top, top * .15, 24); if (best) look(best.scale * 1.07, best.scale / 1.07, 14); return best;
}
