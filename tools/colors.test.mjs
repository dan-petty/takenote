// The colors of the styles: letters that one can read, pairs that differ, a third color that is quiet, and a color of sound that is clear for everybody. docs/STYLES.md says what the first and the second color are.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const ids = fs.readFileSync(new URL('../src/styles/index.js', import.meta.url), 'utf8').match(/const ids = \[(.*?)\]/s)[1].match(/[\w-]+/g), styles = await Promise.all(ids.map(async id => (await import(`../src/styles/${id}.js`)).default));
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)), dot = (m, c) => m.map(r => r.reduce((s, v, i) => s + v * c[i], 0)), light = c => dot([[.2126, .7152, .0722]], rgb(c))[0];
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
/** How far two colors are from each other in Lab, as somebody sees them who sees all colors, or who does not see green (deutan) or red (protan) well. The numbers are those of Machado, 2009. */
const SIGHT = { usual: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], deutan: [[.367322, .860646, -.227968], [.280085, .672501, .047413], [-.01182, .04294, .968881]], protan: [[.152286, 1.052583, -.204868], [.114503, .786281, .099216], [-.003882, -.048116, 1.051998]] };
const lab = (c, sight) => { const [x, y, z] = dot([[.43395, .37622, .18983], [.21267, .71515, .07218], [.01776, .10947, .87277]], dot(SIGHT[sight], rgb(c)).map(v => Math.min(1, Math.max(0, v)))).map(v => (v > .008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116)); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
const far = (a, b, sight = 'usual') => { const p = lab(a, sight), q = lab(b, sight); return Math.hypot(...p.map((v, i) => v - q[i])); };

test('letters are clear on the paper of each style, and on the key that sounds', () => {
  for (const { id, css: c } of styles) for (const [a, b, least] of [['ink', 'paper', 7], ['soft', 'paper', 4.5], ['signal', 'paper', 4.5], ['ink', 'quiet', 4.5], ['key-white', 'key-black', 12]]) assert.ok(contrast(c[a], c[b]) >= least, `${id}: ${a} on ${b} has ${contrast(c[a], c[b]).toFixed(2)}`);
});

test('a pale button that is on is darker or lighter than the paper, and has not only another color', () => {
  for (const { id, css: c } of styles) assert.ok(contrast(c.quiet, c.paper) >= 1.1, `${id}: quiet on paper has ${contrast(c.quiet, c.paper).toFixed(2)}`);
});

test('no two styles have the same pair of colors', () => {
  const pair = (s, t) => far(s.css.ink, t.css.ink) + far(s.css.second, t.css.second); styles.forEach((s, i) => { for (const t of styles.slice(i + 1)) assert.ok(pair(s, t) > 50, `${s.id} and ${t.id}: ${pair(s, t).toFixed(0)}`); });
});

test('the third color is quieter than the two others, so that they stand out', () => {
  const strong = c => Math.hypot(...lab(c, 'usual').slice(1)); // 0 is gray
  for (const { id, css: c, uniforms: u } of styles) { const pair = Math.max(strong(u.uFirst ?? c.ink), strong(u.uSecond ?? c.second)); for (const k of ['third', 'quiet']) assert.ok(strong(c[k]) < .75 * pair, `${id}: ${k} has ${strong(c[k]).toFixed(0)}, and the strong ones ${pair.toFixed(0)}`); }
});

test('the color of sound is clear beside the paper, both colors, wood and brass, for three kinds of sight', () => {
  const TRUE = ['#944020' /* varnish */, '#d6a159' /* spruce */, '#dfaa54' /* brass */], WOOD = { woodcut: ['uTone'], copper: ['uBistre'], chromo: ['uYel', 'uBro'], poster: ['uRed', 'uWood', 'uTan'], sleeve: ['uTint'] };
  for (const { id, css, roles, uniforms: u } of styles) for (const sight in SIGHT) for (const c of [css.paper, css.ink, css.second, css.third, css.quiet, u.uFirst, ...(WOOD[id]?.map(k => u[k]) ?? TRUE)].filter(Boolean)) { const d = far(roles.sound.color, c, sight); assert.ok(d > 20, `${id}, ${sight}: sound is ${d.toFixed(0)} from ${c}`); }
});
