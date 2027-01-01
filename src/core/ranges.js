// The logic of the great keyboard: where each key lies, which instruments reach a note, and what the size of an instrument has to do with its lowest one. No three.js, so that node can test it.
import { C_AIR, hz, isBlack, midi, pretty } from './music.js';
import { listed } from './pace.js';
import { keys } from './tuning.js';
/** The keys of the great keyboard, C0 to C9, and those of a piano. */
export const LOW = 12, HIGH = 120, PIANO = [21, 108];
/** What a young person can hear, in Hz. */
export const HEAR = [20, 20000];

// The unit of length is the width of a white key. On a real keyboard five keys of equal width stand behind C D E, and seven behind F G A B. That is why a black key does not stand in the middle between two white ones.
const WHITE = [0, , 1, , 2, 3, , 4, , 5, , 6], BLACK = { 1: 3 * 1.5 / 5, 3: 3 * 3.5 / 5, 6: 3 + 4 * 1.5 / 7, 8: 3 + 4 * 3.5 / 7, 10: 3 + 4 * 5.5 / 7 };
export const WIDE = .58; // a black key: 13.7 mm beside 23.5 mm
/** Where a key lies: { x: its middle, left, right, black }. The left edge of C0 is 0. */
export function place(n) {
  const octave = Math.floor(n / 12) - 1, k = ((n % 12) + 12) % 12, black = isBlack(n), x = octave * 7 + (black ? BLACK[k] : WHITE[k] + .5), half = black ? WIDE / 2 : .5;
  return { x, left: x - half, right: x + half, black };
}
/** The width of the whole keyboard. */
export const SPAN = place(HIGH).right;
/** Equal steps for equal intervals, also between two keys: for curves and for things that stand at a pitch. It is never more than a quarter of a key away from the key itself. */
export const even = n => (n - 12) * 7 / 12 + .33;
/** The note under a point of the keyboard, or null. deep: 0 at the front edge of the keys, 1 at their far end. */
export function keyAt(x, deep) {
  if (x < 0 || x > SPAN || deep < 0 || deep > 1) return null; const guess = 12 + Math.round((x - .33) * 12 / 7), list = [-2, -1, 0, 1, 2].map(d => guess + d).filter(n => n >= LOW && n <= HIGH);
  if (deep > 1 - BLACK_LONG) { const b = list.find(n => { const p = place(n); return p.black && x >= p.left && x <= p.right; }); if (b != null) return b; }
  return list.find(n => { const p = place(n); return !p.black && x >= p.left && x <= p.right; }) ?? null;
}
/** How much of the length of a white key the black ones take: 95 of 150 mm. */
export const BLACK_LONG = .633;

