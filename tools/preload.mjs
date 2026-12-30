// Writes the list of files that index.html asks for at once, so that the browser does not find them one after the other.
// usage: node tools/preload.mjs   (src/core/preload.test.mjs fails when the list is old)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { scenes } from '../src/scenes/index.js'; import { GROUPS } from '../src/core/library.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), page = path.join(root, 'index.html'), map = JSON.parse(fs.readFileSync(page, 'utf8').match(/<script type="importmap">(.*?)<\/script>/s)[1]).imports;
const web = name => map[name] || Object.entries(map).filter(([k]) => k.endsWith('/') && name.startsWith(k)).map(([k, v]) => v + name.slice(k.length))[0] || (/^https:/.test(name) ? name : null);
/** All files that a module needs before it can run, itself included. three.module.js loads one more file of its own package. */
export function needs(from) {
  const seen = new Set(), walk = f => {
    if (seen.has(f)) return; seen.add(f); if (/^https:/.test(f)) { if (f.endsWith('/three.module.js')) walk(f.replace('module', 'core')); return; }
    for (const [, name] of fs.readFileSync(path.join(root, f), 'utf8').matchAll(/^(?:import\s+(?:[^'"]*?\sfrom\s+)?|export\s+(?:\*|\{[^}]*\})\s+from\s+)['"]([^'"\n]+)['"]/gm)) { const to = web(name) || path.posix.join(path.posix.dirname(f), name); walk(to); }
  }; for (const f of [from].flat()) walk(f); return [...seen];
}
/** The styles of the menu and the small models are loaded by name, and the first scene of the menu is the first page. A file of a style that left the menu is not asked for. */
const START = scenes[0].id, dir = d => fs.readdirSync(path.join(root, d)).filter(f => f.endsWith('.js')).sort().map(f => `${d}/${f}`),
  menu = () => fs.readFileSync(path.join(root, 'src/styles/index.js'), 'utf8').match(/const ids = \[(.*?)\]/s)[1].match(/[\w-]+/g).map(i => `src/styles/${i}.js`).filter(f => fs.existsSync(path.join(root, f)));
export const first = () => needs(['src/app.js', ...menu()]), start = () => { const have = new Set(first()); return needs([`src/scenes/${START}.js`, ...dir('src/instruments/small')]).filter(f => !have.has(f)); };
/** The data of the first page, without data/ and .json, as app.data() asks for it. */
export const data = () => ['ensembles', ...GROUPS.map(g => `instruments/${g}`)];
export const block = () => `<!-- preload: made by tools/preload.mjs -->\n${first().map(f => `<link rel="modulepreload" href="${f}">`).join('\n')}\n<script>/* the first page is the scene ${START}: ask for its files too */
if (/^(#${START}(-.*)?)?$/.test(location.hash) && !/[?&](scene=(?!${START})|tour=)/.test(location.search)) {
  for (const href of ${JSON.stringify(start())}) document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href }));
  window.early = {}; /* app.data takes the answers from here: Safari would load a file twice for <link rel="preload" as="fetch"> */
  for (const f of ${JSON.stringify(data())}) (early[f] = fetch(\`data/\${f}.json\`)).catch(() => {});
}
</script>\n<!-- /preload -->`;
if (process.argv[1] === fileURLToPath(import.meta.url)) { const s = fs.readFileSync(page, 'utf8'), b = block(), old = /<!-- preload: .*?<!-- \/preload -->/s, out = old.test(s) ? s.replace(old, () => b) : s.replace(/(<script type="importmap">.*?<\/script>\n)/s, (_, a) => `${a}${b}\n`); if (out !== s) fs.writeFileSync(page, out); console.log(`${first().length} files for every page, ${start().length} more for the first one`); }
