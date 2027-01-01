// The room "Play along": the visitor has a real instrument in his hands, and a beginner band plays with him. Who plays what is in core/band.js, and core/stand.js shows his notes.
// Before the music the first lines stand on a board in the drawing. While it plays, the rest of the page goes away: then there are only the large notes, the numbers of the beat, the MetroGnome, and one large button. Nothing here hears the visitor, and no text says so.
import { BAND, OTHERS, asked, canPlay, hasPart, pageOf, partOf, program } from '../../core/band.js';
import { lastOf } from '../../core/beat.js';
import { Board, plan, print } from '../../core/board.js';
import { noFlashing } from '../../core/calm.js';
import { delayOn } from '../../core/delay.js';
import { dataFile } from '../../core/files.js';
import { kept } from '../../core/kept.js';
import { NEAR, leader } from '../../core/leader.js';
import { SECTIONS, library } from '../../core/library.js';
import { M } from '../../core/materials.js';
import { button, cite, credits, el, tellUs } from '../../core/notes.js';
import { verb } from '../../core/play.js';
import { printed } from '../../core/printed.js';
import { parse } from '../../core/score.js';
import { Stand } from '../../core/stand.js';
import { SIZE } from '../../instruments/build/gnome.js';
import { perform } from '../../sound/perform.js';
/** What the visitor has chosen stays on this device. */
const device = kept('takenote-play'), PACES = [['calm', 'Slow'], ['usual', 'Full tempo']], HALF = 1 / 120; // HALF: seconds, half a picture. So the picture that is nearest to a note shows it, and not the first one after it
/** The board in the drawing, and the MetroGnome on its shelf. */
const WIDE = 3, HIGH = 1.7, EDGE = .09, FOOT = .16, TOP = FOOT + HIGH + 2 * EDGE, MAN = .6, MAN_X = .98;

