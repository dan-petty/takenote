# Sound

Each sound says what it is: **a recording**, with its source and license, or **calculated**, with the model and the measures behind it. The page never calls a calculated sound "the sound of a serpent". It says "calculated from a tube of 2.4 m".

`data/sounds.json` has one entry for each instrument id. The tool writes this file: `python tools/sound/build.py --merge` joins the manifests `tools/sound/<group>.json`.

## Recordings

```json
{
  "sources": { "vsco": { "title": "VSCO 2 Community Edition", "publisher": "Versilian Studios", "url": "https://github.com/sgossner/VSCO-2-CE", "license": "CC0 1.0" } },
  "items": {
    "violin": {
      "source": "vsco", "what": "Solo violin with vibrato", "kind": "hold", "base": "https://raw.githubusercontent.com/...",
      "notes": { "55": "LLVln_ArcoVib_G3_f.wav", "69": "LLVln_ArcoVib_A4_f.wav" }
    }
  }
}
```

- `notes`: the MIDI number that **sounds**, and the file. File names are often one octave wrong. The tool measures the pitch of each file and refuses a wrong one.
- A note in a longer recording: `"C2B2.aiff#t=12.3,15.8"` cuts the piece from 12.3 to 15.8 seconds.
- A sung note with vibrato: `"a.wav#t=5.62,7.35&loop=.42,.98&cents=-14"` also names the loop in the piece, over whole waves of the vibrato, and the mean pitch. Say in `checked` how you measured it. `"a.wav#cents=12"` corrects the pitch of any file: the tool measures only a short part, and a note can move after that.
- One file in a large zip: `"https://.../archive.zip!/folder/a.wav"`. The server must send pieces (HTTP range).
- Voices together: `["bass 60", "tenor 60"]` mixes notes that are already built. The match of the loop is low there, because the voices do not move together: check the loudness over the cross-fade instead.
- One note each 3 to 4 semitones, 6 to 12 for each instrument. A shift of more than 3 semitones changes the character of the sound.
- `kind`: `hold` (a loop goes on while the key is down), `ring` (it dies away by itself; add `"damped": true` if it stops with the key, as on a piano), `hit` (no pitch, played as it is; the numbers are those of the pads).
- `what`: what one hears, in a few words: the instrument, how it is played, the player or the maker if the source tells.
- `sec`, `fade` (the longest cross-fade in the loop, .25 s; the tool takes a shorter one when the pitch moves and the loudness gets a hole there), `even` (0 to 1, how much of a slow swell goes away), `gain` (1 is normal; it needs no new build, only `--merge`), `release` (seconds), `lufs` (loudness, normally -20), `checked`: why the pitch cannot be measured (bells, timpani), and how you made sure.
- License: CC0 or public domain first, then CC BY with the credit in `sources`, then a clear written permission. Never a source that forbids samples. A piece cut from a CC BY-SA file stays under CC BY-SA: `sources` must name that license, and the MIT license of the code does not cover it.

```sh
uv venv .local/venv && uv pip install --python .local/venv/bin/python numpy soundfile
KEEP=1 .local/venv/bin/python tools/sound/build.py bowed-and-plucked violin   # one instrument, or one note of it: violin:69. KEEP=1 keeps the originals in .local/sound-cache
.local/venv/bin/python tools/sound/build.py --merge
```

A loop match below .95 can be heard as a pulse. Take another file, another `sec`, or no loop. After the encoder the tool moves the loop to the place where its step is smallest: a step is a tick at each turn.

The page plays each instrument at a loudness of -20 to -14 LUFS in its loudest 400 ms, so nobody jumps when the instrument changes.

## Calculated sounds

```json
"theremin": { "recipe": "theremin", "with": { "partials": [1, 0.4, 0.2] }, "what": "Calculated: the difference of two high oscillators", "basis": "One sentence on the model and the measures, for the visitor.", "source": "wiki-theremin" }
```

A model that shows only one part of an instrument, such as a valve or a pipe, takes the sound of the whole instrument: `"piston-valve": { "as": "trumpet", "what": "You hear a trumpet" }`. The text must say what one hears. These entries are in `tools/sound/parts.json`.

`recipes` in `src/sound/recipes.js` has a function for each name:

```js
/** c: AudioContext or OfflineAudioContext. Returns end(when), which gives the seconds until it is quiet. */
theremin(c, out, { note, hz, at, force, ...with }) => when => seconds
```

- Electronic instruments use nodes of the browser: they are close to the real circuit, so this is their true way.
- Models of strings and tubes fill a `Float32Array` with plain arithmetic, in a function without browser code: `string({ hz, rate, seconds, ... }) => { data, loop }`. Then Node can test the pitch. `played()` plays the result. A note must be ready in less than 30 ms.
- The parameters are real measures where possible: string length, place of the pluck, bore, tube length.
- No random clicks, no note louder than a recording (about -20 LUFS), nothing that sounds on after `end`.
- A filter that rings on after a short pulse needs `awake()` at its input: a browser may stop a filter whose input is silent, and only a live context shows it. Test such a sound with `app.sound.play`, not only in an `OfflineAudioContext`.

## A piece of music

`perform(events, sound, { from, speed, on, off, end, hears })` in `src/sound/perform.js` plays a list of notes: `{ id, note, start, dur, force }`. The scores and the stage use it. The clock of the sound card gives the time.

A phone cannot play forty voices at once. Firefox needs about nine times as much work for a voice that plays at another pitch than its recording, and each calculated note stops the page while it is made. So the player mixes the piece ahead of time:

| File | What it does |
| --- | --- |
| `src/sound/tape.js` | Mixes notes into one line of samples: pitch, loop, tone, fade. Plain arithmetic, tested in Node |
| `src/sound/mixer.js` | The worker. It has the recordings and calculates the calculated notes |
| `src/sound/ahead.js` | Sends the notes to the worker, and plays its pieces of half a second one after the other. Up to 6 seconds are ready ahead |

- `heard()` in `player.js` and `parts()` in `acoustic.js` say how a note sounds. The live way and the tape both use them, so both sound the same.
- What needs nodes of the browser (synthesizers) and drones that go on from note to note stay live: the player gets them one by one.
- Fill an `AudioBuffer` before you give it to a source. Firefox takes the samples at that moment, and what comes later is silent.
- Without a worker the page mixes by itself. When the first seconds take more than 9 seconds, all notes are played one by one.
