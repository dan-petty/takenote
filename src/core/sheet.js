// The printed notes of a score, and a light that goes along with the music: a strip between the drawing and the menu.
// printed.js says which bars stand in which line, and engraver.js draws one line after the other, in a worker. A line that is drawn once is never drawn again: the notes that sound are copies in color, on a layer of their own above it, so that a phone paints a few notes and not a page. At the end of a line the next one is there already.
import { el } from './notes.js';
import { brief, fitted, following, lights, lines, printed, readAs, runs, tall, wide } from './printed.js';
import { reading } from './score.js';

/** A visitor who has closed the strip does not want it with the next piece. */
const KEPT = 'takenote-sheet'; let kept = true; try { kept = localStorage.getItem(KEPT) !== 'off'; } catch { /* a private window can refuse it */ }
export const wanted = { get on() { return kept; }, set on(v) { kept = !!v; try { localStorage.setItem(KEPT, v ? 'on' : 'off'); } catch { /* it holds until the page closes */ } } };

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), pic = d => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`;
const PLAY = 'M4 2.500v11l9-5.500z', STOP = 'M3.500 3.500h9v9h-9z', PAUSE = 'M4 3h3v10h-3zm5 0h3v10h-3z', MORE = 'M3 10.500 8 5.500l5 5', LESS = 'M3 5.500l5 5 5-5', AWAY = 'M3.500 3.500l9 9m0-9-9 9';
/** A button with a sign. */
const knob = (d, label, act) => { const b = el('button', { type: 'button', className: 'knob', title: label, 'aria-label': label, onclick: act }); b.innerHTML = pic(d); return b; };
/** The button that begins the music. show(on): the music plays now, and the same button ends it. rests: it goes on later where it stopped, so the button says Pause. */
export const starter = (act, rests) => { const b = knob(PLAY, 'Play', act); b.classList.add('go'); return Object.assign(b, { show(on) { b.innerHTML = pic(!on ? PLAY : rests ? PAUSE : STOP); b.title = !on ? 'Play' : rests ? 'Pause' : 'Stop'; b.setAttribute('aria-label', b.title); } }); };
const WHO = 'All who play', TEXT = 11.5, KEY = 74, TIED = 1e-3, AHEAD = 20; // the size of names and numbers on the screen, the room of a clef with its key in pixels of the engraver, what counts as the same moment, and for how many seconds of music the lines are ready

/** The look of the page. It stands in a tree of its own: the rules of app.css with :has() would else make the browser look at all elements again with each note, a quarter of a second for an orchestra. Each layer is painted alone, and a note that sounds is also thicker, because its color must not be the only sign. */
const LOOK = `.page{position:absolute;left:0;right:0;overflow:hidden;visibility:hidden}.page>*{position:absolute}svg{inset:0;width:100%;height:100%;fill:currentColor;stroke:none;overflow:visible}text{font-family:var(--font)}
.page[style*=visible] svg{will-change:transform}.now{background:var(--ink);opacity:.09;width:0}.veil{top:0;bottom:0;background:var(--paper);opacity:.74}.light{color:var(--signal);pointer-events:none}.light>*{fill:currentColor;stroke:currentColor;stroke-width:1.5px;stroke-linejoin:round}@media(forced-colors:active){.light{color:Highlight}}`;

/** The way to the engraver: a function that takes { n, line }. A browser that has no worker with modules engraves in the page, with a pause after each line. */
let way = null, count = 0; const waits = new Map(), answer = ({ n, page }) => { waits.get(n)?.(page); waits.delete(n); };
const open = () => (way ??= new Promise((done, fail) => {
  const here = () => import('./engraver.js').then(({ engraver }) => { const take = engraver(answer); done(m => setTimeout(() => take(m))); }, e => { way = null; fail(e); });
  let w; try { w = new Worker(new URL('./engraver.js', import.meta.url), { type: 'module' }); } catch { return void here(); }
  const no = () => { clearTimeout(late); w.terminate(); here(); }, late = setTimeout(no, 8000); w.onerror = no;
  w.onmessage = ({ data }) => { if (data !== 'here') return answer(data); clearTimeout(late); w.onerror = () => { way = null; for (const n of [...waits.keys()]) answer({ n, page: null }); }; done(m => w.postMessage(m)); };
}));
/** One line of the page, or null if it could not be drawn. */
export const engraved = line => open().then(send => new Promise(done => { waits.set(++count, done); send({ n: count, line }); })).catch(() => null);

export class Sheet {
  /** score: what parse() returns. parts: the players, [{ name, voices: [index] }]. lib: the library of instruments. toggle(): Play or Stop. seek(t): play from this second. read(on): the visitor wants the notes as the players read them. changed(shown): the strip came or went. moved(t): the visitor chose this place, and no music plays. home: the button that brings the strip back. rests: as in starter(). led: another part of the page has the button that begins the music. */
  constructor(o) {
    Object.assign(this, { reads: false, part: null, who: null, out: [], keep: 0, big: false, place: 0, job: 0, pages: new Map(), nodes: new Map(), lit: new Map(), live: new Set() }, o); this.only(); // pages: what the engraver sent, for each line. nodes: the lines on the screen, for each run. lit: the signs that have the color of sound
  }
  get shown() { return !!this.box; }

  // ---- the strip ----
  show() {
    if (this.box) return; this.go = starter(() => this.toggle(), this.rests); this.go.hidden = !!this.led; this.size = knob(MORE, 'Larger', () => { this.big = !this.big; this.plan(); }); this.which = el('select', { 'aria-label': 'Whose notes', onchange: () => this.choose(this.which.value === 'all' ? null : +this.which.value) }); this.as = el('button', { type: 'button', className: 'as', title: 'The notes as the players read them', onclick: () => (this.read ?? (on => this.asRead(on)))(!this.reads) }, 'As read');
    this.music = el('div', { className: 'music', tabIndex: 0, role: 'slider', 'aria-label': 'Place in the music. The arrow keys move by a bar, and Enter plays.', 'aria-valuemin': 1 }); this.said = el('p', { className: 'said', role: 'status' }); this.page = this.music.attachShadow({ mode: 'open' }); this.page.append(el('style', { textContent: LOOK }));
    this.box = el('section', { id: 'staff', 'aria-label': 'Printed notes' }, el('div', { className: 'knobs' }, this.go, this.which, this.as, this.size, knob(AWAY, 'Close the printed notes', () => this.away())), el('div', { className: 'paper' }, this.music, this.said));
    this.which.append(...(this.parts.length > 1 ? [el('option', { value: 'all' }, this.who ? WHO : 'All players')] : []), ...this.parts.map((p, i) => el('option', { value: i }, p.name))); this.which.disabled = this.parts.length < 2;
    this.music.onclick = e => { const t = this.time(e); if (t != null) this.seek(t); };
    this.box.onkeydown = e => { const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, Home: -1e9, End: 1e9 }[e.key]; if (e.key === 'Escape') { e.stopPropagation(); this.away(); } else if (e.target === this.music && (by || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (by) this.step(by); else this.toggle(); } e.stopPropagation(); /* the drawing does not turn, and no letter plays a note */ };
    const { tune, voices, at } = this.score; this.all = printed(tune); this.written = this.all.map((r, i) => { const v = voices.find(v => v.row === i), to = v && reading(v, this.lib?.get(v.id)); return to ? { all: readAs(r, to), usual: to.shift % 12 ? r : readAs(r, to), moved: to.shift % 12 !== 0 } : { all: r, usual: r }; }); // an octave is moved in each printed score
    this.turns = this.all[0].bars.flatMap((b, k) => b.w.map(w => ({ at: at(w), k, w }))).sort((a, b) => a.at - b.at); this.music.setAttribute('aria-valuemax', this.turns.length);
    document.body.insertBefore(this.box, document.getElementById('keys')); this.watch = new ResizeObserver(() => { if (this.box && this.music.offsetWidth !== this.wide) { clearTimeout(this.due); this.due = setTimeout(() => this.box && this.plan(), 200); } }); this.wide = this.music.offsetWidth; this.watch.observe(this.music); this.part ??= this.usual(); this.plan(); this.go.show(!!this.play); if (this.play) this.run(this.play, this.from); this.changed?.(true);
  }
  /** The visitor closes it, and it stays away until he asks for it. */
  away() { wanted.on = false; this.close(); this.home?.focus({ preventScroll: true }); }
  close() { if (!this.box) return; this.job++; this.loop = null; clearTimeout(this.due); this.watch.disconnect(); this.box.remove(); this.box = null; this.lit.clear(); this.nodes.clear(); this.pages.clear(); this.changed?.(false); }

  // ---- what stands on the page ----
  rows(part = this.part) { const all = this.written.map(w => (this.reads ? w.all : w.usual)), own = this.who && new Set([...this.who].flatMap(k => this.parts[k].voices.map(v => this.score.voices[v].row))); return part === null ? all.map((r, i) => [r, i]).filter(([, i]) => !own || own.has(i)) : this.parts[part].voices.map(v => this.score.voices[v].row).map(i => [all[i], i]); }
  /** What a visitor sees first: all players if their notes are large enough on this screen, and if not, the player with the most notes. A chord of a hand counts once: who accompanies has many notes, too. */
  usual() { if (this.who?.size === 1) return [...this.who][0]; if (this.fits()) return null; const { events, voices } = this.score, n = p => new Set(events.filter(e => p.voices.includes(e.voice)).map(e => (voices[e.voice].hand ? `${e.voice} ${e.start}` : e))).size; return (this.who ? [...this.who] : this.parts.map((_, i) => i)).reduce((b, i) => (n(this.parts[i]) > n(this.parts[b]) ? i : b)); }
  /** The limits of this screen: how high the notes may be, and how large they are at most and at least. */
  room() { const phone = Math.min(innerWidth, 1.45 * innerHeight) <= 620 /* also on its side */; return { most: this.keep || innerHeight * .64 * this.big || (innerWidth <= 620 ? clamp(innerHeight * .18, 90, 150) : clamp(innerHeight * .25, 100, 240)), large: phone ? .8 : .95, small: (phone ? .5 : .42) - .12 * this.big }; }
  fits(list = this.rows(null)) { const rows = list.map(r => r[0]), { most, small } = this.room(); return tall(rows, 0, rows[0].bars.length)[1] * small <= most; }
  /** Who plays: a set of the numbers of players, or null for all. out: the stretches of the music that are left out, [[from, to]] in seconds. Only who plays stands among the others, and what one does not hear is pale. The strip stays as high as it is, so that the drawing above it does not move. */
  only(who = null, out = []) {
    const same = String([...this.who ?? []].sort()) === String([...who ?? []].sort()), own = who && new Set([...who].flatMap(i => this.parts[i].voices)); Object.assign(this, { who, out, own }); this.hears(); if (!this.box) return void (this.part = null);
    for (const [q, n] of this.nodes) this.veil(q, n); if (!same) { if (this.parts.length > 1) this.which.options[0].textContent = who ? WHO : 'All players'; this.keep = this.music.offsetHeight; this.choose(undefined, true); this.keep = 0; } this.at(this.place, this.on);
  }
  /** part: the number of a player, null for all of them, or nothing for the usual view. fresh: also the same one is another view now. */
  choose(part = this.box ? this.usual() : null, fresh) { if (part === this.part && !(fresh && part === null)) return this.dim(); this.part = part; if (!this.box) return; if (part === null && !this.fits()) this.big = true; this.plan(); }
  /** Somebody who rests is pale, too. */
  dim() { this.music?.classList.toggle('pale', this.part !== null && !!this.who && !this.who.has(this.part)); }
  asRead(on) { this.reads = on; if (this.box) this.plan(); }
  /** Plans the page for the players, the width and the height that are there now, and orders its first lines. */
  plan() {
    const list = this.rows(), whose = i => this.score.voices.find(v => v.row === i); if (this.part !== null && !this.big) while (list[1] && !whose(list.at(-1)[1])?.hand && !this.fits(list)) list.pop(); // the low strip has no half staves: it shows the first players of a group, and the larger one shows them all
    const rows = list.map(r => r[0]), n = rows[0].bars.length, { most, large, small } = this.room(), css = getComputedStyle(this.box), pen = document.createElement('canvas').getContext('2d'); pen.font = `100px ${css.fontFamily}`;
    const who = list.map(([, i]) => whose(i)); this.names = rows.length < 2 || (this.part !== null && who.every(v => v?.hand)) /* two hands of one player: the list names him */ ? null : who.map(v => brief(v?.name || '')); this.em = Math.max(.4, ...(this.names || []).filter(Boolean).map(s => pen.measureText(s).width / 100 / s.length));
    const W = (this.wide = this.music.offsetWidth), widths = Array.from({ length: n }, (_, k) => wide(rows, k)), longest = Math.max(0, ...(this.names || []).map(s => s.length)), split = k => lines(widths, W / k - KEY - 14 - longest * this.em * TEXT / k), size = all => { const t = all.map(([a, b]) => tall(rows, a, b)), up = Math.max(this.names ? 35 : 0 /* small notes, and the number of the first bar above them */, ...t.map(x => x[0])); return [up + 5, up + 10 + Math.max(...t.map(([a, b]) => b - a))]; }, tallest = this.big || this.keep ? most : most * 1.25 /* both hands of a piano need a little more, and smaller notes, before a line is cut */, scale = high => clamp(tallest / high, this.big ? small : small * .8, clamp(most / high, small, large));
    let k = scale(size(split(scale(tall(rows, 0, n)[1])))[1]); this.lines = split(k); [this.top, this.high] = size(this.lines); k = Math.min(k, scale(this.high)); Object.assign(this, { k, m: clamp(Math.floor(most / (this.high * k)), 1, this.big ? 9 : 2), mine: rows }); this.runs = runs(this.turns, this.lines); this.m = Math.min(this.m, this.runs.length);
    this.music.style.height = `${this.keep || Math.round(Math.min(tallest, this.m * this.high * k))}px`; this.job++; this.pages.clear(); for (const x of this.nodes.values()) x.box.remove(); this.nodes.clear(); this.lit.clear(); this.music.scrollTop = 0;
    this.which.value = this.part ?? 'all'; this.dim(); this.as.hidden = !this.written.some(w => w.moved); this.as.classList.toggle('none', !list.some(([, i]) => this.written[i].moved)) /* it keeps its room for the next choice */; this.as.setAttribute('aria-pressed', this.reads); this.size.innerHTML = pic(this.big ? LESS : MORE); this.size.title = this.big ? 'Smaller' : 'Larger'; this.size.setAttribute('aria-label', this.size.title); this.say('The notes are on their way\u2026'); this.stale(); this.at(this.place, this.on);
  }
  /** The same words once more change nothing: a new node, also an empty one, makes the browser look at the whole page again, for the rules with body:has(). */
  say(text, ...more) { if (more.length || this.said.textContent !== text) this.said.replaceChildren(text, ...more); }
  /** Orders the lines that the music needs next, one after the other, for the time that the page shows and AHEAD after it. The engraver rests as soon as they are there. */
  async order() {
    if (this.busy || !this.box) return; const next = following(this.runs, this.r, this.out) - this.r, line = this.runs.slice(this.r).filter((r, i) => i <= this.m || i === next || r.turns[0].at < this.place + AHEAD).map(r => r.line).find(l => !this.pages.has(l)); if (line === undefined) return;
    const job = this.job, [a, b] = this.lines[line], first = this.score.bars.find(x => Math.abs(x.w - this.mine[0].bars[a].w[0]) < TIED), fonts = Object.fromEntries(Object.entries(this.score.tune.formatting).filter(([k]) => /font$|^(percmap|graceSlurs|flatbeams)$/.test(k))); this.busy = true;
    const page = await engraved({ rows: this.mine.map(r => ({ staff: r.staff, bars: r.bars.slice(a, b).map(({ els, signs, clef, key }) => ({ els, signs, clef, key })) })), fonts, from: a, names: this.names, number: first?.n || null, letters: TEXT / this.k, em: this.em, width: this.wide / this.k }); this.busy = false; if (!this.box) return; if (job !== this.job) return this.order();
    if (!page) return this.say('The notes did not load. ', el('button', { type: 'button', onclick: () => { this.say(''); this.order(); } }, 'Try again')); this.pages.set(line, page); this.stale(); this.at(this.place, this.on); this.order();
  }
  /** The line of a run as an element. It is made ahead of its time, and it waits unseen. A large one comes in pieces, with a pause after each: the page never stands still for an orchestra. */
  node(q) {
    const was = this.nodes.get(q), p = this.pages.get(this.runs[q]?.line); if (was || !p) return was; const box = el('div', { className: 'page' }), signs = new Map(), { wide, k } = this, high = this.high * k, { scale, y } = fitted(p, { wide, high, top: this.top * k, k });
    const view = `viewBox="0 ${y} ${wide / scale} ${high / scale}" preserveAspectRatio="xMinYMin" aria-hidden="true"`; box.innerHTML = `<div class="now"></div><svg ${view}></svg><svg class="light" ${view}></svg>`; const [bar, svg, light] = box.children, node = { box, p, signs, bar, svg, light, scale, half: this.half(q, p, scale) };
    box.style.height = `${high}px`; Object.assign(bar.style, { top: `${this.top * k - 8 * scale}px`, height: `${(p.bottom - p.top + 16) * scale}px` });
    const piece = i => { if (this.nodes.get(q) !== node) return; const g = document.createElementNS(svg.namespaceURI, 'g'); g.innerHTML = p.svg[i]; for (const e of g.querySelectorAll('[data-sign]')) signs.set(e.dataset.sign, [...(signs.get(e.dataset.sign) || []), e]); svg.append(g); if (i + 1 < p.svg.length) return void setTimeout(piece, 0, i + 1); node.whole = true; if (i) { this.stale(); this.at(this.place, this.on); } };
    this.page.append(box); this.nodes.set(q, node); this.veil(q, node); piece(0); return node;
  }
  /** Over what is left out lies a veil of paper. A place can begin in the middle of a bar, with its upbeat. */
  veil(q, { p, scale, box, light }) {
    for (const e of box.querySelectorAll('.veil')) e.remove(); const all = []; for (const t of this.out.length ? this.runs[q].turns : []) {
      const [, a, b] = p.bars.find(b => b[0] === t.k), end = this.turns[this.turns.indexOf(t) + 1]?.at ?? Infinity, w = this.mine[0].bars[t.k].w[0], x = s => (s <= t.at + TIED ? a : s >= end - TIED ? b : (p.moments.find(m => m[1] >= a && m[1] < b && this.score.at(t.w + m[0] - w) > s - TIED)?.[1] ?? b + 4) - 4);
      for (const [from, to] of this.out) if (from < end - TIED && to > t.at + TIED) { const l = x(from), r = x(to), last = all.at(-1); if (last && l - last[1] < 1) last[1] = r; else all.push([l, r]); }
    } for (const [l, r] of all) { const e = el('div', { className: 'veil' }); e.style.left = `${l * scale}px`; e.style.width = `${(r - l) * scale}px`; box.insertBefore(e, light); }
  }
  /** Where only one line has room, the next one shows early, as when a player turns half a page: { at, x }. From this second on it stands left of x, in pixels of the screen. That is the beginning of the last bar, or the middle of a bar that fills the line. */
  half(q, p, scale) {
    if (this.m > 1 || q + 1 >= this.runs.length) return null; const w = this.wide / scale, last = this.runs[q].turns.at(-1), b = p.bars.find(b => b[0] === last.k); if (this.runs[q].turns.length > 1 && b[1] > w * .3) return { at: last.at, x: b[1] * scale };
    const from = this.mine[0].bars[last.k].w[0], m = p.moments.find(m => m[1] > w * .5 && m[1] < b[2]); return m ? { at: this.score.at(last.w + m[0] - from), x: (m[1] - 4) * scale } : null;
  }
  /** Puts each line in its place. A line that is over makes room for later music, and the line that sounds never moves. */
  arrange() {
    const { r, m } = this, whole = q => this.node(q)?.whole, own = this.node(r); if (!whole(r)) return void this.order(); /* the engraver is late: what is there stays there */ this.say('');
    const next = m > 1 ? r + 1 : following(this.runs, r, this.out), after = own.half && this.now >= own.half.at && whole(next), seen = new Map(); for (let q = r; q < r + m; q++) { const s = q % m, to = q < this.runs.length ? q : q - m; if (to >= 0 && whole(to)) seen.set(to, [s, '']); }
    if (after) { const { x } = own.half; seen.set(r, [0, `inset(0 0 0 ${x.toFixed(1)}px)`]); seen.set(next, [0, `inset(0 ${(this.wide - x + 6).toFixed(1)}px 0 0)`]); }
    this.node(m > 1 ? r + m : next); for (const [q, n] of this.nodes) { const to = seen.get(q); if (!to && (q < r || q > r + m) && q !== next) { n.box.remove(); this.nodes.delete(q); continue; } const s = n.box.style; s.visibility = to ? 'visible' : 'hidden'; if (to) { s.top = `${to[0] * this.high * this.k}px`; s.clipPath = to[1]; } } this.order();
  }

  // ---- the light ----
  /** voices: those whom one hears now, or null for all, as the music says it. Only they get a light: after a choice the old ones play on to the end of the bar. */
  hears(voices = this.play?.who) { this.sounds = voices; const own = voices === undefined ? this.own : voices; this.spans = lights(this.score.events.filter(e => !own || own.has(e.voice))); this.next = 0; this.live.clear(); this.stale(); }
  /** What is on the screen is not right any more. */
  stale() { this.since = this.until = this.r = -1; this.last = Infinity; }
  /** The music at second t. on: it sounds. Between two changes this costs nothing, and at a change only what is new gets another color. */
  at(t, on = false) {
    this.place = t; if (!this.box || (t >= this.since && t < this.until && on === this.on)) return; this.on = on; this.now = t; const i = Math.max(0, this.turns.findLastIndex(x => x.at <= t + TIED)), turn = this.turns[i], run = this.runs.findIndex(r => r.turns.includes(turn)), was = this.nodes.get(run)?.half, turned = run !== this.r; this.r = run;
    const half = this.node(run)?.half, late = !!half && t >= half.at; if (turned || late !== this.late || was !== half) { this.late = late; this.arrange(); } const node = this.nodes.get(run);
    if (node && node.bar !== this.mark?.bar) { if (this.mark) this.mark.bar.style.width = 0; this.mark = null; } if (node && turn !== this.mark?.turn) { const [, a, b] = node.p.bars.find(b => b[0] === turn.k); node.bar.style.left = `${a * node.scale}px`; node.bar.style.width = `${(b - a) * node.scale}px`; this.mark = { bar: node.bar, turn }; }
    if (t < this.last) { this.next = 0; this.live.clear(); } this.last = t; while (this.spans[this.next]?.on <= t) this.live.add(this.spans[this.next++]); for (const l of this.live) if (l.off <= t) this.live.delete(l);
    this.glow(on ? [...this.live].map(l => l.sign) : [], run);
    this.since = t; this.until = node ? Math.min(this.turns[i + 1]?.at ?? Infinity, half && !late ? half.at : Infinity, this.spans[this.next]?.on ?? Infinity, ...[...this.live].map(l => l.off)) : this.since; if (!on) this.music.setAttribute('aria-valuenow', i + 1), this.music.setAttribute('aria-valuetext', this.name(turn));
  }
  /** The signs that have light now. Near the end of a line a long note can still stand in the line before. */
  glow(signs, run) {
    const want = new Set(signs); for (const [s, l] of this.lit) if (!want.has(s) || l.all !== l.node.signs.get(s) || (l.run !== run && this.nodes.get(run)?.signs.has(s))) { for (const e of l.copies) e.remove(); this.lit.delete(s); }
    for (const s of want) if (!this.lit.has(s)) for (const q of [run, run - 1]) { const node = this.nodes.get(q), all = node?.signs.get(s); if (!all) continue; const copies = all.map(e => e.cloneNode(true)); node.light.append(...copies); this.lit.set(s, { run: q, node, all, copies }); break; }
  }
  /** Notes that sound without the music, because the visitor touched them. */
  ring(events) { if (this.box && !this.play) { const signs = events.map(e => lights([e])[0]?.sign); this.glow(signs, [...this.nodes].find(([, n]) => signs.some(s => n.signs.has(s)))?.[0]); } }
  name(turn) { const b = this.score.bars.findLast(b => b.w <= turn.w + TIED); return b?.n === 0 ? 'Upbeat' : `Bar ${b?.n ?? 1}`; }
  /** The music begins, or it is over: play is what perform() returns, or null, and from is where it began. The clock of the ear moves the light, once for each picture of the screen. */
  run(play, from = this.place) {
    this.play = play; this.from = from; this.go?.show(!!play); if (!play) { this.loop = null; if (this.box) this.stale(); return this.at(from); } if (Math.abs(from - this.place) > TIED) this.at(from); /* the mark waits there while somebody counts */
    const loop = (this.loop = () => { if (loop !== this.loop || !this.box) return; if (!play.going) return this.run(null); requestAnimationFrame(loop); const t = play.rests ? Math.max(play.time(), play.edge) : play.time(); if (play.who !== this.sounds) this.hears(play.who); if (play.rests) this.at(this.out.some(([a, b]) => t > a - TIED && t < b - TIED) ? this.place : t); /* between two places nobody has a light. The line turns with the drawing, and what is left out never comes */ else if (t > from) this.at(t, true); /* until the first note reaches the ear, this clock stands at the start */ }); requestAnimationFrame(loop);
  }

  // ---- the visitor ----
  /** The second of the music at a place of the page, or null. */
  time(e) {
    const way = e.composedPath(), [q, n] = [...this.nodes].find(([, n]) => way.includes(n.box)) || []; if (!n) return null; const x = new DOMPoint(e.clientX, e.clientY).matrixTransform(n.light.getScreenCTM().inverse()).x, bar = n.p.bars.find(b => x < b[2]) || n.p.bars.at(-1), near = n.p.moments.filter(m => m[1] >= bar[1] && m[1] < bar[2]).reduce((a, m) => (!a || Math.abs(m[1] + 5 - x) < Math.abs(a[1] + 5 - x) ? m : a), null);
    const turn = this.runs[q].turns.filter(t => t.k === bar[0]).reduce((a, t) => (!a || Math.abs(t.at - this.place) < Math.abs(a.at - this.place) ? t : a), null); return this.score.at(turn.w + (near ? near[0] - this.mine[0].bars[bar[0]].w[0] : 0));
  }
  step(by) { const i = this.turns.findLastIndex(x => x.at <= this.place + TIED), t = this.turns[clamp(Math.max(0, i) + by, 0, this.turns.length - 1)].at; if (this.play) this.seek(t); else { this.moved?.(t); this.at(t); } }
}
