// An <audio> element that plays samples while they are still being made. MediaSource takes them piece by piece, and nobody hears a join: the browser puts them one after the other, sample by sample.
import { head, piece, TYPE, wav } from './flac.js';

/** One element with its sound. It plays once, and then it is over. */
export class Reel {
  /** rate: samples in a second. whole: the browser has no MediaSource for this form. Then the element gets one WAV file, and only when all of it is there. */
  constructor(rate, { whole = !Reel.can } = {}) {
    const el = new Audio(); Object.assign(this, { rate, whole, el, frame: whole ? 0 : 480 /* samples: 10 ms */, end: 0, over: false, line: [], buffer: null, runs: false, quiet: false, cut: null }); el.preload = 'auto';
    for (const e of ['pause', 'error']) el.addEventListener(e, () => { if (!this.quiet && !el.ended) this.halt(this.cut); }); // the phone ended it, not the page: the button in the notifications, a call, headphones that were pulled out
    el.addEventListener('ended', () => { this.quiet = true; this.free(); this.done?.(); }); if (whole) return;
    const media = (this.media = new MediaSource()), url = URL.createObjectURL(media); this.line.push(head(rate, this.frame)); el.src = url;
    media.addEventListener('sourceopen', () => { URL.revokeObjectURL(url); media.duration = 0; /* it grows with the pieces. Else it has no end, and the phone shows each key that is pressed as music in its notifications */ const b = media.addSourceBuffer(TYPE); b.addEventListener('updateend', () => this.next()); this.buffer = b; this.next(); }, { once: true });
  }
  static get can() { try { return MediaSource.isTypeSupported(TYPE); } catch { return false; } }
  /** The browser takes one piece at a time, and none while its store is full (12 MB in Chromium, 42 seconds): then it gets the piece a little later, when it has played some. */
  next() {
    const { buffer, line, media } = this; if (!buffer || buffer.updating || media.readyState !== 'open') return; if (!line.length) { if (this.over) media.endOfStream(); return; }
    try { buffer.appendBuffer(line[0]); line.shift(); } catch (e) { if (e.name !== 'QuotaExceededError') throw e; this.full ??= setTimeout(() => { this.full = null; this.next(); }, 500); }
  }
  /** out: a piece from flac.js that begins at this.end, or the two sides as samples. n: how many samples it has. */
  add(out, n) { if (this.quiet) return; this.line.push(out.length === 2 && !this.whole ? piece(...out, this.end, this.frame) : this.whole ? out : out[0]); this.end += n; this.next(); }
  /** Nothing comes after this. */
  finish() {
    if (this.over || this.quiet) return; this.over = true; if (!this.whole) return this.next(); const [l, r] = [0, 1].map(s => { const x = new Float32Array(this.end); let at = 0; for (const p of this.line) { x.set(p[s], at); at += p[s].length; } return x; });
    this.line = []; this.url = URL.createObjectURL(new Blob([wav(l, r, this.rate)], { type: 'audio/wav' })); this.el.src = this.url; if (this.wish) this.play();
  }
  /** Seconds that are ready and not heard yet. */
  get left() { return this.end / this.rate - this.el.currentTime; }
  /** What the ear hears now, in seconds from the beginning: the browser takes the way to the loudspeaker into account. While the element gets ready it says a second less, so that the Ear in clock.js does not take that for time that goes by. */
  get time() { const t = this.el.currentTime; this.runs ||= t > 0; return this.runs ? t : -1; }
  /** 0 to 1. Firefox changes it between two blocks, with a jump, so a sound that runs goes there in small steps. */
  set volume(v) {
    const { el } = this; this.want = Math.min(1, Math.max(0, v)); if (!(el.currentTime > 0)) { el.volume = this.want; return; }
    this.glide ??= setInterval(() => { const by = this.want - el.volume, near = Math.abs(by) < .02; el.volume = near ? this.want : el.volume + by * .3; if (near || this.quiet) { clearInterval(this.glide); this.glide = null; } }, 15);
  }
  play() { if (this.whole && !this.over) { this.wish = true; return; } this.el.play().catch(e => { if (!this.quiet) { console.warn(e.message); this.halt(this.cut); } }); }
  /**
   * Ends it now. Android takes the sound down without a click in the next 20 ms or so when an element pauses: PlaybackThread in AudioFlinger mixes a paused track once more, down to nothing.
   * A volume that falls in steps would be worse: Firefox changes it only between two blocks, with a jump.
   */
  halt(then) { if (this.quiet) return; this.quiet = true; this.el.pause(); setTimeout(() => this.free(), 400); /* not at once: that could cut the end */ this.done?.(); then?.(); }
  /** Without a source nobody can start the element again, also not the button in the notifications. */
  free() { if (this.url) URL.revokeObjectURL(this.url); this.line = []; this.el.removeAttribute('src'); this.el.load(); }
}
