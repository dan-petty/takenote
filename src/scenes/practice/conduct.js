// The room "Conduct": the visitor stands in front of a real ensemble, and the players follow his hand. The stage is that of scenes/stage.js, see hall.js. The hand is read in core/hand.js, core/following.js says how players follow, sound/led.js plays, and core/review.js judges.
// While he conducts, a sheet of glass lies over the drawing (pad.js) and a desk stands above the printed notes (desk.js).
import { swing } from '../../core/beard.js';
import { apart, stroke } from '../../core/beat.js';
import { learn } from '../../core/acting.js';
import { eraOf, yearText } from '../../core/ages.js';
import { noFlashing } from '../../core/calm.js';
import { delayOn } from '../../core/delay.js';
import { dataFile } from '../../core/files.js';
import { written } from '../../core/following.js';
import { glow } from '../../core/glow.js';
import { kept } from '../../core/kept.js';
import { around, before } from '../../core/leader.js';
import { mime } from '../../core/mime.js';
import { library } from '../../core/library.js';
import { button, cite, credits, el, tellUs } from '../../core/notes.js';
import { entries, passed, review, shown, wish } from '../../core/review.js';
import { SIZE, gnome } from '../../instruments/build/gnome.js';
import { tower } from '../../instruments/build/tower.js';
import { led } from '../../sound/led.js';
import { perform } from '../../sound/perform.js';
import { placesOf } from '../../sound/places.js';
import { SIDE } from '../../sound/sides.js';
import { whose } from '../stage.js';
import { desk } from './desk.js';
import { breath, hall, invite } from './hall.js';
import { HELP, LEVELS, addressOf, slugOf } from './levels.js';
import { delayLine, measure } from './measure.js';
import { pad } from './pad.js';
const REFS = [
  { title: 'Karl W. Gehrkens: Essentials in Conducting, 1919', publisher: 'Project Gutenberg', url: 'https://www.gutenberg.org/ebooks/22392' },
  { title: 'Conducting', publisher: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Conducting' },
  { title: 'Baton (conducting)', publisher: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Baton_(conducting)' },
];
const BATONS = 1820; // from this time on the baton became popular
/** What the visitor has reached stays on this device: { done: { level: steps }, help: { level: id } }. */
const device = kept('takenote-conduct');
const SIGN = 6, NEAR = 58, LONG = 6000, NEWS = [.18, 2.6], WORDS = 1800, READS = 600; // beats before an entry in which its sign shows, how near to it a beat of the hand must be, in pixels, the bars that the gnome can beat alone, a change of the tempo that is worth a word, as a logarithm and as so many times the usual change of this hand, the milliseconds that these words stay, and those after which a visitor surely reads
/** The needle on its way to a new tempo, as a time and not as a count of pictures. run: { q, seen }. */
const soft = (run, to, sec) => { const now = performance.now(), k = 1 - Math.exp((run.seen - now) / 1000 / sec); run.seen = now; return run.q === undefined ? to : run.q + (to - run.q) * k; };
const mod = (a, n) => ((a % n) + n) % n, short = name => name.split(/[,(:]|\. /)[0].trim();

export default {
  async build(app) {
    const { eng, kit, side, sound, still, fold, data, setArg, rebuild, refresh, arg } = app, delay = delayOn(sound), models = new Map() /* the musicians that are ready: each level needs some of them again */, { T } = kit, [lib, file] = await data('ensembles').then(f => Promise.all([library(data, f.items.flatMap(e => e.players.map(p => p.inst))), f])), all = file.items.filter(e => e.piece?.score).sort((a, b) => a.year - b.year), ids = all.map(e => e.id), want = addressOf(arg, ids), memory = { done: {}, help: {}, ...device.get() }; if (!want.known) setArg('');
    const panel = el('div', { id: 'part-panel', className: 'parts plain practice conduct' }); side.append(panel);
    let turn = 0; const show = async (level, piece) => { const mine = ++turn, says = panel.querySelector('.now'), was = says.textContent; setArg(slugOf(level, piece)); panel.inert = true; says.textContent = 'The players take their seats\u2026'; panel.scrollTop = 0; try { const c = await make(level, piece); if (mine === turn) { c.fill(); rebuild(c); } else c.end(); } finally { if (mine === turn) { panel.inert = false; says.textContent = was; if (document.activeElement === document.body) panel.querySelector('.go')?.focus({ preventScroll: true }); } } }; // what he pressed is away, and the keyboard goes on at the button that begins

    async function make(level, piece) {
      const e = all.find(x => x.id === piece), c = await hall(kit, lib, e, models), { groups, seats, chief } = c, V = (x, y, z) => new T.Vector3(x, y, z), free = level.id === 'free'; await breath();
      const man = gnome(kit, { box: false }), high = tower({ eng, kit }, man, eraOf(e.year)), boss = before(high.node, e, -1), he = mime({ eng, still }, man, { turns: true }), hide = () => { boss.visible = false; if (chief) chief.visible = true; eng.touch(); }; boss.visible = false; c.root.add(boss);
      let run = null, again = null, lock = null, score = null, trial = null, hear = null; // run: what sounds now. again: the performance that can be heard once more, and hear: its button beside the review. trial: the test of the delay
      const help = () => HELP.find(h => h.id === memory.help[level.id]) || HELP[free ? 2 : 0], shows = () => !still && help().part > 0, says = el('p', { className: 'now', role: 'status' }), go = button('Begin', () => (run ? stop() : begin()), 'line go'), notes = el('input', { type: 'checkbox', checked: true }); import('../../core/sheet.js').then(({ wanted }) => { notes.checked = wanted.on; notes.onchange = () => { wanted.on = notes.checked; }; });

      // ---- the score ----
      const ready = () => (score ??= (async () => { const [{ parse }, { Sheet, wanted }, abc] = await Promise.all([import('../../core/score.js'), import('../../core/sheet.js'), dataFile(`scores/${e.piece.score}.abc`).then(r => r.text())]);
        const s = parse(abc, { lib }), of = whose(s.voices, groups), parts = groups.filter(g => of.includes(g)).map(g => ({ name: g.name, voices: s.voices.filter((_, i) => of[i] === g).map(v => v.index) })); s.of = of; s.place = placesOf(s.voices, e); s.sheet = new Sheet({ score: s, parts, lib, home: go, toggle: () => stop(), seek() {}, changed: () => { notes.checked = wanted.on; } }); s.wanted = wanted; return s; })().catch(q => { score = null; says.textContent = `The score did not load: ${q.message}`; return null; }));

      // ---- who plays now ----
      const lit = glow(), change = (s, by) => q => lit.turn(s.of[q.voice], by), light = () => lit.see(l => eng.sounds(l.length ? l.map(g => g.m) : null));
      const awake = async () => { try { lock = await navigator.wakeLock?.request('screen'); if (!run) lock?.release(); } catch { /* the screen may sleep then */ } };
      /** Puts all away that belongs to the music. */
      const clear = done => { run?.pad?.end(); run?.desk?.end(); run?.sheet?.run(null, 0); run?.sheet?.close(); run = null; lit.clear(); light(); eng.highlight(null); if (boss.visible && done) he.end(); lock?.release().catch(() => {}); lock = null; go.textContent = 'Begin'; go.classList.remove('going'); says.textContent = ''; says.setAttribute('aria-live', 'polite'); fold(false); refresh(); };
      const leave = () => { trial?.stop(); if (!run) return; run.who?.stop(); run.play?.stop(); clear(); };
      const stop = () => { const r = run; if (!r) return; r.who?.stop(); r.play?.stop(); clear(); (go.isConnected ? go : hear).focus({ preventScroll: true }); if (r.who) judge(r.who, null); };
      const open = (s, r) => { r.sheet = s.sheet; if (s.wanted.on) s.sheet.show(); fold(true); refresh(); awake(); if (still) loop(); };

      // ---- the visitor conducts ----
      async function begin() {
        if (delay.asks) return test(begin); sound.wake(); /* a browser allows sound only in the click itself */ if (!go.isConnected) fill(); const mine = (run = {}); go.textContent = 'Stop'; go.classList.add('going'); says.textContent = 'The players get ready\u2026'; mine.desk = desk({ stop, loud: !!level.loud }); mine.desk.say('The players get ready\u2026'); const s = await ready(); if (run !== mine) return; if (!s) { const why = says.textContent; clear(); says.textContent = why; return; }
        const group = q => s.of[q.voice]?.i, who = (mine.who = led(s, sound, { group, groups: groups.length, entries: level.asks.includes('entries') ? entries(s.events, written(s), group) : [], free: !!level.loud, place: s.place, late: delay.late, on: change(s, 1), off: change(s, -1), made: part => { if (run === mine) mine.desk.say(`The players get ready: ${Math.round(part * 100)} %`); }, end: why => { if (run !== mine) return; clear(!why); /* he takes off his hat to the conductor */ if (why instanceof Error) { console.warn(why.message); says.replaceChildren('The sounds did not load. Try again. ', ...tellUs('sound')); } else judge(who, why); } }));
        who.who.tap = !!level.tap; open(s, mine); try { await who.ready; } catch (q) { if (run !== mine) return; console.warn(q.message); clear(); says.replaceChildren('The sounds did not load. Try again. ', ...tellUs('sound')); return; } if (run !== mine) return;
        mine.pad = pad(eng, { tap: level.tap, still, period: () => who.who.period, beat }); mine.sign = el('button', { type: 'button', className: 'sign', hidden: true }); mine.sign.onpointerdown = q => cue(q.timeStamp); mine.sign.onclick = q => { if (!q.detail) cue(q.timeStamp); }; mine.pad.node.append(mine.sign); mine.pad.node.focus({ preventScroll: true }); mine.idle = performance.now(); mine.desk.quiet(true); mine.sheet.run({ time: who.time, get going() { return run === mine; } }, 0); boss.visible = !still && help().part === 1; if (chief) chief.visible = !boss.visible; mine.body = Object.assign(learn(who.beats.map(b => ({ ...b })), s.events, v => -s.place.of(v).pan / SIDE), { counts: true }); eng.index(); eng.home(); refresh(); /* his tower needs room above the buttons of the page */ mine.desk.say(level.tap ? 'Tap the beat.' : 'Draw the beat.'); says.textContent = 'The players look at you.';
      }
      /** A beat of the hand. While the gnome shows the way before the music, the visitor can join him at each beat of the bar. Returns false when the players did not take it. */
      const beat = (stamp, size, x, y) => {
        const now = run; if (!now?.pad) return true; const { who, idle, sign } = now, { lead } = who.who, { of } = who.beats[0], at = shows() ? Math.round((stamp - idle) / 1000 / who.beats[0].usual) : 0; if (size != null) now.loud = shown(size);
        const took = !!who.beat(stamp, now.loud, shows() ? -3 - mod(-3 - (at - lead), of) : undefined); if (run !== now || sign.hidden || x === undefined) return took; const near = Math.hypot(sign.offsetLeft + sign.offsetWidth / 2 - x, sign.offsetTop + sign.offsetHeight / 2 - y) < NEAR; if (near || at_(x, y)) cue(stamp); return took;
      };
      /** Does the visitor point at one of the players who come in now? */
      const at_ = (x, y) => { const mesh = eng.pick(x, y)?.mesh, due = run.who.due(SIGN); return !!mesh && !!due && due.groups.some(i => { let hit = false; groups[i].m.traverse(m => { hit ||= m === mesh; }); return hit; }); };
      const cue = stamp => { const got = run?.who?.cue(stamp); if (got) run.sign.classList.add('given'); };
      /** What they do with a new tempo, in words that come when one hears it. A smaller change is only the trembling of the hand. */
      const news = (now, { q, part, far, rough }) => { const say = text => { now.word = { text, from: performance.now() + far * 1000 }; }; now.pace ??= q; if (part !== (now.part ?? 1)) say(part < 1 ? 'Two taps are one beat.' : 'One tap is one beat.'); else if (Math.abs(Math.log(q / now.pace)) > Math.max(NEWS[0], NEWS[1] * rough)) say(`They play ${q > now.pace ? 'faster' : 'slower'} with you.`); else return; now.part = part; now.pace = q; };
      /** One beat of the pattern, also before the first note, where the count is below 0. */
      const beatOf = (who, j) => (j >= 0 ? who.beats[Math.min(j, who.beats.length - 1)] : { ...who.beats[0], k: mod(who.beats[0].k + j, who.beats[0].of), hold: false });
      /** The tempo that this page proposes there, in beats a minute. A hold cuts its beat, so it is that of the beat before. */
      const markOf = (who, j) => 60 / beatOf(who, j > 0 && beatOf(who, j).hold ? j - 1 : j).usual;
      /** The only lamp of a bar with one beat goes out half way, or it would show no pulse. */
      const lampOf = ({ k, of }, f) => (of > 1 || f < .5 ? k : -1);
      /** What the composer wants from the movement that is made now: it gives the loudness of the beat at its end. */
      const wishAt = (who, j) => wish(beatOf(who, Math.max(0, j)).loud);
      const follow = () => {
        const { who, desk: d, pad: p, sign, idle } = run, { last: hand, lead, q } = who.who, place = hand ? who.place() : shows() ? (performance.now() - idle) / 1000 / who.beats[0].usual - lead - LONG * who.beats[0].of : -lead, j = Math.floor(place + 1e-6), f = place - j, a = beatOf(who, j), next = who.beats.length > j + 1 ? beatOf(who, j + 1) : null, waits = who.waits(), part = help().part;
        // The needle goes softly from one tempo to the next, as the players do.
        run.q = hand && !hand.new ? still ? q : soft(run, q, .13) : undefined; d.beat(lampOf(a, f), a.of); d.tempo(run.q ?? 1, markOf(who, j) * (run.q ?? 1)); if (level.loud) d.wish(wishAt(who, j + 1), run.loud); if (hand && says.textContent) says.textContent = '';
        if (j !== run.j) { run.j = j; if (run.bar !== `${a.bar} ${a.of}` || a.k === 0) { run.bar = `${a.bar} ${a.of}`; const from = j - a.k; p.beats(Array.from({ length: a.of }, (_, i) => beatOf(who, from + i))); } }
        if (hand && j >= 0) news(run, who.who); const since = performance.now() - (run.word?.from ?? Infinity); d.say(!hand ? (level.tap ? 'Tap the beat.' : 'Draw the beat.') : waits === 'hold' ? 'A hold. Move on when you like.' : waits ? 'They wait for you.' : j < 0 ? `They begin in ${-j}.` : since >= 0 && since < WORDS ? run.word.text : a.bar ? `Bar ${a.bar}` : 'Upbeat');
        // After a wait the music goes to the next beat at once. The baton gets there in a fifth of a second.
        const g = Math.min(1, f), baton = stroke(a, next, g, a.hold), to = [...baton, ...swing(beatOf(who, j - 1), a, g, a.hold, j)]; if (run.at && apart(baton, run.at) > .2) run.slip = { by: run.at.map((v, i) => v - to[i]), at: performance.now() }; run.at = to; const left = run.slip ? Math.exp((run.slip.at - performance.now()) / 60) : 0;
        if (boss.visible) { he.tick({ at: left > .01 ? to.map((v, i) => v + run.slip.by[i] * left) : to, beats: run.body, i: j, f: g }); }
        p.draw(level.tap ? null : { a, b: next, f: Math.min(1, f), held: a.hold, part, over: boss.visible && !boss.position.x ? eng.project(man.node.localToWorld(V(0, SIZE.high - SIZE.box, 0))).y : undefined }); const due = who.due(SIGN); if (due?.k !== run.due) { run.due = due?.k; sign.hidden = !due; sign.classList.remove('given'); eng.highlight(due ? due.groups.map(i => groups[i].m) : null); if (due) name(sign, due.groups); } if (due) { const n = String(Math.max(0, Math.ceil(due.in - .15))); if (sign.firstChild.textContent !== n) sign.firstChild.textContent = n; sign.classList.toggle('soon', due.in < 1.6); }
      };
      /** The sign stands above the heads of the group, so that one sees who is meant, and it never runs out of the picture. */
      const name = (sign, list) => {
        const g = groups[list[0]], q = seats[g.i], s = q[q.length >> 1], at = eng.project(V(s.x, s.y + g.high, s.z)), { x, y, w, h } = run.pad.area(); sign.replaceChildren(el('b', {}, ''), el('span', {}, `${short(g.name)}${list.length > 1 ? ` and ${list.length - 1} more` : ''}`)); sign.setAttribute('aria-label', `A sign for ${list.map(i => short(groups[i].name)).join(', ')}`);
        const wide = sign.offsetWidth, high = sign.offsetHeight; sign.style.left = `${Math.max(x + 6, Math.min(x + w - wide - 6, at.x - wide / 2))}px`; sign.style.top = `${Math.max(y + 6, Math.min(y + h - high - 6, at.y - high))}px`;
      };

      // ---- after the last note ----
      /** why: 'left' when the hand did not come back, null at the end, or when the visitor pressed Stop. */
      const judge = (who, why) => {
        const whole = who.who.p >= who.beats.length, played = who.hand.some(h => h.i >= 0), r = !free && played && review({ beats: who.beats, hand: who.hand, until: whole ? who.beats.length : Math.min(Math.ceil(who.who.p), who.hand.at(-1).i + 1) /* what they played alone after his last beat is no fault */, entries: who.entries.filter(x => x.p < who.who.p).length, given: who.given.size, asks: level.asks }); if (!played) { if (why === 'left') says.textContent = 'No beat came, so the players went home.'; return; } again = { ...who.performance(), who };
        const good = whole && passed(r), step = HELP.indexOf(help()); if (good) { memory.done[level.id] = Math.max(memory.done[level.id] || 0, step + 1); if (HELP[step + 1] && !level.tap) memory.help[level.id] = HELP[step + 1].id; device.set(memory); } const next = LEVELS[LEVELS.indexOf(level) + 1];
        const line = l => el('li', {}, el('b', {}, l.name), l.part !== null && el('i', { className: 'part', 'aria-hidden': 'true' }, el('i', { style: `width:${Math.round(l.part * 100)}%` })), ' ', el('span', {}, l.text)), other = [button('Hear it', () => (run ? stop() : replay()), 'line'), button('Back', () => { stop(); fill(); go.focus({ preventScroll: true }); refresh(); }, 'line')], once = button('Once more', () => begin(), 'line'); [hear] = other; hear.setAttribute('aria-label', 'Hear it: your performance');
        const first = good && next ? button(`Next: ${next.name}`, () => show(next, (next.pieces || ids)[0]), 'line go') : once, title = el('h2', { tabIndex: -1 }, el('span', { className: 'now', role: 'status' }, why === 'left' ? 'No beat came any more, so the players went home.' : free ? 'That was your concert.' : !whole ? 'You stopped before the end.' : good ? 'The players thank you.' : 'A good rehearsal. Once more?')); first.classList.add('go');
        if (good && next) invite(kit, all.find(x => x.id === (next.pieces || ids)[0]), models, () => !run); /* while he reads */ tell(); panel.dataset.view = 'result'; panel.replaceChildren(el('section', { className: 'result' }, el('div', { className: 'review' }, ...[title, whole && !free && el('p', { className: 'late' }, good ? `\u2713 Level ${level.id} is done.` : `Level ${level.id} is not done yet.`), ...(r ? [el('ul', {}, r.lines.map(line)), el('p', {}, el('b', {}, 'Tip: '), r.tip)] : free ? [] : [el('p', {}, 'That was too short for a review.')]), good && !level.tap && HELP[step + 1] && el('p', {}, `Next time the MetroGnome ${HELP[step + 1].name}.`)].filter(Boolean)), el('div', { className: 'ways' }, first, ...(first === once ? [] : [once]), ...other)), steps); panel.scrollTop = 0; title.focus({ preventScroll: true }); refresh();
      };
      /** Plays again what the players have played under this hand, with the normal tape. */
      const replay = async () => {
        const s = await ready(), mine = (run = {}); if (!s) return clear(); sound.wake(); go.textContent = 'Stop'; go.classList.add('going'); says.setAttribute('aria-live', 'off'); mine.desk = desk({ stop, loud: false }); mine.desk.say('Your performance'); open(s, mine);
        const play = (mine.play = perform(again.events, sound, { place: s.place, late: delay.late, on: change(s, 1), off: change(s, -1), end: () => { if (run === mine) { clear(); hear.focus({ preventScroll: true }); } } })), { who } = again; mine.sheet.run({ time: () => again.time(play.time()), get going() { return run === mine; } }, 0); mine.desk.quiet(true);
        mine.follow = () => { play.look(); const p = Math.max(0, again.place(play.time())), a = who.beats[Math.min(who.beats.length - 1, Math.floor(p))]; mine.desk.beat(lampOf(a, p % 1), a.of); mine.desk.say(a.bar ? `Your performance: bar ${a.bar}` : 'Your performance'); const next = again.place(play.time() + .4); if (next > p + .05) { const part = (next - p) * a.usual / .4; mine.q = soft(mine, part, .3); mine.desk.tempo(mine.q, markOf(who, Math.floor(p)) * mine.q); } };
      };

      /** What belongs to one picture. */
      const picture = () => { if (!run) return; if (run.pad) { run.who.look(); if (run?.pad) follow(); } else run.follow?.(); light(); }, loop = () => { if (!run) return; picture(); requestAnimationFrame(loop); }; // without motion the page draws nothing by itself, and the words and the lamps still follow the music

      // ---- the delay of the sound ----
      /** The test comes in place of the panel, and the players stop. done(): what goes on by itself after it. */
      const test = done => { stop(); const over = then => () => { trial?.end(); trial = null; fill(); go.focus({ preventScroll: true }); then?.(); }; trial = measure(sound, delay, { done: over(done), back: over() }); panel.dataset.view = 'delay'; panel.replaceChildren(trial.node); panel.scrollTop = 0; trial.first.focus({ preventScroll: true }); };

      // ---- the panel ----
      const steps = el('div', { className: 'topics steps', role: 'group', 'aria-label': 'Level' }), tell = () => steps.replaceChildren(...LEVELS.map(l => { const n = memory.done[l.id] || 0; return el('button', { type: 'button', 'aria-pressed': l === level, 'aria-label': `${l.pieces ? `${l.id}: ` : ''}${l.name}${n ? `, done${n > 1 ? ` with ${n - 1} ${n > 2 ? 'steps' : 'step'} less help` : ''}` : ''}`, title: l.name, onclick: () => { if (l !== level) { stop(); show(l, (l.pieces || ids)[0]); } } }, l.pieces ? l.id : 'Free', n > 0 && el('i', { className: 'dots' }, '\u2022'.repeat(n))); }));
      const pick = (label, list, value, on) => { const b = el('select', {}, list.map(([v, t]) => el('option', { value: v }, t))); b.value = value; b.onchange = () => on(b.value); return el('label', {}, el('span', {}, label), b); }, heard = x => x.piece.plays || x.piece /* what the players have on the stands, or what the page plays in its place */, work = id => heard(all.find(q => q.id === id)), title = id => { const x = work(id); return `${yearText(x.year, x.about)}: ${x.by.split(' ').at(-1)}`; }, list = level.pieces || [...ids].sort((a, b) => work(a).year - work(b).year);
      const fill = () => { delete panel.dataset.view; tell(); panel.replaceChildren(steps, el('section', { className: 'player' }, el('h2', {}, level.name), el('div', { className: 'start' }, go, says, !delay.asks && delayLine(delay, () => test())), el('p', {}, level.how), matchMedia('(pointer:fine)').matches && el('p', {}, `Keys: space for a beat${level.loud ? ', the arrows up and down for louder and softer' : ''}${level.asks.includes('entries') ? ', Enter for a sign to the group whose name shows' : ''}, Escape to stop.`)),
        el('section', { className: 'fields' }, list.length > 1 && pick('Piece', list.map(id => [id, title(id)]), piece, id => { stop(); show(level, id); }), !level.tap && !still && pick('The MetroGnome', HELP.map(h => [h.id, h.name]), help().id, id => { memory.help[level.id] = id; device.set(memory); }), el('label', { className: 'check' }, notes, el('span', {}, 'Printed notes')), noFlashing()),
        el('section', { className: 'why' }, el('h3', {}, e.name), el('p', {}, `You conduct ${heard(e).by}, ${heard(e).work}: ${e.piece.part}. `, `${e.led} `, cite(file.refs[e.ledRef])), e.year < BATONS && el('p', {}, `A baton in ${e.year}? The players would look at you and smile. Batons became popular only between 1820 and 1840. Before that the first violin or the harpsichord often led `, cite(REFS[2]), ', and some music masters tapped the time with a staff or a roll of paper ', cite(REFS[1]), '. We do not tell anybody.'),
          el('h3', {}, 'What the hand says'), el('p', {}, 'The beat is the moment when the hand turns. The movement before it tells the players when it will come ', cite(REFS[0]), '. That is why they can play with you and not after you. There are many ways to conduct. The ways of the hand here are those of this book from 1919.'), el('p', {}, 'Who has not played for a long time gets a sign: the conductor looks at the group and shows the entry ', cite(REFS[1]), '. In a hold within a phrase the movement out of it is also the upbeat of what follows ', cite(REFS[0]), '.'),
          el('h3', {}, 'How they follow'), el('p', {}, 'No hand is quite even. The players know that, and they do not copy each small change. A new tempo is another thing: they take it from your next beat. Their notes are ready a moment before you hear them, so you hear the answer one or two beats later. Wireless headphones are late. The short test before your first piece finds out by how much, and then the players begin so much earlier.')));
      panel.scrollTop = 0; setTimeout(() => { if (panel.contains(go) && !run) ready(); }, READS); /* the score is there before he presses Begin */ };

      const key = q => {
        if (q.ctrlKey || q.metaKey || q.altKey || !run?.pad || (/^(INPUT|SELECT|TEXTAREA|BUTTON|A|SUMMARY)$/.test(q.target.tagName) && q.target !== run.sign && q.key !== 'Escape')) return; const own = { ' ': 1, Escape: 1, ...(level.loud && { ArrowUp: 1, ArrowDown: 1 }), ...(level.asks.includes('entries') && { Enter: 1 }) }; if (!own[q.key]) return; q.preventDefault(); q.stopPropagation(); if (q.key === 'Escape') return stop(); if (q.key === 'Enter') return q.repeat || cue(q.timeStamp);
        if (q.key === ' ') return q.repeat || beat(q.timeStamp, null); run.loud = Math.min(1, Math.max(0, (run.loud ?? wishAt(run.who, (run.j ?? -1) + 1)) + (q.key === 'ArrowUp' ? .12 : -.12)));
      }, away = () => { if (document.hidden) { trial?.stop(); stop(); } }; addEventListener('keydown', key, true); document.addEventListener('visibilitychange', away);
      const boxes = [...groups.flatMap(g => seats[g.i].map(s => new T.Box3(V(s.x - .4, s.y, s.z - .4), V(s.x + .4, s.y + g.high, s.z + .4)))), new T.Box3(V(-1, 0, -1), V(1, 1.6, 1.4))], pol = Math.acos(1 / Math.sqrt(3)), phone = eng.w <= 620, rim = phone ? .3 : .5, close = kit.framing(boxes, 0, pol, [rim, rim, rim]), wide = close.height * close.aspect;
      const over = rim + Math.max(0, Math.min(wide * .16, wide / (phone ? 1.35 : 2.1) - close.height)); // where the stage has height to spare, a sign finds its place above the heads
      return {
        root: c.root, fill, thing: 1.35, clear: true, rests: true, entire: true /* he must see each group to which he gives a sign */, title: 'Conduct', caption: `${e.short}. ${free ? 'Free conducting' : `Level ${level.id}: ${level.name}`}. Press Begin, and the players look at you.`, view: { ...kit.framing(boxes, 0, pol, [rim, over, rim]), az: 0, pol }, radius: c.radius * 2.4,
        callouts: () => (run || (eng.w <= 620 && panel.dataset.view === 'result') /* the names of the numbers have no room there */ ? [] : c.callouts(eng.w <= 620 ? 8 : 14)), words: () => (boss.visible ? around(eng, T, man) : []) /* his bow */, leave, tick: () => { if (boss.visible) high.dress(); if (still) return he.tick(); picture(); if (boss.visible && !run?.pad) { he.tick(); if (!he.busy) hide(); } },
        credits: credits([...REFS, ...e.refs.map(r => file.refs[r])]), end() { removeEventListener('keydown', key, true); document.removeEventListener('visibilitychange', away); leave(); trial?.end(); },
      };
    }
    const first = await make(want.level, want.piece); first.fill(); return first;
  },
};
