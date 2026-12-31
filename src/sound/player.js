// Plays notes. data/sounds.json says for each instrument where its sound comes from: a recording, with its source, or a recipe that calculates it.
// Nothing sounds before the visitor asks for it: browsers allow sound only after a click or a key, and a page that starts to play by itself is rude.
import { hz } from '../core/music.js';
import { recipes } from './recipes.js';

/** How a recorded instrument plays a note: the recording that is nearest, its speed, its loudness, the seconds until it is quiet, and the Hz above which it is dark: a soft note is also a darker one. */
export function heard(s, note, force, bend = 0) {
  const near = s.files.list.reduce((a, b) => (Math.abs(b.note - note) < Math.abs(a.note - note) ? b : a));
  return { near, step: s.unpitched ? 1 : 2 ** ((note + bend - near.note - near.cents / 100) / 12), loud: (s.gain ?? 1) * force ** 1.4, fade: s.release ?? .18, hz: Math.min(20000, 1800 + 18000 * force ** 1.5) };
}

export class Player {
  /** list: () => the promise of data/sounds.json. root: the folder of the recordings. */
  constructor(list, root = 'assets/sound/') { this.list = list; this.root = root; this.buffers = new Map(); this.voices = new Set(); this.loudness = .8; this.muted = false; this.turn = 0; }
  /** The audio context. The first call must come from a click or a key. */
  get ctx() {
    if (this.context) return this.context;
    const c = (this.context = new (globalThis.AudioContext || globalThis.webkitAudioContext)({ latencyHint: globalThis.matchMedia?.('(pointer: coarse)').matches ? 'balanced' : 'interactive' })) /* a phone needs a larger store of sound, or it crackles; Firefox chooses by itself */, end = c.createDynamicsCompressor();
    Object.assign(end.threshold, { value: -8 }); end.ratio.value = 12; end.attack.value = .002; end.release.value = .12;
    this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : this.loudness; this.out.connect(end); end.connect(c.destination); return c;
  }
  /** The way out of the notes that sound now. silence() closes it, and the next note opens a new one. */
  get way() { if (!this.open) { this.open = this.ctx.createGain(); this.open.connect(this.out); } return this.open; }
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
   * Starts a note and returns its voice: { stop(at) }. at: seconds from now. dur: seconds, or null until stop(). force: 0 to 1. rise, fall: seconds in which the sound comes in and goes away, whatever instrument it is; without them the instrument begins and ends as it does.
   * An instrument whose recordings are not here yet is silent, and the next note has them.
   */
  play(id, note, { at = 0, dur = null, force = .8, bend = 0, rise = 0, fall = 0 } = {}) {
    const c = this.wake(), t = c.currentTime + Math.max(0, at) + .004, voice = { id, note, ended: false }, turn = this.turn; let over = false, finish = null, due = Infinity, timer = 0;
    voice.stop = (later = 0) => { over = true; const at = c.currentTime + later; if (at < due) finish?.(at); }; if (globalThis.document?.hidden) return voice; // a page that nobody sees is silent, also when it plays by itself
    this.ready(id).then(s => {
      if (!s || over || turn !== this.turn) return; /* an instrument without a sound stays silent: another sound in its place would be wrong */ const from = Math.max(t, c.currentTime + .002), hand = rise || fall ? c.createGain() : null, out = hand ?? this.way; hand?.connect(this.way); if (rise) { hand.gain.setValueAtTime(0, from); hand.gain.setTargetAtTime(1, from, rise / 3); }
      const end = s.files?.list ? this.sample(s, note, from, force, bend, out) : recipes[s.recipe](c, out, { note, hz: hz(note + bend), at: from, force, ...s.with });
      this.voices.add(voice); finish = at => { due = Math.max(at, from + .03); if (fall) { hand.gain.cancelScheduledValues(due); hand.gain.setTargetAtTime(0, due, fall / 4); } const left = fall + (end(due + fall) ?? .5); clearTimeout(timer); timer = setTimeout(() => { voice.ended = true; this.voices.delete(voice); }, (due - c.currentTime + left) * 1000 + 60); }; if (dur != null) finish(from + dur);
    }).catch(e => console.warn(e.message));
    return voice;
  }
  /** A recording at the pitch that is nearest, moved to the note. Returns the function that ends it. */
  sample(s, note, at, force, bend, out = this.way) {
    const c = this.context, src = c.createBufferSource(), g = c.createGain(), { near, step, loud, fade, hz } = heard(s, note, force, bend);
    src.buffer = near.buffer; src.playbackRate.value = step; if (near.loop) { src.loop = true; [src.loopStart, src.loopEnd] = near.loop; }
    const tone = c.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = hz;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + .001); /* the files start in silence: a longer fade cuts the stroke of a drum, a bar or a string */ src.connect(tone).connect(g).connect(out); src.start(at);
    return when => { if (s.rings) return near.buffer.duration; g.gain.cancelScheduledValues(when); g.gain.setValueAtTime(loud, when); g.gain.setTargetAtTime(0, when, fade / 3); src.stop(when + fade * 2.5); return fade * 2.5; };
  }
  /** Mixes the notes of a piece ahead of time: see ahead.js. */
  async ahead(list) { return (await import('./ahead.js')).ahead(this, list); }
  /** Ends all that sounds, also a bell that would ring on, and forgets the notes whose recordings are still on their way. */
  silence() { this.turn++; for (const v of this.voices) v.stop(); const old = this.open, t = this.context?.currentTime; this.open = null; if (!old) return; old.gain.setValueAtTime(1, t); old.gain.linearRampToValueAtTime(0, t + .15); setTimeout(() => old.disconnect(), 400); }
}