// The families, from the keyboard to the back. The small ones stand in front, so that they hide nothing.
export const FAMILIES = [['voice', 'Voices'], ['electronic', 'Electric'], ['brass', 'Brass'], ['percussion', 'Percussion'], ['keyboards', 'Keyboards'], ['winds', 'Woodwinds'], ['strings', 'Strings']];
const ALSO = { voices: 'voice', woodwinds: 'winds', electric: 'electronic' };
/** Tubes without holes, valves or a slide, and the jew's harp: they have only the tones of one series, with gaps between the low ones. The note of the first tone of the series, from the text of the range in the data. The hand in the bell of a natural horn fills its gaps. */
const SERIES = { bugle: 46, 'natural-trumpet': 38, alphorn: 29, 'jews-harp': 39 };
/** The notes that such an instrument has, or null for one that has all notes of its range. */
export function series(id, low, high) { const base = SERIES[id]; return base == null ? null : new Set(Array.from({ length: 32 }, (_, i) => base + Math.round(12 * Math.log2(i + 1))).filter(n => n >= low && n <= high)); }
/** The instruments with a range, sorted by family. In each family the lowest one comes last: it stands at the back, because it is the largest one: [{ x, id, name, section, low, high }]. */
export function pitched(all) {
  const order = new Map(FAMILIES.map(([s], i) => [s, i])), out = [];
  for (const x of all) { const low = midi(x.range?.low), high = midi(x.range?.high); if (!Number.isNaN(low) && !Number.isNaN(high) && high >= low) out.push({ x, id: x.id, name: x.name, section: x.section, low, high, only: series(x.id, low, high) || (x.tones ? new Set(keys(x).keys()) : null) }); }
  return out.sort((a, b) => order.get(a.section) - order.get(b.section) || b.low - a.low || b.high - a.high || (a.name < b.name ? -1 : 1));
}
/** Large families in two halves, so that each row has room for its name: the group of the data file, its family and its name. */
export const HALVES = [['bowed', 'strings', 'Bowed'], ['plucked', 'strings', 'Plucked'], ['flutes-and-oboes', 'winds', 'Flutes and oboes'], ['clarinets-and-saxophones', 'winds', 'Clarinets and saxophones']];
/** A large symphony orchestra of today, with the instruments that composers often add. The data marks each instrument that was ever part of one, and that is more than a drawing can name. */
export const ORCHESTRA = ['violin', 'viola', 'cello', 'double-bass', 'harp', 'piccolo', 'flute', 'oboe', 'cor-anglais', 'clarinet', 'bass-clarinet', 'bassoon', 'contrabassoon', 'french-horn', 'trumpet', 'trombone', 'bass-trombone', 'tuba', 'timpani', 'glockenspiel', 'xylophone', 'vibraphone', 'tubular-bells', 'celesta', 'grand-piano'];
/** The family of a choice. */
export const kinOf = filter => HALVES.find(h => h[0] === filter)?.[1] || filter;
/** The choice in which an instrument has a row with its name. */
export const homeOf = r => (HALVES.some(h => h[0] === r.x.group) ? r.x.group : r.section);
/** Does an instrument belong to a choice? 'all', 'orchestra', a family or a half of it. */
export const chosen = (r, filter) => filter === 'all' || (filter === 'orchestra' ? ORCHESTRA.includes(r.x.id) : r.section === filter || r.x.group === filter);
export const reaches = (r, n) => n >= r.low && n <= r.high && (!r.only || r.only.has(n));

const word = n => { const k = Math.max(0, Math.round(n)); return k.toLocaleString('en-US'); };
/** The instruments of a choice in words. */
export const NOUN = { all: 'instruments', orchestra: 'instruments of the orchestra', voice: 'voices', strings: 'string instruments', winds: 'woodwinds', brass: 'brass instruments', percussion: 'percussion instruments', keyboards: 'keyboard instruments', electronic: 'electric instruments', bowed: 'bowed instruments', plucked: 'plucked instruments', 'flutes-and-oboes': 'flutes and oboes', 'clarinets-and-saxophones': 'clarinets and saxophones' };
/** One sentence about a note. can: how many reach it, of: out of how many, what: a word of NOUN. */
export function reach(can, of, what = NOUN.all) {
  if (!can) return `None of the ${word(of)} ${what} can play this note.`;
  return can === of ? `All ${word(of)} ${what} can play this note.` : `${word(can)} of ${word(of)} ${what} can play this note.`;
}

