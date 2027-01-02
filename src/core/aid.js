// The live picture of the practice aid in "Play along". A ring stands under the note that one plays now: so loud the music asks for it. The sound of the visitor is a dot: too high it stands above the ring, too low below it, too soft it is smaller, too loud it is larger. When all is right, the dot fills the ring.
// First the arithmetic, without a page, so that node can test it. Then the pen, class Aid: it stands in the lines of core/stand.js, and while the music plays it only moves one element.
// One function says what is right, near and far: high(), with the limits of the judge. Who gives the check marks is core/marks.js. The picture takes off the same tuning, and what stays of a note with a mark stands at its ring, so the two never tell two stories.
import { KINDS, clamp, median } from './marks.js';
const mean = l => l.reduce((a, v) => a + v, 0) / l.length;

/** A string that is plucked and a bar that is struck get softer by themselves. There the stroke counts. */
export const fades = x => !/winds|brass|voice/.test(x.section) && /piano$|ukulele|guitar$|^electric-bass$|mandolin|banjo|phone$|spiel$/.test(x.id);
/** So many dB beside his usual loudness a note is even, and from so many on it is much too soft or too loud. Equal for all: a good clarinet, flute or saxophone in a real melody goes up and down by 6 to 9 dB, because its high and its low notes are not equally loud. */
const EVEN = 8, MUCH = 12;

/** -2 far below, -1 a little below, 0 right, 1 a little above, 2 far above. */
const where = (v, right, near) => { const a = Math.abs(v); return a <= right ? 0 : Math.sign(v) * (a <= near ? 1 : 2); };
/** The same for a pitch in cents, and for a volume in dB. kind: a row of KINDS in core/marks.js. Up to `right` the page says "Right", up to `wide` "A little high", and both can get the check mark. From there on it is far. */
export const high = (cents, kind) => where(cents, kind.right, kind.wide), loud = db => where(db, EVEN, MUCH);
/** How high the dot stands above the ring, in radii of the ring. At `wide` its middle is on the ring. It always grows and has no jump, and three steps of the scale still fit between two lines of the page. */
export const lift = (cents, { wide }) => { const x = Math.abs(cents) / wide; return Math.sign(cents) * (x <= 1 ? x : Math.min(1.5, 1 + .28 * Math.log(x))); };
/** How large the dot is beside the ring. Up to EVEN it almost fills it, and behind that it changes quickly. */
export const swell = db => { const a = Math.abs(db), x = a <= EVEN ? .25 * a / EVEN : Math.min(1.3, .25 + .75 * (a - EVEN) / (MUCH - EVEN)); return 2 ** (db < 0 ? -1.25 * x : .5 * x); };
/** The words of the same five steps. And what one can do about the volume, when it is far. */
export const PITCH = ['Low', 'A little low', 'Right', 'A little high', 'High'], LOUD = { '-2': 'Louder', 2: 'Softer' };

const SHORT = .12 /* seconds: a shorter sound leaves no dot */, SURE = .6 /* of the ear: below it the pitch is a guess */, GAP = .07 /* seconds without a tone: it is over */, OTHER = .7 /* half steps: another note, and no vibrato */, ATTACK = .03 /* seconds: the first moment has no steady pitch */, STEADY = [.2, .45] /* seconds, half steps: a sound far from its note must stand so long and so still before the picture speaks of it. So talk and a slide into a note are not a wrong note */, WAIT = .35 /* seconds that one may hold the note before while the page is at the next one */, CLEAR = 6 /* dB above the band in the microphone: below it the loudness is the one of the band, and the picture does not speak of it */, AGAIN = .2 /* seconds: the same pitch after a shorter gap is the same tone */, TAIL = 12 /* dB below its top a tone is over, and its pitch falls */, EARLY = .25 /* seconds */, GROW = .08, SHRINK = .16 /* seconds in which the dot comes and goes: no flashing. It gets clear and faint, and never small, for small means soft */;

