// The room of the note-reading game: from the first note to a line of real music in time, in short rounds. The questions and what comes back when are in core/reader.js, and core/timing.js judges what one plays in time.
// The notes are printed on a board, see core/board.js, and the MetroGnome stands on top of it. He leads when the time counts, and his hat jumps for a right answer. Everything that one sees with a sound waits for the clock of the ear.
import { noFlashing } from '../../core/calm.js';
import { SINK, follow, pose, sinkAt } from '../../core/beat.js';
import { Board, print } from '../../core/board.js';
import { delayOn } from '../../core/delay.js';
import { kept } from '../../core/kept.js';
import { library } from '../../core/library.js';
import { M } from '../../core/materials.js';
import { button, cite, credits, el } from '../../core/notes.js';
import { verb } from '../../core/play.js';
import { printed, readAs, signOf } from '../../core/printed.js';
import * as R from '../../core/reader.js';
import { natural, parse } from '../../core/score.js';
import { countIn, finer, judge } from '../../core/timing.js';
import { SIZE, gnome } from '../../instruments/build/gnome.js';
import { letters } from '../../keys.js';
import { perform } from '../../sound/perform.js';
import { delayLine, measure } from './measure.js';
const REFS = {
  marks: { title: 'Bruno Emond and Gilles Comeau: Cognitive modelling of early music reading skill acquisition for piano', publisher: 'University of Ottawa', url: 'https://piano.uottawa.ca/wp-content/uploads/2020/10/09.-Emond_cognitive-modelling.pdf' },
  groups: { title: 'Andrew Waters, Geoffrey Underwood and John Findlay: Studying expertise in music reading, 1997', publisher: 'PubMed', url: 'https://pubmed.ncbi.nlm.nih.gov/9158323/' },
  gaps: { title: 'Anna Stenberg and Ian Cross: White spaces, music notation and the facilitation of sight-reading, 2019', publisher: 'Scientific Reports', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6439220/' },
  apart: { title: 'Daniele Sch\u00f6n and Mireille Besson: Processing pitch and duration in music reading, 2002', publisher: 'PubMed', url: 'https://pubmed.ncbi.nlm.nih.gov/11900738/' },
  eyes: { title: 'Sophie Furneaux and Michael Land: The effects of skill on the eye-hand span during musical sight-reading, 1999', publisher: 'PubMed', url: 'https://pubmed.ncbi.nlm.nih.gov/10643087/' },
  breaks: { title: 'Nicholas Cepeda and others: Distributed practice in verbal recall tasks, 2006', publisher: 'York University', url: 'https://www.yorku.ca/ncepeda/publications/CPVWR2006.html' },
  recall: { title: 'Jeffrey Karpicke and Henry Roediger: The critical importance of retrieval for learning, 2008', publisher: 'PubMed', url: 'https://pubmed.ncbi.nlm.nih.gov/18276894/' },
  early: { title: 'Theodore Zanto and others: A tablet-based assessment of rhythmic ability, 2019', publisher: 'Frontiers in Psychology', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6838143/' },
  ages: { title: 'Elaine Thompson and others: Beat synchronization across the lifespan, 2015', publisher: 'PLOS ONE', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4481101/' },
  clefs: { title: 'Clef', publisher: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Clef' },
};
/** What the visitor has chosen and learned stays on this device. */
const device = kept('takenote-read');
const CLEFS = { treble: 'Treble clef', bass: 'Bass clef', alto: 'Alto clef', tenor: 'Tenor clef' }, ORDER = [...R.PLAYERS].sort((a, b) => b.length - a.length), mod7 = n => ((n % 7) + 7) % 7;
/** What an address asks for: an instrument, a clef and a step, each of them or none. */
const asked = arg => { const who = ORDER.find(id => arg === id || arg.startsWith(`${id}-`)), rest = (who ? arg.slice(who.length + 1) : arg).split('-'); return { who, clef: rest.find(w => CLEFS[w]), step: rest.map(R.stepOf).find(Boolean) }; };
/** The board in the drawing: the paper, the frame around it, and the rail with its beads. The gnome stands on top. */
const WIDE = 3, HIGH = 1.7, EDGE = .1, RAIL = .27, TOP = RAIL + HIGH + EDGE, BEADS = 10, MAN = .62, MAN_X = .92;
const DEAF = .09; // the delay of the loudspeaker from which on one's own taps are silent: their sound would come too late and confuse
const FORCE = .75, BEHIND = .5, ANSWER = { dur: .7, force: FORCE }; // how hard he plays, and how loud the other players are behind the visitor

export default {
  async build({ eng, kit, data, side, arg, setArg, sound, keys, still, fold, open }) {
    const { T, at, box, group } = kit, V = (x, y, z) => new T.Vector3(x, y, z), lib = await library(data), delay = delayOn(sound) /* first: an older version has kept it beside the rest */, known = device.get(), memory = R.memoryOf(known), ask_ = asked(arg);
    const s = { who: 'grand-piano', clef: 'treble', names: 'letters', by: 'names', pace: 1, told: false }; for (const [k, ok] of Object.entries({ who: v => R.PLAYERS.includes(v), clef: v => !!CLEFS[v], names: v => !!R.NAMES[v], by: v => v === 'keys', pace: v => v >= .5 && v <= 1.5, told: v => v === true })) if (ok(known[k])) s[k] = known[k];
    if (ask_.who && ask_.who !== s.who) Object.assign(s, { who: ask_.who, clef: null }); if (ask_.clef) s.clef = ask_.clef; let player; const save = () => device.set({ ...s, ...memory }), who = () => { player = R.playerOf(lib.get(s.who)); if (!player.clefs.includes(s.clef)) s.clef = player.clefs[0]; /* the usual one comes first */ }; who();

    // ---- the drawing ----
    const wood = M.maple, quiet_ = { cast: false }, man = gnome(kit, { box: false }), hat = man.moves[2], brim = hat.position.y, frame_ = group(box(WIDE + 2 * EDGE, RAIL, .12, wood), at(box(WIDE + 2 * EDGE, EDGE, .12, wood), 0, TOP - EDGE, 0), at(box(EDGE, HIGH, .12, wood), -(WIDE + EDGE) / 2, RAIL, 0), at(box(EDGE, HIGH, .12, wood), (WIDE + EDGE) / 2, RAIL, 0), at(box(WIDE, HIGH, .04, M.white), 0, RAIL, 0));
    const feet = [-1.05, 1.05].map(x => at(box(.34, .07, .62, M.walnut), x, -.07, 0)), staff = Array.from({ length: 5 }, (_, i) => at(box(WIDE - .3, .012, .004, { ...M.ebony, ...quiet_ }), 0, RAIL + HIGH / 2 + (i - 2) * .16, .022)); // the page lies over these lines; the pictures of all styles show them
    const wire = kit.bar([-WIDE / 2, RAIL / 2, .13], [WIDE / 2, RAIL / 2, .13], .012, M.steel), pegs = [-1, 1].map(x => at(kit.cyl(.03, .03, .1, M.brass, 12).rotateX(Math.PI / 2), x * WIDE / 2, RAIL / 2, .04)), beads = Array.from({ length: BEADS }, () => { const b = at(kit.ball(.085, { ...M.varnish, ...quiet_ }, 18), 0, RAIL / 2, .13); b.scale.set(.72, 1, 1); return b; });
    man.node.scale.setScalar(MAN); at(man.node, MAN_X, TOP, 0); man.node.userData.label = { name: 'The MetroGnome', note: 'He leads when you play in time.' }; const root = Object.assign(group(frame_, feet, staff, wire, pegs, beads, man.node), { userData: { era: 3 } });
    let board = null, last = pose([], 0).at; man.put(last); const paper = () => { root.updateMatrixWorld(true); return [[-1, 1], [1, 1], [-1, 0]].map(([x, y]) => root.localToWorld(V(x * WIDE / 2, RAIL + y * HIGH, .024))); }, stir = (...o) => (still ? eng.touch() : eng.stir(...o));
    /** Beads on the wire, one for each question. A right answer moves one to the right. */
    const place = (n, k) => beads.map((_, i) => (i < n - k ? -WIDE / 2 + .1 + i * .13 : WIDE / 2 - .1 - (n - 1 - i) * .13)); let slides = [];
    const count = (n, k, now) => { const to = place(n, k); beads.forEach((b, i) => { if (b.visible !== i < n) { b.visible = i < n; eng.touch(); } if (Math.abs(b.position.x - to[i]) < 1e-4) return; if (now || still) { b.position.x = to[i]; eng.touch(); } else slides.push({ b, from: b.position.x, to: to[i], at: performance.now() }); }); if (slides.length) wake(); }; count(BEADS, 0, true);

    // ---- what moves and what is lit: all of it by the clock of the ear ----
    let job = 0, run = null, view = null, rings = [], due = null, show = null, beats = [], game = null, hop = null, sink = null, loop = 0, over = false, onBeat = null, trial = null, offered = false; const lit = new Set();
    const put = p => { if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 1e-4) return; man.put((last = p)); stir(...man.moves); }, late = () => sound.lag + delay.late > DEAF;
    const frame = () => {
      if (!busy()) return; const now = performance.now(); for (const r of rings) if (!r.on && r.since() >= 0) { r.on = true; if (r.good && !still) hop = now; } rings = rings.filter(r => r.since() < r.dur && now < r.page);
      show?.look(); /* the last note ends it */ if (show) { const heard = show.time(true), p = pose(beats, heard); if (!still) put(p.at); onBeat?.(p, heard); } else if (sink) { const sec = (now - sink.at) / 1000; put(sinkAt(sink.from, sec)); if (sec >= SINK) sink = null; }
      board?.light([...new Set([...rings.filter(r => r.on && r.sign !== undefined).map(r => r.sign), ...lit])]);
      if (hop !== null) { const k = Math.min(1, (now - hop) / 340); hat.position.y = brim + .16 * 4 * k * (1 - k); if (k === 1) hop = null; stir(hat); }
      if (slides.length) { for (const x of slides) { const k = Math.min(1, (now - x.at) / 320); x.b.position.x = x.from + (x.to - x.from) * k * k * (3 - 2 * k); x.done = k === 1; stir(x.b); } slides = slides.filter(x => !x.done); }
      if (due && ((now > due.after && !rings.length) || now > due.page)) { const { act } = due; due = null; act(); }
    }, busy = () => rings.length || show || due || hop !== null || slides.length || sink || lit.size;
    /** Without motion nobody calls tick() while the drawing rests, so the page asks by itself, for as long as something goes on. */
    const wake = () => { if (still && !loop) loop = requestAnimationFrame(function next() { frame(); loop = busy() && !over ? requestAnimationFrame(next) : 0; }); };
    /** Notes that sound now. list: [{ sign, note }], written notes. silent: the visitor plays them himself, and only their light is missing. */
    const ring = (list, { dur = ANSWER.dur, good = false, wait = 0, silent = false } = {}) => { sound.wake(); const mine = job; return sound.ready(player.id).then(() => { if (mine !== job || over) return; const now = performance.now(); for (const { sign, note } of list) { const v = silent ? null : sound.play(player.id, note + player.shift, { at: wait, dur, force: FORCE }); rings.push({ sign, good, dur, since: () => (v ? v.since : (performance.now() - now) / 1000 - sound.lag), page: now + 1500 + 1000 * (wait + dur) }); } wake(); }).catch(e => { if (!over) sound.fail(e); if (good && !still) hop = performance.now(); wake(); }); };
    /** The music is over: he lowers the baton, the light goes, and a screen reader may speak again. */
    const rest = () => { if (show && !still) sink = { from: last, at: performance.now() }; show = null; onBeat = null; lit.clear(); board?.light([]); lamp(-1); says.setAttribute('aria-live', 'polite'); wake(); };
    const halt = () => { trial?.end(); trial = null; const was = show; due = null; rings = []; game = null; rest(); was?.stop(); board?.node.classList.remove('live'); };

    // ---- the panel ----
    const says = el('p', { className: 'says', role: 'status' }), hidden = t => el('span', { className: 'unseen' }, t), tell = (text, more) => says.replaceChildren(text, ...(more ? [hidden(` ${more}`)] : [])), lamps = el('div', { className: 'lamps', 'aria-hidden': 'true' }), numbers = n => lamps.replaceChildren(...Array.from({ length: n }, (_, i) => el('i', {}, String(i + 1)))), lamp = k => [...lamps.children].forEach((e, i) => e.classList.toggle('on', i === k)), panel = el('div', { id: 'part-panel', className: 'parts plain practice reader' }); side.append(panel);
    const line = (text, act, more = '', o) => Object.assign(button(text, act, `line ${more}`), o), row = (...b) => el('div', { className: 'ways-on' }, ...b);
    /** The parts of the panel for a new view, and the button that the keyboard of the computer goes to. */
    let high = 0; const grown = new ResizeObserver(() => { if (eng.w > 620 || panel.offsetHeight <= high) return; high = panel.offsetHeight; eng.touch(); }); grown.observe(panel); /* on a phone the drawing gives more room to a longer text, and it does not jump back for a shorter one */
    const fill = (name, parts, first) => { view = name; high = 0; panel.dataset.view = name; panel.replaceChildren(...parts.flat().filter(Boolean)); panel.scrollTop = 0; fold(false); if (first && fill.used) first.focus({ preventScroll: true }); fill.used = true; }, address = step => setArg([s.who, s.clef, step?.id].filter(Boolean).join('-'));
    const starText = n => '\u2605'.repeat(n) + '\u2606'.repeat(3 - n), stars = step => memory.steps[R.placeIn(step, s.clef)]?.[0] || 0, starred = n => el('span', { className: 'stars' }, el('span', { 'aria-hidden': 'true' }, starText(n)), hidden(` ${n} of 3 stars`)), number = step => R.COURSE.indexOf(step) + 1;

    // ---- what stands on the board ----
    const texts = new Map(), papers = new Map(); let phrases = [];
    /** A question as print, with the signs of its notes: { score, one, signs, own, from, to }. from, to: seconds of the score. */
    const paperOf = async q => {
      if (q.piece) {
        const { piece: p, to } = q; if (!texts.has(p.piece)) { const r = await fetch(`data/scores/${p.piece}.abc`); if (!r.ok) throw new Error(`The score did not load (${r.status}).`); const score = parse(await r.text()); texts.set(p.piece, { score, rows: printed(score.tune) }); } const { score, rows } = texts.get(p.piece), a = score.bars[p.k], z = score.bars[p.k + p.n], own = score.events.filter(e => e.voice === p.v && e.start >= a.at - 1e-3 && e.start < z.at - 1e-3);
        return { score, one: print(score, readAs(rows[score.voices[p.v].row], to), p.k, p.n), own, signs: own.map(e => e.sign), from: a.at, to: z.at };
      }
      const abc = R.abcOf(q); if (!papers.has(abc)) { const score = parse(abc), own = [...score.events].sort((a, b) => a.start - b.start); papers.set(abc, { score, one: print(score), own, signs: [...new Set(own.map(e => e.sign))], from: 0, to: Infinity }); } return papers.get(abc);
    };
    const paint = async (p, among) => { const mine = job, ok = await board.show(p.one, among); if (ok === null && mine === job) tell('The notes did not load. Look at your connection and try again.'); return ok && mine === job; }, card = async (q, among) => { const p = await paperOf(q); if (await paint(p, among)) q.names?.forEach((n, i) => n && board.mark(p.signs[i], '', n)); };

    // ---- the way ----
    const pick = (label, key, list, done) => { const b = el('select', {}, list.map(([v, t]) => el('option', { value: v }, t))); b.value = s[key]; b.onchange = () => { s[key] = typeof s[key] === 'number' ? +b.value : b.value; save(); done?.(); }; return el('label', {}, el('span', {}, label), b); };
    function home(first = true) {
      job++; halt(); run = null; count(BEADS, 0); keyboard(false); const next = R.nextStep(memory, s.clef), changed = () => { who(); save(); address(); home(false); }, go = line(R.COURSE.some(x => stars(x)) ? `Go on: ${next.name}` : `Begin: ${next.name}`, () => intro(next), 'go wide');
      const steps = R.FLOORS.map((f, i) => el('section', { className: 'floor' }, el('h3', {}, f), el('ol', { start: number(R.COURSE.find(x => x.floor === i)) }, R.COURSE.filter(x => x.floor === i).map(x => el('li', {}, el('button', { type: 'button', className: 'step-row', 'aria-current': x === next ? 'step' : 'false', onclick: () => intro(x) }, el('span', {}, `${number(x)}. ${x.name}`), starred(stars(x))))))));
      const forget = line('Forget my progress', () => { if (forget.sure) { memory.notes = {}; memory.steps = {}; save(); return home(); } forget.sure = true; forget.textContent = 'Press again to forget all of it'; });
      fill('home', [el('section', { className: 'player' }, el('div', { className: 'fields' }, pick('You read for', 'who', R.PLAYERS.filter(id => lib.has(id)).map(id => [id, lib.get(id).name]), () => { s.clef = null; changed(); }), player.clefs.length > 1 && pick('Clef', 'clef', player.clefs.map(c => [c, CLEFS[c]]), changed)), go), ...steps,
        el('section', { className: 'fields' }, pick('Answer with', 'by', [['names', 'The names'], ['keys', 'A keyboard']]), pick('Names', 'names', [['letters', 'C D E'], ['syllables', 'Do Re Mi']], () => home(false)), pick('Tempo of the rhythms', 'pace', [[.75, 'Calm'], [1, 'Usual'], [1.25, 'Quick']]), el('p', {}, 'With Do Re Mi, C is always Do. The keyboard is that of the page, or your own one with a MIDI cable.'), delayLine(delay, () => test(home)), matchMedia('(pointer:fine)').matches && el('p', {}, 'Keys: C D E F G A B or 1 to 7 give an answer, # and \u2212 choose a sign, and the space bar taps.'), noFlashing(), Object.keys(memory.notes).length > 0 && row(forget)), row(line(`How to ${verb(lib.get(s.who))}: ${player.name}`, () => open({ scene: 'play', arg: s.who }))), why()], first && go); card(R.cardOf(next, player, s.clef, s.names)).catch(fail);
    }
    const why = () => el('section', { className: 'why' }, el('h3', {}, 'How it works'),
      el('p', {}, 'First you learn a few landmarks by heart. The clef itself shows the first one ', cite(REFS.clefs), '. From the landmarks you find the other notes by steps and skips. Teachers of the piano have used this way since the 1950s ', cite(REFS.marks), '.'),
      el('p', {}, 'Studies suggest that skilled readers take in notes, or groups of notes, very quickly ', cite(REFS.groups), '. That is why small groups come early. In one study a gap between the groups helped musicians to make fewer mistakes ', cite(REFS.gaps), '.'),
      el('p', {}, 'Rhythm has steps of its own: the results of one study suggest that we read pitch and length apart from each other ', cite(REFS.apart), '.'),
      el('p', {}, 'While the hands play, the eyes are already ahead, by about one second in one study ', cite(REFS.eyes), '. The step \u201cLook ahead\u201d is for that.'),
      el('p', {}, 'In the steps with single notes or shapes, a mistake comes back after two others. What you know comes back after ten minutes, a day, three days, a week and more. Breaks between the days of practice help the memory ', cite(REFS.breaks), ', and an answer from memory helps more than to look again ', cite(REFS.recall), '. Both studies used words and not notes, and the exact times are a choice of this page.'),
      el('p', {}, 'Studies often find that people tap a little before the beat ', cite(REFS.early), ', and a phone or headphones can be late. So the game learns from your taps what is usual for you, and it judges the rhythm around that.'),
      el('p', {}, 'Children tap less evenly than adults ', cite(REFS.ages), '. So a tap has much room in the first steps, and a little less in each later part.'),
      el('p', {}, 'There are other good ways to learn to read, and a teacher sees and hears more than a page can. Your progress stays on this device.'));

    /** What a step is about, before it begins. */
    async function intro(step) {
      const mine = ++job; halt(); run = null; keyboard(false); address(step); const start = line('Start', () => begin(step), 'go'), n = stars(step);
      fill('intro', [el('section', { className: 'player' }, el('h2', {}, `${number(step)}. ${step.name}`), row(start, line('All steps', () => home())), el('p', {}, step.say), step.kind === 'tap' && el('p', {}, 'He counts first, and you may tap with him. Then tap where each note begins. A check shows a tap in time, and an arrow one that came a little early or late.'), step.kind === 'time' && el('p', {}, s.by === 'keys' ? 'He counts first. Then play the notes on the keyboard.' : 'He counts first. Then press the names in time.'), timed(step) && !delay.asks && delayLine(delay, () => test(() => intro(step))), n > 0 && el('p', { className: 'best' }, 'Your best: ', starred(n)))], start);
      const example = step.music ? (await music()) && mine === job && R.round(step, { ...ground(), phrases })[0] : null; if (mine !== job) return; if (example) paint(await paperOf(example)).catch(fail); else card(R.cardOf(step, player, s.clef, s.names)).catch(fail);
    }
    const fail = e => { console.warn(e.message); tell('This did not load. Look at your connection and try again.'); }, music = async () => { if (!phrases.length) phrases = (await data('phrases')).phrases; return true; }, ground = () => ({ player, clef: s.clef, memory, now: Date.now() });

    // ---- a round ----
    async function begin(step) {
      if (timed(step) && delay.asks) return test(() => begin(step), () => intro(step)); const mine = ++job; halt(); sound.wake(); sound.ready(player.id).catch(() => {}); if (sound.expect && timed(step)) sound.play(player.id, tone() + player.shift, { dur: .3, force: .002 }); /* an element tells only while it plays how late it is: a note that nobody hears, 70 dB down */
      try { if (step.music) await music(); } catch (e) { return fail(e); } if (mine !== job) return; const queue = R.round(step, { ...ground(), phrases }), signed = ['signs', 'keys'].includes(step.id) || queue.some(q => Array.isArray(q.want) && q.want.some(w => w.acc));
      run = { step, queue, n: queue.length, i: 0, j: 0, right: 0, fine: 0, missed: [], sign: 0, signed, small: !step.music && (await Promise.all(queue.map(paperOf))).map(p => p.one) }; if (mine !== job) return; count(run.n, 0); keyboard(s.by === 'keys' && ['name', 'time'].includes(step.kind)); fill('round', pad(step)); if (run.first) run.first.focus({ preventScroll: true }); ask();
    }
    /** The buttons of a step. What a finger presses counts from the first touch where the time counts, and else when it lets go. */
    function pad(step) {
      const stop = line('Stop', () => home(), 'quit'), where = (run.where = el('span', { className: 'where' })), quick = step.kind === 'time', keys_ = s.by === 'keys' && (step.kind === 'name' || quick), answers = (list, act, wide) => el('div', { className: `answers ${wide || ''}`, role: 'group', 'aria-label': 'Your answer' }, (run.buttons = list.map(([v, text, aloud]) => { const b = el('button', { type: 'button', className: 'line answer' }, text); if (aloud) b.setAttribute('aria-label', aloud); b.value = v; if (quick) hold(b, e => act(e, v)); else b.onclick = () => act(v); return b; })));
      const names = R.NAMES[s.names].map((n, i) => [i, n]), signs = run.signed && !quick && !keys_ && el('div', { className: 'answers signs', role: 'group', 'aria-label': 'Sign' }, (run.signs = [[-1, '\u266d', 'flat'], [0, '\u266e', 'natural, no sign'], [1, '\u266f', 'sharp']].map(([v, t, aloud]) => { const b = el('button', { type: 'button', className: 'line answer', 'aria-label': aloud, 'aria-pressed': v === 0, onclick: () => signOn(v) }, t); b.value = v; return b; })));
      const by = { name: () => !keys_ && answers(names, say), time: () => !keys_ && answers(names, press), chord: () => answers(names.map(([i, n]) => [String(i), n]), choose), move: () => answers(R.MOVES.map(m => [m.id, m.name]), choose, 'words'), size: () => answers(R.SIZES.map(x => [x.id, x.name, x.aloud]), choose), tap: () => { const b = (run.tap = el('button', { type: 'button', className: 'line answer tap' }, 'Tap')); hold(b, press); return b; } }[step.kind]();
      run.first = run.buttons?.[0] || run.tap; run.after = el('div', { className: 'after' }); return [el('section', { className: 'player' }, el('div', { className: 'head' }, where, timed(step) && lamps, stop), says, el('div', { className: `turns ${quick && !keys_ ? 'large' : ''}` }, el('div', {}, signs, by), run.after))];
    }
    /** A button that is played: act(event) when it goes down, and up() when the finger leaves it. Without a pointer, as a screen reader sends it, a click is a short press. */
    const hold = (b, act) => { b.onpointerdown = e => { if (e.button) return; e.preventDefault(); act(e); b.setPointerCapture(e.pointerId); /* a finger that slides away still ends the note */ }; b.onpointerup = b.onpointercancel = () => lift(); b.onclick = e => { if (!e.detail) { act(e); setTimeout(lift, 250); } }; };
    const signOn = v => { run.sign = v; for (const b of run.signs) b.setAttribute('aria-pressed', +b.value === v); };

    const QUESTION = { move: 'How does it go on?', size: 'How large is this interval?', chord: 'Which note gives this chord its name?' }, KEY = n => (n ? ` The key has ${Math.abs(n)} ${n > 0 ? 'sharp' : 'flat'}${Math.abs(n) > 1 ? 's' : ''}.` : '');
    /** The next question, or the end. */
    async function ask() {
      const q = run.queue[run.i], mine = job; if (!q) return result(); run.q = q; run.j = 0; run.tried = false; run.best = null; between(false); mark(null); const kind = run.step.kind, place = `${q.back ? 'Once more' : `${run.queue.slice(0, run.i).filter(x => !x.back).length + 1} of ${run.n}`}`; run.where.textContent = place; if (run.signs) signOn(0); if (q.piece) tell('The notes are on their way\u2026'); let p;
      try { p = await paperOf(q); if (mine !== job || !(await paint(p, run.small || undefined))) return; } catch (e) { if (mine === job) fail(e); return; } run.p = p; run.shown = performance.now(); if (timed(run.step)) return ready(); if (kind === 'name') return cue(); tell(QUESTION[kind], `${CLEFS[s.clef]}. ${q.notes.map(w => R.placeOf(R.posOf(w.step, s.clef))).join(', then ')}.`);
    }
    /** Asks for the note that is next. was: the name of the one before, for a visitor who hears the page. */
    function cue(was = '') {
      const { q, j, p } = run, many = q.want.length > 1, { bars } = p.one.row, key = bars[0].key?.accidentals || [], sign = bars.flatMap(b => b.els).find(e => e.pitches && signOf(e.startChar) === String(p.signs[j]))?.pitches[0].accidental; if (many) board.point(p.signs[j]); if (run.step.hide && j) board.hide(p.signs[j], true); if (run.signs) signOn(0);
      if (s.by !== 'keys') sound.expect?.(player.id, q.want.slice(j, j + 2).map(w => R.noteOf(w) + player.shift), ANSWER); // while the visitor looks
      tell(s.by === 'keys' ? (many ? 'Play the notes from left to right.' : 'Play this note.') : many ? 'Name the notes from left to right.' : 'Which note is this?', `${was}${j ? '' : `${CLEFS[s.clef]}.${KEY(key.length * (key[0]?.acc === 'flat' ? -1 : 1))}`} Note ${j + 1}: ${R.placeOf(R.posOf(q.want[j].step, s.clef))}${R.signWord(sign)}.`);
    }
    const say = i => { const w = run.q.want[run.j]; if (w && !due) answer(R.isName(w, i, run.signed ? run.sign : undefined), w, i); }, choose = v => { if (!due && run.q) answer(v === run.q.want, null, v); }, mark = (v, not) => run.buttons?.forEach(b => { b.classList.toggle('right', v !== null && b.value === String(v)); b.classList.toggle('wrong', not !== undefined && b.value === String(not)); }); // the right button after a mistake, and the one that was pressed
    /** w: the note, for a name. pressed: the button, or nothing when it came from a keyboard, for then the note sounds already. */
    function answer(right, w, pressed) {
      const { q, p, step, j } = run, played = pressed === undefined, whole = step.kind !== 'name' /* one answer for all notes that one sees */, id = whole || q.want.length === 1 ? q.id : R.noteId(s.clef, w), sign = whole ? p.signs.at(-1) : p.signs[j], notes = whole ? q.notes.map((n, i) => ({ sign: p.signs[i] ?? p.signs[0], note: R.noteOf(n) })) : [{ sign, note: R.noteOf(w) }], name = whole ? { move: '', size: q.want, chord: R.NAMES[s.names][+q.want] }[step.kind] : R.wordOf(w, s.names), first = !run.tried, quick = (performance.now() - run.shown) / 1000 < R.QUICK;
      if (run.step.hide) board.hide(sign, false); const sing = o => (whole && step.kind !== 'chord' && notes.length > 1 && /\s/.test(q.body.trim()) ? (ring([notes[0]], { ...o, dur: .45 }), ring([notes[1]], { ...o, wait: (o.wait || 0) + .45 })) : ring(notes, o));
      if (!right) { if (first) { R.learn(memory, id, { right: false }, Date.now()); run.tried = true; if (whole || q.want.length === 1) R.again(run.queue, run.i); if (w && !run.missed.some(m => m.step === w.step && m.acc === w.acc)) run.missed.push(w); save(); } board.mark(sign, '', name); tell(whole ? help(q, step.kind) : R.helpOf(w, s.clef, player, s.names), s.by === 'keys' ? '' : 'Press it to go on.'); mark(whole ? q.want : mod7(w.step), whole || pressed !== mod7(w.step) ? pressed : undefined); if (w && run.signs) signOn(w.acc); return sing({ wait: played ? .5 : 0 }); }
      mark(null); board.mark(sign, first ? 'yes' : '', name); if (first) { R.learn(memory, id, { right: true, quick }, Date.now()); if (!q.back) run.right += whole ? 1 : 1 / q.want.length; count(run.n, Math.floor(run.right + 1e-6)); save(); } sing({ good: true, silent: played }); run.tried = false; run.shown = performance.now(); run.j++;
      const said = `${whole ? name : R.wordOf(w, s.names, true)} is right. `; if (!whole && run.j < q.want.length) return cue(said); board.point(null); tell(first ? 'Yes.' : 'That is it.', name && said); if (q.piece) return melody(); const mine = job; due = { act: () => { if (mine === job) { run.i++; ask(); } }, after: performance.now() + (first ? 450 : 900), page: performance.now() + 2600 }; wake();
    }
    /** What the teacher says after a wrong answer to a question about a shape. */
    const help = (q, kind) => { if (kind === 'move') return `This is a ${R.MOVES.find(m => m.id === q.want).name.toLowerCase()}. ${/skip/.test(q.want) ? 'From line to line, or from space to space.' : /step/.test(q.want) ? 'From a line to the next space, or from a space to the next line.' : 'Both are in the same place.'}`; const [a, b] = q.notes, names = [a, b].map(w => R.wordOf(w, s.names)), all = Array.from({ length: Math.abs(b.step - a.step) + 1 }, (_, i) => R.wordOf({ step: Math.min(a.step, b.step) + i }, s.names)); if (kind === 'size') return `Count both ends: ${all.join(' ')}. From ${names[0]} to ${names[1]} is a ${q.want}${`, a ${R.SIZES.find(x => x.id === q.want).aloud}`.replace('a octave', 'an octave')}.`; const n = R.NAMES[s.names][+q.want]; return +q.id.split('/')[1] ? `Here one gap is wider. Its upper note, ${n}, gives the name.` : `All three stand on lines or all in spaces. The lowest one, ${n}, gives the name.`; };
    /** All notes of a passage have their names: now one hears it. */
    function melody() { R.learn(memory, run.q.id, { right: true }, Date.now()); save(); after(`That was ${titled(run.q)}. Listen.`); hear(); }
    const { pieces: all } = await data('scores/index'), pieces = new Map(all.map(p => [p.id, p])), titled = q => { const { name, composer } = pieces.get(q.piece.piece); return `\u201c${name}\u201d${composer === 'Written for this page' ? ', written for this page' : ` by ${composer}`}`; };
    /** Before and after a line other buttons take the place of the answers: b, or false when it goes on. */
    const between = (...b) => { panel.classList.toggle('between', !!b[0]); run.after.replaceChildren(...(b[0] ? [row(...b)] : [])); };
    /** The buttons after a line. */
    function after(text, more = []) { tell(text); const go = line(run.i + 1 < run.queue.length ? 'Next' : 'Finish', () => { halt(); if (run.best !== null) { run.right += run.best; run.fine += run.best >= R.FINE; } run.i++; ask(); }, 'go'); between(go, ...more, line('Hear it', () => { halt(); hear(); }), run.q.piece && line('See the piece', () => open({ scene: 'score', arg: run.q.piece.piece }))); go.focus({ preventScroll: true }); }

    // ---- in time ----
    /** A rhythm teaches the beats of its meter, so they stay as they are. A slow piece can fall into smaller ones. */
    const beatsOf = (p, pace) => finer((p.beats ??= follow(p.score)), pace, run.step.kind === 'tap' ? 1 : undefined);
    /** The lamp of the beat. The only lamp of a bar with one beat goes out half way, or it would show no pulse. */
    const pulse = ({ beat: b }, t) => lamp(b && (b.of > 1 || 2 * t < b.t + b.end) ? b.k : -1);
    /** Plays the line on the board. count: he counts a bar first. own: one hears the notes themselves. others: and the other players. pace: 1 is the tempo of the score. Returns the place of a second of the score in it. */
    function play({ count = false, own = false, clicks = true, others = false, pace = 1, ended }) {
      const { p, q } = run, all = beatsOf(p, pace), to = Math.min(p.to, all.at(-1).end), c = countIn(all, p.from, to, pace), cut = count ? 0 : c.lead, place = t => c.at(t) - cut, list = [], strokes = []; beats = c.beats.filter(b => count || !b.count).map(b => ({ ...b, t: b.t - cut, end: b.end - cut }));
      if (clicks) for (const b of beats) for (let i = 0, n = b.parts || 1; i < n; i++) strokes.push({ role: i ? 'between' : b.k ? 'beat' : 'first', start: b.t + (b.end - b.t) * i / n }); const start = q.piece ? player.shift - q.to.shift : 0; // the player has moved the passage by octaves
      if (own) p.own.forEach((e, i) => list.push({ id: player.id, note: q.piece ? e.note + start : tone() + player.shift, start: place(e.start), dur: e.dur / pace, force: FORCE, sign: e.sign })); if (others) for (const e of p.score.events) if (e.voice !== q.piece.v && e.start >= p.from - 1e-3 && e.start < p.to - 1e-3) list.push({ id: e.id, note: e.note, start: place(e.start), dur: Math.min(e.dur, p.to - e.start) / pace, force: e.force * .7 });
      sound.wake(); numbers(beats[0].of); onBeat = pulse;
      show = perform(list, sound, { strokes, loud: others ? BEHIND : 1, late: delay.late, lead: Math.min(1, beats[0].usual), until: place(to) + (count ? .4 : .1) /* a late tap for the last note still counts */, on: e => e.sign !== undefined && lit.add(e.sign), off: e => lit.delete(e.sign), end: () => { rest(); ended?.(); } }); says.setAttribute('aria-live', 'off'); wake(); return place;
    }
    /** The written note that a tap plays, and the notes of a rhythm: a landmark of the instrument. */
    const tone = () => natural(R.marksOf(player, s.clef)[0]), usual = () => { const { step, q } = run; return step.kind === 'tap' ? s.pace : Math.min(step.id === 'time' ? .8 : 1, q.piece.gap / step.gap); };
    const hear = () => { play({ own: true, clicks: run.step.kind === 'tap', pace: run.step.kind === 'name' ? Math.min(1, run.q.piece.gap / .2) : usual() }); };
    /** A line to play in time waits until the visitor is ready. */
    function ready() {
      const { q, step } = run, go = line('Ready', lead, 'go'); if (s.by !== 'keys' || step.kind === 'tap') sound.expect?.(player.id, q.want ? [...new Set(q.want.map(w => R.noteOf(w) + player.shift))] : [tone() + player.shift]); numbers(beatsOf(run.p, usual()).find(b => b.t > run.p.from - .01).of);
      tell(step.kind === 'tap' ? `Look at the line first. ${q.meter === '6/8' ? 'Here we count 6/8 in two large beats.' : `${q.meter} means ${q.meter[0]} beats in a bar.`}` : `This is from ${titled(q)}. Look at it first.`, step.kind === 'tap' && `The line: ${R.lengthsOf(run.p.one.row.bars)}.`); between(go, line('Hear it', () => { halt(); hear(); })); go.focus({ preventScroll: true });
    }
    function lead() {
      halt(); between(false); board.clear(); if (run.step.kind === 'tap') board.node.classList.add('live'); const { step, p, q } = run, at_ = play({ count: true, others: !!step.others, pace: usual(), ended: () => judged(r) }), r = judge(p.own.map((e, i) => ({ t: at_(e.start), ...(q.want && { note: s.by === 'keys' ? ((R.noteOf(q.want[i]) % 12) + 12) % 12 : mod7(q.want[i].step) }) })), { beat: beats[0].usual, room: R.roomOf(step), from: delay.own }); let plays = late() && !run.told; /* the longer text stays, and once in a round is enough */ game = r; tell(plays ? 'He counts first. Your own taps are silent here, because this device plays them a little late.' : 'He counts first.'); run.told = true; run.first?.focus({ preventScroll: true });
      onBeat = (now, t) => { pulse(now, t); if (!plays && now.beat && !now.beat.count) { plays = true; tell('Now you.'); } signs(r, t + moved()); };
    }
    /** heard() of perform() knows already how late the sound is. The judge begins at the measured value, and what he has learned since then is his `from`. */
    const moved = () => delay.late - delay.by;
    /** The signs under the notes, as the judge sees them now. */
    const signs = (r, t) => { const { p, q } = run; for (const { i, how } of r.news(t)) board.mark(p.signs[i], { good: 'yes', wrong: 'no' }[how] || how || '', q.want && ['good', 'early', 'late'].includes(how) ? R.wordOf(q.want[i], s.names) : ''); };
    let down = null; const lift = () => { down?.stop(); down = null; };
    /** A tap or a note in time. v: the letter, or nothing for a rhythm. midi: from a keyboard. The moment of the finger counts, as the ear heard the clicks then. */
    function press(e, v, midi) {
      if (!game || !show) return; const { q } = run, t = show.heard(e?.timeStamp ?? performance.now()) + moved(), r = game.tap(t, midi === undefined ? v : ((midi % 12) + 12) % 12);
      signs(game, t); if (midi !== undefined || late()) return; lift(); down = sound.play(player.id, (v === undefined ? tone() : R.soundOf(q.want[r.i] || q.want[0], v)) + player.shift, { force: FORCE });
    }
    function judged(r) {
      lift(); game = null; board.node.classList.remove('live'); signs(r, Infinity); const x = r.result(), fine = x.share >= R.FINE, { step } = run, other = x.far !== null && delay.known && !offered, first = !other && fine && !s.told && Math.abs(x.own) > .06; run.best = Math.max(run.best ?? 0, x.share); count(run.n, run.fine + (run.best >= R.FINE)); delay.learn(x.own); if (first) s.told = true; if (other) offered = true; if (run.q.piece) R.learn(memory, run.q.id, { right: fine }, Date.now()); save(); if (fine && !still) hop = performance.now();
      after(R.praise(x) + (other ? ` The sound seems to come ${x.far > 0 ? 'later' : 'earlier'} than in the test. Do you use other headphones? Then measure once more.` : first ? x.own < 0 ? ' You tap a little before the click. Most people do. We allow for it.' : ' Your taps come a little after the click. Often that is the device. We allow for it.' : ''), [line('Once more', lead), other && line('Measure again', () => test(() => begin(step), () => intro(step)))]);
      const box = run.after; box.inert = true; setTimeout(() => { box.inert = false; box.querySelector('.go')?.focus({ preventScroll: true }); }, 900); // these buttons stand where the finger still taps: the next beat must not press one
    }

    /** The end of a round. */
    function result() {
      const { step, right, n, missed, fine } = run, share = right / n, got = R.finish(memory, step, s.clef, share), next = R.nextStep(memory, s.clef, step), slow = step.kind === 'tap' && !got && s.pace > .75; job++; halt(); save(); keyboard(false); const go = got && next !== step ? line(`Next: ${next.name}`, () => intro(next), 'go wide') : line('Once more', () => begin(step), 'go wide');
      fill('result', [el('section', { className: 'player' }, el('h2', {}, starred(got), ` ${step.name}`), says, el('div', { className: 'stack' }, go, row(got && next !== step ? line('Once more', () => begin(step)) : null, line('All steps', () => home()))))], go);
      tell(`${timed(step) ? fine ? `You got ${fine} of ${n} lines right.` : '' : step.music || step.id === 'groups' ? `${Math.round(100 * share)} percent right at the first try.` : `${Math.round(right)} of ${n} right at the first try.`} ${['Go through it once more. It gets easier each time.', 'A good start. The next step is open.', 'Well done.', 'All of it. You know this step.'][got]}${slow ? ' A calm tempo helps: choose it under \u201cAll steps\u201d.' : ''}${missed.length ? ' Look at these again.' : ''}`); run = null; if (!still) hop = got ? performance.now() : null; wake();
      if (missed.length) { const list = missed.slice(0, 7).sort((a, b) => a.step - b.step); card({ clef: s.clef, body: list.map(w => R.abcNote(w.step, { '-1': '_', 0: '', 1: '^' }[w.acc])).join(' '), names: list.map(w => R.wordOf(w, s.names)) }).catch(fail); }
    }

    // ---- the delay of the sound ----
    /** Does the moment of the finger count in this step? */
    const timed = step => step.kind === 'tap' || step.kind === 'time';
    /** The test comes in place of the exercise. done: what goes on by itself after it. */
    function test(done, back = done) {
      job++; halt(); run = null; offered = false; keyboard(false); trial = measure(sound, delay, { done, back, beaten: (play, list) => { if (!play) return rest(); beats = list; show = play; wake(); } }); fill('delay', [trial.node], trial.first); card({ clef: 'treble', meter: '4/4', one: true, body: 'BBBB |]' }).catch(fail);
    }

    // ---- the keyboards ----
    /** The keyboard of the page and a MIDI keyboard, with the written notes that the steps can ask for: two octaves around the first landmark. */
    const keyboard = on => { const [mark] = R.marksOf(player, s.clef); content.keys = on ? { id: player.id, range: [Math.max(player.low, natural(mark - 14)), Math.min(player.high, natural(mark + 14)), natural(mark)], shift: player.shift } : null; keys.set(content.keys?.range); keys.ready = player.id; keys.moved(); }, voices = new Map();
    const note = (n, on, force = .8) => {
      if (!on) { voices.get(n)?.stop(); return void voices.delete(n); } voices.get(n)?.stop(); voices.set(n, sound.play(player.id, n + player.shift, { force })); if (!run?.q || due) return; if (game && run.step.kind === 'time') return press(globalThis.event, undefined, n);
      const w = run.step.kind === 'name' && run.q.want[run.j]; if (!w || panel.classList.contains('between')) return; const want = R.noteOf(w); if (n !== want && (n - want) % 12 === 0) return tell(`The name is right. Now play it ${n < want ? 'higher' : 'lower'}.`); answer(n === want, w);
    };
    /** Letters and numbers give answers, and the space bar taps. A field and another button keep their own keys. */
    const key = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.shiftKey && /^[a-z]$/i.test(e.key)) /* with Shift a letter is a command of the page */ || !live() || /^(INPUT|TEXTAREA|SELECT|A|SUMMARY)$/.test(e.target.tagName) || e.target.closest('dialog')) return; const tapping = view === 'round' && run?.step.kind === 'tap' && game, own = tapping && (e.target.tagName !== 'BUTTON' || e.target.classList.contains('tap')), k = e.key.toLowerCase(), take = () => { e.preventDefault(); e.stopImmediatePropagation(); };
      if (own && (k === ' ' || k === 'enter' || (letters.on && /^[a-z]$/.test(k)))) { take(); if (e.repeat) return; key.down = e.code; return press(e); }
      if (view !== 'round' || !letters.on || e.repeat || panel.classList.contains('between') || run.step.kind === 'tap' || (s.by === 'keys' && ['name', 'time'].includes(run.step.kind))) return; const kind = run.step.kind, i = s.names === 'letters' && k.length === 1 ? 'cdefgab'.indexOf(k) : -1, n = /^[1-8]$/.test(k) ? +k : 0;
      if (run.signs && ['#', '+', '-'].includes(k)) { take(); return signOn(k === '-' ? -1 : 1); } const v = kind === 'size' ? (n > 1 ? String(n) : null) : kind === 'move' ? R.MOVES[n - 1]?.id : i >= 0 ? i : n && n < 8 ? n - 1 : null; if (v === null || v === undefined) return; take(); if (kind === 'time') { key.down = e.code; press(e, v); } else if (kind === 'name') say(v); else choose(String(v));
    }, up = e => { if (key.down && e.code === key.down) { key.down = null; e.preventDefault(); lift(); } }, live = () => eng.content === content, away = () => { if (document.hidden) leave(); }, leave = () => { if (trial) return trial.stop(); if (!show) return; const played = game; halt(); if (played) ready(); };

    const az = -.12, pol = 1.44, bounds = [new T.Box3(V(-WIDE / 2 - EDGE, -.07, -.1), V(WIDE / 2 + EDGE, TOP, .15)), new T.Box3(V(MAN_X + SIZE.left * MAN * .8, TOP, -.1), V(MAN_X + SIZE.right * MAN, TOP + (SIZE.high - SIZE.box) * MAN, .1))], phone = eng.w <= 620, whole = kit.framing(bounds, az, pol, phone ? [.02, .13 /* his hat jumps */, .14] : [.12, .13, .14]);
    if (!phone && eng.h < 320) whole.target[0] -= .2; // a phone on its side: the board stands clear of the button with the sources
    const content = {
      root, rests: true, thing: 1.1, title: 'Read music', caption: 'Name the note on the board, or tap the rhythm.', view: { ...whole, az, pol }, radius: 2.6, entire: true, credits: credits(Object.values(REFS)), hint: () => ' ', note, leave,
      /** From above, the board lies on its back. */
      plan(flat) { const h = TOP / 2; root.rotation.x = flat ? -Math.PI / 2 : 0; root.position.set(0, flat ? h : 0, flat ? h : 0); if (board) { board.corners = paper(); board.last = []; } eng.touch(); },
      tick() { if (!still) frame(); queueMicrotask(() => board?.place()); /* after the picture is drawn, because the view can still move until then */ },
      shown() { board = new Board(eng, paper()); board.node.onpointerdown = e => { if (game && run?.step.kind === 'tap') { e.stopPropagation(); press(e); } }; board.node.onpointerup = lift; if (ask_.step) intro(ask_.step); else home(); },
      end() { over = true; job++; halt(); lift(); for (const v of voices.values()) v.stop(); cancelAnimationFrame(loop); grown.disconnect(); board?.end(); removeEventListener('keydown', key, true); removeEventListener('keyup', up, true); document.removeEventListener('visibilitychange', away); },
    };
    addEventListener('keydown', key, true); addEventListener('keyup', up, true); document.addEventListener('visibilitychange', away); return content;
  },
};
