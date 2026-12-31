// Counts and clicks by the clock of the sound card, for the MetroGnome, for the studies of the guides and for the games. What one sees asks for the time that one hears now: see ear.js.
import { SETUP, after, beatAt, lastOf, pose } from '../core/beat.js';
import { clicks } from './click.js';
import { ear, SCREEN } from './ear.js';
/** The clicks go to the sound card so many seconds before their time, so a page that stands still for a moment does not stop the beat. A change waits until SOON: what is about to sound still sounds. */
const AHEAD = .45, SOON = .03, STEP = 50;

/**
 * A metronome. setup: see SETUP in core/beat.js, and click: one of CLICKS. ended(): it has stopped by itself, because the page went out of sight.
 * Returns { start(), stop(), change(more), going, setup, time(), now(), pose() }.
 * start() must come from a click or a key. change({ bpm: 90 }) counts at once, also in the middle of a beat, and the baton does not jump.
 * time(): the moment that one hears and sees now, on the clock of the audio context. now(): the beat of this moment, or null: see beatAt(), with t and end. pose(): the place of the baton, see pose() in core/beat.js.
 */
export function metronome(sound, setup, { ended } = {}) {
  let play = null, kind = null, beats = [], shown = [], sources = [], timer = 0, hear = null, turn = 0; setup = { ...SETUP, click: 'wood', ...setup };
  /** Put a beat at the end of the list. In silent bars the baton waits, so for the eye the beat before them lasts until the clicks come back. */
  const add = (b, t) => { Object.assign(b, { t, zero: t, end: t + b.usual, sent: 0 }); beats.push(b); show(b); }, show = b => { if (b.silent) return; if (shown.length) shown.at(-1).end = b.t; shown.push(b); };
  const plan = until => { for (let b = beats.at(-1); b.t < until || !(shown.at(-1)?.t >= until); b = beats.at(-1)) add(after(setup, b), b.zero + b.usual); };
  const fill = () => {
    const now = sound.ctx.currentTime; if (globalThis.document?.hidden) { stop(); return void ended?.(); } plan(now + AHEAD + 1);
    for (const b of beats) for (; b.sent < b.clicks.length; b.sent++) { const c = b.clicks[b.sent], t = b.zero + c.at * b.usual; if (t > now + AHEAD) return tidy(now); if (t > now - .01) { const src = play(c.role, t); if (src) sources.push({ src, t }); } }
    tidy(now);
  };
  const tidy = now => { sources = sources.filter(s => s.t > now - 1); const old = beats.findIndex(b => b.zero + b.usual > now - 3); if (old > 0) beats.splice(0, old); const k = shown.findIndex(b => b.end > now - 3); if (k > 0) shown.splice(0, k); };
  const quiet = from => { for (const { src, t } of sources) if (t > from) src.stop(0); sources = sources.filter(s => s.t <= from); };
  const load = async () => { const id = setup.click; if (kind !== id) { play = await clicks(sound, id); kind = id; } };
  const time = () => (hear ? hear() + SCREEN : 0);
  function stop() { turn++; clearInterval(timer); timer = 0; if (beats.length) quiet(sound.ctx.currentTime + SOON / 4); beats = []; shown = []; }
  return {
    get setup() { return setup; }, get going() { return timer !== 0; },
    /** Loads the clicks and begins with one beat for the baton to rise. Resolves when it counts. */
    async start() {
      stop(); const mine = turn, ctx = sound.wake(); hear ??= ear(ctx); await load(); if (mine !== turn) return; setup = { ...setup, from: 0 }; const first = beatAt(setup, -setup.lead, 0);
      add(first, ctx.currentTime + Math.min(1, Math.max(.4, first.usual))); timer = setInterval(fill, STEP); fill();
    },
    stop,
    async change(more) {
      const mine = turn, old = setup.click; setup = { ...setup, ...more }; if (!timer) return; if (setup.click !== old) { await load(); if (mine !== turn || !timer) return; }
      const now = sound.ctx.currentTime + SOON, i = Math.max(0, lastOf(beats, now)), b = beats[i]; if ('bpm' in more || 'by' in more || 'every' in more || 'goal' in more) setup.from = Math.max(0, b.bar);
      quiet(now); beats.length = i + 1; const next = beatAt(setup, b.bar, b.k), done = (now - b.zero) / b.usual; shown = shown.filter(q => q.t < b.t);
      // The rest of this beat goes in the new tempo. For the eye it keeps the way that it has gone.
      if (done > 0) { (b.marks ??= [[b.t, 0]]).push([now, done]); b.zero = now - done * next.usual; } Object.assign(b, { usual: next.usual, end: b.zero + next.usual, silent: next.silent, clicks: next.clicks, sent: next.clicks.filter(c => b.zero + c.at * next.usual <= now).length }); show(b); fill();
    },
    time, now: () => beats[lastOf(beats, time())] || null, pose: () => pose(shown, time()),
  };
}
