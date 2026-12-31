// The figure of the scene How to play with each small model, as src/scenes/play.js puts them together. The tests in src/core/ know no model.
import test from 'node:test'; import assert from 'node:assert/strict'; import { kit, list } from './crowd.mjs'; import { guides, lib } from './data.mjs';
import { faults, state } from '../src/core/figure.js'; import { playing } from '../src/core/poses.js';
test('each player reaches the instrument with the hands that its model asks for, turns no joint too far, and has no arm in the body', () => {
  const bad = []; for (const x of lib.values()) {
    if (!guides.has(x.id)) continue; const { hold, make } = (x.section !== 'voice' && list[x.id]) || {}; if (!hold?.hands) continue; const thing = kit.at(kit.turn(make(kit), ...(hold.turn || [0, 0, 0])), ...hold.at); thing.updateMatrixWorld(true);
    const { pose } = playing(x, { ...hold, floor: new kit.T.Box3().setFromObject(thing).min.y < .05 }, guides.get(x.id).form.how), s = state(pose); hold.hands.forEach((h, i) => { if (h && !pose[i ? 'left' : 'right'].to) bad.push(`${x.id}: the ${i ? 'left' : 'right'} hand stays away`); }); bad.push(...faults(s, { touch: .03, deep: .03 }).map(f => `${x.id}: ${f}`));
  } assert.deepEqual(bad, []);
});
