// A sound card and a page without a browser, for the tests of what the clock of the sound leads: src/sound/metronome.test.mjs and the tale of the MetroGnome.
export const RATE = 48000;
/** The seconds that the clock of this page waits behind the card. */
export const GUARD = .006;
/** A sound card and a page whose timers come late: the page stands still for up to `slow` seconds. late: the way from the card to the ear. */
export function studio(t, { late = 0, slow = 0, block = 1024 / RATE } = {}) {
  t.mock.timers.enable({ apis: ['setInterval'] }); let real = 0, seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, all = [], ctx = { sampleRate: RATE, state: 'running', outputLatency: late, get currentTime() { return 5 + Math.floor(real / block) * block; }, createBuffer: (_, n) => ({ n, copyToChannel() {} }), createGain: () => ({ gain: {}, connect() {}, disconnect() {} }), createBufferSource: () => { const s = { connect() {}, start(at, skip = 0) { Object.assign(s, { from: at, skip, asked: real + 5 }); if (!s.loop /* the fade of a gate */) all.push(s); }, stop() { s.off = real + 5; } }; return s; } };
  const before = globalThis.performance; Object.defineProperty(globalThis, 'performance', { configurable: true, value: { now: () => real * 1000 } }); t.after(() => Object.defineProperty(globalThis, 'performance', { configurable: true, value: before }));
  return { all, sound: { ctx, delay: GUARD, wake: () => ctx, way: {} }, ctx, clock: () => real + 5, heard: () => all.filter(s => s.off === undefined || s.off > s.from).map(s => s.from + .002 /* the stroke of a soft click */), async run(sec, each) { for (let end = real + sec; real < end - 1e-9;) { const d = Math.min(end - real, .01 + rnd() * slow); real += d; t.mock.timers.tick(Math.round(d * 1000)); await Promise.resolve(); each?.(); } } };
}
