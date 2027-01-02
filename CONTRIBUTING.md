# Contribute to TakeNote

You can help without code:

- [Report a sound problem](https://github.com/dan-petty/takenote/issues/new?template=sound-problem.yml). If you play the instrument, tell us what a real one does. That helps most.
- [Report a wrong fact](https://github.com/dan-petty/takenote/issues/new?template=wrong-fact.yml).
- [Suggest an instrument](https://github.com/dan-petty/takenote/issues/new?template=instrument.yml).

These forms need a free GitHub account, and everybody can read what you write there. You can also write an email to [contact@danielpetty.com](mailto:contact@danielpetty.com). An email is not public.

It is easiest to start on the site. “Report a sound problem” is in “Help” and in “Sources” of each drawing, and beside each instrument. These links fill in the page, the sound and your browser. GitHub gets this when its form opens, and it becomes public when you send the form. You can delete it before.

For a large change, such as a new scene, open an issue first. Then we can agree on the idea before you do the work.

## Rules for facts and sounds

- **Each fact has a source.** Use a museum, a maker, a university, an orchestra or a scientific paper. If there is none, use Wikipedia, and name it as the source.
- **Open the source and read it.** Do not take a fact from memory, from a search result or from an AI answer.
- **Do not guess.** If no source gives a number, leave the number out. If sources differ, say so.
- **Write in your own words.** Do not copy sentences from the source.
- **Say if a sound is recorded or calculated.** Never call a calculated sound a recording.
- **Check the license of each recording and score.** It must let us publish it: CC0 or public domain first, then CC BY with the credit. A score needs a composer who died more than 70 years ago, a piece that was published more than 95 years ago, and an edition that is free too.
- **Use simple American English.** Write short sentences that a person who plays no instrument can understand.

## Start on your computer

You need Git and Node.js 22.15 or later. There is nothing to install and no build step.

```sh
git clone https://github.com/dan-petty/takenote.git
cd takenote
node tools/serve.mjs
```

Then open `http://localhost:8000`.

You can also open the folder in its dev container, for example with Docker and VS Code. It has Node.js, Python with uv, and Podman for `tools/cam.mjs`, which takes pictures of the page. The dev container has full rights on your Docker host, because Podman starts containers in it. So open only a copy that you trust.

## Add an instrument

1. Choose the file of its group in `data/instruments/`, for example `bowed.json`.
2. Copy an entry of `items` that is similar, and give it a new `id`. Use small letters and hyphens. [docs/DATA.md](docs/DATA.md) explains each field.
3. Add your sources at the end of `refs` in the same file. A number in `ref` or `refs` is the position of a source in that list, and the first one is 0. Do not put a source between the old ones, because that moves all the numbers after it.
4. Connect it in `links`: what it grew out of, and its relatives.
5. Run `node tools/check.mjs data/instruments/bowed.json`. It names each fault.
6. If you can, add a small model in `src/instruments/small/`, in the file of the same group. The rules are in [docs/MODELS.md](docs/MODELS.md).

Then open `http://localhost:8000/#field-ages-your-id`.

## Add a model that comes apart

1. Write the model in `src/instruments/your-id.js`. Copy a model that is similar, for example `violin.js`. Use the real dimensions in meters.
2. Add its name to `src/instruments/index.js`, and its `id` to its period in `ERAS` of the same file. Without a period it counts as an instrument of 1800 to 1899.
3. Write `data/parts/your-id.json`: for each part, why it is there, a fact, and the sources.
4. Look at it with `node tools/look.mjs your-id`. It must end with "No faults."

Then open `http://localhost:8000/#workshop-copper-your-id`.

The name of a part becomes a part of its address, after the `id` of the model. Do not choose a name that together makes the `id` of another model: "Jack rail" of the harpsichord would open the model `harpsichord-jack`. A test finds this.

## Add a sound

[docs/SOUND.md](docs/SOUND.md) tells how to cut a recording into notes, and how to write a calculated sound. Give the source and its license. A recording without a license stops `node tools/sources.mjs`.

## Add a score

Put the notes as [ABC notation](https://abcnotation.com) into `data/scores/your-id.abc`. The line `T:` is the title and the line `C:` is the composer. Give each voice the name of its instrument, for example `V:1 name="Violin I"`. Add a record to `data/scores/index.json`, in the order of the years: the page shows only the pieces in this list. Add its `id` to its period in `PIECES` of `src/core/ages.js`, and to its place in `KNOWN` of `src/core/pieces.js`: there the best-known piece of each kind stands first. Put the source of the notes into `tools/scores/recipes.json`.

- `lead` in the record is the voice with the tune: see "The voice with the tune" in [docs/DATA.md](docs/DATA.md).
- `places` in the record are the segments of the piece, which a visitor can choose: two to five, each with the bar where it begins, a short name and one sentence on what to listen to. The section "Segments of a piece" in [docs/DATA.md](docs/DATA.md) says what a good one is.
- The section "The record of a piece" there has all fields: the `kind` of music, what you changed (`left`), and words of respect for a tune of a tradition. Which of these tunes may play stands in [docs/SOUND.md](docs/SOUND.md#instruments-of-the-whole-world).
- When you type notes from a print, read the print a second time without your text beside it, and only then compare. Write into the recipe what you found.
- A whole section is longer than 40 seconds. It then needs `lasts`, the length in seconds, and its segments show as a row of places. When there is also a short piece from the same music, `of` is its id: the page has a button from each one to the other.
- When nobody knows the year, `year` is the last one that is possible, and `"about": "before"` makes "before 1706" of it. `"about": true` makes "about 1720". The same field works for an ensemble in `data/ensembles.json` and for its piece.
- `link` in the record has the words for links, each a title and one or two sentences: `search` for a search engine, at most 60 and 160 letters, and `chat` for a link that somebody sends. Promise only what a visitor can do on the page today. Without `link` the text page says who wrote the piece and how many voices it has.
- A piece that is ready, but for which the page still lacks something, has its record in `data/scores/waiting.json`. `waits` says what is missing and what to do then. The tests read its notes, and no list, page or search shows it.
- `loud=-3` in a line `V:` makes a voice 3 dB softer than its signs say, so that one hears the tune. `loud="-3 63:0 71:-3"` changes that from bars 63 and 71 on.
- `"^pizz."` over a note of violins, cellos or double basses plucks the strings until `"^arco"`. The violas have no recording for it, so they bow.
- A dot makes a note half as long. Dots under one slur, as in `(.d .e .f)`, make separate notes of three quarters of their length. Three or more small notes that lead to a note step by step, as in `{^ga^a}b`, come before its beat. One or two small notes, and a broken chord, begin on the beat.
- A tempo that grows is a row of small steps, such as `[Q:1/4=139]` at the start of a bar, and one voice is enough. Notes, sound, beats and places all take their time from it. When the last bars are faster than those before them, the players do not slow down at the end. Say in `left` which numbers are in the score and which are our choice.
- When the file of the notes is not as in print, write the bar into `changes` of the recipe, with the reason. Do not change the text by hand: `tools/scores/from_musicxml.py` makes it again.

## Add a tour

Add it to `data/tours.json`. Each stop has a door, such as `workshop:violin`, and a text of 40 to 250 letters. Use only facts that the drawing or its text page shows with a source.

## Before you open a pull request

Some files are made from others. Write them again after a change of the data or of an `import`:

```sh
for t in search sources preload; do node "tools/$t.mjs"; done
```

Run the tests:

```sh
node --test "src/**/*.test.mjs" "tools/**/*.test.mjs"
```

Look at your change in at least two styles, one light and one dark, and also in a narrow window. If you can, add a picture of it to the pull request. The button "Save PNG" makes one.

In the pull request, tell what you changed, what you checked, and what you did not check. One change for each pull request is best.

## License

You agree that your code and your texts get the [MIT license](LICENSE). A recording keeps the license of its source.
