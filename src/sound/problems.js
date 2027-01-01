// Hears common sound problems of a beginner: a squeak, a jump to another partial, a split or scratchy start, a pitch that sways or sinks, a slide into the note, a note that stops early, a microphone that gets too much.
// No page, no microphone and no clock: it gets frames and the expected notes, and gives { at, kind, sure }, so that node can test it. The numbers come from trials with real players, good ones and beginners: see docs/SOUND.md.
import { hz as hzOf } from '../core/music.js';
import { keyOf } from './tone.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), dB = v => 10 * Math.log10(v + 1e-14), up = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
const sorted = l => [...l].sort((a, b) => a - b), part = (l, p) => { const s = sorted(l); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; }, median = l => part(l, .5), mean = l => l.reduce((a, v) => a + v, 0) / l.length;

/** All kinds. A page hears no air in the tone and no weak or harsh tone surely enough: good and bad notes look too much alike there. */
export const KINDS = ['squeak', 'jump', 'split', 'scratch', 'slide', 'sway', 'sink', 'short', 'loud'];

/**
 * The families. squeak: how many half steps above the wanted note a squeak begins at least. jumps: the leaps, in half steps, that a tone makes with the same fingers. kinds: what is heard surely enough for this family. All get "loud".
 * An oboe gets no squeak: its first partial is weak, so a pitch library often hears a wrong note two octaves too high. A clarinet has only the odd partials, so its first jump is a twelfth. The partials of brass lie closer together the higher one plays, see leaps().
 */
export const FAMILIES = {
  clarinet: { squeak: 5.5, jumps: [19, -19], kinds: ['squeak', 'jump', 'split', 'slide', 'sway', 'sink', 'short'] },
  saxophone: { squeak: 5.5, jumps: [12, -12], kinds: ['squeak', 'jump', 'split', 'slide', 'sway', 'sink', 'short'] },
  oboe: { jumps: [12, -12], kinds: ['jump', 'split', 'slide', 'sway', 'sink', 'short'] },
  flute: { jumps: [12, 19, -12], kinds: ['jump', 'split', 'slide', 'sway', 'sink', 'short'] },
  recorder: { jumps: [12, 19, -12], kinds: ['jump', 'split', 'slide', 'sway', 'sink', 'short'] },
  whistle: { jumps: [12, -12], kinds: ['jump', 'slide', 'sway', 'short'] },
  brass: { brass: true, kinds: ['jump', 'split', 'slide', 'sway', 'sink', 'short'] },
  violin: { jumps: [12, 19, 24, 28, 31], kinds: ['jump', 'scratch', 'slide', 'sway', 'short'] },
  voice: { jumps: [], kinds: ['slide', 'sway', 'sink', 'short'] },
  mallets: { jumps: [], kinds: [] },
};
/** The jumps that brass can make with the same valves or the same place of the slide, in half steps. open: the MIDI number of its first partial with no valve down, see OPEN. The usual fingering is the one with the shortest tube; nobody uses the 7th partial, it is too low. */
export function leaps(midi, open) {
  for (let down = 0; down <= 6; down++) for (const p of [2, 3, 4, 5, 6, 8, 9, 10, 12]) if (Math.abs(open - down + 12 * Math.log2(p) - midi) < .4) return [p - 2, p - 1, p + 1, p + 2].filter(q => q >= 1).map(q => 12 * Math.log2(q / p)).filter(d => Math.abs(d) > 2.4); return [];
}
/** For listen(): the first partial of brass without valves or with the slide in. */
export const OPEN = { trumpet: 46, cornet: 46, flugelhorn: 46, mellophone: 41, 'tenor-horn': 39, 'french-horn': 29, trombone: 34, 'bass-trombone': 34, euphonium: 34, 'baritone-horn': 34, tuba: 22, sousaphone: 22 };
const LIKE = [['clarinet', /clarinet/], ['saxophone', /saxophone/], ['oboe', /^(oboe|cor-anglais|bassoon)$/], ['flute', /flute|piccolo/], ['recorder', /recorder|ocarina/], ['whistle', /whistle/], ['violin', /^viol(in|a)$/]];
/** { family, open } for listen(), for an instrument of the library. One without a family of its own gets no problem but "loud". */
export const familyOf = ({ id, section }) => (section === 'voice' ? { family: 'voice' } : OPEN[id] ? { family: 'brass', open: OPEN[id] } : { family: LIKE.find(([, r]) => r.test(id))?.[0] ?? 'mallets' });

