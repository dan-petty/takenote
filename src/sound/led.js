// Plays a score for someone who conducts it: core/following.js says how the players follow the hand, and this file turns that into notes. Nobody knows more than the next piece of the music: PIECE seconds, ordered some tenths of a second before they sound, see flow() in live.js and in by-file.js.
// The clock is that of the sound, and all moments of the hand are moments that the visitor hears, see clock.js.
import { Ear } from './clock.js';
import { placesOf, soundOf } from './places.js';
import { BLOCK } from './tape.js';
import { Players, placeOf, secondOf, written } from '../core/following.js';
import { AFTER, BEFORE, gainOf, wish } from '../core/review.js';

const PIECE = .04, E = 1e-6, STEP = 25; // seconds of a piece, about, and the milliseconds between two looks at the clock
const SHY = 10 ** (-7 / 20), GROW = 8, SOON = .16; // who comes in without a sign plays so softly, and grows for so many beats; how much of a new loudness comes with each piece
const LEFT = 12, LAST = 6, RING = 4; // seconds without a beat after which the players go home, after which the last chord ends, and in which it may ring out

/**
 * score: from parse(). sound: the player. group(event): the number of the group that plays it, below `groups`. entries: from entries() of core/review.js. free: the hand gives the loudness too; without it they play as the score says.
 * place: { room, of(voice) } from placesOf(): where they sit. late: so many seconds later than the browser says this visitor hears them, see core/delay.js: then they play for his ear, and what he sees comes with what he hears.
 * on(event), off(event): the visitor hears the note begin and end with the next picture. made(part): how much is ready. end(why): the piece is over: null, also when the phone has ended the sound, 'left' when no beat came any more, or an error.
 * Returns the ensemble. ready: a promise. beat(at, level): the hand beats; at is a moment of performance.now(), level is 0 to 1 or null. cue(at, group): a sign for the next entry. look(): in each picture. performance(): what they have played, for perform().
 */
