# Scenes

A scene is one file in `src/scenes/`. It builds a 3D drawing and its text. The engine draws it in the chosen style, the page adds labels, search, tours, sharing and the keyboard. `workshop.js` is the example.

```js
export default {
  async build({ eng, calls, kit, data, side, rebuild, refresh, arg, setArg, open, sound, keys, still, style }) {
    return { root, title, caption, view, ... };
  },
};
```

## What the scene gets

| Name | Meaning |
| --- | --- |
| `kit` | The model kit, `src/core/kit.js`. `kit.T` is three.js. Units are meters or any unit that suits the drawing |
| `data(name)` | The promise of `data/<name>.json`. `library(data)` from `src/core/library.js` gives all instruments as a Map |
| `side` | The element for the text panel at the right. Fill it with `el()`, `tag()`, `button()`, `cite()` from `src/core/notes.js`. Where a text says where a sound comes from, `tellUs('sound')` adds the links for a report. Boxes with text need the id `part-panel` for their look; lists that open one row at a time come from `src/core/rows.js` |
| `arg`, `setArg(a)` | What the scene shows, from the address `#scene-style-arg`. `setArg` changes the address without a new page. Use only small letters, digits, hyphens and points in it. A visitor can type anything there: look `arg` up in a list or a Map, and show something else if it is not there |
| `open({ scene, arg })` | Goes to another page. The way back stays |
| `rebuild(content)` | Shows a new drawing in place of this one. `refresh()`: the labels of this one changed |
| `fold(on)` | On a phone the text at the bottom makes room for the drawing, or it comes back |
| `sound` | `sound.play(id, note, { at, dur, force })` returns a voice with `stop()`. `sound.about(id)`, `sound.ready(id)` loads the recordings. Nothing sounds before a click or a key |
| `still` | True for a picture and for a visitor who wants no motion: draw the final state, start no animation |
| `eng` | The engine. `eng.touch()` draws again. `eng.highlight(node or list or null)` lights parts up. `eng.w`, `eng.h`: the size of the stage; below 620 it is a phone |

## What the scene returns

