// Counts and clicks by the clock of the sound card, for the MetroGnome, for the studies of the guides and for the games. What one sees asks for the time that one hears now: see clock.js.
import { SETUP, after, beatAt, lastOf, pose, tempoAt } from '../core/beat.js';
import { clicks } from './click.js';
import { Ear } from './clock.js';
import { way } from './live.js';

/**
 * A metronome. setup: see SETUP in core/beat.js, and click: one of CLICKS, or kit(sound): loads other sounds for the clicks of setup.score, as clicks() in click.js returns them, or null. A click without its sound is silent. ended(): it has stopped by itself, because the page went out of sight or the phone has ended the sound.
 * Returns { start(), stop(), change(more), going, open, setup, bpm, time(), now(), pose() }. open: the first bar of which nothing sounds yet, so a change still counts for all of it. bpm: the tempo that counts now. A new one is there at once, and one hears and sees it some tenths of a second later.
 * start() must come from a click or a key. change({ bpm: 90 }) counts from the next moment on that nobody has written yet, also in the middle of a beat, and the baton does not jump: see ticker() in live.js and in by-file.js.
 * time(): the moment that one hears with the picture that is drawn now, on the clock of the sound. now(): the beat of this moment, or null: see beatAt(), with t and end. pose(): the place of the baton, see pose() in core/beat.js.
 */
export function metronome(sound, setup, { ended } = {}) {
  let wood = null, kind = null, lead = 0 /* seconds: so long before its stroke a click begins at most */, beats = [], shown = [], back = [], to = null, ear = null, turn = 0; setup = { ...SETUP, click: 'wood', ...setup };
  /** Put a beat at the end of the list. In silent bars the baton waits, so for the eye the beat before them lasts until the clicks come back. n: its number for the eye, see swing() in core/beard.js. */
  const add = (b, t) => { Object.assign(b, { t, zero: t, end: t + b.usual, sent: 0 }); beats.push(b); show(b); }, show = b => { if (b.silent) return; const was = shown.at(-1); if (was) was.end = b.t; b.n ??= (was?.n ?? -1) + 1; shown.push(b); };
  const plan = until => { for (let b = beats.at(-1); b.t < until || !(shown.at(-1)?.t >= until); b = beats.at(-1)) add(after(setup, b), b.zero + b.usual); };
  const gone = () => { if (to) { stop(); ended?.(); } }, fill = until => {
    if (!beats.length) return; if (globalThis.document?.hidden) return gone(); const now = to.clock.currentTime; plan((until += lead) + 1);
    for (const b of beats) for (; b.sent < b.clicks.length; b.sent++) { const c = b.clicks[b.sent], t = b.zero + c.at * b.usual; if (t > until) return tidy(now); if (wood?.[c.role] && t > now - .01) back.push({ t, take: to.put(wood[c.role], t, c.gain) }); }
    tidy(now);
  };
  const tidy = now => { back = back.filter(s => s.t > now - 1); const old = beats.findIndex(b => b.zero + b.usual > now - 3); if (old > 0) beats.splice(0, old); const k = shown.findIndex(b => b.end > now - 3) - 1 /* the swing of the beard begins with the beat before */; if (k > 0) shown.splice(0, k); };
  const quiet = from => { for (const { t, take } of back) if (t > from) take(); back = back.filter(s => s.t <= from); };
  const load = async () => { const id = setup.kit ?? setup.click; if (kind !== id) { wood = await (setup.kit?.(sound) ?? clicks(sound, id)); kind = id; lead = Math.max(0, ...Object.values(wood ?? {}).map(w => w.at)); } }, begun = () => to.soon + lead;
  const time = () => (to ? ear.seen() : 0);
  function stop() { turn++; const was = to; if (!was) return; quiet(was.clock.currentTime + .01); to = null; beats = []; shown = []; was.stop(); }
  return {
    get setup() { return setup; }, get going() { return !!to; }, get open() { return (beats[lastOf(beats, to ? begun() : 0)]?.bar ?? 0) + 1; }, get bpm() { const b = beats[lastOf(beats, time())]; return b ? tempoAt(setup, b.bar) : setup.bpm; },
    /** Loads the clicks and begins with one beat for the baton to rise. Resolves when it counts. */
    async start() {
      stop(); const mine = turn; sound.wake(); await load(); if (mine !== turn) return; setup = { ...setup, from: 0 }; const first = beatAt(setup, -setup.lead, 0);
      to = way(sound).ticker(fill, gone); ear = new Ear(to.clock, sound.delay); add(first, to.soon + Math.min(1, Math.max(.4, first.usual))); to.go();
    },
    stop,
    async change(more) {
      const mine = turn, old = setup.click; setup = { ...setup, ...more }; if (!to) return; if (setup.click !== old) { await load(); if (mine !== turn || !to) return; }
      const now = begun(), i = Math.max(0, lastOf(beats, now)), b = beats[i]; if ('bpm' in more || 'by' in more || 'every' in more || 'goal' in more) setup.from = Math.max(0, b.bar);
      quiet(now); beats.length = i + 1; const next = beatAt(setup, b.bar, b.k), done = (now - b.zero) / b.usual; shown = shown.filter(q => q.t < b.t);
      // The rest of this beat goes in the new tempo. For the eye it keeps the way that it has gone.
      if (done > 0) { (b.marks ??= [[b.t, 0]]).push([now, done]); b.zero = now - done * next.usual; } Object.assign(b, { usual: next.usual, end: b.zero + next.usual, silent: next.silent, clicks: next.clicks, sent: next.clicks.filter(c => b.zero + c.at * next.usual <= now).length }); show(b); to.go();
    },
    time, now: () => beats[lastOf(beats, time())] || null, pose: () => pose(shown, time()),
  };
}
