// The gates of the sounds that play live: a note opens and closes without a step, also when the page is busy.
// A fade that is written into a gain has a time to begin. Firefox reads it only when the page has done its work, and then in blocks of 10 ms and more. By then the fade should have begun, so the gain jumps into its middle, and one hears a click.
// A sound has no such fault: however late it comes, it begins with its first sample. So here each fade is a sound too. Nobody hears it, because it goes into the gain.

const LATE = .3 /* seconds: how late a busy page may be. So much longer the sources behind a gate go on */, KEEP = 2 /* seconds: and so much longer than they the gate stays closed */, HOLD = 480 /* samples at the end of a fade that go round until the gate is no longer needed */;
/** Three ways from nothing to all. rise: without a corner. fall: as a sound dies away, 65 dB. back: the same upward. */
const SHAPES = { rise: u => .5 - .5 * Math.cos(Math.PI * u), fall: u => (Math.exp(-7.5 * u) - 1) / (1 - Math.exp(-7.5)), back: u => -SHAPES.fall(u) }, lines = new Map();
function slide(c, to, shape, seconds, at) {
  const n = Math.max(1, Math.round(seconds * c.sampleRate)), key = `${shape} ${n} ${c.sampleRate}`, s = c.createBufferSource(); let b = lines.get(key);
  if (!b) { b = c.createBuffer(1, n + HOLD, c.sampleRate); b.copyToChannel(Float32Array.from({ length: n + HOLD }, (_, i) => SHAPES[shape](Math.min(1, i / n))), 0); lines.set(key, b); }
  s.buffer = b; s.loop = true; s.loopStart = n / c.sampleRate; s.loopEnd = (n + HOLD) / c.sampleRate; s.connect(to); s.start(at); return s;
}

/** A gain that opens in so many seconds: { node, s }. s: the source that opens it, and holds it open until somebody stops it. */
export function opening(c, at, seconds) { const node = c.createGain(); node.gain.value = 0; return { node, s: slide(c, node.gain, 'rise', seconds, at) }; }

/** What the notes share, such as a room: for the way in of a note { from, to }. from: where the note comes out, with its own rise, fall and loudness. to: where all notes go. */
export const homes = new WeakMap();

export class Gate {
  /** The sound goes into `in` and comes out of `out`, and goes on to `to`. rise: the seconds from `at` on in which it opens. Without it the gate is open: a stroke must not get softer, and samples that begin in silence need no more. */
  constructor(c, to = null, { at = 0, rise = 0 } = {}) { this.c = c; this.in = this.out = c.createGain(); if (to) this.out.connect(to); this.first = null; if (rise) { const o = opening(c, at, rise); o.node.connect(this.out); this.in = o.node; this.first = o.s; } this.last = null; this.due = Infinity; }
  /** Closes at `when`, and is silent after `seconds`: it returns them. An earlier end takes the place of a later one. The sources behind the gate stop when it is surely closed. */
  close(when, seconds, ...sources) {
    if (when < this.due - .03) { this.last?.stop(); this.last?.disconnect(); this.due = when; this.seconds = seconds; this.over = when + seconds + LATE; this.last = slide(this.c, this.out.gain, 'fall', seconds, when); for (const s of [this.first, this.last]) s?.stop(this.over + KEEP); }
    for (const s of sources) s.stop(this.over); return seconds;
  }
  /** Opens again. What has begun to fall comes back in the way it fell. The sources need a new end. */
  open(at = this.c.currentTime) {
    if (this.due === Infinity) return; const { c, due, last } = this; if (Math.min(at, c.currentTime) < due - .03) { last.stop(); last.disconnect(); } else slide(c, this.out.gain, 'back', this.seconds, Math.max(at, due)).stop(this.over + KEEP);
    this.first?.stop(at + 3600); this.last = null; this.due = Infinity;
  }
}

/** Plays samples, once or round their loop, behind a gate: { s, gate }. loop: [from, to] in seconds. loud: how loud. rise: the seconds in which it opens, for samples that do not begin in silence. side: -1 is left, 1 is right. */
export function samples(c, out, { data, loop, rate = c.sampleRate }, at, loud, { speed = 1, rise = 0, side = 0 } = {}) {
  const b = c.createBuffer(1, data.length, rate), s = c.createBufferSource(), g = c.createGain(), gate = new Gate(c, null, { at, rise }); b.copyToChannel(data, 0); s.buffer = b; if (speed !== 1) s.playbackRate.value = speed; if (loop) { s.loop = true; [s.loopStart, s.loopEnd] = loop; }
  g.gain.value = loud; s.connect(g).connect(gate.in); if (side) { const p = c.createStereoPanner(); p.pan.value = side; gate.out.connect(p).connect(out); } else gate.out.connect(out); s.start(at); if (rise) s.onended = () => gate.first.stop(); return { s, gate };
}
/** Takes the steps out of a recording, in place, and returns it: { buffer, loop }. rise: seconds, because an encoder leaves some sound before the first sample. loop: [from, to] in seconds. Its ends lie between two samples when the sound card has another rate than the file, and a browser takes the nearest ones. So the loop gets whole samples, and its last 10 ms fade into those before its start. */
export function clean({ buffer, loop }, rise) {
  const rate = buffer.sampleRate, a = loop && Math.round(loop[0] * rate), b = loop && a + Math.round((loop[1] - loop[0]) * rate), n = Math.round(rise * rate), m = loop ? Math.min(Math.round(.01 * rate), a, b - a) : 0;
  for (let k = 0; k < buffer.numberOfChannels; k++) { const x = buffer.getChannelData(k); for (let i = 0; i < Math.min(n, x.length); i++) x[i] *= SHAPES.rise(i / n); for (let i = 1; i <= m; i++) x[b - m + i - 1] += i / m * (x[a - m + i - 1] - x[b - m + i - 1]); }
  return { buffer, loop: loop && [a / rate, b / rate] };
}
