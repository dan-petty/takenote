// node --test tools/phrases.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { text } from './phrases.mjs';
const file = fs.readFileSync(new URL('../data/phrases.json', import.meta.url), 'utf8');
test('data/phrases.json is fresh', () => assert.ok(text() === file, 'run node tools/phrases.mjs'));
