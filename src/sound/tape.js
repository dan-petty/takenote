// Mixes the notes of a piece ahead of time into two lines of samples, left and right. A phone then plays one finished sound, and not forty voices of which each one changes its pitch while it plays.
// Plain arithmetic without browser code: it runs in a worker, see mixer.js, and Node can test it.
import { Amp } from './amp.js';
import { Limiter } from './level.js';
import { Room } from './room.js';
import { curved, strength } from './shape.js';
import { HALF, kernel, PHASES, stretch, TAPS } from './sinc.js';

/** The tape is made in blocks of this size, whatever the page asks for: so each size of its pieces gives the same tape. */
export const BLOCK = 256;
const SEAM = 480, EASE = 1024, BRIEF = .35 /* seconds: so a player ends a held note when the music stops */, RINGS = 1 /* seconds: then the echo of an amplifier is over */;
/** In place of the limiter, where nobody knows the next third of a second: a key can go up at any time, and a conductor can wait. */
export const OPEN = { ahead: 0, see() {}, gains: () => [1, 1] };

/** A gain that begins and ends without a corner, from 0 to 1. Its square and the square of its mirror give 1 together: two notes that cross keep their strength. */
const ease = Float32Array.from({ length: EASE + 2 }, (_, i) => { const u = Math.min(1, i / EASE); return Math.sin(Math.PI / 2 * u * u * (3 - 2 * u)); });
/** The lowpass of a BiquadFilterNode: [b, a1, a2], where b counts once, twice and once, or null when it lets everything through. */
function lowpass(hz, rate) { if (!hz || hz >= rate * .45) return null; const w = 2 * Math.PI * hz / rate, c = Math.cos(w), a = Math.sin(w) / (2 * 10 ** .05), n = 1 + a; return [(1 - c) / 2 / n, -2 * c / n, (1 - a) / n]; }

/** A recording at one pitch. It is converted once, as far as the notes need it, and then each note only adds it: a piece has thousands of notes and some hundred different sounds. */
export class Pitched {
  /** data: from padded(). step: samples of the data for each one of the tape, so 2 is an octave higher; pace is the same in parts of a sample. loop: [from, to] in samples of the data, or null. */
  constructor(data, step = 1, loop = null) {
    const pace = Math.round(step * PHASES); step = pace / PHASES; const end = Math.max(1, loop ? Math.floor(loop[1] / step) : Math.floor((data.length - TAPS - 1) / step) + 1), turn = loop ? Math.min(end, Math.max(1, Math.round((loop[1] - loop[0]) / step))) : 0; // a whole number of samples: the short cross-fade in fill() hides the rest
    Object.assign(this, { data, step, pace, turn, end, have: 0, want: 0, seam: Math.min(SEAM, turn >> 1, end - turn), y: new Float32Array(0), own: pace !== PHASES }); if (!this.own) { this.y = data.subarray(HALF, HALF + end); this.fill(end); } // at its own pitch a sound is ready, and a copy would only take memory
  }
  /** Makes the samples before `to` ready, and some more. want: how many the notes will need in the end. */
  fill(to) {
    const { data, step, pace, end, turn, seam } = this, from = this.have; if ((to = Math.min(end, Math.ceil(to / 2048) * 2048)) <= from) return;
    if (this.own && to > this.y.length) { const more = new Float32Array(Math.min(end, Math.max(to, this.want))); more.set(this.y); this.y = more; } const y = this.y;
    if (this.own) stretch(data, y, from, to, pace, kernel(step));
    for (let i = Math.max(from, end - seam); turn && i < to; i++) { const w = (i - end + seam + 1) / seam; y[i] += w * (y[i - turn] - y[i]); } this.have = to;
  }
}

