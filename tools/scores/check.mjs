// Compares data/scores/<id>.abc with a second reading of the same music. usage: node tools/scores/check.mjs [id ...]
// The first reading is ours: from_musicxml.py made the text, and abcjs reads it. The second one is Verovio's: it reads the MusicXML file itself. They share no code.
// Grace notes, trills, chords that are broken and a new tempo within the piece are left out on both sides, because each program plays them in its own way.
// Hands: only what the text says is compared, so a voice that the recipe leaves out does not count.
// Where a recipe corrects the file, Verovio reads the corrected one (from_musicxml.py --xml id). That shows that the text has what the recipe says, and not that the recipe is right: each change names its own second source.
// Verovio stays out of this repository: npm i --prefix .local/score-scratch/vrv verovio@6.5.0, or VEROVIO=folder of the package.
import './cdn.mjs'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..'), cache = path.join(process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache'), 'takenote', 'scores'), kit = process.env.VEROVIO || path.join(root, '.local/score-scratch/vrv/node_modules/verovio');
const { parse } = await import('../../src/core/score.js'), recipes = JSON.parse(fs.readFileSync(path.join(here, 'recipes.json'), 'utf8')), from = f => import(pathToFileURL(path.join(kit, 'dist', f)));
import { notes as lilypond } from './lilypond.mjs';
const [{ default: make }, { VerovioToolkit }] = await Promise.all([from('verovio-module.mjs'), from('verovio.mjs')]), wasm = await make(), PPQ = 120; let bad = 0;
const UNZIP = 'import sys, zipfile, re\nz = zipfile.ZipFile(sys.argv[1]); n = re.search(r\'full-path="([^"]+)"\', z.read("META-INF/container.xml").decode()).group(1); sys.stdout.buffer.write(z.read(n))';
/** { staves: [[[quarters, MIDI, quarters]]], of: first staff of each part, bars: [quarters] } */
function second(id, { url, voices, changes, bars: [from], first = from }) {
  const used = new Set(voices.flatMap(v => v.part)), f = path.join(cache, url.split('/').at(-1).replace(/[^\w.-]+/g, '_'));
  const xml = execFileSync('python3', changes ? ['-I', path.join(here, 'from_musicxml.py'), '--xml', id] : ['-I', '-c', UNZIP, f], { maxBuffer: 1 << 28 }).toString().replace(/<(score-part|part) id="([^"]+)">[\s\S]*?<\/\1>/g, (all, _, id) => (used.has(id) ? all : '')).replace(/<part-group\b[^>]*\/>|<part-group\b[^>]*[^\/]>[\s\S]*?<\/part-group>/g, '').replace(/<note\b[^>]*>(?:(?!<\/note>)[\s\S])*?<grace\b[\s\S]*?<\/note>/g, '').replace(/<trill-mark\b[^>]*\/>|<trill-mark\b[^>]*>[\s\S]*?<\/trill-mark>|<wavy-line\b[^>]*\/>|<tremolo\b(?![^>]*>[12]<)[^>]*>[^<]*<\/tremolo>|<fermata\b[^>]*>[^<]*<\/fermata>|<fermata\b[^>]*\/>|<arpeggiate\b[^>]*\/>|<repeat\b[^>]*\/>|<ending\b[^>]*\/>|<ending\b[^>]*>[^<]*<\/ending>/g, '');
  const of = {}, key = {}; let n = 0; for (const [, id, body] of xml.matchAll(/<part id="([^"]+)">([\s\S]*?)<\/part>/g)) { of[id] = n; key[id] = +(/<chromatic>(-?\d+)/.exec(body)?.[1] || 0); n += +(/<staves>(\d+)/.exec(body)?.[1] || 1); }
  const v = new VerovioToolkit(wasm); v.setOptions({ breaks: 'none', header: 'none', footer: 'none' }); v.loadData(xml);
  const bars = v.renderToTimemap({ includeMeasures: true, includeRests: false }).filter(m => m.measureOn).map(m => m.qstamp), staves = v.renderToMIDIJson().tracks.slice(-n).map(t => t.notes.map(x => [x.ticks / PPQ, x.midi, (x.durationTicks + 1) / PPQ]));
  for (const { parts, bar, reads } of changes || []) if (reads) for (const p of parts) for (const x of staves[of[p]]) if (x[0] > bars[bar + from - first - 1] - .01) x[1] += reads[2] - key[p]; // Verovio keeps the key in which a player reads at the start
  return { staves, of, bars };
}
for (const id of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(recipes)) {
  const r = recipes[id]; if (r.by === 'hand') { if (r.voices) await typed(id, r); else console.log(`${id}: no second file. ${r.why}`); continue; }
  const abc = fs.readFileSync(path.join(root, `data/scores/${id}.abc`), 'utf8').replace(/\{[^}]*\}|!trill!|\[Q:[^\]]*\]/g, ''), ours = parse(abc, { hold: 1 }), quarter = 60 / tempo(abc), { staves, of, bars } = second(id, r), [a, z] = r.bars, [b0, b1] = (r.beats || [0, null]).map(x => (x == null ? null : fraction(x)));
  const held = r.close && bars[z - 1] - bars[a - 1] - b0 + r.close[0]; // the last chord: what comes after it is not here
  const start = bars[a - 1] + b0, stop = b1 == null ? bars[z] ?? Infinity : bars[z - 1] + b1; let count = 0; const wrong = [];
  r.voices.forEach((v, k) => {
    const mine = ours.events.filter(e => e.voice === k), M = new Map(mine.map(e => [`${slot(e.start / quarter)}/${e.note}`, e.long / quarter])), W = new Map(); count += mine.length;
    for (const [t, n, d_] of [v.part].flat().flatMap(p => staves[of[p] + (v.staff ? v.staff - 1 : 0)])) if (t > start - .01 && t < stop - .01 && !(t - start > held + .01)) { const d = Math.abs(t - start - held) < .01 ? r.close[1] : d_; const q = `${slot(t - start)}/${n + 12 * (v.octave || 0)}`; W.set(q, Math.max(W.get(q) || 0, Math.min(d, stop - t))); }
    for (const [q, d] of M) if (!W.has(q)) wrong.push(`${v.name} ${q}: not there`); else if (Math.abs(W.get(q) - d) > .03) wrong.push(`${v.name} ${q}: ${d.toFixed(2)} here, ${W.get(q).toFixed(2)} there`); for (const q of W.keys()) if (!M.has(q)) wrong.push(`${v.name} ${q}: missing here`);
  });
  for (const d of r.differs || []) { const i = wrong.findIndex(w => w.startsWith(d)); if (i >= 0) wrong.splice(i, 1); }
  if (wrong.length) bad++; console.log(`${id}: ${count} notes, ${ours.length.toFixed(1)} s, ${wrong.length ? `${wrong.length} differences\n  ${wrong.slice(0, +process.env.MOST || 8).join('\n  ')}` : 'all as in the second reading'}${ours.warnings.length ? `\n  ${ours.warnings.join('\n  ')}` : ''}`);
}
/** A piece that a person typed: against the LilyPond file of Mutopia, read by lilypond.mjs. */
async function typed(id, r) {
  const f = path.join(cache, r.url.split('/').at(-1)); if (!fs.existsSync(f)) fs.writeFileSync(f, await (await fetch(r.url)).text());
  const abc = fs.readFileSync(path.join(root, `data/scores/${id}.abc`), 'utf8'), ours = parse(abc, { hold: 1 }), quarter = 60 / tempo(abc), print = fs.readFileSync(f, 'utf8'), wrong = [];
  r.voices.forEach((v, k) => {
    const M = new Map(ours.events.filter(e => e.voice === k).map(e => [`${slot(e.start / quarter)}/${e.note}`, e.long / quarter])), W = new Map(lilypond(print, v.part).filter(([t]) => t > r.from - .01 && t < r.to - .01).map(([t, n, d]) => [`${slot(t - r.from)}/${n}`, Math.min(d, r.to - t)]));
    for (const [q, d] of M) if (!W.has(q)) wrong.push(`${v.part} ${q}: not there`); else if (Math.abs(W.get(q) - d) > .03) wrong.push(`${v.part} ${q}: ${d} here, ${W.get(q)} there`); for (const q of W.keys()) if (!M.has(q)) wrong.push(`${v.part} ${q}: missing here`);
  });
  const more = wrong.filter(w => !(r.differs || []).some(d => w.startsWith(d))); if (more.length) bad++; console.log(`${id}: ${ours.events.length} notes, ${ours.length.toFixed(1)} s, ${more.length ? `${more.length} differences\n  ${more.slice(0, +process.env.MOST || 8).join('\n  ')}` : 'all as in the print of Mutopia'}`);
}
/** A time as a name, to a 48th of a quarter note. */
function slot(t) { return +(Math.round(t * 48) / 48).toFixed(3); }
function fraction(x) { return String(x).split('/').map(Number).reduce((p, q) => p / q) }
/** Quarter notes in a minute. */
function tempo(abc) { const [, a, b, n] = /^Q:[^\n]*?(\d+)\/(\d+)=(\d+)/m.exec(abc); return n * 4 * a / b; }
process.exit(bad ? 1 : 0);
