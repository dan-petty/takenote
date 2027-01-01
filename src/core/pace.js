// The pace of all that plays by itself. A visitor listens and reads at the same time, so nothing hurries them: a sound stays for at least four beats before another instrument takes over, and words stay until a calm reader has read them.
// docs/SOUND.md tells the rule. No browser code, so that node can test it.

/** The one pulse in seconds: a beat, 75 of them in a minute, and a bar of four beats. */
export const BEAT = .8, BAR = 4 * BEAT;
/** Seconds in which a sound goes away under the next one. */
export const FADE = .9;
const RISE = .4; // seconds in which a tone that is held comes in
const LOOK = 1 /* second to see that the words are new */, READ = 13 /* letters in a second */, words = t => t.split(/\s+/).filter(Boolean), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Seconds that a calm reader needs for a text. was: the text that stood there before; its words cost no time again. */
export const reading = (text, was = '') => { const old = new Set(words(was)); return LOOK + words(text).filter(w => !old.has(w)).join(' ').length / READ; };
/** Seconds that a step stays: whole bars, and long enough for its text. */
export const hold = (text = '', was = '') => Math.max(1, Math.ceil(reading(text, was) / BAR)) * BAR;

/** When each one of some strokes begins, in seconds after the first one: one after the other, on the beat. lasts: seconds until each one is nearly silent. One that rings for long gets two bars at most. */
export const inTurn = lasts => { let next = 0; return lasts.map(s => { const at = next; next += Math.min(2 * BAR, Math.max(1, Math.ceil(s / BEAT)) * BEAT); return at; }); };

/** Joins neighbors of a list, so that a walk has at most `most` steps and does not last for ever. It joins first where cost(step, next step) is the smallest. */
export function joined(list, most, cost = (a, b) => a.length + b.length) {
  const steps = list.map(x => [x]), price = i => (i && steps[i] ? cost(steps[i - 1], steps[i]) : Infinity), prices = steps.map((_, i) => price(i)); // each is asked once, and again only when a neighbor has grown
  while (steps.length > Math.max(1, most)) { const at = Math.max(1, prices.indexOf(Math.min(...prices))); steps[at - 1].push(...steps.splice(at, 1)[0]); prices.splice(at, 1); for (const i of [at - 1, at]) if (steps[i]) prices[i] = price(i); }
  return steps;
}

/** Up to four of a list who begin a step together: those with a pitch, and from different sections first. Two without a pitch are enough. */
export function few(list, most = 4) {
  const seen = new Map(), turn = x => { const n = seen.get(x.section) || 0; seen.set(x.section, n + 1); return n; }, tuned = list.filter(x => x.range).map(x => [turn(x), x]).sort((a, b) => a[0] - b[0]).slice(0, most).map(q => q[1]);
  return [...tuned, ...list.filter(x => !x.range).slice(0, Math.max(0, 2 - tuned.length))];
}
/** Names as words, "A, B and C", and at most so many of them: "A, B and 7 more". */
export const listed = (names, most = 5) => { const l = names.length > most + 1 ? [...names.slice(0, most), `${names.length - most} more`] : names; return l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] ?? ''; };

/**
 * The words beside a piece of music. The music keeps its own tempo, and only the words are calm: they change at a bar line, and not before they are read.
 * bars: [{ at, n }] from parse(). length: seconds. who(from, to): the players of this part, in words. speed: as in perform(). Returns [{ at, text }].
 */
