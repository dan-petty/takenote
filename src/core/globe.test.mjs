import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { area, beside, place, rings, within } from './globe.js';
const { land, water } = rings(JSON.parse(readFileSync(new URL('../../data/land.json', import.meta.url)))), on = p => land.some(r => within(r, place(p))) && !water.some(r => within(r, place(p))), near = p => Math.min(...land.map(r => beside(r, place(p))));
const KM = (6371 / 10) ** 2 / 1e6; // million square kilometers in one square unit

test('each land has its true size', () => { const of = p => area(land.find(r => within(r, place(p)))) * KM; for (const [name, p, size] of [['Australia', [134, -25], 7.6], ['Greenland', [-40, 72], 2.13], ['Madagascar', [47, -19], .587], ['the main island of Japan', [138, 36], .228]]) assert.ok(Math.abs(of(p) / size - 1) < .05, `${name}: ${of(p).toFixed(3)}`); });
test('north is up and east is right', () => { const [a, b, c] = [place([0, 0]), place([0, 50]), place([50, 0])]; assert.ok(b[1] < a[1] && c[0] > a[0]); });
test('the board is not cut through a land: Alaska stands beside Canada, and the islands of the Pacific stand together', () => { assert.ok(place([-165, 62])[0] < place([-120, 62])[0]); const [x, y] = [place([-175, -21]), place([175, -18])]; assert.ok(Math.hypot(x[0] - y[0], x[1] - y[1]) < 2); });
test('towns stand on the land, lakes and the sea do not', () => { for (const p of [[10.02, 45.13], [-7.6, 33.57], [116.4, 39.9], [115.2, -8.5], [-68.15, -16.5], [31.05, -17.83], [149, -6]]) assert.ok(on(p) || near(p) < .06, String(p)); for (const p of [[51, 42], [-30, 30], [80, -30]]) assert.ok(!on(p), String(p)); });
