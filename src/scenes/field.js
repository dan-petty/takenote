// All instruments. Wide: a walk through seven periods, one plinth for each instrument. Deep: one instrument, alone and with its player, and its family around it: what it grew out of, what it led to, and its relatives.
import { AGES, yearText } from '../core/ages.js';
import { bars, strip } from '../core/charts.js';
import { inside } from '../core/callouts.js';
import { SECTIONS, library, span } from '../core/library.js';
import { midi, pretty } from '../core/music.js';
import { button, cite, cites, credits, el, origin } from '../core/notes.js';
import { close as almost, find as search, prepare } from '../core/search.js';
import { GAP, PX, alive, near, plan, readYear, spans, stage, turns, yearArg } from '../core/years.js';
import { letter, letterable, wrap } from '../graph/letters.js';
import { person } from '../instruments/build/player.js';
import { modelOf } from '../instruments/index.js';
import { played, smallOf, smalls } from '../instruments/small/index.js';

const PZ = 3 /* a table in the next row hides the name behind it when the rows stand closer */, PAD = 1.42, RIM = .11, SKEW = .4 /* each row in front stands a little to the right, so that a tall instrument does not hide the name behind it */, STEP = .5, ISO = Math.acos(1 / Math.sqrt(3));
const SIDES = [['earlier', 'Grew out of'], ['later', 'Led to'], ['relatives', 'Relatives']];
const note = x => `${span(x).replace(/^a/, 'A')}. ${x.quirks[0]?.text || x.what}`;
const range = x => x.range && [midi(x.range.low), midi(x.range.high)];
/** A note in the comfortable part of the range, on the five-note scale: whatever sounds together then sounds well. */
export const typical = x => { const r = range(x); if (!r) return 60; const mid = r[0] + (r[1] - r[0]) * .42; return [0, 1, -1, 2, -2, 3].map(d => Math.round(mid) + d).find(n => [0, 2, 4, 7, 9].includes(n % 12) && n >= r[0] && n <= r[1]) ?? Math.round(mid); };

/** Strokes of a name on the ground in front of a plinth, as large as the space allows. y: ground, z: front edge of the plinth. */
const shapes = new Map(), sized = text => { if (!shapes.has(text)) { let best; for (const max of [30, 18, 14, 11, 8]) { const t = wrap(text, max), a = letter(t, 1), k = Math.min(.19, (PX - .12) / a.width, .82 / a.height); if (!best || k > best.k * 1.05) best = { k, t }; } shapes.set(text, letter(best.t, best.k)); } return shapes.get(text); };
const name = (x, cx, y, z) => { if (!letterable(x.name)) return []; const t = sized(x.name); return t.strokes.map(s => s.map(([a, b]) => [cx - t.width / 2 + a, y, z + .12 + t.height - b])); };
/** Lettering takes the ink of the style that paints the ground under it. */
const inkOf = (eng, era) => { const s = eng.style?.ages?.[era] || eng.style; return s?.letters || s?.css.ink || '#000'; };

