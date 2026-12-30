# Styles

A style is one file in `src/styles/`. The engine draws the scene once into buffers (tone, normal, part, depth, material), and the style paints the picture from them. So each scene works in each style. `src/styles/index.js` has the list and the order of the menu.

| Style | Technique | Period |
| --- | --- | --- |
| `ages` | Of its time: each part in the style of its period, on the sheet of `studio` | all |
| `woodcut` | black lines around the form, a second block in red | until 1649 |
| `copper` | fine lines along the form, never solid black | 1650 to 1799 |
| `chromo` | four stones with dots set by hand | 1800 to 1899 |
| `poster` | six flat inks, no outlines | 1900 to 1945 |
| `sleeve` | black halftone photograph and flat color | 1946 to 1967 |
| `panel` | front of a synthesizer, true colors, red lights | 1968 to 1999 |
| `studio` | photograph on a gray sweep, true colors | since 2000 |

## How a style is made

```js
export default {
  id, name, note, scheme: 'light' /* or 'dark' */,
  css: { paper, ink, soft, signal, font, label, size, 'label-size', display, 'head-weight', 'key-white', 'key-black' },
  light: [-.6, .7, .3], edge: { sil, part, crease, creaseCos, jump }, fine: .5, ss: 2, ao: 1, aoRadius: .05, glow: 0,
  roles: roles(ink, sound, other, edge), uniforms: { uPaper: '#f3e6c8' }, paint: `vec3 paint(G g, E e, vec2 px){ ... }`,
};
```

- `paint` returns the color of one pixel. `G` and `E` stand in `src/core/glsl.js`: `g.bg` (nothing here), `g.kind` (`SOLID`, `CUT`, `GROUND`), `g.mat`, `g.tone`, `g.ndl` and `g.sun` (light and shadow), `g.ao`, `g.n`, `g.w`, `g.grain`, `g.sound`; `e.sil`, `e.part`, `e.crease` (the lines). `ownEdges: true` if the style calls `edges()` itself or needs none.
- `src/styles/lib.js` has what the styles share: `env()` (a studio reflected in polished metal), `rule()`, `draw()` and `slide()` (lines that belong to the object and keep their distance on the screen), `along()` (the axis of the form, also on a bent tube), `seeds()` (dots by hand), `beside()`, `pointed()`, and `stuff()`, the one table of true colors.
- `g.turned` says that a body is round about its grain, like a bell: lines around it are true circles. `g.slim` marks a string, a wire or a thin rod, only some pixels wide. The engine makes it at least 1.1 css pixels wide (2.1 while it sounds), or it would break into dots. It has no contour, no light and no dark side: `string()` in `lib.js` says if it is a dark line, a light one over something dark, one that sounds, or the gap between two that sound.
- `uMiddle` is the middle of the drawing on the page and its height, in pixels. `sleeve` puts its yellow disc there. `uFaint` is 1, and less among tiny things: a line cannot get finer than a pixel, so multiply the ink of contours by it, or a field of small instruments turns black.
- Patterns stand in css pixels: `vec2 q = anchored(px)`. Then they do not slide when the view moves.
- `finish(c, glow, px)` is optional and works on the whole picture, lines included. In the mixed style only the one of the base sheet runs.
- Fonts: add the family to the list in `index.html` and end each stack with `type(name, rest)`: it adds Libertinus Serif for ♭, ♮ and ♯. The browser gets the file of a font only when a style uses it.

## Materials

Models use the names of `src/core/materials.js`. The accent and the tone of a part arrive in the shader as `g.mat`: `M_SPRUCE`, `M_VARNISH`, `M_BRASS` and so on. A part without an accent and with a tone below .2 is `M_EBONY` (ebony, black plastic, lacquer). Other parts without an accent are 0: use the tone. `M_SCREEN` below .3 is a display, above it a circuit board. Painted copies (`kit.paint`) keep all this. There is no second number for the material.

`g.grain` is the long axis of the part. The engine finds it from the points of the mesh. `userData.grain = [x, y, z]` sets another one.

A floor or a sheet needs `kind: KIND.ground`. Only then a style can lay its paper, its floor and its shadows there.

## Sound

`eng.sounds(nodes, level = 1)` marks all parts under these nodes as sounding, and nothing else. `eng.sounds(null)` is silence. `{ mesh, at, n }` marks some copies of an instanced mesh. By hand: `mesh.userData.sound`, from 0 to 1, or a list with a number for each copy, and then `eng.touch()`. A part with the hint `M.sound` (a fingertip, the wave of a synthesizer, a lamp) is only there while something sounds, so it always counts as sounding.

- **The color of sound is used for nothing else.** A reader learns it once for each style. So `signal` and `fibre` lines, the marks and the pointer have other colors.
- **Color is never the only sign.** A part that sounds also has a gap or a heavy contour around it: `beside()`.
- The level changes an amount that belongs to the technique: the width of the red line, the strength of the wash, the cover of the stone, the place of the border between light and dark. It is not an opacity.
- `eng.highlight(nodes)` is for the pointer. It draws a band of ink inside the border.

## Fine

Lines that suit a violin over half the page make a black blot of a trumpet that is 100 pixels long. So the lines, the dots and the contours get finer with the size of a typical thing: `uFine = clamp(css pixels of the thing / 420, fine of the style, 1)`. A scene says how large a typical thing is: `thing` in world units beside `view` (an instrument, a player, a plinth). Without it the engine takes .6 of the height of the view. The value changes in steps of 1/3 octave, and only when the view is at rest, so nothing flickers while one zooms.

## Of its time

A part, or any parent of it, has `userData.era` from 1 to 7 (`eraOf(year)` in `src/core/ages.js`). Each style paints the parts of its period in small tiles, so seven styles cost little more than one. The light and the soft shadow under everything are those of `studio`. Letters on a sheet take the ink of its style: `eng.style.ages?.[era]?.css.ink`, or the css variables `--letters-4` and `--letters-6` for the two dark sheets.
