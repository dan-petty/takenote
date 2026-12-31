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
| `also` | The names in German, French and Italian, as they stand in scores. Leave out a language that you did not find in a source |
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
| `scene` | One or more of `orchestra`, `chamber`, `early`, `opera`, `band`, `church`, `folk`, `jazz`, `rock`, `studio`, `electronic`, `solo` |
| `ref`, `refs` | Positions in the list `refs` of this file. The first one is 0 |

## Rules for facts

- Open each source and read it. Do not take a fact from memory, from a search result or from an AI answer.
- Prefer a museum, a maker, a university, an orchestra or a scientific paper. Wikipedia is good enough if there is nothing better.
- If no source gives a number, leave the number out. Do not guess.
- If sources differ, say so in the text, or use `about`.
- Write in your own words, in short sentences and simple American English. Do not copy a sentence from a source.
- A superlative such as "first", "only" or "largest" needs a source that says it.
