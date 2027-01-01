# Models

TakeNote has two models of an instrument:

- **The full model**, `src/instruments/<id>.js`. It comes apart, it moves when it plays, and the Workshop shows it. `violin.js` is the example.
- **The small model**, in `src/instruments/small/<group>.js`. It has real dimensions and few details. The Stage, the field, the range and the World use it. The instruments of the regions stand in `small/world-<kind>.js`, and the Stage does not load these files while no ensemble needs them: `smalls(ids)`.

A mechanism, such as `piano-action`, is a full model of one small thing.

## Rules for both

- **Units are meters.** `y` is up. Write measures in millimeters with `mm()` and use real ones. Name the source of the measures in the parts file.
- **The shape must be recognizable at first sight, also as a small line drawing.** Look at photos and drawings before you start. Get the silhouette and the proportions right first, then the details that a player would miss.
- **Each mesh has a material** from `M` in `src/core/materials.js`. The styles turn it into tone, hatching and color. `shade(M.brass, -.1)` makes it a little darker. `soft(M.paint, 'wool')` is cloth in the same color, without gloss: `wool`, `worn` or `hair`, see [STYLES.md](STYLES.md#materials). If people see cloth, leather or hair from near, give its geometry the attribute `aNap`: for each point its place on the thing in meters, which never changes when the thing bends. Along hair it is ten times shorter, so the spots become lines. `napped()` in `build/gnome.js` does it.
- **Line drawing decides.** The page draws a line where the piece, the normal or the depth changes. Two pieces that touch need different meshes to get a line between them. A smooth surface needs smooth normals: `skin`, `pipe` and `revolve` make them. Avoid faces that lie in the same plane and z-fight: lift one by 0.3 mm or more.
- **Never put text or a logo on a model**, and no name of a maker.
- Import only from `src/core/` and `src/instruments/build/`. Helpers: `src/core/kit.js` (box, cyl, ball, ring, slab, extrude, washer, revolve, tube, bar, helix, many, weld, group, at, turn), `src/instruments/build/shapes.js` (skin, plate, ribbon, spot, pipe with a changing bore and a wall, frames, smooth, arc, curve, long, facets for flat faces with sharp edges, beams for many straight pieces in one mesh).
- Many equal pieces (keys, screws, tuning pins, tines) go into one `many()` when they do not move alone.

## The full model

```js
// Violin, after the usual full size of today. Measures in millimeters.
export const meta = { id: 'violin', name: 'Violin', caption: 'One or two short sentences under the title.', view: {} };
export default k => Object.assign(k.assembly({ id: 'violin', name: meta.name, parts, dims: [w, h, d] }), { play });
```

`k` is the kit. One part is `{ name, note, node, at: [x, y, z], explode, on?, call? }`:

- `name`: one to three words, unique. `note`: one short sentence that says what the part does.
- `explode`: the offset when the instrument is apart, or a list of offsets as a path with elbows. The dashed lines follow it.
- A copy of a mesh needs its own hints, `mesh(geometry, { ...hints })`. Copies that share one `userData` object get the same number, and then labels and lines between them vanish.
- `call: false`: no label, for small things that belong to another part. Give it the same `n`.
- 8 to 18 labeled parts are good. Group equal small things into one part, such as "Pegs" or "Tuning pins".

**Apart, it must explain the instrument.** Pull the parts along the axis on which they are assembled. Each part must be easy to see from the usual view (from the front right, 35 degrees above): the tool demands that 30 percent of each part is free. Inner parts count most: the sound post, the pads, the valve with its holes, the reed, the hammer, the coil. Keep the spread moderate, because the drawing gets smaller when the parts fly far. Long thin instruments lie along the x axis or diagonally, not away from the viewer.

**Rest position.** The model stands or lies as you would find it on a table, a stand or the floor, with its best side to the usual view, and near the origin.

**At most 60,000 triangles**, and less than one second to build.

### Play

`play` makes it an instrument. It explains with the true mechanism why this note has this pitch.

```js
const play = {
  low: midi('G3'), high: midi('A7'), middle: midi('A4'),      // sounding pitch. middle: where the keyboard opens
  act(note, t) {},   // moves the parts: t seconds after the note began. act(null, 0) puts all back to rest
  wave(note) {},     // what swings: [{ on: 'Strings', kind: 'string', k: 1, pts: [[x, y, z], ...], dir: [1, 0, 0], size: .014 }]
  rings: note => ['Ride cymbal'], // instead of a wave: the parts that sound, by name
  say(note) {},      // one or two short sentences with true numbers for this note
};
```

- `act`: fingers and keys by the true fingering, valves, slide, hammer, bow. Fast movements happen in the first 0.1 to 0.2 seconds; slow or repeated ones go on while the note lasts. Create no objects in `act`: it runs in each frame. It must work for each `t`, also when frames are left out.
- `wave`: the pieces in their order, each on the part named in `on`, in the space of the closed instrument. `kind`: `string` (rests at both ends), `open` (a tube that is open at both ends), `closed` (a tube with one closed end, which is the first point) or `bar` (a free bar). `k`: the number of the partial. A flute shows its wave from the mouth hole to the first open hole; a trumpet through its valve loops when the valves are down. `size` is exaggerated so that one can see it: about 5 percent of the length for a string, a little more than the bore for a tube. Return `[]` or leave `wave` out when nothing useful swings. A drum head, a plate or a bell can move its own mesh in `act`, greatly exaggerated; `head()` in `src/core/music.js` has the shapes.
- What sounds gets the color of sound. For a straight string with a wave only that string gets it, and its twin beside it. In a row of many pipes, bars or reeds, give the wave `one: true`: then only the body around the middle of the wave gets it. Without that, the whole part `on` gets it, as with the tube of a trumpet. `rings` names the parts for a cymbal, a drum or a speaker that shows no wave.
- `say`: "Valves 1 and 3: the tube grows from 148 to 192 cm. It sounds its 3rd partial." The numbers come from `src/core/music.js` and from measured tables, not from a guess.
- **Pads**, for an instrument without a scale: `pads: [{ note: 36, name: 'Bass drum' }]`, with `low` and `high` as the smallest and largest of these numbers. Use the numbers of General MIDI, because electronic drums send them: 35/36 bass drum, 37 side stick, 38 snare, 41 to 50 toms, 42 closed hi-hat, 44 pedal hi-hat, 46 open hi-hat, 49/57 crash, 51 ride, 53 ride bell, 54 tambourine, 56 cowbell, 60/61 bongos, 62 to 64 congas, 65/66 timbales, 69 cabasa, 70 maracas, 73/74 guiro, 75 claves, 76/77 woodblocks, 80/81 triangle.

### The texts: `data/parts/<id>.json`

```json
{
  "id": "violin",
  "asOf": "2026-12-30",
  "parts": {
    "Sound post": {
      "why": "One or two sentences: why it is there and what would go wrong without it.",
      "ref": 0,
      "fact": { "text": "One surprising, true fact about this part.", "ref": 1 }
    }
  },
  "refs": [{ "title": "Page title", "publisher": "Who published it", "url": "https://...", "read": "2026-12-30" }]
}
```

The keys are the names of the parts. The rules for facts in [DATA.md](DATA.md) apply. `node tools/check.mjs data/parts/violin.json` tests the file.

## The small model

```js
export default {
  violin: { make: k => group, hold: { how: 'sit', at: [x, y, z], turn: [rx, ry, rz], hands: [right, left], elbows } },
};
```

- `make(k)` returns the instrument in its real size. It stands upright on `y = 0`, over the middle of `x = 0, z = 0`, and shows its front to `+z`. Aim at 2,500 triangles, in 3 to 25 meshes. `tools/look.mjs` refuses more than 4,000. Leave out what one cannot see from five meters.
- `hold` places it in the hands of the player. `how`: `sit`, `stand`, `floor` (on the ground with crossed legs) or `none` (nobody plays it there, such as a church bell). `turn` is applied first, then `at`. `hands` are the points where the hands are, and a missing hand hangs down. `elbows`: where each elbow points. The mouthpiece must meet the mouth. A device on a table gets a simple table in `make`. The wooden figure of the scene "Learn" takes its posture from the same `hold` (see [PLAY.md](PLAY.md)).
- `bench: true` in `hold`: the instrument has its own bench, and the body of the player begins on it.
- `foot` in `hold`: the height of a stool under the left foot, for a guitar on the left thigh.
- Sticks and mallets belong to the hands. Mark their object with `inHand()`: then `smallOf()` leaves them out when nobody plays.

### The player

`person()` in `src/instruments/build/player.js` makes a piece like one of a board game, 1.72 m tall. It is one turned body with a round head, and each arm is one bent tube with a small ball as its hand. It has no legs, no chair and no face, because one looks at the instrument. **Keep it that simple.**

- It looks to `+z`, so its right hand is at `-x`. `BODY` has the mouth, the shoulders and the hands at rest. A player who sits is a lower piece that also begins on the floor.
- An arm reaches 0.59 m from the shoulder. Let no part of the instrument go through the head, the body or an arm, and let no hand hang in the air. A mouthpiece may go into the head by about 1 cm.
- The Stage gives each player the one sign of the year, from `dressOf()`: a ruff, a wide coat with a collar, or only a collar. Do not put clothes in a model.
- `holding()` finds `turn`, `at` and the hands from points of the instrument: say which point is where in the room, and which points the hands touch. `beside()` gives the place of a stick or a stool that stands in the room.
- A voice has no body of its own, so its model is the singer, and `how` is `none`. The singers in `small/voice.js` are pieces of one set. A high voice is light and a low voice is dark. The height, the foot and one ring show the rest.

## Look at it

```sh
node tools/look.mjs violin                # .local/looks/violin.png: closed, apart with numbers, from the front, from above
node tools/look.mjs violin --note=E5      # while it plays
node tools/look.mjs violin x.png --only="Bridge,Strings" --az=200
node tools/look.mjs small/bowed           # all small models of a group, each alone and with its player
```

It needs no browser and takes a few seconds. It also tests the model, and it must end with "No faults." At the end, look at the page itself, in one light and one dark style:

```sh
SIZE=820x560 PX=6e5 node tools/cam.mjs .local/shots violin 'scene=workshop&arg=violin&style=copper&explode=0&ui=0' violin-open 'scene=workshop&arg=violin&style=panel&explode=.8&ui=0'
```