/** How far a player b stands from the instrument a, aside and back, so that neither covers the other. The usual view goes along the diagonal, so only x - z counts there. The player goes back as far as the block has room, and then aside. */
const clearOf = (T, a, b, room) => { const edge = (o, end) => { o.node.rotation.y = -Math.PI / 4; const v = new T.Box3().setFromObject(o.node, true)[end].x * Math.SQRT2; o.node.rotation.y = 0; return v; }, need = edge(a, 'max') - edge(b, 'min') + .2, x = (a.size.x + b.size.x) / 2 + .7, back = Math.min(room, Math.max(0, need - x)); return [Math.max(x, need - back), back]; };
/** The page beside a deep drawing. */
function panel(x, { all, bands, open, close, sound, about, hear }) {
  const box = el('section', { id: 'part-panel' }), add = (...n) => box.append(...n.filter(Boolean)), go = (t, scene, arg) => button(t, () => open({ scene, arg }), ''), fact = (k, v, r) => el('li', {}, `${k}: `, el('b', {}, v), r && ' ', r && cite(r)), h = t => el('h3', {}, t);
  add(el('button', { type: 'button', className: 'close', onclick: close }, 'All'), el('h2', {}, x.name), el('p', { className: 'when' }, `${AGES[x.era - 1].name}. ${span(x).replace(/^a/, 'A')}.`), el('p', {}, x.what));
  const r = range(x), doors = [about && button('Hear it', hear, 'line'), modelOf(x.id) && button('Take it apart', () => open({ scene: 'workshop', arg: x.id })), r && button('Its range', () => open({ scene: 'range', arg: x.id })), about && button('Its sound', () => open({ scene: 'sound', arg: x.id }))]; add(el('p', { className: 'doors' }, ...doors.filter(Boolean)));
  if (about) add(el('p', { className: 'when' }, ...origin(about)));
  add(h('How it works'), el('p', {}, x.how)); if (x.quirks.length) add(h('Good to know'), el('ul', { className: 'quirks' }, x.quirks.map(q => el('li', {}, `${q.text} `, ...cites(q.ref, q.more)))));
  if (r) { const open_ = (x.tuning || []).map(midi); add(h('What it can play'), strip({ low: r[0], high: r[1], strings: open_, play: n => sound.play(x.id, n, { dur: 1.4 }) }), el('p', {}, x.range.note ? `${x.range.note} ` : '', cite(x.range.ref))); if (open_.length) add(el('p', {}, `Open strings: ${x.tuning.map(pretty).join(', ')}.`)); const s = x.written?.shift; if (s) add(el('p', {}, `The player reads C and one hears ${pretty(60 + s)}.`)); }
  if (x.sizes.length) add(h('Real size'), el('ul', {}, x.sizes.map(s => fact(s.name, `${s.value} ${s.unit}`, s.ref))), x.materials?.length && el('p', {}, `Made of ${x.materials.join(', ')}.`));
  if (x.hear.length) add(h('Listen to'), el('ul', { className: 'quirks' }, x.hear.map(q => el('li', {}, el('b', {}, q.work), `, ${q.by}, ${q.year}. ${q.what} `, cite(q.ref)))));
  const on = bands.filter(e => e.players.some(p => p.inst === x.id)); if (on.length) add(h('On the stage'), el('ul', {}, on.map(e => el('li', {}, go(e.short, 'stage', e.id)))));
  for (const [k, t] of SIDES) if (x.rel[k].length) add(h(t), el('ul', {}, x.rel[k].map(y => el('li', {}, go(y.name, 'field', y.id), ` ${yearText(y.from, y.about)}`))));
  const L = { de: 'German', fr: 'French', it: 'Italian' }, also = Object.entries(L).filter(([k]) => x.also?.[k]).map(([k, t]) => el('li', {}, `${t}: `, el('b', { lang: k }, x.also[k]))); if (x.also?.other?.length) also.push(el('li', {}, 'Also: ', el('b', {}, x.also.other.join(', ')))); if (also.length) add(h('Other names'), el('ul', {}, also));
  if (x.hs) add(el('p', { className: 'when' }, `Hornbostel-Sachs number: ${x.hs}`)); return box;
}