export function led(score, sound, { group = () => 0, groups = 1, entries = [], free = false, place = placesOf(score.voices), late: ears = 0, on, off, made, end } = {}) {
  sound.wake(); const beats = written(score), list = [], twins = new Map(), given = new Set(), hand = [], played = [], queue = []; let level = null, all = 1, shy = Array(groups).fill(1), flow = null, ear = null, rate = 0, size = 0, pos = 0, till = 0, next = 0, sounding = [], lead = 0, timer = 0, over = false, done = 0, late = 0, known = 0, base = 0;
  for (const e of [...score.events].sort((a, b) => a.start - b.start)) { const g = group(e); if (g == null || !e.dur) continue; const key = [g, e.id, e.note, e.force, e.start, e.dur, e.grow?.length].join(), same = twins.get(key); if (same) { same.times++; same.events.push(e); continue; } const n = { id: soundOf(e, place), note: e.note, force: e.force, at: e.start, dur: e.dur, ...(e.grow && { grow: e.grow.map(([t, by]) => [t, by ** 1.4]) }), group: g, place: place.of(e.voice), times: 1, events: [e], p: placeOf(beats, e.start), to: placeOf(beats, e.start + Math.max(.03, e.dur)) }; twins.set(key, n); list.push(n); }
  const n = beats.length, who = new Players(beats, [...new Set(list.map(n => n.p))].sort((a, b) => a - b));
  const light = to => { while (queue.length && queue[0].t <= to) { const { n, on: yes } = queue.shift(); for (const e of n.events) (yes ? on : off)?.(e); } };
  /** How loud each group is at a place. The loudness of the hand takes a quarter of a second. Who comes in without a sign is soft already before his note, while he still rests. */
  const louds = p => { if (done && till > done + RING) return Array(groups).fill(0); const want = Array(groups).fill(1); for (const [k, e] of entries.entries()) if (p > e.p - .5) for (const g of e.groups) want[g] = given.has(k) ? 1 : Math.min(1, SHY + (1 - SHY) * Math.max(0, p - e.p) / GROW); all *= ((free && level != null ? gainOf(level, wish(beats[Math.max(0, Math.min(n - 1, Math.floor(p)))].loud)) : 1) / all) ** SOON; shy = want.map((v, g) => (v < shy[g] || !sounding.some(o => o.n.group === g) ? v : shy[g] * (v / shy[g]) ** SOON)); return shy.map(v => v * all); };
  /** The next piece: what the players do in it is final. */
  const piece = () => {
    const from = till, to = from + size / rate, segs = who.advance(from, to), loud = louds(who.p), start = [], stop = [], now = []; for (const [j, s] of segs.entries()) {
      const last = segs[j + 1]?.t ?? to, end = s.p + s.rate * (last - s.t), when = p => (s.rate ? s.t + Math.max(0, p - s.p) / s.rate : s.t), at = t => pos + Math.round((t - from) * rate), begin = (k, t) => { const n = list[k]; start.push([k, at(t)]); sounding.push({ n, k, t, gain: loud[n.group] }); now.push({ t, n, on: true }); };
      for (; next < list.length && list[next].p < s.p - E; next++) if (list[next].to > s.p + .1) begin(next, s.t); // the music has moved on over its beginning
      if (s.rate) for (; next < list.length && list[next].p < end - E; next++) begin(next, when(list[next].p));
      sounding = sounding.filter(o => { if (o.n.to > (s.rate ? end : s.p) + E) return true; const t = Math.max(o.t + .03, when(o.n.to)); stop.push([o.k, at(t)]); now.push({ t, n: o.n, on: false }); played.push({ ...o, end: t }); return false; });
    }
    queue.push(...now.sort((a, b) => a.t - b.t)); flow.next({ next: size, start, stop, loud }, from); pos += size; till = to;
  };
  const pump = () => {
    if (over || !timer) return; const now = flow.clock.currentTime, h = ear.at(), quiet = h - (hand.at(-1)?.t ?? h); if (till < now) { till = Math.ceil((now + .02) * rate) / rate; who.lost = true; } // the page stood still: they go on from here, and meet the hand at its next beat
    who.far = till + PIECE - h; if (!done && who.p >= n) done = till; if (!done && quiet > LAST && Math.floor(who.p) === n - 1 && who.waits() === 'hold') who.beat(h); if (!done && quiet > LEFT) return halt('left');
    if (done && h > done && (flow.quiet || h > done + RING + 1)) return halt(null); while (till < now + lead) piece();
  };
  const halt = why => { if (over) return; over = true; clearInterval(timer); light(Infinity); for (const o of sounding) { for (const e of o.n.events) off?.(e); played.push({ ...o, end: Math.min(till, flow.clock.currentTime) }); } sounding = []; if (why === null) flow.end(); else { flow?.stop(); sound.silence?.(); } if (why !== undefined) end?.(why); };
  const ready = (async () => { await Promise.all([...new Set(list.map(n => n.id))].map(id => sound.ready?.(id))); flow = await sound.flowing(list, groups, { room: place.room, most: free ? gainOf(1, 0) : 1, made, late: (s, at) => { let to = lead + s; if (s > 0) { late++; if (at >= known) { known = till; base = lead; } /* the ones that were ordered before that are late for the same reason: it counts once */ to = Math.max(lead, base + Math.max(PIECE, s)); } lead = Math.min(flow.lead[1], Math.max(flow.lead[0], to)); }, gone: () => halt(null), fail: halt }); if (over) return flow.stop(); rate = flow.rate; size = Math.round(PIECE * rate / BLOCK) * BLOCK; [lead] = flow.lead; ear = new Ear(flow.clock, sound.delay + ears); })();
  const at = () => who.at(ear.seen());
  return {
    ready, beats, entries, who, hand, given, get going() { return !over; }, get late() { return late; }, get lead() { return lead; },
    /** first: which beat it is when it is the first one, from -who.lead to 0. */
    beat(stamp, size = null, first) {
      if (over || !rate) return null; const t = ear.at(stamp); if (!timer) { till = flow.begin(lead); who.far = till + PIECE - ear.at(); timer = setInterval(pump, STEP); }
      const b = who.beat(t, first); if (!b) return null; if (size != null) level = size; if (b.before) hand.push({ ...b.before, level: size }); hand.push({ i: b.i, t, level: size }); pump(); return b;
    },
    /** The entry that needs a sign soon: { k, p, groups, given, in: beats until then }, up to `far` beats before it. */
    due(far = 6) { const p = at(), k = entries.findIndex(e => p < e.p + AFTER); return k >= 0 && p > entries[k].p - far ? { ...entries[k], k, in: entries[k].p - p, given: given.has(k) } : null; },
    /** A sign: g is a group, or null when the visitor means the entry that is due. Returns the entry, or null when it is not its time. */
    cue(stamp, g = null) { if (!timer) return null; const p = who.at(ear.at(stamp)), k = entries.findIndex((e, k) => !given.has(k) && p >= e.p - BEFORE && p <= e.p + AFTER && (g === null || e.groups.includes(g))); if (k < 0) return null; given.add(k); return entries[k]; },
    look() { if (over || !timer) return; pump(); light(ear.near()); },
    /** The place that one hears with the picture that is drawn now, in beats, and the second of the score there. */
    place: () => (timer ? at() : -who.lead), time: () => (timer ? secondOf(beats, Math.max(0, at())) : 0), waits: () => (timer ? who.waits(at()) : null),
    stop: () => halt(),
    performance() { const t0 = Math.min(...played.map(o => o.t)); return { events: played.flatMap(o => o.n.events.map(e => ({ ...e, start: o.t - t0, dur: o.end - o.t, force: Math.min(1, Math.max(.04, e.force * o.gain ** (1 / 1.4))) }))).sort((a, b) => a.start - b.start), place: t => who.at(t + t0), time: t => secondOf(beats, Math.max(0, who.at(t + t0))) }; },
  };
}
