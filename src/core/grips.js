// The pictures of the finger guide in "Play along", as text for svg elements. Data in, text out, no page, so that node can test them. What the hands do for a note comes from fingers.js.
// One language for all instruments: a filled dot is pressed, a ring is open, half a dot is a hole that is half open. Round is a finger on the front, a long shape at the side is a thumb or a key of its own.
// All is drawn from the place of the player: his mouthpiece and his left hand are above, his first valve is at the left. Strings stand as the books draw them, the neck up and the lowest string at the left.
import { isBlack } from './music.js';

/** What the pictures need in each tree that holds them. --line: how strong a style draws thin lines, see docs/STYLES.md. .keys: the keys of a piano are white and black in the dark styles too. .on: the note that sounds now, as in stand.js, and .light is the layer where the stand colors it. */
export const LOOK = `.fg{display:block;overflow:visible;color:var(--ink);font-family:var(--font)}.fg .open{fill:var(--paper);stroke:var(--soft);stroke-width:calc(1.1px*var(--line,1))}.fg .down{fill:currentColor;stroke:currentColor;stroke-width:calc(.8px*var(--line,1))}
.fg .wood{fill:none;stroke:var(--soft);stroke-width:calc(1.1px*var(--line,1));stroke-linecap:round;stroke-linejoin:round}.fg .thin{fill:none;stroke:var(--soft);stroke-width:calc(.9px*var(--line,1))}.fg .tape{fill:none;stroke:var(--soft);stroke-width:2.6px;opacity:.38}.fg .his{stroke:currentColor;stroke-width:1.9px}
.fg .white{fill:var(--paper);stroke:var(--soft);stroke-width:calc(.9px*var(--line,1))}.fg .place{fill:var(--soft)}.fg .tint{fill:var(--signal);opacity:0}.fg .on .tint{opacity:.35}
.fg .keys{color:var(--key-black)}.fg .keys .white{fill:var(--key-white)}.fg .keys .black{fill:var(--key-black);stroke:var(--key-white);stroke-width:1px}.fg .keys .in{fill:var(--key-white)}
.fg text{fill:currentColor;font-weight:700;text-anchor:middle}.fg .in{fill:var(--paper)}.fg .less{fill:var(--soft)}.fg .plain{fill:var(--soft);font-weight:400}.fg .clear{stroke:var(--paper);stroke-width:3.5px;paint-order:stroke;stroke-linejoin:round}
.on>.fg,.light .fg{color:var(--signal)}@media(forced-colors:active){.fg,.on>.fg{color:CanvasText}.light .fg{color:Highlight}.fg :is(.open,.white){fill:Canvas;stroke:CanvasText}.fg :is(.wood,.thin){stroke:CanvasText}.fg .his{stroke:currentColor}.fg :is(.place,.less,.plain){fill:CanvasText}.fg .in{fill:Canvas}}`;

