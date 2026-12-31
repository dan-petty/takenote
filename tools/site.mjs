// Makes the folder of the public site: node tools/site.mjs [folder]. The default folder is dist.
// It copies the files that the page reads, and it writes the text pages (tools/pages.mjs).
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'; import { realpathSync } from 'node:fs';
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { tries } from './ideas.mjs'; import { pages, TOPS } from './pages.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), files = ['index.html', 'src', 'data', 'assets', 'LICENSE', 'SOURCES.md'], skip = /\.test\.mjs$/, sign = ['index.html', 'src/app.js', 'data/ensembles.json'];

/** Why this folder cannot be the site folder, or null. have: the paths of all files in it. It only looks at names and changes nothing, so a test can ask it about each folder, also about the repository. */
export function refusal(out, have) {
  const inside = path.relative(out, root), all = new Set(have); if (!inside.startsWith('..') && !path.isAbsolute(inside)) return `${out} holds the repository, so it cannot be the site folder.`;
  return all.size && !(have.filter(f => !f.includes(path.sep)).every(f => files.includes(f) || TOPS.includes(f)) && sign.every(f => all.has(path.normalize(f)))) ? `${out} holds other files, so it cannot be the site folder.` : null;
}
/** Copies the site into the folder. It replaces an earlier site, and it refuses each other folder that is not empty. */
export async function site(out) {
  // A path that is no folder gives an error here, before anything is removed.
  const have = await readdir(out, { recursive: true }).catch(e => { if (e.code === 'ENOENT') return []; throw e; }), no = refusal(out, have); if (no) throw new Error(no);
  if (have.length) await rm(out, { recursive: true, force: true });
  for (const [f, text] of pages()) { const to = path.join(out, f); await mkdir(path.dirname(to), { recursive: true }); await writeFile(to, text); }
  for (const f of files) await cp(path.join(root, f), path.join(out, f), { recursive: true, filter: from => !skip.test(from) });
  // Some lines are written for the person who builds a model, a group of figures or an experiment. No page reads them, so the visitors do not load them.
  const lean = async (dir, change) => { for (const f of await readdir(path.join(out, dir))) { const file = path.join(out, dir, f); await writeFile(file, JSON.stringify(change(JSON.parse(await readFile(file, 'utf8')), f))); } };
  await lean('data/instruments', d => ({ ...d, items: d.items.map(({ look, ...i }) => i) }));
  await lean('data/ideas', d => ({ ...d, ...(d.topics && { topics: d.topics.map(({ scene, ...q }) => ({ ...q, try: q.try?.map((t, i) => (tries.some(x => x.ask === q.id && x.n === i + 1) ? { do: t.do, learn: t.learn } : null)) })) }), ...(d.ways && { ways: d.ways.map(({ scene, ...w }) => w) }) }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) { const out = path.resolve(process.argv[2] || 'dist'); await site(out); console.log(`The site is in ${out}`); }