/** How loud this visitor plays when it is comfortable. It changes only between two notes, so the dot never changes by itself. */
class Usual {
  /** db: what Long found, or null. */
  constructor(db) { this.db = db; this.run = []; }
  /** A note is over, and it was so loud. The usual follows slowly, for a lower register is no mistake. Three notes in a row to the same side are the new usual: the phone stands elsewhere now, or he plays all of it so, and that is an even tone too. */
  add(db) { if (db === null) return; if (this.db === null) { this.db = db; return; }
    const by = db - this.db, side = loud(by); this.run = !side ? [] : side * (this.run[0]?.side ?? 0) > 0 ? [...this.run, { db, side }] : [{ db, side }]; if (this.run.length > 2) { this.db = median(this.run.map(r => r.db)); this.run = []; } else this.db += clamp(.15 * by, -1, 1); }
}

/**
 * Follows the sound through the notes. notes: [{ t, d, midi }], seconds of the piece, without rests. midi: what sounds.
 * plain: does the page show only the pitch at this second? kind: a row of KINDS. fading: see fades(). db: how loud he usually is, from Long, or null. tuned: () => take.tuned, the cents that the judge of the check marks takes off. The picture takes off the same, and changes it only between two notes.
 * now: { k, c, v } while there is a tone, c in cents and v in dB beside the usual. Each of notes then has heard: { c, v } and yes, its check mark.
 */