// ---- the pens ----
const PRESSED = 4.5, RING = 3.7 /* a little smaller than a pressed dot, so that the pressed ones make one dark shape: from the corner of the eye one sees how far down it goes */, OPEN = 0, DOWN = 1, HALF = 2;
const short = v => +v.toFixed(2), safe = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const path = (d, look) => `<path class="${look}" d="${d}"/>`, line = (x1, y1, x2, y2, look = 'thin') => path(`M${short(x1)} ${short(y1)}L${short(x2)} ${short(y2)}`, look);
const circle = (x, y, r, look) => `<circle class="${look}" cx="${short(x)}" cy="${short(y)}" r="${short(r)}"/>`, rect = (x, y, w, h, r, look) => `<rect class="${look}" x="${short(x)}" y="${short(y)}" width="${short(w)}" height="${short(h)}" rx="${short(r)}"/>`;
/** side: 'start' or 'end' for a text that begins or ends at x, and not in its middle. */
const text = (t, x, y, size, look = '', side = '') => `<text${look && ` class="${look}"`}${side && ` style="text-anchor:${side}"`} x="${short(x)}" y="${short(y + .36 * size)}" font-size="${size}">${safe(t)}</text>`;
/** A hole that is open, pressed or half open. k: how large. */
const hole = (x, y, state, k = 1) => { const r = short(RING * k); return state === DOWN ? circle(x, y, PRESSED * k, 'down') : circle(x, y, r, 'open') + (state === HALF ? path(`M${short(x)} ${short(y - r)}a${r} ${r} 0 0 0 0 ${2 * r}z`, 'down') : ''); };
/** The same for a thumb and for a key: a long shape, w wide and h high. */
const pill = (x, y, w, h, state) => { const r = short(Math.min(w, h) / 2), side = short(h / 2 - r); return rect(x - w / 2, y - h / 2, w, h, r, state === DOWN ? 'down' : 'open') + (state === HALF ? path(`M${short(x - w / 2)} ${short(y)}v${side}a${r} ${r} 0 0 0 ${w} 0v${-side}z`, 'down') : ''); };
/** An arrow that points up (-1) or down (1). */
const arrow = (x, y, way) => path(`M${x} ${y - 5 * way}V${y + 5 * way}M${x - 3} ${y + 2 * way}L${x} ${y + 5 * way}L${x + 3} ${y + 2 * way}`, 'wood his');
/** box: [left, top, width, height] in the units of the picture: ten of them from one hole to the next. */
const picture = (box, inner) => ({ box: box.map(short), inner }), svg = ({ box, inner }) => `<svg class="fg" viewBox="${box.join(' ')}" aria-hidden="true">${inner}</svg>`;

// ---- tubes with holes and keys ----
export const THUMB = 0, LITTLE = 4, PALM = 5; const LEFT = 'left', RIGHT = 'right', FLAT = '\u266d', SHARP = '\u266f';
/** One hole or key: where it is, its form (a round hole, a long key at the side, or a small key), which finger has it, and its name when it has one. */
const made = form => (x, y, hand, finger, name = '') => ({ x, y, form, hand, finger, name }), round = made('round'), small = made('small'), long = made('long');
/** Three holes of the left hand and three of the right one, with a space between the hands: an eye counts three and three, and not six. */
const six = { 1: round(0, 0, LEFT, 1), 2: round(0, 10, LEFT, 2), 3: round(0, 20, LEFT, 3), 4: round(0, 35, RIGHT, 1), 5: round(0, 45, RIGHT, 2), 6: round(0, 55, RIGHT, 3) };
const SIDE = 10.5, thumb = long(-SIDE, 0, LEFT, THUMB), column = (x, all) => Object.fromEntries(Object.entries(all).map(([id, rest]) => [id, long(x, ...rest)])), atLeft = all => column(-SIDE, all), atRight = all => column(SIDE, all);
/** Each hand is a column that leans as the hand lies: the first finger above and inside, the little one below and outside. */
const both = Object.fromEntries([1, 2, 3, LITTLE].flatMap(n => [[`L${n}`, round(-3 - 2 * n, 9.6 * (n - 1), LEFT, n)], [`R${n}`, round(3 + 2 * n, 9.6 * (n - 1), RIGHT, n)]]));
/**
 * The tubes. Their holes and keys have the names that data/fingers.json uses. always: these stand in each picture. The others stand there only when a note of the piece needs them, and then for all its notes, so that the picture keeps its form.
 * Each key is on the side where it lies for the player, beside the finger that has it, with room between the keys for the eye.
 */
