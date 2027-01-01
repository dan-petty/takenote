// One keyboard from the lowest to the highest note of music, and behind it what each instrument can play: a beam over its keys. All families together are seven mountains:
// in each one its beams lie on a pile, and its height over a key is the number of instruments that can play it. One family alone has a row with a name for each instrument.
// The slider stands the beams up. Then each one is as tall as its instrument is long, beside the wave of its lowest note.
import { library } from '../core/library.js';
import { modelOf } from '../instruments/index.js';
import { M } from '../core/materials.js';
import { C_AIR, hz, pretty } from '../core/music.js';
import { button, cite, credits, el, silence } from '../core/notes.js';
import { turns } from '../core/entrance.js';
import { BEAT, dies, gentle, spare } from '../core/pace.js';
import { smalls, smallOf } from '../instruments/small/index.js';
import { person } from '../instruments/build/player.js';
import { ofNodes } from '../sound/acoustic.js';
import { perform } from '../sound/perform.js';
import { tone } from '../core/tuning.js';
import * as R from '../core/ranges.js';

// One unit is the width of a white key, 23.5 mm on a piano. LONG, TALL: a white key. RISE: how far a black one stands above it. DIP: how far a key goes down.
const LONG = 6.38, TALL = .95, RISE = .5, BLACK = LONG * R.BLACK_LONG, DIP = .42, N = R.HIGH - R.LOW + 1, HOME = 69;
// THICK: a beam. STRIP: the depth of a mountain. LEFT: the room for the names of the families. TOP: the height of the drawing of the sizes in meters. PLACE: where its beams stand.
const THICK = .55, STRIP = 3, LEFT = -11.5, TOP = 5.7, PLACE = -1.4, ISO = Math.acos(1 / Math.sqrt(3));
/** The two views: from the front and above on the keys, and straight at the standing beams. */
const RANGE = { az: -.15, pol: ISO }, SIZE = { az: -.05, pol: 1.36 };
/** What the beams of a family are made of, and the instrument that stands for it. */
const WOOD = { voice: M.felt, strings: M.varnish, winds: M.boxwood, brass: M.brass, percussion: M.copper, keyboards: M.ebony, electronic: M.paint }, SIGN = { voice: 'soprano', strings: 'violin', winds: 'clarinet', brass: 'trumpet', percussion: 'timpani', keyboards: 'grand-piano', electronic: 'electric-guitar' };
/** When there is no room for all, these come first. */
const KNOWN = ['violin', 'double-bass', 'flute', 'piccolo', 'clarinet', 'contrabassoon', 'trumpet', 'pipe-organ', 'cello', 'trombone', 'soprano', 'glockenspiel', 'grand-piano', 'classical-guitar', 'tuba', 'french-horn', 'xylophone', 'octobass', 'bassoon', 'timpani', 'viola', 'harp', 'oboe', 'alto-saxophone', 'recorder', 'theremin', 'celesta', 'marimba', 'bass-clarinet', 'bass'], FEW = 13;
const UNSW = (title, page) => ({ publisher: 'University of New South Wales', title, url: `https://newt.phys.unsw.edu.au/jw/${page}.html` }), PIPES = UNSW('Open vs Closed pipes (Flutes vs Clarinets)', 'flutes.v.clarinets'), LIPS = UNSW('Brass instrument (lip reed) acoustics: an introduction', 'brassacoustics'), STRINGS = UNSW('Strings, standing waves and harmonics', 'strings'), CONES = UNSW('Saxophone acoustics: an introduction', 'saxacoustics'), HOLLOW = UNSW('Helmholtz Resonance', 'Helmholtz');
const wiki = title => ({ publisher: 'Wikipedia', title, url: `https://en.wikipedia.org/wiki/${title.replace(/ /g, '_')}` }), KEYS = wiki('Musical keyboard'), HEARING = wiki('Hearing range'), PLAYERS = wiki('Orchestra'), FOLDS = wiki('Vocal cords'), REEDS = wiki('Free reed aerophone'), DOUBLING = { publisher: 'Rimsky-Korsakov', title: 'Principles of Orchestration, on Project Gutenberg', url: 'https://www.gutenberg.org/files/33900/33900-h/33900-h.htm' };
const ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), some = v => Math.max(1e-4, v); // a size of zero has no normals
const painted = m => m.tone + 2 * (m.accent || 0); // the tone and the accent of a material in one number, see paint() in kit.js
const SOME = 6; // so many play for a whole section
/** Where those who play one note sit, for the ear: spread out from left to right, so that one hears each one come in. */
const HALL = { room: 'hall', of: i => ({ pan: .55 * (2 * (i * .618 % 1) - 1), far: .2 + .3 * (i * .382 % 1), players: 1, spread: 0 }) };
const MANY = 46; // so many can stand beside each other in the drawing of the sizes. Of a larger choice only FEW of the known ones come
let last = null; // the note that was lit stays lit from one visit to the next

