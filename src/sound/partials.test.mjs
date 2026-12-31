// node --test src/sound/partials.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { Partials } from './partials.js';
const RATE = 48000, line = (p, blocks) => { const x = new Float32Array(blocks * 960); for (let k = 0; k < blocks; k++) x.set(p.next(960), k * 960); return x; }, corner = x => { let top = 0; for (let i = 3; i < x.length; i++) top = Math.max(top, Math.abs(x[i] - 3 * x[i - 1] + 3 * x[i - 2] - x[i - 3])); return top; };
test('a tone goes to another pitch and strength without a click, and it ends in silence', () => {
  const steady = line(new Partials(RATE, [{ hz: 440, a: .2 }, { hz: 880, a: .1 }]), 50), p = new Partials(RATE, [{ hz: 440, a: .2 }, { hz: 880, a: .1 }]), a = line(p, 50); p.change([{ hz: 660, a: .05 }, { hz: 1320, a: -.12 }]); const b = line(p, 50); p.change([{ hz: 660, a: 0 }, { hz: 1320, a: 0 }], { after: .1, tau: .03 }); assert.ok(!p.quiet); const c = line(p, 50); assert.ok(p.quiet);
  const usual = corner(steady.slice(24000)), all = new Float32Array(3 * a.length); [a, b, c].forEach((x, i) => all.set(x, i * a.length)); assert.ok(corner(all) < 12 * usual, `${corner(all)} against ${usual}`); assert.ok(Math.abs(Math.max(...b.slice(-9600)) - .15) < .03); assert.ok(Math.max(...c.slice(-960).map(Math.abs)) < 1e-3);
});