export const TUBES = {
  recorder: { always: 'T 1 2 3 4 5 6 7', parts: { T: thumb, ...six, 7: round(1.5, 65, RIGHT, LITTLE) } },
  whistle: { always: '1 2 3 4 5 6', parts: six },
  'baroque-flute': { always: '1 2 3 4 5 6 K', parts: { ...six, ...atRight({ K: [63, RIGHT, LITTLE, 'small'] }) } },
  ocarina: { always: 'L1 L2 L3 L4 R1 R2 R3 R4 TL TR', lies: true, parts: { ...both, TL: long(-5, 42, LEFT, THUMB), TR: long(5, 42, RIGHT, THUMB), s1: small(13.5, 4.5, RIGHT, 2, 'small hole') } },
  flute: { always: 'T 1 2 3 4 5 6 Eb', parts: { T: thumb, ...six, ...atLeft({ Bb: [11, LEFT, THUMB, `B${FLAT}`], Gs: [25, LEFT, LITTLE, `G${SHARP}`] }), ...atRight({ Eb: [63, RIGHT, LITTLE, `E${FLAT}`] }) } },
  oboe: { always: '1 2 3 4 5 6', parts: { ...six,
    ...atLeft({ O2: [-11, LEFT, 1, 'second octave'], O: [0, LEFT, THUMB, 'octave'], Gs: [25, LEFT, LITTLE, `G${SHARP}`], Fl: [36, LEFT, LITTLE, 'F'] }), ...atRight({ F: [47, RIGHT, 3, 'F'], Eb: [58, RIGHT, LITTLE, `E${FLAT}`], Cs: [69, RIGHT, LITTLE, `C${SHARP}`], C: [80, RIGHT, LITTLE, 'C'] }) } },
  clarinet: { always: 'T 1 2 3 4 5 6', parts: { T: thumb, ...six, A: long(0, -12, LEFT, 1, 'A'), Bs: small(8, 49, RIGHT, 2, 'small B'),
    ...atLeft({ Gs: [-22, LEFT, 1, `G${SHARP}`], R: [-11, LEFT, THUMB, 'register'], Cs: [20, LEFT, LITTLE, `C${SHARP}`], E: [31, LEFT, LITTLE, 'E'], Fs: [42, LEFT, LITTLE, `F${SHARP}`], Fl: [53, LEFT, LITTLE, 'F'] }), ...atRight({ side3: [15, RIGHT, 1, 'second lowest side'], side: [26, RIGHT, 1, 'lowest side'], F: [58, RIGHT, LITTLE, 'F'], Er: [69, RIGHT, LITTLE, 'E'], Ab: [80, RIGHT, LITTLE, `A${FLAT}`], Fr: [91, RIGHT, LITTLE, `F${SHARP}`] }) } },
  saxophone: { always: '1 2 3 4 5 6', parts: { ...six, bis: small(8, 5, LEFT, 1, `small B${FLAT}`),
    ...atLeft({ pD: [-11, LEFT, PALM, 'high D'], O: [0, LEFT, THUMB, 'octave'], Gs: [25, LEFT, LITTLE, `G${SHARP}`], Cs: [36, LEFT, LITTLE, `C${SHARP}`], B: [47, LEFT, LITTLE, 'B'], Bb: [58, LEFT, LITTLE, `B${FLAT}`] }), ...atRight({ sideC: [13, RIGHT, 1, 'side C'], side: [24, RIGHT, 1, `side B${FLAT}`], sideFs: [44, RIGHT, 3, `side F${SHARP}`], Eb: [55, RIGHT, LITTLE, `E${FLAT}`], C: [66, RIGHT, LITTLE, 'C'] }) } },
  bassoon: { always: 'W 1 2 3 4 5 6', parts: { ...six,
    ...atLeft({ W: [0, LEFT, THUMB, 'whisper'], CsT: [11, LEFT, THUMB, `C${SHARP}`], D: [22, LEFT, THUMB, 'low D'], BbT: [41, RIGHT, THUMB, `B${FLAT}`], FsT: [52, RIGHT, THUMB, `F${SHARP}`], AbT: [63, RIGHT, THUMB, `A${FLAT}`] }), ...atRight({ Ebl: [20, LEFT, LITTLE, `E${FLAT}`], Bb3: [49, RIGHT, 3, `B${FLAT}`], F: [60, RIGHT, LITTLE, 'F'], Ab: [71, RIGHT, LITTLE, `A${FLAT}`], Fs: [82, RIGHT, LITTLE, `F${SHARP}`] }) } },
};
/** Does he hold it across before him? */
export const lies = row => !!TUBES[row.tube]?.lies;
const stateOf = (f, id) => (f.down.includes(id) ? DOWN : f.half.includes(id) ? HALF : OPEN), SMALL = .65;
/** The holes and keys of a tube that the pictures of these notes need. */
export const needed = (tube, all) => { const { always, parts } = TUBES[tube], used = new Set([...always.split(' '), ...all.flatMap(f => [...f.down, ...f.half])]); return Object.entries(parts).filter(([id]) => used.has(id)).map(([id, p]) => ({ id, ...p })); };
/** The name beside a key that is pressed. A bassoon has many keys for the thumbs, so there it says which one. */
const label = ({ name, finger }) => (!name ? 'thumb' : finger !== THUMB || name.length > 2 ? name.replace(/^(small|side) (?=.)/, '') : `thumb ${name}`);
function tube(row, f, all, large) {
  if (lies(row)) return across(row, f, all, large); const LETTER = 4.1, WALL = 6.8 /* from the middle to the side of the tube */, EDGE = 14.5 /* and to the outer side of a long key */, parts = needed(row.tube, all), ys = parts.map(p => p.y), top = Math.min(-2, ...ys) - 6, foot = Math.max(...ys) + 6, more = large ? 5 : 0;
  const named = large ? parts.filter(p => p.form !== 'round' && stateOf(f, p.id) !== OPEN) : [], room = side => (parts.some(p => side * p.x > 5) ? EDGE : WALL + .7) + Math.max(0, ...named.filter(p => (p.x < 0 ? -1 : 1) === side).map(p => LETTER * label(p).length + 1)), [l, r] = [room(-1), room(1)];
  const draw = ({ id, x, y, form }) => (form === 'long' ? pill(x, y, ...(x ? [6, 9.5] : [9, 6]), stateOf(f, id)) : hole(x, y, stateOf(f, id), form === 'small' ? SMALL : 1)), names = named.map(p => text(label(p), p.x < 0 ? p.x - 5 : Math.max(p.x + 5, 9), p.y, 7.5, 'plain', p.x < 0 ? 'end' : 'start'));
  return picture([-l, top - more - 1, l + r, foot - top + 2 * more + 2], [...[-WALL, WALL].map(x => line(x, top - more, x, foot + more, 'wood')), ...parts.map(draw), ...names].join(''));
}
/** What lies across before the player. Large, as he holds an ocarina: one row of holes, the little fingers outside and the first ones in the middle, the mouthpiece toward him, and the thumbs below. Under a note a row is too wide, so there each hand is a column. */
function across(row, f, all, large) {
  const ROW = { s1: [18, -12], TL: [-15, 27], TR: [15, 27] }, parts = needed(row.tube, all), at = ({ id, x, y, hand, finger }) => (!large ? [x, y] : ROW[id] ?? [(hand === LEFT ? -1 : 1) * (11 * finger - 5), 2.4 * finger - 5]), w = Math.max(...parts.map(p => Math.abs(p.x))) + 5.5;
  return picture(large ? [-52, -21, 104, 55] : [-w, -6, 2 * w, 53], (large ? path('M-6 15V29H6V15M-50 2C-50 -14 -24 -19 0 -19S50 -14 50 2 24 16 0 16-50 18 -50 2Z', 'wood') : '') + parts.map(p => (p.form === 'long' ? pill(...at(p), 9, 6, stateOf(f, p.id)) : hole(...at(p), stateOf(f, p.id), p.form === 'small' ? SMALL : 1))).join(''));
}

