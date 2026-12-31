// The figure of the scene How to play with each small model, as src/scenes/play.js puts them together. The tests in src/core/ know no model.
import test from 'node:test'; import assert from 'node:assert/strict'; import { kit, list } from './crowd.mjs'; import { json, lib, names } from './data.mjs';
import { faults, state } from '../src/core/figure.js'; import { guide } from '../src/core/play.js'; import { playing } from '../src/core/poses.js';
const hows = new Map(names('data/play').filter(f => f !== 'body.json').flatMap(f => { const file = json(`play/${f.slice(0, -5)}`); return Object.keys(file.items).map(id => [id, guide(id, file).form.how]); }));
test('each player reaches the instrument with the hands that its model asks for, turns no joint too far, and has no arm in the body', () => {
  const bad = []; for (const x of lib.values()) {
    const { hold, make } = (x.section !== 'voice' && list[x.id]) || {}; if (!hold?.hands) continue; const thing = kit.at(kit.turn(make(kit), ...(hold.turn || [0, 0, 0])), ...hold.at); thing.updateMatrixWorld(true);
    const { pose } = playing(x, { ...hold, floor: new kit.T.Box3().setFromObject(thing).min.y < .05 }, hows.get(x.id)), s = state(pose); hold.hands.forEach((h, i) => { if (h && !pose[i ? 'left' : 'right'].to) bad.push(`${x.id}: the ${i ? 'left' : 'right'} hand stays away`); }); bad.push(...faults(s, { touch: .03, deep: .03 }).map(f => `${x.id}: ${f}`));
  } assert.deepEqual(bad, []);
});
