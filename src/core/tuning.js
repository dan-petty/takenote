// The notes that an instrument really has. Most scales of the world have other steps than a piano. "tones" in the data lists the notes of such an instrument: [[midi, cents], ...].
import { midi } from './music.js';
/** The pitches of an instrument with a scale of its own, from low to high, as notes with a fraction, or null for one that has all notes of its range. */
export const pitches = x => (x.tones ? x.tones.notes.map(([n, cents]) => n + cents / 100).sort((a, b) => a - b) : null);
/** The keys of a scale of its own: a Map key -> pitch, or null. A note goes to the nearest key. When two want the same key, the lower one takes the key below it, if that is free. */
export function keys(x) { const own = pitches(x), at = new Map(); if (!own) return null; for (const p of own) { const k = Math.round(p), was = at.get(k); if (was != null && !at.has(k - 1) && was - k + 1 < .8) at.set(k - 1, was); else if (was != null) continue; at.set(k, p); } return at; }
/** The key that plays for the key n: with a scale of its own the nearest one that has a note. */
export const key = (x, n) => { const at = keys(x); return !at || at.has(n) ? n : [...at.keys()].reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a)); };
/** Does the instrument have the key n? */
export const plays = (x, n) => keys(x)?.has(n) ?? (!!x.range && n >= midi(x.range.low) && n <= midi(x.range.high));
/** How the instrument plays the key n: { note, bend }, with bend in half steps: play() takes both. */
export function tone(x, n) { const at = keys(x), k = key(x, n); return { note: k, bend: at ? at.get(k) - k : 0 }; }
/** A note in the comfortable part of the range, on the five-note scale: whatever sounds together then sounds well. */
export function typical(x) { if (!x.range) return 60; const a = midi(x.range.low), b = midi(x.range.high), mid = a + (b - a) * .42; if (x.tones) return key(x, Math.round(mid)); return [0, 1, -1, 2, -2, 3].map(d => Math.round(mid) + d).find(n => [0, 2, 4, 7, 9].includes(n % 12) && n >= a && n <= b) ?? Math.round(mid); }
/** A short phrase in the comfortable part of the range, as tones { note, bend }: a chord up and down, or with a scale of its own five of its steps up and back. */
export function phrase(x) {
  const all = l => l.map(p => { const note = Math.round(p); return { note, bend: p - note }; }); if (!x.range) return all([60, 60]); const own = pitches(x), mid = typical(x); if (own) { const at = own.indexOf(keys(x).get(mid)), from = Math.max(0, Math.min(at - 2, own.length - 5)), up = own.slice(from, from + 5); return all([...up, ...up.slice(0, -1).reverse()]); }
  const a = midi(x.range.low), b = midi(x.range.high); return all(b - a >= 12 ? [0, 4, 7, 12, 7, 4, 0].map(s => Math.max(a, Math.min(b - 12, mid - 5)) + s) : [mid]);
}
/** What the scale is: the first sentence of the text in the data. */
export const scale = x => { const t = x.tones.what.split(/(?<=[a-z)\d][.!?])\s+(?=[A-Z])/)[0]; return /[.!?]$/.test(t) ? t : `${t}.`; };
/** What a piano does with this scale, in one sentence, or nothing when its keys come close enough. */
export function beside(x) { const own = pitches(x), far = own && Math.round(Math.max(...own.map(p => Math.abs(p - Math.round(p)))) * 100), more = own && own.length - keys(x).size; return far >= 10 ? `A piano cannot play this scale: some of its notes lie between the keys, up to ${far} hundredths of a half step away.${more ? ` ${more} of its ${own.length} notes stand so close to others that they have no key of their own here.` : ''}` : ''; }
