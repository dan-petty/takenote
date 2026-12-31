// The moment that one hears now, on the clock of the sound card: for everything that moves with the music. No imports, so that node can test it.
/** The limiter at the end of the player looks ahead by 6 ms, in all browsers, so all sound comes so much later. */
export const LIMITER = .006;
/** A picture that the page draws now comes to the screen with the next frame. */
export const SCREEN = 1 / 60;
/**
 * Returns a function that gives the time in seconds. The clock of an audio context goes in steps, on some phones of 20 ms, and it is ahead of the ear by the way to the loudspeaker: wireless headphones need 100 to 300 ms.
 * getOutputTimestamp() names a moment of the page and what left the loudspeaker then. Where a browser knows only its steps, the clock is right at the beginning of each step and then stays behind, so the highest values count.
 * The clock of the page fills the time between, and it follows slowly: nothing trembles, and nothing drifts.
 * One reading that is far off counts for nothing. When all of them are, for a fifth of a second, the sound has really moved: other headphones, or a gap.
 * page: the clock of the page in seconds.
 */
export function ear(ctx, page = () => performance.now() / 1000) {
  let off = null, was = 0, odd = 0, since = 0;
  return () => {
    const now = page(), c = ctx.currentTime, late = ctx.outputLatency || ctx.baseLatency || 0, steps = c - late - now, s = ctx.getOutputTimestamp?.(), said = s?.performanceTime > 0 && s.contextTime > 0 ? s.contextTime - s.performanceTime / 1000 : steps;
    const good = said + now <= c + .02 && said > steps - .4 /* some browsers give a wrong moment in the first second */ && Math.abs(said - steps) > 1e-3 /* Firefox gives the steps again */, raw = good ? said : steps;
    if (off === null || ctx.state !== 'running') off = raw; if (Math.abs(raw - off) < .06) odd = 0; else if (!odd++) since = now;
    if (odd > 5 && now - since > .2) { off = raw; odd = 0; } else if (!odd) off += (raw - off) * (1 - Math.exp((was - now) / (good ? .5 : raw > off ? .1 : 3))); was = now; return off + now - LIMITER;
  };
}