export default {
  async build({ eng, kit, data, side, arg, setArg, sound, still, fold, open }) {
    const { T, at, box, group } = kit, V = (x, y, z) => new T.Vector3(x, y, z), [lib, { pieces }] = await Promise.all([library(data), data('band/pieces')]), delay = delayOn(sound), known = device.get(), want = asked(arg, pieces);
    const s = { who: 'clarinet', piece: pieces[0].id, pace: 'calm', letters: true, own: false }; for (const [k, ok] of Object.entries({ who: canPlay, piece: v => pieces.some(p => p.id === v), pace: v => PACES.some(p => p[0] === v), letters: v => v === false, own: v => v === true })) if (ok(known[k])) s[k] = known[k];
    if (want.who) s.who = want.who; if (want.piece) s.piece = want.piece; const good = [want.who, want.piece].filter(Boolean).join('-'); if (arg !== good) setArg(good); const save = () => device.set(s), x = () => lib.get(s.who), piece = () => pieces.find(p => p.id === s.piece), own = () => s.own && hasPart(s.who);

    // ---- the drawing ----
    const wood = M.maple, plank = (w, h, y, more = 0) => at(box(w, h, .12 + more, wood), 0, y, more / 2), desk = group(plank(WIDE + 2 * EDGE, EDGE, FOOT), plank(WIDE + 2 * EDGE, EDGE, TOP - EDGE, .2) /* his shelf */, [-1, 1].map(i => at(box(EDGE, HIGH, .12, wood), i * (WIDE + EDGE) / 2, FOOT + EDGE, 0)), at(box(WIDE, HIGH, .04, M.white), 0, FOOT + EDGE, 0), [-1, 1].map(i => at(box(.12, FOOT, .5, M.walnut), i * 1.1, 0, 0)));
    const staff = Array.from({ length: 5 }, (_, i) => at(box(WIDE - .3, .012, .004, { ...M.ebony, cast: false }), 0, FOOT + EDGE + HIGH / 2 + (i - 2) * .16, .022)); desk.add(...staff); // the page lies over these lines; the pictures of all styles show them
    const boss = leader({ eng, kit, still }, NEAR), root = Object.assign(group(desk, boss.node), { userData: { era: 3 } }), paper = () => { root.updateMatrixWorld(true); return [[-1, 1], [1, 1], [-1, 0]].map(([x, y]) => root.localToWorld(V(x * WIDE / 2, FOOT + EDGE + y * HIGH, .024))); };
    /** He stands on his shelf, or while the music plays at his place on the page. */
    const home_ = () => { boss.node.scale.setScalar(MAN); boss.node.quaternion.identity(); boss.node.position.set(MAN_X, TOP, .1); }; home_();

    // ---- what is ready to be played ----
    const files = new Map(), file = name => { if (!files.has(name)) files.set(name, dataFile(`band/${name}.abc`).then(r => r.text()).then(t => { const score = parse(t, { lib }); return { score, rows: printed(score.tune) }; }).catch(e => { files.delete(name); throw e; })); return files.get(name); };
    /** All that the room knows about the choice of the visitor: { part, page, score, one: for the print, band, usual: the tempo of the file }. */
    const chosen = async () => { const who = x(), part = partOf(who, s.piece, own()), [{ score, rows }, band] = await Promise.all([file(part.file), file(s.piece)]), page = pageOf(score, rows, part, who); return { who, part, page, score, one: print(score, page.row), band: band.score, bars: page.row.bars.length }; };
    let job = 0, now = null, board = null, run = null, loop = 0, lock = null, over = false;

    // ---- the panel ----
    const panel = el('div', { id: 'part-panel', className: 'parts plain practice along' }), says = el('p', { className: 'says', role: 'status' }), line = (text, act, more = '') => button(text, act, `line ${more}`), row = (...b) => el('div', { className: 'ways-on' }, ...b); side.append(panel);
    const choice = (label, groups, value, done) => { const b = el('select', {}, groups.map(([name, list]) => { const all = list.map(([v, t]) => el('option', { value: v }, t)); return name ? el('optgroup', { label: name }, all) : all; }).flat()); b.value = value; b.onchange = () => done(b.value); return el('label', {}, el('span', {}, label), b); };
    /** A new choice draws the panel again. The list or the box that was used keeps the keys of the keyboard and its place. */
    const fields = () => [...panel.querySelectorAll('select, input')], change = more => { const at = fields().indexOf(document.activeElement); Object.assign(s, more); save(); if (more.who || more.piece) setArg(`${s.who}-${s.piece}`); home(false); if (at < 0) panel.scrollTop = 0; (fields()[at] ?? panel.querySelector('.go'))?.focus({ preventScroll: true }); };
    const people = [['In a beginner band', BAND], ...SECTIONS.map(([id, name]) => [name, OTHERS.filter(i => lib.get(i)?.section === id)])].map(([name, ids]) => [name, ids.filter(i => lib.has(i)).map(i => [i, lib.get(i).name])]).filter(([, l]) => l.length);
    const paces = () => el('div', { className: 'paces', role: 'group', 'aria-label': 'Tempo' }, PACES.map(([id, name]) => Object.assign(line(name, () => { s.pace = id; save(); for (const b of pace.querySelectorAll('button')) b.setAttribute('aria-pressed', b.value === id); tell_(); }), { value: id }))); let pace, beats = null; const tell_ = () => { beats.textContent = `${piece().tempo[s.pace]} beats a minute.`; };

    /** The page before the music. said: { text, all }, a sentence, and after a piece also its buttons. */
    async function home(first = true, said = null) {
      const mine = ++job, who = x(), p = piece(), notes = el('p', { className: 'first' }), play = line('Play', () => start(), 'go wide'), hear = line('Hear it', () => start(true)); pace = paces(); beats = el('p', { className: 'late' }); for (const b of pace.children) b.setAttribute('aria-pressed', b.value === s.pace); tell_();
      const head = [said && says, ...(said?.all ?? [row(play, hear)])]; if (said) says.textContent = said.text;
      panel.replaceChildren(el('section', { className: 'player' }, el('div', { className: 'fields' }, choice('You play', people, s.who, who => change({ who })), choice('Piece', [[null, pieces.map((p, i) => [p.id, `${i + 1}. ${p.name}`])]], s.piece, piece => change({ piece }))), ...head, !said?.all && pace /* after a piece the buttons say it */, beats, notes),
        el('section', { className: 'fields' }, hasPart(s.who) && choice('My notes', [[null, [['tune', 'The tune'], ['own', 'My own part']]]], own() ? 'own' : 'tune', v => change({ own: v === 'own' })), who.written && check('Letters under the notes', s.letters, v => change({ letters: v })), noFlashing(), row(line(`How to ${verb(who)}: ${who.name}`, () => open({ scene: 'play', arg: s.who })), line('Learn to read notes', () => open({ scene: 'practice', arg: 'read' })))),
        why(p)); if (first) panel.scrollTop = 0; fold(false); if (first && home.used) panel.querySelector('.go').focus({ preventScroll: true }); home.used = true;
      try { const c = await chosen(); if (mine !== job) return; now = c; notes.replaceChildren(...about(c)); await begin(c, mine); } catch (e) { if (mine === job) fail(e); }
    }
    /** The first bars stand on the board: eight, or four where eight do not fit. After the music the page is smaller again, and a phone can turn: then it chooses once more. */
    async function begin(c, mine) {
      if (mine !== job || over) return; const { W, H } = board, { page } = c, few = [8, 4].map(n => print(c.score, page.row, 0, n)).find((o, i) => { const p = plan([o.row], W, H); return i || p.split[0].length * p.high * p.k <= H; }); if (!await board.show(few) || mine !== job) return; if (board.W !== W) return begin(c, mine);
      if (s.letters) for (const e of few.row.bars.flatMap(b => b.els)) if (page.letters.has(String(e.startChar))) board.mark(String(e.startChar), '', page.letters.get(String(e.startChar))); board.again = () => begin(c, mine).catch(fail);
    }
    const check = (label, on, done) => { const c = el('input', { type: 'checkbox', checked: on }); c.onchange = () => done(c.checked); return el('label', { className: 'check' }, c, el('span', {}, label)); };
    const fail = e => { console.warn(e.message); panel.querySelector('.first')?.replaceChildren('The notes did not load. Look at your connection and try again.'); };
    /** What he needs to know before the first bar. */
    const about = ({ who, part, page: { letters, notes, first }, bars }) => {
      const low = [...new Map(notes.map(e => [letters.get(String(e.sign)), e.note]))].sort((a, b) => a[1] - b[1]).map(([t]) => t), later = first.bar > 1 ? ` You rest first, and you begin in bar ${first.bar}.` : ''; if (!first.letter) return [`You play the rhythm, ${bars} bars.${later}`];
      return [`Your notes: ${low.join(' ')}. ${bars} bars.${later} The first note is ${first.letter}${first.piano ? `. A piano calls it ${first.piano}` : ''}. `, button('Hear this note', () => { sound.wake(); const mine = job; sound.ready(who.id).then(() => mine === job && !run && sound.play(who.id, notes[0].note + part.move, { dur: 2, force: .7 })).catch(e => sound.fail(e)); }, 'inline')];
    };
    const why = p => el('section', { className: 'why' }, el('h3', {}, p.name), el('p', {}, `${[p.from, p.by, p.year].filter(Boolean).join(', ')}.${own() ? '' : ` ${p.need}.`}`), el('p', {}, (own() && p.part?.tip) || p.tip), el('p', {}, p.listen), !own() && p.easier?.[s.who] && el('p', {}, p.easier[s.who]), el('p', {}, `You learn: ${[...p.learn, ...((own() && p.part?.learn) || [])].join('; ')}.`), el('h3', {}, 'About the music'), el('p', {}, `${p.history} `, p.care && `${p.care} `, ...p.sources.flatMap((r, i) => [i ? ', ' : '', cite(r)]), '.'), p.choice && el('p', {}, p.choice), el('p', {}, `${p.free} The arrangement was written for this page.`),
      el('h3', {}, 'How it works'), el('p', {}, 'He counts one bar, and then the band begins. The gray column shows the place that you hear now. The next lines are always there before you need them, so your eyes can go on. The band does not wait, but you can come back in at any note.'), el('p', {}, 'In \u201cPlay\u201d the band leaves your notes to you. In \u201cHear it\u201d your instrument plays them with the band.'), el('p', {}, 'A comma above the notes is a good place to breathe. Headphones or a loudspeaker near you help, because a real instrument is loud.'), el('p', { className: 'when' }, ...tellUs('sound')));

    // ---- while the music plays ----
    /** The seconds from the press on Play are quiet ones: the recordings load and the lines are engraved. */
    async function start(hear = false) {
      const mine = ++job; halt(); sound.wake(); let c; try { c = await chosen(); } catch (e) { return fail(e); } if (mine !== job || over) return;
      const p = piece(), speed = p.tempo[s.pace] / p.tempo.usual, show = program({ band: c.band, score: c.score, notes: c.page.notes, part: c.part, x: c.who, lib, speed, hear }), count = show.beats.filter(b => b.count).length, blows = /^(winds|brass|voice)$/.test(c.who.section);
      const where = el('p', { className: 'where' }), lamps = el('div', { className: 'beats', 'aria-hidden': 'true' }, Array.from({ length: show.beats[0].of }, (_, i) => el('i', {}, String(i + 1)))), man = el('div', { className: 'man' }), paper = el('div', { className: 'notes', 'aria-hidden': 'true' }), stop = line('Stop', () => leave(), 'go halt'), node = el('section', { id: 'along', 'aria-label': `${p.name}, ${c.who.name}` }, where, lamps, man, paper, stop); document.body.insertBefore(node, document.getElementById('keys'));
      const stand = new Stand(paper, still); run = { mine, c, hear, show, count, blows, node, where, lamps, man, stand, last: null, from: performance.now(), play: null }; desk.visible = false; board.node.hidden = true; eng.touch(); stop.focus({ preventScroll: true }); awake();
      stand.show({ one: c.one, letters: s.letters && c.page.letters.size ? c.page.letters : null, at: show.at, linger: show.beats[0].usual }).then(ok => { if (ok === null) stopped(mine, 'The notes did not load. Look at your connection and try again.'); });
      run.play = perform(show.events, sound, { strokes: show.strokes, late: delay.late, lead: boss.lead({ beats: show.beats, events: c.page.notes.map(e => ({ ...e, start: e.start / speed + show.from, dur: e.dur / speed })) /* he shows the visitor when to come in */ }) || Math.min(1, show.beats[0].usual), until: show.until, end: () => done(), cut: () => leave() }); boss.follow(run.play); if (still) turn();
      for (const { id } of new Map(show.events.map(e => [e.id, e])).values()) if (await sound.ready(id).then(s => !s || s.files, () => false)) return; /* one is enough for a band */ stopped(mine, 'The sounds did not load. Look at your connection and try again.');
    }
    /** Each picture: all of it by the clock of the ear. */
    const frame = () => {
      if (!run?.play) return; run.play.look(); /* the last note ends it */ if (!run) return; const { play, show, stand, where, lamps, count, blows, hear, c } = run, t = play.time(true) + HALF; stand.place(t);
      const i = lastOf(show.beats, t), b = show.beats[i], state = play.waiting ? (performance.now() - run.from > 600 ? 'load' : 'wait') : i; if (state === run.last) return; run.last = state; [...lamps.children].forEach((e, k) => e.classList.toggle('on', k === b?.k));
      where.textContent = state === 'load' ? 'The instruments load\u2026' : !b ? (hear ? 'Listen' : 'He counts first') : b.count ? (i < count - 1 ? 'He counts' : c.page.first.bar > 1 ? 'Count the rest' : blows ? 'Breathe' : 'Ready') : `Bar ${b.bar} of ${c.bars}`; where.classList.toggle('soon', !!b?.count && i === count - 1);
    };
    /** Without motion nobody draws, so the page asks by itself. */
    const turn = () => { cancelAnimationFrame(loop); loop = requestAnimationFrame(() => { if (!run) return; frame(); turn(); }); };
    /** The screen stays on: nobody has a hand free to wake it. */
    const awake = async () => { try { const l = await navigator.wakeLock?.request('screen'); if (run && !lock) lock = l; else l?.release(); } catch { /* the screen may sleep then */ } };
    const halt = done => { if (!run) return; const { play, node, stand } = run; run = null; play?.stop(); boss.follow(null, done); cancelAnimationFrame(loop); lock?.release().catch(() => {}); lock = null; stand.end(); node.remove(); desk.visible = true; if (board) board.node.hidden = false; home_(); eng.touch(); };
    const leave = () => { if (!run) return; halt(); home(); }, stopped = (mine, text) => { if (run?.mine !== mine) return; halt(); home(true, { text }); };
    /** The piece is over. Nobody has heard the visitor, so the page asks and does not praise. */
    function done() {
      const { hear } = run, p = piece(), next = pieces[pieces.indexOf(p) + 1], slow = s.pace === 'calm', other = line(slow ? 'Full tempo' : 'Slower', () => { s.pace = slow ? 'usual' : 'calm'; save(); start(hear); }); halt(true); // and he bows
      home(true, hear ? { text: `That was ${p.name}. Now it is your turn, and the band plays with you.`, all: [row(line('Play', () => start(), 'go wide'), line('Hear it again', () => start(true)), other)] }
        : { text: `That was the whole piece. ${slow ? 'Was it easy? Then try the full tempo. If not, once more like this is best.' : 'Was it too fast? Then take it slower. Slow is a good way to learn.'}`, all: [row(line('Once more', () => start(), 'go wide'), other, next ? line(`Next: ${next.name}`, () => change({ piece: next.id })) : line('Hear it', () => start(true)))] });
    }

    /** The space bar begins and ends the music, and Escape ends it. On a button or in a list a key has its own work. The page hears them later: there Escape goes back to the last one. */
    const key = e => { if (e.ctrlKey || e.metaKey || e.altKey || eng.content !== content || e.target.closest?.('dialog') || !(run && e.key === 'Escape') && (e.key !== ' ' || e.repeat || /^(INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY|A)$/.test(e.target.tagName))) return; e.preventDefault(); e.stopPropagation(); if (run) leave(); else start(); }, away = () => { if (document.hidden && run) stopped(run.mine, 'The music stopped, because the page was hidden.'); };
    const az = -.1, pol = 1.44, bounds = [new T.Box3(V(-WIDE / 2 - EDGE, 0, -.1), V(WIDE / 2 + EDGE, TOP, .25)), new T.Box3(V(MAN_X, TOP, -.1), V(MAN_X, TOP + SIZE.high * MAN, .1)) /* he waits there, and the board is wider than his bow */], phone = eng.w <= 620;
    const content = {
      root, rests: true, thing: 1.1, title: 'Play along', caption: 'Play a tune on your own instrument, and a band plays with you.', view: { ...kit.framing(bounds, az, pol, phone ? [.02, .04, .1] : [.12, .1, .13]), az, pol }, radius: 2.7, entire: true, credits: credits(pieces.flatMap(p => p.sources)), hint: () => ' ', leave,
      /** While the music plays, no text and no panel cover the page. */
      room: () => (run ? [0, 0, 0, 0] : null),
      pin() { if (!run) return; const a = run.man.getBoundingClientRect(), b = eng.canvas.getBoundingClientRect(), high = Math.min(a.height, a.width / boss.wide); boss.stand(a.right - b.left - high * boss.wide, a.top - b.top, high); },
      /** From above, the board lies on its back. */
      plan(flat) { const h = TOP / 2; root.rotation.x = flat ? -Math.PI / 2 : 0; root.position.set(0, flat ? h : 0, flat ? h : 0); if (board) { board.corners = paper(); board.last = []; } eng.touch(); },
      tick() { if (!still) frame(); boss.tick(); queueMicrotask(() => { if (!run) board?.place(); }); },
      shown() { board = new Board(eng, paper()); home(); },
      end() { over = true; job++; halt(); board?.end(); removeEventListener('keydown', key, true); document.removeEventListener('visibilitychange', away); },
    };
    addEventListener('keydown', key, true); document.addEventListener('visibilitychange', away); return content;
  },
};
