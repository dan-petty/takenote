// Strings that nobody plays: they answer when the music has a tone at their pitch, and ring on when it stops. The free strings of a harp, the wires below a sitar or a viola d'amore, the strings of a lute that no finger stops, and on a piano those without a damper or with their key down. See docs/SOUND.md.
// Each string is a delay as long as one of its swings. It hears the instruments that have no free strings. A recording of the others has the answer of their own strings in it already. And no string hears a string, so nothing can build up. No browser code, so that node can test it.
import { hz } from '../core/music.js';

/** The strings of an instrument answer at most so loud to a tone that stays exactly at their pitch: 12 dB below it, so it gets at most 2 dB louder. Our choice: real tones move a little, and then all strings together are 20 to 30 dB below the music. One hears them when the tone stops. */
const LOUD = 10 ** (-12 / 20), DAMP = .06 /* seconds: a damper or a finger stops a string */, MANY = 12 /* kinds of instruments: a larger group covers them */, MOST = 256 /* samples in one call, as in room.js */;
/** A partial of f kHz needs 1 / (a + b f) seconds to fade by 60 dB: the values of strings.js. */
const MADE = { gut: [.16, .62], nylon: [.13, .3], wire: [.13, .14], steel: [.13, .2] };
const row = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i), GUITAR = { open: [40, 45, 50, 55, 59, 64], made: 'nylon' }, PIANO = { notes: row(92, 108), keys: true, made: 'steel' };
/**
 * The free strings of an instrument. notes: strings at these notes. scale: [low, high]: strings for the seven notes that the piece uses most, as the player tunes them. open: a string is free until a finger stops it; a calculated instrument has them in data/sounds.json. keys: the strings of the keys that are down are free too.
 * The ranges are those of data/instruments, and the sources of the rest are in docs/SOUND.md.
 */
const FREE = {
  harp: { scale: [24, 103], made: 'gut' }, 'celtic-harp': { scale: [36, 93], made: 'gut' }, 'gothic-harp': { scale: [41, 84], made: 'gut' }, 'triple-harp': { notes: row(31, 86), made: 'gut' }, psaltery: { scale: [55, 81], made: 'wire' }, 'hammered-dulcimer': { scale: [50, 88], made: 'wire' }, sitar: { scale: [59, 72], made: 'wire' },
  'viola-d-amore': { notes: [45, 50, 57, 62, 66, 69, 74], made: 'wire' }, baryton: { notes: [45, 50, 52, 54, 55, 57, 59, 61, 62], made: 'wire' }, 'hardanger-fiddle': { notes: [64, 66, 68, 71], made: 'wire' }, nyckelharpa: { notes: row(55, 66), made: 'wire' },
  'classical-guitar': GUITAR, 'steel-string-guitar': { ...GUITAR, made: 'steel' }, ukulele: { open: [60, 64, 67, 69], made: 'nylon' }, banjo: { open: [50, 55, 59, 62, 67], made: 'steel' }, 'grand-piano': PIANO, 'upright-piano': PIANO, 'player-piano': PIANO, fortepiano: { ...PIANO, notes: [] }, 'square-piano': { ...PIANO, notes: [] },
};

/** The seven notes of the scale, 0 to 11, that sound longest in a list. What the instrument itself plays counts more. */
function scale(list, id) { const t = new Array(12).fill(0); for (const e of list) if (Number.isInteger(e.note)) t[e.note % 12] += Math.min(e.dur ?? .5, 2) * (e.id === id ? 5 : 1); return row(0, 11).filter(n => t[n]).sort((a, b) => t[b] - t[a]).slice(0, 7); }

/**
 * The strings that can answer in a piece, for the mixer, or null when no instrument has any, when all have some, or when the group is large: then nothing is calculated. list: the notes that one hears, as ahead() gets them. about: what data/sounds.json says about each id.
 * Returns [{ id, made, pan, far, strings: [{ note, free, turns }] }]. free: whether the string is free at the start of the piece. turns: the samples at which that changes.
 */
export function stringsOf(list, about, rate) {
  const out = [], ids = new Set(list.map(e => e.id)); if (ids.size > MANY) return null; for (const id of ids) {
    const s = about.get(id), f = FREE[id] ?? (s?.recipe === 'plucked' && s.with.open ? { open: [...new Set(s.with.open)], made: [s.with.made ?? 'gut'].flat().at(-1) } : null); if (!f) continue;
    const own = list.filter(e => e.id === id).sort((a, b) => a.at - b.at), fits = f.scale && scale(list, id), notes = f.notes ?? f.open ?? row(...f.scale).filter(n => fits.includes(n % 12)), times = new Map(notes.map(n => [n, []])), { pan = 0, far = .2 } = own[0].place ?? {};
    if (f.open || f.keys) for (const { note, at, dur } of own) { // a finger takes the string that is nearest below its note
      const n = f.keys ? note : Math.max(...notes.filter(o => o <= note)), from = Math.round(at * rate), to = Math.round((at + (dur ?? .5)) * rate); if (notes.includes(note)) continue; const l = times.get(n) ?? times.set(n, []).get(n); if (from <= l.at(-1)) l.push(Math.max(l.pop(), to)); else l.push(from, to);
    }
    out.push({ id, made: f.made, pan, far, strings: [...times].filter(([n]) => n > 0).map(([note, turns]) => ({ note, free: notes.includes(note), turns })) });
  } return out.length && out.length < ids.size ? out : null;
}

