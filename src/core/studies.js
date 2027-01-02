// "Practice it": a study of "Learn" as a piece of "Play along", on the instrument of the visitor, with the clicks of the MetroGnome and nobody else. The studies are in data/play/. No page, so that node can test it.
import { lineOf } from './voices.js';
/** The music without the lines of the head, the words, the signs and the comments. */
const music = abc => abc.split(/^K:.*$/m).slice(1).join('\n').replace(/%.*|"[^"]*"|![^!\n]*!|\[[A-Z]:[^\]]*\]|^[A-Z]:.*$/gm, '');
/** Has it one line of tones? The ear hears one tone at a time, so a study with chords, with two hands or for drums has no such button. */
export const oneLine = abc => !/clef=perc/.test(abc) && new Set([...abc.matchAll(/^\[?V:\s*([^\s\]]+)/gm)].map(m => m[1])).size < 2 && !/\[[^\]|]*[A-Ga-g][^\]]*\]/.test(music(abc));
/** The text for a player: his instrument has the line, and what comes two times with signs for a repeat comes once. name: as in the library. */
export const textFor = (abc, name) => { const plain = abc.trim().replace(/\|:|:\|/g, '|').replace(/\|\s*\|(?=\s*$)/, '|'); return /^V:/m.test(plain) ? plain.replace(/^(V:.*name=")[^"]*/m, `$1${name}`) : plain.replace(/^(K:.*)$/m, `V:1 name="${name}"\n$1`); };

const AIR = 9.5 /* seconds that one breath of a beginner lasts, as in tools/check.mjs */, GAP = .12 /* a rest is long enough for a breath */, SAME = .02, SOON = 1.5;
/**
 * Most studies have no comma for the breath. Here they come by rule, for winds and singers: after a rest one has air, and where the next rest is too far, one breathes at a bar line or after a long note, and never under a slur: "one breath for each group", say the studies. Is a slur longer than the air, the comma comes at its end. slow: how many times longer the notes last in the slow tempo.
 * score, rows: of this text, from parse() and printed(). Returns the text with the commas.
 */
export function breathing(abc, score, rows, slow = 1) {
  const { notes, bars } = lineOf(score, rows, 0), most = AIR / slow, tied = new Map(), inSlur = new Set(), lines = score.bars.map(b => b.at); if (!notes.length || /!breath!/.test(abc)) return abc; let open = 0, sign = null;
  for (const e of bars.flatMap(b => b.els)) { const [p] = e.pitches ?? []; if (!p) continue; if (!p.endTie) sign = e.startChar; tied.set(sign, e.startChar) /* the comma belongs to the last part of a tied note */; open += (p.startSlur?.length ?? 0) - (p.endSlur?.length ?? 0); if (open > 0) inSlur.add(sign); else inSlur.delete(sign); }
  const spots = notes.slice(1).map((n, i) => { const q = notes[i]; return { t: n.start, q, rest: n.start - q.start - q.long > GAP, slur: inSlur.has(q.sign), worth: (lines.some(t => Math.abs(t - n.start) < SAME) ? 1.5 : 0) + Math.min(3, (n.start - q.start) / .3) }; }), commas = [], end = { t: notes.at(-1).start + notes.at(-1).long };
  let from = notes[0].start; for (let i = 0; i < spots.length; i++) {
    if (spots[i].rest) { from = spots[i].t; continue; } const goal = spots.slice(i).find(s => s.rest) ?? end, stop = goal.q ? goal.q.start + goal.q.long : goal.t; if (stop - from <= most) { i = goal.q ? spots.indexOf(goal) - 1 : spots.length; continue; }
    const all = spots.slice(i).filter(s => !s.rest && !s.slur && s.t < stop && s.t - from > SOON), can = all.filter(s => s.t - from <= most); if (!all.length) { i = goal.q ? spots.indexOf(goal) - 1 : spots.length; continue; } const best = (can.length ? can : all.slice(0, 1)).reduce((a, b) => (b.worth + .15 * b.t > a.worth + .15 * a.t ? b : a)); commas.push(tied.get(best.q.sign)); from = best.t; i = spots.indexOf(best);
  }
  return commas.sort((a, b) => b - a).reduce((t, at) => `${t.slice(0, at)}!breath!${t.slice(at)}`, abc);
}
