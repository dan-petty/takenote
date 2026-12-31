// Plays notes. data/sounds.json says for each instrument where its sound comes from: a recording, with its source, or a recipe that calculates it.
// Nothing sounds before the visitor asks for it: browsers allow sound only after a click or a key, and a page that starts to play by itself is rude.
import { hz } from '../core/music.js';
import { hit } from './level.js';
import { recipes } from './recipes.js';

/** The highest peak of a recording from each tenth of a second to its end. */
function peaks(buffer) { const x = buffer.getChannelData(0), n = Math.round(buffer.sampleRate / 10), l = new Array(Math.ceil(x.length / n)).fill(0); let top = 0; for (let k = l.length - 1; k >= 0; k--) { for (let i = k * n; i < Math.min(x.length, k * n + n); i += 3) top = Math.max(top, x[i], -x[i]); l[k] = top; } return l; }

/** How a recorded instrument plays a note: the recording that is nearest, its speed, its loudness, the seconds until it is quiet, and the Hz above which it is dark: a soft note is also a darker one. */
export function heard(s, note, force, bend = 0) {
  const near = s.files.list.reduce((a, b) => (Math.abs(b.note - note) < Math.abs(a.note - note) ? b : a));
  return { near, step: s.unpitched ? 1 : 2 ** ((note + bend - near.note - near.cents / 100) / 12), loud: (s.gain ?? 1) * force ** 1.4, fade: s.release ?? .18, hz: Math.min(20000, 1800 + 18000 * force ** 1.5) };
}

/** Bytes of recordings that the page keeps, and the milliseconds in which it lets none of them go. The largest piece needs 89 MB, and all instruments together have 480. */
const MOST = 96e6, FRESH = 30000;