| Name | Meaning |
| --- | --- |
| `root` | The three.js object with everything. Only meshes of the kit and `Links` |
| `title`, `caption` | The heading, and one or two short sentences that say what one can do here |
| `view` | `{ target: [x, y, z], height, aspect }`: what must fit. Add `az` (radians, normally π/4) and `pol`. `kit.framing(boxes, az, pol, [side, over, under])` calculates it |
| `callouts()` | The labels: `[{ n, text, sub, at: () => Vector3, node, enter, act, dir }]`. `n` is a number, `enter` a door `{ scene, arg }`, `act` a function. At most about 15 labels: the solver finds places without crossings. `node` is an object of three.js, and not a list or a plain object |
| `signs()` | Names that lie on the ground: `{ text, at, right, down, w, h, big, enter, align }`. `align` is `start` or `end`; without it the text stands in the middle |
| `explode(t)`, `start`, `slide` | What the slider does, from 0 to 1, and its first value. Leave `explode` out if there is nothing to pull apart. `slide` is its name, if it is not "Take apart" |
| `tick(dt, time)` | In each frame. Change the drawing, then call `eng.touch()`, or `eng.tune()` when only colors are new. Without a change do not call it: a still page must cost nothing. For a small thing that moves in every picture call `eng.stir(...objects)`: only the part of the picture around them is drawn again. Such objects need `cast: false`, because their shadow would stay |
| `rests` | `true` for a drawing in which nothing moves by itself, also no line. A scene in which only the music moves something gives a getter, such as the score: it rests while nothing plays. The page then draws only after `eng.touch()`, `eng.tune()` or a move of the camera. `tick` still runs, and after `eng.stir()` the page draws the small part without the labels |
| `reads` | `true` for a page that one reads: [Ideas and Take part](#pages-that-one-reads). The camera then stands still, and a wheel or a finger over the drawing moves nothing in it |
| `room()` | What covers the stage, for a page that lays itself out: `[right, bottom, top, margin]` in pixels. Leave it out, and the page measures the text beside the drawing |
| `print()` | What a saved picture shows besides the drawing: `{ texts: [element], bottom }`. `bottom` is the height that the picture leaves out below |
| `keys` | `{ id, range: [low, high, middle], pads, shift }`: shows the keyboard for the instrument `id`. Then `note(n, on, force)` is called for each key. `shift`: half steps from a key to its sound, where the keys are written notes |
| `credits` | `[{ what, text, url }]`: the sources of the page |
| `point(d)`, `hint(d)`, `choose(d)`, `click()` | The pointer is on a thing; a word for it; a click on it; Escape. `rowsOf()` makes them for a list |
| `leave()` | The visitor has chosen another page. What moves with the sound stops now: to build the next page can hold the pictures for some tenths of a second, and the sound would go on |
| `end()` | The page closes: stop sounds and timers. The app itself ends all notes of `app.sound` when a new page opens |

An object with `userData.part = { name, note, enter }` or `userData.label = { name, note, act }` answers to the pointer. When many things share one instanced mesh, `userData.stands = [{ mesh, at, n }]` on an object names the copies that belong to it.

## Lines

`new kit.Links(paths, role, options)` draws lines with a width in pixels. `paths` is a list of polylines. `links.set(paths)` changes them. Roles: `ink`, `ghost` (thin and dashed), `assembly`, `guide` (weaker than all others), `signal`, `fibre` (with pulses that run), `sound` (what swings, strong), `swing` (its limits, thin), `letter`. The roles take the ink of the style, which is light in a dark style: a line on a light floor needs its own color. A mesh with `tone` 0 to 1 and `accent` gets its look from the style: use `M` and `ACCENT` of `src/core/materials.js`.

## Rules

- The drawing is the main thing. Text explains it, and does not repeat what one sees.
- It must work in each style, light and dark, and never depend on a color alone.
- Each number has a source or is calculated on the page. The page says which.
- It must work on a phone (390 px wide), with touch, with the keyboard, and with a screen reader: real buttons and labels, `aria-live` for text that changes, no information only in the drawing.
- A sound starts only after the visitor asks for it, and it stops when the page closes.
- What plays or changes by itself takes its time from `src/core/pace.js`. See [the pace](SOUND.md#the-pace).
- Simple American English, short sentences.
- Logic without three.js goes into `src/core/<name>.js` with a test beside it, `<name>.test.mjs`, for `node --test`.
- On a phone the panel at the side shows only `#part-panel`: put buttons and sliders of the scene into one box with it.
- CSS of a scene goes into `src/scenes/<id>.css`. Use the variables of the page: `--paper`, `--ink`, `--soft`, `--signal`, `--font`, `--label`.

## Pages that one reads

Ideas and Take part show small groups of figures, and under each group the text that belongs to it. `reading(app, { ... })` of `src/core/reading.js` makes such a page and returns the content of the scene. Its look is in `src/scenes/ideas.css`.

| Name | Meaning |
| --- | --- |
| `lead` | Elements above the drawing: the heading, what the page is about, and who speaks |
| `groups` | One object for each text, from `await groups(kit, [lines, lines, ...])` of `src/instruments/build/groups.js` |
| `heads` | `[{ name, sub }]`: a button for each group. Without heads the page is a list |
| `texts` | One element for each group. All have the same number of children: line 3 of each text begins at the same height |
| `after` | What stands below all texts |
| `now`, `chosen(i)` | The chosen group from 0, or -1; and what happens when somebody chooses one |

- On a wide screen the drawing is a band, and each group stands exactly over its column. With less room the names keep one row, and the texts stand below each other. The names stay at the top while one reads the texts and leave with them, so that nothing that comes after seems to belong to one of them. On a phone the band shows one group: the one that the visitor reads. A finger or a wheel on the drawing moves the text, and on a phone a stroke to the side brings the next group. When a phone turns or the letters of a style arrive, the visitor stays at the same place of the same text.
- The views of a question stand by their year. All have the same room and the same parts, and the page does not say who is right. `src/core/ideas.js` has the order, the words that each page says about itself, and the line of care.
- `src/core/groups.js` describes the lines of a group: `violin -.95 0 40 child` is a child with a violin, 95 cm to the left, turned by 40 degrees to the right. It has all words for poses, things and marks. The lines stand in `data/ideas/`.
- After a change of a group run `node tools/groups.mjs start` with the id of the page. It says who goes through whom, who is hidden, and which group is too wide for its text.

## Rooms of the page Practice

`src/scenes/practice.js` is a scene with rooms. Each room is one file in `src/scenes/practice/`, and its content is that of a scene: everything above is true for it too. Add a room in two steps:

1. Write `src/scenes/practice/<id>.js` with `export default { build(app) }`.
2. Add `{ id, name, load }` to `ROOMS` in `src/scenes/practice.js`. The buttons that go from room to room come from this list.

- The address is `practice-<id>`, or `practice-<id>-<rest>`. The room gets only the rest in `arg`, and `setArg(rest)` writes the whole address. `practice-metrognome-96-3.4` opens the MetroGnome with 96 beats a minute in 3/4.
- `side` already has the buttons of the rooms. Add the box `part-panel` with the class `practice` for the look of `src/scenes/practice.css`: `.fields` for labels with a list or a switch, `.lamps` for the row of beats.
- `practice-read-violin-treble-lines` opens the note-reading game for a violin, in the treble clef, at the step "The five lines". The clef and the step can be missing.
- Results may stay in `localStorage` of the device, inside `try`. Nothing is sent.

These parts are for each scene, for example for a game or for the studies of a guide:

| File | What it gives |
| --- | --- |
| `src/core/beat.js` | The meters, the beats of a metronome (`beatAt`) and of a score (`follow`), and the place of the baton at each moment (`pose`). Plain arithmetic, tested in Node |
| `src/instruments/build/gnome.js` | The figure: `gnome(kit, { box })` returns `{ node, put, light, moves, lamp }` |
| `src/core/leader.js` | The MetroGnome who leads what `perform()` plays. The score page and the stage use it |
| `src/core/timing.js` | For a visitor who plays in time: the count before a line (`countIn`), the judge of each tap (`judge`), and the delay of a device (`delayOf`). Plain arithmetic, tested in Node |
| `src/core/board.js` | Printed notes that lie on a plane of the drawing, with a light and with signs at the notes |
| `src/sound/metronome.js`, `src/sound/click.js`, `src/sound/clock.js` | The clicks and the clock, see [SOUND.md](SOUND.md) |

```js
const boss = leader({ eng, kit, still }, { size: .8 }); root.add(boss.node);
const up = boss.lead(score, from, speed), show = perform(score.events, sound, { from, speed, lead: up }); boss.follow(show); // boss.tick() in tick(), and boss.follow(null) at the end
```

The note-reading game:

| File | What it does |
| --- | --- |
| `src/core/reader.js` | The steps (`COURSE`), the questions of a round (`round`), what comes back when (`learn`, `choose`, `again`), and the stars. Plain arithmetic, tested in Node |
| `data/phrases.json` | Passages of the pieces that one player can read alone. `node tools/phrases.mjs` finds them |
| `src/scenes/practice/read.js` | The room: the drawing, the panel, and the ways to answer |

- To add a step, add a line to `COURSE`. A rhythm needs only its pieces from `CELLS`. The tests then ask its questions for each instrument and clef.
- A question is a short text in ABC notation. So the game shows the same print as the score page, and the test reads the text back and compares the notes.
- A screen reader says what the print shows: `placeOf()` and `signWord()` for a note, `lengthsOf()` for a rhythm.
- A tap counts at the time of its event, `event.timeStamp`. `heard(stamp)` of `perform()` says what the visitor heard then. The measured delay of the device is taken away after that.

```js
const board = new Board(eng, [topLeft, topRight, bottomLeft]); // three points of the drawing
await board.show(print(score, row, bar, bars)); board.light([sign]); board.mark(sign, 'yes', 'G'); board.point(sign); board.place(); // board.place() in tick(), and board.end() at the end
```

The conducting game:

| File | What it does |
| --- | --- |
| `src/core/hand.js` | Finds the beats in the movement of a finger or a mouse: the lowest point, where the movement turns up. Plain arithmetic, tested in Node |
| `src/core/following.js` | The players who follow the hand: `written(score)` gives the beats, and `Players` says where the music is at each second. Plain arithmetic, tested in Node |
| `src/core/review.js` | Which groups need a sign, how loud the hand is beside the wish of the composer, and the review at the end. Plain arithmetic, tested in Node |
| `src/scenes/practice/levels.js` | The levels, their pieces, and the addresses |
| `src/scenes/practice/conduct.js` | The room. The ensemble is that of `src/scenes/stage.js`, seen from the place of the conductor |
| `src/scenes/practice/pad.js` | The glass over the drawing: it reads the hand and draws its way |
| `src/scenes/practice/desk.js` | The strip above the printed notes: the tempo, the loudness, the beats and the bar |

- `practice-conduct-4-munich-1910` opens level 4 with that piece, `practice-conduct-4` with its first piece, and `practice-conduct-munich-1910` the free mode.
- A place in the music is a number of beats: 3.5 is the middle of the fourth beat, and a number below 0 is in the count before the first note.
- The players do not wait for a beat: they expect it. A small difference changes their tempo a little, and a large one, or the second one in the same direction, changes it by more than half. After a jump of the hand to a new tempo they are together with it again after three to five beats. A beat that comes much too early is in doubt: it counts only when the next one comes as soon, and else it was a slip of the hand that changes nothing. `led()` in [SOUND.md](SOUND.md) plays that.
- The numbers in `hand.js` and `following.js` come from trials with hands that tremble, that hurry and slow down, that are late, that are suddenly small, and that leave out or repeat a beat. Run the tests of both files after you change one.
- While somebody conducts, the rows of the page below the notes are away, because the hand needs a high stage. On a phone on its side the text is away too.
- To add a piece to a level, add its id to `pieces` in `levels.js`. The ensemble must have a score.

## Look at it

```sh
SIZE=1100x720 PX=8e5 node tools/cam.mjs .local/shots one 'scene=range&style=copper' two 'scene=range&style=poster&arg=violin'
SIZE=390x780 PX=3e5 node tools/cam.mjs .local/shots phone 'scene=range&style=copper'
```

`EVAL='...'` runs code in the page first, for example `app.content.note(69, true)`. `JS_ONLY=1` prints the result and takes no picture. `LIVE=1` runs the page with movement. More pictures in one call are faster: the page stays open, and only the first one loads it. This tool needs Podman. Without it, look at the page in your browser.

A graphics card draws a picture in seconds, also when your computer is busy. If you have a Kubernetes cluster with one, put `tools/far.sh` before the command. It starts a browser there, gives its address to the command, and stops it after the last job. If something killed `far.sh`, the browser goes on: `tools/far.sh true` stops it.

```sh
tools/far.sh node tools/cam.mjs .local/shots one 'scene=stage&arg=bayreuth-1876&style=panel' two 'scene=field&style=chromo'
```

The cluster needs a deployment that runs `playwright launch-server` with Chromium on port 3000. `SHOT_BROWSER=<namespace>/<deployment>` names it. The browser needs no copy of your files: the tool answers each request of the page. Some labels can stand in other places than in a picture of the local browser, so make the two pictures of a comparison in the same way.

`node tools/crowd.mjs vienna-1781` measures the Stage without a browser: who goes through whom, and how much of each instrument one can see. Without a name it measures all ensembles. Use it after a change of `src/core/seating.js`, of `src/core/bandstand.js` or of a small model.
