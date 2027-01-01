// Makes the folder of the public site: node tools/site.mjs [folder]. The default folder is dist.
// It copies the files that the page reads, and it writes the text pages (tools/pages.mjs).
// The modules and the data are in a folder of their own for each release, release/<hash of its files>/, and the last releases stay on the site. A browser keeps each file for some minutes, and a page can stay open for days: with one address for all releases it gets a new module for an old one, and then nothing opens.
import { execFileSync } from 'node:child_process'; import { createHash } from 'node:crypto'; import { existsSync, realpathSync } from 'node:fs'; import { cp, mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import os from 'node:os'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { pages, TOPS } from './pages.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), files = ['index.html', 'assets', 'LICENSE', 'SOURCES.md', 'src/page.css' /* the text pages have one address for it: a search engine keeps such a page for a long time */], parts = ['src', 'data'], tops = new Set([...files.map(f => f.split('/')[0]), ...parts, 'release', ...TOPS]), skip = /\.test\.(mjs|json)$/;
/** What only an earlier site has: the first module and the data, at their old places or in the folder of a release. */
const sign = ['src/app.js', 'data/ensembles.json'], mine = have => ['', ...new Set(have.map(f => f.match(/^release\/[0-9a-f]{12}\//)?.[0]).filter(Boolean))].some(at => sign.every(f => have.includes(at + f)));
/** So many releases before this one stay on the site. A release is each commit of the first line of main, and has about 8 MB. */
const KEEP = 10;

/** Why this folder cannot be the site folder, or null. have: the paths of all files in it. It only looks at names and changes nothing, so a test can ask it about each folder, also about the repository. */
export function refusal(out, have) {
  const inside = path.relative(out, root), all = have.map(f => f.replaceAll(path.sep, '/')); if (!inside.startsWith('..') && !path.isAbsolute(inside)) return `${out} holds the repository, so it cannot be the site folder.`;
  return all.length && !(all.filter(f => !f.includes('/')).every(f => tops.has(f)) && all.includes('index.html') && mine(all)) ? `${out} holds other files, so it cannot be the site folder.` : null;
}
/** The page with the addresses of this release: each address of a module, a style or a file of data stands in quotes and begins with src/ or data/. */
export const inRelease = (page, release) => page.replace(/(["'`])((?:src|data)\/)/g, (_, q, to) => q + release + to);
/** Copies src/ and data/ of the folder "from" into the folder of their release, and returns the name of that folder. The same files give the same name on each computer. */
async function release(from, out) {
  const next = path.join(out, 'release/next'); for (const f of parts) await cp(path.join(from, f), path.join(next, f), { recursive: true, filter: f => !skip.test(f) });
  // Some lines are written for the person who builds a model, a group of figures or an experiment. No page reads them, so the visitors do not load them.
  const file = path.join(next, 'data/ideas/tries.json'), { tries } = existsSync(file) ? JSON.parse(await readFile(file, 'utf8')) : {}; // its own list, so an earlier release keeps its name when the list grows
  const lean = async (dir, change) => { const at = path.join(next, dir); for (const f of existsSync(at) ? await readdir(at) : [] /* an earlier release */) { const file = path.join(at, f); await writeFile(file, JSON.stringify(change(JSON.parse(await readFile(file, 'utf8'))))); } };
  await lean('data/instruments', d => ({ ...d, items: d.items.map(({ look, ...i }) => i) }));
  await lean('data/ideas', d => ({ ...d, ...(d.topics && { topics: d.topics.map(({ scene, ...q }) => ({ ...q, try: q.try?.map((t, i) => (tries.some(x => x.ask === q.id && x.n === i + 1) ? { do: t.do, learn: t.learn } : null)) })) }), ...(d.ways && { ways: d.ways.map(({ scene, ...w }) => w) }) }));
  const all = createHash('sha256'); for (const f of (await readdir(next, { recursive: true, withFileTypes: true })).filter(f => f.isFile()).map(f => path.join(f.parentPath, f.name)).sort()) all.update(`${path.relative(next, f)}\0`).update(await readFile(f)).update('\0');
  const name = `release/${all.digest('hex').slice(0, 12)}/`, to = path.join(out, name); if (existsSync(to)) await rm(next, { recursive: true }); else await rename(next, to); return name;
}
const git = (...args) => execFileSync('git', ['-c', 'safe.directory=*', '-C', root, ...args], { maxBuffer: 2 ** 28 });
/** The commits of the last releases before this one. A computer that builds the site often has only the last commit, and gets the others here. */
function earlier(n) {
  if (String(git('rev-parse', '--is-shallow-repository')).trim() === 'true') git('fetch', '--quiet', `--deepen=${n}`, 'origin', String(git('rev-parse', 'HEAD')).trim());
  return String(git('log', '--first-parent', `--max-count=${n + 1}`, '--format=%H')).trim().split('\n').slice(1);
}
/** Copies the site into the folder and returns the folder of its release. It replaces an earlier site, and it refuses each other folder that is not empty. keep: so many releases before this one stay on the site. */
export async function site(out, { keep = KEEP } = {}) {
  // A path that is no folder gives an error here, before anything is removed.
  const have = await readdir(out, { recursive: true }).catch(e => { if (e.code === 'ENOENT') return []; throw e; }), no = refusal(out, have); if (no) throw new Error(no);
  if (have.length) await rm(out, { recursive: true, force: true });
  for (const [f, text] of pages()) { const to = path.join(out, f); await mkdir(path.dirname(to), { recursive: true }); await writeFile(to, text); }
  for (const f of files) await cp(path.join(root, f), path.join(out, f), { recursive: true });
  const now = await release(root, out), page = path.join(out, 'index.html'); await writeFile(page, inRelease(await readFile(page, 'utf8'), now));
  for (const commit of keep ? earlier(keep) : []) {
    const from = await mkdtemp(path.join(os.tmpdir(), 'takenote-release-'));
    try { execFileSync('tar', ['-x', '-C', from], { input: git('archive', commit, ...parts) }); if (existsSync(path.join(from, 'src/core/files.js'))) await release(from, out); /* the releases without this module had fixed addresses */ } finally { await rm(from, { recursive: true, force: true }); }
  }
  return now;
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) { const out = path.resolve(process.argv[2] || 'dist'); await site(out); console.log(`The site is in ${out}, with ${(await readdir(path.join(out, 'release'))).length} releases`); }
