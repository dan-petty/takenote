# Styles

A style is one file in `src/styles/`. The engine draws the scene once into buffers (tone, normal, part, depth, material), and the style paints the picture from them. So each scene works in each style. `src/styles/index.js` has the list and the order of the menu.

| Style | Technique | Period |
| --- | --- | --- |
| `ages` | Of its time: each part in the style of its period, on the sheet of `studio` | all |
| `woodcut` | one set of black strokes around the form, a block of soft green for paint and leather, one of pale gray lilac for most clothes, one of ochre for wood, one of red for sound | until 1649 |
| `copper` | one set of fine raspberry lines along the form, never solid, washes of sea green, of ivory on most clothes, and of bistre on wood | 1650 to 1799 |
| `chromo` | flat yellow, violet and pale rose under red, green and violet dots, and brown ones only on wood | 1800 to 1899 |
| `poster` | flat inks with hard borders, no outlines | 1900 to 1945 |
| `sleeve` | black halftone photograph, flat green, yellow and dusty pink | 1946 to 1967 |
| `panel` | front of a synthesizer, true colors, yellow lights | 1968 to 1999 |
| `studio` | photograph on a gray sweep, true colors | since 2000 |

## How a style is made

```js
export default {
  id, name, note, scheme: 'light' /* or 'dark' */,
  css: { paper, ink, soft, second, third, quiet, signal, font, label, size, 'label-size', line, display, 'head-weight', 'key-white', 'key-black' },
  light: [-.6, .7, .3], edge: { sil, part, crease, creaseCos, jump }, fine: .5, ss: 2, aoRadius: .05, glow: 0, reach: 12,
  roles: roles(ink, sound, other, edge), uniforms: { uPaper: paper, uFirst, uSecond: second, uThird: third }, paint: `vec3 paint(G g, vec2 px){ ... }`,
};
```

- `paint` returns the color of one pixel. `G` and `E` stand in `src/core/glsl.js`: `g.bg` (nothing here), `g.kind` (`SOLID`, `CUT`, `GROUND`), `g.mat`, `g.tone`, `g.ndl` and `g.sun` (light and shadow), `g.ao`, `g.n`, `g.w`, `g.grain`, `g.sound`. `E e = edges(px, g)` finds the lines: `e.sil`, `e.part`, `e.crease`. A style without a contour on the paper calls it only for the parts. With a heavy contour and a dark strip around what sounds, call `edges(px, g, true)`: then a sounding part has no second line inside, or a small one would be all black.
- `src/styles/lib.js` has what the styles share: `env()` (a studio reflected in polished metal), `rule()` and `slide()` (lines that belong to the object and keep their distance on the screen), `lattice()` and `dots()` (round dots that keep their places on the page), `calm()` (a pattern among tiny things becomes an even grey), `jet()` (a black thing: strokes on it are light, or it looks like dark wood), `beside()`, `pointed()`, and `stuff()`, the one table of true colors.
- `g.turned` says that a body is round about its grain, like a bell: lines around it are true circles. `g.slim` marks a string, a wire or a thin rod, only some pixels wide. The engine makes it at least 1.1 css pixels wide (2.1 while it sounds), or it would break into dots. It has no contour, no light and no dark side: `string()` in `lib.js` says if it is a dark line, a light one over something dark, one that sounds, or the gap between two that sound. A painted model of one rod says its radius itself, in `userData.slim`, as the staff of the MetroGnome does: it is at least 1.6 css pixels wide and keeps its colors, and it is only a line where it would be thinner than half a pixel.
- `uMiddle` is the middle of the drawing on the page and its height, in pixels. `sleeve` puts its yellow disc there. `uFaint` is 1, and less among tiny things: a line cannot get finer than a pixel, so multiply the ink of contours by it, or a field of small instruments turns black.
- Patterns stand in css pixels: `vec2 q = anchored(px)`. Then they do not slide when the view moves.
- `finish(c, glow, px)` is optional and works on the whole picture, lines included. In the mixed style only the one of the base sheet runs.
- `reach` says how many css pixels a thing changes around it, with its lines, its glow and the shadow that it throws on the paper. A part that moves in each picture, such as the arm of the MetroGnome, is drawn again with so much around it (`eng.stir()`), and the rest of the picture stays. Too small, and it leaves traces.
- A style does nothing for what stands far behind (`userData.far`), such as the tower behind the MetroGnome. The engine paints the picture as if it were not there, and then it paints the far things over the paper with the same program, pale: `laid()` and `HAZE` in `src/core/glsl.js`. Strong colors get paler than quiet ones, `calm()` gives an even gray in place of a pattern, and the contour of what is near stays whole. What lies flat on the sheet (`userData.flat`) throws no shadow on it: `studio` reads that in the blue part of `tAO`.
- `line` is how strong the style draws the thin lines of a small picture on the page, as of the fingers in "Play along": more than 1 for a woodcut, less for a copperplate.
- Fonts: add the family to the list in `index.html` and end each stack with `type(name, rest)`: it adds Libertinus Serif for ♭, ♮ and ♯. The browser gets the file of a font only when a style uses it.

