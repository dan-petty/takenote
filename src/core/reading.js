// A page that one reads: a row of small groups of figures, and under each group the text that belongs to it. "Questions" and "Join in" are such pages. The camera stands still, and the text has most of the room.
// On a wide screen the drawing is a band above the text, and each column of the text stands under its own group. On a small screen one group fills the band, and it is always the one that the visitor reads.
import { el } from './notes.js';
/** The band above the text needs this much room. The CSS of the page asks the same, in src/scenes/ideas.css. */
export const WIDE = '(min-width:621px) and (min-height:561px)';
/** Free pixels at each side of the page and between two columns; the room of one group in meters: its width, the height of the picture, and the height of its middle. */
export const SIDE = 24, GAP = 26; const GROUP = { w: 3.4, h: 2.36, mid: .9 };
/** The distance of two columns in pixels. */
export const column = (w, n) => (w - 2 * SIDE + GAP) / n;
/** The groups stand exactly over their columns. w: the page, band: the height of the drawing, n: columns. k: pixels of one meter, pitch: meters between two groups. */
export const spread = (w, band, n) => { const c = column(w, n), k = Math.max(1, Math.min(c / GROUP.w, band / GROUP.h)); return { k, pitch: c / k }; };
/** Is there room for each text under its group? least: pixels from one column to the next. */
export const beside = (w, n, least = 240) => column(w, n) >= least;
/** Is there room for all groups in one row over their names? */
export const row = (w, n) => column(w, n) >= 140;
/** Which text does one read? The last one that begins above the line. tops: where each text begins. */
export const nowAt = (tops, line) => Math.max(0, tops.findLastIndex(t => t <= line));

/**
 * The content of a scene. app: what build() gets.
 * lead: elements above the drawing. groups: [Object3D], one for each head or text, from src/instruments/build/groups.js. heads: [{ name, sub }], one button for each group, or nothing.
 * texts: [element], one for each group, or nothing. The children of each are the lines of one common table, so all of them need the same number. after: elements below the texts.
 * now: the chosen group from 0, or -1. chosen(i): the visitor chose it. more: what else the content of the scene has, such as its credits.
 */