export class Heard {
  constructor(notes, { kind = KINDS.fixed, fading = false, db = null, tuned = () => 0, plain = () => false } = {}) { Object.assign(this, { kind, fading, tuned, off: tuned(), usual: new Usual(db), octave: 0, turns: [], tone: null, now: null }); this.notes = notes.map(({ t, d, midi }, k) => ({ t, d, midi, k, plain: plain(t), heard: null, yes: false })); }
  /** The last note that has begun at second t, or -1. */
  at(t) { let i = -1; while (this.notes[i + 1]?.t <= t) i++; return i; }
  /** Cents beside note n, without the octave and the tuning of this visitor. */
  beside(midi, n) { const c = 100 * (midi - n.midi) - 1200 * this.octave; return c - 1200 * (Math.abs(c) > 900 ? Math.round(c / 1200) : 0); }
  /** One look of the ear, 47 or 94 in a second: { t: second of the piece, midi: with cents, or null, sure, level: dB, band: dB of the band in the microphone }. */
  look({ t, midi, sure, level, band = -200 }) {
    let o = this.tone; if (midi === null || sure < SURE) { if (o && t - o.last > GAP) this.end(); return; }
    if (o) { const near = [...o.looks, ...o.wait].map(l => l.midi); if (near.length) o.midi = mean(near); const d = midi - o.midi, by = d - 12 * (Math.abs(d) > 9 ? Math.round(d / 12) : 0); o.out = Math.abs(by) > OTHER ? o.out + 1 : 0; if (o.out > 2) { this.end(); o = null; } else if (o.out) { o.wait.push({ t, midi, level: level > band + CLEAR ? level : null }); return; } else o.last = t; }
    if (!o) { const l = this.last; o = this.tone = { on: t, last: t, midi, out: 0, looks: [], wait: [] /* looks beside the tone: a wide vibrato comes back, and then they count */, top: -200, k: l && t - l.t < AGAIN && Math.abs(midi - l.midi) < OTHER ? l.k : undefined }; }
    o.top = Math.max(o.top, level); if (!this.fading && level < o.top - TAIL) return; o.looks.push(...o.wait.splice(0), { t, midi, level: level > band + CLEAR ? level : null }); while (o.looks[0].t < t - .4) o.looks.shift();
    const k = this.place(t, midi, o); if (k !== this.now?.k) { this.close(); if (k === null) return; this.off = this.tuned(); this.now = { k, on: t, c: null, v: null, cents: [], dbs: [], near: 0 }; }
    const { now } = this; if (!now) return; const n = this.notes[k]; if (t - o.on < ATTACK) return;
    const l = o.looks.filter(l => l.t >= Math.max(now.on, o.on + ATTACK - .001) && l.t > t - this.kind.calm), raw = mean(l.map(l => this.beside(l.midi, n))), far = now.c === null && Math.abs(high(raw - this.off, this.kind)) === 2; if (far && !this.stands(o, t)) return; const known = l.map(l => l.level).filter(v => v !== null), db = known.length ? mean(known) : null; now.seen = t; now.since ??= t; now.cents.push(raw); if (db !== null) { now.top = Math.max(now.top ?? -200, db); now.dbs.push(this.fading ? now.top : db); }
    now.c = raw - this.off; now.v = n.plain || this.usual.db === null || db === null ? 0 : now.dbs.at(-1) - this.usual.db; now.near = Math.abs(high(now.c, this.kind)) < 2 ? now.near + 1 : 0; if (n.asked && now.near > 2) n.yes = true;
  }
  stands({ looks, on }, t) { const [long, still] = STEADY, half = (a, b) => looks.filter(l => l.t > t - a && l.t <= t - b).map(l => l.midi), [x, y] = [half(long, long / 2), half(long / 2, 0)]; return t - on >= long && x.length > 1 && Math.abs(mean(x) - mean(y)) < still && Math.max(...x, ...y) - Math.min(...x, ...y) < 2; }
  /** To which printed note does this sound belong? A visitor is a little late or early, and then the picture must not say that he plays a wrong note. */
  place(t, midi, o) {
    const i = this.at(t), n = this.notes[i], next = this.notes[i + 1], fits = m => m && Math.abs(this.beside(midi, m) - this.off) <= this.kind.wide, was = o.k; if (next && next.t - t < Math.min(EARLY, .4 * (next.t - (n?.t ?? -9))) && was === undefined && fits(next) && !(n && fits(n) && !n.heard)) return (o.k = i + 1);
    if (!n) return null; if (was === i + 1) return was; if (was === undefined && t > n.t + n.d + WAIT) return null; // in a rest
    if (was !== undefined && was < i) { const m = this.notes[was], off = q => Math.abs(this.beside(midi, q) - this.off); return m.midi === n.midi || (fits(n) && off(n) < off(m)) || t - n.t > Math.min(WAIT, .6 * n.d) ? (o.k = i) : was; } const b = this.notes[i - 1]; return (o.k = b && !b.heard && !fits(n) && fits(b) && t - n.t < WAIT ? i - 1 : i);
  }
  end() { this.close(); const o = this.tone; if (o) this.last = { t: o.last, midi: o.midi, k: o.k }; this.tone = null; }
  /** The sound leaves a note: what stays is the middle of it. A sound of a moment says nothing. */
  close() {
    const w = this.now; this.now = null; if (!w) return; const n = this.notes[w.k]; if (w.cents.length < 4 || (w.seen - w.since < SHORT && !n.asked) || n.heard?.long > w.seen - w.since) { if (w.cents.length) n.part = median(w.cents) - this.off; if (n.asked) { n.yes = true; n.heard ??= this.short(n); } if (n.heard) this.done?.(n); return; } const half = l => l.slice(Math.min(l.length >> 2, 8)), cents = median(half(w.cents)), db = w.dbs.length < 4 ? null : median(half(w.dbs));
    if (n.asked) n.yes = true; n.heard = { on: w.on, long: w.seen - w.since, cents, c: cents - this.off, v: n.plain || this.usual.db === null || db === null ? 0 : db - this.usual.db, known: db !== null }; const o = Math.round((100 * (this.tone.midi - n.midi)) / 1200); this.turns.push(o); if (this.turns.length > 5) this.turns.shift(); this.octave = median(this.turns) | 0; if (!n.plain) this.usual.add(db); this.done?.(n);
  }
  /** The judge (core/marks.js) says: the right note, in time. This can come after the note is over. While it sounds, the mark waits for the first picture in which the pitch is not far. In the end the judge is right, and seen() keeps the dot at the ring, so the two never tell two stories. */
  mark(k) { const n = this.notes[k]; if (n.yes) return; n.asked = true; if (this.now?.k === k) return; n.yes = true; n.heard ??= this.short(n); this.done?.(n); }
  /** What stays of a note that the judge heard and the picture did not hear for long enough: the pitch of its last short sound, if there was one. */
  short(n) { return { on: n.t, long: 0, c: n.part ?? 0, v: 0 }; }
  /** After the piece the judge knows the tuning at each note, and the first notes get it too. Of a tone that was too short for the picture it takes the pitch that the judge calls high or low: the words speak of it. tones: of the Take. */
  settle(tones) { for (const n of this.notes) { const { tuned, sign, by } = tones[n.k]; if (n.heard?.long) n.heard.c = n.heard.cents - tuned; else if (/high|low/.test(sign)) { n.part = by; n.heard = this.short(n); } } }
  /** The cents that the picture shows for a note that is over. */
  seen(n) { const { wide } = this.kind; return n.yes ? clamp(n.heard.c, -wide, wide) : n.heard.c; }
}

