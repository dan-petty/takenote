// What the page plays through Web Audio beside notes and pieces: a tone that changes while it sounds, a piece of a recording, the clicks of a metronome, and a piece that somebody conducts. by-file.js has the same four for an <audio> element.
import { SEAM } from './flow.js';
import { Gate } from './gate.js';

const LEAD = .02; // seconds: a change that comes to the sound thread after its time makes a step in the sound
const AHEAD = .45, SOON = .03; // the clicks go to the sound card so many seconds before their time, so a page that stands still for a moment does not stop the beat. A change waits until SOON: what is about to sound still sounds
const EDGE = .003; // seconds: a part that came too late begins so much later, and it comes in softly
const OUT = .15; // seconds of the fade when somebody stops what sounds
const top = hz => Math.min(hz, 18000);

/** Starts the source s behind a gate at t. Too late by more than `most` seconds, it begins in its middle, and softly: then this returns the gate for that. */
function enter(c, s, gate, t, most = 0) {
  const now = c.currentTime + EDGE, soft = c.currentTime - t > most ? new Gate(c, gate.in, { at: now, rise: .005 }) : null; s.connect((soft ?? gate).in); if (soft) s.start(now, now - t); else s.start(t); return soft;
}
/** The four for this player. */
export const way = sound => (sound.tone ? sound : live(sound));
export const live = sound => ({
  /** A tone out of its partials, one oscillator for each. list: [{ hz, a }]. rise: seconds. Returns { change(list, { after, tau }), stop() }. after: seconds until the strengths change. tau: seconds until two thirds of the way are done; a partial can have its own. */
  tone(list, { rise = .07 } = {}) {
    const c = sound.wake(), t = c.currentTime + .01, gate = new Gate(c, sound.out, { at: t, rise }), all = list.map(p => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = top(p.hz); g.gain.value = Math.abs(p.a); o.connect(g).connect(gate.in); o.start(t); return { o, g }; }); let next = null, wait = null, lag = Infinity;
    /** The time of the sound thread. In Firefox the clock of the context stands still while the page works, so it can be old. */
    const clock = () => { const now = performance.now() / 1000; lag = Math.min(lag, now - c.currentTime); return now - lag; }; clock();
    const write = () => { const { list, after = 0, tau = .02 } = next, t = clock() + LEAD; wait = null; list.forEach((p, i) => { const { o, g } = all[i]; o.frequency.setTargetAtTime(top(p.hz), t, .012); g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(Math.abs(p.a), t + after, p.tau ?? tau); }); };
    return {
      change(list, how) { next = { list, ...how }; clock(); wait ??= setTimeout(write); /* in a task of its own: Firefox sends a change only when the task is over, and the page may still have to draw */ },
      stop() { clearTimeout(wait); gate.close(c.currentTime, .19, ...all.map(p => p.o)); all[0].o.onended = () => gate.out.disconnect(); },
    };
  },
  /** A piece of a recording. buffer: an AudioBuffer. gain: how loud. lasts: seconds, with a soft end. Returns { stop() }. */
  clip(buffer, { gain = 1, lasts = buffer.duration } = {}) {
    const c = sound.wake(), t = c.currentTime + .01, s = c.createBufferSource(), g = c.createGain(), gate = new Gate(c, sound.out, { at: t, rise: .002 }); s.buffer = buffer; g.gain.value = gain; s.connect(g).connect(gate.in); s.start(t); s.onended = () => gate.out.disconnect(); gate.close(t + lasts - .3, .3, s); return { stop: () => gate.close(c.currentTime, .22, s) };
  },
  /**
   * The clicks of a metronome. fill(until) puts all clicks up to this moment. Returns { clock, soon, go(), put(click, when), stop() }. clock: for Ear in clock.js. soon: from this moment on a change still counts. go(): asks for clicks now, and then it asks by itself.
   * put(): the stroke of a click, { data: [channels], at: the seconds from its start to its stroke }, comes at `when`, to the sample. It returns a function that takes the click back when it has not begun. gain: how loud. stop(): what sounds still fades.
   */
  ticker(fill) {
    const c = sound.wake(), rate = c.sampleRate, gate = new Gate(c, sound.way), playing = new Set(), made = new Map(), go = () => fill(c.currentTime + AHEAD), timer = setInterval(go, 50);
    return {
      clock: c, go, get soon() { return c.currentTime + SOON; }, stop() { clearInterval(timer); gate.close(c.currentTime, OUT, ...playing); setTimeout(() => gate.out.disconnect(), 1000); },
      put({ data, at }, when, gain = 1) {
        const s = c.createBufferSource(), from = Math.max(0, Math.round((when - at) * rate) / rate); /* on a whole sample: between two of them the browser would make another, darker wave */ let b = made.get(data), to = gate; if (!b) { made.set(data, (b = c.createBuffer(data.length, data[0].length, rate))); data.forEach((x, i) => b.copyToChannel(x, i)); } s.buffer = b;
        if (gain !== 1) { to = { in: c.createGain() }; to.in.gain.value = gain; to.in.connect(gate.in); } const soft = enter(c, s, to, from, Math.max(0, SOON - at) /* a click is so short that one only hears that it is late */); playing.add(s); s.onended = () => { playing.delete(s); soft?.first.stop(); }; return () => { if (c.currentTime < from) { playing.delete(s); s.stop(); } };
      },
    };
  },
  /**
   * The way of a piece that comes in parts, each a moment before it sounds: see flowing() in ahead.js. late(seconds) hears that a part came too late. Returns { clock, lead, seam, begin(lead), add(part, when), end(), stop() }.
   * clock: for Ear. lead: [at first, at most], the seconds between the order of a part and its sound. begin(): the moment of the first sample. end(): nothing comes after this, and what is there still sounds.
   */
  flow({ late }) {
    const c = sound.wake(), rate = c.sampleRate, gate = new Gate(c, sound.way), playing = new Set(), away = () => setTimeout(() => gate.out.disconnect(), 1000);
    return {
      clock: c, lead: [.25, .45], seam: true, begin: lead => Math.ceil((c.currentTime + lead) * rate) / rate, end: away,
      add(part, when) {
        const long = part[0].length / rate, t = when - SEAM / rate, gap = c.currentTime - t; if (gap > 0) late(gap); if (gap + EDGE >= long || globalThis.document?.hidden) return; const s = c.createBufferSource(), b = c.createBuffer(2, part[0].length, rate);
        part.forEach((x, i) => b.copyToChannel(x, i)); s.buffer = b; const soft = enter(c, s, gate, t); playing.add(s); s.onended = () => { playing.delete(s); s.disconnect(); soft?.first.stop(); };
      },
      stop() { for (const s of playing) s.onended = null; gate.close(c.currentTime, OUT, ...playing); playing.clear(); away(); },
    };
  },
});
