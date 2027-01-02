// Reads the notes of one part of a LilyPond file: enough of the language for the prints of Mutopia that we use, and no more.
// notes(text, 'top') -> [[quarters from the start, MIDI number, quarters]], ties joined, graces left out. A repeat is read once, with its first ending.
const STEP = 'cdefgab', SEMI = [0, 2, 4, 5, 7, 9, 11], ARGS = { key: 2, time: 1, clef: 1, partial: 1, override: 3, set: 3, bar: 1, tempo: 2, change: 3, context: 1, voiceOne: 0, tag: 1, repeat: 2 };
export function notes(text, name) {
  const at = new RegExp(`^${name}\\s*=\\s*`, 'm').exec(text), t = text.slice(at.index + at[0].length).replace(/%\{[\s\S]*?%\}|%[^\n]*/g, ' ').match(/\\[A-Za-z]+|\\\\|\\.|"[^"]*"|#'\([^)]*\)|#'?[^\s{}]+|<<|>>|<(?!<)|>|\{|\}|\||~|[a-grRs](?:is|es|s)*[',]*[!?]?(?:\\breve|\d+)?\.*(?![A-Za-z])|[A-Za-z][\w.]*|\d+\/\d+|\d+|[-^_]|[^\s]/g);
  let i = 0, dur = 1, last = null; const out = [], tied = new Map();
  /** The octave of a note is the nearest one to the note before. */
  const pitch = (tok, to) => { const [, l, acc, oct] = /^([a-g])((?:is|es|s)*)([',]*)/.exec(tok), d = STEP.indexOf(l), near = to - ((((to - d) % 7) + 10) % 7 - 3), s = near + 7 * [...oct].reduce((n, c) => n + (c === "'" ? 1 : -1), 0); return { step: s, midi: 60 + 12 * Math.floor(s / 7) + SEMI[((s % 7) + 7) % 7] + (acc.match(/is/g) || []).length - (acc.replace(/is/g, '').match(/es|s/g) || []).length }; };
  const long = tok => { const m = /(\\breve|\d+)(\.*)$/.exec(tok); if (!m) return dur; const q = m[1] === '\\breve' ? 8 : 4 / +m[1]; return (dur = q * (2 - .5 ** m[2].length)); };
  const put = (now, list, d) => { let k = i; while (/^(\\[!<>]|[()])$/.test(t[k])) k++; /* the end of a slur or of a hairpin can stand before the tie */ const tie = t[k] === '~' ? (i = k + 1, true) : false; for (const m of list) { const open = tied.get(m); if (open && Math.abs(open[0] + open[2] - now) < 1e-6) open[2] += d; else { const n = [now, m, d]; out.push(n); tied.set(m, n); } if (!tie) tied.delete(m); } return now + d; };
  /** Music until its closing sign. Returns the time at its end. */
  function run(now, until) {
    while (i < t.length && t[i] !== until) {
      const k = t[i++];
      if (k === '\\relative') { if (/^[a-g]/.test(t[i])) last = pitch(t[i++], -7).step; continue; }
      if (k === '\\alternative') { i++; i++; now = run(now, '}'); i++; if (t[i] === '{') { const n = out.length; let deep = 0; do { if (t[i] === '{') deep++; if (t[i] === '}') deep--; i++; } while (deep); out.length = n; } i++; continue; }
      if (k === '{') { now = run(now, '}'); i++; if (until === undefined) return now; continue; }
      if (k === '<<') { const from = now; let end = now, first = null; while (t[i] !== '>>') { if (t[i] === '\\\\') { i++; continue; } const n = out.length; let e; if (t[i] === '{') { i++; e = run(from, '}'); i++; } else e = one(from); end = Math.max(end, e); first ??= out[n]?.step; } i++; now = end; continue; }
      if (k[0] === '\\') { i += ARGS[k.slice(1)] ?? 0; if (k === '\\context' && t[i] === '=') i += 2; if (k === '\\markup') { while (t[i] !== '{') i++; let deep = 0; do { if (t[i] === '{') deep++; if (t[i] === '}') deep--; i++; } while (deep); } continue; }
      i--; now = one(now);
    }
    return now;
  }
  /** One note, chord or rest. Anything else has no time. */
  function one(now) {
    const k = t[i++]; if (/^[rRs]/.test(k)) return now + long(k); /* R: a whole bar. s: nothing is printed */ if (/^[a-g](is|es|s)*[',]*[!?]?(\\breve|\d+)?\.*$/.test(k)) { const p = pitch(k, last); last = p.step; const d = long(k); return put(now, [p.midi], d); }
    if (k === '<') { const list = []; let ref = last, head = null; while (t[i] !== '>') { const p = pitch(t[i++], ref); ref = p.step; head ??= p.step; list.push(p.midi); } i++; last = head; const n = /^(\\breve|\d+)$/.test(t[i]) ? t[i++] : ''; let dots = ''; while (t[i] === '.') { dots += '.'; i++; } return put(now, list, n ? long(n + dots) : dur); }
    return now;
  }
  run(0); return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