// ---- valves, and the slide ----
/** From above, with the number in each valve: the sign under a note has the same numbers. */
function valves(row, f) { const STEP = 15, list = Array.from({ length: row.valves }, (_, i) => i + 1); return picture([-STEP / 2 - 1, -STEP / 2 - 1, row.valves * STEP + 2, STEP + 2], list.map((v, i) => { const on = f.down.includes(v); return hole(i * STEP, 0, on ? DOWN : OPEN, 1.35) + text(v, i * STEP, 0, 7.5, on ? 'in' : 'plain'); }).join('')); }
/** The places of the slide from his mouth outwards, and a bar that is as long as the slide is out. Large, each place has its number. */
function slide(row, f, all, large) {
  const step = large ? 13 : 6, x = (f.at - 1) * step, end = (row.places - 1) * step, wide = large ? 7.5 : 6, others = draw => Array.from({ length: row.places }, (_, i) => (i + 1 === f.at ? '' : draw(i * step, i + 1))).join(''), valve = all.some(g => g.valve) /* of the left thumb */, foot = large ? 23 : 12;
  return picture([-wide - 2, -wide - (large ? 2 : 13), end + 2 * wide + 4, 2 * wide + (large ? 14 : 16) + (valve ? 9 : 0)], `${valve ? pill(0, foot, 16, 6, f.valve ? DOWN : OPEN) + (large ? text('thumb', 11, foot, 7, 'plain', 'start') : '') : ''}${others(at => circle(at, 0, 1.3, 'place'))}${line(-wide, 0, x, 0, 'down')}${circle(x, 0, large ? wide : 4, 'down')}${large ? text(f.at, x, 0, 10, 'in') + others((at, n) => text(n, at, 11, 6.5, 'plain')) : text(f.at, x, -11, 12)}`);
}