export function told(bars, length, who, speed = 1) {
  const end = j => bars[j]?.at ?? length, enough = (i, j, text, was) => (end(j) - bars[i].at) / speed >= Math.max(BAR, reading(text, was));
  const say = (i, j) => { const a = bars[i].n, b = bars[j - 1].n; return `${b < a ? `From bar ${a}` /* a repeat goes back */ : !b ? 'Upbeat' : b > Math.max(1, a) ? `Bars ${a || 1} to ${b}` : `Bar ${b}`}: ${who(bars[i].at, end(j))}.`; }, out = [];
  for (let i = 0, j; i < bars.length; i = j) {
    const last = out.at(-1); let text = say(i, j = i + 1); while (j < bars.length && !enough(i, j, text, last?.text)) text = say(i, ++j);
    if (last && !enough(i, j, text, last.text)) last.text = say(last.i, j); /* the rest is too short for words of its own */ else out.push({ i, at: bars[i].at, text });
  }
  return out.map(({ at, text }) => ({ at, text }));
}
/** The same for some stretches of it, [{ edge, to }] in seconds, from second `from` on: no text goes over the edge of a stretch. */
export const stretches = (blocks, bars, from, who, speed) => blocks.filter(b => b.to > from + .05).flatMap(b => { const at = Math.max(b.edge, from), i = Math.max(0, bars.findLastIndex(q => q.at <= at + .02)); return told([{ ...bars[i], at }, ...bars.slice(i + 1).filter(q => q.at < b.to - .02)], b.to, who, speed); });
/** The voices that sound from one time to another, for the words about this part. */
export const during = (events, from, to) => new Set(events.filter(e => e.start < to - .02 && e.start + e.dur > from + .05).map(e => e.voice));
/** The words of the named places of a long piece. places: [{ at, text }] in seconds. Each text comes with its place and stays until it is read, so after a short place the next one is late. What is over when its turn comes is left out. from: where the music begins. */
export function guided(places, from = 0, speed = 1) {
  const out = []; let free = from; for (const [i, { at, text }] of places.entries()) { const begin = Math.max(at, free); if (begin >= (places[i + 1]?.at ?? Infinity)) continue; free = begin + reading(text, out.at(-1)?.text) * speed; out.push({ at: begin, text }); }
  return out;
}
/** How much of some stretches of the music, [{ edge, to }] in seconds, one has heard at second t. */
export const heard = (blocks, t = Infinity) => blocks.reduce((n, b) => n + Math.max(0, Math.min(t, b.to) - b.edge), 0);
/** Where one hears some stretches of the music from second t on: there, at the beginning of the next stretch, or of the first one. Without a stretch there is nothing to hear, and no such second. events: the notes of those who play, in their order. Nobody waits for long: when all of them rest for more than 4 seconds, the music begins in the bar where one of them comes in, and when they do not play any more, where they played first. */
export function onward(blocks, t, events = [], bars = []) {
  const on = t => { const b = blocks.find(b => t < b.to - .05); return b ? Math.max(t, b.edge) : blocks[0]?.edge; }, own = events.filter(e => blocks.some(b => e.start >= b.edge - .01 && e.start < b.to - .01)), at = on(t), next = own.find(e => e.start + e.long > at + .05), e = next ?? own[0];
  return !e || (next && e.start < at + 4) ? at : Math.max(blocks.find(b => e.start < b.to - .01).edge, bars.findLast(b => b.at <= e.start + .001)?.at ?? 0);
}
/** A place in the music as on a clock: 2:25. */
export const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
/** The same in words: "24 seconds", "1 minute 3 seconds". */
export const lasting = t => { const n = Math.max(1, Math.round(t)), some = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`; return n < 60 ? some(n, 'second') : `${some(Math.floor(n / 60), 'minute')}${n % 60 ? ` ${some(n % 60, 'second')}` : ''}`; };
/** The words at a time. */
export const wordsAt = (list, time) => (list.findLast(w => w.at <= time + .02) ?? list[0])?.text ?? '';

/** Four chords of one scale of five notes, C D E G A. Each one goes with the next, also while both sound. */
export const CHORDS = [[0, 4, 7], [9, 0, 4], [2, 7, 9], [7, 2, 9]];
/**
 * One note of a chord for each instrument, in the good part of its range. ranges: [[low, high]] as MIDI numbers, or null for an instrument without a pitch. height: the note around which they meet, or null: each one stays at its own height, as in an orchestra.
 * Low notes take the root or the fifth of the chord and keep their distance, because close notes are only a rumble there.
 */
export function voiced(ranges, chord = CHORDS[0], height = 62) {
  const out = ranges.map(() => 60), used = [], usual = ([a, b]) => a + (b - a) * .45;
  for (const [r, i] of ranges.map((r, i) => [r, i]).filter(([r]) => r).sort((p, q) => usual(p[0]) - usual(q[0]))) {
    const [a, b] = r, low = a + (b - a) * .15, high = a + (b - a) * .7, aim = height == null ? usual(r) : clamp(height, low, high), tones = Array.from({ length: Math.floor(b) - Math.ceil(a) + 1 }, (_, k) => Math.ceil(a) + k).filter(n => chord.includes(n % 12));
    const cost = n => Math.abs(n - aim) + (n < low || n > high ? 6 : 0) + (n < 52 ? { 0: 0, 7: 2 }[(n - chord[0] + 120) % 12] ?? 9 : 0) + used.reduce((s, u) => s + (u === n ? 7 : Math.min(u, n) < 52 && Math.abs(u - n) < 7 ? 6 : 0), 0);
    const note = tones.length ? tones.reduce((p, q) => (cost(q) < cost(p) ? q : p)) : Math.round(aim); used.push(note); out[i] = note;
  }
  return out;
}
/** Who plays the key of a visitor on a page with many instruments. list: those who have the note. was: who played last, or null. rest: seconds since then, 0 while a key is down. A tune stays on one instrument, and after a rest of a bar any one begins. */
export const who = (list, was, rest, chance = Math.random()) => (rest < BAR && list.includes(was) ? was : list[Math.floor(chance * list.length)]);
/** The force of each one of n instruments that sound together: a chord is as loud as one of them alone. */
export const share = (n, force = .62) => force * Math.max(1, n) ** -.36;

/** Calculated sounds that die away after the stroke, the pluck or the hammer, as measured. A recording says it itself: it has no loop. */
const STRUCK = /^(plucked|guitar|steel|amplifier|fuzz|wah|echoes|talkbox|clavinet|tine|fm|m1|acid|grid|turntable|prepared|rung|cowbell|hammerBox|sheet|roar|drums|beatbox|strung|tapped|likembe|grazed|course|soft|strummed|beaten|drumSkin|seedRattle|clappedTube|gourdBow)$/;
export const dies = s => !!s && (s.files ? !s.loops : STRUCK.test(s.recipe));
/** The beats after which a note is played again: never when it goes on by itself. alone: nothing else sounds. A recording of more than 3 seconds, such as a cymbal, rings long enough for a bar, and a tape of the Mellotron ends after 8 seconds. */
const again = (s, alone) => (s?.recipe === 'mellotron' ? 8 : !dies(s) ? Infinity : alone && !(s.files?.list?.[0].buffer.duration > 3) ? 2 : 4);
/** The same player with some functions of its own. */
const but = (sound, more) => new Proxy(sound, { get: (o, k) => (Object.hasOwn(more, k) ? more[k] : Reflect.get(o, k)) });
/** The same player, but each note goes away slowly, so the old sound fades under the new one. release: for the notes that it mixes ahead of time, and soft: also a bow and a breath end so slowly there. */
export const gentle = (sound, fall = FADE) => but(sound, { play: (id, note, o) => sound.play(id, note, { fall, ...o }), about: async id => { const s = await sound.about(id); return s && { ...s, release: fall, soft: true, ...(s.recipe && { with: { ...s.with, release: fall } }) }; } });
/** The same player, but it knows only one recording of each instrument: the one that is nearest to the note noteOf(id). For many instruments that all play one note: the others would be nine tenths of what the page loads and keeps. */
export const spare = (sound, noteOf) => { const all = new Map(); return but(sound, { about: async id => {
  const s = await sound.about(id), n = noteOf(id); if (!s?.files || s.files.list || n == null) return s; if (!all.has(id)) { const k = Object.keys(s.files).reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a)); all.set(id, { [k]: s.files[k] }); } return { ...s, files: all.get(id) };
} }); };
/**
 * Lets notes sound together. notes: [{ id, note, force }]. long: the seconds of the step. What sounds on by itself comes in softly. What dies away is played again, softer: at every second beat when nothing else sounds, and else once in a bar. It is not as strong as its force when others hold a tone, because a stroke is much louder than a tone at first. Returns stop(later), later in seconds.
 */
export function together(sound, notes, long = Infinity) {
  let on = [], timer = 0, half = 0, over = false;
  Promise.all(notes.map(n => sound.about(n.id).catch(() => null))).then(list => {
    if (over) return; const alone = !list.some(s => s && !dies(s)); on = notes.map(({ id, note, ...o }, i) => { const short = dies(list[i]), all = { rise: short ? 0 : RISE, ...o, force: o.force * (short && !alone ? .75 : 1) }; return { id, note, o: all, every: again(list[i], alone), voice: sound.play(id, note, all) }; });
    if (on.some(v => v.every < Infinity)) timer = setInterval(() => { if (++half * 2 * BEAT > long - .1) return clearInterval(timer); for (const v of on) if (half * 2 % v.every === 0) { v.voice.stop(); v.voice = sound.play(v.id, v.note, { ...v.o, force: v.o.force * (v.every < 8 ? .75 : 1) }); } }, 2000 * BEAT);
  });
  return (later = 0) => { over = true; clearInterval(timer); for (const v of on) v.voice.stop(later); };
}

/**
 * Goes from step to step by itself. step(k) shows step k, lets it sound and returns the seconds that it stays, or nothing when the way is over. ready(k): a promise of what step k needs, such as its recordings: it is asked for one step ahead, and the last step stays until it is there, at most `patience` seconds longer. changed(on): it goes, or it rests.
 * start(k) goes on from step k, and stop() rests. When nobody sees the page any more it rests at once, because the page is silent then.
 */
export function stroll({ step, ready, changed, patience = 15 }) {
  let turn = 0, timer = 0, on = false; const page = globalThis.document, away = () => { if (page.hidden) stop(); };
  const need = k => Promise.resolve().then(() => ready?.(k)).catch(() => {}), late = p => Promise.race([p, new Promise(r => setTimeout(r, patience * 1000))]);
  const stop = () => { if (!on) return; on = false; turn++; clearTimeout(timer); page?.removeEventListener('visibilitychange', away); changed?.(false); };
  const go = (k, mine) => { if (mine !== turn) return; const long = step(k); if (mine !== turn) return; if (!long) return stop(); const next = need(k + 1); timer = setTimeout(() => late(next).then(() => go(k + 1, mine)), long * 1000); };
  return { get on() { return on; }, start(k = 0) { stop(); on = true; page?.addEventListener('visibilitychange', away); const mine = ++turn; changed?.(true); late(need(k)).then(() => go(k, mine)); }, stop };
}