/** The years of the field: a slider that shows what existed in one year. What came later is not there yet, and what is gone leaves its empty sheet. The right end shows all. On the way each new instrument plays one note. */
function overYears({ all, ages, eng, refresh, open, changed, start, sound, small }) {
  const stops = turns(all), END = stops.length, eras = spans(all).map(s => ({ ...s, foot: s.name })), slide = el('input', { type: 'range', min: 0, max: END, step: 1, value: END, 'aria-label': 'Year of the instruments' }), out = el('output', {}, 'All'), PLAY = 'Play the years', play = el('button', { type: 'button', className: 'play' }, PLAY), chart = el('div'), news = el('p', { className: 'news', id: 'legend' }), slot = el('div', { className: 'picks years through' }, el('label', {}, slide, out), play, !small && chart); // on a phone the drawing needs the room of the bars, and the slider does the same
  let year = null, timer = 0, fresh = []; const link = x => button(x.name, () => open({ scene: 'field', arg: x.id })), some = (title, list) => (list.length ? [el('b', {}, `${title}: `), ...list.flatMap((x, i) => (i ? [', ', link(x)] : [link(x)])), '. '] : []);
  /** quiet: the page is not on the screen yet. */
  const show = (y, quiet) => {
    year = y; fresh = []; for (const a of ages) { for (const o of a.own) { const s = y != null ? stage(o.x, y) : alive(o.x) ? 'use' : 'all'; o.t.visible = s !== 'later'; o.model.visible = s !== 'gone'; if (y != null && (o.x.from === y || o.x.back === y)) fresh.push(o); } const here = a.own.filter(o => o.t.visible); a.g.visible = !!here.length; a.lettering.set(here.flatMap(o => o.w)); a.dashed.set(here.filter(o => (y != null ? !o.model.visible : !alive(o.x))).flatMap(o => o.e)); }
    slide.value = y != null ? stops.indexOf(y) : END; out.textContent = y != null ? yearText(y) : 'All'; slide.setAttribute('aria-valuetext', y != null ? yearText(y) : 'All years'); chart.replaceChildren(bars({ items: eras, now: y == null ? null : eras.find(s => y >= s.from && y <= s.to), say: s => `${s.n} new`, go: s => { stop(); show(stops.find(v => v >= s.from && v <= s.to) ?? near(stops, s.to)); } }));
    news.replaceChildren(...(y != null ? [...some('New', all.filter(x => x.from === y)), ...some('Back again', all.filter(x => x.back === y)), ...some('Goes out of use', all.filter(x => x.to === y)), `${all.filter(x => stage(x, y) === 'use').length} in use.`] : ['Block: played today. Flat sheet: nobody plays it any more. Wide rim: you can take it apart.'])); if (quiet) return; changed(); lit(); refresh(); eng.touch();
  };
  const lit = () => eng.highlight(fresh.length ? fresh.map(o => o.t) : null), stop = () => { clearTimeout(timer); timer = 0; play.textContent = PLAY; };
  const next = () => { timer = 0; if (!slot.isConnected) return; const i = year != null ? stops.indexOf(year) + 1 : 0; if (i >= END) { stop(); return show(null); } show(stops[i]); fresh.slice(0, 3).forEach((o, k) => sound.play(o.x.id, typical(o.x), { at: k * .12, dur: .8, force: .6 })); timer = setTimeout(next, 900); };
  play.onclick = () => { if (timer) return stop(); play.textContent = 'Pause'; next(); }; let ask = 0; slide.oninput = () => { stop(); const y = stops[+slide.value]; out.textContent = y != null ? yearText(y) : 'All'; cancelAnimationFrame(ask); ask = requestAnimationFrame(() => show(y ?? null)); };
  show(start != null ? near(stops, start) : null, true); return { slot, news, lit, stop, get on() { return year != null; }, get year() { return year; }, there: o => o.t.visible && o.model.visible };
}