export class Player {
  /** list: () => the promise of data/sounds.json. root: the folder of the recordings. */
  constructor(list, root = 'assets/sound/') { this.list = list; this.root = root; this.buffers = new Map(); this.voices = new Set(); this.loudness = .8; this.muted = false; this.turn = 0; }
  /** The audio context. The first call must come from a click or a key. */
  get ctx() {
    if (this.context) return this.context;
    const c = (this.context = new (globalThis.AudioContext || globalThis.webkitAudioContext)({ latencyHint: globalThis.matchMedia?.('(pointer: coarse)').matches ? 'balanced' : 'interactive' })) /* a phone needs a larger store of sound, or it crackles; Firefox chooses by itself */, end = c.createDynamicsCompressor(), trim = c.createGain();
    end.threshold.value = -1; end.knee.value = 0; end.ratio.value = 20; end.attack.value = .001; end.release.value = .1; /* only a guard: the tape and share() stay below it */ trim.gain.value = 10 ** (-.57 / 20); /* a compressor makes all louder by .6 of what it takes from the loudest sound */
    this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : this.loudness; this.out.connect(end); end.connect(trim); trim.connect(c.destination); return c;
  }
  /** The way out of all that sounds now: { way, hands, to }. hands: only for the notes that the visitor plays, with their gain `to`, see share(). silence() closes it, and the next note opens a new one. */
  get open() { if (!this.bus) { const c = this.ctx, way = c.createGain(), hands = c.createGain(); hands.connect(way); way.connect(this.out); this.bus = { way, hands, to: 1 }; } return this.bus; }
  get way() { return this.open.way; }
  /** Seconds that the guard keeps the sound back: it looks ahead so far, in each browser. */
  get delay() { return .006; }
  /** Six strings that are struck together are higher than the sound card can show. The player knows each note before it sounds, so the notes of the hands make room for each other: one smooth step, and no limiter that cuts into their waves. */
  share(at) {
    const l = [...this.voices].map(v => v.high(at)).filter(h => h > .02), to = Math.min(1, .88 / Math.max(.5, this.loudness) / (Math.min(1.3, .9 + .15 * l.length) * Math.hypot(...l))) /* measured: the peak of a chord is 1.2 to 1.4 times this sum */, o = this.open; if (Math.abs(to - o.to) < .01) return; o.hands.gain.setTargetAtTime(to, Math.max(this.context.currentTime, at - .008), to < o.to ? .004 : .3); o.to = to;
  }
  wake() { const c = this.ctx; if (c.state !== 'running') c.resume().catch(() => {}); /* Safari on a phone says 'interrupted' after a look at another page */ return c; }
  set volume(v) { this.loudness = v; if (this.context) this.out.gain.setTargetAtTime(this.muted ? 0 : v, this.context.currentTime, .02); }
  mute(on) { this.muted = on; this.volume = this.loudness; }
  /** What the list says about an instrument: { kind, ... } or null. */
  async about(id) { const d = await (this.known ??= this.list().catch(e => { this.known = null; /* the next note asks for the list again */ throw e; })); return d.items[id] ? { ...d.items[id], from: d.sources?.[d.items[id].source] } : null; }
  /** Loads the recordings of an instrument. Safe to call again. */
  async ready(id) {
    const s = await this.about(id); if (!s?.files) return s; const key = s.files; if (this.buffers.has(key)) return this.buffers.get(key).then(() => s);
    const c = this.ctx, all = Promise.all(Object.entries(s.files).map(async ([n, f]) => { const r = await fetch(this.root + f); if (!r.ok) throw new Error(`${f}: ${r.status}`); return { note: +n, cents: s.cents?.[n] || 0, buffer: await c.decodeAudioData(await r.arrayBuffer()), loop: s.loops?.[n] }; })).then(list => (key.list = list.sort((a, b) => a.note - b.note)));
    this.buffers.set(key, all); all.catch(() => this.buffers.delete(key)); await all; return s;
  }
  /**
   * Starts a note and returns its voice: { stop(at) }. at: seconds from now, or when: a time on the clock of the sound card. dur: seconds, or null until stop(). force: 0 to 1. gain: how loud beside the other notes. rise, fall: seconds in which the sound comes in and goes away, whatever instrument it is; without them the instrument begins and ends as it does.
   * An instrument whose recordings are not here yet is silent, and the next note has them.
   */
  play(id, note, { at = 0, when = null, dur = null, force = .8, bend = 0, gain = 1, rise = 0, fall = 0 } = {}) {
    const c = this.wake(), t = when ?? c.currentTime + Math.max(0, at) + .004, voice = { id, note, ended: false, high: () => 0 }, turn = this.turn; let over = false, finish = null, due = Infinity, timer = 0;
    voice.stop = (later = 0) => { over = true; const at = c.currentTime + later; if (at < due) finish?.(at); }; if (globalThis.document?.hidden) return voice; // a page that nobody sees is silent, also when it plays by itself
    this.ready(id).then(s => {
      if (!s || over || turn !== this.turn) return; /* an instrument without a sound stays silent: another sound in its place would be wrong */ const from = Math.max(t, c.currentTime + .002), hand = rise || fall ? c.createGain() : null, out = hand ?? this.open.hands; hand?.connect(this.open.hands); if (rise) { hand.gain.value = 0; hand.gain.setValueAtTime(0, from); hand.gain.setTargetAtTime(1, from, rise / 3); }
      const end = s.files?.list ? this.sample(s, note, from, force, bend, gain, voice, out) : this.recipe(s, note, from, force, bend, gain, voice, out);
      this.voices.add(voice); this.share(from); finish = at => { due = Math.max(at, from + .03); if (fall) { hand.gain.cancelScheduledValues(due); hand.gain.setTargetAtTime(0, due, fall / 4); } const left = fall + (end(due + fall) ?? .5); clearTimeout(timer); timer = setTimeout(() => { voice.ended = true; this.voices.delete(voice); this.share(c.currentTime); }, (due - c.currentTime + left) * 1000 + 60); }; if (dur != null) finish(from + dur);
    }).catch(e => console.warn(e.message));
    return voice;
  }
  /** A sound that is calculated. Returns the function that ends it. */
  recipe(s, note, at, force, bend, gain, voice, out) {
    const c = this.context; let to = out; if (gain !== 1) { to = c.createGain(); to.gain.value = gain; to.connect(out); } voice.high = t => (t < at - .5 ? 0 : .5 * gain * force ** 1.4 * 2 ** -Math.max(0, t - at)); return recipes[s.recipe](c, to, { note, hz: hz(note + bend), at, force, ...s.with });
  }
  /** A recording at the pitch that is nearest, moved to the note. Returns the function that ends it. */
  sample(s, note, at, force, bend, gain, voice, out) {
    const c = this.context, src = c.createBufferSource(), g = c.createGain(), { near, step, loud: own, fade, hz } = heard(s, note, force, bend), loud = own * gain, tops = (near.tops ??= peaks(near.buffer)), most = near.loop ? Math.floor(near.loop[0] * 10) : Infinity;
    src.buffer = near.buffer; src.playbackRate.value = step; if (near.loop) { src.loop = true; [src.loopStart, src.loopEnd] = near.loop; } voice.high = t => loud * (tops[Math.min(most, Math.max(0, Math.floor((t - at) * step * 10)))] ?? 0);
    const tone = c.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = hz;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + (near.loop && !s.rings ? .006 : .001)); /* the files start in silence: a longer fade cuts the stroke of a drum, a bar or a string */ src.connect(tone).connect(g).connect(out); src.start(at, near.lead ??= near.loop && !s.rings ? 0 : Math.max(0, hit(near.buffer.getChannelData(0), near.buffer.sampleRate) - .004)); // a key answers at once
    return when => { if (s.rings) return near.buffer.duration; g.gain.cancelScheduledValues(when); g.gain.setValueAtTime(loud, when); g.gain.setTargetAtTime(0, when, fade / 3); src.stop(when + fade * 2.5); return fade * 2.5; };
  }
  /** Mixes the notes of a piece ahead of time: see ahead.js. */
  async ahead(list, more) { return (await import('./ahead.js')).ahead(this, list, more); }
  /** Ends all that sounds, also a bell that would ring on, and forgets the notes whose recordings are still on their way. */
  silence() { this.turn++; for (const v of this.voices) { v.stop(); v.high = () => 0; } const old = this.bus?.way, t = this.context?.currentTime; this.bus = null; if (!old) return; old.gain.setValueAtTime(1, t); old.gain.linearRampToValueAtTime(0, t + .15); setTimeout(() => old.disconnect(), 400); }
}