export class Tape {
  /** room: a name of ROOMS in room.js, or null for none. gain: how loud the whole tape is. free: strings that answer, from answer.js. limiter: OPEN for a tape that must not look ahead. */
  constructor(rate, { room = null, gain = 1, free = null, limiter = new Limiter(BLOCK, rate) } = {}) {
    Object.assign(this, { rate, gain, free, mixed: 0, waiting: [], voices: [], room: room && new Room(rate, room), limiter, out: [], used: 0, one: new Float32Array(BLOCK), amps: new Map() /* who plays through an amplifier of his own */, sides: [0, 1, 2].map(() => new Float64Array(BLOCK)) /* left, right and what goes to the room: adding is faster without a change of the numbers */, still: 0 });
  }
  /**
   * A note. at: its first sample on the tape. sound: a Pitched. from: where in the sound it begins. gain. pan: -1 is left, 1 is right. wet: how much of it goes to the room. tone: Hz of a lowpass, or 0.
   * rise: samples from silence to full, 0 for a stroke. end: the sample at which the key goes up, and fall: the samples until it is quiet then; without end it rings until the sound is over. bound: the next note takes over while this one falls, so both cross with the same strength. swell: how much louder the middle is than the ends, .1 is 10 %. gone: so many samples of the note were over before `at`, for its swell and for the hands. grow: [[sample after at, gain]], in this order: the gain goes in a line from point to point, for a note that the score makes louder or softer.
   * life: from alive.js. It reads the recording by itself, at a pitch that moves. own: the free strings do not hear it, because the instrument has them itself, or because it is a click.
   * by: { from, to }, the gain of its group at the beginning and at the end of a block, see flow.js. Returns the voice, for lift().
   * cut: { at, fall }, or null: the sample at which the music stops, and the samples until the voice is quiet then. held: a player can end it sooner than a string that rings. click: one of the MetroGnome, which no music ends. heir: the sample at which another note takes over.
   * amp: { who, level, hands }, or null. All notes of this player go into one amplifier, see amp.js. gain is then how hard he blows into it, and level how loud it comes out. hands: [[sample after at, 0 to 1]], how far they are open.
   */
  add({ at, sound, from = 0, gain = 1, pan = 0, wet = 0, tone = 0, rise = 0, end = Infinity, fall = 0, bound = false, swell = 0, gone = 0, grow = null, life = null, own = false, by = null, cut = null, held = false, click = false, heir, amp = null }) {
    [at, end, from, rise, fall] = [at, end, from, rise, fall].map(Math.round); const f = lowpass(tone, this.rate), a = (pan + 1) * Math.PI / 4;
    const v = { at, sound, from, rise, end, fall: Math.max(1, fall), bound, swell, gone, grow, by, stop: Math.min(end + fall, sound.turn ? Infinity : at + sound.end - from), held, click, heir, cut: Infinity, soft: 0, l: gain * Math.SQRT2 * Math.cos(a), r: gain * Math.SQRT2 * Math.sin(a), w: this.room ? gain * wet : 0, b: f ? f[0] : 0, a1: f ? f[1] : 0, a2: f ? f[2] : 0, z1: 0, z2: 0, life, own, on: true }; v.long = v.stop;
    if (amp) { const { who, level, hands } = amp; v.amp = { who, seat: [level * Math.SQRT2 * Math.cos(a), level * Math.SQRT2 * Math.sin(a), this.room ? level * wet : 0], hands: hands && curved(hands) }; v.l = gain; v.r = v.w = 0; v.own = null; /* the strings hear the amplifier, and not the player */ if (!this.amps.has(who)) this.amps.set(who, { amp: new Amp(this.rate), now: v.amp.seat, rest: 0 }); }
    this.cut(v, cut);
    if (!life) sound.want = Math.max(sound.want, from + v.stop - at); let i = this.waiting.length; this.waiting.push(v); while (i > 0 && this.waiting[i - 1].at > at) { this.waiting[i] = this.waiting[i - 1]; i--; } this.waiting[i] = v; return v;
  }
  /** The music stops at cut.at, or goes on, when it is null. */
  cut(v, cut) { v.cut = cut ? Math.round(cut.at) : Infinity; v.soft = cut ? Math.max(1, Math.round(v.held ? Math.min(cut.fall, BRIEF * this.rate) : cut.fall)) : 0; v.stop = Math.min(v.long, v.cut + v.soft); }
  /** A tape that goes on from here in the same way, sample by sample, whatever comes onto this one. Before it does, it calls again(). */
  copy() { const own = l => l.map(v => ({ ...v, life: v.life && v.life.copy() })); return Object.assign(Object.create(Tape.prototype), this, { waiting: own(this.waiting), voices: own(this.voices), room: this.room && this.room.copy(), free: this.free && this.free.copy(), limiter: this.limiter.copy(), out: [...this.out], amps: new Map([...this.amps].map(([who, a]) => [who, { ...a, amp: a.amp.copy() }])) }); }
  again() { this.limiter.again(); return this; }
  /** The key of a voice goes up at this sample: for a note whose end nobody knew when it began. */
  lift(v, end) { v.end = Math.round(end); v.long = v.stop = Math.min(v.stop, v.end + v.fall); }
  /** Up to which sample the notes must be known before next(n): the limiter looks ahead. */
  reach(n) { return (Math.ceil((this.used + n) / BLOCK) + this.limiter.ahead) * BLOCK; }
  /** All has gone out, and nothing sounds any more, also not in the room. The mixing is ahead of the way out. */
  get quiet() { return !this.voices.length && !this.waiting.length && this.still >= this.mixed * BLOCK - this.used; }
  /** The next n samples: [left, right]. */
  next(n) {
    const left = new Float32Array(n), right = new Float32Array(n); for (let i = 0; i < n;) {
      const k = Math.floor(this.used / BLOCK), o = this.used % BLOCK; while (this.mixed < k + 1 + this.limiter.ahead) this.block();
      const m = Math.min(BLOCK - o, n - i), [l, r] = this.out[0], [a, b] = this.limiter.gains(k), g = a + (b - a) * o / BLOCK, d = (b - a) / BLOCK; if (o + m === BLOCK) this.out.shift(); for (let j = 0; j < m; j++) { left[i + j] = l[o + j] * (g + d * j); right[i + j] = r[o + j] * (g + d * j); } i += m; this.used += m;
    } return [left, right];
  }
  /** Mixes one more block. */
  block() {
    const from = this.mixed * BLOCK, { sides: [l, r, wet], waiting, voices, gain, free } = this, left = new Float32Array(BLOCK), right = new Float32Array(BLOCK); l.fill(0); r.fill(0); wet.fill(0); let n = 0; while (n < waiting.length && waiting[n].at < from + BLOCK) n++; for (const v of waiting.splice(0, n)) { const last = v.life?.meet && voices.findLast(o => o.life?.meet && o.life.who === v.life.who); if (last) v.life.meet(last.life, v.at - last.at, v.from * v.sound.step); voices.push(v); }
    const some = own => { for (const v of voices) if (v.own === own) v.on = this.play(v, from, l, r, wet); }; if (this.amps.size) this.amplify(from, l, r, wet); some(false); free?.hear(l, r); some(true); free?.play(l, r, wet);
    let k = 0; for (const v of voices) if (v.on) voices[k++] = v; voices.length = k; this.room?.play(wet, l, r); let top = 0; for (let i = 0; i < BLOCK; i++) { const p = Math.abs(left[i] = l[i] * gain), q = Math.abs(right[i] = r[i] * gain); if (p > top) top = p; if (q > top) top = q; } this.still = top < 1e-4 ? this.still + BLOCK : 0; this.limiter.see(left, right, top); this.out.push([left, right]); this.mixed++;
  }
  /** Adds what comes out of the amplifiers to a block. Where the last note of a player stands, there his amplifier stands. */
  amplify(from, l, r, wet) {
    for (const [who, a] of this.amps) {
      const x = new Float64Array(BLOCK), off = new Float64Array(BLOCK), { now } = a; let plays = false, open = 0; for (const v of this.voices) if (v.amp?.who === who) { plays = true; a.now = v.amp.seat; if (v.amp.hands) open = Math.max(open, v.amp.hands(from + BLOCK - v.at + v.gone)); v.on = this.play(v, from, x, off, off); }
      a.rest = plays ? 0 : a.rest + BLOCK; if (a.rest > RINGS * this.rate) continue; a.amp.block(x, open); const [p, q, w] = now, [dp, dq, dw] = a.now.map((g, k) => (g - now[k]) / BLOCK); for (let i = 0; i < BLOCK; i++) { const y = x[i]; l[i] += y * (p + dp * i); r[i] += y * (q + dq * i); wet[i] += y * (w + dw * i); }
    }
  }
  /** Adds a voice to a block. Returns true when it goes on after that. */
  play(v, from, l, r, wet) {
    const { sound: s, at, end, rise, fall, swell, gone, grow, by } = v, a = Math.max(0, at - from), b = Math.min(BLOCK, v.stop - from), one = this.one, begun = from - at, up = begun < rise, down = from + b > end, ends = from + b > v.cut, shaped = up || down || ends || v.life, last = Math.max(1, Math.min(end, v.long) - at), loud = i => strength(begun + i, last, gone ? 0 : swell, grow) * (gone ? strength(begun + gone + i, last + gone, swell) : 1) * (by ? by.from + (by.to - by.from) * i / BLOCK : 1);
    if (v.life) v.life.read(one, a, b, (v.from + begun + a) * s.step); else for (let i = a; i < b;) {
      let k = v.from + begun + i; if (k >= s.end) k = s.end - s.turn + (k - s.end) % s.turn; const m = Math.min(b - i, s.end - k), y = (k + m > s.have && s.fill(k + m), s.y);
      if (shaped) for (let j = 0; j < m; j++) one[i + j] = y[k + j]; else this.mix(v, y, k, i, m, loud(i), loud(i + m), l, r, wet); i += m;
    }
    if (!shaped) return v.stop > from + BLOCK;
    if (up) { const g = EASE / rise; for (let j = a, to = Math.min(b, rise - begun); j < to; j++) { const x = (begun + j) * g, i = x | 0, e = ease[i] + (x - i) * (ease[i + 1] - ease[i]); one[j] *= v.life?.one ? e * e : e; } }
    if (down) { const g = EASE / fall, two = !v.bound || v.life?.one; for (let j = Math.max(a, end - from); j < b; j++) { const x = (end + fall - from - j) * g, i = x | 0, e = ease[i] + (x - i) * (ease[i + 1] - ease[i]); one[j] *= two ? e * e : e; } }
    if (ends) { const g = EASE / v.soft; for (let j = Math.max(a, v.cut - from); j < b; j++) { const x = Math.min(EASE, (v.cut + v.soft - from - j) * g), i = x | 0, e = ease[i] + (x - i) * (ease[i + 1] - ease[i]); one[j] *= e * e; } }
    this.mix(v, one, a, a, b - a, loud(a), loud(b), l, r, wet); return v.stop > from + BLOCK;
  }
  /** Adds m samples of x, from k on, to the block at i, through the tone of the voice. Its gain goes from g to h. */
  mix(v, x, k, i, m, g, h, l, r, wet) {
    const { l: gl, r: gr, w: gw, b, a1, a2 } = v, d = (h - g) / m, end = i + m; if (!b) { for (; i < end; i++, k++, g += d) { const y = x[k] * g; l[i] += y * gl; r[i] += y * gr; wet[i] += y * gw; } return; } let { z1, z2 } = v;
    for (; i < end; i++, k++, g += d) { const u = b * x[k], y = u + z1, z = y * g; z1 = 2 * u + z2 - a1 * y; /* in this order the processor waits least */ z2 = u - a2 * y; l[i] += z * gl; r[i] += z * gr; wet[i] += z * gw; } v.z1 = z1; v.z2 = z2;
  }
}
