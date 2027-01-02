// How one plays: a jointed wooden figure holds the instrument, or shows an exercise in motion, and the text goes from the first weeks to a player of many years.
// The words are in data/play/, the poses in src/core/poses.js. Here is only what one sees and touches.
import { bars } from '../core/charts.js';
import { learning } from '../core/doors.js';
import { SPOTS, between, places, spot, state } from '../core/figure.js';
import { SECTIONS, library } from '../core/library.js';
import { button, cite, credits, el, tag, tellUs } from '../core/notes.js';
import { BACK, CARE, CHILD, HURT, PARTS, PLACE, PROOF, SORE, STEPS, TOPICS, WHEN, about, back, begins, blocks, called, clock, fileOf, guide, holds, near, read, sourced, step, timeOf, verb, write, young } from '../core/play.js';
import { EXERCISES, HANDS, WAITS, playing } from '../core/poses.js';
import { PLAYERS } from '../core/reader.js';
import { footstool, gym, stool } from '../instruments/build/gym.js';
import { modelOf } from '../instruments/index.js';
import { hand, manikin } from '../instruments/build/manikin.js';
import { smalls } from '../instruments/small/index.js';

const RAD = Math.PI / 180;
/** Techniques that one long, slow stroke of the bow shows as they are. A figure of this size cannot show a small or a jumping stroke. */
const STROKE = /whole bow|long (bow|swell)|straight path|draw slowly|back to the bow/i, BOW = /\bbow|stroke|spiccato|martel/i;

