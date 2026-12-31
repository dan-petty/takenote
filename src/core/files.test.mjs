import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
import { at, dataFile } from './files.js';

test('the address of a file of data/ begins at the module', () => assert.ok(existsSync(fileURLToPath(at('ensembles.json')))));
test('a file that is not there is a fault with its name', async t => { t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 404 })); await assert.rejects(dataFile('scores/x.abc'), /scores\/x\.abc: 404/); });
