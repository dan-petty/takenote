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
| `data(name)` | The promise of `data/<name>.json`. `library(data)` from `src/core/library.js` gives all instruments as a Map, and `library(data, ids)` does not wait for the files of the world when these are elsewhere. So the Score asks with the `ids` of its piece, and only a piece with such an instrument loads them. `smalls(ids)` does the same for the small models. For another kind of file use `dataFile('scores/bolero.abc')` from `src/core/files.js`: a path from the place of the page does not work on the public site, where each release has a folder of its own |
| `side` | The element for the text panel at the right. Fill it with `el()`, `tag()`, `button()`, `cite()` from `src/core/notes.js`. Where a text says where a sound comes from, `tellUs('sound')` adds the links for a report. Boxes with text need the id `part-panel` for their look; lists that open one row at a time come from `src/core/rows.js` |
| `arg`, `setArg(a)` | What the scene shows, from the address `#scene-style-arg`. `setArg` changes the address without a new page. Use only small letters, digits, hyphens and points in it. A visitor can type anything there: look `arg` up in a list or a Map, and show something else if it is not there |
| `open({ scene, arg })` | Goes to another page. The way back stays |
| `rebuild(content)` | Shows a new drawing in place of this one. `refresh()`: the labels of this one changed |
| `fold(on)` | On a phone the text at the bottom makes room for the drawing, or it comes back |
| `sound` | `sound.play(id, note, { at, dur, force })` returns a voice with `stop()`. `sound.about(id)`, `sound.ready(id)` loads the recordings. Nothing sounds before a click or a key |
| `taken()` | What the page has over the drawing: `{ text, foot }`, two lists of boxes `{ x, y, w, h }` in pixels. `text`: the title and the words below it. `foot`: the buttons at the bottom |
| `still` | True for a picture and for a visitor who wants no motion: draw the final state, start no animation |
| `eng` | The engine. `eng.touch()` draws again. `eng.highlight(node or list or null)` lights parts up. `eng.w`, `eng.h`: the size of the stage; below 620 it is a phone |

## What the scene returns

