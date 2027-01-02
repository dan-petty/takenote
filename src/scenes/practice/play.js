// The room "Play along": the visitor has a real instrument in his hands, or he hums, sings or whistles, and a beginner band plays with him. Who plays what is in core/band.js, and core/stand.js shows his notes.
// Before the music the first lines stand on a board in the drawing. While it plays, the rest of the page goes away: then there are only the large notes, the numbers of the beat, the MetroGnome, and one large button.
// Who wants it is heard: then the browser asks for the microphone, one long note shows him the picture of his sound and finds how loud he plays, a ring and a dot stand under the notes while he plays, and after the piece there is a page with what was heard. The words of it are in listen.js, and sound/ears.js has the microphone. Without it the room is the same as ever, and the piece never waits for the ear.
import { namesOf, report, short } from '../../core/advice.js';
import { AID, Aid, Heard, Large, Long, fades } from '../../core/aid.js';
import { ALONE, BAND, OTHERS, asked, canPlay, hasPart, pageOf, partOf, playerOf, program } from '../../core/band.js';
import { lastOf } from '../../core/beat.js';
import { Board, plan, print } from '../../core/board.js';
import { noFlashing } from '../../core/calm.js';
import { delayOn } from '../../core/delay.js';
import { dataFile } from '../../core/files.js';
import { handsOf } from '../../core/fingers.js';
import { kept } from '../../core/kept.js';
import { NEAR, leader } from '../../core/leader.js';
import { SECTIONS, library } from '../../core/library.js';
import { KINDS, Take, kindOf } from '../../core/marks.js';
import { M } from '../../core/materials.js';
import { button, cite, credits, el, tellUs } from '../../core/notes.js';
import { verb } from '../../core/play.js';
import { printed } from '../../core/printed.js';
import { parse } from '../../core/score.js';
import { Stand } from '../../core/stand.js';
import { SIZE } from '../../instruments/build/gnome.js';
import { Ears } from '../../sound/ears.js';
import { words as refused } from '../../sound/microphone.js';
import { perform } from '../../sound/perform.js';
import { familyOf } from '../../sound/problems.js';
import { beneath, boxOf, firstHand, guide } from './hands.js';
import { HELP, OFF, PICTURE, PROMISE, asks, canHear, howWell, legend, words } from './listen.js';
/** What the visitor has chosen stays on this device. */
const device = kept('takenote-play'), PACES = [['calm', 'Slow'], ['usual', 'Full tempo']], HALF = 1 / 120 /* seconds, half a picture. So the picture that is nearest to a note shows it, and not the first one after it */, SLOWLY = .75 /* of the slow tempo, for two bars alone */, NOBODY = 8000, OWN = 3200 /* milliseconds: so long the page waits for a tone, and so long it does not listen to its own */;
/** The board in the drawing, and the MetroGnome on its shelf. */
const WIDE = 3, HIGH = 1.7, EDGE = .09, FOOT = .16, TOP = FOOT + HIGH + 2 * EDGE, MAN = .6, MAN_X = .98;

