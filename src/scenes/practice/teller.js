// The MetroGnome tells his tale, as a visitor meets it: his words, the floor with its eight planks, the buttons and the keys. tale.js has the score and acts.js his poses. It loads when somebody asks for the tale.
// The tale is a metronome of its own, so what the visitor has set for the other one stays as it is.
import { beatAt } from '../../core/beat.js';
import { button, cite, el } from '../../core/notes.js';
import { metronome } from '../../sound/metronome.js';
import { offered, still as picture, telling } from './acts.js';
import { BPM, SCENES, course, floor, kit, score } from './tale.js';
const NAME = 'And the Hill Knocked Back.', TRUE = ' This tale is made up. The sounds of work in it are real.', LOADS = ' The sounds are on their way.', MUTE = ' The sounds did not load. The planks show who plays, and when.';
/** Milliseconds. LATE: for so long he waits for his sounds, and then he tells without them. SLOW: then the visitor reads why nothing happens. TWICE: a finger that touches again so soon has bounced, and what it hits can be a button that has just come. NEW: for so long the buttons of the end do not react, because who hurries through the tale still touches the place of "Go on". HEARD: a screen reader speaks only what comes into a line that it knows, so his first words come into it once more. */
const LATE = 10000, SLOW = 700, TWICE = 350, NEW = 1000, HEARD = 100;

/**
 * man, he: the figure and mime(). player: the part of the panel whose place his words take. rest: what nobody can use in that time. say(name, text): the line at the top. air(beats): the way of the staff in the air. light(level, sounds): the lamp. awake(on): the screen stays on.
 * keep(), conduct(): what the visitor does with the staff at the end. closed(): the tale is over, or somebody has stopped it.
 * Returns { on, begin(), next(), stop(), tick() }. on: he tells, or holds the staff out.
 */
