// The colors of the styles: one can read each page, no two styles have the same pair, and the color of sound is far from both of them, also for somebody who does not see red and green well. See "Two colors" in docs/STYLES.md.
import test from 'node:test'; import assert from 'node:assert/strict';
import './crowd.mjs'; // it tells node where three.js is
const { styles } = await import('../src/styles/index.js'), by = Object.fromEntries(styles.map(s => [s.id, s])), u = id => by[id].uniforms;
/** The two colors as a drawing shows them: the ink of the lines, or the paint. */
const PAIRS = { woodcut: [u('woodcut').uInk, u('woodcut').uSage], copper: [u('copper').uInk, over(u('copper').uPaper, u('copper').uSlate)], chromo: [u('chromo').uVio, u('chromo').uSea], poster: [u('poster').uBlue, u('poster').uVer], sleeve: [over(u('sleeve').uPaper, u('sleeve').uTint), u('sleeve').uDisc], panel: [u('panel').uOne, u('panel').uTwo], studio: [u('studio').uOne, u('studio').uTwo] };
const SOUND = { woodcut: u('woodcut').uRed, copper: over(u('copper').uPaper, u('copper').uWash), chromo: u('chromo').uVer, poster: u('poster').uSun, sleeve: u('sleeve').uSpot, panel: u('panel').uLed, studio: u('studio').uWarm };
// Usual sight, and the two usual kinds of color blindness after Machado, Oliveira and Fernandes, 2009, at full strength.
const SIGHT = { usual: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], deuteranopia: [[.367322, .860646, -.227968], [.280085, .672501, .047413], [-.01182, .04294, .968881]], protanopia: [[.152286, 1.052583, -.204868], [.114503, .786281, .099216], [-.003882, -.048116, 1.051998]] };
function bytes(c) { return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); }
/** A transparent ink on a paper. */
function over(a, b) { const q = bytes(b); return '#' + bytes(a).map((v, i) => Math.round(v * q[i] / 255).toString(16).padStart(2, '0')).join(''); }
const linear = c => bytes(c).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), light = c => linear(c).reduce((y, v, i) => y + [.2126, .7152, .0722][i] * v, 0), contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const lab = (c, k) => { const l = linear(c), [r, g, b] = SIGHT[k].map(m => Math.min(1, Math.max(0, m.reduce((s, v, i) => s + v * l[i], 0)))), [x, y, z] = [(.4125 * r + .3576 * g + .1804 * b) / .9505, .2127 * r + .7152 * g + .0722 * b, (.0193 * r + .1192 * g + .9503 * b) / 1.0888].map(v => v > .008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
const far = (a, b, k = 'usual') => { const q = lab(b, k); return Math.hypot(...lab(a, k).map((v, i) => v - q[i])); };

test('one can read the letters of each style, and what is on, on its paper', () => {
  for (const { id, css } of styles) for (const [name, least] of [['ink', 7], ['soft', 4.5], ['signal', 4.5]]) { const c = contrast(css[name], css.paper); assert.ok(c >= least, `${id}: ${name} ${css[name]} on ${css.paper} has ${c.toFixed(2)}`); }
});

test('no two styles have the same pair of colors', () => {
  const ids = Object.keys(PAIRS); for (const [i, a] of ids.entries()) for (const b of ids.slice(i + 1)) { const d = Math.max(...[0, 1].map(k => far(PAIRS[a][k], PAIRS[b][k]))); assert.ok(d > 30, `${a} and ${b}: ${d.toFixed(0)}`); }
});

test('the color of sound is far from both colors of its style, for each kind of sight', () => {
  for (const [id, pair] of Object.entries(PAIRS)) for (const c of pair) for (const k in SIGHT) { const d = far(SOUND[id], c, k); assert.ok(d > 20, `${id}: ${SOUND[id]} is ${d.toFixed(0)} from ${c} (${k})`); }
});
