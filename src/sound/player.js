// Plays notes. data/sounds.json says for each instrument where its sound comes from: a recording, with its source, or a recipe that calculates it.
// Nothing sounds before the visitor asks for it: browsers allow sound only after a click or a key, and a page that starts to play by itself is rude.
import { hz } from '../core/music.js';
import { blown, wired } from './amp.js';
import { Ear } from './clock.js';
import { clean, Gate, homes } from './gate.js';
import { hit } from './level.js';
import { ofWorld, recipes, there } from './recipes.js';
import { ears } from './sides.js';

/** The highest peak of a recording from each tenth of a second to its end. */
function peaks(buffer) { const x = buffer.getChannelData(0), n = Math.round(buffer.sampleRate / 10), l = new Array(Math.ceil(x.length / n)).fill(0); let top = 0; for (let k = l.length - 1; k >= 0; k--) { for (let i = k * n; i < Math.min(x.length, k * n + n); i += 3) top = Math.max(top, x[i], -x[i]); l[k] = top; } return l; }

/** Seconds until a recording is nearly silent: from there on it stays 20 dB below its highest peak. */
export const lasts = buffer => { const l = peaks(buffer), k = l.findIndex(h => h < l[0] / 10); return (k < 0 ? l.length : k) / 10; };

/** How a recorded instrument plays a note: the recording that is nearest, its speed, its loudness (before an amplifier, when it has one, and amp is then how loud that is), the seconds until it is quiet, and the Hz above which it is dark: a soft note is also a darker one. */
export function heard(s, note, force, bend = 0) {
  const near = s.files.list.reduce((a, b) => (Math.abs(b.note - note) < Math.abs(a.note - note) ? b : a));
  return { near, step: s.unpitched ? 1 : 2 ** ((note + bend - near.note - near.cents / 100) / 12), loud: s.amp ? blown(force) : (s.gain ?? 1) * force ** 1.4, amp: s.amp ? s.gain ?? 1 : 0, fade: s.release ?? .18, hz: Math.min(20000, 1800 + 18000 * force ** 1.5) };
}

/** Bytes of recordings that the page keeps, and the milliseconds in which it lets none of them go. The largest piece needs 99 MB, and all instruments together about six times as much. */
const MOST = 106e6, FRESH = 30000;
/** Milliseconds from a key to its recording. A key that is up again then still sounds, as short as it was down: the first touch of an instrument is often so short. After that nobody waits for it, and the next note has the recording. */
export const LATE = 400;
/** The gain that makes room for notes that sound together, from the peak of each: six strings that are struck together are higher than the sound card can show. Measured: the peak of a chord is 1.2 to 1.4 times this sum. */
export const fits = (highs, loudness) => Math.min(1, .88 / Math.max(.5, loudness) / (Math.min(1.3, .9 + .15 * highs.length) * Math.hypot(...highs)));

/** The rate of the sound card before the first sound. A context tells it, and a browser lets a page make one only after the first click or key: until then most have 48000. */
const rateOf = () => { if (!globalThis.navigator?.userActivation?.hasBeenActive) return 48000; const c = new AudioContext(), { sampleRate } = c; c.close(); return sampleRate; };