const band = (P, bin, f, w) => { const a = Math.max(1, Math.ceil((f - w) / bin)), b = Math.min(P.length - 1, Math.floor((f + w) / bin)); let s = 0; for (let i = a; i <= b; i++) s += P[i]; return s; };
/**
 * What a pitch library does not give, from the power spectrum of a window with 80 ms or more: P[i] is the power at i * bin Hz. hz: the heard note, want: the wanted one.
 * The power needs the scale of the loudness db: |X|² * 2 / (size of the transform * sum of the squares of the window).
 * tone: the partials of the heard note, up to 6 kHz. left: the partials of the wanted note that are no partials of the heard one: if they are strong, the wanted note still sounds, and the library was wrong by an octave, or somebody else plays. extra: the partials of the heard note that are none of the wanted one: without them a lower note is only an error of the library. under: what lies between the partials of the heard note at halves and thirds: if it is strong, a lower note sounds, and the library was wrong. All in dB.
 */
export function measure(P, bin, hz, want) {
  let tone = 0, left = 0, extra = 0, half = 0, third = 0; const w = 2.5 * bin, end = Math.min(6000, (P.length - 3) * bin), other = r => Math.abs(r - Math.round(r)) > .12; if (!(hz > 40)) return { tone: -140, left: -140, extra: -140, under: -140 };
  for (let k = 1; k * hz < end; k++) { const e = band(P, bin, k * hz, Math.max(w, .012 * k * hz)); tone += e; if (want && k < 12 && other(k * hz / want)) extra += e; if (k < 7) { half += band(P, bin, (k - .5) * hz, w); third += band(P, bin, (k - 1 / 3) * hz, w) + band(P, bin, (k - 2 / 3) * hz, w); } }
  if (want) for (let k = 1; k * want < 5000 && k < 12; k++) if (other(k * want / hz)) left += band(P, bin, k * want, w); return { tone: dB(tone), left: dB(left), extra: dB(extra), under: dB(hz > 200 ? Math.max(half, third) : 0) };
}

/**
 * A listener. family: a name of FAMILIES. open: for brass, see OPEN. notes: [{ at, until, midi }], what sounds and when, in seconds, moved by how early or late the visitor plays.
 * hear(frame): the next window, { t, hz, clear, db, full, band, look }, each 10 to 20 ms. t: the seconds of its middle. hz and clear: from the pitch library, clear is 1 for a tone without noise. db: the loudness, 0 is full scale. full: how many samples stand at the end of the scale. band: the loudness of the band in the microphone, in dB, if one sounds from the loudspeaker. look(): gives [P, bin] for measure(); it is called only when the tone is none of the notes, so most frames need no second spectrum. Returns the problems that became clear, [{ at, kind, sure, note, by }]: note is the place in notes, sure is .5 to 1, by is in half steps, for "sway" and "sink" in cents, for "scratch" in seconds, for "short" the part that sounded, for "loud" in dB.
 * end(): what is still open when the piece is over.
 */