## Two strong colors, a quiet one, and one for sound

Each style has a pair of colors that no other style has. The **first** color is the ink: letters, buttons, lines, and the large things that somebody has painted (`M.paint`), such as the hat of the MetroGnome, and dark clothes. The **second** one stands beside it: leather (`M.leather`), felt, the floor or the disc, and a strip below the button of the scene. In a painting style `uFirst` is the first color and `uSecond` the second one as they look on a thing, often lighter than on the page.

The **third** one is quiet, and it has the largest things: most clothes (`M.linen`), a choir, and the land and the frame of the map. In a style it is `uThird`, and `M_CALM` is its material. When two strong colors are everywhere, no place is strong. So give a strong color to what is small or to what matters, and the third one to all that is large. Then there is one color for **sound**, which nothing else has.

| Style | First | Second | Third | Sound | Paper | Brown |
| --- | --- | --- | --- | --- | --- | --- |
| `woodcut` | black | soft green | pale gray lilac | red | pale rag paper | a flat block of ochre on wood, but not on spruce, and a darker one on the stump of the MetroGnome |
| `copper` | raspberry red | sea foam, a pale green | ivory | violet | white with a little green | a pale wash on wood |
| `chromo` | violet | leaf green | pale rose | cold pink red | white card | the dark dots on wood |
| `poster` | salmon pink | blue, also the paper | gray sea green | yellow | night blue | the dark side of wood, and dark wood |
| `sleeve` | dark green | sun yellow | dusty pink | vermilion | warm cream | none: the photograph is black |
| `panel` | turquoise | magenta | gray lavender | yellow light | black | the true colors of wood, varnish a little darker |
| `studio` | wine red | dark gray | cool sage gray | violet light | gray | the true colors of wood |
| `ages` | petrol, a dark blue green | old rose | pale sage | as in the style of each part, and violet light | gray, the sweep of `studio` | as in the style of each part |

