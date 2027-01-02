import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { STAYS, STRIP, onward, pressed } from './onward.js';
globalThis.document = { body: {} }; const panel = (more = {}) => ({ scrollHeight: 900, clientHeight: 200, getBoundingClientRect: () => ({ bottom: 600 }), ...more }), sign = { animationName: 'goes-on', visibility: 'visible' };

test('a press on the arrow of a panel belongs to this panel, and a press on its text, at its end or on a panel without an arrow to nobody', () => {
  const e = panel(), look = () => sign; assert.equal(pressed({ target: e, clientY: 590 }, look), e);
  assert.equal(pressed({ target: e, clientY: 600 - STRIP }, look), null, 'the text above it'); assert.equal(pressed({ target: e, clientY: 590 }, () => ({ ...sign, visibility: 'hidden' })), null, 'the last line is there'); assert.equal(pressed({ target: e, clientY: 590 }, () => ({ ...sign, animationName: 'none' })), null);
  const whole = panel({ scrollHeight: 200 }); assert.equal(pressed({ target: whole, clientY: 590 }, () => assert.fail('a panel that shows all of its text is not asked for its style')), null);
});
test('on the page with all styles the page itself has the arrow, and the grid is what goes on', () => {
  const grid = panel(), { body } = document; document.getElementById = id => (id === 'grid' ? grid : null); let asked; assert.equal(pressed({ target: body, clientY: 590 }, e => { asked = e; return sign; }), grid); assert.equal(asked, body);
});
test('a press leaves the last lines in view, and goes on also in a very low panel', () => { for (const high of [60, 100, 136, 256, 700]) { const by = onward(high); assert.ok(by >= STRIP && (by <= high - STAYS || by === STRIP), `${by} of ${high}`); } });

test('each panel that somebody can scroll down shows that it goes on, or there is a reason why not', () => {
  const css = (dir => dir(new URL('../', import.meta.url), dir))((at, dir) => fs.readdirSync(at, { withFileTypes: true }).flatMap(f => (f.isDirectory() ? dir(new URL(`${f.name}/`, at), dir) : f.name.endsWith('.css') ? [fs.readFileSync(new URL(f.name, at), 'utf8').replace(/\/\*.*?\*\//gs, '')] : []))), list = css.join('\n').match(/:is\((#side:not.*)\)::after\{/)[1];
  /** The panel in its own rule, and how it stands in the list of app.css. */
  const shows = { '#side': '#side:not(:has(.parts))', '#side .parts': '#side .parts', ':root[data-reads] #part-panel': ':root[data-reads] #part-panel', '#along:is(.hold,.after)': '#along:is(.hold,.after)', '#along .sheet': '#along :is(.told,.sheet)', '#along .told': '#along :is(.told,.sheet)', '#part-panel.conduct .review': '#side :is(.review,', '.range-text .which ul': '.which ul', '#part-panel.practice .tale .words': '.tale .words', '#found': '#found', '#routes ul': '#routes ul', '#help section': '#help section', '#share section': '#share section', '#sources': '#sources[open]', '#sources[open]': '#sources[open]', '#credits': '#credits', '#key': '#key', '#key:focus-within': '#key', '#trail.all': '#trail.all', '#grid': '#grid' };
  const not = { html: 'the window of a page that is enlarged to 400 percent', pre: 'a page of text', '#staff .music': 'the printed notes turn by themselves, and a press on them plays from there', '#part-panel.score-text .sheet :is(textarea,pre)': 'a field to write in', '#part-panel.pair': 'no page has one now' };
  const found = css.flatMap(t => [...t.matchAll(/([^{}]*)\{(?=([^{}]*))/g)].filter(([, , rule]) => /overflow(-y)?:([a-z]+ )?(auto|scroll)/.test(rule) && !/overflow:(auto|scroll) hidden/.test(rule)).map(([, name]) => name.trim())); assert.ok(found.length > 15);
  for (const name of found) assert.ok(name in not || (name in shows && list.includes(shows[name])), `${name} scrolls: it belongs into the list of goes-on in app.css`);
});