export default {
  async build({ eng, calls, kit, data, side, refresh, arg = '', setArg, open, sound, still }) {
    const { T, Links, box, at, group } = kit, V = (x, y, z) => new T.Vector3(x, y, z), phone = eng.w <= 620, root = new T.Group(), o = new T.Object3D();
    const list = f => data(f).then(d => d.items, () => ({})), [lib, small, near, far] = await Promise.all([library(data), smalls(), list('sounds'), list('sounds-world')]), sounds = { ...near, ...far }, all = [...lib.values()], rows = R.pitched(all), index = new Map(rows.map((r, i) => [r.id, i])), sizes = rows.map(r => R.measure(r.x));
    // s: what the page shows. filter: a family or 'all' or 'orchestra'. one: the chosen instrument. note: the lit key. own: the visitor has pressed it. hover: what the pointer is on. t: the slider. tour: who plays by itself.
    const from = R.parse(arg, lib), first = index.get(from.one) ?? null, s = { filter: from.filter || (first == null ? 'all' : R.homeOf(rows[first])), one: first, note: null, own: false, hover: null, t: from.size ? 1 : 0, tour: null }; if (arg && !from.filter && !from.size && !from.one) setArg(''); // an address must name what the page shows
    if (first != null && !R.chosen(rows[first], s.filter)) s.filter = R.homeOf(rows[first]);
    const shown = () => rows.map((_, i) => i).filter(i => R.chosen(rows[i], s.filter)), family = f => R.FAMILIES.find(([k]) => k === f)?.[1], live = () => eng.content === c, can = (n, i) => R.reaches(rows[i], n), sings = i => !!sounds[rows[i].id];
    /** How many of the choice have no range in the data: they are not counted, because nobody knows if they have a note. */
    const without = () => all.filter(x => R.chosen({ x, section: x.section }, s.filter)).length - lay.list.length;
    /** Many equal boxes in one mesh, each with its own number and its own material. */
    const copies = (g, n, tones, hint) => { const m = new T.InstancedMesh(g, null, n); g.setAttribute('aTone', new T.InstancedBufferAttribute(new Float32Array(tones), 1)); m.frustumCulled = false; Object.assign(m.userData, { eachId: true, tone: 0, ...hint }); return m; };
    const set = (m, i, [x, y, z], [w, h, d], turn = 0) => { o.position.set(x, y, z); o.rotation.set(0, 0, turn); o.scale.set(some(w), some(h), some(d)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }, changed = (...list) => { for (const m of list) { m.instanceMatrix.needsUpdate = true; m.boundingBox = m.boundingSphere = null; } };

    // The keys. Those of a piano are bright, the others are pale.
    const inPiano = n => n >= R.PIANO[0] && n <= R.PIANO[1], look = n => (inPiano(n) ? (R.place(n).black ? M.ebony : M.ivory) : { tone: R.place(n).black ? .5 : .74 });
    const keys = copies(new T.BoxGeometry(1, 1, 1).translate(0, .5, .5), N, Array.from({ length: N }, (_, i) => painted(look(R.LOW + i))), { cast: false }), down = new Set();
    const setKey = n => { const p = R.place(n), d = down.has(n) ? DIP : 0; set(keys, n - R.LOW, [p.x, 0, 0], p.black ? [R.WIDE, TALL + RISE - d, BLACK] : [1, TALL - d, LONG]); }, press = (n, on) => { if (n < R.LOW || n > R.HIGH) return; if (on) down.add(n); else down.delete(n); setKey(n); changed(keys); };
    for (let n = R.LOW; n <= R.HIGH; n++) setKey(n);

    // What the numbers of the keys mean, as a scale in front of them: where hearing begins, the 88 keys of a piano, and that hearing goes on beyond the last key.
    const BAR = LONG + (phone ? 3.4 : 2.9), HEARD = R.place(R.LOW + Array.from({ length: N }, (_, i) => i).find(i => hz(R.LOW + i) >= R.HEAR[0])).left, inner = [R.place(R.PIANO[0]).left, R.place(R.PIANO[1]).right], more_ = Math.round(12 * Math.log2(R.HEAR[1] / hz(R.HIGH)));
    const scale = new Links([[[inner[0], 0, BAR - .5], [inner[0], 0, BAR], [inner[1], 0, BAR], [inner[1], 0, BAR - .5]], ...(phone ? [] : [[[HEARD, 0, LONG + .1], [HEARD, 0, BAR + 2.6]], [[inner[1] + 1.2, 0, BAR], [R.SPAN + 3.4, 0, BAR]], [[R.SPAN + 2.7, 0, BAR - .5], [R.SPAN + 3.4, 0, BAR], [R.SPAN + 2.7, 0, BAR + .5]]])], 'guide');

    // The floors of the families, the mountains with a lamp in each one, and the beams. A lamp is the column over the key that sounds.
    const strip = new T.BoxGeometry(1, 1, 1).translate(.5, .5, -.5), L = R.FAMILIES.length, floors = copies(strip.clone(), 2 * L, Array(2 * L).fill(.93), { cast: false, kind: kit.KIND.ground }) /* the first ones: the floors of the families, the others: the marks for a note that they do not have */, lamps = copies(strip.clone(), 2 * L, Array(2 * L).fill(painted(M.white)), { cast: false }) /* the first ones: who can play the note, the others: who plays it now */, range = new T.Group();
    const beams = copies(new T.BoxGeometry(1, 1, 1).translate(.5, 0, 0), rows.length, rows.map((r, i) => painted({ ...WOOD[r.section], tone: clamp(WOOD[r.section].tone + (i % 2 ? .04 : -.04), .04, .96) })));
    // An instrument with only one series of tones: its beam is a thin rod, and each tone is a bead on it.
    const tones = rows.flatMap((r, i) => [...(r.only || [])].map(n => ({ i, n }))), beads = copies(new T.BoxGeometry(1, 1, 1).translate(.5, 0, 0), Math.max(1, tones.length), tones.map(({ i }) => painted(WOOD[rows[i].section])));
    const sheet = new Links(), rays = new Links([], 'ghost', { hidden: 0 }), drops = new Links([], 'assembly', { hidden: .3 }), wave = new Links(), curves = new Links([], 'signal', { pulse: [0, 0, 0], hidden: .85 }), meters = new Links([], 'guide'), breaks = new Links([], 'ink', { hidden: 0 });
    // Where the note would be for those who do not have it: an empty box with a dashed edge, and a dotted line to the place that they can play.
    const holes = new Links([], 'ink', { hidden: 0, width: 3, dash: [6, 4] }), ways = new Links([], 'ink', { hidden: .5, width: 2, dash: [2, 4] });
    const things = new T.Group(), mate = new T.Group(), human = group(kit.pack(person('stand'))); human.position.set(R.SPAN - 2.5, 0, -3); human.userData.part = { name: 'A person', note: '1.72 m tall, for the scale.' };
    root.add(keys, scale, floors, range, lamps, beams, beads, sheet, rays, drops, wave, curves, meters, breaks, holes, ways, things, mate, human);

    // The layout. Each floor and each beam has a present place, and moves to the next one.
    const body = rows.map(() => ({ z: 0, y: 0, p: 1, h: THICK, on: 0, x: 0, v: 0, zs: 0, slim: 0 })), ground = R.FAMILIES.map(() => ({ near: 0, far: 0, y: 0, left: 0, on: 0 })), copy = () => [body, ground].map(l => l.map(b => ({ ...b }))), was = copy(), next = copy();
    let moving = 1, lay, piles = false, names = false, top = 1, meter = 7, planned = ''; // planned: the size of the stage of this plan. piles: the mountains. names: a row with a name for each instrument. meter: a meter in the drawing of the sizes
    /** How many units fit above each other when the keyboard fills the free width: a high window gets more room between the rows. */
    const unit = () => 80 / (eng.w - (phone ? 0 : 340)) /* the size of a css pixel */, free = () => (phone ? eng.h * .57 - 104 : eng.h - 145) /* the height that the title and the text leave, in pixels */, room = () => (free() + (phone ? 0 : 15)) * unit() - (BAR + 3) * Math.cos(ISO) - 3;
    const letter = () => { const least = (phone ? 14 : 13) * unit(); return Math.max(least, Math.min(1.6, lay.pitch * .85)); }, icon = () => (!names ? 7 : icons() ? Math.min(3.4, lay.pitch * 1.1) : 0), icons = () => names && lay.pitch >= 2;
    const rank = i => (i === s.one ? -1 : KNOWN.indexOf(rows[i].id) + 1 || 99);
    /** The rows that carry a name: all of them, or in a large family as many as one can read, the best known ones first. */
    const named = () => new Set(R.spaced(lay.rows.map(r => r.z), letter() * .98, k => rank(lay.list[k])).map(k => lay.list[k]));
    /** How large a model may be that stands at a beam. */
    const fitting = (i, high) => { const { size } = thing(i); return Math.min(high / size.y, high * 1.15 / size.x, high * 1.4 / size.z); };
    /** Where the name of a beam ends: before its own model, and before the models in the next rows that would stand on the letters. What is h tall hides the ground behind it for h times the root of 2. */
    function nameEnd(i) {
      const foot = j => R.place(rows[j].low).left - .5, z = next[0][i].z + letter() * .6, long = wide(rows[i].name, letter()); if (!icons()) return foot(i) - .8; let x = foot(i) - thing(i).size.x * fitting(i, icon()) - .8;
      const near = lay.list.flatMap(j => { const { size } = thing(j), k = fitting(j, icon()), q = next[0][j].z; return q > next[0][i].z && q - size.z * k / 2 - size.y * k * Math.SQRT2 < z ? [[foot(j) - size.x * k, foot(j)]] : []; }).sort((a, b) => b[0] - a[0]);
      for (const [a, b] of near) if (x > a - .5 && x - long < b) x = a - .5; return x;
    }
    const label = () => { lay.named = named(); lay.ends = new Map([...lay.named].map(i => [i, nameEnd(i)])); };
    /** Where all goes for the present choice. */
    function plan() {
      planned = `${eng.w} ${eng.h}`; meter = clamp((free() * 70 / (eng.w - (phone ? 0 : 340)) - (phone ? 8 : 4)) / TOP, 4, 11); human.scale.setScalar(meter); const list = shown(), n = Math.max(1, list.length); piles = s.filter === 'all'; names = !piles; if (piles) hills(list); else terraces(list, n); const at = lay.floors.at(-1);
      top = piles ? Math.max(...lay.floors.map(f => f.y + f.peak * lay.high)) : at?.y ?? 0; lay.named = new Set(); lay.left = phone ? -15.5 : LEFT;
      next[0].forEach((b, i) => { const k = list.indexOf(i); b.on = k < 0 ? 0 : 1; if (k >= 0) Object.assign(b, lay.rows[k]); else b.y = -1; b.x = R.even(rows[i].low); b.v = 0; b.slim = rows[i].only && !piles ? 1 : 0; }); // slim: a rod with beads
      if (names) { label(); lay.left = Math.min(-1.5, ...[...lay.ends].map(([i, x]) => x - wide(rows[i].name, letter()) - .6)); }
      const each = names && list.length <= MANY, best = KNOWN.map(id => index.get(id)).filter(i => sizes[i] && list.includes(i)).slice(0, FEW), tall = list.filter(i => sizes[i] && (each || i === s.one || best.includes(i))).map(i => ({ i, at: R.even(rows[i].low), wide: .7, tall: Math.min(TOP, sizes[i].value) })); R.ranks(tall).forEach((k, j) => Object.assign(next[0][tall[j].i], { v: tall[j].tall, zs: PLACE - k * 1.1 }));
      next[1].forEach((g, k) => { const f = lay.floors.find(f => f.section === R.FAMILIES[k][0]); g.on = f ? 1 : 0; if (f) Object.assign(g, { near: f.near, far: f.far, y: f.y, left: lay.left }); });
    }
    function terraces(list, n) { const deep = room() / Math.cos(ISO), kinds = new Set(list.map(i => rows[i].section)).size, steps = kinds > 1, pad = steps ? .3 : .5, gap = steps ? .5 : 1.8, pitch = clamp((deep - kinds * (2 * pad + gap)) / n, .6, 3); lay = { ...R.terraces(list.map(i => rows[i]), { pitch, gap, pad, step: steps ? .5 : 0 }), pitch, list }; if (steps) { for (const r of lay.rows) r.z--; for (const f of lay.floors) { f.near--; f.far--; } lay.deep++; } /* a step away from the keys, so that they do not hide the first name */ for (const r of lay.rows) Object.assign(r, { p: pitch * .64, h: Math.min(THICK, pitch * .5) }); }
    /** All families: a mountain for each one, and the next one as far behind it as it must be to look over it. */
    function hills(list) {
      const floors = [], at = [], own = R.FAMILIES.map(([f]) => list.filter(i => rows[i].section === f)), counts = own.map(l => R.skyline(l.map(i => rows[i]))), peaks = counts.map(c => Math.max(...c)), high = clamp((room() - 7 * STRIP * .75) / ((peaks.reduce((a, b) => a + b, 0) || 1) * Math.sin(ISO) * .8), .12, .42); let z = -1;
      own.forEach((l, k) => { if (!l.length) return; const y = floors.length * .5, near = z, far = near - Math.max(STRIP + 1.2, 1 + .72 * peaks[k] * high * Math.tan(ISO)); R.pile(l.map(i => rows[i])).forEach((v, j) => { at[list.indexOf(l[j])] = { z: near - .6 - STRIP / 2, y: y + v * high, p: STRIP, h: high }; }); floors.push({ section: R.FAMILIES[k][0], near, far, y, n: l.length, peak: peaks[k], counts: counts[k] }); z = far; }); lay = { list, rows: at, floors, high, pitch: STRIP, deep: -z };
    }
    function build() { for (const m of [...range.children]) { m.geometry.dispose(); range.remove(m); } if (piles) for (const f of lay.floors) range.add(at(kit.weld(group(R.outlines(f.counts, lay.high).map(p => kit.extrude(p, STRIP))), { ...WOOD[f.section], hill: f }), 0, f.y, f.near - .6 - STRIP / 2)); }
    /** The mountains stand as solid bodies while nothing moves. For a move they are piles of beams. */
    const solid = () => piles && moving === 1 && s.t < .02;
    /** Starts the move to the next places. now: arrives at once. */
    function go(now) { build(); [body, ground].forEach((l, k) => l.forEach((b, i) => { Object.assign(was[k][i], b); if (!b.on && next[k][i].on) Object.assign(was[k][i], { ...next[k][i], on: 0 }); })); moving = now || still ? 1 : 0; if (moving) pose(1); }
    function pose(k) { const e = ease(k); [body, ground].forEach((l, j) => l.forEach((b, i) => { for (const q in b) b[q] = mix(was[j][i][q], next[j][i][q], e); })); place(); }
    const lifted = new Map(); // how far a beam has come up under the pointer
    /** Puts the beams and the floors where they belong: lying at t = 0, standing at t = 1. */
    function place() {
      const t = ease(clamp(s.t, 0, 1)), k = 1 - clamp(s.t * 2.5, 0, 1);
      body.forEach((b, i) => { const a = R.place(rows[i].low).left, z = R.place(rows[i].high).right, up = lifted.get(i) || 0; set(beams, i, [mix(a, b.x, t), mix(b.y + b.h / 2 + up * .4, 0, t), mix(b.z, b.zs, t)], [mix(z - a, b.v * meter, t) * b.on, mix(b.h * (1 - .6 * b.slim), .5, t) * b.on, mix(b.p * (1 + (b.p < .7 ? 1.4 : .12) * up) * (1 - .75 * b.slim), .5, t) * b.on], t * Math.PI / 2); });
      tones.forEach(({ i, n }, j) => { const b = body[i], up = lifted.get(i) || 0, q = b.on * b.slim * k, [x0, x1] = R.column(n); set(beads, j, [x0 + .04, b.y + b.h / 2 + up * .4, b.z], [q > .01 ? x1 - x0 - .08 : 0, b.h * q, b.p * (1 + (b.p < .7 ? 1.4 : .12) * up) * q]); });
      ground.forEach((g, i) => { const q = g.on * k; set(floors, i, [g.left, -.5, g.near], [q > .01 ? R.SPAN + 1.2 - g.left : 0, (.5 + g.y) * q, (g.near - g.far) * q]); });
      changed(beams, beads, floors); range.visible = solid(); beams.visible = !solid(); lines(); eng.touch();
    }

    // The light: from the key to the back, over all beams, with a ray on each one that has the note.
    let how = 'keep', by = 'section'; const bySection = () => by === 'section' && lay.floors.length > 1; // the two choices beside the button: who has come in goes on or not, and a whole section comes in or one instrument
    let front = 0, goal = 0, lit = null; // how far the light has come, and how far it goes. lit: something sounds
    /** The view of a phone is too narrow for the whole keyboard: it goes to a lit note that lies outside, but not under a finger. */
    const toward = n => { if (!phone || n !== s.note || hands.size || !live() || s.t > .02 || eng.anim?.flight) return; const { x } = eng.project(V(R.place(n).x, 0, 0)), by = x - clamp(x, 70, eng.w - 70); if (by) eng.pan(by, 0, still ? 0 : 450).then(() => calls.replan()); };
    /** The color of sound only while one hears it. A note that is chosen and silent has the same lines in ink, and pale lamps. */
    const heard = () => { const on = voices.size > 0 || !!s.tour; if (on === lit) return on; lit = on; for (const [l, hidden] of [[sheet, .25], [wave, .6]]) { l.role = on ? 'sound' : 'ink'; l.opt = on ? { hidden } : { hidden, width: 2 }; } rays.role = on ? 'swing' : 'ghost'; return on; };
    const solo = () => s.hover?.row ?? s.tour?.row ?? null, round = () => (s.tour?.way ? s.tour : null) /* all who have the note play it now */, back = () => (round() ? s.tour.end : solo() != null ? body[solo()].z : -lay.deep), reached = () => (s.note == null || piles ? [] : round() ? s.tour.rows : lay.list.filter(i => can(s.note, i) && body[i].z >= front - .01));
    let memo = {};
    /** Where a note is in each section, from the front to the back: [{ f: the floor, name, can: how many have it, out: where it lies when nobody has it, see beside(), at: the note on which the section plays: the nearest octave when nobody has the note, or null, who: those who can play it so that one can hear them }]. By instrument only those play who have the note. */
    function spots(n) {
      const alone = how === 'one' && !bySection(); if (memo.n !== n || memo.lay !== lay || memo.ask !== how + by) memo = { n, lay, ask: how + by, list: lay.floors.map(f => {
        const own = lay.list.filter(i => rows[i].section === f.section), able = own.filter(i => can(n, i)), plays = own.filter(i => sings(i) && (alone || !rows[i].x.tones)) /* a scale of its own is out of tune beside others */, at = plays.some(i => can(n, i)) ? n : bySection() ? R.octave(plays.map(i => rows[i]), n) : null; return { f, name: family(f.section), can: able.length, out: able.length ? null : R.beside(m => own.some(i => can(m, i)), n), at, who: at == null ? [] : plays.filter(i => can(at, i)) };
      }) }; return memo.list;
    }
    /** How high something must stand at a place to be seen over the keys and the mountains in front of it, in the usual view. */
    const veil = (x, z) => { const q = Math.tan(RANGE.az), up = 1 / Math.tan(RANGE.pol), over = (top, edge) => top - (edge - z) * up; return Math.max(over(TALL + RISE, 0), ...lay.floors.map(f => { const edge = f.near - .6 - STRIP, n = edge > z && piles ? R.keyAt(x + (edge - z) * q, .1) : null; return n == null ? 0 : over(f.y + lay.high * Math.max(...[-1, 0, 1].map(d => f.counts[n + d - R.LOW] || 0)), edge); })); };
    /** The front and the upper side of a box. */
    const hollow = (a, b, y, h, z, deep) => [[[a, y + h, z], [a, y, z], [b, y, z], [b, y + h, z], [a, y + h, z], [a, y + h, z - deep], [b, y + h, z - deep], [b, y + h, z]]];
    function lines() {
      const loud = heard(), all = round(), n = all ? s.note : s.hover?.key ?? s.note, i = all ? null : solo(), lies = s.t < .02 && moving === 1, on = n != null && lies && (i == null || !!s.tour), here = on && i == null ? spots(n) : [], { x, black } = R.place(n ?? HOME), paths = [], up = [], gone = [], to = [], color = lamps.geometry.attributes.aTone;
      if (on) {
        const h = TALL + (black ? RISE : 0) - (down.has(n) ? DIP : 0) + .04; let path = [[x, h, black ? BLACK : LONG], [x, h, 0]]; paths.push(path);
        lay.floors.every((f, k) => { if (f.near < front) return false; const y = f.y + (piles ? .06 : lay.rows[0].h + .08), c = piles ? f.counts[n - R.LOW] * lay.high : 0, z = f.near - .45, far = z - STRIP - .3; path.push([x, y, f.near]); if ((here[k]?.out && here[1]) || (all && !all.lit.has(f))) paths.push(path = []); /* the light goes around a section that does not have the note, or that is silent now */ else if (c) path.push([x, y, z], [x, y + c + .16, z], [x, y + c + .16, far], [x, y, far]); path.push([x, y, Math.max(f.far, front)]); return true; });
        if (i == null) for (const k of reached()) { const b = body[k], x = R.place(all?.notes.get(k) ?? n).x; up.push([[x, b.y + b.h, b.z], [x, b.y + b.h + (names ? 1.2 : 2), b.z]]); }
      }
      const lamp = (k, at, f, from, high, more) => { const [a, b] = high ? R.column(at) : [0, 1]; set(lamps, k, [a - .15 - more, f.y + from, f.near - .45 + more], high ? [b - a + .3 + 2 * more, high + .12 + more, STRIP + .3 + 2 * more] : [0, 0, 0]); };
      const alone = here[0]?.out && !here[1]; holes.opt.width = here[1] ? 3 : 2; sheet.opt.width = piles ? (loud ? 4 : 1) : loud ? 6.4 : alone ? 1 : 2; // the lamps and the marks carry the picture, and the way between them is thin
      for (let k = 0; k < 2 * L; k++) { set(lamps, k, [0, 0, 0], [0, 0, 0]); if (k >= L) set(floors, k, [0, 0, 0], [0, 0, 0]); } lay.floors.forEach((f, k) => {
        const o = here[k], seen = o && (all || f.near >= front), at = o?.out ? o.at : n, now = piles && all?.lit.get(f); lamp(k, at, f, 0, seen && piles && at != null ? f.counts[at - R.LOW] * lay.high : 0, 0); lamp(L + k, now?.at, f, (now?.from ?? 0) * lay.high, (now?.size ?? 0) * lay.high, .06); color.array[k] = painted(loud && !all && at === n ? M.sound : M.white); color.array[L + k] = painted(M.sound);
        if (seen && o.out && here[1]) { const { a, b, foot, top, level, end, z } = o.hole ??= hole(o, n), deep = piles ? STRIP : f.near - f.far - .9; set(floors, L + k, [a, foot, z], [b - a, top - foot, deep]); gone.push(...hollow(a, b, foot, top - foot, z, deep)); to.push([[end < a ? a : b, level, z], [end, level, z]]); }
      }); changed(lamps, floors); color.needsUpdate = true;
      const j = s.hover?.row ?? s.tour?.row ?? (n == null ? s.one : null), r = rows[j];
      // A row for each instrument: where they are few, each one shows that it does not have the note. In a large family this would be a ladder of forty marks, so only the one under the pointer and the chosen one do, or, when nobody has the note, the one who comes nearest.
      if (n != null && lies && !piles) for (const k of s.hover?.row != null ? [s.hover.row] : s.one != null ? [s.one] : here[1] ? [] : icons() ? lay.list : here[0]?.out ? [lay.list.find(i => can(here[0].out.to, i))] : []) {
        const b = body[k], out = lay.list.includes(k) && b.z >= front - .01 && R.beside(m => can(m, k), n); if (!out) continue; const [p, q] = R.column(n), [c, d] = R.column(out.to), y = b.y + b.h / 2, z = b.z + b.p / 2; gone.push(...hollow(p, q, b.y, b.h, z, b.p)); to.push(out.to < n ? [[p, y, z], [d, y, z]] : [[q, y, z], [c, y, z]]);
      } drops.set(r && lies && !piles ? [R.place(r.low).left, R.place(r.high).right].map(q => [[q, body[j].y + .1, body[j].z], [q, .05, -.1], [q, TALL + .03, 0], [q, TALL + .03, LONG]]) : []); sheet.set(paths); rays.set(up); holes.set(gone); ways.set(to);
      const low = s.tour?.note ?? rows[s.hover?.row]?.low ?? n ?? rows[s.one]?.low; wave.set(s.t > .98 && low != null ? standing(low) : []);
    }
    /** The empty box that stands where a section would play a note, as wide as a lamp, and the level of its dotted line: high enough to be seen behind the mountains in front. The line ends at the note that the section plays in its place, or at the end of what it can play. */
    function hole({ f, out, at }, n) { const [p, q] = R.column(n), a = p - .15, b = q + .15, z = f.near - .45, goal = at ?? out.to, [c, d] = R.column(goal), end = goal < n ? d + .15 : c - .15, clear = (x0, x1) => Math.max(...Array.from({ length: Math.ceil(Math.abs(x1 - x0)) + 1 }, (_, i) => veil(Math.min(x0, x1) + i, z))); return { a, b, z, end, foot: f.y, top: Math.max(f.y + 1.7, clear(a, b) + 1.5), level: Math.max(f.y, clear(a, end)) + .35 }; }
    /** The wave of a note, upright over its key: of the one that is pressed, or of the lowest one of an instrument. Each belly is half a wave. */
    const standing = low => { const long = R.waveOf(low), x = R.even(low), end = Math.min(TOP, long), swing = Math.cos(beat * 5); return [1, -1].map(q => Array.from({ length: 81 }, (_, k) => { const y = end * k / 80; return [x + q * Math.sin(2 * Math.PI * y / long) * 1.5 * swing, y * meter, PLACE + 1]; })); };
    let beat = 0;
    /** Marks what belongs together. The color of sound: the lit key and all that can play it. The mark of the pointer: a beam with all its keys, or a key with all its beams. */
    function light() {
      const all = round(), i = all ? null : solo() ?? (s.note == null && s.hover?.key == null ? s.one : null), n = s.tour?.note ?? s.note, part = (mesh, at, n = 1) => ({ mesh, at, n }), marks = [], loud = heard() || i != null || s.hover?.key != null ? [] : marks /* a silent note is only marked, and what is under the pointer comes before it */, own = (k, n) => (rows[k].only ? part(beads, tones.findIndex(q => q.i === k && q.n === n)) : part(beams, k)); // of a rod only the bead of this note
      if (all) { if (piles) loud.push(part(lamps, L, L)); else for (const k of all.rows) loud.push(own(k, all.notes.get(k))); if (s.hover?.row != null && !piles) marks.push(part(beams, s.hover.row)); }
      else if (i != null) { const r = rows[i], a = Math.max(R.LOW, r.low); if (!piles || s.t > .5) (s.tour ? loud : marks).push(part(beams, i)); if (s.tour && r.only && can(n, i)) loud.push(own(i, n)); if (!s.tour && r.only && (!piles || s.t > .5)) for (const n of r.only) marks.push(own(i, n)); if (!s.tour) marks.push(...(r.only ? [...r.only].map(n => part(keys, n - R.LOW)) : [part(keys, a - R.LOW, Math.min(R.HIGH, r.high) - a + 1)])); }
      else { if (n != null && s.t < .02) { if (piles) lay.floors.forEach((f, k) => { if (f.counts[(s.hover?.key ?? n) - R.LOW]) loud.push(part(lamps, k)); }); for (const k of reached()) loud.push(own(k, n)); } if (s.hover?.key != null) { marks.push(part(keys, s.hover.key - R.LOW)); if (s.t < .02 && !piles) for (const k of lay.list.filter(k => can(s.hover.key, k))) marks.push(own(k, s.hover.key)); } }
      if (n != null && n >= R.LOW && n <= R.HIGH) loud.push(part(keys, n - R.LOW)); eng.highlight(marks.length ? marks : null); eng.sounds(lit && loud.length ? loud : null);
    }
    const show = () => { lines(); light(); eng.touch(); };
    /** The light starts at the key and runs to the back. */
    const shine = n => { s.note = n; goal = back(); front = still ? goal : 0; show(); };

    // Small models: one at the end of each beam when there is room, one for each mountain, and one for the beam under the pointer.
    const made = new Map(), thing = i => { if (!made.has(i)) { const g = smallOf(small, kit, rows[i].id); let m; try { m = group(kit.pack(Object.assign(g, { one: true }))); } catch { m = group(g); } const b = new T.Box3().setFromObject(m), size = b.getSize(V(0, 0, 0)); made.set(i, { m, b, size, mid: b.getCenter(V(0, 0, 0)) }); } return made.get(i); };
    const put = (i, k, x, y, z, data) => { const { m, b, mid } = thing(i); m.scale.setScalar(k); m.position.set(x - mid.x * k, y - b.min.y * k, z - mid.z * k); m.userData = { ...data, era: rows[i].x.era }; return m; };
    /** A model at the low end of its beam, as large as the room allows. tail: at the high end, where it covers no name. */
    const stand = (i, high = icon(), tail = false) => { const k = fitting(i, high), p = next[0][i], half = thing(i).size.x * k / 2, x = tail ? Math.min(R.SPAN + 1, R.place(rows[i].high).right + 1 + half) : R.place(rows[i].low).left - .5 - half; return put(i, k, x, p.y, p.z, { row: i, part: facts(i) }); };
    /** A model in its true size, beside its standing beam. */
    const life = i => { const { size } = thing(i); return put(i, meter, R.even(rows[i].low) + .5 + size.x * meter / 2, 0, PLACE + .5, { row: i, part: facts(i) }); };
    /** Behind the end of its mountain. Two mountains go on to the last key, and behind the end of the woodwinds the piano hides it: there it stands on the low end. */
    const emblem = f => { const i = index.get(SIGN[f.section]); if (i == null || !small[SIGN[f.section]]) return null; const { size } = thing(i), last = f.counts.findLastIndex(c => c), scale = Math.min(Math.min(5 /* a higher one would cover the model behind */, (f.near - f.far) * 1.1) / size.y, 6.5 / size.x, 7 / size.z), free = R.place(R.PIANO[1]).right + .4 + size.x * scale / 2 /* a note that the family does not have gets its mark on the ground before this */, x = { keyboards: 61.8, percussion: 55.5, electronic: 63.8 }[f.section] ?? Math.max(free, R.column(R.LOW + last)[1] + 3), under = f.counts.filter((_, k) => Math.abs(R.place(R.LOW + k).x - x) < 1.5); return put(i, scale, x, f.y + Math.max(0, ...under) * lay.high, f.near - .6 - STRIP / 2, { floor: f }); };
    let lined = [];
    /** A church organ in its true size would hide all others. */
    const fits = i => { const { size } = thing(i); return size.y < 4 && size.x * meter < 18; };
    /** The models in their true size: only as many as can stand without hiding each other. */
    function lineUp() { const order = lay.list.filter(i => sizes[i]).sort((a, b) => (KNOWN.indexOf(rows[a].id) + 1 || 99) - (KNOWN.indexOf(rows[b].id) + 1 || 99)), some = order.filter(i => small[rows[i].id] && next[0][i].v && fits(i)), taken = [[R.SPAN - 6, R.SPAN + 5]]; lined = []; if (s.one != null && next[0][s.one].v && fits(s.one)) some.unshift(s.one); for (const i of new Set(some)) { const { size } = thing(i), a = R.even(rows[i].low) - .5, z = a + 1.1 + size.x * meter; if (taken.some(([p, q]) => a < q && z > p)) continue; taken.push([a, z]); lined.push(i); } return lined.map(life); }
    function fill() { things.clear(); mate.clear(); if (moving === 1) { if (s.t < .02) { for (const m of piles ? lay.floors.map(emblem).filter(Boolean) : icons() ? lay.list.map(i => stand(i)) : []) things.add(m); } else if (s.t > .98) for (const m of lineUp()) things.add(m); } renumber(); }
    const renumber = () => { if (!live()) return; eng.highlight(null); eng.sounds(null); eng.index(); light(); };
    /** The model of the beam under the pointer, or of the chosen one. */
    function guest(i) { const j = i ?? s.one, old = mate.children[0]; if ((old?.userData.row ?? null) === j) return; mate.clear(); if (j != null && lay.list.includes(j)) { if (s.t < .02 && !piles) mate.add(stand(j, 5.5, true)); else if (s.t > .98 && next[0][j].v && !lined.includes(j) && fits(j)) mate.add(life(j)); } if (old || mate.children.length) { renumber(); eng.touch(); } }

    // The drawing of the sizes: a line for each meter, and how long a wave is at each pitch.
    const ruler = () => Array.from({ length: Math.floor(TOP) }, (_, i) => [[-1, (i + 1) * meter, -7], [R.SPAN + 1, (i + 1) * meter, -7]]);
    const noteAt = k => Math.max(R.LOW, 69 + 12 * Math.log2(C_AIR * k / TOP / 440)) /* where the curve reaches the top of the drawing */, waves = [[1, '1 wave'], [.5, '\u00bd wave'], [.25, '\u00bc wave']].map(([k, text]) => { const list = [noteAt(k)]; for (let n = Math.ceil(list[0] * 2 + .01) / 2; n <= R.HIGH; n += .5) list.push(n); return { k, text, path: () => list.map(n => [R.even(n), R.waveOf(n) * k * meter, PLACE]) }; });

    /** A beam that is longer than the drawing is high ends with the sign of a break. */
    const cuts = () => lay.list.filter(i => sizes[i]?.value > TOP && next[0][i].v).flatMap(i => [0, .7].map(d => { const b = next[0][i], y = TOP * meter - 2.4 + d; return [-.9, -.3, .3, .9].map((x, k) => [b.x + x, y + (k % 2 ? .55 : 0), b.zs + .4]); }));

    // The view. The slider moves from the one to the other.
    const boxes = k => { const f = (x0, y0, z0, x1, y1, z1) => new T.Box3(V(x0, y0, z0), V(x1, y1, z1)), size = [-2, -2, -5, R.SPAN + 4, TOP * meter, LONG], [a, b] = [Math.min(...lay.list.map(i => R.place(rows[i].low).left), 60), Math.max(...lay.list.map(i => R.place(rows[i].high).right), 4)]; // the ground, and what stands on it
      return [[lay.left, 0, -lay.deep, R.SPAN + (phone ? 1.2 : 3.4), lay.floors.at(-1)?.y ?? 0, BAR + (phone ? 2 : 2.4)], [mix(a, 32, .3), 0, -lay.deep + 2, mix(b, 32, .3), top, -lay.deep + 3]].map(c => f(...c.map((v, i) => mix(v, size[i], k)))); };
    /** The room for the title above the standing beams, in units. The page moves a drawing down when a body stands behind the title, but it does not see lines and names. */
    const head = () => { const cap = document.getElementById('cap'), stage = eng.canvas.parentElement; if (phone || !cap) return 0; const o = stage.getBoundingClientRect(), b = cap.getBoundingClientRect(); return clamp((b.bottom - o.top) * eng.h / (o.height || 1) - (eng.inset?.[2] || 0), 0, 140) * unit(); };
    const sight = (t, az) => { const k = ease(clamp(t, 0, 1)), v = { az: az ?? mix(RANGE.az, SIZE.az, k), pol: mix(RANGE.pol, SIZE.pol, k) }; return { ...v, ...kit.framing(boxes(k), v.az, v.pol, [.6, .8 + k * head(), phone ? .6 : 54 * unit() /* the row of buttons below. A high drawing is smaller than unit() tells */]) }; }, seat = () => Object.assign(c.view, sight(s.t));
    /** Moves the view from where it is to the one that shows all of the present choice. */
    function travel(ms = 800) { seat(); if (!live()) return; const px = eng.scale(), from = eng.ctl.target.clone(), [az, pol] = eng.looks(); eng.home(); if (still) return void calls.replan(); const [a, p] = eng.looks(), zoom = eng.cam.zoom, target = eng.ctl.target.clone(); eng.cam.zoom *= px / eng.scale(); eng.ctl.target.copy(from); eng.place(az, pol); eng.fly({ az: a, pol: p, zoom, target }, ms).then(() => calls.replan()); }

    // The text beside the drawing.
    const row = (label, list, press, two) => { const d = el('div', { className: `range-chips${two ? ' two-ways' : ''}`, role: 'group', 'aria-label': label }); d.append(...list.map(([id, text]) => el('button', { type: 'button', 'data-id': id, onclick: () => press(id) }, text))); return d; };
    const modes = row('What the drawing shows', [[0, 'What it can play'], [1, 'Size and pitch']], slide, true), chips = row('Which instruments', [['all', 'All'], ['orchestra', 'Orchestra'], ...[...R.FAMILIES].reverse()], choose), halves = row('Which part of the family', [], choose), panel = el('div', { id: 'part-panel', className: 'range-text' });
    const now = el('p', { className: 'now', role: 'status' }), more = el('p', { className: 'when' }), hear = button('', () => (round() ? quiet() : tour()), 'line hear'), takes = el('span', { className: 'when' }), which = el('details', { className: 'which' }), card = el('section', { className: 'one' }), idea = el('p', { className: 'when' }, 'The same note in another octave is called doubling. It makes a sound fuller, and orchestras do it most with very high and very low notes. ', cite(DOUBLING));
    /** The two choices of how one hears a note. A new one ends what plays, and it begins again in the new way. */
    const ask = f => id => { const was = how + by; f(id); if (how + by === was) return; if (round()) { quiet(); tour(); } else { write(); show(); } }, hows = row('How they come in', [['keep', 'Keep playing'], ['one', 'One at a time']], ask(id => { how = id; }), true), whos = row('Who comes in', [['section', 'By section'], ['each', 'By instrument']], ask(id => { by = id; }), true), play = el('div', { className: 'turns' }, el('div', { className: 'start' }, hear, takes), hows, whos); panel.append(now, play, more, card, which, idea); side.append(el('section', { className: 'range-side', 'aria-label': 'Range' }, modes, chips, halves, panel)); // one box: on a phone the page hides what stands beside a panel
    const ofWave = n => `Its wave is ${R.long(R.waveOf(n))} long in the air. An open tube needs half of it, ${R.long(R.waveOf(n) / 2)}, and a closed one a quarter, ${R.long(R.waveOf(n) / 4)}.`;
    const say = r => `${pretty(r.x.range.low)} to ${pretty(r.x.range.high)}`;
    /** Why the size fits to the note, or does not. */
    function why(r) {
      const m = sizes[index.get(r.id)], w = R.waveOf(r.low), it = m && R.long(m.value), fits = m && m.value / w; if (!m) return ['We have no measure of its length yet, so it does not stand in the drawing.'];
      const plain = /^(overall |total )?length$/i.test(m.what), size = plain ? `It is ${it} long.` : `${m.what}: ${it}.`, bent = ' Its tube is folded, so the instrument is shorter than that.', tube = /^length.*tube/i.test(m.what), hs = String(r.x.hs);
      const [text, ...refs] = {
        open: [`Half a wave must fit into its tube: ${R.long(w / 2)}. ${size}`, PIPES],
        cone: [`Its tube gets wider and wider, so it counts as an open one: half a wave must fit, ${R.long(w / 2)}. ${size}${fits < .33 ? bent : fits > .4 && fits < .48 ? ' The tip of the cone is cut off, and the reed takes the place of the missing part.' : ''}`, CONES],
        high: [`Its lowest tones are too weak, so the player starts with the second one. There a whole wave must fit into the tube: ${R.long(w)}. ${size}`, PIPES],
        closed: [`${/panpipe/.test(r.id) ? 'Each pipe is closed at its lower end' : /slide-whistle/.test(r.id) ? 'A piston closes the end of its tube' : 'The reed closes one end of its tube'}, so a quarter of a wave is enough: ${R.long(w / 4)}. ${size}${fits < .15 ? bent : ''} An open tube would need twice as much.`, PIPES],
        pipes: [`In an open pipe stands half a wave: ${R.long(w / 2)}. ${size}`, PIPES],
        lids: [`Its longest pipes have a lid. Then a quarter of a wave is enough: ${R.long(w / 4)}. Open pipes would need twice as much, and would not fit. ${size}`, PIPES],
        brass: [`${size} ${tube || /alphorn|cornett/.test(r.id) ? '' : 'Its tube is wound up and much longer than that. '}The lips choose among many tones of one tube. ${/^423\.23/.test(hs) ? 'Valves make the tube longer, and the notes deeper.' : /^423\.22/.test(hs) ? 'The slide makes the tube longer, and the notes deeper.' : /^423\.21/.test(hs) ? 'Holes make the tube shorter, and the notes higher.' : 'It has no valves, so there are gaps between its low notes.'}`, LIPS],
        string: [`${size} A string does not follow the wave in the air. A thick, heavy string swings slowly, so it can be much shorter.`, STRINGS],
        voice: [`The voice cheats: from the vocal folds to the lips it is only ${it}. The folds themselves are 12 to 25 mm long. They are soft and swing slowly.`, FOLDS],
        speaker: [`${size} A loudspeaker can sound at each pitch, so here the size says nothing about the note.`],
        reed: [`${size} A small tongue of metal swings in the stream of air. Its own weight and stiffness set the pitch, and not the size of the box.`, REEDS],
        bar: [hs[0] === '2' ? `${size} What swings here is a skin. It does not follow the wave in the air: the tighter it is, the higher the note.` : `${size} What swings here is solid, and not air in a tube. Its thickness and its stiffness count too, so it does not follow the wave in the air.`],
        hollow: [`${size} It is hollow, but no tube. The air in it bounces like a spring, all at once. The holes set the pitch: the more of them are open, the higher the note.`, HOLLOW],
        other: [`${size} It follows another rule than a straight tube.`],
      }[R.rule(r.x)]; return [`The wave of its lowest note, ${pretty(r.low)}, is ${R.long(w)} long in the air. `, text, ...[...refs, m.ref].filter(Boolean).flatMap(q => [' ', cite(q)])]; // the physics, and where the size comes from
    }
    function write() {
      const n = sweep ? HOME : s.note, r = rows[s.one], list = n == null ? [] : lay.list.filter(i => can(n, i)), size = s.t > .5, all = n == null || size ? [] : spots(n), out = all.filter(o => o.out), { steps, long } = comeIn(all), some = lay.floors.length > 1; const kin = R.kinOf(s.filter), parts = R.HALVES.filter(h => h[1] === kin); halves.hidden = !parts.length; halves.replaceChildren(...[[kin, 'All of them'], ...parts.map(([id, , text]) => [id, text])].map(([id, text]) => el('button', { type: 'button', 'data-id': id, onclick: () => { choose(id); halves.querySelector(`[data-id="${id}"]`)?.focus({ preventScroll: true }); } }, text)));
      for (const [box, id] of [[chips, kin], [halves, s.filter], [modes, size ? '1' : '0'], [hows, how], [whos, by]]) for (const b of box.children) { const on = b.dataset.id === id; b.setAttribute('aria-pressed', on); if (on) box.scrollLeft = b.offsetLeft - box.offsetLeft - (box.clientWidth - b.offsetWidth) / 2; /* on a phone the row slides */ }
      const tells = el('p', {}, ...(size && n != null ? [el('b', {}, `${R.tell(n)}. `), ofWave(n)] : size && !r ? ['Each beam is as tall as its instrument is long. An open tube must hold half a wave, and a tube with one closed end a quarter. Strings and voices know other tricks: they stay far below the curves. ', cite(PIPES)] : n == null ? ['Press a key of the great keyboard.'] : [el('b', {}, `${R.tell(n)}. `), R.reach(list.length, lay.list.length, R.NOUN[s.filter]), ...(!out.length ? [] : [' ', some ? R.missing(out.map(({ name, out, at }) => ({ name, side: out.side, joins: at && at - n }))) : `It is ${R.distance(out[0].out, 'their')}`])])); if (tells.textContent !== now.textContent) now.replaceChildren(...tells.childNodes); /* a screen reader says them only when they are new */ now.style.minHeight = ''; now.hidden = n == null && !!r; more.textContent = size ? !names || lay.list.length > MANY ? 'These are only the best known ones. Choose a family to see more.' : '' : (n != null && R.about(n)) || ''; more.hidden = !more.textContent;
      play.hidden = !all.length || !(steps[0] || some || list[0] != null); hear.hidden = !steps[0]; hear.textContent = round() ? 'Stop' : list.length ? 'Hear this note' : 'Hear it in other octaves'; hows.hidden = steps.length < 2; whos.hidden = !some; const units = steps.filter(s => s.group).length; takes.textContent = units > 1 ? `${units} ${bySection() ? 'sections' : 'instruments'}, ${R.lasting(long)}` : steps[0] ? steps[0].list[0].name : list[0] != null ? 'There is no sound for it yet.' : 'Nobody has this note.'; idea.hidden = !out.some(o => o.at != null);
      const each = n == null || size ? lay.list.filter(i => !size || next[0][i].v) : list; which.hidden = !each.length; which.replaceChildren(el('summary', {}, each === list ? 'Which ones?' : `${each.length} names`), el('ul', {}, ...[...each].reverse().map(i => el('li', {}, button(rows[i].name, () => pick(i, true))))), ...(without() > 0 && !size ? [el('p', { className: 'when' }, `${without()} more are not counted, because they have no fixed range: many drums, and machines that can play any note.`)] : []));
      card.hidden = !r; if (r) card.replaceChildren(button('Close', () => pick(null), 'close'), el('h2', {}, r.name), el('p', { className: 'when' }, `${say(r)}. ${r.x.range.note ? `${r.x.range.note.replace(/\.?$/, '.')} ` : ''}`, cite(r.x.range.ref)), !sings(s.one) ? el('p', { className: 'when' }, ...silence(r.x)) : el('div', { className: 'three', role: 'group', 'aria-label': 'Play' }, ...R.three(r).map(k => button(pretty(k === r.low ? r.x.range.low : k === r.high ? r.x.range.high : k), () => { quiet(); sing(r, [k]); }))), !size && n != null && !can(n, s.one) && away(r, n), el('p', {}, ...(size ? why(r) : [r.x.what])), ...(modelOf(r.id)?.id === r.id ? [button('Take it apart', () => open({ scene: 'workshop', arg: r.id }))] : []), button('Read about it', () => open({ scene: 'field', arg: r.id })));
    }
    /** The chosen instrument does not have the lit note: how far it is, and the octave of it that the instrument has. */
    const away = (r, n) => { const at = R.octave([r], n, 1); return el('p', {}, `${pretty(n)}: ${R.distance(R.beside(k => R.reaches(r, k), n))}${at == null ? '' : ` ${R.nearest(n, at)}`}`, ...(at != null && sings(s.one) ? [el('br'), button(`Hear ${pretty(at)}`, () => { quiet(); sing(r, [at]); })] : [])); };
    const words = () => (s.t > .5 ? 'Low notes are long waves, so large instruments sound low. Touch an instrument to see its name and its wave.' : piles ? 'Play the long keyboard. The higher a mountain, the more instruments can play that key.' : 'Each beam covers the keys that an instrument can play. Press a key, or a beam.');
    const tellAll = () => { c.caption = words(); const cap = document.getElementById('cap'); if (live() && cap) cap.textContent = c.caption; }, mark = () => setArg(R.address({ filter: s.filter, size: s.t > .5, one: rows[s.one]?.id }, s.one != null && R.homeOf(rows[s.one])));

    // What the visitor does.
    function choose(f) { quiet(); sweep = null; s.filter = f; if (s.one != null && !R.chosen(rows[s.one], f)) s.one = null; if (!s.own && s.t < .5) s.note = f === 'all' ? HOME : null; /* a family opens in its own colors, unless the visitor wants to see a note in it */ settle(); }
    /** The choice has changed: new places, a new view, new words. */
    function settle() { plan(); s.hover = null; front = goal = back(); go(); fill(); measures(); travel(); refresh(); write(); tellAll(); mark(); show(); }
    /** An instrument is chosen. loud: it also plays. From the mountains the way goes to the rows of its family. */
    function pick(i, loud) { quiet(); land(); s.one = i; s.hover = null; if (i != null) s.note = null; if (i != null && (piles || !lay.list.includes(i))) { s.filter = R.homeOf(rows[i]); settle(); } else { if (names) label(); if (s.t > .98) fill(); else guest(null); refresh(); write(); mark(); show(); } if (loud && i != null && sings(i)) sing(rows[i]); }
    let timers = []; const after = (ms, f) => timers.push(setTimeout(f, ms)), voices = new Map();
    function quiet() { timers.forEach(clearTimeout); timers = []; const t = s.tour; if (!t) return; s.tour = null; t.voice?.stop(); for (const n of [...down]) if (!voices.has(n)) press(n, false); front = goal = back(); if (t.way) { guest(null); write(); } show(); }
    const strike = (id, n, o) => { const t = tone(lib.get(id), n); return sound.play(id, t.note, { ...o, bend: t.bend }); }; // a scale of its own has other steps than the keys
    /** Waits for the recordings of an instrument, but not for long: then the light on the key and its sound come together. The click that asks for it wakes the sound, because a browser listens to a click only. */
    const load = id => Promise.race([sound.ready(id).catch(() => {}), new Promise(r => setTimeout(r, 1500))]);
    /** An instrument plays notes with its own sound, one after the other: normally its lowest, its middle and its highest one. Each note starts when its time has come, and not before: a note that is planned ahead cannot be called back. */
    function sing(r, list = R.three(r)) {
      const i = index.get(r.id), mine = (s.tour = { row: i, note: null, voice: null }), step = k => {
        if (s.tour !== mine) return; const n = list[k]; if (n == null) { s.tour = s.note = null; front = goal = back(); return show(); }
        mine.voice = strike(r.id, n); mine.note = s.note = n; front = goal = body[i].z; press(n, true); show(); after(2000 * BEAT - 110, () => { mine.voice.stop(); press(n, false); show(); }); after(2000 * BEAT, () => step(k + 1));
      }; sound.wake?.(); show(); load(r.id).then(() => step(0));
    }
    /** Who comes in when the note is played now, and when. all: from spots(). For a whole section some of its players come in: the best known ones, and as different ones as there are. */
    function comeIn(all) {
      const known = i => { const k = KNOWN.indexOf(rows[i].id) + 1; return k || (Object.values(SIGN).includes(rows[i].id) ? KNOWN.length : 99); }, who = o => (!bySection() ? o.who : R.band(o.who.map(i => ({ i, kind: `${R.rule(rows[i].x)} ${String(rows[i].x.hs).slice(0, 3)} ${dies(sounds[rows[i].id])}`, rank: known(i) < 99 ? 0 : sounds[rows[i].id].files ? 1 : 2 })).sort((a, b) => known(a.i) - known(b.i)), SOME).map(x => x.i));
      return turns(all.filter(o => o.who.length).map(o => ({ o, name: o.name, of: lay.list.filter(i => rows[i].section === o.f.section && can(o.at, i)).length, joins: o.at !== s.note && `${R.shift(o.at - s.note)}, on ${pretty(o.at)}`, list: who(o).map(i => ({ i, id: rows[i].id, name: rows[i].name, notes: true, short: dies(sounds[rows[i].id]), heavy: !sounds[rows[i].id].files && ofNodes(sounds[rows[i].id]), ...tone(rows[i].x, o.at) })) })), { keep: how === 'keep', each: !bySection() });
    }
    /** All sections or all instruments that have the note play it, in the way that the visitor has chosen. The light and the words come with the sound: the clock of the sound card says when. */
    function tour() {
      land(); const n = s.note, all = spots(n), way = comeIn(all), { steps } = way, each = !bySection(), notes = new Map(steps.flatMap(q => q.list.map(x => [x.i, x.bend ? n : x.note]))), ids = new Map(way.events.map(e => [e.id, e.note]));
      const mine = (s.tour = { way, step: -1, row: null, rows: [], notes, come: new Map(), lit: new Map(), note: n, end: 0, look: null, voice: { stop: () => play.stop() } }), enter = k => {
        if (s.tour !== mine || k <= mine.step) return; mine.step = k; const { list, on, group, title, more } = steps[k], f = group?.o.f; mine.rows = on.map(x => x.i); mine.row = each ? list[0]?.i ?? null : null;
        if (f) { mine.end = !piles && each ? body[mine.row].z : f.far + .01; mine.come.set(f, (mine.come.get(f) ?? 0) + list.length); }
        mine.lit = new Map(all.map(({ f, at }) => [f, at, mine.rows.filter(i => rows[i].section === f.section).length]).filter(q => q[2]).map(([f, at, size]) => [f, each ? { at, from: mine.come.get(f) - size, size } : { at, from: 0, size: f.counts?.[at - R.LOW] }])); // one instrument is one layer of its mountain, and a section is all of it
        front = goal = back(); now.replaceChildren(el('b', {}, title), more && ` ${more}`); firm(); guest(mine.row); show();
      }, firm = () => { now.style.minHeight = `${now.offsetHeight}px`; }; // a shorter text does not move the button that stops it
      sound.wake?.(); front = goal = 0; press(n, true); write(); firm(); show(); after(900, () => { if (mine.step < 0) now.textContent = 'The instruments get ready\u2026'; });
      const play = perform(way.events, gentle(spare(sound, id => ids.get(id))), { place: HALL, on: e => enter(e.step), end: () => quiet() }); mine.look = play.look;
    }
    /** Who sounds when a key is pressed: the chosen instrument if it can, the piano, or below and above it the pipe organ. */
    const voice = n => (s.one != null && can(n, s.one) ? rows[s.one].id : inPiano(n) ? 'grand-piano' : 'pipe-organ');
    function note(n, on, force = .8) { if (on) { sweep = null; quiet(); voices.get(n)?.stop(); voices.set(n, strike(voice(n), n, { force })); s.hover = null; s.own = true; press(n, true); shine(n); write(); } else { voices.get(n)?.stop(); voices.delete(n); press(n, false); show(); } toward(n); }

    // A finger or the mouse on the great keyboard plays it. Whoever slides on plays the next keys, and the drawing stays where it is.
    const stage = eng.canvas.parentElement, spot = e => { const r = stage.getBoundingClientRect(), k = eng.w / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; }, under = e => { const h = eng.pick(...spot(e)); return h?.mesh === keys ? R.LOW + h.index : null; }, hands = new Map(), stop = new AbortController(), { signal } = stop;
    stage.addEventListener('pointerdown', e => { if (!live() || e.button || e.ctrlKey || e.target !== eng.canvas) return; const n = under(e); if (n == null) return; e.stopImmediatePropagation(); e.preventDefault(); hands.set(e.pointerId, n); note(n, true, .8); }, { capture: true, signal });
    addEventListener('pointermove', e => { if (!hands.has(e.pointerId)) return; const n = under(e), before = hands.get(e.pointerId); if (n === before) return; if (before != null) note(before, false); hands.set(e.pointerId, n); if (n != null) note(n, true, .7); }, { signal });
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (!hands.has(e.pointerId)) return; const n = hands.get(e.pointerId); hands.delete(e.pointerId); if (n != null) note(n, false); }, { signal });
    document.addEventListener('visibilitychange', () => { if (document.hidden) quiet(); }, { signal }); // a page that nobody sees is silent, and it does not go on in the middle
    addEventListener('blur', () => { for (const n of hands.values()) if (n != null) note(n, false); hands.clear(); }, { signal }); // another window takes the pointer, and its end is not heard here
    /** The point of a plane under a point of the stage: the plane of a height y, or of a depth z. */
    const meets = (x, y, on, v) => { const a = eng.unproject(x, y, -1), d = eng.unproject(x, y, 1).sub(a); return a.addScaledVector(d, (v - a[on]) / d[on]); };
    /** The row under a point of the stage, found on the floors at rest: a beam that rises under the pointer does not run away from it, and a thin one is easy to hit. */
    function rowAt(x, y) { for (const f of lay.floors) { const { x: px, z } = meets(x, y, 'y', f.y + lay.rows[0].h); if (z > f.near || z < f.far) continue; let best = null, far = lay.pitch * .75; for (const i of lay.list) { const r = rows[i], q = Math.abs(next[0][i].z - z), { left } = R.place(r.low); if (r.section === f.section && q < far && px > (names ? lay.left : left - .6) && px < R.place(r.high).right + .6) { best = i; far = q; } } return { row: best, floor: f }; } return null; }
    const facts = i => { const r = rows[i], m = sizes[i]; return { name: r.name, note: s.t < .5 ? `${say(r)}${r.only ? `, but only ${r.only.size} notes of it` : ''}.${s.note == null || can(s.note, i) ? '' : ` ${pretty(s.note)}: ${R.distance(R.beside(m => can(m, i), s.note))}`}` : m ? `${m.what}: ${R.long(m.value)}. The wave of its lowest note, ${pretty(r.low)}, is ${R.long(R.waveOf(r.low))} long.` : '', row: i, node: { mesh: beams, at: i, n: 1 } }; };
    /** A mountain, and the key below the pointer. */
    const onHill = (f, n) => ({ name: family(f.section), note: n == null ? `${f.n} with a range.` : `${f.counts[n - R.LOW] || 'None'} of ${f.n} can play ${pretty(n)}.`, floor: f.section, key: n ?? undefined, node: null });
    const toKey = n => ({ name: R.tell(n), note: s.t > .5 ? `Its wave is ${R.long(R.waveOf(n))} long in the air.` : R.reach(lay.list.filter(i => can(n, i)).length, lay.list.length, R.NOUN[s.filter]), key: n, node: { mesh: keys, at: n - R.LOW, n: 1 } });
    /** What a thing, or a parent of it, says about itself. */
    const said = (o, k) => { for (; o; o = o.parent) if (o.userData[k] != null) return o.userData[k]; return null; };
    function find(x, y) {
      const hit = eng.pick(x, y), m = hit?.mesh; if (m === keys || phase(s.t) === 1) return null; const model = said(m, 'row'); if (model != null) { const p = s.t < .02 && mate.children[0]?.userData.row === model ? rowAt(x, y) : null; return p?.row != null ? facts(p.row) : null; } // the large model of one beam does not hide the others
      if (s.t > .98) { if (m === human || human.getObjectById(m?.id)) return null; const p = meets(x, y, 'z', PLACE - 1); let best = null, far = 1.1; for (const i of lay.list) { const b = next[0][i], d = Math.abs(b.x - p.x) + b.v * .02 /* of two at one place the smaller one, it stands in front */ + (m === beams && hit.index === i ? -1 : 0); if (b.v && d < far && p.y > 0 && p.y < b.v * meter + 1) { best = i; far = d; } } return best == null ? null : facts(best); }
      if (!piles) { const p = rowAt(x, y); return !p ? null : p.row != null ? facts(p.row) : names ? { none: true, node: null } : { name: family(p.floor.section), note: `${p.floor.n} instruments with a range.`, floor: p.floor.section, node: null }; }
      const f = said(m, 'hill') || said(m, 'floor') || (m === lamps && lay.floors[hit.index % L]) || (m === floors && lay.floors[hit.index - L]); if (f) return onHill(f, R.keyAt(meets(x, y, 'z', f.near - .6).x, .1)); const g = m === floors && lay.floors.find(f => { const { z } = meets(x, y, 'y', f.y); return z <= f.near && z >= f.far; }); return g ? onHill(g, R.keyAt(meets(x, y, 'y', g.y).x, .1)) : null;
    }
    let wait = 0; function point(d) {
      const h = d?.row != null ? { row: d.row } : d?.key != null ? { key: d.key } : null; if (h?.row === s.hover?.row && h?.key === s.hover?.key) return; if (h && land()) write(); s.hover = h; front = goal = back();
      clearTimeout(wait); if (h?.row != null) wait = setTimeout(() => guest(h.row), still ? 0 : 90); else guest(null); show();
    }

    // The signs on the ground and the labels.
    const flat = { right: V(1, 0, 0), down: V(0, 0, 1), one: true }, wall = { bare: true, right: V(1, 0, 0), down: V(0, -1, 0), one: true }, climb = { bare: true, right: V(0, 1, 0), down: V(1, 0, 0), one: true }, cs = Array.from({ length: 10 }, (_, i) => 12 + 12 * i);
    function signs() {
      if (moving < 1 || phase(s.t) === 1) return [];
      if (s.t > .98) return [...tags(), ...cs.map(n => ({ ...wall, text: pretty(n), at: () => V(R.place(n).x, -.4, LONG), w: 4, h: 1.7, big: 1.4 })), ...ruler().map((_, i) => ({ ...wall, text: `${i + 1} m`, at: () => V(R.SPAN + 1.4, (i + 1) * meter + .7, -7), align: 'start', w: 5, h: 1.6, big: 1.4 }))];
      const front = above() ? [] : [['88 keys of a piano', 31.5], ...(phone ? [] : [['We hear from 20 Hz', HEARD + .5, 'start'], [`${more_} more keys up to 20,000 Hz`, R.SPAN + 3.4, 'end']])], line = phone ? 2.7 : Math.min(1.9, 58 / front.reduce((a, [t]) => a + wide(t, 1), 0)); // all of a row in one size, as large as its place allows
      const out = [...cs.map(n => ({ ...flat, bare: true, text: pretty(n), at: () => V(R.place(n).x, 0, LONG + .4), w: 6, h: phone ? 2.8 : 2.3, big: phone ? 2.7 : 1.9 })), ...front.map(([text, x, align]) => ({ ...flat, bare: true, text, at: () => V(x, 0, BAR + .3), align, w: 40, h: line * 1.15, big: line }))];
      if (piles) { const lacks = k => memo.lay === lay && memo.n === (s.hover?.key ?? s.note) && memo.list?.[k]?.out ? memo.list[k] : null, ends = lay.floors.map(f => R.column(R.LOW + f.counts.findIndex(c => c))[0] - .6), big = Math.min(phone ? 2.9 : 2.2, ...lay.floors.map((f, k) => (ends[k] - lay.left - .4) / wide(family(f.section)))); return [...out, ...lay.floors.map((f, k) => ({ ...flat, text: family(f.section), at: () => V(Math.min(ends[k], (!phone && lacks(k)?.hole?.a - .6) || ends[k]), f.y + .02, f.near - 3.4), align: 'end', w: 30, h: 2.9, big, mid: true, soft: () => !!lacks(k) }))]; } // each name ends where its mountain begins, or its mark
      return [...out, ...lay.list.filter(i => lay.named.has(i)).map(i => { const p = next[0][i]; return { ...flat, text: rows[i].name, at: () => V(lay.ends.get(i), p.y + .02, p.z - letter() * .6), align: 'end', w: 40, h: letter() * 1.2, big: letter(), mid: true }; })];
    }
    /** The names in the drawing of the sizes, each one where it covers nothing. First the chosen instrument beside the end of its wave, then the curves, each name as high beside its line as it can. Then the beams: a name on the top, or, when there is no room between two others, a name that climbs up, beside its beam or above it, or above its model. */
    function tags() {
      const big = phone ? 2.3 : 1.45, up = z => -z * Math.tan(Math.PI / 2 - SIZE.pol) /* what stands farther back seems to stand higher */, out = [], hit = (a, b) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];
      const models = lined.map(i => { const { size } = thing(i), x = next[0][i].x + .5; return { i, from: x, to: x + size.x * meter, tall: size.y * meter + 1 }; });
      const posts = lay.list.filter(i => next[0][i].v).sort((a, b) => rank(a) - rank(b)).map(i => { const b = next[0][i], cut = b.v >= TOP, text = cut ? `${rows[i].name}, ${R.long(sizes[i].value)}` : rows[i].name, w = wide(text, big), tall = b.v * meter + up(b.zs), own = models.find(m => m.i === i); return { i, text, w, x: b.x, z: b.zs, from: b.x - .35, to: b.x + .35, tall, end: own?.to ?? b.x + .35, mid: own && (own.from + own.to) / 2 - b.x, top: Math.max(tall, own?.tall ?? 0) /* with the model that stands beside it */, wide: cut || i === s.one ? 0 : w /* the room of a name on the top */ }; });
      const full = [...[...posts, ...models].map(t => [t.from, t.to, 0, t.tall]), ...cuts().filter((_, k) => k % 2).map(([[x, y, z]]) => [x - .6, x + 2.4, y + up(z) - 1.4, y + up(z) + 1.2])]; // also the mark of a beam that is longer than the drawing
      const line = w => w.path().map(([x, y]) => [x, y + up(PLACE)]), lines = waves.flatMap(w => line(w).flatMap(([x, y], k, p) => (k ? [[p[k - 1][0], x, y, p[k - 1][1]]] : []))), level = (text, x, y, z, align, size = big) => out.push({ ...wall, text, at: () => V(x, y + size * 1.1 - up(z), z), align, w: 40, h: size * 1.2, big: size });
      const one = posts.find(p => p.i === s.one); if (one) { const top = Math.max(big + .4, Math.min(TOP, R.waveOf(rows[s.one].low)) * meter - big), side = one.x + 2.2 + one.w < R.SPAN ? 1 : -1, x = one.x + side * 2.2; level(one.text, x, top, PLACE + 1, side > 0 ? 'start' : 'end'); full.push([one.x - 1.6, one.x + 1.6, 0, top + big], [Math.min(x, x + side * one.w) - .5, Math.max(x, x + side * one.w) + .5, top - .2, top + big + .2]); }
      for (const w of waves) { const size = Math.min(big, 5.6 / wide(w.text)) /* the curves are an octave apart, that is seven keys: a name fits between two of them */, long = wide(w.text, size), high = line(w).filter(([, y]) => y < TOP * meter - big && y > .9 * meter /* below that the three curves are one */), all = [[.6, lines], [-.6 - long, lines], [.6, []]].flatMap(([side, free]) => high.map(([x, y]) => ({ b: [x + side, x + side + long, y, y + size], free }))), at = all.find(({ b, free }) => b[0] > -2 && b[1] < R.SPAN - 2 && ![...full, ...free].some(o => hit(o, b)))?.b; if (!at) continue; full.push([at[0] - .5, at[1] + .5, at[2], at[3]]); level(w.text, at[0], at[2], PLACE, 'start', size); }
      const free = (b, more) => ![...full, ...more].some(o => hit(o, b)), dense = !phone && posts.length > FEW, onTop = (p, more) => { const [t] = p.wide ? R.tops([{ ...p, to: p.end, tall: p.top }], big, { from: -2, to: R.SPAN - 7, taken: [...full, ...more, ...(dense ? posts.filter(q => q !== p).map(q => [q.from, q.to, 0, 99]) : []) /* in a large family no name lies over the place where another one can climb */] }) : []; if (!t) return false; const a = t.align === 'start' ? t.x : t.align === 'end' ? t.x - p.w : t.x - p.w / 2; full.push([a, a + p.w, t.y, t.y + big]); level(p.text, t.x, t.y, p.z, t.align === 'middle' ? undefined : t.align); return true; };
      const climbs = (p, more) => { const it = [...Array.from({ length: Math.max(0, Math.floor(p.tall - p.w - 1.5)) }, (_, k) => k + 1.5).flatMap(y => [[.5, y], [-.5 - big * 1.1, y]]), ...[.4, 1.4, 2.4, 3.4].flatMap(y => [-big * .55, -.35, .35 - big * 1.1, ...(p.mid ? [p.mid - big * .55] : [])].map(d => [d, p.top + y]))].map(([d, y]) => ({ d, y, b: [p.x + d, p.x + d + big * 1.1, y, y + p.w] })).find(({ b }) => b[3] < TOP * meter && free(b, more)); if (!it) return false; full.push(it.b); out.push({ ...climb, text: p.text, at: () => V(p.x + it.d, it.y - up(p.z), p.z + .4), align: 'start', w: 40, h: big * 1.2, big }); return true; };
      // First come the beams with a model. A beam that is cut has only the places beside it, so it is next, and then come the best known ones. A name crosses a curve only when it has no other place.
      full.push([-9, 22, TOP * meter + .5, 99]); const first = p => (lined.includes(p.i) ? 0 : p.wide ? 2 : 1); let left = phone ? 7 : MANY;
      for (const p of posts.filter(p => p !== one).sort((a, b) => first(a) - first(b))) if (left && [lines, []].some(more => onTop(p, more) || ((!phone || !p.wide) && climbs(p, more)))) left--; return out;
    }
    /** The width of a word on a sign, in the type of the present style. */
    const pen = document.createElement('canvas').getContext('2d'), wide = (text, big = 1) => { const css = getComputedStyle(document.documentElement), v = name => css.getPropertyValue(name).trim(); pen.font = `${v('--sign-weight') || 600} 16px ${v('--sign') || v('--label') || 'sans-serif'}`; return pen.measureText(text).width / 16 * big; };

    // The slider, and the two buttons that move it. The words change in the middle, the labels at the ends.
    const phase = t => (t < .02 ? 0 : t > .98 ? 2 : 1); let stage_ = null, kept = null, type = eng.style; // kept: the lit key, while the sizes are on view. type: the letters of another style have other widths
    /** The lines of the drawing of the sizes, which come when its beams stand. */
    /** From above the row in front of the keys would lie behind the buttons of the page. */
    const above = () => eng.flat && !phone;
    const measures = () => { const on = phase(s.t) === 2; curves.set(on ? waves.map(w => w.path()) : []); meters.set(on ? ruler() : []); breaks.set(on ? cuts() : []); human.visible = on; scale.visible = !on && !above(); };
    function explode(t) {
      if (sent != null && Math.abs(t - sent) > .006) ride++; const half = s.t > .5, was = stage_; s.t = t; stage_ = phase(t); if (stage_ !== was) { if (stage_) quiet(); s.hover = null; fill(); measures(); if (live()) refresh(); if (stage_ !== 1) guest(null); }
      place(); if (!live()) return; light(); if (!eng.flat) { seat(); Object.assign(eng.view, c.view, { target: V(...c.view.target) }); eng.ctl.target.copy(eng.view.target); eng.cam.zoom = 1; eng.place(c.view.az, c.view.pol); eng.fit(); } if (half !== t > .5) { land(); if (half) s.note ??= s.one == null ? kept : null; else { kept = s.one == null ? s.note : null; s.note = null; } write(); tellAll(); mark(); }
    }
    let ride = 0, sent = null; // the ride of the slider that goes on, and where it is: a second click, or a hand on the slider, ends it
    function slide(id) { quiet(); const to = +id, knob = document.getElementById('explode'), from = s.t, start = performance.now(), mine = ++ride, put = v => { sent = v; knob.value = v * 100; knob.dispatchEvent(new Event('input')); }; if (to && eng.flat) document.getElementById('above').click(); /* from above one sees nothing of standing beams */ if (still) return put(to); const step = () => { if (!live() || mine !== ride) return; const k = Math.min(1, (performance.now() - start) / 1300); put(mix(from, to, k)); if (k < 1) requestAnimationFrame(step); }; step(); }

    let sweep = null, clock = 0; const RUN = 1.6, /* the light runs once over the keys when the page opens, in seconds */ land = () => { if (!sweep) return false; sweep = null; s.note = HOME; return true; }; // it is at its place at once when the visitor does something
    plan(); human.visible = false; if (first == null && !from.size) { s.own = last != null; s.note = last ?? (piles ? HOME : null); if (!still && last == null && piles) { sweep = { t: 0 }; s.note = R.LOW; } }
    const c = {
      root, title: 'Range', caption: words(), view: {}, radius: 90, thing: 12, start: s.t, slide: 'Size and pitch', clear: true, explode, signs, note, find, point, aim: az => sight(s.t, az).target, keys: { id: 'grand-piano', range: [R.LOW, R.HIGH, 60] }, credits: credits([PIPES, CONES, LIPS, STRINGS, HOLLOW, REEDS, KEYS, HEARING, FOLDS, PLAYERS, DOUBLING]),
      plan(flat) { if (planned !== `${eng.w} ${eng.h}`) { plan(); go(true); front = goal = back(); if (live()) { fill(); refresh(); } } /* the keyboard has taken its room from the stage, or the window has another size */ measures(); if (!flat) return; c.start = 0; if (!live() || s.t < .02) return; ride++; const knob = document.getElementById('explode'); knob.value = 0; knob.dispatchEvent(new Event('input')); }, // the view from above: all beams lie down
      shown() { stage_ = null; explode(s.t); write(); refresh(); if (first != null) guest(null); show(); },
      hint: d => (d.row != null ? 'Click to hear it.' : d.floor ? 'Click to see each one with its name.' : d.key != null ? 'Press it, or slide over the keys.' : null),
      choose(d) { if (d.row != null) { pick(d.row, true); return true; } if (d.floor) { choose(d.floor); return true; } return d.key != null || !!d.none; },
      click() { if (s.tour) { quiet(); return true; } if (s.one != null) { pick(null); return true; } if (s.filter !== 'all') { choose('all'); return true; } return false; },
      tick(frame) {
        s.tour?.look?.(); // first, so that a light is in the same picture as its sound
        const now = performance.now(), dt = frame && Math.max(frame, Math.min(.35, (now - clock) / 1000)); clock = now; // a slow machine shows fewer steps, and not a slower move
        if (type !== eng.style) { type = eng.style; if (names && moving === 1) { plan(); pose(1); } if (names || s.t > .98) refresh(); } if (still || !dt) return; let busy = false; if (moving < 1) { moving = Math.min(1, moving + dt / .7); pose(moving); busy = true; if (moving === 1) { fill(); refresh(); } }
        if (sweep) { sweep.t += dt / RUN; const n = Math.round(mix(R.LOW, HOME, 1 - (1 - Math.min(1, sweep.t)) ** 2)); if (n !== s.note) { s.note = n; busy = true; } if (sweep.t >= 1) { sweep = null; write(); } }
        if (front > goal) { front = Math.max(goal, front - dt * Math.max(60, lay.deep * 2.4)); busy = true; } const h = s.t < .02 ? s.hover?.row ?? s.tour?.row ?? s.one : null;
        for (const i of new Set([...lifted.keys(), h])) if (i != null) { const v = lifted.get(i) || 0, to = i === h ? 1 : 0, q = Math.abs(to - v) < .02 ? to : v + (to - v) * Math.min(1, dt * 14); if (q !== v) busy = true; if (q) lifted.set(i, q); else lifted.delete(i); }
        if (s.t > .98 && (s.hover?.row != null || s.tour || down.size)) { beat += dt; lines(); eng.touch(); } if (busy) { place(); light(); }
      },
      end() { last = s.own ? s.note : null; quiet(); stop.abort(); clearTimeout(wait); for (const v of voices.values()) v.stop(); for (const { m } of made.values()) m.traverse(o => o.geometry?.dispose()); for (const m of [keys, floors, lamps, beams, beads]) m.dispose(); }, // the engine frees only what stands in the drawing now, and a model that was shown before does not
    };
    beams.userData.label = facts; keys.userData.label = i => toKey(R.LOW + i); floors.userData.label = lamps.userData.label = () => ({ name: '', none: true, node: null }); go(true); front = goal = back(); seat(); return c;
  },
};