export default {
  async build({ eng, kit, data, side, arg, setArg, sound, still, fold, open }) {
    const { T, at, box, group } = kit, V = (x, y, z) => new T.Vector3(x, y, z), [lib, { pieces }] = await Promise.all([library(data), data('band/pieces')]), delay = delayOn(sound), known = device.get(), want = asked(arg, pieces);
    const s = { who: 'clarinet', piece: pieces[0].id, pace: 'calm', letters: true, fingers: true, own: false, listen: false }; for (const [k, ok] of Object.entries({ who: canPlay, piece: v => pieces.some(p => p.id === v), pace: v => PACES.some(p => p[0] === v), letters: v => v === false, fingers: v => v === false, own: v => v === true, listen: v => v === true })) if (ok(known[k])) s[k] = known[k];
    if (want.who) s.who = want.who; if (want.piece) s.piece = want.piece; const good = [want.who, want.piece].filter(Boolean).join('-'); if (arg !== good) setArg(good); const save = () => device.set(s), x = () => playerOf(lib, s.who), piece = () => pieces.find(p => p.id === s.piece), own = () => s.own && hasPart(s.who);

    // ---- the drawing ----
    const wood = M.maple, plank = (w, h, y, more = 0) => at(box(w, h, .12 + more, wood), 0, y, more / 2), desk = group(plank(WIDE + 2 * EDGE, EDGE, FOOT), plank(WIDE + 2 * EDGE, EDGE, TOP - EDGE, .2) /* his shelf */, [-1, 1].map(i => at(box(EDGE, HIGH, .12, wood), i * (WIDE + EDGE) / 2, FOOT + EDGE, 0)), at(box(WIDE, HIGH, .04, M.white), 0, FOOT + EDGE, 0), [-1, 1].map(i => at(box(.12, FOOT, .5, M.walnut), i * 1.1, 0, 0)));
    const staff = Array.from({ length: 5 }, (_, i) => at(box(WIDE - .3, .012, .004, { ...M.ebony, cast: false }), 0, FOOT + EDGE + HIGH / 2 + (i - 2) * .16, .022)); desk.add(...staff); // the page lies over these lines; the pictures of all styles show them
    const boss = leader({ eng, kit, still }, NEAR), root = Object.assign(group(desk, boss.node), { userData: { era: 3 } }), paper = () => { root.updateMatrixWorld(true); return [[-1, 1], [1, 1], [-1, 0]].map(([x, y]) => root.localToWorld(V(x * WIDE / 2, FOOT + EDGE + y * HIGH, .024))); };
    /** He stands on his shelf, or while the music plays at his place on the page. */
    const home_ = () => { boss.node.scale.setScalar(MAN); boss.node.quaternion.identity(); boss.node.position.set(MAN_X, TOP, .1); }; home_();

    // ---- what is ready to be played ----
    const files = new Map(), file = name => { if (!files.has(name)) files.set(name, dataFile(`band/${name}.abc`).then(r => r.text()).then(t => { const score = parse(t, { lib }); return { score, rows: printed(score.tune) }; }).catch(e => { files.delete(name); throw e; })); return files.get(name); };
    /** The fingers of all players, when they are here. Nothing waits for them: without this file the room works as well, and only the finger guide is not there. */
    let facts = null; const fingers = () => data('fingers').then(f => { if (!f.players) throw new Error('fingers.json has no players'); facts = f; }).catch(e => console.warn(e.message));
    /** All that the room knows about the choice of the visitor: { part, page, score, one: for the print, band, usual: the tempo of the file, hands: from handsOf(), or null while the fingers are not here, sources: of the fingers }. */
    const chosen = async () => { const who = x(), part = partOf(who, s.piece, own()), [{ score, rows }, band] = await Promise.all([file(part.file), file(s.piece)]), page = pageOf(score, rows, part, who); return { who, part, page, score, hands: facts && handsOf(facts, { who, part, page }, s.piece, own()), sources: facts?.sources, one: print(score, page.row), band: band.score, bars: page.row.bars.length }; };
    let job = 0, board = null, run = null, loop = 0, lock = null, over = false;

    // ---- the ear ----
    const ears = new Ears(why => heardOf(why)), levels = new Map() /* the long note of each player in this visit: { cents, db }, or null for who skipped it */, sign = el('p', { className: 'mic', role: 'status' }); let gone /* why it is closed */, wish = null /* the box “Listen to me” */;
    /** The sign of the open microphone, on each page of the room, or why it is closed now. */
    const heardOf = why => { gone = why; sign.classList.toggle('on', ears.on); sign.replaceChildren(...(ears.on ? ['Microphone on ', button('Turn off', () => { deaf(); if (run?.hold) return leave(); (run?.node ?? panel).querySelector('.go')?.focus({ preventScroll: true }); /* this button is gone now */ }, 'inline')] : why ? [`${OFF[why]}${run?.play ? ' The band plays on.' : ''}`] : [])); if (why && run?.hold) leave(); }, hears = on => { s.listen = on; save(); if (wish) wish.checked = on; },
      /** “Turn off” is for good: the next press on Play asks for no microphone. */
      deaf = () => { hears(false); ears.close(); heardOf(); };

    // ---- the panel ----
    const panel = el('div', { id: 'part-panel', className: 'parts plain practice along' }), says = el('p', { className: 'says', role: 'status' }), line = (text, act, more = '') => button(text, act, `line ${more}`), row = (...b) => el('div', { className: 'ways-on' }, ...b); side.append(panel);
    const choice = (label, groups, value, done) => { const b = el('select', {}, groups.map(([name, list]) => { const all = list.map(([v, t]) => el('option', { value: v }, t)); return name ? el('optgroup', { label: name }, all) : all; }).flat()); b.value = value; b.onchange = () => done(b.value, b); return el('label', {}, el('span', {}, label), b); };
    /** A new choice draws the panel again. The list or the box that was used keeps the keys of the keyboard and its place. */
    const fields = () => [...panel.querySelectorAll('select, input')], change = (more, field) => { const used = fields().indexOf(field) /* and not the one with the focus: Safari gives none to a box that one clicks */; Object.assign(s, more); save(); if (more.who || more.piece) setArg(`${s.who}-${s.piece}`); home(used < 0, null, used); };
    const people = [['Without an instrument', Object.keys(ALONE)], ['In a beginner band', BAND], ...SECTIONS.map(([id, name]) => [name, OTHERS.filter(i => lib.get(i)?.section === id)])].map(([name, ids]) => [name, ids.map(i => playerOf(lib, i)).filter(Boolean).map(x => [x.id, x.name])]).filter(([, l]) => l.length);
    const paces = () => el('div', { className: 'paces', role: 'group', 'aria-label': 'Tempo' }, PACES.map(([id, name]) => Object.assign(line(name, () => { s.pace = id; save(); for (const b of pace.querySelectorAll('button')) b.setAttribute('aria-pressed', b.value === id); tell_(); }), { value: id }))); let pace, beats = null; const tell_ = () => { beats.textContent = `${piece().tempo[s.pace]} beats a minute.`; };

    /** The page before the music. said: { text, title, all }, a sentence, and after a piece also a title and its buttons: then these stand there alone, and Back brings the rest. first: it stands there at once and begins at its top. Else the visitor is in the middle of it, at the field with the number used: then the old page stays until all of the new one is there, and this field stays where it is. */
    async function home(first = true, said = null, used = -1) {
      const mine = ++job, ready = chosen().then(c => ({ c }), e => ({ e })), late = facts ? null : fingers(); let got = first ? null : await ready; if (mine !== job) return;
      const high = () => (fields()[used] ?? panel).getBoundingClientRect().top - panel.getBoundingClientRect().top, was = used >= 0 && high(), who = x(), p = piece(), notes = el('p', { className: 'first' }), yours = el('div'), under = el('div'), play = line('Play', () => start(), 'go wide'), hear = line('Hear it', () => start(true)); pace = paces(); beats = el('p', { className: 'late' }); for (const b of pace.children) b.setAttribute('aria-pressed', b.value === s.pace); tell_();
      const head = [said && says, row(play, hear)]; if (said) says.textContent = said.text; if (said?.all) panel.dataset.view = 'result'; else delete panel.dataset.view;
      if (said?.all) panel.replaceChildren(el('section', { className: 'player' }, el('h2', { tabIndex: -1 }, said.title), says, row(...said.all, line('Back', () => home())), sign)); else panel.replaceChildren(el('section', { className: 'player' }, el('div', { className: 'fields' }, choice('You play', people, s.who, (who, f) => change({ who }, f)), choice('Piece', [[null, pieces.map((p, i) => [p.id, `${i + 1}. ${p.name}`])]], s.piece, (piece, f) => change({ piece }, f))), ...head, sign, canHear(who) && check('Listen to me', s.listen, on => { if (on) hears(true); else deaf(); }, `See how near your notes are. ${PROMISE}`, c => { wish = c; }), pace, beats, notes, yours),
        el('section', { className: 'fields' }, hasPart(s.who) && choice('My notes', [[null, [['tune', 'The tune'], ['own', 'My own part']]]], own() ? 'own' : 'tune', (v, f) => change({ own: v === 'own' }, f)), who.written && check('Letters under the notes', s.letters, (v, f) => change({ letters: v }, f)), under, noFlashing(), row(!who.like && line(`How to ${verb(who)}: ${who.name}`, () => open({ scene: 'play', arg: s.who })), line('Learn to read notes', () => open({ scene: 'practice', arg: 'read' })))),
        why(p)); if (first) panel.scrollTop = 0; fold(false); if (!first || home.used) (fields()[used] ?? panel.querySelector(said?.all ? 'h2' : '.go')).focus({ preventScroll: true }); home.used = true;
      const show = c => { notes.replaceChildren(...about(c)); if (c.hands) hands(c, yours, under); }; got ??= await ready; if (mine !== job) return; if (got.c) show(got.c); if (used >= 0) panel.scrollTop += high() - was; if (got.e) return fail(got.e);
      if (!got.c.hands) late?.then(async () => { if (facts && mine === job) show(await chosen()); }); try { await begin(got.c, mine); } catch (e) { if (mine === job) fail(e); }
    }
    /** The finger guide of the page before the music: the cards after the choices that one needs for each piece, and the box for the line under the notes. Nothing else on this page changes with that box. */
    const hands = ({ who, hands: h, sources }, yours, under) => { const name = boxOf(h); yours.replaceChildren(guide(h, sources, note => tone(who, note + (who.written?.shift ?? 0)))); if (name) under.replaceChildren(check(name, s.fingers, v => { s.fingers = v; save(); })); };
    /** The first bars stand on the board: eight, or four where eight do not fit. After the music the page is smaller again, and a phone can turn: then it chooses once more. */
    async function begin(c, mine) {
      if (mine !== job || over) return; const { W, H } = board, { page } = c, few = [8, 4].map(n => print(c.score, page.row, 0, n)).find((o, i) => { const p = plan([o.row], W, H); return i || p.split[0].length * p.high * p.k <= H; }); if (!await board.show(few) || mine !== job) return; if (board.W !== W) return begin(c, mine);
      if (s.letters) for (const e of few.row.bars.flatMap(b => b.els)) if (page.letters.has(String(e.startChar))) board.mark(String(e.startChar), '', page.letters.get(String(e.startChar))); board.again = () => begin(c, mine).catch(fail);
    }
    const check = (label, on, done, more, made) => { const c = el('input', { type: 'checkbox', checked: on }); c.onchange = () => done(c.checked, c); made?.(c); return el('label', { className: 'check' }, c, el('span', {}, label, more && el('small', {}, more))); };
    const fail = e => { console.warn(e.message); panel.querySelector('.first')?.replaceChildren('The notes did not load. Look at your connection and try again.'); };
    /** What he needs to know before the first bar. */
    const about = ({ who, part, page: { letters, notes, first }, bars, hands }) => {
      const low = [...new Map(notes.map(e => [letters.get(String(e.sign)), e.note]))].sort((a, b) => a[1] - b[1]).map(([t]) => t), later = first.bar > 1 ? ` You rest first, and you begin in bar ${first.bar}.` : ''; if (!first.letter) return [`You play the rhythm, ${bars} bars.${later}`];
      return [`${hands?.notes.length ? '' /* the cards say it */ : `Your notes: ${low.join(' ')}. `}${bars} bars.${later} The first note is ${first.letter}${first.piano ? `. A piano calls it ${first.piano}` : ''}. `, button('Hear this note', () => tone(who, notes[0].note + part.move), 'inline')];
    };
    /** One note of his instrument, if he is still on the same page when it is there. */
    const tone = (who, note, begins) => { sound.wake(); const mine = job, id = who.like ?? who.id; sound.ready(id).then(() => { if (mine !== job) return; begins?.(); sound.play(id, note, { dur: 2, force: .7 }); }).catch(e => sound.fail(e)); };
    const why = p => el('section', { className: 'why' }, el('h3', {}, p.name), el('p', {}, `${[p.from, p.by, p.year].filter(Boolean).join(', ')}.${own() ? '' : ` ${p.need}.`}`), el('p', {}, (own() && p.part?.tip) || p.tip), el('p', {}, p.listen), !own() && p.easier?.[s.who] && el('p', {}, p.easier[s.who]), el('p', {}, `You learn: ${[...p.learn, ...((own() && p.part?.learn) || [])].join('; ')}.`), el('h3', {}, 'About the music'), el('p', {}, `${p.history} `, p.care && `${p.care} `, ...p.sources.flatMap((r, i) => [i ? ', ' : '', cite(r)]), '.'), p.choice && el('p', {}, p.choice), el('p', {}, `${p.free} The arrangement was written for this page.`),
      el('h3', {}, 'How it works'), el('p', {}, 'He counts one bar, and then the band begins. The gray column shows the place that you hear now. The next lines are always there before you need them, so your eyes can go on. The band does not wait, but you can come back in at any note.'), el('p', {}, 'In \u201cPlay\u201d the band leaves your notes to you. In \u201cHear it\u201d your instrument plays them with the band.'), el('p', {}, 'A comma above the notes is a good place to breathe. Headphones or a loudspeaker near you help, because a real instrument is loud. Are you dizzy, or are your lips tired? Stop and rest.'), ...(canHear(x()) ? HELP.map(t => el('p', {}, t)) : []), el('p', { className: 'when' }, ...tellUs('sound')));

    /** A page over everything: for the music, for the long note before it, and for what was heard. */
    const page = (name, label, ...inner) => { const node = el('section', { id: 'along', className: name, 'aria-label': label }, ...inner); document.body.insertBefore(node, document.getElementById('keys')); desk.visible = false; board.node.hidden = true; eng.touch(); return node; };

    // ---- the long note before the piece ----
    /** The browser asks for the microphone, and then the same picture as in the piece stands there alone and large. bars: what he wants to play after it, see start(). */
    async function hold(bars) {
      const mine = ++job; halt(); sound.wake(); const who = x(), title = el('h2', {}, 'The microphone'), tell = el('p', { className: 'tell' }, 'Your browser asks you now. Choose \u201cAllow\u201d.'), man = el('div', { className: 'man' }), paper = el('div', { className: 'notes', 'aria-hidden': 'true' }), says = el('p', { className: 'says', role: 'status' }, PROMISE), ways = row(), back = line('Back', () => leave()), without = line('Play without it', () => { deaf(); start(false, bars); });
      const node = page('hold', 'One long note', title, tell, man, paper, says, ways, sign), is = (...b) => { ways.replaceChildren(...b); b[0].focus({ preventScroll: true }); }; run = { mine, node, man, hold: true }; is(without, back);
      try { if (!ears.on && !await ears.open()) return; } catch (e) { if (mine !== job) return; console.warn(e.message); title.textContent = 'The microphone is off'; tell.textContent = refused(e); says.textContent = e.name === 'NotAllowedError' ? 'To turn it on, press the sign beside the address of this page.' : ''; without.classList.add('go'); return is(without, line('Try again', () => hold(bars)), back); }
      let c; try { c = await chosen(); } catch { return mine === job && stopped(mine, 'The notes did not load. Look at your connection and try again.'); } if (mine !== job) return; if (levels.has(s.who)) return start(false, bars);
      const { part, page: { notes, letters, first } } = c, midi = notes[0].note + part.move, name = namesOf(notes.map(n => ({ midi: n.note + part.move, sign: String(n.sign) })), letters, -(who.written?.shift ?? 0)), kind = KINDS[kindOf(who)], long = new Long(midi, kind, fades(who)), { title: t, text } = asks(who, first.letter), pic = new Large(paper, long, still), watch = new ResizeObserver(() => { pic.fit(); eng.touch(); /* the words changed, and the MetroGnome goes to his new place */ }), go = line('Skip this', () => { levels.set(s.who, long.result); start(false, bars); }, 'wide'), sing = () => tone(who, midi, () => { not = performance.now() + OWN; });
      let last = performance.now(), not = 0, loud = []; title.textContent = t; tell.textContent = `${text} ${PICTURE}`; for (const e of [paper, man]) watch.observe(e); const hand = c.hands && s.fingers && firstHand(c.hands); if (hand) node.insertBefore(hand, says); Object.assign(run, { draw: () => pic.place(performance.now() / 1000), go: () => go.onclick(), close: () => watch.disconnect() }); if (still) turn(); is(go, line('Hear this note', sing), back); if (who.section === 'voice') sing(); /* he has no key that gives him this note */
      ears.note({ player: who, midi, hear({ looks }) {
        const now = performance.now(); if (now < not) { last = now; return; } for (const l of looks) { long.look(l); if (l.midi !== null) { last = now; loud = [...loud.slice(-93), l.full]; } }
        const say = howWell(who, { result: long.result, loud: loud.filter(Boolean).length / loud.length, silent: now - last > NOBODY, want: name(midi), name: cents => name(midi + Math.round(cents / 100)) }); if (says.textContent !== say) says.textContent = say; if (long.result && !go.classList.contains('go')) { go.textContent = 'Start the piece'; go.classList.add('go'); }
      } });
    }

    // ---- while the music plays ----
    /** The seconds from the press on Play are quiet ones: the recordings load and the lines are engraved. bars: [first, last], for who wants to play only these, slowly, and null for the whole piece. */
    async function start(hear = false, bars = null) {
      const listens = !hear && s.listen && canHear(x()); if (listens && !(ears.on && levels.has(s.who))) return hold(bars);
      const mine = ++job; halt(); sound.wake(); let c; try { c = await chosen(); } catch (e) { return fail(e); } if (mine !== job || over) return;
      const p = piece(), speed = (bars ? SLOWLY * p.tempo.calm : p.tempo[s.pace]) / p.tempo.usual, show = program({ band: c.band, score: c.score, notes: c.page.notes, part: c.part, x: c.who, lib, speed, hear, bars }), count = show.beats.filter(b => b.count).length, blows = /^(winds|brass|voice)$/.test(c.who.section), lead = boss.lead({ beats: show.beats, events: show.tones.map(n => ({ start: n.t, dur: n.d, voice: 0 })) /* he shows the visitor when to come in */ }) || Math.min(1, show.beats[0].usual);
      const where = el('p', { className: 'where' }), lamps = el('div', { className: 'beats', 'aria-hidden': 'true' }, Array.from({ length: show.beats[0].of }, (_, i) => el('i', {}, String(i + 1)))), man = el('div', { className: 'man' }), paper = el('div', { className: 'notes', 'aria-hidden': 'true' }), stop = line('Stop', () => leave(), 'go halt'), node = page('', `${p.name}, ${c.who.name}`, where, lamps, man, paper, stop, sign);
      const stand = new Stand(paper, still), letters = s.letters && c.page.letters.size ? c.page.letters : null; run = { mine, c, hear, bars, show, count, blows, node, where, lamps, man, paper, stand, last: null, from: performance.now(), play: null, ear: null }; stop.focus({ preventScroll: true }); awake(); const ear = (run.ear = listens && ears.on ? listening(run, lead) : null);
      stand.show({ one: bars ? print(c.score, c.page.row, bars[0] - 1, bars[1] - bars[0] + 1) : c.one, from: bars ? bars[0] - 1 : 0, ...(c.hands && s.fingers ? beneath(c.hands, letters) : { letters }), at: show.at, linger: show.beats[0].usual, ...(ear && { lane: true, look: AID, drawn: () => { if (ear.aid) ear.aid.fit(); else ear.aid = new Aid(stand, ear.heard, still); } }) }).then(ok => { if (ok === null) stopped(mine, 'The notes did not load. Look at your connection and try again.'); });
      run.play = perform(show.events, sound, { strokes: show.strokes, late: delay.late, lead, until: show.until, echo: ear?.echo, end: () => done(), cut: () => leave() }); boss.follow(run.play); if (still) turn();
      for (const { id } of new Map(show.events.map(e => [e.id, e])).values()) if (await sound.ready(id).then(s => !s || s.files, () => false)) return; /* one is enough for a band */ stopped(mine, 'The sounds did not load. Look at your connection and try again.');
    }
    /** The judge, and the picture that goes with him: both get each answer of the ear, and the picture shows what he says. */
    const listening = (r, lead) => {
      const { c, show } = r, kind = kindOf(c.who), take = new Take(show.tones, { beat: show.beats[0].usual, kind }), heard = new Heard(take.tones, { kind: KINDS[kind], fading: fades(c.who), db: levels.get(s.who)?.db ?? null, tuned: () => take.tuned }), hear = a => { for (const e of take.hear(a)) if (e.kind === 'right') heard.mark(take.tones.indexOf(e.n)); for (const l of a.looks) heard.look(l); };
      return { take, heard, aid: null, ...ears.piece({ player: c.who, notes: show.tones, clicks: show.strokes.map(b => b.start), lead, hear, off() { r.ear?.aid?.end(); r.ear = null; } }) };
    };
    /** Each picture: all of it by the clock of the ear. */
    const frame = () => {
      run?.draw?.(); if (!run?.play) return; run.play.look(); /* the last note ends it */ if (!run?.play) return; const { play, show, stand, where, lamps, count, blows, hear, c, ear } = run, t = play.time(true) + HALF; stand.place(t); if (ear) { ear.look(play); ear.aid?.place(t); }
      const i = lastOf(show.beats, t), b = show.beats[i], state = play.waiting ? (performance.now() - run.from > 600 ? 'load' : 'wait') : i; if (state === run.last) return; run.last = state; [...lamps.children].forEach((e, k) => e.classList.toggle('on', k === b?.k));
      where.textContent = state === 'load' ? 'The instruments load\u2026' : !b ? (hear ? 'Listen' : 'He counts first') : b.count ? (i < count - 1 ? 'He counts' : !run.bars && c.page.first.bar > 1 ? 'Count the rest' : blows ? 'Breathe' : 'Ready') : `Bar ${b.bar} of ${c.bars}`; where.classList.toggle('soon', !!b?.count && i === count - 1);
    };
    /** Without motion nobody draws, so the page asks by itself. */
    const turn = () => { cancelAnimationFrame(loop); loop = requestAnimationFrame(() => { if (!run?.play && !run?.draw) return; frame(); turn(); }); };
    /** The screen stays on: nobody has a hand free to wake it. */
    const awake = async () => { try { const l = await navigator.wakeLock?.request('screen'); if (run && !lock) lock = l; else l?.release(); } catch { /* the screen may sleep then */ } };
    const sleepy = () => { lock?.release().catch(() => {}); lock = null; };
    /** The end of all that runs. done: the piece was played to its end, so he bows. */
    const halt = done => { if (!run) return; const { play, node, stand, close } = run; run = null; if (gone) heardOf(gone); play?.stop(); if (ears.on) ears.rest(); else ears.close(); /* the browser may still ask */ boss.follow(null, done); cancelAnimationFrame(loop); sleepy(); stand?.end(); close?.(); node.remove(); desk.visible = boss.node.visible = true; if (board) board.node.hidden = false; home_(); eng.touch(); };
    const leave = () => { if (!run) return; halt(); home(); }, stopped = (mine, text) => { if (run?.mine !== mine) return; halt(); home(true, { text }); };
    /** The piece is over. Who was heard gets a page with it. Nobody has heard the others, so the page asks and does not praise. */
    function done() {
      if (run.ear) return after(run); if (run.bars) { halt(true); return home(); } const { hear } = run, p = piece(), next = pieces[pieces.indexOf(p) + 1], slow = s.pace === 'calm', other = line(slow ? 'Full tempo' : 'Slower', () => { s.pace = slow ? 'usual' : 'calm'; save(); start(hear); }); halt(true); // and he bows
      home(true, hear ? { title: `That was ${p.name}.`, text: 'Now it is your turn, and the band plays with you.', all: [line('Play', () => start(), 'go wide'), line('Hear it again', () => start(true)), other] }
        : { title: 'That was the whole piece.', text: slow ? 'Was it easy? Then try the full tempo. If not, once more like this is best.' : 'Was it too fast? Then take it slower. Slow is a good way to learn.', all: [line('Once more', () => start(), 'go wide'), other, next ? line(`Next: ${next.name}`, () => change({ piece: next.id })) : line('Hear it', () => start(true))] });
    }

    /** What the page heard: all notes with their marks, the signs of one problem, one good sentence, one thing to try, and one button that does it. */
    async function after(r) {
      const { c, bars, show, stand, node, man, paper, ear } = r, { take, heard } = ear, p = piece(), next = pieces[pieces.indexOf(p) + 1]; r.play = null; boss.follow(null, true); sleepy(); const [, tips] = await Promise.all([ear.end(), data('tips')]); if (run !== r) return;
      const voice = c.who.section === 'voice', name = namesOf(show.tones, c.page.letters, -(c.who.written?.shift ?? 0)), bar = i => show.beats.findLast(b => !b.count && b.t <= show.tones[i].t + .02).bar; heard.end(); const t = report(take, { bar, name, family: voice ? null : familyOf(c.who).family, lost: ear.lost(), tips }); take.tones.forEach((n, k) => n.right && heard.mark(k)); heard.settle(take.tones);
      let all = false; const key = el('p', { className: 'key', 'aria-hidden': 'true' /* it explains the picture, and the list below says the same in words */ }), draw = () => { ear.aid?.after(t.heard ? t.signs : null, { spoken: t.spoken, all, letter: n => short(name(n.midi + take.tones[n.k].other)) }); key.textContent = t.heard ? legend(t.signs, t.kind, all) : ''; }, signs = line('All signs', () => { all = !all; signs.setAttribute('aria-pressed', all); draw(); }); signs.setAttribute('aria-pressed', false);
      const a = t.hard && t.hard - (t.hard - 1) % 2, again = ['Once more', () => start(false, bars)], whole = ['The whole piece', () => start()], full = ['Full tempo', () => { s.pace = 'usual'; save(); start(); }], on = next && [`Next: ${next.name}`, () => { halt(); change({ piece: next.id }); }], without = ['Play without it', () => { deaf(); start(false, bars); }];
      const [first, ...rest] = !t.heard ? [['One long note', () => { hears(true); levels.delete(s.who); start(false, bars); }], again, without] : bars ? (t.kind ? [again, whole] : [whole, again]) : a ? [[`Bars ${a} and ${Math.min(a + 1, c.bars)}, slowly`, () => start(false, [a, Math.min(a + 1, c.bars)])], again, on] : t.thing ? [again, on] : s.pace === 'calm' ? [full, again, on] : on ? [on, again] : [again];
      const sheet = el('div', { className: 'sheet' }, paper), ways = el('div', { className: 'ways-on' }, line(...first, 'go wide'), ...rest.filter(Boolean).map(b => line(...b)), t.heard && t.signs.some(v => v && v !== t.kind) && signs, line('Back', () => leave())), { good, rest: more, foot } = words(t, heard.notes, c.who, { bar, name }), watch = new ResizeObserver(() => eng.touch()); good.tabIndex = -1; r.go = first[1];
      for (const e of [sheet, man]) watch.observe(e); r.close = () => watch.disconnect(); node.onscroll = () => eng.touch(); // he bows beside the words, and goes with them when somebody moves the page
      node.className = 'after'; node.replaceChildren(sheet, man, el('div', { className: 'told' }, good, ...more, ways, key /* below the buttons: "All signs" changes its height */, ...foot, sign)); draw(); good.focus({ preventScroll: true }); const { drawn } = stand.what; stand.show({ ...stand.what, hands: null /* the signs of what was heard need their room */, all: true, drawn() { drawn(); if (a) sheet.scrollTop = stand.down(a) - 6; /* also when the lines are drawn once more for a new width */ } });
    }

    /** The space bar begins and ends the music, and Escape ends it. On a button or in a list a key has its own work. The page hears them later: there Escape goes back to the last one. */
    const key = e => { if (e.ctrlKey || e.metaKey || e.altKey || eng.content !== content || e.target.closest?.('dialog') || !(run && e.key === 'Escape') && (e.key !== ' ' || e.repeat || /^(INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY|A)$/.test(e.target.tagName))) return; e.preventDefault(); e.stopPropagation(); if (!run) start(); else if (run.go && e.key === ' ') run.go(); else leave(); }, away = () => { if (document.hidden && run?.play) stopped(run.mine, 'The music stopped, because the page was hidden.'); };
    const az = -.1, pol = 1.44, bounds = [new T.Box3(V(-WIDE / 2 - EDGE, 0, -.1), V(WIDE / 2 + EDGE, TOP, .25)), new T.Box3(V(MAN_X, TOP, -.1), V(MAN_X, TOP + SIZE.high * MAN, .1)) /* he waits there, and the board is wider than his bow */], phone = eng.w <= 620;
    const content = {
      root, rests: true, thing: 1.1, title: 'Play along', caption: 'Play a tune on your own instrument, and a band plays with you.', view: { ...kit.framing(bounds, az, pol, phone ? [.02, .04, .1] : [.12, .1, .13]), az, pol }, radius: 2.7, entire: true, credits: credits(pieces.flatMap(p => p.sources)), hint: () => ' ', leave,
      /** While the music plays, no text and no panel cover the page. */
      room: () => (run ? [0, 0, 0, 0] : null),
      pin() { if (!run?.man.isConnected) return; const a = run.man.getBoundingClientRect(), b = eng.canvas.getBoundingClientRect(), high = Math.min(a.height, a.width / boss.wide); boss.node.visible = high > 60 /* a smaller one has a staff that nobody can follow */; if (boss.node.visible) boss.stand(a.right - b.left - high * boss.wide, a.top - b.top, high); },
      /** From above, the board lies on its back. */
      plan(flat) { const h = TOP / 2; root.rotation.x = flat ? -Math.PI / 2 : 0; root.position.set(0, flat ? h : 0, flat ? h : 0); if (board) { board.corners = paper(); board.last = []; } eng.touch(); },
      tick() { if (!still) frame(); boss.tick(); queueMicrotask(() => { if (!run) board?.place(); }); },
      shown() { board = new Board(eng, paper()); home(); },
      end() { over = true; job++; halt(); ears.close(); board?.end(); removeEventListener('keydown', key, true); document.removeEventListener('visibilitychange', away); },
    };
    addEventListener('keydown', key, true); document.addEventListener('visibilitychange', away); return content;
  },
};
