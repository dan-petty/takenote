// The room of the MetroGnome: a metronome that one can see. A gnome beats the time like a conductor, and each click comes at the lowest place of his baton.
// The sound card is the clock: sound/metronome.js gives it the clicks ahead of time and says which moment one hears now, and tick() puts his arm where it belongs at that moment. Only his arm, his hat and his lamp are drawn again.
import { STILL, fields } from '../../core/acting.js';
import { armAt } from '../../core/arm.js';
import { BETWEEN, FASTEST, METERS, REST, SLOWEST, beatAt, betweenOf, meterOf, namesOf, tapper, wayOf } from '../../core/beat.js';
import { noFlashing } from '../../core/calm.js';
import { kept } from '../../core/kept.js';
import { mime } from '../../core/mime.js';
import { button, cite, credits, el, tellUs } from '../../core/notes.js';
import { M } from '../../core/materials.js';
import { SIZE, WAY, gnome } from '../../instruments/build/gnome.js';
import { afar } from '../../instruments/build/tower.js';
import { CLICKS } from '../../sound/click.js';
import { metronome } from '../../sound/metronome.js';
import { START, setupOf, slug, within } from './setup.js';
const REFS = [
  { title: 'Karl W. Gehrkens: Essentials in Conducting, 1919', publisher: 'Project Gutenberg', url: 'https://www.gutenberg.org/ebooks/22392' },
  { title: 'Conducting', publisher: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Conducting' },
  { title: 'Tempo', publisher: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Tempo' },
];
const TALE = [ // what is true in his tale
  { title: 'Cleasby and Vigfusson: An Icelandic-English Dictionary, 1874, entry dvergr', publisher: 'Cleasby and Vigfusson, 1874', url: 'https://archive.org/details/icelandicenglish00cleauoft' }, REFS[0],
  { title: 'Karl B\u00fccher: Arbeit und Rhythmus, 2nd edition, 1899, page 311', publisher: 'Karl B\u00fccher, 1899', url: 'https://archive.org/details/arbeitundrhythm00bcgoog' },
  { title: 'Angela Bourke: Working and Weeping, 1988, pages 4 and 5', publisher: 'Angela Bourke, 1988', url: 'https://researchrepository.ucd.ie/server/api/core/bitstreams/f5b0128a-3198-4d44-83bd-4a960d8ef760/content' },
  { title: 'Narrative of the Life of Frederick Douglass, 1845', publisher: 'Project Gutenberg', url: 'https://www.gutenberg.org/ebooks/23' },
], CAPTION = 'He beats the time, and you see each beat before you hear it. Press him, or press Start.';
/** What the visitor has chosen stays on this device. */
const memory = kept('takenote-metrognome');
const FLOOR = .62; // half of the width of the plate under him

export default {
  async build({ eng, kit, side, arg, setArg, open, refresh, sound, still }) {
    const { T, Links } = kit, s = setupOf(memory.get(), arg), man = gnome(kit), home = afar({ eng, kit }), he = mime({ eng, still }, man), root = Object.assign(new T.Group(), { userData: { era: 3 } }), way = new Links([], 'guide', { width: 1.6, alpha: .8 }), V = (x, y, z) => new T.Vector3(x, y, z), phone = eng.w <= 620;
    const m = metronome(sound, s, { ended: () => state() }), tap = tapper(); let asked = false, lit = 0, beat = null, loop = 0, lock = null, places = [], told = 0, tale = null, gone = false;
    const hint = () => (tale?.on ? 'Click: he goes on with his tale.' : 'Click: he begins or stops.');
    root.add(kit.at(kit.cyl(.6, FLOOR, .03, { ...M.spruce, tone: .9, kind: kit.KIND.ground }, 64), 0, -.03, 0), man.node, way, home.node); man.node.userData.label = { name: 'MetroGnome', get note() { return hint(); }, act: () => (tale?.on ? tale.next() : toggle()) };

    // ---- what one can change ----
    const plus = d => set({ bpm: within(m.bpm + d) }, true), number = (o, on) => { const i = el('input', { type: 'number', inputMode: 'numeric', min: SLOWEST, max: FASTEST, step: 1, ...o }); i.onchange = () => { if (i.value) on(within(+i.value)); i.value = within(+i.value || s.bpm); }; return i; };
    const less = button('\u2212', () => plus(-1), 'line step'), more = button('+', () => plus(1), 'line step'), typed = number({ className: 'bpm', 'aria-label': 'Tempo: beats a minute' }, bpm => set({ bpm }, true)), slider = el('input', { type: 'range', min: SLOWEST, max: FASTEST, step: 1, 'aria-label': 'Tempo' }), name = el('output', { className: 'name' }), counts = el('span', { className: 'counts' }), go = button('Start', () => toggle(), 'line go'), tapping = button('Tap the tempo', null, 'line'), lamps = el('div', { className: 'lamps', 'aria-hidden': 'true' }), says = el('p', { className: 'now', role: 'status' });
    less.setAttribute('aria-label', 'Slower by 1'); more.setAttribute('aria-label', 'Faster by 1'); slider.oninput = () => set({ bpm: +slider.value }); slider.onchange = () => set({}, true);
    // The moment of the finger counts, and not the click after it. A key and a screen reader send a click without a finger.
    const hit = e => { const { bpm, more, even } = tap(e.timeStamp / 1000); if (bpm) set({ bpm }, true); says.textContent = bpm ? `${bpm} ${meterOf(s.meter).counts} a minute.` : !even ? 'Tap evenly, and he follows.' : more > 1 ? 'Two more taps.' : 'One more tap.'; clearTimeout(told); told = setTimeout(() => { told = 0; if (!m.going) says.textContent = ''; }, 4000); }; tapping.onpointerdown = e => { if (!e.button) hit(e); }; tapping.onclick = e => { if (!e.detail) hit(e); };
    const pick = (label, key, list, on = v => ({ [key]: v })) => { const b = el('select', {}, list.map(([v, t]) => el('option', { value: v }, t))); b.value = s[key]; b.onchange = () => set(on(typeof START[key] === 'number' ? +b.value : b.value), true); return Object.assign(el('label', {}, el('span', {}, label), b), { box: b }); }, tick_ = (label, key) => { const c = el('input', { type: 'checkbox', checked: s[key] }); c.onchange = () => set({ [key]: c.checked }, true); return el('label', { className: 'check' }, c, el('span', {}, label)); }, some = (n, one = 'bar') => `${n} ${one}${n === 1 ? '' : 's'}`;
    const meter = pick('Meter', 'meter', METERS.map(x => [x.id, x.name])), between = pick('Between the beats', 'between', []), goal = number({ value: s.goal }, v => set({ goal: v }, true)), fold = (title, open, ...all) => el('details', { open }, el('summary', {}, el('span', {}, title)), el('div', { className: 'fields' }, ...all));
    const words = () => {
      const x = meterOf(s.meter), { bpm } = m, names = /quarter/.test(x.counts) ? namesOf(bpm).join(', ') : '' /* the names are about a beat, and not about a whole bar or an eighth note */; if (document.activeElement !== typed) typed.value = bpm; slider.value = bpm; slider.setAttribute('aria-valuetext', `${bpm} ${x.counts} a minute${names && `, ${names}`}`); name.textContent = names; counts.textContent = `${x.counts} a minute`;
      const fits = BETWEEN.filter(b => b.suits(x)).map(b => [b.id, b.name]); if (between.box.children.length !== fits.length || between.box.lastChild?.value !== fits.at(-1)[0]) between.box.replaceChildren(...fits.map(([v, t]) => el('option', { value: v }, t))); between.box.value = s.between; if (lamps.children.length !== x.beats.length) lamps.replaceChildren(...x.beats.map((_, i) => el('i', {}, String(i + 1))));
    };
    /** done: the visitor has let go of it, so the address and the memory of the device change too. */
    const set = (more, done) => { if (more.meter) more.between = betweenOf(more.between ?? s.between, meterOf(more.meter)).id; Object.assign(s, more); const { way: _, shake: _s, ...time } = more; if (Object.keys(time).length) m.change(time).catch(quiet); if ('bpm' in more || 'meter' in more || 'way' in more) air(); words(); if (done) { memory.set(s); setArg(`${s.bpm}-${slug(s.meter)}`); } };
    /** The way of the baton as a thin line in the air, with a number at each beat. */
    const air = own => { const all = own ?? meterOf(s.meter).beats.map((_, k) => beatAt(s, 0, k)), w = wayOf(all, 24, true), at = p => V(...armAt(p).tip).add(V(0, SIZE.box, 0)); way.set(s.way ? [w.line.map(at)] : []); places = s.way && !own /* in his tale the planks count */ ? w.beats.map(at) : []; eng.touch(); refresh(); };

    // ---- begin and stop ----
    const state = () => { const on = asked || m.going; go.textContent = on ? 'Stop' : 'Start'; go.classList.toggle('going', on); says.setAttribute('aria-live', on ? 'off' : 'polite'); /* the clicks are what one listens to */ if (!on) { says.textContent = ''; awake(false); show(null, 0); words(); } };
    /** The screen stays on while he beats. */
    const awake = async on => { lock?.release().catch(() => {}); lock = null; if (on) try { const mine = lock = await navigator.wakeLock?.request('screen'); if (!m.going && !tale?.on) { mine?.release(); lock = null; } } catch { /* the screen may sleep then */ } };
    const quiet = e => { console.warn(e.message); asked = false; m.stop(); state(); clearTimeout(told); told = 0; /* what he says about the taps ends now, and this stays */ says.replaceChildren('This sound did not load. Try the soft click. ', ...tellUs('sound')); };
    async function toggle() {
      if (asked || m.going) { asked = false; m.stop(); return state(); } asked = true; beat = null; state(); says.textContent = 'He lifts the baton.'; try { await m.start(); } catch (e) { return quiet(e); } asked = false; state(); if (still) follow(); awake(true);
    }
    const follow = () => { cancelAnimationFrame(loop); loop = requestAnimationFrame(() => { if (!m.going) return; tell(m.pose(), m.now()); follow(); }); }; // without motion only the row of numbers changes

    // ---- each picture ----
    const show = (b, since) => { const k = b && since < .5 ? b.k : -1; [...lamps.children].forEach((e, i) => e.classList.toggle('on', i === k)); };
    /** What is beside the drawing: the row of numbers, the words and the vibration. b: the beat for the baton, now: the same, or a silent one. */
    const tell = ({ beat: b, since }, now) => {
      const loud = b && now && !now.silent; show(loud ? b : null, 0); if (now && now !== beat) {
        const bar = beat?.bar !== now.bar; beat = now; if (bar) { if (!told) /* what he says about the taps stays for a moment */ says.textContent = now.lead ? 'He counts in.' : now.silent ? `Bar ${now.bar + 1}. Silent: keep the time.` : `Bar ${now.bar + 1}`; words(); } if (loud && s.shake) navigator.vibrate?.(now.k ? 25 : 60);
      }
    };
    const light = (level, loud) => { const step = Math.round(level * 16) / 16; if (step !== lit) { lit = step; man.light(step, loud); eng.stir(man.lamp); } };
    const tick = () => {
      home.dress(); if (!opener.isConnected) document.getElementById('head').append(opener); if (tale?.on) return tale.tick(); if (still) return he.tick(); const p = m.going ? m.pose() : null, now = p && m.now(); he.tick(p); light(p?.beat && !now?.silent ? (p.beat.k || !s.strong ? .7 : 1) * Math.exp(-p.since / .13) : 0, s.click !== 'none'); if (p) tell(p, now);
    };

    // ---- his tale: its parts load when somebody asks for it ----
    const opener = button('His tale', () => hear(), 'line opener'), tells = (...text) => { const cap = document.getElementById('cap'); page.caption = text.join(''); cap.style.minHeight = `${cap.offsetHeight}px`; /* the drawing keeps its place */ cap.replaceChildren(el('b', {}, text[0]), text[1]); };
    opener.setAttribute('aria-label', 'His tale, the tale of the MetroGnome'); // a read name begins with the words that one sees, or nobody can press it by voice
    async function hear() {
      if (asked || m.going) toggle(); sound.wake(); /* in the touch itself, or a phone stays silent */ opener.hidden = true; says.textContent = ''; let all; try { all = await import('./teller.js'); } catch (e) { console.warn(e.message); opener.hidden = false; says.textContent = 'The tale did not load. Try again.'; return; } if (gone || tale?.on) return;
      tale ??= all.teller({ eng, sound, still, man, he, player, rest: () => [...panel.children, ...player.children].filter(e => e !== player && e.className !== 'tale'), say: tells, air, light, awake, keep: () => { set({ bpm: 96, meter: '4/4' }, true); meter.box.value = s.meter; go.focus({ preventScroll: true }); toggle(); }, conduct: () => open({ scene: 'practice', arg: 'conduct' }), closed });
      tale.begin(); truth ??= all.truth(sound, TALE);
    }
    /** After the tale all is as it was, and one can read what is true in it. */
    const closed = () => { const cap = document.getElementById('cap'); page.caption = cap.textContent = CAPTION; cap.style.minHeight = ''; if (still) man.pose(fields(STILL, REST)); air(); words(); opener.hidden = false; opener.focus({ preventScroll: true }); truth.then(fold => !gone && panel.append(fold)); }; let truth = null;

    const player = el('section', { className: 'player' }, el('div', { className: 'tempo' }, less, typed, more, el('p', {}, name, counts)), el('div', { className: 'pair' }, go, tapping), el('div', { className: 'beat-row' }, lamps, noFlashing()), says, slider); // on a phone only the first of them are in sight
    const panel = el('div', { id: 'part-panel', className: 'parts plain practice' }, player,
      el('section', { className: 'fields' }, meter, between, pick('Sound', 'click', CLICKS.map(c => [c.id, c.name])), tick_('The first beat is stronger', 'strong'), tick_('Show the way of the baton', 'way'), 'vibrate' in navigator && navigator.maxTouchPoints > 0 && tick_('Vibrate on each beat', 'shake')),
      fold('Faster step by step', s.by > 0, pick('Faster by', 'by', [[0, 'Off'], ...[1, 2, 3, 4, 5, 8, 10].map(n => [n, some(n, 'beat')])]), pick('After', 'every', [1, 2, 4, 8, 16].map(n => [n, some(n)])), el('label', {}, el('span', {}, 'Up to'), goal), el('p', {}, 'If the goal is slower than the tempo, he gets slower.')),
      fold('Silent bars', s.rest > 0, pick('Silent', 'rest', [[0, 'Off'], ...[1, 2, 4].map(n => [n, some(n)])]), pick('After', 'play', [1, 2, 3, 4, 8].map(n => [n, some(n)])), el('p', {}, 'The clicks stop, and he waits with his baton above. Go on alone. When he comes back, you hear if you kept the time.')),
      fold('Count-in', s.lead > 0, pick('Before bar 1', 'lead', [[0, 'Off'], ...[1, 2].map(n => [n, some(n)])])),
      el('section', { className: 'why' }, el('h3', {}, 'How to read the baton'), el('p', {}, 'Each beat is at the lowest place of the baton. There it turns with a small rebound. The first beat of a bar goes straight down, and the last one goes up ', cite(REFS[0]), '. For loud music the way gets larger. For short notes the turn gets sharper ', cite(REFS[1]), '.'), el('p', {}, 'You see him from the front, so his right hand is at your left. His baton is a staff of old juniper, about as long as he is tall, so that you see the beat from far away. Follow its point. The thin line shows the way of the point as you see it.'), el('h3', {}, 'The Italian names'), el('p', {}, 'The numbers for these names are only usual ranges, and they overlap. That is why one tempo can have two or three names ', cite(REFS[2]), '.'), el('p', {}, 'The sound card of your device is the clock. The baton follows what you hear, also with wireless headphones, if they tell the device how late they are.'), button('Warm up, exercises and rest', () => open({ scene: 'play', arg: 'warm-up' }))));
    side.append(panel);
    /** The space bar, as on a music program. On a button or in a field it has its own work. */
    const key = e => { if (e.key !== ' ' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY|A)$/.test(e.target.tagName)) return; e.preventDefault(); toggle(); }; addEventListener('keydown', key);
    air(); words();
    const boxes = [new T.Box3(V(-FLOOR, 0, SIZE.back), V(Math.max(SIZE.right, FLOOR), SIZE.high, FLOOR)), new T.Box3(...WAY.map(p => V(...p)))], az = .05, pol = 1.4;
    const page = {
      root, rests: true, thing: 1.1, title: 'MetroGnome', caption: CAPTION, view: { ...kit.framing(boxes, az, pol, phone ? [.03, .02, .02] : [.08, eng.h < 640 ? .24 : .12 /* in a low window his staff and its way would go through the words at the top */, .12]), az, pol }, radius: 2.2, entire: true,
      tick, credits: credits([...REFS, ...TALE.filter(r => !REFS.includes(r))]), signs: () => { const k = places.length > 5 ? .8 : 1; /* six stand close together */ return places.map((at, i) => ({ text: String(i + 1), at: () => V(at.x, at.y - .05, at.z), right: V(1, 0, 0), down: V(0, -1, 0), w: .1 * k, h: .085 * k, big: .08 * k, bare: true })); }, hint: d => (d.act ? hint() : ' '),
      leave() { if (asked || m.going) toggle(); tale?.stop(); }, end() { gone = true; tale?.stop(); m.stop(); clearTimeout(told); cancelAnimationFrame(loop); lock?.release().catch(() => {}); removeEventListener('keydown', key); opener.remove(); },
    };
    return page;
  },
};