export default {
  async build(app) {
    const { eng, kit, data, side, rebuild, arg, setArg, open, sound, still } = app, { T, at, group, turn, cyl, framing } = kit, [lib, raw, small, index] = await Promise.all([library(data, []) /* only what has a guide */, data('play/body'), smalls([]), data('ideas/index').catch(() => ({ items: [], ways: [] }))]), body = sourced(raw, raw.refs), exercises = new Map(body.exercises.map(e => [e.id, e])), s = read(arg, lib, exercises); if (arg && arg !== write(s)) setArg(write(s)); // an address must name what the page shows
    const sel = el('select', { id: 'part' }), steps = el('div', { className: 'steps', role: 'group' }), bar = el('section', { className: 'pace' }) /* the button that folds the text stands on the first section */, panel = el('div', { id: 'part-panel', className: 'parts how' }), all = [...lib.values()]; const phone = eng.w <= 620; let g = null, stage = null, tune = null; // on a phone the rows stay closed at first, so that one sees all of them
    sel.append(el('option', { value: '' }, 'Every player: warm up, exercises, rest'), ...SECTIONS.map(([id, name]) => el('optgroup', { label: name }, all.filter(x => x.section === id).map(x => el('option', { value: x.id }, x.name))))); side.append(tag('part', 'How to play'), sel, steps, bar, panel);

    // ---- text ----
    const kind = e => e && el('abbr', { title: body.labels[e] }, PROOF[e]), from = x => el('small', {}, kind(x.evidence), x.evidence && x.ref && ', ', cite(x.ref), ...(x.also || []).filter((r, i, l) => [x.ref, ...l.slice(0, i)].every(q => q?.publisher !== r.publisher)).flatMap(r => [', ', cite(r)])), fact = x => el('p', {}, `${x.text} `, from(x)), said = (k, x) => x && el('p', {}, el('b', {}, `${k}: `), x);
    /** At most three facts, and a button for the rest: nobody reads twenty at once. */
    const facts = (list, n = 3) => { const more = list.slice(n); return [...list.slice(0, more.length < 2 ? undefined : n).map(fact), more.length > 1 && button(`${more.length} more`, e => e.target.replaceWith(...more.map(fact)), 'line')]; };
    const row = (name, kids, first) => { const d = el('details', { name: 'parts', open: !!first }, el('summary', { onclick: () => requestAnimationFrame(() => { panel.scrollTop += Math.min(0, d.getBoundingClientRect().top - panel.getBoundingClientRect().top); }) /* the row above it closes now, and its title and its warning would leave at the top */ }, el('span', {}, name)), ...kids.flat().filter(Boolean)); return d; };
    const doing = (id, words, x) => { const e = exercises.get(id); return e && el('li', {}, Object.assign(button(e.name, () => go({ ex: id })), { value: id }), words && el('span', {}, `${words} `, x && from(x))); }, list = items => el('ul', { className: 'moves' }, items.filter(Boolean));
    /** One day as a line: dark blocks to play, light ones to rest, each as long as its minutes. */
    const day = text => { const t = timeOf(text), all = t && blocks(t); return t && el('div', { className: 'day', role: 'img', 'aria-label': all.map(([k, n]) => (n ? `${k} ${n} minutes` : k)).join(', ') }, all.map(([k, n]) => el('i', { className: k, style: `flex-grow:${n || t.play / 4}` }, `${n || ''}`))); };
    const signs = () => row('When to stop', [...Object.entries(WHEN).map(([k, name]) => [el('h4', { className: k }, name), ...body.signs.filter(x => x.when === k).map(x => el('p', {}, el('b', {}, `${x.sign} `), `${x.do} `, from(x)))]).flat()]);
    const hurt = () => { const i = body.load.after_injury; return row(HURT, [fact(i.about), bars({ items: i.steps.map(x => ({ name: `Step ${x.level}`, n: x.minutes_a_day, text: x.text })), say: x => `${x.n} minutes a day. ${x.text}` }), el('ol', {}, i.steps.map(x => el('li', { value: x.level }, x.text))), ...facts(i.rules)]); };

    function study(x) {
      const PLAY = 'Play it', [, meter, tempo] = /^M:\s*(\d\/4)$[^]*?^Q:\s*1\/4=(\d+)$/m.exec(x.abc) || [], beat = tempo && `metrognome-${tempo}-${meter.replace('/', '.')}`, name = lib.get(s.id).name, abc = /^V:/m.test(x.abc) ? x.abc : x.abc.replace(/^(K:.*)$/m, `V:1 name="${name}"\n$1`), b = button(PLAY, async () => {
        const mine = tune?.b === b; hush(); if (mine) return; const now = (tune = { b, stop() {} }); b.textContent = 'Stop'; sound.wake(); /* before the wait: a browser permits a sound only just after the click */ const [{ parse }, { perform }] = await Promise.all([import('../core/score.js'), import('../sound/perform.js')]); if (tune !== now) return; const on = new Set(), show = () => { eng.sounds(on.size && stage.held ? stage.held : null); eng.touch(); };
        Object.assign(now, perform(parse(abc, { lib }).events, sound, { on: e => { on.add(e); show(); }, off: e => { on.delete(e); show(); }, end: hush, cut: hush }));
      }, 'line'), alone = beat && button('Practice it with MetroGnome', () => open({ scene: 'practice', arg: beat }), 'line'), mine = el('span', { hidden: true }); Promise.all([import('../core/band.js'), import('../core/studies.js')]).then(([{ canPlay }, { oneLine }]) => { if (!canPlay(s.id) || !oneLine(x.abc)) return; /* there he has the notes, and the clicks too */ mine.replaceWith(button('Practice it', () => open({ scene: 'practice', arg: `play-${s.id}-study-${x.id}` }), 'line')); alone?.remove?.(); }, () => {});
      return [el('h4', {}, x.name), el('p', {}, `${x.how} `, el('small', {}, `${x.from} `, from(x))), el('p', { className: 'doors' }, b, mine, button('See the notes', async () => { const { pack } = await import('../core/score.js'); open({ scene: 'score', arg: await pack(abc) }); }, 'line'), alone)];
    }
    function hush() { const t = tune; tune = null; if (!t) return; t.stop(); t.b.textContent = 'Play it'; eng.sounds(null); eng.touch(); }

    /** The rows for one instrument and one step. */
    function lesson() {
      const x = lib.get(s.id); if (!g) return [el('p', {}, `There is no guide for the ${called(x)} yet. The page for every player has the warm-up, the exercises and the rest.`), el('p', {}, button('Open it', () => pick('')))];
      const play = verb(x), when = step(g, STEPS[s.step][0]), [grow] = when.grow, last = s.step === STEPS.length - 1, again = begins(g) && (!s.step || last) && back(x, g, body.load.after_break), way = t => { const d = row(t.name, [el('p', {}, `${t.how} `, from(t)), said('Try', t.try || t.dose), said('Care', t.care)]); d.ontoggle = () => stage.shows?.(d.open ? t : null); return d; }, work = x => [day(x.time), el('p', {}, `${x.time} `, from(x)), said('Work on', x.work), said('Next step', x.goal)];
      const posture = row(holds(g, x), [g.form.text && el('p', {}, g.form.text), el('ol', { className: 'places' }, g.form.points.map((p, i) => { const li = el('li', { value: i + 1 }, el('b', {}, `${PLACE[p.at]}.`), ` ${p.text} `, from(p)); li.onpointerenter = () => show(i + 1); li.onpointerleave = () => show(null); return li; }))], !s.step && !phone);
      const along = el('span', { hidden: true }); import('../core/band.js').then(({ canPlay }) => canPlay(x.id) && along.replaceWith(button('Play along with a band', () => open({ scene: 'practice', arg: `play-${x.id}` }), 'line')), () => {}); // only who reads a guide needs this file
      const like = lib.get(g.as), more = learning(index, x.id); return [like && el('p', {}, near(x, like)), like && el('p', { className: 'doors' }, button(`How to ${play}: ${like.name}`, () => go({ id: like.id, ex: null }), 'line')), posture, ...(s.step ? [] : [g.first.length && row('The first sound', [el('ol', {}, g.first.map(t => el('li', {}, t.text || t)))])]), when.strong.length && row('Exercises for a strong body', [el('p', {}, `Choose one, and the figure shows it. ${SORE}`), list(when.strong.map(e => doing(e.exercise, e.why, e)))], true), ...when.technique.map(way),
        when.faults.length && row('What often goes wrong', when.faults.map(f => el('p', {}, el('b', {}, `${f.sign} `), `${f.cause} ${f.fix} `, from(f)))),
        ...when.special.map(way),
        grow && row(`How long to ${play}`, work(grow)), again && !last && row(CHILD(x), facts(young(x, g, body.load.children))), again && row(BACK, [again.own && work(again.own), facts(again.facts)]), last && hurt(), when.studies.length && row(`${when.studies.length > 1 ? 'Studies' : 'A study'} to ${play}`, when.studies.flatMap(study)),
        when.watch.length && row('What players watch for', when.watch.map(w => el('p', {}, `${w.text} `, w.prevent && `${w.prevent} `, from(w)))), !s.step && row('Before you begin', [list(['march', 'shoulder-rolls', 'wrist-circles'].map(e => doing(e)))]), signs(), el('p', { className: 'doors' }, button(`Read about the ${called(x)}`, () => open({ scene: 'field', arg: x.id }), 'line'), modelOf(x.id)?.id === x.id && button('Take it apart', () => open({ scene: 'workshop', arg: x.id }), 'line'), PLAYERS.includes(x.id) && button('Learn to read its notes', () => open({ scene: 'practice', arg: `read-${x.id}` }), 'line'), along), (more.asks.length > 0 || more.way) && el('p', { className: 'doors' }, more.asks.map(q => button(`Question: ${q.question}`, () => open({ scene: 'ideas', arg: q.id }), 'line')), more.way && button(`Join in: ${more.way.name}`, () => open({ scene: 'join', arg: more.way.id }), 'line'))].filter(Boolean);
    }
    /** The rows for every player. */
    const general = {
      'warm-up': () => { const w = body.warm_up; return [row('1. Move first', [fact(w.about), list(w.away.map(a => doing(a.exercise, a.text)))], true), row('2. Then play something easy', facts(w.at)), row('3. After you play', facts(w.after)), row('What studies found', facts(w.evidence)), signs()]; },
      exercises: () => [row('Before you begin', facts(body.before)), ...PARTS.map(([id, name]) => row(name, [list(body.exercises.filter(e => e.part === id).map(e => doing(e.id, e.why.split(/(?<=[.!?]) /)[0])))])).map((d, i) => Object.assign(d, { part: i })), row('What studies found', facts(body.evidence)), signs()],
      rest: () => { const l = body.load, seat = body.sitting; return [signs(), row('Play a little, rest a little', [day('Blocks of 25 minutes with a break of 5 minutes.'), ...facts([...l.block_and_pause, l.about])], true), row('The first weeks', facts(l.first_weeks)), row('Children', facts(l.children)), row('A normal week', [facts(l.normal_week), facts(l.increase), facts(l.hours)]), row('Before a concert', facts(l.before_concert)), row('For many years', facts(l.long_term)), row(BACK, facts(l.after_break)), hurt(), row('Chair, stand and light', [fact(seat.about), ...facts([...seat.chair, ...seat.standing, seat.angle, ...seat.stand, seat.light, seat.guitar])]), row('How to practice', facts(body.mind))]; },
      hearing: () => { const h = body.hearing, hours = m => (m < 60 ? `${m} minutes` : `${m / 60} hour${m > 60 ? 's' : ''}`), level = (name, n, most, text) => el('li', {}, el('span', {}, name), el('i', { style: `width:${n * 100 / most}%` }), el('b', {}, text)); return [row('What the numbers mean', [fact(h.words)], true), row('How loud it is for the player', [...h.at_the_ear.map(fact), fact(h.in_the_orchestra.about), el('ul', { className: 'levels' }, h.in_the_orchestra.mean.map(x => level(x.name, x.dBA - 70, 20, `${x.dBA} dBA`)))]), row('How long is safe in a day', [fact(h.time_table.about), el('ul', { className: 'levels' }, h.time_table.rows.map(x => level(`${x.dBA} dBA`, x.minutes, 480, hours(x.minutes)))), ...facts(h.limits)]), row('What can happen', facts(h.harm)), row('What helps', facts(h.care)), signs()]; },
    };
    /** One exercise. */
    function sheet() {
      const e = exercises.get(s.ex), why = s.id && g?.strong.find(x => x.exercise === s.ex)?.why; return [el('section', {}, el('h2', {}, e.name), e.needs !== 'nothing' && said('You need', `${e.needs}.`), el('ol', {}, e.how.map(t => el('li', {}, t))), said('How much', e.dose), said('Care', e.care), why && said(`For the ${called(lib.get(s.id))}`, why), said('Why', e.why), said('Later', e.harder), el('p', {}, from(e)))];
    }

    // ---- drawing ----
    const floor = r => at(cyl(r, r, .012, { tone: 1, kind: kit.KIND.ground, cast: false }, 64), 0, -.024, 0), show = n => { const c = stage?.labels?.find(l => l.n === n); eng.highlight(c?.node || c?.whole || null); app.calls.mark(c ? app.calls.items.find(i => i.n === n) : null); };
    const scene = (root, { az = 32, pol = 74, title, caption, labels = [], frame, ...more }) => { root.updateMatrixWorld(true); const v = framing([frame || new T.Box3().setFromObject(root)], az * RAD, pol * RAD, [.06, .06, .02]); return (stage = { root, labels, entire: true, title, caption, view: { ...v, az: az * RAD, pol: pol * RAD }, radius: Math.max(v.height, v.height * v.aspect) * 1.2, credits: s.id && g && !s.ex ? g.refs : credits(raw.refs), callouts: () => labels, leave: hush, end: hush, ...more }); };
    const pin = (n, text, figure, name, st, act) => ({ n, text, node: figure.parts[SPOTS[name][0]], at: () => new T.Vector3(...spot(st, name)), act });

    /** The figure with the instrument, and a number at each place of the body that the guide names. */
    function holding() {
      const x = lib.get(s.id), made = x.section !== 'voice' && small[x.id] /* a singer is the instrument, and the figure is that singer */, hold = made?.hold, how = g?.form.how; let thing = null, stands = false;
      if (made) { thing = made.make(kit); if (hold?.hands) { thing = at(turn(thing, ...(hold.turn || [0, 0, 0])), ...hold.at); thing.updateMatrixWorld(true); stands = new T.Box3().setFromObject(thing).min.y < .05; } }
      const { pose, by, seat, az } = playing(x, { ...hold, floor: stands }, how), st = state(pose), figure = manikin().set(st), root = group(figure, floor(.62)), sits = pose.on === 'seat', other = stands && how && sits !== (how === 'sit');
      if (thing) { if (hold?.hands) thing.position.add(new T.Vector3(...by)); else { const b = new T.Box3().setFromObject(thing); thing = at(group(thing), .5 - b.min.x, 0, 0); } root.add(thing); } if (seat) root.add(stool()); if (hold?.foot) root.add(footstool(hold.foot));
      // On a phone a grand piano would make its player as small as a thumb: there the frame holds the player and the keys, and the rest runs out of the picture.
      root.updateMatrixWorld(true); const all = new T.Box3().setFromObject(root), size = all.getSize(new T.Vector3()), near = phone && hold?.hands?.[0] && Math.max(size.x, size.z) > 2.1 ? all.intersect(new T.Box3().setFromObject(figure).expandByScalar(.4)) : null, keys = near && new T.Vector3(...hold.hands[0]).add(new T.Vector3(by[0], by[1] + .12, by[2] + .3)); // behind the hands, where one sees the instrument
      const open_ = i => { const d = panel.querySelector('details'), li = d?.querySelectorAll('.places>li')[i]; if (!li) return; d.open = true; li.scrollIntoView({ block: 'nearest' }); show(i + 1); };
      const labels = (g?.form.points || []).map((p, i) => (p.at === 'instrument' ? thing && { n: i + 1, text: 'Instrument', ...(near ? { whole: thing } /* a line to a node may end anywhere on it, also on the bench */ : { node: thing }), at: () => keys || kit.centre(thing), act: () => open_(i) } : pin(i + 1, PLACE[p.at], figure, p.at, st, () => open_(i)))).filter(Boolean);
      // A bow and the hand that holds it go along the hair of the bow: that is the one technique that a figure of this size can show.
      const bow = [], tip = new T.Vector3(), way = new T.Vector3(); thing?.traverse(m => m.userData.bow && bow.push([m, m.position.x])); let since = 0;
      if (bow.length && pose.right?.to) { root.updateMatrixWorld(true); const b = new T.Box3(), up = bow[0][0].parent; for (const [m] of bow) b.expandByObject(m); up.localToWorld(way.set(1, 0, 0)).sub(up.localToWorld(tip.set(0, 0, 0))); b.getCenter(tip); if (tip.sub(new T.Vector3(...pose.right.to)).dot(way) > 0) way.negate(); /* it points from the strings to the hand */ }
      const pulled = m => state({ ...pose, right: { ...pose.right, to: pose.right.to.map((v, i) => v + way.getComponent(i) / way.length() * m) } }), far = bow.length && [.22, .17, .12, .07].find(m => pulled(m).off < .01 && pulled(-m).off < .01) || 0; /* as far as this arm reaches */
      const stroke = m => { const l = way.length(), k = way.dot(new T.Vector3(1, 0, 0).applyQuaternion(bow[0][0].parent.getWorldQuaternion(new T.Quaternion()))) > 0 ? 1 : -1; for (const [o, x0] of bow) o.position.x = x0 + k * m / l; figure.set(pulled(m)); eng.touch(); };
      const shows = t => { const of = !t ? [] : bow.length && (BOW.test(t.name) || /^(the|a|one) bow\b/i.test(t.how)) ? bow.map(b => b[0]) : about(t).map(p => figure.parts[p]), on = !still && far && t && STROKE.test(t.name); eng.highlight(of.length ? of : null); if (!on && since) stroke(0); since = on ? performance.now() : 0; };
      return scene(root, { az, shows, frame: near, tick() { if (since) stroke(far * Math.sin((performance.now() - since) / 1000 * 2 * Math.PI / 5.6)); }, title: `How to ${verb(x)}: ${x.name}`, caption: `Each number is a place of the body.${other ? ` The figure ${sits ? 'sits' : 'stands'} here, because this small model is made for it.` : thing && !hold?.hands ? ' The figure stands beside the instrument, and not as its player.' : ''}`, labels, held: thing || figure.parts.head });
    }
    /** The figure alone. On the page of the exercises a number stands at each part of the body. */
    function alone() {
      const topic = TOPICS[s.step][0], how = topic === 'rest' ? 'sit' : 'stand', st = state(WAITS[how]), figure = manikin().set(st), root = group(figure, floor(.62), how === 'sit' && stool()), to = i => { const d = [...panel.children].find(r => r.part === i); if (d) { d.open = true; d.scrollIntoView({ block: 'nearest' }); } };
      const labels = topic === 'exercises' ? PARTS.map(([, name, place], i) => pin(i + 1, name, figure, place, st, () => to(i))) : topic === 'hearing' ? [pin(1, 'Ear', figure, 'ear', st)] : [];
      return scene(root, { title: 'How to play: for every player', caption: { exercises: 'Touch a part of the body to see its exercises. Stop when something hurts.', 'warm-up': 'Warm up the body first, and then the instrument.', rest: 'Rest is a part of practice.', hearing: 'Loud music can harm the ears forever.' }[topic], labels });
    }
    /** An exercise in motion, with a clock. */
    function moving() {
      const e = exercises.get(s.ex), x = EXERCISES[s.ex], time = clock(x.steps), poses = x.steps.map(p => state(p[0])), figure = manikin().set(poses[0]), big = x.hand && at(hand(), .62, 0, .1), box = new T.Box3(); if (big) { big.scale.setScalar(1.75); big.rotation.y = x.az * RAD - .94; } // one sees the back of the hand and its thumb
      const things = gym(x.with || [], figure, big), root = group(figure, things.node, big, !x.with?.includes('mat') && floor(.72)); let t = 0, going = false, was = '', word = '';
      const put = now => { const q = time.at(now), key = `${q.from} ${q.to} ${q.k}`; if (key === was) return q; was = key; const { k } = q; figure.set(between(poses[q.from], poses[q.to], k)); if (big) { const [a, b] = [q.from, q.to].map(i => HANDS[x.hand[i]]); big.set(Object.fromEntries(Object.keys(a).map(n => [n, a[n] + (b[n] - a[n]) * k]))); } things.follow(); eng.touch(); return q; };
      for (let i = 0; i < poses.length; i++) { put(time.start(i)); root.updateMatrixWorld(true); box.expandByObject(root); }
      const says = el('span', { role: 'status' }), left = el('b', { 'aria-hidden': 'true' }), GO = still ? 'Next' : 'Go', knob = document.getElementById('explode');
      const tell = q => { const now = q.to || q.round ? x.steps[q.to][3] : 'Begin like this'; if (now !== word) says.textContent = word = now; const n = still ? `${Math.ceil(x.steps[q.to][2] || x.steps[q.to][1])} s` : `${Math.ceil(q.left - 1e-6)}`; if (left.textContent !== n) left.textContent = n; knob.value = t % time.all / time.all * 100; }, set = on => { going = on; main.textContent = on ? 'Pause' : GO; };
      const main = button(GO, () => { if (still) { t = time.next(t); tell(put(t)); } else set(!going); }, 'line main'); const from = s.id ? lib.get(s.id).name : TOPICS[s.step][1]; bar.replaceChildren(el('button', { type: 'button', className: 'back', 'aria-label': `Back to: ${from}`, title: `Back to: ${from}`, onclick: () => go({ ex: null }) }), main, left, says);
      const c = scene(root, { az: x.az, pol: x.pol, frame: box, title: e.name, caption: 'Move with the figure, slowly. Stop when something hurts.', labels: x.at ? [{ ...pin(1, { mouth: 'Lips and jaw', neck: 'Neck', back: 'Upper back', breath: 'Ribs and belly' }[x.at], figure, x.at, poses[0]), at: () => { const [part, p] = SPOTS[x.at]; return figure.point(part, p); } }] : [], start: 0, slide: 'Movement',
        explode(v) { if (Math.abs(v * time.all - t % time.all) < .02 * time.all && going) return; set(false); t = Math.min(v * time.all, time.all - 1e-3); tell(put(t)); },
        tick() { const now = performance.now(), dt = Math.min(1, (now - (c.last || now)) / 1000); c.last = now; if (!going) return; t += dt; tell(put(t)); }, end() { set(false); } });
      tell(put(t)); c.begin = () => { if (!still) set(true); }; return c;
    }

    // ---- the page ----
    const names = () => (s.id ? STEPS : TOPICS).map(([, name], i) => button(name, () => go({ step: i, ex: null }), i === s.step ? 'on' : ''));
    /** Text, and the drawing if it is another one. */
    async function fill() {
      sel.value = s.id || ''; steps.setAttribute('aria-label', s.id ? 'How long you have played' : 'Topics'); steps.replaceChildren(...names()); for (const [i, b] of [...steps.children].entries()) b.setAttribute('aria-pressed', i === s.step);
      if (!s.ex) bar.replaceChildren(); panel.replaceChildren(el('p', { className: 'care' }, CARE), ...(s.ex ? sheet() : s.id ? lesson() : general[TOPICS[s.step][0]]()), el('p', { className: 'when' }, ...tellUs('fact'))); panel.scrollTop = 0;
    }
    const seen = () => (s.ex ? `x ${s.ex}` : s.id ? s.id : `t ${s.step}`), build = () => (s.ex ? moving() : s.id ? holding() : alone());
    async function load() { const x = lib.get(s.id), name = x && fileOf(x), id = s.id; const file = name && await data(`play/${name}`).catch(() => null); if (id === s.id) { g = file && guide(id, file); if (g) g.refs = credits(file.refs); } }
    /** Goes to another page of this scene. The button that was pressed is gone then, so the keyboard goes on at the same place: at the clock of an exercise, and after it at its name in the list. */
    async function go(to) {
      const was = seen(), left = s.ex, here = () => panel.parentNode.contains(document.activeElement), had = here(); hush(); Object.assign(s, to); if ('id' in to) await load(); setArg(write(s)); fill(); if (seen() !== was) { const c = build(); rebuild(c); c.begin?.(); }
      const back = !s.ex && left && panel.querySelector(`button[value="${left}"]`); if (back) { back.closest('details').open = true; back.scrollIntoView({ block: 'nearest' }); }
      if (had && !here()) (s.ex ? bar.querySelector('.main') : back || steps.querySelector('.on')).focus({ preventScroll: true });
    }
    const pick = id => go({ id: id || null, step: 0, ex: null }); sel.onchange = () => pick(sel.value);
    await load(); fill(); const first = build(); if (first.begin) setTimeout(() => first.begin(), still ? 0 : 900); return first;
  },
};