/** The one long note before the piece. There the pitch is the one beside the band, so that one can tune, and nothing is taken off. It finds how the visitor is tuned and how loud his comfortable tone is, from the last tone that was long enough: he can have moved the microphone. */
export class Long {
  /** midi: the note that the page asks for. fading: see fades(); a string that is plucked does not hold, and there its stroke counts. need: seconds of a tone. */
  constructor(midi, kind, fading = false, need = fading ? .8 : 2) { Object.assign(this, { midi, kind, fading, need, now: null, word: '', list: [], result: null }); }
  /** One look of the ear, as in Heard. noise: dB of the room without him. full: the microphone was too loud. Returns the word that stands there now. */
  look({ t, midi, sure, level, band = -200, noise = -200, full = false }) {
    const { kind, list } = this; if (midi === null || sure < SURE) { if (list.length && t - list.at(-1).t > .25) { this.now = null; this.say('', t); list.length = 0; } return this.word; }
    const c = 100 * (midi - this.midi); list.push({ t, c: c - 1200 * Math.round(c / 1200), level }); const l = list.filter(x => x.t > t - kind.calm && x.t >= list[0].t + ATTACK); if (!l.length) return this.word; const calm = mean(l.map(x => x.c)), all = list.filter(x => x.t > list[0].t + .25), usual = this.fading ? Math.max(...list.map(x => x.level)) : all.length > 20 ? median(all.map(x => x.level)) : level, v = full ? 2 * MUCH : level < band + CLEAR ? -2 * MUCH : this.fading ? 0 : mean(l.map(x => x.level)) - usual;
    this.now = { c: calm, v, seen: t }; if (t - list[0].t > this.need) { const last = list.filter(x => x.t > t - this.need + .25); const db = this.fading ? usual : median(last.map(x => x.level)); this.result = { cents: median(last.map(x => x.c)), db, over: db - noise }; }
    const side = high(calm, kind); return this.say((!side && LOUD[loud(v)]) || PITCH[side + 2], t); // one word at a time, and the pitch goes first
  }
  /** A word stays at least half a second, and a new one comes when it was true for .15 s. So nothing flickers. */
  say(word, t) { if (word === this.word) this.next = null; else if (this.next?.word !== word) this.next = { word, t }; if (this.next && t - this.next.t >= .15 && t - (this.since ?? -9) >= .5) { this.word = word; this.since = t; this.next = null; } return this.word; }
}

/** What the page heard of a note, in words: for the list that a screen reader reads after the piece. sign: of core/marks.js, and words: its SIGNS. */
export function told(n, { kind, sign = null, words = {} }) {
  if (sign && !/high|low/.test(sign)) return words[sign] ?? sign; if (!n.heard) return n.yes ? 'right' : words.missed ?? 'not heard'; const p = high(n.yes ? clamp(n.heard.c, -kind.wide, kind.wide) : n.heard.c, kind), v = loud(n.heard.v); return [n.yes ? 'right' : '', p || !n.yes ? PITCH[p + 2].toLowerCase() : '', v === -2 ? 'soft' : v === 2 ? 'loud' : ''].filter((w, i, l) => w && l.indexOf(w) === i).join(', ');
}
/** The volume of the whole piece: 'soft' or 'loud' with the notes that were far from what was asked, when there are four or more of them and a fifth of all, 'even' when none was, or null. Only then is it worth a sentence: the loudness of a microphone is not sure. Under a loud band the page does not know how loud a note was, and a soft one is there first: with more than a twentieth of them it says nothing. */
export function volumeOf(notes) { const all = notes.filter(n => n.heard && n.heard.long && !n.plain), of = s => all.filter(n => loud(n.heard.v) === s), [less, more] = [of(-2), of(2)], most = less.length >= more.length ? less : more; return all.length < 8 ? null : most.length >= Math.max(4, all.length / 5) ? { what: most === less ? 'soft' : 'loud', notes: most } : less.length + more.length || all.filter(n => !n.heard.known).length > all.length / 20 ? null : { what: 'even', notes: [] }; }