// ---- strings ----
/** The neck from above. On frets the numbers stand at the side, because the tablature under the notes says them. A bow instrument has soft lines where a teacher sticks tapes for a beginner: so one sees what a low and a high finger is. row.short: [string, fret], the short string of a banjo, which begins at a peg beside this fret. */
function strings(row, f, all) {
  const { strings: names, frets, tapes = [], short: [peg, from] = [-1, 0] } = row, GAP = 12, wide = (names.length - 1) * GAP, last = Math.max(frets ? 3 : 5, from + 1, ...all.map(g => g.at)), step = from ? 10.4 : 13, y = at => (frets ? at - .5 /* between two frets */ : at) * step, deep = last * step + (frets ? 0 : 6), x = f.on * GAP, side = frets ? 9 : 0, places = Array.from({ length: last }, (_, i) => i + 1);
  const top = i => (i === peg ? from * step : 0), edge = at => (at < from ? GAP : 0) /* the neck is smaller above the peg */, cross = (at, look) => line(-1.5, y(at), wide + 1.5, y(at), look);
  const neck = [line(edge(0) - 1, 0, wide + 1, 0, 'wood'), ...tapes.filter(at => at <= last).map(at => cross(at, 'tape')), ...(frets ? places.map(at => line(edge(at), at * step, wide, at * step)) : []), ...names.map((_, i) => line(i * GAP, top(i), i * GAP, deep, i === f.on ? 'wood his' : 'thin'))];
  const finger = f.at ? circle(x, y(f.at), 6, 'down') + text(f.finger, x, y(f.at), 9, 'in') : circle(x, top(f.on) - 6, 4.5, 'open his'), letters = names.map((s, i) => text(s, i * GAP, top(i) - (f.at || i !== f.on ? 6 : 16), 7.5, i === f.on ? '' : 'plain')), numbers = frets ? places.map(at => text(at, -11.5, y(at), 6.5, 'plain')) : [];
  return picture([-7 - side, -20.5, wide + 14 + side, deep + 22], [...neck, finger, ...letters, ...numbers].join(''));
}

