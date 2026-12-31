// What the page Sound plays through Web Audio: a tone that changes while it sounds, and a piece of a recording. by-file.js has the same two for an <audio> element.
import { Gate } from './gate.js';

const LEAD = .02; // seconds: a change that comes to the sound thread after its time makes a step in the sound
const top = hz => Math.min(hz, 18000);

/** sound: the player. */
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
});
