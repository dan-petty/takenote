# Data

Each file in `data/instruments/` holds one group of instruments. The regional instruments of the world stand apart in `world-<group>.json` with `"world": true`, so that the first page does not load them: see `library()` in `src/core/library.js`. `node tools/check.mjs` tests all files, and `node tools/check.mjs data/instruments/bowed.json` tests one.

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
| `name` | The English name, or the one of its players if that is how people know it. Keep the marks: Pūtōrino, not Putorino. `MARKS` in `src/graph/letters.js` has those that the drawing knows, and a test names a missing one |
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
| `home` | Where the instrument in this form comes from: where it was invented, where it is first known, or where most of its players live. `region`: an id of `src/core/world.js`. `place`: short words for a visitor. If scholars disagree, say so there: "perhaps Central Asia". `people`: the people who play it, or who made the first ones, or `null`. `at`: longitude and latitude of a point on land, with two decimals |
| `own` | The names in the language and the writing of the players: `[{ "text": "عود", "lang": "ar", "say": "ood" }]`. `say` helps an English reader. Leave it out if there is none |
| `tones` | `null`, or the notes of an instrument that has only some notes or other steps than a piano: `{ "what", "notes": [[62, 0], [64, -14]], "ref" }`. Each note is a key and its cents, from -50 to 50. The first sentence of `what` says to a visitor what the scale is. The keyboard, the strip and the sound of the page then have only these notes |
| `respect` | `null`, or `{ "text": "...", "ref": 3 }`: some sentences that the page shows to a visitor about an instrument that is sacred, or that has a painful history. Such a text always has a source |
| `silent` | `null`, or `{ "text": "...", "ref": 3 }`: the reason why the page has no sound of it, and the page where one can hear or see its players. `ref` can be `null`. Without it an instrument that has no entry in `data/sounds.json` or `data/sounds-world.json` says that the sound is not there yet |
| `ref`, `refs` | Positions in the list `refs` of this file. The first one is 0 |

## The record of a piece

