// Opens the microphone, and hands over its samples with their times. This file only listens: it makes no sound, it keeps none, and it does not ask which microphone it is. The music of the page plays in an <audio> element or in an AudioContext of its own.
const QUIET = 180 /* seconds without a note, and the microphone closes */, DRIFT = 1e-5 /* seconds by which two clocks can part in the time of a block */, SLEPT = [.04, 400] /* when all messages of so many milliseconds come so many seconds late, the thread of the sound slept */;

/** What we ask for. Music is no speech, so the browser must not clean it. echo: true lets the browser take the sound of the page away, and a part of each tone goes with it. */
const wishes = echo => ({ echoCancellation: echo, noiseSuppression: false, autoGainControl: false, channelCount: { ideal: 1 } });
/** Asks the visitor for the microphone: only after he pressed a button for it. A few phones refuse a microphone without echo cancellation (NotReadableError): then we take it as they give it. */
export async function ask(echo = false) {
  const media = globalThis.navigator?.mediaDevices; if (!media?.getUserMedia) throw Object.assign(new Error('This browser gives no microphone to a page.'), { name: 'NotSupportedError' });
  try { return await media.getUserMedia({ audio: wishes(echo) }); } catch (e) { if (echo || !['NotReadableError', 'OverconstrainedError'].includes(e.name)) throw e; return media.getUserMedia({ audio: wishes(true) }); }
}
/** Words for the visitor when there is no microphone. */
export const words = e => `${{ NotAllowedError: 'The browser did not allow the microphone.', NotFoundError: 'The page found no microphone.', NotReadableError: 'Another program uses the microphone now.', NotSupportedError: 'This browser cannot listen.', NoEarError: 'The part of the page that listens did not start.' }[e.name] ?? 'The microphone did not start.'} That is fine: you can play along without it.`;

/**
 * Listens to a stream from ask().
 * on(block, second): 1024 samples, and the second of the first one, on a time line without holes.
 * off(why): the microphone is closed now. why: 'hidden' when nobody sees the page any more, 'lost' when the microphone went away, for a call or because somebody pulled the plug, and 'quiet' when there was no note for three minutes. The one who listens calls heard() with each note.
 * silent(): one second of nothing but zeros came. No real microphone is so quiet, but a few phones do this with some settings: then close it, and ask once more with the other `echo`.
 * Returns { rate, holes, at(ms), heard(), close() }, or null when it was closed before it was ready. at: the second on the time line that came in at a time of performance.now(). Each way out closes the microphone for good: the sign of the browser goes away too.
 */
export async function listen(stream, { on, off, silent }) {
  const quiet = 'setSinkId' in AudioContext.prototype ? { sinkId: { type: 'none' } } : {} /* it has no loudspeaker, where the browser can do that */, ctx = new AudioContext({ latencyHint: 'interactive', ...quiet }), rate = ctx.sampleRate; let open = true, node = null, source = null;
  const close = () => { if (!open) return; open = false; if (node) node.port.onmessage = null; source?.disconnect(); for (const t of stream.getTracks()) { t.onended = null; t.stop(); } ctx.close(); removeEventListener('pagehide', left); document.removeEventListener('visibilitychange', hidden); }, end = why => { if (!open) return; close(); off?.(why); }, hidden = () => { if (document.hidden) end('hidden'); }, left = () => end('hidden') /* the room must hear of it: with the Back button the same page can come back, and its sign would still say that the microphone is on */;
  for (const t of stream.getTracks()) t.onended = () => end('lost'); addEventListener('pagehide', left); document.addEventListener('visibilitychange', hidden); hidden();
  let next = null, zero = 0, holes = 0, offset = Infinity, behind = null, nothing = 0, last = 0 /* the second of the last note */; const second = n => (n - zero) / rate;
  const take = ({ data: { from, full, block } }) => {
    const now = performance.now() - Math.max(0, Date.now() - full) /* when the thread of the sound sent it, not when a busy page had time for it */; if (next === null) zero = next = from; const fill = to => { for (; next < to; next += 1024) { holes++; on(new Float32Array(Math.min(1024, to - next)), second(next)); } next = to; }; fill(from); next = from + block.length;
    const late = now / 1000 - second(next); offset = Math.min(offset + DRIFT, late); // a block comes late now and then, and never early: the earliest one is right
    if (late < offset + SLEPT[0]) behind = null; else { behind ??= { now, late }; behind.late = Math.min(behind.late, late); if (now - behind.now > SLEPT[1]) { const n = Math.round((behind.late - offset) * rate); next = from; fill(from + n); next = from + block.length; zero -= n; behind = null; } } // a busy computer lets that thread sleep: its numbers go on as if nothing was, but the sound of that time is gone
    if (nothing !== null) { nothing = block.some(v => v !== 0) ? null : nothing + block.length; if (nothing > rate) { nothing = null; silent?.(); } } if (open) on(block, second(from)); if (second(next) - last > QUIET) end('quiet');
  };
  try {
    await ctx.audioWorklet.addModule(new URL('./blocks.worklet.js', import.meta.url)); /* a file of the page: a page with strict rules for its scripts can refuse one that it made itself */ if (!open) return null;
    node = new AudioWorkletNode(ctx, 'blocks', { numberOfOutputs: 0 }); node.port.onmessage = take; source = ctx.createMediaStreamSource(stream); source.connect(node); await ctx.resume();
  } catch (e) { if (!open) return null; close(); throw e; }
  return open ? { rate, get holes() { return holes; }, at: ms => ms / 1000 - offset, heard() { last = second(next ?? zero); }, close } : null;
}