// ---- the pen ----
/** R: the radius of the ring, in spaces of the staff. The lane of the dots lies between the foot of the letters and the next line: DROP, from its upper edge to the middle of the ring, and DEEP, all of it, both in radii. */
const R = .72, DROP = 2.4, DEEP = 5, CHECK = '<path class="c" d="M-.46 .04-.15 .37 .48-.37"/>', ZIGZAG = '<path class="z" d="M-1 .5-.66-.7-.25 .7 .16-.7 .57 .7 .95-.5"/>';
const svg = inner => `<svg viewBox="-1 -1 2 2">${inner}</svg>`, held = (c, e) => clamp(c, -Math.max(0, DEEP - DROP - .1 - e), Math.max(0, DROP - .1 - e)) /* so the dot, e radii large, stays in its lane */, least = v => Math.max(.62, v) /* a smaller dot would have no room for its check mark */;
/** The rules for the tree of the stand. The dot has the ink of the page: in the signal color, which is red in most styles, a row of them looks like the corrections of a strict teacher. So it is with the signs after the piece too: the notes of the one problem have a stronger ring, and no other color. All of it lies under the print: no dot can cover a note, a letter or a breath mark. */
export const AID = `.ring,.dot,.bead,.end{position:absolute;left:0;top:0;box-sizing:border-box;pointer-events:none}.ring,.dot,.bead{border-radius:50%}.ring{border:1.500px solid var(--soft)}.dot,.bead{background:var(--ink)}.dot svg,.bead svg,.end{overflow:visible;fill:none;stroke-linecap:round;stroke-linejoin:round}.dot svg,.bead svg{position:absolute;inset:0;width:100%;height:100%}.c{stroke:var(--paper);stroke-width:.28}.dot .c{opacity:0}.dot.yes .c{opacity:1}
.end .o{stroke:var(--soft);stroke-width:.17}.end .d{fill:var(--ink)}.end .z{stroke:var(--ink);stroke-width:.3}.end text{fill:var(--ink);font:700 1.3px var(--font);text-anchor:middle}.end.here .o{stroke:var(--ink);stroke-width:.3}.over{stroke:var(--paper);stroke-width:3px;paint-order:stroke;vector-effect:non-scaling-stroke}@media(forced-colors:active){.dot,.bead{background:CanvasText;forced-color-adjust:none}.c{stroke:Canvas}.ring{border-color:CanvasText}.end .o,.end .z{stroke:CanvasText}.end .d{fill:CanvasText}}`;

/** One dot that follows the sound. In each picture it changes only its place, its size and how clear it is. still: the visitor wants less motion, then it stands at one of five heights in one of three sizes, and changes at most each .4 s. */
class Dot {
  constructor(still) { Object.assign(this, { still, node: Object.assign(document.createElement('b'), { className: 'dot', innerHTML: svg(CHECK) }), show: 0, at: null, seen: null, t: null }); this.node.style.opacity = 0; }
  /** A new note: it comes up there, and does not fly. */
  move(r) { Object.assign(this, { r, show: 0, at: null }); this.node.classList.remove('yes'); this.node.style.width = this.node.style.height = `${2 * r}px`; }
  /** now: of Heard or Long, or null. x, y: the middle of the ring. */
  place(t, now, kind, x, y) {
    const dt = clamp(t - (this.t ?? t), 0, .1), { still, r } = this; this.t = t; if (now && now.seen !== this.seen) { this.seen = now.seen; this.fresh = t; } const on = !!now && t - this.fresh < .12; this.show = still ? +on : clamp(this.show + (on ? dt / GROW : -dt / SHRINK), 0, 1);
    if (on) { const [p, l] = [high(now.c, kind), loud(now.v)], to = still ? [[-1.35, -.7, 0, .7, 1.35][p + 2], [.45, 1, 1, 1, 1.45][l + 2]] : [lift(now.c, kind), swell(now.v)], e = this.at && !still ? 1 - Math.exp(-dt / .05) : 1; if (!this.at || !still || t - this.since > .4) { this.since = t; this.at = this.at ? this.at.map((v, i) => v + e * (to[i] - v)) : to; } }
    if (!this.at) return; const g = this.show * (2 - this.show), [c, v] = this.at; this.node.style.transform = `translate(${(x - r).toFixed(2)}px,${(y - r - held(c, v) * r).toFixed(2)}px) scale(${v.toFixed(3)})`; this.node.style.opacity = g.toFixed(2);
  }
}