export function reading(app, { title, caption = '', lead, groups, heads, texts = [], after = [], now = -1, chosen, label = 'Views', ...more }) {
  const { eng, kit, still } = app, { T } = kit, n = groups.length, wide = matchMedia(WIDE), [head, box] = ['head', 'side'].map(i => document.getElementById(i)), S = Math.SQRT1_2; let at = now, seen = null, last = '', watch = null, quiet = 0, put = null, shape = '', finger = null, drawn = '';
  const pick = i => { step(i); show(i); chosen?.(i); }, light = i => () => eng.highlight(i == null ? null : groups[i]);
  const tabs = (heads || []).map((h, i) => el('button', { type: 'button', 'aria-pressed': i === now, onclick: () => pick(i), onpointerenter: light(i), onpointerleave: light(), onfocus: light(i), onblur: light() }, el('b', {}, i + 1), ' ', el('span', {}, h.name), h.sub && el('small', {}, h.sub)));
  const strip = heads ? el('nav', { className: 'strip', 'aria-label': label }, tabs) : '', top = el('section', { className: 'lead' }, lead), panel = el('div', { id: 'part-panel', className: `reads${heads ? ' views' : ''}`, tabIndex: 0, role: 'region', 'aria-label': title }, texts.length > 0 ? el('div', {}, strip, el('div', { className: 'cols' }, texts)) /* the names leave with their texts: what comes after belongs to all of them, and not to the one above it */ : strip, after);
  panel.style.setProperty('--n', n); panel.style.setProperty('--lines', texts[0]?.children.length || 1); app.side.append(top, panel);
  groups.forEach((g, i) => { g.userData.label = { name: heads?.[i].name || texts[i]?.querySelector('h3')?.textContent, note: 'Click to read it.', act: () => (heads ? pick(i) : show(i)) }; });
  /** On the page of another site the texts are gone, and one line says what the figures are. */ const line = 'embed' in document.documentElement.dataset && [title, ...(heads || []).map((h, i) => `${i + 1} ${h.name}`)].join(' \u00b7 '), bare = () => !top.offsetWidth, least = heads ? 240 : 190;
  /** The picture has one group at a time. */ const one = () => !!heads && !(wide.matches && row(eng.w, n)), roll = () => (wide.matches ? panel : box);
  /** What covers the stage: [right, bottom, top, margin]. On a small screen the page itself knows it. */ const room = () => (bare() ? [0, 0, head.offsetHeight, 0] : wide.matches ? [0, panel.offsetHeight, top.offsetTop + top.offsetHeight, 0] : null);
  const band = () => { const phone = eng.w <= 620, [, b, t] = room() || [0, phone ? box.offsetHeight : 0, phone ? head.offsetHeight : 0]; return Math.max(60, eng.h - b - t); };
  /** Do all groups stand in one row over their texts? Else a list shows its row of groups as large as it can. */ const rows = () => !one() && (wide.matches || heads);
  /** The width without a scroll bar, which takes a strip at the right on some computers. */ const free = () => panel.clientWidth || eng.w;
  const pitch = () => (one() ? Math.max(5.2, eng.w / band() * GROUP.h / 2 + 1.7) /* the next one is just outside */ : rows() ? spread(free(), band(), n).pitch : GROUP.w), spot = i => { const x = (i - (n - 1) / 2) * pitch(); return new T.Vector3(x * S, GROUP.mid, -x * S); };
  const view = () => { const b = band(), k = spread(free(), b, n).k, size = one() ? [GROUP.h * (wide.matches || eng.w <= 620 ? 1 : 1.25) /* a phone on its side has buttons in the corner */, 3 / GROUP.h] : rows() ? [b / k, eng.w / b] : [GROUP.h, n * GROUP.w / GROUP.h]; return { target: one() ? spot(Math.max(0, at)).toArray() : [0, GROUP.mid, 0], height: size[0], aspect: size[1], az: Math.PI / 4, pol: 1.3 }; };
  /** The groups go to their places, and the CSS learns how the texts stand. */
  const lay = () => { const p = pitch(), off = rows() && !bare() && wide.matches ? (free() - eng.w) / 2 / spread(free(), band(), n).k : 0; groups.forEach((g, i) => { g.position.x = (i - (n - 1) / 2) * p + off; }); panel.classList.toggle('beside', wide.matches && beside(eng.w, n, least)); mark(); };
  /** The chosen head. Where the picture has one group, one is always chosen. */ const mark = () => tabs.forEach((b, i) => b.setAttribute('aria-pressed', i === (one() ? Math.max(0, at) : at)));
  /** Where the head has only a number, the line above the drawing has its name. */ const tell = () => { document.getElementById('cap').textContent = page.caption; };
  /** Go to another group: mark its head, and where the picture has one at a time, move there. */
  const step = i => { at = i; mark(); tell(); if (!one()) return; const to = spot(i); eng.view.target.copy(to); seen.target = to.toArray(); eng.fly({ target: to }, still ? 0 : 500); };
  /** The texts stand beside each other, so all of them are at the top at the same time. */ const level = () => panel.classList.contains('beside');
  /** The lower edge of the names, less 1 pixel: the line between two texts hides there. */ const edge = () => roll().getBoundingClientRect().top + (strip.offsetHeight || 0) - 1;
  /** The text that one reads. */ const here = () => (level() ? at : nowAt(texts.map(t => t.getBoundingClientRect().top), edge() + 61));
  /** Its number, and the part of it that is above the edge already. Nothing while one is still above the first text. */
  const place = () => { const i = here(), b = texts[i]?.getBoundingClientRect(), y = b && edge() - b.top; return b && (i > 0 || y > -2) ? { i, part: Math.max(0, y) / b.height } : null; };
  /** Puts the reader back to the same place. */ const back = () => { quiet = performance.now(); shape = form(); const b = texts[put.i].getBoundingClientRect(), d = b.top + put.part * b.height - edge(); if (Math.abs(d) >= 2) roll().scrollTop += d; };
  /** Another width, or other columns: the browser scrolls by itself then, and nobody has read on. */ const form = () => [panel.clientWidth, wide.matches, level()].join();
  /** Bring a text to the top. */ const show = i => { if (!texts[i]) return; if (level()) put = place(); else { put = { i, part: 0 }; back(); } };
  /** The visitor reads on: the drawing follows, and the address stays. */
  const read = () => { if (!texts.length || performance.now() - quiet < 250) return; if (form() !== shape) return seat(); const i = here(); if (heads && i !== at) step(i); put = place(); };
  /** The camera stands still, so the wheel over the drawing moves the text. */ const wheel = e => { if (!e.ctrlKey && !e.metaKey) roll().scrollBy(0, e.deltaMode ? e.deltaY * 32 : e.deltaY); };
  /** So does a finger on it. Where the picture has one group at a time, a stroke to the side brings the next one. */
  const touch = { pointerdown: e => { finger = e.pointerType === 'touch' && e.isPrimary ? { x: e.clientX, y: e.clientY, last: e.clientY } : null; }, pointermove: e => { if (!finger) return; const y = e.clientY - finger.y; if (Math.abs(y) > 10 && Math.abs(y) > Math.abs(e.clientX - finger.x)) roll().scrollBy(0, finger.last - e.clientY); finger.last = e.clientY; }, pointerup: e => { const f = finger; finger = null; if (!f || !one()) return; const x = e.clientX - f.x, to = Math.max(0, at) - Math.sign(x); if (Math.abs(x) > 40 && Math.abs(x) > 2 * Math.abs(e.clientY - f.y) && groups[to]) pick(to); }, pointercancel: () => { finger = null; } };
  /** Also when the letters of a style arrive, or a phone turns, one stays at the same place. */
  const seat = () => { document.documentElement.style.setProperty('--head', `${head.offsetHeight}px`); if (put && (form() !== shape || put.part < .01)) back(); else shape = form(); };
  const page = {
    root: kit.group(kit.turn(kit.group(...groups, kit.at(kit.box(120, .01, 90, { tone: 1, cast: false, kind: kit.KIND.ground }), 0, -.012, 0)), 0, Math.PI / 4, 0)), title, get caption() { return line || caption || (one() ? `${Math.max(0, at) + 1} of ${n}: ${heads[Math.max(0, at)].name}` : ''); }, reads: true, rests: true, entire: true, radius: 12, callouts: () => [], ...more, room,
    get view() { if (!seen) { lay(); seen = view(); } return seen; },
    /** What a saved picture has besides the drawing: the words above it, and the names below. */ print: () => { const names = strip && strip.getBoundingClientRect().top > panel.getBoundingClientRect().top - 1; return !bare() && wide.matches ? { texts: names ? [top, strip] : [top], bottom: panel.offsetHeight - (names ? strip.offsetHeight + 8 : 0) } : {}; },
    tick() { const key = [eng.w, eng.h, band(), wide.matches].join(); if (key === last) return; if (last) tell(); last = key; seen = null; eng.home(true); },
    shown() { seat(); watch = new ResizeObserver(seat); for (const e of [head, panel, panel.querySelector('.cols')]) e && watch.observe(e); for (const e of [panel, box]) e.addEventListener('scroll', read, { passive: true }); eng.canvas.addEventListener('wheel', wheel, { passive: true }); for (const k in touch) eng.canvas.addEventListener(k, touch[k]); drawn = eng.canvas.getAttribute('aria-label'); eng.canvas.setAttribute('aria-label', `Drawing: ${n} groups of simple figures. ${groups.map((g, i) => `${i + 1} ${g.userData.label.name}`).join(', ')}.`); lay(); if (now > 0) show(now); },
    end() { watch?.disconnect(); box.removeEventListener('scroll', read); eng.canvas.removeEventListener('wheel', wheel); for (const k in touch) eng.canvas.removeEventListener(k, touch[k]); if (drawn) eng.canvas.setAttribute('aria-label', drawn); more.end?.(); },
  }; return page;
}