// ---- one picture with all notes of the piece: keys, bars, and the holes of a harmonica ----
/** So many white keys from key a to the key before b. */
const whites = (a, b) => { let n = 0; for (let k = a; k < b; k++) n += !isBlack(k); return n; };
/** The white keys at both ends of a picture with all these keys. It has five of them at least. */
const around = all => { let [a, b] = [Math.min(...all), Math.max(...all)]; while (isBlack(a)) a--; while (isBlack(b) || whites(a, b + 1) < 5) b++; return [a, b]; };
/** A note of the piece in such a picture. */
const noted = (n, inner) => `<g class="spot" data-note="${n.note}">${inner}</g>`;
/** The keys of a piano, or bars, where the black notes lie above. Each note has its letter, and its finger when the hand stays in one place. */
function keyboard(row, notes) {
  const bars = row.kind === 'bars', [a, b] = around(notes.map(n => n.note)), W = 20, HIGH = bars ? 24 : 51, BLACK = 24, above = bars ? -BLACK - 2 : 0, by = new Map(notes.map(n => [n.note, n])), all = Array.from({ length: b - a + 1 }, (_, i) => a + i), x = k => whites(a, k) * W;
  const one = k => {
    const n = by.get(k), black = isBlack(k), dark = black && !bars, box = black ? [x(k) - .36 * W, above, .72 * W, BLACK, 1.4] : [x(k) + (bars ? .8 : 0), 0, W - (bars ? 1.6 : 0), HIGH, 1.4], key = rect(...box, dark ? 'black' : 'white'); if (!n) return key;
    const middle = box[0] + box[2] / 2, foot = box[1] + box[3], look = dark ? 'in' : '', { finger } = n.f, number = !finger ? '' : black ? text(finger, middle, foot - 16, 8, look) : circle(middle, foot - 7, 5.2, 'down') + text(finger, middle, foot - 7, 8, 'in');
    return noted(n, key + rect(...box, 'tint') + text(n.letter, middle, foot - (finger && !black ? 19 : 7), black ? 9 : 11, look) + number);
  };
  const keys = [...all.filter(k => !isBlack(k)), ...all.filter(isBlack)].map(one).join(''); return picture([-1, above - 1, whites(a, b + 1) * W + 2, HIGH - above + 2], bars ? keys : `<g class="keys">${keys}</g>`);
}
/** The holes of a harmonica, hole 1 at the left. What one blows stands above, and what one draws in stands below. The holes of the notes have the larger numbers. */
function harmonica(row, notes) {
  const W = 14, HIGH = 13, OUT = 10, holes = notes.map(n => n.f.hole), first = Math.max(1, Math.min(...holes) - 1), last = Math.min(row.holes, Math.max(...holes, first + 5) + 1), list = Array.from({ length: last - first + 1 }, (_, i) => first + i), x = h => (h - first) * W, middle = h => x(h) + W / 2;
  const spots = notes.map(n => noted(n, rect(x(n.f.hole), n.f.blow ? -18 : 0, W, HIGH + 18, 0, 'tint') + text(n.letter, middle(n.f.hole), n.f.blow ? -OUT : HIGH + OUT, 12)));
  return picture([-13, -19, list.length * W + 14, HIGH + 38], [...list.map(h => rect(x(h) + .5, 0, W - 1, HIGH, 1, 'white') + (holes.includes(h) ? text(h, middle(h), HIGH / 2, 10) : text(h, middle(h), HIGH / 2, 8, 'plain'))), arrow(-8, -OUT, -1), arrow(-8, HIGH + OUT, 1), ...spots].join(''));
}

// ---- which picture ----
const EACH = { tube, valves, slide, strings }, ALL = { piano: keyboard, bars: keyboard, harmonica };
/** Has this player one picture for all notes of the piece, or one for each? A drum has none. */
export const oneForAll = row => row.kind in ALL;
/** The picture of one note. all: what the piece needs, so that each picture of it has the same form and size. large: with the names of the keys and the numbers of the places, for the time before the music. */
export const grip = (row, f, { all = [f], large = false } = {}) => svg(EACH[row.kind](row, f, all, large));
/** The picture of the whole place. notes: from handsOf(), and only those that the instrument has. */
export const place = (row, notes) => svg(ALL[row.kind](row, notes));

