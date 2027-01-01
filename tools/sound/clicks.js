// Runs in the browser for tools/sound/clicks.mjs. It plays notes with the player of the page and looks for steps that the instrument does not make.
// A step is a corner in the line of samples: the third difference shows it. A real stroke has corners too, so each place is compared with the same note in a second recording that has perfect gates and no end.
import { Player } from '../../src/sound/player.js';
const RATE = 48000, root = new URL('../../', import.meta.url), sounds = { items: Object.assign({}, ...await Promise.all(['sounds', 'sounds-world'].map(async f => (await (await fetch(new URL(`data/${f}.json`, root))).json()).items))) }, buffers = new Map(), rest = (ms = 0) => new Promise(r => setTimeout(r, ms)), db = v => (v > 1e-7 ? +(20 * Math.log10(v)).toFixed(1) : -140);
export const list = () => sounds.items;

// ---- What the sources do ----
let mine = null, near = false; /* the note that starts sources now, and whether a loop begins shortly before its join */ const { start } = AudioScheduledSourceNode.prototype, begins = AudioBufferSourceNode.prototype.start, note = s => { if (mine && s.loop) mine.push(s); };
AudioScheduledSourceNode.prototype.start = function (...a) { note(this); return start.apply(this, a); }; AudioBufferSourceNode.prototype.start = function (at = 0, ...a) { this.from = at; note(this); if (near && this.loop && !a[0]) a = [this.ahead = Math.max(0, this.loopEnd - .15 * this.playbackRate.value)]; return begins.call(this, at, ...a); };
/** A gate whose first event is also its value, so that nothing slips through before it. */
const { createGain } = BaseAudioContext.prototype; let perfect = false;
BaseAudioContext.prototype.createGain = function () { const g = createGain.call(this); if (perfect) { const p = g.gain, set = p.setValueAtTime, to = p.setTargetAtTime; let first = true; p.setTargetAtTime = (...a) => { first = false; return to.apply(p, a); }; p.setValueAtTime = (v, t) => { if (first) p.value = v; first = false; return set.call(p, v, t); }; } return g; };

/** Each note gets its own player and its own channel: { id, note, force, at, dur, stop }. began: when its sounds began. */
const seat = (c, join, i) => { const p = new Player(async () => sounds, new URL('assets/sound/', root).href), out = createGain.call(c); out.connect(join, 0, i); p.began = []; for (const k of ['sample', 'recipe']) p[k] = (...a) => { p.began.push(a[2]); return Player.prototype[k].apply(p, a); }; return Object.assign(p, { context: c, out, buffers }); };
/** Loads the recordings that these notes take, and no others: that is quicker. */
async function ready(notes) {
  const c = new OfflineAudioContext(1, 1, RATE); await Promise.all(notes.map(async ({ id, note }) => {
    const s = sounds.items[id], key = s.files; if (!key) return; const n = Object.keys(key).map(Number).filter(n => n >= 0).sort((a, b) => a - b).reduce((a, b) => (Math.abs(b - note) < Math.abs(a - note) ? b : a)), list = (key.list ??= []); if (list.some(l => l.note === n)) return;
    const one = { note: n, cents: s.cents?.[n] || 0, loop: s.loops?.[n] }; list.push(one); one.buffer = await c.decodeAudioData(await (await fetch(new URL(`assets/sound/${key[n]}`, root))).arrayBuffer()); buffers.set(key, Promise.resolve(list));
  }));
}
/** Forgets the recordings of the last notes. */
export function forget() { refs.clear(); for (const s of Object.values(sounds.items)) if (s.files) { buffers.delete(s.files); delete s.files.list; } }
/** Calculates notes without a loudspeaker: one line of samples for each. ideal: with perfect gates. */
export async function take(notes, seconds, { ideal = false } = {}) {
  await ready(notes); const c = new OfflineAudioContext(notes.length, Math.round(seconds * RATE), RATE), join = c.createChannelMerger(notes.length), loops = []; join.connect(c.destination); perfect = ideal;
  for (const [i, n] of notes.entries()) { mine = []; const p = seat(c, join, i), v = p.play(n.id, n.note, { when: n.at, dur: n.dur ?? null, force: n.force }); await rest(); if (n.stop != null) v.stop(n.stop); loops.push(mine.map(s => ({ from: s.from, pass: (s.loopEnd - (s.ahead ?? 0)) / s.playbackRate.value, turn: (s.loopEnd - s.loopStart) / s.playbackRate.value }))); }
  mine = null; perfect = false; const b = await c.startRendering(); return notes.map((_, i) => Object.assign(b.getChannelData(i), { loops: loops[i] }));
}
const EAR = `registerProcessor('ear', class extends AudioWorkletProcessor { constructor(o) { super(); const { n, ch } = o.processorOptions; this.k = 0; this.x = Array.from({ length: ch }, () => new Float32Array(n)); this.from = currentFrame; } process([i]) { const n = this.x[0].length, k = currentFrame - this.from; if (k >= n) { this.port.postMessage({ x: this.x, from: this.from }); return false; } i.forEach((d, c) => this.x[c].set(k + 128 > n ? d.subarray(0, n - k) : d, k)); return true; } })`;
/** Plays the notes on the real sound thread, and hears what comes out of it. act(player, note, c): what the hand does with the note; it returns the times at which it lets go. A sine beside them shows where a busy machine lost some sound: there is a step in all notes, and `lost` has these places. */
export async function live(notes, seconds, act) {
  await ready(notes); const ch = notes.length + 1, c = new AudioContext({ sampleRate: RATE }); await c.resume(); await c.audioWorklet.addModule(URL.createObjectURL(new Blob([EAR], { type: 'text/javascript' })));
  const w = new AudioWorkletNode(c, 'ear', { channelCount: ch, channelCountMode: 'explicit', channelInterpretation: 'discrete', outputChannelCount: [1], processorOptions: { n: Math.round(seconds * RATE), ch } }), got = new Promise(r => { w.port.onmessage = e => r(e.data); }), join = c.createChannelMerger(ch); join.connect(w); w.connect(c.destination); const o = c.createOscillator(); o.connect(join, 0, ch - 1); o.start(); await rest(200);
  const seats = notes.map((_, i) => seat(c, join, i)), ends = await Promise.all(notes.map((n, i) => rest(i * 23).then(() => act(seats[i], n, c)))), { x, from } = await got; await c.close(); const d = corners(x[ch - 1]), lost = new Set(); for (let i = 4800; i < d.length; i++) if (d[i] > .01) for (let k = -3; k < 6; k++) lost.add(i + k); const ms = l => l.map(t => Math.round(t * RATE) - from); return notes.map((_, i) => ({ x: x[i], lost, starts: ms(seats[i].began), ends: ms(ends[i]) }));
}

