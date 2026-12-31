// When does one hear what the page plays? The sound card has its own clock, and what it gets leaves the loudspeaker later: some milliseconds with a cable, up to a third of a second with wireless headphones.
// No browser code but the clock of the page, so that node can test it.
const LONG = 250 /* ms: so long back it looks */, JUMP = .12 /* seconds: more is no jitter, the headphones changed */, APART = .04;

/** The clock of the ear. ctx: the AudioContext. delay: seconds that the parts of the page add on the way to the sound card. */
export class Ear {
  constructor(ctx, delay = 0) { Object.assign(this, { ctx, delay, seen: [] }); }
  /**
   * The time on the clock of the sound card that leaves the loudspeaker at `now`, a time of performance.now(). It can lie a little ahead: then it says what will be heard.
   * A look at currentTime is never too high, but up to one block of samples too low, because it moves in steps. So the highest of the last quarter of a second is right, and it moves as evenly as the clock of the page.
   */
  at(now = performance.now()) {
    const t = performance.now(), { ctx, seen } = this; if (!seen.length || t - seen.at(-1).t >= 4 || ctx.currentTime !== this.was) {
      this.was = ctx.currentTime; let o = ctx.currentTime - (ctx.outputLatency || 0) - t / 1000; const s = ctx.getOutputTimestamp?.(), exact = s?.performanceTime > 0 && s.contextTime > 0 ? s.contextTime - s.performanceTime / 1000 : NaN; if (Math.abs(exact - o) < APART) o = exact; // where a browser says it exactly
      if (seen.length && o < this.best - JUMP) seen.length = 0; while (seen.length && t - seen[0].t > LONG) seen.shift(); seen.push({ t, o }); this.best = Math.max(...seen.map(s => s.o));
    } return this.best + now / 1000 - this.delay;
  }
}
/** When the picture began that the page draws now, on the clock of performance.now(). All that asks in one picture gets the same time. */
export function picture() { const now = performance.now(), t = globalThis.document?.timeline?.currentTime; return t > now - 100 && t <= now ? t : now; }
/** The time between two pictures of the page in seconds: the middle of the last ones, so that a single slow one does not count. */
export class Pace {
  constructor() { this.last = null; this.all = []; this.of = 1 / 60; }
  /** now: when a picture begins, from requestAnimationFrame. */
  tick(now) { const d = (now - this.last) / 1000; if (this.last !== null && d > .002 && d < .25) { this.all.push(d); if (this.all.length > 9) this.all.shift(); this.of = [...this.all].sort((a, b) => a - b)[this.all.length >> 1]; } this.last = now; }
}