| Name | Meaning |
| --- | --- |
| `root` | The three.js object with everything. Only meshes of the kit and `Links` |
| `title`, `caption` | The heading, and one or two short sentences that say what one can do here |
| `view` | `{ target: [x, y, z], height, aspect }`: what must fit. Add `az` (radians, normally π/4) and `pol`. `kit.framing(boxes, az, pol, [side, over, under])` calculates it |
| `callouts()` | The labels: `[{ n, text, sub, at: () => Vector3, node, enter, act, dir }]`. `n` is a number, `enter` a door `{ scene, arg }`, `act` a function. At most about 15 labels: the solver finds places without crossings. `node` is an object of three.js, and not a list or a plain object. `keep: true` marks a main name: without room for all, the other names go first. `soft: () => true` makes a label pale. A label with `under: () => Vector3` stands right under that point without a line, if the place is free, and then the others go around it |
| `signs()` | Names that lie on the ground: `{ text, at, right, down, w, h, big, enter, align }`. `align` is `start` or `end`; without it the text stands in the middle. A sign that moves with the music has `say: () => text` for words that change and `dim: () => 0 to 1` for its strength. When `at()` returns null, the sign is not there |
| `explode(t)`, `start`, `slide` | What the slider does, from 0 to 1, and its first value. Leave `explode` out if there is nothing to pull apart. `slide` is its name, if it is not "Take apart" |
| `tick(dt, time)` | In each frame. Change the drawing, then call `eng.touch()`, or `eng.tune()` when only colors are new. Without a change do not call it: a still page must cost nothing. For a small thing that moves in every picture call `eng.stir(...objects)`: only the part of the picture around them is drawn again. Such objects need `cast: false`, because their shadow would stay |
| `fits(w, h)` | For a drawing that adapts to the free room, in pixels. It sets its own sizes and returns `{ target, height, aspect }`. The page calls it at the start, when the room changes, and in a view from above. `largest()` in `src/core/passing.js` finds the largest size that covers no text |
| `pin()` | After each move of the camera, for a thing that keeps its place on the screen. Give it `userData.loose = true`: then a view from above does not try to fit it |
| `grab({ x, y })` | A finger or the left mouse button goes down there. Return a function `(dx, dy) => …` that takes the movement, or null, and then the drawing moves as always |
| `rests` | `true` for a drawing in which nothing moves by itself, also no line. A scene in which only the music moves something gives a getter, such as the score: it rests while nothing plays. The page then draws only after `eng.touch()`, `eng.tune()` or a move of the camera. `tick` still runs, and after `eng.stir()` the page draws the small part without the labels |
| `reads` | `true` for a page that one reads: ["Questions" and "Join in"](#pages-that-one-reads). The camera then stands still, and a wheel or a finger over the drawing moves nothing in it |
| `room()` | What covers the stage, for a page that lays itself out: `[right, bottom, top, margin]` in pixels. Leave it out, and the page measures the text beside the drawing |
| `print()` | What a saved picture shows besides the drawing: `{ texts: [element], bottom }`. `bottom` is the height that the picture leaves out below |
| `keys` | `{ id, range: [low, high, middle], pads, shift, tone }`: shows the keyboard for the instrument `id`: three octaves, or two or one in a narrow window, around the usual note `middle`. Then `note(n, on, force)` is called for each key. `shift`: half steps from a key to its sound, where the keys are written notes. `tone(n)`: for an instrument with a scale of its own, the key that sounds for the key `n` and how far it bends, as `{ note, bend }` from `src/core/tuning.js`. The other keys are pale |
| `full` | The drawing goes on behind the title and the buttons below, so the view leaves them their room |
| `clear` | `true`: no floor at all may lie behind the title. An object: only this object must stay beside the title, the buttons and the panel, with its floor. See [the place of a drawing](#the-place-of-a-drawing) |
| `words()` | The corners of what no label may cover and no line of a label may cross, such as the instruments of the field: `[[Vector3, Vector3, Vector3, Vector3]]` |
| `seen()` | A `Box3`: what the view from above shows, when the scene shows only a part of a large drawing |
| `credits` | `[{ what, text, url }]`: the sources of the page |
| `below` | An element between the drawing and the menus, such as the row with the places of a long piece. No rule with `:has()` or `~` may look at it: the browser would look at the whole page again with each note |
| `folded` | On a phone, an element that stands in the bar of the folded text, in place of the title. Give it a fixed height: the drawing takes the rest |
| `point(d)`, `hint(d)`, `choose(d)`, `click()` | The pointer is on a thing; a word for it; a click on it; Escape. `rowsOf()` makes them for a list |
| `leave()` | The visitor has chosen another page. What moves with the sound stops now: to build the next page can hold the pictures for some tenths of a second, and the sound would go on |
| `end()` | The page closes: stop sounds and timers. The app itself ends all notes of `app.sound` when a new page opens |

An object with `userData.part = { name, note, enter }` or `userData.label = { name, note, act }` answers to the pointer. When many things share one instanced mesh, `userData.stands = [{ mesh, at, n }]` on an object names the copies that belong to it.

## The place of a drawing

In a small window the title, the buttons and the panel need the corners of the drawing. The page looks at its own picture after each new plan of the labels (`behind()` in `src/app.js`). When a thing or a name lies under one of these boxes, `beside()` in `src/core/room.js` finds the largest size and the shortest way to a free place, and the picture goes there. A scene does nothing for this.

- A floor of the kind `KIND.ground` may reach behind the buttons and the panel. Behind the title it may not, or only a little.
- What has `userData.loose = true` may reach behind the buttons, but not behind the title or the panel. In the World this is the sea.
- What has a function in `userData.far` is a backdrop, such as the tower behind the MetroGnome. No rule of this list looks at it: the drawing has the same size and the same place with it and without it. The engine calls the function after each move of the camera, so the backdrop can keep its place.
- When the labels find no room for all names there, the page tries a few smaller sizes, down to three quarters, and takes the best one. A name is worth a tenth of the size. A turned phone tries only one. No line goes through the words of another name: there one of the two names goes too.
- A view that the visitor moved or made larger stays where it is. A narrow phone and a drawing with `fits()` have their own rules.
- Write short words under the title: each line takes height from the drawing.

## Lines

`new kit.Links(paths, role, options)` draws lines with a width in pixels. `paths` is a list of polylines. `links.set(paths)` changes them. Roles: `ink`, `ghost` (thin and dashed), `assembly`, `guide` (weaker than all others), `signal`, `fibre` (with pulses that run), `sound` (what swings, strong), `swing` (its limits, thin), `letter`. The roles take the ink of the style, which is light in a dark style: a line on a light floor needs its own color. A mesh with `tone` 0 to 1 and `accent` gets its look from the style: use `M` and `ACCENT` of `src/core/materials.js`.

## Things that go by

On the score page the notes go by, and the players, the clefs and the camera stand still. The bodies hang in one group, and each picture moves only this group. Three parts do the work:

- `Passing` in `src/core/passing.js` gives a seat in one instanced mesh to each note near the gate, and gives the seat to another note later. So a piece of three minutes costs the same as a short one.
- `userData.run = [clef, gate, end]` on the mesh: three places on the x axis of the world. Behind the gate a body gets thinner and lower, and at the clef nothing is left. The shader does it, so nothing is transparent, and the edges and the shadow go along. There the body has one thin outline, and the strip around a note that sounds gets narrower with it. The geometry needs four cross-sections, at x = 0, 1/3, 2/3 and 1.
- `run` with the same list in the options of `Links`: lines get pale there.

A long piece (`lasts` in its record) shows its segments as named places. `Chapters` in `src/core/chapters.js` shows them in a row below the drawing, on each screen: Play or Pause, the time, and a button for each place. The names also lie on the ground, where the music comes from.

- One sentence tells what to listen for. It stands beside Play, and on a phone in the bar of the folded text. `guided()` in `src/core/pace.js` says when it changes.
- All sentences lie in one place of the bar, and only one of them shows. So the bar always has the height of the longest one, and nothing moves while the music plays.
- After a pause in the middle there are no labels, so the drawing keeps its size.
- On a small phone, and on a phone on its side, there is no room for the printed notes too. There they come only when the visitor asks for them.

## How one finds a piece

`src/core/pieces.js` has the rules, and `src/core/pieces.test.mjs` tests them.

- **One list.** The Score has one normal menu, which works on a phone and with a screen reader. Its headings are the kinds of music: `KINDS` in `src/core/ages.js`. Each piece has its `kind` in its [record](DATA.md#the-record-of-a-piece).
- **The name first.** An entry begins with the name of the piece, because people look for a name: "Boléro, the snare drum, by Ravel". A tune without a known composer has its land. Two parts of one work are told apart by their names: "Ninth Symphony, Ode to Joy: the tune" and "Ninth Symphony, Ode to Joy: the choir".
- **The best known first.** In a heading, the order of `KNOWN` counts, and not the year. This order is our choice. A piece that is not in `KNOWN` stands at the end of its heading.
- **"Surprise me"** opens a piece that was not on the screen in this visit. When all pieces were there, a new round begins.
- **"Hear it in"** on the page of an instrument names the pieces in which it plays, from the `ids` of the records. First come those with few players, because there one hears it best. The piece opens with all of its players, also when the visitor chose only some of them before.

## Who plays, and what they play

The visitor can choose some of the players, and some segments of the piece ([how to write them](DATA.md#segments-of-a-piece)). Both pages with a piece, the Stage and the Score, show the same two lines below Play. `Choice` in `src/core/choice.js` makes them, with a list behind each line.

One rule holds for players and segments, in the lists and in the drawing. Nothing chosen means all. The first press chooses only this one. Each further press adds one or takes one out. When the last one goes out, all are back.

- The choice goes along from the Stage to the Score and back. It ends with another piece. It is not in the address.
- On the Score a press on an instrument chooses it, and the first press also starts the music. On the Stage a press on a player opens the text about the instrument, and a button there chooses the player. While the list "Who plays" is open, a press on a player in the drawing chooses too.
- Who does not play is an empty shape: no color, no pattern, no shadow, and a pale name. `empty()` in `src/core/empty.js` does this. It changes only the tones of a shape, and only at the press, so it costs nothing while the music plays. The plan of the labels still sees it as a shape, and not as free paper. The notes of this player are thin and flat.
- A segment that is left out has a line at its edges and the words "Left out" on the ground. Its printed notes are pale (`only()` in `src/core/sheet.js`), and its name below the drawing is crossed out (`only()` in `src/core/chapters.js`).
- A press never leads to silence. When all who play rest for more than 4 seconds, the music begins in the bar where one of them comes in: see `onward()` in `src/core/rehearsal.js`. When nobody plays in a segment, the words say it.
- The words say how long the choice is, and count only what one hears.
- While the music plays, the drawing changes at once, and the sound waits for the end of the bar: see [A choice of the visitor](SOUND.md#a-choice-of-the-visitor). Until then the words say what comes: "From bar 25: the strings." When that is far away, this sentence makes room for the words about the music, and it comes back before the change (`herald()` in `src/core/choice.js`). The words about the music belong to the block that one hears, and not to the last press.
- Light is for those who sound, and not for those who are chosen. Until the change the old players light up, in the drawing and in the printed notes. Between two segments nobody lights up, and the drawing glides to the next one while the MetroGnome counts. The printed notes turn there too, and a line that is left out does not come between.
- The players who are chosen take their seats between the ears in the join too, so one player alone sits in the middle: see [Left and right](SOUND.md#left-and-right).
- On the Stage a key plays only with the players who are chosen, and the words name them.
- A list that opens comes into sight: the panel scrolls to its line (`shift()` in `src/core/choice.js`).
- With one player chosen, and in a piece for one player alone, the button "Practice this part" stands below both lists. It opens the room "Play along" with this part, and with the segment when only one is chosen. `partOf()` in `src/core/choice.js` writes the address. See [Practice this part](#practice-this-part).
- No text in the two lines and in the lists moves when the choice changes. A line always has one row: when the names have no room, it says "3 of 11 players". A label gets pale and stays in its place (`soft` in `callouts()`).
- Each voice of the score needs a player on the stage. The Charleston has a banjo and a sousaphone, and the band of Chicago 1923 has neither. So this stage has only a door to the piece: `"hear": "charleston"` in its record.
- When the page may not play the piece on the stands, `plays` in `piece` names what one hears in its place. Buenos Aires 1939 plays El choclo, because "Recuerdo" is still protected in many countries. We found no source that this orchestra played El choclo, so the page does not say it.
- A group of `data/ensembles.json` that does not play in the piece has `"rests": true`, and is not in the list. In a small group each person has a record, such as the first and the second violin. `tools/crowd.test.mjs` compares the list with the notes.

## Rules

- The drawing is the main thing. Text explains it, and does not repeat what one sees.
- It must work in each style, light and dark, and never depend on a color alone.
- Each number has a source or is calculated on the page. The page says which.
- It must work on a phone (390 px wide), with touch, with the keyboard, and with a screen reader: real buttons and labels, `aria-live` for text that changes, no information only in the drawing. The name of a button that is read begins with the words that one sees on it. Who speaks to the page needs this.
- A sound starts only after the visitor asks for it, and it stops when the page closes.
- What plays or changes by itself takes its time from `src/core/pace.js`. See [the pace](SOUND.md#the-pace).
- Simple American English, short sentences.
- Logic without three.js goes into `src/core/<name>.js` with a test beside it, `<name>.test.mjs`, for `node --test`.
- On a phone the panel at the side shows only `#part-panel`: put buttons and sliders of the scene into one box with it.
- A panel that can be scrolled shows that it goes on: at its lower edge the text fades into the paper, and a small arrow points down. Both go away at the end of the text. Add each new panel with `overflow:auto` to the list of `goes-on` in `src/app.css`, and `src/core/onward.test.mjs` finds the one that is not there. A panel that scrolls only in some windows has `--arrow:none` in its own rule and `--arrow:""` beside that `overflow`, or the arrow lies on a text that is whole. The style alone draws the sign, with a scroll timeline, so nothing runs while music plays. A browser without it (Firefox before 159, Safari before 26) shows the panel without the sign. A press on the arrow scrolls on: `src/core/onward.js`. Nothing else may stand in the lowest 22 pixels of such a panel (`--goes-on`). What stays at its lower edge stays above them.
- CSS of a scene goes into `src/scenes/<id>.css`. Use the variables of the page: `--paper`, `--ink`, `--soft`, `--signal`, `--font`, `--label`.

## The row of scenes

`src/scenes/index.js` has the eleven scenes in the order of the menu: Stage, Score, Range, World, Instruments, Workshop, Practice, Sound, Learn, Join in, Questions. The rule: first what one looks at and hears, then what one does, then what one reads.

- Stage, Score, Range, World, Instruments and Workshop are the drawings that most people come for. The files of the World are large, so nothing loads them before somebody opens it or points at a door to it (`far`): not the first page, not the scenes that the page gets ahead of time, and `tools/preload.mjs` does not name them.
- Practice is for what one does, and Sound explains what one heard.
- Learn, "Join in" and Questions are mostly for reading. They stand at the end, so on a phone one gets to them with a stroke to the side.

A new scene goes to the end of its group. The keys `1` to `9` and `0` count along the row, so the names behind it get other keys, and the last name has none. The search and the text pages have their own orders, because people type and read there: see `lists()` in `tools/search.mjs` and `KIND` in `tools/pages.mjs`.

| Window | What must fit, in each style |
| --- | --- |
| 1440x900 | The eleven names in two rows, beside the styles in two rows. The bar is 105 px high |
| 1280x720 | The same. From 1241 to 1330 px the names stand closer together |
| 915x412 | The eleven names in one row |
| 486x825 | Stage, Score, Range, World, Instruments and Workshop, complete. A stroke to the side brings the others |

Above 1240 px the first cell of the bar holds the names. It is 432 px wide: 400 px of room, and the longer row needs up to 394 px in the style with the widest letters. For this the names of the scenes stand closer together than those of the styles. The cell cannot grow, because the names of the styles need the room beside it: with one row more the bar takes 33 px from the drawing. So a longer name or a twelfth scene needs a new measure in all styles.

## Text pages and their links

`tools/pages.mjs` writes one text page for each thing, and `src/core/pages.js` has their addresses. Each page has one task.

| Page | What it tells |
| --- | --- |
| `instrument/<id>/` | What the instrument is: its story, its range, its player, its sound and music for it |
| `how-to-play/<id>/` | How one holds and plays it, step by step, what can hurt, and how long to practice |
| `region/<id>/`, `region/all/` | The story of a region and its instruments, and a list of all regions |
| `question/<id>/` | What people think about one question, with their critics and their sources. It does not say who is right |
| `way/<id>/` | One way to make music with others or alone: the first step, for whom it is, and what it costs |

The pages lead to each other, here and in the drawings, where the data already say so. `learning()` and `guided()` in `src/core/doors.js` choose the links:

- An instrument leads to its guide and to three questions that name it at most.
- A guide leads to two questions about learning at most, and to one way to join in.
- A question about learning leads back to the guides of its first two instruments. The other questions lead to instruments, tours and drawings.
- A way leads to the guide of its first instrument. An answer to "When life gets in the way" leads to the guide page on pain or on hearing, if it has a `door`.

A chat shows a picture beside a link: `assets/share/<folder>-<id>.jpg`, from `node tools/share.mjs`. An instrument shows its model, and an instrument of the whole world without a model shows its region. A guide to play without a picture shows the violinist, and each other page the big band of 1940. The picture of a region holds the names of its instruments, so make it again when one comes or gets another name: `node tools/share.mjs oceania`. `all` is the whole map.

## Pages that one reads

"Questions" and "Join in" show small groups of figures, and under each group the text that belongs to it. `reading(app, { ... })` of `src/core/reading.js` makes such a page and returns the content of the scene. Its look is in `src/scenes/ideas.css`.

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
- `practice-play-clarinet-band-joy` opens "Play along" with the clarinet and the "Ode to Joy". One of the two can be missing: then the last choice of the visitor stays. `practice-play-ode-to-joy.cello.2` takes a part of a piece of the Stage: see [Practice this part](#practice-this-part). `practice-play-violin-band-canon.2` is the second place of a small score, `practice-play-clarinet-warm-up-1.3` the third exercise of a warm-up, and `practice-play-violin-study-spohr-13` a study of "Learn": see [The pieces and their levels](#the-pieces-and-their-levels).
- Results may stay in `localStorage` of the device, inside `try`. Nothing is sent.
- After a round or a piece the result stands alone, as a whole, with its top in view: whether it is done, each line, one tip, and the buttons for what comes next. Set `panel.dataset.view = 'result'` and put only this into `#part-panel`. Then `practice.css` gives the panel the height that its text needs, and on a phone the row of the rooms is not there. "Back" brings the page before the music again. When a result is higher than the window, its text scrolls and its buttons stay in view. Write no line that says the same as another one: on a phone each line counts.

These parts are for each scene, for example for a game or for the studies of a guide:

| File | What it gives |
| --- | --- |
| `src/core/beat.js` | The meters, the beats of a metronome (`beatAt`) and of a score (`follow`), the place of the baton and the swing of the beard at each moment (`pose`, which also says which beat it is and how far it has gone), and the tempo that somebody taps (`tapper`). `stroke(a, b, f, held, arm)` and `wayOf(beats, steps, arm)` give the way of the hand of a visitor, and with `arm` the larger way of the point of the staff. Plain arithmetic, tested in Node |
| `src/core/arm.js` | The arm that holds the baton, which is a long staff: `armAt(place, lead)` gives his elbow, his hand and the point of the staff for each place, and `lead` says how far the wrist is ahead of the point, `grounded(was, by)` the same while the staff stands on the ground beside him, `reach(from, to)` the same for the left arm, whose hand goes to any place, and `swung(was, flip)` the staff that he turns round in his hand. Plain arithmetic, tested in Node |
| `src/core/beard.js` | The beard of the MetroGnome: `swing` says where it is in a beat, `fade` how it comes to rest, and `hang` gives the lines of its three locks. Plain arithmetic, tested in Node |
| `src/core/acting.js` | His acting: `learn(beats, events, side)` writes into the beats of a piece what he has in mind there, `act(beats, i, f)` gives his pose at each moment of a beat, `wait(sec)` his pose while nothing sounds, and `bow(sec)` his bow. `stillAt(from)` says when he ends his last breath and stands still: about half a minute after somebody was there last. `fields()` makes a pose ready for `gnome.js`. `swings()` makes the way of the point larger than the way of `pose`, and makes the wrist lead. The beat stays the lowest place, at the same moment. While he waits, `stand` is 1: the staff stands beside him. He takes it up in the first part of the upbeat. Plain arithmetic, tested in Node with `tools/limbs.mjs`, which says where each part of him is, how fast it goes, and what it would go through |
| `src/core/mime.js` | One call for each room: `mime(app, man)` moves the figure through his part. Call `tick(pose(beats, now))` in each picture while he leads and `tick()` while he waits, also without motion: where he is small on the screen, it takes away the lines of his age, the lines between his fingers and the hole in his hat, which would be specks there. Call `end()` when a piece was played to its end. When nobody comes for about half a minute he stands still, so that the page draws nothing. The next touch, key or move of the pointer wakes him. `tick(now, { play, rest })` gives him other poses, as in [his tale](#the-tale-of-the-metrognome) |
| `src/instruments/build/gnome.js` | The figure: `gnome(kit, { box, sits })` returns `{ node, put, pose, jump, light, moves, feet, lamp }`. `pose({ … })` sets a gesture: the knees, the trunk, the head, the brows, the eyes (how far they are closed, and how much they smile), the staff that stands beside him, the left arm, the hat (in his hand, or over his eyes), the beard, a hop, a staff that is turned round, and how far he has turned round himself. The table `REST` in the file names each field. `put(pose(beats, now).at)` only beats the time, without acting, and `jump(sec)` lets his hat jump for joy |
| `src/instruments/build/hat.js` | His hat: `hat()` gives its parts at rest, `hung(down, tip)` says where the very tip hangs, and `swinging(parts)` puts all points where they are. Above the last bend the cloth falls over. There is a hole in the seam, worn by his work, with three threads across it and a longer one that hangs. The tip goes to the ground by its weight, also when he bows and when the hat is in his hand. It never goes into the cloth below it. Plain arithmetic |
| `src/instruments/build/hands.js` | His hands: `left(open, first, out)` is the left one with its palm to the front, and says how far the fingers, the first finger and the thumb are open. `grip()` is the right one around the staff, and the wood is `GRIP` away from his wrist. Each is one body: a palm, four fingers of one thickness, and a thumb. The line between two fingers is the fold between them. Plain arithmetic |
| `src/instruments/build/rings.js` | One mesh of closed rings of points whose shape changes from picture to picture, for the hat and the hands: `body(kit, parts)`, and the arithmetic of vectors for it |
| `src/instruments/build/staff.js` | His staff of old juniper: `juniper()` returns `{ near, far }`, the staff and a simpler one for a small picture. It is bare wood with two bends, two knots, a broken twig and one strip of bark |
| `src/core/calm.js` | "No flashing", one choice for the whole page: `calm.on`, and the switch `noFlashing()` for each room in which he beats. With it his lamp rests, and a line under the number shows the beat (`:root[data-calm]` in `practice.css`). It is on from the start when the system asks for less motion. A new sign of the beat must obey it, and nothing may flash the whole picture |
| `src/core/glow.js` | Who plays now, for the color of sound on the players, on the Stage and in Conduct: `glow()` keeps the light of a group for a moment after its last note, and longer with "No flashing", so that quick notes do not flash the picture. `tools/crowd.test.mjs` checks it with each piece |
| `src/instruments/build/tower.js`, `src/instruments/build/towers/` | The fairy tower on which he stands while he leads players. It stands on the floor itself, and its size is the same for each ensemble. In Conduct the tower is 1.11 m high, and the point of his hat is about 1.96 m above the floor (`TOWER.scale`). On the Stage both are 1.2 times as large (`LARGE` in `src/core/leader.js`), so the tower is 1.34 m high. Each style has its own, and `tower({ eng, kit }, man, era)` returns `{ node, dress }`. He must be so high, or the rows at the back do not see him: `tools/crowd.test.mjs` counts who sees his face, his hand and the point of his baton, and whom he hides from the audience. Call `dress()` in each picture: it changes the tower when the visitor changes the style. In his own room he stands on his box, beside a score too, and on the board of notes in the room Read music. There the same tower is a quiet thing in the background: `afar({ eng, kit })`, see below |
| `src/core/leader.js` | The MetroGnome who leads what `perform()` plays. The score page and "Play along" put him at a place of the screen with `stand(x, y, high, flat, near)`, in pixels: call it in `pin()`. Give `ABOVE` beside a score: one sees him from above, as the page. Give `NEAR` beside the large notes: one sees him from the front, with his whole staff and its whole way. When `flat` is 1, he looks like a figure of cut paper that lies on the sheet: from the front, at the same place, as large as before, and without a shadow (`FLAT`). The score page does this in the view from above. There he turns a little to his right, as in `NEAR`: quite from the front, his staff would point at the visitor on the second beat. On a phone the names stand at the left side too, and `spot()` in `src/core/passing.js` finds the place that they leave: a little lower or a little smaller. The stage uses the option `era`, which puts him on his tower, and `size`. `LARGE` is 1.2: he is so much larger on the Stage and beside a score than in the other rooms. Beside a score, the notes give him at most a tenth of their size for that. `lead({ beats, events })` takes beats that are ready, such as those of `countIn()` with a count of one bar. In the count he looks at the visitor and beats small, and `events` are the notes whose entries he shows. `before(node, e, side)` gives him his place on a stage: in the middle, or beside it in chamber music, so that he does not hide the stands of a quartet. `sign` is his name for the labels, for he is small in a large orchestra: it stands under his tower if there is room. `around()` gives the corners of the places that no line of a label may cross. `begin(score, from, speed, seats, goes)` lets him count a whole piece in, see [The count before a piece](#the-count-before-a-piece). A visitor who wants less motion sees him there too, but he does not beat |
| `src/core/count.js` | The number that he counts, as text beside him on the page, and the one sentence that a screen reader hears. `SPOT` is the size of the number |
| `src/core/passing.js` | Music that goes by: which notes have a body (`Passing`), how fast it goes (`paceOf`), how large the drawing can be (`largest`), and the pages for a visitor who wants no motion (`turned`). Plain arithmetic, tested in Node |
| `src/core/timing.js` | The count before a whole piece (`countTo`), how loud its clicks are (`fitting`), and beats that are not too slow (`finer`). For a visitor who plays in time: the count before a line (`countIn`), the judge of each tap, who learns what is usual for the visitor (`judge`), and the delay of a device from taps with a click (`delayOf`). Plain arithmetic, tested in Node |
| `src/core/delay.js`, `src/scenes/practice/measure.js` | The sound delay of this visitor: the value for the whole page (`delayOn`), and the short test that finds it (`measure`). See [The sound delay](#the-sound-delay) |
| `src/core/board.js` | Printed notes that lie on a plane of the drawing, with a light and with signs at the notes |
| `src/sound/metronome.js`, `src/sound/click.js`, `src/sound/clock.js` | The clicks and the clock, see [SOUND.md](SOUND.md) |

```js
const boss = leader({ eng, kit, still }, { size: .8 }); root.add(boss.node); // on a stage: { era, turns: true, size: LARGE } and root.add(before(boss.node, e)), for he stands on a tower, faces the players, and turns round to the visitor for his bow
const goes = boss.goes; old?.stop(); // ask before the old music stops: who only jumps is not counted in again
const count = boss.begin(score, from, speed, placesOf(score.voices, ensemble), goes), show = perform(score.events, sound, { speed, ...count }); boss.follow(show); // boss.tick() in tick()
boss.follow(null, done); // done: the piece was played to its end, so he bows. He can leave when boss.busy is false
```

How he acts comes from two sources: Karl W. Gehrkens, [Essentials in Conducting](https://www.gutenberg.org/ebooks/22392) (1919), for the breath before the attack, louder and softer, and the end of a note, and Brian Shelton, [The Misunderstood Left Hand](https://theinstrumentalist.com/april-may-2022/conductors-clinicthe-misunderstood-left-hand/) (The Instrumentalist, 2022), for the left hand that rests until it has something to say and the look before an entry. When you add a gesture, keep these rules:

- The baton says the beat, and nothing may distract from it. The body moves around the baton and is lowest a moment after the beat.
- His hand goes first, and the point of the staff follows .07 seconds later, or an eighth of a short beat. The point goes about a quarter to a third farther than the small way in the air that the visitor follows in Conduct: farther to each side on the beats 2 and 3, and higher before the last beat. `WIDER`, `HIGHER` and `FIRST` in `src/core/beat.js` say how much. A beat below .6 seconds gets less of this, and a beat below .32 seconds (from a tempo of 187) gets nothing, because there the point is fast enough.
- The point of the staff is slim and clear, and nothing grows on the staff: leaves take the eye from the point. No line of a label crosses its way or his tower: give `boss.room()` to `words` of the scene. The staff is long, so leave it room: `node --test tools/crowd.test.mjs` checks that it touches no player and no music stand, and `tools/tower.test.mjs` that it touches no tower.
- The head leads, the point of his hat follows, and the tip that hangs there comes last, about a tenth of a second after the head. `drag()` in `src/core/acting.js` gives both. Nothing of the hat may hide an eye.
- A gesture needs a reason in the music: an entry, a change of loudness, a phrase, the end. Otherwise the left hand rests on his hip.
- His usual look is calm. He blinks slowly every 4 to 7 seconds, but never on a first beat and never at an entry. He smiles with his eyes at the visitor and at the end of a piece.
- The same moment gives the same pose. No random numbers, and nothing that depends on the pictures a second.
- A hand shows at once what it does: turn it so that one sees the thumb, and look at it from the room, from above and large. `index: -1` opens only the thumb.
- `node --test src/core/acting.test.mjs` checks all pieces of the page for jumps, for hurry, and for parts that go through each other. `node --test tools/gnome.test.mjs` does the same for the hat and the left hand with their true shapes.

A new tower goes into `src/instruments/build/towers/<style>.js` and into the list `TOWERS`. A style without one gets the tower of the period. `TOWER` in `towers/parts.js` is the frame of all of them: the height, the footprint, the free place for his feet, and how much may rise beside him. `parts(kit)` has what makes them a family: his door in the color of his hat, a window with light, ladders, stones and the toadstool. Its walls are `M.wall`, so that one sees them in front of each ground, see [STYLES.md](STYLES.md#materials). A tower is one mesh, looks to +z as he does, and has something to see from both sides: the players see its front and the visitor its back. `node --test tools/tower.test.mjs` puts him on each tower in all that he does, and measures the room around his feet, his arms and his baton.

### His tower in the background

On each page where he does not stand on his tower, it stands behind him: in his own room, on the board of Read music, in Play along and beside a score. So one sees that it is the same gnome. `afar()` in `src/instruments/build/tower.js` makes it, and it has one rule for all pages and all styles:

- It is the tower of the style, and in "Of its time" the one of the period of the page. Only its place, its size and its ink are others: on his left, lower than his hat, half as large beside him as on the Stage, and pale. `AFAR` has the numbers. His staff, the dotted way and the numbers of the beats are on the other side.
- It takes no place. He does not move for it and does not get smaller. On a small screen the edge of the page may cut it.
- It stands still, throws no shadow, and has no name and no label. From each side it is at the same place beside him.
- Nothing that one reads may stand before it. Beside a score the names of the players come close to him. `boss.behind()` says what the tower covers, the page compares that with the names, and `near` in `stand()` brings the tower up to 0.2 m nearer to him. Where that is not enough, `near` is `null` and the tower is not there.
- For a visitor who asks the system for more contrast or for his own colors it is not there.
- To use it in another room, put `node` beside him in a group with his place and his size, and call `dress()` in each picture.

### The count before a piece

Each piece that he leads begins with his count: the visitor sees and hears the tempo before the first note. `countTo()` in `src/core/timing.js` makes the count, `begin()` in `src/core/leader.js` lets him beat it, and a test in `tools/leader.test.mjs` fails when a scene starts a piece with him and without it. These are the rules:

- **When.** He counts when the visitor starts the music, also in the middle of a piece. Only two things stop the count: the visitor has turned him off, or the score has no bars. Then there is at most his upbeat. The size of the window does not matter. Where he has no room, and with less motion too, the clicks and the sentence for a screen reader are there all the same, and the number if it has room. While the music goes on already (a jump, another place, another speed), he does not count again. Between two blocks of a choice, and after a change of it, he counts again, also when the visitor changes the speed before the new players begin: see [A choice of the visitor](SOUND.md#a-choice-of-the-visitor). When something changes in the count itself, he counts again. In Conduct the visitor leads, so nobody counts there.
- **How much.** One bar, or more bars when one bar is too short to find the tempo. Three clicks that take 1.6 seconds are enough, and two that take 1.4 seconds when the next longer count would take too long. At the written speed it takes 1.7 to 4.5 seconds. Several bars never take more than 4 seconds and one bar not more than 5. When a bar is longer than that, he counts only its second half, such as "3 4". Before an upbeat he counts up to it: "1 2 3 4", and the eighth note comes after 4.
- **What.** He counts the beats that he beats. When they are slower than 1.05 seconds, a 6/8 is counted in six and a 3/8 in three. A slow 3/4 or 4/4 keeps its numbers and gets soft clicks between them. A fast bar of one beat is counted up to four. The tempo is that of the bar in which the music begins, and each tempo counts in its own note: in a piece with several meters he can count four quarters first and two dotted quarters later. When a segment begins with an upbeat after a hold, it is the tempo of the bar that follows.
- **Where the music begins.** The last beat of the count is exactly one beat before the next beat of the music. So the music always begins on a beat: `begin()` gives a `from` that can be a little earlier than the one that you asked for.
- **What one hears.** The woodblock of the practice rooms, on the same tape as the notes. The first beat of a bar is a little stronger. `fitting()` makes the clicks up to 10 dB softer where a piece begins more softly than its loud parts. A click that would come less than .12 seconds before the first note stays away.
- **What one sees.** Small clear beats of his staff, and the number beside him. Nothing flashes and nothing else moves: the notes, the time and the names of the chapters wait at the first note, and nobody has the color of sound. Without motion he stands still, and the number and the clicks stay. Give `boss.spot()` to `words` of the scene, so that no label covers the number. On a stage it stands at the left of his tower. Beside a score the scene says with `boss.post(at)` where it stands: beside his tower, or else at the nearest place that names, players and notes leave free (`nearest()` in `src/core/passing.js`). The notes never get smaller for it.

### The tale of the MetroGnome

"His tale" in the head of his room begins "And the Hill Knocked Back": eight short scenes in which he builds the beat of four out of a hammer, a saw and an anvil. Its code and its sounds load after the touch.

| File | What it does |
| --- | --- |
| `src/scenes/practice/tale.js` | The score: for each bar who sounds, how loud, and how large he beats, with his words beside it. `score(scene, n, k)` gives a beat to `metronome()`, `floor()` the planks that lie there, and `course()` says which scene a bar belongs to. Plain arithmetic, tested in Node |
| `src/scenes/practice/acts.js` | What his body does: each scene is a row of poses with their beats. `telling()` gives the pose of each moment, `still(scene)` one picture for a visitor without motion, and `offered()` how he holds the staff out at the end. Plain arithmetic, tested in Node |
| `src/scenes/practice/teller.js` | What the visitor meets: the words, the planks, the buttons and the keys, and "What is true in it" |
| `tools/sound/tale.py` | How the sounds were made, see [SOUND.md](SOUND.md#a-metronome) |

- The tale is his metronome with other sounds. So the staff, the planks, the words and the sounds have one clock, and nothing needs a second one. Do not add a timer for a picture that belongs to a sound.
- He goes on only when the visitor does. The next scene begins with the next bar, and the tune ends first. Until then the last bar comes again, softer, and after 20 times only the staff is left. His body repeats with it: each row of poses has its `ring`, the last beats that come again.
- The buttons of the end do not react in their first second, because who goes on quickly still touches that place. A touch there would change the tempo of his metronome.
- The words take the place of the large buttons, and no other control moves. On a low phone they take the row of the rooms too, so nothing lies over them. What one cannot use in that time is `inert`.
- In scene 1 to 5 the staff is the handle of a hammer, so its thick end is in front. He turns it round when nothing sounds. `swung()` keeps the end that is in front exactly where the point was, so each blow is on the beat.
- Without motion he stands in one pose for each scene, and the planks still show who plays. Without the sounds the line at the top says so, and he tells all the same. In a page that nobody sees he stops, and "Go on" begins the scene again.
- Nothing in it flashes but his lamp, which obeys "No flashing".
- The tale is made up, and the page says so. What is true stands in the fold below, each sentence with its source.

### The sound delay

A phone, and wireless headphones even more, play a sound later than the browser says. So the page measures it before the first exercise that compares the moment of a finger with the moment of a sound: the rhythms and the lines in time of the note-reading game, and each level of Conduct. It is not needed for "Tap the tempo" of the MetroGnome, because there only the time between two taps counts, nor for the names of notes without time, nor where somebody plays the keys freely: do not add it there.

```js
const delay = delayOn(sound); // the same value in each room
if (delay.asks) trial = measure(sound, delay, { done, back, beaten }); // in place of the exercise, and done() begins the exercise
const show = perform(events, sound, { late: delay.late }), at = show.heard(e.timeStamp) + (delay.late - delay.by); // led() also has `late`
```

- He hears 12 clicks in 8 seconds and taps with the last 8. They are `strokes` of `perform()`, so they come to the ear in the same way as an exercise.
- `by` is what the test found. It is the delay of the device less the moment by which this visitor taps before a click. `own` is what the judge has learned since then, counted from `by`: add both, and never one of them twice. A new test sets `own` to 0.
- `late` is `by` and `own` together, and never less than 0. All that one sees goes by it, and so do the players who follow a hand. Who taps before the click hears nothing sooner.
- The sound card and the `<audio>` element of Firefox on Android have a value each. In a recording of what one hears, beside the moment that `Ear` says, Firefox on a computer was 20 to 25 ms later with the sound card than with the element. In Chromium both were equal within 10 ms.
- When the taps do not agree, he can try again or go on without it. Then nobody asks again in this visit. `far` in the result of `judge()` says that all taps are suddenly at another place, as with other headphones. Then the room offers the test once.
- In Firefox on Android the page puts the clock of the element right, see [Firefox on Android](SOUND.md#firefox-on-android). The store keeps the value as it is without that, and `delayOn()` adds the difference. So a value from before is still right, and nobody has to do the test again. `by` and `late` are always for the clock that `heard()` uses.
- The value stays in `localStorage` as `takenote-delay`. If you change a number of `delayOf()` or of the clicks, run the tests of `timing.js` and `measure.js`. There a child and somebody whose hand trembles measure it, and headphones are up to .45 seconds late.

The note-reading game:

| File | What it does |
| --- | --- |
| `src/core/reader.js` | The steps (`COURSE`), the questions of a round (`round`), what comes back when (`learn`, `choose`, `again`), and the stars. Plain arithmetic, tested in Node |
| `data/phrases.json` | Passages of the pieces that one player can read alone. `node tools/phrases.mjs` finds them |
| `src/scenes/practice/read.js` | The room: the drawing, the panel, and the ways to answer |

- To add a step, add a line to `COURSE`. A rhythm needs only its pieces from `CELLS`. The tests then ask its questions for each instrument and clef.
- A question is a short text in ABC notation. So the game shows the same print as the score page, and the test reads the text back and compares the notes.
- A screen reader says what the print shows: `placeOf()` and `signWord()` for a note, `lengthsOf()` for a rhythm.
- A tap counts at the time of its event, `event.timeStamp`. `heard(stamp)` of `perform()` says what the visitor heard then. See [The sound delay](#the-sound-delay).
- Most people tap 20 to 100 ms before a click, and a phone is late by an unknown time. So `judge()` looks at each line around the offset that fits its taps best, 200 ms or a fifth of a beat at most. `own` of its result goes into the next line, and it stays on the device beside the measured delay. A sign under a note can change while the line goes on: `news()` gives the new ones.
- `roomOf(step)` says how far a tap may be beside its note: a fifth of a beat in the first steps, and an eighth in the last ones. One note in seven may be outside of that. A rhythm with a tap at another place, or with several taps too many, gets less than half, so that a wrong rhythm gives no star. `praise()` has the words.
- If you change one of these numbers, run `node --test src/core/timing.test.mjs`. There a child, an adult without training and an amateur play on devices that are 0, 60 and 150 ms late, and others play wrong rhythms.

```js
const board = new Board(eng, [topLeft, topRight, bottomLeft]); // three points of the drawing
await board.show(print(score, row, bar, bars)); board.light([sign]); board.mark(sign, 'yes', 'G'); board.point(sign); board.place(); // board.place() in tick(), and board.end() at the end
```

"Play along", for a visitor who has a real instrument in his hands, or who hums, sings or whistles:

| File | What it does |
| --- | --- |
| `data/band/` | The pieces: five with a file for the band and one with the tune for all, and the others as small scores. See [DATA.md](DATA.md#pieces-to-play-along) |
| `src/scenes/practice/pieces.js` | Which pieces there are, which of them stand in the list, the four levels, and the words about a warm-up and a study |
| `src/core/warm.js`, `studies.js` | The texts that are made for the visitor: the warm-up by rule (`warm`), and a study of "Learn" with commas for the breath (`oneLine`, `textFor`, `breathing`). Tested in Node |
| `src/core/band.js` | Who can play which part and in which octave (`partOf`, `playerOf`), what he reads (`pageOf`), what sounds when (`program`), and which lines stand on the page at each second (`placeAt`). Plain arithmetic, tested in Node |
| `src/core/voices.js`, `data/band/easy.json` | A part of a piece of the Stage: who can take which one, in which octave and key (`offered`, `partOfScore`), and the easy notes of each player. Plain arithmetic, tested in Node. See [Practice this part](#practice-this-part) |
| `src/core/stand.js` | The large notes: how large and how many (`arranged`), and the place that moves in them (`Stand`) |
| `src/core/aid.js` | The ring and the dot under the notes, when the page listens. See [SOUND.md](SOUND.md#the-picture) |
| `data/fingers.json` | What the hands of each player do for each note. See [DATA.md](DATA.md#fingers-for-who-plays-along) |
| `src/core/fingers.js`, `grips.js` | The finger guide: the fingerings of a piece and their words (`handsOf`, `say`), and their pictures and signs (`grip`, `place`, `under`). Plain arithmetic and text, tested in Node |
| `src/scenes/practice/play.js`, `hands.js`, `listen.js`, `part.js` | The room, its finger guide, its words when it listens, and its words for a part of a score |

- All lines are engraved before the music begins. While it plays, only the column and one note change, so that a slow phone has its time for the sound.
- The MetroGnome stands above the large notes, in a place of his own: nothing that one reads may lie under him. In the first bar he counts small and looks at the visitor, then he shows him when to come in. At the end he bows.
- When the page listens, he has the same place and the same size during the long note. In a low window he is a fifth smaller there, and with very large letters he is not there. The words about what the page hears have room for three lines from the start, so nothing moves when they change. After the piece he bows beside the words that say what the page heard. His place there has free room at the right, because he holds his hat in that hand. In a low window the words and the buttons need this room, and he is not there.
- He moves as long as the piece plays. While he waits, he stands still after half a minute without a touch. This changes nothing in the microphone or in the clock.
- Nobody turns a page, because both hands are on the instrument. The page has two halves. While one of them is played, the other one shows what comes next. It changes one beat after the place has left it.
- The lines do not go as one band that moves to the left: a beginner then loses the place where he looks. They stand still, as on paper.
- `arranged()` takes as many bars as possible in a size that one can read from one arm away. On a small phone eight bars ahead count more than a few pixels. When the page listens, the rings have their own room between two lines. No stem and no beam goes up into it.
- The fingers stand under each note, below the letter, where the eyes are. A large picture beside the notes would change too late: a beginner reads about one second ahead. They do not move, and the note that sounds is colored with its letter and its fingers.
- Each family has the sign of its own books: a small picture of the holes, the numbers of the valves, the place of the slide, the finger and the string, a tablature, the hole of a harmonica, or R and L. A drum has no letters, so its hands stand in their place.
- With the fingers a small phone shows four bars in place of eight, and the notes keep their size (`SMALL` and `FEW` in `stand.js`). In a very small window, where the staff would be lower than 30 pixels (`LEAST`), the line of the fingers is not there and the notes get its room. The cards still show the fingers.
- Before the music each note of the piece has a card with its picture, and keys, bars and the harmonica have one picture of the whole place. They stand after the choices that one needs for each piece, so that these are near the top on a phone. A touch sounds the note. Its words stand below the cards, and they stay at the lower edge of the panel while the cards are in view, because on a phone the cards are higher than the panel. Its other ways follow. Beside the long note of the microphone its picture is large.
- All pictures are drawn from the place of the player: the left hand and the mouthpiece are above. One language is for all: a filled dot is pressed, a ring is open, and half a dot is half open. The sentences below the cards explain only the signs that this piece has. White keys are white and black keys are black in the dark styles too.
- The box "Fingers under the notes" takes the line and the picture beside the long note away, and then the page with the music is as it is without a guide. The cards before the music stay. After the piece there are no fingers, because the signs of what was heard need the room.
- The page says what is not certain: the usual way of a family, with words for who has another instrument. Who has no fingers to show, such as a singer, gets a kind sentence. Both come from the data.
- Nothing waits for `data/fingers.json`. Without it the room works, and only the finger guide is not there. When the file comes late, the cards come then.
- A new choice changes the panel one time, when all of the new page is there. The list or the box that was used keeps its place on the screen.
- To give one more instrument the tune, add a line to `TUNE` in `band.js`: so many half steps from the trumpet. `node tools/check.mjs` and `node --test src/core/band.test.mjs` then say whether these notes are in its range, whether they stand near the staff, and whether there is a sound for them.
- Who has no instrument is in `ALONE` of `band.js`: "Hum or sing" and "Whistle". `playerOf(lib, id)` gives him an entry like one of the library. `like` is the instrument whose sound and place he borrows when the page plays his notes for him.
- In "Play" the band leaves the notes of the visitor to him. Else he hears the band and thinks that it was he. In the five pieces with two files a player of the band rests for two whole bars, from breath to breath, when at least half of his notes there are those of the visitor. When only the single notes were silent, the clarinet went in and out of its line 46 times in one piece.
- So a few notes of the visitor still sound in the band: on average one in fifteen, and one in three for a tuba that plays the tune. `program()` returns all events. The judge needs no list of them: a note that can be the band gets a mark only beside one that is surely the visitor. See [SOUND.md](SOUND.md#the-judge).
- In "Play" the difference between soft and loud is half as large. Somebody who plays a trumpet beside a phone must also hear the soft bars.
- A piece whose first bars have only low instruments needs something high there too, such as soft clicks of the snare drum. The speaker of a phone does not play low notes.
- A comma for the breath stands after its note and above the staff. The engraver sets it over the head of the note, and there it says "breathe now".
- The room hears the visitor only when he wants it: "Listen to me" is off at first, and the browser asks only after "Play". A red sign stands in the room while the microphone is open. `Ears` in `src/sound/ears.js` has it, and [SOUND.md](SOUND.md#the-ear) says how the ear works.
- One long note comes first. There he sees the picture large and with words, and the page finds how loud he plays. He can skip it. Who hums, sings or whistles hears the note first, because he has no key that gives it to him.
- "Turn off" is for good: it also takes the mark from "Listen to me", and the next "Play" asks for nothing.
- The piece never waits for the ear. When the microphone goes away, or the device is too slow, one line says why, and the band plays on.
- After the piece the page shows all check marks, but only the signs of the notes that its one sentence speaks of, and one thing to try. "All signs" shows the rest, and the words for the signs stand below the buttons, so that the buttons stay in their place. When the page heard less than a third of it, it shows no signs and says that this is not about his playing.
- A text says what the page heard, and never what somebody did wrong. Without the microphone no text may say that he played well.

### Practice this part

The visitor can take the part of a player in a piece of the Stage and the Score, on his own instrument, and the others play with him. The address names it: `play-clarinet-ode-to-joy.cello` is the cello part for a clarinet, `.violin-2` is the second violin, and `.cello.2` is the second segment of this part, counted from 1. An address without an instrument, which is what the button opens, leaves the instrument of the last time. Who has never chosen one gets the instrument of the part.

**Where a part lies well.** `partOfScore()` in `src/core/voices.js` tries each move of the part by half steps, counts what makes it harder (`COST`), and takes the cheapest:

| What | Cost |
| --- | --- |
| Each different note outside the easy notes of this player, from `data/band/easy.json` | 8 |
| Each half step from there to the worst note | 2 |
| The whole band goes to another key, and each half step of this way | 12, and 1 |
| Each sharp or flat that he reads | 2 |
| Another clef than the one that he reads first | 15 |
| Each octave. For the tune of a small score of the first two levels: each octave away from his first scale | 1, and there 12 |

- So a part moves by octaves first. The band goes to another key only when this is not enough, and the page says so.
- Three things are not allowed: a note outside the range of the instrument, more than three sharps or flats, and a note more than four lines away from the staff.
- His own part he plays as it stands in the score. Each piano is the same for the one who plays it. A part of an orchestra can ask for a note that most instruments do not have, and then the page says so.
- The page offers a part with at least eight notes, four different ones, and at most two outside the easy notes. His own instrument comes first, then the voice with the tune (`lead` in `data/scores/index.json`), then the others as they stand in the score.
- When a part does not lie well as a whole, the page offers the segments in which it does.
- The numbers are ours. Only a player can say that a part is good to play.

**What he reads.** One line of single notes (`lineOf()`): of a chord the highest note, and the page says so. A trill is one note, and the small notes before a note are not there. Words and hairpins have no room. A note that had its sharp or flat from another note of its bar, which is not in this line, gets one of its own. When a segment begins while a note is held, this note begins there as a new one. The bars have the numbers of the score, and an upbeat is bar 0 for the program and "The upbeat" on the page. In a line of short notes one bar may fill the whole line (`dense` of `arranged()`), and two notes that stand close together get smaller letters than the rest. A slur that goes through a letter has a gap there. The part is read one time from the left to the right, so a score for this room has no repeat signs: write the bars out.

**What sounds.** The voice whose part he takes rests. A drum has no tones, so it beats the rhythm of a voice, and this voice goes on. A kit of several drums is no part. When nobody else plays, the MetroGnome clicks on, more softly than in the count. Who else rests is in [SOUND.md](SOUND.md#the-judge). When the band goes to another key, a note that is too low for one of its instruments goes up an octave. Only a note that is too high makes him rest until the next breath.

### The pieces and their levels

The list "Piece" has four levels, with the names of the steps in "Learn": first weeks, first year, years 2 to 5, and long-term. "Which level is for you?" below the choices opens one line for each of them, which says who belongs there, and its pieces with what one must be able to play. A level is a hint and no exam. `listed()` in `src/scenes/practice/pieces.js` decides what stands there:

- Each piece of `data/band/` and each piece of the Stage with a `level`. Those of the Stage stand behind the others of their level.
- A piece with `"draft": true` stands in no list, in no search, in no "Next" and not in `SOURCES.md`, and the device does not keep it as the last choice. Its address opens it, and while it is open its own list shows it. A piece is a draft until a person has played it. To make it public, take the field away and run `node tools/search.mjs` and `node tools/sources.mjs`. Nothing else is needed, and `pieces.test.mjs` says if something is.
- The piece of the Stage or the study with which the visitor came stays on top.

**A small score.** A new piece of `data/band/` is one file with a few players, and it goes the same way as a part of the Stage. These things are different, because it is about its tune:

- The tune (`lead`) comes first, also for who plays another instrument of the piece. His own part is the second choice. The list says "My notes", and names the instrument of the score behind "The tune", so that no recorder player thinks that he must take a clarinet.
- In the first two levels the whole band goes to the key in which the instrument of the visitor begins (`homeOf()` in `band.js`): B flat for a clarinet, D for a violin, C for a piano. Each saxophone begins on the G that he reads, because from C to D nearly all fingers change at once. The page says the key. The tune also stays in the octave of his first scale: when it goes too low there for a tin whistle or a ukulele, the band takes the next key that has room, and the tune does not jump up an octave. In the other two levels the table of costs decides.
- A place can have a name for who plays this voice: "You lead", and "You follow".

**An answer of his own.** In the second half of the three-note blues the saxophone asks, and the visitor can answer with any notes. `answers` has these bars. An answer stands there that he can copy. The judge gets none of these notes, and nothing that sounds there goes to him (`toJudge()`, `sifted()`). No ring and no sign stands there, and after the piece there is a thank-you in the place of a number.

**"Warm up first"** is one line above "Listen to me". `warm()` writes five exercises for this instrument and the level of the piece: long notes, a scale, a broken chord, smooth and short, and soft, loud and soft. They begin on the first note of his first scale, and go up a fifth, an octave, an octave and a fifth, or two octaves. Each one fits into the breath of a beginner at the slow tempo. In the last one the page shows the pitch only, because nobody knows if a phone hears loud and soft as they are. After it, "Next" goes back to the piece. A drum has no warm-up.

**"Practice it"** stands beside "Play it" in "Learn" at each study with one line of tones, for who plays an instrument of this room. Nobody else plays, and the MetroGnome clicks. Most studies have no commas, so `breathing()` writes them for winds and singers: at a bar line or after a long note, before the air ends, and never under a slur, because the studies ask for one breath for each slur. A study with chords, with two hands or for drums keeps the old button, which opens the MetroGnome alone.

The text "How it works" says what this room cannot teach: chords with two hands, and the rolls of a drum.

The conducting game:

| File | What it does |
| --- | --- |
| `src/core/hand.js` | Finds the beats in the movement of a finger or a mouse: the lowest point, where the movement turns up. Plain arithmetic, tested in Node |
| `src/core/following.js` | The players who follow the hand: `written(score)` gives the beats, and `Players` says where the music is at each second. Plain arithmetic, tested in Node |
| `src/core/review.js` | Which groups need a sign, how loud the hand is beside the wish of the composer, how the visitor has beaten (`ways`), and the review at the end. Plain arithmetic, tested in Node |
| `src/scenes/practice/levels.js` | The levels, their pieces, and the addresses |
| `src/scenes/practice/conduct.js` | The room |
| `src/scenes/practice/hall.js` | The ensemble in its seats, with the musicians of `src/scenes/stage.js`. It builds one kind of musician after the other and lets the page answer in between, because a phone needs more than two seconds for all |
| `src/scenes/practice/pad.js` | The glass over the drawing: it reads the hand and draws its way, above the MetroGnome, so that one sees him, the beat and the players |
| `src/scenes/practice/desk.js` | The strip above the printed notes: the tempo, the loudness, the beats and the bar |

- `practice-conduct-4-munich-1910` opens level 4 with that piece, `practice-conduct-4` with its first piece, and `practice-conduct-munich-1910` the free mode.
- A place in the music is a number of beats: 3.5 is the middle of the fourth beat, and a number below 0 is in the count before the first note.
- The players do not wait for a beat: they expect it. `led()` in [SOUND.md](SOUND.md) plays what they decide.
- They play for the ear of the visitor, so `led()` gets the measured delay as `late`. Without it, a hand on a device that is 300 ms late hears the music 300 ms after its beat, waits for it, and becomes slower and slower.
- `Players` measures how much the beats of this hand usually change from one to the next (`rough`). A difference of that size is trembling, and the players take over only a small part of it. A second difference in the same direction counts more. A difference of 4.5 times that size is a new tempo, and they take it from this one beat.
- What they do is heard only after the sound that is final already. So a jump to a new tempo is answered one or two beats after the first beat that shows it. A pause of more than 2.6 beats is no new tempo.
- A drawn beat has its place in the bar, so after a jump the players keep the count of the hand when they can meet it within four beats. If not, they take the beat of the music that they reach first. `tap = true` is for a level in which a touch is a beat for sure. A tap does not say which beat of the bar it is, so there they always take the first one. A drawn beat that takes as long as two can be a beat that nobody saw, so half the tempo counts only with the second one. A tap is always seen, so there it counts at once.
- Two touches within a third of a beat are one beat, until the next one comes as soon. The players go up to 3 times faster than the page proposes. Beyond that, or when the visitor gives two taps for each beat in the count-in, two taps are one beat. One hurried tap at the beginning does not count as that.
- The review compares each beat with those around it (`ways()`), so a new tempo is no fault, at once or slowly. It must also not count a beat as missing that the visitor has given.
- The numbers in `hand.js` and `following.js` come from trials with hands that change by 3, 6 and 10 percent from beat to beat, that hurry and slow down, that jump to half or to 2.6 times the tempo, that are late, that are suddenly small, and that leave out or repeat a beat. Run the tests of both files after you change one.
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
