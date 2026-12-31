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
| `side` | The element for the text panel at the right. Fill it with `el()`, `tag()`, `button()`, `cite()` from `src/core/notes.js`. Boxes with text need the id `part-panel` for their look; lists that open one row at a time come from `src/core/rows.js` |
| `arg`, `setArg(a)` | What the scene shows, from the address `#scene-style-arg`. `setArg` changes the address without a new page. Use only small letters, digits, hyphens and points in it. A visitor can type anything there: look `arg` up in a list or a Map, and show something else if it is not there |
| `open({ scene, arg })` | Goes to another page. The way back stays |
| `rebuild(content)` | Shows a new drawing in place of this one. `refresh()`: the labels of this one changed |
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
| `tick(dt, time)` | In each frame. Change the drawing, then call `eng.touch()`, or `eng.tune()` when only colors are new. Without a change do not call it: a still page must cost nothing |
| `rests` | `true` for a drawing in which nothing moves by itself, also no line. The page then draws only after `eng.touch()`, `eng.tune()` or a move of the camera |
| `keys` | `{ id, range: [low, high, middle], pads }`: shows the keyboard for the instrument `id`. Then `note(n, on, force)` is called for each key |
| `credits` | `[{ what, text, url }]`: the sources of the page |
| `point(d)`, `hint(d)`, `choose(d)`, `click()` | The pointer is on a thing; a word for it; a click on it; Escape. `rowsOf()` makes them for a list |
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