export function listen({ family = 'clarinet', open = 46, notes = [], tune = {} } = {}) {
  const F = FAMILIES[family], can = k => F.kinds.includes(k), T = { ...NUMBERS, ...tune }; let out = [], loud = -60, floor = null, bed = -140, run = null, lost = null, cur = null, past = null, clip = [], rough = [], heard = 0, stop = null, said = new Set();
  const tell = (kind, at, sure, note, by) => { const key = kind + note; if (sure < .5 || said.has(key)) return; said.add(key); out.push({ at, kind, sure: +Math.min(1, sure).toFixed(2), note, by: +by.toFixed(2) }); };
  const noteAt = t => { let i = notes.findIndex(n => t < n.until); return i < 0 ? notes.length - 1 : i; };
  const around = t => notes.filter(n => n.at < t + T.REACH && n.until > t - T.REACH);
  const jumps = midi => F.brass ? leaps(midi, open) : F.jumps;

  function hear(f) {
    const t = f.t, m = f.hz > 0 ? keyOf(f.hz) : null; floor = floor === null ? Math.min(f.db, -50) : f.db < floor ? floor + .3 * (f.db - floor) : Math.min(floor + .01, -30);
    bed = Math.max(f.band ?? -140, bed - .6); const over = f.db - bed; // how far it stands above the band, which fades away in the room
    if (f.full >= 2) { clip.push(t); clip = clip.filter(v => v > t - 2); if (clip.length >= 8) { tell('loud', clip[0], .95, noteAt(t), f.db); clip = []; } }
    const on = m !== null && m > T.LOW && f.clear > T.CLEAR && f.db > Math.max(floor + T.OVER, loud - T.UNDER, -62, bed + T.BAND[0]); if (on) loud = Math.max(loud - .02, f.db);
    if (can('scratch')) { if (!on && over > T.BAND[2] && f.db > floor + T.OVER && (m === null || m <= T.LOW || f.clear <= T.CLEAR)) rough.push({ t, db: f.db }); rough = rough.filter(r => r.t > t - .7); if (heard > 2) { const l = rough.filter(r => r.db > loud - T.ROUGH); if (l.length > 3 && l.length * (l.at(-1).t - l[0].t) / (l.length - 1) >= T.SCRATCH[1] && l.length / ((l.at(-1).t - l[0].t) / step1(l) + 1) > .5) tell('scratch', l[0].t, .75, noteAt(l[0].t), 0); } }
    if (on) { const near = around(t), fit = near.filter(n => Math.abs(m - n.midi) < T.FIT), i = noteAt(t); if (fit.length) { close(); step(t, m, f, fit); } else if (near.length) off(t, m, f, i); else close(); } else { if (run && t - run.last > T.HOLE) close(); if (cur && t - cur.last > .15) { const n = cur.n, all = n.until - n.at; if (can('short') && past.t <= cur.last && all >= T.SHORT[0] && cur.last - n.at < T.SHORT[1] * all && cur.last - cur.from > .1 && median(cur.all.map(o => o.over)) > T.BAND[2]) stop = { at: cur.last, n, k: cur.k, all, db: median(cur.all.map(o => o.f.db)) }; finish(); } }
    if (on || f.db > stop?.db - T.SOFT[1]) stop = null; /* it still sounds */ else if (stop && t > stop.n.at + T.SHORT[2] * stop.all) { tell('short', stop.at, .8, stop.k, (stop.at - stop.n.at) / stop.all); stop = null; }
    if (on) past = { t, m }; const o = out; out = []; return o;
  }
  /** A tone that is none of the notes around this moment. */
  function off(t, m, f, i) {
    const d0 = m - notes[i].midi; if (run && (t - run.last > T.HOLE || Math.abs(m - run.ms.at(-1)) > 2.5)) close();
    if (!run) run = { from: t, last: t, ts: [], ms: [], left: [], extra: [], under: [], db: [], over: [], before: past && t - past.t < .25 ? past.m : null, i };
    const n = notes[i], { tone, left, extra, under = -140 } = f.look ? measure(...f.look(), f.hz, hzOf(n.midi)) : f; run.last = t; run.ts.push(t); run.ms.push(m); run.left.push(left - tone); run.under.push(under < bed + 3 ? -99 : under - tone); /* or it is the band */ run.extra.push(extra - tone); run.over.push(Math.min(f.db, d0 < 0 ? extra : 0) - bed); run.db.push(f.db); const d = median(run.ms) - n.midi, long = t - run.from, clean = real(run, d) && median(run.db) > loud - T.SOFT[1] && !around(t).some(o => o !== n && [12, 19, 24].some(j => Math.abs(m - o.midi - j) < 1));
    const jump = jumps(n.midi).some(j => Math.abs(d - j) < T.JUMP_FIT), still = part(run.ms, .9) - part(run.ms, .1) < T.STILL;
    const high = median(run.ms); if (can('squeak') && !run.told && d > F.squeak && (high > T.SQUEAK_LOW[1] || (high > T.SQUEAK_LOW[0] && d > 12.8)) && !notes.some(o => Math.abs(o.midi - high) < T.FIT) && long >= T.SQUEAK - 1e-4 && clean && !(jump && still && long < T.JUMP)) { if (!(jump && still)) { run.told = true; tell('squeak', run.from, .6 + .4 * up(-median(run.left), -T.LEFT[0], 12 - T.LEFT[0]), i, d); } }
    if (can('jump') && !run.told && jump && still && long >= T.JUMP && clean) { run.told = true; tell('jump', run.from, .6 + .4 * (d > 0 ? up(-median(run.left), -T.LEFT[1], 12 - T.LEFT[1]) : up(median(run.extra), T.EXTRA, 0)), i, d); }
  }
  /** Is it another tone, and no error of the pitch library? Such an error is a whole number of octaves or twelfths away, and then the partials of the wanted note are still there. */
  const real = (r, d) => median(r.over) > T.BAND[1] && (d > 0 ? median(r.left.slice(-6)) < ([12, 19, 24, 28, 31].some(j => Math.abs(d - j) < 1) ? T.LEFT[1] : T.LEFT[0]) && median(r.under.slice(-6)) < T.HALVES : median(r.extra.slice(-6)) > T.EXTRA && ![-24, -31, -36, -38, -43].some(j => Math.abs(d - j) < 1));
  /** The end of such a tone. It may have been the start of the wanted note, see step(). */
  function close() { if (run) lost = run; run = null; }
  /** The wanted note sounds. */
  function step(t, m, f, fit) {
    const n = fit.reduce((a, b) => { const x = Math.abs(m - a.midi) - Math.abs(m - b.midi); return x > .01 || (x > -.01 && Math.abs(t - b.at) < Math.abs(t - a.at)) ? b : a; }), k = notes.indexOf(n);
    if (cur && cur.n !== n) finish(); if (!cur) { const from = lost && t - lost.last < T.HOLE + .03 ? lost : null; cur = { n, k, from: t, last: t, all: [], start: from, before: from ? from.before : past && t - past.t < .25 ? past.m : null }; lost = null; }
    cur.last = t; cur.all.push({ t, d: m - n.midi, f, over: f.db - bed }); if (!cur.judged && t - cur.from > T.SETTLED) { cur.judged = true; start(cur); }
  }
  const step1 = l => { let d = 1; for (let i = 1; i < l.length; i++) d = Math.min(d, l[i].t - l[i - 1].t); return d; };
  /** How a note began, when it has lasted a moment: with another partial, or with a slide. */
  function start(c) {
    heard++; if (can('scratch')) { const level = median(c.all.map(o => o.f.db)), l = rough.filter(r => r.t > c.from - .4 && r.db > level - T.ROUGH), long = l.length > 1 ? l.length * step1(l) : 0; if (long >= T.SCRATCH[0]) tell('scratch', l[0].t, .5 + .5 * up(long, T.SCRATCH[0], 2 * T.SCRATCH[0]), c.k, long); }
    const r = c.start, known = m => (c.before !== null && Math.abs(c.before - m) < 1) || notes.some(o => o !== c.n && o.until > c.from - .6 && o.at < c.from && Math.abs(o.midi - m) < 1);
    const mixed = m => notes.some(o => { const r = 2 ** ((o.midi - m) / 12), q = Math.round(r); return o !== c.n && Math.abs(o.midi - c.n.midi) > 1 && o.until > c.from - .3 && o.at < c.from && q > 1 && Math.abs(r - q) < .035 * q; }); // the end of the note before and the start of this one together: a pitch library hears a tone far below both
    if (r && !r.told && can('split')) { const long = c.from - r.from, m = median(r.ms), d = m - c.n.midi; if (long >= (d > 0 ? T.SPLIT[0] : F.brass ? T.SPLIT[3] : T.SPLIT[2]) && long <= T.SPLIT[1] && Math.abs(r.ms.at(-1) - c.n.midi) > T.SPLIT[4] && (d > 1.6 || d < (F.brass ? -1.6 : -3)) && !known(m) && !(d < 0 && mixed(m)) && real(r, d) && median(r.db) > median(c.all.map(o => o.f.db)) - T.SOFT[0]) { r.told = true; return tell('split', r.from, .5 + .5 * up(long, T.SPLIT[0], .06), c.k, d); } }
    if (!can('slide') || c.n.midi < T.SLIDE[3]) return; const l = [...(r && !r.told ? r.ms.map((m, i) => ({ t: r.ts[i], d: m - c.n.midi })) : []), ...c.all]; if (l.length < 6) return; const own = median(c.all.slice(-4).map(o => o.d)), d0 = median(l.slice(0, 2).map(o => o.d)) - own; if (d0 > -T.SLIDE[0] || d0 < -T.SLIDE[1] || known(c.n.midi + own + d0)) return;
    const end = l.findIndex(o => o.d - own > -.2), long = l[end].t - l[0].t, way = l.slice(0, end + 1), rises = way.slice(1).filter((o, i) => o.d > way[i].d - .05).length / Math.max(1, way.length - 1), step = Math.max(...way.slice(1).map((o, i) => o.d - way[i].d)); if (long >= T.SLIDE[2] && rises > .8 && step < Math.max(.5, .6 * -d0)) tell('slide', l[0].t, .5 + .5 * up(long, T.SLIDE[2], 2 * T.SLIDE[2]) * up(-d0, T.SLIDE[0], 2 * T.SLIDE[0]), c.k, d0);
  }
  /** A note is over: its pitch as a whole. */
  function finish() {
    const c = cur; cur = null; if (!c || c.last - c.from < .5) return; const top = part(c.all.map(o => o.f.db), .9), l = c.all.filter(o => o.t > c.from + .15 && o.t < c.last - .08 && o.f.db > top - 9 && o.over > T.BAND[1]), n = l.length; if (n < 12) return; const sec = l[n - 1].t - l[0].t; if (sec < .3) return;
    const mt = mean(l.map(o => o.t)), md = mean(l.map(o => o.d)); let xy = 0, xx = 0; for (const o of l) { xy += (o.t - mt) * (o.d - md); xx += (o.t - mt) ** 2; } const slope = xy / xx, rest = l.map(o => o.d - md - slope * (o.t - mt)), slow = l.map((o, i) => { let a = 0, k = 0; for (let j = 0; j < n; j++) if (Math.abs(l[j].t - o.t) <= T.CALM / 2) { a += rest[j]; k++; } return a / k; }) /* a mean over one wave of a vibrato: a vibrato that begins late must not count */, wide = 100 * Math.min(part(rest, .9) - part(rest, .1), T.MORE * (part(slow, .9) - part(slow, .1))); let turns = 0; for (let i = 1; i < n; i++) if (rest[i] * rest[i - 1] < 0) turns++; const rate = turns / 2 / sec;
    const late = median(l.filter(o => o.t > l[n - 1].t - .25).map(o => o.d)), early = median(l.filter(o => o.t < l[0].t + sec / 2).map(o => o.d)), by = 100 * (late - early);
    if (can('sink') && sec > T.SINK[1] && by < -T.SINK[0]) tell('sink', l[n - 1].t - .25, .5 + .5 * up(-by, T.SINK[0], 2 * T.SINK[0]), c.k, by); else if (can('sway') && sec > .6 && wide > T.SWAY && !(rate > 3.8 && rate < 8.5)) tell('sway', c.from, .5 + .5 * up(wide, T.SWAY, 2 * T.SWAY), c.k, wide);
  }
  return { hear, end() { if (cur) finish(); const o = out; out = []; return o; } };
}
export const NUMBERS = { LOW: 27, CLEAR: .75, OVER: 12, UNDER: 25, REACH: .25, FIT: .8, HOLE: .045, LEFT: [-18, -32], EXTRA: -7, HALVES: -28, SOFT: [18, 12], JUMP_FIT: .6, STILL: .5, SQUEAK_LOW: [74, 80], SQUEAK: .05, JUMP: .15, SETTLED: .12, SPLIT: [.02, .3, .11, .035, 1.5], SLIDE: [1.7, 5, .1, 45], SWAY: 25, CALM: .2, MORE: 1.2, ROUGH: 8, SCRATCH: [.075, .15], SINK: [35, .8], SHORT: [.9, .55, .75], BAND: [6, 9, 14] };