export class Aid {
  /** stand: core/stand.js, when it has shown its lines. heard: what the ear tells, class Heard. */
  constructor(stand, heard, still = false) { Object.assign(this, { stand, heard, ring: Object.assign(document.createElement('b'), { className: 'ring' }), dot: new Dot(still), beads: new Map(), ended: null }); heard.done = n => this.stay(n); this.fit(); }
  /** The lines are new: another size of the window. Where each note stands, and all that was heard so far. */
  fit() {
    const { stand, heard } = this; this.r = R * stand.space; this.y = stand.foot + DROP * this.r; this.spots = heard.notes.map(n => stand.marks.find(m => Math.abs(m.t - n.t) < .002)); for (const b of this.beads.values()) b.remove(); this.beads.clear(); this.ringAt = this.dotAt = null;
    for (const l of stand.lines) { const top = l.getBoundingClientRect().top + stand.up; for (const p of l.querySelectorAll('path')) { const b = p.getBoundingClientRect(); if (b.bottom < top && b.width < 2 * stand.space) p.classList.add('over'); } } // a breath mark of the next line can lie over a loud, low dot: a line of paper around it keeps it clear
    if (this.ended) this.after(...this.ended); else for (const n of heard.notes) if (n.heard) this.stay(n);
  }
  /** Each picture. t: the second that one hears now, as for stand.place(). */
  place(t) {
    const { heard, r, y, dot, stand } = this, now = heard.now?.c != null ? heard.now : null, n = heard.notes[Math.max(0, heard.at(t + .001), now?.k ?? 0)];
    if (this.ringAt !== n.k) { this.ringAt = n.k; const s = this.spots[n.k]; if (s) { Object.assign(this.ring.style, { width: `${2 * r}px`, height: `${2 * r}px`, transform: `translate(${s.x - r}px,${y - r}px)` }); stand.lines[s.line].prepend(this.ring); } this.beads.get(n.k)?.remove(); }
    if (now && this.dotAt !== now.k) { const s = this.spots[now.k]; if (!s) return; this.dotAt = now.k; dot.move(r); stand.lines[s.line].prepend(dot.node); this.beads.get(now.k)?.remove(); }
    if (this.dotAt === null) return; const s = this.spots[this.dotAt], m = heard.notes[this.dotAt]; if (m.yes) dot.node.classList.add('yes'); dot.place(t, now?.k === this.dotAt ? now : null, heard.kind, s.x, y);
  }
  /** What stays of a note: the dot, as high and as large as the sound was, and with the check mark when it was right. On a phone one meter away the check mark of a smaller dot is not clear beside the note that one reads. */
  stay(n) {
    if (this.ended) return; const s = this.spots[n.k], { r, y, heard } = this, { kind } = heard, v = swell(n.heard.v), e = n.yes ? least(v) : v, q = e * r, b = Object.assign(document.createElement('b'), { className: 'bead', innerHTML: n.yes ? svg(CHECK) : '' }); if (!s) return; this.beads.get(n.k)?.remove(); this.beads.set(n.k, b);
    Object.assign(b.style, { width: `${2 * q}px`, height: `${2 * q}px`, transform: `translate(${s.x - q}px,${y - q - held(lift(heard.seen(n), kind), e) * r}px)` }); this.stand.lines[s.line].prepend(b);
  }
  /** The music is over. */
  end() { this.ring.remove(); this.dot.node.remove(); this.dotAt = this.ringAt = null; }
  /** After the piece: the same picture for each note, and now the ring stays too. signs, spoken: of report() in core/advice.js. Only the signs of the notes that the words speak of stand there (`spoken`), and these notes have a strong ring. Where the page is not sure, there is no dot in any case. all: "All signs". letter(n): the name of the other note that came in place of note n. signs null: the page did not hear enough, and then nothing stands there. */
  after(signs, { spoken = [], all = false, letter = () => '' } = {}) {
    this.ended = [signs, { spoken, all, letter }]; this.end(); for (const b of this.beads.values()) b.remove(); this.beads.clear(); if (!signs) return; const { r, y, heard, stand } = this;
    for (const n of heard.notes) { const s = this.spots[n.k], sign = signs[n.k] ?? null, here = spoken.includes(n.k), node = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); if (!s) continue; node.setAttribute('class', `end${here ? ' here' : ''}`); node.setAttribute('viewBox', '-1 -1 2 2'); node.innerHTML = drawn(n, { sign: all || here || sign === 'unsure' ? sign : null, kind: heard.kind, seen: n.heard ? heard.seen(n) : 0, letter: sign === 'octave' ? '8' : sign === 'other' ? letter(n) : '' }); Object.assign(node.style, { width: `${2 * r}px`, height: `${2 * r}px`, transform: `translate(${s.x - r}px,${y - r}px)` }); stand.lines[s.line].prepend(node); this.beads.set(n.k, node); }
  }
}
/** One note after the piece, around 0 0, and the ring has the radius 1. The ring is what the music asks, the dot is the sound: up and down is the pitch, its size is the volume, left is early and right is late. A ring without a dot: the page heard no tone, or is not sure. */
export function drawn(n, { sign = null, kind, seen = 0, letter = '' }) {
  const ring = '<circle class="o" r="1"/>', f = v => +v.toFixed(3); if (/squeak|split|scratch/.test(sign)) return ZIGZAG; /* no ring: it would hide the points */ if (/other|octave/.test(sign)) return `${ring}<text y=".45">${letter}</text>`; if (!n.heard || /missed|unsure/.test(sign)) return ring;
  const v = swell(n.heard.v), e = n.yes ? least(v) : v, x = sign === 'early' ? -1 : sign === 'late' ? 1 : 0, y = -held(lift(seen, kind), e), dot = inner => `<g transform="translate(${f(x)} ${f(y)}) scale(${f(e)})">${inner}</g>`; return `${dot('<circle class="d" r="1"/>')}${ring}${n.yes ? dot(CHECK) : ''}`; /* the check mark lies over the ring, which would cut it into pieces */
}