export class Player {
  /** list: world => the promise of data/sounds.json, or of data/sounds-world.json. root: the folder of the recordings. */
  constructor(list, root = 'assets/sound/') { this.list = list; this.root = root; this.buffers = new Map(); this.used = new Map(); /* when each of them was asked for */ this.voices = new Set(); this.known = []; this.asked = new Map(); /* what each sound is that this page has asked for, the newest one last: for a report */ this.loudness = .8; this.muted = false; this.turn = 0; }
  /** The audio context. The first call must come from a click or a key. */
  get ctx() {
    if (this.context) return this.context;
    const c = (this.context = new (globalThis.AudioContext || globalThis.webkitAudioContext)({ latencyHint: globalThis.matchMedia?.('(pointer: coarse)').matches ? 'balanced' : 'interactive' })) /* a phone needs a larger store of sound, or it crackles; Firefox chooses by itself */, end = c.createDynamicsCompressor(), trim = c.createGain();
    end.threshold.value = -1; end.knee.value = 0; end.ratio.value = 20; end.attack.value = .001; end.release.value = .1; /* only a guard: the tape and share() stay below it */ trim.gain.value = 10 ** (-.57 / 20); /* a compressor makes all louder by .6 of what it takes from the loudest sound */
    this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : this.loudness; this.out.connect(end); end.connect(trim); trim.connect(c.destination); return c;
  }
  /** The way out of all that sounds now: { way, hands, to }. hands: only for the notes that the visitor plays, with their gain `to`, see share(). silence() closes it, and the next note opens a new one. */
  get open() { if (!this.bus) { const c = this.ctx, gate = new Gate(c, this.out), hands = c.createGain(); hands.connect(gate.in); this.bus = { gate, way: gate.in, hands, to: 1, seats: new Map() }; } return this.bus; }
  get way() { return this.open.way; }
  /** The way into hands() for a player of a piece who does not sit in the middle: see sides.js. A sound with two sides keeps them. */
  seat(pan) {
    const c = this.ctx, { hands, seats } = this.open; if (!pan) return hands; if (seats.has(pan)) return seats.get(pan); const to = c.createGain(), two = c.createChannelSplitter(2), both = c.createChannelMerger(2); to.channelCount = 2; to.channelCountMode = 'explicit'; to.connect(two); both.connect(hands); seats.set(pan, to);
    ears(pan).forEach((loud, i) => { const g = c.createGain(); g.gain.value = loud; two.connect(g, i); g.connect(both, 0, i); }); return to;
  }
  /** Seconds that the guard keeps the sound back: it looks ahead so far, in each browser. */
  get delay() { return .006; }
  /** Seconds from a key to its sound in the ear, as far as the device tells them: wireless headphones need some tenths. */
  get lag() { return (this.context?.outputLatency || 0) + this.delay; }
  /** Six strings that are struck together are higher than the sound card can show. The player knows each note before it sounds, so the notes of the hands make room for each other: one smooth step, and no limiter that cuts into their waves. */
  share(at) {
    const l = [...this.voices].map(v => v.high(at)).filter(h => h > .02), to = fits(l, this.loudness), o = this.open; if (Math.abs(to - o.to) < .01) return; o.hands.gain.setTargetAtTime(to, Math.max(this.context.currentTime + .02, at - .008) /* Firefox reads a change late, and one that is over already is a step */, to < o.to ? .004 : .3); o.to = to;
  }
  wake() { const c = this.ctx; if (c.state !== 'running') c.resume().catch(() => {}); /* Safari on a phone says 'interrupted' after a look at another page */ return c; }
  set volume(v) { this.loudness = v; if (this.context) this.out.gain.setTargetAtTime(this.muted ? 0 : v, this.context.currentTime + .02, .02); }
  mute(on) { this.muted = on; this.volume = this.loudness; }
  /** What the lists say about an instrument: { kind, ... } or null. The world has a list of its own, which comes when the first one does not know the instrument. */
  async about(id) {
    for (const world of [0, 1]) { const d = await (this.known[world] ??= this.list(!!world).catch(e => { this.known[world] = null; /* the next note asks for the list again */ throw e; })), s = d.items[id]; if (s) { this.remember(id, s.files ? 'recording' : 'calculated'); return { ...s, from: d.sources?.[s.source] }; } } return null;
  }
  /** Remembers a sound for a report. kind: 'recording' or 'calculated'. */
  remember(id, kind) { this.asked.delete(id); this.asked.set(id, kind); }
  /** A note stays silent, because its recording did not load or its recipe has a fault. failed(): the page says it. turn: when the note was asked for. After silence() nobody waits for it, and the visitor may be on another page. */
  fail(e, turn = this.turn) { console.warn(e.message); if (turn === this.turn) this.failed?.(); }
  /** Loads the recordings of an instrument. Safe to call again. */
  async ready(id) {
    const s = await this.about(id); await there(s?.recipe); if (!s?.files) return s; const key = s.files; this.used.set(key, performance.now()); if (this.buffers.has(key)) return this.buffers.get(key).then(() => s);
    const c = this.ctx, all = Promise.all(Object.entries(s.files).map(async ([n, f]) => { const r = await fetch(this.root + f); if (!r.ok) throw new Error(`${f}: ${r.status}`); return { note: +n, cents: s.cents?.[n] || 0, buffer: await c.decodeAudioData(await r.arrayBuffer()), loop: s.loops?.[n] }; })).then(list => (key.list = list.sort((a, b) => a.note - b.note)));
    this.buffers.set(key, all); all.catch(() => this.buffers.delete(key)); await all; this.used.set(key, performance.now()); this.tidy(); return s;
  }
  /** Lets the recordings go that nobody has used for the longest time, until the rest is small enough. */
  tidy() {
    const { used } = this, size = k => k.list.reduce((n, { buffer: b }) => n + 4 * b.length * b.numberOfChannels, 0), old = [...this.buffers.keys()].filter(k => k.list).sort((a, b) => used.get(a) - used.get(b)); let all = old.reduce((n, k) => n + size(k), 0);
    for (const k of old) { if (all <= MOST || performance.now() - used.get(k) < FRESH) return; all -= size(k); this.buffers.delete(k); delete k.list; }
  }
  /**
   * Starts a note and returns its voice: { stop(at), since }. since: the seconds of it that one has heard with the picture that is drawn now, below 0 before it begins. at: seconds from now, or when: a time on the clock of the sound card. dur: seconds, or null until stop(). force: 0 to 1. gain: how loud beside the other notes. pan: the seat, see sides.js. rise, fall: seconds in which the sound comes in and goes away, whatever instrument it is; without them the instrument begins and ends as it does.
   * A note waits for its recordings, and when it is stopped before they are here: see LATE.
   */
  play(id, note, { at = 0, when = null, dur = null, force = .8, bend = 0, gain = 1, pan = 0, rise = 0, fall = 0 } = {}) {
    const c = this.wake(), { near } = this; if (near?.rate && near.rate !== c.sampleRate) this.expect(near.id, near.notes); /* the guess was wrong */ const asked = performance.now(), t = when ?? c.currentTime + Math.max(0, at) + .004, ear = (this.ear ??= new Ear(c, this.delay)), voice = { id, note, ended: false, high: () => 0, get since() { return begins === null ? -1 : ear.seen() - begins; } }, turn = this.turn; let held = null /* seconds, when it is stopped before it begins */, begins = null, finish = null, due = Infinity, timer = 0;
    voice.stop = (later = 0) => { const end = c.currentTime + later; if (!finish) held ??= (performance.now() - asked) / 1000 + later; else if (end < due) finish(end); }; if (globalThis.document?.hidden) return voice; // a page that nobody sees is silent, also when it plays by itself
    const over = () => turn !== this.turn || (held != null && (held <= at || dur != null || when != null));
    this.ready(id).then(s => s && !over() && !(held != null && performance.now() - asked > LATE) && (ofWorld(s.recipe) ? this.early(s, { note, bend, force }, c.sampleRate) : s)).then(s => {
      if (!s /* an instrument without a sound stays silent: another sound in its place would be wrong */ || over()) return; const from = Math.max(t, c.currentTime + .002), hand = new Gate(c, this.seat(pan), { at: from, rise }), out = hand.in; homes.set(out, { from: hand.out, to: this.open.hands });
      const end = s.files?.list ? this.sample(s, note, from, force, bend, gain, voice, out) : this.recipe(s, note, from, force, bend, gain, voice, out);
      begins = from; let quiet = 0; const { high } = voice; voice.high = t => (t < from - .05 || t > due + quiet ? 0 : high(t)); this.voices.add(voice); this.share(from);
      finish = at => {
        if (at < from - .02) { hand.out.disconnect(); voice.high = () => 0; } // it has not begun yet, so nobody hears it. A little later it is a short touch
        due = Math.max(at, from + .03); if (fall) hand.close(due, 1.9 * fall); /* down by 35 dB when the instrument itself ends */ const left = fall + (end(due + fall) ?? .5); quiet = fall ? Math.min(left, 1.9 * fall) : left;
        (fall ? hand.last : hand.first)?.stop(Math.max(hand.over ?? 0, due + left) + 2); // a bell sounds on behind its closed gate, so the gate must not open before the bell is over
        clearTimeout(timer); timer = setTimeout(() => { voice.ended = true; this.voices.delete(voice); this.share(c.currentTime); }, (due - c.currentTime + quiet) * 1000 + 60);
      }; if (dur != null) finish(from + dur); else if (held != null) finish(from + held - Math.max(0, at));
    }).catch(e => this.fail(e, turn));
    return voice;
  }
  /** An instrument of the world is slow to calculate: see early.js. Gives s back when this note is ready. */
  async early(s, note, rate) { await (await import('./early.js')).early(s, note, rate); return s; }
  /** An instrument has opened. The notes of the world that the visitor can reach are calculated now, and then a key has its sound at once. notes: from the most likely one on, each a key or { note, bend }. */
  async expect(id, notes = []) {
    const near = (this.near = { id, notes }), go = () => this.near === near; await new Promise(r => setTimeout(r, 400)); /* the drawing comes first */ const s = id && go() ? await this.about(id).catch(() => null) : null; if (!s?.recipe || !ofWorld(s.recipe)) return;
    near.rate = this.context?.sampleRate ?? (this.card ??= rateOf()); await there(s.recipe); await (await import('./early.js')).reach(s, notes, near.rate, go);
  }
  /** A sound that is calculated. Returns the function that ends it. */
  recipe(s, note, at, force, bend, gain, voice, out) {
    const c = this.context; let to = out; if (gain !== 1) { to = c.createGain(); to.gain.value = gain; to.connect(out); homes.set(to, homes.get(out)); } voice.high = t => .5 * gain * force ** 1.4 * 2 ** -Math.max(0, t - at); return recipes[s.recipe](c, to, { note, hz: hz(note + bend), at, force, ...s.with });
  }
  /** A recording at the pitch that is nearest, moved to the note. Returns the function that ends it. */
  sample(s, note, at, force, bend, gain, voice, out) {
    const c = this.context, src = c.createBufferSource(), g = c.createGain(), { near, step, loud: own, amp, fade, hz } = heard(s, note, force, bend), loud = amp ? own : own * gain; if (!near.tops) near.tops = peaks(Object.assign(near, clean(near, near.loop && !s.rings ? .006 : .001)).buffer); /* the files begin nearly in silence: a longer rise cuts the stroke of a drum, a bar or a string */
    const { buffer, loop, tops } = near, most = loop ? Math.floor(loop[0] * 10) : Infinity; src.buffer = buffer; src.playbackRate.value = step; if (loop) { src.loop = true; [src.loopStart, src.loopEnd] = loop; } voice.high = t => (amp ? .4 * amp * gain : loud) * (tops[Math.min(most, Math.max(0, Math.floor((t - at) * step * 10)))] ?? 0);
    const tone = c.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = hz; g.gain.value = loud; const from = near.lead ??= loop && !s.rings ? 0 : Math.max(0, hit(buffer.getChannelData(0), buffer.sampleRate) - .004), gate = new Gate(c, amp ? wired(c, out, amp * gain) : out, { at, rise: from ? .002 : loop && !s.rings && step > 1.26 ? .006 : 0 }); // a key answers at once, and what begins in the middle of a recording needs a soft edge. So does a held note far above its recording, because its own rise gets as short as its waves
    if (from) src.onended = () => gate.first.stop(); src.connect(tone).connect(g).connect(gate.in); src.start(at, from); return when => (s.rings ? buffer.duration : gate.close(when, fade * 2.5, src) + (amp && .4) /* its echo */);
  }
  /** Mixes the notes of a piece ahead of time: see ahead.js. */
  async ahead(list, more) { return (await import('./ahead.js')).ahead(this, list, more); }
  /** The same for a piece that somebody conducts: nobody knows its tempo before. */
  async flowing(list, groups, more) { return (await import('./ahead.js')).flowing(this, list, groups, more); }
  /** Ends all that sounds, also a bell that would ring on, and forgets the notes whose recordings are still on their way. */
  silence() { this.turn++; for (const v of this.voices) { v.stop(); v.high = () => 0; } const old = this.bus?.gate; this.bus = null; if (!old) return; old.close(this.context.currentTime, .15); setTimeout(() => old.out.disconnect(), 1000); }
}
