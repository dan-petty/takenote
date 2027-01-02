# Sound

Each sound says what it is: **a recording**, with its source and license, or **calculated**, with the model and the measures behind it. The page never calls a calculated sound "the sound of a serpent". It says "calculated from a tube of 2.4 m".

`data/sounds.json` has one entry for each instrument id, and `data/sounds-world.json` the same for the regional instruments of the world. The player asks for the second file when the first one does not know the instrument. The tool writes both: `python tools/sound/build.py --merge` joins the manifests `tools/sound/<group>.json`, and those with the name `world-<group>.json` make the list of the world.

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
- `&db=-1.5` makes one note softer. A tone with a high peak, such as that of a toy piano, cannot be as loud as the others, so its neighbors must come down. Play all keys one after the other: where the recording changes, a step of more than 2 dB is easy to hear.
- `&after=.02` adds silence after the end of a `ring` or a `hit`, for a file where one hears the encoder there.
- `&up=5` plays a file 5 half steps higher, for an instrument that has the same form and is smaller. The whole sound is faster, also its start and its breath. Say in `what` from which instrument it is borrowed.
- A note that is too short for a loop: `"a.ogg#t=.47,.8;13.6,14.2;1.3,1.5"` with the key `clean`. The first piece has the start of the note. The others are steady parts of the same note, from other places or from the first piece itself. The tool tunes them all to the key, and lays the steady parts behind each other until the note is long enough. Take steady parts of .15 seconds or more, without vibrato. The match of the worst joint should be above .9. Say in `what` that the note was made longer.
- `clean` (0 to 1) also turns down what lies between the partials of a note: other strings that still ring, the room, breath. It is the share that stays, for example .25.
- A bowed note from a piece of music, with the key `woven`: the first piece has the start of the note, and the others are more bows of the same note. The tool brings all of them to one pitch, joins them so that no partial is lost, and lets them go round. Each bow keeps its own movement, so the note stays alive. Take bows of .3 seconds or more, and three or more of them for each note. `clean` is needed too. `keep` (0 to 1, normally 1) is the share of the movement in the pitch that stays, `calm` (normally .6) the share of the swell that goes away, and `joint` (normally .2) the seconds from one bow to the next. `"14.2,15.1,58"` is a piece that was played on the nearby key 58. Say in `what` that the notes were joined.
- The sound of a video (`.webm`) needs `ffmpeg`. Nothing else does.
- One file in a large zip: `"https://.../archive.zip!/folder/a.wav"`. The server must send pieces (HTTP range). Write a `#` in the name of a file as `%23`: after a `#` the tool reads the piece of the recording.
- `low`: takes away rumble below this pitch in hertz, for example 30, and a middle line that is not at zero. For one note only: `"a.wav#t=1,3&low=30"`. Choose a value well below the note.
- Voices together: `["bass 60", "tenor 60"]` mixes notes that are already built. The match of the loop is low there, because the voices do not move together: check the loudness over the cross-fade instead.
- One note each 3 to 4 semitones, 6 to 12 for each instrument. A shift of more than 3 semitones changes the character of the sound.
- `kind`: `hold` (a loop goes on while the key is down), `ring` (it dies away by itself; add `"damped": true` if it stops with the key, as on a piano), `hit` (no pitch, played as it is; the numbers are those of the pads).
- `pads`, for `hit` with more than one recording, and for a calculated drum or rattle with more than one stroke: `[[36, "Long kick"], [46, "Open hi-hat"]]`. The page of the instrument shows a field with this name for each one, and "Hear it" plays them in this order. The usual stroke comes first. Without a field nobody can hear the recording.
- `as`: the same recordings as another instrument, for a second sound of it: `"blues-harmonica": { "as": "harmonica", "amp": true }`. Only `what`, `basis`, `gain` and `amp` are its own. With `amp` the page plays the recordings through the microphone and the amplifier of `amp.js`.
- `files` instead of `notes`, for sounds that a tool of their own has made: `{ "1": "tale/knock.mp3" }`, from `assets/sound/`. `build.py` only puts them into `data/sounds.json`.
- `what`: what one hears, in a few words: the instrument, how it is played, the player or the maker if the source tells.
- `sec`, `fade` (the longest cross-fade in the loop, .25 s; the tool takes a shorter one when the pitch moves and the loudness gets a hole there), `even` (0 to 1, how much of a slow swell goes away), `gain` (1 is normal; it needs no new build, only `--merge`), `release` (seconds), `lufs` (loudness, normally -20), `pack` (0 to 1, normally .6: how hard the MP3 is packed; .45 for a low string, because at .6 one hears more noise between its partials), `checked`: why the pitch cannot be measured (bells, timpani), and how you made sure.
- A recording is not always better. Compare it by ear with the sound that is there, and hide which is which. In such a comparison the calculated sound was better for the archtop guitar, combo organ, electric guitar, electric violin, English horn, flugelhorn, harmonium, roto-toms, sheng, thunder sheet, tin whistle and twelve-string guitar. Compare again before you give one of these a recording.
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
- Models of strings and tubes fill a `Float32Array` with plain arithmetic, in a function without browser code: `string({ hz, rate, seconds, ... }) => { data, loop }`. Then Node can test the pitch. `played()` plays the result. A note must be ready in less than 30 ms. Those of the world may need longer, because a worker makes them: see below.
- The parameters are real measures where possible: string length, place of the pluck, bore, tube length.
- A gate has its first value before its first event, and a fade is a sound of its own: use `src/sound/gate.js`. Do not write a fade into a gain at `currentTime`: Firefox reads it some milliseconds late, the gain jumps into the middle of the fade, and one hears a click. `node tools/sound/clicks.mjs firefox --ids=violin` looks for such steps at the start, at the end and in the loop.
- Chromium gives the sound out of a `WaveShaper` with `oversample` 3 to 4 ms late. An envelope that opens at once is then half open when the sound comes, and the note begins with a click. In `electric.js` make the `vca()` after the `shape()`: it waits. A filter behind a shaper opens with `sweep()`: Firefox moves a filter only every 3 ms, so a fast one is open before the sound comes. A test checks each instrument.
- A converter of few bits makes a soft tail silent too early. In a drum machine such as the TR-909 the sound falls behind the converter: use `falling()`.
- What sounds electric can be measured: harmonics that all lie on one smooth curve and never move, and no noise between them. In recordings of reed pipes and fiddles each harmonic moves by 3 to 4 dB in a held note. In recordings of plucked strings the partials lie 6 to 10 dB off the curve. `near()` in `world-air.js`, `stirred()` in `world-strings-2.js` and `hill` in a body do this. Compare with a real recording, for there are exceptions: a mouth organ hardly moves, and a santur is bright.
- No random clicks, no note louder than a recording (about -20 LUFS), nothing that sounds on after `end`.
- A filter that rings on after a short pulse needs `awake()` at its input: a browser may stop a filter whose input is silent, and only a live context shows it. Test such a sound with `app.sound.play`, not only in an `OfflineAudioContext`.

### Instruments of the whole world

On its own page an instrument of a living tradition gets single notes and single strokes only. No words on a talking drum, no signal, no melody and no ritual music.

