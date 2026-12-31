// Music that a visitor types (ABC notation) as a drawing that plays. Each voice is a track with its five staff lines, one behind the other as in a printed score, and time runs along it.
// A note is a solid body: as long as it lasts, as tall as it is high, as thick as it is loud. The slider takes the printed score apart: the bodies stand up, and the tracks move away to their players.
import { button, cite, credits, el, tag } from '../core/notes.js';
import { library } from '../core/library.js';
import { pretty } from '../core/music.js';
import { eraOfPiece } from '../core/ages.js';
import { M } from '../core/materials.js';
import { smalls, smallOf } from '../instruments/small/index.js';
import { during, listed, told, wordsAt } from '../core/pace.js';
import { CLEFS, drumName, lengthName, LETTERS, pack, packed, parse, reading, spell, unpack, wayName } from '../core/score.js';
import { perform } from '../sound/perform.js';
import { placesOf } from '../sound/places.js';
import { Sheet, wanted } from '../core/sheet.js';
import { leader, wanted as beats } from '../core/leader.js';

// SIDE: the time of a piece is about this long, on a wide screen and on a phone. DEEP: all tracks together are about this deep, so few voices get large ones. MORE: what a full orchestra gets on top of that, because its picture is wide and has room above and below. STEP: half the space between two staff lines, one step of the scale, in a full orchestra. GAP: between two tracks, closed and open; many tracks stand closer. SEMI: how much taller a body is for each half step.
const SIDE = [25, 18], DEEP = [22, 18], MORE = 5, STEP = .115, GAP = [.12, 1], SEMI = .072, TOP = .07, ISO = Math.acos(1 / Math.sqrt(3)), START = .75, WAIT = 450, LONG = 8000;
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
const CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/';
const AGE = [[1750, 'Before 1750'], [1830, '1750 to 1830'], [1900, '1830 to 1900'], [2000, 'After 1900'], [9999, 'Written for this page']];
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
  async build({ eng, kit, data, side, rebuild, refresh, fold, arg = '', setArg, open, sound, still }) {
    const { T, Links, box, at, group } = kit, V = (x, y, z) => new T.Vector3(x, y, z), [lib, small, { pieces }] = await Promise.all([library(data), smalls(), data('scores/index')]), byId = new Map(pieces.map(p => [p.id, p])), texts = new Map(); let bands = []; /* who plays the piece on the stage, and where they sit */ data('ensembles').then(d => { bands = d.items; }, () => {});
    const load = async id => { if (!texts.has(id)) { const r = await fetch(`data/scores/${id}.abc`); if (!r.ok) throw new Error(`The score did not load (${r.status}).`); texts.set(id, await r.text()); } return texts.get(id); };

    // The text panel. It stays while the drawings come and go.
    const s = { solo: null, reads: false, speed: 1, mark: null, mine: null, now: null, notes: false }; // solo: the player who sounds alone. mark: the note that the visitor chose. mine: the text of the visitor. now: the drawing that is shown. notes: the strip with the printed notes is there
    const sel = el('select', { id: 'piece' }), panel = el('div', { id: 'part-panel', className: 'parts plain score-text' }), said = el('p', { className: 'now', role: 'status' }), listen = el('div'), players = el('ul', { className: 'players' }), says = el('p', { className: 'says', role: 'status' }), why = el('div', { className: 'why', hidden: true }), source = el('p', { className: 'when' });
    for (const [i, [to, label]] of AGE.entries()) { const list = pieces.filter(p => (p.own ? i === AGE.length - 1 : p.year <= to && p.year > (AGE[i - 1]?.[0] ?? 0))); if (!list.length) continue; const g = el('optgroup', { label }); g.append(...list.map(p => el('option', { value: p.id }, p.own ? p.name : `${p.composer.split(' ').at(-1)}: ${p.name}`))); sel.append(g); }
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
      el('p', { className: 'howto' }, el('b', {}, 'C D E'), ' are notes, ', el('b', {}, 'c d e'), ' the same ones higher. ', el('b', {}, 'C,'), ' goes down an octave, and ', el('b', {}, "c'"), ' goes up. ', el('b', {}, 'C2'), ' lasts twice as long, ', el('b', {}, 'z'), ' is a rest, ', el('b', {}, '^F'), ' is F sharp and ', el('b', {}, '_B'), ' is B flat. ', el('b', {}, '[CEG]'), ' is a chord and ', el('b', {}, '|'), ' ends a bar. The name behind ', el('b', {}, 'V:'), ' chooses the instrument. ', cite(ABC)));
    const switch_ = el('input', { type: 'checkbox', id: 'reads', onchange: () => { s.reads = switch_.checked; s.now?.read(); } }), reads = el('div', { className: 'switch' }, switch_, el('label', { htmlFor: 'reads' }, 'Show what the players read'), why), printed = el('input', { type: 'checkbox', id: 'printed', onchange: () => { s.now?.print(printed.checked); fold(printed.checked); } }), notes = el('div', { className: 'switch' }, printed, el('label', { htmlFor: 'printed' }, 'Show the printed notes')), beater = el('input', { type: 'checkbox', id: 'beater', checked: beats.on, onchange: () => { beats.on = beater.checked; s.now?.lead(); } }), gnome = el('div', { className: 'switch' }, beater, el('label', { htmlFor: 'beater' }, 'The MetroGnome beats the time'));
    panel.append(el('section', { className: 'player' }, play, el('label', { htmlFor: 'speed' }, 'Speed'), speed, said), notes, ...(still ? [] : [gnome]) /* without motion he has nothing to show */, listen, el('h3', { className: 'tag' }, 'The players'), players, reads, editor, source); side.append(tag('piece', 'Piece'), sel, panel);

    /** The drawing of a text. piece: its record, or null for a score of the visitor. */
    function draw(abc, score, piece) {
      const { events, voices, bars } = score, root = Object.assign(new T.Group(), { userData: { era: eraOfPiece(piece?.id) || 3 } }), phone = eng.w <= 620, length = Math.max(...events.map(e => e.start + e.long)), many = voices.length > 8, press = phone ? 'Tap' : 'Click', EDGE = many ? 1.1 : 1.5, stairs = voices.map(v => { const p = events.filter(e => e.voice === v.index).map(e => e.step - CLEFS[v.clef]); return [Math.min(many ? -1 : -2, ...p) - EDGE, Math.max(many ? 9 : 10, ...p) + EDGE, v.high - v.low]; }),
        apart = Math.min(GAP[1], Math.max(.35, 6.5 / Math.max(1, voices.length - 1))), long_ = SIDE[+phone], deep_ = DEEP[+phone] + MORE * clamp((voices.length - 4) / 8, 0, 1), Q = clamp((deep_ - (voices.length - 1) * apart * .8) / (stairs.reduce((n, [a, b]) => n + b - a, 0) * STEP), 1, 3.4), H = STEP * Q, LEFT = .25 + 4.4 * H, K = clamp(long_ / length, .5, 2.4), RISE = Math.min(SEMI * Q, .62 * deep_ / Math.max(4, voices.length) / Math.max(6, ...stairs.map(q => q[2]))), LOW = .16 * Q, X = t => LEFT + t * K, end = X(length) + .35, o = new T.Object3D();
      /** Lines that lie on a floor: dark in each style, because the floors are light in each style. */
      const print = more => Object.defineProperty({ hidden: 0, ...more }, 'color', { enumerable: true, get: () => { const s = eng.style; return (s?.scheme === 'dark' ? s.css.paper : s?.css.ink) || '#000'; } });
      const st = { rung: new Map(), t: START, r: s.reads ? 1 : 0, at: 0, on: new Set(), hover: null, caret: null, show: null, above: null }; // t: the slider. r: from 0, the sounding notes, to 1, the written ones. at: the light, in seconds. above: the direction of a view from above. on: the events that sound. rung: the notes that a click made sound, with the timers that end their light
      let c; const live = () => eng.content === c;

      // The players: two hands, or the sounds of one machine, belong to one player with one model.
      const groups = []; for (const v of voices) { const x = lib.get(v.id), key = `${v.id}/${head(v.name)}`; let g = tail(v.name) && groups.at(-1)?.key === key ? groups.at(-1) : null; if (!g) groups.push((g = { key, id: v.id, x, name: cap(v.known ? head(v.name) : x?.name || head(v.name)), voices: [], index: groups.length, hop: 0, mute: 0 })); g.voices.push(v.index); }
      const groupOf = v => groups.find(g => g.voices.includes(v));

      // The tracks. Each one has its own floor with five lines, its clef, and one body for each note.
      const tracks = voices.map(v => {
        const x = lib.get(v.id), mine = events.filter(e => e.voice === v.index), wr = reading(v, x), line = CLEFS[v.clef], line2 = CLEFS[wr?.clef || v.clef], pos = e => e.step - line, pos2 = e => (wr ? e.step - wr.steps - line2 : pos(e));
        const [lo, hi] = stairs[v.index], deep = (hi - lo) * H, node = new T.Group(), look = v.drums ? M.copper : TINT[x?.section] || M.grey;
        const floor = at(box(end, TOP, deep, { tone: .95, cast: false }), end / 2, 0, -(hi + lo) / 2 * H); floor.userData.track = v.index;
        const bodies = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(.5, .5, 0), null, mine.length); bodies.frustumCulled = false; Object.assign(bodies.userData, { eachId: true, notes: v.index, tone: look.tone, accent: look.accent });
        const staff = [0, 2, 4, 6, 8].map(p => [[.12, TOP + .004, -p * H], [end - .12, TOP + .004, -p * H]]), barred = [...bars.slice(1).map(b => X(b.at) - .09), end - .12, end - .22], lines = new Links([...staff, ...barred.map(q => [[q, TOP + .004, 0], [q, TOP + .004, -8 * H]])], 'ink', print({ width: .8 + .12 * Q, alpha: Math.min(.8, .12 + .2 * Q) })), clef = new Links([], 'ink', print({ width: .9 + .25 * Q })), more = new Links([], 'ghost', print({ hidden: .3 }));
        node.add(floor, lines, clef, more, bodies); root.add(node); return { v, x, mine, wr, pos, pos2, lo, hi, deep, node, bodies, clef, more, g: groupOf(v.index), first: Math.min(...mine.map(e => e.note)) };
      });
      const slot = new Map(); for (const t of tracks) t.mine.forEach((e, i) => slot.set(e, { t, i }));

      // The models at the heads of the tracks. All are about as large as each other, and a double bass is still larger than a flute.
      for (const g of groups) { const m = smallOf(small, kit, g.id); let node; try { node = group(kit.pack(Object.assign(m, { one: true }))); } catch { node = group(m); } const b = new T.Box3().setFromObject(node), z = b.getSize(V(0, 0, 0)); g.mid = b.getCenter(V(0, 0, 0)); g.low = b.min.y; g.size = z; g.tall = 2.1 * Q ** .65 * Math.max(z.x, z.y, z.z, .05) ** .3; g.model = node; node.traverse(q => { if (q.isMesh) q.userData.player = g.index; }); g.holder = group(node); root.add(g.holder); }

      // The light that runs through time: a frame that the music goes through.
      const gate = new Links([], 'ink', { width: 2.8, edgeWidth: .7, hidden: .3 }), system = new Links([], 'ink', print({ width: 1.4 })), pull = new Links([], 'assembly', { hidden: .2 }); root.add(gate, system, pull); const ends = [0, 1].map(() => box(.001, .001, .001, { cast: false })); root.add(...ends); // two grains that nobody sees: the view from above fits the bodies on the screen, and these stand where the names end
      const far = end + Math.max(0, ...tracks.filter(t => t.g.voices.length > 1).map(t => .4 + .38 * (tail(t.v.name)?.length || 0))); let back = 0, front = 0, tall = 1, left = -4; // the sizes of the drawing: its edges, the tallest body, and where the names begin
      const LETTER = 1, wide_ = l => [...l].reduce((n, c) => n + (/[A-Z0-9mw]/.test(c) ? .7 : /[ fijlrt.()-]/.test(c) ? .36 : .56), 0) /* about how wide a line is, in letters */, half = n => { const at = [...n.matchAll(/ /g)].map(m => m.index); if (!at.length) return n; const k = at.reduce((p, q) => (Math.abs(q - n.length / 2) < Math.abs(p - n.length / 2) ? q : p)); return `${n.slice(0, k)}\n${n.slice(k + 1)}`; };
      for (const g of groups) { g.sign = g.name.replace(/^Natural (.)/, (_, c) => c.toUpperCase()); if (voices.length > (phone ? 8 : 12)) g.sign = g.sign.replace(/ in [A-G]( flat| sharp)?\b/, ''); if (g.sign.length > (phone ? (many ? 15 : 10) : voices.length > 12 ? 20 : 14)) g.sign = / in [A-G]\b/.test(g.sign) ? g.sign.replace(/ (?=in [A-G]\b)/, '\n') : half(g.sign); g.wide = LETTER * Math.max(...g.sign.split('\n').map(wide_)); } // the sign on the ground is short: the model beside it shows that the horn has no valves, and the list has the whole name
      const zOf = t => t.node.position.z, heightOf = (t, e) => { const up = 1 - .85 * ease(t.g.mute); if (t.v.drums) return LOW * 1.5 * mix(.3, 1, ease(st.t)) * up; return Math.max(.03, (LOW + (e.note - t.first + (t.wr ? -t.wr.shift * st.r : 0)) * RISE) * mix(.16, 1, ease(st.t)) * up); }, longOf = (t, e) => (t.v.drums ? Math.min(e.long * K * .62, 2.4 * H) : Math.max(.07, e.long * K - .06)) /* a stroke on a drum has a beginning and no length */, thick = e => mix(.5, 2.1, clamp((e.force - .3) / .62, 0, 1)) * H;
      /** Puts the bodies of one track where they belong. */
      function body(t) { t.mine.forEach((e, i) => { const p = mix(t.pos(e), t.pos2(e), st.r); o.position.set(X(e.start), TOP, -p * H); o.scale.set(longOf(t, e), heightOf(t, e), thick(e)); o.updateMatrix(); t.bodies.setMatrixAt(i, o.matrix); }); t.bodies.instanceMatrix.needsUpdate = true; t.bodies.boundingBox = t.bodies.boundingSphere = null; }
      /** The clef, the short lines for notes outside the staff, and where the sounding notes were. */
      function marks(t) {
        const kind = st.r > .5 && t.wr ? t.wr.clef : t.v.clef, y = TOP + .008, curve = l => (l.length < 4 ? l.map(([a, b]) => V(a, 0, b)) : new T.CatmullRomCurve3(l.map(([a, b]) => V(a, 0, b)), false, 'centripetal').getPoints(l.length * 5));
        t.clef.set((CLEF[kind] || CLEF.treble).map(l => curve(l).map(p => [2 * H + .12 + p.x * H, y, -p.z * H])));
        const ledger = [], p = e => mix(t.pos(e), t.pos2(e), st.r); if (st.r < .02 || st.r > .98) for (const e of t.mine) { const q = Math.round(p(e)), a = X(e.start) - .06, b = X(e.start) + Math.min(.3, e.long * K) + .02; for (let k = 10; k <= q; k += 2) ledger.push([[a, y, -k * H], [b, y, -k * H]]); for (let k = -2; k >= q; k -= 2) ledger.push([[a, y, -k * H], [b, y, -k * H]]); }
        const was = t.wr?.shift && st.r > .02 ? t.mine.map(e => { const a = X(e.start), b = a + longOf(t, e), z = -t.pos(e) * H, d = thick(e) / 2; return [[a, y, z - d], [b, y, z - d], [b, y, z + d], [a, y, z + d], [a, y, z - d]]; }) : []; t.more.set([...ledger, ...was]);
      }
      function light() { const x = X(st.at), y = tall + .35; gate.role = st.show ? 'sound' : 'ink'; /* the color of sound only while the music plays */ gate.set([[[x, TOP, front + .15], [x, y, front + .15], [x, y, back - .15], [x, TOP, back - .15], [x, TOP, front + .15]]]); }
      /** The space between two players: in the first view all of them fit on the screen, and the end of the slider pulls them still further apart. */
      const room_ = e => { const k = ease(START); return (e < k ? mix(GAP[0], apart, e / k) : apart * (1 + .7 * (e - k) / (1 - k))) * Q ** .5; };
      /** Everything in its place for the slider. */
      function place() {
        const e = ease(st.t), gap = room_(e), shift = (gap - room_(ease(START))) * (groups.length - 1) / 2 /* it opens to both sides, so its middle stays where it is */; let z = shift; for (const t of [...tracks].reverse()) { const near = tracks[t.v.index + 1]; if (near) z -= near.g === t.g ? GAP[0] * Q : gap; t.near = z; t.node.position.z = z + t.lo * H; z -= t.deep; t.far = z; }
        front = shift; back = z; tall = 0; for (const t of tracks) { body(t); marks(t); for (const n of t.mine) tall = Math.max(tall, TOP + heightOf(t, n)); }
        for (const g of groups) { const a = tracks[g.voices[0]].far, b = tracks[g.voices.at(-1)].near, room = (b - a + gap) * .92, k = Math.min(g.tall / Math.max(g.size.x, g.size.y, g.size.z), room * 1.1 / g.size.z, 2.6 * Q ** .65 / g.size.x) * mix(.72, 1, e); g.k = k; kit.lie(g.model, false); g.z = (a + b) / 2; g.x0 = -.4 - g.size.x * k / 2 - .4 * e; g.model.scale.setScalar(k); g.model.position.set(-g.mid.x * k, -g.low * k, -g.mid.z * k); g.holder.position.set(g.x0, 0, g.z); if (st.above != null) kit.lie(g.model, true, 2.2, st.above); }
        const beside = groups.map((g, i) => { const n = groups[i + 1]; if (!n || st.above != null) return .75; const d = n.z - g.z; return .75 + clamp(n.size.y * n.k * .82 - d * .54 + .6, 0, 1) * Math.min(phone || crowd ? .8 : 2, d * .38); }); /* a tall player reaches up to the name of the one behind, so the names stand further out */
        const word = Math.min(...groups.map((g, i) => g.x0 - g.size.x * g.k / 2 - beside[i])); for (const g of groups) g.word = word; // the names stand in one column
       
        left = Math.min(...groups.map(g => g.word - g.wide)); ends[0].position.set(left - .3, 0, (front + back) / 2); ends[1].position.set(far, 0, (front + back) / 2); system.set([[[0, TOP + .01, tracks.at(-1).node.position.z], [0, TOP + .01, tracks[0].node.position.z - 8 * H]]]); pull.set(e > .02 && tracks.length > 1 ? [[[end, TOP / 2, front], [end, TOP / 2, back]]] : []); light(); eng.touch();
      }

      /** The MetroGnome beats the time while the piece plays. He stands behind the tracks, so far away that no note hides him, and in the middle of what one sees: he covers nothing, and he moves on only when the camera does. */
      const boss = leader({ eng, kit, still }, { size: phone ? 1.6 : 2.4 }), spot = (az, [x, , z] = eng.ctl.target.toArray(), q = back - .5 - 1.4 * Math.max(...tracks[0].mine.map(e => TOP + heightOf(tracks[0], e)))) => V(clamp(x - (z - q) * Math.tan(clamp(az, -1.1, 1.1)), .5, end - .5), 0, q); boss.node.visible = false; root.add(boss.node);
      const lead = () => { const on = !!st.show && beats.on && !still && st.above == null; if (on !== boss.node.visible) { boss.node.visible = on; eng.touch(); } if (!on) return; const p = spot(eng.ctl.getAzimuthalAngle()); if (p.distanceTo(boss.node.position) > .02) { boss.node.position.copy(p); eng.touch(); } boss.tick(); };

      // What the visitor sees and hears.
      // What sounds has the color of sound, the note and its player. What the pointer, the caret or a click chose has only a mark.
      const idOf = ev => { const { t, i } = slot.get(ev); return t.bodies.userData.id + i + 1; }, chosen = () => [...new Set([st.hover?.event, st.caret, s.mark].filter(e => slot.has(e)))], heard = () => new Set([...st.on, ...st.rung.keys()]);
      function glow() {
        if (!live()) return; const loud = [...heard()], notes = chosen(), out = notes.map(e => [idOf(e), idOf(e) + 1]), who = new Set(); if (st.hover?.player != null) who.add(groups[st.hover.player]); if (st.hover?.reads) who.add(st.hover.reads);
        eng.sounds([...loud.map(e => { const { t, i } = slot.get(e); return { mesh: t.bodies, at: i, n: 1 }; }), ...new Set(loud.map(e => groupOf(e.voice).model))]);
        for (const g of who) for (const [a, z] of eng.idsOf(g.model)) out.push([a + 1, z + 1]); eng.glow(out.sort((a, b) => a[0] - b[0])); under(area.value === abc ? [...new Set([...notes, ...loud])].map(e => e.text) : [] /* a letter is new, and the places are of the old text */, !st.on.size && notes.length > 0); sheet.ring([...st.rung.keys()]);
      }
      const hears = g => s.solo == null || s.solo === g.index, name = (e, t = slot.get(e).t) => (t.v.drums ? cap(drumName(e.note)) : pretty(spell(e.note, e.step))), about = e => { const { t } = slot.get(e), w = t.wr?.shift && !t.v.drums ? ` The player reads ${pretty(spell(e.note - t.wr.shift, e.step - t.wr.steps))}.` : ''; return `${cap(lengthName(e.whole))}, ${loud(e.force)}. ${t.g.name}.${w}`; };
      const tell = e => { const b = bars.findLast(b => b.at <= e.start + .001); said.textContent = `${name(e)}: ${about(e)}${b ? ` ${barName(b)}.` : ''}`; };
      const idle = () => { const n = Math.max(1, Math.round(length)); said.textContent = `${n} second${n > 1 ? 's' : ''}${voices.length > 1 ? `, ${groups.length} ${groups.length === 1 ? 'player' : 'players'}` : ''}. Press Play, or ${phone ? 'tap' : 'click'} a note.`; };

      /** One note alone, because the visitor clicked it. */
      const ring = e => { s.mark = e; const { t } = slot.get(e), dur = Math.max(.25, Math.min(3, e.dur)); sound.play(e.id, e.note, { dur, force: e.force }); clearTimeout(st.rung.get(e)); st.rung.set(e, setTimeout(() => { st.rung.delete(e); glow(); }, Math.max(.4, dur) * 1000)); t.g.hop = 1; tell(e); glow(); };
      const sounding = () => { const text = st.show?.waiting ? 'The instruments load\u2026' : wordsAt(st.words, st.show?.time() ?? st.at); if (text !== st.said) said.textContent = st.said = text; /* what the visitor asked about a note stays until the next words */ };
      const seats = placesOf(voices, piece && bands.find(b => b.piece?.score === piece.id)); // before the press on Play, which must be quick
      function start(from = 0, same) { // same: it goes on where it is, only the speed or the players are new, so a picture that the visitor turned stays
        st.show?.stop(); st.on.clear(); s.mark = null; const was = !!st.show; if (from >= length - .05) from = 0; st.at = from; if (!same) eng.hand = false; said.setAttribute('aria-live', 'off'); /* a screen reader must not talk over the music */ play.textContent = 'Stop'; st.said = null; st.words = told(bars, length, (a, b) => { const on = during(events, a, b); return listed(groups.filter(g => hears(g) && g.voices.some(v => on.has(v))).map(g => g.name)) || 'silence'; }, s.speed);
        boss.node.visible = beats.on && !still && st.above == null; const up = boss.lead(score, from, s.speed);
        st.show = perform(events, sound, { bars, place: seats, free: !piece?.own && !seats.steady, from, speed: s.speed, lead: same ? 0 : up /* the seconds of his upbeat */, hears: e => hears(groupOf(e.voice)), on: e => { const g = groupOf(e.voice); if (!hears(g)) return; st.on.add(e); g.hop = Math.max(g.hop, e.force); }, off: e => st.on.delete(e), change: () => { glow(); sounding(); }, end: () => stop(true), cut: () => stop() });
        boss.follow(st.show); if (wanted.on) sheet.show(); if (sheet.shown && !same) fold(true); /* on a phone the text makes room */ sheet.run(st.show, from); if (!was) refresh(); sounding(); eng.touch();
      }
      function stop(done) { if (!st.show) return; const now = st.show.time(); st.show.stop(); st.show = null; boss.follow(null); st.on.clear(); st.at = done ? 0 : Math.min(now, length); sheet.run(null, st.at); play.textContent = 'Play'; said.setAttribute('aria-live', 'polite'); if (live()) { light(); lead(); glow(); idle(); if (done && !eng.hand) home(); refresh(); } }
      /** Back to the picture of the whole piece. */
      const home = () => { eng.fly({ zoom: eng.view.zoom || 1, target: V(...framed(st.t, eng.ctl.getAzimuthalAngle()).target) }, still ? 0 : 1100).then(() => live() && refresh()); };
      /** The printed notes below the drawing. They go along with the music, and a click on a note plays from there. */
      let gone = false; const sheet = new Sheet({ score, parts: groups, lib, home: printed, reads: s.reads, toggle: () => toggle(), seek: t => start(t), read: on => { s.reads = switch_.checked = on; me.read(); }, moved: t => { st.at = t; light(); eng.touch(); }, changed: on => { if (gone) return; s.notes = printed.checked = on; if (!on) fold(false); } });
      const again = () => { if (st.show) start(st.show.time(), true); }, solo = i => { s.solo = s.solo === i ? null : i; sheet.hears(e => hears(groupOf(e.voice))); sheet.choose(s.solo ?? undefined); row(); again(); /* a long note of the others stops at once */ refresh(); eng.touch(); };

      // The view: all of the piece, and while it plays a part of it that goes along with the light.
      const crowd = !phone && voices.length > 14 /* a large orchestra reaches up to the words at the top left, so those are few and it stands a little to the right */, az0 = phone ? .62 : .36, boxes = (t, from = left, to = far) => { const b = [new T.Box3(V(from, 0, back - .1), V(to, .3, front + .3)), new T.Box3(V(-1.8, 0, back), V(Math.min(to, end), tall + .2, front))]; return boss.node.visible ? [...b, boss.room()] : b; };
      const framed = (t, az, ...x) => { if (Math.abs(st.t - t) > 1e-3) { const was = st.t; st.t = t; place(); const f = framed(t, az, ...x); st.t = was; place(); return f; } const f = kit.framing(boxes(t, ...x), az, ISO, phone ? [.1, .3, .2] : [.4, .5, .5]); if (crowd) { const [a, b, z] = f.target; f.target = [a - .7 * Math.cos(az), b, z + .7 * Math.sin(az)]; } return f; };
      /** The camera goes with the light at an even speed. It starts gently, and it stops where the music stops. A visitor who moves the picture keeps it. */
      function follow(dt) {
        if (!st.show || still || eng.hand || eng.anim || eng.flat) return; const wide = phone ? 7 : 19, low = phone ? -2.2 : left /* with the names */, az = eng.ctl.getAzimuthalAngle(), a = clamp(X(st.at) - wide * .45, low, Math.max(low, end - wide)), him = boss.node.visible; let f = kit.framing([new T.Box3(V(a, 0, back - .1), V(a + wide, tall + .1, front + .2)), ...(him ? [boss.room()] : [])], az, ISO, phone ? [.3, .4, .4] : [.3, 1.8, .4] /* below the title */), zoom = clamp(eng.need(c.view) / eng.need(f), phone ? 1.3 : 1, 3); if (zoom < 1.2) { if (!him) return; f = framed(st.t, az); zoom = Math.min(1, eng.need(c.view) / eng.need(f)); } // a wide screen shows a deep score as a whole, with room for the MetroGnome
        if (Math.abs(eng.cam.zoom / zoom - 1) < .002 && eng.ctl.target.distanceTo(V(...f.target)) < .01) return; // it stands still, and nothing is drawn for it
        const k = 1 - Math.exp(-dt * 1.5), [q, p] = eng.looks(); eng.cam.zoom *= (zoom / eng.cam.zoom) ** k; eng.ctl.target.lerp(V(...f.target), k); eng.place(q, p); eng.cam.updateProjectionMatrix();
      }

      function tick(dt) {
        let busy = false; const near = (v, to, rate) => (Math.abs(to - v) < .004 ? to : v + (to - v) * (1 - Math.exp(-dt * rate)));
        st.show?.look(); // before the drawing, so that a light is in the same picture
        if (st.show) { st.at = clamp(st.show.time(), 0, length); light(); /* a line, and lines are drawn over each picture */ follow(dt); lead(); if (st.wait !== st.show.waiting) { st.wait = st.show.waiting; sounding(); } }
        for (const g of groups) { if (g.hop > .01) { g.hop = still ? 0 : g.hop * Math.exp(-dt * 7); g.holder.position.y = eng.flat ? 0 : .16 * g.hop; busy = true; } const to = hears(g) ? 0 : 1; if (g.mute !== to) { g.mute = still ? to : near(g.mute, to, 9); for (const i of g.voices) body(tracks[i]); busy = true; } }
        const to = s.reads ? 1 : 0; if (st.r !== to) { st.r = still ? to : near(st.r, to, 4.5); for (const t of tracks) if (t.wr) { body(t); marks(t); } busy = true; if (st.r === to) { place(); refresh(); } }
        if (busy) eng.touch();
      }

      // The pointer: a note sounds, the ground starts the music there, an instrument plays alone.
      const noteAt = (x, y) => { const own = h => h?.mesh.userData.notes != null && { event: tracks[h.mesh.userData.notes].mine[h.index] }; const hit = eng.pick(x, y); if (own(hit)) return own(hit); if (hit?.mesh.userData.player != null) return { player: hit.mesh.userData.player }; for (const h of eng.around(x, y, phone ? 12 : 4)) if (own(h)) return own(h); return null; };
      function find(x, y) {
        const h = noteAt(x, y); if (h?.event) return { ...h, name: name(h.event), note: about(h.event), act: () => ring(h.event) };
        if (h) { const g = groups[h.player]; return { ...h, name: g.name, note: groups.length < 2 ? `${press} to play.` : s.solo === g.index ? `${press} to hear all players again.` : `${press} to hear this player alone.`, act: () => (groups.length < 2 ? toggle() : (solo(g.index), st.show || start(0))) }; }
        const p = eng.ground({ x, y }), way = eng.ctl.target.clone().sub(eng.cam.position); if (p && Math.abs(way.y) > 1e-6) p.addScaledVector(way, (TOP - p.y) / way.y); /* on the floor of the tracks */ if (!p || p.x < LEFT - .3 || p.x > end || p.z > front + .4 || p.z < back - .4) return null; const t = clamp((p.x - LEFT) / K, 0, length), b = bars.findLast(b => b.at <= t + .001); return { time: t, name: barName(b), note: `${press} to play from here.`, act: () => start(t) };
      }
      function point(d) { d = d?.item || d; st.hover = d && (d.event || d.player != null || d.reads) ? d : null; if (!st.show) { if (d?.event) tell(d.event); else if (!d) idle(); } glow(); }
      const toggle = () => (st.show ? stop() : start(st.at));

      // The names of the players lie on the ground before their tracks, and small numbers count the bars.
      const right = V(1, 0, 0), down = V(0, 0, 1);
      function signs() {
        const names = groups.map(g => ({ text: g.sign, at: () => V(g.word, .01, g.z - LETTER), right, down, w: g.wide * 1.5, h: LETTER * 2.3, big: LETTER, mid: true, align: 'end', one: true }));
        const every = [1, 2, 4, 5, 8, 10, 20].find(n => bars.length / n <= 9) || 40; const rows = tracks.filter(t => t.g.voices.length > 1 && tail(t.v.name)).map(t => ({ text: cap(tail(t.v.name)), at: () => V(end + .3, .01, (t.near + t.far) / 2 - LETTER / 2), right, down, w: 7, h: LETTER * 1.2, big: LETTER * .9, align: 'start', bare: true, one: true }));
        const first = bars.find(b => b.n), said_ = `Bar ${first?.n}`, more = bars.filter(b => b.n > first?.n && b.n % every === 0 && X(b.at) - X(first.at) > .5 * said_.length + .4); // the first number says what they are, and the next one keeps away from it
        return [...names, ...rows, ...(first ? [first, ...more] : []).map(b => ({ text: b === first ? said_ : String(b.n), at: () => V(X(b.at), .01, front + .2), right, down, w: 4.5, h: 1, big: .8, align: 'start', bare: true, one: true }))];
      }
      /** What the drawing means, in the words of the drawing: one long, one tall and one thick body. */
      function callouts() {
        const flat = st.above != null; if (st.show || (flat && many && !phone)) return []; /* from above an orchestra fills the picture and its names stand at the edge: a line from a label would cross them, and the panel has the same buttons */ const top = (e, part = 0) => () => { const { t } = slot.get(e), p = mix(t.pos(e), t.pos2(e), st.r); return V(X(e.start) + Math.max(part * longOf(t, e), Math.min(.4, longOf(t, e) / 2)), TOP + heightOf(t, e), zOf(t) - p * H); }, node = e => { const { t, i } = slot.get(e), q = new T.Object3D(); q.userData.stands = [{ mesh: t.bodies, at: i, n: 1 }]; return q; }, out = flat && !phone ? [] /* its line would cross the words at the top */ : [{ text: 'Play', sub: phone || s.reads ? '' : 'or press the space bar', at: () => V(X(st.at), tall + .35, back - .15), act: toggle, dir: -Math.PI / 2 }]; if (eng.h < 300 && !phone) return out.map(q => ({ n: 1, ...q })); // a phone on its side: more labels would stand on the names, and the panel has the same buttons
        if (s.reads && tracks.some(t => t.wr?.shift)) { for (const g of groups) { const t = tracks[g.voices[0]]; if (!t.wr?.shift) continue; out.push({ text: `${g.name}: reads ${wayName(t.wr.shift)} ${t.wr.shift < 0 ? 'higher' : 'lower'}`, sub: t.wr.key === 'C' ? '' : `Reads C, and ${pretty(t.wr.key)} sounds`, reads: g, node: g.model, at: () => V(g.x0, g.size.y * g.k, g.z), act: () => ring(t.mine[0]) }); } }
        else {
          const near_ = e => !phone || (X(e.start) > LEFT + .4 && X(e.start) < 7) /* a phone shows the beginning, so its labels stand there */, open_ = events.filter(e => hears(groupOf(e.voice)) && !slot.get(e).t.v.drums && near_(e)), pick = (f, not = []) => open_.filter(e => !not.includes(e) && !not.some(n => n.voice === e.voice && Math.abs(n.start - e.start) < length * .12)).reduce((a, b) => (!a || f(b) > f(a) + 1e-6 ? b : a), null);
          if (open_.length > 3) { // the high one at the back, the loud one in front and the long one at the end, so that no line runs across the music
            const most = f => Math.max(1e-6, ...open_.map(f)), row_ = e => e.voice / voices.length, slim = e => +(longOf(slot.get(e).t, e) * eng.scale() < 8) /* the page sees no body that is thinner than this, and gives it no label */, L = most(e => e.long), T_ = most(e => heightOf(slot.get(e).t, e)), forces = open_.map(e => e.force);
            const high = T_ > 1.25 * Math.min(...open_.map(e => heightOf(slot.get(e).t, e))) && pick(e => heightOf(slot.get(e).t, e) / T_ - 1.2 * row_(e) - Math.abs(e.start / length - .55) * .3 - slim(e)), usual = open_.map(e => e.long).sort((a, b) => a - b)[open_.length >> 1], long_ = L > usual * 1.7 && pick(e => e.long / L + .5 * e.start / length + .3 * row_(e) - (many && X(e.start) < 4 ? 1 : 0) /* its line would cross the first bar number */, high ? [high] : []), long = long_?.long > usual * 1.4 ? long_ : null, strong = Math.max(...forces) - Math.min(...forces) > .12 && pick(e => e.force + .5 * row_(e) - Math.abs(e.start / length - .45) * .3 - slim(e), [high, long].filter(Boolean));
            for (const [e, text, dir] of [[flat ? null : high /* from above nobody sees how tall it is */, 'Tall: a high note', -Math.PI / 2], [phone ? null : long, 'Long: a long note'], [phone ? null : strong /* on a small picture a line to the middle crosses the music, so the words at the top say it */, 'Thick: a loud note', Math.PI * .4]]) if (e) out.push({ text, at: top(e, e === long ? .7 : 0), node: node(e), event: e, dir, act: () => ring(e) });
          }
          else { const n = events.filter(e => hears(groupOf(e.voice))).reduce((a, b) => (!a || b.force - b.start / length > a.force - a.start / length ? b : a), null); if (n) out.push({ text: slot.get(n).t.v.drums ? 'Each body is one stroke' : 'Each body is one note', at: top(n), node: node(n), event: n, act: () => ring(n) }); } // drums alone, or a very short text
          if (groups.length > 1) { const g = groups[s.solo ?? groups.length - 1]; out.push({ text: s.solo == null ? 'Hear it alone' : 'Hear all again', at: () => V(g.x0, g.size.y * g.k * .8, g.z), node: g.model, player: g.index, dir: Math.PI * .7, act: () => { solo(s.solo ?? g.index); st.show || start(0); } }); }
        }
        return out.map((q, i) => ({ n: i + 1, ...q }));
      }

      // The list of the players beside the drawing.
      function row() { players.replaceChildren(...groups.map(g => { const one = groups.length < 2, b = button(g.name, () => { if (one) return toggle(); solo(g.index); if (!st.show) start(0); }, 'solo'); if (!one) b.setAttribute('aria-pressed', s.solo === g.index); b.title = one ? 'Play' : 'Hear this player alone'; b.onpointerenter = () => point({ player: g.index }); b.onpointerleave = () => point(null); const door = g.x && button('About it', () => open({ scene: 'field', arg: g.id }), 'door'); door?.setAttribute('aria-label', `About it: ${g.x.name}`); return el('li', {}, b, door); })); }
      /** What the players read, and why. */
      function explain() {
        const list = tracks.filter(t => t.wr?.shift && t.g.voices[0] === t.v.index), sizes = t => t.wr.key !== 'C' || /horn/.test(t.v.id) /* a horn in C is one of many horns */, keyed = list.filter(sizes), octave = list.filter(t => !sizes(t)); why.hidden = !s.reads; if (why.hidden) return; const names = l => l.map(t => t.g.name).filter((n, i, a) => a.indexOf(n) === i).join(', ');
        why.replaceChildren(el('p', {}, 'The bodies move to the notes that the players read. The dashed frames stay where the notes sound.'),
          ...(keyed.length ? [el('p', {}, el('b', {}, `${names(keyed)}. `), 'These instruments come in several sizes, or once had tubes that a player could change. The same written note always has the same fingering, so a player can take another size at once. The writer of the notes moves them instead. ', cite(TRANSPOSE))] : []),
          ...(octave.length ? [el('p', {}, el('b', {}, `${names(octave)}. `), 'Their notes are written an octave away from the sound. Without that they would need many extra lines above or below the staff. ', cite(TRANSPOSE))] : []));
      }

      const key = e => { if (e.key !== ' ' || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY|A)$/.test(e.target.tagName) || !live()) return; e.preventDefault(); toggle(); }, away = () => { if (document.hidden) stop(); }; addEventListener('keydown', key); document.addEventListener('visibilitychange', away); // in a tab that nobody sees the clock of the page runs too slowly for music
      place(); const f = framed(START, az0), title = piece ? piece.name : score.title || 'My own score';
      c = {
        root, title: piece && !piece.own ? `${piece.composer.split(' ').at(-1)}: ${title}` : title, caption: `${piece ? (piece.own ? `${piece.bars}, written for this page.` : `${piece.bars}, ${piece.about ? 'about ' : ''}${piece.year}.`) : 'Your own notes.'}${crowd ? '' : phone ? ' A tall note is high, and a thick one is loud. Tap one to hear it.' : ' Click a note to hear it, or the ground to play from there.'}`, start: START, credits: [...(piece && !piece.own ? [{ what: 'Notes', text: piece.source, url: piece.url, ...(piece.license.startsWith('CC0') && { licence: piece.license, licenceUrl: CC0 }) }] : []), ...credits([READER, ABC, TRANSPOSE])],
        view: { target: f.target, height: f.height, aspect: f.aspect, az: az0, pol: ISO }, radius: Math.max(f.height, f.height * f.aspect) * 1.3, aim: az => framed(START, az).target, size: az => framed(START, az),
        main: () => [...groups.flatMap(g => [V(g.word - g.wide, 0, g.z + .7), V(g.word - g.wide, 0, g.z - .9), V(g.x0, g.size.y * g.k, g.z)]), ...[back, front].flatMap(z => [V(0, 0, z), V(Math.min(end, 4), tall, z)])], /* a phone comes closer: the names, the players and the beginning stay in view */ explode: t => { st.t = t; place(); }, callouts, signs, find, point, tick, get rests() { return !st.show; }, /* only the light of the music moves by itself */ hint: d => (d.event ? `${press} to hear it.` : ' ') /* the other notes say themselves what a click does */,
        plan: (on, az = 0) => { st.above = on ? az : null; place(); }, // from above an instrument lies on its back
        end() { stop(); gone = true; sheet.close(); for (const t of st.rung.values()) clearTimeout(t); removeEventListener('keydown', key); document.removeEventListener('visibilitychange', away); if (s.now === me) { s.now = null; under([]); /* the marks belong to the page, and would keep the text of a scene that is gone */ } },
      };
      const at_ = i => (i == null ? null : events.find(e => i >= e.text[0] && i <= e.text[1] && (i < e.text[1] || !events.some(q => q.text[0] === i))) || null); // the note at a place of the text
      const me = {
        content: c, toggle, stop, again, lead, glow, read: () => { explain(); refresh(); sheet.asRead(s.reads); },
        print: on => { if (on) { wanted.on = true; sheet.show(); } else sheet.away(); },
        /** The visitor changed this note: it sounds. */
        hear(i) { const e = at_(i); if (e) ring(e); },
        /** The caret in the text stands on a note: it lights up. */
        caret(i) { const e = at_(i); if (e === st.caret) return; st.caret = e; s.mark = null; if (e && !st.show) tell(e); glow(); },
        /** The words beside the drawing, when it comes on the stage. */
        words() {
          row(); explain(); idle(); play.textContent = 'Play'; says.textContent = score.warnings.slice(0, 3).join(' '); const own = !tracks.some(t => t.wr?.shift); reads.hidden = own;
          listen.replaceChildren(...(piece ? [el('p', { className: 'listen' }, piece.listen), ...(piece.left ? [el('p', { className: 'left' }, piece.left)] : [])] : [el('p', { className: 'listen' }, 'Your own score. The address of this page holds its text, so you can send it to a friend.')]));
          source.replaceChildren(...(piece ? (piece.own ? ['Written for this page. You may use it freely.', ...piece.also.flatMap(([t, url]) => [' ', el('a', { href: url, target: '_blank', rel: 'noopener' }, t), '.'])] : ['Notes: ', el('a', { href: piece.url, target: '_blank', rel: 'noopener' }, piece.source), `. ${piece.license}.`, ...piece.also.flatMap(([t, url]) => [' ', el('a', { href: url, target: '_blank', rel: 'noopener' }, t), '.'])]) : []));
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
      s.solo = null; s.mark = null; const d = draw(abc, score, piece); s.now?.stop(); s.now = d; d.words(); if (s.notes) d.print(true); return d.content;
    }
    const fill = t => { area.value = t; toNotes(); };
    sel.onchange = async () => {
      const id = sel.value; clearTimeout(typing); try { const abc = id === OWN ? s.mine ?? STARTER : await load(id); if (sel.value !== id || !sel.isConnected) return; fill(abc); if (id === OWN) editor.open = true; /* what is wrong in it stands there too */ const c = make(abc, byId.get(id)); if (c) { rebuild(c); if (id === OWN) share(abc); else setArg(id); } } catch (e) { says.textContent = e.message; editor.open = true; }
    };
    let typing = 0, sent = 0;
    /** The text goes into the address, so that a link brings the same score. A long one has no link. */
    const share = async abc => { const my = ++sent; try { const a = await pack(abc); if (my === sent && sel.value === OWN) setArg(a.length <= LONG && abc.length <= LETTERS ? a : OWN); } catch { setArg(OWN); } };
    area.oninput = () => { under([]); s.mine = area.value; if (sel.value !== OWN) sel.value = OWN; clearTimeout(typing); typing = setTimeout(() => { if (!area.isConnected) return; /* the visitor went to another page */ const c = make(area.value, null); if (c) { rebuild(c); share(area.value); s.now.hear(area.selectionStart); } else s.now?.stop(); }, WAIT); };
    const caret = () => { if (area.isConnected && document.activeElement === area) return s.now?.caret(area.selectionStart); document.removeEventListener('selectionchange', caret); if (area.isConnected) s.now?.caret(null); }; area.onfocus = () => { document.addEventListener('selectionchange', caret); caret(); }; area.onblur = caret; // only while the visitor is in the text

    // The first drawing: a piece by its name, or a text from the address.
    let first = byId.has(arg) ? arg : FIRST, abc = null, lost = ''; if (packed(arg)) { try { abc = await unpack(arg); first = OWN; } catch { lost = 'The link is damaged: a part of the score is missing. Here is another piece. '; setArg(FIRST); } } else if (arg === OWN) { first = OWN; abc = STARTER; } else if (arg && !byId.has(arg)) setArg(FIRST); // an address must name what the page shows
    sel.value = first; if (abc != null) { s.mine = abc; editor.open = true; } abc ??= await load(first); fill(abc); let content = make(abc, byId.get(first)); if (!content) { const wrong = says.textContent; content = make(STARTER, null); says.textContent = wrong; } content.caption = lost + content.caption; // at the top, where a visitor looks for the score of a friend
    return content;
  },
};
