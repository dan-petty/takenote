// The clicks of the MetroGnome. Each is a short sound that is made ready once, and it comes at an exact sample. So all clicks of a kind are the same wave, and nothing is left to do while the music goes on.
/** Which sounds there are. from: a recording of the page, [instrument, note, loudness]. tone: a soft sine, [Hz, loudness]. */
export const CLICKS = [
  { id: 'wood', name: 'Woodblock', from: { first: ['woodblock', 76, 1], beat: ['woodblock', 77, .8], between: ['woodblock', 77, .3] } },
  { id: 'soft', name: 'Soft click', tone: { first: [1568, 1], beat: [1047, .85], between: [1047, .35] } },
  { id: 'drum', name: 'Drums', from: { first: ['drum-kit', 36, 1], beat: ['drum-kit', 38, .75], between: ['drum-kit', 42, .4] } },
  { id: 'none', name: 'No sound' },
];
const clickOf = id => CLICKS.find(c => c.id === id) || CLICKS[0];
/** The highest point of the loudest click. Notes that the visitor plays with it still have room below full scale. */
export const PEAK = .36;
const LONG = .3, OUT = .06, IN = .002, bell = x => .5 - .5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
/** The sample at which a stroke is there for the ear: the first one with a quarter of the highest point. */
export function attack(channels) { let top = 0; for (const c of channels) for (const v of c) top = Math.max(top, Math.abs(v)); for (let i = 0; i < channels[0].length; i++) if (channels.some(c => Math.abs(c[i]) >= top / 4)) return { at: i, top }; return { at: 0, top: 0 }; }
/** A recording as a click: from just before its stroke, at most 0.3 s long, with a soft end. Returns { data: [channel], at: the seconds from its start to the stroke }. */
export function cut(channels, rate, level) {
  const { at, top } = attack(channels), from = Math.max(0, at - Math.round(.004 * rate)), n = Math.min(channels[0].length - from, Math.round(LONG * rate)), k = top ? PEAK * level / top : 0;
  return { data: channels.map(c => Float32Array.from({ length: n }, (_, i) => c[from + i] * k * bell(i / (IN * rate)) * bell((n - 1 - i) / (OUT * rate)))), at: (at - from) / rate };
}
/** A soft click: a sine that rises in 4 ms and dies away, without an edge. */
export function soft(hz, rate, level) { const n = Math.round(.12 * rate), up = .004; return { data: [Float32Array.from({ length: n }, (_, i) => { const t = i / rate; return PEAK * level * Math.sin(2 * Math.PI * hz * t) * bell(t / up) * Math.exp(-Math.max(0, t - up) / .018) * bell((n - 1 - i) / (.02 * rate)); })], at: up / 2 }; }

/** Makes the clicks of a kind ready: { first, beat, between }, each as cut() returns it, or null when there is nothing to hear. */
export async function clicks(sound, id) {
  const { from, tone } = clickOf(id), rate = sound.ctx.sampleRate, ready = {}; if (!from && !tone) return null; if (tone) sound.remember?.('soft-click', 'calculated'); // a recording says it by itself
  for (const role of ['first', 'beat', 'between']) ready[role] = tone ? soft(tone[role][0], rate, tone[role][1]) : await sound.ready(from[role][0]).then(s => { const { buffer: b } = s.files.list.find(f => f.note === from[role][1]); return cut(Array.from({ length: b.numberOfChannels }, (_, c) => b.getChannelData(c)), rate, from[role][2]); });
  return ready;
}
/** Clicks that belong to a piece, as notes for its tape: sorted() in ahead.js says what `peak` is. gain: for a piece that begins softly. */
export const struck = (role, gain = 1) => { const [id, note, full] = CLICKS[0].from[role], level = full * gain; return { e: { id, note }, dur: null, force: level ** (1 / 1.4), peak: PEAK * level }; };
