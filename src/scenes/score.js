// Music that a visitor types (ABC notation) as a drawing that plays. Each voice is a track with its five staff lines, one behind the other as in a printed score, and time runs along it. The players, the clefs and the gate stand still, and the notes go by.
// A note is a solid body: as long as it lasts, as tall as it is high, as thick as it is loud. The slider takes the printed score apart: the bodies stand up, and the tracks move away to their players.
import { button, cite, credits, el, tag, turns } from '../core/notes.js';
import { dataFile } from '../core/files.js';
import { library, mutes } from '../core/library.js';
import { pretty } from '../core/music.js';
import { eraOfPiece, yearText } from '../core/ages.js';
import { saw, shelves, surprise, titled } from '../core/pieces.js';
import { lineOf, marksIn, MEAN, moves } from '../core/bends.js';
import { breathe, holeOf } from '../core/holes.js';
import { M } from '../core/materials.js';
import { smalls, smallOf } from '../instruments/small/index.js';
import { clock, during, guided, heard as time, lasting, listed, reading as toRead, stretches, wordsAt } from '../core/pace.js';
import { Chapters } from '../core/chapters.js';
import { Choice } from '../core/choice.js';
import { empty } from '../core/empty.js';
import { alike, inside, onward, rehearse, segmentsOf } from '../core/rehearsal.js';
import { CLEFS, drumName, lengthName, LETTERS, pack, packed, parse, reading, spell, unpack, wayName } from '../core/score.js';
import { perform } from '../sound/perform.js';
import { placesOf, soundOf } from '../sound/places.js';
import { signWide, TINY } from '../core/callouts.js';
import { Sheet, wanted } from '../core/sheet.js';
import { FLAT, LARGE, leader, wanted as beats } from '../core/leader.js';
import { SPOT } from '../core/count.js';
import { brief } from '../core/printed.js';
import { Passing, company, largest, most, paceOf, placeOf, spot, turned } from '../core/passing.js';

// DEEP: all tracks together are about this deep, so few voices get large ones. STEP: half the space between two staff lines, one step of the scale, in a full orchestra. GAP: between two tracks, closed and open; many tracks stand closer. SEMI: how much taller a body is for each half step. REST: before the music begins, the first note stands so many seconds before the gate. EARLY: from Play to the first note, in seconds at least, so that the notes can move to their places.
const DEEP = 22, STEP = .115, GAP = [.12, 1], SEMI = .072, TOP = .07, ISO = Math.acos(1 / Math.sqrt(3)), START = .75, WAIT = 450, LONG = 8000, REST = .2, EARLY = .3;
// On a wide screen and on a phone. TURN: how far to the side the viewer stands. PIXELS: name: the height of the letters; body: a player; gap: between clef, player and name; zone: from the clef to the gate, where the notes fade; apart: the least distance of quick notes; pace: the least and the most for a second of music, and `most` when the whole piece fits.
const TURN = [.24, .16], PIXELS = [{ name: 14.5, body: 70, gap: 9, zone: 54, apart: 6.5, pace: [22, 75], most: 90 }, { name: 12.5, body: 46, gap: 6, zone: 36, apart: 5, pace: [18, 56], most: 56 }];
const FIRST = 'beethoven-5', OWN = 'own';
const STARTER = `X:1
T:My first score
M:3/4
L:1/8
Q:1/4=108
V:1 name="Flute"
V:2 name="Harp" clef=bass
K:C
V:1
c2 e2 g2 | a4 g2 | f2 e2 d2 | e6 |
c2 e2 g2 | a2 b2 c'2 | b2 g2 d2 | c6 |]
V:2
C,2 G,2 C2 | F,2 A,2 C2 | G,2 B,2 D2 | C,2 G,2 C2 |
C,2 G,2 C2 | F,2 A,2 C2 | G,,2 G,2 B,2 | [C,G,C]6 |]
`;
const wiki = (title, page = title) => ({ publisher: 'Wikipedia', title, url: `https://en.wikipedia.org/wiki/${page.replace(/ /g, '_')}` }), TRANSPOSE = wiki('Transposing instrument'), ABC = { publisher: 'abcnotation.com', title: 'The ABC music standard 2.1', url: 'https://abcnotation.com/wiki/abc:standard:v2.1' }, READER = { publisher: 'abcjs 6.7.3', title: 'reads the text of the score', url: 'https://github.com/paulrosen/abcjs', licence: 'MIT', licenceUrl: 'https://github.com/paulrosen/abcjs/blob/main/LICENSE.md' };
/** The pages of the licenses that the sources of the notes have. */
const LICENSE = { 'CC0 1.0': 'https://creativecommons.org/publicdomain/zero/1.0/', 'CC BY 3.0': 'https://creativecommons.org/licenses/by/3.0/' };
const AIR = -3; // pixels. The box of a player or of a letter has empty corners: where two boxes meet only so much, their lines do not touch, in no style (measured in all scores)
/** What the notes of a family are made of. They differ in their tones too, so that a style with one ink also shows the families. */
const TINT = { strings: M.varnish, keyboards: M.rosewood, winds: M.grenadilla, brass: M.brass, percussion: M.copper, electronic: M.paint, voice: M.felt };
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t), cap = s => s[0].toUpperCase() + s.slice(1), split_ = name => name.replace(/ \(((?:right|left) hand|pedals?)\)/, ', $1'), head = full => { const name = split_(full), short = name.replace(/\s*\([^)]*\)/g, '').split(',')[0].trim(), whole = name.split(/,(?![^(]*\))/)[0].trim(); return whole.length < 20 ? whole : short; }, tail = name => split_(name).split(/,(?![^(]*\))/)[1]?.trim(); // "Piano, right hand" is the player and the row. A role in brackets stays when it is short: "Oboe (quail)"
/** What a visitor reads for a bar. Before the first whole bar stands the upbeat: the score counts it as 0. */
const barName = b => (b?.n === 0 ? 'Upbeat' : `Bar ${b?.n ?? 1}`);
/** The words for a force, from very soft to very loud. */
const loud = f => (f < .3 ? 'very soft' : f < .45 ? 'soft' : f < .68 ? 'neither soft nor loud' : f < .88 ? 'loud' : 'very loud');

// The clefs as lines: [along the time, steps above the lowest line of the staff], both in steps.
const CLEF = {
  treble: [[[.1, 2.7], [.62, 2], [.2, 1.1], [-.5, 1.2], [-.85, 2.3], [-.2, 3.7], [.8, 3.3], [1.25, 1.8], [.6, .2], [-.6, .05], [-1.55, 1.4], [-1.3, 3.3], [-.2, 5.2], [.75, 7.2], [.7, 9.5], [.25, 10.3], [-.25, 9.2], [-.1, 7], [.35, 2], [.55, -1.6], [.1, -2.8], [-.6, -2.3]]],
  bass: [[[-.75, 5.9], [-.35, 6.4], [-.65, 6.8], [-1.05, 6.2], [-.75, 7.4], [.2, 8], [1.2, 7.3], [1.35, 5.6], [.5, 3.4], [-1.2, 1.7]], [[2.1, 6.9], [2.1, 7.2]], [[2.1, 4.9], [2.1, 5.2]]],
  alto: [[[-1.4, 0], [-1.4, 8]], [[-.8, 0], [-.8, 8]], [[0, 6.9], [.6, 7.9], [1.5, 6.9], [1.2, 5.2], [.1, 4.6], [-.7, 4], [.1, 3.4], [1.2, 2.8], [1.5, 1.1], [.6, .1], [0, 1.1]]],
  perc: [[[-.5, 2], [-.5, 6]], [[-.35, 2], [-.35, 6]], [[.4, 2], [.4, 6]], [[.55, 2], [.55, 6]]],
};
CLEF.tenor = CLEF.alto.map(l => l.map(([x, y]) => [x, y + 2])); CLEF.soprano = CLEF.alto.map(l => l.map(([x, y]) => [x, y - 4]));

