// An <audio> element that plays samples while they are still being made. MediaSource takes them piece by piece, and nobody hears a join: the browser puts them one after the other, sample by sample.
// A phone crackles when an element that sounds is paused, and when its volume changes. So nothing of that happens here: a sound gets softer and ends in its samples, and the element runs on into silence.
// What the element has, it plays. Firefox decodes two seconds at once, and what is written over them later nobody hears (measured: only from 2.3 seconds on). So the element gets a sound only a moment before its time, and the rest waits here, where it can still change.
import { Ear } from './clock.js';
import { head, piece, TYPE, wav } from './flac.js';

const PART = .04, LOOK = 20 /* seconds in one piece for the element, and the milliseconds between two looks at what it still has */, SURE = .1 /* seconds: see clock */, SOFT = .05, AFTER = .1 /* seconds of a short end, and of the silence behind it */, REST = .1, HOLE = .04 /* so much time a clock can only lose by a hole in the sound: its steps are smaller */, MOST = .8, BACK = .2;
const bell = x => .5 - .5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
let slow = 0, looked = 0; // seconds for which the page stood still lately
/**
 * What could come next, when it does not come: n samples from the place where the last ones were most like now, as a phone hides a gap in a call. sides: left and right. Null when there is too little to choose from.
 * LIKE: so many samples are compared, 5 ms. The place is n or more samples back, so nothing repeats in itself, and the small step at the join goes away in a millisecond.
 */
const LIKE = 240;
export function onward(sides, n) {
  const [l, r] = sides, z = l.length; let back = 0, least = Infinity; for (let k = n; k + LIKE < z; k++) { let sum = 0; for (let i = z - LIKE; i < z && sum < least; i += 2) sum += (l[i] - l[i - k]) ** 2 + (r[i] - r[i - k]) ** 2; if (sum < least) { least = sum; back = k; } }
  return back ? sides.map(x => { const step = x[z - 1] - x[z - 1 - back]; return Float32Array.from({ length: n }, (_, i) => x[z - back + i] + step * .93 ** (i + 1)); }) : null;
}

