// The files of data/. On the site each release has a folder of its own with its modules and its data (tools/site.mjs), so the way to a file begins at this module and not at the page: then the data are always those of the code.
export const at = name => new URL(`../../data/${name}`, import.meta.url).href;
/** Loads a file of data/, for example 'scores/bolero.abc'. */
export async function dataFile(name) { const r = await fetch(at(name)); if (!r.ok) throw new Error(`${name}: ${r.status}`); return r; }