// ---- The judge ----
const corners = x => { const d = new Float32Array(x.length); for (let i = 3; i < x.length; i++) d[i] = Math.abs(x[i] - 3 * x[i - 1] + 3 * x[i - 2] - x[i - 3]) / 2; return d; }, top = (x, a = 0, b = x.length) => { let t = 0; for (let i = Math.max(0, a); i < Math.min(b, x.length); i++) t = Math.max(t, x[i], -x[i]); return t; };
/** The highest corner within W samples or a little more of each place. */
function around(d, W) { const n = Math.ceil(d.length / W), m = Array.from({ length: n }, (_, k) => top(d, k * W, k * W + W)); return i => { const k = Math.floor(i / W); return Math.max(m[k - 1] ?? 0, m[k] ?? 0, m[k + 1] ?? 0); }; }
/** A busy machine: one source stays silent for whole blocks of 128 samples, and goes on after them. */
const hole = (x, i) => { const k = Math.round(i / 128) * 128, quiet = j => { for (let q = j; q < j + 128; q++) if (x[q]) return false; return true; }; if (Math.abs(i - k) > 4) return false; if (!quiet(k - 128) && !quiet(k)) return false; return x[k - 1] ? !!top(x, k, k + 2400) && x.subarray(k, k + 2400).findIndex(v => v) % 128 === 0 : true; };
/** The highest step of x from sample a to b that none of the references has near it, as a share of `peak`. refs: [{ x, shift }]. Returns [size, where]. */
function step(x, refs, a, b, peak, W = 64, lost = null) { const d = corners(x), near = refs.map(r => [around(corners(r.x), W), r.shift ?? 0]); let most = 0, at = a; for (let i = Math.max(3, a); i < Math.min(b, d.length); i++) { if (d[i] <= most || lost?.has(i) || (lost && hole(x, i))) continue; const v = d[i] - near.reduce((s, [f, shift]) => s + f(i - shift), 0); if (v > most) { most = v; at = i; } } return [most / peak, at]; }
const first = x => x.findIndex(v => Math.abs(v) > 1e-6);

