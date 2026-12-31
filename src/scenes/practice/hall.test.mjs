// node --test src/scenes/practice/hall.test.mjs   The musicians come one after the other, so that the page never builds all of them at once.
import { ensembles } from '../../../tools/crowd.mjs'; import test from 'node:test'; import assert from 'node:assert/strict'; import { LEVELS } from './levels.js';
const kit = await import('../../core/kit.js'), { hall, invite } = await import('./hall.js'), pieces = [...new Set(LEVELS.flatMap(l => l.pieces || []))].map(id => ensembles.find(e => e.id === id));
/** A list of models that writes down what is built between two breaths of the page. */
class Models extends Map { made = 0; set(k, v) { this.made++; return super.set(k, v); } }
test('each musician is built alone, and when all take their seats nobody is missing', async t => {
  for (const e of pieces) await t.test(e.id, async () => { const models = new Models(), most = []; let was = 0; await invite(kit, e, models, () => { most.push(models.made - was); was = models.made; return true; }); most.push(models.made - was); assert.ok(Math.max(...most.slice(2)) <= 1, `${most}`); const all = models.made, { groups, chief } = await hall(kit, new Map(), e, models); assert.equal(models.made, all); assert.equal(groups.length, e.players.length); assert.equal(!!chief, !!e.podium); });
});
test('the music comes first: nobody is built after it has begun', async () => { const models = new Models(); await invite(kit, pieces[0], models, () => models.made < 3); assert.ok(models.made < 6); });
