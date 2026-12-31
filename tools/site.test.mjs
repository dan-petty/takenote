import test from 'node:test'; import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { refusal, site } from './site.mjs'; import { TOPS } from './pages.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), list = async dir => (await readdir(dir, { recursive: true, withFileTypes: true })).filter(f => f.isFile()).map(f => path.relative(dir, path.join(f.parentPath, f.name)).replaceAll(path.sep, '/'));

test('the site folder holds the page, its modules and its data, and nothing else', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'takenote-site-')), out = path.join(dir, 'dist'); // a new folder of its own, and only this one is removed
  try {
    await site(out); const have = await list(out), names = new Set(have);
    for (const f of ['index.html', 'src/app.js', 'src/app.css', 'src/page.css', 'data/ensembles.json', 'data/search.json', 'assets/icon.svg', 'instrument/violin/index.html', 'model/violin/index.html', 'contents/index.html', 'sitemap.xml', 'LICENSE', 'SOURCES.md']) assert.ok(names.has(f), `${f} is missing`);
    assert.deepEqual([...new Set(have.map(f => f.split('/')[0]))].filter(f => !['LICENSE', 'SOURCES.md', 'assets', 'data', 'index.html', 'src', ...TOPS].includes(f)), []);
    assert.deepEqual(have.filter(f => /\.test\.|\/\.|^\./.test(f)), []);
    // The picture of a shared link is on the site, if the head of the page names one.
    const page = await readFile(path.join(out, 'index.html'), 'utf8'), [, home] = page.match(/rel="canonical" href="([^"]+)"/), [, image] = page.match(/property="og:image" content="([^"]+)"/) || [];
    assert.ok(!image || (image.startsWith(home) && names.has(image.slice(home.length))), `${image} is not on the site`);
    // The notes for modellers stay in the repository: no page reads them, and each visitor would load them.
    const own = JSON.parse(await readFile(path.join(root, 'data/instruments/bowed.json'), 'utf8')), sent = JSON.parse(await readFile(path.join(out, 'data/instruments/bowed.json'), 'utf8'));
    assert.ok(own.items.some(i => i.look) && sent.items.every(i => !('look' in i))); assert.deepEqual(sent.items, own.items.map(({ look, ...i }) => i)); assert.deepEqual(sent.refs, own.refs);
    for (const f of ['learning', 'appreciating', 'culture', 'science', 'education', 'take-part']) assert.doesNotMatch(await readFile(path.join(out, `data/ideas/${f}.json`), 'utf8'), /"(scene|needs)":/, f);
    const words = async dir => JSON.parse(await readFile(path.join(dir, 'data/ideas/appreciating.json'), 'utf8')).topics.find(q => q.id === 'feeling').try[1].learn; assert.equal(await words(out), await words(root), 'the words of an experiment that is there');
    // Each module that a module of the page names is there too.
    const lost = []; for (const f of have.filter(f => /\.m?js$/.test(f))) for (const [, to] of (await readFile(path.join(out, f), 'utf8')).matchAll(/(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"$]+\.m?js)['"]/g)) if (!names.has(path.posix.join(path.posix.dirname(f), to))) lost.push(`${f} needs ${to}`); assert.deepEqual(lost, []);
    assert.equal(refusal(out, await readdir(out, { recursive: true })), null, 'an earlier site can be replaced');
  } finally { await rm(dir, { recursive: true, force: true }); }
});

// Only refusal() is asked here, and never site(): a fault in the rule must not cost the files of the repository.
test('a folder that holds the repository or other files is refused', () => {
  for (const bad of [root, path.dirname(path.resolve(root)), path.parse(root).root]) assert.match(refusal(bad, []), /holds the repository/);
  const at = path.join(os.tmpdir(), 'x'); assert.match(refusal(at, ['notes.txt']), /holds other files/); assert.match(refusal(at, ['LICENSE', 'src', path.join('src', 'main.c')]), /holds other files/); assert.equal(refusal(at, []), null); assert.equal(refusal(path.join(root, 'dist'), []), null);
});