/** Offline: { leak, begin, end, last, early, loop } in dB below the peak of the note for each one. leak: what slips through before the gate. begin: the highest corner of the first 5 ms, where no later one is as high: only for a sound with a loop, because a stroke begins so. end, early: the highest step after the end of a note with a length and of one that is stopped by hand while it starts. last: how loud it is where its source stops. */
export async function still(notes, { at = .1 + 1 / 3 / RATE, only = null } = {}) {
  const LONG = 1.8, ms = v => Math.round(v * RATE), all = notes.map(n => ({ ...n, at })), was = await take(all, only ? .4 : LONG), ideal = await take(all, .45, { ideal: true }), out = was.map((x, i) => { const p = Math.max(top(ideal[i]), top(x, ms(at + .1))) || 1, leak = ideal[i].reduce((m, v, k) => Math.max(m, Math.abs(v - x[k])), 0), f = first(ideal[i]), d = corners(ideal[i]); return { ...notes[i], peak: db(p), leak: db(leak / p), begin: x.loops.some(l => l.turn > .06) ? db(Math.max(0, top(d, f - 3, f + 240) - top(d, f + 2400, f + 14400)) / p) : null, pre: first(x) >= 0 && first(x) < ms(at) - 2 }; }); if (only) return out;
  for (const [name, more, when] of [['end', { dur: .4 }, .4], ['early', { stop: at + .004 }, .004], ['mid', { dur: 2, stop: at + .15 }, .15]]) {
    const x = await take(all.map(n => ({ ...n, ...more })), LONG); x.forEach((x, i) => { const p = top(was[i]) || 1, a = ms(at + when), [v, w] = step(x, [{ x: was[i] }], a, x.length - 64, p); let z = x.length - 1; while (z > 0 && Math.abs(x[z]) < 1e-7) z--; out[i][name] = db(v); out[i][`${name} at`] = +((w / RATE - at - when) * 1000).toFixed(1); if (z > a && z < x.length - 64) out[i][`${name} last`] = db(top(x, z - 48, z + 1) / p); });
  } return out;
}
/** The joins of all loops, each one shortly after its note begins: how much higher the corner at a join is than each corner in the 75 ms beside it. So long, because one wave of a low organ note lasts 30 ms, and its sharpest corner comes once in a wave. */
export async function loops(notes) {
  const seconds = .8; near = true; const x = await take(notes.map(n => ({ ...n, at: .1 })), seconds, { ideal: true }).finally(() => { near = false; }); return x.map((x, i) => { const d = corners(x), p = top(x) || 1; let most = 0, n = 0, where = 0; for (const l of x.loops) if (l.turn > .06) for (let t = l.from + l.pass; t < seconds - .03; t += l.turn) { const k = Math.round(t * RATE), v = top(d, k - 60, k + 60) - Math.max(top(d, k - 3600, k - 60), top(d, k + 60, k + 3600)); n++; if (v > most) { most = v; where = t; } } return { ...notes[i], joins: n, loop: db(most / p), at: +where.toFixed(3) }; });
}
const spin = ms => { const t = performance.now(); while (performance.now() - t < ms); }, BUSY = 40;
/** What a hand does. busy: the page has other work in the same task. */
const HANDS = {
  stop: busy => async (p, n, c) => { const v = p.play(n.id, n.note, { force: n.force }); await rest(180 + 200 * Math.random()); const z = c.currentTime; v.stop(); if (busy) spin(BUSY); return [z]; },
  silence: busy => async (p, n, c) => { p.play(n.id, n.note, { force: n.force }); await rest(180 + 200 * Math.random()); const z = c.currentTime; p.silence(); if (busy) spin(BUSY); return [z]; },
  again: busy => async (p, n, c) => { const t = []; let v = p.play(n.id, n.note, { force: n.force }); for (let k = 0; k < 2; k++) { await rest(200 + 60 * Math.random()); t.push(c.currentTime); v.stop(); v = p.play(n.id, n.note, { force: n.force }); if (busy) spin(BUSY); } await rest(200); t.push(c.currentTime); v.stop(); return t; },
};
const refs = new Map(); // the notes without gates, until forget()
/** On the sound thread: the highest step at a start and at an end. */
export async function hands(notes, way, busy = false) {
  const name = JSON.stringify(notes); if (!refs.has(name)) refs.set(name, await take(notes.map(n => ({ ...n, at: .1 })), 3.2, { ideal: true })); const ref = refs.get(name), got = await live(notes, 3, HANDS[way](busy)); return got.map(({ x, starts, ends, lost }, i) => {
    const p = top(ref[i]) || 1, r = first(ref[i]), begun = first(x), same = starts.map(t => ({ x: ref[i], shift: begun - r + t - starts[0] })), W = 720 /* the starts are known to 15 ms only */; if (begun < 0) return { ...notes[i], silent: true };
    const wave = k => [...x.subarray(k - 12, k + 12)].map(v => +(v / p).toFixed(4)), [a, at] = step(x, same, 0, begun + 480, p, W, lost), [z, zt] = step(x, same, ends[0] - 240, x.length, p, W, lost); return { ...notes[i], start: db(a), 'start at': +((at - begun) / 48).toFixed(1), 'start wave': wave(at), stop: db(z), 'stop wave': wave(zt), lost: lost.size && Math.round(lost.size / 9), 'stop at': +((zt - ends.filter(t => t <= zt + 240).at(-1)) / 48).toFixed(1) };
  });
}
/** The samples of one note, to look at. */
export async function show(n, o) { const [x] = await take([n], n.seconds ?? 1, o); return [...x]; }
