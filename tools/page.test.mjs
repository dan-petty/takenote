import test from 'node:test'; import assert from 'node:assert/strict'; import { readdirSync } from 'node:fs'; import { HOME } from './pages.mjs'; import { names, read, there } from './data.mjs';
const page = read('index.html');
test('the head of the page has the address of the site, and each file that it names is there', () => { for (const s of [`rel="canonical" href="${HOME}"`, `property="og:url" content="${HOME}"`]) assert.ok(page.includes(s), s); const files = [...page.matchAll(/<link rel="(?:icon|stylesheet)" href="(?!https:|data:)([^"]+)"/g)].map(m => m[1]); assert.ok(files.includes('assets/icon.svg')); assert.deepEqual(files.filter(f => !there(f)), []); assert.deepEqual(names('src/scenes').filter(f => f.endsWith('.css') && !files.includes(`src/scenes/${f}`) && !read('src/scenes/index.js').includes(`sheet('${f.slice(0, -4)}')`) /* comes with its scene */), [], 'the page must load the stylesheet of each scene'); });
test('the page loads its stylesheet once more when the first load fails', () => {
  const { onerror, href } = page.match(/<link rel="stylesheet" (?<href>href="src\/app\.css")(?: onerror="(?<onerror>[^"]*)")?>/).groups;
  assert.ok(href); assert.ok(onerror, 'no onerror'); const link = { href: 'src/app.css' }; link.onerror = Function(onerror);
  link.onerror(); assert.equal(link.href, 'src/app.css?again'); assert.equal(link.onerror, null);
});
test('the page says it when its script or a library does not come, and when the browser is too old', () => {
  const code = page.match(/<script>(\/\* When a file of the page.*?)<\/script>/s)[1]; assert.ok(page.indexOf(code) < page.indexOf('<script type="module"'));
  const run = maps => { const on = {}, said = [], root = { dataset: {} }; Function('addEventListener', 'document', 'HTMLScriptElement', code)((type, f) => { on[type] = f; }, { documentElement: root, createElement: () => ({}), getElementById: id => ({ append: (...parts) => said.push(id, ...parts) }) }, maps); return { on, said, root }; };
  const told = ({ said, root }) => { assert.deepEqual(root.dataset, { flat: '1', failed: '1' }, 'the style shows the link and hides the rest'); assert.equal(said[0], 'cap'); assert.ok(said.some(p => p.href === 'contents/')); };
  const now = run({ supports: t => t === 'importmap' }); now.on.error({ target: { type: '' } }); now.on.error({ target: {} }); assert.deepEqual(now.said, []); assert.equal(now.on.DOMContentLoaded, undefined); now.on.error({ target: { type: 'module' } }); told(now);
  const mixed = run({ supports: () => true }), late = run({ supports: () => true }), fault = { target: {}, error: new SyntaxError('The requested module does not provide an export') }; mixed.on.error(fault); told(mixed); mixed.on.error(fault); assert.equal(mixed.said.length, 3, 'it says it once'); late.root.dataset.ready = '1'; late.on.error(fault); assert.deepEqual(late.said, [], 'the drawing is there');
  for (const old of [{}, { supports: () => false }]) { const o = run(old); o.on.DOMContentLoaded(); told(o); }
});
test('the name of a button or a link that is read begins with the words that one sees on it, so that somebody can press it by voice', () => {
  const plain = t => t.replace(/<svg.*?<\/svg>|<[^>]*>|&#?\w+;/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), all = [...page.matchAll(/<(button|a)\b[^>]*\baria-label="([^"]*)"[^>]*>(.*?)<\/\1>/gs)].map(([, , name, text]) => [plain(text), plain(name)]); assert.ok(all.filter(([text]) => text).length > 2);
  assert.deepEqual(all.filter(([text, name]) => !`${name} `.startsWith(text)), []);
});
test('a zoom gesture does not zoom the window while the page loads, nor over the drawing', () => {
  const code = page.match(/<script>(\/\* A zoom gesture.*?)<\/script>/s)[1]; assert.ok(page.indexOf(code) < page.search(/<link rel="(stylesheet|preconnect|modulepreload)"/), 'it waits for another file');
  const turn = ({ data = { ready: '1' }, scale = 1, over = 'text', ctrlKey = true, deltaY = -5 }) => { let on, held = false, ended = false; const window = { visualViewport: { scale } }; Function('addEventListener', 'window', 'document', code)((_, f, o) => { assert.deepEqual(o, { passive: false, capture: true }); on = f; }, window, { documentElement: { dataset: data } }); on({ ctrlKey, deltaY, target: { closest: () => over === 'drawing' }, preventDefault() { held = true; }, stopImmediatePropagation() { ended = true; } }); return { held, ended }; };
  const held = { held: true, ended: false }, free = { held: false, ended: false };
  assert.deepEqual(turn({ data: {} }), held); assert.deepEqual(turn({ over: 'drawing' }), held); assert.deepEqual(turn({}), free); assert.deepEqual(turn({ data: { failed: '1' } }), free); assert.deepEqual(turn({ data: {}, ctrlKey: false }), free);
  assert.deepEqual(turn({ over: 'drawing', scale: 1.5, deltaY: 5 }), { held: false, ended: true }); assert.deepEqual(turn({ over: 'drawing', scale: 1.5 }), held);
});
/** The parts of a call, from behind its bracket: only what stands outside of each text and of each inner bracket. */
const outside = (code, i) => { let out = '', deep = 0; for (; i < code.length; i++) { const c = code[i]; if (code.startsWith('/*', i)) i = code.indexOf('*/', i) + 1; else if ('\'"`'.includes(c)) { let inner = 0; while (code[++i] !== c || inner) { if (code[i] === '\\') i++; else if (c === '`' && code.startsWith('${', i)) inner++; else if (inner && code[i] === '}') inner--; } } else if ('([{'.includes(c)) deep++; else if (')]}'.includes(c)) { if (!deep--) return out; } else if (!deep) out += c; } return out; };
test('no page says "false": el() leaves out what is not there, but the browser writes the word', () => {
  assert.match(outside("x.append(a && b('&&)'), [c && d], `${e && f}`)", 9), /^a && b, , $/); const at = [];
  for (const f of readdirSync(new URL('../src', import.meta.url), { recursive: true }).filter(f => f.endsWith('.js')).map(f => `src/${f}`)) { const code = read(f); for (const m of code.matchAll(/\.(append|prepend|replaceChildren|replaceWith)\(/g)) if (outside(code, m.index + m[0].length).split(',').some(a => a.includes('&&') && !a.includes(' ? '))) at.push(`${f}:${code.slice(0, m.index).split('\n').length}: write a ? b : '' in place of a && b`); }
  assert.deepEqual(at, []);
});