export default {
  async build({ eng, calls, kit, data, side, rebuild, refresh, fold, arg = '', setArg, open, sound, still, taken }) {
    const { T, Links, box, at, group } = kit, V = (x, y, z) => new T.Vector3(x, y, z); let [lib, small, { pieces }] = await Promise.all([library(data, []), smalls([]), data('scores/index')]), bands = []; const byId = new Map(pieces.map(p => [p.id, p])), texts = new Map(); /* who plays the piece on the stage, and where they sit */ data('ensembles').then(d => { bands = d.items; }, () => {});
    /** A piece needs its own instruments, and only some pieces have one of the whole world. The text of a visitor may name each of them: then ids is undefined. */
    const need = async ids => { [lib, small] = await Promise.all([library(data, ids), smalls(ids)]); };
    const load = async id => { if (!texts.has(id)) texts.set(id, await (await dataFile(`scores/${id}.abc`)).text()); return texts.get(id); };

    /** A body of the music: four cross-sections of a box, without the floor that nobody sees. The shader puts them in their places, see RUN in engine.js. */
    const prism = () => {
      const p = [], q = [], ix = [], side = (a, b, n) => { const k = p.length / 3; p.push(...a, ...b); q.push(...n, ...n); return k; }; for (const [n, a, b] of [[[0, 1, 0], [1, .5], [1, -.5]], [[0, 0, 1], [0, .5], [1, .5]], [[0, 0, -1], [1, -.5], [0, -.5]]]) for (let i = 0; i < 4; i++) { const k = side([i / 3, ...a], [i / 3, ...b], n); if (i) ix.push(k - 2, k, k - 1, k - 1, k, k + 1); }
      for (const x of [0, 1]) { const n = [2 * x - 1, 0, 0], k = side([x, 0, -.5], [x, 0, .5], n); side([x, 1, -.5], [x, 1, .5], n); ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(q, 3)); g.setIndex(ix); g.userData.form = { axis: [1, 0, 0], slim: 0, ribbon: 0, turned: false }; return g;
    };

    // The text panel. It stays while the drawings come and go.
    const s = { reads: false, speed: 1, mark: null, mine: null, now: null, notes: false }; // mark: the note that the visitor chose. mine: the text of the visitor. now: the drawing that is shown. notes: the strip with the printed notes is there
    const sel = el('select', { id: 'piece' }), panel = el('div', { id: 'part-panel', className: 'parts plain score-text' }), said = el('p', { className: 'now', role: 'status' }), other = button('', () => { sel.value = other.to; sel.onchange(); }, 'line other'), listen = el('div'), asks = el('div', { className: 'asks' }), about_ = el('p', { className: 'about' }), says = el('p', { className: 'says', role: 'status' }), why = el('div', { className: 'why', hidden: true }), source = el('p', { className: 'when' });
    sel.append(...shelves(pieces).map(([label, list]) => { const g = el('optgroup', { label }); g.append(...list.map(p => el('option', { value: p.id }, titled(p)))); return g; }));
    sel.append(el('option', { value: OWN }, 'My own score'));
    const play = button('Play', () => s.now?.toggle(), 'go'), speed = el('input', { type: 'range', min: 50, max: 150, step: 5, value: 100, id: 'speed', oninput: () => { s.speed = speed.value / 100; speed.setAttribute('aria-valuetext', `${speed.value} percent`); clearTimeout(speed.due); speed.due = setTimeout(() => s.now?.again(), 150); /* each change starts the notes again: once, when the hand rests */ } });
    // The text of the score. Behind it lies a copy that nobody sees, except for the lines under the notes that sound: color never stands behind a letter.
    const area = el('textarea', { id: 'abc', rows: 9, spellcheck: false, autocapitalize: 'off', autocomplete: 'off', 'aria-describedby': 'abc-says' }), copy = el('pre', { 'aria-hidden': 'true' }), sheet = el('div', { className: 'sheet' }, copy, area); says.id = 'abc-says'; area.setAttribute('wrap', 'soft');
    /** Underlines places of the text: [[from, to]]. show: brings the first one into view. A closed editor has no marks and costs nothing. The browser marks the places, and the text stays one piece: to make it again for each note took half of the time of a phone. A browser that cannot do it shows no lines. Some have the object and not the look, so it is the look that is asked for. */
    const marks = globalThis.CSS?.supports?.('selector(::highlight(x))') ? CSS.highlights : null, under = (list, show) => {
      if (!editor.open) { marks?.delete('sounds'); return; } const t = `${area.value}\n`, fresh = copy.firstChild?.data !== t; if (fresh) copy.textContent = t;
      const [text] = copy.childNodes, range = ([a, b]) => { const r = document.createRange(); r.setStart(text, Math.min(a, t.length)); r.setEnd(text, Math.min(b, t.length)); return r; }; marks?.set('sounds', new Highlight(...list.map(range)));
      if (show && list.length) { const y = range(list[0]).getBoundingClientRect().top - copy.getBoundingClientRect().top + copy.scrollTop; area.scrollTop = clamp(area.scrollTop, y - area.clientHeight * .7, y - area.clientHeight * .25); } if (show || fresh) copy.scrollTop = area.scrollTop;
    };
    area.onscroll = () => { copy.scrollTop = area.scrollTop; };
    const editor = el('details', { className: 'editor' }, el('summary', {}, el('span', {}, 'Change the notes')), el('p', {}, 'This text is the score. Change a letter, and you hear the new note.'), sheet, says,
      el('p', { className: 'howto' }, el('b', {}, 'C D E'), ' are notes, ', el('b', {}, 'c d e'), ' the same ones higher. ', el('b', {}, 'C,'), ' goes down an octave, and ', el('b', {}, "c'"), ' goes up. ', el('b', {}, 'C2'), ' lasts twice as long, ', el('b', {}, 'z'), ' is a rest, ', el('b', {}, '^F'), ' is F sharp and ', el('b', {}, '_B'), ' is B flat. ', el('b', {}, '[CEG]'), ' is a chord and ', el('b', {}, '|'), ' ends a bar. Before a note of a singer, a wind instrument, a bow or a steel guitar, ', el('b', {}, '!slide!'), ' lets it slide up to its pitch, ', el('b', {}, '!bend!'), ' bends it down and back, and ', el('b', {}, '!fall!'), ' lets it fall at its end. The name behind ', el('b', {}, 'V:'), ' chooses the instrument. ', cite(ABC)));
    const switch_ = el('input', { type: 'checkbox', id: 'reads', onchange: () => { s.reads = switch_.checked; s.now?.read(); } }), reads = el('div', { className: 'switch' }, switch_, el('label', { htmlFor: 'reads' }, 'Show what the players read'), why), printed = el('input', { type: 'checkbox', id: 'printed', onchange: () => { s.now?.print(printed.checked); fold(printed.checked); } }), notes = el('div', { className: 'switch' }, printed, el('label', { htmlFor: 'printed' }, 'Show the printed notes')), beater = el('input', { type: 'checkbox', id: 'beater', checked: beats.on, onchange: () => { beats.on = beater.checked; s.now?.lead(); } }), gnome = el('div', { className: 'switch' }, beater, el('label', { htmlFor: 'beater' }, still ? 'The MetroGnome counts the music in' /* without motion he only stands there */ : 'The MetroGnome beats the time'));
    panel.append(el('section', { className: 'player' }, play, el('label', { htmlFor: 'speed' }, 'Speed'), speed, asks, said, other), notes, gnome, listen, about_, reads, editor, source); const lucky = button('Surprise me', () => { sel.value = surprise(pieces, sel.value); sel.onchange(); }); side.append(el('div', { className: 'pieces' }, tag('piece', 'Piece'), sel, lucky), panel);

    /** The drawing of a text. piece: its record, or null for a score of the visitor. */
    function draw(abc, score, piece) {
      const { events, voices, bars } = score, root = Object.assign(new T.Group(), { userData: { era: eraOfPiece(piece?.id) || 3 } }), phone = eng.w <= 620, length = Math.max(...events.map(e => e.start + e.long)), many = voices.length > 8, press = phone ? 'Tap' : 'Click', EDGE = many ? 1.1 : 1.5, stairs = voices.map(v => { const p = events.filter(e => e.voice === v.index).map(e => e.step - CLEFS[v.clef]); return [Math.min(many ? -1 : -2, ...p) - EDGE, Math.max(many ? 9 : 10, ...p) + EDGE, v.high - v.low]; }),
        apart = Math.min(GAP[1], Math.max(.35, 6.5 / Math.max(1, voices.length - 1))), steps_ = stairs.reduce((n, [a, b]) => n + b - a, 0) * STEP, Q = clamp((DEEP - (voices.length - 1) * apart * .8) / steps_, 1, 3.4), H = STEP * Q, deep_ = steps_ * Q + (voices.length - 1) * apart * .8, RISE = Math.min(SEMI * Q, .62 * deep_ / Math.max(4, voices.length) / Math.max(6, ...stairs.map(q => q[2]))), LOW = .16 * Q, AZ = TURN[+phone], SEE = PIXELS[+phone], o = new T.Object3D();
      /** Lines that lie on a floor: dark in each style, because the floors are light in each style. */
      const print = more => Object.defineProperty({ hidden: 0, ...more }, 'color', { enumerable: true, get: () => { const s = eng.style; return (s?.scheme === 'dark' ? s.css.paper : s?.css.ink) || '#000'; } });
      // The sizes of the drawing. fits() finds them for the free room of the page, in units. scale: the pixels of a unit. Along a track: its clef ends at `clef`, the note that begins now is at `gate`, and the track ends at `end`. pace: units for a second. letter: the height of a name.
      const P = { scale: 24, clef: .25 + 4.4 * H, gate: 3 + 4.4 * H, pace: 1, end: 30, whole: 30, letter: 1 };
      const st = { rung: new Map(), t: START, r: s.reads ? 1 : 0, at: 0, x: -REST, move: null, on: new Set(), hover: null, caret: null, show: null, above: null }; // t: the slider. r: from 0, the sounding notes, to 1, the written ones. at: the music, in seconds. x: the second that is at the gate. move: a way of the notes after the music, a function of the seconds since its beginning. above: the direction of a view from above. on: the events that sound. rung: the notes that a click made sound, with the timers that end their light
      const heading = !piece ? score.title || 'My own score' : titled(piece); let c; const live = () => eng.content === c, X = t => placeOf(t, st.x, P);

      // The players: two hands, or the sounds of one machine, belong to one player with one model.
      const groups = []; for (const v of voices) { const x = lib.get(v.id), key = `${v.id}/${head(v.name)}`; let g = tail(v.name) && groups.at(-1)?.key === key ? groups.at(-1) : null; if (!g) groups.push((g = { key, id: v.id, x, name: cap(v.known ? head(v.name) : x?.name || head(v.name)), voices: [], index: groups.length, hop: 0, mute: 0 })); g.voices.push(v.index); }
      const groupOf = v => groups.find(g => g.voices.includes(v));
      // Who plays, and what they play. mute: 1 when a player rests or a place is left out, and on the way there less.
      const spots = segmentsOf(piece, score).map(p => ({ ...p, text: p.listen, mute: 0 })), placeAt = t => Math.max(0, spots.findLastIndex(p => p.at <= t + .001)), nth = voices.map((v, i) => voices.slice(0, i).filter(q => q.id === v.id).length);
      const choice = new Choice({ score: piece?.id ?? OWN, players: groups.map(g => ({ name: groups.length > 8 ? brief(g.name) : g.name.replace(/^Natural (.)/, (_, c) => c.toUpperCase()), section: g.x?.section, voices: g.voices.map(v => [g.id, nth[v], nth[v]]) })), places: spots, toggle: () => toggle(), changed: (kind, quiet) => chose(kind, quiet), opened: () => !st.show && idle(), practice: piece && (part => open({ scene: 'practice', arg: `play-${part}` })) });
      /** The choice as the music knows it, and the stretches of the music that one hears. */
      const wish = () => ({ segments: spots, who: choice.who.size ? new Set([...choice.who].flatMap(i => groups[i].voices)) : null, where: choice.where }), plan = () => rehearse(score, { ...wish(), count: false }); let heard_ = plan();
      /** How silent a note is, 0 to 1. */
      const hush = (t, e) => Math.max(ease(t.g.mute), spots.length ? ease(spots[placeAt(e.start)].mute) : 0);

      // The tracks. Each one has its own floor with five lines and its clef. They stand still, and so all of them together are one mesh and one set of lines.
      const tracks = voices.map(v => { const x = lib.get(v.id), mine = events.filter(e => e.voice === v.index), wr = reading(v, x), line = CLEFS[v.clef], line2 = CLEFS[wr?.clef || v.clef], [lo, hi] = stairs[v.index], look = v.drums ? M.copper : TINT[x?.section] || M.grey; return { v, wr, pos: e => e.step - line, pos2: e => (wr ? e.step - wr.steps - line2 : e.step - line), lo, deep: (hi - lo) * H, look: look.tone + 2 * (look.accent || 0) /* see kit.paint() */, g: groupOf(v.index), first: Math.min(...mine.map(e => e.note)), high: mine.reduce((a, e) => (e.note > a.note ? e : a)) }; });
      const floors = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(.5, .5, 0), null, tracks.length), staves = new Links([], 'ink', print({ width: .8 + .12 * Q, alpha: Math.min(.8, .12 + .2 * Q) })), clefs = new Links([], 'ink', print({ width: .9 + .25 * Q })); floors.frustumCulled = false; Object.assign(floors.userData, { eachId: true, tone: .95, cast: false }); root.add(floors, staves, clefs);

      // What goes by hangs in one group: a step of the music moves this group and nothing else. The notes near the gate have a seat in one mesh, see passing.js, and the shader makes them thinner behind the gate.
      const flow = new T.Group(), RUN = [0, 1, 2], paced = paceOf(voices.map(v => [...new Set(events.filter(e => e.voice === v.index).map(e => e.start))].sort((a, b) => a - b)), SEE.apart, SEE.pace), notes = [...events].sort((a, b) => a.start - b.start), passing = new Passing(notes, most(notes, 2600 / paced /* the seconds on a very wide screen */)), bodies = new T.InstancedMesh(prism(), null, passing.who.length), looks = new T.InstancedBufferAttribute(new Float32Array(passing.who.length), 1), beats_ = new Links([], 'ink', print({ width: .8 + .12 * Q, alpha: Math.min(.8, .12 + .2 * Q), run: RUN })), more = new Links([], 'ghost', print({ hidden: .3, run: RUN })), cuts = new Links([], 'ink', print({ width: 2.6, hidden: .5, run: RUN })); // cuts: where something is left out
      bodies.geometry.setAttribute('aTone', looks); bodies.frustumCulled = false; Object.assign(bodies.userData, { eachId: true, idSpan: passing.who.length, notes: true, tone: 0, grain: [1, 0, 0], loose: true, run: RUN }); flow.add(bodies, beats_, more, cuts); root.add(flow);

      /** What a model covers on the screen in the usual view, from the place where it stands, in its own units. edge: how far it reaches to the tracks, whose edge leans. */
      const outline = (node, mid, low) => {
        const c = Math.cos(AZ), s = Math.sin(AZ), p = Math.cos(ISO), up = Math.sin(ISO), f = { l: 0, r: 0, t: 0, b: 0, edge: 0 }, q = V(0, 0, 0), m = new T.Matrix4(); node.updateMatrixWorld(true);
        node.traverse(o => { if (o.isMesh && !o.isLinks) for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) { if (o.isInstancedMesh) o.getMatrixAt(k, m).premultiply(o.matrixWorld); else m.copy(o.matrixWorld); const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { q.fromBufferAttribute(a, i).applyMatrix4(m); const x = q.x - mid.x, z = q.z - mid.z, u = x * c - z * s, v = (x * s + z * c) * p - (q.y - low) * up; f.l = Math.min(f.l, u); f.r = Math.max(f.r, u); f.t = Math.min(f.t, v); f.b = Math.max(f.b, v); f.edge = Math.max(f.edge, u + v * s / (c * p)); } } }); return f;
      };
      // The models at the heads of the tracks. All are about as large as each other, and a double bass is still larger than a flute.
      for (const g of groups) { const m = smallOf(small, kit, g.id); let node; try { node = group(kit.pack(Object.assign(m, { one: true }))); } catch { node = group(m); } const b = new T.Box3().setFromObject(node), z = b.getSize(V(0, 0, 0)); g.mid = b.getCenter(V(0, 0, 0)); g.low = b.min.y; g.size = z; g.grow = clamp(Math.max(z.x, z.y, z.z, .05) ** .25 / .9, .8, many ? 1.1 : 1.35); g.model = node; g.seen = outline(node, g.mid, g.low); node.traverse(q => { if (q.isMesh) Object.assign(q.userData, { player: g.index, cast: false }); }); /* his shadow would fall on the clef */ g.holder = group(node); root.add(g.holder); }

      // The gate: a frame that the music goes through.
      const gate = new Links([], 'ink', { width: 2.8, edgeWidth: .7, hidden: .3 }), system = new Links([], 'ink', print({ width: 1.4 })), pull = new Links([], 'assembly', { hidden: .2 }); root.add(gate, system, pull); const ends = [0, 1].map(() => box(.001, .001, .001, { cast: false })); root.add(...ends); // two grains that nobody sees: the view from above fits the bodies on the screen, and these stand where the names end
      const hands = tracks.filter(t => t.g.voices.length > 1 && tail(t.v.name)), far = () => (phone && st.above == null ? 0 : Math.max(0, ...hands.map(t => .4 + .42 * P.letter * tail(t.v.name).length))); let back = 0, front = 0, tall = 1, beside = [], left = -4, over = [0, 0]; // the edges of the drawing, the tallest body, what stands at their left, where the names begin, and what the MetroGnome and the title take from a view from above: pixels at the left and at the top
      const wide_ = l => [...l].reduce((n, c) => n + (/[mwMW]/.test(c) ? 1.05 : /[ iljtI.()-]/.test(c) ? .44 : /[A-Z]/.test(c) ? .86 : .66), 0) /* how wide a line is, in letters, in the widest type of all styles */, half = n => { const at = [...n.matchAll(/ /g)].map(m => m.index); if (!at.length) return n; const k = at.reduce((p, q) => (Math.abs(q - n.length / 2) < Math.abs(p - n.length / 2) ? q : p)); return `${n.slice(0, k)}\n${n.slice(k + 1)}`; };
      for (const g of groups) { g.sign = groups.length > (phone ? 8 : 11) ? brief(g.name) : g.name.replace(/^Natural (.)/, (_, c) => c.toUpperCase()); if (groups.length <= (phone ? 6 : 7) && g.sign.length > (phone ? 9 : 14)) g.sign = / in [A-G]\b/.test(g.sign) ? g.sign.replace(/ (?=in [A-G]\b)/, '\n') : half(g.sign); g.lines = g.sign.split('\n').length; g.wide = Math.max(...g.sign.split('\n').map(wide_)); } // the sign on the ground is short: the model beside it shows that the horn has no valves, and the list has the whole name
      const heightOf = (t, e, open = st.t) => { const up = 1 - .9 * hush(t, e); if (t.v.drums) return LOW * 1.5 * mix(.3, 1, ease(open)) * up; return Math.max(.03, (LOW + (e.note - t.first + (t.wr ? -t.wr.shift * st.r : 0)) * RISE) * mix(.16, 1, ease(open)) * up); }, held_ = e => { const i = placeAt(e.start), next = spots[i + 1]; return next && choice.sounds(i) && !choice.sounds(i + 1) ? Math.max(.1, Math.min(e.long, next.at + score.beat - e.start)) : e.long; } /* a note that is held over the edge ends one beat after it */, longOf = (t, e) => (t.v.drums ? Math.min(e.long * P.pace * .62, 2.4 * H) : Math.max(.07, held_(e) * P.pace - .06)) /* a stroke on a drum has a beginning and no length */, thick = e => mix(.5, 2.1, clamp((e.force - .3) / .62, 0, 1)) * H * (1 - .62 * hush(trackOf(e), e)) /* who is silent is a thin thread: one sees it from above too */, stands = (t, e) => mix(t.pos(e), t.pos2(e), st.r) * H;

      /** What is in one seat, or nothing. */
      function seat(i) { const e = passing.who[i], t = e && tracks[e.voice]; if (e) { o.position.set(e.start * P.pace, TOP, t.z - stands(t, e)); o.scale.set(longOf(t, e), heightOf(t, e), thick(e)); looks.array[i] = t.look; } else { o.position.set(1e6, 0, 0); o.scale.setScalar(1); } /* far beyond the end. A size of 0 has no direction, and a graphics card may paint anything for that */ o.updateMatrix(); bodies.setMatrixAt(i, o.matrix); }
      /** Second x is at the gate. all: also the notes that were there already have a new form. */
      function go(x, all) {
        if (x === st.x && !all) return; st.x = x; flow.position.x = P.gate - x * P.pace; const fresh = passing.move(x, (P.gate - P.clef) / P.pace, (P.end - P.gate) / P.pace); if (all) fresh.push(...passing.seats.values());
        if (fresh.length) { let a = Infinity, z = 0; for (const i of fresh) { seat(i); a = Math.min(a, i); z = Math.max(z, i + 1); } for (const [q, n] of [[bodies.instanceMatrix, 16], [looks, 1]]) { q.addUpdateRange(a * n, (z - a) * n); q.needsUpdate = true; } bodies.count = passing.who.findLastIndex(Boolean) + 1; } rules(all); eng.touch();
      }
      // A mark for the pitch is a line on the body of its note, a step of the staff lower where the pitch is low. It is dark and has a light edge, so one sees it on a dark body too. Only a piece that has marks has this drawing.
      const from_ = e => notes.findLast(n => n.voice === e.voice && n.slur && Math.abs(n.start + n.long - e.start) < .01) /* the note before it in its slur */, bends = notes.filter(e => e.marks).map(e => [e, e.marks.some(m => m.mark === 'slide') && from_(e)]), curves = bends.length ? new Links([], 'ink', Object.defineProperty(print({ width: 6.4, edgeWidth: 1.8, run: RUN }), 'edge', { enumerable: true, get: () => { const s = eng.style; return (s?.scheme === 'dark' ? s.css.ink : s?.css.paper) || '#fff'; } })) : null; if (curves) flow.add(curves);
      const bent = (from, to) => { const k = 6 / P.scale, [dx, dy, dz] = st.above != null ? [0, k, 0] : [k * Math.sin(ISO) * Math.sin(AZ), k * Math.cos(ISO), k * Math.sin(ISO) * Math.cos(AZ)] /* six pixels nearer to the viewer, or the body would hide half of the line */; return bends.flatMap(([e, last]) => {
        const t = tracks[e.voice], least = 11 / P.scale /* pixels */, on = (e, x, low = 0) => [e.start * P.pace + x + dx, TOP + heightOf(t, e) + dy, t.z - stands(t, e) + 1.5 * low * H + dz]; if (e.start > to || e.start + e.long < from || hush(t, e) > .5) return [];
        const line = lineOf(last ? e.marks.filter(m => m.mark !== 'slide') : e.marks, e.long, longOf(t, e), least, e.id).map(([x, low]) => on(e, x, low)), size = last && longOf(t, last); return [last ? [on(last, Math.max(.55 * size, size - least)), on(last, size), ...line] : line];
      }); };
      /** The lines that go by with the notes: the bars, the short lines for notes outside the staff, and where the sounding notes were. They are made for a stretch of the music at a time. */
      function rules(all) {
        const before = (P.gate - P.clef) / P.pace, after = (P.end - P.gate) / P.pace, step = Math.max(1, after / 2), k = Math.floor(st.x / step); if (k === st.part && !all) return; st.part = k; const from = k * step - before - .5, to = (k + 1) * step + after + .5, y = TOP + .004, y2 = TOP + .008, L = P.pace;
        const at = [...bars.slice(1).filter(b => b.at > from && b.at < to).map(b => b.at * L - .09), ...(length < to ? [length * L + .23, length * L + .13] : [])]; beats_.set(tracks.flatMap(t => at.map(q => [[q, y, t.z], [q, y, t.z - 8 * H]]))); curves?.set(bent(from, to));
        const out = []; for (const e of notes) { if (e.start > to) break; if (e.start + e.long < from) continue; const t = tracks[e.voice], a = e.start * L; if (st.r < .02 || st.r > .98) { const q = Math.round(stands(t, e) / H), p = a - .06, b = a + Math.min(.3, e.long * L) + .02; for (let n = 10; n <= q; n += 2) out.push([[p, y2, t.z - n * H], [b, y2, t.z - n * H]]); for (let n = -2; n >= q; n -= 2) out.push([[p, y2, t.z - n * H], [b, y2, t.z - n * H]]); } if (t.wr?.shift && st.r > .02) { const b = a + longOf(t, e), z = t.z - t.pos(e) * H, d = thick(e) / 2; out.push([[a, y2, z - d], [b, y2, z - d], [b, y2, z + d], [a, y2, z + d], [a, y2, z - d]]); } } more.set(out); cuts.set(spots.filter((p, i) => i && choice.sounds(i) !== choice.sounds(i - 1) && (st.show || Math.abs(p.at - st.at) > .05) /* or the gate stands there */ && p.at > from && p.at < to).map(p => [[p.at * L - .09, y2 + .012, back - .1], [p.at * L - .09, y2 + .012, front + .1]]));
      }
      /** The gate has the color of sound only while the music plays. Without motion the notes stand still, and it goes along. */
      function light() { const x = still ? X(st.at) : P.gate, y = tall + .35; gate.role = st.show ? 'sound' : 'ink'; gate.set([[[x, TOP, front + .15], [x, y, front + .15], [x, y, back - .15], [x, TOP, back - .15], [x, TOP, front + .15]]]); }

      /** The space between two players: in the first view all of them fit on the screen, and the end of the slider pulls them still further apart. */
      const room_ = e => { const k = ease(START); return (e < k ? mix(GAP[0], apart, e / k) : apart * (1 + .7 * (e - k) / (1 - k))) * Q ** .5; };
      /** Where the tracks stand when the slider is at t: [near, far] for each. It opens to both sides, so the middle stays where it is. */
      const tiers = t => { const gap = room_(ease(t)), of = [], front = (gap - room_(ease(START))) * (groups.length - 1) / 2; let z = front; for (const q of [...tracks].reverse()) { const near = tracks[q.v.index + 1]; if (near) z -= near.g === q.g ? GAP[0] * Q : gap; of[q.v.index] = [z, z - q.deep]; z -= q.deep; } return { of, gap, front, back: z }; };
      /** The players and their names beside the tracks, for so many pixels of a unit and a viewer at these angles. From clef to player and from player to name there is the same small gap in each row, so a wide organ does not push the others away. A tall player reaches up to the row behind, and there the name goes out of his way. box, word: what they cover, in units on the screen from the place of the origin. */
      function crew(scale, { of, gap }, az, pol) {
        const c = Math.cos(az), s = Math.sin(az), p = Math.cos(pol), up = Math.sin(pol), free = SEE.gap / scale, rows = groups.map(g => { const a = of[g.voices[0]][1], b = of[g.voices.at(-1)][0]; return { g, z: (a + b) / 2, deep: (b - a + gap) * c * p }; }), tall_ = Math.min(SEE.name / scale, ...rows.slice(1).map((r, i) => 1.92 * (r.z - rows[i].z) * c * p / (r.g.lines + rows[i].g.lines))), letter = tall_ / (c * p), wide = p * clamp(9 / scale / tall_, 1, 1.4) /* low letters are wide, and one can still read them */;
        const stand = r => { const { l, r: right, t, b, edge } = r.seen, k = r.k; r.x = -(free + edge * k) * c; const u = r.x * c - r.z * s, v = (r.x * s + r.z * c) * p; r.box = { l: u + l * k, r: u + right * k, t: v + t * k, b: v + b * k }; };
        rows.forEach((r, i) => {
          const { x, y, z } = r.g.size, { l, r: right, t, b } = r.seen = up < .1 ? { l: -x / 2, r: x / 2, t: -y / 2, b: y / 2, edge: x / 2 } /* from above it lies on its back */ : r.g.seen, most = clamp(1.15 * r.deep, 18 / scale, SEE.body / scale) * r.g.grow; r.k = Math.min(most / (b - t), 1.15 * most / (right - l), 1.1 * r.deep / (c * p) / (up < .1 ? y : z));
          for (let turn = 0; turn < 4; turn++) { stand(r); const over = Math.max(0, ...rows.slice(Math.max(0, i - 3), i).filter(q => q.box.l < r.box.r && q.box.r > r.box.l).map(q => q.box.b - r.box.t)); if (over < .3 / scale) break; r.k *= 1 - over / (r.box.b - r.box.t); } // no player stands before the one behind him
        });
        for (const r of rows) { const k = Math.min(...rows.filter(q => q.g.id === r.g.id).map(q => q.k)); if (k < r.k) { r.k = k; stand(r); } } // two violins are as large as each other
        rows.forEach((r, i) => {
          const w = r.g.wide * wide * letter, h = r.g.lines * 1.1 * letter / 2, z = (r.at = Math.max(r.z - Math.max(0, h - (r.box.b - (r.x * s + r.z * c) * p) / (c * p)) /* it ends where its player ends, or it would lie below the next one */, i ? rows[i - 1].at + .5 * letter * (r.g.lines + rows[i - 1].g.lines) : -Infinity)), right = l => (l - free + (z - h) * s) / c, line = (u, z) => ((u + z * s) / c * s + z * c) * p /* a name leans, so its upper edge is highest at the left */;
          r.end = right(r.box.l); for (const q of rows.slice(Math.max(0, i - 2), i + 5)) if (q !== r && q.box.t < line(r.box.l, z + h) && q.box.b > line(Math.min(q.box.l, r.box.l), z - h)) r.end = Math.min(r.end, right(q.box.l)); r.word = { l: (r.end - w) * c - (z + h) * s, r: r.end * c - (z - h) * s, t: ((r.end - w) * s + (z - h) * c) * p, b: (r.end * s + (z + h) * c) * p }; r.left = r.end - w;
        });
        return { rows, letter, wide };
      }
      /** The sizes along the tracks, for tracks that may be so long. lost: on a phone the tracks go on beyond the screen, and the last piece of the nearer ones is not beside a piece of the others. whole: up to there one sees all tracks. A piece that fits as a whole gets all of the room. c: how much of a unit along the track one sees. */
      function along(scale, long, c, lost = 0) { const one = scale * c, full = (long - P.clef) * one - SEE.zone - 12; P.scale = scale; P.gate = P.clef + SEE.zone / one; P.pace = Math.max(paced, Math.min(SEE.most, full / length)) / one; P.end = long + (lost && 2); P.whole = long - lost; RUN.splice(0, 3, P.clef, P.gate, P.end); }
      /** Everything in its place for the slider. */
      function place() {
        const e = ease(st.t), t = tiers(st.t), flat = st.above != null; ({ front, back } = t); const [r, b, top, gap = 0] = eng.inset || [0, 0, 0], az = flat ? 0 : AZ, pol = flat ? 0 : ISO; if (flat) { const scale = (eng.h - b - top - over[1]) / ((front - back + 1.6) * 1.06 + .4), { rows } = crew(scale, t, 0, 0); P.letter = 1; along(scale, clamp(((eng.w - r - gap - over[0]) / scale - .4) / 1.06 + Math.min(...rows.map(q => q.left)) - .4 - far(), P.clef + 6, longest(scale, 1)), 1); }
        const { rows, letter, wide } = crew(P.scale, t, az, pol); beside = rows; P.letter = letter; right.x = letter * wide; down.z = letter; tracks.forEach((q, i) => { [q.near, q.far] = t.of[i]; q.z = q.near + q.lo * H; });
        for (const { g, k, x, z, at, end, left } of rows) { kit.lie(g.model, false); Object.assign(g, { k, z, word: [end, at], left, x0: x }); g.model.scale.setScalar(k); g.model.position.set(-g.mid.x * k, -g.low * k, -g.mid.z * k); g.holder.position.set(x, 0, z); if (flat) kit.lie(g.model, true, Infinity, st.above); }
        tall = Math.max(...tracks.map(q => TOP + heightOf(q, q.high))); left = Math.min(...rows.map(q => q.left)); ends[0].position.set(left - .2 - over[0] / P.scale, 0, back - over[1] / P.scale); ends[1].position.set(P.end + far(), 0, front + 1.2);
        tracks.forEach((q, i) => { o.position.set(0, 0, (q.near + q.far) / 2); o.scale.set(P.end, TOP, q.deep); o.updateMatrix(); floors.setMatrixAt(i, o.matrix); }); floors.instanceMatrix.needsUpdate = true; floors.boundingBox = floors.boundingSphere = null;
        staves.set(tracks.flatMap(q => [0, 2, 4, 6, 8].map(p => [[.12, TOP + .004, q.z - p * H], [P.end - .12, TOP + .004, q.z - p * H]]))); keys(); system.set([[[0, TOP + .01, tracks.at(-1).z], [0, TOP + .01, tracks[0].z - 8 * H]]]); pull.set(e > .02 && tracks.length > 1 ? [[[P.end, TOP / 2, front], [P.end, TOP / 2, back]]] : []); go(st.x, true); light();
      }
      /** The clefs. */
      function keys() { clefs.set(tracks.flatMap(t => (CLEF[st.r > .5 && t.wr ? t.wr.clef : t.v.clef] || CLEF.treble).map(l => (l.length < 4 ? l.map(([a, b]) => V(a, 0, b)) : new T.CatmullRomCurve3(l.map(([a, b]) => V(a, 0, b)), false, 'centripetal').getPoints(l.length * 5)).map(p => [2 * H + .12 + p.x * H, TOP + .008, t.z - p.z * H])))); }

      // The view. The tracks fill the room that the title, the MetroGnome, the panel and the buttons leave, and they do not move while the music plays.
      const right = V(1, 0, 0), down = V(0, 0, 1), longest = (scale, c) => P.clef + (SEE.zone + 12 + length * SEE.most) / (scale * c), boss = leader({ eng, kit, still }), him = { x: 0, y: 0, high: 0, low: 0 /* he may not go below it */ }, his = [him, him] /* his places: in the usual view, and from above */, around = [{}, {}] /* and there, the room for his tower */; root.add(boss.node); boss.node.traverse(q => Object.assign(q.userData, { cast: false, loose: true })); // his shadow would fall on the score
      /** What stands at his left: his tower, and beside it the number that he counts. No name and no player has one of them behind it, and the number, which covers what is under its edge, touches none of their boxes. Where they come close to him, the tower stands nearer to him, and where that is not enough it is not there. On a phone the names can leave no room for the number beside him, and then it stands at the free place that is nearest to him. Returns { near, at } for him, see core/leader.js. */
      const NEAR = [0, .1, .2], closer = (q, flat, boxes) => { const [l, t, r, b] = flat ? FLAT.part : [0, 0, boss.wide, 1], own = { l: q.x + l * q.high, t: q.y + t * q.high, r: q.x + r * q.high, b: q.y + b * q.high }, ways = NEAR.map(near => { const tower = boss.behind(q.x, q.y, q.high, flat, near); return { near, tower, at: { x: Math.max(own.r, ...tower.map(b => b.r)) + 1 + SPOT[0] / 2, y: q.y + Math.max(q.high, SPOT[1]) / 2 } }; }); return company(ways, boxes, own, SPOT, { l: 4, t: him.y, r: eng.w - (eng.inset?.[0] ?? 0), b: him.low }, AIR); };
      /** The players, their names and the tracks as small boxes in pixels of the page, for a viewer at these angles. u, v: the place of the origin. real: with the names as wide as they are in the type of this style, and not as wide as they may be. */
      const full = (scale, u, v, az, pol, real) => {
        const c = Math.cos(az), s = Math.sin(az), p = Math.cos(pol), at = (x, z) => [u + scale * (x * c - z * s), v + scale * (x * s + z * c) * p], box = l => { const X = l.map(q => q[0]), Y = l.map(q => q[1]); return { l: Math.min(...X), r: Math.max(...X), t: Math.min(...Y), b: Math.max(...Y) }; };
        /** A strip of the floor from a to b, [x, z], and h deep to both sides, in n pieces: in a view that leans, one box would be much larger than the strip. */
        const strip = (a, b, h, n) => Array.from({ length: n }, (_, i) => box([i, i + 1].flatMap(k => [-h, h].map(d => at(mix(a[0], b[0], k / n), mix(a[1], b[1], k / n) + d)))));
        return [...beside.flatMap(({ g, x, z, k, seen, left, end, at: mid }) => { const [a, b] = at(x, z), e = k * scale; return [{ l: a + e * seen.l, r: a + e * seen.r, t: b + e * seen.t, b: b + e * seen.b }, ...(scale * Math.sqrt(right.x * P.letter * p) < TINY ? [] : strip([real ? end - right.x * Math.max(...g.sign.split('\n').map(signWide)) : left, mid], [end, mid], (real ? .42 : .55) * g.lines * P.letter, 6))]; }), ...(pol ? [...strip([0, back], [0, front], 0, 24), ...strip([0, back], [P.end, back], 0, 24)] : [box([at(0, back), at(P.end + far() /* the names of the hands */, front + 1.2 /* the numbers of the bars */)])])];
      };
      /** The width and the depth of a view from above, as the visitor has turned it. */
      const sides = ([w, d]) => (Math.abs(Math.sin(st.above)) > .5 ? [d, w] : [w, d]);
      /** His place in a view from above. On a phone the names stand at the left side too, and he takes the place that they leave. */
      function over_({ target: [x, , z], plan }) {
        if (!him.high) return void (around[1] = {}); const [r, b, top] = eng.inset || [0, 0, 0], [a, d] = sides(plan), turn = st.above, c = Math.cos(turn), s = Math.sin(turn), scale = 1 / eng.need({ height: d, aspect: a / d }), all = [scale, (eng.w - r) / 2 - scale * (x * c - z * s), (top + eng.h - b) / 2 - scale * (x * s + z * c), turn, 0];
        const q = phone ? { ...him, high: 0, ...spot(full(...all), { ...him, least: 24, edge: 4, part: FLAT.part }) } : him; his[1] = q; around[1] = { room: () => closer(q, 1, full(...all, true)) };
      }
      /** The view for a free room of w x h pixels, and with it all sizes. */
      function fits(w, h) {
        const [r, , top] = eng.inset || [0, 0, 0], x0 = (eng.w - r - w) / 2, { text, foot: menu } = taken(), open = Math.max(START, st.t), t = tiers(open), c_ = Math.cos(AZ), s_ = Math.sin(AZ), p = Math.cos(ISO), up = Math.sin(ISO), high = Math.max(...tracks.map(q => heightOf(q, q.high, open))) + .35, last = heightOf(tracks[0], tracks[0].high, open);
        him.x = text.length ? Math.min(...text.map(q => q.x)) : 16; him.y = phone ? top + 2 : Math.max(8, ...text.map(q => q.y + q.h + 8)); him.low = Math.min(top + h, ...menu.map(q => q.y)) - 6; him.high = Math.min(LARGE * clamp(h * .2, 48, phone ? 78 : 112), him.low - him.y); if (him.high < 36) him.high = 0; /* there is no room for him */ his[1] = him; over = phone ? [0, 0] : [him.x + him.high * boss.wide, him.y];
        if (st.above != null) { place(); const v = eng.above(), [a, d] = sides(v.plan); over_(v); return { target: v.target, plan: v.plan, height: d, aspect: a / d }; }
        const blocks = k => [...(phone ? [] : [...text, ...menu]), ...(him.high ? [{ x: him.x, y: him.y, w: him.high * boss.wide * k, h: him.high * k }] : [])].map(q => ({ l: q.x - x0, r: q.x + q.w - x0, t: q.y - top, b: q.y + q.h - top }));
        const thin = crew(.001, t, AZ, ISO).letter * c_ * p /* the height of the letters where the rows are as near as they can be: in a small room, large letters are worth more than long tracks */, foot = scale => t.front + 1.3 * SEE.name / (scale * c_ * p) /* below the numbers of the bars */, things = scale => { const u = (x, z) => (x * c_ - z * s_) * scale, v = (x, z, y = 0) => ((x * s_ + z * c_) * p - y * up) * scale, g = P.clef + SEE.zone / scale / c_, one = 60 / scale, big = b => ({ l: b.l * scale, r: b.r * scale, t: b.t * scale, b: b.b * scale }); return [...crew(scale, t, AZ, ISO).rows.flatMap(q => [big(q.box), big(q.word)]), { l: u(g, t.back), r: u(g, t.back) + 3, t: v(g, t.back - .15, high) - (phone ? 12 : 0) /* the line of its label */, b: v(g, t.back) }, ...Array.from({ length: 9 }, (_, i) => [{ l: u(i * one, t.back), r: u((i + 1) * one, t.back), t: v(i * one, t.back, last), b: v((i + 1) * one, t.back) }, { l: u(i * one, t.front), r: u((i + 1) * one, t.front), t: v(i * one, t.front), b: v((i + 1) * one, foot(scale)) }]).flat()]; };
        const room = { w: w - (phone ? 0 : Math.max(0, ...hands.map(q => 12 + .42 * tail(q.v.name).length * SEE.name / p))) /* the names of the hands */, h, az: AZ, pol: ISO, back: t.back, front: t.front, foot, music: P.clef + 1, long: scale => longest(scale, c_), things, bleed: phone, gap: phone ? 6 : 12, worth: scale => Math.min(1, scale * thin / 8) }, usual = him.high ? largest({ ...room, blocks: blocks(1 / LARGE) })?.scale ?? 0 : 0 /* beside him as he is elsewhere */, f = (usual && largest({ ...room, blocks: blocks(1), least: usual * .9 })) || largest({ ...room, blocks: blocks(1) }) || largest(room); if (!f) return void place(); // the notes do not pay for his size with more than a tenth of theirs
        along(f.scale, f.long, c_, phone ? (t.front - t.back) * s_ / c_ : 0); place(); count(); around[0] = { room: () => closer(him, 0, full(f.scale, x0 + f.x, top + f.y, AZ, ISO, true)) }; const cx = (w / 2 - f.x) / f.scale, cy = (f.y - h / 2) / f.scale, a = [c_, 0, -s_], b = [-s_ * p, up, -c_ * p]; return { target: a.map((q, i) => q * cx + b[i] * cy), height: h / f.scale, aspect: w / h };
      }
      const framed = az => kit.framing([new T.Box3(V(left, 0, back - .1), V(P.end + far(), .3, front + P.letter)), new T.Box3(V(left / 2, 0, back), V(P.end, tall + .2, front))], az, ISO, [.4, .5, .5]), aim = az => (Math.abs(az - AZ) < 1e-3 ? { ...eng.view, target: eng.view.target.toArray() } : framed(az)), wall = new ResizeObserver(() => { if (!live()) return; eng.fit(); calls.replan(); }); wall.observe(document.getElementById('head')); // the words below the title can get another line

      /** A long piece has a row with the names of its places. */
      const chapters = piece?.lasts && spots.length ? new Chapters({ places: spots, length, toggle: () => toggle(), seek: t => seek(t), still }) : null, bar = turns(chapters ? [heading, ...spots.map(p => p.text)] : []); st.words = spots;

      // What the visitor sees and hears.
      // What sounds has the color of sound, the note and its player. What the pointer, the caret or a click chose has only a mark.
      const trackOf = e => tracks[e.voice], here = e => passing.seats.has(e), chosen = () => [...new Set([st.hover?.event, st.caret, s.mark].filter(e => e && tracks[e.voice]))], heard = () => new Set([...st.on, ...st.rung.keys()]);
      function glow() {
        if (!live()) return; const loud = [...heard()], marked = chosen(), out = marked.filter(here).map(e => { const i = bodies.userData.id + passing.seats.get(e) + 1; return [i, i + 1]; }), who = new Set(); if (st.hover?.player != null) who.add(groups[st.hover.player]); if (st.hover?.reads) who.add(st.hover.reads);
        eng.sounds([...loud.filter(here).map(e => ({ mesh: bodies, at: passing.seats.get(e), n: 1 })), ...new Set(loud.map(e => groupOf(e.voice).model))]);
        for (const g of who) for (const [a, z] of eng.idsOf(g.model)) out.push([a + 1, z + 1]); eng.glow(out.sort((a, b) => a[0] - b[0])); under(area.value === abc ? [...new Set([...marked, ...loud])].map(e => e.text) : [] /* a letter is new, and the places are of the old text */, !st.on.size && marked.length > 0); sheet.ring([...st.rung.keys()]);
      }
      const hears = g => choice.plays(g.index), name = (e, t = trackOf(e)) => (t.v.drums ? cap(drumName(e.note, t.v.id)) : pretty(spell(e.note, e.step))), about = e => { const t = trackOf(e), w = t.wr?.shift && !t.v.drums ? ` The player reads ${pretty(spell(e.note - t.wr.shift, e.step - t.wr.steps))}.` : '', hole = e.harp && holeOf(e.note, e.harp); return `${cap(lengthName(e.whole))}, ${loud(e.force)}. ${t.g.name}${hole ? `, ${breathe(hole)}` : ''}.${moves(e.marks, !!from_(e))}${w}`; };
      const tell = e => { const b = bars.findLast(b => b.at <= e.start + .001); said.textContent = `${name(e)}: ${about(e)}${b ? ` ${barName(b)}.` : ''}`; };
      const idle = () => {
        const { open } = choice, tap = phone ? 'tap' : 'click'; let text = open && !choice[open].size ? (open === 'who' ? `${press} who plays, here or in the drawing. You can choose several.` : `${press} what you want to hear. You can choose several.`) : choice.any ? choice.sentence({ seconds: time(heard_.blocks) - time(heard_.blocks, next(0, mine_(), bars) ?? 0) /* without the rests before the first note of who plays */, rests: heard_.passed.map(i => spots[i].name) }) : chapters && st.at > 0 ? wordsAt(st.words, st.at) /* who rests in the middle can read on */ : ''; bar.say(text || heading);
        said.textContent = text || `${lasting(length)}${voices.length > 1 ? `, ${groups.length} player${groups.length > 1 ? 's' : ''}` : ''}. Press Play, or ${tap} ${chapters ? 'a place, ' : ''}a note or the ground.`;
      };

      /** One note alone, because the visitor clicked it. */
      const ring = e => { s.mark = e; const t = trackOf(e), dur = Math.max(.25, Math.min(3, e.dur)); sound.play(soundOf(e, seats), e.note, { dur, force: e.force, gain: e.sound ? .5 : 1 /* as on the page of the instrument */ }); clearTimeout(st.rung.get(e)); st.rung.set(e, setTimeout(() => { st.rung.delete(e); glow(); }, Math.max(.4, dur) * 1000)); t.g.hop = 1; tell(e); st.said = null; st.free = performance.now() + toRead(said.textContent) * 1000; glow(); };
      /** The words beside the music. What the visitor asked about a note stays until it is read. After a jump the music is back so soon that nobody could read that the instruments load. */
      const sounding = () => { const now = performance.now(), counts = boss.counting /* first, because the ear goes on meanwhile */, { coming, blocks: [block] } = st.show, waiting = st.show.waiting && !coming; st.waits = waiting ? st.waits ?? now : null; if (block !== st.block) { st.block = block; st.words = words(st.show.time(), st.show); } /* the words are about the music that runs: who is pressed meanwhile comes later */ if (now < st.free || (waiting && now < st.waits + 600)) return; const text = waiting ? 'The instruments load\u2026' : counts ? boss.says ?? st.counts : choice.soon(coming, (coming?.at - st.show.line()) / s.speed, st.show.rests) ?? wordsAt(st.words, Math.max(st.show.time(), st.show.edge)); if (text !== st.said) { said.textContent = st.said = text; bar.say(text); } };
      /** The screen stays on: a phone that goes dark stops the music. */
      let lock = null; const awake = async () => { try { const l = await navigator.wakeLock?.request('screen'); if (st.show && !lock) lock = l; else l?.release(); } catch { /* the screen may sleep then */ } };
      /** The notes go from one second to another, for `st.move`. */
      const glide = (a, b) => sec => { const k = Math.min(1, sec / EARLY); return k < 1 ? mix(a, b, ease(k)) : null; };
      const seats = placesOf(voices, piece && bands.find(b => b.piece?.score === piece.id)); // before the press on Play, which must be quick
      const next = (t, ...more) => onward(heard_.blocks, t, ...more), mine_ = () => notes.filter(e => hears(groupOf(e.voice)));
      /** What one reads while the music plays: what there is to hear, or who plays. */
      const words = (from, { who, blocks } = { ...wish(), ...heard_ }) => (!who && (chapters || choice.what.size) ? guided(spots.filter(p => inside(blocks, p)), from, s.speed) : stretches(blocks, bars, from, (a, b) => { const on = during(events, a, b); return listed(groups.filter(g => g.voices.some(v => on.has(v) && (!who || who.has(v)))).map(g => g.name)) || 'silence'; }, s.speed));
      function start(from = 0, same, goes = boss.goes) { // same: it goes on where it is, only the speed or the players are new, so a picture that the visitor turned stays
        st.show?.stop(); st.on.clear(); s.mark = null; const was = !!st.show; from = same ? next(from) : next(from, mine_(), bars); if (from == null) { if (was) { st.show = null; stopped(); } return idle(); } /* nobody plays in what is chosen, and the words say it */
        shows(); const count = boss.begin(score, from, s.speed, seats, goes, wish()) /* ask also when the music only goes on: at a new speed his gestures get another size */, up = same && !count.says ? 0 : Math.max(EARLY, count.lead) /* the notes go to their places meanwhile */; st.at = from = count.from; st.counts = count.says; const x0 = st.x, x1 = count.says ? from : held(from), t0 = performance.now(); said.setAttribute('aria-live', 'off'); /* a screen reader must not talk over the music */ play.textContent = 'Pause'; choice.going(true); st.said = null; st.free = 0; chapters?.at(from); if (!lock) awake();
        st.show = perform(events, sound, { bars, place: seats, free: !piece?.own && !seats.steady, ...count, speed: s.speed, lead: up, on: e => { const g = groupOf(e.voice); st.on.add(e); g.hop = Math.max(g.hop, e.force); }, off: e => st.on.delete(e), change: glow, end: () => stop(true), cut: () => stop() });
        st.move = (same && !count.says) || still ? null : glide(x0, x1); st.since = t0; boss.follow(st.show); light(); rules(true); chapters?.go.show(true); if (wanted.on && roomy()) sheet.show(); if ((sheet.shown || chapters) && !same) fold(true); /* on a phone the text makes room */ sheet.run(st.show, from); if (!was) refresh(); eng.touch();
      }
      function stop(done) { if (!st.show) return; const now = st.show.time(); st.words = words(now); /* now they are about who is chosen */ st.show.stop(); st.show = null; stopped(done ? next(0) ?? 0 : Math.min(now, length), done); }
      /** No music plays any more, and the notes stand at second t. done: it was the end. */
      function stopped(t = st.at, done) { lock?.release().catch(() => {}); lock = null; chapters?.go.show(false); boss.follow(null, done); st.on.clear(); st.at = t; rules(true); chapters?.at(st.at); sheet.run(null, st.at); play.textContent = 'Play'; choice.going(false); said.setAttribute('aria-live', 'polite'); if (live()) { st.move = null; if (done && still) go(held(t)); else if (done && !choice.what.size) { st.since = performance.now(); st.move = out(); } else if (still) page(); else if (Math.abs(st.x - held(st.at)) > .05) { st.since = performance.now(); st.move = glide(st.x, held(st.at)); } /* who stops while the instruments load finds the notes of the place that he chose */ light(); glow(); idle(); refresh(); } }
      /** Where the notes stand when no music plays: second t is at the gate, and the first note stands a little before it. */
      const held = t => (t > 0 ? t : -REST);
      /** Without motion the pages turn: the one with the present second. */
      const page = () => { const was = Math.max(0, st.x), x = turned(bars, was, st.at, (P.whole - P.gate) / P.pace); if (Math.abs(x - was) > .001) go(held(x)); };
      /** After the end the last notes run out, and then the beginning comes in from the right. */
      const out = () => { const rest = (P.gate - P.clef) / P.pace, wide = (P.end - P.gate) / P.pace, { speed } = s; return sec => { const x = length + sec * speed, k = (sec - rest / speed) / 1.1; return x < length + rest ? x : k < 1 ? -REST - wide * (1 - k) ** 3 : null; }; };
      /** The visitor pulls the notes along the tracks, to look ahead and back. Nothing plays then. The labels come back when he rests. */
      const look = t => { st.at = clamp(t, 0, length); st.move = null; go(held(t < 0 ? 0 : st.at)); light(); sheet.at(st.at); if (chapters?.at(st.at)) { st.words = spots; idle(); } clearTimeout(look.due); look.due = setTimeout(() => live() && !st.show && refresh(), 250); };
      function grab({ x, y }) {
        if (st.show) return null; const p = floor(x, y); if (!p) return null; let way = null, dx = 0, dy = 0; const a = eng.project(V(0, 0, 0)), b = eng.project(V(1, 0, 0)), u = b.x - a.x, v = b.y - a.y, one = u * u + v * v;
        return (mx, my) => { if (way) return way(mx, my); dx += mx; dy += my; if (Math.hypot(dx, dy) < 6) return; const time = Math.abs(dx * u + dy * v) > Math.abs(dx * v - dy * u); way = time ? (mx, my) => { if (!st.show) look(st.at - (mx * u + my * v) / one / P.pace); } : (mx, my) => eng.carry(-mx, -my); if (time) refresh(); else eng.hand = true; way(dx, dy); };
      }
      /** The printed notes below the drawing. They go along with the music, and a click on a note plays from there. */
      let gone = false; const sheet = new Sheet({ score, parts: groups, lib, home: printed, rests: true, led: !!chapters, reads: s.reads, toggle: () => toggle(), seek: t => seek(t), read: on => { s.reads = switch_.checked = on; me.read(); }, moved: t => look(t), changed: on => { if (gone) return; s.notes = printed.checked = on; if (!on) fold(false); } });
      /** On a small phone the drawing would become too low beside the names of the places and the printed notes. There the notes wait until the visitor asks for them. */
      const roomy = () => !chapters || innerHeight >= (phone ? 700 : 480);
      const again = () => { if (st.show) start(st.show.time(), true, boss.goes && alike(st.show.who, wish().who) && choice.sounds(placeAt(st.at)) /* another choice was on its way: then he counts it in */); }, seek = t => { const k = placeAt(t); if (spots.length && !choice.sounds(k)) choice.press('what', [k], true); start(t); } /* who wants to hear a place that is left out takes it in */;
      /** Who rests is an empty shape, and his notes are thin lines. */
      const dress = () => { st.style = eng.style; for (const g of groups) empty(kit, g.model, !hears(g), eng.style?.scheme === 'dark'); if (live()) eng.index(); };
      /** What is left out, as the printed notes want to know it: [[from, to]]. */
      const marked = () => { sheet.only(choice.who.size ? choice.who : null, spots.flatMap((p, i) => (choice.sounds(i) ? [] : [[p.at, p.end]]))); chapters?.only(i => choice.sounds(i) && !heard_.passed.includes(i), heard_.blocks); };
      /** The visitor has chosen. What he sees is new at once. The music goes on with it at the end of a bar, or at once as long as it cannot wait. quiet: it starts at another place in the same moment. */
      const chose = (kind, quiet) => {
        heard_ = plan(); marked(); if (kind === 'who') dress();
        if (quiet) ; else if (st.show && !heard_.blocks.length) stop(); /* nobody plays there, and the words say it */ else if (st.show) { st.show.change(wish()); /* the words wait for the sound */ } else { const t = next(0) ?? 0; if (kind === 'what' && (next(st.at) !== st.at || st.at === 0 || spots.some(p => Math.abs(p.at - st.at) < .05))) { st.at = t; chapters?.at(t); sheet.at(t); if (still) go(held(t)); else { st.since = performance.now(); st.move = glide(st.x, held(t)); } light(); } idle(); } /* who rests at the beginning of a place goes to the first one that he hears */
        renew(); if (low()) fold(true); /* its bar says the choice */ if (!st.move && !(st.show && kind === 'who')) refresh(); /* or when the notes are there: the labels stay meanwhile. While the music plays there are none, and the names get pale by themselves */ eng.touch();
      }, low = () => side.classList.contains('low');
      /** The visitor pressed a player. The first one is heard at once. */
      const alone = i => { const first = !choice.who.size && !choice.open && !st.show; choice.press('who', [i]); if (first) start(st.at); };

      /** The MetroGnome stands on the page, below the words at its upper left corner. The engine calls this after each move of the camera. */
      const shows = () => (boss.node.visible = beats.on && !!his[+(st.above != null)].high), pin = () => { const up = Math.round(500 * (1 - clamp((eng.looks()[1] - .06) / (ISO - .06), 0, 1))) / 500 /* 1: the view is straight from above, and he is flat too. On the way there he turns with it */, at = k => mix(his[0][k], his[1][k], up); const n = around[+(up > .5)], type = `${eng.style.id} ${document.fonts.status}`; if (n.type !== type) Object.assign(n, { at: null, near: 0 }, n.room?.(), { type }); /* another style has wider letters */ boss.post(n.at); if (shows()) boss.stand(at('x'), at('y'), at('high'), up, n.near); };
      /** The notes that one sees get a new form. */
      const renew = () => go(st.x, true);
      function tick(dt) {
        let busy = false, fresh = false; const near = (v, to, rate) => (Math.abs(to - v) < .004 ? to : v + (to - v) * (1 - Math.exp(-dt * rate)));
        st.show?.look(); // before the drawing, so that a light is in the same picture
        const way = st.move?.((performance.now() - st.since) / 1000); if (st.move && way == null) { st.move = null; if (!st.show) { go(held(st.at)); refresh(); } }
        if (st.show) {
          st.at = clamp(st.show.time(), 0, length); sounding(); chapters?.at(st.at);
          if (still) { page(); light(); } else { const to = boss.counting ? st.at /* the first note waits at its place */ : Math.max(held(st.at), st.show.time(true)); if (way == null && st.show.rests && Math.abs(to - st.x) > .5) { st.since = performance.now(); st.move = glide(st.x, to); } /* between two stretches the next one comes */ go(way ?? (st.move ? st.x : to)); }
        } else if (way != null) go(way); boss.tick();
        for (const g of groups) { if (g.hop > .01) { g.hop = still ? 0 : g.hop * Math.exp(-dt * 7); g.holder.position.y = eng.flat ? 0 : .16 * g.hop; busy = true; } const to = hears(g) ? 0 : 1; if (g.mute !== to) { g.mute = still ? to : near(g.mute, to, 9); fresh = busy = true; } } spots.forEach((p, i) => { const to = choice.sounds(i) ? 0 : 1; if (p.mute !== to) { p.mute = still ? to : near(p.mute, to, 9); fresh = busy = true; } }); if (fresh) renew(); if (st.style !== eng.style) dress();
        const to = s.reads ? 1 : 0; if (st.r !== to) { st.r = still ? to : near(st.r, to, 4.5); renew(); keys(); busy = true; if (st.r === to) { place(); refresh(); } }
        if (busy) eng.touch();
      }

      // The pointer: a note sounds, the ground starts the music there, an instrument plays alone.
      const own = h => (h?.mesh === bodies && passing.who[h.index] ? { event: passing.who[h.index] } : h?.mesh.userData.player != null ? { player: h.mesh.userData.player } : null), thingAt = (x, y) => own(eng.pick(x, y)) || eng.around(x, y, phone ? 12 : 4).map(own).find(Boolean) || null; // a finger is thicker than a flute
      /** The place on the floor of the tracks, or null beside them. */
      function floor(x, y) { const p = eng.ground({ x, y }), way = eng.ctl.target.clone().sub(eng.cam.position); if (!p || Math.abs(way.y) < 1e-6) return null; p.addScaledVector(way, (TOP - p.y) / way.y); return p.x < 0 || p.x > P.end || p.z > front + .4 || p.z < back - .4 ? null : p; }
      function find(x, y) {
        const h = thingAt(x, y); if (h?.event) return { ...h, name: name(h.event), note: about(h.event), act: () => ring(h.event) };
        if (h) { const g = groups[h.player]; return { ...h, name: g.name, note: groups.length < 2 ? `${press} to play.` : choice.who.has(g.index) ? (choice.who.size > 1 ? `${press} to take this player out.` : `${press} to hear all players again.`) : choice.who.size ? `${press} to hear this player too.` : `${press} to hear this player alone.`, act: () => (groups.length < 2 ? toggle() : alone(g.index)) }; }
        const p = floor(x, y), t = p && st.x + (p.x - P.gate) / P.pace; if (!p || p.x < P.clef || t > length + .5) return null; const at = clamp(t, 0, length), b = bars.findLast(b => b.at <= at + .001); return { time: at, name: barName(b), note: spots.length && !choice.sounds(placeAt(at)) ? `Left out. ${press} to bring it back and play from here.` : `${press} to play from here.`, act: () => seek(at) };
      }
      function point(d) { d = d?.item || d; st.hover = d && (d.event || d.player != null || d.reads) ? d : null; if (!st.show) { if (d?.event) tell(d.event); else if (!d) idle(); } glow(); }
      const toggle = () => (st.show ? stop() : start(st.at));

      // The names of the players lie on the ground before their tracks, and small numbers count the bars.
      const one = bars.length > 1 ? bars.slice(1).map((b, i) => b.at - bars[i].at).sort((a, b) => a - b)[bars.length - 1 >> 1] : length; let every = 1;
      /** Which bars get a number, for the present size: they keep away from each other. */
      function count() { const want = [1, 2, 4, 5, 8, 10, 20, 40].find(n => n * one * P.pace * P.scale > (phone ? 30 : 38)) || 80; if (want !== every || !st.many) { every = want; st.many = true; if (live()) setTimeout(() => live() && refresh()); } }
      function signs() {
        const names = groups.map(g => ({ text: g.sign, at: () => V(g.word[0], .01, g.word[1] - g.lines * .56 * P.letter), right, down, w: g.wide, h: 1.13 * g.lines, big: 1, mid: true, align: 'end', one: true, soft: () => !hears(g) }));
        const rows = phone && st.above == null ? [] : hands.map(t => ({ text: cap(tail(t.v.name)), at: () => V(P.end + .3, .01, (t.near + t.far) / 2 - .5 * P.letter), right, down, w: 9, h: 1.1, big: .9, align: 'start', bare: true, one: true }));
        const first = bars.find(b => b.n), OUT = 'Left out', one_ = spots.length && !choice.sounds(0) ? OUT : `Bar ${first?.n}`, names_ = spots.map((p, i) => ({ at: p.at, long: p.end - p.at, name: choice.sounds(i) ? (chapters || choice.what.size ? p.name : '') : OUT })).slice(1).filter(p => p.name && p.long * P.pace > (wide_(p.name) + 1) * right.x) /* a name needs room before the next one */, free = (b, at, text) => b.at < at - .1 ? (at - b.at) * P.pace > 2 * right.x : (b.at - at) * P.pace > (wide_(text) + 1) * right.x, numbers = first ? [first, ...bars.filter(b => b.n > first.n && b.n % every === 0 && free(b, first.at, one_) && names_.every(p => free(b, p.at, p.name)))] : [], seen = Math.ceil((P.end - P.clef) / P.pace / (every * one)) + 3; // the first number says what they are, and the next one keeps away from it. Those that have gone by come back as the next ones
        const of = (i, x = P.clef - 1) => { const from = Math.max(0, numbers.findIndex(b => X(b.at) >= x)), k = from + ((i - from) % seen + seen) % seen; return numbers[k]; }, count_ = Math.min(seen, numbers.length);
        const near = x => clamp(Math.min((x - P.clef) / (P.gate - P.clef), (P.end - x) / 1.2), 0, 1), places_ = names_.map(p => { const w = wide_(p.name) * right.x; return { text: p.name, at: () => { const x = X(p.at); return x > P.clef && x + w < P.end ? V(x, .01, front + .25) : null; }, dim: () => Math.min(near(X(p.at)), near(X(p.at) + w)), right, down, w: wide_(p.name), h: 1.1, big: .92, align: 'start', bare: true, one: true }; }); // the name of a place comes with its music, when all of it has room beside the tracks
        return [...names, ...rows, ...places_, ...Array.from({ length: count_ }, (_, i) => ({ say: () => { const b = of(i); return !b ? '' : b === first ? one_ : String(b.n); }, at: () => { const b = of(i), x = b && X(b.at); return b && x > P.clef && x < P.end ? V(x, .01, front + .25) : null; }, dim: () => { const b = of(i); return near(b ? X(b.at) : 0); }, right, down, w: wide_(OUT), h: 1.1, big: .92, align: 'start', bare: true, one: true }))];
      }
      /** What the drawing means, in the words of the drawing: one long, one tall and one thick body. */
      function callouts() {
        const flat = st.above != null; if (st.show || st.move || (chapters && st.at > (next(0) ?? 0)) /* who rests in the middle of a long piece finds the same picture again */ || (flat && many)) return []; /* from above an orchestra fills the picture and its names stand at the edge: a line from a label would cross them, and the panel has the same buttons */ const sees = (P.whole - P.gate) / P.pace, top = (e, part = 0) => () => { const t = trackOf(e), x = X(e.start) + Math.max(part * longOf(t, e), Math.min(.4, longOf(t, e) / 2)); return here(e) && x > P.gate - .5 && x < P.end ? V(x, TOP + heightOf(t, e), t.z - stands(t, e)) : null; }, node = e => { const q = new T.Object3D(); q.userData.stands = [{ mesh: bodies, at: passing.seats.get(e), n: 1 }]; return q; }, out = flat ? [] /* its line would cross the words at the top or the music */ : [{ text: 'Play', sub: phone || s.reads ? '' : 'or press the space bar', at: () => V(still ? X(st.at) : P.gate, tall + .35, back - .15), also: () => (phone ? [V(still ? X(st.at) : P.gate, TOP, front + .15)] : []) /* there may be no room above the gate */, act: toggle, dir: -Math.PI / 2 }]; if (eng.h < 300 && !phone) return out.map(q => ({ n: 1, ...q })); // a phone on its side: more labels would stand on the names, and the panel has the same buttons
        if (s.reads && tracks.some(t => t.wr?.shift)) { for (const g of groups) { const t = tracks[g.voices[0]]; if (!t.wr?.shift) continue; out.push({ text: `${g.name}: reads ${wayName(t.wr.shift)} ${t.wr.shift < 0 ? 'higher' : 'lower'}`, sub: t.wr.key === 'C' ? '' : `Reads C, and ${pretty(t.wr.key)} sounds`, reads: g, node: g.model, at: () => V(g.x0, g.size.y * g.k, g.z), act: () => ring(notes.find(e => e.voice === t.v.index)) }); } }
        else {
          const at_ = e => (e.start - Math.max(0, st.x)) / sees /* its place in the window, 0 to 1 */, near_ = e => at_(e) >= 0 && at_(e) < (phone ? .6 : .95), open_ = events.filter(e => hears(groupOf(e.voice)) && (!spots.length || choice.sounds(placeAt(e.start))) && !trackOf(e).v.drums && near_(e)), pick = (f, not = []) => open_.filter(e => !not.includes(e) && !not.some(n => n.voice === e.voice && Math.abs(n.start - e.start) < sees * .12)).reduce((a, b) => (!a || f(b) > f(a) + 1e-6 ? b : a), null);
          if (open_.length > 3) { // the high one at the back, the loud one in front and the long one at the end, so that no line runs across the music
            const most = f => Math.max(1e-6, ...open_.map(f)), row_ = e => e.voice / voices.length, close = (e, z) => e && Math.abs(trackOf(e).z - stands(trackOf(e), e) - z) * eng.scale() * .57 < 170 /* so many pixels of music a line may cross on its way to the edge */, slim = e => +(longOf(trackOf(e), e) * eng.scale() < 8) /* the page sees no body that is thinner than this, and gives it no label */, L = most(e => e.long), T_ = most(e => heightOf(trackOf(e), e)), forces = open_.map(e => e.force);
            const high = T_ > 1.25 * Math.min(...open_.map(e => heightOf(trackOf(e), e))) && pick(e => heightOf(trackOf(e), e) / T_ - 1.2 * row_(e) - Math.abs(at_(e) - .55) * .3 - slim(e)), usual = open_.map(e => e.long).sort((a, b) => a - b)[open_.length >> 1], long_ = L > usual * 1.7 && pick(e => e.long / L + .5 * at_(e) + .3 * row_(e) - (many && at_(e) < .12 ? 1 : 0) /* its line would cross the first bar number */, high ? [high] : []), long = long_?.long > usual * 1.4 ? long_ : null, strong = Math.max(...forces) - Math.min(...forces) > .12 && pick(e => e.force + 1.2 * row_(e) - Math.abs(at_(e) - .45) * .3 - slim(e), [high, long].filter(Boolean));
            for (const [e, text, dir] of [[flat || !close(high, back) ? null : high /* from above nobody sees how tall it is */, 'Tall: a high note', -Math.PI / 2], [phone || !long || !(close(long, front) || at_(long) > .8) ? null : long, 'Long: a long note'], [phone || !close(strong, front) ? null : strong /* on a small picture a line to the middle crosses the music, so the words at the top say it */, 'Thick: a loud note', Math.PI * .4]]) if (e) out.push({ text, at: top(e, e === long ? .7 : 0), node: node(e), event: e, dir, act: () => ring(e) });
          }
          else { const n = events.filter(e => hears(groupOf(e.voice)) && near_(e)).reduce((a, b) => (!a || b.force - at_(b) > a.force - at_(a) ? b : a), null); if (n) out.push({ text: trackOf(n).v.drums ? 'Each body is one stroke' : 'Each body is one note', at: top(n), node: node(n), event: n, act: () => ring(n) }); } // drums alone, or a very short text
          if (groups.length > 1) { const any = choice.who.size, g = groups.at(-1); out.push({ text: any ? 'Hear all again' : 'Hear it alone', at: () => V(g.x0, g.size.y * g.k * .8, g.z), node: g.model, player: g.index, dir: Math.PI * .7, act: () => (any ? choice.set('who', new Set()) : alone(g.index)) }); }
        }
        return out.map((q, i) => ({ n: i + 1, ...q }));
      }

      // Who plays and what they play, beside the drawing. Whose name one points at has a light in the drawing.
      for (const b of choice.picks) if (b.kind === 'who' && b.list?.length === 1) { b.onpointerenter = () => point({ player: b.list[0] }); b.onpointerleave = () => point(null); }
      function row() { asks.replaceChildren(choice.box); const list = [...new Map(groups.filter(g => g.x).map(g => [g.id, g])).values()]; about_.replaceChildren('Read about: ', ...list.flatMap((g, i) => [i ? ', ' : '', button(g.x.name, () => open({ scene: 'field', arg: g.id }), 'door')]), '.'); about_.hidden = !list.length; }
      /** What the players read, and why. */
      function explain() {
        const list = tracks.filter(t => t.wr?.shift && t.g.voices[0] === t.v.index), sizes = t => t.wr.key !== 'C' || /horn/.test(t.v.id) /* a horn in C is one of many horns */, keyed = list.filter(sizes), octave = list.filter(t => !sizes(t)); signs = marksIn(events); why.hidden = !s.reads; if (why.hidden) return; const names = l => l.map(t => t.g.name).filter((n, i, a) => a.indexOf(n) === i).join(', ');
        why.replaceChildren(...(list.length ? [el('p', {}, 'The bodies move to the notes that the players read. The dashed frames stay where the notes sound.')] : []),
          ...signs.map(mark => el('p', {}, el('b', {}, `${MEAN[mark][0]}. `), MEAN[mark][1])),
          ...(keyed.length ? [el('p', {}, el('b', {}, `${names(keyed)}. `), 'These instruments come in several sizes, or once had tubes that a player could change. The same written note always has the same fingering, so a player can take another size at once. The writer of the notes moves them instead. ', cite(TRANSPOSE))] : []),
          ...(octave.length ? [el('p', {}, el('b', {}, `${names(octave)}. `), 'Their notes are written an octave away from the sound. Without that they would need many extra lines above or below the staff. ', cite(TRANSPOSE))] : []));
      }

      const key = e => { if (e.key !== ' ' || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY|A)$/.test(e.target.tagName) || !live()) return; e.preventDefault(); toggle(); }, away = () => { if (document.hidden) stop(); }; addEventListener('keydown', key); document.addEventListener('visibilitychange', away); // in a tab that nobody sees the clock of the page runs too slowly for music
      place(); c = {
        root, title: heading, below: chapters?.box, get folded() { return chapters || choice.any ? bar.box : undefined; }, caption: `${piece ? (piece.own ? `${piece.bars}, written for this page.` : `${piece.bars}, ${yearText(piece.year, piece.about)}.`) : 'Your own notes.'}${phone ? ' A tall note is high, and a thick one is loud. Tap one to hear it.' : ''}`, start: START, credits: [...(piece && !piece.own ? [{ what: 'Notes', text: piece.source, url: piece.url, ...(LICENSE[piece.license] && { licence: piece.license, licenceUrl: LICENSE[piece.license] }) }] : []), ...credits([READER, ABC, TRANSPOSE])],
        view: { target: [0, 0, 0], height: 30, aspect: 2 /* the text beside it gets only the room that it needs, and the music gets the rest */, az: AZ, pol: ISO }, fits, get radius() { const { height, aspect } = framed(AZ); return .65 * Math.hypot(height, height * aspect); }, aim: az => aim(az).target, size: aim, entire: true, pin, grab,
        explode: t => { st.t = t; if (live()) eng.fit(); else place(); }, callouts, signs, find, point, tick, get rests() { return !st.show && !st.move; }, /* only the music moves something */ hint: d => (d.event ? `${press} to hear it.` : ' ') /* the other notes say themselves what a click does */,
        plan: (on, az = 0) => { st.above = on ? az : null; place(); if (on && eng.view?.plan) over_({ target: eng.view.target.toArray(), plan: eng.view.plan }); }, // from above an instrument lies on its back
        end() { stop(); gone = true; choice.end(); for (const g of groups) empty(kit, g.model, false); wall.disconnect(); clearTimeout(look.due); sheet.close(); for (const t of st.rung.values()) clearTimeout(t); removeEventListener('keydown', key); document.removeEventListener('visibilitychange', away); if (s.now === me) { s.now = null; under([]); /* the marks belong to the page, and would keep the text of a scene that is gone */ } },
      };
      const at_ = i => (i == null ? null : events.find(e => i >= e.text[0] && i <= e.text[1] && (i < e.text[1] || !events.some(q => q.text[0] === i))) || null); // the note at a place of the text
      const me = {
        content: c, toggle, stop, again, glow, roomy, lead: () => { const counts = boss.counting; shows(); if (counts) start(st.at); /* without him nobody counts */ else st.show?.change(wish()); /* and he counts the next places in, or not */ eng.touch(); }, read: () => { explain(); refresh(); sheet.asRead(s.reads); },
        print: on => { if (on) { wanted.on = true; sheet.show(); } else sheet.away(); },
        /** The visitor changed this note: it sounds. */
        hear(i) { const e = at_(i); if (e) ring(e); },
        /** The caret in the text stands on a note: it lights up. */
        caret(i) { const e = at_(i); if (e === st.caret) return; st.caret = e; s.mark = null; if (e && !st.show) tell(e); glow(); },
        /** The words beside the drawing, when it comes on the stage. */
        words() {
          row(); explain(); play.textContent = 'Play'; if (choice.any) { marked(); dress(); st.at = next(0) ?? 0; go(held(st.at), true); light(); chapters?.at(st.at); } /* he comes from the Stage with a choice */ idle(); says.textContent = score.warnings.slice(0, 3).join(' '); mutes([...new Set(groups.map(g => g.x).filter(Boolean))], sound).then(m => { if (m.size && s.now === me) says.append(` There is no sound of ${[...m].map(x => x.name).join(', ')} here, so you see these notes and do not hear them.`); }, () => {}); reads.hidden = !tracks.some(t => t.wr?.shift) && !marksIn(events).length;
          other.to = piece?.of ?? pieces.find(p => p.of && p.of === piece?.id)?.id; other.hidden = !other.to; other.textContent = piece?.of ? 'Only the beginning' : `The whole section, ${clock(byId.get(other.to)?.lasts ?? 0)}`;
          listen.replaceChildren(...(piece ? [el('p', { className: 'listen' }, piece.listen), ...(piece.left ? [el('p', { className: 'left' }, piece.left)] : []), ...(piece.respect ? [el('p', { className: 'left' }, `${piece.respect.text} `, el('a', { href: piece.respect.source[1], target: '_blank', rel: 'noopener' }, piece.respect.source[0]), '.')] : [])] : [el('p', { className: 'listen' }, 'Your own score. The address of this page holds its text, so you can send it to a friend.')]));
          source.replaceChildren(...(piece ? (piece.own ? ['Written for this page. You may use it freely.', ...piece.also.flatMap(([t, url]) => [' ', el('a', { href: url, target: '_blank', rel: 'noopener' }, t), '.'])] : [`Music: ${piece.composer}. Notes: `, el('a', { href: piece.url, target: '_blank', rel: 'noopener' }, piece.source), '. ', LICENSE[piece.license] ? el('a', { href: LICENSE[piece.license], target: '_blank', rel: 'noopener' }, piece.license) : piece.license, '.', ...piece.also.flatMap(([t, url]) => [' ', el('a', { href: url, target: '_blank', rel: 'noopener' }, t), '.'])]) : []));
        },
      };
      return me;
    }

    /** The notes begin below the names and the clefs: the open text shows them. */
    const toNotes = () => { const k = /^K:.*\n/m.exec(area.value); if (k && k.index + k[0].length < area.value.length) under([[k.index + k[0].length, k.index + k[0].length + 1]], true); under([]); }; editor.addEventListener('toggle', () => { toNotes(); s.now?.glow(); /* what sounds, or the note that the visitor chose */ });
    /** Reads the text and makes its drawing, or says what is wrong and returns null. */
    function make(abc, piece) {
      let score; try { score = parse(abc, { lib }); } catch (e) { console.warn(e); says.textContent = 'I cannot read this text.'; return null; }
      if (!score.events.length) { says.textContent = score.warnings[0] || 'There are no notes yet. Write some letters below the line K:.'; return null; }
      s.mark = null; if (piece) saw(piece.id); const d = draw(abc, score, piece); s.now?.stop(); s.now = d; d.words(); if (s.notes && (printed.checked = d.roomy())) d.print(true); return d.content;
    }
    const fill = t => { area.value = t; toNotes(); };
    sel.onchange = async () => {
      const id = sel.value; clearTimeout(typing); try { await need(byId.get(id)?.ids); const abc = id === OWN ? s.mine ?? STARTER : await load(id); if (sel.value !== id || !sel.isConnected) return; fill(abc); if (id === OWN) editor.open = true; /* what is wrong in it stands there too */ const c = make(abc, byId.get(id)); if (c) { rebuild(c); if (id === OWN) share(abc); else setArg(id); } } catch (e) { says.textContent = e.message; editor.open = true; }
    };
    let typing = 0, sent = 0;
    /** The text goes into the address, so that a link brings the same score. A long one has no link. */
    const share = async abc => { const my = ++sent; try { const a = await pack(abc); if (my === sent && sel.value === OWN) setArg(a.length <= LONG && abc.length <= LETTERS ? a : OWN); } catch { setArg(OWN); } };
    area.oninput = () => { under([]); s.mine = area.value; if (sel.value !== OWN) sel.value = OWN; clearTimeout(typing); typing = setTimeout(async () => { await need(); if (!area.isConnected) return; /* the visitor went to another page */ const c = make(area.value, null); if (c) { rebuild(c); share(area.value); s.now.hear(area.selectionStart); } else s.now?.stop(); }, WAIT); };
    const caret = () => { if (area.isConnected && document.activeElement === area) return s.now?.caret(area.selectionStart); document.removeEventListener('selectionchange', caret); if (area.isConnected) s.now?.caret(null); }; area.onfocus = () => { document.addEventListener('selectionchange', caret); caret(); }; area.onblur = caret; // only while the visitor is in the text

    // The first drawing: a piece by its name, or a text from the address.
    let first = byId.has(arg) ? arg : FIRST, abc = null, lost = ''; if (packed(arg)) { try { abc = await unpack(arg); first = OWN; } catch { lost = 'The link is damaged: a part of the score is missing. Here is another piece. '; setArg(FIRST); } } else if (arg === OWN) { first = OWN; abc = STARTER; } else if (arg && !byId.has(arg)) setArg(FIRST); // an address must name what the page shows
    sel.value = first; if (abc != null) { s.mine = abc; editor.open = true; } await need(byId.get(first)?.ids); abc ??= await load(first); fill(abc); let content = make(abc, byId.get(first)); if (!content) { const wrong = says.textContent; content = make(STARTER, null); says.textContent = wrong; } content.caption = lost + content.caption; // at the top, where a visitor looks for the score of a friend
    return content;
  },
};
