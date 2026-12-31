// Writes data/phrases.json: short passages of the pieces of the page that one player can read alone, for the note-reading game: node tools/phrases.mjs   (a test fails when the file is old)
import './scores/cdn.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { parse } = await import('../src/core/score.js');
/** A phone needs a moment to read a score, so the largest ones give no passage. MOST: passages of one voice, FEW, MANY: notes of a passage. */
const LARGE = 1250, MOST = 4, FEW = 4, MANY = 14, E = 1e-3;
/**
 * The passages of one score: [{ v, k, n, notes, steps, gap }]. v: the voice, k: its first bar in the printed score, n: how many bars. notes, steps: what sounds, as in parse(). gap: the shortest time between two notes, in seconds.
 * A passage is whole bars of one voice without two notes at once, small notes, trills, holds, notes tied from outside, or a new tempo. It has at least three different notes, and at most half of them come again at once. Nobody waits longer than a bar for the next note, and at least half of the time a note sounds.
 */
export function passages({ events, voices, bars, at, clock }) {
  const out = [], seen = new Set(), steady = (a, b) => Math.abs((at(b) - at(a)) - (clock(b) - clock(a))) < E, full = i => bars[i + 1] && bars[i + 1].w - bars[i].w, pace = i => (clock(bars[i + 1].w) - clock(bars[i].w)) / full(i);
  if (events.length > LARGE) return out; const usual = [...bars.keys()].slice(0, -1).map(full).sort((a, b) => a - b)[bars.length >> 1];
  for (const v of voices.filter(v => !v.drums && v.id !== 'timpani')) {
    const mine = events.filter(e => e.voice === v.index), found = [];
    for (let k = 0; k < bars.length - 1; k++) for (const n of [2, 3, 4]) {
      if (k + n > bars.length - 1 || ![...Array(n).keys()].every(i => Math.abs(full(k + i) - usual) < E && Math.abs(pace(k + i) - pace(k)) < E)) break; const a = bars[k], z = bars[k + n], own = mine.filter(e => e.start >= a.at - E && e.start < z.at - E); if (own.length > MANY) break; if (own.length < FEW || !steady(a.w, z.w)) continue;
      if (mine.some(e => e.start < a.at - E && e.start + e.long > a.at + E) || own.some((e, i) => e.grace || e.start + e.long > z.at + E || (i && (e.start < own[i - 1].start + own[i - 1].long - E || e.sign === own[i - 1].sign))) || new Set(own.map(e => e.note)).size < 3 || own.filter((e, i) => e.note === own[i - 1]?.note).length > own.length / 2 || own[0].start > a.at + (z.at - a.at) / (2 * n) || own.some((e, i) => (own[i + 1]?.start ?? z.at) - e.start > (z.at - a.at) / n + E) || own.reduce((s, e) => s + e.long, 0) < (z.at - a.at) / 2 - E) continue;
      const key = own.map(e => `${e.note % 12}/${e.whole}`).join(' ') /* a player who doubles another one an octave lower has nothing new */; if (seen.has(key)) break; seen.add(key); found.push({ v: v.index, k, n, notes: own.map(e => e.note), steps: own.map(e => e.step), gap: +Math.min(...own.slice(1).map((e, i) => e.start - own[i].start)).toFixed(2) }); k += n - 1; break;
    }
    const step = Math.max(1, found.length / MOST); for (let i = 0; i < found.length; i += step) out.push(found[Math.floor(i)]);
  }
  return out;
}
export function text() { const { pieces } = JSON.parse(fs.readFileSync(path.join(root, 'data/scores/index.json'), 'utf8')), all = pieces.flatMap(p => passages(parse(fs.readFileSync(path.join(root, `data/scores/${p.id}.abc`), 'utf8'))).map(q => ({ piece: p.id, ...q }))); return `{"phrases":[\n${all.map(q => JSON.stringify(q)).join(',\n')}\n]}\n`; }
if (process.argv[1] === fileURLToPath(import.meta.url)) { const t = text(), { phrases } = JSON.parse(t); fs.writeFileSync(path.join(root, 'data/phrases.json'), t); console.log(`${phrases.length} passages from ${new Set(phrases.map(p => p.piece)).size} pieces, ${Math.round(t.length / 1000)} KB`); }
