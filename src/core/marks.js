// What somebody plays or sings with the band, note by note: the answers of the ear (hearing.js) go in, and what is new for the eye comes out. No page and no clock, so that node can test it.
// A person has a tuning of his own and is late in his own way, and neither is a fault. Both are found from his notes and taken off, within a limit, before anything is judged. So the page says yes to who sings a little beside the band, and not to another tune.
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), median = l => { const s = [...l].sort((a, b) => a - b), k = s.length >> 1; return !s.length ? null : s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
const bell = x => Math.max(0, 1 - x * x), fold = c => (((c + 600) % 1200) + 1200) % 1200 - 600 /* cents without their octaves */, alike = (a, b) => (a.midi - b.midi) % 12 === 0;

/**
 * What counts as right, in one table with a row for each kind of player. Nobody has to say how good he is: all of it is for a beginner with little practice. docs/SOUND.md says where the numbers are from.
 * near: cents to each side of where a note lies in the tuning of the player. wide: so far from it a note counts beside a sure one with another name, for then it is the tune and no chance.
 * right: up to so many cents the picture says "Right" (core/aid.js), and from there to `wide` "A little high". calm: seconds of sound in one pitch of the picture, one wave of a vibrato, and two for a voice.
 * own: cents that somebody can be high or low as a whole. beat: so far from its time a note may begin, as a part of a beat.
 * off, often: a right note is high or low from so many cents on, and a sign for it must come so many times. free: any octave is right, a pitch slides on its way, and the page never says that it heard another note.
 */
export const KINDS = {
  fixed: { right: 25, near: 50, wide: 50, own: 45, beat: .25, off: 35, often: 2, calm: .18 }, // keys, valves, holes and frets make the pitch. Recorded beginners: nine of ten notes within 18 cents. 50 is the middle between two keys
  made: { right: 30, near: 50, wide: 60, own: 45, beat: .25, off: 45, often: 2, calm: .18 }, // the hand finds it on a string or a slide. A child with a violin: nine of ten within 53
  voice: { right: 40, near: 60, wide: 90, own: 80, beat: .35, off: 60, often: 3, calm: .34, free: true }, // ten people who hum: nine of ten within 58, and within 90 for the four least exact ones
  whistle: { right: 45, near: 60, wide: 90, own: 80, beat: .35, off: 75, often: 3, calm: .34, free: true }, // lips and tongue have even less to hold on to, and a whistle slides from note to note
};
/** Which row counts for a player: x is his entry from playerOf() of band.js. */
export const kindOf = x => (x.id === 'whistling' ? 'whistle' : x.section === 'voice' ? 'voice' : /^(violin|viola|cello|double-bass|(bass-)?trombone)$/.test(x.id) ? 'made' : 'fixed');
/** From here on, in cents, it is another note and not a high or a low one. */
export const OTHER = 75;
/** The kinds of problems.js that get a sign in a piece. The others are not sure enough for beginners, or they belong to the long note. */
export const SHOWN = ['squeak', 'split', 'scratch'];

/**
 * A note is right when the page heard its pitch for PART of its time, of which LONG seconds count at most, in any octave, and when it began near its time. Talk seldom stays on a pitch for so long. Then it is sure, if it is not the band: what the ear leaves of the band lies exactly on the printed pitch, EXACT cents at most beside it, and it is hardly louder than the band in the same microphone, by less than OVER dB. Farther from the pitch it is softer than the band by LESS dB or more.
 * A note that is not sure counts only beside a sure one, ROUND notes before or behind it at most with another name. So it is for a note that is farther from its place than `near`, for one that can be the band, and for one that the band covers: of this the page must hear SOME, and hardly another pitch (ONLY is the part of it that fits), and it waits for its end.
 * His tuning is the offset at which most of his LAST notes fit, so a voice may sink on its way. SURE notes stand for no offset at all, the less the nearer it is to the most that he can have, and SHY cents more. Notes with the same name count as one: a wrong note that somebody holds lies beside many of them alike.
 */
const PART = .42, LONG = .9, EXACT = 15, OVER = 3, LESS = -1, ROUND = 3, SOME = .2, ONLY = .7, SURE = 3, SHY = 15, LAST = 9, STAYS = 50;
/** How late somebody can be as a whole: in seconds, and in beats. BLIND: when the page did not hear the clicks of the count, for then the delay of the device is in it too. EARLY: the same to the other side. AGAIN: seconds from one look at all of it to the next. */
const LATE = [.25, .4], BLIND = .5, EARLY = [.15, .2], AGAIN = .1;
/** A tune that is right in itself but BESIDE cents or more away from the band: so many of its notes, with so many names, fit there. */
const BESIDE = 80, FIT = .65, NAMES = 3;

/** Finds the right notes while they come, and what is usual for this player. tones: the notes of a Take. */
class Checks {
  constructor(tones, { beat, kind }) { Object.assign(this, { tones, beat, kind, looks: [], starts: [], tuned: 0, late: 0, done: -1e9, beside: 0, sounds: 0, most: Math.min(LATE[0], LATE[1] * beat), least: -Math.min(EARLY[0], EARLY[1] * beat) }); for (const n of tones) Object.assign(n, { right: false, sure: false, long: Math.min(n.d, LONG), space: Math.min(kind.beat * beat, n.d / 2.5) }); }
  add({ events, looks }) { for (const { t, midi, instead } of events) { const s = instead && this.starts.findLast(s => Math.abs(s.t - t) < .01); if (s) s.midi = midi; else this.starts.push({ t, midi }); } this.looks.push(...looks); }
  /** What the page heard in the time of a note: c, its cents, over, how many dB it was louder than the band, and of, how many looks there would be if it sounded all the time. */
  heard(n) {
    const l = this.looks, first = t => { let a = 0, b = l.length; while (a < b) { const m = (a + b) >> 1; if (l[m].t < t) a = m + 1; else b = m; } return a; }, t = n.t + this.late;
    const seen = l.slice(first(t), first(t + n.long)).filter(l => l.midi !== null); return { c: seen.map(l => fold(100 * (l.midi - n.midi))), over: seen.map(l => l.level - l.band), of: n.long * (l.length - 1) / (l.at(-1).t - l[0].t) };
  }
  /** The tuning that the notes around note i show. exact: where they lie in the middle. While he plays it stays a little nearer to the band, so that one wrong note does not move it far. */
  tuning(i, now, exact = false) {
    const { near, own: most } = this.kind, notes = this.tones.slice(Math.max(0, i - LAST + 1), i + LAST).filter(n => n.t + this.late < now - .25).map(n => ({ n, ...this.heard(n) })).filter(x => x.c.length > x.of / 4); let best = 0, top = 0;
    for (const x of notes) x.w = 1 / notes.filter(o => alike(o.n, x.n)).length;
    for (let s = -most; s <= most; s += 5) { let sum = SURE * bell(s / (most + SHY)); for (const { c, of, w } of notes) sum += w * Math.min(1, c.reduce((a, x) => a + bell((x - s) / near / 1.2), 0) / of / .7); if (sum > top) { top = sum; best = s; } }
    if (!exact) return best; const mid = notes.map(x => median(x.c)).filter(c => Math.abs(c - best) <= near); return mid.length < 3 ? best : clamp(median(mid), -most, most);
  }
  /** How late he is as a whole. Only a start with the right name tells it. */
  lateness(now) {
    const { most, least } = this, notes = this.tones.filter(n => n.t < now).map(n => ({ n, by: this.starts.filter(s => Math.abs(fold(100 * (s.midi - n.midi)) - this.tuned) <= this.kind.near).map(s => s.t - n.t).filter(t => t > least - n.space && t < most + n.space) })).filter(x => x.by.length); let best = 0, top = 0;
    for (let d = least; d <= most + 1e-9; d += .01) { let sum = 2 * bell(d / BLIND); for (const { n, by } of notes) sum += Math.max(...by.map(t => bell((t - d) / n.space))); if (sum > top) { top = sum; best = d; } } return best;
  }
  /** Was this its pitch? 3: surely, and it is the player. 2: long enough, but it is far, or it can be the band. 1: as far as the page could hear it. */
  fits(n, tuned) {
    const { c, over, of } = this.heard(n), { near, wide } = this.kind, far = c.map(c => Math.abs(fold(c - tuned))), close = l => l.filter((_, i) => far[i] <= near), [it, all] = [near, wide].map(x => far.filter(v => v <= x).length);
    return it >= PART * of && (median(close(over)) >= (Math.abs(median(close(c))) > EXACT ? LESS : OVER)) ? 3 : all >= PART * of ? 2 : all >= SOME * of && all >= ONLY * c.length ? 1 : 0;
  }
  /** Does somebody hold one note while the tune moves? So it is when the page heard at least two notes with other names near this one, and each of them less than STAYS cents from it. */
  held(n) { const at = x => { const { c, of } = this.heard(x); return c.length > of / 4 ? 100 * x.midi + median(c) : null; }, own = at(n), near = this.tones.filter(o => !alike(o, n)).sort((a, b) => Math.abs(a.i - n.i) - Math.abs(b.i - n.i)).slice(0, 2 * ROUND).map(at).filter(c => c !== null); return near.length > 1 && near.every(c => Math.abs(fold(c - own)) < STAYS); }
  /** The same note once more needs no start of its own: a soft one is hard to hear, and a room joins the two. After a breath it may be late. */
  right(n, tuned, now) {
    const k = this.tones.indexOf(n), was = this.tones[k - 1], how = this.fits(n, tuned); n.sure ||= how === 3; if (!how || (how === 1 && n.t + this.late + n.long > now) || (how < 3 && !this.tones.slice(Math.max(0, k - ROUND), k + ROUND + 1).some(o => o.sure && !alike(o, n))) || this.held(n)) return false;
    return this.starts.some(s => { const by = s.t - this.late - n.t; return by > -n.space - .03 && by < (n.rested ? Math.max(n.space, .45 * this.beat) : n.space); }) || (!!was?.right && alike(was, n));
  }
  /** The notes that are right since the last call. Who is found to sing low gets the marks of his last notes too. */
  news(now) {
    if (this.looks.length < 9 || now - this.done < AGAIN) return []; this.done = now; const i = Math.max(0, this.tones.findLastIndex(n => n.t + this.late < now)); this.tuned = this.tuning(i, now); this.late = this.lateness(now);
    return this.tones.slice(Math.max(0, i - LAST), i + 1).filter(n => !n.right && this.right(n, this.tuned, now)).map(n => { n.right = true; return { kind: 'right', n }; });
  }
  /** After the piece: each note once more, with the tuning that the notes before it and behind it show. */
  close() {
    if (this.looks.length < 9) return; this.late = this.lateness(Infinity); this.tones.forEach((n, i) => { n.tuned = this.tuning(i, Infinity, true); }); for (const n of this.tones) n.sure ||= this.fits(n, n.tuned) === 3; for (const n of this.tones) n.right ||= this.right(n, n.tuned, Infinity); this.tuned = median(this.tones.map(n => n.tuned));
    const notes = this.tones.map(n => ({ n, ...this.heard(n) })).filter(x => x.c.length > x.of / 4); let most = [], at = 0; for (let s = -600; s < 600; s += 10) { const l = notes.filter(({ c, of }) => c.filter(c => Math.abs(fold(c - s)) <= this.kind.near).length >= PART * of); if (l.length > most.length) { most = l; at = s; } }
    this.sounds = notes.filter(x => median(x.over) >= OVER).length; const by = fold(at + (median(most.flatMap(({ c }) => c.map(c => fold(c - at)).filter(c => Math.abs(c) <= this.kind.near))) ?? 0)); this.beside = Math.abs(by) >= BESIDE && most.length >= FIT * notes.length && new Set(most.map(x => x.n.midi)).size >= NAMES ? by : 0;
  }
}

const WAIT = .12 /* seconds that a point waits: the ear needs about .1 to know a new note, and no line may bend into it */, FAR = .25 /* a pitch that leaves the note must stay away for so long: before that it can be the next note */, START = .06 /* the first moment of a tone has no pitch */, EVEN = .06 /* the line follows in this time */, SWAYS = .18 /* and with a voice in this one */, CLEAR = .6, NOISE = .26 /* below this the sound is no tone: the page does not say what it cannot know */, GAP = 4 /* looks without a tone: then it is over */, SLUR = 150 /* cents that a voice can be high or low: more than that the page calls nothing */, QUIET = 12;

export class Take {
  /** notes: [{ t, d, midi, breath }], what should sound, and midi is null for a rest. breath: true for the first note after a breath mark; it may be late, like the first one of all and a note after a rest. beat: seconds. kind: a row of KINDS, see kindOf(). */
  constructor(notes, { beat, kind: name = 'fixed' } = {}) {
    const kind = KINDS[name]; Object.assign(this, { beat, kind, voice: !!kind.free, even: kind.free ? SWAYS : EVEN, extra: [], by: 0, now: null, queue: [], none: 0 });
    this.notes = notes.map((n, i, all) => ({ ...n, i, end: n.t + n.d, early: Math.min(.45 * (n.t - (all[i - 1]?.t ?? -9)), .45 * beat), wide: Math.min(.8 * (n.t - (all[i - 1]?.t ?? -9)), .6 * beat), named: null, after: .45 * Math.min(beat, n.d), room: Math.min(kind.beat * beat, n.d / 3), rested: !i || all[i - 1].midi === null || !!n.breath, on: null, off: null, cents: null, points: [], squeaks: [] })); this.tones = this.notes.filter(n => n.midi !== null); this.checks = new Checks(this.tones, { beat, kind });
  }
  /** Cents that this player is high or low as a whole, and seconds that he is late, as far as the page knows now. */
  get tuned() { return this.checks.tuned; }
  get late() { return this.checks.late; }
  /**
   * An answer of hearing(). Returns what is new: [{ kind, n }], n is the note.
   * 'right': it gets its check mark, which never goes away again. This comes up to half a second after its start, or later, when its first notes showed how somebody is tuned.
   * 'on', 'off', 'point' with p: { t, c, faint }, 'squeak' with t: the line of the pitch. c: cents from the printed note, and who draws it takes `tuned` away. faint: the page is not sure of it.
   */
  hear({ delay, events, looks, problems }) {
    const out = [], { checks } = this; if (delay && !delay.ok) checks.most = BLIND; for (const e of events) out.push(...this.begin(e.t, e.midi, !!e.instead));
    for (const { t, midi, sure } of looks) { if (midi !== null) { this.none = 0; out.push(...this.sound(t, midi, sure)); continue; } if (++this.none === GAP) out.push(...this.end(t - .05)); }
    for (const p of problems) out.push(...this.problem(p)); checks.add({ events, looks }); if (looks.length) out.push(...checks.news(looks.at(-1).t)); return out;
  }
  /** A note began at second t. midi: its pitch, if the ear knows it. instead: the ear corrects what it told before. A free printed note with this name comes first, then the nearest one. After a squeak the same note often begins again: this is no new one. A wrong name just before the right one is a slide, a slip or the band, so the note begins again with the right one. Without a printed note near this time it counts as an extra one. */
  begin(at, midi = null, instead = false) {
    const t = at - this.late, { now } = this, near = (m, n) => m !== null && Math.abs(fold(100 * (m - n.midi) - this.tuned)) < 60, closest = l => l.sort((a, b) => Math.abs(t - a.t) - Math.abs(t - b.t))[0], start = n => { this.by = this.late; Object.assign(n, { on: t, at, named: midi, points: [] }); Object.assign(this, { now: n, queue: [], mid: null, home: null, raw: [], trust: 1, wild: false, hush: t + START }); return { kind: 'on', n }; };
    if (instead && now) { now.named = midi; return []; } if (now && near(midi, now) && now.named !== null && !near(now.named, now) && t - now.t <= now.after) return [start(now)];
    const free = this.tones.filter(n => n.on === null && t - n.t <= n.after), n = closest(free.filter(n => near(midi, n) && n.t - t <= n.wide)) ?? closest(free.filter(n => n.t - t <= n.early)); if (!n || (now && near(midi, now) && !near(midi, n))) { this.extra.push(at); return []; }
    return [...this.end(at), start(n)];
  }
  /** One look of the ear, about 50 in a second. midi: the pitch as a number with its cents. sure: 0 to 1. */
  sound(t, midi, sure = 1) {
    const n = this.now; if (!n) return []; t -= this.by; this.trust += (sure - this.trust) * .15; if (t < this.hush) return []; const faint = sure < CLEAR; let c = (midi - n.midi) * 100; if (this.wild) { if (Math.abs(c) > 150) return []; this.wild = false; }
    if (faint) { c = fold(c); if (Math.abs(c) > 90) c = this.mid ?? 0; } else if (this.mid !== null && sure < .9 && Math.abs(c - this.mid) > 150) { const o = 1200 * Math.round((c - this.mid) / 1200); c = Math.abs(c - o - this.mid) < 150 ? c - o : this.mid; } // a tone that is mostly air is heard in a wrong octave
    this.raw.push(c); if (this.raw.length > 5) this.raw.shift(); if (faint && this.raw.length < 5) return []; const m = median(this.raw), far = this.mid !== null && Math.abs(m - (this.home ?? m)) > 60 && Math.abs(m) > 60, dt = clamp(t - (this.was ?? t), 0, .05); this.mid = this.mid === null || Math.abs(m - this.mid) > 90 ? m : this.mid + (m - this.mid) * (1 - Math.exp(-dt / this.even)); this.was = t;
    if (!far) this.home = this.mid; this.queue.push({ t, c: this.mid, faint, far, lost: this.trust < NOISE }); return this.free(t - WAIT);
  }
  /** What problems.js told: { at, kind, sure, note }. note: the place in the notes without rests. */
  problem({ at, kind, sure = 1, note }) { const n = this.tones[note]; if (n && kind === 'jump') n.jump = true; if (!n || sure < CLEAR || !SHOWN.includes(kind)) return []; n.how = kind; if (this.now === n) return this.squeak(at); n.squeaks.push(at - this.late); return [{ kind: 'squeak', n, t: at - this.late }]; }
  /** A squeak, a start that cracked, or a scratch of the bow while the note sounds. The line has a gap there, until the tone is near its note again. */
  squeak(t) { const n = this.now; t -= this.by; this.hush = t + START; this.raw = []; this.mid = null; this.wild = true; n.squeaks.push(t); this.queue = this.queue.filter(p => p.t < t - .05); if (n.points.length + this.queue.length < 8) this.queue = []; return [...this.free(t), { kind: 'squeak', n, t }]; }
  /** The tone is over at second t. */
  end(t) { const n = this.now; if (!n) return []; t -= this.by; this.queue = this.queue.filter(p => p.t < t - .025); const out = this.free(t - (this.queue.some(p => p.far) ? WAIT : 0)); this.queue = []; this.now = null; n.off = t; sum(n); return [...out, { kind: 'off', n }]; }
  free(to) { const n = this.now, out = []; while (this.queue[0]?.t <= to - (this.queue[0]?.far ? FAR - WAIT : 0)) { const p = this.queue.shift(); p.first = !n.points.length; n.points.push(p); out.push({ kind: 'point', n, p }); } return out; }
  /** After the piece: what is usual for the player is known now, and each note is judged beside it. Then a note is high or low only when the same note was so two times or more, and with a voice each sign must come `often`: one time says nothing. */
  close() {
    const { checks, tones } = this; this.end((checks.looks.at(-1)?.t ?? 0) + .01); checks.close(); const c = tones.filter(n => n.right && n.cents !== null && !n.squeaks.length).map(n => n.cents); this.loud = median(checks.looks.filter(l => l.midi !== null).map(l => l.level)); this.octave = c.length < Math.max(8, tones.length / 3) ? 0 : 1200 * Math.round((median(c) - this.tuned) / 1200); if (this.octave) for (const n of tones) n.squeaks = []; // problems.js looked at the printed octave, so it can be wrong here
    for (const n of tones) { n.pitched = checks.looks.length > 8 && checks.fits(n, n.tuned) > 0; n.sign = n.on === null ? null : judge(n, this); } const alone = n => (/high|low/.test(n.sign) ? tones.filter(o => o.sign === n.sign && (this.voice || o.midi === n.midi)).length < this.kind.often : this.voice && /early|late/.test(n.sign) && tones.filter(o => o.sign === n.sign).length < this.kind.often); for (const n of tones.filter(alone)) n.sign = null; return this;
  }
  /** Cents from the band to a tune that was right in itself, but a half step or more beside the band, else 0. Then the notes get no signs: see advice.js. */
  get beside() { return this.checks.beside; }
  /** In how many notes there was a tone that is not the band. */
  get sounds() { return this.checks.sounds; }
  /**
   * After the piece: the sign of a note, or null for one that was right. A right note can still have a squeak, and can be high or low.
   * Without a start of its own: when another tone was there, or the microphone was not QUIET dB softer than his usual tone, then the page is not sure, and it does not say that there was no tone. A loud band can cover it.
   */
  signOf(n) {
    if (n.right) return /early|late|other|unsure/.test(n.sign) ? null : n.sign; if (n.on !== null) return n.sign ?? 'unsure'; const t = n.t + this.late; if (this.tones.some(o => o.on !== null && o.t < n.t && (o.off ?? 1e9) > n.t + .5 * n.d)) return 'unsure';
    return this.extra.some(x => x > t - .5 * this.beat && x < t + .6 * n.d) || median(this.checks.looks.filter(l => l.t > t + .1 * n.d && l.t < t + .8 * n.d).map(l => l.level)) > this.loud - QUIET ? 'unsure' : 'missed';
  }
}
/** What one note was like, after its end: cents, sag, wob, lost. */
function sum(n) {
  const p = n.points, body = p.filter(q => q.t > n.on + .12 && q.t < n.off - .06), use = body.length > 4 ? body : p, clear = use.filter(q => !q.faint), c = (clear.length > 4 ? clear : use).map(q => q.c), k = c.length >> 2; n.cents = median(c); n.lost = use.length ? use.filter(q => q.lost).length / use.length : 0;
  n.sag = k > 2 ? median(c.slice(-k)) - median(c.slice(0, k)) : 0; n.wob = c.length > 12 ? Math.sqrt(c.reduce((s, x, i) => s + (x - n.cents - n.sag * (i / c.length - .5)) ** 2, 0) / c.length) : 0;
}
/** The one thing of a note that is worth a sign, or null. */
function judge(n, { kind, late, voice, tuned, octave, checks }) {
  const own = n.tuned ?? tuned, beside = n.cents === null ? null : n.cents - own, c = octave && beside !== null ? fold(beside) /* who plays all of it in another octave jumps at no note */ : beside, told = n.named === null ? c : 100 * (n.named - n.midi) - own, far = c !== null && Math.abs(c) >= OTHER, by = c === null ? 0 : voice ? fold(c) : c; n.by = by; n.late = n.at - n.t - late; n.other = far && Math.abs(told) >= OTHER ? Math.round(c / 100) : 0; /* another note only when the name and the pitch agree */
  if (n.lost > .4) return 'unsure'; if (n.squeaks.length) return n.how; if (!n.right && checks.fits(n, own + 100 * n.other) < 2) return 'unsure' /* a sound that came and went, such as a word */; if (voice ? Math.abs(by) > SLUR : n.other) return voice ? 'unsure' : n.other % 12 ? 'other' : 'octave'; if (n.late < -n.room) return 'early'; if (n.late > n.room && !n.rested) return 'late';
  return !voice && far ? null : by > kind.off ? 'high' : by < -kind.off ? 'low' : null;
}