`data/scores/index.json` has one record for each piece, in the order of the years. [CONTRIBUTING.md](../CONTRIBUTING.md#add-a-score) says what else a new piece needs.

| Field | What to write |
|---|---|
| `id`, `name`, `composer`, `year` | `id` is the name of the file with the notes. `name` is the name in the list, and the page writes the composer behind it. When the page has two parts of one work, the name says which part it is. A piece without a known composer has "Traditional" and the land, and the year of the print that we read |
| `kind` | One of `KINDS` in `src/core/ages.js`: the heading in the list of the Score. `KNOWN` in `src/core/pieces.js` has the order below a heading |
| `bars` | Which bars of the music are here |
| `ids` | All instruments of the score. When one of them stands in a file of the world, the Score loads these files for this piece, and not before |
| `listen` | One to three short sentences for somebody who hears the piece for the first time |
| `left` | What is not as in the print: what was left out, what was written for this page, and which choices are ours, such as the tempo |
| `respect` | `{ "text": "...", "source": ["title", "https://..."] }`, only for a piece of a tradition: one or two sentences on where the tune comes from, or on what five lines cannot show. It is no warning |
| `source`, `url`, `license` | Where the notes come from. A license that asks for the name of an editor has the name in `source` |
| `also` | Pages to read on: `["title", "https://..."]` |
| `about` | Only when the year is not sure. `true` makes "about 1720" of it. `"before"` makes "before 1706", and then `year` is the last one that is possible |
| `lasts`, `of` | For a piece that is longer than 40 seconds: how many seconds it lasts. When the page also has a short piece from the same music, `of` is its `id` |
| `link` | `{ "search": ["title", "text"], "chat": ["title", "text"] }`: the words for a search engine and for a link that somebody sends. Without it the text page says who wrote the piece |
| `waits` | Only in `data/scores/waiting.json`: what the page still lacks for this piece, and what to do then |
| `own` | `true` for a piece that was written for this page |

## Segments of a piece

`places` of a piece in `data/scores/index.json` are its segments. A visitor can choose one or more of them to hear. The first segment begins with the piece, each one ends where the next one begins, and the last one ends with the piece. Thus no note is left out, and no note is in two segments. A piece of one line, such as the melody of the Bolero, needs no `places`.

| Field | What to write |
|---|---|
| `bar` | The number of the bar where the segment begins. This number must be in the score only one time, so it cannot be in a part that a repeat plays again |
| `up` | Only for a segment with an upbeat: how many quarter notes before the bar line it begins. `0.5` is an eighth note. It is the same number for the players who rest there |
| `name` | At most 20 letters, and not twice in a piece. Say what one hears or who plays: "Trumpet up high", "Violas and a bassoon". A person who did not read the sentence must understand it. Do not use "part", because that is also what one player has |
| `listen` | One or two short sentences on what to listen to, which are true for these bars |

- Begin a segment where the music begins something new: a new line, other players, or a change from soft to loud. Look at the phrases of the notes and not only at the numbers of the bars.
- A segment of less than 2 seconds is too short, because the count before it takes as long.
- One hears a note that is held over the beginning from its middle on, as it is in the piece there. A short note before the beginning does not sound. When most players hold a note there, look for a better bar.

`segmentsOf()` in `src/core/rehearsal.js` makes the seconds from these fields, and `src/core/rehearsal.test.mjs` tests all of them.

## Regions of the world

`data/regions.json` has a story of two or three sentences for each region of the page World, each with its source. One of them is about music of today. The names and the places of the signs are in `src/core/world.js`. `UNREAD` there is the line which says that no member of the communities has read the texts yet. Take it away when it is no longer true.

`data/land.json` has the shapes of the land in the Equal Earth projection. `tools/land.mjs` makes it from two files of Natural Earth, and its first lines say which.

## New instruments from a research file

`node tools/world.mjs FOLDER` sorts files of the form `{ "items": [...], "refs": [...] }` into the files `world-<group>.json` of their groups. It gives the sources new numbers, joins equal ones, and names each link to an instrument that does not exist. An entry without a region gets the one of the nearest known place. `FOLDER/sort/words.json` holds what an editor adds or corrects, also in instruments that were there before. `not` in its links turns an ancestor that nobody can prove into a relative. When a file changes, run it again.

## Rules for facts

- Open each source and read it. Do not take a fact from memory, from a search result or from an AI answer.
- Prefer a museum, a maker, a university, an orchestra or a scientific paper. Wikipedia is good enough if there is nothing better.
- If no source gives a number, leave the number out. Do not guess.
- If sources differ, say so in the text, or use `about`.
- Write in your own words, in short sentences and simple American English. Do not copy a sentence from a source.
- A superlative such as "first", "only" or "largest" needs a source that says it.

## Questions about music

The five files `learning`, `appreciating`, `culture`, `science` and `education` in `data/ideas/` hold the questions of the page "Questions". `node tools/ideas.mjs` tests them and writes `data/ideas/index.json`, the list of all questions. The list also has the ways that lead to a guide of "Learn": those that ask a question about learning or education, with the instruments of their `doors`.

| Field of a question | Rule |
| --- | --- |
| `id` | Small letters and hyphens. It never changes, because addresses use it |
| `question`, `short`, `why` | The question, two or three words for a small place, and why people care about it |
| `views` | Three to five. The page puts them in the order of their years |
| `found` | What has been tested, in one text for each finding. `strength` is `strong`, `mixed`, `weak` or `none` |
| `try` | Experiments. The page shows only those that `tries.json` has |
| `more` | One to three books, films or pages to go on with |
| `links` | The `id`s of instruments, ensembles (`stage`) and pieces (`scores`). An instrument that says the most about the question stands first |
| `care` | `true` if the views give advice about health. The page then says that it gives no medical advice. Where a reader may need help, it is `{ text, ref }`: one sentence, and the source with the help |

| Field of a view | Rule |
| --- | --- |
| `who`, `place`, `from` | The person or the school, the place, and the year of the text or of the event. No year known: leave out `from` |
| `says`, `does`, `critics` | What the view says, a picture of it in daily life, and what others say against it. The critics of each view get the same care |
| `group` | The figures in the drawing, one line for each: `violin 0 .35 -17 child`. The words are in `src/core/groups.js` |

- Do not say who is right, also not between the lines. Give each view its best form.
- A quote stands in quotation marks, and it is in the source with the same words.
- A statement about health says how it was tested, how many people took part, and what is not certain.
- No dash as a sign between two thoughts. Write two sentences.

## Ways to join in

`data/ideas/take-part.json` holds the ways, seven parts of a life (`ages`), twelve moments at which people stop (`stay`), and eight sentences that keep people away (`myths`). `src/core/join.js` chooses the ways for one person.

| Field of a way | Rule |
| --- | --- |
| `what`, `first`, `easy`, `tries` | What it is, the first step for this week, one line why it is easy, and what one can try on this page |
| `for` | `ages`, `levels`, `alone`, `cost` (`free`, `low`, `some`), `noise` (`silent`, `quiet`, `loud`) and `hours` a week, from the least to the most |
| `at` | `home`, `room` (with others) or `out` |
| `together` | `true` for a way that works alone and with others |
| `ease` | 1: come as you are. 2: some practice helps. 3: you need to know how to play |
| `only` | The needs that it was made for. Nobody else gets it, except the people around a small child |
| `suits`, `not` | Needs that it suits without special advice, and needs for which it is wrong |
| `soft` | How to do a loud way at home without trouble with the neighbors |
| `adapt` | Advice for some people. `for` holds the needs that it answers |
| `examples`, `doors`, `asks` | Places and groups with their address, pages of TakeNote, and the `id`s of questions |
| `care` | `true` if it has to do with an illness. The page then says that it does not replace a doctor or a therapist |

A moment of `stay` says when it comes (`when`), and what helps. `door` is a page of TakeNote that tells more, for example `play:rest`.

A need is one of the choices in `MENUS` of `src/core/join.js`, for example `eyes`, `hand` or `money`, and also `walls` (the neighbors hear everything) and `back` (somebody who used to play). A test asks for the answer to each sentence that one can say: at least three ways must fit.

## The voice with the tune

`lead` of a piece in `data/scores/index.json` is the voice that has the tune for the longest time: the id of its instrument, and `violin-2` for the second voice with the same id. The room "Play along" offers this part first to a visitor whose instrument does not play in the piece. A test asks for it in each piece.

`level` is for a piece that is also good for practice: 1 for the first weeks, 2 for the first year, 3 for the years 2 to 5, and 4 for long-term players. A piece with a level always stands in the list of this room. `need` says what one must be able to play, as in a piece for practice below. The drafts do not fill the levels 3 and 4 yet, so the Mountain King and the Irish dances stand there.

## Pieces to play along

`data/band/pieces.json` has the pieces of the room "Play along" in the order from easy to hard, with their sources. A piece with `lead` has one file in ABC notation, `<id>.abc`: a small score with any players, as in `data/scores/`. Its first lines say from which print the notes are, what was left out, what is ours, and the license. Each of the five others has two files with the same 13 players and the same bars:

- `<id>.abc`: the band. Each player has a part of his own.
- `<id>-tune.abc`: each player has the whole tune, in his own octave.

| Field | What to write |
| --- | --- |
| `name`, `by`, `year` | The piece. `from` names the larger work. Without a composer, `by` says what it is: "French song" |
| `need` | What one must be able to play: "Five notes" |
| `level` | 1 to 4, as `level` of [a piece of the Stage](#the-voice-with-the-tune) |
| `draft` | `true` until a person has played the piece. Then it stands in no list and no search, and only its address opens it. Take the field away to show it to everybody: see [The pieces and their levels](SCENES.md#the-pieces-and-their-levels) |
| `lead` | The voice with the tune. The words of the piece speak to who plays it |
| `places` | The places of a small score that one can practice alone: the first `bar`, the `name`, and `listen`, what one hears there. `you` has another name for who plays one of the voices: `{ "flute": "You lead" }` |
| `answers` | The bars in which the one with the tune can answer with his own notes: `[[15, 16]]`. The page does not judge them |
| `tempo` | Beats a minute: `usual` is the `Q:` of the files, and `calm` the slow one |
| `tip`, `listen`, `learn` | One thing to do, one thing to hear in the band, and what one learns |
| `part` | The same for a visitor who plays his own part and not the tune: a `tip` in place of the other one, and more that he learns |
| `easier` | For one instrument: an easier way through a hard place of the tune |
| `history`, `choice`, `care` | Where the tune comes from, which form of it we use, and what a visitor should know about its later use |
| `free` | Why it is in the public domain, and what we took from the source |

Take a tune from a print whose composer died more than 70 years ago, and write the arrangement yourself. `node tools/check.mjs` counts the beats of each bar. It also looks for a breath: no wind player of the band has more than 9.5 seconds at the slow tempo without a comma (`!breath!`) or a rest. And each instrument needs a sound near each of its notes. In a small score it looks at the tune: each bar is full in all voices, no 9.5 seconds go without air, and each voice and each place exists. A tune from an old print is there as it stands in the print.

A new piece with two files also needs its [fingers](#fingers-for-who-plays-along).

`data/band/easy.json` has the easy notes of each player who reads tones: `"clarinet": ["G3", "A5"]` is the lowest and the highest one, as he reads them. A part of a piece of the Stage moves to where it lies between them: see [Practice this part](SCENES.md#practice-this-part). The pairs come from the finger guide of January 2027. For the singers they are the whole range without three half steps at each end, but a soprano and a tenor have the notes that a choir asks of them, from C to A and from C to G. An instrument without all half steps has the names of its notes as a third word. A teacher who knows better corrects a pair here, and no other file changes.

## Tips for who plays along

`data/tips.json` has one tip for each family of instruments and each problem that the ear of the page hears often enough: `tips.<family>.<problem>` with a `text` and its `refs`. The families are those of `src/sound/problems.js`. `up` and `down` are for a tone that is an octave too high or too low, `lip` for another note that brass can make with the same valves, and `high` and `low` for the tuning. See [The ear](SOUND.md#the-ear).

Write a question or one thing to try, in the words of a friendly teacher, and take it from a teacher or a maker. Without a source there is no tip here: then the page has plain words of its own, in `src/core/advice.js`. After a round the page shows one tip at most.

## Fingers for who plays along

`data/fingers.json` says what the hands of each player of "Play along" do for each note: `players.<id>` has one line for each of them. `{ "as": "flute" }` has the same fingers as the flute, and only what is different stands beside it. All notes are the written ones, those that the player reads.

| Field | What to write |
| --- | --- |
| `kind` | `tube` (holes and keys), `valves`, `slide`, `strings`, `harmonica`, `piano`, `bars` or `drum`. `null` is for who has no fingers to show, such as a singer |
| `notes` | One fingering for each note. Its form is in the table below |
| `other` | More ways for a note, each with the words when it is good: `"E4": [["3", "quick change"]]`. The visitor sees them when he touches the card |
| `why` | Why the instrument does not have a note: `"F#5": "not on this harmonica"` |
| `lines` | For `piano`, `bars` and `drum`: one line for each piece and part, such as `"joy tune"` and `"joy own"` |
| `usual` | For a fingering that is not certain: the `family` whose usual way it is, and the `words` for who has another instrument. With `notes` it counts only for these notes, and with `except` not in these parts, such as `"joy tune"` |
| `positions`, `in` | `in` says for which parts the hand does something else, and `positions` has each of these places: its `notes` and `other` go before those of the player, and its `words` stand below the cards. So an oboe has the forked F in the pieces where F is beside D or E flat |
| `words` | One kind sentence for who has no fingers to show |
| `sources` | The names of its sources in `sources` of the same file |

| Kind | One fingering | More fields |
| --- | --- | --- |
| `tube` | `"T 1 2 3/"`: what is pressed. `3/` is a hole that is half open, and `"open"` is no finger | `tube`: its drawing in `TUBES` of `src/core/grips.js`, which has the names of all holes and keys |
| `valves` | `"1 3"` or `"open"` | `valves`: how many |
| `slide` | `"4"`, or `"T 1"` with the valve of the left thumb | `places`: how many |
| `strings` | `[1, 4, 2, "high"]`: the string (0 is the lowest one), the half steps above the open string, the finger, and a word if it needs one | `strings`, `open`: the names and the notes of the open strings. `frets`, `tapes` (where teachers stick them), `short` (the string of a banjo that begins at a fret) |
| `harmonica` | `"4 blow"` or `"4 draw"` | `holes`: how many |

A line for keys, bars and drums has one sign for each note, and a space between two bars: `"3345 >5432 ."`. 1 is the thumb and 5 the little finger. On bars and drums it is `R` or `L`. `>` means that the hand moves to a new place, and a point is a bar without a note. On the keys, move the hand at a breath or after a long note. On bars the right beater takes the higher note where it can, so that the arms do not cross.

Write a fingering only with a source, and look for a second one. Where good teachers differ, take the way of most books for beginners, and write the other way in `other`. No way is called wrong.

Makers build some instruments in different ways: an ocarina, or a recorder with German holes. Then show the usual way of the family and say so in `usual`. The page writes "The usual way for an ocarina with eleven or twelve holes. Yours can differ: see the sheet that came with it."

A player without a line of his own gets the usual way of his family. `families` has them. Its keys are a group of the library, such as `bowed`, or the beginning of a number in the classification of instruments, such as `421.221`. Without a family too, the page says that it has no pictures yet.

`node tools/check.mjs` says in plain words what is missing:

- **A new piece:** for who has notes, it names each written note that has no fingering yet. Keys, bars and drums need two new lines, or one if they have no part of their own. It also names each bar where the line has another number of signs, and where the left beater is far above the right one.
- **A new player:** it says that the page shows the usual way of his family. Write a line for him, and take away what is not certain.
- It also finds a string and a fret that give another note, and valves that do not fit in one tube.

## Experiments

`data/ideas/tries.json` holds the tunes of the experiments that the page can play. `ask` and `n` name the question and the place in its list `try`, where the words stand.

| Field | Meaning |
| --- | --- |
| `tunes` | One button for each. `name` stands beside it from the beginning, and `was` comes at the end. `as: 0` plays the first tune again |
| `play` | Lines that sound together: `on` is the instrument, `notes` are MIDI numbers, `each` is the length in seconds. A list inside `notes` is a chord, and `null` is a rest. `62.2` lies between two keys. `last`, `at`, `times`, `force` and `bend` can be left out |
| `loud` | A gain for a tune that is louder than the others beside it. The page brings recordings to the same loudness, but it only estimates that of a calculated instrument |
| `mix` | `true` puts the tunes in a new order each time |
| `pick`, `marks` | The words of the choice: one tune of all, or one word for each tune. Without them the lesson comes when all has been heard |
| `right` | The tune or the word that is right, if there is one |