export function teller({ eng, sound, still, man, he, player, rest, say, air, light, awake, keep, conduct, closed }) {
  let m = null, way = null, play, on = false, over = false, asked = false, scene = 0, seen = -Infinity, spans = [], nods = [], loop = 0, last = 0;
  const words = el('p', { className: 'words', role: 'status' }), planks = Array.from({ length: 8 }, () => el('i')), mark = el('b', { hidden: true }), go = button('Go on', () => next(), 'line go'), buttons = el('div', { className: 'pair' }), box = el('section', { className: 'tale', 'aria-label': 'The tale of the MetroGnome' }, words, el('div', { className: 'planks', 'aria-hidden': 'true' }, planks, mark), buttons);
  /** His words, and without motion his pose. Who listens to a screen reader gets the whole sentence at once, and nothing moves when the last words come. */
  const show = n => { scene = n; spans = SCENES[n].says.map(([text]) => el('span', {}, `${text} `)); words.replaceChildren(...spans); read(-1); if (still) { man.pose(picture(n)); eng.touch(); } };
  const read = x => SCENES[scene].says.forEach(([, from], i) => spans[i].classList.toggle('waits', from > x)), lay = names => planks.forEach((p, i) => { p.textContent = names[i] || ''; p.classList.toggle('lies', !!names[i]); });
  /** The planks and the mark under them for the half beat that one hears, and the words that come with it. The clock of the ear can go back by a hair, and then nothing flickers. */
  const see = () => {
    const b = m.now(); if (!b) return; const at = way.at(b.bar), { bars } = SCENES[at.scene]; if (at.scene === SCENES.length - 1 && at.n >= bars.length) return end();
    const half = (m.time() - b.t >= b.usual / 2) / 2, now = 4 * b.bar + b.k + half, was = seen; if (now <= was) return; seen = now; lay(floor(at.scene, at.n, b.k + half)); if (at.scene === scene) read(4 * at.n + b.k); if (Math.floor(now) === Math.floor(was)) return;
    if (!b.k && !at.n) { const first = bars.map(([, size]) => [size].flat()[0]), n = first.indexOf(Math.max(...first)); air([0, 1, 2, 3].map(k => beatAt({ ...m.setup, score: (_, i) => score(at.scene, n, i) }, 0, k))); } mark.hidden = false; mark.style.left = `${25 * b.k}%`;
  };
  /** Without motion nothing is drawn by itself, and the planks still show who plays. */
  const follow = () => { loop = requestAnimationFrame(() => { if (!m?.going) return; see(); follow(); }); };
  const load = s => { let t; return Promise.race([kit(s), new Promise((_, no) => { t = setTimeout(no, LATE, new Error('the sounds of the tale are late')); })]).catch(e => { console.warn(e.message); mute = MUTE; return null; }).finally(() => clearTimeout(t)); }; let mute = '';
  /** He begins with a scene, and the clock with it. */
  async function begin(n = 0) {
    halt(); if (!on) { on = true; rest().forEach(e => { e.inert = true; }); player.classList.add('tells'); player.append(box); player.parentElement.scrollTop = 0; addEventListener('keydown', key, true); setTimeout(() => words.replaceChildren(...spans), HEARD); }
    over = false; asked = true; mute = ''; way = course(n); nods = []; play = telling({ at: bar => way.at(bar) }, nods); buttons.replaceChildren(go, button('Stop', () => stop())); go.focus({ preventScroll: true }); lay([]); show(n); say(NAME, TRUE);
    const mine = m = metronome(sound, { bpm: BPM, play: 0, rest: 0, kit: load, score: (bar, k) => { const at = way.at(bar); return score(at.scene, at.n, k); } }, { ended: halt }), slow = setTimeout(() => say(NAME, LOADS), SLOW);
    try { await m.start(); } catch (e) { console.warn(e.message); if (m === mine) halt(); mute = MUTE; } finally { clearTimeout(slow); } if (!on || m && m !== mine) return; asked = false; say(NAME, mute || TRUE); if (!m) return; awake(true); if (still) follow();
  }
  /** The clock stops, and he stays at his scene: also when the page went out of sight. "Go on" begins it again. */
  const halt = () => { m?.stop(); m = null; asked = false; seen = -Infinity; mark.hidden = true; cancelAnimationFrame(loop); light(0, false); awake(false); };
  const end = () => { halt(); over = true; const had = box.contains(document.activeElement); read(Infinity); buttons.replaceChildren(button('Keep the beat', () => soon() || (stop(), keep()), 'line go'), button('Conduct', () => soon() || conduct()), button('Again', () => soon() || begin())); last = performance.now() + NEW - TWICE; if (had) buttons.firstChild.focus({ preventScroll: true }); if (still) { man.pose(picture(SCENES.length - 1)); eng.touch(); } };
  /** So soon after the last one a touch does not count. */
  const soon = () => { const now = performance.now(), yes = now - last < TWICE; if (!yes) last = now; return yes; };
  function next() {
    if (soon()) return; if (over) { stop(); return keep(); } if (!m) return begin(scene); if (asked) { if (scene + 1 < SCENES.length) { way = course(scene + 1); show(scene + 1); } return; }
    const b = m.now(), to = way.go(m.open); if (b) nods.push(4 * b.bar + b.k + (m.time() - b.t) / b.usual); if (to === SCENES.length) return end(); m.change({}) /* it has read the next beats already */; if (to !== scene) show(to);
  }
  function stop() { if (!on) return; halt(); on = over = false; removeEventListener('keydown', key, true); box.remove(); player.classList.remove('tells'); rest().forEach(e => { e.inert = false; }); closed(); }
  /** The space bar and the right arrow go on, Escape stops. On a button the space bar has its own work. */
  const key = e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !/^( |ArrowRight|Escape)$/.test(e.key) || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.closest?.('dialog') || (e.key === ' ' && /^(BUTTON|SUMMARY|A)$/.test(e.target.tagName))) return;
    e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') stop(); else if (!e.repeat) next();
  };
  return {
    get on() { return on; }, begin, next, stop,
    tick() { const p = m?.going ? m.pose() : null, hit = p?.beat?.clicks.some(c => !c.at); he.tick(p, { play, rest: over ? offered : undefined }); light(hit ? (p.beat.k ? .7 : 1) * Math.exp(-p.since / .13) : 0, true); if (p && !still) see(); },
  };
}

/** What is true in it, for after the tale. refs: the sources of the room that it names. */
export async function truth(sound, [dwarfs, gehrkens, buecher, bourke, douglass]) {
  const P = (...all) => el('p', {}, ...all), sounds = (await Promise.all(['hammer', 'saw', 'anvil', 'old-saw'].map(id => sound.about(`${id}-in-the-tale`).catch(() => null)))).filter(s => s?.from);
  return el('details', {}, el('summary', {}, el('span', {}, 'What is true in it')), el('div', { className: 'fields' },
    P('In Old Norse an echo was called dwarf-talk, from the belief that dwarfs lived in the rocks (', cite(dwarfs), '). Conductors do beat four as down, left, right and up (', cite(gehrkens), '), but that it comes from a hammer and a saw is only our tale. Around 1900, smiths in German villages put two short strokes on the anvil beside the one on the hot iron, and called it letting the hammer sing (', cite(buecher), '). In the Hebrides, women beat new cloth to songs that helped them to keep rhythm, effort and breath together (', cite(bourke), ').'),
    P('Many songs of work come from people who were forced to work. Frederick Douglass, who had been enslaved, wrote in 1845: \u201cSlaves sing most when they are most unhappy\u201d (', cite(douglass), ').'),
    P(el('b', {}, 'You hear people at work:'), ' a shoemaker in the museum shop of Anton Mu\u017ei\u010d in Celje, the smith Felix Dawlat in Brussels, and a wheelwright in the museum of farming in Szreniawa in Poland. They were recorded for the project Work With Sounds.'),
    sounds.map(s => P(`${s.what}: `, cite(s.from), s.from.also && [' and ', cite({ ...s.from, url: s.from.also, publisher: 'its second file' })], `, ${s.from.license}.`))));
}
