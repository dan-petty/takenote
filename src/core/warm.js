// "Warm up first": five short exercises for one player, written by rule in the key of his first scale. They are in no file: the text comes from his entry, his first note and his level. No page, so that node can test it.
import { fades } from './aid.js';
import { midi } from './music.js';
const mod = (a, b) => ((a % b) + b) % b, KEY = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'], LETTER = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6], BEATS = 4 /* in a bar */;
/** How far the exercises of each level go up, in half steps: a fifth, an octave, an octave and a fifth, two octaves. */
const SPAN = [7, 12, 19, 24];
/** Beats a minute. Two bars last eight seconds in the slow one, and so much air a beginner has. */
export const TEMPO = { calm: 60, usual: 72 };

/** Where his scale begins: on `home`, or an octave away when it lies better there. easy: his easy notes as he reads them. Or null, when he has no room for so many half steps. */
function begins({ range, written }, home, span, easy) {
  const [a, b] = [range.low, range.high].map(midi), [from, to] = easy.slice(0, 2).map(n => midi(n) + (written.shift ?? 0)), far = t => Math.max(0, from - t) + Math.max(0, t + span - to);
  return [0, -12, 12, -24, 24].map(o => home + o).filter(t => t >= a && t + span <= b).sort((p, q) => far(p) - far(q) || Math.abs(p - home) - Math.abs(q - home))[0] ?? null;
}
// A note is { d: steps above the first note of the scale, or null for a rest, b: beats, and its signs }.
const N = (d, b = 1, signs = {}) => ({ d, b, ...signs }), REST = b => N(null, b), row = (l, b = 1, signs) => l.map(d => N(d, b, signs)), to = (a, b) => Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => a + Math.sign(b - a) * i), air = l => [...l.slice(0, -1), { ...l.at(-1), mark: 'breath' }];
/** One tone for so many beats: notes that are tied from bar to bar. */
const held = (d, b) => [...Array.from({ length: Math.ceil(b / BEATS) - 1 }, () => N(d, BEATS, { tie: true })), N(d, b % BEATS || BEATS)], pairs = l => l.map((n, i) => ({ ...n, [i % 2 ? 'close' : 'open']: true }));
/** The notes of each level, for the five exercises. Each one ends with a bar line. */
const LONG = [[[0, 1, 2], 4], [[0, 2, 4, 7], 6], [[0, 4, 7], 8], [[0, 4, 7, 11], 8]];
const SCALE = [() => [...row(to(0, 3)), N(4, 2), REST(2), ...row(to(4, 1)), N(0, 2), REST(2)], () => [...air(row(to(0, 7))), ...row(to(7, 0))], () => [...row(to(0, 10), .5), N(11, 2), REST(.5), ...row(to(11, 1), .5), N(0, 2), REST(.5)], () => [...row(to(0, 13), .5), N(14, 1, { mark: 'breath' }), ...row(to(14, 1), .5), N(0)]];
const CHORD = [() => [...row([0, 2]), N(4, 2), ...row([4, 2]), N(0, 2)], () => row([0, 2, 4, 7, 7, 4, 2, 0]), () => [...row([0, 2, 4, 7, 9, 11, 9, 7, 4, 2], .5), N(0, 2), REST(1)], () => [...row([0, 2, 4, 7, 9, 11, 14, 11, 9, 7, 4, 2], .5), N(0, 2)]];
const TOUCH = [l => [...l(row(to(0, 3))), N(4, 2), REST(2)], l => air(l(row(to(0, 7)))), ...Array(2).fill(l => air(l(row([...to(0, 7), ...to(7, 0)], .5))))];

/**
 * The warm-up of player x. home: the first note of his first scale, from homeOf() in band.js. level: 1 to 4. easy: his easy notes, from data/band/easy.json.
 * Returns { abc, places }. places: as in data/band/pieces.json, one for each exercise, and the last one has `swell`: nobody knows if a phone hears loud and soft as they are, so there the page shows the pitch only. A player with few notes gets the exercises of a level below.
 */
export function warm(x, { home, level, easy }) {
  let n = level - 1; while (n && begins(x, home, SPAN[n], easy) === null) n--; const first = begins(x, home, SPAN[n], easy) ?? home, pc = mod(first, 12), low = LETTER[pc] + 7 * (Math.floor(first / 12) - 5), plucked = fades(x) && !/piano/.test(x.id) /* there a tone dies away, and a slur is a technique of its own */;
  const abcOf = d => { const step = low + d, l = 'CDEFGAB'[mod(step, 7)], o = Math.floor(step / 7); return o > 0 ? l.toLowerCase() + '\''.repeat(o - 1) : l + ','.repeat(-o); }, text = ({ d, b, mark, short, open, close, tie }) => `${open ? '(' : ''}${mark ? `!${mark}!` : ''}${short ? '.' : ''}${d === null ? 'z' : abcOf(d)}${{ .5: '/', 1: '' }[b] ?? b}${tie ? '-' : ''}${close ? ')' : ''}`;
  const bars = l => { const out = ['']; let sum = 0; for (const q of l) { if (sum && sum % BEATS === 0) out.push(''); out[out.length - 1] += `${text(q)} `; sum += q.b; } return out; }, [tones, beats] = LONG[n];
  const swell = d => (plucked ? [N(d, 1, { mark: 'p' }), ...row([d, d, d]), N(d, 1, { mark: 'f' }), N(d), N(d), N(d, 1, { mark: 'p' })] : [N(d, 2, { mark: 'p', tie: true }), N(d, 2, { mark: 'f', tie: true }), N(d, 4, { mark: 'p' })]), all = [
    ['Long notes', plucked ? 'Let each note ring to its end. Is its beginning clean?' : 'Keep each note the same from its beginning to its end.', tones.flatMap(d => [...held(d, beats), REST(beats % BEATS || BEATS)])],
    ['A scale', 'Each note is as long and as loud as the one before it.', SCALE[n]()], ['A broken chord', 'Hear the next note in your head before you play it.', CHORD[n]()],
    ['Smooth and short', `The same notes come three times: ${plucked ? 'as long as they can be' : 'two on one breath, bow or movement'}, then each one alone, then short.`, [plucked ? l => l : pairs, l => l, l => l.map(q => ({ ...q, short: true }))].flatMap(TOUCH[n])],
    ['Soft, loud and soft', 'Begin softly, get louder, and come back. Here the page shows only how high your notes are.', (n > 1 ? [0, 4, 7] : [0, 4]).flatMap(d => [...swell(d), REST(4)])],
  ].map(([name, listen, l]) => ({ name, listen, bars: bars(l.at(-1).d === null ? l : [...l, REST(4)]) })); let bar = 1;
  const places = all.map(({ name, listen, bars }, i) => { const p = { bar, name, listen, ...(i === 4 && { swell: true }) }; bar += bars.length; return p; });
  return { abc: `X:1\nT:Warm-up\nM:4/4\nL:1/4\nQ:1/4=${TEMPO.usual}\nV:1 name="${x.name}" clef=${x.written.clefs[0]}\nK:${KEY[pc]}\n${all.map(e => e.bars.join('|')).join('|\n')}|]\n`, places };
}