// ---- the line under the notes ----
/** What the books of each family write under a note: [mark, sign]. 13 for two valves and 0 for none, 4 for a place of the slide, D1 for the first finger on the D string, an arrow before a finger when the hand moves, 4 with an arrow for the breath of a harmonica, R for the right hand. */
export const sign = (row, f) => ({
  valves: () => ['', f.down.join('') || '0'], slide: () => [f.valve ? 'T' : '', `${f.at}`], strings: () => [row.strings[f.on], `${f.finger}`], harmonica: () => ['', `${f.hole}${f.blow ? '\u2191' : '\u2193'}`],
  piano: () => [f.move ? '\u2192' : '', `${f.finger ?? ''}`], bars: () => ['', f.hand ?? ''], drum: () => ['', f.hand ?? ''],
})[row.kind]();
const AIR = 4; // all numbers here are pixels of the engraver, where a staff is 31 high. So on a phone the holes are 7 to 9 pixels from each other
/** A small picture for each note. Where two notes stand close together it is smaller. */
function pictures(row, all) {
  const MOST = { high: 44, wide: lies(row) ? 20 : 17.5 }, { box } = tube(row, all[0], all), [left, , w, h] = box, most = Math.min(MOST.high / h, MOST.wide / w);
  return { high: short(h * most + AIR), draw(f, x, foot, room) { const k = Math.min(most, room / w); return `<svg class="fg" x="${short(x + left * k)}" y="${short(foot - h * most)}" width="${short(w * k)}" height="${short(h * k)}" viewBox="${box.join(' ')}">${tube(row, f, all).inner}</svg>`; } };
}
/** A line for each string, the lowest one below, and the fret on it. */
function tablature(row) {
  const STEP = 6.2, y = (on, foot) => foot - 4.5 - on * STEP;
  return { high: short((row.strings.length - 1) * STEP + 9 + AIR), base: (from, to, foot) => `<g class="fg">${row.strings.map((s, i) => line(from + 8, y(i, foot), to, y(i, foot)) + text(s, from + 3, y(i, foot), 5.6, 'plain')).join('')}</g>`, draw: (f, x, foot) => `<g class="fg">${text(f.at, x, y(f.on, foot), 10.5, 'clear')}</g>` };
}
/** One sign for each note. The letter of a string stands there when the string is a new one, and at the beginning of each line. All signs of a line have one size, that of the closest notes: a smaller 12 between larger numbers looks like a mistake. */
function signs(row) {
  const MOST = 12, MARK = .85, WIDE = .6 /* a number of this size */, BESIDE = .28 /* so that 13 and 12 are not 1312 */, parts = (f, before) => { const [mark, s] = sign(row, f); return [row.kind === 'strings' && before && sign(row, before)[0] === mark ? '' : mark, s]; };
  const fits = (f, room, before) => { const [m, s] = parts(f, before); return Math.min(MOST, room / (WIDE * (s.length + MARK * m.length) + BESIDE)); };
  return { high: 12.5, size: notes => Math.min(...notes.map(n => fits(...n))), draw(f, x, foot, room, before, size = fits(f, room, before)) {
    const [m, s] = parts(f, before); return s && `<g class="fg"><text x="${short(x)}" y="${short(foot)}" font-size="${short(size)}">${m && `<tspan class="less" font-size="${short(MARK * size)}">${m}</tspan>`}${s}</text></g>`;
  } };
}
/**
 * The line of the fingers for stand.js: { high: the room that it needs, draw(f, x, foot, room, before, size): one note, base(from, to, foot): what goes through the whole line, and size(notes): the one size of its numbers, from [f, room, before] of each note }. x is the middle of the note, foot the lower edge of the line, room is how wide it can be, because its neighbor is near, and before is what the hands did for the note before it in the same line, or null.
 * each: one entry for each note of the piece, null where the instrument does not have the note. Returns null for who has nothing there. A drum has no letters, so its hands stand in their place.
 */
export function under(row, each) { const all = each.filter(Boolean); return row.kind === 'drum' || !all.length ? null : row.kind === 'tube' ? pictures(row, all) : row.frets ? tablature(row) : all.some(f => sign(row, f)[1]) ? signs(row) : null; }
