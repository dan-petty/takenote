// Writes SOURCES.md from the sources inside the data files: node tools/sources.mjs. The data files are the only place to edit a source.   (a test fails when the file is old)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { GROUPS, WORLD } from '../src/core/library.js'; import { ensembles, json, lib, licensePage, models, names, read, root, scores as files, sounds, there } from './data.mjs'; import { fields, part as join, questions } from './ideas.mjs';
const cell = s => String(s ?? '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim(), link = (t, u) => (/^https?:/.test(u || '') ? `[${cell(t).replace(/[[\]]/g, '\\$&')}](${u.replaceAll('(', '%28').replaceAll(')', '%29')})` : cell(t)), title = id => lib.get(id)?.name || models.find(m => m.id === id)?.name;
/** The sources of the scores. OpenScore gives the license CC0 to all its scores. In Mutopia each piece has its own license, so only the pieces stand here whose file says CC0. PDMX took only files whose writers gave them away with CC0 or the public domain mark, and the collection itself asks for its name. */
const SCORES = { 'MarkGotham/Hauptstimme': 'OpenScore Orchestra', 'OpenScore/Lieder': 'OpenScore Lieder Corpus', 'OpenScore/StringQuartets': 'OpenScore String Quartets', 'MutopiaProject/MutopiaProject/master/ftp/JoplinS/maple': 'Mutopia', 'MutopiaProject/MutopiaProject/master/ftp/DowlandJ/ALS17/ComeAgain': 'Mutopia', 'MutopiaProject/MutopiaProject/master/ftp/SatieE/gymnopedie_1': 'Mutopia', 'zenodo.org/api/records/15571083': 'MuseScore, in the collection PDMX by Phillip Long and others, CC BY 4.0' };
/** A sound without an instrument of its own, such as the violins of the orchestra, has the words of its id. */
const words = id => title(id) || `${id[0].toUpperCase()}${id.slice(1)}`.replaceAll('-', ' '), named = (ids, all) => (all ? ids.map(words) : ids.some(title) ? ids.map(title).filter(Boolean) : ids).map(cell).join(', '), license = t => link(t, licensePage(t));
/** The rows of the sounds: the recordings with their files, or the calculated sounds with what their model comes from. */
function rows(recorded) {
  const by = new Map(); for (const [id, s] of Object.entries(sounds.items)) if (!!s.files === recorded) by.set(s.source, [...(by.get(s.source) || []), id]);
  return [...by].map(([key, ids]) => { const s = sounds.sources[key]; if (recorded && !(s?.license && s.url)) throw new Error(`data/sounds.json: the recording ${key} (${ids[0]}) has no source with a license`); return s && `| ${named(ids, recorded)} | ${link(s.title, s.url)}${s.also ? ` (${link('second file', s.also)})` : ''}, ${cell(s.publisher)} | ${license(s.license)} |`; }).filter(Boolean);
}
export function text() {
  const recipes = there('tools/scores/recipes.json') ? JSON.parse(read('tools/scores/recipes.json')) : {}, scores = files.map(q => {
    if (!q.by) return `| ${cell(q.name)} | Written for this project | [MIT](LICENSE) |`; const { url, print, by, credit = 'this source', license: free } = recipes[q.id] || {}, u = url || print; if (!u) return null; // tools/data.test.mjs names each piece without a source
    if (!url) return `| ${cell(q.name)}, ${cell(q.by)} | Typed for this project from ${link(credit, print)} | ${/^CC/.test(free) ? license(free) : cell(free)} |`;
    const at = Object.keys(SCORES).find(k => u.includes(`/${k}/`)); if (!at) throw new Error(`tools/scores/recipes.json: ${q.id} comes from a source without a known license`);
    return `| ${cell(q.name)}, ${cell(q.by)} | ${by === 'hand' ? 'Typed for this project and compared with ' : ''}${link(SCORES[at], at.startsWith('zenodo') ? `https://${at.replace('/api', '')}` : `https://github.com/${at.replace('/master/', '/tree/master/')}`)} | ${license('CC0 1.0')} |`; }).filter(Boolean);
  const along = json('band/pieces', { pieces: [] }).pieces.filter(p => !p.draft).map(p => `| ${cell(p.name)}, ${cell(p.by)} | ${p.sources.map(r => `${link(r.title, r.url)}, ${cell(r.publisher)}`).join('; ')} | [MIT](LICENSE) |`);
  const refs = l => new Set(l.flatMap(d => (d.refs || []).map(r => r.url))).size, plays = names('data/play').map(f => json(`play/${f.slice(0, -5)}`, {})), facts = [...GROUPS, ...WORLD].map(g => json(`instruments/${g}`, {})), stories = json('regions', { items: [] }), tips = json('tips', { tips: {} }), hands = json('fingers', { players: {}, sources: {} }), parts = names('data/parts').map(f => json(`parts/${f.slice(0, -5)}`, {})), heard = rows(true), made = rows(false), part = (title, words, head, l) => (l.length ? `## ${title}\n\n${words}\n\n| ${head.join(' | ')} |\n| ${head.map(() => '---').join(' | ')} |\n${l.join('\n')}\n\n` : '');
  return `# Sources

\`node tools/sources.mjs\` writes this file from the sources in \`data/\`. Do not edit it by hand.

The code, the texts and the drawings have the [MIT license](LICENSE). That license does not apply to the recordings: each one keeps its own license.

${part('Recordings', 'These recordings were changed for this project: cut into single notes, set to the same loudness, and saved as MP3. Some have a loop, so that a note can go on. A changed recording keeps the license of its source.', ['Instruments', 'Source', 'License'], heard)}${part('Calculated sounds', 'The page calculates these sounds. They are not recordings. The models follow these sources.', ['Instruments', 'Source of the model', 'License of the source'], made)}${part('Scores', 'The composers died more than 70 years ago. The notes come from these sources and are written as text. The licenses here are those of the notes. Where a link shows a picture of an old print, the picture belongs to the library and is not used.', ['Piece', 'Source', 'License'], scores)}${part('Pieces to play along', 'The tunes are in the public domain, and these are their sources. The arrangements were written for this project, and the scores were typed for it.', ['Piece', 'Source of the tune', 'License of the arrangement'], along)}## Facts

The texts were written for this project. Each fact has a link to its source, on the page and in the file. No picture of a source is copied, and no sentence, but for short quotes in quotation marks.

- Instruments: ${lib.size} instruments with ${refs(facts)} sources, in \`data/instruments/\`.
- Parts of the models: ${parts.length} models with ${refs(parts)} sources, in \`data/parts/\`.
- Ensembles: ${ensembles.items.length} ensembles with ${refs([ensembles])} sources, in \`data/ensembles.json\`.
${plays.length ? `- Learn: the guides and ${plays.reduce((n, f) => n + (f.exercises?.length || 0), 0)} exercises with ${refs(plays)} sources, in \`data/play/\`.\n` : ''}- Questions: ${questions.length} questions with ${refs(fields)} sources, in \`data/ideas/\`.
- Tips for somebody who plays along: ${Object.values(tips.tips).flatMap(Object.values).length} tips with ${refs([tips])} sources, in \`data/tips.json\`.
- Fingerings for who plays along: ${Object.keys(hands.players).length} players with ${Object.keys(hands.sources).length} sources, in \`data/fingers.json\`.
- Join in: ${join.ways.length} ways with ${refs([join])} sources, in \`data/ideas/take-part.json\`.
- Regions of the world: ${stories.items.length} stories with ${refs([stories])} sources, in \`data/regions.json\`.
- The map of the page World: the shapes of the land come from [Natural Earth](https://www.naturalearthdata.com/), which is in the public domain. \`node tools/land.mjs\` made them simpler. The projection is Equal Earth by B. Šavrič, T. Patterson and B. Jenny, [The Equal Earth map projection](https://doi.org/10.1080/13658816.2018.1504949), 2018.
- The pages Sound, Range and Score name their sources on the page.

The 3D models were made for this project from measures. No photo and no model of another project is copied.

## Fonts and libraries

The page loads [three.js](https://github.com/mrdoob/three.js) and [abcjs](https://github.com/paulrosen/abcjs) from jsDelivr. Both have the MIT license. The fonts come from [Google Fonts](https://fonts.google.com/) and have the [SIL Open Font License](https://openfontlicense.org/).

The ear of the page uses the Fourier transform [fft.js](https://github.com/indutny/fft.js) 4.0.4 by Fedor Indutny, with the MIT license. A copy is in \`src/sound/fft.js\`, with the license at its end.

The letters inside the drawings are the Hershey letters, from the package [hershey](https://www.npmjs.com/package/hershey) with the MIT license. The Hershey Fonts were originally created by Dr. A. V. Hershey while working at the U. S. National Bureau of Standards. The format of the font data was originally created by James Hurt, Cognition, Inc.
`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const t = text(); fs.writeFileSync(path.join(root, 'SOURCES.md'), t); console.log(`SOURCES.md: ${t.split('\n').filter(l => l.startsWith('| ')).length} rows`); }
