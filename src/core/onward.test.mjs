import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { STAYS, STRIP, THIN, onward, pressed } from './onward.js';
globalThis.document = { body: {} }; const panel = (more = {}) => ({ scrollHeight: 900, clientHeight: 200, getBoundingClientRect: () => ({ bottom: 600 }), ...more }), sign = { animationName: 'goes-on', visibility: 'visible' };

test('a press on the arrow of a panel belongs to this panel, and a press on its text, at its end, on a panel without an arrow or with a key to nobody', () => {
  const e = panel(), look = () => sign, at = (clientY, look_ = look, target = e, detail = 1) => pressed({ target, clientY, detail }, look_); assert.equal(at(590), e);
  assert.equal(at(600 - STRIP), null, 'the text above it'); assert.equal(at(590, () => ({ ...sign, visibility: 'hidden' })), null, 'the last line is there'); assert.equal(at(590, () => ({ ...sign, animationName: 'none' })), null); assert.equal(at(590, look, e, 0), null, 'a key');
  assert.equal(at(590, () => assert.fail('a panel that shows all of its text is not asked for its style'), panel({ scrollHeight: 200 })), null);
});
test('on the page with all styles the page has the arrow, and a picture lies under it: a press there belongs to the grid, and one above it to the picture', () => {
  const grid = panel(), picture = { closest: of => (of === '#grid' ? grid : null) }; let asked; const look = e => { asked = e; return sign; }; assert.equal(pressed({ target: picture, clientY: 590, detail: 1 }, look), grid); assert.equal(asked, document.body); assert.equal(pressed({ target: picture, clientY: 600 - THIN, detail: 1 }, look), null);
});
test('a press leaves the last lines in view, and goes on also in a very low panel', () => { for (const high of [60, 100, 136, 256, 700]) { const by = onward(high); assert.ok(by >= STRIP && (by <= high - STAYS || by === STRIP), `${by} of ${high}`); } });

test('each panel that somebody can scroll down shows that it goes on, or there is a reason why not', () => {
  const css = (dir => dir(new URL('../', import.meta.url), dir))((at, dir) => fs.readdirSync(at, { withFileTypes: true }).flatMap(f => (f.isDirectory() ? dir(new URL(`${f.name}/`, at), dir) : f.name.endsWith('.css') ? [fs.readFileSync(new URL(f.name, at), 'utf8').replace(/\/\*.*?\*\//gs, '')] : []))), list = css.join('\n').match(/:is\((#side:not.*)\)\{scroll-padding/)[1];
  /** The panel in its own rule, and how it stands in the list of app.css. */
  const shows = { '#side': '#side:not(:has(.parts))', '#side .parts': '#side .parts', ':root[data-reads] #part-panel': ':root[data-reads] #part-panel', '#along:is(.hold,.after)': '#along:is(.hold,.after)', '#along .sheet': '#along :is(.told,.sheet)', '#along .told': '#along :is(.told,.sheet)', '#part-panel.conduct .review': '#side :is(.review,', '.range-text .which ul': '.which ul', '#part-panel.practice .tale .words': '.tale .words', '#found': '#found', '#routes ul': '#routes ul', '#help section': '#help section', '#share section': '#share section', '#sources': '#sources[open]', '#sources[open]': '#sources[open]', '#credits': '#credits', '#key': '#key', '#key:focus-within': '#key', '#trail.all': '#trail.all', '#grid': '#grid' };
  const not = { html: 'the window of a page that is enlarged to 400 percent', pre: 'a page of text', '#staff .music': 'the printed notes turn by themselves, and a press on them plays from there', '#part-panel.score-text .sheet :is(textarea,pre)': 'a field to write in', '#part-panel.pair': 'no page has one now' };
  const rules = css.flatMap(t => [...t.matchAll(/([^{}]*)\{(?=([^{}]*))/g)].filter(([, , rule]) => /overflow(-y)?:([a-z]+ )?(auto|scroll)/.test(rule) && !/overflow:(auto|scroll) hidden/.test(rule)).map(m => ({ name: m[1].trim(), rule: m[2], some: t.slice(0, m.index).split('{').length > t.slice(0, m.index).split('}').length }))), found = rules.map(r => r.name); assert.ok(found.length > 15);
  for (const name of found) assert.ok(name in not || (name in shows && list.includes(shows[name])), `${name} scrolls: it belongs into the list of goes-on in app.css`);
  // scroll() finds the nearest panel that scrolls: where this one does not, that is the one around it, and the arrow would lie on a text that is whole, as it did on the tale of the MetroGnome
  const other = { '#sources[open]': 'scrolls in each window, by the rule of #sources', ':root[data-reads] #part-panel': 'the lines below the list say when' };
  for (const { name, rule, some } of rules) if (some && name in shows && !(name in other) && !rules.some(r => r.name === name && !r.some)) assert.match(rule, /--arrow:""/, `${name} scrolls only in some windows: --arrow:none in its own rule, and --arrow:"" beside this overflow`);
});
