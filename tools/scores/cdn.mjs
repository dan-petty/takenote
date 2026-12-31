// Node cannot import from an address. Import this file first: it keeps a copy of each pinned module of jsDelivr in the cache of the computer and gives Node that copy.
// The page itself needs none of this. Use it for tests and for the tools of this folder: `import '../../tools/scores/cdn.mjs'` and then `await import(...)`.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { registerHooks } from 'node:module'; import { pathToFileURL } from 'node:url';
const HOME = 'https://cdn.jsdelivr.net/', cache = path.join(process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache'), 'takenote', 'cdn');
registerHooks({
  resolve(what, context, next) {
    if (!what.startsWith(HOME)) return next(what, context); const file = path.join(cache, `${what.slice(HOME.length).replace(/[^\w@.-]+/g, '_')}.mjs`);
    if (!fs.existsSync(file)) { const part = `${file}.${process.pid}`; /* node runs many test files at the same time, so each has a file of its own */ fs.mkdirSync(cache, { recursive: true }); execFileSync('curl', ['-sfL', '-m', '60', '--retry', '4', '--retry-all-errors', '-o', part, what]); fs.renameSync(part, file); }
    return { url: pathToFileURL(file).href, shortCircuit: true };
  },
});
