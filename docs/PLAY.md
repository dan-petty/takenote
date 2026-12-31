# How to play

The scene "How to play" (`src/scenes/play.js`) shows how one holds and plays an instrument, from the first weeks to a player of many years. A jointed wooden figure takes the posture and moves through the exercises. An exercise that is drawn wrong can hurt somebody, so words, poses and sources belong together.

| File | What is in it |
| --- | --- |
| `data/play/body.json` | For every player: exercises, warm-up, playing time, rest, warning signs, hearing |
| `data/play/<family>.json` | The guides of the instruments of one family, and short studies in ABC notation |
| `src/core/play.js` | Finds the guide of an instrument, sorts it into four steps, and keeps the clock of an exercise |
| `src/core/figure.js` | The figure as numbers: the lengths of its parts, the limits of its joints, and how a pose becomes a state |
| `src/core/poses.js` | The poses: with an instrument, and for each exercise |
| `src/instruments/build/manikin.js` | The turned wooden parts, and a large hand for small movements |
| `src/instruments/build/gym.js` | The things that belong to an exercise: a stool, a mat, an elastic band |

## A guide

`items` has one guide for each instrument id. `as` names an instrument that is played in the same way: the page then shows its own words first, and the words of the other instrument for all the rest.

| Field | Meaning |
| --- | --- |
| `form` | `how`: `sit`, `stand`, `floor`, `walk` or `machine`. `text`: how the body and the instrument come together. `points`: what is right at one place of the body. `at` is a name from `SPOTS` in `figure.js`, or `instrument` |
| `first` | The steps to the first sound |
| `technique` | From easy to hard: `name`, `how`, `try`, and `when`: `first year` or `years 2 to 5`. Without `when` the first half of the list belongs to the first year, and the rest to the years 2 to 5 |
| `faults` | `sign`, `cause`, `fix` |
| `grow` | Playing time for a step. The page draws blocks and pauses when `time` names both, such as "Blocks of 25 minutes with a pause of 5 minutes" |
| `strong`, `special` | Exercises of `body.json` with the reason for this instrument, and exercises at the instrument |
| `watch` | What often hurts, and what helps against it |

The figure takes the posture of `how`, and its hands go to the points of `hold` in the small model (see [MODELS.md](MODELS.md)). An instrument that stands on the floor or on a table keeps its height. If the guide says `stand` and the model was made for a player who sits, the figure sits, and the line below the title says so.

Each fact has a `ref`, the number of a source in `refs`. A statement on health also has `evidence`: `trial`, `review`, `study`, `survey`, `clinical` or `teachers`. The page shows it beside the source. `node tools/check.mjs` finds missing sources, unknown exercises and unknown places.

## A pose

A pose is a small object with angles in degrees and points in meters. The figure looks to +z, up is +y, and its left side is +x. `state()` in `figure.js` explains each word.

```js
{ at: [0, .884, 0], legs: { to: [.1, 0, 0], toe: 8 }, both: { up: 88, out: 68, elbow: 8, grip: 'fist' } }
```

- `both` and `legs` are for the two sides. `left`, `right`, `legLeft` and `legRight` change one side.
- An arm or a leg has angles, or a point that the hand or the foot must reach (`to`). `on: 'chest'` takes the point on another part, for a hand that lies there.
- Without a height in `at` the lowest point of the figure touches the floor.

An exercise in `EXERCISES` is a list of `[pose, seconds to get there, seconds to hold it, a short word for the player]`. Steps with the same word and no seconds to hold are one movement that does not stop on the way, such as a circle of the hands. Write the pose from the words under `figure` in `body.json`, and compare it with the source.

`node --test src/core/poses.test.mjs` moves the figure through each exercise in small steps. It fails when a joint turns further than a healthy joint does, when a part goes through the floor or through another part, or when a hand does not reach its place.
