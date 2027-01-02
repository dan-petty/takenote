<img src="assets/icon.svg" width="72" height="72" alt="">

# TakeNote

TakeNote shows musical instruments as 3D drawings that you can take apart and play in a browser. It goes from the panpipes to the synthesizer, and to the sound studio of today. Its instruments have their homes in 19 regions of the world, from the kora to the kantele. Seven drawing styles come from the time of the instruments that they show, from a woodcut of the Renaissance to a studio photo.

**[Open TakeNote](https://takenote.danielpetty.com/)** in your browser. There is nothing to install.

[![Duke Ellington's orchestra at a dance in Fargo in 1940, drawn like a poster of that time](assets/share/ensemble-fargo-1940.jpg)](https://takenote.danielpetty.com/)

## What you can explore

| Scene | What it shows |
| --- | --- |
| Stage | Who played together in a year, from a duke's court in 1568 to an orchestra of today. Each player has the instrument of that time, and for twelve of them you can hear and read a piece. The MetroGnome leads it and counts it in. You choose who plays, and what they play |
| Score | 41 pieces as a score that you can play, from a canon and a symphony to a tango, an Irish reel and a hip-hop beat. They stand under their kind of music, and "Surprise me" takes one by chance. The MetroGnome counts them in. Choose some of the players, or only one place that you like. You can change the text of the score, or write your own |
| Range | One keyboard from the lowest to the highest note of music, and above it the notes that each instrument can play |
| World | A map like a board game, with each instrument at its home. Choose a region to come closer, move a slider through the years, or follow a family of instruments from land to land. Each region has a short story with its sources |
| Instruments | A walk through seven periods with more than 400 instruments from all parts of the world. Each period is drawn in the technique of its own time. Click an instrument to see its story, its player, what it grew out of and what came after it |
| Workshop | Instruments and mechanisms that you can take apart, with a list of their parts. Play a note, and the drawing shows what moves and what swings |
| Practice | The MetroGnome beats the time like a conductor. You choose the tempo, the meter and what clicks between the beats. He can get faster step by step, or be silent for some bars while you keep the time. In another game you stand in front of twelve ensembles, from Mantua in 1607 to Amsterdam in 2026, and the players follow your hand. A third one teaches you to read notes, from the first landmark to a line of a real piece in time. And you can play along with an instrument, or hum, sing or whistle: a beginner band plays with you, from the first three notes on, and large notes show the place. Short warm-ups in the key of your instrument come first, if you want them. Under each note stands how your hands make it: the holes, the valves, the strings or the keys. If you want, the page listens: a dot under each note shows if you are high or low, soft or loud, and right notes get a check mark |
| Sound | Why things make tones, and why a flute does not sound like a clarinet. Large strings, tubes, bars and skins swing in slow motion, and you change them |
| Learn | A jointed wooden figure shows how one sits or stands with an instrument, and what to practice from the first weeks to a player of many years. It moves through exercises for the body, and the page tells when to rest and when to see a doctor |
| Join in | 33 ways to make music, at any age and any level. You complete a sentence about yourself, and the page shows what fits, with a first step. It also tells what comes near and what is in the way |
| Questions | 42 questions on which people do not agree, for example how a child should begin, or if music can heal. Three to five views stand side by side, each with its critics and its sources. The page does not say who is right |

| | | |
| --- | --- | --- |
| ![An orchestra and a choir on their steps](assets/share/ensemble-vienna-1824.jpg) | ![A violin in its parts, like a woodcut](assets/share/model-violin.jpg) | ![A synthesizer in its parts](assets/share/model-minimoog.jpg) |
| Vienna, 1824 | A violin in its parts | A synthesizer in its parts |

![Seven steps with small instruments. Each step is one period, in the drawing technique of that time](assets/periods.jpg)

The guided tours go from drawing to drawing with a short text for each. The search also knows the German, French and Italian names of the instruments, and the names in the language of their players. Each instrument, model, ensemble, piece, region, tour, guide to play, question and way to join in also has a plain text page, which works without JavaScript: see [all pages](https://takenote.danielpetty.com/contents/).

## Recorded or calculated

Each sound says what it is.

- **A recording** is a real instrument, note by note. The page names its source and its license.
- **A calculated sound** comes from a model that runs in your browser. The page says what the model is and which measures it uses. It is not a recording, and we do not call it one.

For many instruments we found no recording that we may publish. For these the page calculates the sound from the measures of the instrument. Some instruments of the world stay silent, because no source tells enough or because an invented sound would not be respectful. Their page says why, and where you can hear the players. [docs/SOUND.md](docs/SOUND.md) explains the rules.

## Run it on your computer

You need Node.js 22.15 or later. There are no packages to install and there is no build step.

```sh
node tools/serve.mjs
```

Open <http://localhost:8000>. Each other static server works too, for example one of these:

```sh
npx http-server -a 127.0.0.1 -p 8000
python3 -m http.server --bind 127.0.0.1 8000
```

A server is necessary. If you open `index.html` as a file, the browser does not load the modules.

The text pages are not in the repository. `node tools/site.mjs` makes the complete site in `dist/`. There the modules and the data are in a folder of their own for each release, `release/<hash>/`, so a browser never mixes the files of two releases.

## Move around and play

| Do this | To |
| --- | --- |
| Drag | Move the drawing |
| Drag with the right button | Turn the drawing |
| Mouse wheel, or pinch | Come closer or go away |
| Click a thing or its label | Open it. On an open part, a second click closes it again |
| `A` to `L`, `W` to `P` | Play the white and the black keys, when the keyboard is on the screen |
| `Z` and `X` | Play one octave lower or higher |
| "MIDI" beside the keys | Play with a MIDI keyboard, if your browser permits it |

The button "Help", or the key `?`, shows all keys on the page.

## What the page knows about you

- The page has no account, no cookies, no advertisements and no statistics.
- Your browser keeps the loudness that you choose, and whether letters start commands and play notes. Until you close the tab, it also keeps whether the text is folded. The page Practice keeps your settings of the metronome, what you have learned in the note-reading game, which levels of the conducting game you have done, which instrument and piece you play along with, if the page listens to you there, and how late your device plays a sound. The page also keeps whether you want to see the MetroGnome beside a piece, and whether you want "No flashing". These values stay in your browser.
- What you say about yourself on the page "Join in" stays there until you close the page. It is in no address, in no storage and in no report.
- When you write your own score, the address holds its text after the `#`. The browser does not send that part to a server. Each person who has the link can read it.
- The page asks for your MIDI keyboard only after you press "MIDI".
- The page uses your microphone in one place only: in "Play along", when you choose "Listen to me". Your browser asks you first. The page then finds your notes in the sound by itself, in your browser. Nothing is saved or sent, and the page forgets the sound within seconds. A red sign stands on the page while the microphone is open. It closes when you leave that room, when the page is hidden, and when nobody plays for three minutes.
- The page loads three.js, abcjs and the letters of the drawings from jsDelivr, and its fonts from Google Fonts. The site itself is on GitHub Pages. As with each page on the web, these servers see your address.

## How it is built

The page is plain JavaScript modules, with three.js for the drawing.

| Folder | Contents |
| --- | --- |
| `src/core/` | The renderer, the model kit, the labels, and the logic without 3D, with its tests |
| `src/styles/` | One file for each drawing style. See [docs/STYLES.md](docs/STYLES.md) |
| `src/scenes/` | One file for each scene. See [docs/SCENES.md](docs/SCENES.md) |
| `src/instruments/` | The models. Code makes each one from real dimensions. See [docs/MODELS.md](docs/MODELS.md) |
| `src/sound/` | The player of the recordings, and the calculated sounds. See [docs/SOUND.md](docs/SOUND.md) |
| `data/play/` | How one plays: the guides, the exercises and the studies. See [docs/PLAY.md](docs/PLAY.md) |
| `data/band/` | The pieces for "Play along", and the easy notes of each player. See [docs/DATA.md](docs/DATA.md#pieces-to-play-along) |
| `data/fingers.json` | The finger guide of "Play along". See [docs/DATA.md](docs/DATA.md#fingers-for-who-plays-along) |
| `data/` | The facts with their sources, the questions, the scores and the tours. See [docs/DATA.md](docs/DATA.md) |
| `assets/` | The recordings, the pictures for links, and the icon |
| `tools/` | The local server, the checks, the scripts that write the search list, the text pages and the site, and the tools for pictures, sounds and scores |

The renderer draws the scene once into a set of buffers: surface, depth, object number and light. A style is a small shader that turns these buffers into a drawing. Thus each scene works in each style.

## Test it

```sh
node --test "src/**/*.test.mjs" "tools/**/*.test.mjs"
```

The tests need no browser and no packages. The first run loads abcjs and three.js from jsDelivr, and after that they need no internet. `node tools/check.mjs` tests only the data files.

These files are made from others. A test fails when one of them is old:

| Command | Writes | Run it after a change of |
| --- | --- | --- |
| `node tools/search.mjs` | `data/search.json`, the names that the search finds | An instrument, model, ensemble, piece, tour, guide, exercise, question or way to join in |
| `node tools/ideas.mjs` | `data/ideas/index.json`, the list of all questions. It also names each fault in `data/ideas/` | A question or a way to join in |
| `node tools/phrases.mjs` | `data/phrases.json`, the passages for the note-reading game | A piece |
| `node tools/sources.mjs` | `SOURCES.md` | A source |
| `node tools/preload.mjs` | The list in `index.html` of the files that the browser gets at once | An `import`, a style or a small model |

## Help with it

[CONTRIBUTING.md](CONTRIBUTING.md) tells how to report a sound problem or a wrong fact, and how to add an instrument, a sound, a score or a tour.

## Publish it

`.github/workflows/pages.yml` runs the tests, makes the site and publishes it on GitHub Pages after each change of `main`. A pull request runs the same steps and publishes nothing.

Do this once before the first push: open Settings, Pages in the repository and choose "GitHub Actions" as the source. Without it the last step fails.

If the site gets another address, change the `canonical` link, `og:url` and `og:image` in `index.html`. The text pages and the site map take their address from there.

## What the drawings and the data can and cannot tell you

- A model shows one typical instrument. Instruments of the same kind differ, and an old one was often changed later.
- The first year of an instrument is often an estimate. The page then says "about".
- A range is the usual one. Good players go further.
- The map counts the instruments of this page and not the music of a region. The page began with the orchestra and the studio, so Europe and North America still have the most.
- We wrote about the instruments of many peoples from books, archives and pages on the web. No member of the communities has read these texts yet. If something is wrong, please tell us.
- The page "Learn" gives general information. It is no medical advice, and it does not take the place of a teacher, a doctor or a physiotherapist.
- We seldom know exactly where each player sat. If a source tells it, the page of the ensemble says so.
- The page "Questions" shows the views that we found, and not all that exist. The pages "Questions" and "Join in" give general information. They do not replace a doctor or a therapist.
- TakeNote is an independent project. The makers of the instruments have no part in it and do not endorse it. Their names and trademarks belong to them.

## License

The code, the texts and the drawings have the [MIT license](LICENSE). The recordings do not: each one keeps the license of its source. [SOURCES.md](SOURCES.md) lists each recording and each score with its license. The facts are written in our own words, with a few short quotes in quotation marks, and each one names its source.