export default {
  async build(app) {
    const { kit, eng, data, side, arg, open, refresh, still, setArg, sound } = app, phone = eng.w <= 620, small = phone || innerHeight <= 430, { T, box, at, group, turn, extrude, Links } = kit, [lib, list, bands] = await Promise.all([library(data), smalls(), data('ensembles').then(d => d.items, () => [])]), all = [...lib.values()].sort((a, b) => a.from - b.from), root = new T.Group();
    const find = el('input', { type: 'search', placeholder: `Find one of ${all.length} instruments`, 'aria-label': 'Find an instrument', id: 'find-instrument' }), names = el('datalist', { id: 'instrument-names' }, all.map(x => el('option', { value: x.name }))); find.setAttribute('list', 'instrument-names');
    const none = el('p', { className: 'note', role: 'status', hidden: true, style: 'background:var(--paper)' }), tell = t => { none.textContent = t; none.hidden = !t; }; let table = null;
    /** The list and the rules of the large search, with the instruments only: "organ" is the pipe organ, and not the first name with these letters. It comes when the visitor goes into the field. */
    const known = () => (table ??= data('search').then(f => prepare(f.kinds.filter(k => k.name === 'Instrument').map(k => ({ ...k, items: k.items.map(x => x.slice(0, 4)) }))))); find.onfocus = () => { known().catch(() => { table = null; }); };
    find.oninput = () => tell(''); find.onchange = async () => { const v = find.value.trim(); if (!v) return; let list; try { list = await known(); } catch { table = null; return tell('The list did not load. Try it again.'); } const [x] = [...search(list, v, 1), ...almost(list, v, 1)]; if (x) open({ scene: 'field', arg: x.arg }); else tell(`Nothing found for \u201c${v}\u201d. Try another word.`); };
    side.append(el('div', { className: 'find' }, find, names, button('Surprise me', () => open({ scene: 'field', arg: all[Math.floor(Math.random() * all.length)].id }))), none);
    /** A small model in the size of its plinth. Small things stay a little smaller than large ones, but a piccolo must not vanish beside an organ. */
    const fitted = (o, wide, high) => { const b = new T.Box3().setFromObject(o, true), s = b.getSize(new T.Vector3()), c = b.getCenter(new T.Vector3()), real = Math.max(s.x, s.y, s.z), k = Math.min(wide / Math.max(s.x, s.z), high / s.y); return { k, real, size: s.multiplyScalar(k), node: at(group(at(o, -c.x, -b.min.y, -c.z)), 0, 0, 0) }; };
    const apart = x => !!modelOf(x.id) && modelOf(x.id).id === x.id, brim = x => (apart(x) ? RIM : 0);
    /** The sign of an instrument that comes apart: a rim in the signal color around its base. */
    const rim = () => { const w = PAD + 2 * RIM, sq = v => [[-v, -v], [v, -v], [v, v], [-v, v]]; return at(turn(extrude(sq(w / 2), .1, { tone: .85, cast: false, accent: 4 }, [sq(PAD / 2)]), Math.PI / 2), 0, .05, 0); /* one piece: two pieces would show a line where they meet */ };
    /** One instrument on its plinth: a solid block when it is played today, a flat sheet when not. */
    const stood = [], down = (on, az) => { for (const m of stood) kit.lie(m, on, PAD * .84, az); }, tile = x => { const live = alive(x), h = live ? .16 : .03, g = group(box(PAD, h, PAD, { tone: live ? .85 : .6, cast: live, kind: live ? 0 : kit.KIND.ground })), f = fitted(smallOf(list, kit, x.id), 1.28, 1.75), grow = Math.min(1, Math.max(.62, .8 + .19 * Math.log10(f.real))), m = kit.mesh(kit.paint(f.node), { tone: 0 }); m.scale.setScalar(f.k * grow); g.add(at(m, 0, h, 0)); stood.push(m); if (apart(x)) g.add(rim()); g.userData = { era: x.era, inst: x, part: { name: x.name, note: note(x), enter: { scene: 'field', arg: x.id } } }; return g; };
    /** Names fade out when they are too small to read. */
    const ink = era => ({ get color() { return inkOf(eng, era); }, get alpha() { return Math.max(0, Math.min(1, (eng.pxW * .17 - 4.5) / 1.5)); }, hidden: 0, get width() { return eng.style?.roles.letter?.width || 1.15; } });
    const edge = (cx, y, cz, wide = 0) => { const q = PAD / 2 + wide + .03; return [[-q, -q], [q, -q], [q, q], [-q, q], [-q, -q]].map(([a, b]) => [cx + a, y, cz + b]); };
    const one = lib.get(arg); return one ? deep(one) : wide();

    async function wide() { // time runs to the upper right, and each period is one step higher
      const ages = [], lanes = SECTIONS.map(g => g[0]); let z0 = 0; side.firstChild.classList.add('row');
      for (const a of AGES) {
        await new Promise(r => setTimeout(r)); /* the page that is still open goes on between two periods */ const here = all.filter(x => x.era === a.era); if (!here.length) continue; const by = lanes.map(l => here.filter(x => x.section === l)), { W, rows, lanes: wides } = plan(by.map(l => l.length)), WIDE = Math.max(W + 2, 8), d = rows * PZ + .4, y = (a.era - 1) * STEP, g = at(new T.Group(), 0, y, z0 - d / 2);
        g.userData.era = a.era; const floor = at(box(WIDE, .5 + y, d, { tone: .95, cast: false, kind: kit.KIND.ground }), 0, -.5 - y, 0); floor.userData.label = { name: a.name, get note() { return `${a.years}. ${here.length} instruments. ${eng.style?.ages ? `Drawn as a ${a.look}. ` : ''}Click to come closer.`; }, age: a.era - 1 }; g.add(floor);
        const own = []; by.forEach((some, l) => some.forEach((x, i) => { const { n: N, x: left } = wides[l], cx = left + GAP / 2 + (i % N + .5) * PX + ((rows - 1) / 2 - Math.floor(i / N)) * SKEW, cz = d / 2 - .2 - Math.floor(i / N) * PZ - (PZ - PAD / 2), t = tile(x); g.add(at(t, cx, 0, cz)); own.push({ x, t, model: t.children[1], w: name(x, cx, .01, cz + PAD / 2 + brim(x) / 2), e: [edge(cx, .01, cz, brim(x))] }); }));
        const lettering = new Links([], 'letter', ink(a.era)), dashed = new Links([], 'assembly', { get color() { return inkOf(eng, a.era); }, hidden: 0 }); g.add(lettering, dashed); root.add(g); ages.push({ a, g, d, W, WIDE, wides, own, lettering, dashed }); z0 -= d + .5;
      }
      root.position.z = -z0 / 2; let close = -1; const marks = []; for (const { g } of ages) for (const t of g.children) if (t.userData.inst) { const { x, z } = t.position, h = z + PAD / 2 + .12, y = g.position.y + .01, k = g.position.z - z0 / 2, w = PX / 2 - .06; marks.push({ t, shape: [[-w, h], [w, h], [w, h + .82], [-w, h + .82]].map(([u, v]) => new T.Vector3(x + u, y, k + v)) }); } const spot = i => new T.Vector3(0, ages[i].g.position.y, ages[i].g.position.z - z0 / 2);
      const plot = ({ g, d, WIDE }) => new T.Box3(new T.Vector3(-WIDE / 2, g.position.y - .5, g.position.z - z0 / 2 - d / 2), new T.Vector3(WIDE / 2, g.position.y + 1.4, g.position.z - z0 / 2 + d / 2)), whole = kit.framing(ages.map(plot), Math.PI / 4, ISO, [phone ? .5 : 6.5, .6, .4]); let az = Math.PI / 4;
      /** One period, as large as the title and the text at the right allow. A phone knows this room itself. */
      const alone = i => {
        const f = kit.framing([plot(ages[i])], az, ISO, [.5, .5, .5]); if (phone) return { ...f, az }; const stage = eng.canvas.parentElement, { clientWidth: w, clientHeight: h } = stage, o = stage.getBoundingClientRect(), on = w / o.width || 1, side_ = years_.slot.getBoundingClientRect(), cap = document.getElementById('cap')?.getBoundingClientRect();
        const r = side_.width ? w - (side_.left - o.left) * on : 0, t = cap?.height ? (cap.bottom - o.top) * on : 0, k = Math.max(f.height / (h - t), f.height * f.aspect / (w - r)) /* units in a pixel */, x = r / 2 * k, y = t / 2 * k, [s, c] = [Math.sin(az), Math.cos(az)]; return { target: [c * x - s * Math.cos(ISO) * y, Math.sin(ISO) * y, -s * x - c * Math.cos(ISO) * y].map((v, n) => v + f.target[n]), height: k * h, aspect: w / h, az };
      };
      const focus = i => {
        close = i; changed(); if (eng.flat) return void eng.fly({ target: spot(i), zoom: eng.view.height / Math.max(12, (ages[i].d + ages[i].W) * .5) }, still ? 0 : 800).then(refresh);
        const px = eng.scale(), from = eng.ctl.target.clone(), was = eng.looks(); az = was[0]; eng.home(); const [a, pol] = eng.looks(), { zoom } = eng.cam, target = eng.ctl.target.clone(); eng.cam.zoom *= px / eng.scale(); eng.ctl.target.copy(from); eng.place(...was); eng.fly({ az: a, pol, zoom, target }, still ? 0 : 800).then(refresh);
      };
      /** The line under the title and the address say what one sees. */
      const words = () => { const s = eng.content === c ? eng.style : app.style; return years_.on ? `${ages.flatMap(a => a.own).filter(years_.there).length} of ${all.length} instruments were in use in ${yearText(years_.year)}.` : close >= 0 ? `${ages[close].a.name}: ${ages[close].own.length} instruments. ${phone ? 'Tap' : 'Point at'} one to see ${phone ? 'more' : 'its name'}.` : `${all.length} instruments in seven periods.${phone ? '' : s?.ages ? ' Each period is drawn in the technique of its own time.' : ' Choose the style \u201cOf its time\u201d to see each period in its own technique.'}`; };
      const tellAll = () => { const cap = document.getElementById('cap'); if (eng.content === c && cap) cap.textContent = c.caption; }, changed = () => { setArg(years_.on ? yearArg(years_.year) : close >= 0 ? `period-${ages[close].a.era}` : ''); tellAll(); };
      // A key that is held down: the note walks from one instrument to the next, among all that have it.
      const count = el('span', {}, phone ? 'Hold a key to hear them.' : 'Hold a key: the note walks from instrument to instrument.'), now = el('span', { role: 'status' }), says = el('p', { className: 'now news' }, count, ' ', now), walks = new Map(), spotsOf = n => ages.flatMap(a => a.own).filter(o => { const r = range(o.x); return r && n >= r[0] && n <= r[1] && years_.there(o); }), light = () => { const on = [...walks.values()].map(w => w.o?.t).filter(Boolean); if (on.length) eng.highlight(on); else years_.lit(); eng.sounds?.(on.length ? on : null); eng.touch(); };
      const halt = n => { const w = walks.get(n); if (!w) return; clearTimeout(w.timer); w.voice?.stop(); walks.delete(n); light(); }, walk = (n, force) => {
        halt(n); const w = { left: [], timer: 0 }; walks.set(n, w);
        const go = () => {
          const can = spotsOf(n); /* each time: the year can change while the key is down */ if (!can.length) { halt(n); count.textContent = ''; now.textContent = `${pretty(n)}: nobody here has this note.`; return; }
          w.left = w.left.filter(o => can.includes(o)); if (!w.left.length) w.left = [...can].sort(() => Math.random() - .5); w.voice?.stop(.12); w.o = w.left.pop(); w.voice = sound.play(w.o.x.id, n, { force }); count.textContent = `${pretty(n)}: ${can.length} of ${ages.flatMap(a => a.own).filter(years_.there).length} instruments have this note. Now:`; now.textContent = `${w.o.x.name}, ${yearText(w.o.x.from, w.o.x.about)}.`; light(); w.timer = setTimeout(go, 1100);
        };
        go();
      };
      let type = null; const c = { root, plan: down, rests: true, thing: 1.4, title: 'Instruments', get caption() { return words(); }, radius: 60, get view() { return close < 0 ? whole : alone(close); }, get clear() { return close >= 0; }, home() { close = -1; az = Math.PI / 4; changed(); refresh(); }, tick() { if (type === eng.style) return; const first = !type; type = eng.style; if (!first) tellAll(); /* the page has said it already, perhaps with a word about a wrong address */ }, shown: () => years_.lit(), keys: { id: 'violin', range: [21, 108, 60] },
        note(n, on, force) { if (on) { years_.stop(); walk(n, force); } else halt(n); }, end() { years_.stop(); for (const n of [...walks.keys()]) halt(n); },
        act(o) { const era = o.userData.label?.age; return era == null ? undefined : () => focus(ages.findIndex(q => q.a.era === era + 1)); },
        /** A name on the ground belongs to the instrument behind it. */
        find(x, y, o) { if (o?.userData.label?.age == null || eng.pxW * .17 < 4.5) return null; const n = marks.find(n => n.t.visible && inside(eng, n.shape, x, y)); return n && { ...n.t.userData.part, node: n.t }; },
        callouts: () => [...ages.map(({ a, d, WIDE, own }, i) => ({ n: i + 1, text: a.name, sub: years_.on ? `${own.filter(years_.there).length} in use` : `${a.years}, ${own.length}`, note: `${a.years}, ${own.length} instruments. Click to come closer.`, act: close === i ? undefined : () => focus(i), dir: .7, at: () => (phone && years_.on ? null : spot(i).add(new T.Vector3(WIDE / 2, -.2, d / 2 - 1))), over: ages[i].g, also: () => (phone && years_.on ? [] : [[1, -1], [-1, 1], [-1, -1]]).map(([u, v]) => spot(i).add(new T.Vector3(u * WIDE / 2, -.2, v * (d / 2 - 1)))) })).filter((_, i) => ages[i].g.visible), ...(close < 1 ? SECTIONS.map(([, t], l) => ({ text: t, row: 'groups', dir: 2, at: () => { const back = Math.cos(eng.ctl.getAzimuthalAngle()) < 0, order = close >= 0 ? [close] : back ? [...ages.keys()].reverse() : [...ages.keys()], k = order.find(i => ages[i].g.visible && ages[i].wides[l].n); return k == null ? null : spot(k).add(new T.Vector3(ages[k].wides[l].x + ages[k].wides[l].w / 2, -.2, (back ? -1 : 1) * ages[k].d / 2)); } })) : [])] };
      const years_ = overYears({ all, ages, eng, refresh, open, changed, start: readYear(arg), sound, small }); years_.slot.append(el('div', {}, !small && years_.news, says)); side.append(years_.slot); // one box, so that no text lies on the drawing
      const from = ages.findIndex(q => `period-${q.a.era}` === arg); if (from >= 0) close = from; else if (readYear(arg) == null) setArg(''); /* an address must name what the page shows */ return c; // one period, for a visitor who comes from its name
    }

    async function deep(x) { // each relation is one row with the names in front, so nothing hides a name; before, now and after stand on one line of time
      const WIDE_X = 2, D = 3, MAX = phone ? 3 : 4, signs = [], about = await sound.about(x.id).catch(() => null), r = range(x), hold = list[x.id]?.hold, tall = 3.3;
      // In the middle: the instrument alone, as large as the block allows, and beside it the player with it, or a person when nobody holds it.
      const f = fitted(smallOf(list, kit, x.id), 3.1, tall), hero = f.node; hero.scale.setScalar(f.k); hero.userData.part = { name: x.name, note: x.what, enter: apart(x) ? { scene: 'workshop', arg: x.id } : undefined };
      const plays = hold && hold.how !== 'none', pair = plays && played(list, kit, x.id, { cloth: .5 }); if (hold?.bench && hold.turn) pair.rotation.y = f.size.z > f.size.x ? Math.PI / 2 : Math.PI; // from behind, a piano hides its player. One sees him best from the side of a long one, and from his back at an upright one
      const mate = x.section === 'voice' ? null : plays ? fitted(pair, 2.4, 2.5) : f.real > .9 ? fitted(person('stand', { cloth: .5 }), 2.4, 1.72 * f.k) : null, beside = mate?.node, DEEP = Math.max(3, f.size.z + .7, (mate?.size.z || 0) + .7); beside?.scale.setScalar(mate.k);
      const [aside, back] = mate ? clearOf(T, f, mate, (2 * DEEP - f.size.z - mate.size.z) / 2 - .7) : [0, 0], span = mate ? aside + (f.size.x + mate.size.x) / 2 : f.size.x, W = Math.max(3.4, span + 1.2), rear = mate ? Math.min(back, (DEEP - .7 - mate.size.z) / 2) : 0;
      const step = at(box(W, .3, DEEP, { tone: .9, kind: kit.KIND.ground }), 0, -.3, 0), middle = group(step, at(hero, (f.size.x - span) / 2, 0, back - rear), beside && at(beside, (f.size.x - span) / 2 + aside, 0, -rear)); middle.userData.era = x.era; if (beside) beside.userData.part = { name: plays ? `${x.name} and its player` : 'A person beside it', note: 'The figure is 1.72 m tall.' }; root.add(middle);
      middle.traverse(m => { if (m.isMesh && !m.isLinks) m.userData = { ...m.userData, cast: m !== step }; }); const flow = new Links([], 'fibre', { hidden: .3 }), dash = new Links([], 'assembly', { hidden: 0 }); root.add(flow, dash); const body = new T.Box3().setFromObject(middle), tight = [step, hero, beside].filter(Boolean).map(o => new T.Box3().setFromObject(o)) /* without the empty air over the block */, parts = {}, HX = W / 2, HZ = DEEP / 2;
      for (const [k, title] of SIDES) {
        const full = x.rel[k], some = k === 'earlier' ? full.slice(-MAX) : full.slice(0, MAX); if (!some.length) continue; const w = some.length * WIDE_X + .3, g = new T.Group(), cz = -D / 2 + PAD / 2 + .15; g.add(at(box(w, .16, D, { tone: .97, cast: false, kind: kit.KIND.ground }), 0, -.16, 0)); // a lit block under the row
        some.forEach((y, i) => { const cx = (i + .5 - some.length / 2) * WIDE_X; g.add(at(tile(y), cx, 0, cz)); signs.push({ text: y.name, enter: { scene: 'field', arg: y.id }, at: () => g.position.clone().add(new T.Vector3(cx, .01, cz + PAD / 2 + .1 + brim(y) / 2)), right: new T.Vector3(1, 0, 0), down: new T.Vector3(0, 0, 1), w: WIDE_X - .34 /* a clear gap, so that two names never read as one */, h: 1.12, big: .33 }); if (!alive(y)) g.add(new Links([edge(cx, .01, cz, brim(y))], 'assembly', { hidden: 0 })); });
        g.updateMatrixWorld(true); root.add(g); parts[k] = { size: new T.Box3().setFromObject(g), title, g, w, more: full.length - some.length };
      }
      const { earlier: a, later: b, relatives: o } = parts, rows = Object.values(parts), voices = new Map(), size = x.sizes[0], timers = [];
      const ring = on => { eng.sounds?.(on ? hero : null); eng.touch(); }, hush = () => { timers.splice(0).forEach(clearTimeout); for (const v of voices.values()) v.stop(); voices.clear(); ring(false); };
      /** A short phrase in the comfortable part of the range: a chord up and down. */
      const hear = () => { hush(); const steps = r && r[1] - r[0] >= 12 ? [0, 4, 7, 12, 7, 4, 0] : r ? [0] : [0, 0], base = r ? Math.max(r[0], Math.min(r[1] - 12, typical(x) - 5)) : 60, t = .42; steps.forEach((s, i) => sound.play(x.id, base + s, { at: i * t, dur: i === steps.length - 1 ? 1.4 : t * .96, force: .75 })); ring(true); timers.push(setTimeout(() => ring(false), (steps.length * t + 1.2) * 1000)); };
      const c = {
        root, plan: down, thing: Math.max(...f.size.toArray()), title: x.name, caption: apart(x) ? 'Choose a neighbor to go there, or the instrument to take it apart.' : 'Every neighbor is a door: choose one to go there.', start: .5, radius: 40, clear: true, view: { target: [0, .6, 0], height: 12, aspect: 1.15 }, keys: about && (r ? { id: x.id, range: [...r, typical(x)] } : { id: x.id, range: [60, 60], pads: [{ note: 60, name: x.name }] }),
        note(n, on, force) { if (on) voices.set(n, sound.play(x.id, n, { force })); else { voices.get(n)?.stop(); voices.delete(n); } ring(voices.size > 0); }, end: hush,
        explode(t) { const gap = .5 + 1.9 * t, lines = [], back = HZ + gap + D / 2, flat = !!eng.flat; // the rows are parallel; these distances keep them apart on the picture
          a?.g.position.set(-HX - gap - a.w / 2, 0, 0); b?.g.position.set(HX + gap + b.w / 2, 0, 0); o?.g.position.set(Math.max(1, o.w / 2 - 2.1), 0, -back - (flat ? 0 : Math.max(0, (body.max.y - 2.2) * .55))); /* far enough behind a tall instrument that the first name stays clear of it */ const now = p => p.size.clone().translate(p.g.position), ends = o && o.g.position.z + D / 2;
          if (a) lines.push([[-HX - gap, -.08, 0], [-HX, -.08, 0]]); if (b) lines.push([[HX, -.08, 0], [HX + gap, -.08, 0]]); flow.set(lines); dash.set(o ? [[[1, -.08, -HZ], [1, -.08, ends]]] : []);
          const f = kit.framing(phone ? tight : [body, ...rows.map(now)], Math.PI / 4, (eng.content === c ? eng.style : app.style).pol ?? ISO, phone ? [.3, .15, .15] : [2.2, .5, .8]); if (phone) f.height *= 1.8; /* a phone comes closer by about so much, and then the middle one fills the free room */ Object.assign(c.view, f); if (eng.content === c) { const off = phone && !flat ? eng.ctl.target.clone().sub(eng.view.target) : new T.Vector3(); Object.assign(eng.view, c.view, { target: new T.Vector3(...c.view.target) }); eng.ctl.target.copy(eng.view.target).add(off); eng.place(eng.ctl.getAzimuthalAngle(), eng.ctl.getPolarAngle()); eng.fit(); } },
        signs: () => signs, main: () => tight.flatMap(({ min: p, max: q }) => [p.x, q.x].flatMap(u => [p.y, q.y].flatMap(v => [p.z, q.z].map(w => new T.Vector3(u, v, w))))), // a phone keeps the middle one on the screen
        callouts: () => [{ text: x.name, sub: size ? `${size.name}: ${size.value} ${size.unit}` : null, ...(apart(x) && { enter: { scene: 'workshop', arg: x.id } }), at: () => new T.Vector3(-HX, -.15, HZ), also: () => [new T.Vector3(0, -.15, HZ), new T.Vector3(HX, -.15, HZ), new T.Vector3(HX, -.15, 0)] }, ...rows.map((p, i) => { const q = phone ? .2 : 0, /* without names on the plates the dot stands on the plate */ on = (e, z = D / 2) => p.g.position.clone().add(new T.Vector3(e * (p.w / 2 - q), q ? .01 : -.08, z - Math.sign(z) * q)); return { n: i + 1, text: p.title, sub: p.more ? `and ${p.more} more in the list` : null, at: () => on(-1), also: () => [on(1), on(1, -D / 2), on(-1, -D / 2)] }; })],
        credits: credits(x.refs),
      };
      side.append(panel(x, { all, bands, open, sound, about, hear, close: () => open({ scene: 'field', arg: '' }) })); return c;
    }
  },
};