In a piece of the page it can play a tune, with this rule: a tune of a tradition may play when its author or people of that tradition published it for everybody, or when it is a song of schools and streets. Music of worship, of initiation, of mourning, praise of a family, and signals of a drum do not play. No tune comes from a field recording. Where the five lines show less than the players do, the record of the piece says so in `respect` ([DATA.md](DATA.md#the-record-of-a-piece)).

A near relative is never called the instrument itself: `what` names it. When there is no free recording, and no source gives the pitch, the instrument stays silent, and the page says why and where one can hear its players (`silent` in [DATA.md](DATA.md)).

| File | What it calculates |
| --- | --- |
| `world.js` | Nothing: it joins the others. `there()` in `recipes.js` gets it when the first of these sounds is to play, so no other page loads them |
| `world-air.js` | Flutes, reeds, mouth organs and long trumpets |
| `world-strings-1.js` | Plucked strings on a skin or a thin board, from the size and the weight of both. Also a likembe with an amplifier, a Chapman Stick and an Otamatone |
| `world-strings-2.js` | Fiddles, bows at the mouth, and lutes and zithers whose strings come in bundles, hum along, or bend |
| `world-struck.js` | Drums, bars, gongs, rattles, tubes that are struck or shaken, and the uhadi, a bow that is struck |
| `early.js`, `calculate.js` | No sound: they make the notes of the files above before a hand plays them, in a worker |
| `world-recorded-1.js` | Strings that touch the bridge while they swing, and a bow that wakes other strings |

- A fiddle is a sawtooth that goes through a filter of its body. Where a free recording exists, the filter was measured there. No sound of the recording is in the result, and `basis` names the measure.
- What two of these files need is in `tone.js`, `sinc.js` or `strings.js`. Look there first: `smooth`, `keyOf`, `nearest`, `shut`, `bent`, `MADE`.
- `tones` in `with`: `[[69, 43], [71, 6]]` are the only notes that the instrument has, as key and cents. The recipe plays the nearest one. The recipes of `world-air.js`, `world-strings-1.js` and `world-recorded-1.js` know it. In `world-struck.js` the same name means the partials of a bar or a bowl.
- `recipe()` in `acoustic.js` keeps these names in `with` for itself: `at`, `force`, `free`, `release`, `answers`, `hum`, `buzz`. A voice sees `force` only in a few steps, and the others not at all. So give a number of your own another name.
- A note of the world needs 25 ms on a fast computer, the slowest one 100 ms, and a phone four times as long. So the page never calculates it while somebody plays. `expect()` in `player.js` hears which keys are in reach. `early.js` gives these notes to the worker in `calculate.js`, one after the other, up to 5 million samples, and keeps them. On a page with a processor four times slower the notes of a scale then begin 7 to 9 ms after their keys. Before, it was 30 to 370 ms.
- Each note has three or four versions, and the worker makes only one of them ahead. When another one is its turn, the one that is there plays, and the worker makes the other one for the next time. So give a new voice the parameter `take`, and no values that change with each note.
- A new recipe that dies away belongs into `STRUCK` in `src/core/pace.js`. Otherwise the players hold it like a flute, and the instrument falls silent in the middle of a step. A test finds a recipe that was forgotten.

## A piece of music

`perform(events, sound, { from, speed, on, off, change, end, cut, hears, bars, free, place, late, lead, until, loud, strokes, blocks, spans, turn, take, echo })` in `src/sound/perform.js` plays a list of notes: `{ id, note, start, dur, force, voice, slur, bend, grow, sound, marks, accent, harp }`. `bend` is how many half steps a note lies beside its key. `sound` is another sound of the same instrument, and `marks`, `accent` and `harp` (the lowest note of a harmonica) say how the player plays the note: see [notes that change](#strings-that-answer-and-notes-that-change). `grow` is for a held note that gets louder or softer: `[[seconds after its start, how many times its force]]`, in a line from point to point. The scores, the stage and the range use it. The clock of the sound card gives the time.

| Option | What it does | Without it |
| --- | --- | --- |
| `on`, `off` | The visitor hears the note begin and end now | |
| `change` | Comes once in a picture, after all `on` and `off` | |
| `end` | The last note is over. The room still rings | |
| `cut` | The phone has stopped the music, for a call or with a button | `end` comes |
| `bars`, `free: true` | The players shape the music | All notes come as written |
| `place` | `placesOf(voices, ensemble)`: the room and the seat of each voice | The instruments sit side by side. In both cases the mixer balances them: see [Left and right](#left-and-right) |
| `late` | Seconds that this visitor hears the sound later than the browser says. The lights and `heard()` allow for them: see [The sound delay](SCENES.md#the-sound-delay) | 0 |
| `lead` | Seconds before the first note, for an upbeat. `time(true)` counts them too, and `time()` stands at the start until the first note | |
| `until` | It does not end before this second | It ends with the last note |
| `loud` | A gain for all notes, for players behind the visitor | 1 |
| `strokes` | Clicks of the MetroGnome, `{ role, start, gain }`, exact to the sample. Those of a count have a `start` before `from`, and `lead` must have room for them | |
| `blocks`, `spans`, `turn`, `take` | Some players, some segments, and a change while the music plays. They come from `begin()` of `src/core/leader.js`, see [A choice of the visitor](#a-choice-of-the-visitor) | The whole piece with everybody |
| `echo` | Gets what the loudspeaker plays, `(samples, second, rate)`, each half second as soon as it is mixed. See [The ear](#the-ear) | |
| `patience` | Milliseconds until the next recording must be there. While they arrive, the music waits for all of them | 6000, in the way for Firefox on Android 20000 |

The MetroGnome counts each piece in that he leads: `begin()` of `src/core/leader.js` gives `from`, `lead` and `strokes`, see [The count before a piece](SCENES.md#the-count-before-a-piece). A game that counts the beat must not set `free`. "Play along" gives the clicks of its first bar as `strokes` and moves the music behind them with `program()` of `src/core/band.js`, so both have the same clock.

A phone cannot play forty voices at once. Firefox needs about nine times as much work for a voice that plays at another pitch than its recording, and each calculated note stops the page while it is made. So the player mixes the piece ahead of time:

| File | What it does |
| --- | --- |
| `src/sound/express.js` | Small changes of time, length and force. Pure arithmetic |
| `src/sound/places.js` | The room, and the place and the number of the players of each voice |
| `src/sound/sides.js` | The farthest seat, and the balance of left and right |
| `src/sound/shape.js` | How each family begins, ends and binds its notes |
| `src/sound/ahead.js` | Sends the notes to the worker, and plays its pieces of half a second one after the other. Up to 6 seconds are ready ahead |
| `src/sound/mixer.js` | The worker. It has the recordings, calculates the calculated notes, and chooses the sound of each player |
| `src/sound/tape.js` | Mixes notes into two lines of samples, left and right |
| `src/sound/sinc.js` | Reads a sound between its samples |
| `src/sound/simd.js` | The same sum in WebAssembly, for browsers that have it |
| `src/sound/steps.js` | Cuts long work into small steps, so that the page does not stand |
| `src/sound/lines.js` | How long a player takes from one pitch to the next, what a singer does by himself, and what the marks of a score mean |
| `src/sound/steel.js` | The steel guitar: what the bar does on the string, and the string above its magnet |
| `src/sound/harmonica.js` | How a player of the blues harmonica blows, bends and slaps |
| `src/sound/amp.js` | His hands, his microphone and his small tube amplifier |
| `src/sound/alive.js` | Held notes that keep changing, and that follow the lines of their pitch and their breath |
| `src/sound/waves.js` | Takes the recording of one singer apart into its waves, and lays them closer or wider, so that his vowel stays |
| `src/sound/answer.js` | Strings that nobody plays: they answer and ring on |
| `src/sound/room.js` | The room |
| `src/sound/level.js` | The loudness of a piece, and the limiter |
| `src/sound/nodes.js` | Makes a note of a synthesizer in the background, as samples, and those of a slur together |
| `src/sound/clock.js` | When one hears what the page plays |

- What needs nodes of the browser (synthesizers) and drones that go on from note to note stay live: the player gets them one by one, at an exact time and with the gain of the tape.
- Erhu, pipa and uilleann pipes are voices of `world.js`. They are in `makes` as soon as it is here, and the worker gets it with the first note that needs it. So the erhu binds its notes and slides like a violin. Another voice of the world that should play in a piece goes into that list too, and into `HELD` in `ahead.js` when its tone lasts.
- Fill an `AudioBuffer` before you give it to a source. Firefox takes the samples at that moment, and what comes later is silent.
- Without a worker the page mixes by itself. When the worker gives no answer for 9 seconds (36 in the way for Firefox on Android), all notes are played one by one, from the middle.
- The tape is made in blocks of 256 samples. So each size of its pieces gives the same tape.

### Clean

- **Pitch.** 14 samples and a sinc under a Kaiser window make each new sample. The error is 84 dB below the tone up to 12 kHz. A held note that changes all the time has 73 dB there, and 81 dB up to 4 kHz. When the pitch goes up, the cut goes down. The worker converts each pair of recording and pitch once and keeps it (at most 24 MB, and all of them when somebody conducts).
- **Loudness.** The worker adds the power of all notes before it mixes, and sets one gain for the piece: -16.5 LUFS, as BS.1770 measures it. When the visitor begins in the middle, the notes before that place go along: nobody hears them, but the gain is almost the same from each place, within .1 dB in both ways of sound. A stroke or a chord that is too high gets lower itself. So the limiter has work in few pieces. It sees .3 seconds ahead and moves slowly. No peak is above -1.2 dB, also between the samples. A synthesizer plays beside the tape, and its notes differ: a bass drum of the TR-808 has thirty times the power of the closed hi-hat. So `weigh()` in `ahead.js` makes each different note once in the background and measures it. For our scores this takes .1 to .4 seconds.
- **Keys.** Notes that the visitor plays together share the room below full scale, see `share()` in `player.js`. The compressor at the end is only a guard: its threshold is -1 dB.
- **Loops.** `even()` takes a slow swell out of a loop, because a loop repeats it. A change of .5 dB stays. A loop at another pitch has a cross-fade of 10 ms at its end.
- **Time.** The music counts from the stroke of a recording and not from its first sample: `hit()` finds it.

### Left and right

A sound in one ear only is tiring, most of all a high one in headphones. In a room each ear hears each player. So there are two rules, and both are in `src/sound/sides.js`:

- **Nobody sits farther out than `SIDE`.** There the near ear gets three quarters of the power and the other one a quarter, so 4.8 dB less. It is the only number for this limit. The stage is drawn as wide as before; in the sound all seats are nearer together in the same proportion.
- **All who play together are as strong on the left as on the right.** `balance()` adds the power of all notes that one hears, over all of their time, as BS.1770 weighs it. It is the same power from which the mixer sets the loudness. Then all seats move together by the same part of the power. If somebody sits beyond `SIDE` after that, all come nearer to the middle together.

So the order from left to right is always that of the stage. A player who is much louder than all others sits nearest to the middle, and one player alone sits in it. The mixer does this once, before the first note, so nobody moves while the music plays. Only what one hears counts: when some of the players are silent, the others are in balance without them, and a place of the piece that is left out has no part in it. The gains of the left and the right side of the finished tape stay equal.

- Give `perform()` the notes with `hears`, or `ahead()` the silent ones as `silent`, and there is nothing else to do. Who needs the seats without a tape calls `balance(list)` with `{ pan, spread, sum }` for each player who plays, and `seated(seat, balance)` for each seat.
- What plays live beside the tape gets its seat from the answer of the mixer, and `pan` of `play()` takes it there. In the way with an `<audio>` element it is on the tape itself.
- A sound that has two sides itself, such as that of a turning speaker, keeps both. Its far side gets softer.
- The balance is for the whole piece. A solo of ten seconds sits where its player sits, so for that time one side can be up to 4.8 dB louder.
- The seat is not all. The ring of the room is as strong in both ears. But while a high tone still sounds, its echoes add to it in one ear and take from it in the other one, as in a real room. An even tone can then be some dB louder in one ear. It changes from note to note.
- A new sound with two sides needs a look at each of them: over a note, in its loudest tenth of a second and in its ring. Echoes go to both sides in turn.

### Alive

- **Start and end.** Held notes begin in 10 to 60 ms and end in 120 to 400 ms. It depends on the family, the force and the length. Plucked and struck notes keep their attack. A key that somebody plays by hand answers at once. Only the first key of an instrument waits for its recording. When that key is up again before, its short note still sounds, if the recording is there within 400 ms of the touch. Only a held note far above its recording gets a rise of 6 ms there, because its own rise becomes as short as its waves.
- **Bound notes.** When the score has a slur, two notes cross in 30 to 70 ms, and the new one begins behind its attack. Up to seven half steps both follow one line from the old pitch to the new one, so nobody hears two pitches. Fingers need 20 to 40 ms for it. This is our guess: we measured none. In a score without slurs, notes that touch each other bind for a shorter time, and the pitch does not move. Sung notes bind unless one has a dot, see [singers](#strings-that-answer-and-notes-that-change).
- **Dots.** A dot makes a note half as long as it is written, in each tempo. Dots under one slur (portato) ask for notes that are separate and still nearly whole: there each note has three quarters of its length, and no note binds to the next one. These are the [usual parts](https://www.dolmetsch.com/musictheory21.htm), and [Bresin](https://www.speech.kth.se/publications/pdfs/bresin_r.pdf) also takes a quarter of silence for such notes. Where only the last note under a slur has a dot, it is a short one. A note with a dot goes to no other note, also in the mouth of a singer. A dot is no rest, so a phrase goes on over it.
- **Small notes.** Three or more small notes that lead to a note step by step come before its beat, each .06 s long or shorter. Others begin on the beat. The main note is as long as it is written, and its slides, bends and falls count from its own start.
- **Sections.** Two to four players stand for a section. They differ a little in time, pitch, tone and place, and they stand around the seat of their part. Together they are as loud as one. Two soloists on the same instrument take different recordings and are 6 cents apart. A third one gets another tone too, as in the Canon in D. Both hands of a pianist are one player, also with three lines of music.
- **Plucked strings.** A note with "pizz." in the score has its own recording, see `soundOf()` in `src/sound/places.js`: one violin, one cello and one double bass for a small group, and a whole section of violins or cellos where more than two play the part. There is no recording of a section of double basses, so one bass plucks for all of them, and the violas bow. A finger stops each string again, so a note ends where its written length ends.
- **The same note again** takes the next recording or another pitch correction, another tone and another start point.
- **Expression.** The rules are from the KTH rule system for musical performance. We read [A. Friberg, R. Bresin and J. Sundberg, Overview of the KTH rule system for musical performance, 2006](https://continuum-hypothesis.com/music/kth.pdf), and for the last bars [H. Honing, The final ritard, 2003](https://www.mcg.uva.nl/mmm-2003/papers/mmm-63.pdf), which gives the formula of Friberg and Sundberg (1999). The amounts are our own and small:

| Rule | What it does here |
| --- | --- |
| Phrase arch | The tempo goes up and down by 1.5 % over four bars, the force by 1.1 dB over a phrase |
| Final ritardando | The tempo falls to .74 at the last note, as a runner stops. A piece that gets faster to its end keeps its tempo |
| High loud | 1.2 dB louder for each octave |
| Duration contrast | A short note between long ones comes up to 11 ms late |
| Repetition articulation | A gap of 15 to 60 ms before the same note |
| Punctuation | A breath of up to 90 ms at the end of a phrase |
| Ground | A bass that comes again and again, as in the Canon in D, has no long note that ends a phrase. Here each turn is one: it has its own strength, up to .8 dB more or less, and its own breath of 20 to 90 ms. This rule is ours and not from KTH |
| Comma | A breath of .3 s, or less after a short note, where the score has `!breath!`. The next note comes in time, and a singer who is alone begins it with new breath |
| Noise | Up to 4 ms, the same each time |

**At a slow speed the players do not get slower.** A breath, a gap before the same note and a shift last as long for the ear as at full speed, and no longer: at half speed the page takes half of them, because there each second of the score lasts two. In the same way the tempo moves by half as much in a phrase. Only the music itself gets longer, and with it the slower end. At a speed above 100 percent they get shorter with the music. `human()` in `express.js` does it, for both ways to the loudspeaker.

One note moves at most 15 ms against the others. The curve of the tempo is the same for all players, and `back()` gives the time in the score, so the drawing does not drift. Machines, drums alone and the pieces for dancing stay on the beat.

### Strings that answer and notes that change

Six things happen in a piece. The first needs another instrument. They change pitch, strength and color, and never the time of a note in the score. Both ways to the loudspeaker get the same samples. A note that the visitor plays on the keys has none of this, because it must sound at once. We also let the players bend their notes to pure intervals, but in a comparison by ear all three pairs were better without it.

**1. Free strings ring along** (`answer.js`).

- *Fact.* A string answers when the music has a tone at its pitch or at one of its partials, and it rings on when the tone stops ([sympathetic resonance](https://en.wikipedia.org/wiki/Sympathetic_resonance)). Harps have such strings, and lutes and guitars where no finger stops them. A sitar or a viola d'amore has extra wires for it. On a piano the strings of the keys that are down are free, and so are the highest ones, which have [no dampers](https://faq.yamaha.com/my/s/article/000012300). We count [71 dampers](https://patents.google.com/patent/US5374775A/en). Other pianos have 66 or 69.
- *Tunings.* [Baryton](https://de.wikipedia.org/wiki/Baryton): A d e f sharp g a b c sharp' d'. [Nyckelharpa](http://earlharpas.com/tuning.html): twelve half steps from G up. [Hardanger fiddle](https://www.hfaa.org/about-the-hardanger-fiddle/articles-on-the-hardanger-fiddle/what-you-should-know-about-the-hardanger-fiddle): four wires. [Viola d'amore](https://en.wikipedia.org/wiki/Viola_d'amore): D major, and we tune its wires like the strings that the bow plays. A harp and the wires of a sitar get the seven notes that the piece uses most.
- *Our choice.* The strings are at most 12 dB below a tone that stays exactly at their pitch, and in a piece about 20 to 30 dB below the music. One hears them best in a rest and after the end. The strings hear only the instruments that have none, because a recording of a harp has the answer of its own strings in it already. So a harp alone has none, and two harps neither. A piece with more than twelve kinds of instruments has none either, because the others cover them. Short notes hardly wake a string: under the singer of the hurdy-gurdy man one hears nothing of it, and at the end of Mantua 1607 one does. A piece with a synthesizer or a drone has none either: in the normal way these sound beside the tape, and the strings could not hear them. The snares of a drum also answer, but [drummers find that annoying](https://www.4barsrest.com/articles/2004/art366.asp), so they are silent here.

**2. Held notes keep changing** (`alive.js`).

- *Fact.* A recording of a long note is a loop of .3 to 6 seconds, and each turn is the same. Players change all the time: in twelve long notes of free recordings we measured slow changes of about 1.8 cents and .8 dB. And a bow has an end: in whole notes of 4 seconds violinists draw it at about 15 cm/s, in half notes at 30 cm/s ([E. Schoonderwaldt, Mechanics and acoustics of violin bowing, 2009](https://www.speech.kth.se/publications/pdfs/schoonderwaldt_e.pdf)).
- *Our choice.* In a note of a second or more the pitch wanders by 1 to 2 cents and the strength by about .5 dB. The strength also goes up by .7 dB to the middle of each bow or breath, and a stronger tone is brighter. Nothing of it is regular, so it is no vibrato, and each player has other changes. A loud bow lasts about 2.6 seconds and a soft one 5.5. A longer note has as many equal bows as come nearest to that, with a dip of 3 dB where the bow turns. Lips, reeds and voices start up to 5 cents off and settle at once. The sound goes back in its loop by another length each time, where the wave fits. In a section two players change like this. Organs and machines stay steady.
- *When the score makes a held note louder or softer*, it leads the strength, and the bow and the breath have no middle of their own: that would work against it. The rest goes on. The brightness follows only 3 dB of the change, because our recordings are as bright with each force, and the next note is one of them.

**3. A singer has one throat** (`lines.js`, `waves.js`).

- *Fact: the vowel stays.* The folds in the throat make the pitch, and the mouth makes the vowel: one can change without the other ([source and filter](https://en.wikipedia.org/wiki/Source%E2%80%93filter_model)). A recording that plays faster moves both, as a tape does. Before, the vowel went along with every slide, every vibrato and every note beside its recording. We measured it in the tenor of the hurdy-gurdy man: from note to note his vowel jumped by 232 cents in the middle, and by up to 500.
- *The way.* Each single wave of the recording is taken out with a soft window as long as two waves, and is laid down at the distance that the pitch asks for. The recording itself goes on at its own speed. This is TD-PSOLA: [E. Moulines and F. Charpentier, Pitch-synchronous waveform processing techniques, 1990](https://doi.org/10.1016/0167-6393(90)90021-Z). `waves()` finds the waves once for each recording, in 2 to 6 ms on a computer: first from the phase of the fundamental, then by the place where each wave fits best to the one before it. It looks through eight waves at most. The mezzo-soprano moves her pitch by 100 cents to both sides, and with more waves it lost her: her highest notes were 50 to 67 cents too low. At the pitch of the recording the result is the recording again.
- *As strong as the recording.* Waves that stand closer have fewer harmonics in the vowel, and those lie at other places of it. Without a correction a note was up to 4 dB softer than the same note from another recording, and the tenor of the hurdy-gurdy man was .7 dB softer beside the piano than before. `lift()` measures it once for each pitch, and then both are alike within .3 dB.
- *Not too smooth.* The vibrato of the recording goes, because the singer gets a line of his own. All that is quicker than a vibrato stays: a throat makes small irregular steps from wave to wave, and a voice without them sounds like a machine.
- *Two notes, one throat.* The waves of the new note go on with the waves of the last one. They do not stand middle on middle: in our tenor two recordings of the same vowel have their strongest point at other parts of the wave, and then they take the sound from each other, up to 6 dB for 30 ms. `fitting()` finds the place, at most a quarter of a wave away, where they fit: .82 in the middle, where 1 is the same wave, and it was -.26 before.
- *Only for one voice.* A choir has no single wave that one could take out. So a section of singers bends at most two half steps in a join, one before the crossing and one after it. In the choir of Vienna 1824 the vowels went 250 to 450 cents in leaps of a fourth and more, for 61 to 107 ms. Now they go 100 cents for 29 to 43 ms, and one hears two pitches for 25 to 31 ms. In overtone singing the mouth itself makes the melody, so its pitch stays as it was. Where no waves are laid to fit, two notes cross with the same power, and not as one voice: else there would be a hole of 3 dB in each join. When a choir or an overtone singer plays alone, it gets a quarter of the softer moment between two notes, see below: a choir does not get softer as one man, and a drone goes on. This is our choice, and we measured none. Winds and strings stay as they were too. Under a slur a violin or a cello still takes its body along, by 50 to 350 cents, but only for 16 to 37 ms.
- *Why it is our own code.* We looked for a library. `@audio/tune-curve` (MIT) has the same method, but it works as a stream with a delay of a third of a second. It cannot be copied, and our tape goes back. Signalsmith Stretch (MIT) works with pieces of about a tenth of a second, and a step of a singer is shorter than that. Kobushi (MIT) needs a build. `rubberband-wasm` is under the GPL, and SoundTouch does not hold the vowel.
- *Fact: steps.* We measured 20 trained singers of [VocalSet](https://zenodo.org/records/1442513) (CC BY 4.0): 1078 steps from note to note, 1066 notes with vibrato and 261 first notes. For a half step up the pitch needs about 75 ms, for a whole one 95, for more 130, and down about 70. The vibrato opens: its first half waves have 55, 70 and 90 % of the whole width after a rest, and 76, 80 and 96 % after a join. The notes of a song differ by 4.7 dB, and an octave higher is about 11 dB louder.
- *Fact: songs on a stage.* We also measured eight recordings of "Der Leiermann" from 1927 to 1945. We only measured them, and nothing of them is in this repository: [Franz Völker](https://archive.org/details/volker-leiermann), [Richard Tauber](https://archive.org/details/tauberwinterreise), [Peter Anders](https://archive.org/details/raucheisen-edition-44-schubert), [Hans Duhan](https://archive.org/details/Winterreise24Duhan), [George Henschel](https://archive.org/details/henschel-der-leiermann), [Heinrich Rehkemper](https://archive.org/details/heinrich-rehkemper-preiser-lv-127-side-a-schubert), [Hans Hotter](https://archive.org/details/raucheisen-edition-32-Schubert) (their pages say public domain) and [Gerhard Hüsch](https://archive.org/details/78_der-leiermann-winterreise_hsch-gerhard-mller-hanns-udo) (his page names no license). Between two vowels the voice gets 4 to 8 dB softer for a moment. Going up this comes before the pitch moves, and the pitch is there about .1 s after the new note begins. Going down the pitch falls while the old note ends. In ten steps one hears two or three slides, most of them in wide leaps up. In the other wide steps the pitch is quick. The strong and the weak eighths of a bar are equally loud.
- *All sung parts.* A singer never has two pitches at the same time. Notes that touch each other join along one line. Over more than an octave the two notes only cross. In the chords of a choir each voice goes to a near note, and no voice crosses another one: `throats()` finds the way with the shortest steps. When the same note comes once more, he ends the first one within .08 s and begins again. In a section the time of the line changes by up to 30 % from note to note.
- *A singer who is alone* goes from note to note as on the stage: `step()` says how long it takes, when it comes, and how much softer he is there, 2.5 to 6.5 dB. In notes shorter than .3 s it is less: in quick scales and arpeggios of VocalSet the strength moves by .7 dB, as much as in slow ones. Half of the wide leaps up are quick, and about four of five other wide steps. He also gets a vibrato, a beginning, an end and a strength for each note. Each note is a small hill. After a rest he begins 15 dB softer and is at his full strength after .2 s, and nine times of ten he comes from 40 to 120 cents below. Before a rest he closes the note in .09 to .17 s. The vibrato goes on over a join, and also over the same note once more. Each note has its own width and its own speed, about 5.7 waves in a second, and a note under .35 s has none. The width is that of our recordings of each voice.
- *How loud he is.* An octave higher is 7 dB louder. That is less than the singers did, and it is our choice. From the strongest place of a breath to its end he gets 1.8 dB softer. Of the accents of the bar he keeps a quarter. All notes of the part together are as loud as before. In a section nobody hears one single singer, so a section gets none of this.
- *What is still not as in the recordings.* He sings one vowel and no words, so he has no consonants. They hide most of the slides of a real singer. High notes of a soprano have harmonics so far apart that nobody can say exactly where her vowel lies. There the error is up to 10 dB in one harmonic, when her recording is five half steps away.
- *Bows keep the movement of their recordings.* In our violin it is 8 to 21 cents, a quarter of that of a soprano, and the cello opens it by itself. We have no measure of a violinist in a phrase.

A piece can also say it for each note. These keys go with a note in the list for `ahead()`, and what a note says counts more than what the singer does by himself:

| Key | What it says |
| --- | --- |
| `path: [[second, cents], ...]` | Where the pitch goes beside the note. The seconds count from the start of the note |
| `vibrato: [[second, cents], ...]` | The turns of the vibrato. An empty list holds the recording still |
| `breath: [[second, dB], ...]` | The strength, not above 0. Softer is also darker |
| `glide: [from, to]` | The pitch comes from the last note between these seconds around the start, and both notes are one breath. It also joins two notes of the same pitch |
| `cross: seconds` | How long both sounds cross in a join. Without it: 42 to 70 ms |
| `hands: [[second, 0 to 1], ...]` | Only through the amplifier: how far the hands around the microphone are open |

The lines come from three places: from the singer who is alone, from the marks of the score, and from the player of the blues harmonica. `sorting()` in `ahead.js` adds them.

- All lines are smooth, and they turn only at their points. They are in real seconds, also when the music is slower. So a throat keeps its speed.
- A line goes on through a change of the sung sound when the two notes have `glide`. Both sounds must belong to one id of `sounds.json`, because a part is one voice on one instrument.
- A note that stops early, as before a consonant, needs no key of its own: `breath: [[.4, 0], [.435, -60]]` closes it in 35 ms.
- A score has no lines, it has marks: `!slide!`, `!bend!` and `!fall!`, see below. `perform()` gives the marks of a note to the mixer with their times.

**4. Marks for the pitch** (`lines.js`, `src/core/bends.js`).

| Mark | What one hears |
| --- | --- |
| `!slide!` | The note comes from 100 cents below. Inside a slur it comes from the last note without a step |
| `!bend!` | The note goes down by 100 cents for a moment and comes back |
| `!fall!` | The note goes down by 300 cents in its last .25 s and gets softer |

- `!slide!` is in the standard of ABC notation. The other two are ours: abcjs does not know them, so `score.js` keeps them, and `engraver.js` draws them.
- Write a mark where players of that music do it and a source says so, and name the source in `also` of the record. On one or two notes of a tune it is a manner of speaking, on all of them it is a joke. Write in a comment of the score that the marks are ours, when the print has none.
- *Our choice.* How far and how fast a note moves, each player decides. These numbers are one way of many, and the harmonica of the blues has its own.
- A note can have two marks. On a tied note the mark belongs to the part where it stands.
- The line on the body of a note stands where one hears the movement: the sound and the drawing have their times from `timesOf()`. A mark is at least 11 pixels long, or nobody would see it. At another speed the player needs the same seconds, and the drawing stays as it is at 100 percent.
- Only a held note can move: wind instruments, bows, voices. And the steel guitar, see below. Another plucked string, a struck one and a synthesizer leave the marks out. The TB-303 slides where the score has a slur, as the real one does, and its filter does not open again. In the way for Firefox on Android the notes of such a slur are made together.

**5. The steel guitar** (`steel.js`). Nobody presses its strings down. A steel bar lies on them, and the pitch goes where the bar goes.

- *Fact.* We measured six free recordings of Hawaiian guitars, four of them with "Aloha ʻOe": [Lua and Kaili, 1915](https://archive.org/details/loc-jukebox-11925-aloha-oe), and Ferera and Franchini, [1919](https://archive.org/details/78_aloha-oe-farewell-to-thee_ferera-franchini-liliuokalani_gbia0054607b), [1920](https://archive.org/details/78_aloha-oe_ferera-franchini_gbia3007280a) and [1922](https://archive.org/details/78_aloha-oe_ferera-and-franchini_gbia0181721a). Nothing of them is in our sound. A slide over about a half step takes .11 s from 10 to 90 percent of its way, and a longer one .2 to .3 s. The bar trembles 5.7 to 6.6 times in a second, 30 to 36 cents to each side. In a held note the partials move by 2 to 2.5 dB and the pitch by 10 to 14 cents. In our old sound it was .1 dB and 4 cents, and now it is 1.9 dB and 11 cents.
- *The player.* Under a slur one stroke plays all notes: the bar goes to the next one, and nobody plucks the string again. `bar()` makes one line of the pitch for the whole stroke, and `sorting()` in `ahead.js` finds the notes that belong to it. The bar leaves the last note early and is there just behind the beat. It begins to tremble .2 s after it has arrived, and it is still when it slides. `!slide!` without a slur comes from a half step below, as with the others, and takes .2 s and not .12.
- *The string.* A real string swings in two directions, and they differ a little in pitch. So we calculate two strings, 1.7 cents apart, that begin against each other: the lowest partial grows in the first second while it dies away, and a long note carries. The magnet stays where it is, and the string gets shorter and longer above it. So each partial gets louder and softer with the bar.
- *In a score* strike a long note again before it dies, after one to two seconds, as the players on the records do. When somebody conducts, each note is struck, because nobody knows yet when the next one comes.

**6. The harmonica of the blues** (`harmonica.js`, `amp.js`). A voice with the name "Amplified harmonica" has this sound. The plain harmonica stays as it is.

- *Fact.* Our recordings of a harmonica are long and even notes without an amplifier. Players of the amplified blues hold a cheap microphone in their closed hands, and it goes into a small tube amplifier that is turned up. We compared with free recordings of harmonicas through driven amplifiers, which we only measured. In one of them the pitch moves by more than 120 cents in a second in 62 % of the time, and the strength moves by 11 dB in a note. In our old line it was 2 % and 1 dB, and the middle of its spectrum was at 4 kHz and not at .9.
- *The way of the sound.* All of it is calculated, the same in both ways to the loudspeaker: the closed hands ring near 945 Hz; two tubes, the first one flatter on one side; the loudspeaker lets little through above 5 kHz; and one short echo of .12 s. The tubes get twice as many samples, because they make new high tones, and these would come back as wrong ones. With a usual breath the wrong tones are more than 100 dB below. All notes of the player go through one amplifier together. So two notes rub against each other in the tube, as in reality, and a soft breath is clean where a strong one growls.
- *The player.* The pitch and the strength are lines for each note, and they follow the holes (`src/core/holes.js`). A slide begins 20 cents below for each step that the hole can be bent, and 20 more. The third of the blues, hole 3 with a bend, lies between the two thirds of a piano. The vibrato comes from the throat: it begins after .3 s, and it is more a pulse of the breath than a change of the pitch. An accent is a slap of the tongue: for a moment the lower holes sound too. On a last long note the hands open and close. A breath needs time, so a note begins 6 to 45 ms early, and one hears it on the beat.
- *The harmonica fits the key.* For a blues in A many players take one in D, [a fourth higher](https://en.wikipedia.org/wiki/Richter-tuned_harmonica). `harpFor()` finds it, and the words of a note say its hole.
- *Our choice.* This is one player in the manner of the amplified Chicago players, and no copy of anybody. [Players say](https://happyhourharmonicapodcast.buzzsprout.com/995536/episodes/14179273-little-walter-retrospective) that the sound comes more from the way of playing than from the equipment. The echo, the opening of the hands and the size of each movement are ours.

All of it costs the mixer time: nearly nothing in a piece of short notes, and up to half as much again in a small piece of long ones. The harmonica of the blues, with its player and its amplifier, costs two thirds as much as the rest of the band. So the blues needs 18 thousandths of a second for each second of music on a computer, and a ninth of the time of a phone that is six times slower. Four singers, each one alone, need just as much in "Come again". Before they kept their vowels it was a sixteenth. The next part says how the mixer saves that much elsewhere.

### A phone keeps up

A phone is 4 to 6 times slower than a computer. If the mixer is slower than the music, the tape has a gap. If the page works for long without a pause, it does not draw and does not answer. On a computer the largest pieces take the mixer about .1 seconds for each second of music. In Chromium, slowed down 4 times, no work of the sound after a press on Play takes more than 50 ms without a pause. Other work of the page takes longer. A score needs about .1 seconds for the printed notes, and as much again for the next drawing. The stage needs .3 seconds, because it reads the score only at the first press.

- **Four products at once.** Most of the time goes into the sum of 14 samples and 14 weights. `simd.js` does it with WebAssembly and needs a fifth of the time in Chromium and an eighth in Firefox. A browser without it (Chromium and Firefox before 2021, Safari before 2023) uses the loop in `sinc.js`. Both give the same sound: the largest difference in a piece is 118 dB below full scale.
- **One loop for the room.** The eight delays and the six echoes are read in one loop, and a third of the time is left.
- **A short look first.** For the doors in a loop (see `alive.js`) a quick look at every 20th sample says where a full one is worth it. The doors are the same.
- **Small steps in the page.** To shape and sort the notes of an opera and to copy its recordings takes a phone up to a quarter of a second. A `function*` says `yield` after each small part of this work, and `gently()` in `steps.js` gives the page a turn after 8 ms. Without a page, `atOnce()` does the same work without a pause. The notes of a large piece go to the worker in parts of 800, because the browser packs a message without a pause.

### The room

The room has six early echoes and a net of eight delays (a feedback delay network). Its cost is the same for one voice and for eighty. Players at the back have a little more of it. Both ears hear the same room, and each ear gets it through one more delay, shorter than a thousandth of a second, that feeds itself (an allpass). It changes the phase of a tone and not its strength. So each tone of the room is as loud in the left ear as in the right one, and above 1 kHz its phase differs, which makes the room wide. Before, each ear had a room of its own. Then about every third high tone rang on in one ear when it was over: more than 75 % of its ring was there, and sometimes 95 %. Notes that the visitor plays have no room. The values are our choice:

| Room | Fades by 60 dB in | For |
| --- | --- | --- |
| `studio` | .35 s | Rock, electronic instruments |
| `air` | .4 s | A band in the open air |
| `club` | .7 s | Jazz |
| `chamber` | .95 s | Few players |
| `theater` | 1.25 s | Opera |
| `hall` | 1.9 s | Orchestra |
| `church` | 2.8 s | Church music, organ, choir |

### A choice of the visitor

The visitor can choose some of the players and some segments of the piece, also while the music plays. All of it is one tape and one list of notes. Two tapes never sound together.

`rehearse()` in `src/core/rehearsal.js` makes a line of time from the choice. Segments that stand side by side are one block. Between two blocks there is a join:

1. The music of the block ends at its edge. What sounds then gets quiet in one beat, or in .9 seconds when a beat is longer, and the room rings on. Meanwhile a bend, a vibrato and a breath go on.
2. All breathe for 1.1 seconds or more, in whole beats.
3. The MetroGnome counts the next block in, with the tempo of that block. Without him the breath has two beats.

- The line has the seconds of the score. The first block stands at its own place, so for the whole piece the line and the score are the same. `line()` of `perform()` gives the second of the line, `time()` the second of the score. `who` says whose music one hears or waits for, `edge` where it begins, `blocks` what the tape still plays from there on, and `rests` is true in a join. A drawing, its words and the printed notes ask these four, and not the choice: a choice can be ahead of the music.
- A note that is held over the beginning of a block is the same note as in the piece, and one begins to hear it in its middle. It goes whole to the mixer, and `opens` says from which second on one hears it. So its pitch, its vibrato, its breath or bow, its crescendo and the hands of the harmonica go on from the right moment, and nothing of it begins again. The sound comes softly, in .04 seconds. The mixer follows the part that nobody hears and calculates no samples for it. Where most players hold a note, in the middle of Bayreuth 1876, this takes .1 seconds on a computer.
- A string that is plucked or struck has no middle to begin in. It is struck again at the beginning, for the rest of the note. A synthesizer and an instrument with a drone begin there too, because the page plays them itself. When less than .08 seconds are left of a note, it stays silent, also before an upbeat.
- The first note behind a count or a jump begins by itself. A singer who is alone and the player of the blues harmonica take a new breath for it, also where the note joins the one before in the piece. Each note after it is as in the piece.
- How loud, how soft and how fast a block is comes from the whole piece, before something is left out. So a block sounds as it does in the piece.
- The mixer gets all notes. Those that nobody hears are `past`: they count for the loudness, and they decide which recording comes next.

`change({ who, where })` says a new choice while the music plays:

- It counts when the visitor has not pressed for .6 seconds. So many presses are one change.
- Before the first sound, the new choice takes the place of the old one. So the visitor hears one count, and not two.
- Other players come after the next bar line. Another segment comes after the end of the one that sounds. In a count only the music after it changes. `coming` of `perform()` tells the page about it also then.
- When the visitor changes the speed while a choice is on its way, the music stops and the MetroGnome counts the new choice in at the new speed.
- The mixer keeps a copy of the tape from before every piece (in the way for Firefox on Android from before every third one). All that the tape remembers is in it: the room, the limiter, the place of each note in its lines and in its loop, and the hands, the tubes and the echo of the amplifier. It goes back to one of them, and mixes again from there. Up to the change the new samples are the same as the old ones, so nobody can hear a seam. (One thing differs: a last note whose slide to the next one does not come any more. That is 100 dB below full scale.) Do not try a cross-fade instead: the limiter, the room and the turns of the recordings must go on as they were.
- The new tape can be over sooner than the old one. Then the pieces of the old tape that wait after its end go away. Without this the players of before go on below the new ones.
- The copies cost memory, mostly for the sounds that they still need. In the way with an element they take up to 70 MB for the largest pieces, and 4 MB for the blues, where less than 1 MB is for the amplifier. To make them takes a thousandth of a second for each second of music, or less.
- When the page says it too late, the change comes a bar later. A phone that mixes slower than it plays cannot change its tape. There the music ends at the bar line, and the new choice gets a new tape.
- A synthesizer that the page plays note by note stops at the same place.
- The new players take their seats in the join, in a balance of their own: see [Left and right](#left-and-right). When a segment comes behind the one that sounds, there is no join. Then the music goes on, and nobody moves. The last note is on the tape already, so it does not lead into the next one: a singer who is alone takes a breath there, and for a tenth of a second he is 2 to 4 dB softer.

### What one sees

A light must come when the ear hears its note. The sound card is late by 10 to 50 ms, and wireless headphones by 100 to 300 ms. The picture is late too: a drawing is on the screen about one and a half pictures after it began. `Ear` in `clock.js` asks the browser for the time that leaves the loudspeaker. `perform()` tells `on()` and `off()` from `requestAnimationFrame`, in the picture that is nearest to the note.

- A drawing with its own loop calls `look()` at the start of each picture. Then the light is in the same picture. `time()` is the time in the score for this picture.
- What has no notes asks the `Ear` itself: `seen()` is the moment that one hears with the picture that is drawn now, and `near()` is the same for a light that comes on. `at(stamp)` is what one heard at the time of an event. `perform()` has it as `heard(stamp)`.
- No browser knows the whole delay. Where the visitor has measured it, `late` of `perform()` and of `led()` adds the rest to the `Ear`: see [The sound delay](SCENES.md#the-sound-delay). It moves no note of `perform()`, only what one sees and what `heard()` says. The players of `led()` play so much sooner.
- Never use a timer or a count of pictures for what one sees. The timer of 40 ms only hands over the live notes.

## A piece that someone conducts

Nobody knows the tempo of such a piece before. `led(score, sound, { group, groups, entries, free, place, late, on, off, end })` in `src/sound/led.js` plays it in parts of .04 seconds:

| File | What it does |
| --- | --- |
| `src/sound/led.js` | Asks `Players` in `src/core/following.js` what they do in the next .04 seconds, and says which notes begin and end there and how loud each group is |
| `src/sound/ahead.js` | `flowing()` prepares the piece once. Then it gives each order to the worker and plays the answer |
| `src/sound/flow.js` | Puts the notes of a part on the tape while it runs. Each group has a loudness of its own, and it can change while its notes sound |

- It is the same tape as for `perform()`: the same recordings, seats, players and room. Only the limiter is missing, because it needs to know the next third of a second. So one gain for the whole piece keeps its loudest moment below full scale, also when the hand asks for more (`highest()` in `flow.js`).
- Its long notes stay as they are, and no free strings answer. Nobody knows there how long a note will last, and the bows of a note that lives need that. And in a large piece the living notes would double the work of the worker, which has no time to spare there.
- All sounds are ready before they are needed: before the first beat those of the first 8 seconds, and the others in the pauses of the worker. At most about 40 voices sound at the same time. A phone must mix a part faster than it plays.
- In Web Audio a part is ordered .25 seconds before it sounds. When one comes too late, the next ones are ordered earlier, up to .45 seconds. Parts that were ordered together are late for the same reason, so they count once. Each part begins with the last 240 samples of the one before, and both fade into each other there. The samples are the same, so nobody hears it. When a part is late, the music fades out and in, and there is no click.
- In an `<audio>` element the parts join without a seam. There a part is ordered .38 seconds before it sounds: .3 seconds must be ready in the element, and the mixer has the rest. When parts come later than that, the time grows, up to 1.2 seconds. While all come in time, it gets shorter again, about .1 second in 4 seconds. See [Firefox on Android](#firefox-on-android).
- `beat(stamp)` takes the time of the event (`event.timeStamp`), and the `Ear` says what the visitor heard at that moment. So the beat counts when the hand made it, and not when the page heard of it.
- `performance()` gives the notes with the times that they had. `perform()` plays them again.

## A metronome

`metronome(sound, setup, { ended })` in `src/sound/metronome.js` clicks: `start()`, `stop()`, `change({ bpm })`, and `pose()` for the baton. The setup is that of `SETUP` in `src/core/beat.js`.

- It hands over the clicks .45 seconds ahead, so a page that stands still for a third of a second makes no click late. A new tempo counts at once, also in the middle of a beat, and the baton does not jump. In an `<audio>` element it counts .3 seconds later, because what is in the element stays there. A click that has begun there rings out.
- `clicks(sound, id)` in `src/sound/click.js` gets the three clicks of a kind ready. The woodblock and the drum are the recordings of the page, cut so that one knows the sample of the stroke. The soft click is calculated. Each click begins on a whole sample, so that all sound the same.
- Clicks that belong to a piece are `strokes` of `perform()`. They go onto its tape, each with the height that `click.js` gives it. Do not give a click to `perform()` as a note of the woodblock: its loudness would follow that of the piece. In a count, `gain` makes them fit to a soft beginning: `fitting()` in `src/core/timing.js` compares the first 2.5 seconds with the loud parts of the piece. In recordings of the page, the peak of the first beat is 7 to 15 dB above the average level of the music that follows, and a tenth of a second after a click hardly anything is left of it.
- `kit(sound)` in the setup takes other sounds for the clicks, and `score(bar, k)` says for each beat which of them come, where in the beat (`at`, from 0 to 1), how loud (`gain`), and how large the baton beats (`size`). The tale of the MetroGnome plays so, with sounds of up to 11 seconds.
- Such a sound can begin long before its stroke: `at` of the kit says how many seconds. It comes at the right sample all the same. When the page stood still for too long, it begins in its middle, softly, and the rest is at its time.
- The metronome reads the score some beats ahead. When the score has changed, call `change({})`, or one hears the old beats. `open` is the first bar that still changes as a whole.
- The sounds of the tale come from `tools/sound/tale.py`: people at work from Work With Sounds and a musical saw, cut, tuned and slowed down. Each file begins .25 seconds before its stroke, so a saw can be strongest between two beats. All twelve have the balance of one full bar, and `LOUD` in `src/scenes/practice/tale.js` sets the loudness of all: in its loudest bar the highest sample is at -1.5 dBFS.

`way(sound)` in `src/sound/live.js` gives both players the same four things: `tone`, `clip`, `ticker` for the clicks and `flow` for the conductor. Use them for a new game, and it works in both ways.

## The printed notes

`src/core/sheet.js` shows the score below the drawing, and a light goes along with the music. The score page and the stage use it:

```js
const sheet = new Sheet({ score, parts: [{ name, voices }], lib, toggle, seek, changed }); // score: from parse()
sheet.show(); sheet.run(perform(events, sound, { from }), from); sheet.choose(2); sheet.run(null); sheet.close();
```

| File | What it does |
| --- | --- |
| `src/core/printed.js` | Finds the bars, the lines, what a player reads, and which sign has light at which time. Plain arithmetic, tested in Node |
| `src/core/engraver.js` | The worker. It draws one line of notes with the engraver of abcjs |
| `src/core/sheet.js` | Orders the lines ahead of time, puts them on the page, turns them, and moves the light |

- Each event of `parse()` has a `sign`: its place in the text. The engraver writes the same number on the printed note. `ties` names the other signs of a tied note, and `grace` counts the small notes before a note.
- The light does not use `on()` and `off()` of `perform()`: a sign and a note are not the same thing, for example at a tie. It reads `time()` once in each picture, and `who` for a choice of the visitor.
- Between two changes the light does nothing. At a change only the signs that begin or end get another color. Nothing is measured or engraved then.
- Where only one line has room, the start of the next line shows when the last bar begins, as when a player turns half a page. A line of one bar turns in the middle of this bar.

## The ear

The page can listen to who plays along. It says which notes it heard, and it tells a few problems of the sound. Two rules stand above all others:

- **No sound leaves the page, and none is kept.** The samples go to a thread of the page, which forgets them within seconds, and the last ones when the piece is over. The code has no recorder, no storage and no request for them, and it never asks which microphone it is. The microphone opens only after a press. It closes when one leaves the room, hides the page, or plays no note for three minutes.
- **The page says what it heard, and not what somebody did.** It misses things: many short squeaks, and notes under a loud band. So it says "The page heard another note", and it never says "no squeaks".

| File | What it does |
| --- | --- |
| `src/sound/microphone.js` | Asks for the microphone, and gives its samples with their seconds. `blocks.worklet.js` cuts them into blocks |
| `src/sound/ears.js` | The ears of a room: the microphone, the thread and the clock, from the press of the visitor until he leaves |
| `src/sound/hearing.js` | The whole ear in one function. `ear.worker.js` runs it in a thread, and `openEar()` opens it |
| `src/sound/echo.js` | The way from the loudspeaker to the microphone in seconds, found with the clicks of the count, and later with the music itself |
| `src/sound/ear.js` | Which note sounds, when it began, and how many cents it is high or low |
| `src/sound/problems.js` | Squeaks, starts that crack, scratches of the bow, and more |
| `src/core/marks.js` | The judge: which notes get a check mark, and which ones a sign |
| `src/core/aid.js` | The picture: how near the sound is in pitch and in volume, while one plays and after it |
| `src/core/advice.js`, `data/tips.json` | The words after the music |
| `src/sound/fft.js` | The Fourier transform of [fft.js](https://github.com/indutny/fft.js) 4.0.4 |

All but `microphone.js` and `ears.js` are plain arithmetic without a page and without a clock, so Node tests them. This is how a room puts them together. "Play along" does it, see [SCENES.md](SCENES.md):

```js
const ears = new Ears(changed), ok = await ears.open(); // only after a press: now the browser asks. changed(why): the microphone is open, or it was closed
// player: from playerOf() of band.js. notes: [{ t, d, midi }] in seconds of the piece, and lead: the seconds of sound before second 0, as perform() gets it.
const take = new Take(notes, { beat, kind: kindOf(player) }), heard = new Heard(take.tones, { kind: KINDS[kindOf(player)], db, tuned: () => take.tuned });
const hear = a => { for (const e of take.hear(a)) if (e.kind === 'right') heard.mark(take.tones.indexOf(e.n)); for (const l of a.looks) heard.look(l); };
const ear = ears.piece({ player, notes, clicks, lead, hear, off }), play = perform(events, sound, { strokes, lead, echo: ear.echo });
ear.look(play); aid.place(play.heard(now)); // once in each picture. During the count it compares the clock of the music with the one of the microphone
await ear.end(); ears.rest(); const words = report(take, { bar, name, family, tips }); // after the last note. ears.close() when one leaves the room
```

- **The thread is the only way.** The ear needs 1 to 2 ms for each block of 21 ms on a fast computer, and much more when it catches up with the count. On the thread of the page this would stop the picture. Without a worker, or when the answers come more than a second late for four seconds, the page says so, and the music goes on without the ear.
- **It changes nothing in the music.** `perform()` gives the ear a copy of the samples that it plays anyway.
- **The page takes the blame.** When a busy device loses more than a twentieth of the sound, the page does not say that it did not find the tune. It says that this is not about the playing.
- **A few phones give nothing but zeros** when nobody cleans their sound. Then `Ears` asks once more, with the echo canceling of the phone.
- **One clock.** `listen()` gives a time line without holes: lost samples become silence. A busy computer also lets the thread of the sound sleep, and its numbers do not show that. We saw a clock lose 1.5 s in a piece. So the time line looks at the clock of the computer, and it is right again after .4 s. The thread of the sound writes the time on each block itself: a page that is busy reads the block later, and that is no sleep.
- **A noise that stands is no noise.** The ear follows the noise of the room, and a long even tone looks like one. So its level does not rise while a tone stands. Without this rule the ear lost 12 of 24 seconds of a beginner with a trumpet, and with it 2. The same is true for a tone that the band hides.
- **No tone is too soft by itself.** The page asks the device not to make the microphone louder by itself. Such a microphone is quiet: for one that the phone does not change at all, Android wants -36 dB of full scale for a tone of 94 dB ([Android 9 Compatibility Definition, 5.11](https://android.googlesource.com/platform/compatibility/cdd/+/refs/tags/android-wear-p-preview-2/5_multimedia/5_11_unprocessed-audio.md)), and a whistle is much softer than that. So the ear compares a tone with the noise of the room (`noise` of a look), and it needs 7 dB more than that. In the long note before the piece the page asks the visitor to go closer below 12 dB, for there the ear begins to lose a tone.
- **The band comes off.** The ear knows what the loudspeaker plays and takes its frequencies away. For this it needs the delay, and it finds it in the clicks of the count: at most 1 ms wrong in our trials. Talk in the count hides them from the ear of a person, but not here: places that lie within .2 ms of each other are no chance. When the page is not sure, its best guess takes the band out, but it moves no note: without that, the band got 22 of 40 marks for somebody who only talked. With headphones there are no clicks to hear. Then the way of the sound counts as lateness of the player, and that comes off too.
- **A tone that stands alone is the player, also under a louder band.** The band is loud at some places of the spectrum, and at others it has nothing. So the ear also compares a tone with the band at the places of its own partials. When it is 10 dB louder there, and at most 10 dB softer than the whole band, it is the player. With less strict limits the page takes the rest of the band, or a loudspeaker that distorts, for a player. `band` of a look is then the band at these places, so the judge and the picture use the same number.
- **A whistle is one partial.** With the rest of a band between them, two of its periods fit better than one, and the ear heard the octave below the whistle. So for a whistle (`pure` of `earFor()`) each octave down costs five times as much as for the others. More is wrong: with ten times as much, who hums although he chose the whistle loses one note in eight.
- **The delay can change while the music plays.** In six trials with a busy browser it did so each time, by .02 to .12 s. Then the ear takes the wrong sound away, and the band looks like a player. So each second the ear looks for the whole band in the last 1.4 s. When one place fits twice as well as all others, it goes there, and it learns the loudness of the band again. In 48 pieces that nobody played, with a change of .03 to .2 s, the marks went from 22 to 2 in a hundred, and the praise from 24 pieces to none. Who plays keeps his marks when all comes .35 s later: 99 in a hundred, and 80 before.
- **An octave is no mistake.** Who sings, hums or whistles sounds one or two octaves beside the written note.

### The picture

While one plays, a ring and a dot stand under the notes. The ring is what the music asks, and the dot is the sound: above the ring it is high, below it low, small is soft and large is loud. Near is good: up to `wide` the dot touches the ring, and the check mark comes at any place where the judge gives one. `src/core/aid.js` does it.

- **One table.** The picture and the judge read the same row of `KINDS`, and the picture takes off the same tuning. After the piece a tone that was too short for the picture gets the pitch of the judge. So they cannot tell two stories.
- **What stays is as large as the ring.** On a phone one meter away, and from the corner of the eye, one cannot see the check mark in a smaller dot.
- **After the piece the words and the picture speak of the same notes.** A strong ring stands at the notes of the one sentence, and the button plays the bars with most of them.
- **Volume has no right value.** A microphone does not know how far away somebody stands. So the one long note before the piece finds how loud he plays when it is comfortable, and the picture shows what is softer or louder than that: up to 8 dB is even, from 12 dB it is much. A good clarinet goes up and down by 6 to 9 dB in a tune by itself. The signs of the score for soft and loud do not count, and the page never says that somebody did not play softer. In the exercise for soft and loud of the warm-up the dot has one size (`plain` of `Heard`), and it says nothing about the volume.
- **It says nothing when it is not sure**: for a sound shorter than .12 s, for a pitch far away that does not stand for .2 s, and for the volume while the band covers the microphone.
- **It is calm.** The pitch is the middle of .18 s, and of .34 s for a voice, so a vibrato does not shake the dot. Nothing flashes and nothing but the dot moves. Who wants less motion gets five heights and three sizes, and a change each .4 s at most.
- **No color says anything alone.** Place and size say it, and the long note and the list after the piece say it in words too.
- **No sign is red.** The dots, the strong rings and the zigzag have the ink of the page. The check mark lies over the dot and the ring, because a ring in the same ink would cut it into pieces. The color of sound is red in most styles, and a person who plays reads red signs as mistakes.

### The judge

A person is tuned a little high or low, and late in his own way. Neither is a fault. So the judge finds both numbers from the notes of the player, and takes them off first. A rule that looks at each note alone takes marks away from tunes that are right in themselves.

Then it asks whether a friendly teacher would say "yes, that is the tune". Nobody has to say how good he is: all limits are for a beginner with little practice. They stand in one table, `KINDS` in `marks.js`, and `kindOf(player)` finds the row:

| | Keys, valves, holes, frets | Violin family, trombone | Hum, sing | Whistle |
| --- | --- | --- | --- | --- |
| `right`: the picture says "Right" up to | 25 cents | 30 cents | 40 cents | 45 cents |
| `near`: a note may lie beside his tuning by | 50 cents | 50 cents | 60 cents | 60 cents |
| `wide`: beside a sure note, by | 50 cents | 60 cents | 90 cents | 90 cents |
| `own`: his tuning, at most | 45 cents | 45 cents | 80 cents | 80 cents |
| `beat`: a start may lie beside it by | .25 of a beat | .25 of a beat | .35 of a beat | .35 of a beat |
| `off`: "a little high" begins at | 35 cents | 45 cents | 60 cents | 75 cents |
| `often`: and it must come | 2 times | 2 times | 3 times | 3 times |

His lateness is .25 s or .4 of a beat at most, for all. The reasons:

- **Keys, valves, holes, frets.** The instrument makes the pitch. In recordings of beginners with a clarinet, a flute and a trumpet, nine of ten notes lie within 18 cents of the tuning of the player. 50 cents is the middle between two keys, so more would take the next note for this one.
- **Violin family, trombone.** The hand finds the pitch. A child with a violin: nine of ten notes within 53 cents.
- **Hum, sing.** We measured ten people who hum tunes in time ([HumTrans](https://huggingface.co/datasets/dadinghh2/HumTrans), 2,242 notes; its license is CC BY-NC 4.0, so nothing of it is in this repository). Half of the notes lie within 17 cents, nine of ten within 58, and within 90 for the four people who are least exact. From one note to the next, one step in ten is more than 80 cents too large or too small.
- **Whistle.** Lips and tongue have even less to hold on to, and the tone slides. We have no recordings of beginners here, so it has the limits of a voice.

How the judge works:

- A note is right when its pitch was there for .42 of its time and its start was near. Talk seldom stands still for so long.
- A mark comes about half a second after the start of the note, and it never goes away. When the first notes of somebody who sings high show his tuning, they get their marks too.
- A note is **sure** when it is within `near` and cannot be the band. One that is not sure gets its mark only when a sure one with another name is at most three notes away. So it is for a note between `near` and `wide`, and for one that the band covers.
- **What is left of the band in the microphone** is the main cause of marks for nobody. It gives itself away: 97 of 100 such notes lie within 10 cents of the printed pitch, and they are less than 3 dB louder than the band in the same microphone. Notes of a beginner lie farther away, or they are louder. So a note that looks like the band is not sure, and a note more than 1 dB softer than the band is not sure at any pitch.
- **"It was quiet"** comes only when the microphone was 12 dB softer there than it is when he plays. Under a loud band the page does not know it, and it says nothing.
- Who plays all of it in another octave gets no sign for that, only one kind sentence. The octave comes from his right notes: another tune is in no octave of this one.
- Who holds one note while the tune moves gets the marks of its first notes only.
- One wrong note does not move the tuning: notes with the same name count as one, and the tuning stays near the band until others agree.
- A tune that is right in itself but a half step or more beside the band gets one kind sentence and no row of signs (`take.beside`).
- A voice never gets the sign for another note, and "early" and "late" also only when they came three times.
- One thing to try comes only when a problem came again: two or three times for an instrument, and four or five times for the pitch or the time of a voice.

We measured with 880 calculated rooms of 16 notes, with the band of this page 6 dB softer than the player. The players and singers are recordings, beginners among them, and the whistle is calculated. The limits were set with 420 of them, and the other 460 gave the same picture. The beginners in them are unsteady by 30 or 55 cents from note to note, sink by 40 to 70 cents, slide into their notes, come .05 to .2 s late and uneven by .06 s, breathe, leave two notes out, or do all of it at once:

| | Keys, valves, holes, frets | Violin, trombone | Hum, sing | Whistle |
| --- | --- | --- | --- | --- |
| A beginner: notes with a mark | 95 % | 97 % | 99.7 % | 98 % |
| Rounds with seven of eight marks | 97 of 108 | 67 of 72 | 108 of 108 | 72 of 72 |
| Unsteady by 80 cents | 79 % | 81 % | 100 % | 99 % |
| The ten people of HumTrans | | | 94 % | |
| The loudspeaker as loud as the beginner | 91 % | 95 % | 97 % | 88 % |
| The loudspeaker 3 dB louder | 84 % | 89 % | 84 % | 77 % |
| A note that is a half step wrong | 21 % | 6 % | 42 % | 47 % |
| A note that is a whole step wrong | 0 % | 0 % | 0 % | 0 % |
| The band alone | 0 % | .4 % | .3 % | .4 % |
| Somebody talks | 1 % | 1 % | 5 % | 1 % |
| Another tune | 1 % | 0 % | 7 % | 11 % |

We tried it again with whole pieces, other players and other rooms. Of the notes of people who play well, 5,564 of 5,570 got a mark. Nobody played in 88 rounds: marks for .9 % of the notes, and no kind word for it. Talk, also in the count: .4 %, and 5 % as a voice. Another tune from the first note on: 9 %, and 15 % when it was hummed, because each octave counts. Then the page says that it heard other notes in many bars.

Three things cannot be had at once, and this is the choice:

- **A wide limit takes wrong half steps too.** For a voice and a whistle the page is kind: nearly half of the wrong half steps get a mark, and a whole step never does. For an instrument a wrong key is a half step, so there the limit stays. Who plays one of them 80 cents beside the note, now high and now low, gets four of five marks.
- **A loud loudspeaker covers the player.** Headphones help, or a softer loudspeaker. A player who is exactly on the pitch of the band and softer than it cannot be told from it, and gets few marks.
- **A held note is right now and then.** When the tune begins with the same note three times, who holds it gets three marks.

**A part of a piece of the Stage** has neighbors that a beginner band does not have: voices with the same notes one octave higher or lower, and very short notes. The ear takes each octave for the note. So `program()` in `src/core/band.js` and `toJudge()` in `src/scenes/practice/part.js` have six rules more, for these parts and for the small scores of `data/band/`:

- In each pair of bars a voice rests when more than half of its notes have the names of the notes of the visitor, in any octave. With exactly half it goes on. Or the third voice of a round would be silent when it comes in.
- When nobody would be left with a tone for these two bars, all go on. The page names these bars and says that headphones help there.
- A note shorter than .12 seconds gets no sign, and below C3 one shorter than .15 seconds. The page says so when such notes are there. In "Slowly" more of them are long enough. The visitor plays them all the same, so `sifted()` takes their sound out of the answers of the ear. Or the page would show the pitch of a short note at the long one beside it.
- A tied note is one note, and a held note ends with the segment.
- Where the visitor answers with his own notes, no note goes to the judge and nothing that he plays. The page only knows that it heard something, and says thank you.
- When nobody else plays, the clicks go on with the music. The ear opens after the clicks of the count (`counted()`), and not after the last click.

We played the band through a loudspeaker with a calculated room into a calculated microphone in the browser, and nobody played: 3 marks for 545 notes in fifteen trials, half of them with a loudspeaker that is twice as loud. A made player who plays all notes got a mark for each of his 307 notes in twelve parts. In a very low part under the loud chords of an orchestra he got 3 of 6, and the page showed empty rings for the others. This is a small trial, and no person has played it yet.

Do not set these limits with one person, and do not make those for instruments wider because of a voice. To try new ones, run players who are right, players who are wrong, and nobody.

### Problems of the sound

The trials used notes that professional players made badly on purpose ([Good-sounds](https://zenodo.org/records/4588740)), good notes of other collections, and recordings of beginners:

| Sign | For | Found | False alarms |
| --- | --- | --- | --- |
| A squeak | Clarinet, saxophone | 28 of 28 up to F5, 35 of 44 up to the highest notes. Beside a band 14 dB softer 16 of 28, and 8 dB softer 5 of 28. Shorter than .1 s: few | None in about 4,800 good notes |
| The start cracked | Winds | Trumpet 15 of 38 | None in 853, 3 in 2,624 of real chorales |
| The bow scratched | Violin | 33 of 36 and 17 of 36 | 3 in 853 |

`problems.js` finds more kinds: a pitch that sways or sinks, a slide, a note that stops early. They are for one long note. In a piece they are not sure enough for beginners. Nobody can hear air in the tone, or a harsh or weak tone, surely enough: good and bad notes look too much alike.

## Firefox on Android

Since version 151 Firefox gives each `AudioContext` on Android a buffer of 6 ms, and a phone cannot fill it in time: all sound crackles ([bug 2087144](https://bugzilla.mozilla.org/show_bug.cgi?id=2087144)). An `<audio>` element is clean, but only while no `AudioContext` plays. So the page plays nothing through one there. One that only listens to a microphone did no harm on a phone with Firefox 162. `byFile()` in `src/sound/way.js` decides it. `?sound=file` takes this way in each browser, and `?sound=live` the normal one.

| File | What it does |
| --- | --- |
| `src/sound/by-file.js` | `FilePlayer`: the same functions as `Player`, but each sound goes to an element |
| `src/sound/reel.js` | One element. `MediaSource` takes the samples piece by piece and joins them without a gap |
| `src/sound/flac.js` | The pieces: FLAC with 24 bits in MP4, without compression, so nothing has to be encoded. The page packs them: 2 to 4 ms for a second of sound. A WAV file, when the browser refuses that form |
| `src/sound/takes.js` | The worker that mixes the notes of the hands. A piece of music comes from `mixer.js`, as in the normal way |
| `src/sound/partials.js` | The tone of the page Sound, which changes while it sounds |

- A piece is one element, with the same samples as in the normal way. A synthesizer is calculated before the start in an `OfflineAudioContext`: that opens no sound card.
- Up to 45 seconds of a piece are ready ahead in the page. A device that mixes slower than it plays begins later, so that the element does not run dry.
- **Never pause an element that sounds, and never set its `volume` then.** A phone crackles at both, also with many small steps. A sound gets softer and ends in its samples: `Reel.close()` lets it fade, puts .1 seconds of silence behind it, and the element ends by itself. If nobody mixes the samples for this end any more, `Reel.mend()` makes them from the last ones. `Reel.volume` changes the samples too. `Reel.halt()` pauses. It is only for a sound that the phone has ended itself, or that nobody hears.
- What the element has, it plays. Firefox decodes 2 seconds at once. Samples that are written over them (measured in Firefox 159, with a recording of what one hears) are heard only 2.3 seconds later. So nobody can change what is in the element.
- So the element gets each sound only a moment before its time. The rest waits in the page, where it can still change. `Reel.near` in `reel.js` is that moment: .3 seconds. It is the time from a key that goes up to the end of the note, from a new volume to its sound, and from a new tempo to its click.
- A piece has 1 second in its element (`PIECE` in `by-file.js` is what comes on top). Nobody plays with it, and the page draws a lot while it sounds. With a processor that is 4 to 6 times slower, the page stood still for .3 to .8 seconds then. In a recording with such a page, .6 seconds had two holes of .8 seconds, and 1 second had none. So a piece ends about a second after Stop, and a new volume takes as long. The next piece waits until that end, because two pieces at once are noise.
- With a smaller `Reel.near` the sound answers faster, but it can get holes. In Firefox 159 on Linux they begin between .15 and .2 seconds, and a slower sound server needs more. `waiting` events do not tell it. A clock that loses .04 seconds does: then `Reel.near` grows by .1, up to .8. A page that stood still for more than .1 second keeps more ready for some seconds.
- Notes that begin in the same task are one element. At most 12 elements sound. The notes on the keys wait in elements of their own (at most 26), so a key has its sound at once. `expect(id, notes, { dur, force })` does the same for a note that the page will play as an answer.
- An instrument with an own scale (`tones` in its data) gives each note as `{ note, bend }`, with `bend` in half steps, from `tone()` of `src/core/tuning.js`. The two ways to play and the tape of a piece take it, and a note that waits is kept under its key and its `bend`.
- When a key goes up, the note fades in .04 to .1 seconds, as its instrument does. A note that dies away slowly gets its real end from the worker, up to half a second later.
- The clicks of a metronome, the tone of the page Sound and a piece that somebody conducts are written into an element that already plays: `Reel.more` makes the next samples when the element needs them.
- `currentTime` moves in steps of about 40 ms. `Ear` in `clock.js` takes the highest of the last quarter of a second, as for the sound card.
- **The clock of an element is late there, and the page puts it right by 65 ms.** We measured it with the microphone of one phone, in Firefox 162. The sound was there 49 ms before its time on the clock. No sound can arrive before it is played, so the clock is 49 ms late or more. A sound through an `AudioContext` on the same phone shows how long the microphone can need at most. So the clock is 91 ms late at most, and 65 ms is the best guess. We do not know if other phones are the same. If the clock of a phone is right, the picture is 65 ms early there. Viewers of television notice a picture that is early only from about 125 ms on, and one that is late from 45 ms on ([ITU-R BT.1359-1](https://www.itu.int/dms_pubrec/itu-r/rec/bt/R-REC-BT.1359-1-199811-I!!PDF-E.pdf)).
- `lateness()` in `way.js` has this number, for the same browsers in which `byFile()` takes the way of the element. `FilePlayer.delay` gives it to all that one sees with a sound, and to the moment of a tap. In each other browser it is 0, also with `?sound=file`.
- The clock jumps at both ends of an element. In the first tenth of a second and after the last samples have been handed over, Firefox tells which samples the mixer of Android has read, and not which ones one hears ([`aaudio_stream_get_position`](https://github.com/mozilla-firefox/firefox/blob/FIREFOX-ANDROID_162_0_RELEASE/media/libcubeb/src/cubeb_aaudio.cpp)). On the phone the clock was 100 ms further ahead at the start than in the middle, and 150 to 170 ms further at the end. In the middle it is late, so that is less beside the sound: about 35 to 105 ms ahead. So `Reel.clock` begins only after .1 seconds, and a piece has .4 seconds of silence behind it (`after`). Use `Reel.clock` for a new picture, and not `Reel.time`. `Reel.time` and `Reel.now` say what the element still has, and there nothing is put right. Who compares the microphone with the music finds its place once, between the start and the end, and keeps it.
- `sound.wake().createGain()` and its like do not work there. The page then shows one line with a link to the bug.

## A report of a sound

A visitor can report a sound with a form on GitHub or by email. `src/core/report.js` writes both, with the same lines: the page, the sounds that it has asked for (at most 8, the newest one first), the way of the sound, and the browser. To hear what the visitor heard, put the way into the address of the page before the `#`: `?sound=file` for “by file” and `?sound=live` for “live”. A sound that is new on the page needs no work for this, because `about()` of the player remembers it.

When a recording does not load, the player calls `failed()`, and the line under the title says it with the same links. MetroGnome and Conduct say it in their own line. In "Play along" one sees the line under the title after the music. A sound that is no instrument, such as the soft click, tells its name with `remember()`.

## The pace

A visitor listens and reads at the same time. So what plays by itself never hurries them. `src/core/pace.js` has the rule, and each player takes it from there:

- One pulse: a beat of 0.8 seconds, and a bar of four beats. Another instrument takes over after a whole bar at the earliest. Instruments of one step begin together, as a chord.
- A step stays until its new words are read, in whole bars (`hold(text, was)`): 13 letters in a second, and one second to see that the words are new. Words change only with a step.
- The new sound comes in while the old one fades away under it: `rise` and `fall` of `play()`, in seconds. `together()` and `gentle(sound)` set them, so no sound ends dry, also a calculated one. On the tape of a piece only the end is slow: a note begins there as its instrument does. A stroke keeps its own start. A chord is as loud as one instrument alone (`share(n)`), and a stroke in it is softer than a tone, because at first it is much louder.
- The chords take their notes from C D E G A, so each one goes with the next. `voiced(ranges, chord)` gives each instrument a note in the good part of its range.
- What dies away, such as a harp, sounds again softly once in a bar (`together(sound, notes, long)`), or at every second beat when nobody holds a tone.
- A walk does not last for ever: `joined(list, most, cost)` makes one step of near neighbors.
- `stroll({ step, ready, changed })` goes from step to step. It loads the next recordings ahead and waits for them. What the visitor does comes first: Pause rests at once, Play goes on from there, and the slider, a bar or a key ends the walk. It also rests when nobody sees the page, because the page is silent then.
- A piece of music keeps its own tempo, and the light follows each note. Only the words are calm: `told(bars, length, who, speed)` gives words for some bars together, and they change at a bar line. In a piece with named places, `guided(places, from, speed)` gives the sentence of each place. It begins with its place and stays until it is read, so the sentence after a short place comes later than its music.

| Player | A step |
| --- | --- |
| Instruments, Play the years | The new instruments of some years. Up to four of them hold a chord |
| Instruments, a key that is held down | One instrument, then the next one that has this note. A tune with short notes stays on one instrument |
| World, a key | The chosen instrument. Without one a tune stays on the instrument of its first key, and after a rest of a bar another one may begin (`who()` in `pace.js`) |
| Stage, Play the years | One ensemble, without a sound |
| Stage, Let them come in | A few related groups (`src/core/entrance.js`). At the end all play one chord. A player is lit while one hears him |
| Range, Hear this note, by section | Up to six players of one section (`turns()` in `src/core/entrance.js`). A section that does not have the note joins in the nearest octave (`octave()` in `src/core/ranges.js`) |
| Range, Hear this note, by instrument | One instrument |

In the Range the visitor chooses what comes after a step. "One at a time": the sound ends with its step. "Keep playing": it goes on, until all play once more together.

- Up to 24 instruments sound at once, and up to 3 synthesizers of them. Then the first ones make room: their light goes out, and the words say so. We measured the mixer on a busy computer: 24 held tones need 7 % of the time that they sound, 48 need 15 %, and a slow phone is about ten times slower.
- `spare(sound, noteOf)` in `pace.js` loads one recording of each instrument, the nearest one to the note. For A4 on 150 instruments these are 1.2 MB of 11.5 MB.
- An instrument with its own scale plays only by itself: one at a time, by instrument.

Test a new player with the ear and with a watch: note when each sound begins, who plays it, and how long each text stands.