/** The same picture for the one long note, alone and large, with one word below it. node: its size is the picture. */
export class Large {
  constructor(node, long, still = false) { Object.assign(this, { long, dot: new Dot(still) }); const tree = node.shadowRoot ?? node.attachShadow({ mode: 'open' }), make = (tag, name) => Object.assign(document.createElement(tag), { className: name }); this.ring = make('b', 'ring'); this.say = make('p', 'word'); tree.replaceChildren(Object.assign(document.createElement('style'), { textContent: `:host{display:block;position:relative}.word{position:absolute;left:0;right:0;bottom:0;margin:0;text-align:center;font:700 30px/1.2 var(--font);color:var(--ink)}${AID}.ring{border-width:3px}` }), this.dot.node, this.ring, this.say); this.node = node; this.fit(); }
  fit() { const W = this.node.clientWidth, H = this.node.clientHeight - 40; this.r = Math.min(H / DEEP, W / 3.4); this.x = W / 2; this.y = DROP * this.r; this.dot.move(this.r); Object.assign(this.ring.style, { width: `${2 * this.r}px`, height: `${2 * this.r}px`, transform: `translate(${this.x - this.r}px,${this.y - this.r}px)` }); }
  place(t) { const { long, dot } = this, { kind, now } = long; if (now) dot.node.classList.toggle('yes', Math.abs(high(now.c, kind)) < 2); dot.place(t, now, kind, this.x, this.y); if (this.say.textContent !== long.word) this.say.textContent = long.word; }
}
