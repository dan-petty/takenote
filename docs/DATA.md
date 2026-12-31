# Instrument data

Each file in `data/instruments/` holds one group of instruments. `node tools/check.mjs` tests all files, and `node tools/check.mjs data/instruments/bowed.json` tests one.

```json
{
  "group": "bowed",
  "asOf": "2026-12-30",
  "items": [
    {
      "id": "violin",
      "name": "Violin",
      "also": { "de": "Violine", "fr": "violon", "it": "violino", "other": ["fiddle"] },
      "section": "strings",
      "group": "bowed",
      "hs": "321.322-71",
      "from": 1530,
      "about": true,
      "to": null,
      "back": null,
      "what": "One or two short sentences: what it is and why it matters.",
      "how": "Two to four short sentences: how it makes its sound.",
      "range": { "low": "G3", "high": "A7", "note": "The top depends on the player.", "ref": 1 },
      "written": { "key": "C", "shift": 0, "clefs": ["treble"] },
      "tuning": ["G3", "D4", "A4", "E5"],
      "sizes": [{ "name": "Body length", "value": 355, "unit": "mm", "ref": 2 }],
      "materials": ["spruce", "maple", "ebony"],
      "quirks": [{ "text": "One surprising, true and checkable fact.", "ref": 0 }],
      "hear": [{ "work": "Violin Concerto in D major", "by": "Ludwig van Beethoven", "year": 1806, "what": "What to listen for.", "ref": 3 }],
      "links": { "earlier": ["rebec"], "relatives": ["viola"] },
      "scene": ["orchestra", "chamber", "folk", "jazz"],
      "home": { "region": "southern-europe", "place": "Cremona, Italy", "people": null, "at": [10.02, 45.13], "ref": 0 },
      "look": "The shape in words, with proportions, for the person who writes the model.",
      "refs": [0, 1, 2, 3]
    }
  ],
  "refs": [{ "title": "Page title", "publisher": "Who published it", "url": "https://...", "read": "2026-12-30" }]
}
```

## Rules for each field

| Field | Rule |
| --- | --- |
| `id` | Small letters, digits and hyphens. It never changes, because addresses use it |
| `also` | The names in German, French and Italian, as they stand in scores. Leave out a language that you did not find in a source. `other` is a list |
| `section` | `strings`, `keyboards`, `winds`, `brass`, `percussion`, `electronic` or `voice` |
| `hs` | The number in the Hornbostel-Sachs classification, if a source gives it. Otherwise `null` |
| `from` | The year of the first known one, or the best estimate of a source. `about` is `true` for an estimate. A year before the common era is negative |
| `to` | The year when it went out of common use. `null` if people still play it without a break |
| `back` | The year when players took it up again. Otherwise `null` |
| `range` | The sounding pitch, not the written one. Middle C is `C4`, and the A of 440 Hz is `A4`. Use `#` and `b`: `F#3`, `Bb1`. `null` for an instrument without a definite pitch |
| `written` | `shift` is the number of semitones from the written note to the sounding one: a B-flat clarinet has `-2`, a piccolo `12`. `null` if it has no staff notation with pitch |
| `tuning` | The open strings from low to high, only for instruments with a few strings. Otherwise leave it out |
| `sizes` | Real dimensions in `mm`, `cm`, `m`, `kg` or `g`, each with its source. The first one is the total length or height |
| `quirks` | Two to four. A reader should want to tell somebody else. `more` is a second source. Give one when people do not agree about the fact |
| `hear` | One to three pieces or recordings where this instrument is easy to hear. A real solo is best |
| `links` | `id`s of any group. `earlier`: it grew out of these. `relatives`: brothers and sisters, made or sounding alike. Instruments that only play together are no relatives. One direction is enough |
| `scene` | One or more of `orchestra`, `chamber`, `early`, `opera`, `band`, `church`, `folk`, `jazz`, `rock`, `studio`, `electronic`, `solo`, `court`, `ceremony`, `dance`, `story`, `street` |
| `home` | Where the instrument in this form comes from: where it was invented, where it is first known, or where most of its players live. `region`: an id of `src/core/world.js`. `place`: short words for a visitor. If scholars disagree, say so there: "perhaps Central Asia". `people`: the people who play it, or `null`. `at`: longitude and latitude of a point on land, with two decimals |
| `own` | The names in the language and the writing of the players: `[{ "text": "عود", "lang": "ar", "say": "ood" }]`. `say` helps an English reader. Leave it out if there is none |
| `tones` | `null`, or the notes of an instrument that has only some notes or other steps than a piano: `{ "what", "notes": [[62, 0], [64, -14]], "ref" }`. Each note is a key and its cents, from -50 to 50. The first sentence of `what` says to a visitor what the scale is. The keyboard, the strip and the sound of the page then have only these notes |
| `respect` | `null`, or one or two sentences that the page shows to a visitor about an instrument that is sacred, or that has a painful history |
| `silent` | `null`, or the reason why the page has no sound of it and will get none. Without it an instrument that is not in `data/sounds.json` says that the sound is not there yet |
| `ref`, `refs` | Positions in the list `refs` of this file. The first one is 0 |

## Regions of the world

`data/regions.json` has a story of two or three sentences for each region of the page World, each with its source. One of them is about music of today. The names and the places of the signs are in `src/core/world.js`. `UNREAD` there is the line which says that no member of the communities has read the texts yet. Take it away when it is no longer true.

`data/land.json` has the shapes of the land in the Equal Earth projection. `tools/land.mjs` makes it from two files of Natural Earth, and its first lines say which.

## New instruments from a research file

`node tools/world.mjs FOLDER` sorts files of the form `{ "items": [...], "refs": [...] }` into the files of their groups. It gives the sources new numbers, joins equal ones, and names each link to an instrument that does not exist. An entry without a region gets the one of the nearest known place. `FOLDER/sort/words.json` holds what an editor adds or corrects, also in instruments that were there before. `not` in its links turns an ancestor that nobody can prove into a relative. When a file changes, run it again.

## Rules for facts

- Open each source and read it. Do not take a fact from memory, from a search result or from an AI answer.
- Prefer a museum, a maker, a university, an orchestra or a scientific paper. Wikipedia is good enough if there is nothing better.
- If no source gives a number, leave the number out. Do not guess.
- If sources differ, say so in the text, or use `about`.
- Write in your own words, in short sentences and simple American English. Do not copy a sentence from a source.
- A superlative such as "first", "only" or "largest" needs a source that says it.