/** One element with its sound. It plays once, and then it is over. */
export class Reel {
  /** Seconds that an element must have ready, or it runs dry. So long it takes until one hears that a note ends. The way to the loudspeaker needs most of it, and REST is for a page that stands still for a moment. A device that has holes with it gets more. */
  static near = .3;
  /** The same for a busy page: it can stand still again for as long as in the last seconds. */
  static get ready() { return Math.min(MOST, Reel.near + Math.max(0, slow * .5 ** ((performance.now() - looked) / 3000) - REST)); }
  static get can() { try { return MediaSource.isTypeSupported(TYPE); } catch { return false; } }
  /**
   * rate: samples in a second. whole: the browser has no MediaSource for this form. Then the element gets one WAV file, and only when all of it is there. spare: seconds that are ready beside Reel.ready. after: seconds of silence behind the sound, see finish(). before: samples of silence before it.
   * early: the element gets its beginning before one knows how loud it will be. Then its own volume is set when it starts, and stays.
   */
  constructor(rate, { whole = !Reel.can, spare = 0, early = false, after = 0, before = 0 } = {}) {
    const el = new Audio(), reel = this; Object.assign(this, { rate, whole, spare, early, after, before, el, frame: 480 /* samples: 10 ms */, end: 0, given: 0 /* samples that are here, and those that the element has */, held: [], gone: 0 /* what is here and the element does not have, and how much of its first part is given */, tail: [] /* the last parts, BACK seconds or more */, line: [], more: null, fall: null, over: false, buffer: null, runs: false, quiet: false, cut: null, base: 1, room: 1, gain: 1, want: 1, best: -Infinity, lost: 0 }); el.preload = 'auto';
    this.ear = new Ear({ get currentTime() { return reel.time; } }); // the clock of the element moves in steps
    /** For all that one sees with a piece or with clicks. In its first tenth of a second Firefox on Android does not know yet when one hears the sound, and it tells what the mixer of the phone has taken: that is .1 further ahead than later on (measured). Until then the element still gets ready. */
    this.clock = { get currentTime() { const { time } = reel; return time > SURE ? time : -1; } };
    if (!whole) this.line.push(head(rate, this.frame)); if (before) this.add([0, 1].map(() => new Float32Array(before)));
    for (const e of ['pause', 'error']) el.addEventListener(e, () => { if (!this.quiet && !el.ended) this.halt(this.cut); }); // the phone ended it, not the page: the button in the notifications, a call, headphones that were pulled out
    el.addEventListener('ended', () => { if (this.quiet) return; this.quiet = true; clearInterval(this.timer); this.free(); this.done?.(); }); if (whole) return;
    const media = (this.media = new MediaSource()), url = URL.createObjectURL(media); el.src = url;
    media.addEventListener('sourceopen', () => { URL.revokeObjectURL(url); media.duration = 0; /* it grows with the pieces. Else it has no end, and the phone shows each key that is pressed as music in its notifications */ const b = media.addSourceBuffer(TYPE); b.addEventListener('updateend', () => this.next()); this.buffer = b; this.next(); }, { once: true });
  }
  /** All that waits goes in at once: between two pieces the page has to get its turn, and a busy page has few of them. While the store of the browser is full it takes nothing: then it gets the same a little later, when it has played some. */
  next() {
    const { buffer, line, media } = this; if (!buffer || buffer.updating || media.readyState !== 'open') return; if (!line.length) { if (this.over && this.given === this.end) media.endOfStream(); return; }
    if (line[1]) { const all = new Uint8Array(line.reduce((n, x) => n + x.length, 0)); let at = 0; for (const x of line.splice(0)) { all.set(x, at); at += x.length; } line.push(all); }
    try { buffer.appendBuffer(line[0]); line.shift(); } catch (e) { if (e.name !== 'QuotaExceededError') throw e; this.full ??= setTimeout(() => { this.full = null; this.next(); }, 500); }
  }
  /** sides: left and right. Nobody may change them after that. */
  add(sides) { if (this.quiet || this.over) return; this.held.push(sides); this.tail.push(sides); this.end += sides[0].length; while (this.tail.slice(1).reduce((n, [x]) => n + x.length, 0) > BACK * this.rate) this.tail.shift(); this.feed(); }
  /** The same for the samples from `at` on, counted after the silence `before`. When another sound was here already, it goes. What the element has stays: a change begins later than that, and until then both are the same. */
  put(sides, at) {
    at += this.before; if (at < this.end) { const to = Math.max(at, this.given); let left = to - this.given + this.gone; this.held = this.held.flatMap(p => { const n = Math.min(left, p[0].length); left -= n; return n ? [n < p[0].length ? p.map(x => x.subarray(0, n)) : p] : []; }); this.tail = [...this.held]; this.end = to; this.over = false; }
    this.add(this.end > at ? sides.map(x => x.subarray(this.end - at)) : sides);
  }
  /** Can what comes still become another sound? And the seconds that the element has already, counted after the silence. */
  get can() { return !this.whole && !this.quiet && !this.fall && !(this.over && this.given === this.end); }
  get ahead() { return (this.given - this.before) / this.rate; }
  /** Nothing comes after this but the silence `after`. When an element has handed over its last samples, the clock of Firefox on Android jumps ahead by .1 to .2 seconds, and what one hears does not: with the silence no note is left then. */
  finish() {
    if (this.over || this.quiet) return; if (this.after) { const x = new Float32Array(this.after * this.rate); this.add([x, x]); } this.over = true; if (!this.whole) return this.feed(); const [l, r] = [0, 1].map(s => { const x = new Float32Array(this.end); let at = 0; for (const p of this.held) { x.set(p[s], at); at += p[s].length; } return x; });
    this.held = []; this.url = URL.createObjectURL(new Blob([wav(l, r, this.rate)], { type: 'audio/wav' })); this.el.src = this.url; if (this.wish) this.play();
  }
  /** Gives the element what it must have ready now. more(): who makes the sound while it plays gives the next samples here, or null when nothing comes any more. An end is final, so the element gets all of it at once, also when nobody looks at the page any more. */
  feed() {
    if (this.quiet || this.whole) return; const { fall, rate } = this, to = fall ? fall.at + fall.n : (this.now + Reel.ready + this.spare) * rate;
    while (this.given < to) { if (this.end - this.given < this.frame && !this.over) { const x = this.more?.(); if (x) { this.held.push(x); this.end += x[0].length; continue; } if (!this.more) break; this.over = true; } if (this.given >= this.end) break; this.give(); }
    if (fall && this.given >= to && !fall.done) { fall.done = this.over = true; this.held = []; this.end = this.given; const x = new Float32Array(AFTER * rate); this.line.push(piece(x, x, this.end, this.frame)); this.given = this.end += x.length; } this.next();
  }
  /** The next piece for the element, as loud as the sound should be now. The last one is filled up with silence. */
  give() {
    const { rate, frame, fall, given, want, gain: g } = this, left = this.end - given, n = Math.min(PART * rate, Math.max(frame, left - left % frame)), out = [0, 1].map(() => new Float32Array(n)); for (let i = 0; i < n && this.held[0];) { const [part] = this.held, k = Math.min(n - i, part[0].length - this.gone); out.forEach((x, s) => x.set(part[s].subarray(this.gone, this.gone + k), i)); i += k; this.gone += k; if (this.gone === part[0].length) { this.held.shift(); this.gone = 0; } }
    const h = Math.abs(want - g) < .001 ? want : g + (want - g) * (1 - Math.exp(-n / rate / (want < g ? .015 : .1))); /* room for another note is needed soon */ if (g !== 1 || h !== 1 || fall) for (const x of out) for (let i = 0; i < n; i++) x[i] *= (g + (h - g) * i / n) * (fall ? bell((fall.at + fall.n - given - i) / fall.n) : 1);
    this.gain = h; this.line.push(piece(...out, given, frame)); this.given += n; this.end = Math.max(this.end, this.given);
  }
  /** Seconds that are ready here and not heard yet. */
  get left() { return this.end / this.rate - this.now; }
  /** Seconds until it has faded, when it has been told to end. */
  get rest() { const { fall } = this; return fall ? (fall.at + fall.n) / this.rate - this.now : 0; }
  /** The second of the sound that one hears, also between two steps of its clock. */
  get now() { return this.time < 0 ? 0 : this.ear.at(); }
  /** What the ear hears now, in seconds from the beginning: the browser takes the way to the loudspeaker into account. While the element gets ready it says a second less, so that the Ear in clock.js does not take that for time that goes by. */
  get time() { const t = this.el.currentTime; this.runs ||= t > 0; return this.runs ? t : -1; }
  /** 0 to 1. One hears it after what the element has already. room: how much louder than at the start the samples can get, without a wave that is too high. */
  set volume(v) { v = Math.min(1, Math.max(0, v)); if (this.whole || (this.early && !this.timer)) { this.el.volume = this.base = v; return; } this.want = this.base && Math.min(this.room, v / this.base); if (!this.given) this.gain = this.want; }
  play() {
    if (this.whole && !this.over) { this.wish = true; return; } this.timer = setInterval(() => this.look(), LOOK); this.seen = performance.now(); this.feed();
    this.el.play().catch(e => { if (!this.quiet) { console.warn(e.message); this.halt(this.cut); } });
  }
  /** Is there still enough? A page that stood still, and a clock that has lost time, both ask for more from now on. */
  look() {
    const t = performance.now(), gap = (t - this.seen - LOOK) / 1000; this.seen = t; slow = Math.max(gap, slow * .5 ** ((t - looked) / 3000)); looked = t; if (this.whole) return; this.feed();
    if (this.fall && !this.over) { if (this.left < .02) return this.halt(); if (this.left < Reel.near - .05) this.mend(); } if (this.time < .5 || this.over) return; const o = this.ear.at(t) - t / 1000; if (o > this.best - HOLE) { this.best = Math.max(o, this.best - 4e-6 /* two clocks never go exactly alike */); this.lost = t; } else if (t - this.lost > 1000 /* a busy device only tells it late */) { Reel.near = Math.min(MOST, Reel.near + .1); this.best = o; }
  }
  /** Ends it softly, after what the element has already. secs: how long it fades. at: the second at which that begins, or as soon as possible. What nobody hears yet ends at once, and also what cannot end softly, because it is one file. */
  close(secs = SOFT, at = 0) { if (this.quiet || this.fall) return; if (this.whole || !this.timer) return this.halt(); this.fall = { at: Math.max(this.given, Math.ceil(at * this.rate / this.frame) * this.frame), n: Math.ceil(secs * this.rate / this.frame) * this.frame }; this.feed(); }
  /** It has been told to end, and the samples of its end do not come: nobody mixes them any more, or too late. An element that is cut off crackles, so it goes on with what it has, only for a short end. */
  mend() { const { fall, rate, given, tail } = this, begun = fall.at < given, at = begun ? fall.at : given, n = begun ? fall.n : Math.min(fall.n, SOFT * rate), need = at + n - this.end, more = need > 0 && onward([0, 1].map(s => Float32Array.from(tail.flatMap(p => [...p[s]]))), need); if (more === null) return; Object.assign(fall, { at, n }); if (more) this.add(more); else this.feed(); }
  /** Ends it now, with a crackle on some phones. It is for a sound that the phone has ended itself, and for one that nobody hears. */
  halt(then) { if (this.quiet) return; this.quiet = true; clearInterval(this.timer); this.el.pause(); setTimeout(() => this.free(), 400); /* not at once: that could cut the end */ this.done?.(); then?.(); }
  /** Without a source nobody can start the element again, also not the button in the notifications. */
  free() { if (this.url) URL.revokeObjectURL(this.url); this.held = []; this.tail = []; this.line = []; this.el.removeAttribute('src'); this.el.load(); }
}
