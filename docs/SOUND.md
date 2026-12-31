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

`perform(events, sound, { from, speed, on, off, change, end, hears, bars, free, place })` in `src/sound/perform.js` plays a list of notes: `{ id, note, start, dur, force, voice, slur }`. The scores and the stage use it. The clock of the sound card gives the time.

| Option | What it does | Without it |
| --- | --- | --- |
| `on`, `off` | The visitor hears the note begin and end now | |
| `change` | Comes once in a picture, after all `on` and `off` | |
| `end` | The last note is over. The room still rings | |
| `bars`, `free: true` | The players shape the music | All notes come as written |
| `place` | `placesOf(voices, ensemble)`: the room and the seat of each voice | The instruments sit side by side |

A game that counts the beat must not set `free`.

A phone cannot play forty voices at once. Firefox needs about nine times as much work for a voice that plays at another pitch than its recording, and each calculated note stops the page while it is made. So the player mixes the piece ahead of time:

| File | What it does |
| --- | --- |
| `src/sound/express.js` | Small changes of time, length and force. Pure arithmetic |
| `src/sound/places.js` | The room, and the place and the number of the players of each voice |
| `src/sound/shape.js` | How each family begins, ends and binds its notes |
| `src/sound/ahead.js` | Sends the notes to the worker, and plays its pieces of half a second one after the other. Up to 6 seconds are ready ahead |
| `src/sound/mixer.js` | The worker. It has the recordings, calculates the calculated notes, and chooses the sound of each player |
| `src/sound/tape.js` | Mixes notes into two lines of samples, left and right |
| `src/sound/sinc.js` | Reads a sound between its samples |
| `src/sound/room.js` | The room |
| `src/sound/level.js` | The loudness of a piece, and the limiter |
| `src/sound/clock.js` | When one hears what the page plays |

- What needs nodes of the browser (synthesizers) and drones that go on from note to note stay live: the player gets them one by one, at an exact time and with the gain of the tape.
- Fill an `AudioBuffer` before you give it to a source. Firefox takes the samples at that moment, and what comes later is silent.
- Without a worker the page mixes by itself. When the worker gives no answer for 9 seconds, all notes are played one by one.
- The tape is made in blocks of 256 samples. So each size of its pieces gives the same tape.

### Clean

- **Pitch.** 14 samples and a sinc under a Kaiser window make each new sample. The error is 84 dB below the tone up to 12 kHz. When the pitch goes up, the cut goes down. The worker converts each pair of recording and pitch once and keeps it (at most 48 MB).
- **Loudness.** The worker adds the power of all notes before it mixes, and sets one gain for the piece: -16.5 LUFS, as BS.1770 measures it. A stroke or a chord that is too high gets lower itself. So the limiter has work in few pieces. It sees .3 seconds ahead and moves slowly. No peak is above -1.2 dB, also between the samples.
- **Keys.** Notes that the visitor plays together share the room below full scale, see `share()` in `player.js`. The compressor at the end is only a guard: its threshold is -1 dB.
- **Loops.** `even()` takes a slow swell out of a loop, because a loop repeats it. A change of .5 dB stays. A loop at another pitch has a cross-fade of 10 ms at its end.
- **Time.** The music counts from the stroke of a recording and not from its first sample: `hit()` finds it.

### Alive

- **Start and end.** Held notes begin in 10 to 60 ms and end in 120 to 400 ms. It depends on the family, the force and the length. Plucked and struck notes keep their attack.
- **Bound notes.** When the score has a slur, two notes cross in 30 to 70 ms, and the new one begins behind its attack. Voices, bows and trombones also slide a little. In a score without slurs, notes that touch each other bind for a shorter time.
- **Sections.** Two to four players stand for a section. They differ a little in time, pitch, tone and place. Together they are as loud as one.
- **The same note again** takes the next recording or another pitch correction, another tone and another start point.
- **Expression.** The rules are from the KTH rule system for musical performance. We read [A. Friberg, R. Bresin and J. Sundberg, Overview of the KTH rule system for musical performance, 2006](https://continuum-hypothesis.com/music/kth.pdf), and for the last bars [H. Honing, The final ritard, 2003](https://www.mcg.uva.nl/mmm-2003/papers/mmm-63.pdf), which gives the formula of Friberg and Sundberg (1999). The amounts are our own and small:

| Rule | What it does here |
| --- | --- |
| Phrase arch | The tempo goes up and down by 1.5 % over four bars, the force by 1.1 dB over a phrase |
| Final ritardando | The tempo falls to .74 at the last note, as a runner stops |
| High loud | 1.2 dB louder for each octave |
| Duration contrast | A short note between long ones comes up to 11 ms late |
| Repetition articulation | A gap of 15 to 60 ms before the same note |
| Punctuation | A breath of up to 90 ms at the end of a phrase |
| Noise | Up to 4 ms, the same each time |

One note moves at most 15 ms against the others. The curve of the tempo is the same for all players, and `back()` gives the time in the score, so the drawing does not drift. Machines, drums alone and the pieces for dancing stay on the beat.

### The room

The room has six early echoes for each ear and a net of eight delays (a feedback delay network). Its cost is the same for one voice and for eighty. Players at the back have a little more of it. Notes that the visitor plays have no room. The values are our choice:

| Room | Fades by 60 dB in | For |
| --- | --- | --- |
| `studio` | .35 s | Rock, electronic instruments |
| `air` | .4 s | A band in the open air |
| `club` | .7 s | Jazz |
| `chamber` | .95 s | Few players |
| `theater` | 1.25 s | Opera |
| `hall` | 1.9 s | Orchestra |
| `church` | 2.8 s | Church music, organ, choir |

### What one sees

A light must come when the ear hears its note. The sound card is late by 10 to 50 ms, and wireless headphones by 100 to 300 ms. The picture is late too: a drawing is on the screen about one and a half pictures after it began. `Ear` in `clock.js` asks the browser for the time that leaves the loudspeaker. `perform()` tells `on()` and `off()` from `requestAnimationFrame`, in the picture that is nearest to the note.

- A drawing with its own loop calls `look()` at the start of each picture. Then the light is in the same picture. `time()` is the time in the score for this picture.
- Never use a timer or a count of pictures for what one sees. The timer of 40 ms only hands over the live notes.