Some pairs have a source in the prints of their time. Books of the 16th and 17th centuries are printed in black and red, so there red is what sounds. Gilles Demarteau printed [Pastorale](https://www.metmuseum.org/art/collection/search/414872), 18th century, "in red and black ink". The dark violet stands in [La Loïe Fuller](https://collections.lacma.org/object/60105) by Jules Chéret, 1893. Turquoise are the buttons of the Yamaha DX7, 1983. The other colors are our own choice.

- **Brown is for wood** (`wood(g.mat)`), and for nothing else. Most instruments are wood, so brown comes by itself. Leather, cloth and painted things are never drawn as varnish. The few instruments with brown leather all around them, such as the oboe da caccia, take the hint of a wood in their model.
- Blue is the second color of `poster` and of no other style, and never the color of sound: blue notes beside wood are blue and brown again.
- In `studio` and `panel` light and shadow make a color darker. A dark orange, yellow or rose is brown, so the two colors there are cool ones.
- The hat of the MetroGnome is never red beside his white beard. So `copper` gives paint the second color, and cloth a light wash of the first one. In `woodcut` it is soft green.
- On the Stage the clothes tell the families apart: the brass has the first color, the woodwinds the second one, and all others the third one. So an orchestra is calm, and a few players stand out.
- Buttons have two ranks. The button of the scene, and one that starts or stops something ("Play", "Begin", "Stop"), are full of ink. Each other choice that is on has the pale color `quiet` with a line of ink. In CSS these are `--on`, `--on-ink` and `--on-line`: a new button with `aria-pressed` gets them by itself. The pale color alone is not enough: a person who sees no colors sees only the line, so keep it, also below the ring of the keyboard. A choice with a tick, as in "Who plays", needs no line: the tick says it without a color, and many lines in one list are loud. What shows the moment and is no choice, such as the beat that counts and the right answer in "Read music", stays full of ink.
- The papers differ from each other, and only one of them is a warm cream.

A new style keeps this. Look at it beside the others with "Compare styles", and look at its color of sound beside wood, beside brass and beside both colors, also as a person sees it who does not see red and green well. Violet, blue green and a strong yellow stay clear there beside wood, and red and orange less so: the nearest pairs are the red of `woodcut` beside ochre and the pink red of `chromo` beside brown. On the paper, `ink` has a contrast of at least 7 to 1, and `soft` and `signal` of at least 4.5 to 1. So has `ink` on `quiet`, and `quiet` is a little darker or lighter than the paper, at least 1.1 to 1. The third color and `quiet` have at most three quarters of the color of the stronger one of the pair. `node --test tools/colors.test.mjs` calculates it.

## Light patterns

`paint` runs for each pixel of a picture that has two pixels for each css pixel in each direction, about three million times on a usual screen. So a style stays simple:

- Give each material one flat tone, and show light and shadow with one pattern: one set of strokes, or one screen of dots.
- Use a hard step for the border of a pattern. Do not calculate noise for paper, fibers or a hand that trembles.
- Return the color of the paper (`g.bg`) before all else that is slow. There `sampleG()` reads the buffers only once.
- Read only the pixels around that you need. A loop over eight places costs more than all other work of a pixel.
- Let lines belong to the object (`rule()`) or to the page (`lattice()`), and never make a soft edge narrower than one pixel of the buffer. Then nothing shimmers while the drawing turns. Give lines at least 3 css pixels from one to the next. Lines that are level on the page, such as a shadow on the ground, stand on whole css pixels (`hatch()`), or light and dark bands run through them.
- One body has one grain. If a body is a row of tubes, give it the grain of a tube (`grain: [0, 1, 0]` in its hint), or the strokes run across all tubes.
- While something sounds, `beside()` reads 8 places for each pixel. `alone()` lets `edges()` and `beside()` skip the paper that has nothing within 8 pixels: this is most of a picture. So let no strip or contour reach farther than 8 pixels of the buffer. Measure a style with sound and without sound.

## Materials

Models use the names of `src/core/materials.js`. The accent and the tone of a part arrive in the shader as `g.mat`: `M_SPRUCE`, `M_VARNISH`, `M_BRASS` and so on. A part without an accent and with a tone below .2 is `M_EBONY` (ebony, black plastic, lacquer). Other parts without an accent are 0: use the tone. `M_SCREEN` below .3 is a display, above it a circuit board. Painted copies (`kit.paint`) keep all this.

A second number says how light lies on a thing, and it changes no color: `g.soft` is `S_WOOL` (also linen, a rope and moss), `S_WORN` (old leather and wood that hands have used for long, also skin), `S_HAIR`, or 0 for all other things. A model asks for it with `soft(M.paint, 'wool')`, or with `softly({ wool: ['paint'] })` for all that it makes. So the hat of the MetroGnome has one flat color in each style, but it is felt and not lacquer. `shine()` is 0 on a soft thing, in each style. The two styles that look like color photographs, `panel` and `studio`, give it `supple()` from `lib.js` in place of gloss: light that goes a little around the form, and light on the short fibres at the outline of wool and hair. `g.nap` has the fine spots of felt and leather and the lines along hair, from -1 to 1. It is 0 if the mesh has no `aNap`, see [MODELS.md](MODELS.md#rules-for-both). Instruments with varnish, lacquer and plastic stay hard.

`M_PAINT` has the first color of the style, `M_CLOTH`, which is leather and strong cloth, the second one, and `M_CALM`, which is most clothes and the land on the map, the third one. In `copper` and `woodcut` paint has the second color, for the sake of the hat. Their tone says only how dark they are, and in `woodcut` paint with a tone below .3 is solid black. `M_RED` is for a red thing that is no wood, such as a toadstool: varnish is brown in some styles. It is a warm red, never the color of sound, and it gets no block, wash or brown of wood. `M_SILVERED` is dead wood that the weather has turned gray. It is a warm gray, and no metal. `M_TAN` is the skin of somebody who works outside: a light, warm tan. A tone below .8 is a place that gets more sun, such as the nose. It is never brown, which is for wood, and never red. `M_GRIZZLED` is hair that turns gray. Small parts have both, so each style needs them as one clear tone: a tint of its paper, a few more lines, or a flat stone without dots.

`M_WALL` is the walls of a fairy tower. Each style has one calm ink for them, `uWall`: ochre for the stump, gray for the stone column, and no brown in any other style. This ink is at least 15 steps of lightness (L*, from 0 to 100) from the paper and the floor of its style and from the sheet of `studio`, with a contrast of at least 1.5. So the tower is one clear body when it is only 40 pixels high, and also for a person who sees no colors. It is not the color of the players, and never the color of sound. Do not draw more lines on the walls to make them clear. `node --test tools/tower.test.mjs` checks the ink of each style.

`g.grain` is the long axis of the part. The engine finds it from the points of the mesh. `userData.grain = [x, y, z]` sets another one.

A floor or a sheet needs `kind: KIND.ground`. Only then a style can lay its paper, its floor and its shadows there.

## Sound

`eng.sounds(nodes, level = 1)` marks all parts under these nodes as sounding, and nothing else. `eng.sounds(null)` is silence. `{ mesh, at, n }` marks some copies of an instanced mesh. By hand: `mesh.userData.sound`, from 0 to 1, or a list with a number for each copy, and then `eng.tune()`. A part with the hint `M.sound` (a fingertip, the wave of a synthesizer, a lamp) is only there while something sounds, so it always counts as sounding.

- **The color of sound is used for nothing else.** A reader learns it once for each style. So `signal` and `fibre` lines, the marks and the pointer have other colors.
- **Color is never the only sign.** A part that sounds also has a gap or a heavy contour around it: `beside()`.
- The level changes an amount that belongs to the technique: the width of the red line, the strength of the wash, the cover of the stone, the place of the border between light and dark. It is not an opacity.
- `eng.highlight(nodes)` is for the pointer and for a chosen thing, such as a card on the map. It draws a band of ink inside the border, and a little ink on the face. So each style calls `pointed()` also where it paints the ground.

## Fine

Lines that suit a violin over half the page make a black blot of a trumpet that is 100 pixels long. So the lines, the dots and the contours get finer with the size of a typical thing: `uFine = clamp(css pixels of the thing / 420, fine of the style, 1)`. A scene says how large a typical thing is: `thing` in world units beside `view` (an instrument, a player, a plinth). Without it the engine takes .6 of the height of the view. The value changes in steps of 1/3 octave, and only when the view is at rest, so nothing flickers while one zooms.

## Of its time

A part, or any parent of it, has `userData.era` from 1 to 7 (`eraOf(year)` in `src/core/ages.js`). Each style paints the parts of its period in small tiles, so seven styles cost little more than one. The light and the soft shadow under everything are those of `studio`. Letters on a sheet take the ink of its style: `eng.style.ages?.[era]?.css.ink`, or the css variables `--letters-4` and `--letters-6` for the two dark sheets.