// A note that somebody does not have.
/** Where it lies for him, or null when he has it. has(n): true or false. Returns { side: 1 too high, -1 too low, 0 in a gap, to: the nearest note that he has, far: so many keys away, below, above: the next ones on both sides, or null }. */
export function beside(has, n) {
  if (has(n)) return null; let below = n, above = n; while (below >= LOW && !has(below)) below--; while (above <= HIGH && !has(above)) above++; if (below < LOW) below = null; if (above > HIGH) above = null; if (below == null && above == null) return null;
  const to = above == null || (below != null && n - below <= above - n) ? below : above; return { side: above == null ? 1 : below == null ? -1 : 0, to, far: Math.abs(n - to), below, above };
}
/** The note in another octave on which a section joins when it does not have the note itself, as in an orchestra: the nearest one that a good group of it can play, or null. list: its instruments. When there is never such a group, the most that there are. */
export function octave(list, n, good = 3) {
  const all = Array.from({ length: 18 }, (_, i) => n + 12 * (i % 2 ? 1 : -1) * ((i >> 1) + 1)).map(m => ({ m, can: list.filter(r => reaches(r, m)).length })).filter(o => o.can), least = Math.min(good, Math.max(0, ...all.map(o => o.can))), at = all.find(o => o.can >= least); if (!at) return null;
  const other = all.find(o => o.m === 2 * n - at.m); return other?.can > at.can ? other.m : at.m; // of two at the same distance the one with more players
}
const TIMES = ['', 'an octave', 'two octaves', 'three octaves', 'four octaves', 'five octaves', 'six octaves', 'seven octaves', 'eight octaves'], letter = n => pretty(n).replace(/-?\d+$/, '');
/** "an octave lower", for -12 half steps. */
export const shift = by => by && `${TIMES[Math.abs(by) / 12]} ${by < 0 ? 'lower' : 'higher'}`;
/** What the panel says of the sections that do not have a note. list: [{ name, side, joins: half steps to the octave in which it joins, or nothing }]. */
export function missing(list) {
  const groups = new Map(); for (const x of list) { const k = `${x.side} ${!!x.joins}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); }
  return [...groups.values()].map(l => {
    const [{ side, joins }] = l, names = listed(l.map(x => x.name), 9), many = l.length > 1 || /[^s]s$/.test(names), how = l.every(x => x.joins === joins) ? shift(joins) : l.every(x => x.joins < 0) ? 'lower' : l.every(x => x.joins > 0) ? 'higher' : 'in another octave';
    return `${side ? `Too ${side > 0 ? 'high' : 'low'} for ${names}` : `${names} ${many ? 'have' : 'has'} a gap here`}${joins ? `: ${many ? 'they join' : 'it joins'} ${how}` : ''}.`;
  }).join(' ');
}
/** The same for one instrument, or for a family without other sections beside it. out: from beside(). */
export const distance = ({ side, to, far, below, above }, whose = 'its') => (side ? `${far} ${far === 1 ? 'key' : 'keys'} ${side > 0 ? `above ${whose} highest` : `below ${whose} lowest`} note, ${pretty(to)}.` : `between ${whose} notes ${pretty(below)} and ${pretty(above)}.`);
/** The nearest octave of a note that one instrument has, in words. */
export const nearest = (n, m) => `Its nearest ${letter(n)} is ${pretty(m)}, ${shift(m - n)}.`;
/** Some who play for a whole section: the best known ones, and as different ones as there are. list: [{ kind: what is alike, rank: 0 for a known one, 1 or 2 for the others }], the best known ones first. */
export function band(list, most) {
  const seen = new Map(), turn = k => { const n = seen.get(k) || 0; seen.set(k, n + 1); return n; }; return list.map((x, i) => ({ x, i })).sort((a, b) => a.x.rank - b.x.rank || a.i - b.i).map(o => ({ ...o, cost: turn(o.x.kind) + .8 * o.x.rank })).sort((a, b) => a.cost - b.cost || a.i - b.i).slice(0, most).map(o => o.x);
}
/** So long something takes, in round words. */
export const lasting = sec => (sec < 90 ? `about ${Math.max(1, Math.round(sec / 5)) * 5} seconds` : `about ${Math.round(sec / 60)} minutes`);
/** What is special about a note, in a few words, or null. */
export function about(n) {
  if (n === 69) return 'The note to which an orchestra tunes.'; if (n === 60) return 'Middle C, the one near the lock of a piano.'; if (n === PIANO[0]) return 'The lowest key of a piano.'; if (n === PIANO[1]) return 'The highest key of a piano.';
  if (hz(n) < HEAR[0]) return 'Below 20 Hz we feel it more than we hear it.'; if (n < PIANO[0]) return 'Lower than any key of a piano.'; if (n > PIANO[1]) return 'Higher than any key of a piano.'; return null;
}
/** "A4, 440 Hz" */
export const tell = n => { const f = hz(n); return `${pretty(n)}, ${f < 100 ? f.toFixed(1) : Math.round(f).toLocaleString('en-US')} Hz`; };
/** The low, the middle and the high note of a range, or of the few notes that the instrument has. */
export const three = ({ low, high, only }) => { if (only) [low, high] = [Math.min(...only), Math.max(...only)]; const mid = Math.round((low + high) / 2); return high - low < 2 ? [low] : [low, only ? [...only].reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a)) : mid, high]; };

/** The address of what the page shows: a family, "size", and an instrument, in this order and each one optional. ids: a Set or Map of the instruments. */
export function parse(arg = '', ids = new Map()) {
  let rest = arg, filter = null, size = false; const names = ['all', 'orchestra', ...HALVES.map(h => h[0]), ...FAMILIES.map(f => f[0]), ...Object.keys(ALSO)];
  const take = w => { if (rest !== w && !rest.startsWith(`${w}-`)) return false; rest = rest.slice(w.length + 1); return true; };
  if (!ids.has(rest)) for (const w of names) if (take(w)) { filter = ALSO[w] || w; break; } if (!ids.has(rest) && take('size')) size = true; if (!ids.has(rest) && rest.endsWith('-size')) { size = true; rest = rest.slice(0, -5); }
  return { filter, size, one: ids.has(rest) ? rest : null };
}
/** The same the other way round. own: the choice that the instrument brings with it. */
export const address = ({ filter, size, one }, own) => [filter && filter !== 'all' && !(one && filter === own) && filter, size && 'size', one].filter(Boolean).join('-');

/**
 * Lays the rows on terraces, one for each family, each a step higher than the one before it. list: the rows in their order. pitch: from one row to the next. Returns { rows: [{ z, y }], floors: [{ section, near, far, y, n }], deep }.
 * z runs from the back edge of the keys, z = 0, to the back and is negative.
 */
export function terraces(list, { pitch = 1, gap = 1.2, pad = .6, step = .6 } = {}) {
  const rows = [], floors = []; let f = null;
  for (const r of list) {
    if (r.section !== f?.section) { const near = (f ? f.far : 0) - gap; f = { section: r.section, near, far: near - 2 * pad, y: floors.length * step, n: 0 }; floors.push(f); }
    f.n++; f.far -= pitch; rows.push({ z: f.far + pad + pitch / 2, y: f.y });
  }
  return { rows, floors, deep: f ? -f.far : 0 };
}

/** Piles up the beams of a family like planks: the longest one lies at the bottom, and each one as low as it can. Returns the level of each. */
export function pile(list) {
  const out = Array(list.length).fill(0), order = list.map((_, i) => i).sort((a, b) => (list[b].high - list[b].low) - (list[a].high - list[a].low) || list[a].low - list[b].low), done = [];
  for (const i of order) { out[i] = Math.max(-1, ...done.filter(j => list[j].low <= list[i].high && list[j].high >= list[i].low).map(j => out[j])) + 1; done.push(i); } return out;
}
/** How many of these instruments can play each key: a mountain over the keyboard. */
export const skyline = list => Array.from({ length: HIGH - LOW + 1 }, (_, i) => list.filter(r => reaches(r, LOW + i)).length);
/** The borders of the column over a key: half way to its neighbors. */
export const column = n => [n === LOW ? 0 : (place(n - 1).x + place(n).x) / 2, n === HIGH ? SPAN : (place(n).x + place(n + 1).x) / 2];
/** The outline of a mountain as closed shapes of [x, y], one for each part of the keyboard without a gap. high: the height of one instrument. */
export function outlines(counts, high) {
  const out = []; let up = null; counts.forEach((c, i) => { const [a, b] = column(LOW + i); if (c) { up ??= [[a, 0]]; const y = c * high; if (up.at(-1)[1] !== y) up.push([a, y]); if (counts[i + 1] !== c) up.push([b, y]); } if (up && !counts[i + 1]) { up.push([b, 0]); out.push(up); up = null; } }); return out;
}

/** Places for things that stand beside each other at a pitch: each gets the first rank from the front where nobody stands in its way. list: [{ at, wide, tall }]. The tall ones go to the back, as in a photo of a group. Returns the rank of each one. */
export function ranks(list) {
  const out = Array(list.length).fill(0), order = list.map((_, i) => i).sort((a, b) => list[a].tall - list[b].tall), taken = [];
  for (const i of order) { const { at, wide } = list[i]; let k = 0; while (taken[k]?.some(o => Math.abs(o.at - at) < (o.wide + wide) / 2)) k++; (taken[k] ||= []).push(list[i]); out[i] = k; } return out;
}
/** Names on top of things that stand beside each other: each name where it covers no other thing and no other name, the first ones of the list first. Without such a place it gets no name. things: [{ from, to, tall, wide }], wide: the width of the name, or nothing. big: the height of the letters. taken: more boxes that stay free, [left, right, low, high]. lines: boxes that stay free if there is a choice. Returns [{ i, x, y, align }], y: the lower edge of the letters. */
export function tops(things, big, { from = 0, to = SPAN, taken = [], lines = [] } = {}) {
  const full = [...things.map((t, i) => [t.from, t.to, 0, t.tall, i]), ...taken], out = [];
  for (const more of [lines, []]) things.forEach((t, i) => {
    if (!t.wide || out.some(o => o.i === i)) return; const w = t.wide, mid = (t.from + t.to) / 2;
    for (const up of [.1, .5, .9]) for (const [align, x, a] of [['middle', mid, mid - w / 2], ['start', t.from, t.from], ['end', t.to, t.to - w]]) {
      const y = t.tall + up * big, b = [a, a + w, y, y + big]; if (a < from || b[1] > to || [...full, ...more].some(o => o[4] !== i && o[0] < b[1] && o[1] > b[0] && o[2] < b[3] && o[3] > b[2])) continue;
      full.push([b[0] - .5, b[1] + .5, b[2], b[3]]); out.push({ i, x, y, align }); return;
    }
  }); return out;
}

/** Which rows can carry a name when rows are thinner than letters: those of the lowest rank first, each one at least `far` from all others. at: the places of the rows. Returns their numbers, sorted. */
export function spaced(at, far, rank) {
  const out = []; for (const k of at.map((_, k) => k).sort((a, b) => rank(a) - rank(b) || a - b)) if (out.every(j => Math.abs(at[j] - at[k]) >= far)) out.push(k); return out.sort((a, b) => a - b);
}

// Size against pitch.
const METERS = { mm: .001, cm: .01, m: 1 }, meters = s => s.value * (METERS[s.unit] ?? NaN), isLong = s => s.unit in METERS;
/** The measure that belongs to the lowest note: { value in meters, what, ref, folded }. The tube comes first: a bassoon is a tube of 2.6 m that is folded once. Then the longest pipe of an organ or of panpipes, then the whole length or height. */
export function measure(x) {
  const all = (x.sizes || []).filter(isLong), find = (yes, no) => all.find(s => yes.test(s.name) && !no?.test(s.name)), it = (s, folded = false) => s && { value: meters(s), what: s.name.replace(/, about$/, ''), ref: s.ref, folded };
  const more = find(/^extra length/i); if (more) { const rest = find(/without/i); if (rest) return { value: meters(more) + meters(rest), what: 'Overall length', ref: rest.ref, folded: false }; }
  const pipe = find(/longest (pipe|tube)|^drone\b/i); if (pipe) return it(pipe);
  if (/^(speaker|bar|reed)$/.test(rule(x))) { // no tube and no string gives it its length, so its longest side counts. Of each side the first one: it belongs to the same instrument as the range
    const no = /\b(stand|bars?|lever|note|keyboard|tubes?|cut side|bell|speaker|loudspeaker|shaft|reeds?|roll|tongue|bowl|drum of|folding|back|handle|tip)\b/i, big = ['length', 'height', 'width', 'diameter'].map(k => find(new RegExp(`^(overall )?${k}\\b`, 'i'), no)).filter(Boolean); if (big.length) return it(big.reduce((a, b) => (meters(b) > meters(a) ? b : a)));
  }
  const tract = find(/vocal tract/i), tube = find(/(length.*\btube|\btube.*length|length along the bore|length around the curve)/i, /valve|slide|without (?!the crook)/i), whole = find(/^(total|overall|greatest|full|standard)?\s*(length|height)\b/i, /(keyboard|crook|neck$|lever|string|case\b|shaft|generator|reed|speaker|steps|\b(bow|bowl|box|stick)\b)/i) || find(/^(total|overall)?\s*(length|height)\b/i, /(crook|reed|lever|string|shaft|speaker|steps)/i);
  if (tract) return it(tract); if (tube && (!whole || meters(tube) > meters(whole) * 1.05)) return it(tube, !!whole); return it(whole || find(/^(side length|string length|vibrating string|body length|long parallel side|length|width|diameter|largest (width|diameter))/i, /speaker|reed|steps|of a string/i)) || null;
}
/** How the thing that swings sets the pitch: 'open' (a tube that is open at both ends), 'cone' (a reed on a tube that gets wider: it counts as an open one), 'high' (an open pipe that is only used from its second tone on), 'closed' (a tube that is closed at one end), 'brass', 'string', 'bar', 'voice', 'speaker', 'pipes' (an organ), 'lids' (an organ with a lid on its pipes), 'reed', 'hollow' (a body of air that is no tube) or 'other'. */
export function rule({ id = '', section, group, hs }) {
  const h = String(hs || ''); if (section === 'voice') return 'voice'; if (section === 'electronic') return /guitar|bass|violin|stick|pedal-steel|lap-steel/.test(id) ? 'string' : /rhodes|wurlitzer/.test(id) ? 'bar' : id === 'clavinet' ? 'string' : 'speaker'; if (/^(pipe|portative)-organ$/.test(id)) return 'pipes'; if (id === 'positive-organ') return 'lids'; if (id === 'pipe-and-tabor') return 'high'; if (id === 'ocarina') return 'hollow'; if (section === 'strings' || h.startsWith('3') || /dulcimer|santur|berimbau|uhadi/.test(id)) return 'string';
  if (/^(412|413)/.test(h) || /harmonica|melodica|accordion|concertina|bandoneon|harmonium|regal|khaen|hulusi/.test(id)) return 'reed'; if (section === 'brass') return 'brass'; if (/^422\.[12][12]1/.test(h) || /clarinet|chalumeau|basset-horn|crumhorn|rackett|aulos|panpipe|siku|pungi|duduk|hichiriki|slide-whistle/.test(id)) return 'closed'; /* a reed on a tube of one width counts as a lid */ if (section === 'winds') return /^422/.test(h) || id === 'dulcian' ? 'cone' : 'open';
  if (section === 'keyboards' && !/celesta|glass|glockenspiel|toy|carillon/.test(id)) return 'string'; return section === 'percussion' || section === 'keyboards' ? 'bar' : 'other';
}
/** How much of a wave stands in the tube at the lowest note, or null when a length of tube does not set the pitch. */
export const SHARE = { open: 1 / 2, cone: 1 / 2, high: 1, closed: 1 / 4, pipes: 1 / 2, lids: 1 / 4 };
/** The length of the wave of a note in the air, in meters. */
export const waveOf = n => C_AIR / hz(n);
/** A length in words: 32 cm, 2.6 m, 11 m. */
export const long = m => (m < .995 ? `${+(m * 100).toPrecision(2)} cm` : `${m < 9.95 ? +m.toFixed(1) : Math.round(m)} m`);