/** A string: the delay and the two small filters that give it its pitch and take from it what a real one loses, the high partials faster. */
function string({ note, free, turns }, [a, b], rate) {
  const f = hz(note), w = 2 * Math.PI * f / rate, high = Math.min(.4 * rate, Math.max(2 * f, Math.min(8 * f, 2000))) /* here and at its own pitch the string fades as it should */, keeps = x => 10 ** (-3 * (a + b * x / 1000) / f); /* of a partial, in one swing */ if (f > .35 * rate) return null;
  const A = (keeps(f) / keeps(high)) ** 2, q = (A - Math.cos(2 * Math.PI * high / rate)) / (A - 1), k = q - Math.sqrt(q * q - 1), low = (1 - k) / Math.hypot(1 - k * Math.cos(w), k * Math.sin(w)), rest = rate / f - Math.atan2(k * Math.sin(w), 1 - k * Math.cos(w)) / w, n = Math.floor(rest - .5), d = rest - n; // an allpass gives the part of a sample
  return { period: rate / f, x: new Float32Array(2 ** Math.ceil(Math.log2(n + 1))), n, k, g: keeps(f) / low * (1 - k), c: Math.sin((1 - d) * w / 2) / Math.sin((1 + d) * w / 2), loud: (1 - keeps(f)) * (Math.floor(note / 12) % 2 ? -1 : 1) /* each string pulls at another place of the wood: without this all octaves of a note would push together */, i: 0, u: 0, v: 0, free, turns, next: 0, open: free ? 1 : 0 };
}
/** How strong some strings answer together to a tone that stays. w: how far it turns in a sample. */
const strength = (strings, w) => { let x = 0, y = 0; for (const { period, k, g, loud } of strings) { const a = g / Math.hypot(1 - k * Math.cos(w), k * Math.sin(w)), p = w * period, m = loud * a / (1 - 2 * a * Math.cos(p) + a * a); x += m * (Math.cos(p) - a); y += m * Math.sin(p); } return Math.hypot(x, y); };

export class Answer {
  /** banks: from stringsOf(). */
  constructor(rate, banks) {
    this.at = 0; this.step = 1 / (DAMP * rate); this.ear = new Float32Array(MOST); this.sum = new Float32Array(MOST);
    this.banks = banks.map(({ made, pan, far, strings: list }) => { const strings = list.map(s => string(s, MADE[made], rate)).filter(Boolean), gain = LOUD / Math.max(1, ...row(24, 108).map(n => strength(strings, 2 * Math.PI * hz(n) / rate))), a = (pan + 1) * Math.PI / 4; return { l: gain * Math.SQRT2 * Math.cos(a), r: gain * Math.SQRT2 * Math.sin(a), w: gain * (.75 + .6 * far), strings }; });
  }
  copy() { return Object.assign(Object.create(Answer.prototype), this, { banks: this.banks.map(b => ({ ...b, strings: b.strings.map(s => ({ ...s, x: s.x.slice() })) })) }); }
  /** From sample x on other strings answer, because other players play: these are stopped there, and the new ones are free only then. */
  turn(x, rate, banks) {
    for (const b of this.banks) for (const s of b.strings) { const l = s.turns.filter(t => t < x), n = l.length - s.next; s.turns = (n % 2 ? !s.free : s.free) ? [...l, x] : l; }
    const all = new Answer(rate, banks).banks; for (const b of all) for (const s of b.strings) { const n = s.turns.filter(t => t <= x).length, free = n % 2 ? !s.free : s.free; Object.assign(s, { free: false, open: 0, turns: [...(free ? [x] : []), ...s.turns.slice(n)] }); } this.banks = [...this.banks.filter(b => b.strings.some(s => s.open || s.free || s.next < s.turns.length)), ...all];
  }
  /** Hears a block of the instruments without free strings, at most 256 samples. */
  hear(left, right) { for (let j = 0; j < left.length; j++) this.ear[j] = .5 * (left[j] + right[j]) + 1e-18; } // the tiny number: silence must not become slow
  /** Adds what the strings answer to that block to both sides and to what goes into the room. */
  play(left, right, wet) {
    const { ear, sum } = this, n = left.length;
    for (const { l, r, w, strings } of this.banks) { sum.fill(0); for (const s of strings) this.ring(s, ear, sum, n); for (let j = 0; j < n; j++) { const y = sum[j]; left[j] += l * y; right[j] += r * y; wet[j] += w * y; } } this.at += n;
  }
  /** One string for one block. A finger or a damper closes it slowly, so that nobody hears a click. */
  ring(s, ear, sum, n) {
    while (s.turns[s.next] <= this.at) { s.next++; s.free = !s.free; } const to = s.free ? Math.min(1, s.open + n * this.step) : Math.max(0, s.open - n * this.step), d = (to - s.open) / n; if (!to && !s.open) return;
    const { x, k, g, c, loud } = s, m = x.length - 1; let { i, u, v, open } = s, o = i - s.n + x.length; for (let j = 0; j < n; j++, open += d) { const y = g * x[(o + j) & m] + k * u; v = c * y + u - c * v; u = y; x[(i + j) & m] = ear[j] * open + v; sum[j] += v * open * loud; }
    s.i = (i + n) & m; s.open = to; if (to) { s.u = u; s.v = v; } else { x.fill(0); s.u = s.v = 0; }
  }
}
