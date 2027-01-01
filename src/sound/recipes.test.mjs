import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { acoustic } from './acoustic.js'; import { recipes, there } from './recipes.js'; import { world } from './world.js'; import { dies } from '../core/pace.js';

const items = ['sounds', 'sounds-world'].flatMap(f => Object.entries(JSON.parse(fs.readFileSync(new URL(`../../data/${f}.json`, import.meta.url))).items)).filter(([, s]) => s.recipe);
const param = () => new Proxy({ value: 0 }, { get: (o, k) => k in o ? o[k] : () => param() });
const node = o => new Proxy({ connect: to => to, disconnect() {}, start() {}, stop() {}, addEventListener() {}, ...o }, { get: (t, k) => k in t ? t[k] : t[k] = param() });
/** An audio context that only counts: the sources of one note, each with its loop or without. */
const count = () => { const sources = []; return { sources, c: new Proxy({ sampleRate: 24000, currentTime: 0, destination: node(), createBuffer: (_, length, rate) => { const d = new Float32Array(length); return { length, duration: length / rate, sampleRate: rate, numberOfChannels: 1, copyToChannel: x => d.set(x), getChannelData: () => d }; }, createBufferSource: () => { const s = node({ loop: false }); sources.push(s); return s; } }, { get: (o, k) => k in o ? o[k] : /^create/.test(String(k)) ? () => node() : undefined }) }; };

test('the recipes of the world come when the first of them is to sound', async () => {
  const mine = Object.keys(world), before = Object.keys(recipes); assert.deepEqual(mine.filter(n => before.includes(n)), [], 'two recipes with one name'); await there(); await there('plucked'); assert.equal(Object.keys(recipes).length, before.length); await there(mine[0]); for (const n of mine) assert.equal(recipes[n], world[n], n);
});

test('each calculated sound has its recipe', () => { for (const [id, s] of items) assert.equal(typeof recipes[s.recipe], 'function', id); });

test('a sound that the players take for a stroke dies away, and one that they hold goes on', () => {
  const played = { ...acoustic, ...world }, wrong = [];
  for (const [id, s] of items) { if (!(s.recipe in played)) continue; const { c, sources } = count(), note = s.pads?.[0][0] ?? 60; recipes[s.recipe](c, {}, { note, hz: 440 * 2 ** ((note - 69) / 12), at: 0, force: .8, ...s.with }); if (sources.some(x => x.loop) === dies(s)) wrong.push(id); }
  assert.deepEqual(wrong, [], 'add the recipe to STRUCK in src/core/pace.js if it dies away');
});
